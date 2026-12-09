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

async function resolveActorLabel(req) {
  const rolePrefix = isOperationalAdmin(req) ? 'El Project Manager' : 'El Administrador';
  try {
    if (req.user?.userId && req.user.userId !== 'admin') {
      const actor = await User.findOne({ userId: req.user.userId }, 'name').lean();
      if (actor && actor.name) {
        return `${rolePrefix} (${actor.name})`;
      }
    }
  } catch (e) {}
  return rolePrefix;
}

// GET permisos semanales (Consultor solo ve los suyos; Admin Operativo solo sus consultores; Super Admin todos)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    const requestedCompanyId = String(req.query.companyId || '').trim();
    const hasCompanyFilter = Boolean(requestedCompanyId && requestedCompanyId !== 'all');

    if (isSuperAdmin(req)) {
      if (hasCompanyFilter) {
        const companyConsultorIds = await getConsultorIdsForCompanies([requestedCompanyId]);
        if (req.query.userId) {
          if (!companyConsultorIds.includes(req.query.userId)) {
            return res.json({ success: true, data: [] });
          }
          filter.userId = req.query.userId;
        } else {
          filter.userId = { $in: companyConsultorIds };
        }
      } else if (req.query.userId) {
        filter.userId = req.query.userId;
      }
    } else if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      let targetCompanies = assignedCompanies;
      if (hasCompanyFilter) {
        if (!assignedCompanies.includes(requestedCompanyId)) {
          return res.json({ success: true, data: [] });
        }
        targetCompanies = [requestedCompanyId];
      }
      const allowedConsultorIds = await getConsultorIdsForCompanies(targetCompanies);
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
      const normalized = getWeekStartFromDateStr(req.query.weekStart);
      filter.weekStart = normalized || req.query.weekStart;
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

// GET consultores activos pendientes y enviados en una semana específica (Admin / Project Manager)
router.get('/pending-consultors', async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: solo administradores' });
  }

  try {
    const nowMx = getMexicoNowParts();
    const rawWeek = String(req.query.weekStart || '').trim();
    const weekStart = (rawWeek && getWeekStartFromDateStr(rawWeek)) || getWeekStartFromDateStr(nowMx.dateStr);
    const weekEnd = addDaysUTC(weekStart, 6);

    const startDate = new Date(`${weekStart}T00:00:00.000Z`);
    const endDate = new Date(`${weekEnd}T23:59:59.999Z`);

    const requestedCompanyId = String(req.query.companyId || '').trim();
    const hasCompanyFilter = Boolean(requestedCompanyId && requestedCompanyId !== 'all');

    const consultorQuery = {
      role: 'consultor',
      isActive: { $ne: false }
    };
    const reportQuery = {
      date: { $gte: startDate, $lte: endDate }
    };

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      let targetCompanies = assignedCompanies;
      if (hasCompanyFilter) {
        if (!assignedCompanies.includes(requestedCompanyId)) {
          return res.json({
            success: true,
            weekStart,
            weekEnd,
            pending: [],
            submitted: [],
            submittedCount: 0,
            totalConsultors: 0
          });
        }
        targetCompanies = [requestedCompanyId];
      }
      const allowedConsultorIds = await getConsultorIdsForCompanies(targetCompanies);
      consultorQuery.userId = { $in: allowedConsultorIds };
      reportQuery.companyId = { $in: targetCompanies };
    } else if (hasCompanyFilter) {
      const companyConsultorIds = await getConsultorIdsForCompanies([requestedCompanyId]);
      consultorQuery.userId = { $in: companyConsultorIds };
      reportQuery.companyId = requestedCompanyId;
    }

    const consultors = await User.find(consultorQuery).select('userId name email').sort({ name: 1 }).lean();

    const weekReports = await Report.find(reportQuery).select('userId status hours periodLocked billingStatus').lean();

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
      const hasApproved = uReports.some(r => r.status === 'Aprobado');
      const hasValidated = uReports.some(r => r.status === 'Validado');
      const isPeriodLocked = uReports.length > 0 && uReports.every(r => Boolean(r.periodLocked) || r.billingStatus === 'Cerrado');
      const draftHours = uReports.filter(r => r.status === 'Borrador').reduce((s, r) => s + (Number(r.hours) || 0), 0);
      const totalHours = uReports.reduce((s, r) => s + (Number(r.hours) || 0), 0);
      const perm = permByUser[c.userId] || null;

      if (hasSubmitted) {
        const subState = isPeriodLocked
          ? 'Facturado (Cerrado)'
          : (hasApproved ? `Aprobado (${totalHours}h)` : (hasValidated ? `Validado (${totalHours}h)` : `Enviado (${totalHours}h)`));
        submitted.push({
          userId: c.userId,
          name: c.name,
          email: c.email,
          state: subState,
          totalHours,
          isPeriodLocked,
          permission: perm
        });
      } else {
        pending.push({
          userId: c.userId,
          name: c.name,
          email: c.email,
          state: hasRejected ? 'Rechazado (sin reenviar)' : (draftHours > 0 ? `Borrador (${draftHours}h)` : 'Sin captura'),
          draftHours,
          isPeriodLocked,
          permission: perm
        });
      }
    }

    res.json({
      success: true,
      weekStart,
      weekEnd,
      pending,
      submitted,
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

    const normalizedWeekStart = getWeekStartFromDateStr(weekStart);
    if (!normalizedWeekStart || !['weekend', 'late'].includes(requestType)) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere weekStart válido y requestType ("weekend" o "late")'
      });
    }
    const targetWeekStart = normalizedWeekStart;

    const update = { updatedAt: new Date() };
    if (requestType === 'weekend') {
      update.weekendRequested = true;
      update.weekendRequestReason = (reason || '').trim();
    } else {
      update.lateRequested = true;
      update.lateRequestReason = (reason || '').trim();
    }

    const perm = await TimesheetPermission.findOneAndUpdate(
      { userId, weekStart: targetWeekStart },
      { $set: update, $setOnInsert: { userId, weekStart: targetWeekStart, createdAt: new Date() } },
      { upsert: true, new: true }
    );

    const userDoc = await User.findOne({ userId }, 'name').lean();
    const uName = userDoc?.name || userId;
    const label = requestType === 'weekend' ? 'captura de fin de semana (Sáb/Dom)' : 'envío extemporáneo';

    const notifPayload = {
      type: 'system',
      title: requestType === 'weekend' ? 'Solicitud de Fin de Semana' : 'Solicitud de Envío Extemporáneo',
      message: `${uName} solicita permiso de ${label} para la semana ${targetWeekStart}.${reason ? ` Motivo: ${reason}` : ''}`,
      relatedId: `perm_${userId}_${targetWeekStart}`,
      actionUrl: 'permisos-timesheet'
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

    const normalizedWeekStart = getWeekStartFromDateStr(weekStart);
    if (!userId || !normalizedWeekStart) {
      return res.status(400).json({ success: false, message: 'userId y weekStart válidos son requeridos' });
    }
    const targetWeekStart = normalizedWeekStart;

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
      { userId, weekStart: targetWeekStart },
      { $set: update, $setOnInsert: { userId, weekStart: targetWeekStart, createdAt: new Date() } },
      { upsert: true, new: true }
    );

    // Eliminar notificaciones de solicitud de permiso ya atendidas en Admin/PM
    await Notification.deleteMany({
      relatedId: `perm_${userId}_${targetWeekStart}`
    }).catch(() => {});

    // Notificar al consultor si se otorgó o rechazó alguna solicitud
    if (grantedLabels.length > 0 || rejectedLabels.length > 0) {
      const actorLabel = await resolveActorLabel(req);
      if (grantedLabels.length > 0) {
        await createAndEmitNotification({
          userId,
          type: 'system',
          title: 'Permiso de Timesheet Autorizado',
          message: `${actorLabel} autorizó ${grantedLabels.join(' y ')} para tu semana ${targetWeekStart}.`,
          relatedId: `ts_${userId}_${targetWeekStart.replace(/-/g, '')}`,
          actionUrl: 'timesheet'
        });
      } else if (rejectedLabels.length > 0) {
        const cleanReason = String(rejectReason || '').trim();
        await createAndEmitNotification({
          userId,
          type: 'system',
          title: 'Solicitud de Permiso No Autorizada',
          message: `${actorLabel} no autorizó ${rejectedLabels.join(' ni ')} para tu semana ${targetWeekStart}.${cleanReason ? ' Motivo: ' + cleanReason : ''}`,
          relatedId: `ts_${userId}_${targetWeekStart.replace(/-/g, '')}`,
          actionUrl: 'timesheet'
        });
      }
    }

    // Emitir SSE para que el Portal Consultor actualice permisos en tiempo real
    try {
      const chatRouter = require('./chat');
      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        chatRouter.broadcastSSE('timesheet_updated', {
          userId,
          weekStart: targetWeekStart,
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

// PUT administrador / project manager otorga o revoca permisos en lote para múltiples consultores en una semana
router.put('/grant-bulk', async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: solo administradores' });
  }

  try {
    const {
      userIds,
      weekStart,
      allowWeekend,
      allowLateSubmission,
      lateHoursDuration
    } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Debes seleccionar al menos un consultor.' });
    }

    const targetWeekStart = getWeekStartFromDateStr(weekStart);
    if (!targetWeekStart) {
      return res.status(400).json({ success: false, message: 'Debes indicar una fecha de semana válida.' });
    }

    const hasWeekendFlag = typeof allowWeekend === 'boolean';
    const hasLateFlag = typeof allowLateSubmission === 'boolean';
    if (!hasWeekendFlag && !hasLateFlag) {
      return res.status(400).json({ success: false, message: 'Debes indicar al menos un permiso (Fin de Semana o Prórroga Extemporánea).' });
    }

    const uniqueUserIds = [...new Set(userIds.map(id => String(id || '').trim()).filter(Boolean))];
    if (uniqueUserIds.length === 0) {
      return res.status(400).json({ success: false, message: 'No se recibieron identificadores de consultor válidos.' });
    }

    // Validar alcance estricto por rol
    let authorizedIds = uniqueUserIds;
    let unauthorizedIds = [];

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      const allowedConsultorIds = await getConsultorIdsForCompanies(assignedCompanies);
      const allowedSet = new Set(allowedConsultorIds);
      authorizedIds = uniqueUserIds.filter(id => allowedSet.has(id));
      unauthorizedIds = uniqueUserIds.filter(id => !allowedSet.has(id));
      if (authorizedIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para gestionar permisos de consultores fuera de tus empresas asignadas.'
        });
      }
    }

    // Verificar que sean consultores activos existentes
    const activeConsultors = await User.find({
      userId: { $in: authorizedIds },
      role: 'consultor',
      isActive: { $ne: false }
    }).select('userId name').lean();
    const activeConsultorMap = new Map(activeConsultors.map(c => [c.userId, c.name || c.userId]));
    const validIds = authorizedIds.filter(id => activeConsultorMap.has(id));

    if (validIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Ninguno de los consultores seleccionados está activo.' });
    }

    // Protección contra semanas cerradas/facturadas cuando se otorgan nuevos permisos
    const isGrantingAny = (allowWeekend === true) || (allowLateSubmission === true);
    const skippedLocked = [];
    let processableIds = validIds;

    if (isGrantingAny) {
      const weekEnd = addDaysUTC(targetWeekStart, 6);
      const startDate = new Date(`${targetWeekStart}T00:00:00.000Z`);
      const endDate = new Date(`${weekEnd}T23:59:59.999Z`);
      const existingReports = await Report.find({
        userId: { $in: validIds },
        date: { $gte: startDate, $lte: endDate }
      }).select('userId periodLocked billingStatus').lean();

      const reportsByUser = {};
      existingReports.forEach(r => {
        if (!reportsByUser[r.userId]) reportsByUser[r.userId] = [];
        reportsByUser[r.userId].push(r);
      });

      processableIds = [];
      for (const uid of validIds) {
        const uReps = reportsByUser[uid] || [];
        const allLocked = uReps.length > 0 && uReps.every(r => Boolean(r.periodLocked) || r.billingStatus === 'Cerrado');
        if (allLocked) {
          skippedLocked.push({ userId: uid, name: activeConsultorMap.get(uid) || uid });
        } else {
          processableIds.push(uid);
        }
      }
    }

    if (processableIds.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'Los consultores seleccionados ya tienen su periodo cerrado/facturado para esa semana.',
        skippedLocked
      });
    }

    const now = new Date();
    const hours = Math.max(1, Math.min(168, Number(lateHoursDuration) || 24));
    const update = {
      grantedBy: req.user.userId || 'admin',
      grantedAt: now,
      updatedAt: now
    };

    const grantedLabels = [];
    if (hasWeekendFlag) {
      update.allowWeekend = allowWeekend;
      update.weekendRequested = false;
      if (allowWeekend) grantedLabels.push('captura de fin de semana (Sáb/Dom) con cierre al Lunes 23:59');
    }
    if (hasLateFlag) {
      update.allowLateSubmission = allowLateSubmission;
      update.lateRequested = false;
      if (allowLateSubmission) {
        update.lateExpiresAt = new Date(Date.now() + hours * 3600 * 1000);
        grantedLabels.push(`prórroga de envío extemporáneo por ${hours} horas`);
      } else {
        update.lateExpiresAt = null;
      }
    }

    const actorLabel = grantedLabels.length > 0 ? await resolveActorLabel(req) : '';
    let chatRouter = null;
    try {
      chatRouter = require('./chat');
    } catch (e) {}

    const updatedPerms = [];
    for (const uid of processableIds) {
      const perm = await TimesheetPermission.findOneAndUpdate(
        { userId: uid, weekStart: targetWeekStart },
        { $set: update, $setOnInsert: { userId: uid, weekStart: targetWeekStart, createdAt: now } },
        { upsert: true, new: true }
      );
      updatedPerms.push(perm);

      // Limpiar notificaciones de solicitudes previas atendidas
      await Notification.deleteMany({
        relatedId: `perm_${uid}_${targetWeekStart}`
      }).catch(() => {});

      if (grantedLabels.length > 0) {
        await createAndEmitNotification({
          userId: uid,
          type: 'system',
          title: 'Permiso de Timesheet Autorizado',
          message: `${actorLabel} autorizó ${grantedLabels.join(' y ')} para tu semana ${targetWeekStart}.`,
          relatedId: `ts_${uid}_${targetWeekStart.replace(/-/g, '')}`,
          actionUrl: 'timesheet'
        }).catch(err => console.warn('Advertencia notificando consultor en grant-bulk:', err.message));
      }

      if (chatRouter && typeof chatRouter.broadcastSSE === 'function') {
        try {
          chatRouter.broadcastSSE('timesheet_updated', {
            userId: uid,
            weekStart: targetWeekStart,
            action: 'permission-updated'
          });
        } catch (sseErr) {
          console.warn('Advertencia enviando SSE en grant-bulk:', sseErr.message);
        }
      }
    }

    const lockedNote = skippedLocked.length > 0
      ? ` (${skippedLocked.length} omitido(s) por periodo cerrado/facturado)`
      : '';

    res.json({
      success: true,
      weekStart: targetWeekStart,
      updatedCount: updatedPerms.length,
      updatedUserIds: processableIds,
      skippedLocked,
      unauthorizedIds,
      data: updatedPerms,
      message: `Permisos aplicados a ${updatedPerms.length} consultor${updatedPerms.length === 1 ? '' : 'es'} para la semana ${targetWeekStart}${lockedNote}.`
    });
  } catch (error) {
    console.error('❌ Error otorgando permisos en lote:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
