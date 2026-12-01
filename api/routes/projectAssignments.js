const express = require('express');
const router = express.Router();
const ProjectAssignment = require('../models/ProjectAssignment');

const Tarifario = require('../models/Tarifario'); // ← Agregar al inicio del archivo
const Company = require('../models/Company');
const Project = require('../models/Project');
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

function sanitizeProjectAssignmentForRole(req, doc) {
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
  return { ...query, $or: [{ consultorId: req.user.userId }, { userId: req.user.userId }] };
}

// GET todas las asignaciones
router.get('/', async (req, res) => {
  try {
    const scoped = await scopeQuery(req);
    const query = ProjectAssignment.find(scoped);
    if (req.user?.role === 'cliente') {
      query.select('-tarifaConsultor -consultorId');
    } else if (!isAdmin(req)) {
      query.select('-tarifaConsultor -tarifaCliente');
    }
    const projectAssignments = await query;
    res.json({ success: true, data: projectAssignments });
  } catch (error) {
    console.error('Error obteniendo asignaciones de proyectos:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});


// GET asignación de proyecto por ID
router.get('/:id', async (req, res) => {
  try {
    const scoped = await scopeQuery(req, { projectAssignmentId: req.params.id });
    const query = ProjectAssignment.findOne(scoped);
    if (!isAdmin(req)) {
      query.select('-tarifaConsultor -tarifaCliente');
    }
    const projectAssignment = await query;
    if (!projectAssignment) {
      return res.status(404).json({ success: false, message: 'Asignación de proyecto no encontrada' });
    }
    res.json({ success: true, data: projectAssignment });
  } catch (error) {
    console.error('❌ Error obteniendo asignación de proyecto:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear asignación de proyecto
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
      payload.tarifaConsultor = 0;
      payload.tarifaCliente = 0;
      payload.needsRateReview = true;
    } else {
      if (payload.descripcion !== undefined) payload.descripcion = String(payload.descripcion || '').trim();
      payload.needsRateReview = (Number(payload.tarifaCliente) || 0) <= 0 && (Number(payload.tarifaConsultor) || 0) <= 0;
    }
    payload.createdBy = req.user.userId || 'admin';
    
    // Crear asignación
    const projectAssignment = new ProjectAssignment(payload);
    await projectAssignment.save();
    
    console.log('✅ Asignación de proyecto creada:', projectAssignment.projectAssignmentId);
    
    // ✅ NUEVO: Obtener datos relacionados para tarifario
    const [user, company, project, module] = await Promise.all([
      User.findOne({ userId: projectAssignment.consultorId }),
      Company.findOne({ companyId: projectAssignment.companyId }),
      Project.findOne({ projectId: projectAssignment.projectId }),
      Module.findOne({ moduleId: projectAssignment.moduleId })
    ]);
    
    // ✅ NUEVO: Crear entrada en tarifario automáticamente
    const margen = (projectAssignment.tarifaCliente || 0) - (projectAssignment.tarifaConsultor || 0);
    const margenPorcentaje = projectAssignment.tarifaCliente > 0 
      ? ((margen / projectAssignment.tarifaCliente) * 100).toFixed(2)
      : 0;
    
    const tarifario = new Tarifario({
      tarifarioId: `tarifa_${projectAssignment.projectAssignmentId}`,
      assignmentId: projectAssignment.projectAssignmentId,
      consultorId: projectAssignment.consultorId,
      consultorNombre: user ? user.name : 'Desconocido',
      companyId: projectAssignment.companyId,
      companyName: company ? company.name : 'Desconocido',
      supportId: null,
      supportName: null,
      projectId: projectAssignment.projectId,
      projectName: project ? project.name : 'Desconocido',
      moduleId: projectAssignment.moduleId,
      moduleName: module ? module.name : 'Desconocido',
      costoConsultor: projectAssignment.tarifaConsultor || 0,
      costoCliente: projectAssignment.tarifaCliente || 0,
      margen: margen,
      margenPorcentaje: parseFloat(margenPorcentaje),
      tipo: 'project',
      descripcionTarea: null,
      descripcion: projectAssignment.descripcion || '',
      isActive: true,
      needsRateReview: Boolean(projectAssignment.needsRateReview),
      createdBy: payload.createdBy
    });
    
    await tarifario.save();
    console.log('✅ Tarifario de proyecto creado:', tarifario.tarifarioId);

    if (createdByPM && projectAssignment.needsRateReview) {
      (async () => {
        try {
          const pmDoc = await User.findOne({ userId: req.user.userId }, 'name').lean();
          const pmName = pmDoc?.name || req.user.userId || 'Project Manager';
          const descSnippet = projectAssignment.descripcion ? ` Alcance: "${projectAssignment.descripcion.slice(0, 110)}"` : '';
          await notifyAdmins({
            type: 'system',
            title: 'Asignación Pendiente de Tarifa',
            message: `${pmName} asignó a ${user?.name || projectAssignment.consultorId} al proyecto "${project?.name || projectAssignment.projectId}" en ${company?.name || projectAssignment.companyId}.${descSnippet} Fija sus tarifas en Tarifario.`,
            relatedId: projectAssignment.projectAssignmentId,
            actionUrl: 'tarifario'
          });
        } catch (nErr) {
          console.warn('Error notificando tarifa pendiente:', nErr.message);
        }
      })();
    }

    // Disparar notificaciones in-app y correo de asignación de convenio
    (async () => {
      try {
        const pName = project?.name || 'Proyecto';
        const cId = projectAssignment.consultorId;

        // Notificar al consultor in-app
        await createAndEmitNotification({
          userId: cId,
          type: 'contract_assigned',
          title: 'Nuevo Convenio de Asignación',
          message: `Has sido asignado a "${pName}". Tu convenio individual está listo para consulta y firma electrónica.`,
          relatedId: projectAssignment.projectId,
          actionUrl: 'expedientes'
        });

        // Enviar correo transaccional al consultor
        if (user && user.email) {
          await sendContractPendingSignEmail({
            toEmail: user.email,
            recipientName: user.name,
            documentTitle: `Convenio Individual de Asignación - ${pName}`,
            projectName: pName,
            portalUrl: getBaseUrl(req)
          });
        }

        // Notificar a los usuarios clientes de la empresa sobre el nuevo consultor asignado
        if (projectAssignment.companyId) {
          await notifyCompanyClients(projectAssignment.companyId, {
            type: 'assignment_new',
            title: 'Consultor asignado a su servicio',
            message: `El consultor ${user?.name || 'especialista'} fue asignado a "${pName}" (${module?.name || 'Módulo'}).`,
            relatedId: projectAssignment.projectId,
            actionUrl: 'proyectos'
          });
        }
      } catch (errAsignNotif) {
        console.error('Error enviando notificaciones de asignación:', errAsignNotif.message);
      }
    })();

    res.status(201).json({ 
      success: true, 
      message: createdByPM ? 'Asignación de proyecto creada exitosamente' : 'Asignación de proyecto y tarifario creados exitosamente',
      data: sanitizeProjectAssignmentForRole(req, projectAssignment) 
    });
  } catch (error) {
    console.error('❌ Error creando asignación de proyecto:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// PUT actualizar asignación de proyecto
router.put('/:id', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
  }

  try {
    const existing = await ProjectAssignment.findOne({ projectAssignmentId: req.params.id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Asignación de proyecto no encontrada' });
    }

    const updates = { ...req.body };
    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(existing.companyId) || (updates.companyId && !assignedCompanies.includes(updates.companyId))) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para modificar asignaciones de esta empresa' });
      }
      delete updates.tarifaConsultor;
      delete updates.tarifaCliente;
      delete updates.needsRateReview;
    } else if (updates.tarifaConsultor !== undefined || updates.tarifaCliente !== undefined) {
      const nextCli = updates.tarifaCliente !== undefined ? Number(updates.tarifaCliente) : (existing.tarifaCliente || 0);
      const nextCon = updates.tarifaConsultor !== undefined ? Number(updates.tarifaConsultor) : (existing.tarifaConsultor || 0);
      updates.needsRateReview = nextCli <= 0 && nextCon <= 0;
    }

    const projectAssignment = await ProjectAssignment.findOneAndUpdate(
      { projectAssignmentId: req.params.id },
      updates,
      { new: true, runValidators: true }
    );

    // ✅ Sincronizar tarifario asociado automáticamente
    const costoConsultor = projectAssignment.tarifaConsultor || 0;
    const costoCliente = projectAssignment.tarifaCliente || 0;
    const margen = costoCliente - costoConsultor;
    const margenPorcentaje = costoCliente > 0 
      ? parseFloat(((margen / costoCliente) * 100).toFixed(2))
      : 0;

    const tarifarioUpdates = {
      costoConsultor,
      costoCliente,
      margen,
      margenPorcentaje,
      isActive: projectAssignment.isActive !== false,
      needsRateReview: Boolean(projectAssignment.needsRateReview),
      updatedAt: new Date()
    };
    if (updates.moduleId) tarifarioUpdates.moduleId = updates.moduleId;
    if (updates.consultorId) tarifarioUpdates.consultorId = updates.consultorId;

    await Tarifario.updateOne(
      { assignmentId: req.params.id },
      { $set: tarifarioUpdates }
    );

    console.log('✅ Asignación de proyecto y tarifario actualizados');

    res.json({ 
      success: true, 
      message: 'Asignación de proyecto actualizada exitosamente',
      data: sanitizeProjectAssignmentForRole(req, projectAssignment) 
    });
  } catch (error) {
    console.error('❌ Error actualizando asignación de proyecto:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al actualizar asignación de proyecto' 
    });
  }
});

// DELETE eliminar asignación de proyecto
router.delete('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    console.log('Eliminando asignación de proyecto:', req.params.id);
    
    const projectAssignment = await ProjectAssignment.findOneAndDelete({ 
      projectAssignmentId: req.params.id 
    });
    
    if (!projectAssignment) {
      return res.status(404).json({ success: false, message: 'Asignación de proyecto no encontrada' });
    }

    const tarifarioDeleted = await Tarifario.deleteOne({ assignmentId: req.params.id });

    console.log('Resultado de eliminar la entrada del tarifario en asignación de proyecto', tarifarioDeleted);
    console.log('Asignación de proyecto eliminada');

    res.json({ 
      success: true, 
      message: 'Asignación de proyecto eliminada exitosamente' 
    });
  } catch (error) {
    console.error('Error eliminando asignación de proyecto:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Error al eliminar asignación de proyecto' 
    });
  }
});

module.exports = router;
