const env = require('../config/env');
const logger = require('../config/logger');
const { AppError, NotFoundError } = require('../errors/AppError');

/**
 * Catch-all middleware for unmatched API routes.
 */
function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

/**
 * Global exception handling middleware. Logs structured errors via Pino
 * and sends sanitized, predictable JSON error responses.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isOperational = err instanceof AppError || err.isOperational;

  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred';
  const details = err.details || null;

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON payload in request body';
  } else if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with these unique values already exists';
  } else if (!isOperational && statusCode >= 500) {
    message = env.nodeEnv === 'production' ? 'Internal server error' : message;
  }

  const logPayload = {
    err,
    statusCode,
    code,
    method: req.method,
    url: req.originalUrl,
    requestId: req.id,
    userId: req.user?.id || null,
  };

  if (statusCode >= 500) {
    logger.error(logPayload, 'Unhandled server exception');
  } else {
    logger.warn(logPayload, 'Handled client/operational error');
  }

  const body = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      ...(env.nodeEnv !== 'production' && statusCode >= 500 ? { stack: err.stack } : {}),
    },
  };

  res.status(statusCode).json(body);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
