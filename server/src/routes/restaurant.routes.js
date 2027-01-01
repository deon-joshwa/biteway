const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { idParamSchema } = require('../validators/common');
const {
  listRestaurantsQuerySchema,
  menuQuerySchema,
  createRestaurantSchema,
  updateRestaurantSchema,
} = require('../validators/catalogValidators');
const catalogController = require('../controllers/catalogController');
const reviewController = require('../controllers/reviewController');
const { listReviewsQuerySchema } = require('../validators/reviewValidators');

const router = express.Router();

router.get('/', validate(listRestaurantsQuerySchema, 'query'), catalogController.listRestaurants);
router.post('/', auth, requireRole('admin'), validate(createRestaurantSchema), catalogController.createRestaurant);
router.get('/:id/menu', validate(idParamSchema, 'params'), validate(menuQuerySchema, 'query'), catalogController.listMenu);
router.get(
  '/:id/reviews',
  validate(idParamSchema, 'params'),
  validate(listReviewsQuerySchema, 'query'),
  reviewController.listReviewsForRestaurant
);
router.get('/:id', validate(idParamSchema, 'params'), catalogController.getRestaurant);
router.patch(
  '/:id',
  auth,
  requireRole('admin', 'restaurant_staff'),
  validate(idParamSchema, 'params'),
  validate(updateRestaurantSchema),
  catalogController.updateRestaurant
);

module.exports = router;
