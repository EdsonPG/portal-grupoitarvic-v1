const express = require('express');
const router = express.Router();
const TaskAssignment = require('../models/TaskAssignment');

const Tarifario = require('../models/Tarifario'); // ← Agregar al inicio del archivo
const Company = require('../models/Company');
const Support = require('../models/Support');
const Module = require('../models/Module');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const { notifyAdmins } = require('../utils/notificationService');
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

function sanitizeTaskAssignmentForRole(req, doc) {
  if (!doc || isSuperAdmin(req)) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.tarifaConsultor;
  delete obj.tarifaCliente;
  return obj;
}

async function resolveParentSupportRates(companyId, linkedSupportId, consultorId, moduleId) {
  if (!linkedSupportId) return null;
  // 1. Coincidencia exacta (empresa + soporte + consultor + módulo)
  let parent = await Assignment.findOne({
    companyId,
    supportId: linkedSupportId,
    userId: consultorId,
    moduleId,
    isActive: { $ne: false }
  }).lean();
  if (parent && ((Number(parent.tarifaCliente) || 0) > 0 || (Number(parent.tarifaConsultor) || 0) > 0)) {
    return { tarifaConsultor: Number(parent.tarifaConsultor) || 0, tarifaCliente: Number(parent.tarifaCliente) || 0 };
  }
  // 2. Coincidencia por empresa + soporte + consultor
  parent = await Assignment.findOne({
    companyId,
    supportId: linkedSupportId,
    userId: consultorId,
    isActive: { $ne: false }
  }).lean();
  if (parent && ((Number(parent.tarifaCliente) || 0) > 0 || (Number(parent.tarifaConsultor) || 0) > 0)) {
    return { tarifaConsultor: Number(parent.tarifaConsultor) || 0, tarifaCliente: Number(parent.tarifaCliente) || 0 };
  }
  // 3. Coincidencia por empresa + soporte con tarifa configurada
  parent = await Assignment.findOne({
    companyId,
    supportId: linkedSupportId,
    isActive: { $ne: false },
    $or: [{ tarifaCliente: { $gt: 0 } }, { tarifaConsultor: { $gt: 0 } }]
  }).sort({ createdAt: -1 }).lean();
  if (parent) {
    return { tarifaConsultor: Number(parent.tarifaConsultor) || 0, tarifaCliente: Number(parent.tarifaCliente) || 0 };
  }
  return null;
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

// GET todas las asignaciones de tarea
router.get('/', async (req, res) => {
  try {
    const scoped = await scopeQuery(req);
    const query = TaskAssignment.find(scoped);
    if (req.user?.role === 'cliente') {
      query.select('-tarifaConsultor -consultorId -userId');
    } else if (!isAdmin(req)) {
      query.select('-tarifaConsultor -tarifaCliente');
    }
    const taskAssignments = await query;
    res.json({ success: true, data: taskAssignments });
  } catch (error) {
    console.error('❌ Error obteniendo asignaciones de tarea:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});


// GET asignación de tarea por ID
router.get('/:id', async (req, res) => {
  try {
    const scoped = await scopeQuery(req, { taskAssignmentId: req.params.id });
    const query = TaskAssignment.findOne(scoped);
    if (!isAdmin(req)) {
      query.select('-tarifaConsultor -tarifaCliente');
    }
    const taskAssignment = await query;
    if (!taskAssignment) {
      return res.status(404).json({ success: false, message: 'Asignación de tarea no encontrada' });
    }
    res.json({ success: true, data: taskAssignment });
  } catch (error) {
    console.error('❌ Error obteniendo asignación de tarea:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear asignación de tarea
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
        return res.status(403).json({ success: false, message: 'Solo puedes crear tareas para tus empresas asignadas' });
      }
      if (!payload.descripcion || !String(payload.descripcion).trim()) {
        return res.status(400).json({ success: false, message: 'Debes capturar la descripción de la tarea que trabajará el consultor' });
      }
      payload.descripcion = String(payload.descripcion).trim();
      // Las tareas también manejan tarifa propia: el Project Manager no captura tarifas y el Super Admin la asigna en Tarifario
      payload.tarifaConsultor = 0;
      payload.tarifaCliente = 0;
      payload.needsRateReview = true;
    } else {
      if (payload.descripcion !== undefined) payload.descripcion = String(payload.descripcion || '').trim();
      payload.needsRateReview = (Number(payload.tarifaCliente) || 0) <= 0 && (Number(payload.tarifaConsultor) || 0) <= 0;
    }
    payload.createdBy = req.user.userId || 'admin';
    
    // Crear asignación
    const taskAssignment = new TaskAssignment(payload);
    await taskAssignment.save();
    
    console.log('✅ Asignación de tarea creada:', taskAssignment.taskAssignmentId);
    
    // ✅ NUEVO: Obtener datos relacionados para tarifario
    const [user, company, support, module] = await Promise.all([
      User.findOne({ userId: taskAssignment.consultorId }),
      Company.findOne({ companyId: taskAssignment.companyId }),
      Support.findOne({ supportId: taskAssignment.linkedSupportId }),
      Module.findOne({ moduleId: taskAssignment.moduleId })
    ]);
    
    // ✅ NUEVO: Crear entrada en tarifario automáticamente
    const margen = (taskAssignment.tarifaCliente || 0) - (taskAssignment.tarifaConsultor || 0);
    const margenPorcentaje = taskAssignment.tarifaCliente > 0 
      ? ((margen / taskAssignment.tarifaCliente) * 100).toFixed(2)
      : 0;
    
    const tarifario = new Tarifario({
      tarifarioId: `tarifa_${taskAssignment.taskAssignmentId}`,
      assignmentId: taskAssignment.taskAssignmentId,
      consultorId: taskAssignment.consultorId,
      consultorNombre: user ? user.name : 'Desconocido',
      companyId: taskAssignment.companyId,
      companyName: company ? company.name : 'Desconocido',
      supportId: taskAssignment.linkedSupportId,
      supportName: support ? support.name : 'Soporte vinculado',
      projectId: null,
      projectName: null,
      moduleId: taskAssignment.moduleId,
      moduleName: module ? module.name : 'Desconocido',
      costoConsultor: taskAssignment.tarifaConsultor || 0,
      costoCliente: taskAssignment.tarifaCliente || 0,
      margen: margen,
      margenPorcentaje: parseFloat(margenPorcentaje),
      tipo: 'task',
      descripcionTarea: taskAssignment.descripcion || null,
      descripcion: taskAssignment.descripcion || '',
      isActive: true,
      needsRateReview: Boolean(taskAssignment.needsRateReview),
      createdBy: payload.createdBy
    });
    
    await tarifario.save();
    console.log('✅ Tarifario de tarea creado:', tarifario.tarifarioId);

    if (createdByPM && taskAssignment.needsRateReview) {
      (async () => {
        try {
          const pmDoc = await User.findOne({ userId: req.user.userId }, 'name').lean();
          const pmName = pmDoc?.name || req.user.userId || 'Project Manager';
          const descSnippet = taskAssignment.descripcion ? ` Descripción: "${taskAssignment.descripcion.slice(0, 110)}"` : '';
          await notifyAdmins({
            type: 'system',
            title: 'Asignación Pendiente de Tarifa',
            message: `${pmName} asignó una tarea a ${user?.name || taskAssignment.consultorId} en ${company?.name || taskAssignment.companyId}.${descSnippet} Fija sus tarifas en Tarifario.`,
            relatedId: taskAssignment.taskAssignmentId,
            actionUrl: 'tarifario'
          });
        } catch (nErr) {
          console.warn('Error notificando tarifa pendiente de tarea:', nErr.message);
        }
      })();
    }
    
    res.status(201).json({ 
      success: true, 
      message: createdByPM ? 'Tarea asignada exitosamente' : 'Asignación de tarea y tarifario creados exitosamente',
      data: sanitizeTaskAssignmentForRole(req, taskAssignment) 
    });
  } catch (error) {
    console.error('❌ Error creando asignación de tarea:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// PUT actualizar asignación de tarea
router.put('/:id', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
  }

  try {
    const existing = await TaskAssignment.findOne({ taskAssignmentId: req.params.id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Asignación de tarea no encontrada' });
    }

    const updates = { ...req.body };
    updates.updatedAt = new Date();

    if (isOperationalAdmin(req)) {
      const assignedCompanies = await getAssignedCompanyIds(req);
      if (!assignedCompanies.includes(existing.companyId) || (updates.companyId && !assignedCompanies.includes(updates.companyId))) {
        return res.status(403).json({ success: false, message: 'No tienes permisos para modificar tareas de esta empresa' });
      }
      delete updates.tarifaConsultor;
      delete updates.tarifaCliente;
      delete updates.needsRateReview;
    } else if (updates.tarifaConsultor !== undefined || updates.tarifaCliente !== undefined) {
      const nextCli = updates.tarifaCliente !== undefined ? Number(updates.tarifaCliente) : (existing.tarifaCliente || 0);
      const nextCon = updates.tarifaConsultor !== undefined ? Number(updates.tarifaConsultor) : (existing.tarifaConsultor || 0);
      updates.needsRateReview = nextCli <= 0 && nextCon <= 0;
    }
    
    const taskAssignment = await TaskAssignment.findOneAndUpdate(
      { taskAssignmentId: req.params.id },
      updates,
      { new: true, runValidators: true }
    );

    // ✅ Sincronizar tarifario asociado automáticamente
    const costoConsultor = taskAssignment.tarifaConsultor || 0;
    const costoCliente = taskAssignment.tarifaCliente || 0;
    const margen = costoCliente - costoConsultor;
    const margenPorcentaje = costoCliente > 0 
      ? parseFloat(((margen / costoCliente) * 100).toFixed(2))
      : 0;

    const tarifarioUpdates = {
      costoConsultor,
      costoCliente,
      margen,
      margenPorcentaje,
      isActive: taskAssignment.isActive !== false,
      needsRateReview: Boolean(taskAssignment.needsRateReview),
      updatedAt: new Date()
    };
    if (updates.moduleId) tarifarioUpdates.moduleId = updates.moduleId;
    if (updates.consultorId) tarifarioUpdates.consultorId = updates.consultorId;

    await Tarifario.updateOne(
      { assignmentId: req.params.id },
      { $set: tarifarioUpdates }
    );

    console.log('Asignación de tarea y tarifario actualizados');

    res.json({ 
      success: true, 
      message: 'Asignación de tarea actualizada exitosamente',
      data: sanitizeTaskAssignmentForRole(req, taskAssignment) 
    });
  } catch (error) {
    console.error('Error actualizando asignación de tarea:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al actualizar asignación de tarea' 
    });
  }
});

// DELETE eliminar asignación de tarea
router.delete('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    console.log('Eliminando asignación de tarea:', req.params.id);
    
    const taskAssignment = await TaskAssignment.findOneAndDelete({ 
      taskAssignmentId: req.params.id 
    });
    
    if (!taskAssignment) {
      return res.status(404).json({ success: false, message: 'Asignación de tarea no encontrada' });
    }

    const tarifarioDeleted = await Tarifario.deleteOne({ assignmentId: req.params.id });

    console.log('Resultado de eliminar la entrada del tarifario en asignación de tarea', tarifarioDeleted);
    console.log('Asignación de tarea eliminada');
    
    res.json({ 
      success: true, 
      message: 'Asignación de tarea eliminada exitosamente' 
    });
  } catch (error) {
    console.error('Error eliminando asignación de tarea:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error al eliminar asignación de tarea'
    });
  }
});

module.exports = router;
