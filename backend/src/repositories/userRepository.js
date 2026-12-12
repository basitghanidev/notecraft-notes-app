const db = require('../config/database');

const USER_SELECT_FIELDS = 'id, name, email, avatar_color, created_at, updated_at';

/**
 * Finds a user by email including password_hash for authentication.
 * @param {string} email
 * @returns {Promise<Object|null>}
 */
async function findByEmail(email) {
  const [rows] = await db.query(
    'SELECT id, name, email, password_hash, avatar_color, created_at, updated_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

/**
 * Finds a user by primary key without exposing password_hash.
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function findById(id) {
  const [rows] = await db.query(
    `SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

/**
 * Inserts a new user record.
 * @param {{ id: string, name: string, email: string, passwordHash: string, avatarColor?: string }} user
 * @returns {Promise<Object>}
 */
async function create({ id, name, email, passwordHash, avatarColor = '#4f46e5' }) {
  await db.query(
    'INSERT INTO users (id, name, email, password_hash, avatar_color) VALUES (?, ?, ?, ?, ?)',
    [id, name, email, passwordHash, avatarColor]
  );
  return findById(id);
}

/**
 * Updates user display profile fields.
 * @param {string} id
 * @param {{ name?: string, avatarColor?: string }} updates
 * @returns {Promise<Object|null>}
 */
async function updateProfile(id, { name, avatarColor }) {
  const fields = [];
  const params = [];

  if (name !== undefined) {
    fields.push('name = ?');
    params.push(name);
  }
  if (avatarColor !== undefined) {
    fields.push('avatar_color = ?');
    params.push(avatarColor);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  params.push(id);
  await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

/**
 * Returns note summary statistics for a user profile view.
 * @param {string} userId
 * @returns {Promise<{ totalNotes: number, pinnedNotes: number, completedNotes: number }>}
 */
async function getUserStats(userId) {
  const [rows] = await db.query(
    `SELECT
      COUNT(*) AS totalNotes,
      COALESCE(SUM(CASE WHEN is_pinned = 1 THEN 1 ELSE 0 END), 0) AS pinnedNotes,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completedNotes
     FROM notes
     WHERE user_id = ?`,
    [userId]
  );

  const row = rows[0] || {};
  return {
    totalNotes: Number(row.totalNotes || 0),
    pinnedNotes: Number(row.pinnedNotes || 0),
    completedNotes: Number(row.completedNotes || 0),
  };
}

module.exports = {
  findByEmail,
  findById,
  create,
  updateProfile,
  getUserStats,
};
