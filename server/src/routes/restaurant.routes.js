const express = require('express');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common');
const {
  listRestaurantsQuerySchema,
  menuQuerySchema,
} = require('../validators/catalogValidators');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/', validate(listRestaurantsQuerySchema, 'query'), catalogController.listRestaurants);
router.get('/:id/menu', validate(idParamSchema, 'params'), validate(menuQuerySchema, 'query'), catalogController.listMenu);
router.get('/:id', validate(idParamSchema, 'params'), catalogController.getRestaurant);

module.exports = router;
