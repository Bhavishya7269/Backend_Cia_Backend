const router = require('express').Router();
const { body } = require('express-validator');
const authenticate = require('../middleware/authMiddleware');
const roles = require('../middleware/roleMiddleware');
const { fields, validate } = require('../middleware/validationMiddleware');
const { categories, priorities, statuses } = require('../models/Ticket');
const tickets = require('../controllers/ticketController');

const subject = () => body('subject').isString().bail().trim().isLength({ min: 1, max: 150 });
const description = () => body('description').isString().bail().trim().isLength({ min: 1, max: 5000 });
const category = () => body('category').isString().bail().isIn(categories);

router.use(authenticate);
router.use('/:id/messages', require('./messageRoutes'));
router.post('/', roles('customer'), fields('subject', 'description', 'category'),
  subject(), description(), category(), validate, tickets.create);
router.get('/', tickets.list);
router.get('/:id', tickets.detail);
router.put('/:id', fields('subject', 'description', 'category', 'priority'),
  subject().optional(), description().optional(), category().optional(),
  body('priority').optional().isString().bail().isIn(priorities), validate, tickets.edit);
router.patch('/:id/status', fields('status'), body('status').isString().bail().isIn(statuses), validate, tickets.status);
router.delete('/:id', roles('admin'), tickets.remove);
router.patch('/:id/assign', roles('admin'), fields('agentId'), body('agentId').isUUID(), validate,
  require('../controllers/adminController').assign);

module.exports = router;
