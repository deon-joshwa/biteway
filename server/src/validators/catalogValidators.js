const { z } = require('zod');
const {
  optionalTrimmedString,
  pageSchema,
  limitSchema,
  vegQuerySchema,
  priceQuerySchema,
} = require('./common');

const listRestaurantsQuerySchema = z.object({
  cuisine: optionalTrimmedString,
  minRating: z.coerce.number().min(0).max(5).optional(),
  q: optionalTrimmedString,
  page: pageSchema,
  limit: limitSchema,
});

const menuQuerySchema = z.object({
  category: optionalTrimmedString,
  veg: vegQuerySchema,
  maxPrice: priceQuerySchema,
});

const listFoodsQuerySchema = z.object({
  q: optionalTrimmedString,
  category: optionalTrimmedString,
  veg: vegQuerySchema,
  minPrice: priceQuerySchema,
  maxPrice: priceQuerySchema,
  page: pageSchema,
  limit: limitSchema,
});

module.exports = {
  listRestaurantsQuerySchema,
  menuQuerySchema,
  listFoodsQuerySchema,
};
