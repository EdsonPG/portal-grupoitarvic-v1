const crypto = require('crypto');

const FALLBACK_SECRET = '7e87715a68d0b18fd296808a354a372c3eb03378e63f9a0b82eab69f493b4f767a7e7a7338c3e0f4a180b2cf44fe78e211769d22f824cec2286a2278621f2316';

function getVaultKey() {
  const secret = process.env.PASSWORD_VAULT_SECRET || process.env.JWT_SECRET || FALLBACK_SECRET;
  return crypto.createHash('sha256').update(`arvic-password-vault:${secret}`).digest();
}

function encryptPassword(plainText) {
  if (typeof plainText !== 'string' || !plainText.length) {
    return null;
  }

  const key = getVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptPassword(payload) {
  if (typeof payload !== 'string' || !payload.startsWith('v1:')) {
    return null;
  }

  const parts = payload.split(':');
  if (parts.length !== 4) {
    return null;
  }

  try {
    const key = getVaultKey();
    const iv = Buffer.from(parts[1], 'hex');
    const authTag = Buffer.from(parts[2], 'hex');
    const encrypted = Buffer.from(parts[3], 'hex');

    if (iv.length !== 12 || authTag.length !== 16) {
      return null;
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch (error) {
    return null;
  }
}

module.exports = {
  encryptPassword,
  decryptPassword
};
