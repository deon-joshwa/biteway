const catalogService = require('../services/catalogService');

async function listRestaurants(req, res, next) {
  try {
    const result = await catalogService.listRestaurants(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function getRestaurant(req, res, next) {
  try {
    const restaurant = await catalogService.getRestaurantById(req.validatedParams.id);
    return res.json({ restaurant: catalogService.serializeRestaurant(restaurant) });
  } catch (err) {
    return next(err);
  }
}

async function listMenu(req, res, next) {
  try {
    const foods = await catalogService.listMenu(req.validatedParams.id, req.validatedQuery);
    return res.json({ data: foods });
  } catch (err) {
    return next(err);
  }
}

async function listFoods(req, res, next) {
  try {
    const result = await catalogService.listFoods(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { listRestaurants, getRestaurant, listMenu, listFoods };
