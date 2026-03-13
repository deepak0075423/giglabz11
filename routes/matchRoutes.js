const express = require('express');
const router = express.Router();
const { getMatches, getMatch, createMatch, updateMatchStatus, seedDemoData } = require('../controllers/matchController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getMatches);
router.get('/:id', protect, getMatch);
router.post('/', protect, createMatch);
router.patch('/:id/status', protect, updateMatchStatus);
router.post('/seed/demo', seedDemoData);

module.exports = router;
