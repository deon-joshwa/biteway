import { apiRequest } from './apiClient.js';

export function validateCoupon(body) {
  return apiRequest('/api/coupons/validate', { method: 'POST', body });
}

export function listValidCoupons(restaurantId, subtotal) {
  const params = new URLSearchParams({ restaurantId, subtotal: String(subtotal) });
  return apiRequest(`/api/coupons/valid-for-checkout?${params.toString()}`);
}
