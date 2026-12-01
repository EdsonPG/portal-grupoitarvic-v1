const mongoose = require('mongoose');

const timesheetPermissionSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  weekStart: {
    type: String, // YYYY-MM-DD (Lunes de la semana)
    required: true,
    index: true
  },
  allowWeekend: {
    type: Boolean,
    default: false
  },
  allowLateSubmission: {
    type: Boolean,
    default: false
  },
  lateExpiresAt: {
    type: Date,
    default: null
  },
  weekendRequested: {
    type: Boolean,
    default: false
  },
  weekendRequestReason: {
    type: String,
    default: ''
  },
  lateRequested: {
    type: Boolean,
    default: false
  },
  lateRequestReason: {
    type: String,
    default: ''
  },
  grantedBy: {
    type: String,
    default: null
  },
  grantedAt: {
    type: Date,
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

timesheetPermissionSchema.index({ userId: 1, weekStart: 1 }, { unique: true });

module.exports = mongoose.model('TimesheetPermission', timesheetPermissionSchema);
