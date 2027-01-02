const orderService = require('../services/orderService');
const Restaurant = require('../models/Restaurant');

async function quote(req, res, next) {
  try {
    const result = await orderService.buildQuote(req.body.restaurantId, req.body.items, req.body.couponCode || null);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const order = await orderService.createOrder(req.user, req.body);
    // Fetch restaurant name to include in response
    const restaurant = await Restaurant.findById(order.restaurantId).select('name').lean();
    return res.status(201).json({ order: { ...orderService.serializeOrder(order), restaurantName: restaurant?.name || '' } });
  } catch (err) {
    return next(err);
  }
}

async function listMyOrders(req, res, next) {
  try {
    const result = await orderService.listMyOrders(req.user, req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function getOrder(req, res, next) {
  try {
    const order = await orderService.getOrderForUser(req.user, req.validatedParams.id);
    return res.json({ order: orderService.serializeOrder(order) });
  } catch (err) {
    return next(err);
  }
}

async function getRestaurantOrders(req, res, next) {
  try {
    const result = await orderService.listRestaurantOrders(
      req.user,
      req.validatedParams.restaurantId,
      req.validatedQuery
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const order = await orderService.transitionOrder(
      req.user,
      req.validatedParams.id,
      req.body.status,
      req.body.reason || ''
    );
    return res.json({ order: orderService.serializeOrder(order) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { quote, createOrder, listMyOrders, getOrder, getRestaurantOrders, updateOrderStatus };
