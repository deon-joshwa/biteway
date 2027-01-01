import { apiRequest } from './apiClient.js';

export function register(body) {
  return apiRequest('/api/auth/register', { method: 'POST', body });
}
export function login(body) {
  return apiRequest('/api/auth/login', { method: 'POST', body });
}
export function logout() {
  return apiRequest('/api/auth/logout', { method: 'POST' });
}
export function me() {
  return apiRequest('/api/auth/me');
}
export function updateMe(body) {
  return apiRequest('/api/auth/me', { method: 'PATCH', body });
}
// REQ-002 (docs/requests.md): backend endpoint pending; page always shows a generic response.
export function forgotPassword(body) {
  return apiRequest('/api/auth/forgot-password', { method: 'POST', body });
}
export function changePassword(body) {
  return apiRequest('/api/auth/change-password', { method: 'POST', body });
}
export function addAddress(body) {
  return apiRequest('/api/auth/me/addresses', { method: 'POST', body });
}
export function deleteAddress(addressId) {
  return apiRequest(`/api/auth/me/addresses/${addressId}`, { method: 'DELETE' });
}
