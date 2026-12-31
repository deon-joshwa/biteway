export class ApiError extends Error {
  constructor(code, message, status = 500, details) {
    super(message || code || 'Request failed');
    this.name = 'ApiError';
    this.code = code || 'INTERNAL_ERROR';
    this.status = status;
    this.details = details;
  }
}

export function toApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (error instanceof ApiError) return error;
  return new ApiError('INTERNAL_ERROR', fallbackMessage, 500);
}

// Display text that surfaces server `details` strings when present (for
// example the real API's 400 VALIDATION_ERROR for a 6th saved address, whose
// message alone is a generic "Validation failed.").
export function apiErrorText(error, fallbackMessage) {
  const apiErr = toApiError(error, fallbackMessage);
  if (Array.isArray(apiErr.details) && apiErr.details.every((d) => typeof d === 'string') && apiErr.details.length) {
    return apiErr.details.join(' ');
  }
  return apiErr.message;
}
