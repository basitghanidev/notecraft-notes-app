const jwt = require('jsonwebtoken');
const env = require('../config/env');
const logger = require('../config/logger');
const { UnauthorizedError } = require('../errors/AppError');

/**
 * Verifies the Authorization Bearer JWT and populates req.user.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn({ path: req.originalUrl }, 'Missing or malformed Authorization header');
    return next(new UnauthorizedError('Access token is required'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new UnauthorizedError('Access token is required'));
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
    };
    return next();
  } catch (err) {
    logger.warn({ err: err.message, path: req.originalUrl }, 'JWT verification failed');
    return next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

module.exports = { authenticate };
