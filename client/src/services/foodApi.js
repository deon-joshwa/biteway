import { apiRequest, USE_MOCKS } from './apiClient.js';
import * as mockApi from '../mocks/mockApi.js';

export function searchFoods(params = {}) {
  if (USE_MOCKS) return mockApi.searchFoods(params);
  const clean = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
  }
  return apiRequest(`/api/foods?${new URLSearchParams(clean)}`);
}

export function create(body) {
  return USE_MOCKS ? mockApi.createFood(body) : apiRequest('/api/foods', { method: 'POST', body });
}

export function update(id, body) {
  return USE_MOCKS ? mockApi.updateFood(id, body) : apiRequest(`/api/foods/${id}`, { method: 'PATCH', body });
}

export function remove(id) {
  return USE_MOCKS ? mockApi.deleteFood(id) : apiRequest(`/api/foods/${id}`, { method: 'DELETE' });
}
