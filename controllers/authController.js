const bcrypt = require('bcryptjs');
const { users } = require('../config/storage');
const { publicUser, createUser } = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const httpError = require('../utils/httpError');

async function register(req, res) {
  const user = await createUser(req.body, 'customer');
  res.status(201).json({ success: true, data: publicUser(user) });
}

async function login(req, res) {
  const user = (await users.list()).find((record) => record.email === req.body.email.toLowerCase());
  if (!user || user.active === false || Buffer.byteLength(req.body.password) > 72 ||
      !(await bcrypt.compare(req.body.password, user.password))) {
    throw httpError(401, 'Incorrect email or password');
  }
  res.json({ success: true, data: { token: generateToken(user), user: publicUser(user) } });
}

function me(req, res) {
  res.json({ success: true, data: req.user });
}

module.exports = { register, login, me };
