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
  restaurantId: objectIdString.optional(),
  q: optionalTrimmedString,
  category: optionalTrimmedString,
  veg: vegQuerySchema,
  minPrice: priceQuerySchema,
  maxPrice: priceQuerySchema,
  page: pageSchema,
  limit: limitSchema,
});

const imageUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => value.startsWith('https://') || /^\/api\/uploads\/[a-fA-F0-9]{24}$/.test(value),
    { message: 'image must be an https URL or an uploaded image path' }
  );

const timeOfDaySchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'must be HH:MM (24h)');

const createRestaurantSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  cuisine: z.array(z.string().trim().min(1)).min(1),
  address: z.string().trim().min(1).max(200),
  image: imageUrlSchema,
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().min(0).optional(),
  isOpen: z.boolean().optional(),
  minOrder: z.number().int().min(0).optional(),
  etaMinutes: z.number().int().min(5).max(180).optional(),
  opensAt: timeOfDaySchema.optional(),
  closesAt: timeOfDaySchema.optional(),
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
  price: z.number().int().min(1),
  image: imageUrlSchema,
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
