const sanitizeHtml = require('sanitize-html');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const noteRepository = require('../repositories/noteRepository');
const activityRepository = require('../repositories/activityRepository');
const socketServer = require('../realtime/socketServer');
const { BadRequestError, NotFoundError } = require('../errors/AppError');

const ALLOWED_STATUSES = new Set(['active', 'completed', 'archived']);
const SANITIZE_OPTIONS = {
  allowedTags: [
    'p',
    'br',
    'b',
    'strong',
    'i',
    'em',
    'u',
    's',
    'strike',
    'h1',
    'h2',
    'h3',
    'ul',
    'ol',
    'li',
    'blockquote',
    'pre',
    'code',
    'a',
    'span',
    'div',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    span: ['style'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
};

/**
 * Strips HTML tags to produce searchable plain text.
 * @param {string} html
 * @returns {string}
 */
function extractPlainText(html) {
  return sanitizeHtml(html || '', { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes and deduplicates note tags.
 * @param {Array<string>|string} tags
 * @returns {Array<string>}
 */
function normalizeTags(tags) {
  if (!tags) return [];
  const rawList = Array.isArray(tags) ? tags : String(tags).split(',');
  const cleaned = rawList
    .map((tag) => String(tag).trim().toLowerCase())
    .filter((tag) => tag.length > 0 && tag.length <= 32);
  return [...new Set(cleaned)].slice(0, 10);
}

/**
 * Validates and sanitizes rich-text note HTML.
 * @param {string} content
 * @returns {{ html: string, plainText: string }}
 */
function prepareNoteContent(content) {
  const rawContent = typeof content === 'string' ? content : '';
  const html = sanitizeHtml(rawContent, SANITIZE_OPTIONS).trim();
  const plainText = extractPlainText(html);
  return { html, plainText };
}

/**
 * Lists notes for an authenticated user with optional filtering.
 */
async function listNotes(userId, filters = {}) {
  return noteRepository.findAllByUser(userId, filters);
}

/**
 * Fetches a single note belonging to the authenticated user.
 */
async function getNoteById(userId, noteId) {
  const note = await noteRepository.findByIdAndUser(noteId, userId);
  if (!note) {
    throw new NotFoundError('Note not found');
  }
  return note;
}

/**
 * Creates a new rich-text note.
 */
async function createNote(userId, payload, ipAddress = null) {
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  if (!title || title.length > 255) {
    throw new BadRequestError('Note title is required and must be under 255 characters');
  }

  const { html, plainText } = prepareNoteContent(payload.content || '');
  const category =
    typeof payload.category === 'string' && payload.category.trim()
      ? payload.category.trim().slice(0, 60)
      : 'General';
  const tags = normalizeTags(payload.tags);
  const color = /^#[0-9a-fA-F]{6}$/.test(String(payload.color || ''))
    ? payload.color
    : '#ffffff';
  const status = ALLOWED_STATUSES.has(payload.status) ? payload.status : 'active';
  const isPinned = Boolean(payload.isPinned);

  const note = await noteRepository.create({
    id: uuidv4(),
    userId,
    title,
    content: html || '<p></p>',
    plainText,
    category,
    tags,
    color,
    status,
    isPinned,
  });

  await activityRepository.record({
    userId,
    action: 'NOTE_CREATED',
    entityType: 'note',
    entityId: note.id,
    metadata: { title: note.title, category: note.category },
    ipAddress,
  });

  socketServer.emitToUser(userId, 'note:created', note);
  logger.info({ userId, noteId: note.id }, 'Note created');
  return note;
}

/**
 * Updates an existing note owned by the user.
 */
async function updateNote(userId, noteId, payload, ipAddress = null) {
  const existing = await noteRepository.findByIdAndUser(noteId, userId);
  if (!existing) {
    throw new NotFoundError('Note not found');
  }

  const updates = {};

  if (payload.title !== undefined) {
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!title || title.length > 255) {
      throw new BadRequestError('Note title cannot be empty or exceed 255 characters');
    }
    updates.title = title;
  }

  if (payload.content !== undefined) {
    const { html, plainText } = prepareNoteContent(payload.content);
    updates.content = html || '<p></p>';
    updates.plainText = plainText;
  }

  if (payload.category !== undefined) {
    const category = typeof payload.category === 'string' ? payload.category.trim() : '';
    updates.category = category ? category.slice(0, 60) : 'General';
  }

  if (payload.tags !== undefined) {
    updates.tags = normalizeTags(payload.tags);
  }

  if (payload.color !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(payload.color))) {
      throw new BadRequestError('Note color must be a valid 6-digit hex color');
    }
    updates.color = payload.color;
  }

  if (payload.status !== undefined) {
    if (!ALLOWED_STATUSES.has(payload.status)) {
      throw new BadRequestError('Invalid note status. Allowed: active, completed, archived');
    }
    updates.status = payload.status;
  }

  if (payload.isPinned !== undefined) {
    updates.isPinned = Boolean(payload.isPinned);
  }

  const updated = await noteRepository.update(noteId, userId, updates);
  if (!updated) {
    throw new NotFoundError('Note not found');
  }

  await activityRepository.record({
    userId,
    action: 'NOTE_UPDATED',
    entityType: 'note',
    entityId: noteId,
    metadata: { fields: Object.keys(updates) },
    ipAddress,
  });

  socketServer.emitToUser(userId, 'note:updated', updated);
  logger.info({ userId, noteId }, 'Note updated');
  return updated;
}

/**
 * Deletes a user-owned note.
 */
async function deleteNote(userId, noteId, ipAddress = null) {
  const deleted = await noteRepository.remove(noteId, userId);
  if (!deleted) {
    throw new NotFoundError('Note not found');
  }

  await activityRepository.record({
    userId,
    action: 'NOTE_DELETED',
    entityType: 'note',
    entityId: noteId,
    ipAddress,
  });

  socketServer.emitToUser(userId, 'note:deleted', { id: noteId });
  logger.info({ userId, noteId }, 'Note deleted');
}

/**
 * Exports all user notes in JSON or Markdown format.
 */
async function exportNotes(userId, format = 'json') {
  const notes = await noteRepository.findAllByUser(userId);
  if (format === 'markdown' || format === 'md') {
    const markdown = notes
      .map((note) => {
        const tagLine = note.tags.length ? `Tags: ${note.tags.join(', ')}\n` : '';
        return `# ${note.title}\n\nCategory: ${note.category} | Status: ${note.status}\n${tagLine}\n${note.plainText}\n\n---\n`;
      })
      .join('\n');
    return {
      contentType: 'text/markdown; charset=utf-8',
      filename: 'notes-export.md',
      payload: markdown,
    };
  }

  return {
    contentType: 'application/json; charset=utf-8',
    filename: 'notes-export.json',
    payload: JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        count: notes.length,
        notes: notes.map((n) => ({
          title: n.title,
          content: n.content,
          category: n.category,
          tags: n.tags,
          color: n.color,
          status: n.status,
          isPinned: n.isPinned,
        })),
      },
      null,
      2
    ),
  };
}

/**
 * Imports a batch of notes from JSON payload.
 */
async function importNotes(userId, notesInput, ipAddress = null) {
  const items = Array.isArray(notesInput) ? notesInput : notesInput?.notes;
  if (!Array.isArray(items) || items.length === 0) {
    throw new BadRequestError('Provide a non-empty array of notes to import');
  }
  if (items.length > 100) {
    throw new BadRequestError('Cannot import more than 100 notes at once');
  }

  const createdNotes = [];
  for (const item of items) {
    if (!item || typeof item.title !== 'string' || !item.title.trim()) {
      throw new BadRequestError('Each imported note must have a valid title');
    }

    const { html, plainText } = prepareNoteContent(item.content || item.plainText || '');
    const created = await noteRepository.create({
      id: uuidv4(),
      userId,
      title: item.title.trim().slice(0, 255),
      content: html || '<p></p>',
      plainText,
      category: typeof item.category === 'string' && item.category.trim() ? item.category.trim().slice(0, 60) : 'Imported',
      tags: normalizeTags(item.tags),
      color: /^#[0-9a-fA-F]{6}$/.test(String(item.color || '')) ? item.color : '#ffffff',
      status: ALLOWED_STATUSES.has(item.status) ? item.status : 'active',
      isPinned: Boolean(item.isPinned),
    });
    createdNotes.push(created);
  }

  await activityRepository.record({
    userId,
    action: 'NOTES_IMPORTED',
    entityType: 'note',
    metadata: { count: createdNotes.length },
    ipAddress,
  });

  socketServer.emitToUser(userId, 'notes:imported', { count: createdNotes.length });
  logger.info({ userId, count: createdNotes.length }, 'Notes imported');
  return createdNotes;
}

module.exports = {
  extractPlainText,
  normalizeTags,
  prepareNoteContent,
  listNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  exportNotes,
  importNotes,
};
