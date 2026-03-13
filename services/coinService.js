const mongoose = require('mongoose');
const User = require('../models/User');
const Contest = require('../models/Contest');
const UserTeam = require('../models/UserTeam');
const CoinTransaction = require('../models/CoinTransaction');
const Player = require('../models/Player');

// Validate team composition rules
const validateTeam = (players, captain, viceCaptain, contest, sport) => {
  if (players.length !== contest.teamSize) {
    return `Team must have exactly ${contest.teamSize} players`;
  }

  const playerIds = players.map(p => p._id.toString());

  if (!playerIds.includes(captain.toString())) {
    return 'Captain must be one of the selected players';
  }
  if (!playerIds.includes(viceCaptain.toString())) {
    return 'Vice captain must be one of the selected players';
  }
  if (captain.toString() === viceCaptain.toString()) {
    return 'Captain and vice captain must be different players';
  }

  const totalCredits = players.reduce((sum, p) => sum + p.creditValue, 0);
  if (totalCredits > contest.creditLimit) {
    return `Total credits (${totalCredits}) exceed limit of ${contest.creditLimit}`;
  }

  // Role composition check
  const roleCounts = {};
  const teamCounts = {};

  players.forEach(p => {
    roleCounts[p.role] = (roleCounts[p.role] || 0) + 1;
    teamCounts[p.team] = (teamCounts[p.team] || 0) + 1;
  });

  // Max 7 players from one team
  for (const team in teamCounts) {
    if (teamCounts[team] > 7) {
      return 'Maximum 7 players allowed from one team';
    }
  }

  if (sport === 'cricket') {
    if (!roleCounts['wicketkeeper'] || roleCounts['wicketkeeper'] < 1) {
      return 'At least 1 wicketkeeper required';
    }
    if (!roleCounts['batsman'] || roleCounts['batsman'] < 3) {
      return 'At least 3 batsmen required';
    }
    if (!roleCounts['bowler'] || roleCounts['bowler'] < 3) {
      return 'At least 3 bowlers required';
    }
    if (!roleCounts['allrounder'] || roleCounts['allrounder'] < 1) {
      return 'At least 1 all-rounder required';
    }
  }

  if (sport === 'football') {
    if (!roleCounts['goalkeeper'] || roleCounts['goalkeeper'] !== 1) {
      return 'Exactly 1 goalkeeper required';
    }
    if (!roleCounts['defender'] || roleCounts['defender'] < 3 || roleCounts['defender'] > 5) {
      return '3-5 defenders required';
    }
    if (!roleCounts['midfielder'] || roleCounts['midfielder'] < 3 || roleCounts['midfielder'] > 5) {
      return '3-5 midfielders required';
    }
    if (!roleCounts['forward'] || roleCounts['forward'] < 1 || roleCounts['forward'] > 3) {
      return '1-3 forwards required';
    }
  }

  return null;
};

// Join a contest atomically
const joinContest = async (userId, contestId, { playerIds, captainId, viceCaptainId, teamName }) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const contest = await Contest.findById(contestId).session(session);
    if (!contest) throw new Error('Contest not found');
    if (contest.status !== 'open') throw new Error('Contest is not open for joining');
    if (contest.currentTeams >= contest.maxTeams) throw new Error('Contest is full');

    // Check if user already joined this contest
    const existingTeam = await UserTeam.findOne({ userId, contestId }).session(session);
    if (existingTeam) throw new Error('You have already joined this contest');

    const user = await User.findById(userId).session(session);
    if (!user) throw new Error('User not found');
    if (user.coinBalance < contest.entryFee) {
      throw new Error(`Insufficient coins. You need ${contest.entryFee} coins but have ${user.coinBalance}`);
    }

    // Fetch players and validate
    const players = await Player.find({ _id: { $in: playerIds }, matchId: contest.matchId }).session(session);
    if (players.length !== playerIds.length) {
      throw new Error('Some players are invalid or not in this match');
    }

    const validationError = validateTeam(players, captainId, viceCaptainId, contest, contest.sport);
    if (validationError) throw new Error(validationError);

    const balanceBefore = user.coinBalance;
    const balanceAfter = balanceBefore - contest.entryFee;

    // Deduct coins
    await User.findByIdAndUpdate(userId, { $inc: { coinBalance: -contest.entryFee, contestsJoined: 1 } }, { session });

    // Increment contest team count
    await Contest.findByIdAndUpdate(contestId, { $inc: { currentTeams: 1 } }, { session });

    // Create team
    const userTeam = await UserTeam.create([{
      userId,
      matchId: contest.matchId,
      contestId,
      teamName: teamName || 'My Team',
      players: playerIds,
      captain: captainId,
      viceCaptain: viceCaptainId
    }], { session });

    // Log transaction
    await CoinTransaction.create([{
      userId,
      type: 'debit',
      amount: contest.entryFee,
      reason: 'contest_entry',
      referenceId: contestId,
      description: `Joined contest: ${contest.name}`,
      balanceBefore,
      balanceAfter
    }], { session });

    await session.commitTransaction();
    return { team: userTeam[0], newBalance: balanceAfter };

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// Credit coins to user (for prizes, refunds, bonuses)
const creditCoins = async (userId, amount, reason, referenceId, description) => {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const balanceBefore = user.coinBalance;
  const balanceAfter = balanceBefore + amount;

  await User.findByIdAndUpdate(userId, {
    $inc: { coinBalance: amount, totalWinnings: reason === 'prize_win' ? amount : 0, contestsWon: reason === 'prize_win' ? 1 : 0 }
  });

  await CoinTransaction.create({
    userId,
    type: 'credit',
    amount,
    reason,
    referenceId,
    description,
    balanceBefore,
    balanceAfter
  });

  return balanceAfter;
};

module.exports = { joinContest, creditCoins, validateTeam };
