const express = require('express');
const router = express.Router();
const Support = require('../models/Support');
const Assignment = require('../models/Assignment');
const TaskAssignment = require('../models/TaskAssignment');

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function isAnyAdmin(req) {
  return req.user?.role === 'admin' || req.user?.role === 'admin_operativo';
}

async function getVisibleSupportIds(req) {
  if (isAnyAdmin(req)) return null;

  if (req.user?.role === 'cliente') {
    const companyId = req.user.companyId;
    if (!companyId) return [];
    const [assignments, taskAssignments] = await Promise.all([
      Assignment.find({ companyId, isActive: { $ne: false } }).select('supportId'),
      TaskAssignment.find({ companyId, isActive: { $ne: false } }).select('linkedSupportId')
    ]);
    return [...new Set([
      ...assignments.map(item => item.supportId),
      ...taskAssignments.map(item => item.linkedSupportId)
    ].filter(Boolean))];
  }

  const userId = req.user.userId;
  const [assignments, taskAssignments] = await Promise.all([
    Assignment.find({ userId, isActive: { $ne: false } }).select('supportId'),
    TaskAssignment.find({ $or: [{ consultorId: userId }, { userId }], isActive: { $ne: false } }).select('linkedSupportId')
  ]);

  return [...new Set([
    ...assignments.map(item => item.supportId),
    ...taskAssignments.map(item => item.linkedSupportId)
  ].filter(Boolean))];
}


function requireAdmin(req, res) {
  if (!isAdmin(req)) {
    res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de Super Administrador' });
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

function sanitizeSupportForRole(req, support) {
  if (!support) return support;
  const doc = typeof support.toObject === 'function' ? support.toObject() : { ...support };
  // Regla de negocio: el consultor nunca debe ver límites internos de bolsa de horas (maxHours)
  if (req.user?.role === 'consultor') {
    delete doc.maxHours;
  }
  return doc;
}

router.get('/', async (req, res) => {
  try {
    const visibleSupportIds = await getVisibleSupportIds(req);
    const query = visibleSupportIds ? { supportId: { $in: visibleSupportIds } } : {};
    const supports = await Support.find(query);
    const data = req.user?.role === 'consultor'
      ? supports.map(s => sanitizeSupportForRole(req, s))
      : supports;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const visibleSupportIds = await getVisibleSupportIds(req);
    if (visibleSupportIds && !visibleSupportIds.includes(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Soporte no encontrado' });
    }

    const support = await Support.findOne({ supportId: req.params.id });
    if (!support) return res.status(404).json({ success: false, message: 'Soporte no encontrado' });
    res.json({ success: true, data: sanitizeSupportForRole(req, support) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', async (req, res) => {
  if (!requireAnyAdmin(req, res)) return;

  try {
    const data = { ...req.body };
    
    if (!data.supportId) {
      data.supportId = `SUP${Date.now()}`;
    }
    data.maxHours = Math.max(0, Number(data.maxHours) || 0);

    const support = new Support(data);
    await support.save();
    res.status(201).json({ success: true, message: 'Soporte creado', data: support });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  if (!requireAnyAdmin(req, res)) return;

  try {
    const updates = { ...req.body };
    if (updates.maxHours !== undefined) {
      updates.maxHours = Math.max(0, Number(updates.maxHours) || 0);
    }

    const support = await Support.findOneAndUpdate(
      { supportId: req.params.id },
      updates,
      { new: true }
    );

    if (!support) {
      return res.status(404).json({ success: false, message: 'Soporte no encontrado' });
    }

    res.json({ success: true, message: 'Soporte actualizado', data: support });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    const support = await Support.findOneAndDelete({ supportId: req.params.id });
    if (!support) return res.status(404).json({ success: false, message: 'Soporte no encontrado' });
    res.json({ success: true, message: 'Soporte eliminado' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
