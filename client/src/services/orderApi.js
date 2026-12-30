import { apiRequest, USE_MOCKS } from './apiClient.js';
import * as mockApi from '../mocks/mockApi.js';

function qs(params = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') clean[k] = String(v);
  }
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
}

export function quote(body) {
  return USE_MOCKS ? mockApi.quoteOrder(body) : apiRequest('/api/orders/quote', { method: 'POST', body });
}

export function place(body) {
  return USE_MOCKS ? mockApi.placeOrder(body) : apiRequest('/api/orders', { method: 'POST', body });
}

export function listMine(params = {}) {
  return USE_MOCKS ? mockApi.listMyOrders(params) : apiRequest(`/api/orders/my${qs(params)}`);
}

export function get(id) {
  return USE_MOCKS ? mockApi.getOrder(id) : apiRequest(`/api/orders/${id}`);
}

export function adminList(params = {}) {
  return USE_MOCKS ? mockApi.listAdminOrders(params) : apiRequest(`/api/admin/orders${qs(params)}`);
}

export function listForRestaurant(restaurantId, params = {}) {
  return USE_MOCKS ? mockApi.listRestaurantOrders(restaurantId, params) : apiRequest(`/api/orders/restaurant/${restaurantId}${qs(params)}`);
}

export function updateStatus(id, body) {
  return USE_MOCKS
    ? mockApi.updateOrderStatus(id, body)
    : apiRequest(`/api/orders/${id}/status`, { method: 'PATCH', body });
}
