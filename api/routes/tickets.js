const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');
const PendingTicket = require('../models/PendingTicket');
const Report = require('../models/Report');
const Company = require('../models/Company');
const Support = require('../models/Support');
const Project = require('../models/Project');
const Module = require('../models/Module');
const User = require('../models/User');
const Tarifario = require('../models/Tarifario');
const { isAnyAdmin, isOperationalAdmin, getAssignedCompanyIds } = require('../utils/roleScope');

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeTicketCode(code) {
  return String(code || '').trim().toUpperCase();
}

function extractReportTicketCode(report) {
  const explicit = String(report?.ticket || '').trim();
  if (explicit) return explicit;
  const desc = String(report?.description || '');
  const m = desc.match(/^\[TICKET:(.*?)\]/i);
  return m ? m[1].trim() : '';
}

function parseCellText(cellValue) {
  if (cellValue === null || cellValue === undefined) return '';
  if (typeof cellValue === 'string' || typeof cellValue === 'number' || typeof cellValue === 'boolean') {
    return String(cellValue).trim();
  }
  if (cellValue instanceof Date) {
    return cellValue.toISOString().split('T')[0];
  }
  if (typeof cellValue === 'object') {
    if (Array.isArray(cellValue.richText)) {
      return cellValue.richText.map(r => r.text || '').join('').trim();
    }
    if (cellValue.text !== undefined) return String(cellValue.text).trim();
    if (cellValue.result !== undefined) return String(cellValue.result).trim();
  }
  return String(cellValue).trim();
}

function normalizeTicketStatus(rawStatus) {
  const norm = normalizeText(rawStatus);
  if (!norm) return 'Pendiente';
  if (
    norm.includes('cerrad') || norm.includes('closed') ||
    norm.includes('resuelt') || norm.includes('resolved') ||
    norm.includes('complet') || norm.includes('terminad') ||
    norm.includes('done') || norm.includes('finished') ||
    norm.includes('cancel') || norm.includes('liberado') ||
    norm.includes('productivo') || norm.includes('deployed')
  ) {
    return 'Cerrado';
  }
  if (
    norm.includes('proceso') || norm.includes('progreso') ||
    norm.includes('curso') || norm.includes('progress') ||
    norm.includes('test') || norm.includes('prueba') ||
    norm === 'qa' || norm === 'uat' || norm === 'wip' ||
    norm.includes('revision') || norm.includes('review') ||
    norm.includes('desarrollo') || norm.includes('working') ||
    norm.includes('analysis') || norm.includes('analisis')
  ) {
    return 'En Proceso';
  }
  // Incluye "Abierto", "Open", "Pendiente", "New", "Nuevo", "Backlog", "To Do", etc.
  return 'Pendiente';
}

function normalizeTicketPriority(rawPriority) {
  const norm = normalizeText(rawPriority);
  if (!norm) return 'Media';
  if (norm.includes('high') || norm.includes('alta') || norm.includes('emerg') || norm.includes('urgen') || norm.includes('crit') || norm.includes('block') || norm === 'p1') {
    return 'Alta';
  }
  if (norm.includes('low') || norm.includes('baja') || norm.includes('trivial') || norm === 'p4') {
    return 'Baja';
  }
  return 'Media';
}

const PRIORITY_TOKEN_SET = new Set([
  'high', 'normal', 'medium', 'med', 'low',
  'alta', 'media', 'baja', 'urgente', 'urgent',
  'critica', 'critical', 'emergencia', 'emergency',
  'bloqueante', 'blocker', 'trivial', 'muy alta', 'muy baja',
  'p1', 'p2', 'p3', 'p4'
]);

const STATUS_TOKEN_SET = new Set([
  'new', 'nuevo', 'nueva', 'open', 'abierto', 'abierta',
  'pending', 'pendiente', 'backlog', 'to do', 'todo', 'por hacer',
  'in progress', 'en proceso', 'en progreso', 'en curso', 'wip', 'working',
  'desarrollo', 'en desarrollo', 'in dev', 'development', 'analisis', 'en analisis',
  'test', 'testing', 'pruebas', 'en pruebas', 'qa', 'uat',
  'review', 'revision', 'en revision', 'validacion', 'en validacion',
  'on hold', 'en espera', 'espera', 'waiting', 'pausado', 'paused', 'bloqueado', 'blocked',
  'closed', 'cerrado', 'cerrada', 'done', 'hecho',
  'resolved', 'resuelto', 'resuelta', 'completed', 'completado', 'completada',
  'terminado', 'terminada', 'finished', 'cancelled', 'cancelado', 'cancelada',
  'rejected', 'rechazado', 'liberado', 'productivo', 'deployed', 'aprobado', 'approved'
]);

function isPriorityValue(val) {
  const norm = normalizeText(val);
  if (!norm || norm.length > 24) return false;
  return PRIORITY_TOKEN_SET.has(norm);
}

function isStatusValue(val) {
  const norm = normalizeText(val);
  if (!norm || norm.length > 30) return false;
  return STATUS_TOKEN_SET.has(norm);
}

function isTicketCodeValue(val) {
  const s = String(val || '').trim();
  if (!s || s.length < 2 || s.length > 32) return false;
  if (isPriorityValue(s) || isStatusValue(s)) return false;
  // Un código/folio suele tener dígitos (ej. RD0077, 123456, INC-2026-001, REQ_12) y máximo 1 espacio
  const spaces = (s.match(/\s+/g) || []).length;
  if (spaces > 1) return false;
  return /\d/.test(s);
}

function parseBooleanFlag(rawVal) {
  const norm = normalizeText(rawVal);
  return ['si', 'yes', 'true', '1', 'x'].includes(norm);
}

function matchConsultantByAgentName(users, rawName) {
  const cleanRaw = String(rawName || '').trim();
  if (!cleanRaw) return null;
  const lowerRaw = cleanRaw.toLowerCase();

  // 1. Coincidencia exacta por userId o email
  const exact = users.find(u =>
    String(u.userId || '').toLowerCase() === lowerRaw ||
    String(u.email || '').toLowerCase() === lowerRaw ||
    normalizeText(u.name) === normalizeText(cleanRaw)
  );
  if (exact) return exact;

  // 2. Quitar sufijos técnicos/módulos típicos en agentes (ej. ABAP, FI, MM, SD, PP, CO, BASIS, MDM, etc.)
  const stripped = normalizeText(cleanRaw)
    .replace(/\b(abap|fi|mm|sd|pp|co|qm|pm|ewm|wm|basis|mdm|bw|bi|pi|po|hcm|hr|sap|funcional|consultor|soporte)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) return null;

  const byStripped = users.find(u => {
    const uNorm = normalizeText(u.name);
    return uNorm === stripped || uNorm.includes(stripped) || stripped.includes(uNorm);
  });
  if (byStripped) return byStripped;

  // 3. Coincidencia por tokens de nombre y apellido (>= 2 palabras en común)
  const tokens = stripped.split(' ').filter(t => t.length >= 2);
  if (tokens.length >= 2) {
    let bestUser = null;
    let bestScore = 0;
    for (const u of users) {
      const uTokens = new Set(normalizeText(u.name).split(' ').filter(t => t.length >= 2));
      const hits = tokens.filter(t => uTokens.has(t)).length;
      if (hits >= 2 && hits > bestScore) {
        bestScore = hits;
        bestUser = u;
      }
    }
    if (bestUser) return bestUser;
  }

  return null;
}

function parseCsvLines(text) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;
  const clean = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',' || ch === ';') {
        row.push(current.trim());
        current = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(current.trim());
        rows.push(row);
        row = [];
        current = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(current.trim());
        rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    rows.push(row);
  }
  return rows.filter(r => r.some(cell => cell && cell.trim().length > 0));
}

function mapHeaderColumn(headerName) {
  const norm = normalizeText(headerName);
  if (!norm) return null;

  // Ignorar columnas que no debemos confundir (correos, fechas de cierre/vencimiento/expiración, equipo, sla, fuente)
  if (norm.includes('correo') || norm.includes('email') || norm.includes('equipo') || norm.includes('team') || norm.includes('sla') || norm.includes('fuente') || norm.includes('source')) {
    return null;
  }

  // Número de ticket / Folio / ID Requerimiento
  if (
    [
      'ticket', 'no ticket', 'num ticket', 'numero ticket', 'numero de ticket', 'n ticket',
      'id ticket', 'ticket id', 'ticket number',
      'folio', 'clave', 'cve', 'codigo', 'code', 'id', 'no', 'num', 'numero', 'number',
      'ref', 'referencia', 'reference', 'key', 'issue', 'issue key',
      'req', 'id req', 'req id', 'no req', 'num req',
      'id requerimiento', 'no requerimiento', 'num requerimiento', 'numero de requerimiento',
      'folio requerimiento', 'clave requerimiento', 'codigo requerimiento', 'requirement id',
      'incidente', 'caso', 'cr', 'rfc'
    ].includes(norm) ||
    norm.includes('numero de ticket') ||
    norm.includes('ticket number') ||
    norm.includes('numero de requerimiento') ||
    norm.includes('id requerimiento') ||
    norm.includes('folio')
  ) {
    return 'ticketCode';
  }

  // Encabezado ambiguo "Requerimiento" / "Requirement" / "Tarea" (puede ser código o título según sus valores)
  if (['requerimiento', 'requirement', 'tarea', 'task'].includes(norm)) {
    return 'ambiguousReq';
  }

  // Fecha de creación
  if (norm === 'fecha de creacion' || norm === 'fecha creacion' || norm === 'created' || norm === 'date created') {
    return 'externalCreatedAt';
  }
  if (norm.startsWith('fecha') || norm.includes('ultima actualizacion') || norm.includes('ultima respuesta') || norm.includes('last updated')) {
    return null;
  }

  // Título / Asunto / Nombre corto
  if (
    norm === 'asunto' || norm === 'subject' ||
    norm === 'titulo' || norm === 'title' ||
    norm === 'nombre' || norm === 'name' ||
    norm === 'resumen' || norm === 'summary' ||
    norm.includes('titulo') || norm.includes('asunto') ||
    (norm.startsWith('nombre') && !norm.includes('empresa') && !norm.includes('cliente') && !norm.includes('consultor') && !norm.includes('agente'))
  ) {
    return 'title';
  }

  // Descripción detallada
  if (
    norm.includes('descrip') || norm.includes('detalle') || norm.includes('detail') ||
    norm.includes('actividad') || norm.includes('concepto') || norm.includes('alcance') ||
    norm.includes('observacion') || norm.includes('comentario')
  ) {
    return 'description';
  }

  // Solicitante ("De" / "From")
  if (norm === 'de' || norm === 'from' || norm.includes('solicitante') || norm.includes('reportado por') || norm.includes('reporter')) {
    return 'requesterName';
  }

  // Empresa / Cliente
  if (norm.includes('empresa') || norm.includes('cliente') || norm.includes('compania') || norm.includes('company') || norm.includes('client') || norm.includes('customer') || norm.includes('razon') || norm.includes('organizacion') || norm.includes('sociedad')) {
    return 'companyName';
  }

  // Temas de ayuda / Help Topic
  if (norm.includes('tema') || norm.includes('help topic') || norm.includes('topic') || norm.includes('categoria') || norm.includes('category') || norm.includes('tipo')) {
    return 'helpTopic';
  }

  // Departamento
  if (norm === 'departamento' || norm === 'department' || norm === 'area') {
    return 'department';
  }

  // Soporte / Proyecto / Servicio / Módulo
  if (norm.includes('soporte') || norm.includes('proyecto') || norm.includes('project') || norm.includes('servicio') || norm.includes('service') || norm.includes('asignacion') || norm.includes('modulo') || norm.includes('module') || norm.includes('sistema')) {
    return 'serviceName';
  }

  // Agente asignado / Consultor / Responsable
  if (
    norm.includes('agente') || norm.includes('consultor') || norm.includes('responsable') ||
    norm === 'asignado' || norm === 'asignado a' || norm === 'assigned' || norm === 'assigned to' ||
    norm === 'assignee' || norm === 'owner' || norm === 'propietario' ||
    norm.includes('desarrollador') || norm.includes('developer') || norm.includes('analista') || norm === 'usuario'
  ) {
    return 'assignedUserName';
  }

  // Prioridad
  if (norm.includes('prioridad') || norm.includes('priority') || norm.includes('urgencia') || norm.includes('severidad') || norm.includes('importancia')) {
    return 'priority';
  }

  // Estado actual
  if (norm.includes('estado') || norm.includes('estatus') || norm.includes('status') || norm.includes('situacion') || norm === 'stage' || norm === 'etapa' || norm === 'fase' || norm === 'state') {
    return 'status';
  }

  // Atrasado / Overdue
  if (norm === 'atrasado' || norm === 'overdue' || norm === 'vencido') {
    return 'isOverdue';
  }

  return null;
}

function scoreColumnValues(rows, colIdx, predicate) {
  let nonEmpty = 0;
  let matches = 0;
  for (const r of rows) {
    const val = String((r && r[colIdx]) || '').trim();
    if (!val) continue;
    nonEmpty++;
    if (predicate(val)) matches++;
  }
  return { nonEmpty, matches, ratio: nonEmpty > 0 ? matches / nonEmpty : 0 };
}

function detectColumnsAndStartRow(rawRows, companies = [], users = []) {
  const maxHeaderScan = Math.min(15, rawRows.length);
  let headerRowIdx = -1;
  let colMap = {};

  for (let i = 0; i < maxHeaderScan; i++) {
    const candidate = rawRows[i] || [];
    const tempMap = {};
    const ambiguousCols = [];
    let matchedCount = 0;

    candidate.forEach((cellVal, colIdx) => {
      const mapped = mapHeaderColumn(cellVal);
      if (!mapped) return;
      if (mapped === 'ambiguousReq') {
        ambiguousCols.push(colIdx);
        matchedCount++;
      } else if (tempMap[mapped] === undefined) {
        tempMap[mapped] = colIdx;
        matchedCount++;
      }
    });

    // Resolver columnas ambiguas ("Requerimiento" / "Tarea") según los valores debajo
    const sampleAfter = rawRows.slice(i + 1, i + 16);
    for (const colIdx of ambiguousCols) {
      if (tempMap.ticketCode === undefined && scoreColumnValues(sampleAfter, colIdx, isTicketCodeValue).ratio >= 0.5) {
        tempMap.ticketCode = colIdx;
      } else if (tempMap.title === undefined) {
        tempMap.title = colIdx;
      } else if (tempMap.description === undefined) {
        tempMap.description = colIdx;
      }
    }

    // Aceptar fila de encabezados si tiene ticketCode O al menos 2 encabezados conocidos (ej. Título + Descripción + Prioridad + Estado)
    if (tempMap.ticketCode !== undefined || matchedCount >= 2) {
      headerRowIdx = i;
      colMap = tempMap;
      break;
    }
  }

  const dataStartIdx = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  const sampleRows = rawRows.slice(dataStartIdx, dataStartIdx + 20);
  const maxCols = sampleRows.reduce((m, r) => Math.max(m, (r || []).length), 0);
  const usedCols = new Set(Object.values(colMap));

  // Si hubo encabezados pero faltó detectar ticketCode, inferir desde columnas con códigos (ej. col 0 = RD0077)
  if (headerRowIdx >= 0 && colMap.ticketCode === undefined) {
    let bestCodeCol = -1;
    let bestRatio = 0;
    for (let c = 0; c < maxCols; c++) {
      if (usedCols.has(c)) continue;
      const sc = scoreColumnValues(sampleRows, c, isTicketCodeValue);
      if (sc.nonEmpty > 0 && sc.ratio >= 0.5 && sc.ratio > bestRatio) {
        bestRatio = sc.ratio;
        bestCodeCol = c;
      }
    }
    if (bestCodeCol >= 0) {
      colMap.ticketCode = bestCodeCol;
      usedCols.add(bestCodeCol);
    } else {
      // Si alguna columna ya mapeada por coincidencia débil (ej. "Proyecto RD") contiene en realidad códigos RD0077, reclamarla como ticketCode
      for (let c = 0; c < maxCols; c++) {
        const sc = scoreColumnValues(sampleRows, c, isTicketCodeValue);
        if (sc.nonEmpty > 0 && sc.ratio >= 0.7) {
          for (const key of Object.keys(colMap)) {
            if (colMap[key] === c) delete colMap[key];
          }
          colMap.ticketCode = c;
          usedCols.add(c);
          break;
        }
      }
      if (colMap.ticketCode === undefined) {
        colMap.ticketCode = 0;
        usedCols.add(0);
      }
    }
  }

  // Si NO se detectaron encabezados en absoluto, inferir columnas de manera inteligente por su contenido
  if (headerRowIdx === -1) {
    // 1. Detectar ticketCode (preferir col 0 si tiene códigos)
    for (let c = 0; c < maxCols; c++) {
      const sc = scoreColumnValues(sampleRows, c, isTicketCodeValue);
      if (sc.nonEmpty > 0 && sc.ratio >= 0.5) {
        colMap.ticketCode = c;
        usedCols.add(c);
        break;
      }
    }
    if (colMap.ticketCode === undefined) {
      colMap.ticketCode = 0;
      usedCols.add(0);
    }

    // 2. Detectar prioridad y estado por sus valores reales (High/Normal/Low, In progress/New/Test/Closed...)
    for (let c = 0; c < maxCols; c++) {
      if (usedCols.has(c)) continue;
      const pr = scoreColumnValues(sampleRows, c, isPriorityValue);
      if (pr.nonEmpty > 0 && pr.ratio >= 0.55 && colMap.priority === undefined) {
        colMap.priority = c;
        usedCols.add(c);
        continue;
      }
      const st = scoreColumnValues(sampleRows, c, isStatusValue);
      if (st.nonEmpty > 0 && st.ratio >= 0.55 && colMap.status === undefined) {
        colMap.status = c;
        usedCols.add(c);
        continue;
      }
    }

    // 3. Detectar Empresa o Consultor si coinciden con catálogos reales de la BD
    const companyNorms = companies.map(x => normalizeText(x.name)).filter(Boolean);
    for (let c = 0; c < maxCols; c++) {
      if (usedCols.has(c)) continue;
      if (colMap.companyName === undefined && companyNorms.length > 0) {
        const sc = scoreColumnValues(sampleRows, c, (v) => {
          const n = normalizeText(v);
          return n.length > 1 && n.length <= 50 && companyNorms.some(cn => cn === n || cn.includes(n) || n.includes(cn));
        });
        if (sc.nonEmpty > 0 && sc.ratio >= 0.5) {
          colMap.companyName = c;
          usedCols.add(c);
          continue;
        }
      }
      if (colMap.assignedUserName === undefined && users.length > 0) {
        const sc = scoreColumnValues(sampleRows, c, (v) => Boolean(matchConsultantByAgentName(users, v)));
        if (sc.nonEmpty > 0 && sc.ratio >= 0.5) {
          colMap.assignedUserName = c;
          usedCols.add(c);
          continue;
        }
      }
    }

    // 4. Las columnas de texto restantes a la izquierda pasan a título y descripción (NO a empresa/servicio)
    for (let c = 0; c < maxCols; c++) {
      if (usedCols.has(c)) continue;
      const sc = scoreColumnValues(sampleRows, c, (v) => v.length > 0);
      if (sc.nonEmpty === 0) continue;
      if (colMap.title === undefined) {
        colMap.title = c;
        usedCols.add(c);
      } else if (colMap.description === undefined) {
        colMap.description = c;
        usedCols.add(c);
      }
    }
  } else {
    // Incluso con encabezados, si falta priority o status, detectarlos por contenido en columnas no usadas
    for (let c = 0; c < maxCols; c++) {
      if (usedCols.has(c)) continue;
      if (colMap.priority === undefined) {
        const pr = scoreColumnValues(sampleRows, c, isPriorityValue);
        if (pr.nonEmpty > 0 && pr.ratio >= 0.6) {
          colMap.priority = c;
          usedCols.add(c);
          continue;
        }
      }
      if (colMap.status === undefined) {
        const st = scoreColumnValues(sampleRows, c, isStatusValue);
        if (st.nonEmpty > 0 && st.ratio >= 0.6) {
          colMap.status = c;
          usedCols.add(c);
          continue;
        }
      }
    }
  }

  return { headerRowIdx, dataStartIdx, colMap };
}

async function computeTicketHoursMap(scopeFilter = {}) {
  const reports = await Report.find({
    ...scopeFilter,
    status: { $ne: 'Rechazado' },
    hours: { $gt: 0 }
  })
    .select('ticket description hours userId companyId supportId projectId assignmentId status')
    .lean();

  const hoursMap = {};
  const userSets = {};
  for (const r of reports) {
    const code = extractReportTicketCode(r);
    if (!code) continue;
    const norm = normalizeTicketCode(code);
    if (!hoursMap[norm]) {
      hoursMap[norm] = {
        ticketCode: code,
        totalHours: 0,
        activitiesCount: 0,
        consultantsCount: 0,
        draftHours: 0,
        submittedHours: 0
      };
      userSets[norm] = new Set();
    }
    const hrs = Number(r.hours) || 0;
    hoursMap[norm].totalHours = Number((hoursMap[norm].totalHours + hrs).toFixed(2));
    hoursMap[norm].activitiesCount += 1;
    if (r.userId) userSets[norm].add(r.userId);
    hoursMap[norm].consultantsCount = userSets[norm].size;
    if (r.status === 'Borrador') {
      hoursMap[norm].draftHours = Number((hoursMap[norm].draftHours + hrs).toFixed(2));
    } else {
      hoursMap[norm].submittedHours = Number((hoursMap[norm].submittedHours + hrs).toFixed(2));
    }
  }
  return hoursMap;
}

// GET /api/tickets/template — Descargar plantilla Excel para importar tickets pendientes
router.get('/template', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Solo administradores pueden descargar la plantilla' });
  }

  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Portal ARVIC';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Tickets Pendientes');
    sheet.columns = [
      { header: 'Ticket', key: 'ticket', width: 22 },
      { header: 'Descripcion', key: 'descripcion', width: 42 },
      { header: 'Empresa', key: 'empresa', width: 26 },
      { header: 'Soporte / Proyecto', key: 'servicio', width: 28 },
      { header: 'Consultor', key: 'consultor', width: 24 },
      { header: 'Prioridad', key: 'prioridad', width: 14 },
      { header: 'Estado', key: 'estado', width: 16 }
    ];

    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' }
    };
    sheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    sheet.getRow(1).height = 24;

    sheet.addRow({
      ticket: 'INC-2026-001',
      descripcion: 'Ajuste en reporte de facturacion mensual',
      empresa: 'DOAL',
      servicio: 'Soporte DOAL',
      consultor: '',
      prioridad: 'Alta',
      estado: 'Pendiente'
    });
    sheet.addRow({
      ticket: 'INC-2026-002',
      descripcion: 'Revision de permisos de usuario en modulo SD',
      empresa: 'DOAL',
      servicio: 'Soporte DOAL',
      consultor: '',
      prioridad: 'Media',
      estado: 'Pendiente'
    });

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Plantilla_Tickets_Pendientes_ARVIC.xlsx"');
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('❌ Error generando plantilla Excel de tickets:', error);
    res.status(500).json({ success: false, message: 'No se pudo generar la plantilla Excel' });
  }
});

// GET /api/tickets — Listar tickets pendientes con horas acumuladas
router.get('/', async (req, res) => {
  try {
    const query = {};
    const statusParam = String(req.query.status || '').trim();
    if (statusParam === 'active') {
      query.status = { $in: ['Pendiente', 'En Proceso'] };
    } else if (statusParam && statusParam !== 'all') {
      query.status = statusParam;
    }

    if (req.query.companyId) {
      query.$or = [
        { companyId: req.query.companyId },
        { companyId: null }
      ];
    }

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      query.$and = [
        ...(query.$and || []),
        { $or: [{ companyId: { $in: assignedCompanies } }, { companyId: null }] }
      ];
    }

    const tickets = await PendingTicket.find(query).sort({ status: 1, updatedAt: -1 }).lean();

    // Calcular horas acumuladas por ticket desde los reportes existentes
    const reportScope = {};
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      reportScope.companyId = { $in: assignedCompanies };
    }
    const hoursMap = await computeTicketHoursMap(reportScope);

    const enriched = tickets.map(t => {
      const norm = normalizeTicketCode(t.ticketCode);
      const stats = hoursMap[norm] || { totalHours: 0, activitiesCount: 0, consultantsCount: 0, draftHours: 0, submittedHours: 0 };
      return {
        ...t,
        accumulatedHours: stats.totalHours,
        activitiesCount: stats.activitiesCount,
        consultantsCount: stats.consultantsCount || 0,
        draftHours: stats.draftHours,
        submittedHours: stats.submittedHours
      };
    });

    res.json({
      success: true,
      data: enriched,
      hoursByTicket: hoursMap
    });
  } catch (error) {
    console.error('❌ Error listando tickets pendientes:', error);
    res.status(500).json({ success: false, message: error.message || 'Error cargando tickets' });
  }
});

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanReportDescription(rawDesc) {
  return String(rawDesc || '')
    .replace(/^\[TICKET:[^\]]*\]\s*/i, '')
    .trim();
}

// GET /api/tickets/report-summary — Reporte Consolidado por Tickets / Requerimientos
router.get('/report-summary', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const isPM = isOperationalAdmin(req);
    const assignedCompanies = isPM ? await getAssignedCompanyIds(req) : null;

    const {
      companyId = 'all',
      supportId = 'all',
      ticketStatus = 'all',
      reportStatus = 'all_active',
      startDate = '',
      endDate = ''
    } = req.query || {};

    if (isPM && companyId && companyId !== 'all' && !assignedCompanies.includes(companyId)) {
      return res.json({
        success: true,
        hideFinancials: true,
        kpis: { totalTickets: 0, totalHours: 0, totalActivities: 0, totalConsultants: 0 },
        tickets: [],
        activities: []
      });
    }

    // 1. Filtro de catálogo de tickets
    const ticketQuery = {};
    if (ticketStatus === 'active') {
      ticketQuery.status = { $in: ['Pendiente', 'En Proceso'] };
    } else if (ticketStatus && ticketStatus !== 'all') {
      ticketQuery.status = ticketStatus;
    }

    if (companyId && companyId !== 'all') {
      ticketQuery.$or = [{ companyId }, { companyId: null }];
    } else if (isPM) {
      ticketQuery.$or = [{ companyId: { $in: assignedCompanies } }, { companyId: null }];
    }

    // 2. Filtro de reportes de horas
    const reportQuery = { hours: { $gt: 0 } };
    if (reportStatus === 'approved') {
      reportQuery.status = 'Aprobado';
    } else if (reportStatus === 'approved_validated') {
      reportQuery.status = { $in: ['Aprobado', 'Validado'] };
    } else {
      reportQuery.status = { $nin: ['Rechazado', 'Borrador'] };
    }

    if (companyId && companyId !== 'all') {
      reportQuery.companyId = companyId;
    } else if (isPM) {
      reportQuery.companyId = { $in: assignedCompanies };
    }

    if (supportId && supportId !== 'all') {
      if (supportId.startsWith('prj:')) {
        reportQuery.projectId = supportId.slice(4);
      } else {
        const cleanSup = supportId.startsWith('sup:') ? supportId.slice(4) : supportId;
        reportQuery.supportId = cleanSup;
      }
    }

    if (startDate || endDate) {
      reportQuery.date = {};
      if (startDate && /^\d{4}-\d{2}-\d{2}/.test(startDate)) {
        const [y, m, d] = startDate.split('T')[0].split('-').map(Number);
        reportQuery.date.$gte = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
      }
      if (endDate && /^\d{4}-\d{2}-\d{2}/.test(endDate)) {
        const [y, m, d] = endDate.split('T')[0].split('-').map(Number);
        reportQuery.date.$lte = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
      }
      if (Object.keys(reportQuery.date).length === 0) delete reportQuery.date;
    }

    const [catalogTickets, reports, tarifarios, users, companies, supports, projects, modules] = await Promise.all([
      PendingTicket.find(ticketQuery).lean(),
      Report.find(reportQuery)
        .select('reportId userId assignmentId assignmentType companyId supportId projectId moduleId description title ticket hours date status isOvertime overtimeHours overtimeStatus evidence.name createdAt')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      isPM ? Promise.resolve([]) : Tarifario.find({ isActive: true }).lean(),
      User.find({}).select('userId name').lean(),
      Company.find({}).select('companyId name').lean(),
      Support.find({}).select('supportId name companyId').lean(),
      Project.find({}).select('projectId name companyId').lean(),
      Module.find({}).select('moduleId name').lean()
    ]);

    const userMap = new Map(users.map(u => [u.userId, u.name]));
    const compMap = new Map(companies.map(c => [c.companyId, c.name]));
    const supMap = new Map(supports.map(s => [s.supportId, s.name]));
    const prjMap = new Map(projects.map(p => [p.projectId, p.name]));
    const modMap = new Map(modules.map(m => [m.moduleId, m.name]));
    const tarifaByAsg = new Map(tarifarios.map(t => [t.assignmentId, t]));

    const catalogByCode = new Map();
    catalogTickets.forEach(t => {
      const norm = normalizeTicketCode(t.ticketCode);
      if (norm && !catalogByCode.has(norm)) catalogByCode.set(norm, t);
    });

    const grouped = new Map();
    const globalConsultants = new Set();
    const activities = [];

    // Inicializar tickets del catálogo si el filtro de servicio coincide (o es 'all')
    for (const ct of catalogTickets) {
      if (supportId && supportId !== 'all') {
        if (supportId.startsWith('prj:') && ct.projectId && ct.projectId !== supportId.slice(4)) continue;
        const cleanSup = supportId.startsWith('sup:') ? supportId.slice(4) : supportId;
        if (!supportId.startsWith('prj:') && ct.supportId && ct.supportId !== cleanSup) continue;
      }
      const norm = normalizeTicketCode(ct.ticketCode);
      if (!norm) continue;
      grouped.set(norm, {
        ticketId: ct.ticketId,
        ticketCode: ct.ticketCode,
        title: ct.title || '',
        description: ct.description || '',
        companyId: ct.companyId || null,
        companyName: ct.companyName || (ct.companyId ? (compMap.get(ct.companyId) || ct.companyId) : 'General'),
        serviceName: ct.serviceName || (ct.supportId ? (supMap.get(ct.supportId) || '') : (ct.projectId ? (prjMap.get(ct.projectId) || '') : '')),
        priority: ct.priority || 'Media',
        status: ct.status || 'Pendiente',
        inCatalog: true,
        consultants: new Set(),
        activitiesCount: 0,
        totalHours: 0,
        approvedHours: 0,
        pendingHours: 0,
        consultantCost: 0,
        clientAmount: 0,
        margin: 0
      });
    }

    for (const r of reports) {
      const code = extractReportTicketCode(r);
      if (!code) continue;
      const norm = normalizeTicketCode(code);
      const hrs = Number(r.hours) || 0;
      const uName = userMap.get(r.userId) || r.userId || 'Consultor';
      const cName = compMap.get(r.companyId) || r.companyId || 'General';
      const sName = r.supportId
        ? (supMap.get(r.supportId) || 'Soporte')
        : (r.projectId ? (prjMap.get(r.projectId) || 'Proyecto') : (r.assignmentType === 'task' ? 'Tarea' : 'General'));
      const mName = modMap.get(r.moduleId) || r.moduleId || '';

      // Si el usuario filtró por estado de ticket del catálogo y este ticket no está en ese estado, omitir
      const catDoc = catalogByCode.get(norm);
      if (ticketStatus !== 'all' && !catDoc) continue;

      if (!grouped.has(norm)) {
        grouped.set(norm, {
          ticketId: catDoc?.ticketId || null,
          ticketCode: catDoc?.ticketCode || code,
          title: catDoc?.title || 'Ticket capturado en hoja de tiempo',
          description: catDoc?.description || '',
          companyId: r.companyId || null,
          companyName: cName,
          serviceName: sName,
          priority: catDoc?.priority || 'Media',
          status: catDoc?.status || 'Pendiente',
          inCatalog: Boolean(catDoc),
          consultants: new Set(),
          activitiesCount: 0,
          totalHours: 0,
          approvedHours: 0,
          pendingHours: 0,
          consultantCost: 0,
          clientAmount: 0,
          margin: 0
        });
      }

      const bucket = grouped.get(norm);
      if (!bucket.companyId && r.companyId) {
        bucket.companyId = r.companyId;
        bucket.companyName = cName;
      }
      if (!bucket.serviceName && sName) bucket.serviceName = sName;

      bucket.consultants.add(uName);
      globalConsultants.add(r.userId);
      bucket.activitiesCount += 1;
      bucket.totalHours = Number((bucket.totalHours + hrs).toFixed(2));
      if (r.status === 'Aprobado') bucket.approvedHours = Number((bucket.approvedHours + hrs).toFixed(2));
      else bucket.pendingHours = Number((bucket.pendingHours + hrs).toFixed(2));

      let rowCost = 0;
      let rowClient = 0;
      if (!isPM) {
        let tarifa = tarifaByAsg.get(r.assignmentId);
        if (!tarifa) {
          tarifa = tarifarios.find(t =>
            t.consultorId === r.userId &&
            t.companyId === r.companyId &&
            (t.moduleId === r.moduleId || (t.supportId && t.supportId === r.supportId) || (t.projectId && t.projectId === r.projectId))
          );
        }
        const rateCons = tarifa ? (Number(tarifa.costoConsultor) || 0) : 0;
        const rateCli = tarifa ? (Number(tarifa.costoCliente) || 0) : 0;
        const absorbed = (r.isOvertime && r.overtimeStatus === 'Absorbida Interna')
          ? Math.min(hrs, Math.max(0, Number(r.overtimeHours) || 0))
          : 0;
        const billableHrs = Math.max(0, Number((hrs - absorbed).toFixed(2)));
        rowCost = Number((hrs * rateCons).toFixed(2));
        rowClient = Number((billableHrs * rateCli).toFixed(2));
        bucket.consultantCost = Number((bucket.consultantCost + rowCost).toFixed(2));
        bucket.clientAmount = Number((bucket.clientAmount + rowClient).toFixed(2));
        bucket.margin = Number((bucket.clientAmount - bucket.consultantCost).toFixed(2));
      }

      activities.push({
        reportId: r.reportId,
        date: r.date,
        ticketCode: bucket.ticketCode,
        consultor: uName,
        empresa: cName,
        servicio: sName,
        modulo: mName,
        actividad: cleanReportDescription(r.description) || String(r.title || '').trim() || 'Horas registradas',
        horas: hrs,
        estado: r.status || 'Pendiente',
        evidencias: Array.isArray(r.evidence) ? r.evidence.length : 0
      });
    }

    // Si hay filtro de fechas o soporte activo, mostrar tickets con horas en ese filtro (para no llenar de ceros)
    const hasDateOrServiceFilter = Boolean(startDate || endDate || (supportId && supportId !== 'all'));
    const ticketRows = Array.from(grouped.values())
      .filter(b => !hasDateOrServiceFilter || b.totalHours > 0)
      .map(b => {
        const row = {
          ticketId: b.ticketId,
          ticketCode: b.ticketCode,
          title: b.title,
          description: b.description,
          companyId: b.companyId,
          companyName: b.companyName,
          serviceName: b.serviceName,
          priority: b.priority,
          status: b.status,
          inCatalog: b.inCatalog,
          consultantsCount: b.consultants.size,
          consultantNames: Array.from(b.consultants).join(', ') || 'Sin actividad',
          activitiesCount: b.activitiesCount,
          totalHours: b.totalHours,
          approvedHours: b.approvedHours,
          pendingHours: b.pendingHours
        };
        if (!isPM) {
          row.consultantCost = b.consultantCost;
          row.clientAmount = b.clientAmount;
          row.margin = b.margin;
        }
        return row;
      })
      .sort((a, b) => (b.totalHours - a.totalHours) || String(a.ticketCode).localeCompare(String(b.ticketCode)));

    const totalHours = Number(ticketRows.reduce((s, r) => s + r.totalHours, 0).toFixed(2));
    const totalActivities = ticketRows.reduce((s, r) => s + r.activitiesCount, 0);
    const ticketsWithHours = ticketRows.filter(r => r.totalHours > 0).length;

    const kpis = {
      totalTickets: ticketRows.length,
      ticketsWithHours,
      totalHours,
      totalActivities,
      totalConsultants: globalConsultants.size,
      avgHoursPerTicket: ticketsWithHours > 0 ? Number((totalHours / ticketsWithHours).toFixed(2)) : 0
    };
    if (!isPM) {
      kpis.totalConsultantCost = Number(ticketRows.reduce((s, r) => s + (r.consultantCost || 0), 0).toFixed(2));
      kpis.totalClientAmount = Number(ticketRows.reduce((s, r) => s + (r.clientAmount || 0), 0).toFixed(2));
      kpis.totalMargin = Number((kpis.totalClientAmount - kpis.totalConsultantCost).toFixed(2));
    }

    res.json({
      success: true,
      hideFinancials: isPM,
      kpis,
      tickets: ticketRows,
      activities
    });
  } catch (error) {
    console.error('❌ Error generando reporte consolidado de tickets:', error);
    res.status(500).json({ success: false, message: error.message || 'Error generando reporte de tickets' });
  }
});

// GET /api/tickets/:ticketCode/breakdown — Desglose completo por consultor, fecha y actividad
router.get('/:ticketCode/breakdown', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const rawCode = decodeURIComponent(req.params.ticketCode || '').trim();
    if (!rawCode) {
      return res.status(400).json({ success: false, message: 'Código de ticket requerido' });
    }
    const normCode = normalizeTicketCode(rawCode);
    const exactRx = new RegExp(`^\\s*${escapeRegex(rawCode)}\\s*$`, 'i');
    const legacyPrefixRx = new RegExp(`^\\[TICKET:\\s*${escapeRegex(rawCode)}\\s*\\]`, 'i');

    const reportQuery = {
      status: { $ne: 'Rechazado' },
      hours: { $gt: 0 },
      $or: [
        { ticket: exactRx },
        { description: legacyPrefixRx }
      ]
    };

    const ticketQuery = { ticketCodeNormalized: normCode };

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      reportQuery.companyId = { $in: assignedCompanies };
      ticketQuery.$or = [
        { companyId: { $in: assignedCompanies } },
        { companyId: null }
      ];
    }

    const [ticketDoc, rawReports, users, companies, supports, projects, modules] = await Promise.all([
      PendingTicket.findOne(ticketQuery).lean(),
      Report.find(reportQuery)
        .select('reportId userId assignmentId assignmentType companyId supportId projectId moduleId description title ticket rowId hours date status createdAt evidence.name')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      User.find({}).select('userId name email role').lean(),
      Company.find({}).select('companyId name').lean(),
      Support.find({}).select('supportId name').lean(),
      Project.find({}).select('projectId name').lean(),
      Module.find({}).select('moduleId name').lean()
    ]);

    // Filtrar con la misma función exacta de normalización por si hubo variaciones de espacios/mayúsculas
    const reports = rawReports.filter(r => normalizeTicketCode(extractReportTicketCode(r)) === normCode);

    const userMap = Object.fromEntries(users.map(u => [u.userId, u]));
    const compMap = Object.fromEntries(companies.map(c => [c.companyId, c.name]));
    const supMap = Object.fromEntries(supports.map(s => [s.supportId, s.name]));
    const prjMap = Object.fromEntries(projects.map(p => [p.projectId, p.name]));
    const modMap = Object.fromEntries(modules.map(m => [m.moduleId, m.name]));

    const byConsultantMap = {};
    let totalHours = 0;
    let approvedHours = 0;
    let validatedHours = 0;
    let pendingHours = 0;
    let draftHours = 0;

    const activities = reports.map(r => {
      const hrs = Number(r.hours) || 0;
      const status = r.status || 'Pendiente';
      totalHours = Number((totalHours + hrs).toFixed(2));

      if (status === 'Aprobado') approvedHours = Number((approvedHours + hrs).toFixed(2));
      else if (status === 'Validado') validatedHours = Number((validatedHours + hrs).toFixed(2));
      else if (status === 'Borrador') draftHours = Number((draftHours + hrs).toFixed(2));
      else pendingHours = Number((pendingHours + hrs).toFixed(2));

      const u = userMap[r.userId];
      const userName = u?.name || r.userId || 'Sin asignar';

      if (!byConsultantMap[r.userId]) {
        byConsultantMap[r.userId] = {
          userId: r.userId,
          userName,
          totalHours: 0,
          activitiesCount: 0,
          approvedHours: 0,
          validatedHours: 0,
          pendingHours: 0,
          draftHours: 0
        };
      }
      const cEntry = byConsultantMap[r.userId];
      cEntry.totalHours = Number((cEntry.totalHours + hrs).toFixed(2));
      cEntry.activitiesCount += 1;
      if (status === 'Aprobado') cEntry.approvedHours = Number((cEntry.approvedHours + hrs).toFixed(2));
      else if (status === 'Validado') cEntry.validatedHours = Number((cEntry.validatedHours + hrs).toFixed(2));
      else if (status === 'Borrador') cEntry.draftHours = Number((cEntry.draftHours + hrs).toFixed(2));
      else cEntry.pendingHours = Number((cEntry.pendingHours + hrs).toFixed(2));

      const serviceName = r.supportId
        ? (supMap[r.supportId] || 'Soporte')
        : (r.projectId ? (prjMap[r.projectId] || 'Proyecto') : (r.assignmentType === 'task' ? 'Tarea' : 'General'));

      const evidenceList = Array.isArray(r.evidence) ? r.evidence : [];
      const cleanDesc = cleanReportDescription(r.description) || String(r.title || '').trim() || 'Sin descripción';

      return {
        reportId: r.reportId,
        date: r.date,
        userId: r.userId,
        userName,
        companyId: r.companyId,
        companyName: compMap[r.companyId] || '—',
        assignmentType: r.assignmentType || 'support',
        serviceName,
        moduleName: modMap[r.moduleId] || r.moduleId || '',
        hours: hrs,
        status,
        description: cleanDesc,
        evidenceCount: evidenceList.length,
        evidenceNames: evidenceList.map(e => e?.name || 'Archivo')
      };
    });

    const byConsultant = Object.values(byConsultantMap)
      .sort((a, b) => b.totalHours - a.totalHours)
      .map(c => ({
        ...c,
        sharePercent: totalHours > 0 ? Math.round((c.totalHours / totalHours) * 100) : 0
      }));

    res.json({
      success: true,
      ticket: ticketDoc
        ? {
            ticketId: ticketDoc.ticketId,
            ticketCode: ticketDoc.ticketCode,
            title: ticketDoc.title || '',
            description: ticketDoc.description || '',
            companyName: ticketDoc.companyName || 'General',
            serviceName: ticketDoc.serviceName || '',
            priority: ticketDoc.priority || 'Media',
            status: ticketDoc.status || 'Pendiente'
          }
        : {
            ticketCode: rawCode,
            title: '',
            description: '',
            companyName: activities[0]?.companyName || 'General',
            serviceName: activities[0]?.serviceName || '',
            priority: 'Media',
            status: 'Pendiente'
          },
      summary: {
        totalHours,
        approvedHours,
        validatedHours,
        pendingHours,
        draftHours,
        activitiesCount: activities.length,
        consultantsCount: byConsultant.length
      },
      byConsultant,
      activities
    });
  } catch (error) {
    console.error('❌ Error obteniendo desglose de ticket:', error);
    res.status(500).json({ success: false, message: error.message || 'Error consultando desglose del ticket' });
  }
});

// POST /api/tickets/import-excel — Importar tickets desde Excel (.xlsx) o CSV
router.post('/import-excel', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const {
      fileBase64,
      fileName = 'tickets.xlsx',
      defaultCompanyId = null,
      defaultSupportId = null,
      defaultProjectId = null
    } = req.body || {};
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return res.status(400).json({ success: false, message: 'Debes adjuntar un archivo Excel (.xlsx) o CSV' });
    }

    const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ success: false, message: 'El archivo recibido está vacío' });
    }

    const lowerName = String(fileName || '').toLowerCase();
    let rawRows = [];

    if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt')) {
      let decodedCsv = buffer.toString('utf8');
      if (decodedCsv.includes('\uFFFD')) {
        decodedCsv = buffer.toString('latin1');
      }
      rawRows = parseCsvLines(decodedCsv);
    } else {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      const worksheet = workbook.worksheets[0];
      if (!worksheet) {
        return res.status(400).json({ success: false, message: 'El archivo Excel no contiene hojas válidas' });
      }
      worksheet.eachRow({ includeEmpty: false }, (row) => {
        const vals = [];
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          vals[colNumber - 1] = parseCellText(cell.value);
        });
        if (vals.some(v => v && v.length > 0)) {
          rawRows.push(vals);
        }
      });
    }

    if (rawRows.length === 0) {
      return res.status(400).json({ success: false, message: 'No se encontraron filas con datos en el archivo' });
    }

    // Precargar catálogos para vincular automáticamente Empresa, Soporte, Proyecto y Consultor
    const [companies, supports, projects, users] = await Promise.all([
      Company.find({}).select('companyId name').lean(),
      Support.find({}).select('supportId name companyId').lean(),
      Project.find({}).select('projectId name companyId').lean(),
      User.find({ role: 'consultor' }).select('userId name email').lean()
    ]);

    // Detectar fila de encabezados y mapeo inteligente de columnas (osTicket, Requerimientos, Jira, Excel libre, etc.)
    const { dataStartIdx, colMap } = detectColumnsAndStartRow(rawRows, companies, users);

    const matchByName = (list, rawName) => {
      const target = normalizeText(rawName);
      if (!target) return null;
      return (
        list.find(item => normalizeText(item.name) === target) ||
        list.find(item => normalizeText(item.name).includes(target) || target.includes(normalizeText(item.name))) ||
        null
      );
    };

    const assignedCompanies = isOperationalAdmin(req) ? await getAssignedCompanyIds(req) : null;
    const defaultCompObj = defaultCompanyId ? companies.find(c => c.companyId === defaultCompanyId) : null;
    const defaultSupObj = defaultSupportId ? supports.find(s => s.supportId === defaultSupportId) : null;
    const defaultPrjObj = defaultProjectId ? projects.find(p => p.projectId === defaultProjectId) : null;

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = dataStartIdx; i < rawRows.length; i++) {
      const r = rawRows[i] || [];
      const ticketCode = String(r[colMap.ticketCode] || '').trim();
      if (!ticketCode) {
        skipped++;
        continue;
      }
      // Omitir si se coló una fila de encabezado repetida
      const headerLikeCode = mapHeaderColumn(ticketCode);
      if (headerLikeCode === 'ticketCode' || headerLikeCode === 'ambiguousReq') {
        skipped++;
        continue;
      }

      const ticketCodeNormalized = normalizeTicketCode(ticketCode);
      const rawTitle = colMap.title !== undefined ? String(r[colMap.title] || '').trim() : '';
      let rawDescription = colMap.description !== undefined ? String(r[colMap.description] || '').trim() : '';
      const title = rawTitle || rawDescription;
      let description = (rawTitle && rawDescription && normalizeText(rawTitle) !== normalizeText(rawDescription))
        ? rawDescription
        : '';

      let rawCompany = colMap.companyName !== undefined ? String(r[colMap.companyName] || '').trim() : '';
      let rawService = colMap.serviceName !== undefined ? String(r[colMap.serviceName] || '').trim() : '';
      const helpTopic = colMap.helpTopic !== undefined ? String(r[colMap.helpTopic] || '').trim() : '';
      const department = colMap.department !== undefined ? String(r[colMap.department] || '').trim() : '';
      const requesterName = colMap.requesterName !== undefined ? String(r[colMap.requesterName] || '').trim() : '';
      const externalCreatedAt = colMap.externalCreatedAt !== undefined ? String(r[colMap.externalCreatedAt] || '').trim() : '';
      const isOverdue = colMap.isOverdue !== undefined ? parseBooleanFlag(r[colMap.isOverdue]) : false;
      let rawConsultor = colMap.assignedUserName !== undefined ? String(r[colMap.assignedUserName] || '').trim() : '';
      const rawPriority = colMap.priority !== undefined ? String(r[colMap.priority] || '').trim() : '';
      const rawStatus = colMap.status !== undefined ? String(r[colMap.status] || '').trim() : '';

      // Guardas de sanidad: nunca contaminar Empresa, Servicio o Consultor con valores de prioridad, estado o descripciones largas
      if (rawCompany && (isPriorityValue(rawCompany) || isStatusValue(rawCompany))) {
        rawCompany = '';
      }
      if (rawService && (isPriorityValue(rawService) || isStatusValue(rawService))) {
        rawService = '';
      }
      if (rawConsultor && (isPriorityValue(rawConsultor) || isStatusValue(rawConsultor))) {
        rawConsultor = '';
      }

      const matchedCompFromFile = matchByName(companies, rawCompany);
      if (rawCompany && !matchedCompFromFile && rawCompany.length > 55) {
        if (!description && normalizeText(rawCompany) !== normalizeText(title)) {
          description = rawCompany;
        }
        rawCompany = '';
      }

      const priority = rawPriority ? normalizeTicketPriority(rawPriority) : 'Media';
      const status = rawStatus ? normalizeTicketStatus(rawStatus) : 'Pendiente';

      const matchedComp = matchedCompFromFile || defaultCompObj;
      if (assignedCompanies && matchedComp && !assignedCompanies.includes(matchedComp.companyId)) {
        skipped++;
        continue;
      }

      const companyId = matchedComp ? matchedComp.companyId : null;
      const companyName = matchedComp ? matchedComp.name : (defaultCompObj ? defaultCompObj.name : rawCompany);

      const scopedSupports = companyId ? supports.filter(s => s.companyId === companyId) : supports;
      const scopedProjects = companyId ? projects.filter(p => p.companyId === companyId) : projects;
      const matchedSup = matchByName(scopedSupports, rawService) || matchByName(supports, rawService) || defaultSupObj;
      const matchedPrj = !matchedSup ? (matchByName(scopedProjects, rawService) || matchByName(projects, rawService) || defaultPrjObj) : null;

      const resolvedServiceName = matchedSup?.name || matchedPrj?.name || rawService || department || '';
      const matchedUser = matchConsultantByAgentName(users, rawConsultor);

      const existing = await PendingTicket.findOne({
        ticketCodeNormalized,
        ...(companyId ? { $or: [{ companyId }, { companyId: null }] } : {})
      });

      if (existing) {
        existing.title = title || existing.title;
        existing.description = description;
        existing.companyId = companyId;
        existing.companyName = companyName;
        existing.supportId = matchedSup ? matchedSup.supportId : null;
        existing.projectId = matchedPrj ? matchedPrj.projectId : null;
        existing.serviceName = resolvedServiceName;
        if (helpTopic) existing.helpTopic = helpTopic;
        if (department) existing.department = department;
        if (requesterName) existing.requesterName = requesterName;
        if (externalCreatedAt) existing.externalCreatedAt = externalCreatedAt;
        if (colMap.isOverdue !== undefined) existing.isOverdue = isOverdue;
        existing.assignedUserId = matchedUser ? matchedUser.userId : null;
        existing.assignedUserName = matchedUser ? matchedUser.name : rawConsultor;
        existing.priority = priority;
        existing.status = status;
        existing.importedBy = req.user.userId;
        existing.updatedAt = new Date();
        await existing.save();
        updated++;
      } else {
        const newTicket = new PendingTicket({
          ticketId: `TKT_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
          ticketCode,
          ticketCodeNormalized,
          title,
          description,
          companyId,
          companyName,
          supportId: matchedSup ? matchedSup.supportId : null,
          projectId: matchedPrj ? matchedPrj.projectId : null,
          serviceName: resolvedServiceName,
          helpTopic,
          department,
          requesterName,
          externalCreatedAt,
          isOverdue,
          assignedUserId: matchedUser ? matchedUser.userId : null,
          assignedUserName: matchedUser ? matchedUser.name : rawConsultor,
          priority,
          status,
          source: 'excel',
          importedBy: req.user.userId,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        await newTicket.save();
        created++;
      }
    }

    res.json({
      success: true,
      message: `Importación completada: ${created} creado(s), ${updated} actualizado(s)${skipped ? `, ${skipped} omitido(s)` : ''}.`,
      summary: { created, updated, skipped, total: created + updated, detectedColumns: colMap }
    });
  } catch (error) {
    console.error('❌ Error importando tickets desde Excel:', error);
    res.status(500).json({
      success: false,
      message: 'No se pudo procesar el archivo Excel. Verifica que sea un archivo .xlsx o .csv válido.'
    });
  }
});

// POST /api/tickets — Crear ticket manualmente desde Admin
router.post('/', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const {
      ticketCode,
      title = '',
      companyId = null,
      companyName = '',
      supportId = null,
      projectId = null,
      serviceName = '',
      assignedUserId = null,
      assignedUserName = '',
      priority = 'Media',
      status = 'Pendiente'
    } = req.body || {};

    const cleanCode = String(ticketCode || '').trim();
    if (!cleanCode) {
      return res.status(400).json({ success: false, message: 'El número/código de ticket es requerido' });
    }

    if (isOperationalAdmin(req) && companyId) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(companyId)) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para crear tickets para una empresa no asignada a tu cuenta.'
        });
      }
    }

    const ticketCodeNormalized = normalizeTicketCode(cleanCode);
    const existing = await PendingTicket.findOne({
      ticketCodeNormalized,
      ...(companyId ? { companyId } : { companyId: null })
    });
    if (existing) {
      return res.status(409).json({ success: false, message: `El ticket "${cleanCode}" ya existe en el catálogo.` });
    }

    let resolvedCompanyName = companyName;
    if (companyId && !resolvedCompanyName) {
      const comp = await Company.findOne({ companyId }).select('name').lean();
      if (comp) resolvedCompanyName = comp.name;
    }

    const ticket = new PendingTicket({
      ticketId: `TKT_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      ticketCode: cleanCode,
      ticketCodeNormalized,
      title: String(title || '').trim(),
      companyId: companyId || null,
      companyName: String(resolvedCompanyName || '').trim(),
      supportId: supportId || null,
      projectId: projectId || null,
      serviceName: String(serviceName || '').trim(),
      assignedUserId: assignedUserId || null,
      assignedUserName: String(assignedUserName || '').trim(),
      priority: String(priority || 'Media').trim(),
      status: normalizeTicketStatus(status),
      source: 'manual',
      importedBy: req.user.userId
    });
    await ticket.save();

    res.status(201).json({ success: true, message: 'Ticket agregado correctamente', data: ticket });
  } catch (error) {
    console.error('❌ Error creando ticket pendiente:', error);
    res.status(500).json({ success: false, message: error.message || 'Error creando ticket' });
  }
});

// PUT /api/tickets/:ticketId — Actualizar estado o datos de ticket
router.put('/:ticketId', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const ticket = await PendingTicket.findOne({ ticketId: req.params.ticketId });
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket no encontrado' });
    }

    const { ticketCode, title, companyId, companyName, serviceName, priority, status } = req.body || {};

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (ticket.companyId && !assignedCompanies.includes(ticket.companyId)) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para modificar tickets de esta empresa.'
        });
      }
      if (companyId && !assignedCompanies.includes(companyId)) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para reasignar este ticket a una empresa no asignada.'
        });
      }
    }
    if (ticketCode && String(ticketCode).trim()) {
      ticket.ticketCode = String(ticketCode).trim();
      ticket.ticketCodeNormalized = normalizeTicketCode(ticketCode);
    }
    if (title !== undefined) ticket.title = String(title || '').trim();
    if (companyId !== undefined) ticket.companyId = companyId || null;
    if (companyName !== undefined) ticket.companyName = String(companyName || '').trim();
    if (serviceName !== undefined) ticket.serviceName = String(serviceName || '').trim();
    if (priority !== undefined) ticket.priority = String(priority || 'Media').trim();
    if (status !== undefined) ticket.status = normalizeTicketStatus(status);
    ticket.updatedAt = new Date();

    await ticket.save();
    res.json({ success: true, message: 'Ticket actualizado', data: ticket });
  } catch (error) {
    console.error('❌ Error actualizando ticket:', error);
    res.status(500).json({ success: false, message: error.message || 'Error actualizando ticket' });
  }
});

// POST /api/tickets/bulk-delete — Eliminar múltiples tickets seleccionados
router.post('/bulk-delete', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const ticketIds = Array.isArray(req.body?.ticketIds)
      ? req.body.ticketIds.map(id => String(id || '').trim()).filter(Boolean)
      : [];
    if (ticketIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Debes seleccionar al menos un ticket para eliminar' });
    }

    const filter = { ticketId: { $in: ticketIds } };
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      filter.$or = [
        { companyId: { $in: assignedCompanies } },
        { companyId: null }
      ];
    }

    const result = await PendingTicket.deleteMany(filter);
    res.json({
      success: true,
      deletedCount: result.deletedCount || 0,
      message: `Se eliminaron ${result.deletedCount || 0} ticket(s) correctamente`
    });
  } catch (error) {
    console.error('❌ Error eliminando tickets en lote:', error);
    res.status(500).json({ success: false, message: error.message || 'Error eliminando tickets' });
  }
});

// DELETE /api/tickets/:ticketId — Eliminar ticket
router.delete('/:ticketId', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const ticket = await PendingTicket.findOne({ ticketId: req.params.ticketId });
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket no encontrado' });
    }
    if (isOperationalAdmin(req) && ticket.companyId) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(ticket.companyId)) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para eliminar tickets de esta empresa.'
        });
      }
    }
    await PendingTicket.deleteOne({ ticketId: req.params.ticketId });
    res.json({ success: true, message: 'Ticket eliminado correctamente' });
  } catch (error) {
    console.error('❌ Error eliminando ticket:', error);
    res.status(500).json({ success: false, message: error.message || 'Error eliminando ticket' });
  }
});

router._helpers = {
  mapHeaderColumn,
  detectColumnsAndStartRow,
  normalizeTicketStatus,
  normalizeTicketPriority,
  isPriorityValue,
  isStatusValue,
  isTicketCodeValue
};

module.exports = router;
