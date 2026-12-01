/**
 * Utilidades de fecha y hora en zona horaria oficial de México (America/Mexico_City)
 * Garantiza cortes consistentes en desarrollo local y servidores UTC (Vercel).
 */

const MEXICO_TZ = 'America/Mexico_City';

function getMexicoNowParts(referenceDate = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: MEXICO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const parts = {};
  for (const p of formatter.formatToParts(referenceDate)) {
    if (p.type !== 'literal') parts[p.type] = p.value;
  }

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour === '24' ? '0' : parts.hour);
  const minute = Number(parts.minute);
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const utcMid = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = utcMid.getUTCDay(); // 0=Dom, 1=Lun, ..., 6=Sáb

  return { year, month, day, hour, minute, dayOfWeek, dateStr };
}

function parseDateStrToUTC(dateStr) {
  const clean = String(dateStr || '').split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

function formatUTCToDateStr(utcDate) {
  const y = utcDate.getUTCFullYear();
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysUTC(dateStr, days) {
  const d = parseDateStrToUTC(dateStr);
  if (!d) return '';
  d.setUTCDate(d.getUTCDate() + days);
  return formatUTCToDateStr(d);
}

function getDayOfWeekFromDateStr(dateStr) {
  const d = parseDateStrToUTC(dateStr);
  return d ? d.getUTCDay() : -1; // 0=Dom, 6=Sáb
}

function getWeekStartFromDateStr(dateStr) {
  const d = parseDateStrToUTC(dateStr);
  if (!d) return '';
  const dow = d.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + diff);
  return formatUTCToDateStr(d);
}

function isWeekendDateStr(dateStr) {
  const dow = getDayOfWeekFromDateStr(dateStr);
  return dow === 0 || dow === 6;
}

/**
 * Evalúa si la semana `weekStartStr` (Lunes YYYY-MM-DD) está dentro de su ventana de envío
 * usando hora de México:
 * - Ventana estándar (L-V): abre Viernes (weekStart + 4 días) y cierra Sábado 23:59 (weekStart + 5 días).
 * - Con fin de semana autorizado (allowWeekend): cierra Lunes 23:59 de la semana siguiente (weekStart + 7 días).
 * - Con prórroga extemporánea vigente (allowLateSubmission && (!lateExpiresAt || lateExpiresAt > now)): abierto.
 */
function evaluateSubmissionWindow(weekStartStr, permission = null, referenceDate = new Date()) {
  const nowMx = getMexicoNowParts(referenceDate);
  const allowWeekend = Boolean(permission && permission.allowWeekend);
  const lateActive = Boolean(
    permission &&
    permission.allowLateSubmission &&
    (!permission.lateExpiresAt || new Date(permission.lateExpiresAt).getTime() > referenceDate.getTime())
  );

  const fridayStr = addDaysUTC(weekStartStr, 4);     // Viernes de esa semana
  const saturdayStr = addDaysUTC(weekStartStr, 5);   // Sábado cierre estándar
  const mondayNextStr = addDaysUTC(weekStartStr, 7); // Lunes cierre con fin de semana
  const deadlineDateStr = allowWeekend ? mondayNextStr : saturdayStr;

  const isBeforeFriday = nowMx.dateStr < fridayStr;
  const isAfterDeadline = nowMx.dateStr > deadlineDateStr;

  if (lateActive) {
    return {
      canSubmit: true,
      isLate: isAfterDeadline,
      isBeforeFriday: false,
      isExpired: false,
      deadlineDateStr,
      allowWeekend,
      reason: 'Prórroga extemporánea autorizada por Administración'
    };
  }

  if (isBeforeFriday) {
    return {
      canSubmit: false,
      isLate: false,
      isBeforeFriday: true,
      isExpired: false,
      deadlineDateStr,
      allowWeekend,
      reason: `El envío del timesheet semanal se habilita a partir del viernes (${fridayStr}). Mientras tanto guarda tus avances con "Guardar Borrador".`
    };
  }

  if (isAfterDeadline) {
    return {
      canSubmit: false,
      isLate: true,
      isBeforeFriday: false,
      isExpired: true,
      deadlineDateStr,
      allowWeekend,
      reason: allowWeekend
        ? `La fecha límite de envío con fin de semana venció el lunes ${deadlineDateStr} a las 23:59 (hora México). Solicita envío extemporáneo al Administrador.`
        : `La fecha límite de envío semanal venció el sábado ${deadlineDateStr} a las 23:59 (hora México). Solicita envío extemporáneo al Administrador.`
    };
  }

  return {
    canSubmit: true,
    isLate: false,
    isBeforeFriday: false,
    isExpired: false,
    deadlineDateStr,
    allowWeekend,
    reason: 'Dentro de la ventana de envío semanal'
  };
}

module.exports = {
  MEXICO_TZ,
  getMexicoNowParts,
  parseDateStrToUTC,
  formatUTCToDateStr,
  addDaysUTC,
  getDayOfWeekFromDateStr,
  getWeekStartFromDateStr,
  isWeekendDateStr,
  evaluateSubmissionWindow
};
