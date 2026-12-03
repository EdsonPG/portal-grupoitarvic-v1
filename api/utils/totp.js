const crypto = require('crypto');
const QRCode = require('qrcode');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_ISSUER = 'Portal ARVIC';

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

function base32Decode(str) {
  const clean = String(str || '')
    .toUpperCase()
    .replace(/=+$/g, '')
    .replace(/[^A-Z2-7]/g, '');

  let bits = 0;
  let value = 0;
  const bytes = [];

  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;

    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

function generateTotpSecret(byteLength = 20) {
  return base32Encode(crypto.randomBytes(byteLength));
}

function generateTotpCodeForCounter(secretBase32, counter) {
  const key = base32Decode(secretBase32);
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % Math.pow(10, TOTP_DIGITS);
  return String(otp).padStart(TOTP_DIGITS, '0');
}

function getCurrentTotpStep(timestampMs = Date.now()) {
  return Math.floor(timestampMs / 1000 / TOTP_STEP_SECONDS);
}

function generateTotpCode(secretBase32, timestampMs = Date.now()) {
  return generateTotpCodeForCounter(secretBase32, getCurrentTotpStep(timestampMs));
}

/**
 * Verifica un código TOTP de 6 dígitos con tolerancia de ±window pasos de 30s (±30s por defecto).
 * Devuelve { valid: boolean, matchedStep: number | null }
 */
function verifyTotpCode(secretBase32, token, options = {}) {
  const cleanToken = String(token || '').replace(/\D/g, '').trim();
  if (cleanToken.length !== TOTP_DIGITS || !secretBase32) {
    return { valid: false, matchedStep: null };
  }

  const window = Number.isInteger(options.window) ? options.window : 1;
  const currentStep = getCurrentTotpStep(options.timestampMs || Date.now());
  const tokenBuf = Buffer.from(cleanToken, 'utf8');

  for (let offset = -window; offset <= window; offset++) {
    const step = currentStep + offset;
    const candidate = generateTotpCodeForCounter(secretBase32, step);
    const candidateBuf = Buffer.from(candidate, 'utf8');
    if (candidateBuf.length === tokenBuf.length && crypto.timingSafeEqual(candidateBuf, tokenBuf)) {
      return { valid: true, matchedStep: step };
    }
  }

  return { valid: false, matchedStep: null };
}

function buildOtpAuthUri({ secret, accountName, issuer = TOTP_ISSUER }) {
  const safeIssuer = encodeURIComponent(issuer);
  const safeAccount = encodeURIComponent(String(accountName || 'usuario').trim());
  const cleanSecret = String(secret || '').trim().toUpperCase();
  return `otpauth://totp/${safeIssuer}:${safeAccount}?secret=${cleanSecret}&issuer=${safeIssuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}

function formatSecretForDisplay(secret) {
  return String(secret || '')
    .trim()
    .toUpperCase()
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

async function generateTotpQrDataUrl({ secret, accountName, issuer = TOTP_ISSUER }) {
  const otpauthUri = buildOtpAuthUri({ secret, accountName, issuer });
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });
  return { otpauthUri, qrDataUrl };
}

module.exports = {
  TOTP_STEP_SECONDS,
  TOTP_DIGITS,
  TOTP_ISSUER,
  base32Encode,
  base32Decode,
  generateTotpSecret,
  generateTotpCode,
  getCurrentTotpStep,
  verifyTotpCode,
  buildOtpAuthUri,
  formatSecretForDisplay,
  generateTotpQrDataUrl
};
