import { ApiError } from './apiClient.js';

// Multipart upload cannot go through the JSON apiClient, so this posts
// FormData directly while reusing the same ApiError mapping.
export async function uploadImage(file) {
  const form = new FormData();
  form.append('image', file);

  let response;
  try {
    response = await fetch('/api/uploads/images', {
      method: 'POST',
      credentials: 'include',
      body: form,
    });
  } catch {
    throw new ApiError('INTERNAL_ERROR', 'Cannot reach the server. Is the backend running?', 0);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const err = (payload && payload.error) || {};
    throw new ApiError(err.code || 'INTERNAL_ERROR', err.message || `Request failed (${response.status})`, response.status, err.details);
  }
  return payload;
}

export async function fetchImageFromUrl(url) {
  let response;
  try {
    response = await fetch('/api/uploads/images/fetch', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new ApiError('INTERNAL_ERROR', 'Cannot reach the server. Is the backend running?', 0);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const err = (payload && payload.error) || {};
    throw new ApiError(err.code || 'INTERNAL_ERROR', err.message || `Request failed (${response.status})`, response.status, err.details);
  }
  return payload;
}
