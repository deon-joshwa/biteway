const orderService = require('../services/orderService');
const userAdminService = require('../services/userAdminService');

async function listAdminOrders(req, res, next) {
  try {
    const result = await orderService.listAdminOrders(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await userAdminService.createUser(req.body);
    return res.status(201).json({ user: userAdminService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const result = await userAdminService.listUsers(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const user = await userAdminService.deleteUser(req.user, req.validatedParams.id);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listAdminOrders, createUser, listUsers, deleteUser };
