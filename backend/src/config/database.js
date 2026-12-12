const mysql = require('mysql2/promise');
const env = require('./env');
const logger = require('./logger');

let pool = null;

/**
 * Returns the singleton MySQL connection pool, creating it on first access.
 * @returns {import('mysql2/promise').Pool}
 */
function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: env.db.connectionLimit,
      queueLimit: 0,
      namedPlaceholders: false,
      timezone: 'Z',
    });

    logger.info(
      { host: env.db.host, port: env.db.port, database: env.db.database },
      'MySQL connection pool initialized'
    );
  }
  return pool;
}

/**
 * Executes a parameterized SQL query and logs timing/errors with Pino.
 * @param {string} sql
 * @param {Array} [params=[]]
 * @returns {Promise<[any, any]>}
 */
async function query(sql, params = []) {
  const start = Date.now();
  try {
    const result = await getPool().execute(sql, params);
    const durationMs = Date.now() - start;
    logger.debug({ durationMs }, 'Executed MySQL query');
    return result;
  } catch (err) {
    logger.error({ err, durationMs: Date.now() - start }, 'MySQL query failed');
    throw err;
  }
}

/**
 * Verifies database connectivity.
 * @returns {Promise<boolean>}
 */
async function checkConnection() {
  await query('SELECT 1 AS ok');
  return true;
}

/**
 * Closes the active pool cleanly during shutdown.
 * @returns {Promise<void>}
 */
async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info('MySQL connection pool closed');
  }
}

module.exports = {
  getPool,
  query,
  checkConnection,
  closePool,
};
