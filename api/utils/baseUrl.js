/**
 * Resuelve la URL pública base del portal a partir de la petición HTTP o APP_URL.
 * Maneja correctamente cabeceras de proxy en producción (Vercel/HTTPS) y desarrollo local.
 */
function getBaseUrl(req) {
  const rawForwardedHost = req?.headers?.['x-forwarded-host'];
  const rawHost = rawForwardedHost || req?.headers?.['host'] || '';
  const host = String(rawHost).split(',')[0].trim();

  const rawForwardedProto = req?.headers?.['x-forwarded-proto'];
  const rawProto = rawForwardedProto || req?.protocol || 'https';
  const protocol = String(rawProto).split(',')[0].trim() || 'https';

  const origin = req?.headers?.['origin'];
  const referer = req?.headers?.['referer'];

  if (origin && !origin.includes('undefined') && !origin.includes('null')) {
    return origin.replace(/\/$/, '');
  }

  if (referer) {
    try {
      const u = new URL(referer);
      return `${u.protocol}//${u.host}`;
    } catch (e) {}
  }

  if (host) {
    const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
    const proto = isLocal ? 'http' : (protocol === 'http' && process.env.NODE_ENV === 'production' ? 'https' : protocol);
    return `${proto}://${host}`;
  }

  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/$/, '');
  }

  return 'http://localhost:3000';
}

module.exports = { getBaseUrl };
