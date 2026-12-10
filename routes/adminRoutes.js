const router = require('express').Router();
const { body } = require('express-validator');
const authenticate = require('../middleware/authMiddleware');
const roles = require('../middleware/roleMiddleware');
const { fields, accountRules, nameRule, validate } = require('../middleware/validationMiddleware');
const admin = require('../controllers/adminController');
const tickets = require('../controllers/ticketController');

router.use(authenticate, roles('admin'));
router.get('/users', admin.listUsers);
router.post('/agents', accountRules, admin.createAgent);
router.patch('/users/:id', fields('name', 'active'), nameRule().optional(),
  body('active').optional().custom((value) => typeof value === 'boolean'), validate, admin.manageUser);
router.get('/tickets', tickets.list);
router.get('/dashboard', admin.dashboard);
module.exports = router;
