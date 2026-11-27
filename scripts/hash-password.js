// Generates the ADMIN_PASSWORD_HASH value for the blog admin panel.
// Usage:  node scripts/hash-password.js "your-password"
const crypto = require('crypto');

const password = process.argv[2];
if (!password) {
  console.error('Usage: node scripts/hash-password.js "<password>"');
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, 64);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString('hex')}:${hash.toString('hex')}`);
console.log(`ADMIN_SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}`);
