const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: [
      'report_created', 
      'report_validated',
      'report_approved', 
      'report_rejected', 
      'report_resubmitted', 
      'assignment_new', 
      'user_registered', 
      'system',
      'contract_assigned',
      'contract_signed'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    default: 'fa-solid fa-bell'
  },
  relatedId: {
    type: String,
    default: null
  },
  actionUrl: {
    type: String,
    default: null
  },
  read: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Índice compuesto para consultas frecuentes
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
