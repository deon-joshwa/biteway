import { z } from 'zod';

// Form schemas mirror docs/api.md rules: password minimum 8 characters,
// address/phone validity at checkout, max 5 saved addresses (enforced in UI/service).
export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Give this address a label, for example Home'),
  line: z.string().trim().min(8, 'Enter the full address line'),
  city: z.string().trim().min(2, 'Enter the city'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit pincode'),
});

export const checkoutSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  instructions: z.string().trim().max(280, 'Keep instructions under 280 characters').optional(),
});

export function schemaErrors(error) {
  if (!error || typeof error !== 'object' || !('issues' in error)) return {};
  const out = {};
  for (const issue of error.issues) {
    const key = issue.path && issue.path.length ? String(issue.path[issue.path.length - 1]) : '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
