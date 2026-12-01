const express = require('express');
const router = express.Router();
const TimesheetPermission = require('../models/TimesheetPermission');
const User = require('../models/User');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const { notifyAdmins, notifyOperationalAdminsForCompanies, createAndEmitNotification } = require('../utils/notificationService');
const { getMexicoNowParts, getWeekStartFromDateStr, addDaysUTC } = require('../utils/mexicoTime');
const {
  isSuperAdmin,
  isOperationalAdmin,
  isAnyAdmin,
  getAssignedCompanyIds,
  getConsultorIdsForCompanies,
  getCompanyIdsForConsultor
} = require('../utils/roleScope');

function isAdmin(req) {
  return isAnyAdmin(req);
}

// GET permisos semanales (Consultor solo ve los suyos; Admin Operativo solo sus consultores; Super Admin todos)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (isSuperAdmin(req)) {
      if (req.query.userId) filter.userId = req.query.userId;
    } else if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      const allowedConsultorIds = await getConsultorIdsForCompanies(assignedCompanies);
      if (req.query.userId) {
        if (!allowedConsultorIds.includes(req.query.userId)) {
          return res.json({ success: true, data: [] });
        }
        filter.userId = req.query.userId;
      } else {
        filter.userId = { $in: allowedConsultorIds };
      }
    } else {
      filter.userId = req.user.userId;
    }

    if (req.query.weekStart) {
      filter.weekStart = req.query.weekStart;
    }

    if (req.query.onlyPendingRequests === 'true') {
      filter.$or = [{ weekendRequested: true }, { lateRequested: true }];
    }

    const perms = await TimesheetPermission.find(filter).sort({ updatedAt: -1 }).lean();
    res.json({ success: true, data: perms });
  } catch (error) {
    console.error('❌ Error consultando permisos de timesheet:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET consultores activos pendientes de enviar su timesheet en una semana específica (Admin)
router.get('/pending-consultors', async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: solo administradores' });
  }

  try {
    const nowMx = getMexicoNowParts();
    const weekStart = req.query.weekStart || getWeekStartFromDateStr(nowMx.dateStr);
    const weekEnd = addDaysUTC(weekStart, 6);

    const startDate = new Date(`${weekStart}T00:00:00.000Z`);
    const endDate = new Date(`${weekEnd}T23:59:59.999Z`);

    const consultorQuery = {
      role: 'consultor',
      isActive: { $ne: false }
    };
    const reportQuery = {
      date: { $gte: startDate, $lte: endDate }
    };

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      const allowedConsultorIds = await getConsultorIdsForCompanies(assignedCompanies);
      consultorQuery.userId = { $in: allowedConsultorIds };
      reportQuery.companyId = { $in: assignedCompanies };
    }

    const consultors = await User.find(consultorQuery).select('userId name email').lean();

    const weekReports = await Report.find(reportQuery).select('userId status hours').lean();

    const perms = await TimesheetPermission.find({ weekStart }).lean();
    const permByUser = {};
    perms.forEach(p => { permByUser[p.userId] = p; });

    const reportsByUser = {};
    weekReports.forEach(r => {
      if (!reportsByUser[r.userId]) reportsByUser[r.userId] = [];
      reportsByUser[r.userId].push(r);
    });

    const pending = [];
    const submitted = [];

    for (const c of consultors) {
      const uReports = reportsByUser[c.userId] || [];
      const hasSubmitted = uReports.some(r => r.status === 'Pendiente' || r.status === 'Validado' || r.status === 'Aprobado' || r.status === 'Resubmitted');
      const hasRejected = uReports.some(r => r.status === 'Rechazado');
      const draftHours = uReports.filter(r => r.status === 'Borrador').reduce((s, r) => s + (Number(r.hours) || 0), 0);
      const totalHours = uReports.reduce((s, r) => s + (Number(r.hours) || 0), 0);
      const perm = permByUser[c.userId] || null;

      if (hasSubmitted) {
        submitted.push({
          userId: c.userId,
          name: c.name,
          email: c.email,
          totalHours,
          permission: perm
        });
      } else {
        pending.push({
          userId: c.userId,
          name: c.name,
          email: c.email,
          state: hasRejected ? 'Rechazado (sin reenviar)' : (draftHours > 0 ? `Borrador (${draftHours}h)` : 'Sin captura'),
          draftHours,
          permission: perm
        });
      }
    }

    res.json({
      success: true,
      weekStart,
      weekEnd,
      pending,
      submittedCount: submitted.length,
      totalConsultors: consultors.length
    });
  } catch (error) {
    console.error('❌ Error consultando consultores pendientes:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST consultor solicita permiso de fin de semana o envío extemporáneo
router.post('/request', async (req, res) => {
  try {
    const userId = isAdmin(req) && req.body.userId ? req.body.userId : req.user.userId;
    const { weekStart, requestType, reason } = req.body;

    if (!weekStart || !['weekend', 'late'].includes(requestType)) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere weekStart y requestType ("weekend" o "late")'
      });
    }

    const update = { updatedAt: new Date() };
    if (requestType === 'weekend') {
      update.weekendRequested = true;
      update.weekendRequestReason = (reason || '').trim();
    } else {
      update.lateRequested = true;
      update.lateRequestReason = (reason || '').trim();
    }

    const perm = await TimesheetPermission.findOneAndUpdate(
      { userId, weekStart },
      { $set: update, $setOnInsert: { userId, weekStart, createdAt: new Date() } },
      { upsert: true, new: true }
    );

    const userDoc = await User.findOne({ userId }, 'name').lean();
    const uName = userDoc?.name || userId;
    const label = requestType === 'weekend' ? 'captura de fin de semana (Sáb/Dom)' : 'envío extemporáneo';

    const notifPayload = {
      type: 'system',
      title: requestType === 'weekend' ? 'Solicitud de Fin de Semana' : 'Solicitud de Envío Extemporáneo',
      message: `${uName} solicita permiso de ${label} para la semana ${weekStart}.${reason ? ` Motivo: ${reason}` : ''}`,
      relatedId: `perm_${userId}_${weekStart}`,
      actionUrl: 'timesheets-semanales'
    };

    await notifyAdmins(notifPayload);
    const consultorCompanies = await getCompanyIdsForConsultor(userId);
    if (consultorCompanies.length > 0) {
      await notifyOperationalAdminsForCompanies(consultorCompanies, notifPayload);
    }

    res.json({
      success: true,
      message: 'Solicitud enviada al Administrador',
      data: perm
    });
  } catch (error) {
    console.error('❌ Error solicitando permiso de timesheet:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT administrador otorga, revoca o rechaza permiso de fin de semana / envío extemporáneo
router.put('/grant', async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: solo administradores' });
  }

  try {
    const {
      userId,
      weekStart,
      allowWeekend,
      allowLateSubmission,
      lateHoursDuration,
      rejectWeekend,
      rejectLate,
      rejectReason
    } = req.body;

    if (!userId || !weekStart) {
      return res.status(400).json({ success: false, message: 'userId y weekStart son requeridos' });
    }

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      const allowedConsultorIds = await getConsultorIdsForCompanies(assignedCompanies);
      if (!allowedConsultorIds.includes(userId)) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para gestionar permisos de consultores fuera de tus empresas asignadas'
        });
      }
    }

    const update = {
      grantedBy: req.user.userId || 'admin',
      grantedAt: new Date(),
      updatedAt: new Date()
    };

    const grantedLabels = [];
    const rejectedLabels = [];

    if (rejectWeekend === true) {
      update.allowWeekend = false;
      update.weekendRequested = false;
      rejectedLabels.push('captura de fin de semana (Sáb/Dom)');
    } else if (typeof allowWeekend === 'boolean') {
      update.allowWeekend = allowWeekend;
      update.weekendRequested = false;
      if (allowWeekend) grantedLabels.push('captura de fin de semana (Sáb/Dom) con cierre al Lunes 23:59');
    }

    if (rejectLate === true) {
      update.allowLateSubmission = false;
      update.lateRequested = false;
      update.lateExpiresAt = null;
      rejectedLabels.push('prórroga de envío extemporáneo');
    } else if (typeof allowLateSubmission === 'boolean') {
      update.allowLateSubmission = allowLateSubmission;
      update.lateRequested = false;
      if (allowLateSubmission) {
        const hours = Math.max(1, Math.min(168, Number(lateHoursDuration) || 24));
        update.lateExpiresAt = new Date(Date.now() + hours * 3600 * 1000);
        grantedLabels.push(`prórroga de envío extemporáneo por ${hours} horas`);
      } else {
        update.lateExpiresAt = null;
      }
    }

    const perm = await TimesheetPermission.findOneAndUpdate(
      { userId, weekStart },
      { $set: update, $setOnInsert: { userId, weekStart, createdAt: new Date() } },
      { upsert: true, new: true }
    );

    // Eliminar notificaciones de solicitud de permiso ya atendidas en Admin
    await Notification.deleteMany({
      relatedId: `perm_${userId}_${weekStart}`
    }).catch(() => {});

    // Notificar al consultor si se otorgó o rechazó alguna solicitud
    if (grantedLabels.length > 0) {
      await createAndEmitNotification({
        userId,
        type: 'system',
        title: 'Permiso de Timesheet Autorizado',
        message: `El Administrador autorizó ${grantedLabels.join(' y ')} para tu semana ${weekStart}.`,
        relatedId: `ts_${userId}_${weekStart.replace(/-/g, '')}`,
        actionUrl: 'timesheet'
      });
    } else if (rejectedLabels.length > 0) {
      const cleanReason = String(rejectReason || '').trim();
      await createAndEmitNotification({
        userId,
        type: 'system',
        title: 'Solicitud de Permiso No Autorizada',
        message: `Administración no autorizó ${rejectedLabels.join(' ni ')} para tu semana ${weekStart}.${cleanReason ? ' Motivo: ' + cleanReason : ''}`,
        relatedId: `ts_${userId}_${weekStart.replace(/-/g, '')}`,
        actionUrl: 'timesheet'
      });
    }

    // Emitir SSE para que el Portal Consultor actualice permisos en tiempo real
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          userId,
          weekStart,
          action: 'permission-updated'
        });
      }
    } catch (sseErr) {
      console.warn('Advertencia enviando SSE en permisos:', sseErr.message);
    }

    res.json({
      success: true,
      message: rejectedLabels.length > 0 ? 'Solicitud rechazada correctamente' : 'Permiso actualizado correctamente',
      data: perm
    });
  } catch (error) {
    console.error('❌ Error actualizando permiso de timesheet:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
