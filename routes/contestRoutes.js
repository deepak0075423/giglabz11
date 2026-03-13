const express = require('express');
const router = express.Router();
const { getContests, getContest, createContest, join } = require('../controllers/contestController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getContests);
router.get('/:id', protect, getContest);
router.post('/', protect, createContest);
router.post('/:id/join', protect, join);

module.exports = router;
