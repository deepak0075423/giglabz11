const express = require('express');
const router = express.Router();
const { getContestLeaderboard, getGlobalLeaderboard } = require('../controllers/leaderboardController');
const { protect } = require('../middleware/auth');

router.get('/global', protect, getGlobalLeaderboard);
router.get('/:contestId', protect, getContestLeaderboard);

module.exports = router;
