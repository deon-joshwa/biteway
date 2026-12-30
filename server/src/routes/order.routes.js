const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { quoteSchema, createOrderSchema } = require('../validators/orderValidators');
const orderController = require('../controllers/orderController');

// Route order matters: /my and /restaurant/:restaurantId must be registered
// before /:id so Express does not treat them as order ids (added in B08).
const router = express.Router();

router.post('/quote', auth, requireRole('customer'), validate(quoteSchema), orderController.quote);
router.post('/', auth, requireRole('customer'), validate(createOrderSchema), orderController.createOrder);

module.exports = router;
