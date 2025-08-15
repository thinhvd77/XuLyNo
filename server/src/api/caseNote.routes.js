const express = require('express');
const router = express.Router();
const caseNoteController = require('../controllers/caseNote.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(protect);

/**
 * @route POST /api/case-notes
 * @desc Create a new case note
 * @access Private
 */
router.post('/', caseNoteController.createNote);

/**
 * @route GET /api/case-notes/case/:caseId
 * @desc Get all notes for a specific case
 * @access Private
 */
router.get('/case/:caseId', caseNoteController.getNotesByCase);

/**
 * @route GET /api/case-notes/:noteId
 * @desc Get a specific note by ID
 * @access Private
 */
router.get('/:noteId', caseNoteController.getNoteById);

/**
 * @route PUT /api/case-notes/:noteId
 * @desc Update a case note
 * @access Private
 */
router.put('/:noteId', caseNoteController.updateNote);

/**
 * @route DELETE /api/case-notes/:noteId
 * @desc Delete a case note
 * @access Private
 */
router.delete('/:noteId', caseNoteController.deleteNote);

module.exports = router;
