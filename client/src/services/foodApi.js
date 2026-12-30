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
