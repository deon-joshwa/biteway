const express = require('express');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { idParamSchema } = require('../validators/common');
const {
  listFoodsQuerySchema,
  createFoodSchema,
  updateFoodSchema,
} = require('../validators/catalogValidators');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/', validate(listFoodsQuerySchema, 'query'), catalogController.listFoods);
router.post(
  '/',
  auth,
  requireRole('admin', 'restaurant_staff'),
  validate(createFoodSchema),
  catalogController.createFood
);
router.patch(
  '/:id',
  auth,
  requireRole('admin', 'restaurant_staff'),
  validate(idParamSchema, 'params'),
  validate(updateFoodSchema),
  catalogController.updateFood
);
router.delete(
  '/:id',
  auth,
  requireRole('admin', 'restaurant_staff'),
  validate(idParamSchema, 'params'),
  catalogController.deleteFood
);

module.exports = router;
