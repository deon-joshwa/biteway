const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateCouponSchema } = require('../validators/couponValidators');
const { validForCheckoutQuerySchema } = require('../validators/common');
const couponController = require('../controllers/couponController');

const router = express.Router();

router.post('/validate', auth, requireRole('customer'), validate(validateCouponSchema), couponController.validateCoupon);

router.get(
  '/valid-for-checkout',
  auth,
  requireRole('customer'),
  validate(validForCheckoutQuerySchema, 'query'),
  couponController.listValidCoupons
);

module.exports = router;
