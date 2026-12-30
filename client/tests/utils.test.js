import { describe, expect, it } from 'vitest';
import { formatPaise } from '../src/utils/money.js';
import { loginSchema, registerSchema, schemaErrors } from '../src/utils/validators.js';

describe('formatPaise (integer paise, display only)', () => {
  it('formats rupees with paise remainder', () => {
    expect(formatPaise(4000)).toBe('₹40.00');
    expect(formatPaise(49900)).toBe('₹499.00');
    expect(formatPaise(12650)).toBe('₹126.50');
    expect(formatPaise(0)).toBe('₹0.00');
  });
});

describe('validators mirror docs/api.md', () => {
  it('rejects passwords shorter than 8 characters', () => {
    const result = loginSchema.safeParse({ email: 'a@example.com', password: 'short' });
    expect(result.success).toBe(false);
    expect(schemaErrors(result.error).password).toMatch(/at least 8/);
  });

  it('accepts a valid registration', () => {
    const result = registerSchema.safeParse({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'password123',
      phone: '9876543210',
    });
    expect(result.success).toBe(true);
  });
});
