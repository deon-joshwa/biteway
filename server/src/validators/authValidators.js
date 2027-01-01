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

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  line: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'pincode must be 6 digits'),
});

const addressParamSchema = z.object({
  addressId: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id format'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateMeSchema,
  changePasswordSchema,
  addressSchema,
  addressParamSchema,
};
