const httpError = require('../utils/httpError');

module.exports = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, 'Your role cannot perform this action');
  next();
};
