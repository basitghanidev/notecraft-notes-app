/**
 * Lightweight structured client logger mirroring Pino-style JSON event fields.
 */
const isTestEnv = () => globalThis.process?.env?.NODE_ENV === 'test';

const logger = {
  info(message, context = {}) {
    if (!isTestEnv()) {
      console.info(JSON.stringify({ level: 'info', msg: message, ...context, ts: new Date().toISOString() }));
    }
  },
  warn(message, context = {}) {
    if (!isTestEnv()) {
      console.warn(JSON.stringify({ level: 'warn', msg: message, ...context, ts: new Date().toISOString() }));
    }
  },
  error(message, context = {}) {
    if (!isTestEnv()) {
      console.error(JSON.stringify({ level: 'error', msg: message, ...context, ts: new Date().toISOString() }));
    }
  },
};

export default logger;
