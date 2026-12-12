const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const logger = require('../config/logger');

let ioInstance = null;

/**
 * Attaches Socket.IO to the HTTP server with JWT authentication per socket.
 * @param {import('http').Server} httpServer
 * @returns {import('socket.io').Server}
 */
function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication token required for WebSocket connection'));
    }

    try {
      const decoded = jwt.verify(token, env.jwt.secret);
      socket.userId = decoded.sub;
      return next();
    } catch (err) {
      logger.warn({ err: err.message }, 'Socket.IO JWT handshake failed');
      return next(new Error('Invalid authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const room = `user:${socket.userId}`;
    socket.join(room);
    logger.info({ userId: socket.userId, socketId: socket.id }, 'Socket.IO client connected');

    socket.on('disconnect', (reason) => {
      logger.debug({ userId: socket.userId, socketId: socket.id, reason }, 'Socket.IO client disconnected');
    });
  });

  return ioInstance;
}

/**
 * Emits a real-time event to all active connections for a given user.
 * Safe no-op when Socket.IO is not initialized (e.g., in unit tests).
 * @param {string} userId
 * @param {string} event
 * @param {any} payload
 */
function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

/**
 * Returns the active Socket.IO instance if initialized.
 */
function getIO() {
  return ioInstance;
}

module.exports = {
  initSocketServer,
  emitToUser,
  getIO,
};
