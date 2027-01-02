const { z } = require('zod');
const { objectIdString, pageSchema, limitSchema } = require('./common');
const { cartItemSchema } = require('./orderValidators');

const codeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(z.string().min(1).max(32).regex(/^[A-Z0-9_-]+$/, 'code may only contain letters, numbers, hyphens and underscores'));

const baseCouponSchema = z.object({
    code: codeSchema,
    description: z.string().trim().max(200).optional().default(''),
    discountType: z.enum(['percent', 'flat']),
    discountValue: z.number().int().min(1),
    maxDiscountPaise: z.number().int().min(0).nullable().optional(),
    minimumOrderPaise: z.number().int().min(0).optional().default(0),
    expiresAt: z.coerce.date().nullable().optional(),
    isActive: z.boolean().optional().default(true),
    restaurantId: objectIdString.nullable().optional(),
});

const createCouponSchema = baseCouponSchema.refine(
  (data) => data.discountType !== 'percent' || data.discountValue <= 100,
  {
    message: 'discountValue for percent coupons must be between 1 and 100.',
    path: ['discountValue'],
  }
);

const updateCouponSchema = baseCouponSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required.',
  })
  .refine(
    (data) => data.discountType !== 'percent' || data.discountValue === undefined || data.discountValue <= 100,
    {
      message: 'discountValue for percent coupons must be between 1 and 100.',
      path: ['discountValue'],
    }
  );

const validateCouponSchema = z.object({
  code: codeSchema,
  restaurantId: objectIdString,
  items: z.array(cartItemSchema),
});

const adminCouponsQuerySchema = z.object({
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: pageSchema,
  limit: limitSchema,
});

module.exports = {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  adminCouponsQuerySchema,
};
