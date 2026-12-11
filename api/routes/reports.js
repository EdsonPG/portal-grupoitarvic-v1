const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const User = require('../models/User');
const Project = require('../models/Project');
const Support = require('../models/Support');
const TaskAssignment = require('../models/TaskAssignment');
const TimesheetPermission = require('../models/TimesheetPermission');
const { createAndEmitNotification, notifyAdmins, notifyOperationalAdminsForCompanies, notifyCompanyClients } = require('../utils/notificationService');
const { sendReportStatusEmail } = require('../utils/mailer');
const {
  isSuperAdmin,
  isOperationalAdmin,
  isAnyAdmin,
  getAssignedCompanyIds
} = require('../utils/roleScope');
const {
  getWeekStartFromDateStr,
  isWeekendDateStr,
  addDaysUTC,
  evaluateSubmissionWindow
} = require('../utils/mexicoTime');
const ADMIN_STATUSES = ['Validado', 'Aprobado', 'Rechazado'];
const CONSULTOR_EDITABLE_STATUSES = ['Borrador', 'Pendiente', 'Resubmitted'];

async function evaluateOvertimeForReport(reportData) {
  const result = {
    isOvertime: false,
    overtimeHours: 0,
    overtimeStatus: 'Ninguna',
    entityName: '',
    maxHours: 0,
    projectedTotal: 0
  };

  const hours = Number(reportData.hours) || 0;
  if (hours <= 0) return result;

  // Si es una tarea hija de un soporte y no trae supportId explícito, resolver su soporte padre (linkedSupportId)
  let effectiveSupportId = reportData.supportId || null;
  if (!effectiveSupportId && reportData.assignmentType === 'task' && reportData.assignmentId) {
    const taskAssign = await TaskAssignment.findOne({ taskAssignmentId: reportData.assignmentId }).select('linkedSupportId').lean();
    if (taskAssign && taskAssign.linkedSupportId) {
      effectiveSupportId = taskAssign.linkedSupportId;
    }
  }

  let maxHours = 0;
  let entityName = '';
  let scopeFilter = null;

  if (reportData.projectId) {
    const prj = await Project.findOne({ projectId: reportData.projectId }).select('name maxHours').lean();
    if (prj && Number(prj.maxHours) > 0) {
      maxHours = Number(prj.maxHours);
      entityName = prj.name || reportData.projectId;
      scopeFilter = { projectId: reportData.projectId };
    }
  } else if (effectiveSupportId) {
    const sup = await Support.findOne({ supportId: effectiveSupportId }).select('name maxHours').lean();
    if (sup && Number(sup.maxHours) > 0) {
      maxHours = Number(sup.maxHours);
      entityName = sup.name || effectiveSupportId;
      // Incluir horas directas del soporte Y horas de todas sus tareas hijas (linkedSupportId)
      const childTasks = await TaskAssignment.find({ linkedSupportId: effectiveSupportId }).select('taskAssignmentId').lean();
      const childTaskIds = childTasks.map(t => t.taskAssignmentId).filter(Boolean);
      scopeFilter = childTaskIds.length > 0
        ? { $or: [{ supportId: effectiveSupportId }, { assignmentId: { $in: childTaskIds } }] }
        : { supportId: effectiveSupportId };
    }
  }

  if (!scopeFilter || maxHours <= 0) return result;

  const existing = await Report.find({
    ...scopeFilter,
    reportId: { $ne: reportData.reportId },
    status: { $in: ['Pendiente', 'Validado', 'Aprobado', 'Resubmitted'] }
  }).select('hours').lean();

  const consumed = existing.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
  const projectedTotal = consumed + hours;

  if (projectedTotal > maxHours) {
    const overtimeHours = Math.min(hours, projectedTotal - maxHours);
    result.isOvertime = true;
    result.overtimeHours = Number(overtimeHours.toFixed(2));
    result.overtimeStatus = 'Pendiente Autorización';
    result.entityName = entityName;
    result.maxHours = maxHours;
    result.projectedTotal = Number(projectedTotal.toFixed(2));
  }

  return result;
}

function isAdmin(req) {
  return isSuperAdmin(req);
}

function isCliente(req) {
  return req.user?.role === 'cliente';
}

async function cleanupResolvedReportNotifications(affectedReports = [], explicitTimesheetId = null, options = {}) {
  try {
    const Notification = require('../models/Notification');
    const relatedIdsToDelete = new Set();

    if (explicitTimesheetId) relatedIdsToDelete.add(explicitTimesheetId);

    const userWeeks = new Map();
    for (const r of affectedReports) {
      if (!r) continue;
      if (r.reportId) relatedIdsToDelete.add(r.reportId);
      const dateStr = String(r.reportDate || (r.date ? new Date(r.date).toISOString() : '')).split('T')[0];
      const wkStart = getWeekStartFromDateStr(dateStr);
      if (r.userId && wkStart) {
        userWeeks.set(`${r.userId}_${wkStart}`, { userId: r.userId, weekStart: wkStart });
      }
    }

    const activePendingStatuses = options.onlyForUserId
      ? ['Pendiente', 'Resubmitted']
      : ['Pendiente', 'Resubmitted', 'Validado'];

    // Si una semana ya no tiene reportes pendientes de atender, eliminar también la notificación consolidada del timesheet (ts_...)
    for (const { userId, weekStart } of userWeeks.values()) {
      const weekEnd = addDaysUTC(weekStart, 6);
      const stillPending = await Report.exists({
        userId,
        date: {
          $gte: new Date(`${weekStart}T00:00:00.000Z`),
          $lte: new Date(`${weekEnd}T23:59:59.999Z`)
        },
        status: { $in: activePendingStatuses }
      });
      if (!stillPending) {
        relatedIdsToDelete.add(`ts_${userId}_${weekStart.replace(/-/g, '')}`);
      }
    }

    if (relatedIdsToDelete.size > 0) {
      const notifQuery = {
        type: { $in: options.onlyForUserId ? ['report_created', 'report_resubmitted'] : ['report_created', 'report_resubmitted', 'report_validated'] },
        relatedId: { $in: Array.from(relatedIdsToDelete) }
      };
      if (options.onlyForUserId) {
        notifQuery.userId = options.onlyForUserId;
      }
      await Notification.deleteMany(notifQuery);
    }
  } catch (err) {
    console.warn('Advertencia limpiando notificaciones de reportes resueltos:', err.message);
  }
}

function sanitizeReportForRole(req, report) {
  if (!report) return report;
  const doc = typeof report.toObject === 'function' ? report.toObject() : { ...report };
  if (!isAnyAdmin(req)) {
    // Regla de negocio: nunca exponer campos de horas extras ni límites de bolsa a consultores/clientes
    delete doc.isOvertime;
    delete doc.overtimeHours;
    delete doc.overtimeStatus;
    delete doc.overtimeNote;
    delete doc.overtimeResolvedBy;
    delete doc.overtimeResolvedAt;
  }
  if (isCliente(req)) {
    // Regla de privacidad: Ocultar ID de consultores para proteger privacidad interna
    delete doc.userId;
  }
  return doc;
}

function ownsReport(req, report) {
  if (isCliente(req)) {
    return report?.companyId === req.user?.companyId;
  }
  return report?.userId === req.user?.userId;
}

function applyReportFilters(req, query, options = {}) {
  const allowedFilters = options.allowUserFilter
    ? ['userId', 'companyId', 'assignmentId', 'assignmentType', 'status']
    : ['companyId', 'assignmentId', 'assignmentType', 'status'];

  allowedFilters.forEach(filter => {
    if (req.query[filter]) {
      query[filter] = req.query[filter];
    }
  });
  return query;
}

async function findScopedReport(req, reportId) {
  const report = await Report.findOne({ reportId });
  if (!report) return null;

  if (isSuperAdmin(req)) {
    return report;
  }

  if (isOperationalAdmin(req)) {
    const assignedCompanies = await getAssignedCompanyIds(req);
    if (!assignedCompanies.includes(report.companyId)) {
      const error = new Error('No tienes permisos para acceder a reportes de esta empresa');
      error.statusCode = 403;
      throw error;
    }
    return report;
  }

  if (!ownsReport(req, report)) {
    const error = new Error('No tienes permisos para acceder a este reporte');
    error.statusCode = 403;
    throw error;
  }

  return report;
}

function mergeDeferredEvidence(incomingEvidence, existingEvidence = []) {
  if (!Array.isArray(incomingEvidence)) return existingEvidence;
  const existingArr = Array.isArray(existingEvidence) ? existingEvidence : [];
  const merged = [];
  const usedIndices = new Set();

  for (const item of incomingEvidence) {
    if (!item) continue;
    if (item.url && String(item.url).trim() !== '') {
      merged.push(item);
      continue;
    }
    // Evidencia diferida (stub sin url base64): restaurar url original desde MongoDB
    const itemId = item._id ? String(item._id) : null;
    let matchIdx = -1;
    if (itemId) {
      matchIdx = existingArr.findIndex((ex, idx) => !usedIndices.has(idx) && ex && ex.url && ex._id && String(ex._id) === itemId);
    }
    if (matchIdx === -1 && item.name) {
      matchIdx = existingArr.findIndex((ex, idx) => !usedIndices.has(idx) && ex && ex.url && ex.name === item.name && (!item.size || ex.size === item.size));
    }
    if (matchIdx === -1 && item.name) {
      matchIdx = existingArr.findIndex((ex, idx) => !usedIndices.has(idx) && ex && ex.url && ex.name === item.name);
    }
    if (matchIdx === -1) {
      matchIdx = existingArr.findIndex((ex, idx) => !usedIndices.has(idx) && ex && ex.url);
    }
    if (matchIdx !== -1) {
      usedIndices.add(matchIdx);
      const match = existingArr[matchIdx];
      merged.push({
        _id: match._id,
        name: item.name || match.name,
        url: match.url,
        mimeType: item.mimeType || match.mimeType || '',
        size: item.size || match.size || 0,
        uploadedAt: match.uploadedAt || item.uploadedAt || new Date()
      });
    }
  }
  return merged;
}

// GET todos los reportes (excluye base64 evidence.url en listados masivos salvo ?includeEvidence=true)
router.get('/', async (req, res) => {
  try {
    let query;
    if (isSuperAdmin(req)) {
      query = applyReportFilters(req, {}, { allowUserFilter: true });
    } else if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      query = applyReportFilters(req, {}, { allowUserFilter: true });
      if (query.companyId) {
        if (!assignedCompanies.includes(query.companyId)) {
          return res.json({ success: true, data: [] });
        }
      } else {
        query.companyId = { $in: assignedCompanies };
      }
    } else if (isCliente(req)) {
      query = applyReportFilters(req, { companyId: req.user.companyId, status: { $ne: 'Borrador' } });
    } else {
      query = applyReportFilters(req, { userId: req.user.userId });
    }

    const includeEvidence = req.query.includeEvidence === 'true';
    const reportsQuery = Report.find(query).sort({ date: -1 });
    if (!includeEvidence) reportsQuery.select('-evidence.url');
    const reports = await reportsQuery;

    if (!isAnyAdmin(req)) {
      const sanitized = reports.map(r => sanitizeReportForRole(req, r));
      return res.json({ success: true, data: sanitized });
    }

    res.json({ success: true, data: reports });
  } catch (error) {
    console.error('❌ Error obteniendo reportes:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST lote de evidencias bajo demanda para un conjunto de reportIds (respetando alcance por rol)
router.post('/evidences-batch', async (req, res) => {
  try {
    const rawIds = Array.isArray(req.body?.reportIds) ? req.body.reportIds : [];
    const reportIds = [...new Set(rawIds.map(id => String(id || '').trim()).filter(Boolean))].slice(0, 60);
    if (reportIds.length === 0) {
      return res.json({ success: true, data: {} });
    }

    const query = { reportId: { $in: reportIds } };
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      query.companyId = { $in: assignedCompanies };
    } else if (isCliente(req)) {
      query.companyId = req.user.companyId;
      query.status = { $ne: 'Borrador' };
    } else if (!isSuperAdmin(req)) {
      query.userId = req.user.userId;
    }

    const docs = await Report.find(query).select('reportId evidence').lean();
    const map = {};
    docs.forEach(d => {
      map[d.reportId] = Array.isArray(d.evidence) ? d.evidence : [];
    });

    res.json({ success: true, data: map });
  } catch (error) {
    console.error('❌ Error obteniendo lote de evidencias:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Helper para generar siglas de serie documental (Cliente o Proyecto)
function generateAcronym(name, minLen = 3, maxLen = 4) {
  if (!name) return 'GEN';
  const clean = name.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s]/g, ' ').trim();
  const words = clean.split(/\s+/).filter(w => !['a', 'de', 'del', 'la', 'el', 'los', 'las', 'y', 'o', 'en', 'para', 'por'].includes(w.toLowerCase()));
  if (words.length >= minLen) {
    return words.slice(0, maxLen).map(w => w.charAt(0).toUpperCase()).join('');
  }
  const single = words.join('').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return single.substring(0, maxLen).padEnd(minLen, 'X');
}

// GET siguiente ticket consecutivo por cliente y proyecto/soporte (Serie Documental)
router.get('/next-ticket', async (req, res) => {
  try {
    const { companyId, assignmentId, projectId, supportId, assignmentType } = req.query;

    const Company = require('../models/Company');
    const Project = require('../models/Project');
    const Support = require('../models/Support');

    let clientCode = 'CLI';
    let projectCode = 'PRJ';

    // 1. Siglas de Cliente
    if (companyId) {
      const comp = await Company.findOne({ companyId });
      if (comp && comp.name) {
        clientCode = generateAcronym(comp.name, 3, 4);
      }
    }

    // 2. Siglas de Proyecto, Soporte o Tarea
    if (projectId) {
      const prj = await Project.findOne({ projectId });
      if (prj && prj.name) {
        projectCode = generateAcronym(prj.name, 3, 4);
      } else {
        projectCode = 'PRJ';
      }
    } else if (supportId || assignmentType === 'support') {
      if (supportId) {
        const sup = await Support.findOne({ supportId });
        if (sup && sup.name) {
          projectCode = generateAcronym(sup.name, 3, 4);
        } else {
          projectCode = 'SUP';
        }
      } else {
        projectCode = 'SUP';
      }
    } else if (assignmentType === 'task') {
      projectCode = 'TSK';
    }

    const seriesPrefix = `${clientCode}-${projectCode}`;

    // 3. Buscar el consecutivo más alto en Report
    const filter = {};
    if (companyId) filter.companyId = companyId;
    if (projectId) filter.projectId = projectId;
    else if (supportId) filter.supportId = supportId;
    else if (assignmentId) filter.assignmentId = assignmentId;

    const reports = await Report.find(filter).select('ticket description').lean();

    let maxSeq = 0;
    reports.forEach(r => {
      if (r.ticket) {
        const m = r.ticket.match(new RegExp(`^${seriesPrefix}-(\\d+)`, 'i'));
        if (m) {
          const num = parseInt(m[1], 10);
          if (num > maxSeq) maxSeq = num;
        }
      }
      if (r.description) {
        const m = r.description.match(new RegExp(`\\[TICKET:${seriesPrefix}-(\\d+)\\]|^${seriesPrefix}-(\\d+)`, 'i'));
        if (m) {
          const num = parseInt(m[1] || m[2], 10);
          if (num > maxSeq) maxSeq = num;
        }
      }
    });

    const nextSeq = maxSeq + 1;
    const nextTicket = `${seriesPrefix}-${String(nextSeq).padStart(4, '0')}`;

    return res.json({
      success: true,
      nextTicket,
      seriesPrefix,
      nextSequence: nextSeq
    });
  } catch (error) {
    console.error('Error generando siguiente ticket:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET reporte por ID
router.get('/:id', async (req, res) => {
  try {
    const report = await findScopedReport(req, req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }
    res.json({ success: true, data: sanitizeReportForRole(req, report) });
  } catch (error) {
    console.error('❌ Error obteniendo reporte:', error);
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

// GET reportes por usuario
router.get('/user/:userId', async (req, res) => {
  try {
    if (!isAnyAdmin(req) && req.user.userId !== req.params.userId) {
      return res.status(403).json({ success: false, message: 'No tienes permisos para consultar reportes de este usuario' });
    }

    const filter = { userId: req.params.userId };
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      filter.companyId = { $in: assignedCompanies };
    }

    const includeEvidence = req.query.includeEvidence === 'true';
    const userReportsQuery = Report.find(filter).sort({ date: -1 });
    if (!includeEvidence) userReportsQuery.select('-evidence.url');
    const reports = await userReportsQuery;
    const data = isAnyAdmin(req) ? reports : reports.map(r => sanitizeReportForRole(req, r));
    res.json({ success: true, data });
  } catch (error) {
    console.error('❌ Error obteniendo reportes del usuario:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET reportes por compañía
router.get('/company/:companyId', async (req, res) => {
  try {
    if (!isAnyAdmin(req)) {
      return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
    }

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(req.params.companyId)) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para consultar reportes de esta empresa' });
      }
    }

    const includeEvidence = req.query.includeEvidence === 'true';
    const compReportsQuery = Report.find({ companyId: req.params.companyId }).sort({ date: -1 });
    if (!includeEvidence) compReportsQuery.select('-evidence.url');
    const reports = await compReportsQuery;
    res.json({ success: true, data: reports });
  } catch (error) {
    console.error('❌ Error obteniendo reportes de la compañía:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear reporte
router.post('/', async (req, res) => {
  if (isCliente(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Los clientes tienen acceso de solo lectura' });
  }

  try {
    const suppressNotification = Boolean(req.body && req.body.suppressNotification);
    const sourceDraftReportId = req.body && req.body.sourceDraftReportId ? String(req.body.sourceDraftReportId).trim() : null;
    const reportData = { ...req.body };
    delete reportData.suppressNotification;
    delete reportData.sourceDraftReportId;

    if (!isAdmin(req)) {
      if (reportData.userId && reportData.userId !== req.user.userId) {
        return res.status(403).json({ success: false, message: 'No puedes crear reportes para otro usuario' });
      }

      if (reportData.status && ADMIN_STATUSES.includes(reportData.status)) {
        return res.status(403).json({ success: false, message: 'No puedes crear reportes con estado administrativo' });
      }

      reportData.userId = req.user.userId;
    }
    
    console.log('📥 Datos recibidos para crear reporte:', reportData);
    
    if (!reportData.reportId) {
      return res.status(400).json({ 
        success: false, 
        message: 'El campo reportId es requerido' 
      });
    }

    const existingReport = await Report.findOne({ reportId: reportData.reportId });
    
    if (existingReport) {
      return res.status(400).json({ 
        success: false, 
        message: 'Ya existe un reporte con ese ID' 
      });
    }

    // Prevención de duplicidad de reportes (Doble clic o duplicado idéntico)
    if (reportData.date && reportData.hours) {
      const targetDate = new Date(reportData.date);
      const startOfDay = new Date(targetDate);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setUTCHours(23, 59, 59, 999);

      // 1. Detectar doble clic inmediato (mismo usuario, asignación, fila/rowId, fecha, horas y descripción en los últimos 6 segundos)
      const sixSecondsAgo = new Date(Date.now() - 6000);
      const recentFilter = {
        userId: reportData.userId,
        assignmentId: reportData.assignmentId,
        date: { $gte: startOfDay, $lte: endOfDay },
        hours: Number(reportData.hours),
        description: reportData.description || '',
        createdAt: { $gte: sixSecondsAgo }
      };
      if (reportData.rowId) {
        recentFilter.rowId = reportData.rowId;
      }
      const recentSubmission = await Report.findOne(recentFilter);

      if (recentSubmission) {
        return res.status(409).json({
          success: false,
          message: 'Solicitud duplicada detectada. Tu reporte ya fue registrado exitosamente hace un instante.',
          reportId: recentSubmission.reportId
        });
      }

      // 1b. Idempotencia en reintentos de envío semanal: evitar duplicar un reporte ya enviado de la misma fila/día/horas/descripción
      if (reportData.status && reportData.status !== 'Borrador' && reportData.rowId) {
        const existingSubmittedSameRow = await Report.findOne({
          userId: reportData.userId,
          assignmentId: reportData.assignmentId,
          rowId: reportData.rowId,
          date: { $gte: startOfDay, $lte: endOfDay },
          hours: Number(reportData.hours),
          description: reportData.description || '',
          status: { $in: ['Pendiente', 'Resubmitted', 'Validado', 'Aprobado'] }
        });
        if (existingSubmittedSameRow) {
          // Limpiar borrador redundante si existía para la misma fila/día ya enviada
          if (sourceDraftReportId) {
            await Report.deleteOne({ reportId: sourceDraftReportId, userId: reportData.userId, status: 'Borrador' }).catch(() => {});
          }
          console.log(`🔁 Idempotencia: reporte ya enviado previamente (${existingSubmittedSameRow.reportId}), evitando duplicado.`);
          return res.status(200).json({
            success: true,
            deduplicated: true,
            message: 'Este reporte ya había sido registrado previamente.',
            data: sanitizeReportForRole(req, existingSubmittedSameRow)
          });
        }
      }

      // 2. Detectar borrador preexistente de LA MISMA FILA (rowId) o sourceDraftReportId en la misma fecha
      // Nota: Se permiten múltiples filas/actividades diferentes para la misma asignación el mismo día.
      let duplicateReport = null;
      if (sourceDraftReportId) {
        duplicateReport = await Report.findOne({
          reportId: sourceDraftReportId,
          userId: reportData.userId,
          status: 'Borrador'
        });
      }
      if (!duplicateReport && reportData.rowId) {
        duplicateReport = await Report.findOne({
          userId: reportData.userId,
          rowId: reportData.rowId,
          date: { $gte: startOfDay, $lte: endOfDay },
          status: 'Borrador'
        });
      }
      if (!duplicateReport && reportData.status === 'Borrador') {
        duplicateReport = await Report.findOne({
          userId: reportData.userId,
          assignmentId: reportData.assignmentId,
          date: { $gte: startOfDay, $lte: endOfDay },
          status: 'Borrador',
          ticket: reportData.ticket || ''
        });
      }

      if (duplicateReport && (duplicateReport.status === 'Borrador' || reportData.status === 'Borrador')) {
          const previousStatus = duplicateReport.status;
          const nextStatus = reportData.status || duplicateReport.status;
          const nextHours = Number(reportData.hours);
          const nextDesc = reportData.description !== undefined ? reportData.description : duplicateReport.description;
          const nextEvidence = Array.isArray(reportData.evidence)
            ? mergeDeferredEvidence(reportData.evidence, duplicateReport.evidence)
            : duplicateReport.evidence;

          // Validar límite de 24h diarias excluyendo las horas anteriores de este mismo borrador
          const otherDayReports = await Report.find({
            userId: reportData.userId,
            reportId: { $ne: duplicateReport.reportId },
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $ne: 'Rechazado' }
          }).select('hours').lean();
          const otherDayHours = otherDayReports.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
          if (otherDayHours + nextHours > 24) {
            return res.status(400).json({
              success: false,
              message: `El total de horas acumuladas para esta fecha (${otherDayHours}h registradas + ${nextHours}h = ${otherDayHours + nextHours}h) excede el límite máximo de 24 horas diarias.`
            });
          }

          // Reglas operativas de consultor al actualizar/enviar borrador
          const dateStrISO = String(reportData.reportDate || reportData.date || duplicateReport.date?.toISOString?.() || '').split('T')[0];
          const weekStartStr = getWeekStartFromDateStr(dateStrISO);
          const weekPerm = weekStartStr
            ? await TimesheetPermission.findOne({ userId: reportData.userId, weekStart: weekStartStr }).lean()
            : null;

          if (!isAdmin(req)) {
            if (isWeekendDateStr(dateStrISO) && !(weekPerm && weekPerm.allowWeekend)) {
              return res.status(403).json({
                success: false,
                message: 'La captura en sábado y domingo está bloqueada por defecto. Solicita permiso de fin de semana al Administrador.'
              });
            }
            if (nextStatus !== 'Borrador' && nextHours > 0) {
              const cleanDesc = String(nextDesc || '').replace(/^\[TICKET:.*?\]\s*/i, '').trim();
              const hasValidEvidence = Array.isArray(nextEvidence) && nextEvidence.some(ev => ev && ev.url);
              if (!cleanDesc) {
                return res.status(400).json({
                  success: false,
                  message: 'Debes capturar la descripción/detalle de actividades antes de enviar horas a revisión.'
                });
              }
              if (!hasValidEvidence) {
                return res.status(400).json({
                  success: false,
                  message: 'Debes adjuntar al menos un archivo o captura de evidencia antes de enviar horas a revisión.'
                });
              }
              const weekEndStr = addDaysUTC(weekStartStr, 6);
              const hasRejectedInWeek = await Report.exists({
                userId: reportData.userId,
                date: {
                  $gte: new Date(`${weekStartStr}T00:00:00.000Z`),
                  $lte: new Date(`${weekEndStr}T23:59:59.999Z`)
                },
                status: 'Rechazado'
              });
              if (!hasRejectedInWeek) {
                const win = evaluateSubmissionWindow(weekStartStr, weekPerm);
                if (!win.canSubmit) {
                  return res.status(403).json({
                    success: false,
                    code: win.isBeforeFriday ? 'BEFORE_FRIDAY' : 'WEEK_EXPIRED',
                    message: win.reason
                  });
                }
                if (win.isLate) duplicateReport.isLateSubmission = true;
              }
            }
          }

          console.log(`📝 Actualizando borrador existente de la misma fila: ${duplicateReport.reportId}`);
          // Si el borrador se está promoviendo a reporte definitivo (Pendiente/etc.), asignar su reportId definitivo de forma atómica
          if (
            previousStatus === 'Borrador' &&
            nextStatus !== 'Borrador' &&
            String(duplicateReport.reportId || '').startsWith('rep_draft_') &&
            reportData.reportId &&
            !String(reportData.reportId).startsWith('rep_draft_')
          ) {
            duplicateReport.reportId = reportData.reportId;
          }
          duplicateReport.hours = nextHours;
          if (reportData.assignmentId) duplicateReport.assignmentId = reportData.assignmentId;
          if (reportData.assignmentType) duplicateReport.assignmentType = reportData.assignmentType;
          if (reportData.companyId) duplicateReport.companyId = reportData.companyId;
          if (reportData.moduleId) duplicateReport.moduleId = reportData.moduleId;
          if (reportData.supportId !== undefined) duplicateReport.supportId = reportData.supportId;
          if (reportData.projectId !== undefined) duplicateReport.projectId = reportData.projectId;
          if (reportData.description !== undefined) duplicateReport.description = reportData.description;
          if (reportData.title !== undefined) duplicateReport.title = reportData.title;
          if (reportData.ticket !== undefined) duplicateReport.ticket = reportData.ticket;
          if (reportData.rowId !== undefined) duplicateReport.rowId = reportData.rowId;
          if (reportData.isAdditionalSubmission !== undefined) duplicateReport.isAdditionalSubmission = Boolean(reportData.isAdditionalSubmission);
          if (Array.isArray(reportData.evidence)) duplicateReport.evidence = nextEvidence;
          if (reportData.status) duplicateReport.status = reportData.status;
          duplicateReport.updatedAt = new Date();

          // Si el borrador se envía a revisión, evaluar horas extras silenciosamente
          let draftOvertimeMeta = null;
          if (duplicateReport.status !== 'Borrador' && Number(duplicateReport.hours) > 0) {
            draftOvertimeMeta = await evaluateOvertimeForReport({
              reportId: duplicateReport.reportId,
              projectId: duplicateReport.projectId,
              supportId: duplicateReport.supportId,
              assignmentType: duplicateReport.assignmentType,
              assignmentId: duplicateReport.assignmentId,
              hours: duplicateReport.hours
            });
            if (draftOvertimeMeta.isOvertime) {
              duplicateReport.isOvertime = true;
              duplicateReport.overtimeHours = draftOvertimeMeta.overtimeHours;
              duplicateReport.overtimeStatus = 'Pendiente Autorización';
            }
          }

          await duplicateReport.save();

          if (draftOvertimeMeta && draftOvertimeMeta.isOvertime) {
            (async () => {
              try {
                const creator = await User.findOne({ userId: duplicateReport.userId }, 'name').lean();
                const creatorName = creator?.name || duplicateReport.userId;
                const dateStrISO = String(reportData.reportDate || duplicateReport.date?.toISOString?.() || '').split('T')[0];
                const wkStart = getWeekStartFromDateStr(dateStrISO);
                const tsId = wkStart ? `ts_${duplicateReport.userId}_${wkStart.replace(/-/g, '')}` : duplicateReport.reportId;

                await notifyAdmins({
                  type: 'system',
                  title: '⚠️ Horas Extras Detectadas',
                  message: `${creatorName} registró +${draftOvertimeMeta.overtimeHours}h extras en "${draftOvertimeMeta.entityName}" (acumulado ${draftOvertimeMeta.projectedTotal}h / límite ${draftOvertimeMeta.maxHours}h). Requiere validación con el cliente.`,
                  relatedId: tsId,
                  actionUrl: 'timesheets-semanales'
                });
              } catch (otErr) {
                console.error('Error notificando horas extras (borrador):', otErr.message);
              }
            })();
          }

          // Emitir SSE en tiempo real
          try {
            const chatRouter = require('./chat');
            if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
              chatRouter.broadcastSSE('timesheet_updated', {
                userId: duplicateReport.userId,
                reportId: duplicateReport.reportId,
                status: duplicateReport.status,
                action: 'update'
              });
            }
          } catch (sseErr) {
            console.error('Error sending SSE for draft update:', sseErr);
          }

          // Si el borrador pasó a estado enviado (ej. Pendiente), disparar notificaciones in-app (salvo envío masivo de timesheet que manda 1 notificación consolidada)
          if (!suppressNotification && previousStatus === 'Borrador' && duplicateReport.status !== 'Borrador') {
            (async () => {
              try {
                const creator = await User.findOne({ userId: duplicateReport.userId }, 'name');
                const creatorName = creator?.name || duplicateReport.userId;
                const serviceName = duplicateReport.title || 'Servicio/Proyecto';

                await notifyAdmins({
                  type: 'report_created',
                  title: 'Nuevo reporte de horas',
                  message: `${creatorName} registró ${duplicateReport.hours}h en "${serviceName}" para revisión.`,
                  relatedId: duplicateReport.reportId,
                  actionUrl: 'reportes'
                });

                if (duplicateReport.companyId) {
                  await notifyCompanyClients(duplicateReport.companyId, {
                    type: 'report_created',
                    title: 'Nuevas horas reportadas',
                    message: `Se han registrado ${duplicateReport.hours}h de servicio en "${serviceName}" para validación.`,
                    relatedId: duplicateReport.reportId,
                    actionUrl: 'horas'
                  });
                }
              } catch (notifErr) {
                console.error('Error disparando notificaciones al enviar borrador:', notifErr.message);
              }
            })();
          }

          return res.status(200).json({
            success: true,
            message: 'Reporte actualizado exitosamente',
            data: sanitizeReportForRole(req, duplicateReport)
          });
      }

      // 3. Validar límite físico de 24 horas diarias por consultor
      const dayReports = await Report.find({
        userId: reportData.userId,
        date: { $gte: startOfDay, $lte: endOfDay },
        status: { $ne: 'Rechazado' }
      });
      const totalDayHours = dayReports.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
      if (totalDayHours + Number(reportData.hours) > 24) {
        return res.status(400).json({
          success: false,
          message: `El total de horas acumuladas para esta fecha (${totalDayHours}h registradas + ${reportData.hours}h nuevas = ${totalDayHours + Number(reportData.hours)}h) excede el límite máximo de 24 horas diarias.`
        });
      }

      // 4. Reglas operativas de fin de semana, ventana de envío y filtro estricto (para consultores)
      const dateStrISO = String(reportData.reportDate || reportData.date).split('T')[0];
      const weekStartStr = getWeekStartFromDateStr(dateStrISO);
      const weekPerm = weekStartStr
        ? await TimesheetPermission.findOne({ userId: reportData.userId, weekStart: weekStartStr }).lean()
        : null;

      if (!isAdmin(req)) {
        // 4a. Bloqueo de fin de semana (Sábado y Domingo) salvo permiso autorizado por Admin
        if (isWeekendDateStr(dateStrISO) && !(weekPerm && weekPerm.allowWeekend)) {
          return res.status(403).json({
            success: false,
            message: 'La captura en sábado y domingo está bloqueada por defecto. Solicita permiso de fin de semana al Administrador.'
          });
        }

        // 4b. Validaciones al enviar a revisión (no Borrador)
        if (reportData.status && reportData.status !== 'Borrador') {
          const cleanDesc = String(reportData.description || '')
            .replace(/^\[TICKET:.*?\]\s*/i, '')
            .trim();
          const hasValidEvidence = Array.isArray(reportData.evidence) && reportData.evidence.some(ev => ev && ev.url);

          if (Number(reportData.hours) > 0 && !cleanDesc) {
            return res.status(400).json({
              success: false,
              message: 'Debes capturar la descripción/detalle de actividades antes de enviar horas a revisión.'
            });
          }

          if (Number(reportData.hours) > 0 && !hasValidEvidence) {
            return res.status(400).json({
              success: false,
              message: 'Debes adjuntar al menos un archivo o captura de evidencia antes de enviar horas a revisión.'
            });
          }

          // Validar ventana semanal en hora de México (salvo si está reenviando una semana rechazada/habilitada para corrección)
          const weekEndStr = addDaysUTC(weekStartStr, 6);
          const hasRejectedInWeek = await Report.exists({
            userId: reportData.userId,
            date: {
              $gte: new Date(`${weekStartStr}T00:00:00.000Z`),
              $lte: new Date(`${weekEndStr}T23:59:59.999Z`)
            },
            status: 'Rechazado'
          });

          if (!hasRejectedInWeek) {
            const win = evaluateSubmissionWindow(weekStartStr, weekPerm);
            if (!win.canSubmit) {
              return res.status(403).json({
                success: false,
                code: win.isBeforeFriday ? 'BEFORE_FRIDAY' : 'WEEK_EXPIRED',
                message: win.reason
              });
            }
            if (win.isLate) {
              reportData.isLateSubmission = true;
            }
          }
        }
      }
    }

    // Si el reporte es de una tarea hija de un soporte, heredar supportId desde linkedSupportId para acumular horas en el soporte padre
    if (reportData.assignmentType === 'task' && !reportData.supportId && reportData.assignmentId) {
      const taskAssign = await TaskAssignment.findOne({ taskAssignmentId: reportData.assignmentId }).select('linkedSupportId').lean();
      if (taskAssign && taskAssign.linkedSupportId) {
        reportData.supportId = taskAssign.linkedSupportId;
      }
    }

    // 5. Cálculo silencioso de Horas Extras (NUNCA bloquea al consultor ni le expone la bolsa)
    let overtimeMeta = null;
    if (reportData.status && reportData.status !== 'Borrador' && Number(reportData.hours) > 0) {
      overtimeMeta = await evaluateOvertimeForReport(reportData);
      if (overtimeMeta.isOvertime) {
        reportData.isOvertime = true;
        reportData.overtimeHours = overtimeMeta.overtimeHours;
        reportData.overtimeStatus = 'Pendiente Autorización';
      }
    }

    // Descartar stubs diferidos huérfanos sin url antes de persistir un reporte nuevo
    // (los borradores existentes en BD ya resolvieron sus evidencias arriba con mergeDeferredEvidence)
    if (Array.isArray(reportData.evidence)) {
      reportData.evidence = reportData.evidence.filter(ev => ev && ev.url && String(ev.url).trim() !== '');
    }

    const report = new Report(reportData);
    await report.save();

    // Si se detectaron horas extras, alertar en segundo plano al Administrador (sin mostrar bolsa al consultor)
    if (overtimeMeta && overtimeMeta.isOvertime) {
      (async () => {
        try {
          const creator = await User.findOne({ userId: report.userId }, 'name').lean();
          const creatorName = creator?.name || report.userId;
          const dateStrISO = String(reportData.reportDate || reportData.date || '').split('T')[0];
          const wkStart = getWeekStartFromDateStr(dateStrISO);
          const tsId = wkStart ? `ts_${report.userId}_${wkStart.replace(/-/g, '')}` : report.reportId;

          const otNotifPayload = {
            type: 'system',
            title: '⚠️ Horas Extras Detectadas',
            message: `${creatorName} registró +${overtimeMeta.overtimeHours}h extras en "${overtimeMeta.entityName}" (acumulado ${overtimeMeta.projectedTotal}h / límite ${overtimeMeta.maxHours}h). Requiere validación con el cliente.`,
            relatedId: tsId,
            actionUrl: 'timesheets-semanales'
          };
          await notifyAdmins(otNotifPayload);
          if (report.companyId) {
            await notifyOperationalAdminsForCompanies([report.companyId], otNotifPayload);
          }
        } catch (otErr) {
          console.error('Error notificando horas extras:', otErr.message);
        }
      })();
    }

    console.log('✅ Reporte creado:', report.reportId);

    // Trigger SSE real-time broadcast
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          userId: report.userId,
          reportId: report.reportId,
          status: report.status,
          action: 'create'
        });
      }
    } catch (sseErr) {
      console.error('Error sending SSE for create report:', sseErr);
    }

    // Disparar notificaciones in-app (omitir por-día si viene de un timesheet semanal que envía una sola notificación consolidada)
    (async () => {
      try {
        if (!suppressNotification && report.status !== 'Borrador') {
          const creator = await User.findOne({ userId: report.userId }, 'name');
          const creatorName = creator?.name || report.userId;
          const serviceName = report.title || 'Servicio/Proyecto';

          const createdPayload = {
            type: 'report_created',
            title: 'Nuevo reporte de horas',
            message: `${creatorName} registró ${report.hours}h en "${serviceName}" para revisión.`,
            relatedId: report.reportId,
            actionUrl: 'reportes'
          };
          await notifyAdmins(createdPayload);
          if (report.companyId) {
            await notifyOperationalAdminsForCompanies([report.companyId], createdPayload);
          }

          if (report.companyId) {
            await notifyCompanyClients(report.companyId, {
              type: 'report_created',
              title: 'Nuevas horas reportadas',
              message: `Se han registrado ${report.hours}h de servicio en "${serviceName}" para validación.`,
              relatedId: report.reportId,
              actionUrl: 'horas'
            });
          }
        }
      } catch (notifErr) {
        console.error('Error disparando notificaciones al crear reporte:', notifErr.message);
      }
    })();

    res.status(201).json({ 
      success: true, 
      message: 'Reporte creado exitosamente',
      data: sanitizeReportForRole(req, report) 
    });
  } catch (error) {
    console.error('❌ Error creando reporte:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al crear reporte' 
    });
  }
});

// PUT actualizar múltiples reportes
router.put('/mass-update', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const { reportIds, status, feedback, preApprovalNote, timesheetId } = req.body;
    
    if (!reportIds || !Array.isArray(reportIds) || reportIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Arreglo de reportIds es requerido' });
    }
    if (!status) {
      return res.status(400).json({ success: false, message: 'El estado es requerido' });
    }

    console.log(`📝 Actualización masiva de reportes. IDs: ${reportIds.length}, Estado: ${status}, Rol: ${req.user.role}`);

    const affectedReports = await Report.find({ reportId: { $in: reportIds } });

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      const unauthorized = affectedReports.filter(r => !assignedCompanies.includes(r.companyId));
      if (unauthorized.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para modificar reportes de empresas que no tienes asignadas.'
        });
      }

      if (!['Validado', 'Rechazado'].includes(status)) {
        return res.status(403).json({
          success: false,
          message: 'El Administrador Operativo solo puede Validar (pre-aprobar) o Rechazar reportes. La Aprobación Final corresponde al Super Administrador.'
        });
      }

      const alreadyFinalApproved = affectedReports.filter(r => r.status === 'Aprobado');
      if (alreadyFinalApproved.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'No puedes modificar reportes que ya cuentan con Aprobación Final del Super Administrador.'
        });
      }
    }

    const lockedReports = affectedReports.filter(r => r.periodLocked || r.billingStatus === 'Cerrado');
    if (lockedReports.length > 0) {
      return res.status(403).json({
        success: false,
        message: `No se pueden modificar ${lockedReports.length} reporte(s) porque pertenecen a periodos cerrados y congelados.`
      });
    }

    const updateData = {
      status,
      updatedAt: new Date()
    };

    if (feedback !== undefined) {
      updateData.feedback = feedback;
    }

    let actorDisplayName = req.user.name || req.user.userId || 'Administrador';
    if (status === 'Validado') {
      const actorDoc = await User.findOne({ userId: req.user.userId }, 'name').lean();
      actorDisplayName = actorDoc?.name || actorDisplayName;
      updateData.preApprovedBy = req.user.userId;
      updateData.preApprovedByName = actorDisplayName;
      updateData.preApprovedAt = new Date();
      if (preApprovalNote !== undefined) {
        updateData.preApprovalNote = String(preApprovalNote || '').trim();
      }
    } else if (status === 'Aprobado') {
      updateData.approvedBy = req.user.userId || 'admin';
      updateData.approvedAt = new Date();
    } else if (status === 'Rechazado') {
      updateData.preApprovedBy = null;
      updateData.preApprovedByName = null;
      updateData.preApprovedAt = null;
    }

    if (status === 'Resubmitted') {
      updateData.resubmittedAt = new Date();
    }

    const result = await Report.updateMany(
      { reportId: { $in: reportIds } },
      { $set: updateData }
    );

    console.log(`✅ Reportes actualizados: ${result.modifiedCount}`);

    // Limpiar notificaciones resueltas según rol y estado
    if (status === 'Validado') {
      await cleanupResolvedReportNotifications(affectedReports, timesheetId, { onlyForUserId: req.user.userId });
    } else if (status === 'Aprobado' || status === 'Rechazado') {
      await cleanupResolvedReportNotifications(affectedReports, timesheetId);
    }

    // Trigger SSE real-time broadcast
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          reportIds,
          status,
          action: 'mass-update'
        });
      }
    } catch (sseErr) {
      console.error('Error sending SSE for mass update:', sseErr);
    }

    // Disparar notificaciones según transición
    (async () => {
      try {
        if (!affectedReports.length) return;

        const userGroups = {};
        affectedReports.forEach(r => {
          if (!userGroups[r.userId]) {
            userGroups[r.userId] = { hours: 0, count: 0, companyIds: new Set(), firstDate: r.date };
          }
          userGroups[r.userId].hours += (r.hours || 0);
          userGroups[r.userId].count += 1;
          if (r.companyId) userGroups[r.userId].companyIds.add(r.companyId);
        });

        // Si el Admin Operativo validó, escalar notificación al Super Administrador para Aprobación Final
        if (status === 'Validado') {
          for (const [uId, group] of Object.entries(userGroups)) {
            const userDoc = await User.findOne({ userId: uId }, 'name').lean();
            const uName = userDoc?.name || uId;
            const dateStr = group.firstDate ? new Date(group.firstDate).toISOString().split('T')[0] : '';
            const wkStart = getWeekStartFromDateStr(dateStr);
            const resolvedTsId = timesheetId || (wkStart ? `ts_${uId}_${wkStart.replace(/-/g, '')}` : reportIds[0]);
            const noteSuffix = updateData.preApprovalNote ? ` Nota: ${updateData.preApprovalNote}` : '';

            await notifyAdmins({
              type: 'report_validated',
              title: 'Timesheet Validado — Aprobación Final',
              message: `${actorDisplayName} validó ${Number(group.hours.toFixed(2))}h (${group.count} registro(s)) de ${uName}. Listo para aprobación final.${noteSuffix}`,
              relatedId: resolvedTsId,
              actionUrl: 'timesheets-semanales'
            });
          }
          return;
        }

        for (const [uId, group] of Object.entries(userGroups)) {
          const userDoc = await User.findOne({ userId: uId }, 'name email');
          const uName = userDoc?.name || uId;
          const uEmail = userDoc?.email;

          const notifType = status === 'Aprobado' ? 'report_approved' : status === 'Rechazado' ? 'report_rejected' : 'system';
          const notifTitle = status === 'Aprobado' ? 'Horas Aprobadas' : 'Reporte con Observaciones';
          const notifMsg = `Se han ${status.toLowerCase()} ${group.hours} hora(s) correspondientes a ${group.count} reporte(s).`;

          await createAndEmitNotification({
            userId: uId,
            type: notifType,
            title: notifTitle,
            message: notifMsg,
            actionUrl: 'horas'
          });

          if (uEmail && (status === 'Aprobado' || status === 'Rechazado')) {
            await sendReportStatusEmail({
              toEmail: uEmail,
              userName: uName,
              status,
              hours: group.hours,
              projectName: `${group.count} reporte(s) evaluados`,
              feedback: feedback || null
            });
          }
        }
      } catch (errMassNotif) {
        console.error('Error enviando notificaciones en mass-update:', errMassNotif.message);
      }
    })();

    res.json({
      success: true,
      message: status === 'Validado'
        ? `${result.modifiedCount} reporte(s) validado(s) y enviados al Super Administrador para aprobación final`
        : `${result.modifiedCount} reportes actualizados exitosamente`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('❌ Error en actualización masiva:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error en actualización masiva'
    });
  }
});

// PUT nota operativa sobre horas extras (Admin Operativo o Super Admin — NO resuelve decisión económica)
router.put('/overtime-note', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const { reportIds, note, timesheetId } = req.body;
    if (!Array.isArray(reportIds) || reportIds.length === 0) {
      return res.status(400).json({ success: false, message: 'reportIds es requerido' });
    }

    const cleanNote = String(note || '').trim();
    if (!cleanNote) {
      return res.status(400).json({ success: false, message: 'Escribe una nota operativa para el Super Administrador' });
    }

    const affected = await Report.find({ reportId: { $in: reportIds } });
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      const unauthorized = affected.filter(r => !assignedCompanies.includes(r.companyId));
      if (unauthorized.length > 0) {
        return res.status(403).json({ success: false, message: 'No tienes permisos sobre reportes de esta empresa' });
      }
    }

    const actorDoc = await User.findOne({ userId: req.user.userId }, 'name').lean();
    const actorName = actorDoc?.name || req.user.userId || 'Admin Operativo';
    const labeledNote = `[${actorName}]: ${cleanNote}`;

    const result = await Report.updateMany(
      { reportId: { $in: reportIds } },
      {
        $set: {
          preApprovalNote: labeledNote,
          overtimeNote: labeledNote,
          updatedAt: new Date()
        }
      }
    );

    if (isOperationalAdmin(req) && affected.length > 0) {
      const consultorDoc = await User.findOne({ userId: affected[0].userId }, 'name').lean();
      const cName = consultorDoc?.name || affected[0].userId;
      await notifyAdmins({
        type: 'system',
        title: 'Nota Operativa en Horas Extras',
        message: `${actorName} dejó una observación sobre horas extras de ${cName}: "${cleanNote}"`,
        relatedId: timesheetId || reportIds[0],
        actionUrl: 'timesheets-semanales'
      });
    }

    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          reportIds,
          action: 'overtime-note'
        });
      }
    } catch (sseErr) {}

    res.json({
      success: true,
      message: 'Nota operativa guardada y notificada al Super Administrador',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('❌ Error guardando nota operativa de horas extras:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT resolver decisión de horas extras (Admin: Autorizar con cliente, Absorber interno, o Rechazar)
router.put('/overtime-decision', async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const { reportIds, decision, note, expandMaxHours, timesheetId } = req.body;
    const allowedDecisions = ['Autorizada Cliente', 'Absorbida Interna', 'Rechazada'];

    if (!Array.isArray(reportIds) || reportIds.length === 0) {
      return res.status(400).json({ success: false, message: 'reportIds es requerido' });
    }
    if (!allowedDecisions.includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decisión de horas extras inválida' });
    }

    const affected = await Report.find({ reportId: { $in: reportIds } });
    const locked = affected.filter(r => r.periodLocked || r.billingStatus === 'Cerrado');
    if (locked.length > 0) {
      return res.status(403).json({
        success: false,
        message: 'No es posible modificar reportes pertenecientes a un periodo de facturación cerrado.'
      });
    }

    const updateSet = {
      overtimeStatus: decision,
      overtimeNote: (note || '').trim(),
      overtimeResolvedBy: req.user.userId || 'admin',
      overtimeResolvedAt: new Date(),
      updatedAt: new Date()
    };

    if (decision === 'Rechazada') {
      updateSet.status = 'Rechazado';
      // Regla de negocio: el feedback al consultor nunca debe exponer límites internos de bolsa (maxHours)
      updateSet.feedback = (note || '').trim() || 'Horas adicionales con observaciones por Administración';
    }

    const result = await Report.updateMany(
      { reportId: { $in: reportIds } },
      { $set: updateSet }
    );

    // Si el cliente autorizó ampliar la bolsa de horas, incrementar maxHours solo para reportes que aún NO estaban autorizados (evita doble incremento)
    let expandedTotal = 0;
    if (decision === 'Autorizada Cliente' && expandMaxHours) {
      const projectIncrements = {};
      const supportIncrements = {};
      affected.forEach(r => {
        if (r.overtimeStatus === 'Autorizada Cliente') return;
        const ot = Number(r.overtimeHours) || 0;
        if (ot <= 0) return;
        expandedTotal += ot;
        if (r.projectId) projectIncrements[r.projectId] = (projectIncrements[r.projectId] || 0) + ot;
        else if (r.supportId) supportIncrements[r.supportId] = (supportIncrements[r.supportId] || 0) + ot;
      });

      for (const [pId, inc] of Object.entries(projectIncrements)) {
        await Project.updateOne({ projectId: pId }, { $inc: { maxHours: inc } });
      }
      for (const [sId, inc] of Object.entries(supportIncrements)) {
        await Support.updateOne({ supportId: sId }, { $inc: { maxHours: inc } });
      }
    }

    // Limpiar notificaciones administrativas de "Horas Extras Detectadas" ya atendidas
    try {
      const Notification = require('../models/Notification');
      const relatedIdsToClean = [...reportIds];
      if (timesheetId) relatedIdsToClean.push(timesheetId);
      await Notification.deleteMany({
        type: 'system',
        title: /Horas Extras/i,
        relatedId: { $in: relatedIdsToClean }
      });
    } catch (notifCleanErr) {
      console.warn('Advertencia limpiando notificaciones de horas extras:', notifCleanErr.message);
    }

    // Emitir evento SSE para sincronización en tiempo real
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          reportIds,
          overtimeStatus: decision,
          action: 'overtime-decision'
        });
      }
    } catch (sseErr) {
      console.error('Error sending SSE for overtime-decision:', sseErr);
    }

    // Si se rechazaron las horas, notificar al consultor sin exponer límites de bolsa
    if (decision === 'Rechazada' && affected.length > 0) {
      (async () => {
        try {
          const byUser = {};
          affected.forEach(r => {
            if (!byUser[r.userId]) byUser[r.userId] = 0;
            byUser[r.userId] += Number(r.hours) || 0;
          });
          for (const [uId, hrs] of Object.entries(byUser)) {
            await createAndEmitNotification({
              userId: uId,
              type: 'report_rejected',
              title: 'Reporte con Observaciones',
              message: `Administración devolvió ${hrs} hora(s) para revisión.${updateSet.feedback ? ' Motivo: ' + updateSet.feedback : ''}`,
              relatedId: timesheetId || reportIds[0],
              actionUrl: 'horas'
            });
          }
        } catch (nErr) {
          console.error('Error notificando rechazo de horas:', nErr.message);
        }
      })();
    }

    res.json({
      success: true,
      message: `Decisión de horas extras aplicada (${decision})`,
      modifiedCount: result.modifiedCount,
      expandedHours: Number(expandedTotal.toFixed(2))
    });
  } catch (error) {
    console.error('❌ Error resolviendo horas extras:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT actualizar reporte
router.put('/:id', async (req, res) => {
  if (isCliente(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Los clientes tienen acceso de solo lectura' });
  }

  try {
    const existingReport = await findScopedReport(req, req.params.id);
    if (!existingReport) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }

    if (existingReport.periodLocked || existingReport.billingStatus === 'Cerrado') {
      return res.status(403).json({
        success: false,
        message: 'No es posible modificar este reporte porque pertenece a un periodo de facturación cerrado y congelado.'
      });
    }

    const updates = { ...req.body };

    if (isOperationalAdmin(req)) {
      if (existingReport.status === 'Aprobado') {
        return res.status(403).json({
          success: false,
          message: 'No puedes modificar un reporte que ya cuenta con Aprobación Final del Super Administrador.'
        });
      }
      if (updates.status && !['Validado', 'Rechazado'].includes(updates.status)) {
        return res.status(403).json({
          success: false,
          message: 'El Administrador Operativo solo puede Validar o Rechazar reportes.'
        });
      }
      delete updates.userId;
      delete updates.hours;
      delete updates.companyId;
      if (updates.status === 'Validado') {
        const actorDoc = await User.findOne({ userId: req.user.userId }, 'name').lean();
        updates.preApprovedBy = req.user.userId;
        updates.preApprovedByName = actorDoc?.name || req.user.userId || 'Admin Operativo';
        updates.preApprovedAt = new Date();
      } else if (updates.status === 'Rechazado') {
        updates.preApprovedBy = null;
        updates.preApprovedByName = null;
        updates.preApprovedAt = null;
      }
    } else if (!isSuperAdmin(req)) {
      if (['Aprobado', 'Validado'].includes(existingReport.status)) {
        return res.status(403).json({
          success: false,
          message: 'No puedes modificar un reporte que ya fue validado o aprobado.'
        });
      }
      delete updates.userId;
      delete updates.feedback;

      if (updates.status && !CONSULTOR_EDITABLE_STATUSES.includes(updates.status)) {
        return res.status(403).json({ success: false, message: 'No puedes asignar ese estado al reporte' });
      }
    } else if (updates.status === 'Aprobado') {
      updates.approvedBy = req.user.userId || 'admin';
      updates.approvedAt = new Date();
    }

    if (Array.isArray(updates.evidence)) {
      updates.evidence = mergeDeferredEvidence(updates.evidence, existingReport.evidence);
    }

    updates.updatedAt = new Date();
    
    // Si el reporte se está resubmitiendo, actualizar fecha
    if (updates.status === 'Resubmitted') {
      updates.resubmittedAt = new Date();
    }
    
    console.log('📝 Actualizando reporte:', req.params.id, updates);
    
    const report = await Report.findOneAndUpdate(
      { reportId: req.params.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!report) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }

    console.log('✅ Reporte actualizado');

    // Limpiar notificaciones según estado y rol
    if (isOperationalAdmin(req) && report.status === 'Validado') {
      await cleanupResolvedReportNotifications([report], null, { onlyForUserId: req.user.userId });
    } else if (isAnyAdmin(req) && (report.status === 'Aprobado' || report.status === 'Rechazado')) {
      await cleanupResolvedReportNotifications([report]);
    }

    // Trigger SSE real-time broadcast
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          userId: report.userId,
          reportId: report.reportId,
          status: report.status,
          action: 'update'
        });
      }
    } catch (sseErr) {
      console.error('Error sending SSE for update report:', sseErr);
    }

    // Disparar notificaciones y correos según cambio de estado
    (async () => {
      try {
        const previousStatus = existingReport.status;
        const newStatus = report.status;

        if (previousStatus !== newStatus) {
          const userDoc = await User.findOne({ userId: report.userId }, 'name email');
          const uName = userDoc?.name || report.userId;
          const uEmail = userDoc?.email;
          const serviceName = report.title || 'Servicio';

          if (newStatus === 'Aprobado' || newStatus === 'Rechazado') {
            const notifType = newStatus === 'Aprobado' ? 'report_approved' : 'report_rejected';
            const notifTitle = newStatus === 'Aprobado' ? 'Horas Aprobadas' : 'Reporte con Observaciones';
            const notifMsg = newStatus === 'Aprobado'
              ? `Tu reporte de ${report.hours}h en "${serviceName}" ha sido aprobado.`
              : `Tu reporte de ${report.hours}h en "${serviceName}" fue rechazado. Motivo: ${report.feedback || 'Sin observaciones especificadas.'}`;

            await createAndEmitNotification({
              userId: report.userId,
              type: notifType,
              title: notifTitle,
              message: notifMsg,
              relatedId: report.reportId,
              actionUrl: 'horas'
            });

            if (uEmail) {
              await sendReportStatusEmail({
                toEmail: uEmail,
                userName: uName,
                status: newStatus,
                hours: report.hours,
                projectName: serviceName,
                feedback: report.feedback,
                date: report.date
              });
            }
          } else if (newStatus === 'Validado') {
            await notifyAdmins({
              type: 'report_validated',
              title: 'Reporte Validado — Aprobación Final',
              message: `${report.preApprovedByName || 'Admin Operativo'} validó ${report.hours}h de ${uName} en "${serviceName}". Listo para aprobación final.`,
              relatedId: report.reportId,
              actionUrl: 'timesheets-semanales'
            });
          } else if (newStatus === 'Resubmitted') {
            const resubPayload = {
              type: 'report_resubmitted',
              title: 'Reporte Reenviado',
              message: `${uName} reenvió su reporte de ${report.hours}h en "${serviceName}" para revisión.`,
              relatedId: report.reportId,
              actionUrl: 'reportes'
            };
            await notifyAdmins(resubPayload);
            if (report.companyId) {
              await notifyOperationalAdminsForCompanies([report.companyId], resubPayload);
            }
          }
        }
      } catch (notifSingleErr) {
        console.error('Error disparando notificación en PUT /:id:', notifSingleErr.message);
      }
    })();

    res.json({ 
      success: true, 
      message: 'Reporte actualizado exitosamente',
      data: sanitizeReportForRole(req, report) 
    });
  } catch (error) {
    console.error('❌ Error actualizando reporte:', error);
    res.status(error.statusCode || 400).json({ 
      success: false, 
      message: error.message || 'Error al actualizar reporte' 
    });
  }
});

// DELETE eliminar reporte
router.delete('/:id', async (req, res) => {
  if (isCliente(req) || isOperationalAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: No tienes permisos para eliminar reportes' });
  }

  try {
    console.log('🗑️ Eliminando reporte:', req.params.id);
    
    const existingReport = await findScopedReport(req, req.params.id);
    if (!existingReport) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }

    if (existingReport.periodLocked || existingReport.billingStatus === 'Cerrado') {
      return res.status(403).json({
        success: false,
        message: 'No es posible eliminar este reporte porque pertenece a un periodo de facturación cerrado y congelado.'
      });
    }

    if (!isAdmin(req) && existingReport.status === 'Aprobado') {
      return res.status(403).json({ success: false, message: 'No puedes eliminar reportes aprobados' });
    }

    const report = await Report.findOneAndDelete({ reportId: req.params.id });

    if (!report) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    }
    
    console.log('✅ Reporte eliminado');

    // Trigger SSE real-time broadcast
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          userId: report.userId,
          reportId: report.reportId,
          action: 'delete'
        });
      }
    } catch (sseErr) {
      console.error('Error sending SSE for delete report:', sseErr);
    }
    
    res.json({ 
      success: true, 
      message: 'Reporte eliminado exitosamente' 
    });
  } catch (error) {
    console.error('❌ Error eliminando reporte:', error);
    res.status(error.statusCode || 500).json({ 
      success: false, 
      message: error.message || 'Error al eliminar reporte' 
    });
  }
});

module.exports = router;
