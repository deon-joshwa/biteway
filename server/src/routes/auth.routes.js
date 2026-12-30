const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { loginRateLimiter } = require('../middleware/rateLimit');
const {
  registerSchema,
  loginSchema,
  updateMeSchema,
} = require('../validators/authValidators');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), loginRateLimiter, authController.login);
router.post('/logout', auth, authController.logout);
router.get('/me', auth, authController.me);
router.patch('/me', auth, validate(updateMeSchema), authController.updateMe);

module.exports = router;
