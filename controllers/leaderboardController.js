const UserTeam = require('../models/UserTeam');
const User = require('../models/User');

const getContestLeaderboard = async (req, res) => {
  try {
    const teams = await UserTeam.find({ contestId: req.params.contestId })
      .populate('userId', 'username avatar')
      .populate('captain', 'name team role')
      .populate('viceCaptain', 'name team role')
      .sort({ totalPoints: -1, createdAt: 1 });

    const leaderboard = teams.map((team, index) => ({
      rank: team.rank || index + 1,
      username: team.userId?.username || 'Unknown',
      teamName: team.teamName,
      totalPoints: team.totalPoints,
      captain: team.captain?.name || '',
      viceCaptain: team.viceCaptain?.name || '',
      prizeWon: team.prizeWon,
      status: team.status,
      isCurrentUser: team.userId?._id?.toString() === req.user._id.toString()
    }));

    res.json({ success: true, leaderboard });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getGlobalLeaderboard = async (req, res) => {
  try {
    const users = await User.find()
      .select('username totalWinnings contestsJoined contestsWon')
      .sort({ totalWinnings: -1 })
      .limit(50);

    res.json({ success: true, leaderboard: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getContestLeaderboard, getGlobalLeaderboard };
