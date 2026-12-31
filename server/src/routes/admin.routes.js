const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { idParamSchema } = require('../validators/common');
const { adminOrdersQuerySchema } = require('../validators/orderValidators');
const { createUserSchema, adminUsersQuerySchema } = require('../validators/adminValidators');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get(
  '/orders',
  auth,
  requireRole('admin'),
  validate(adminOrdersQuerySchema, 'query'),
  adminController.listAdminOrders
);
router.get(
  '/users',
  auth,
  requireRole('admin'),
  validate(adminUsersQuerySchema, 'query'),
  adminController.listUsers
);
router.post(
  '/users',
  auth,
  requireRole('admin'),
  validate(createUserSchema),
  adminController.createUser
);
router.delete(
  '/users/:id',
  auth,
  requireRole('admin'),
  validate(idParamSchema, 'params'),
  adminController.deleteUser
);

module.exports = router;
