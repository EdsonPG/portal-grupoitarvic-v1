const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const {
  sendPasswordResetEmail,
  sendAccountActivationEmail,
  sendPrivacyNoticeAcceptanceEmail
} = require('../utils/mailer');
const {
  PRIVACY_NOTICE_VERSION,
  getPrivacyNoticeMeta,
  buildPrivacyNoticeBodyHtml
} = require('../utils/privacyNotice');
const { encryptPassword, decryptPassword } = require('../utils/passwordVault');
const {
  generateTotpSecret,
  verifyTotpCode,
  formatSecretForDisplay,
  generateTotpQrDataUrl
} = require('../utils/totp');
const { getBaseUrl } = require('../utils/baseUrl');
const parsedMinPasswordLength = Number.parseInt(process.env.MIN_PASSWORD_LENGTH || '10', 10);
const MIN_PASSWORD_LENGTH = Number.isFinite(parsedMinPasswordLength) ? parsedMinPasswordLength : 10;

const TWO_FACTOR_TOKEN_MINUTES = 15;
const TWO_FACTOR_MAX_ATTEMPTS = 5;
const TWO_FACTOR_LOCK_MINUTES = 5;

function getJwtSecret() {
  return process.env.JWT_SECRET || '7e87715a68d0b18fd296808a354a372c3eb03378e63f9a0b82eab69f493b4f767a7e7a7338c3e0f4a180b2cf44fe78e211769d22f824cec2286a2278621f2316';
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function isLocalRequest(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  return (
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('[::1]')
  );
}

function shouldRequireTwoFactor(req, user) {
  if (user && user.twoFactorBypass === true) {
    return false;
  }

  const explicitFlag = String(process.env.TWO_FACTOR_ENABLED || '').trim().toLowerCase();
  if (explicitFlag === 'true' || explicitFlag === '1') return true;
  if (explicitFlag === 'false' || explicitFlag === '0') return false;

  const vercelEnv = String(process.env.VERCEL_ENV || '').trim().toLowerCase();
  if (vercelEnv) {
    return vercelEnv === 'production';
  }
  if (isLocalRequest(req)) {
    return false;
  }
  return process.env.NODE_ENV === 'production';
}

function serializeAuthUser(user) {
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    companyId: user.companyId || null,
    companyName: user.companyName || null,
    assignedCompanies: Array.isArray(user.assignedCompanies) ? user.assignedCompanies : [],
    twoFactorEnabled: Boolean(user.twoFactorEnabled)
  };
}

function issueSessionToken(user) {
  return jwt.sign(
    {
      userId: user.userId,
      email: user.email,
      role: user.role,
      companyId: user.companyId || null,
      companyName: user.companyName || null,
      assignedCompanies: Array.isArray(user.assignedCompanies) ? user.assignedCompanies : []
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
}

function issueTwoFactorTempToken(user) {
  return jwt.sign(
    {
      userId: user.userId,
      purpose: '2fa_pending'
    },
    getJwtSecret(),
    { expiresIn: `${TWO_FACTOR_TOKEN_MINUTES}m` }
  );
}

// ============================================
// LOGIN Y AUTENTICACIÓN
// ============================================

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { userId, password } = req.body;

    console.log('Intento de login:', { userId });

    if (!userId || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Usuario y contraseña son requeridos' 
      });
    }

    const loginIdentifier = String(userId).trim();

    // Buscar usuario por userId o email
    const user = await User.findOne({ 
      $or: [
        { userId: { $regex: new RegExp('^' + escapeRegExp(loginIdentifier) + '$', 'i') } },
        { email: loginIdentifier.toLowerCase() }
      ]
    }).select('+passwordVault +twoFactorSecret +twoFactorTempSecret');

    console.log('Usuario encontrado:', user ? 'SÍ' : 'NO');

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuario o contraseña incorrectos' 
      });
    }

    if (!user.isActive) {
      return res.status(401).json({ 
        success: false, 
        message: 'Tu cuenta se encuentra inactiva. Contacta al administrador.' 
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuario o contraseña incorrectos' 
      });
    }

    // Backfill seguro de bóveda cifrada para usuarios creados antes de esta función
    if (!user.passwordVault) {
      try {
        const encrypted = encryptPassword(String(password));
        if (encrypted) {
          await User.updateOne({ _id: user._id }, { $set: { passwordVault: encrypted } });
        }
      } catch (vaultErr) {
        console.warn('⚠️ No se pudo sincronizar passwordVault en login:', vaultErr.message);
      }
    }

    // Verificar si aplica Verificación en 2 Pasos con App Autenticadora QR (TOTP)
    // Activa automáticamente en producción; desactivada en desarrollo local (controlable con TWO_FACTOR_ENABLED)
    if (shouldRequireTwoFactor(req, user)) {
      const tempToken = issueTwoFactorTempToken(user);
      const accountLabel = user.email || user.userId;

      if (user.twoFactorEnabled && user.twoFactorSecret) {
        return res.json({
          success: true,
          requires2FA: true,
          twoFactorMode: 'verify',
          tempToken,
          accountLabel,
          message: 'Ingresa el código de 6 dígitos de tu app autenticadora.'
        });
      }

      // Primera vez (o tras restablecimiento por Admin): generar o reutilizar secreto temporal + QR
      let plainSecret = user.twoFactorTempSecret ? decryptPassword(user.twoFactorTempSecret) : null;
      if (!plainSecret) {
        plainSecret = generateTotpSecret();
        const encryptedTemp = encryptPassword(plainSecret);
        await User.updateOne(
          { _id: user._id },
          {
            $set: {
              twoFactorTempSecret: encryptedTemp,
              twoFactorAttempts: 0,
              twoFactorLockedUntil: null
            }
          }
        );
      }

      const { qrDataUrl } = await generateTotpQrDataUrl({
        secret: plainSecret,
        accountName: accountLabel
      });

      return res.json({
        success: true,
        requires2FA: true,
        twoFactorMode: 'setup',
        tempToken,
        qrDataUrl,
        manualKey: formatSecretForDisplay(plainSecret),
        accountLabel,
        message: 'Escanea el código QR con Google Authenticator o Microsoft Authenticator e ingresa el código de 6 dígitos.'
      });
    }

    const token = issueSessionToken(user);

    res.json({
      success: true,
      message: 'Login exitoso',
      token,
      user: serializeAuthUser(user)
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor' 
    });
  }
});

// POST /api/auth/verify-2fa — Validar código TOTP de 6 dígitos (setup inicial con QR o verificación habitual)
router.post('/verify-2fa', async (req, res) => {
  try {
    const { tempToken, code } = req.body || {};
    const cleanCode = String(code || '').replace(/\D/g, '').trim();

    if (!tempToken || cleanCode.length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Ingresa el código de 6 dígitos de tu app autenticadora.'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(tempToken, getJwtSecret());
    } catch (_) {
      return res.status(401).json({
        success: false,
        code: '2FA_SESSION_EXPIRED',
        message: 'Tu sesión de verificación expiró. Inicia sesión nuevamente.'
      });
    }

    if (!decoded || decoded.purpose !== '2fa_pending' || !decoded.userId) {
      return res.status(401).json({
        success: false,
        code: '2FA_INVALID_TOKEN',
        message: 'Token de verificación inválido. Inicia sesión nuevamente.'
      });
    }

    const user = await User.findOne({ userId: decoded.userId }).select('+twoFactorSecret +twoFactorTempSecret');
    if (!user || user.isActive === false) {
      return res.status(401).json({
        success: false,
        message: 'Cuenta no válida o inactiva.'
      });
    }

    // Verificar bloqueo temporal por intentos fallidos
    if (user.twoFactorLockedUntil && new Date(user.twoFactorLockedUntil).getTime() > Date.now()) {
      const waitMinutes = Math.ceil((new Date(user.twoFactorLockedUntil).getTime() - Date.now()) / 60000);
      return res.status(429).json({
        success: false,
        code: '2FA_LOCKED',
        message: `Demasiados intentos fallidos. Intenta nuevamente en ${waitMinutes} minuto(s).`
      });
    }

    const isAlreadyConfigured = Boolean(user.twoFactorEnabled && user.twoFactorSecret);
    const encryptedSource = isAlreadyConfigured ? user.twoFactorSecret : user.twoFactorTempSecret;
    const plainSecret = encryptedSource ? decryptPassword(encryptedSource) : null;

    if (!plainSecret) {
      return res.status(400).json({
        success: false,
        code: '2FA_SESSION_EXPIRED',
        message: 'No se encontró la configuración del autenticador. Inicia sesión nuevamente.'
      });
    }

    const verification = verifyTotpCode(plainSecret, cleanCode, { window: 1 });

    // Prevenir reutilización exacta del mismo código de 30s (replay attack)
    const isReplayedStep = Boolean(
      isAlreadyConfigured &&
      verification.valid &&
      user.twoFactorLastUsedStep !== null &&
      user.twoFactorLastUsedStep !== undefined &&
      verification.matchedStep <= Number(user.twoFactorLastUsedStep)
    );

    if (!verification.valid || isReplayedStep) {
      const nextAttempts = Number(user.twoFactorAttempts || 0) + 1;
      const remaining = Math.max(0, TWO_FACTOR_MAX_ATTEMPTS - nextAttempts);
      const updateFields = { twoFactorAttempts: nextAttempts };
      if (remaining === 0) {
        updateFields.twoFactorAttempts = 0;
        updateFields.twoFactorLockedUntil = new Date(Date.now() + TWO_FACTOR_LOCK_MINUTES * 60 * 1000);
      }
      await User.updateOne({ _id: user._id }, { $set: updateFields });

      if (isReplayedStep) {
        return res.status(401).json({
          success: false,
          message: 'Ese código ya fue utilizado. Espera a que tu app genere un código nuevo.'
        });
      }

      return res.status(401).json({
        success: false,
        message: remaining > 0
          ? `Código incorrecto. Verifica que la hora de tu celular sea automática. Te quedan ${remaining} intento(s).`
          : `Demasiados intentos fallidos. Espera ${TWO_FACTOR_LOCK_MINUTES} minutos e intenta nuevamente.`
      });
    }

    // Código válido: si era primera configuración (setup), activar 2FA permanentemente
    const updateOnSuccess = {
      twoFactorAttempts: 0,
      twoFactorLockedUntil: null,
      twoFactorLastUsedStep: verification.matchedStep
    };
    if (!isAlreadyConfigured) {
      updateOnSuccess.twoFactorEnabled = true;
      updateOnSuccess.twoFactorSecret = user.twoFactorTempSecret;
      updateOnSuccess.twoFactorTempSecret = null;
      updateOnSuccess.twoFactorEnabledAt = new Date();
      user.twoFactorEnabled = true;
    }

    await User.updateOne({ _id: user._id }, { $set: updateOnSuccess });

    const token = issueSessionToken(user);
    return res.json({
      success: true,
      twoFactorJustEnabled: !isAlreadyConfigured,
      message: !isAlreadyConfigured
        ? '¡Autenticador vinculado correctamente! Iniciando sesión...'
        : 'Verificación completada',
      token,
      user: serializeAuthUser(user)
    });
  } catch (error) {
    console.error('❌ Error en verify-2fa:', error);
    return res.status(500).json({
      success: false,
      message: 'Error verificando el código. Intenta nuevamente.'
    });
  }
});

// GET /api/auth/validate
router.get('/validate', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Token no proporcionado' 
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret());
    if (decoded && decoded.purpose === '2fa_pending') {
      return res.status(401).json({
        success: false,
        message: 'Verificación en dos pasos pendiente'
      });
    }
  } catch (jwtError) {
    return res.status(401).json({ 
      success: false, 
      message: 'Token inválido o expirado' 
    });
  }

  try {
    const user = await User.findOne({ userId: decoded.userId }).select('-password');

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Usuario no encontrado' 
      });
    }

    if (user.isActive === false) {
      return res.status(401).json({
        success: false,
        message: 'Tu cuenta se encuentra inactiva'
      });
    }

    res.json({
      success: true,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId || null,
        companyName: user.companyName || null,
        assignedCompanies: Array.isArray(user.assignedCompanies) ? user.assignedCompanies : []
      }
    });
  } catch (dbError) {
    console.error('⚠️ Error temporal de BD en /api/auth/validate:', dbError.message);
    res.status(503).json({ 
      success: false, 
      transient: true,
      message: 'Servicio temporalmente no disponible' 
    });
  }
});

// ============================================
// RECUPERACIÓN DE CONTRASEÑA
// ============================================

// POST /api/auth/forgot-password — Solicitar restablecimiento
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'El correo electrónico es requerido'
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    console.log('📧 Solicitud de recuperación para:', normalizedEmail);

    // Buscar usuario por email
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      console.log('⚠️ Email no encontrado:', normalizedEmail);
      return res.status(404).json({
        success: false,
        message: 'El correo electrónico no se encuentra registrado en el sistema.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'La cuenta asociada a este correo se encuentra inactiva. Contacte al administrador.'
      });
    }

    // Generar token de reset (64 bytes hex = 128 chars)
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Guardar token y expiración (1 hora)
    user.resetPasswordToken = hashResetToken(resetToken);
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hora
    await user.save();

    const baseUrl = getBaseUrl(req);
    const resetUrl = `${baseUrl}/reset-password.html?token=${resetToken}`;

    console.log('🔗 Reset URL generada para recuperación de contraseña');

    // Enviar email
    await sendPasswordResetEmail(user.email, resetUrl, user.name);

    console.log('✅ Email de recuperación enviado a:', user.email);

    res.json({
      success: true,
      message: 'Se ha enviado un enlace a tu correo electrónico para restablecer tu contraseña.'
    });

  } catch (error) {
    console.error('❌ Error en forgot-password:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar la solicitud. Intente nuevamente.'
    });
  }
});

// POST /api/auth/reset-password — Restablecer contraseña con token
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token y nueva contraseña son requeridos'
      });
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
      });
    }

    console.log('🔐 Intento de reset de contraseña');

    const hashedToken = hashResetToken(token);

    const user = await User.findOne({
      resetPasswordToken: { $in: [hashedToken, token] },
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      console.log('⚠️ Token inválido o expirado');
      return res.status(400).json({
        success: false,
        message: 'El enlace de restablecimiento es inválido o ha expirado. Solicita uno nuevo.'
      });
    }

    // Actualizar contraseña
    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.updatedAt = new Date();
    await user.save();

    console.log('✅ Contraseña restablecida para:', user.email, '(', user.role, ')');

    res.json({
      success: true,
      message: 'Contraseña restablecida exitosamente. Ya puedes iniciar sesión.'
    });

  } catch (error) {
    console.error('❌ Error en reset-password:', error);
    res.status(500).json({
      success: false,
      message: 'Error al restablecer la contraseña. Intente nuevamente.'
    });
  }
});

// ============================================
// ACTIVACIÓN DE CUENTA / ONBOARDING
// ============================================

// GET /api/auth/privacy-notice — Obtener el Aviso de Privacidad Integral oficial (público)
router.get('/privacy-notice', (req, res) => {
  try {
    const portalUrl = getBaseUrl(req);
    const interactive = req.query.interactive === '1' || req.query.interactive === 'true';
    const meta = getPrivacyNoticeMeta(portalUrl);
    const html = buildPrivacyNoticeBodyHtml({ portalUrl, interactive });
    res.json({
      success: true,
      version: meta.version,
      meta,
      html
    });
  } catch (error) {
    console.error('Error generando Aviso de Privacidad:', error);
    res.status(500).json({ success: false, message: 'No se pudo cargar el Aviso de Privacidad.' });
  }
});

// GET /api/auth/verify-activation-token/:token
router.get('/verify-activation-token/:token', async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Token no proporcionado' });
    }

    const hashedToken = hashResetToken(token);
    const user = await User.findOne({
      activationToken: { $in: [hashedToken, token] },
      activationExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'El enlace de activación es inválido o ha expirado. Solicite uno nuevo a Administración.'
      });
    }

    res.json({
      success: true,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Error al verificar token de activación:', error);
    res.status(500).json({ success: false, message: 'Error en el servidor al verificar token' });
  }
});

// POST /api/auth/activate-account — Fijar contraseña y activar usuario
router.post('/activate-account', async (req, res) => {
  try {
    const { token, password, name, phone, privacyAccepted, privacyConsents } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: 'Token y contraseña son requeridos'
      });
    }

    if (privacyAccepted !== true) {
      return res.status(400).json({
        success: false,
        message: 'Es obligatorio aceptar el Aviso de Privacidad Integral para activar tu cuenta.'
      });
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
      });
    }

    const hashedToken = hashResetToken(token);
    const user = await User.findOne({
      activationToken: { $in: [hashedToken, token] },
      activationExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'El enlace de activación es inválido o ha expirado. Solicite un nuevo enlace.'
      });
    }

    const acceptedAt = new Date();
    const forwardedFor = req.headers['x-forwarded-for'];
    const clientIp = (typeof forwardedFor === 'string' && forwardedFor.split(',')[0].trim())
      || req.ip
      || (req.socket && req.socket.remoteAddress)
      || null;
    const normalizedConsents = {
      shareWithProspects: Boolean(privacyConsents && privacyConsents.shareWithProspects),
      keepForFutureProjects: Boolean(privacyConsents && privacyConsents.keepForFutureProjects),
      receiveCommunications: Boolean(privacyConsents && privacyConsents.receiveCommunications)
    };

    // Activar usuario y registrar aceptación del Aviso de Privacidad Integral
    user.password = password;
    user.isActivated = true;
    user.isActive = true;
    user.activationToken = null;
    user.activationExpires = null;
    if (name && name.trim()) user.name = name.trim();
    if (phone && phone.trim()) user.phone = phone.trim();
    user.privacyAcceptance = {
      accepted: true,
      version: PRIVACY_NOTICE_VERSION,
      acceptedAt,
      ipAddress: clientIp,
      userAgent: req.headers['user-agent'] || null,
      shareWithProspects: normalizedConsents.shareWithProspects,
      keepForFutureProjects: normalizedConsents.keepForFutureProjects,
      receiveCommunications: normalizedConsents.receiveCommunications
    };
    user.updatedAt = acceptedAt;

    await user.save();

    console.log(`✅ Cuenta activada exitosamente para ${user.email} (${user.role})`);

    // Enviar el correo con el Aviso de Privacidad Integral completo + PDF adjunto antes de responder
    // (await es obligatorio en Vercel Serverless para que no se corte el envío al cerrar la respuesta)
    const portalUrl = getBaseUrl(req);
    try {
      await sendPrivacyNoticeAcceptanceEmail({
        toEmail: user.email,
        userName: user.name,
        role: user.role,
        acceptedAt,
        portalUrl,
        ipAddress: clientIp,
        privacyConsents: normalizedConsents
      });
    } catch (mailErr) {
      console.error('⚠️ Error enviando correo de Aviso de Privacidad tras activación:', mailErr.message);
    }

    // Generar JWT para login directo
    const jwtSecret = process.env.JWT_SECRET || '7e87715a68d0b18fd296808a354a372c3eb03378e63f9a0b82eab69f493b4f767a7e7a7338c3e0f4a180b2cf44fe78e211769d22f824cec2286a2278621f2316';
    const jwtToken = jwt.sign(
      { 
        userId: user.userId,
        email: user.email,
        role: user.role,
        companyId: user.companyId || null,
        companyName: user.companyName || null,
        assignedCompanies: Array.isArray(user.assignedCompanies) ? user.assignedCompanies : []
      },
      jwtSecret,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      message: '¡Cuenta activada exitosamente! Bienvenido(a) a Portal ARVIC.',
      token: jwtToken,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId || null,
        companyName: user.companyName || null,
        assignedCompanies: Array.isArray(user.assignedCompanies) ? user.assignedCompanies : [],
        profilePhoto: user.profilePhoto || null
      }
    });


  } catch (error) {
    console.error('❌ Error al activar cuenta:', error);
    res.status(500).json({
      success: false,
      message: 'Error al activar la cuenta. Intente nuevamente.'
    });
  }
});

module.exports = router;

