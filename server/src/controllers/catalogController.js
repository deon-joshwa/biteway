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

async function createRestaurant(req, res, next) {
  try {
    const restaurant = await catalogService.createRestaurant(req.body);
    return res.status(201).json({ restaurant: catalogService.serializeRestaurant(restaurant) });
  } catch (err) {
    return next(err);
  }
}

async function updateRestaurant(req, res, next) {
  try {
    const restaurant = await catalogService.updateRestaurant(req.user, req.validatedParams.id, req.body);
    return res.json({ restaurant: catalogService.serializeRestaurant(restaurant) });
  } catch (err) {
    return next(err);
  }
}

async function createFood(req, res, next) {
  try {
    const food = await catalogService.createFood(req.user, req.body);
    return res.status(201).json({ food: catalogService.serializeFood(food) });
  } catch (err) {
    return next(err);
  }
}

async function updateFood(req, res, next) {
  try {
    const food = await catalogService.updateFood(req.user, req.validatedParams.id, req.body);
    return res.json({ food: catalogService.serializeFood(food) });
  } catch (err) {
    return next(err);
  }
}

async function deleteFood(req, res, next) {
  try {
    const food = await catalogService.deleteFood(req.user, req.validatedParams.id);
    return res.json({ food: catalogService.serializeFood(food) });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listRestaurants,
  getRestaurant,
  listMenu,
  listFoods,
  createRestaurant,
  updateRestaurant,
  createFood,
  updateFood,
  deleteFood,
};
