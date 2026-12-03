/**
 * Script de recuperación de emergencia para restablecer el 2FA (QR) de cualquier usuario (incluyendo 'admin').
 * Uso: node scripts/reset-2fa.js admin
 */
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const User = require('../api/models/User');

async function main() {
  const targetUserId = (process.argv[2] || '').trim();
  if (!targetUserId) {
    console.error('Uso: node scripts/reset-2fa.js <userId o email>');
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI no está definida en .env');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const user = await User.findOneAndUpdate(
    {
      $or: [
        { userId: targetUserId },
        { email: targetUserId.toLowerCase() }
      ]
    },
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
  ).select('userId name email role twoFactorEnabled');

  if (!user) {
    console.error(`❌ No se encontró el usuario: ${targetUserId}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log(`✅ 2FA (QR) restablecido para ${user.name} (${user.userId} / ${user.email}). En su próximo inicio de sesión en producción se generará un nuevo código QR.`);
  await mongoose.disconnect();
}

main().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
