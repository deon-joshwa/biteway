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
});

const createOrderSchema = z.object({
  restaurantId: objectIdString,
  items: z.array(cartItemSchema),
  deliveryAddress: z.object({}).passthrough().optional(),
  contactPhone: z.string().optional(),
  instructions: z.string().max(500).optional(),
  expectedTotal: z.number().optional(),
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

const statusTransitionSchema = z.object({
  status: z.enum(['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
});

module.exports = {
  quoteSchema,
  createOrderSchema,
  deliveryAddressFieldsSchema,
  statusTransitionSchema,
};
