const express = require('express');
const router = express.Router();
const { getMyTeams, getTeam } = require('../controllers/teamController');
const { protect } = require('../middleware/auth');

router.get('/my', protect, getMyTeams);
router.get('/:id', protect, getTeam);

module.exports = router;
