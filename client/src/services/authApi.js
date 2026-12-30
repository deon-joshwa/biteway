import { apiRequest, USE_MOCKS } from './apiClient.js';
import * as mockApi from '../mocks/mockApi.js';

export function register(body) {
  return USE_MOCKS ? mockApi.register(body) : apiRequest('/api/auth/register', { method: 'POST', body });
}
export function login(body) {
  return USE_MOCKS ? mockApi.login(body) : apiRequest('/api/auth/login', { method: 'POST', body });
}
export function logout() {
  return USE_MOCKS ? mockApi.logout() : apiRequest('/api/auth/logout', { method: 'POST' });
}
export function me() {
  return USE_MOCKS ? mockApi.me() : apiRequest('/api/auth/me');
}
export function updateMe(body) {
  return USE_MOCKS ? mockApi.updateMe(body) : apiRequest('/api/auth/me', { method: 'PATCH', body });
}
export function addAddress(body) {
  return USE_MOCKS ? mockApi.addAddress(body) : apiRequest('/api/auth/me/addresses', { method: 'POST', body });
}
export function deleteAddress(addressId) {
  return USE_MOCKS
    ? mockApi.deleteAddress(addressId)
    : apiRequest(`/api/auth/me/addresses/${addressId}`, { method: 'DELETE' });
}
