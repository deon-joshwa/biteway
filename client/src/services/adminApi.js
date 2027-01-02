import { apiRequest } from './apiClient.js';

function qs(params = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
  }
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
}

export function listUsers(params = {}) {
  return apiRequest(`/api/admin/users${qs(params)}`);
}

export function createUser(body) {
  return apiRequest('/api/admin/users', { method: 'POST', body });
}

export function getStats(params = {}) {
  return apiRequest(`/api/admin/stats${qs(params)}`);
}

export function deleteUser(id) {
  return apiRequest(`/api/admin/users/${id}`, { method: 'DELETE' });
}

export function updateUser(id, body) {
  return apiRequest(`/api/admin/users/${id}`, { method: 'PATCH', body });
}

export function listCoupons(params = {}) {
  return apiRequest(`/api/admin/coupons${qs(params)}`);
}

export function createCoupon(body) {
  return apiRequest('/api/admin/coupons', { method: 'POST', body });
}

export function updateCoupon(id, body) {
  return apiRequest(`/api/admin/coupons/${id}`, { method: 'PATCH', body });
}

export function deleteCoupon(id) {
  return apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE' });
}
