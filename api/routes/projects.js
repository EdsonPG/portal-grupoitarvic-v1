const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const ProjectAssignment = require('../models/ProjectAssignment');

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function isAnyAdmin(req) {
  return req.user?.role === 'admin' || req.user?.role === 'admin_operativo';
}

async function getVisibleProjectIds(req) {
  if (isAnyAdmin(req)) return null;

  if (req.user?.role === 'cliente') {
    const companyId = req.user.companyId;
    if (!companyId) return [];
    const projectAssignments = await ProjectAssignment.find({ companyId, isActive: { $ne: false } }).select('projectId');
    return [...new Set(projectAssignments.map(item => item.projectId).filter(Boolean))];
  }

  const projectAssignments = await ProjectAssignment.find({
    $or: [{ consultorId: req.user.userId }, { userId: req.user.userId }],
    isActive: { $ne: false }
  }).select('projectId');

  return [...new Set(projectAssignments.map(item => item.projectId).filter(Boolean))];
}


// GET todos los proyectos
router.get('/', async (req, res) => {
  try {
    const visibleProjectIds = await getVisibleProjectIds(req);
    const query = visibleProjectIds ? { projectId: { $in: visibleProjectIds } } : {};
    const projects = await Project.find(query);
    res.json({ success: true, data: projects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const visibleProjectIds = await getVisibleProjectIds(req);
    if (visibleProjectIds && !visibleProjectIds.includes(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    }

    const project = await Project.findOne({ projectId: req.params.id });
    if (!project) return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear proyecto
router.post('/', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
  }

  try {
    const data = req.body;
    if (!data.projectId) {  
      data.projectId = `PRJ${Date.now()}`; 
    }
    const project = new Project(data);
    await project.save();
    res.status(201).json({ success: true, message: 'Proyecto creado', data: project });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PUT actualizar proyecto
router.put('/:id', async (req, res) => {
  if (!isAnyAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador o Project Manager' });
  }

  try {
    const project = await Project.findOneAndUpdate(
      { projectId: req.params.id }, 
      req.body,
      { new: true }
    );
    if (!project) return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    res.json({ success: true, message: 'Proyecto actualizado', data: project });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// DELETE eliminar proyecto
router.delete('/:id', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const project = await Project.findOneAndDelete({ projectId: req.params.id }); 
    if (!project) return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    res.json({ success: true, message: 'Proyecto eliminado' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
