const db = require('../config/database');
const logger = require('../config/logger');

/**
 * Persists an audit entry in activity_logs without blocking the main workflow on failure.
 * @param {Object} entry
 * @returns {Promise<void>}
 */
async function record({ userId = null, action, entityType, entityId = null, metadata = null, ipAddress = null }) {
  try {
    await db.query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, metadata, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, entityType, entityId, metadata ? JSON.stringify(metadata) : null, ipAddress]
    );
  } catch (err) {
    logger.warn({ err, action, entityType, entityId }, 'Failed to record activity log entry');
  }
}

/**
 * Fetches recent activity logs for a user.
 * @param {string} userId
 * @param {number} [limit=20]
 * @returns {Promise<Array<Object>>}
 */
async function findRecentByUser(userId, limit = 20) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const [rows] = await db.query(
    `SELECT id, user_id, action, entity_type, entity_id, metadata, ip_address, created_at
     FROM activity_logs
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [userId, safeLimit]
  );
  return rows;
}

module.exports = {
  record,
  findRecentByUser,
};
