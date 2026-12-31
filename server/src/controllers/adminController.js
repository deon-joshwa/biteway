const orderService = require('../services/orderService');

async function listAdminOrders(req, res, next) {
  try {
    const result = await orderService.listAdminOrders(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { listAdminOrders };
