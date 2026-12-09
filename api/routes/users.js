const express = require('express');
const router = express.Router();
const User = require('../models/User');
const parsedMinPasswordLength = Number.parseInt(process.env.MIN_PASSWORD_LENGTH || '10', 10);
const MIN_PASSWORD_LENGTH = Number.isFinite(parsedMinPasswordLength) ? parsedMinPasswordLength : 10;

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function redactUserPayload(payload = {}) {
  const safePayload = { ...payload };
  if (safePayload.password) {
    safePayload.password = '[REDACTED]';
  }
  if (safePayload.currentPassword) {
    safePayload.currentPassword = '[REDACTED]';
  }
  if (safePayload.newPassword) {
    safePayload.newPassword = '[REDACTED]';
  }
  if (safePayload.profilePhoto) {
    safePayload.profilePhoto = `[BASE64:${String(safePayload.profilePhoto).length} chars]`;
  }
  return safePayload;
}

function validatePasswordLength(password) {
  if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
  }
  return null;
}

const crypto = require('crypto');
const { sendAccountActivationEmail } = require('../utils/mailer');
const { decryptPassword } = require('../utils/passwordVault');
const { isOperationalAdmin, getAssignedCompanyIds, getConsultorIdsForCompanies } = require('../utils/roleScope');
const { getBaseUrl } = require('../utils/baseUrl');

// Campos seguros de consultores visibles para Project Manager (sin password, bóveda, 2FA secret ni datos fiscales/bancarios)
const PM_CONSULTOR_SELECT = 'userId name email phone role isActive isActivated twoFactorEnabled profilePhoto chatStatus createdAt updatedAt';
const PM_PUBLIC_USER_SELECT = 'userId name role isActive isActivated profilePhoto chatStatus';

function pickPMConsultorResponse(userDoc) {
  const u = typeof userDoc?.toObject === 'function' ? userDoc.toObject() : (userDoc || {});
  return {
    _id: u._id,
    userId: u.userId,
    name: u.name,
    email: u.email,
    phone: u.phone || null,
    role: u.role,
    isActive: u.isActive !== false,
    isActivated: u.isActivated !== false,
    twoFactorEnabled: Boolean(u.twoFactorEnabled),
    profilePhoto: u.profilePhoto || null,
    chatStatus: u.chatStatus || 'online',
    createdAt: u.createdAt,
    updatedAt: u.updatedAt
  };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// GET todos los usuarios
router.get('/', async (req, res) => {
  try {
    let users;
    if (isAdmin(req)) {
      users = await User.find().select('-password');
    } else if (isOperationalAdmin(req)) {
      const [selfUser, consultores, admins] = await Promise.all([
        User.findOne({ userId: req.user.userId }).select('-password -passwordVault -twoFactorSecret -twoFactorTempSecret'),
        User.find({ role: 'consultor' }).select(PM_CONSULTOR_SELECT),
        User.find({ role: 'admin', isActive: { $ne: false } }).select(PM_PUBLIC_USER_SELECT)
      ]);
      const mergedMap = new Map();
      if (selfUser) mergedMap.set(selfUser.userId, selfUser);
      consultores.forEach(c => mergedMap.set(c.userId, c));
      admins.forEach(a => { if (!mergedMap.has(a.userId)) mergedMap.set(a.userId, a); });
      users = Array.from(mergedMap.values());
    } else {
      users = await User.find({ isActive: true }).select('userId name role isActive isActivated profilePhoto chatStatus companyId companyName');
    }

    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET usuarios por rol
router.get('/role/:role', async (req, res) => {
  try {
    const { role } = req.params;
    if (isAdmin(req)) {
      const users = await User.find({ role }).select('-password');
      return res.json({ success: true, data: users });
    }
    if (isOperationalAdmin(req)) {
      if (role === 'consultor') {
        const users = await User.find({ role: 'consultor' }).select(PM_CONSULTOR_SELECT);
        return res.json({ success: true, data: users });
      }
      if (role === 'admin') {
        const users = await User.find({ role: 'admin', isActive: { $ne: false } }).select(PM_PUBLIC_USER_SELECT);
        return res.json({ success: true, data: users });
      }
      return res.status(403).json({ success: false, message: 'Acceso denegado para consultar este rol' });
    }
    const users = await User.find({ role, isActive: true }).select(PM_PUBLIC_USER_SELECT);
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Endpoint deshabilitado: nunca se deben exponer hashes o contraseñas al cliente.
router.get('/passwords', async (req, res) => {
  res.status(410).json({
    success: false,
    message: 'Endpoint deshabilitado por seguridad'
  });
});

// GET contraseña descifrada en bóveda (exclusivo para Administrador autenticado)
router.get('/:id/admin-password', async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado: Se requiere rol de administrador'
    });
  }

  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const mongoose = require('mongoose');
    const query = {
      $or: [
        { userId: req.params.id },
        ...(mongoose.isValidObjectId(req.params.id) ? [{ _id: req.params.id }] : [])
      ]
    };

    const user = await User.findOne(query).select('+passwordVault userId isActivated');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    const decrypted = user.passwordVault ? decryptPassword(user.passwordVault) : null;
    res.json({
      success: true,
      data: {
        userId: user.userId,
        hasStoredPassword: Boolean(decrypted),
        password: decrypted || null,
        isActivated: user.isActivated !== false
      }
    });
  } catch (error) {
    console.error('❌ Error obteniendo contraseña de bóveda:', error);
    res.status(500).json({ success: false, message: 'Error al consultar la credencial del usuario' });
  }
});

// GET individual SIN password
router.get('/:id', async (req, res) => {
  try {
    const canViewFullUser = isAdmin(req) || req.user.userId === req.params.id;
    const isPM = isOperationalAdmin(req);

    if (canViewFullUser) {
      const user = await User.findOne({ userId: req.params.id }).select('-password');
      if (!user) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      }
      return res.json({ success: true, data: user });
    }

    const user = await User.findOne({ userId: req.params.id })
      .select(isPM ? PM_CONSULTOR_SELECT : 'userId name role isActive isActivated profilePhoto chatStatus companyId companyName');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    if (isPM) {
      if (user.role === 'consultor') {
        return res.json({ success: true, data: pickPMConsultorResponse(user) });
      }
      if (user.isActive === false) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      }
      return res.json({
        success: true,
        data: {
          userId: user.userId,
          name: user.name,
          role: user.role,
          isActive: user.isActive,
          isActivated: user.isActivated,
          profilePhoto: user.profilePhoto,
          chatStatus: user.chatStatus
        }
      });
    }

    if (user.isActive === false) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }
    
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST crear usuario (Super Admin o Project Manager solo para consultores)
router.post('/', async (req, res) => {
  const isPM = isOperationalAdmin(req);
  if (!isAdmin(req) && !isPM) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const userData = { ...req.body };
    console.log('📥 Datos recibidos para crear usuario:', redactUserPayload(userData));

    // Candado estricto: Project Manager solo puede crear usuarios con rol consultor
    if (isPM) {
      const requestedRole = userData.role ? String(userData.role).trim() : 'consultor';
      if (requestedRole !== 'consultor') {
        return res.status(403).json({
          success: false,
          message: 'Acceso denegado: Como Project Manager solo puedes crear usuarios con rol Consultor'
        });
      }
      userData.role = 'consultor';
      userData.assignedCompanies = [];
      delete userData.companyId;
      delete userData.companyName;
    }
    
    // Normalizar email
    if (!userData.email) {
      return res.status(400).json({ success: false, message: 'El correo electrónico es requerido' });
    }
    userData.email = userData.email.trim().toLowerCase();

    if (userData.role === 'admin_operativo') {
      const companiesList = Array.isArray(userData.assignedCompanies)
        ? [...new Set(userData.assignedCompanies.map(id => String(id || '').trim()).filter(Boolean))]
        : [];
      if (companiesList.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Debes asignar al menos una empresa al Administrador Operativo'
        });
      }
      userData.assignedCompanies = companiesList;
    } else if (userData.assignedCompanies !== undefined) {
      userData.assignedCompanies = [];
    }

    // Auto-generar userId con formato estándar del portal: USR + 4 dígitos (ej. USR7079)
    if (!userData.userId || !userData.userId.startsWith('USR')) {
      let uniqueUserId;
      let exists = true;
      while (exists) {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        uniqueUserId = `USR${randomNum}`;
        const found = await User.findOne({ userId: uniqueUserId });
        if (!found) exists = false;
      }
      userData.userId = uniqueUserId;
    }

    // Verificar que no exista el usuario por userId o email
    const existingUser = await User.findOne({ 
      $or: [
        { userId: userData.userId },
        { email: userData.email }
      ]
    });

    if (existingUser) {
      // Si es un cliente y se está creando o reasignando para una empresa (solo Super Admin)
      if (!isPM && (existingUser.role === 'cliente' || userData.role === 'cliente')) {
        console.log(`🔄 Reasignando/actualizando usuario cliente existente (${existingUser.email}) a empresa ${userData.companyId}`);
        existingUser.role = 'cliente';
        existingUser.companyId = userData.companyId || existingUser.companyId;
        existingUser.companyName = userData.companyName || existingUser.companyName;
        if (userData.name) existingUser.name = userData.name;
        if (userData.phone) existingUser.phone = userData.phone;

        let activationToken = null;
        if (!userData.password || userData.sendActivationEmail) {
          const rawToken = crypto.randomBytes(32).toString('hex');
          activationToken = rawToken;
          existingUser.activationToken = hashToken(rawToken);
          existingUser.activationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
          existingUser.isActivated = false;
        } else {
          existingUser.password = userData.password;
          existingUser.isActivated = true;
        }
        existingUser.isActive = true;
        existingUser.updatedAt = new Date();
        await existingUser.save();

        if (activationToken) {
          const baseUrl = getBaseUrl(req);
          const activationUrl = `${baseUrl}/activate-account.html?token=${activationToken}`;
          try {
            await sendAccountActivationEmail(existingUser.email, activationUrl, existingUser.name, existingUser.role);
            console.log(`📧 Correo de activación reenviado a ${existingUser.email} con URL: ${activationUrl}`);
          } catch (mailErr) {
            console.error('⚠️ Error enviando correo de activación:', mailErr.message);
          }
        }

        const userResponse = existingUser.toObject();
        delete userResponse.password;
        delete userResponse.passwordVault;
        delete userResponse.activationToken;

        return res.status(200).json({
          success: true,
          message: 'Usuario cliente actualizado y enlace de activación enviado exitosamente.',
          data: userResponse,
          user: userResponse
        });
      }

      return res.status(400).json({ 
        success: false, 
        message: existingUser.email === userData.email 
          ? 'El correo electrónico ya se encuentra registrado' 
          : 'El identificador de usuario ya existe' 
      });
    }


    let activationToken = null;
    let sendActivation = false;

    // Si no se proporcionó contraseña, o si se solicita invitación por correo
    if (!userData.password || userData.sendActivationEmail) {
      sendActivation = true;
      const rawToken = crypto.randomBytes(32).toString('hex');
      activationToken = rawToken;
      userData.activationToken = hashToken(rawToken);
      userData.activationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 días de vigencia
      userData.isActivated = false;
      userData.isActive = true;
      // Contraseña temporal aleatoria fuerte
      userData.password = crypto.randomBytes(16).toString('hex') + 'A1!';
    } else {
      const passwordError = validatePasswordLength(userData.password);
      if (passwordError) {
        return res.status(400).json({ success: false, message: passwordError });
      }
      userData.isActivated = true;
      userData.isActive = userData.isActive !== undefined ? userData.isActive : true;
    }

    const user = new User(userData);
    await user.save();

    // Enviar correo de activación si corresponde
    if (sendActivation && activationToken) {
      const baseUrl = getBaseUrl(req);
      const activationUrl = `${baseUrl}/activate-account.html?token=${activationToken}`;

      try {
        await sendAccountActivationEmail(user.email, activationUrl, user.name, user.role);
        console.log(`📧 Correo de activación enviado a ${user.email} con URL: ${activationUrl}`);
      } catch (mailErr) {
        console.error('⚠️ Error enviando correo de activación:', mailErr.message);
      }
    }

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.passwordVault;
    delete userResponse.activationToken;

    res.status(201).json({ 
      success: true, 
      message: sendActivation 
        ? 'Usuario creado exitosamente. Se ha enviado un correo con el enlace de activación.' 
        : 'Usuario creado exitosamente.',
      data: userResponse,
      user: userResponse
    });
  } catch (error) {
    console.error('❌ Error creando usuario:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al crear usuario' 
    });
  }
});

// POST reenviar activación (Super Admin, o Project Manager solo a consultores)
router.post('/:id/resend-activation', async (req, res) => {
  const isPM = isOperationalAdmin(req);
  if (!isAdmin(req) && !isPM) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    const user = await User.findOne({ userId: req.params.id });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }
    if (isPM && user.role !== 'consultor') {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado: Como Project Manager solo puedes gestionar usuarios consultores'
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.activationToken = hashToken(rawToken);
    user.activationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    user.isActivated = false;
    await user.save();

    const baseUrl = getBaseUrl(req);
    const activationUrl = `${baseUrl}/activate-account.html?token=${rawToken}`;

    await sendAccountActivationEmail(user.email, activationUrl, user.name, user.role);
    console.log(`📧 Enlace de activación reenviado a ${user.email} con URL: ${activationUrl}`);

    res.json({
      success: true,
      message: `Enlace de activación reenviado exitosamente a ${user.email}`
    });
  } catch (error) {
    console.error('Error al reenviar activación:', error);
    res.status(500).json({ success: false, message: error.message || 'Error al reenviar correo de activación' });
  }
});

// PUT actualizar datos de cuenta (Mi Cuenta / Perfil / Datos Fiscales / Bancarios)
router.put('/:id/account-info', async (req, res) => {
  const isSelf = req.user?.userId === req.params.id;
  if (!isAdmin(req) && !isSelf) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: No tienes permisos para modificar este perfil' });
  }

  try {
    const {
      name,
      email,
      phone,
      address,
      calle,
      numExterior,
      numInterior,
      codigoPostal,
      colonia,
      municipio,
      ciudad,
      estado,
      pais,
      rfc,
      razonSocial,
      regimenFiscal,
      codigoPostalFiscal,
      calleFiscal,
      numExtFiscal,
      numIntFiscal,
      coloniaFiscal,
      municipioFiscal,
      estadoFiscal,
      clabe,
      bankName,
      password,
      assignedCompanies
    } = req.body;

    const user = await User.findOne({ userId: req.params.id });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    if (name) user.name = name.trim();
    if (isAdmin(req) && email && String(email).trim()) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        const duplicateEmail = await User.findOne({ email: normalizedEmail, userId: { $ne: user.userId } });
        if (duplicateEmail) {
          return res.status(400).json({ success: false, message: 'El correo electrónico ya está registrado en otra cuenta' });
        }
        user.email = normalizedEmail;
      }
    }
    if (phone !== undefined) user.phone = phone ? phone.trim() : null;
    if (address !== undefined) user.address = address ? address.trim() : null;
    
    // Domicilio personal detallado
    if (calle !== undefined) user.calle = calle ? calle.trim() : null;
    if (numExterior !== undefined) user.numExterior = numExterior ? numExterior.trim() : null;
    if (numInterior !== undefined) user.numInterior = numInterior ? numInterior.trim() : null;
    if (codigoPostal !== undefined) user.codigoPostal = codigoPostal ? codigoPostal.trim() : null;
    if (colonia !== undefined) user.colonia = colonia ? colonia.trim() : null;
    if (municipio !== undefined) user.municipio = municipio ? municipio.trim() : null;
    if (ciudad !== undefined) user.ciudad = ciudad ? ciudad.trim() : null;
    if (estado !== undefined) user.estado = estado ? estado.trim() : null;
    if (pais !== undefined) user.pais = pais ? pais.trim() : 'México';

    // Datos fiscales SAT detallados
    if (rfc !== undefined) user.rfc = rfc ? rfc.trim().toUpperCase() : null;
    if (razonSocial !== undefined) user.razonSocial = razonSocial ? razonSocial.trim() : null;
    if (regimenFiscal !== undefined) user.regimenFiscal = regimenFiscal ? regimenFiscal.trim() : null;
    if (codigoPostalFiscal !== undefined) user.codigoPostalFiscal = codigoPostalFiscal ? codigoPostalFiscal.trim() : null;
    if (calleFiscal !== undefined) user.calleFiscal = calleFiscal ? calleFiscal.trim() : null;
    if (numExtFiscal !== undefined) user.numExtFiscal = numExtFiscal ? numExtFiscal.trim() : null;
    if (numIntFiscal !== undefined) user.numIntFiscal = numIntFiscal ? numIntFiscal.trim() : null;
    if (coloniaFiscal !== undefined) user.coloniaFiscal = coloniaFiscal ? coloniaFiscal.trim() : null;
    if (municipioFiscal !== undefined) user.municipioFiscal = municipioFiscal ? municipioFiscal.trim() : null;
    if (estadoFiscal !== undefined) user.estadoFiscal = estadoFiscal ? estadoFiscal.trim() : null;

    // Bancarios
    if (clabe !== undefined) user.clabe = clabe ? clabe.trim() : null;
    if (bankName !== undefined) user.bankName = bankName ? bankName.trim() : null;

    // Empresas asignadas (solo Super Admin puede modificarlas para Administradores Operativos)
    if (isAdmin(req) && assignedCompanies !== undefined) {
      const normalizedCompanies = Array.isArray(assignedCompanies)
        ? [...new Set(assignedCompanies.map(id => String(id || '').trim()).filter(Boolean))]
        : [];
      if (user.role === 'admin_operativo' && normalizedCompanies.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'El Administrador Operativo debe tener al menos una empresa asignada'
        });
      }
      user.assignedCompanies = user.role === 'admin_operativo' ? normalizedCompanies : [];
    }

    // Contraseña (si admin la modifica directamente o usuario la envía)
    if (password && String(password).trim()) {
      const trimmedPassword = String(password).trim();
      if (trimmedPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'La contraseña debe tener al menos 6 caracteres' });
      }
      user.password = trimmedPassword;
      if (isAdmin(req) && user.isActivated === false) {
        user.isActivated = true;
        user.activationToken = null;
        user.activationExpires = null;
      }
    }

    user.updatedAt = new Date();
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.passwordVault;
    delete userResponse.activationToken;
    delete userResponse.resetPasswordToken;

    res.json({
      success: true,
      message: 'Datos de la cuenta actualizados correctamente',
      data: userResponse
    });
  } catch (error) {
    console.error('Error al actualizar datos de cuenta:', error);
    res.status(500).json({ success: false, message: error.message || 'Error al guardar los datos' });
  }
});

// PUT actualizar usuario
router.put('/:id', async (req, res) => {
  const isPM = isOperationalAdmin(req);
  const isSelf = req.user.userId === req.params.id;

  // Solo Super Admin, Project Manager (solo consultores) o el propio usuario
  if (!isAdmin(req) && !isPM && !isSelf) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: No tienes permisos para modificar este usuario' });
  }

  // Flujo dedicado y estrictamente acotado para Project Manager editando consultores
  if (isPM && !isSelf) {
    try {
      const mongoose = require('mongoose');
      const query = {
        $or: [
          { userId: req.params.id },
          ...(mongoose.isValidObjectId(req.params.id) ? [{ _id: req.params.id }] : [])
        ]
      };

      const targetUser = await User.findOne(query);
      if (!targetUser) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      }
      if (targetUser.role !== 'consultor') {
        return res.status(403).json({
          success: false,
          message: 'Acceso denegado: Como Project Manager solo puedes gestionar usuarios consultores'
        });
      }

      if (req.body.role && String(req.body.role).trim() !== 'consultor') {
        return res.status(403).json({
          success: false,
          message: 'Acceso denegado: No puedes cambiar el rol de un usuario consultor'
        });
      }

      const { name, email, phone, isActive, password } = req.body;

      if (name !== undefined) {
        const cleanName = String(name).trim();
        if (cleanName.length < 3) {
          return res.status(400).json({ success: false, message: 'El nombre debe tener al menos 3 caracteres' });
        }
        targetUser.name = cleanName;
      }

      if (email !== undefined && String(email).trim() !== '') {
        const normalizedEmail = String(email).trim().toLowerCase();
        if (normalizedEmail !== targetUser.email) {
          const duplicateEmail = await User.findOne({
            email: normalizedEmail,
            userId: { $ne: targetUser.userId }
          });
          if (duplicateEmail) {
            return res.status(400).json({
              success: false,
              message: 'El correo electrónico ya está registrado en otra cuenta'
            });
          }
          targetUser.email = normalizedEmail;
        }
      }

      if (phone !== undefined) {
        targetUser.phone = phone ? String(phone).trim() : null;
      }

      if (typeof isActive === 'boolean') {
        targetUser.isActive = isActive;
      }

      if (password !== undefined && String(password).trim() !== '') {
        const trimmedPwd = String(password).trim();
        const passwordError = validatePasswordLength(trimmedPwd);
        if (passwordError) {
          return res.status(400).json({ success: false, message: passwordError });
        }
        targetUser.password = trimmedPwd;
        if (targetUser.isActivated === false) {
          targetUser.isActivated = true;
          targetUser.activationToken = null;
          targetUser.activationExpires = null;
        }
      }

      targetUser.updatedAt = new Date();
      await targetUser.save();

      const safeResp = pickPMConsultorResponse(targetUser);
      return res.json({
        success: true,
        message: 'Consultor actualizado exitosamente',
        data: safeResp,
        user: safeResp
      });
    } catch (error) {
      console.error('❌ Error actualizando consultor (PM):', error);
      return res.status(400).json({
        success: false,
        message: error.message || 'Error al actualizar consultor'
      });
    }
  }

  // Si no es admin (es decir, autoedición de usuario no admin), no permitir escalar privilegios o cambiar estado activo
  if (!isAdmin(req)) {
    if (req.body.password) {
      return res.status(400).json({
        success: false,
        message: 'Usa el flujo de cambio de contraseña para actualizar tu contraseña'
      });
    }
    delete req.body.role;
    delete req.body.isActive;
    delete req.body.password;
    delete req.body.assignedCompanies;
  }

  try {
    const updates = req.body;
    
    if (updates.password !== undefined && String(updates.password).trim() === '') {
      delete updates.password;
    }
    
    console.log('📝 Actualizando usuario:', req.params.id, redactUserPayload(updates));
    
    const mongoose = require('mongoose');
    const query = { 
      $or: [
        { userId: req.params.id }, 
        ...(mongoose.isValidObjectId(req.params.id) ? [{ _id: req.params.id }] : [])
      ]
    };

    // Si se actualiza la contraseña, necesita re-hash
    if (updates.password) {
      const passwordError = validatePasswordLength(updates.password);
      if (passwordError) {
        return res.status(400).json({
          success: false,
          message: passwordError
        });
      }

      const user = await User.findOne(query);
      
      if (!user) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      }
      
      user.password = updates.password;
      
      // Actualizar otros campos si vienen
      if (updates.name) user.name = updates.name;
      if (updates.email) user.email = updates.email;
      if (updates.role) user.role = updates.role;
      if (updates.isActive !== undefined) user.isActive = updates.isActive;
      if (updates.assignedCompanies !== undefined) {
        user.assignedCompanies = Array.isArray(updates.assignedCompanies)
          ? [...new Set(updates.assignedCompanies.map(id => String(id || '').trim()).filter(Boolean))]
          : [];
      }
      
      user.updatedAt = new Date();
      await user.save();
      
      const userResponse = user.toObject();
      delete userResponse.password;
      delete userResponse.passwordVault;
      
      console.log('✅ Usuario actualizado con nueva contraseña');
      
      return res.json({ 
        success: true, 
        message: 'Usuario actualizado exitosamente',
        data: userResponse 
      });
    }

    // Actualización normal sin contraseña
    const user = await User.findOneAndUpdate(
      query,
      { ...updates, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    console.log('✅ Usuario actualizado');

    res.json({ 
      success: true, 
      message: 'Usuario actualizado exitosamente',
      data: user 
    });
  } catch (error) {
    console.error('❌ Error actualizando usuario:', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Error al actualizar usuario' 
    });
  }
});

// DELETE eliminar usuario
router.delete('/:id', async (req, res) => {
  // Solo admin puede borrar usuarios
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: Se requiere rol de administrador' });
  }

  try {
    if (req.params.id === 'admin') {
      return res.status(400).json({ success: false, message: 'No se puede eliminar el usuario administrador principal' });
    }

    console.log('🗑️ Eliminando usuario:', req.params.id);
    
    const user = await User.findOneAndDelete({ userId: req.params.id });  // ✅ userId
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }
    
    console.log('✅ Usuario eliminado');
    
    res.json({ 
      success: true, 
      message: 'Usuario eliminado exitosamente' 
    });
  } catch (error) {
    console.error('❌ Error eliminando usuario:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Error al eliminar usuario' 
    });
  }
});

// PUT actualizar foto de perfil
router.put('/:id/profile-photo', async (req, res) => {
  if (req.user.role !== 'admin' && req.user.userId !== req.params.id) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: No tienes permisos para modificar este usuario' });
  }

  try {
    const { profilePhoto } = req.body;
    
    if (!profilePhoto) {
      return res.status(400).json({ success: false, message: 'Se requiere la foto de perfil' });
    }

    // Validar tamaño (~2MB max en Base64)
    if (profilePhoto.length > 2 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'La imagen es demasiado grande (máximo 2MB)' });
    }

    const user = await User.findOneAndUpdate(
      { userId: req.params.id },
      { profilePhoto, updatedAt: new Date() },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    console.log('✅ Foto de perfil actualizada para:', req.params.id);
    res.json({ success: true, message: 'Foto actualizada', data: user });
  } catch (error) {
    console.error('❌ Error actualizando foto:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE eliminar foto de perfil
router.delete('/:id/profile-photo', async (req, res) => {
  if (req.user.role !== 'admin' && req.user.userId !== req.params.id) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: No tienes permisos para modificar este usuario' });
  }

  try {
    const user = await User.findOneAndUpdate(
      { userId: req.params.id },
      { profilePhoto: null, updatedAt: new Date() },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    console.log('✅ Foto de perfil eliminada para:', req.params.id);
    res.json({ success: true, message: 'Foto eliminada', data: user });
  } catch (error) {
    console.error('❌ Error eliminando foto:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT cambiar contraseña
router.put('/:id/change-password', async (req, res) => {
  if (!isAdmin(req) && req.user.userId !== req.params.id) {
    return res.status(403).json({ success: false, message: 'Acceso denegado: No tienes permisos para modificar este usuario' });
  }

  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Se requieren ambas contraseñas' });
    }

    const passwordError = validatePasswordLength(newPassword);
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    const mongoose = require('mongoose');
    const query = { 
      $or: [
        { userId: req.params.id }, 
        ...(mongoose.isValidObjectId(req.params.id) ? [{ _id: req.params.id }] : [])
      ]
    };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    // Verificar contraseña actual con bcrypt
    const isCurrentValid = await user.comparePassword(currentPassword);
    if (!isCurrentValid) {
      return res.status(401).json({ success: false, message: 'La contraseña actual es incorrecta' });
    }

    user.password = newPassword;
    user.updatedAt = new Date();
    await user.save();

    console.log('✅ Contraseña cambiada para:', req.params.id);
    res.json({ success: true, message: 'Contraseña actualizada exitosamente' });
  } catch (error) {
    console.error('❌ Error cambiando contraseña:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST restablecer 2FA (QR) de un usuario — Super Administrador (cualquiera) o Project Manager (solo consultores)
router.post('/:id/reset-2fa', async (req, res) => {
  const isPM = isOperationalAdmin(req);
  if (!isAdmin(req) && !isPM) {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado: No tienes permisos para restablecer el 2FA'
    });
  }

  try {
    const mongoose = require('mongoose');
    const query = {
      $or: [
        { userId: req.params.id },
        ...(mongoose.isValidObjectId(req.params.id) ? [{ _id: req.params.id }] : [])
      ]
    };

    if (isPM) {
      const targetUser = await User.findOne(query).select('userId role');
      if (!targetUser) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      }
      if (targetUser.role !== 'consultor') {
        return res.status(403).json({
          success: false,
          message: 'Acceso denegado: Como Project Manager solo puedes restablecer el 2FA de usuarios consultores'
        });
      }
    }

    const user = await User.findOneAndUpdate(
      query,
      {
        $set: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
          twoFactorTempSecret: null,
          twoFactorAttempts: 0,
          twoFactorLockedUntil: null,
          twoFactorLastUsedStep: null,
          twoFactorEnabledAt: null,
          updatedAt: new Date()
        }
      },
      { new: true }
    ).select(isPM ? PM_CONSULTOR_SELECT : '-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    console.log(`🔐 2FA (QR) restablecido por ${isPM ? 'PM' : 'admin'} para:`, user.userId);
    res.json({
      success: true,
      message: `Se restableció el 2FA de ${user.name}. En su próximo inicio de sesión en producción verá un nuevo código QR.`,
      data: user
    });
  } catch (error) {
    console.error('❌ Error restableciendo 2FA:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
