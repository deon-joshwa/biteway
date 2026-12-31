import { apiRequest } from './apiClient.js';

export function listRestaurants(params = {}) {
  return apiRequest(`/api/restaurants?${new URLSearchParams(clean(params))}`);
}

export function getRestaurant(id) {
  return apiRequest(`/api/restaurants/${id}`);
}

export function getMenu(restaurantId, params = {}) {
  return apiRequest(`/api/restaurants/${restaurantId}/menu?${new URLSearchParams(clean(params))}`);
}

export function create(body) {
  return apiRequest('/api/restaurants', { method: 'POST', body });
}

export function update(id, body) {
  return apiRequest(`/api/restaurants/${id}`, { method: 'PATCH', body });
}

function clean(params) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = String(v);
  }
  return out;
}
