const express = require('express');
const router = express.Router();
const caseActivityController = require('../controllers/caseActivity.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(protect);

/**
 * @route GET /api/case-activities/case/:caseId
 * @desc Get activities for a specific case
 * @access Private
 */
router.get('/case/:caseId', caseActivityController.getActivitiesByCase);

/**
 * @route GET /api/case-activities/case/:caseId/stats
 * @desc Get activity statistics for a specific case
 * @access Private
 */
router.get('/case/:caseId/stats', caseActivityController.getCaseActivityStats);

/**
 * @route GET /api/case-activities/types
 * @desc Get available activity types and descriptions
 * @access Private
 */
router.get('/types', caseActivityController.getActivityTypes);

module.exports = router;
