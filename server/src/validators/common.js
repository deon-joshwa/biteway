const { z } = require('zod');

const objectIdString = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id format');

const idParamSchema = z.object({ id: objectIdString });

const optionalTrimmedString = z.string().trim().optional();

const pageSchema = z.coerce.number().int().min(1).default(1);
const limitSchema = z.coerce
  .number()
  .int()
  .min(1)
  .transform((value) => Math.min(value, 50))
  .default(20);

const vegQuerySchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

const priceQuerySchema = z.coerce.number().int().min(0).optional();

const validForCheckoutQuerySchema = z.object({
  restaurantId: objectIdString,
  subtotal: z.coerce.number().int().min(0),
});

module.exports = {
  objectIdString,
  idParamSchema,
  optionalTrimmedString,
  pageSchema,
  limitSchema,
  vegQuerySchema,
  priceQuerySchema,
  validForCheckoutQuerySchema,
};
