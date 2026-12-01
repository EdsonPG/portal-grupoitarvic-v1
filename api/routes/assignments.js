const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');

const Tarifario = require('../models/Tarifario');
const Company = require('../models/Company');
const Support = require('../models/Support');
const Module = require('../models/Module');
const User = require('../models/User');
const { createAndEmitNotification, notifyCompanyClients, notifyAdmins } = require('../utils/notificationService');
const { sendContractPendingSignEmail } = require('../utils/mailer');
const { getBaseUrl } = require('../utils/baseUrl');
const { isSuperAdmin, isOperationalAdmin, isAnyAdmin, getAssignedCompanyIds } = require('../utils/roleScope');

function isAdmin(req) {
  return isSuperAdmin(req);
}

function requireAdmin(req, res) {
  if (!isAdmin(req)) {
    res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de Super Administrador' });
    return false;
  }
  return true;
}

function sanitizeAssignmentForRole(req, doc) {
  if (!doc || isSuperAdmin(req)) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.tarifaConsultor;
  delete obj.tarifaCliente;
  return obj;
}

async function scopeQuery(req, query = {}) {
  if (isAdmin(req)) return query;
  if (isOperationalAdmin(req)) {
    const companyIds = await getAssignedCompanyIds(req);
    return { ...query, companyId: { $in: companyIds } };
  }
  if (req.user?.role === 'cliente') {
    return { ...query, companyId: req.user.companyId };
  }
  return { ...query, userId: req.user.userId };
}

// GET todas las asignaciones
router.get('/', async (req, res) => {
  try {
    const scoped = await scopeQuery(req);
    const query = Assignment.find(scoped);
    if (req.user?.role === 'cliente') {
      query.select('-tarifaConsultor -userId');
    } else if (!isAdmin(req)) {
      query.select('-tarifaConsultor -tarifaCliente');
    }
    const assignments = await query;
    res.json({ success: true, data: assignments });
  } catch (error) {
    console.error('Error obteniendo asignaciones:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});


// GET asignación por ID
router.get('/:id', async (req, res) => {
  try {
    const scoped = await scopeQuery(req, { assignmentId: req.params.id });
    const query = Assignment.findOne(scoped);
    if (!isAdmin(req)) {
      query.select('-tarifaConsultor -tarifaCliente');
    }
    const assignment = await query;
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Asignación no encontrada' });
    }
    res.json({ success: true, data: assignment });
  } catch (error) {
    console.error('Error obteniendo asignación:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear asignación de soporte
router.post('/', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
  }

  try {
    const payload = { ...req.body };
    const createdByPM = isOperationalAdmin(req);

    if (createdByPM) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(payload.companyId)) {
        return res.status(403).json({ success: false, message: 'Solo puedes crear asignaciones para tus empresas asignadas' });
      }
      if (!payload.descripcion || !String(payload.descripcion).trim()) {
        return res.status(400).json({ success: false, message: 'Debes capturar una descripción de lo que trabajará el consultor' });
      }
      payload.descripcion = String(payload.descripcion).trim();
      // Regla de negocio: el Project Manager nunca captura ni ve tarifas; queda pendiente para Super Admin
      payload.tarifaConsultor = 0;
      payload.tarifaCliente = 0;
      payload.needsRateReview = true;
    } else {
      if (payload.descripcion !== undefined) payload.descripcion = String(payload.descripcion || '').trim();
      payload.needsRateReview = (Number(payload.tarifaCliente) || 0) <= 0 && (Number(payload.tarifaConsultor) || 0) <= 0;
    }
    payload.createdBy = req.user.userId || 'admin';

    console.log('Creando asignación de soporte:', { ...payload, tarifaConsultor: '[HIDDEN]', tarifaCliente: '[HIDDEN]' });
    
    // Crear asignación
    const assignment = new Assignment(payload);
    await assignment.save();
    
    console.log('Asignación creada:', assignment.assignmentId);
    
    // Obtener datos relacionados para tarifario
    const [user, company, support, module] = await Promise.all([
      User.findOne({ userId: assignment.userId }),
      Company.findOne({ companyId: assignment.companyId }),
      Support.findOne({ supportId: assignment.supportId }),
      Module.findOne({ moduleId: assignment.moduleId })
    ]);
    
    // Crear entrada en tarifario automáticamente
    const margen = (assignment.tarifaCliente || 0) - (assignment.tarifaConsultor || 0);
    const margenPorcentaje = assignment.tarifaCliente > 0 
      ? ((margen / assignment.tarifaCliente) * 100).toFixed(2)
      : 0;
    
    const tarifario = new Tarifario({
      tarifarioId: `tarifa_${assignment.assignmentId}`,
      assignmentId: assignment.assignmentId,
      consultorId: assignment.userId,
      consultorNombre: user ? user.name : 'Desconocido',
      companyId: assignment.companyId,
      companyName: company ? company.name : 'Desconocido',
      supportId: assignment.supportId,
      supportName: support ? support.name : 'Desconocido',
      projectId: null,
      projectName: null,
      moduleId: assignment.moduleId,
      moduleName: module ? module.name : 'Desconocido',
      costoConsultor: assignment.tarifaConsultor || 0,
      costoCliente: assignment.tarifaCliente || 0,
      margen: margen,
      margenPorcentaje: parseFloat(margenPorcentaje),
      tipo: 'support',
      descripcionTarea: null,
      descripcion: assignment.descripcion || '',
      isActive: true,
      needsRateReview: Boolean(assignment.needsRateReview),
      createdBy: payload.createdBy
    });
    
    await tarifario.save();
    console.log('Tarifario creado:', tarifario.tarifarioId);

    // Si lo creó un Project Manager sin tarifas, notificar al Super Administrador para captura rápida
    if (createdByPM && assignment.needsRateReview) {
      (async () => {
        try {
          const pmDoc = await User.findOne({ userId: req.user.userId }, 'name').lean();
          const pmName = pmDoc?.name || req.user.userId || 'Project Manager';
          const descSnippet = assignment.descripcion ? ` Alcance: "${assignment.descripcion.slice(0, 110)}"` : '';
          await notifyAdmins({
            type: 'system',
            title: 'Asignación Pendiente de Tarifa',
            message: `${pmName} asignó a ${user?.name || assignment.userId} al soporte "${support?.name || assignment.supportId}" en ${company?.name || assignment.companyId}.${descSnippet} Fija sus tarifas en Tarifario.`,
            relatedId: assignment.assignmentId,
            actionUrl: 'tarifario'
          });
        } catch (nErr) {
          console.warn('Error notificando tarifa pendiente:', nErr.message);
        }
      })();
    }

    // Disparar notificaciones in-app y correo de asignación de convenio de soporte
    (async () => {
      try {
        const sName = support?.name || 'Soporte';
        const cId = assignment.userId;

        // Notificar al consultor in-app
        await createAndEmitNotification({
          userId: cId,
          type: 'contract_assigned',
          title: 'Nuevo Convenio de Asignación',
          message: `Has sido asignado al servicio de soporte "${sName}". Tu convenio individual está listo para consulta y firma electrónica.`,
          relatedId: assignment.supportId,
          actionUrl: 'expedientes'
        });

        // Enviar correo transaccional al consultor
        if (user && user.email) {
          await sendContractPendingSignEmail({
            toEmail: user.email,
            recipientName: user.name,
            documentTitle: `Convenio Individual de Soporte - ${sName}`,
            projectName: sName,
            portalUrl: getBaseUrl(req)
          });
        }

        // Notificar a los usuarios clientes de la empresa
        if (assignment.companyId) {
          await notifyCompanyClients(assignment.companyId, {
            type: 'assignment_new',
            title: 'Consultor asignado a soporte',
            message: `El consultor ${user?.name || 'especialista'} fue asignado a "${sName}" (${module?.name || 'Módulo'}).`,
            relatedId: assignment.supportId,
            actionUrl: 'proyectos'
          });
        }
      } catch (errAsignNotif) {
        console.error('Error enviando notificaciones de asignación de soporte:', errAsignNotif.message);
      }
    })();

    res.status(201).json({ 
      success: true, 
      message: createdByPM ? 'Asignación creada exitosamente' : 'Asignación y tarifario creados exitosamente',
      data: sanitizeAssignmentForRole(req, assignment) 
    });
  } catch (error) {
    console.error('Error creando asignación:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// PUT actualizar asignación
router.put('/:id', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
  }

  try {
    const existing = await Assignment.findOne({ assignmentId: req.params.id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Asignación no encontrada' });
    }

    const updates = { ...req.body };
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(existing.companyId) || (updates.companyId && !assignedCompanies.includes(updates.companyId))) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para modificar asignaciones de esta empresa' });
      }
      // Nunca sobrescribir ni exponer tarifas desde un Project Manager
      delete updates.tarifaConsultor;
      delete updates.tarifaCliente;
      delete updates.needsRateReview;
    } else if (updates.tarifaConsultor !== undefined || updates.tarifaCliente !== undefined) {
      const nextCli = updates.tarifaCliente !== undefined ? Number(updates.tarifaCliente) : (existing.tarifaCliente || 0);
      const nextCon = updates.tarifaConsultor !== undefined ? Number(updates.tarifaConsultor) : (existing.tarifaConsultor || 0);
      updates.needsRateReview = nextCli <= 0 && nextCon <= 0;
    }
    
    const assignment = await Assignment.findOneAndUpdate(
      { assignmentId: req.params.id },
      updates,
      { new: true, runValidators: true }
    );

    // ✅ Sincronizar tarifario asociado automáticamente
    const costoConsultor = assignment.tarifaConsultor || 0;
    const costoCliente = assignment.tarifaCliente || 0;
    const margen = costoCliente - costoConsultor;
    const margenPorcentaje = costoCliente > 0 
      ? parseFloat(((margen / costoCliente) * 100).toFixed(2))
      : 0;

    const tarifarioUpdates = {
      costoConsultor,
      costoCliente,
      margen,
      margenPorcentaje,
      isActive: assignment.isActive !== false,
      needsRateReview: Boolean(assignment.needsRateReview),
      updatedAt: new Date()
    };
    if (updates.moduleId) tarifarioUpdates.moduleId = updates.moduleId;
    if (updates.userId) tarifarioUpdates.consultorId = updates.userId;

    await Tarifario.updateOne(
      { assignmentId: req.params.id },
      { $set: tarifarioUpdates }
    );

    console.log('Asignación y tarifario sincronizados');

    res.json({ 
      success: true, 
      message: 'Asignación actualizada exitosamente',
      data: sanitizeAssignmentForRole(req, assignment) 
    });
  } catch (error) {
    console.error('Error actualizando asignación:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al actualizar asignación' 
    });
  }
});

// DELETE eliminar asignación
router.delete('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    console.log('Eliminando asignación:', req.params.id);
    
    const assignment = await Assignment.findOneAndDelete({ assignmentId: req.params.id });
    
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Asignación no encontrada' });
    }
    
    const tarifarioDeleted = await Tarifario.deleteOne({ assignmentId: req.params.id });

    console.log('Resultado de eliminar la entrada del tarifario en asignación de soporte', tarifarioDeleted)
    console.log('Asignación eliminada');
    
    res.json({ 
      success: true, 
      message: 'Asignación eliminada exitosamente' 
    });
  } catch (error) {
    console.error('Error eliminando asignación:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Error al eliminar asignación' 
    });
  }
});

module.exports = router;
