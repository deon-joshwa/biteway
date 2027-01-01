const reviewService = require('../services/reviewService');

async function createReview(req, res, next) {
  try {
    const review = await reviewService.createReview(req.user, req.body);
    const userNameById = new Map([[String(req.user._id), req.user.name]]);
    return res.status(201).json({ review: reviewService.serializeReview(review, userNameById) });
  } catch (err) {
    return next(err);
  }
}

async function listReviewsForRestaurant(req, res, next) {
  try {
    const result = await reviewService.listReviewsForRestaurant(
      req.validatedParams.id,
      req.validatedQuery
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { createReview, listReviewsForRestaurant };
