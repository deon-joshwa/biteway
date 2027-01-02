const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { idParamSchema } = require('../validators/common');
const { adminOrdersQuerySchema } = require('../validators/orderValidators');
const {
  createUserSchema,
  updateUserSchema,
  adminUsersQuerySchema,
  statsQuerySchema,
} = require('../validators/adminValidators');
const {
  createCouponSchema,
  updateCouponSchema,
  adminCouponsQuerySchema,
} = require('../validators/couponValidators');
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
router.patch(
  '/users/:id',
  auth,
  requireRole('admin'),
  validate(idParamSchema, 'params'),
  validate(updateUserSchema),
  adminController.updateUser
);

router.get('/stats', auth, requireRole('admin'), validate(statsQuerySchema, 'query'), adminController.getAdminStats);
router.get(
  '/coupons',
  auth,
  requireRole('admin'),
  validate(adminCouponsQuerySchema, 'query'),
  adminController.listCoupons
);
router.post('/coupons', auth, requireRole('admin'), validate(createCouponSchema), adminController.createCoupon);
router.patch(
  '/coupons/:id',
  auth,
  requireRole('admin'),
  validate(idParamSchema, 'params'),
  validate(updateCouponSchema),
  adminController.updateCoupon
);
router.delete(
  '/coupons/:id',
  auth,
  requireRole('admin'),
  validate(idParamSchema, 'params'),
  adminController.deleteCoupon
);

module.exports = router;
