const jwt = require('jsonwebtoken');

function signingKey() {
  const key = process.env.JWT_SECRET;
  if (!key || Buffer.byteLength(key) < 32) throw new Error('Set JWT_SECRET to a random secret of at least 32 bytes');
  return key;
}

function generateToken(user) {
  return jwt.sign({}, signingKey(), { algorithm: 'HS256', subject: user.id, expiresIn: '1h' });
}

module.exports = { generateToken, signingKey };
