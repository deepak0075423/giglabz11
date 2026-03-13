const UserTeam = require('../models/UserTeam');

const getMyTeams = async (req, res) => {
  try {
    const teams = await UserTeam.find({ userId: req.user._id })
      .populate('matchId', 'title sport scheduledAt teamA teamB teamAShort teamBShort status')
      .populate('contestId', 'name entryFee totalPrizePool status')
      .populate('players', 'name team role creditValue fantasyPoints')
      .populate('captain', 'name team role')
      .populate('viceCaptain', 'name team role')
      .sort({ createdAt: -1 });

    res.json({ success: true, teams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTeam = async (req, res) => {
  try {
    const team = await UserTeam.findById(req.params.id)
      .populate('matchId', 'title sport scheduledAt teamA teamB teamAShort teamBShort status result')
      .populate('contestId', 'name entryFee totalPrizePool prizeBreakdown status')
      .populate('players', 'name team role creditValue fantasyPoints stats')
      .populate('captain', 'name team role creditValue')
      .populate('viceCaptain', 'name team role creditValue');

    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (team.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getMyTeams, getTeam };
