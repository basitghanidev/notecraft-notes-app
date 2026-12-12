const db = require('../config/database');

const ALLOWED_SORT_COLUMNS = {
  updated_at: 'updated_at',
  created_at: 'created_at',
  title: 'title',
};

/**
 * Normalizes a raw MySQL note row into the API response shape.
 * @param {Object|null} row
 * @returns {Object|null}
 */
function mapNoteRow(row) {
  if (!row) return null;

  let tags = [];
  if (Array.isArray(row.tags)) {
    tags = row.tags;
  } else if (typeof row.tags === 'string' && row.tags.trim()) {
    try {
      const parsed = JSON.parse(row.tags);
      tags = Array.isArray(parsed) ? parsed : [];
    } catch {
      tags = [];
    }
  }

  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    plainText: row.plain_text,
    category: row.category,
    tags,
    color: row.color,
    status: row.status,
    isPinned: Boolean(row.is_pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Retrieves notes belonging to a user with optional search, filter, and sort.
 * @param {string} userId
 * @param {Object} [filters={}]
 * @returns {Promise<Array<Object>>}
 */
async function findAllByUser(userId, filters = {}) {
  const conditions = ['user_id = ?'];
  const params = [userId];

  if (filters.search) {
    const term = `%${filters.search.trim()}%`;
    conditions.push('(title LIKE ? OR plain_text LIKE ? OR category LIKE ?)');
    params.push(term, term, term);
  }

  if (filters.category && filters.category !== 'all') {
    conditions.push('category = ?');
    params.push(filters.category);
  }

  if (filters.status && filters.status !== 'all') {
    conditions.push('status = ?');
    params.push(filters.status);
  }

  if (filters.pinned === 'true' || filters.pinned === true) {
    conditions.push('is_pinned = 1');
  }

  if (filters.tag) {
    conditions.push('JSON_CONTAINS(tags, ?)');
    params.push(JSON.stringify(filters.tag));
  }

  const sortColumn = ALLOWED_SORT_COLUMNS[filters.sortBy] || 'updated_at';
  const sortOrder = String(filters.sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const sql = `
    SELECT id, user_id, title, content, plain_text, category, tags, color, status, is_pinned, created_at, updated_at
    FROM notes
    WHERE ${conditions.join(' AND ')}
    ORDER BY is_pinned DESC, ${sortColumn} ${sortOrder}
  `;

  const [rows] = await db.query(sql, params);
  return rows.map(mapNoteRow);
}

/**
 * Finds a single note scoped to its owning user.
 * @param {string} id
 * @param {string} userId
 * @returns {Promise<Object|null>}
 */
async function findByIdAndUser(id, userId) {
  const [rows] = await db.query(
    `SELECT id, user_id, title, content, plain_text, category, tags, color, status, is_pinned, created_at, updated_at
     FROM notes
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [id, userId]
  );
  return mapNoteRow(rows[0] || null);
}

/**
 * Creates a new note record.
 * @param {Object} note
 * @returns {Promise<Object>}
 */
async function create({
  id,
  userId,
  title,
  content,
  plainText,
  category = 'General',
  tags = [],
  color = '#ffffff',
  status = 'active',
  isPinned = false,
}) {
  await db.query(
    `INSERT INTO notes (id, user_id, title, content, plain_text, category, tags, color, status, is_pinned)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      title,
      content,
      plainText,
      category,
      JSON.stringify(tags),
      color,
      status,
      isPinned ? 1 : 0,
    ]
  );

  return findByIdAndUser(id, userId);
}

/**
 * Updates fields on an existing user-owned note.
 * @param {string} id
 * @param {string} userId
 * @param {Object} updates
 * @returns {Promise<Object|null>}
 */
async function update(id, userId, updates) {
  const fieldMap = {
    title: 'title = ?',
    content: 'content = ?',
    plainText: 'plain_text = ?',
    category: 'category = ?',
    color: 'color = ?',
    status: 'status = ?',
  };

  const assignments = [];
  const params = [];

  for (const [key, clause] of Object.entries(fieldMap)) {
    if (updates[key] !== undefined) {
      assignments.push(clause);
      params.push(updates[key]);
    }
  }

  if (updates.tags !== undefined) {
    assignments.push('tags = ?');
    params.push(JSON.stringify(updates.tags));
  }

  if (updates.isPinned !== undefined) {
    assignments.push('is_pinned = ?');
    params.push(updates.isPinned ? 1 : 0);
  }

  if (assignments.length === 0) {
    return findByIdAndUser(id, userId);
  }

  params.push(id, userId);
  const [result] = await db.query(
    `UPDATE notes SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`,
    params
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return findByIdAndUser(id, userId);
}

/**
 * Deletes a user-owned note.
 * @param {string} id
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
async function remove(id, userId) {
  const [result] = await db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, userId]);
  return result.affectedRows > 0;
}

module.exports = {
  mapNoteRow,
  findAllByUser,
  findByIdAndUser,
  create,
  update,
  remove,
};
