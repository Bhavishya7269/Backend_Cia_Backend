const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const roles = require('../middleware/roleMiddleware');
const { fields, validate } = require('../middleware/validationMiddleware');
const messages = require('../controllers/messageController');

router.use(roles('customer', 'agent'));
router.get('/', messages.list);
router.post('/', fields('content'), body('content').isString().bail().trim().isLength({ min: 1, max: 4000 }),
  validate, messages.send);
module.exports = router;
