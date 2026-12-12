const http = require('http');
const app = require('./app');
const env = require('./config/env');
const logger = require('./config/logger');
const db = require('./config/database');
const { initSocketServer } = require('./realtime/socketServer');

const server = http.createServer(app);
initSocketServer(server);

async function startServer() {
  try {
    await db.checkConnection();
    logger.info('Connected to MySQL database');
  } catch (err) {
    logger.warn(
      { err: err.message },
      'MySQL database is not reachable yet; server will start and retry queries on demand'
    );
  }

  server.listen(env.port, () => {
    logger.info({ port: env.port, env: env.nodeEnv }, 'Notes App backend server listening');
  });
}

async function shutdown(signal) {
  logger.info({ signal }, 'Graceful shutdown initiated');
  server.close(async () => {
    await db.closePool();
    logger.info('HTTP server closed');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled Promise Rejection');
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught Exception');
  process.exit(1);
});

startServer();
