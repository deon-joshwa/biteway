const orderService = require('../services/orderService');

async function quote(req, res, next) {
  try {
    const result = await orderService.buildQuote(req.body.restaurantId, req.body.items);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const order = await orderService.createOrder(req.user, req.body);
    return res.status(201).json({ order: orderService.serializeOrder(order) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { quote, createOrder };
