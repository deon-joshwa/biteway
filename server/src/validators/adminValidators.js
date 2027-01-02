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

const updateUserSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    password: z.string().min(8).max(72).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'phone must be a 10-digit Indian mobile number')
      .optional(),
    role: z.enum(['restaurant_staff', 'admin']).optional(),
    restaurantId: objectIdString.optional(),
  })
  .refine(
    (data) => {
      if (data.role === 'restaurant_staff' && !data.restaurantId) {
        return false;
      }
      return true;
    },
    {
      message: 'restaurantId is required for restaurant_staff accounts.',
      path: ['restaurantId'],
    },
  );

const adminUsersQuerySchema = z.object({
  role: z.enum(['restaurant_staff', 'admin']).optional(),
  q: z.string().trim().max(100).optional(),
  page: pageSchema,
  limit: limitSchema,
});

const statsQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

module.exports = { createUserSchema, updateUserSchema, adminUsersQuerySchema, statsQuerySchema };
