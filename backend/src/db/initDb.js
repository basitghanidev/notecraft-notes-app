const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');
const logger = require('../config/logger');

/**
 * Executes sql/schema.sql against the configured MySQL server to ensure
 * the database and tables exist.
 */
async function initDb() {
  const schemaPath = path.resolve(__dirname, '../../sql/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    await connection.query(schemaSql);
    logger.info({ database: env.db.database }, 'MySQL schema initialized successfully');
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDb()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error({ err }, 'Failed to initialize MySQL schema');
      process.exit(1);
    });
}

module.exports = { initDb };
