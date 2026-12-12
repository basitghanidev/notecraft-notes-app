const express = require('express');
const noteController = require('../controllers/noteController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/export', noteController.exportNotes);
router.post('/import', noteController.importNotes);

router.route('/').get(noteController.listNotes).post(noteController.createNote);

router
  .route('/:id')
  .get(noteController.getNote)
  .put(noteController.updateNote)
  .patch(noteController.updateNote)
  .delete(noteController.deleteNote);

module.exports = router;
