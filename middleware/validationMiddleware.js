const { body, validationResult } = require('express-validator');
const { validName, validEmail, validPassword } = require('../models/User');
const httpError = require('../utils/httpError');

function fields(...allowed) {
  return (req, res, next) => {
    const value = req.body;
    if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) {
      throw httpError(400, 'Provide a JSON object with the required fields');
    }
    if (Object.keys(value).some((key) => !allowed.includes(key))) {
      throw httpError(400, 'Unexpected request field');
    }
    next();
  };
}

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw httpError(400, 'Invalid field: ' + errors.array()[0].path);
  next();
}

const nameRule = () => body('name').isString().bail().trim().custom(validName);
const emailRule = () => body('email').isString().bail().trim().isEmail().custom(validEmail);
const accountRules = [fields('name', 'email', 'password'), nameRule(), emailRule(),
  body('password').custom(validPassword), validate];
const loginRules = [fields('email', 'password'), emailRule(), body('password').isString().notEmpty(), validate];

module.exports = { fields, validate, nameRule, accountRules, loginRules };
