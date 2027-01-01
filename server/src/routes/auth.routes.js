const express = require('express');
const { validate } = require('../middleware/validate');
const { auth, optionalAuth } = require('../middleware/auth');
const { loginRateLimiter } = require('../middleware/rateLimit');
const {
  registerSchema,
  loginSchema,
  updateMeSchema,
  changePasswordSchema,
  addressSchema,
  addressParamSchema,
} = require('../validators/authValidators');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), loginRateLimiter, authController.login);
router.post('/logout', auth, authController.logout);
router.get('/me', optionalAuth, authController.me);
router.patch('/me', auth, validate(updateMeSchema), authController.updateMe);
router.post('/change-password', auth, loginRateLimiter, validate(changePasswordSchema), authController.changePassword);
router.post('/me/addresses', auth, validate(addressSchema), authController.addAddress);
router.delete(
  '/me/addresses/:addressId',
  auth,
  validate(addressParamSchema, 'params'),
  authController.deleteAddress
);

module.exports = router;
