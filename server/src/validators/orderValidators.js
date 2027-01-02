const { z } = require('zod');
const { objectIdString } = require('./common');

// Cart/quantity/address/total checks run in the service layer in the exact
// order docs/api.md specifies, so these schemas stay permissive about
// quantities, expectedTotal and the delivery address.
const cartItemSchema = z.object({
  foodId: z.string().min(1),
  quantity: z.number(),
});

const quoteSchema = z.object({
  restaurantId: objectIdString,
  items: z.array(cartItemSchema),
  couponCode: z.string().trim().transform((v) => v.toUpperCase()).optional(),
});

const createOrderSchema = z.object({
  restaurantId: objectIdString,
  items: z.array(cartItemSchema),
  deliveryAddress: z.object({}).passthrough().optional(),
  contactPhone: z.string().optional(),
  instructions: z.string().max(500).optional(),
  expectedTotal: z.number().optional(),
  couponCode: z.string().trim().transform((v) => v.toUpperCase()).optional(),
});

const deliveryAddressFieldsSchema = z.object({
  label: z.string().trim().max(50).optional(),
  line: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'pincode must be 6 digits'),
});

const listOrdersQuerySchema = z.object({
  status: z
    .enum(['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .transform((value) => Math.min(value, 50))
    .default(20),
});

const restaurantOrdersParamSchema = z.object({ restaurantId: objectIdString });

const adminOrdersQuerySchema = z.object({
  status: z
    .enum(['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'])
    .optional(),
  restaurantId: objectIdString.optional(),
  q: z.string().trim().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .transform((value) => Math.min(value, 50))
    .default(20),
});

const statusTransitionSchema = z.object({
  status: z.enum(['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
  reason: z.string().max(200).optional(),
});

module.exports = {
  cartItemSchema,
  quoteSchema,
  createOrderSchema,
  deliveryAddressFieldsSchema,
  listOrdersQuerySchema,
  restaurantOrdersParamSchema,
  adminOrdersQuerySchema,
  statusTransitionSchema,
};
