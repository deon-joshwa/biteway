const express = require('express');
const { validate } = require('../middleware/validate');
const { listFoodsQuerySchema } = require('../validators/catalogValidators');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/', validate(listFoodsQuerySchema, 'query'), catalogController.listFoods);

module.exports = router;
