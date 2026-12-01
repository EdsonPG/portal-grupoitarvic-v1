/**
 * === AVISO DE PRIVACIDAD INTEGRAL PARA CONSULTORES COLABORADORES ===
 * Fuente única de verdad (Versión 1.0) para:
 *  - Modal de lectura previa en activate-account.html (GET /api/auth/privacy-notice)
 *  - Cuerpo completo HTML y texto plano en el correo de constancia al aceptar términos
 *  - Adjunto PDF oficial descargable generado con pdfmake
 */

const pdfMake = require('pdfmake');

pdfMake.setFonts({
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique'
  }
});

const PRIVACY_NOTICE_VERSION = '1.0';
const ARVIC_ADDRESS = 'José Vasconcelos 200, interior 305, colonia Tampiquito, C.P. 66240, San Pedro Garza García, Nuevo León, México';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMexicoDateTime(dateInput) {
  if (!dateInput) return '______________________________';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  try {
    return new Intl.DateTimeFormat('es-MX', {
      timeZone: 'America/Mexico_City',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(d) + ' (hora de México)';
  } catch (e) {
    return d.toISOString();
  }
}

function getPrivacyNoticeMeta(portalUrl) {
  const legalName = process.env.ARVIC_LEGAL_NAME || 'Grupo IT ARVIC, S.A. de C.V.';
  const portalName = process.env.PORTAL_NAME || 'Portal ARVIC';
  const resolvedPortalUrl = (portalUrl || process.env.APP_URL || 'https://portal.grupoitarvic.com').replace(/\/$/, '');
  const privacyEmail = process.env.PRIVACY_EMAIL || process.env.EMAIL_USER || 'privacidad@grupoitarvic.com';
  const privacyOfficer = process.env.PRIVACY_OFFICER || 'Departamento de Protección de Datos Personales de Grupo IT ARVIC';
  const updatedAt = process.env.PRIVACY_NOTICE_DATE || '1 de diciembre de 2026';

  return {
    version: PRIVACY_NOTICE_VERSION,
    updatedAt,
    legalName,
    commercialName: 'Grupo IT Arvic',
    address: ARVIC_ADDRESS,
    portalName,
    portalUrl: resolvedPortalUrl,
    privacyEmail,
    privacyOfficer
  };
}

function normalizeConsents(consents) {
  if (!consents || typeof consents !== 'object') {
    return {
      hasSelections: false,
      shareWithProspects: null,
      keepForFutureProjects: null,
      receiveCommunications: null
    };
  }
  return {
    hasSelections: true,
    shareWithProspects: Boolean(consents.shareWithProspects),
    keepForFutureProjects: Boolean(consents.keepForFutureProjects),
    receiveCommunications: Boolean(consents.receiveCommunications)
  };
}

function formatChoiceText(choice, yesLabel, noLabel) {
  if (choice === true) return `( X ) ${yesLabel}   (   ) ${noLabel}`;
  if (choice === false) return `(   ) ${yesLabel}   ( X ) ${noLabel}`;
  return `(   ) ${yesLabel}   (   ) ${noLabel}`;
}

function formatChoiceHtml(choice, yesLabel, noLabel) {
  const yesMark = choice === true
    ? '<strong style="color:#0284c7;">(&nbsp;X&nbsp;)</strong>'
    : '(&nbsp;&nbsp;&nbsp;)';
  const noMark = choice === false
    ? '<strong style="color:#0f172a;">(&nbsp;X&nbsp;)</strong>'
    : '(&nbsp;&nbsp;&nbsp;)';
  return `${yesMark} ${yesLabel} &nbsp;&nbsp; ${noMark} ${noLabel}`;
}

const DATA_CATEGORIES_TABLE = [
  ['Identificación', 'Nombre completo, firma, CURP, fecha de nacimiento, nacionalidad e imagen de su identificación oficial vigente'],
  ['Contacto', 'Domicilio, correo electrónico y teléfono'],
  ['Fiscales', 'RFC, régimen fiscal, constancia de situación fiscal, opinión de cumplimiento de obligaciones fiscales y los CFDI que emite a Arvic'],
  ['Profesionales y académicos', 'Currículum, título o cédula profesional, certificaciones, experiencia y referencias profesionales'],
  ['Contractuales y del servicio', 'Contrato y anexos, tarifas, órdenes de trabajo, tickets asignados, horas registradas, descripción de actividades, entregables, evidencias y evaluaciones del servicio'],
  ['Financieros o patrimoniales', 'Banco, número de cuenta, CLABE, carátula del estado de cuenta y comprobantes de pago'],
  ['Electrónicos del Portal', 'Usuario, bitácora de accesos, dirección IP, fecha y hora, navegador, dispositivo y registro de sus aceptaciones']
];

const TRANSFERS_TABLE = [
  ['Autoridades fiscales, administrativas y judiciales', 'Cumplir obligaciones y atender requerimientos', 'Fracciones I y V'],
  ['Instituciones bancarias', 'Pagar las contraprestaciones', 'Fracción VII'],
  ['Clientes de Arvic en cuyos proyectos usted participa', 'Acreditar quién presta el servicio, su perfil, sus horas y actividades', 'Fracciones IV y VII'],
  ['Sociedades del mismo grupo de Arvic', 'Administración interna con las mismas políticas', 'Fracción III']
];

function formatInteractiveChoiceHtml(radioName, consentKey, choice, yesLabel, noLabel) {
  const yesChecked = choice === true ? ' checked' : '';
  const noChecked = choice === true ? '' : ' checked';
  return `
    <label style="cursor: pointer; margin-right: 12px; display: inline-flex; align-items: center; gap: 5px;">
      <input type="radio" name="${radioName}" value="yes" data-consent-key="${consentKey}"${yesChecked} style="accent-color: #0284c7; cursor: pointer;">
      <strong>${yesLabel}</strong>
    </label>
    <label style="cursor: pointer; margin-right: 8px; display: inline-flex; align-items: center; gap: 5px;">
      <input type="radio" name="${radioName}" value="no" data-consent-key="${consentKey}"${noChecked} style="accent-color: #475569; cursor: pointer;">
      <strong>${noLabel}</strong>
    </label>
  `;
}

/**
 * Genera el cuerpo HTML limpio (compatible con clientes de correo y con el modal web)
 */
function buildPrivacyNoticeBodyHtml(options = {}) {
  const meta = getPrivacyNoticeMeta(options.portalUrl);
  const consents = normalizeConsents(options.privacyConsents);
  const interactive = Boolean(options.interactive);
  const userName = options.userName ? String(options.userName).trim() : '';
  const acceptedAtFormatted = options.acceptedAt ? formatMexicoDateTime(options.acceptedAt) : '';
  const signatureDisplay = options.acceptedAt
    ? `Aceptación electrónica registrada en ${escapeHtml(meta.portalName)}${options.ipAddress ? ` (IP: ${escapeHtml(options.ipAddress)})` : ''}`
    : '______________________________';

  const dataRowsHtml = DATA_CATEGORIES_TABLE.map(([cat, datos]) => `
    <tr>
      <td style="border: 1px solid #cbd5e1; padding: 8px 10px; font-weight: 600; color: #0f172a; background-color: #f8fafc; vertical-align: top; width: 30%; font-size: 12px;">${escapeHtml(cat)}</td>
      <td style="border: 1px solid #cbd5e1; padding: 8px 10px; color: #334155; vertical-align: top; font-size: 12px; line-height: 1.5;">${escapeHtml(datos)}</td>
    </tr>
  `).join('');

  const transferRowsHtml = TRANSFERS_TABLE.map(([dest, para, fund]) => `
    <tr>
      <td style="border: 1px solid #cbd5e1; padding: 8px 10px; font-weight: 600; color: #0f172a; vertical-align: top; font-size: 12px;">${escapeHtml(dest)}</td>
      <td style="border: 1px solid #cbd5e1; padding: 8px 10px; color: #334155; vertical-align: top; font-size: 12px; line-height: 1.45;">${escapeHtml(para)}</td>
      <td style="border: 1px solid #cbd5e1; padding: 8px 10px; color: #475569; vertical-align: top; font-size: 12px; white-space: nowrap;">${escapeHtml(fund)}</td>
    </tr>
  `).join('');

  const hStyle = 'color: #0f172a; font-size: 14px; font-weight: 700; margin: 18px 0 8px 0; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0;';
  const subHStyle = 'color: #1e293b; font-size: 13px; font-weight: 700; margin: 12px 0 6px 0;';
  const pStyle = 'color: #334155; font-size: 12.5px; line-height: 1.6; margin: 0 0 10px 0; text-align: justify;';
  const olStyle = 'color: #334155; font-size: 12.5px; line-height: 1.6; margin: 0 0 10px 0; padding-left: 20px;';
  const liStyle = 'margin-bottom: 5px;';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #334155;">
      <div style="text-align: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 2px solid #0284c7;">
        <h2 style="margin: 0 0 4px 0; color: #0f172a; font-size: 17px; font-weight: 700;">
          Aviso de Privacidad Integral para Consultores Colaboradores
        </h2>
        <p style="margin: 0; color: #64748b; font-size: 12px;">
          Versión ${escapeHtml(meta.version)}. Última actualización: ${escapeHtml(meta.updatedAt)}.
        </p>
      </div>

      <h3 style="${hStyle}">1. Responsable y domicilio</h3>
      <p style="${pStyle}">
        <strong>${escapeHtml(meta.legalName)}</strong>, que opera con el nombre comercial <strong>${escapeHtml(meta.commercialName)}</strong> ("Arvic"), con domicilio en ${escapeHtml(meta.address)}, es responsable del tratamiento de los datos personales que usted entrega como consultor colaborador, directamente o a través del portal <strong>${escapeHtml(meta.portalName)}</strong>, disponible en <a href="${escapeHtml(meta.portalUrl)}" style="color: #0284c7; text-decoration: none;">${escapeHtml(meta.portalUrl)}</a> (el "Portal").
      </p>
      <p style="${pStyle}">
        Este aviso se emite conforme a los artículos 14, 15 y 16 de la Ley Federal de Protección de Datos Personales en Posesión de los Particulares, publicada en el Diario Oficial de la Federación el 20 de marzo de 2025 (la "Ley").
      </p>

      <h3 style="${hStyle}">2. Datos personales que tratamos</h3>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; margin: 8px 0 12px 0; width: 100%;">
        <thead>
          <tr>
            <th style="border: 1px solid #cbd5e1; background-color: #0f172a; color: #ffffff; padding: 8px 10px; text-align: left; font-size: 12px;">Categoría</th>
            <th style="border: 1px solid #cbd5e1; background-color: #0f172a; color: #ffffff; padding: 8px 10px; text-align: left; font-size: 12px;">Datos</th>
          </tr>
        </thead>
        <tbody>
          ${dataRowsHtml}
        </tbody>
      </table>
      <p style="${pStyle}">
        Arvic no solicita ni trata datos personales sensibles. Le pedimos no subir al Portal documentos que los contengan, por ejemplo información de salud, creencias u opiniones políticas. La identificación oficial se usa solo para acreditar su identidad.
      </p>
      <p style="${pStyle}">
        Si usted presta sus servicios a través de una persona moral, tratamos además los datos de su representante legal y del personal que asigne al servicio. Si entrega datos de terceros, como referencias profesionales, usted declara que cuenta con su autorización.
      </p>

      <h3 style="${hStyle}">3. Finalidades del tratamiento</h3>
      <h4 style="${subHStyle}">3.1 Finalidades necesarias, que no requieren su consentimiento</h4>
      <p style="${pStyle}">
        Son indispensables para la relación jurídica entre usted y Arvic o derivan de una disposición jurídica (artículo 9, fracciones I y IV, de la Ley):
      </p>
      <ol style="${olStyle}">
        <li style="${liStyle}">Verificar su identidad, su capacidad profesional y su situación fiscal antes de contratar.</li>
        <li style="${liStyle}">Celebrar, administrar y cumplir el contrato de prestación de servicios.</li>
        <li style="${liStyle}">Asignar tareas y tickets, registrar horas y actividades, y validar entregables.</li>
        <li style="${liStyle}">Calcular, facturar y pagar las contraprestaciones, y efectuar y enterar las retenciones de impuestos que correspondan.</li>
        <li style="${liStyle}">Integrar y conservar el expediente que acredita la materialidad y la razón de negocios de los servicios (contrato, CFDI, pagos, reportes y evidencias), para cumplir obligaciones contables y fiscales y atender requerimientos de autoridad, en términos de los artículos 5-A, 28, 30, 42 y 69-B del Código Fiscal de la Federación y 27 de la Ley del Impuesto sobre la Renta.</li>
        <li style="${liStyle}">Acreditar ante los clientes de Arvic la identidad, el perfil y las horas del consultor asignado a su proyecto.</li>
        <li style="${liStyle}">Administrar los accesos y la seguridad del Portal, y prevenir fraudes o usos indebidos.</li>
        <li style="${liStyle}">Atender auditorías, reclamaciones y procedimientos legales.</li>
      </ol>

      <h4 style="${subHStyle}">3.2 Finalidades voluntarias, que sí requieren su consentimiento</h4>
      <ol style="${olStyle}">
        <li style="${liStyle}">Conservar su perfil profesional para invitarle a proyectos futuros cuando termine su contrato.</li>
        <li style="${liStyle}">Incluir su perfil profesional, sin datos de contacto personales, fiscales ni bancarios, en propuestas comerciales a prospectos de Arvic.</li>
        <li style="${liStyle}">Enviarle comunicados, encuestas e invitaciones a capacitación.</li>
      </ol>
      <p style="${pStyle}">
        Usted puede negar o retirar su consentimiento para estas finalidades en cualquier momento, sin que ello afecte su contrato, por los medios de la sección 7.
      </p>

      <h4 style="${subHStyle}">3.3 Datos financieros o patrimoniales</h4>
      <p style="${pStyle}">
        Sus datos bancarios se tratan solo para pagarle y comprobar el pago. Aunque este tratamiento es necesario para cumplir el contrato, Arvic recaba además su consentimiento expreso al aceptar este aviso, conforme al artículo 7 de la Ley.
      </p>

      <h3 style="${hStyle}">4. Con quién compartimos sus datos</h3>
      <p style="${pStyle}">
        <strong>Encargados.</strong> Proveedores que tratan datos por cuenta de Arvic y bajo sus instrucciones: hospedaje y soporte del Portal, despacho contable y fiscal, asesores legales y auditores. No se consideran transferencias. Algunos pueden almacenar información en servidores fuera de México.
      </p>
      <p style="${pStyle}">
        <strong>Transferencias que no requieren su consentimiento (artículo 36 de la Ley):</strong>
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; margin: 8px 0 12px 0; width: 100%;">
        <thead>
          <tr>
            <th style="border: 1px solid #cbd5e1; background-color: #0f172a; color: #ffffff; padding: 8px 10px; text-align: left; font-size: 12px;">Destinatario</th>
            <th style="border: 1px solid #cbd5e1; background-color: #0f172a; color: #ffffff; padding: 8px 10px; text-align: left; font-size: 12px;">Para qué</th>
            <th style="border: 1px solid #cbd5e1; background-color: #0f172a; color: #ffffff; padding: 8px 10px; text-align: left; font-size: 12px;">Fundamento</th>
          </tr>
        </thead>
        <tbody>
          ${transferRowsHtml}
        </tbody>
      </table>
      <p style="${pStyle}">
        <strong>Transferencia que requiere su consentimiento.</strong> Compartir su perfil profesional con prospectos de Arvic (finalidad 3.2, número 2):
      </p>
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; margin: 0 0 10px 0; font-size: 12.5px; color: #0f172a;">
        ${interactive
          ? formatInteractiveChoiceHtml('modalConsentShareProspects', 'shareWithProspects', consents.shareWithProspects, 'Sí acepto', 'No acepto')
          : formatChoiceHtml(consents.shareWithProspects, 'Sí acepto', 'No acepto')} que Arvic comparta mi perfil profesional con prospectos.
      </div>
      <p style="${pStyle}">
        Arvic comunica este aviso a los terceros receptores, quienes asumen las mismas obligaciones que Arvic (artículo 35 de la Ley).
      </p>

      <h3 style="${hStyle}">5. Conservación</h3>
      <p style="${pStyle}">
        Sus datos se conservan mientras dure la relación contractual. Al terminar, se bloquean y se conservan solo por los plazos legales: al menos cinco años la contabilidad y la documentación fiscal (artículo 30 del Código Fiscal de la Federación) y diez años los documentos que consignan contratos y obligaciones (artículos 46 y 49 del Código de Comercio). Concluido el plazo, se suprimen (artículos 10 y 24 de la Ley).
      </p>
      <p style="${pStyle}">
        Los datos sobre incumplimientos contractuales se eliminan a los setenta y dos meses de ocurrido el incumplimiento (artículo 10 de la Ley).
      </p>

      <h3 style="${hStyle}">6. Seguridad y confidencialidad</h3>
      <p style="${pStyle}">
        Arvic mantiene medidas de seguridad administrativas, técnicas y físicas para proteger sus datos (artículo 18 de la Ley). Toda persona que interviene en su tratamiento está obligada a guardar confidencialidad, incluso después de terminar su relación con Arvic (artículo 20). Si ocurre una vulneración que afecte de forma significativa sus derechos, Arvic se lo informará de inmediato (artículo 19).
      </p>

      <h3 style="${hStyle}">7. Cómo limitar el uso o divulgación de sus datos</h3>
      <p style="${pStyle}">
        Escriba a <a href="mailto:${escapeHtml(meta.privacyEmail)}" style="color: #0284c7; text-decoration: none;">${escapeHtml(meta.privacyEmail)}</a> o use la sección "Privacidad" del Portal para:
      </p>
      <ul style="${olStyle}">
        <li style="${liStyle}">Retirar su consentimiento a las finalidades voluntarias.</li>
        <li style="${liStyle}">Pedir que su perfil no se comparta con prospectos.</li>
        <li style="${liStyle}">Dejar de recibir comunicados.</li>
      </ul>

      <h3 style="${hStyle}">8. Derechos ARCO y revocación del consentimiento</h3>
      <p style="${pStyle}">
        Usted puede acceder a sus datos, rectificarlos, cancelarlos u oponerse a su tratamiento (artículos 21 a 26 de la Ley), y revocar el consentimiento que haya otorgado.
      </p>
      <p style="${pStyle}">
        <strong>Dónde.</strong> Envíe su solicitud a <a href="mailto:${escapeHtml(meta.privacyEmail)}" style="color: #0284c7; text-decoration: none;">${escapeHtml(meta.privacyEmail)}</a> o entréguela en el domicilio de Arvic, dirigida a <strong>${escapeHtml(meta.privacyOfficer)}</strong>. El formato está disponible en el Portal.
      </p>
      <p style="${pStyle}"><strong>Qué debe contener (artículo 28 de la Ley):</strong></p>
      <ol style="${olStyle}">
        <li style="${liStyle}">Su nombre y un domicilio o medio para recibir notificaciones.</li>
        <li style="${liStyle}">Documentos que acrediten su identidad o la de su representante.</li>
        <li style="${liStyle}">La descripción clara de los datos sobre los que quiere ejercer el derecho.</li>
        <li style="${liStyle}">El derecho que desea ejercer o lo que solicita.</li>
        <li style="${liStyle}">Cualquier elemento que ayude a localizar los datos.</li>
      </ol>
      <p style="${pStyle}">Para rectificar, indique además los cambios y adjunte el documento que los sustente.</p>
      <p style="${pStyle}">
        <strong>Plazos (artículo 31 de la Ley).</strong> Arvic responde en un máximo de veinte días hábiles. Si la solicitud procede, se hace efectiva dentro de los quince días hábiles siguientes. Cada plazo puede ampliarse una sola vez por un periodo igual cuando el caso lo justifique.
      </p>
      <p style="${pStyle}">
        <strong>Costo.</strong> El trámite es gratuito. Solo se cobran, en su caso, los gastos de reproducción o envío (artículo 34 de la Ley).
      </p>
      <p style="${pStyle}">
        <strong>Límites.</strong> Arvic puede negar la cancelación o la oposición cuando los datos sean necesarios para cumplir el contrato o una obligación legal o fiscal (artículos 25, 26 y 33 de la Ley). En ese caso le explicará el motivo.
      </p>
      <p style="${pStyle}">
        <strong>Revocación.</strong> Se solicita por el mismo medio y no tiene efectos retroactivos (artículo 7 de la Ley).
      </p>
      <p style="${pStyle}">
        <strong>Si no está conforme.</strong> Puede presentar una solicitud de protección de datos ante la Secretaría Anticorrupción y Buen Gobierno dentro de los quince días hábiles siguientes a la respuesta de Arvic, o al vencer el plazo sin respuesta (artículo 40 de la Ley).
      </p>

      <h3 style="${hStyle}">9. Tecnologías del Portal</h3>
      <p style="${pStyle}">
        El Portal usa cookies de sesión necesarias para iniciar sesión y bitácoras de acceso por seguridad. No usa cookies de publicidad ni toma decisiones automatizadas sobre usted sin intervención humana.
      </p>

      <h3 style="${hStyle}">10. Cambios a este aviso</h3>
      <p style="${pStyle}">
        Arvic publicará en el Portal cualquier cambio a este aviso, con su fecha y número de versión, y le avisará al correo que tenga registrado. Si el cambio implica una finalidad distinta que requiera su consentimiento, se le pedirá de nuevo antes de tratar sus datos (artículo 11 de la Ley).
      </p>

      <h3 style="${hStyle}">11. Consentimiento</h3>
      <p style="${pStyle}">
        Al marcar la casilla de aceptación en el Portal o al firmar este documento, usted declara que leyó este aviso y otorga su consentimiento expreso para el tratamiento de sus datos personales, incluidos los financieros o patrimoniales, para las finalidades necesarias.
      </p>
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px 14px; margin: 8px 0 12px 0; font-size: 12.5px; color: #0f172a; line-height: 1.8;">
        <strong>Finalidades voluntarias:</strong><br>
        <div style="margin-top: 4px;">
          ${interactive
            ? formatInteractiveChoiceHtml('modalConsentKeepFuture', 'keepForFutureProjects', consents.keepForFutureProjects, 'Sí', 'No')
            : formatChoiceHtml(consents.keepForFutureProjects, 'Sí', 'No')} acepto que Arvic conserve mi perfil para proyectos futuros.
        </div>
        <div style="margin-top: 4px;">
          ${interactive
            ? formatInteractiveChoiceHtml('modalConsentReceiveComms', 'receiveCommunications', consents.receiveCommunications, 'Sí', 'No')
            : formatChoiceHtml(consents.receiveCommunications, 'Sí', 'No')} acepto recibir comunicados, encuestas e invitaciones a capacitación.
        </div>
      </div>
      <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 12px 14px; font-size: 12.5px; color: #1e293b; line-height: 1.7;">
        ${interactive ? `
          <strong>Nombre completo:</strong> <span id="modalPrivacyUserName" style="color: #0f172a; font-weight: 600;">${userName ? escapeHtml(userName) : 'Se tomará del formulario de activación'}</span><br>
          <strong>Firma / Constancia:</strong> <span id="modalPrivacySignature" style="color: #0369a1;">Se registrará automáticamente con tu aceptación electrónica al activar tu cuenta.</span><br>
          <strong>Fecha:</strong> <span id="modalPrivacyDate" style="color: #0f172a;">Se sellará automáticamente al activar tu cuenta.</span>
        ` : `
          <strong>Nombre completo:</strong> ${userName ? escapeHtml(userName) : '______________________________'}<br>
          <strong>Firma / Constancia:</strong> ${signatureDisplay}<br>
          <strong>Fecha:</strong> ${acceptedAtFormatted ? escapeHtml(acceptedAtFormatted) : '______________________________'}
        `}
      </div>
    </div>
  `;
}

/**
 * Genera el texto plano completo del Aviso de Privacidad Integral (para email.text)
 */
function buildPrivacyNoticePlainText(options = {}) {
  const meta = getPrivacyNoticeMeta(options.portalUrl);
  const consents = normalizeConsents(options.privacyConsents);
  const userName = options.userName ? String(options.userName).trim() : '______________________________';
  const acceptedAtFormatted = options.acceptedAt ? formatMexicoDateTime(options.acceptedAt) : '______________________________';
  const signatureDisplay = options.acceptedAt
    ? `Aceptación electrónica registrada en ${meta.portalName}${options.ipAddress ? ` (IP: ${options.ipAddress})` : ''}`
    : '______________________________';

  const dataRowsText = DATA_CATEGORIES_TABLE
    .map(([cat, datos]) => `- ${cat}: ${datos}`)
    .join('\n');

  const transferRowsText = TRANSFERS_TABLE
    .map(([dest, para, fund]) => `- ${dest} | Para qué: ${para} | Fundamento: ${fund}`)
    .join('\n');

  return [
    'AVISO DE PRIVACIDAD INTEGRAL PARA CONSULTORES COLABORADORES',
    `Versión ${meta.version}. Última actualización: ${meta.updatedAt}.`,
    '',
    '1. Responsable y domicilio',
    `${meta.legalName}, que opera con el nombre comercial ${meta.commercialName} ("Arvic"), con domicilio en ${meta.address}, es responsable del tratamiento de los datos personales que usted entrega como consultor colaborador, directamente o a través del portal ${meta.portalName}, disponible en ${meta.portalUrl} (el "Portal").`,
    'Este aviso se emite conforme a los artículos 14, 15 y 16 de la Ley Federal de Protección de Datos Personales en Posesión de los Particulares, publicada en el Diario Oficial de la Federación el 20 de marzo de 2025 (la "Ley").',
    '',
    '2. Datos personales que tratamos',
    dataRowsText,
    '',
    'Arvic no solicita ni trata datos personales sensibles. Le pedimos no subir al Portal documentos que los contengan, por ejemplo información de salud, creencias u opiniones políticas. La identificación oficial se usa solo para acreditar su identidad.',
    'Si usted presta sus servicios a través de una persona moral, tratamos además los datos de su representante legal y del personal que asigne al servicio. Si entrega datos de terceros, como referencias profesionales, usted declara que cuenta con su autorización.',
    '',
    '3. Finalidades del tratamiento',
    '3.1 Finalidades necesarias, que no requieren su consentimiento',
    'Son indispensables para la relación jurídica entre usted y Arvic o derivan de una disposición jurídica (artículo 9, fracciones I y IV, de la Ley):',
    '1. Verificar su identidad, su capacidad profesional y su situación fiscal antes de contratar.',
    '2. Celebrar, administrar y cumplir el contrato de prestación de servicios.',
    '3. Asignar tareas y tickets, registrar horas y actividades, y validar entregables.',
    '4. Calcular, facturar y pagar las contraprestaciones, y efectuar y enterar las retenciones de impuestos que correspondan.',
    '5. Integrar y conservar el expediente que acredita la materialidad y la razón de negocios de los servicios (contrato, CFDI, pagos, reportes y evidencias), para cumplir obligaciones contables y fiscales y atender requerimientos de autoridad, en términos de los artículos 5-A, 28, 30, 42 y 69-B del Código Fiscal de la Federación y 27 de la Ley del Impuesto sobre la Renta.',
    '6. Acreditar ante los clientes de Arvic la identidad, el perfil y las horas del consultor asignado a su proyecto.',
    '7. Administrar los accesos y la seguridad del Portal, y prevenir fraudes o usos indebidos.',
    '8. Atender auditorías, reclamaciones y procedimientos legales.',
    '',
    '3.2 Finalidades voluntarias, que sí requieren su consentimiento',
    '1. Conservar su perfil profesional para invitarle a proyectos futuros cuando termine su contrato.',
    '2. Incluir su perfil profesional, sin datos de contacto personales, fiscales ni bancarios, en propuestas comerciales a prospectos de Arvic.',
    '3. Enviarle comunicados, encuestas e invitaciones a capacitación.',
    'Usted puede negar o retirar su consentimiento para estas finalidades en cualquier momento, sin que ello afecte su contrato, por los medios de la sección 7.',
    '',
    '3.3 Datos financieros o patrimoniales',
    'Sus datos bancarios se tratan solo para pagarle y comprobar el pago. Aunque este tratamiento es necesario para cumplir el contrato, Arvic recaba además su consentimiento expreso al aceptar este aviso, conforme al artículo 7 de la Ley.',
    '',
    '4. Con quién compartimos sus datos',
    'Encargados. Proveedores que tratan datos por cuenta de Arvic y bajo sus instrucciones: hospedaje y soporte del Portal, despacho contable y fiscal, asesores legales y auditores. No se consideran transferencias. Algunos pueden almacenar información en servidores fuera de México.',
    'Transferencias que no requieren su consentimiento (artículo 36 de la Ley):',
    transferRowsText,
    '',
    'Transferencia que requiere su consentimiento. Compartir su perfil profesional con prospectos de Arvic (finalidad 3.2, número 2):',
    `${formatChoiceText(consents.shareWithProspects, 'Sí acepto', 'No acepto')} que Arvic comparta mi perfil profesional con prospectos.`,
    'Arvic comunica este aviso a los terceros receptores, quienes asumen las mismas obligaciones que Arvic (artículo 35 de la Ley).',
    '',
    '5. Conservación',
    'Sus datos se conservan mientras dure la relación contractual. Al terminar, se bloquean y se conservan solo por los plazos legales: al menos cinco años la contabilidad y la documentación fiscal (artículo 30 del Código Fiscal de la Federación) y diez años los documentos que consignan contratos y obligaciones (artículos 46 y 49 del Código de Comercio). Concluido el plazo, se suprimen (artículos 10 y 24 de la Ley).',
    'Los datos sobre incumplimientos contractuales se eliminan a los setenta y dos meses de ocurrido el incumplimiento (artículo 10 de la Ley).',
    '',
    '6. Seguridad y confidencialidad',
    'Arvic mantiene medidas de seguridad administrativas, técnicas y físicas para proteger sus datos (artículo 18 de la Ley). Toda persona que interviene en su tratamiento está obligada a guardar confidencialidad, incluso después de terminar su relación con Arvic (artículo 20). Si ocurre una vulneración que afecte de forma significativa sus derechos, Arvic se lo informará de inmediato (artículo 19).',
    '',
    '7. Cómo limitar el uso o divulgación de sus datos',
    `Escriba a ${meta.privacyEmail} o use la sección "Privacidad" del Portal para:`,
    '- Retirar su consentimiento a las finalidades voluntarias.',
    '- Pedir que su perfil no se comparta con prospectos.',
    '- Dejar de recibir comunicados.',
    '',
    '8. Derechos ARCO y revocación del consentimiento',
    'Usted puede acceder a sus datos, rectificarlos, cancelarlos u oponerse a su tratamiento (artículos 21 a 26 de la Ley), y revocar el consentimiento que haya otorgado.',
    `Dónde. Envíe su solicitud a ${meta.privacyEmail} o entréguela en el domicilio de Arvic, dirigida a ${meta.privacyOfficer}. El formato está disponible en el Portal.`,
    'Qué debe contener (artículo 28 de la Ley):',
    '1. Su nombre y un domicilio o medio para recibir notificaciones.',
    '2. Documentos que acrediten su identidad o la de su representante.',
    '3. La descripción clara de los datos sobre los que quiere ejercer el derecho.',
    '4. El derecho que desea ejercer o lo que solicita.',
    '5. Cualquier elemento que ayude a localizar los datos.',
    'Para rectificar, indique además los cambios y adjunte el documento que los sustente.',
    'Plazos (artículo 31 de la Ley). Arvic responde en un máximo de veinte días hábiles. Si la solicitud procede, se hace efectiva dentro de los quince días hábiles siguientes. Cada plazo puede ampliarse una sola vez por un periodo igual cuando el caso lo justifique.',
    'Costo. El trámite es gratuito. Solo se cobran, en su caso, los gastos de reproducción o envío (artículo 34 de la Ley).',
    'Límites. Arvic puede negar la cancelación o la oposición cuando los datos sean necesarios para cumplir el contrato o una obligación legal o fiscal (artículos 25, 26 y 33 de la Ley). En ese caso le explicará el motivo.',
    'Revocación. Se solicita por el mismo medio y no tiene efectos retroactivos (artículo 7 de la Ley).',
    'Si no está conforme. Puede presentar una solicitud de protección de datos ante la Secretaría Anticorrupción y Buen Gobierno dentro de los quince días hábiles siguientes a la respuesta de Arvic, o al vencer el plazo sin respuesta (artículo 40 de la Ley).',
    '',
    '9. Tecnologías del Portal',
    'El Portal usa cookies de sesión necesarias para iniciar sesión y bitácoras de acceso por seguridad. No usa cookies de publicidad ni toma decisiones automatizadas sobre usted sin intervención humana.',
    '',
    '10. Cambios a este aviso',
    'Arvic publicará en el Portal cualquier cambio a este aviso, con su fecha y número de versión, y le avisará al correo que tenga registrado. Si el cambio implica una finalidad distinta que requiera su consentimiento, se le pedirá de nuevo antes de tratar sus datos (artículo 11 de la Ley).',
    '',
    '11. Consentimiento',
    'Al marcar la casilla de aceptación en el Portal o al firmar este documento, usted declara que leyó este aviso y otorga su consentimiento expreso para el tratamiento de sus datos personales, incluidos los financieros o patrimoniales, para las finalidades necesarias.',
    'Finalidades voluntarias:',
    `${formatChoiceText(consents.keepForFutureProjects, 'Sí', 'No')} acepto que Arvic conserve mi perfil para proyectos futuros.`,
    `${formatChoiceText(consents.receiveCommunications, 'Sí', 'No')} acepto recibir comunicados, encuestas e invitaciones a capacitación.`,
    '',
    `Nombre completo: ${userName}`,
    `Firma / Constancia: ${signatureDisplay}`,
    `Fecha: ${acceptedAtFormatted}`
  ].join('\n');
}

/**
 * Genera el archivo PDF oficial descargable del Aviso de Privacidad Integral (Buffer)
 */
async function generatePrivacyNoticePdfBuffer(options = {}) {
  const meta = getPrivacyNoticeMeta(options.portalUrl);
  const consents = normalizeConsents(options.privacyConsents);
  const userName = options.userName ? String(options.userName).trim() : '______________________________';
  const acceptedAtFormatted = options.acceptedAt ? formatMexicoDateTime(options.acceptedAt) : '______________________________';
  const signatureDisplay = options.acceptedAt
    ? `Aceptación electrónica registrada en ${meta.portalName}${options.ipAddress ? ` (IP: ${options.ipAddress})` : ''}`
    : '______________________________';

  const docDefinition = {
    defaultStyle: { font: 'Helvetica', fontSize: 9, lineHeight: 1.35, color: '#1e293b' },
    pageMargins: [40, 52, 40, 50],
    header: {
      text: `${meta.legalName.toUpperCase()} — AVISO DE PRIVACIDAD INTEGRAL (v${meta.version})`,
      alignment: 'right',
      margin: [0, 20, 40, 0],
      fontSize: 7.5,
      color: '#64748b'
    },
    footer: function(currentPage, pageCount) {
      return {
        columns: [
          { text: `${meta.commercialName} — Protección de Datos Personales`, fontSize: 7.5, color: '#64748b', margin: [40, 0, 0, 0] },
          { text: `Página ${currentPage} de ${pageCount}`, alignment: 'right', fontSize: 7.5, color: '#64748b', margin: [0, 0, 40, 0] }
        ]
      };
    },
    content: [
      { text: 'GRUPO IT ARVIC', fontSize: 14, bold: true, color: '#0284c7', alignment: 'center' },
      { text: 'Aviso de Privacidad Integral para Consultores Colaboradores', fontSize: 12, bold: true, color: '#0f172a', alignment: 'center', margin: [0, 4, 0, 2] },
      { text: `Versión ${meta.version}. Última actualización: ${meta.updatedAt}.`, fontSize: 8.5, color: '#64748b', alignment: 'center', margin: [0, 0, 0, 14] },

      { text: '1. Responsable y domicilio', style: 'sectionHeader' },
      {
        text: `${meta.legalName}, que opera con el nombre comercial ${meta.commercialName} ("Arvic"), con domicilio en ${meta.address}, es responsable del tratamiento de los datos personales que usted entrega como consultor colaborador, directamente o a través del portal ${meta.portalName}, disponible en ${meta.portalUrl} (el "Portal").`,
        alignment: 'justify',
        margin: [0, 0, 0, 6]
      },
      {
        text: 'Este aviso se emite conforme a los artículos 14, 15 y 16 de la Ley Federal de Protección de Datos Personales en Posesión de los Particulares, publicada en el Diario Oficial de la Federación el 20 de marzo de 2025 (la "Ley").',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '2. Datos personales que tratamos', style: 'sectionHeader' },
      {
        table: {
          headerRows: 1,
          widths: ['28%', '72%'],
          body: [
            [
              { text: 'Categoría', bold: true, color: '#ffffff', fillColor: '#0f172a', margin: [4, 4, 4, 4] },
              { text: 'Datos', bold: true, color: '#ffffff', fillColor: '#0f172a', margin: [4, 4, 4, 4] }
            ],
            ...DATA_CATEGORIES_TABLE.map(([cat, datos]) => [
              { text: cat, bold: true, fillColor: '#f8fafc', margin: [4, 4, 4, 4] },
              { text: datos, margin: [4, 4, 4, 4] }
            ])
          ]
        },
        layout: {
          hLineColor: () => '#cbd5e1',
          vLineColor: () => '#cbd5e1'
        },
        margin: [0, 0, 0, 8]
      },
      {
        text: 'Arvic no solicita ni trata datos personales sensibles. Le pedimos no subir al Portal documentos que los contengan, por ejemplo información de salud, creencias u opiniones políticas. La identificación oficial se usa solo para acreditar su identidad.',
        alignment: 'justify',
        margin: [0, 0, 0, 6]
      },
      {
        text: 'Si usted presta sus servicios a través de una persona moral, tratamos además los datos de su representante legal y del personal que asigne al servicio. Si entrega datos de terceros, como referencias profesionales, usted declara que cuenta con su autorización.',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '3. Finalidades del tratamiento', style: 'sectionHeader' },
      { text: '3.1 Finalidades necesarias, que no requieren su consentimiento', style: 'subHeader' },
      {
        text: 'Son indispensables para la relación jurídica entre usted y Arvic o derivan de una disposición jurídica (artículo 9, fracciones I y IV, de la Ley):',
        alignment: 'justify',
        margin: [0, 0, 0, 4]
      },
      {
        ol: [
          'Verificar su identidad, su capacidad profesional y su situación fiscal antes de contratar.',
          'Celebrar, administrar y cumplir el contrato de prestación de servicios.',
          'Asignar tareas y tickets, registrar horas y actividades, y validar entregables.',
          'Calcular, facturar y pagar las contraprestaciones, y efectuar y enterar las retenciones de impuestos que correspondan.',
          'Integrar y conservar el expediente que acredita la materialidad y la razón de negocios de los servicios (contrato, CFDI, pagos, reportes y evidencias), para cumplir obligaciones contables y fiscales y atender requerimientos de autoridad, en términos de los artículos 5-A, 28, 30, 42 y 69-B del Código Fiscal de la Federación y 27 de la Ley del Impuesto sobre la Renta.',
          'Acreditar ante los clientes de Arvic la identidad, el perfil y las horas del consultor asignado a su proyecto.',
          'Administrar los accesos y la seguridad del Portal, y prevenir fraudes o usos indebidos.',
          'Atender auditorías, reclamaciones y procedimientos legales.'
        ],
        margin: [10, 0, 0, 8]
      },

      { text: '3.2 Finalidades voluntarias, que sí requieren su consentimiento', style: 'subHeader' },
      {
        ol: [
          'Conservar su perfil profesional para invitarle a proyectos futuros cuando termine su contrato.',
          'Incluir su perfil profesional, sin datos de contacto personales, fiscales ni bancarios, en propuestas comerciales a prospectos de Arvic.',
          'Enviarle comunicados, encuestas e invitaciones a capacitación.'
        ],
        margin: [10, 0, 0, 4]
      },
      {
        text: 'Usted puede negar o retirar su consentimiento para estas finalidades en cualquier momento, sin que ello afecte su contrato, por los medios de la sección 7.',
        alignment: 'justify',
        margin: [0, 0, 0, 8]
      },

      { text: '3.3 Datos financieros o patrimoniales', style: 'subHeader' },
      {
        text: 'Sus datos bancarios se tratan solo para pagarle y comprobar el pago. Aunque este tratamiento es necesario para cumplir el contrato, Arvic recaba además su consentimiento expreso al aceptar este aviso, conforme al artículo 7 de la Ley.',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '4. Con quién compartimos sus datos', style: 'sectionHeader' },
      {
        text: [
          { text: 'Encargados. ', bold: true },
          'Proveedores que tratan datos por cuenta de Arvic y bajo sus instrucciones: hospedaje y soporte del Portal, despacho contable y fiscal, asesores legales y auditores. No se consideran transferencias. Algunos pueden almacenar información en servidores fuera de México.'
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 6]
      },
      { text: 'Transferencias que no requieren su consentimiento (artículo 36 de la Ley):', bold: true, margin: [0, 0, 0, 4] },
      {
        table: {
          headerRows: 1,
          widths: ['34%', '46%', '20%'],
          body: [
            [
              { text: 'Destinatario', bold: true, color: '#ffffff', fillColor: '#0f172a', margin: [4, 4, 4, 4] },
              { text: 'Para qué', bold: true, color: '#ffffff', fillColor: '#0f172a', margin: [4, 4, 4, 4] },
              { text: 'Fundamento', bold: true, color: '#ffffff', fillColor: '#0f172a', margin: [4, 4, 4, 4] }
            ],
            ...TRANSFERS_TABLE.map(([dest, para, fund]) => [
              { text: dest, bold: true, margin: [4, 4, 4, 4] },
              { text: para, margin: [4, 4, 4, 4] },
              { text: fund, margin: [4, 4, 4, 4] }
            ])
          ]
        },
        layout: {
          hLineColor: () => '#cbd5e1',
          vLineColor: () => '#cbd5e1'
        },
        margin: [0, 0, 0, 8]
      },
      {
        text: [
          { text: 'Transferencia que requiere su consentimiento. ', bold: true },
          'Compartir su perfil profesional con prospectos de Arvic (finalidad 3.2, número 2):'
        ],
        margin: [0, 0, 0, 3]
      },
      {
        text: `${formatChoiceText(consents.shareWithProspects, 'Sí acepto', 'No acepto')} que Arvic comparta mi perfil profesional con prospectos.`,
        bold: true,
        color: '#0f172a',
        margin: [6, 0, 0, 6]
      },
      {
        text: 'Arvic comunica este aviso a los terceros receptores, quienes asumen las mismas obligaciones que Arvic (artículo 35 de la Ley).',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '5. Conservación', style: 'sectionHeader' },
      {
        text: 'Sus datos se conservan mientras dure la relación contractual. Al terminar, se bloquean y se conservan solo por los plazos legales: al menos cinco años la contabilidad y la documentación fiscal (artículo 30 del Código Fiscal de la Federación) y diez años los documentos que consignan contratos y obligaciones (artículos 46 y 49 del Código de Comercio). Concluido el plazo, se suprimen (artículos 10 y 24 de la Ley).',
        alignment: 'justify',
        margin: [0, 0, 0, 6]
      },
      {
        text: 'Los datos sobre incumplimientos contractuales se eliminan a los setenta y dos meses de ocurrido el incumplimiento (artículo 10 de la Ley).',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '6. Seguridad y confidencialidad', style: 'sectionHeader' },
      {
        text: 'Arvic mantiene medidas de seguridad administrativas, técnicas y físicas para proteger sus datos (artículo 18 de la Ley). Toda persona que interviene en su tratamiento está obligada a guardar confidencialidad, incluso después de terminar su relación con Arvic (artículo 20). Si ocurre una vulneración que afecte de forma significativa sus derechos, Arvic se lo informará de inmediato (artículo 19).',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '7. Cómo limitar el uso o divulgación de sus datos', style: 'sectionHeader' },
      { text: `Escriba a ${meta.privacyEmail} o use la sección "Privacidad" del Portal para:`, margin: [0, 0, 0, 4] },
      {
        ul: [
          'Retirar su consentimiento a las finalidades voluntarias.',
          'Pedir que su perfil no se comparta con prospectos.',
          'Dejar de recibir comunicados.'
        ],
        margin: [10, 0, 0, 10]
      },

      { text: '8. Derechos ARCO y revocación del consentimiento', style: 'sectionHeader' },
      {
        text: 'Usted puede acceder a sus datos, rectificarlos, cancelarlos u oponerse a su tratamiento (artículos 21 a 26 de la Ley), y revocar el consentimiento que haya otorgado.',
        alignment: 'justify',
        margin: [0, 0, 0, 5]
      },
      {
        text: [
          { text: 'Dónde. ', bold: true },
          `Envíe su solicitud a ${meta.privacyEmail} o entréguela en el domicilio de Arvic, dirigida a ${meta.privacyOfficer}. El formato está disponible en el Portal.`
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 5]
      },
      { text: 'Qué debe contener (artículo 28 de la Ley):', bold: true, margin: [0, 0, 0, 3] },
      {
        ol: [
          'Su nombre y un domicilio o medio para recibir notificaciones.',
          'Documentos que acrediten su identidad o la de su representante.',
          'La descripción clara de los datos sobre los que quiere ejercer el derecho.',
          'El derecho que desea ejercer o lo que solicita.',
          'Cualquier elemento que ayude a localizar los datos.'
        ],
        margin: [10, 0, 0, 4]
      },
      { text: 'Para rectificar, indique además los cambios y adjunte el documento que los sustente.', margin: [0, 0, 0, 5] },
      {
        text: [
          { text: 'Plazos (artículo 31 de la Ley). ', bold: true },
          'Arvic responde en un máximo de veinte días hábiles. Si la solicitud procede, se hace efectiva dentro de los quince días hábiles siguientes. Cada plazo puede ampliarse una sola vez por un periodo igual cuando el caso lo justifique.'
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 5]
      },
      {
        text: [
          { text: 'Costo. ', bold: true },
          'El trámite es gratuito. Solo se cobran, en su caso, los gastos de reproducción o envío (artículo 34 de la Ley).'
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 5]
      },
      {
        text: [
          { text: 'Límites. ', bold: true },
          'Arvic puede negar la cancelación o la oposición cuando los datos sean necesarios para cumplir el contrato o una obligación legal o fiscal (artículos 25, 26 y 33 de la Ley). En ese caso le explicará el motivo.'
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 5]
      },
      {
        text: [
          { text: 'Revocación. ', bold: true },
          'Se solicita por el mismo medio y no tiene efectos retroactivos (artículo 7 de la Ley).'
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 5]
      },
      {
        text: [
          { text: 'Si no está conforme. ', bold: true },
          'Puede presentar una solicitud de protección de datos ante la Secretaría Anticorrupción y Buen Gobierno dentro de los quince días hábiles siguientes a la respuesta de Arvic, o al vencer el plazo sin respuesta (artículo 40 de la Ley).'
        ],
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '9. Tecnologías del Portal', style: 'sectionHeader' },
      {
        text: 'El Portal usa cookies de sesión necesarias para iniciar sesión y bitácoras de acceso por seguridad. No usa cookies de publicidad ni toma decisiones automatizadas sobre usted sin intervención humana.',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '10. Cambios a este aviso', style: 'sectionHeader' },
      {
        text: 'Arvic publicará en el Portal cualquier cambio a este aviso, con su fecha y número de versión, y le avisará al correo que tenga registrado. Si el cambio implica una finalidad distinta que requiera su consentimiento, se le pedirá de nuevo antes de tratar sus datos (artículo 11 de la Ley).',
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      },

      { text: '11. Consentimiento', style: 'sectionHeader' },
      {
        text: 'Al marcar la casilla de aceptación en el Portal o al firmar este documento, usted declara que leyó este aviso y otorga su consentimiento expreso para el tratamiento de sus datos personales, incluidos los financieros o patrimoniales, para las finalidades necesarias.',
        alignment: 'justify',
        margin: [0, 0, 0, 6]
      },
      { text: 'Finalidades voluntarias:', bold: true, margin: [0, 0, 0, 3] },
      { text: `${formatChoiceText(consents.keepForFutureProjects, 'Sí', 'No')} acepto que Arvic conserve mi perfil para proyectos futuros.`, margin: [6, 0, 0, 3] },
      { text: `${formatChoiceText(consents.receiveCommunications, 'Sí', 'No')} acepto recibir comunicados, encuestas e invitaciones a capacitación.`, margin: [6, 0, 0, 10] },

      {
        table: {
          widths: ['100%'],
          body: [[
            {
              fillColor: '#f1f5f9',
              margin: [10, 8, 10, 8],
              stack: [
                { text: [{ text: 'Nombre completo: ', bold: true }, userName], margin: [0, 0, 0, 4] },
                { text: [{ text: 'Firma / Constancia: ', bold: true }, signatureDisplay], margin: [0, 0, 0, 4] },
                { text: [{ text: 'Fecha: ', bold: true }, acceptedAtFormatted] }
              ]
            }
          ]]
        },
        layout: {
          hLineColor: () => '#94a3b8',
          vLineColor: () => '#94a3b8'
        }
      }
    ],
    styles: {
      sectionHeader: {
        fontSize: 10.5,
        bold: true,
        color: '#0284c7',
        margin: [0, 6, 0, 4]
      },
      subHeader: {
        fontSize: 9.5,
        bold: true,
        color: '#0f172a',
        margin: [0, 4, 0, 3]
      }
    }
  };

  const pdfDoc = pdfMake.createPdf(docDefinition);
  return await pdfDoc.getBuffer();
}

module.exports = {
  PRIVACY_NOTICE_VERSION,
  getPrivacyNoticeMeta,
  formatMexicoDateTime,
  buildPrivacyNoticeBodyHtml,
  buildPrivacyNoticePlainText,
  generatePrivacyNoticePdfBuffer
};
