import { apiRequest } from './apiClient.js';

function qs(params = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
  }
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
}

export function quote(body) {
  return apiRequest('/api/orders/quote', { method: 'POST', body });
}

export function place(body) {
  return apiRequest('/api/orders', { method: 'POST', body });
}

export function listMine(params = {}) {
  return apiRequest(`/api/orders/my${qs(params)}`);
}

export function get(id) {
  return apiRequest(`/api/orders/${id}`);
}

export function adminList(params = {}) {
  return apiRequest(`/api/admin/orders${qs(params)}`);
}

export function listForRestaurant(restaurantId, params = {}) {
  return apiRequest(`/api/orders/restaurant/${restaurantId}${qs(params)}`);
}

export function updateStatus(id, body) {
  return apiRequest(`/api/orders/${id}/status`, { method: 'PATCH', body });
}
