import { ApiError } from '../utils/apiError.js';

export { ApiError };

// Real API only (docs/api.md): the BACKEND PR is on main, so mock mode has
// been removed in the F09 switch-over. Requests go to /api (Vite proxies to
// the Express server in dev) with the httpOnly auth cookie attached.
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
