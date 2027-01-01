const { z } = require('zod');
const { objectIdString, pageSchema, limitSchema } = require('./common');

const createReviewSchema = z.object({
  restaurantId: objectIdString,
  orderId: objectIdString,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().default(''),
});

const listReviewsQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
});

module.exports = { createReviewSchema, listReviewsQuerySchema };
