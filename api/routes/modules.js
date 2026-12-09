const express = require('express');
const router = express.Router();
const Module = require('../models/Module');
const Assignment = require('../models/Assignment');
const ProjectAssignment = require('../models/ProjectAssignment');
const TaskAssignment = require('../models/TaskAssignment');

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function isAnyAdmin(req) {
  return req.user?.role === 'admin' || req.user?.role === 'admin_operativo';
}

async function getVisibleModuleIds(req) {
  if (isAdmin(req) || req.user?.role === 'admin_operativo') return null;

  if (req.user?.role === 'cliente') {
    const companyId = req.user.companyId;
    if (!companyId) return [];
    const [assignments, projectAssignments, taskAssignments] = await Promise.all([
      Assignment.find({ companyId, isActive: { $ne: false } }).select('moduleId'),
      ProjectAssignment.find({ companyId, isActive: { $ne: false } }).select('moduleId'),
      TaskAssignment.find({ companyId, isActive: { $ne: false } }).select('moduleId')
    ]);
    return [...new Set([
      ...assignments.map(item => item.moduleId),
      ...projectAssignments.map(item => item.moduleId),
      ...taskAssignments.map(item => item.moduleId)
    ].filter(Boolean))];
  }

  const userId = req.user.userId;
  const [assignments, projectAssignments, taskAssignments] = await Promise.all([
    Assignment.find({ userId, isActive: { $ne: false } }).select('moduleId'),
    ProjectAssignment.find({ $or: [{ consultorId: userId }, { userId }], isActive: { $ne: false } }).select('moduleId'),
    TaskAssignment.find({ $or: [{ consultorId: userId }, { userId }], isActive: { $ne: false } }).select('moduleId')
  ]);

  return [...new Set([
    ...assignments.map(item => item.moduleId),
    ...projectAssignments.map(item => item.moduleId),
    ...taskAssignments.map(item => item.moduleId)
  ].filter(Boolean))];
}


function requireAdmin(req, res) {
  if (!isAdmin(req)) {
    res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
    return false;
  }
  return true;
}

function requireAnyAdmin(req, res) {
  if (!isAnyAdmin(req)) {
    res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
    return false;
  }
  return true;
}

router.get('/', async (req, res) => {
  try {
    const visibleModuleIds = await getVisibleModuleIds(req);
    const query = visibleModuleIds ? { moduleId: { $in: visibleModuleIds } } : {};
    const modules = await Module.find(query);
    res.json({ success: true, data: modules });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const visibleModuleIds = await getVisibleModuleIds(req);
    if (visibleModuleIds && !visibleModuleIds.includes(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    }

    const module = await Module.findOne({ moduleId: req.params.id });
    if (!module) return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    res.json({ success: true, data: module });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', async (req, res) => {
  if (!requireAnyAdmin(req, res)) return;

  try {
    const data = { ...req.body };
    const cleanName = String(data.name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ success: false, message: 'El nombre del módulo es requerido' });
    }
    data.name = cleanName;
    if (data.description !== undefined) {
      data.description = String(data.description || '').trim();
    }

    // Garantizar moduleId único (evita colisiones si el frontend envía uno repetido)
    if (!data.moduleId || await Module.exists({ moduleId: data.moduleId })) {
      let uniqueId;
      let exists = true;
      while (exists) {
        const rand = Math.floor(1000 + Math.random() * 9000);
        uniqueId = `MOD${rand}`;
        exists = Boolean(await Module.exists({ moduleId: uniqueId }));
      }
      data.moduleId = uniqueId;
    }

    const module = new Module(data);
    await module.save();
    res.status(201).json({ success: true, message: 'Módulo creado exitosamente', data: module });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  if (!requireAnyAdmin(req, res)) return;

  try {
    const updates = { ...req.body };
    if (updates.name !== undefined) {
      const cleanName = String(updates.name || '').trim();
      if (!cleanName) {
        return res.status(400).json({ success: false, message: 'El nombre del módulo es requerido' });
      }
      updates.name = cleanName;
    }
    if (updates.description !== undefined) {
      updates.description = String(updates.description || '').trim();
    }
    delete updates.moduleId;

    const module = await Module.findOneAndUpdate(
      { moduleId: req.params.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!module) {
      return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    }

    res.json({ success: true, message: 'Módulo actualizado', data: module });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    const module = await Module.findOneAndDelete({ moduleId: req.params.id });
    if (!module) return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    res.json({ success: true, message: 'Módulo eliminado' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
