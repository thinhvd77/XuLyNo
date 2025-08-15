const express = require('express');
const router = express.Router();
const caseTimelineController = require('../controllers/caseTimeline.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(protect);

/**
 * @route GET /api/case-timeline/:caseId
 * @desc Get unified timeline (notes + activities) for a specific case
 * @access Private
 */
router.get('/:caseId', caseTimelineController.getCaseTimeline);

module.exports = router;
