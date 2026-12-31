const { z } = require('zod');
const { objectIdString, pageSchema, limitSchema } = require('./common');

const createUserSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'phone must be a 10-digit Indian mobile number'),
    role: z.enum(['restaurant_staff', 'admin']).default('restaurant_staff'),
    restaurantId: objectIdString.optional(),
  })
  .refine((data) => data.role !== 'restaurant_staff' || Boolean(data.restaurantId), {
    message: 'restaurantId is required for restaurant_staff accounts.',
    path: ['restaurantId'],
  });

const adminUsersQuerySchema = z.object({
  role: z.enum(['restaurant_staff', 'admin']).optional(),
  page: pageSchema,
  limit: limitSchema,
});

module.exports = { createUserSchema, adminUsersQuerySchema };
