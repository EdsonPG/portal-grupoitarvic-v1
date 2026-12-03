const nodemailer = require('nodemailer');
const {
  PRIVACY_NOTICE_VERSION,
  getPrivacyNoticeMeta,
  formatMexicoDateTime,
  buildPrivacyNoticeBodyHtml,
  buildPrivacyNoticePlainText,
  generatePrivacyNoticePdfBuffer
} = require('./privacyNotice');

// Crear transporter de correo:
// - Si SMTP_HOST está configurado (Brevo, Resend, Google Workspace, Microsoft 365, correo corporativo @grupoitarvic.com), usa SMTP dedicado con SPF/DKIM/DMARC.
// - Si no, usa Gmail con EMAIL_USER y EMAIL_PASS como respaldo.
const smtpHost = process.env.SMTP_HOST ? process.env.SMTP_HOST.trim() : '';
const smtpPort = Number.parseInt(process.env.SMTP_PORT || '587', 10);
const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;

const transporter = smtpHost
  ? nodemailer.createTransport({
      host: smtpHost,
      port: Number.isFinite(smtpPort) ? smtpPort : 587,
      secure: smtpSecure,
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASS
      }
    })
  : nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

function getSenderEmail() {
  const raw = (process.env.EMAIL_FROM || process.env.SMTP_USER || process.env.EMAIL_USER || 'hecmanloans@gmail.com').trim();
  const angleMatch = raw.match(/<([^>]+)>/);
  return (angleMatch ? angleMatch[1] : raw).trim();
}

function escapeMailHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Verificar conexión al iniciar
transporter.verify()
  .then(() => console.log(`✅ Servidor de email conectado (${smtpHost ? `SMTP: ${smtpHost}` : 'Gmail'})`))
  .catch(err => console.error('❌ Error conectando email:', err.message));

/**
 * Envía un email de recuperación de contraseña optimizado para bandeja de entrada principal
 * @param {string} toEmail - Email del destinatario
 * @param {string} resetUrl - URL completa con el token de reset
 * @param {string} userName - Nombre del usuario
 */
async function sendPasswordResetEmail(toEmail, resetUrl, userName) {
  const currentYear = new Date().getFullYear();
  const senderEmail = getSenderEmail();
  
  const mailOptions = {
    from: `"Grupo IT ARVIC" <${senderEmail}>`,
    to: toEmail,
    replyTo: senderEmail,
    subject: 'Restablecimiento de contraseña - Portal Grupo IT ARVIC',
    text: `Hola ${userName},\n\nHemos recibido una solicitud para restablecer la contraseña de tu cuenta en el Portal Grupo IT ARVIC.\n\nPara restablecer tu contraseña, ingresa al siguiente enlace:\n${resetUrl}\n\nEste enlace expirará en 1 hora. Si no solicitaste este cambio, puedes ignorar este mensaje.\n\nAtentamente,\nGrupo IT ARVIC\nPortal de Gestión`,
    html: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Restablecimiento de Contraseña</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 40px 15px;">
          <tr>
            <td align="center">
              <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
                
                <!-- Encabezado Corporativo -->
                <tr>
                  <td style="background-color: #0f172a; padding: 28px 36px; text-align: left; border-bottom: 3px solid #0284c7;">
                    <span style="color: #ffffff; font-size: 18px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">
                      Grupo IT ARVIC
                    </span>
                    <p style="color: #94a3b8; font-size: 12px; margin: 4px 0 0 0;">Portal de Servicios y Gestión Corporativa</p>
                  </td>
                </tr>

                <!-- Contenido -->
                <tr>
                  <td style="padding: 36px 36px 28px 36px;">
                    <h2 style="color: #1e293b; font-size: 17px; margin: 0 0 16px 0; font-weight: 600;">
                      Recuperación de Contraseña
                    </h2>
                    
                    <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0 0 20px 0;">
                      Hola <strong>${userName}</strong>,<br><br>
                      Se ha generado una solicitud para restablecer la contraseña de acceso a tu cuenta en el Portal ARVIC.
                    </p>

                    <!-- Botón CTA Principal -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0;">
                      <tr>
                        <td align="center">
                          <a href="${resetUrl}" 
                             style="display: inline-block; background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 13px 32px; border-radius: 6px; font-size: 14px; font-weight: 600; text-align: center;">
                            Restablecer Contraseña
                          </a>
                        </td>
                      </tr>
                    </table>

                    <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 0 0 12px 0;">
                      Si el botón anterior no funciona en tu gestor de correo, copia y pega el siguiente enlace directo en tu navegador:
                    </p>
                    <p style="word-break: break-all; font-size: 12px; line-height: 1.4; background-color: #f8fafc; padding: 10px 12px; border-radius: 4px; border: 1px solid #e2e8f0; color: #0284c7; margin: 0 0 24px 0;">
                      ${resetUrl}
                    </p>

                    <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 0; padding-top: 16px; border-top: 1px solid #f1f5f9;">
                      Por seguridad, este enlace es válido durante 1 hora. Si no realizaste esta solicitud, puedes desestimar este correo con total tranquilidad.
                    </p>
                  </td>
                </tr>

                <!-- Pie de Página -->
                <tr>
                  <td style="background-color: #f8fafc; padding: 20px 36px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="color: #94a3b8; font-size: 11px; margin: 0; line-height: 1.4;">
                      © ${currentYear} Grupo IT ARVIC. Todos los derechos reservados.<br>
                      Mensaje transaccional de seguridad enviado a ${toEmail}.
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('📧 Email de reset enviado a:', toEmail, '| MessageId:', info.messageId);
  return info;
}

/**
 * Envía un email de soporte desde el Chatbot
 * @param {string} fromUser - Nombre del usuario que solicita soporte
 * @param {string} userEmail - Email del usuario que solicita soporte
 * @param {string} message - El mensaje o problema descrito
 */
async function sendSupportEmail(fromUser, userEmail, message) {
  const currentYear = new Date().getFullYear();
  const toEmail = process.env.EMAIL_USER || 'hecmanloans@gmail.com';
  const senderEmail = process.env.EMAIL_USER || 'hecmanloans@gmail.com';
  
  const mailOptions = {
    from: `"Grupo IT ARVIC" <${senderEmail}>`,
    to: toEmail,
    replyTo: userEmail,
    subject: `Solicitud de Soporte Técnico - ${fromUser}`,
    text: `Solicitud de Soporte Técnico\n\nUsuario: ${fromUser}\nCorreo: ${userEmail}\n\nMensaje:\n${message}\n\n--\nPortal Grupo IT ARVIC`,
    html: `
      <!DOCTYPE html>
      <html lang="es">
      <head><meta charset="UTF-8"></head>
      <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 40px 15px;">
          <tr>
            <td align="center">
              <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
                <tr>
                  <td style="background-color: #0f172a; padding: 24px 36px; text-align: left; border-bottom: 3px solid #0284c7;">
                    <span style="color: #ffffff; font-size: 16px; font-weight: 700; letter-spacing: 1px;">SOPORTE TÉCNICO ARVIC</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 36px;">
                    <p style="color: #475569; font-size: 14px; margin: 0 0 15px 0;"><strong>Usuario solicitante:</strong> ${fromUser}</p>
                    <p style="color: #475569; font-size: 14px; margin: 0 0 20px 0;"><strong>Correo de contacto:</strong> <a href="mailto:${userEmail}" style="color: #0284c7;">${userEmail}</a></p>
                    <div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 15px; border-radius: 4px; color: #1e293b; font-size: 14px; line-height: 1.5; white-space: pre-wrap;">
                      ${message}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f8fafc; padding: 16px 36px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="color: #94a3b8; font-size: 11px; margin: 0;">Portal ARVIC © ${currentYear}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('📧 Email de soporte enviado | MessageId:', info.messageId);
  return info;
}

/**
 * Envía un email de activación de cuenta / onboarding optimizado para Bandeja de Entrada Principal
 * @param {string} toEmail - Email del destinatario
 * @param {string} activationUrl - URL con token de activación
 * @param {string} userName - Nombre del usuario
 * @param {string} role - Rol asignado ('consultor', 'cliente', 'admin')
 */
async function sendAccountActivationEmail(toEmail, activationUrl, userName, role = 'consultor') {
  const currentYear = new Date().getFullYear();
  const senderEmail = getSenderEmail();
  const roleName = role === 'cliente'
    ? 'Cliente'
    : role === 'admin'
      ? 'Administrador'
      : role === 'admin_operativo'
        ? 'Project Manager'
        : 'Consultor';
  const cleanName = String(userName || 'Usuario').trim();
  const safeName = escapeMailHtml(cleanName);
  const safeRole = escapeMailHtml(roleName);
  const safeUrl = escapeMailHtml(activationUrl);

  const mailOptions = {
    from: `"Grupo IT ARVIC" <${senderEmail}>`,
    to: toEmail,
    replyTo: process.env.REPLY_TO_EMAIL || senderEmail,
    subject: `${cleanName}, activa tu cuenta en Portal ARVIC`,
    text: [
      `Hola ${cleanName},`,
      '',
      `Tu registro en el Portal Grupo IT ARVIC ya está listo con el perfil de ${roleName}.`,
      '',
      'Para completar tu acceso y definir tu contraseña personal, abre el siguiente enlace:',
      activationUrl,
      '',
      'Este enlace es personal y de un solo uso. Si tienes alguna duda o no solicitaste este registro, responde a este mismo correo para ayudarte.',
      '',
      'Saludos,',
      'Equipo Grupo IT ARVIC',
      'José Vasconcelos 200, int. 305, San Pedro Garza García, N.L., México'
    ].join('\n'),
    html: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Activación de cuenta - Portal ARVIC</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 28px 14px;">
          <tr>
            <td align="center">
              <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%; background-color: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0;">
                <tr>
                  <td style="padding: 24px 32px 16px 32px; border-bottom: 2px solid #0284c7;">
                    <div style="color: #0f172a; font-size: 17px; font-weight: 700; letter-spacing: 0.4px;">Grupo IT ARVIC</div>
                    <div style="color: #64748b; font-size: 12px; margin-top: 2px;">Portal de Gestión y Servicios</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 28px 32px 24px 32px;">
                    <p style="color: #1e293b; font-size: 15px; line-height: 1.6; margin: 0 0 14px 0;">
                      Hola <strong>${safeName}</strong>,
                    </p>
                    <p style="color: #334155; font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;">
                      Tu registro en el <strong>Portal Grupo IT ARVIC</strong> ya está listo con el perfil de <strong>${safeRole}</strong>.
                    </p>
                    <p style="color: #334155; font-size: 14px; line-height: 1.6; margin: 0 0 22px 0;">
                      Para completar tu acceso y definir tu contraseña personal, entra desde el siguiente botón:
                    </p>
                    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 22px 0;">
                      <tr>
                        <td style="background-color: #0284c7; border-radius: 6px;">
                          <a href="${safeUrl}" style="display: inline-block; color: #ffffff; text-decoration: none; padding: 12px 26px; font-size: 14px; font-weight: 600;">
                            Activar mi cuenta
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #64748b; font-size: 12.5px; line-height: 1.5; margin: 0 0 8px 0;">
                      Si el botón no abre correctamente, copia este enlace en tu navegador:
                    </p>
                    <p style="word-break: break-all; font-size: 12px; line-height: 1.45; color: #0284c7; margin: 0 0 20px 0;">
                      <a href="${safeUrl}" style="color: #0284c7; text-decoration: underline;">${safeUrl}</a>
                    </p>
                    <p style="color: #64748b; font-size: 12.5px; line-height: 1.5; margin: 0; padding-top: 14px; border-top: 1px solid #f1f5f9;">
                      Este enlace es personal y de un solo uso. Si tienes alguna duda o no solicitaste este registro, puedes responder a este mismo correo.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f8fafc; padding: 16px 32px; border-top: 1px solid #e2e8f0;">
                    <p style="color: #64748b; font-size: 11px; margin: 0; line-height: 1.5;">
                      © ${currentYear} Grupo IT ARVIC · José Vasconcelos 200, int. 305, San Pedro Garza García, N.L., México.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('📧 Email de activación enviado a:', toEmail, '| MessageId:', info.messageId);
  return info;
}

/**
 * Notificación de Estado de Reporte de Horas (Aprobado o Rechazado)
 */
async function sendReportStatusEmail({ toEmail, userName, status, hours, projectName, feedback = null, date = null }) {
  try {
    if (!toEmail) return null;
    const currentYear = new Date().getFullYear();
    const senderEmail = getSenderEmail();
    const isApproved = status === 'Aprobado';
    const statusColor = isApproved ? '#16a34a' : '#dc2626';
    const statusBg = isApproved ? '#dcfce7' : '#fee2e2';
    const statusLabel = isApproved ? 'Horas Aprobadas' : 'Reporte con Observaciones';
    const dateFormatted = date ? new Date(date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Reciente';

    const mailOptions = {
      from: `"Grupo IT ARVIC - Gestión" <${senderEmail}>`,
      to: toEmail,
      replyTo: senderEmail,
      subject: `${statusLabel}: ${hours}h en ${projectName || 'Servicio'} - Portal ARVIC`,
      text: `Hola ${userName},\n\nTu reporte de ${hours} hora(s) para "${projectName || 'Servicio'}" ha sido marcado como: ${status}.\n${feedback ? `\nObservaciones:\n${feedback}\n` : ''}\nPuedes consultar el detalle en el Portal de Consultores.\n\nAtentamente,\nGrupo IT ARVIC`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head><meta charset="UTF-8"></head>
        <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 35px 15px;">
            <tr>
              <td align="center">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
                  <tr>
                    <td style="background-color: #0f172a; padding: 24px 32px; border-bottom: 3px solid #0284c7;">
                      <span style="color: #ffffff; font-size: 17px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">
                        Grupo IT ARVIC
                      </span>
                      <p style="color: #94a3b8; font-size: 11px; margin: 3px 0 0 0;">Actualización de Registro de Horas</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 30px 32px;">
                      <p style="color: #475569; font-size: 14px; margin: 0 0 16px 0;">
                        Hola <strong>${userName}</strong>,
                      </p>
                      <div style="background-color: ${statusBg}; border-left: 4px solid ${statusColor}; padding: 14px 18px; border-radius: 6px; margin: 0 0 20px 0;">
                        <span style="display: block; font-size: 16px; font-weight: 700; color: ${statusColor}; margin-bottom: 4px;">
                          ${status === 'Aprobado' ? '✓ Reporte Aprobado' : '✕ Reporte Rechazado / Requiere Corrección'}
                        </span>
                        <span style="font-size: 13px; color: #334155;">
                          Tu reporte de <strong>${hours} hora(s)</strong> para <strong>${projectName || 'el servicio asignado'}</strong> correspondiente a la fecha <em>${dateFormatted}</em> ha sido evaluado por el administrador.
                        </span>
                      </div>

                      ${feedback ? `
                        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; margin-bottom: 20px;">
                          <strong style="color: #334155; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 6px;">
                            Observaciones del Administrador:
                          </strong>
                          <p style="margin: 0; color: #475569; font-size: 13px; line-height: 1.5; font-style: italic;">
                            "${feedback}"
                          </p>
                        </div>
                      ` : ''}

                      <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 0;">
                        ${isApproved 
                          ? 'Estas horas han sido consolidadas satisfactoriamente para tu próximo corte de honorarios.' 
                          : 'Por favor ingresa a tu portal para ajustar la descripción u horas y reenviarlo a revisión.'}
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f8fafc; padding: 16px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                        © ${currentYear} Grupo IT ARVIC. Notificación transaccional del sistema.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('📧 Email de estatus de reporte enviado a:', toEmail, '| MessageId:', info.messageId);
    return info;
  } catch (err) {
    console.error('❌ Error enviando email de estatus de reporte:', err.message);
    return null;
  }
}

/**
 * Notificación de Documento / Convenio / SOW pendiente de firma electrónica
 */
async function sendContractPendingSignEmail({ toEmail, recipientName, documentTitle, projectName, portalUrl = 'https://portal.grupoitarvic.com' }) {
  try {
    if (!toEmail) return null;
    const currentYear = new Date().getFullYear();
    const senderEmail = getSenderEmail();

    const mailOptions = {
      from: `"Grupo IT ARVIC - Legal" <${senderEmail}>`,
      to: toEmail,
      replyTo: senderEmail,
      subject: `Firma requerida: ${documentTitle} - Portal ARVIC`,
      text: `Estimado(a) ${recipientName},\n\nSe ha emitido un nuevo documento legal pendiente de tu formalización y firma electrónica:\n\nDocumento: ${documentTitle}\nProyecto/Servicio: ${projectName || 'Asignación'}\n\nPor favor ingresa a tu portal en el apartado "Mis Contratos y Convenios" o "Expediente Digital" para revisar la versión en PDF oficial o Word y registrar tu firma electrónica:\n${portalUrl}\n\nAtentamente,\nDirección Jurídica y Operativa\nGrupo IT ARVIC`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head><meta charset="UTF-8"></head>
        <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 35px 15px;">
            <tr>
              <td align="center">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
                  <tr>
                    <td style="background-color: #0f172a; padding: 24px 32px; border-bottom: 3px solid #0284c7;">
                      <span style="color: #ffffff; font-size: 17px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">
                        Grupo IT ARVIC
                      </span>
                      <p style="color: #94a3b8; font-size: 11px; margin: 3px 0 0 0;">Formalización Contractual Electrónica</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 30px 32px;">
                      <h2 style="color: #0f172a; font-size: 16px; margin: 0 0 14px 0;">
                        Documento Legal Listo para Firma
                      </h2>
                      <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0 0 18px 0;">
                        Estimado(a) <strong>${recipientName}</strong>,<br><br>
                        Se ha generado formalmente el documento <strong>${documentTitle}</strong> asociado al proyecto/servicio <strong>${projectName || 'asignado'}</strong>.
                      </p>

                      <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 14px; margin-bottom: 22px;">
                        <span style="color: #1d4ed8; font-weight: 600; font-size: 13px; display: block; margin-bottom: 4px;">
                          <i class="fa-solid fa-file-contract"></i> Validez y Formalización:
                        </span>
                        <p style="margin: 0; color: #1e3a8a; font-size: 12px; line-height: 1.5;">
                          Puedes descargar la versión en <strong>PDF oficial con membrete</strong> o en <strong>Word (.doc)</strong> directamente desde tu portal, así como formalizar mediante el panel de firma electrónica.
                        </p>
                      </div>

                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 15px 0 25px 0;">
                        <tr>
                          <td align="center">
                            <a href="${portalUrl}" 
                               style="display: inline-block; background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-size: 14px; font-weight: 600;">
                              Ir a Firmar Documento
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="color: #94a3b8; font-size: 11px; margin: 0; line-height: 1.4;">
                        Este documento cuenta con cadena de integridad digital. Si tienes dudas respecto a las cláusulas o tarifas pactadas, contáctanos a través del chat interno del portal.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f8fafc; padding: 16px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                        © ${currentYear} Grupo IT ARVIC. Aviso legal y contractual confidencial.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('📧 Email de solicitud de firma enviado a:', toEmail, '| MessageId:', info.messageId);
    return info;
  } catch (err) {
    console.error('❌ Error enviando email de solicitud de firma:', err.message);
    return null;
  }
}

/**
 * Notificación al Administrador cuando un documento es formalizado/firmado
 */
async function sendContractSignedNotificationToAdmin({ signerName, signerRole, documentTitle, projectName, toEmail = null }) {
  try {
    const targetEmail = toEmail || process.env.EMAIL_USER || 'hecmanloans@gmail.com';
    const currentYear = new Date().getFullYear();
    const senderEmail = getSenderEmail();

    const mailOptions = {
      from: `"Portal ARVIC - Alertas" <${senderEmail}>`,
      to: targetEmail,
      replyTo: senderEmail,
      subject: `[Firma Registrada] ${signerName} ha firmado: ${documentTitle}`,
      text: `Notificación para Administración:\n\nEl usuario ${signerName} (${signerRole}) ha formalizado y firmado electrónicamente el documento:\n- Documento: ${documentTitle}\n- Proyecto: ${projectName || 'N/A'}\n- Fecha: ${new Date().toLocaleString('es-MX')}\n\nPuedes consultar el documento firmado en el panel de Expedientes de Administración.\n\n--\nPortal Grupo IT ARVIC`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head><meta charset="UTF-8"></head>
        <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 15px;">
            <tr>
              <td align="center">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
                  <tr>
                    <td style="background-color: #0f172a; padding: 20px 30px; border-bottom: 3px solid #16a34a;">
                      <span style="color: #ffffff; font-size: 16px; font-weight: 700;">ALERTA ADMINISTRATIVA: FIRMA DE CONTRATO</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 24px 30px;">
                      <p style="color: #1e293b; font-size: 14px; line-height: 1.5; margin: 0 0 16px 0;">
                        Se ha registrado una nueva formalización electrónica con éxito en el sistema:
                      </p>
                      <ul style="color: #475569; font-size: 13px; line-height: 1.8; margin: 0 0 20px 0; padding-left: 20px;">
                        <li><strong>Firmante:</strong> ${signerName} (${signerRole})</li>
                        <li><strong>Documento:</strong> ${documentTitle}</li>
                        <li><strong>Proyecto / Servicio:</strong> ${projectName || 'General'}</li>
                        <li><strong>Fecha de formalización:</strong> ${new Date().toLocaleString('es-MX')}</li>
                      </ul>
                      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 12px; color: #166534; font-size: 12px;">
                        ✓ El estatus del documento ha cambiado a <strong>Formalizado / Firmado</strong> y está disponible para consulta o descarga en el panel de control.
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f8fafc; padding: 14px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="color: #94a3b8; font-size: 11px; margin: 0;">Portal ARVIC © ${currentYear}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('📧 Notificación de firma enviada a admin:', targetEmail, '| MessageId:', info.messageId);
    return info;
  } catch (err) {
    console.error('❌ Error enviando email de notificación de firma a admin:', err.message);
    return null;
  }
}

/**
 * Envía el correo de constancia con el Aviso de Privacidad Integral completo (HTML + texto + adjunto PDF)
 * inmediatamente después de que el usuario acepta los términos y activa su cuenta.
 */
async function sendPrivacyNoticeAcceptanceEmail({
  toEmail,
  userName,
  role = 'consultor',
  acceptedAt = new Date(),
  portalUrl = null,
  ipAddress = null,
  privacyConsents = {}
}) {
  try {
    if (!toEmail) return null;

    const currentYear = new Date().getFullYear();
    const senderEmail = getSenderEmail();
    const meta = getPrivacyNoticeMeta(portalUrl);
    const acceptedFormatted = formatMexicoDateTime(acceptedAt);
    const roleName = role === 'cliente'
      ? 'Cliente'
      : role === 'admin'
        ? 'Administrador'
        : role === 'admin_operativo'
          ? 'Project Manager'
          : 'Consultor Colaborador';

    const consents = {
      shareWithProspects: Boolean(privacyConsents && privacyConsents.shareWithProspects),
      keepForFutureProjects: Boolean(privacyConsents && privacyConsents.keepForFutureProjects),
      receiveCommunications: Boolean(privacyConsents && privacyConsents.receiveCommunications)
    };

    const noticeHtml = buildPrivacyNoticeBodyHtml({
      portalUrl: meta.portalUrl,
      userName,
      acceptedAt,
      ipAddress,
      privacyConsents: consents
    });

    const noticePlainText = buildPrivacyNoticePlainText({
      portalUrl: meta.portalUrl,
      userName,
      acceptedAt,
      ipAddress,
      privacyConsents: consents
    });

    const attachments = [];
    try {
      const pdfBuffer = await generatePrivacyNoticePdfBuffer({
        portalUrl: meta.portalUrl,
        userName,
        acceptedAt,
        ipAddress,
        privacyConsents: consents
      });
      if (pdfBuffer && pdfBuffer.length > 0) {
        attachments.push({
          filename: `Aviso_de_Privacidad_Integral_ARVIC_v${PRIVACY_NOTICE_VERSION}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        });
      }
    } catch (pdfErr) {
      console.error('⚠️ No se pudo adjuntar el PDF del Aviso de Privacidad (se enviará en el cuerpo):', pdfErr.message);
    }

    const safeUserName = String(userName || 'Usuario')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const mailOptions = {
      from: `"Grupo IT ARVIC - Privacidad" <${senderEmail}>`,
      to: toEmail,
      replyTo: meta.privacyEmail || senderEmail,
      subject: `Aviso de Privacidad Integral y Constancia de Aceptación (v${meta.version}) - ${meta.portalName}`,
      text: [
        `Hola ${userName || 'Usuario'},`,
        '',
        `Confirmamos que tu cuenta en ${meta.portalName} ha sido activada y quedó registrada tu aceptación del Aviso de Privacidad Integral (Versión ${meta.version}).`,
        '',
        `Titular: ${userName || 'Usuario'} (${toEmail})`,
        `Perfil: ${roleName}`,
        `Fecha de aceptación: ${acceptedFormatted}`,
        `Finalidades necesarias (incluyendo datos financieros/patrimoniales): Aceptado`,
        `Compartir perfil con prospectos de Arvic: ${consents.shareWithProspects ? 'Sí acepto' : 'No acepto'}`,
        `Conservar perfil para proyectos futuros: ${consents.keepForFutureProjects ? 'Sí acepto' : 'No acepto'}`,
        `Recibir comunicados, encuestas y capacitación: ${consents.receiveCommunications ? 'Sí acepto' : 'No acepto'}`,
        '',
        'A continuación encontrarás el contenido íntegro del Aviso de Privacidad Integral (también adjunto en formato PDF para tu resguardo):',
        '========================================================================',
        '',
        noticePlainText,
        '',
        '========================================================================',
        `© ${currentYear} ${meta.legalName}. Todos los derechos reservados.`
      ].join('\n'),
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Aviso de Privacidad Integral - Grupo IT ARVIC</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 12px;">
            <tr>
              <td align="center">
                <table role="presentation" width="660" cellpadding="0" cellspacing="0" style="max-width: 660px; width: 100%; background-color: #ffffff; border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0;">
                  <tr>
                    <td style="background-color: #0f172a; padding: 26px 32px; text-align: left; border-bottom: 3px solid #0284c7;">
                      <span style="color: #ffffff; font-size: 18px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">
                        Grupo IT ARVIC
                      </span>
                      <p style="color: #94a3b8; font-size: 12px; margin: 4px 0 0 0;">
                        Constancia de Aceptación y Aviso de Privacidad Integral (v${meta.version})
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 28px 32px 20px 32px;">
                      <p style="color: #334155; font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
                        Hola <strong>${safeUserName}</strong>,<br><br>
                        Te confirmamos que tu cuenta en <strong>${meta.portalName}</strong> fue activada correctamente y quedó registrada tu aceptación del <strong>Aviso de Privacidad Integral para Consultores Colaboradores (Versión ${meta.version})</strong>.
                      </p>

                      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; border-radius: 6px; padding: 14px 16px; margin: 0 0 22px 0;">
                        <div style="color: #166534; font-weight: 700; font-size: 13px; margin-bottom: 8px;">
                          ✓ Resumen de tu Registro de Aceptación
                        </div>
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size: 12.5px; color: #1e293b; line-height: 1.6;">
                          <tr><td style="padding: 2px 0; width: 42%; color: #475569;"><strong>Titular:</strong></td><td>${safeUserName} (${toEmail})</td></tr>
                          <tr><td style="padding: 2px 0; color: #475569;"><strong>Perfil:</strong></td><td>${roleName}</td></tr>
                          <tr><td style="padding: 2px 0; color: #475569;"><strong>Fecha de aceptación:</strong></td><td>${acceptedFormatted}</td></tr>
                          <tr><td style="padding: 2px 0; color: #475569;"><strong>Finalidades necesarias:</strong></td><td><strong style="color: #15803d;">Aceptado</strong></td></tr>
                          <tr><td style="padding: 2px 0; color: #475569;"><strong>Perfil con prospectos:</strong></td><td>${consents.shareWithProspects ? 'Sí acepto' : 'No acepto'}</td></tr>
                          <tr><td style="padding: 2px 0; color: #475569;"><strong>Perfil proyectos futuros:</strong></td><td>${consents.keepForFutureProjects ? 'Sí acepto' : 'No acepto'}</td></tr>
                          <tr><td style="padding: 2px 0; color: #475569;"><strong>Comunicados y capacitación:</strong></td><td>${consents.receiveCommunications ? 'Sí acepto' : 'No acepto'}</td></tr>
                        </table>
                      </div>

                      <p style="color: #475569; font-size: 12.5px; line-height: 1.5; margin: 0 0 18px 0;">
                        Para tu resguardo, a continuación se incluye el texto íntegro del Aviso de Privacidad Integral${attachments.length > 0 ? ', además de una copia adjunta en formato PDF' : ''}:
                      </p>

                      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 20px 22px; background-color: #ffffff;">
                        ${noticeHtml}
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f8fafc; padding: 18px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
                      <p style="color: #94a3b8; font-size: 11px; margin: 0; line-height: 1.5;">
                        © ${currentYear} ${meta.legalName}. Todos los derechos reservados.<br>
                        Constancia transaccional enviada a ${toEmail}. Para ejercer derechos ARCO o modificar preferencias escribe a ${meta.privacyEmail}.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
      attachments
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('📧 Email de Aviso de Privacidad Integral enviado a:', toEmail, '| Adjuntos:', attachments.length, '| MessageId:', info.messageId);
    return info;
  } catch (err) {
    console.error('❌ Error enviando email de Aviso de Privacidad Integral:', err.message);
    return null;
  }
}

/**
 * Envía el código OTP de 6 dígitos para Verificación en 2 Pasos (2FA)
 */
async function sendTwoFactorCodeEmail(toEmail, code, userName = 'Usuario', expiresInMinutes = 10) {
  const senderEmail = getSenderEmail();
  const safeName = escapeMailHtml(userName || 'Usuario');
  const safeCode = escapeMailHtml(String(code || '').trim());
  const currentYear = new Date().getFullYear();

  const mailOptions = {
    from: `"Portal ARVIC" <${senderEmail}>`,
    to: toEmail,
    subject: `${safeCode} es tu código de verificación — Portal ARVIC`,
    text: `Hola ${userName || 'Usuario'},\n\nTu código de verificación de 2 pasos para iniciar sesión en Portal ARVIC es:\n\n${code}\n\nEste código es válido durante ${expiresInMinutes} minutos y es de un solo uso.\n\nSi tú no solicitaste este acceso, te recomendamos cambiar tu contraseña de inmediato.\n\n— Portal ARVIC`,
    html: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Código de Verificación — Portal ARVIC</title>
      </head>
      <body style="margin:0; padding:0; background-color:#f1f5f9; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9; padding:32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px; background-color:#ffffff; border-radius:14px; overflow:hidden; box-shadow:0 6px 24px rgba(15,23,42,0.08); border:1px solid #e2e8f0;">
                <tr>
                  <td style="background-color:#0f172a; padding:24px 30px; text-align:center;">
                    <h1 style="margin:0; color:#ffffff; font-size:20px; font-weight:700; letter-spacing:0.3px;">Portal ARVIC</h1>
                    <p style="margin:6px 0 0; color:#94a3b8; font-size:13px;">Verificación en Dos Pasos (2FA)</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <p style="margin:0 0 14px; color:#0f172a; font-size:15px;">Hola <strong>${safeName}</strong>,</p>
                    <p style="margin:0 0 22px; color:#475569; font-size:14px; line-height:1.55;">
                      Ingresa el siguiente código de 6 dígitos para confirmar tu inicio de sesión en el Portal ARVIC:
                    </p>
                    <div style="background:#f0f9ff; border:2px dashed #0284c7; border-radius:12px; padding:18px; text-align:center; margin:0 0 22px;">
                      <div style="font-family:'Courier New', Courier, monospace; font-size:34px; font-weight:800; letter-spacing:10px; color:#0f172a; padding-left:10px;">${safeCode}</div>
                    </div>
                    <p style="margin:0 0 12px; color:#475569; font-size:13px; line-height:1.5;">
                      Este código expira en <strong>${expiresInMinutes} minutos</strong> y solo puede utilizarse una vez.
                    </p>
                    <p style="margin:0; color:#64748b; font-size:12px; line-height:1.5; background:#f8fafc; border-radius:8px; padding:10px 12px; border:1px solid #e2e8f0;">
                      Si no fuiste tú quien intentó iniciar sesión, ignora este correo y cambia tu contraseña a la brevedad.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color:#f8fafc; padding:14px 30px; text-align:center; border-top:1px solid #e2e8f0;">
                    <p style="margin:0; color:#94a3b8; font-size:11px;">© ${currentYear} Grupo IT ARVIC. Mensaje automático de seguridad.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('🔐 Código 2FA enviado a:', toEmail, '| MessageId:', info.messageId);
  return info;
}

module.exports = { 
  sendPasswordResetEmail, 
  sendSupportEmail, 
  sendAccountActivationEmail,
  sendPrivacyNoticeAcceptanceEmail,
  sendReportStatusEmail,
  sendContractPendingSignEmail,
  sendContractSignedNotificationToAdmin,
  sendTwoFactorCodeEmail
};

