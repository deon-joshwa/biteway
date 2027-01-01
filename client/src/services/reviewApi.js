import { apiRequest } from './apiClient.js';

export function createReview(body) {
  return apiRequest('/api/reviews', { method: 'POST', body });
}

export function listForRestaurant(restaurantId, params = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
  }
  const s = new URLSearchParams(clean).toString();
  return apiRequest(`/api/restaurants/${restaurantId}/reviews${s ? `?${s}` : ''}`);
}
