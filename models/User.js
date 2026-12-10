const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const { users } = require('../config/storage');
const httpError = require('../utils/httpError');

function validName(name) {
  return typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 80;
}

function validEmail(email) {
  return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPassword(password) {
  return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72;
}

function publicUser(user) {
  const { id, name, email, role, createdAt } = user;
  return { id, name, email, role, active: user.active !== false, createdAt };
}

async function createUser({ name, email, password }, role, firstAdmin = false) {
  if (!validName(name) || !validEmail(email) || !validPassword(password)) {
    throw httpError(400, 'Check the name, email and password');
  }
  const user = {
    id: randomUUID(), name: name.trim(), email: email.trim().toLowerCase(),
    password: await bcrypt.hash(password, 12), role, createdAt: new Date().toISOString(),
  };
  return users.create(user, (existing) => {
    if (firstAdmin && existing.some((item) => item.role === 'admin')) {
      throw httpError(409, 'An administrator already exists');
    }
    if (existing.some((item) => item.email === user.email)) {
      throw httpError(409, 'Email already registered');
    }
  });
}

module.exports = { validName, validEmail, validPassword, publicUser, createUser };
