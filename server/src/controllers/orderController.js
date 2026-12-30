const orderService = require('../services/orderService');

async function quote(req, res, next) {
  try {
    const result = await orderService.buildQuote(req.body.restaurantId, req.body.items);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { quote };
