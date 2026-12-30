const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { adminOrdersQuerySchema } = require('../validators/orderValidators');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get(
  '/orders',
  auth,
  requireRole('admin'),
  validate(adminOrdersQuerySchema, 'query'),
  adminController.listAdminOrders
);

module.exports = router;
