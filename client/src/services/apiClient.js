import { ApiError } from '../utils/apiError.js';

export { ApiError };

// Mock mode is the default until the BACKEND PR is on main (see docs/decisions.md 2026-12-30).
// After that merge, set VITE_USE_MOCKS=false (F09 switch-over) and remove client/src/mocks.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS ? import.meta.env.VITE_USE_MOCKS === 'true' : true;

export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('INTERNAL_ERROR', 'Cannot reach the server. Is the backend running?', 0);
  }
  if (response.status === 204) return null;
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const err = (payload && payload.error) || {};
    throw new ApiError(
      err.code || 'INTERNAL_ERROR',
      err.message || `Request failed (${response.status})`,
      response.status,
      err.details,
    );
  }
  return payload;
}
