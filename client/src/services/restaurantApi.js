import { apiRequest, USE_MOCKS } from './apiClient.js';
import * as mockApi from '../mocks/mockApi.js';

export function listRestaurants(params = {}) {
  return USE_MOCKS ? mockApi.listRestaurants(params) : apiRequest(`/api/restaurants?${new URLSearchParams(clean(params))}`);
}

export function getRestaurant(id) {
  return USE_MOCKS ? mockApi.getRestaurant(id) : apiRequest(`/api/restaurants/${id}`);
}

export function getMenu(restaurantId, params = {}) {
  return USE_MOCKS
    ? mockApi.getMenu(restaurantId, params)
    : apiRequest(`/api/restaurants/${restaurantId}/menu?${new URLSearchParams(clean(params))}`);
}

function clean(params) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = String(v);
  }
  return out;
}
