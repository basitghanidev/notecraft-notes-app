const noteService = require('../services/noteService');

function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || null;
}

async function listNotes(req, res, next) {
  try {
    const notes = await noteService.listNotes(req.user.id, req.query || {});
    res.status(200).json({
      success: true,
      count: notes.length,
      data: notes,
    });
  } catch (err) {
    next(err);
  }
}

async function getNote(req, res, next) {
  try {
    const note = await noteService.getNoteById(req.user.id, req.params.id);
    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (err) {
    next(err);
  }
}

async function createNote(req, res, next) {
  try {
    const note = await noteService.createNote(req.user.id, req.body || {}, getClientIp(req));
    res.status(201).json({
      success: true,
      message: 'Note created successfully',
      data: note,
    });
  } catch (err) {
    next(err);
  }
}

async function updateNote(req, res, next) {
  try {
    const note = await noteService.updateNote(
      req.user.id,
      req.params.id,
      req.body || {},
      getClientIp(req)
    );
    res.status(200).json({
      success: true,
      message: 'Note updated successfully',
      data: note,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteNote(req, res, next) {
  try {
    await noteService.deleteNote(req.user.id, req.params.id, getClientIp(req));
    res.status(200).json({
      success: true,
      message: 'Note deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

async function exportNotes(req, res, next) {
  try {
    const format = (req.query.format || 'json').toLowerCase();
    const exported = await noteService.exportNotes(req.user.id, format);
    res.setHeader('Content-Type', exported.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.status(200).send(exported.payload);
  } catch (err) {
    next(err);
  }
}

async function importNotes(req, res, next) {
  try {
    const created = await noteService.importNotes(req.user.id, req.body, getClientIp(req));
    res.status(201).json({
      success: true,
      message: `Imported ${created.length} note(s) successfully`,
      count: created.length,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotes,
  getNote,
  createNote,
  updateNote,
  deleteNote,
  exportNotes,
  importNotes,
};
