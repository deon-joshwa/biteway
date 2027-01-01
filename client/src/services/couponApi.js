import { apiRequest } from './apiClient.js';

export function validateCoupon(body) {
  return apiRequest('/api/coupons/validate', { method: 'POST', body });
}
