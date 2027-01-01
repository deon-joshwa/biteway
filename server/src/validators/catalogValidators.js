const { z } = require('zod');
const {
  objectIdString,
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

const createRestaurantSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  cuisine: z.array(z.string().trim().min(1)).min(1),
  address: z.string().trim().min(1).max(200),
  image: z
    .string()
    .trim()
    .url()
    .refine((value) => value.startsWith('https://'), { message: 'image must be an https URL' }),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().min(0).optional(),
  isOpen: z.boolean().optional(),
  minOrder: z.number().int().min(0).optional(),
});

const updateRestaurantSchema = createRestaurantSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required.',
  });

const createFoodSchema = z.object({
  restaurantId: objectIdString,
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  category: z.string().trim().min(1).max(50),
  price: z.number().int().min(0),
  image: z
    .string()
    .trim()
    .url()
    .refine((value) => value.startsWith('https://'), { message: 'image must be an https URL' }),
  isVeg: z.boolean(),
  isAvailable: z.boolean().optional(),
});

const updateFoodSchema = createFoodSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required.',
  });

module.exports = {
  listRestaurantsQuerySchema,
  menuQuerySchema,
  listFoodsQuerySchema,
  createRestaurantSchema,
  updateRestaurantSchema,
  createFoodSchema,
  updateFoodSchema,
};
