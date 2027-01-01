class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function sendError(res, status, code, message, details = []) {
  return res.status(status).json({ error: { code, message, details } });
}

function notFound(req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`);
}

// Express error middleware: clients only ever see the standard error shape.
// Stack traces are logged on the server only; unknown errors get a generic 500.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return sendError(res, err.status, err.code, err.message, err.details);
  }
  if (err && err.name === 'MulterError') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid file upload.');
  }
  if (err && err.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
  }
  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Malformed JSON in request body.');
  }
  if (err && err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed.', details);
  }
  if (err && err.name === 'CastError') {
    return sendError(res, 400, 'VALIDATION_ERROR', `Invalid value for ${err.path || 'identifier'}.`);
  }
  if (err && err.code === 11000) {
    return sendError(res, 409, 'DUPLICATE_KEY', 'A resource with the same unique value already exists.');
  }
  console.error(err && err.stack ? err.stack : err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error.');
}

module.exports = { ApiError, sendError, notFound, errorHandler };
