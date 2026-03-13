const Contest = require('../models/Contest');
const { joinContest } = require('../services/coinService');
const User = require('../models/User');

const getContests = async (req, res) => {
  try {
    const { matchId, status } = req.query;
    const filter = {};
    if (matchId) filter.matchId = matchId;
    if (status) filter.status = status;

    const contests = await Contest.find(filter).populate('matchId', 'title sport scheduledAt teamA teamB teamAShort teamBShort status');
    res.json({ success: true, contests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getContest = async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id).populate('matchId');
    if (!contest) return res.status(404).json({ success: false, message: 'Contest not found' });
    res.json({ success: true, contest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createContest = async (req, res) => {
  try {
    const contest = await Contest.create(req.body);
    res.status(201).json({ success: true, contest });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const join = async (req, res) => {
  try {
    const { playerIds, captainId, viceCaptainId, teamName } = req.body;

    if (!playerIds || !captainId || !viceCaptainId) {
      return res.status(400).json({ success: false, message: 'playerIds, captainId, and viceCaptainId are required' });
    }

    const result = await joinContest(req.user._id, req.params.id, { playerIds, captainId, viceCaptainId, teamName });

    const updatedUser = await User.findById(req.user._id);

    res.status(201).json({
      success: true,
      message: 'Successfully joined contest!',
      team: result.team,
      newCoinBalance: updatedUser.coinBalance
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = { getContests, getContest, createContest, join };
