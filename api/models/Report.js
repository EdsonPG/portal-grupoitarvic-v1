const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reportId: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: String,
    required: true
  },
  assignmentId: {
    type: String,
    required: true
  },
  assignmentType: {
    type: String,
    enum: ['support', 'project', 'task'],
    required: true
  },
  companyId: {
    type: String,
    required: true
  },
  supportId: {
    type: String,
    required: false,
    default: null
  },
  projectId: {
    type: String,
    required: false,
    default: null
  },
  moduleId: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: false,
    default: ''
  },
  hours: {
    type: Number,
    required: true,
    min: 0
  },
  date: {
    type: Date,
    required: true
  },
  title: { 
    type: String 
  },
  ticket: {
    type: String,
    default: ''
  },
  rowId: {
    type: String,
    default: null
  },
  evidence: [{
    name: { type: String, default: 'Evidencia' },
    url: { type: String, required: true },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now }
  }],
  status: {
    type: String,
    enum: ['Borrador', 'Pendiente', 'Validado', 'Aprobado', 'Rechazado', 'Resubmitted'],
    default: 'Borrador'
  },
  feedback: {
    type: String,
    required: false,
    default: null
  },
  preApprovedBy: {
    type: String,
    default: null
  },
  preApprovedByName: {
    type: String,
    default: null
  },
  preApprovedAt: {
    type: Date,
    default: null
  },
  preApprovalNote: {
    type: String,
    default: ''
  },
  approvedBy: {
    type: String,
    default: null
  },
  approvedAt: {
    type: Date,
    default: null
  },
  billingPeriodId: {
    type: String,
    required: false,
    default: null
  },
  periodLocked: {
    type: Boolean,
    default: false
  },
  billingStatus: {
    type: String,
    enum: ['Sin Facturar', 'En Conciliacion', 'Facturado', 'Cerrado'],
    default: 'Sin Facturar'
  },
  isOvertime: {
    type: Boolean,
    default: false
  },
  overtimeHours: {
    type: Number,
    default: 0
  },
  overtimeStatus: {
    type: String,
    enum: ['Ninguna', 'Pendiente Autorización', 'Autorizada Cliente', 'Absorbida Interna', 'Rechazada'],
    default: 'Ninguna'
  },
  overtimeNote: {
    type: String,
    default: ''
  },
  overtimeResolvedBy: {
    type: String,
    default: null
  },
  overtimeResolvedAt: {
    type: Date,
    default: null
  },
  isLateSubmission: {
    type: Boolean,
    default: false
  },
  isAdditionalSubmission: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  resubmittedAt: {
    type: Date,
    required: false,
    default: null
  }
});

// Indexes for fast queries
reportSchema.index({ userId: 1, date: -1 });
reportSchema.index({ companyId: 1, date: -1 });
reportSchema.index({ companyId: 1, periodLocked: 1, date: -1 });
reportSchema.index({ assignmentId: 1 });

module.exports = mongoose.model('Report', reportSchema);