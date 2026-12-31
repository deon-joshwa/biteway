import { apiRequest } from './apiClient.js';

export function searchFoods(params = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
  }
  return apiRequest(`/api/foods?${new URLSearchParams(clean)}`);
}

export function create(body) {
  return apiRequest('/api/foods', { method: 'POST', body });
}

export function update(id, body) {
  return apiRequest(`/api/foods/${id}`, { method: 'PATCH', body });
}

export function remove(id) {
  return apiRequest(`/api/foods/${id}`, { method: 'DELETE' });
}
