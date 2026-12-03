const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { encryptPassword } = require('../utils/passwordVault');

const userSchema = new mongoose.Schema({
  userId: { 
    type: String, 
    required: true, 
    unique: true 
  },
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true,
    unique: true,
    lowercase: true
  },
  password: { 
    type: String, 
    required: true 
  },
  passwordVault: {
    type: String,
    default: null,
    select: false
  },
  role: { 
    type: String, 
    enum: ['admin', 'admin_operativo', 'consultor', 'cliente'], 
    required: true 
  },
  assignedCompanies: {
    type: [String],
    default: []
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  isActivated: {
    type: Boolean,
    default: true
  },
  activationToken: {
    type: String,
    default: null
  },
  activationExpires: {
    type: Date,
    default: null
  },
  profilePhoto: {
    type: String,
    default: null
  },
  phone: {
    type: String,
    default: null
  },
  address: {
    type: String,
    default: null
  },
  calle: { type: String, default: null },
  numExterior: { type: String, default: null },
  numInterior: { type: String, default: null },
  codigoPostal: { type: String, default: null },
  colonia: { type: String, default: null },
  municipio: { type: String, default: null },
  ciudad: { type: String, default: null },
  estado: { type: String, default: null },
  pais: { type: String, default: 'México' },
  rfc: {
    type: String,
    default: null
  },
  razonSocial: {
    type: String,
    default: null
  },
  regimenFiscal: {
    type: String,
    default: null
  },
  codigoPostalFiscal: {
    type: String,
    default: null
  },
  calleFiscal: { type: String, default: null },
  numExtFiscal: { type: String, default: null },
  numIntFiscal: { type: String, default: null },
  coloniaFiscal: { type: String, default: null },
  municipioFiscal: { type: String, default: null },
  estadoFiscal: { type: String, default: null },
  clabe: {
    type: String,
    default: null
  },
  bankName: {
    type: String,
    default: null
  },
  companyId: {
    type: String,
    default: null
  },
  companyName: {
    type: String,
    default: null
  },
  chatStatus: {
    type: String,
    enum: ['online', 'away', 'offline'],
    default: 'offline'
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  },
  resetPasswordToken: {
    type: String,
    default: null
  },
  resetPasswordExpires: {
    type: Date,
    default: null
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    default: null,
    select: false
  },
  twoFactorTempSecret: {
    type: String,
    default: null,
    select: false
  },
  twoFactorAttempts: {
    type: Number,
    default: 0
  },
  twoFactorLockedUntil: {
    type: Date,
    default: null
  },
  twoFactorLastUsedStep: {
    type: Number,
    default: null
  },
  twoFactorEnabledAt: {
    type: Date,
    default: null
  },
  twoFactorBypass: {
    type: Boolean,
    default: false
  },
  privacyAcceptance: {
    accepted: { type: Boolean, default: false },
    version: { type: String, default: null },
    acceptedAt: { type: Date, default: null },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
    shareWithProspects: { type: Boolean, default: false },
    keepForFutureProjects: { type: Boolean, default: false },
    receiveCommunications: { type: Boolean, default: false }
  }
});

// Hash password antes de guardar
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  // Salvaguarda: si ya es un hash de bcrypt, no volver a encriptar
  if (this.password && (this.password.startsWith('$2a$') || this.password.startsWith('$2b$'))) {
    return next();
  }
  
  try {
    const plainPassword = String(this.password);
    this.passwordVault = encryptPassword(plainPassword);
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(plainPassword, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Método para comparar contraseñas
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema); 
