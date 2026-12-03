const mongoose = require('mongoose');

const pendingTicketSchema = new mongoose.Schema({
  ticketId: {
    type: String,
    required: true,
    unique: true
  },
  ticketCode: {
    type: String,
    required: true,
    trim: true
  },
  ticketCodeNormalized: {
    type: String,
    required: true,
    uppercase: true,
    trim: true
  },
  title: {
    type: String,
    default: '',
    trim: true
  },
  description: {
    type: String,
    default: '',
    trim: true
  },
  companyId: {
    type: String,
    default: null
  },
  companyName: {
    type: String,
    default: '',
    trim: true
  },
  supportId: {
    type: String,
    default: null
  },
  projectId: {
    type: String,
    default: null
  },
  serviceName: {
    type: String,
    default: '',
    trim: true
  },
  helpTopic: {
    type: String,
    default: '',
    trim: true
  },
  department: {
    type: String,
    default: '',
    trim: true
  },
  requesterName: {
    type: String,
    default: '',
    trim: true
  },
  externalCreatedAt: {
    type: String,
    default: '',
    trim: true
  },
  isOverdue: {
    type: Boolean,
    default: false
  },
  assignedUserId: {
    type: String,
    default: null
  },
  assignedUserName: {
    type: String,
    default: '',
    trim: true
  },
  priority: {
    type: String,
    default: 'Media',
    trim: true
  },
  status: {
    type: String,
    enum: ['Pendiente', 'En Proceso', 'Cerrado'],
    default: 'Pendiente'
  },
  source: {
    type: String,
    enum: ['excel', 'manual'],
    default: 'excel'
  },
  importedBy: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

pendingTicketSchema.index({ ticketCodeNormalized: 1, companyId: 1 });
pendingTicketSchema.index({ status: 1, updatedAt: -1 });
pendingTicketSchema.index({ companyId: 1, status: 1 });

module.exports = mongoose.model('PendingTicket', pendingTicketSchema);
