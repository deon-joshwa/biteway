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
