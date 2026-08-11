const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const candidateController = require('../controllers/candidateController');

const router = express.Router();

router.use(protect);
router.use(authorize('recruiter'));

router.get('/', candidateController.getCandidates);

module.exports = router;
