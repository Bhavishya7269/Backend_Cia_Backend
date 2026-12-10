const jwt = require('jsonwebtoken');
const { signingKey } = require('../utils/generateToken');
const { users } = require('../config/storage');
const { publicUser } = require('../models/User');
const httpError = require('../utils/httpError');

module.exports = async function authenticate(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
  if (!match) throw httpError(401, 'Bearer token required');
  let claims;
  try {
    claims = jwt.verify(match[1], signingKey(), { algorithms: ['HS256'] });
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }
  const user = await users.findById(claims.sub);
  if (!user || user.active === false) throw httpError(401, 'Account unavailable');
  req.user = publicUser(user);
  next();
};
