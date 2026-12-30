const { z } = require('zod');

const emailSchema = z.string().trim().toLowerCase().email();
const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'phone must be a 10-digit Indian mobile number');

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: z.string().min(8).max(72),
  phone: phoneSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
});

const updateMeSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    phone: phoneSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field (name or phone) is required.',
  });

module.exports = { registerSchema, loginSchema, updateMeSchema };
