const User = require('../models/User');
const Assignment = require('../models/Assignment');
const ProjectAssignment = require('../models/ProjectAssignment');
const TaskAssignment = require('../models/TaskAssignment');
const Report = require('../models/Report');

function isSuperAdmin(req) {
  return req.user?.role === 'admin';
}

function isOperationalAdmin(req) {
  return req.user?.role === 'admin_operativo';
}

function isAnyAdmin(req) {
  return isSuperAdmin(req) || isOperationalAdmin(req);
}

/**
 * Obtiene en vivo las empresas asignadas a un Administrador Operativo desde MongoDB
 * para que los cambios de cartera aplicados por el Super Admin surtan efecto de inmediato.
 */
async function getAssignedCompanyIds(req) {
  if (isSuperAdmin(req)) return null; // null = acceso global sin restricción
  if (!isOperationalAdmin(req)) return [];

  const user = await User.findOne({ userId: req.user.userId })
    .select('assignedCompanies')
    .lean();

  const raw = Array.isArray(user?.assignedCompanies)
    ? user.assignedCompanies
    : (Array.isArray(req.user?.assignedCompanies) ? req.user.assignedCompanies : []);

  return [...new Set(raw.map(id => String(id || '').trim()).filter(Boolean))];
}

/**
 * Obtiene los userIds de consultores vinculados a una lista de empresas
 * (vía asignaciones de soporte, proyecto, tarea o reportes registrados).
 */
async function getConsultorIdsForCompanies(companyIds = []) {
  if (!Array.isArray(companyIds) || companyIds.length === 0) return [];

  const [supAssigns, prjAssigns, tskAssigns, reports] = await Promise.all([
    Assignment.find({ companyId: { $in: companyIds } }).select('userId').lean(),
    ProjectAssignment.find({ companyId: { $in: companyIds } }).select('consultorId userId').lean(),
    TaskAssignment.find({ companyId: { $in: companyIds } }).select('consultorId userId').lean(),
    Report.find({ companyId: { $in: companyIds } }).select('userId').lean()
  ]);

  const ids = new Set();
  supAssigns.forEach(a => { if (a.userId) ids.add(a.userId); });
  prjAssigns.forEach(a => { if (a.consultorId) ids.add(a.consultorId); if (a.userId) ids.add(a.userId); });
  tskAssigns.forEach(a => { if (a.consultorId) ids.add(a.consultorId); if (a.userId) ids.add(a.userId); });
  reports.forEach(r => { if (r.userId) ids.add(r.userId); });

  return Array.from(ids);
}

/**
 * Obtiene las empresas vinculadas a un consultor específico.
 */
async function getCompanyIdsForConsultor(consultorUserId) {
  if (!consultorUserId) return [];

  const [supAssigns, prjAssigns, tskAssigns, reports] = await Promise.all([
    Assignment.find({ userId: consultorUserId, isActive: { $ne: false } }).select('companyId').lean(),
    ProjectAssignment.find({ $or: [{ consultorId: consultorUserId }, { userId: consultorUserId }], isActive: { $ne: false } }).select('companyId').lean(),
    TaskAssignment.find({ $or: [{ consultorId: consultorUserId }, { userId: consultorUserId }], isActive: { $ne: false } }).select('companyId').lean(),
    Report.find({ userId: consultorUserId }).select('companyId').lean()
  ]);

  const ids = new Set();
  supAssigns.forEach(a => { if (a.companyId) ids.add(a.companyId); });
  prjAssigns.forEach(a => { if (a.companyId) ids.add(a.companyId); });
  tskAssigns.forEach(a => { if (a.companyId) ids.add(a.companyId); });
  reports.forEach(r => { if (r.companyId) ids.add(r.companyId); });

  return Array.from(ids);
}

module.exports = {
  isSuperAdmin,
  isOperationalAdmin,
  isAnyAdmin,
  getAssignedCompanyIds,
  getConsultorIdsForCompanies,
  getCompanyIdsForConsultor
};
