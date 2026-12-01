const express = require('express');
const router = express.Router();
const Tarifario = require('../models/Tarifario');
const Assignment = require('../models/Assignment');
const ProjectAssignment = require('../models/ProjectAssignment');
const TaskAssignment = require('../models/TaskAssignment');
const Notification = require('../models/Notification');

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function isCliente(req) {
  return req.user?.role === 'cliente';
}

function requireAdmin(req, res) {
  if (!isAdmin(req)) {
    res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
    return false;
  }
  return true;
}

// GET todos los tarifarios
router.get('/', async (req, res) => {
  try {
    if (isAdmin(req)) {
      const tarifarios = await Tarifario.find();
      return res.json({ success: true, data: tarifarios });
    }

    if (isCliente(req)) {
      if (!req.user.companyId) {
        return res.json({ success: true, data: [] });
      }

      // Regla de privacidad estricta: solo tarifas pactadas de su empresa, ocultando costos internos y nombres de consultores
      const tarifarios = await Tarifario.find({ 
        companyId: req.user.companyId, 
        isActive: { $ne: false } 
      }).select('-costoConsultor -margen -margenPorcentaje -consultorId -consultorNombre');

      return res.json({ success: true, data: tarifarios });
    }

    return res.status(403).json({ success: false, message: 'Acceso denegado' });
  } catch (error) {
    console.error('❌ Error obteniendo tarifarios:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});


// GET tarifarios por assignmentId
router.get('/assignment/:assignmentId', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    const tarifarios = await Tarifario.find({ assignmentId: req.params.assignmentId });
    res.json({ success: true, data: tarifarios });
  } catch (error) {
    console.error('❌ Error obteniendo tarifarios por asignación:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET tarifario por ID
router.get('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    const tarifario = await Tarifario.findOne({ tarifarioId: req.params.id });
    if (!tarifario) {
      return res.status(404).json({ success: false, message: 'Tarifario no encontrado' });
    }
    res.json({ success: true, data: tarifario });
  } catch (error) {
    console.error('❌ Error obteniendo tarifario:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear tarifario
router.post('/', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    const tarifarioData = req.body;
    
    console.log('📥 Datos recibidos para crear tarifario:', tarifarioData);
    
    if (!tarifarioData.tarifarioId) {
      return res.status(400).json({ 
        success: false, 
        message: 'El campo tarifarioId es requerido' 
      });
    }

    const existingTarifario = await Tarifario.findOne({ 
      tarifarioId: tarifarioData.tarifarioId 
    });
    
    if (existingTarifario) {
      return res.status(400).json({ 
        success: false, 
        message: 'Ya existe un tarifario con ese ID' 
      });
    }

    // ✅ Calcular margen y margenPorcentaje automáticamente
    const costoConsultor = tarifarioData.costoConsultor || 0;
    const costoCliente = tarifarioData.costoCliente || 0;
    
    tarifarioData.margen = costoCliente - costoConsultor;
    tarifarioData.margenPorcentaje = costoCliente > 0 
      ? ((tarifarioData.margen / costoCliente) * 100).toFixed(2)
      : 0;

    const tarifario = new Tarifario(tarifarioData);
    await tarifario.save();

    console.log('✅ Tarifario creado:', tarifario.tarifarioId);

    res.status(201).json({ 
      success: true, 
      message: 'Tarifario creado exitosamente',
      data: tarifario 
    });
  } catch (error) {
    console.error('❌ Error creando tarifario:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al crear tarifario' 
    });
  }
});

// PUT actualizar tarifario
router.put('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    const tarifario = await Tarifario.findOne({ tarifarioId: req.params.id });
    if (!tarifario) {
      return res.status(404).json({ success: false, message: 'Tarifario no encontrado' });
    }

    const updates = req.body;
    updates.updatedAt = new Date();
    
    // ✅ Recalcular margen y porcentaje si se actualizan costos
    let resolvedConsultor = tarifario.costoConsultor || 0;
    let resolvedCliente = tarifario.costoCliente || 0;
    if (updates.costoConsultor !== undefined || updates.costoCliente !== undefined) {
      resolvedConsultor = updates.costoConsultor !== undefined 
        ? Number(updates.costoConsultor) 
        : (tarifario.costoConsultor || 0);
      
      resolvedCliente = updates.costoCliente !== undefined 
        ? Number(updates.costoCliente) 
        : (tarifario.costoCliente || 0);
      
      updates.costoConsultor = resolvedConsultor;
      updates.costoCliente = resolvedCliente;
      updates.margen = resolvedCliente - resolvedConsultor;
      updates.margenPorcentaje = resolvedCliente > 0 
        ? Number(((updates.margen / resolvedCliente) * 100).toFixed(2))
        : 0;
      updates.needsRateReview = resolvedCliente <= 0 && resolvedConsultor <= 0;
    }
    
    console.log('📝 Actualizando tarifario:', req.params.id, updates);
    
    Object.assign(tarifario, updates);
    await tarifario.save();

    // Sincronizar tarifa y bandera needsRateReview de vuelta a la asignación correspondiente
    if (updates.costoConsultor !== undefined || updates.costoCliente !== undefined) {
      const rateSync = {
        tarifaConsultor: resolvedConsultor,
        tarifaCliente: resolvedCliente,
        needsRateReview: Boolean(tarifario.needsRateReview)
      };

      if (tarifario.tipo === 'project') {
        await ProjectAssignment.updateOne({ projectAssignmentId: tarifario.assignmentId }, { $set: rateSync });
      } else if (tarifario.tipo === 'task') {
        await TaskAssignment.updateOne({ taskAssignmentId: tarifario.assignmentId }, { $set: rateSync });
      } else {
        await Assignment.updateOne({ assignmentId: tarifario.assignmentId }, { $set: rateSync });
      }

      // Limpiar notificación de "Asignación Pendiente de Tarifa" si ya quedó tarifada
      if (!tarifario.needsRateReview && tarifario.assignmentId) {
        await Notification.deleteMany({
          relatedId: tarifario.assignmentId,
          title: /Pendiente de Tarifa/i
        }).catch(() => {});
      }
    }

    console.log('✅ Tarifario actualizado');

    res.json({ 
      success: true, 
      message: 'Tarifario actualizado exitosamente',
      data: tarifario 
    });
  } catch (error) {
    console.error('❌ Error actualizando tarifario:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al actualizar tarifario' 
    });
  }
});

// DELETE eliminar tarifario
router.delete('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    console.log('🗑️ Eliminando tarifario:', req.params.id);
    
    const tarifario = await Tarifario.findOneAndDelete({ 
      tarifarioId: req.params.id 
    });
    
    if (!tarifario) {
      return res.status(404).json({ success: false, message: 'Tarifario no encontrado' });
    }
    
    console.log('✅ Tarifario eliminado');
    
    res.json({ 
      success: true, 
      message: 'Tarifario eliminado exitosamente' 
    });
  } catch (error) {
    console.error('❌ Error eliminando tarifario:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Error al eliminar tarifario' 
    });
  }
});

module.exports = router;
