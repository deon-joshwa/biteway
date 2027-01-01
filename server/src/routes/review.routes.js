const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { createReviewSchema } = require('../validators/reviewValidators');
const reviewController = require('../controllers/reviewController');

const router = express.Router();

router.post('/', auth, requireRole('customer'), validate(createReviewSchema), reviewController.createReview);

module.exports = router;
