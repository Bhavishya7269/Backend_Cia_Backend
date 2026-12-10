const router = require('express').Router();
const { register, login, me } = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');
const { accountRules, loginRules } = require('../middleware/validationMiddleware');

router.post('/register', accountRules, register);
router.post('/login', loginRules, login);
router.get('/me', authenticate, me);
module.exports = router;
