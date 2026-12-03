const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');
const PendingTicket = require('../models/PendingTicket');
const Report = require('../models/Report');
const Company = require('../models/Company');
const Support = require('../models/Support');
const Project = require('../models/Project');
const User = require('../models/User');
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
  if (norm.includes('cerrad') || norm.includes('closed') || norm.includes('resuelt') || norm.includes('resolved') || norm.includes('complet') || norm.includes('terminad')) {
    return 'Cerrado';
  }
  if (norm.includes('proceso') || norm.includes('progreso') || norm.includes('curso') || norm.includes('progress')) {
    return 'En Proceso';
  }
  // Incluye "Abierto", "Open", "Pendiente", "Nuevo", etc.
  return 'Pendiente';
}

function normalizeTicketPriority(rawPriority) {
  const norm = normalizeText(rawPriority);
  if (!norm) return 'Media';
  if (norm.includes('high') || norm.includes('alta') || norm.includes('emerg') || norm.includes('urgen') || norm.includes('crit')) {
    return 'Alta';
  }
  if (norm.includes('low') || norm.includes('baja')) {
    return 'Baja';
  }
  return 'Media';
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

  // Número de ticket / Folio
  if (
    ['ticket', 'no ticket', 'num ticket', 'numero ticket', 'numero de ticket', 'n ticket', 'folio', 'clave', 'codigo', 'id ticket', 'incidente', 'caso', 'id', 'numero', 'number'].includes(norm) ||
    norm.includes('numero de ticket') ||
    norm.includes('ticket number') ||
    norm.includes('folio')
  ) {
    return 'ticketCode';
  }

  // Fecha de creación
  if (norm === 'fecha de creacion' || norm === 'fecha creacion' || norm === 'created' || norm === 'date created') {
    return 'externalCreatedAt';
  }
  if (norm.startsWith('fecha') || norm.includes('ultima actualizacion') || norm.includes('ultima respuesta') || norm.includes('last updated')) {
    return null;
  }

  // Asunto / Título / Descripción
  if (norm === 'asunto' || norm === 'subject' || norm.includes('descrip') || norm.includes('titulo') || norm.includes('actividad') || norm.includes('resumen') || norm.includes('detalle') || norm.includes('concepto') || norm === 'nombre') {
    return 'title';
  }

  // Solicitante ("De" / "From")
  if (norm === 'de' || norm === 'from' || norm.includes('solicitante') || norm.includes('reportado por')) {
    return 'requesterName';
  }

  // Empresa / Cliente
  if (norm.includes('empresa') || norm.includes('cliente') || norm.includes('compania') || norm.includes('razon') || norm.includes('organizacion')) {
    return 'companyName';
  }

  // Temas de ayuda / Help Topic
  if (norm.includes('tema') || norm.includes('help topic') || norm.includes('topic') || norm.includes('categoria')) {
    return 'helpTopic';
  }

  // Departamento
  if (norm === 'departamento' || norm === 'department') {
    return 'department';
  }

  // Soporte / Proyecto / Servicio
  if (norm.includes('soporte') || norm.includes('proyecto') || norm.includes('servicio') || norm.includes('asignacion') || norm.includes('modulo')) {
    return 'serviceName';
  }

  // Agente asignado / Consultor
  if (norm.includes('agente') || norm.includes('consultor') || norm.includes('responsable') || norm === 'asignado' || norm === 'assignee' || norm === 'usuario') {
    return 'assignedUserName';
  }

  // Prioridad
  if (norm.includes('prioridad') || norm.includes('priority') || norm.includes('urgencia') || norm.includes('severidad')) {
    return 'priority';
  }

  // Estado actual
  if (norm.includes('estado') || norm.includes('estatus') || norm.includes('status') || norm.includes('situacion')) {
    return 'status';
  }

  // Atrasado / Overdue
  if (norm === 'atrasado' || norm === 'overdue' || norm === 'vencido') {
    return 'isOverdue';
  }

  return null;
}

async function computeTicketHoursMap(scopeFilter = {}) {
  const reports = await Report.find({
    ...scopeFilter,
    status: { $ne: 'Rechazado' },
    hours: { $gt: 0 }
  })
    .select('ticket description hours companyId supportId projectId assignmentId status')
    .lean();

  const hoursMap = {};
  for (const r of reports) {
    const code = extractReportTicketCode(r);
    if (!code) continue;
    const norm = normalizeTicketCode(code);
    if (!hoursMap[norm]) {
      hoursMap[norm] = {
        ticketCode: code,
        totalHours: 0,
        activitiesCount: 0,
        draftHours: 0,
        submittedHours: 0
      };
    }
    const hrs = Number(r.hours) || 0;
    hoursMap[norm].totalHours = Number((hoursMap[norm].totalHours + hrs).toFixed(2));
    hoursMap[norm].activitiesCount += 1;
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
      const stats = hoursMap[norm] || { totalHours: 0, activitiesCount: 0, draftHours: 0, submittedHours: 0 };
      return {
        ...t,
        accumulatedHours: stats.totalHours,
        activitiesCount: stats.activitiesCount,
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

    // Detectar fila de encabezados (buscar en las primeras 5 filas)
    let headerRowIdx = -1;
    let colMap = {};
    for (let i = 0; i < Math.min(5, rawRows.length); i++) {
      const candidate = rawRows[i];
      const tempMap = {};
      candidate.forEach((cellVal, colIdx) => {
        const mapped = mapHeaderColumn(cellVal);
        if (mapped && tempMap[mapped] === undefined) {
          tempMap[mapped] = colIdx;
        }
      });
      if (tempMap.ticketCode !== undefined) {
        headerRowIdx = i;
        colMap = tempMap;
        break;
      }
    }

    // Si no hubo encabezados reconocidos, asumir columna 0 = Ticket, columna 1 = Descripción, columna 2 = Empresa, columna 3 = Soporte/Proyecto
    let dataStartIdx = 0;
    if (headerRowIdx >= 0) {
      dataStartIdx = headerRowIdx + 1;
    } else {
      colMap = { ticketCode: 0, title: 1, companyName: 2, serviceName: 3, assignedUserName: 4, priority: 5, status: 6 };
      dataStartIdx = 0;
    }

    // Precargar catálogos para vincular automáticamente Empresa, Soporte, Proyecto y Consultor
    const [companies, supports, projects, users] = await Promise.all([
      Company.find({}).select('companyId name').lean(),
      Support.find({}).select('supportId name companyId').lean(),
      Project.find({}).select('projectId name companyId').lean(),
      User.find({ role: 'consultor' }).select('userId name email').lean()
    ]);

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

      const ticketCodeNormalized = normalizeTicketCode(ticketCode);
      const title = colMap.title !== undefined ? String(r[colMap.title] || '').trim() : '';
      const rawCompany = colMap.companyName !== undefined ? String(r[colMap.companyName] || '').trim() : '';
      const rawService = colMap.serviceName !== undefined ? String(r[colMap.serviceName] || '').trim() : '';
      const helpTopic = colMap.helpTopic !== undefined ? String(r[colMap.helpTopic] || '').trim() : '';
      const department = colMap.department !== undefined ? String(r[colMap.department] || '').trim() : '';
      const requesterName = colMap.requesterName !== undefined ? String(r[colMap.requesterName] || '').trim() : '';
      const externalCreatedAt = colMap.externalCreatedAt !== undefined ? String(r[colMap.externalCreatedAt] || '').trim() : '';
      const isOverdue = colMap.isOverdue !== undefined ? parseBooleanFlag(r[colMap.isOverdue]) : false;
      const rawConsultor = colMap.assignedUserName !== undefined ? String(r[colMap.assignedUserName] || '').trim() : '';
      const priority = colMap.priority !== undefined ? normalizeTicketPriority(r[colMap.priority]) : 'Media';
      const status = colMap.status !== undefined ? normalizeTicketStatus(r[colMap.status]) : 'Pendiente';

      const matchedComp = matchByName(companies, rawCompany) || defaultCompObj;
      if (assignedCompanies && matchedComp && !assignedCompanies.includes(matchedComp.companyId)) {
        skipped++;
        continue;
      }

      const companyId = matchedComp ? matchedComp.companyId : null;
      const companyName = matchedComp ? matchedComp.name : rawCompany;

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
        if (title) existing.title = title;
        if (companyId) existing.companyId = companyId;
        if (companyName) existing.companyName = companyName;
        if (matchedSup) existing.supportId = matchedSup.supportId;
        if (matchedPrj) existing.projectId = matchedPrj.projectId;
        if (resolvedServiceName) existing.serviceName = resolvedServiceName;
        if (helpTopic) existing.helpTopic = helpTopic;
        if (department) existing.department = department;
        if (requesterName) existing.requesterName = requesterName;
        if (externalCreatedAt) existing.externalCreatedAt = externalCreatedAt;
        if (colMap.isOverdue !== undefined) existing.isOverdue = isOverdue;
        if (matchedUser) {
          existing.assignedUserId = matchedUser.userId;
          existing.assignedUserName = matchedUser.name;
        } else if (rawConsultor) {
          existing.assignedUserName = rawConsultor;
        }
        existing.priority = priority || existing.priority;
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
      summary: { created, updated, skipped, total: created + updated }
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

module.exports = router;
