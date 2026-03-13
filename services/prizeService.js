const Contest = require('../models/Contest');
const UserTeam = require('../models/UserTeam');
const { creditCoins } = require('./coinService');

const distributePrizes = async (contestId) => {
  const contest = await Contest.findById(contestId);
  if (!contest) throw new Error('Contest not found');

  const teams = await UserTeam.find({ contestId, status: 'completed' })
    .sort({ totalPoints: -1 });

  if (teams.length === 0) return;

  // Handle minimum participants not met - refund all
  if (teams.length < 2) {
    for (const team of teams) {
      await creditCoins(
        team.userId,
        contest.entryFee,
        'refund',
        contestId,
        `Refund: Contest ${contest.name} did not have enough participants`
      );
      await UserTeam.findByIdAndUpdate(team._id, { rank: 1 });
    }
    await Contest.findByIdAndUpdate(contestId, { status: 'completed' });
    return;
  }

  // Assign ranks (handle ties)
  let currentRank = 1;
  for (let i = 0; i < teams.length; i++) {
    if (i > 0 && teams[i].totalPoints === teams[i - 1].totalPoints) {
      teams[i].rank = teams[i - 1].rank;
    } else {
      teams[i].rank = currentRank;
    }
    currentRank++;
    await UserTeam.findByIdAndUpdate(teams[i]._id, { rank: teams[i].rank });
  }

  // Distribute prizes
  for (const team of teams) {
    const rank = team.rank;
    let prizeAmount = 0;

    // Find matching prize bracket
    for (const bracket of contest.prizeBreakdown) {
      if (rank >= bracket.rankFrom && rank <= bracket.rankTo) {
        const rankCount = bracket.rankTo - bracket.rankFrom + 1;

        // Find tied teams in same bracket
        const tiedTeams = teams.filter(t => t.rank === rank);
        if (tiedTeams.length > 1) {
          // Sum prizes for tied ranks and split
          let totalTiedPrize = 0;
          for (let r = rank; r < rank + tiedTeams.length; r++) {
            for (const b of contest.prizeBreakdown) {
              if (r >= b.rankFrom && r <= b.rankTo) {
                totalTiedPrize += b.prize / (b.rankTo - b.rankFrom + 1);
                break;
              }
            }
          }
          prizeAmount = Math.floor(totalTiedPrize / tiedTeams.length);
        } else {
          prizeAmount = Math.floor(bracket.prize / rankCount);
        }
        break;
      }
    }

    if (prizeAmount > 0) {
      await creditCoins(
        team.userId,
        prizeAmount,
        'prize_win',
        contestId,
        `Prize for rank ${rank} in contest: ${contest.name}`
      );
      await UserTeam.findByIdAndUpdate(team._id, { prizeWon: prizeAmount });
    }
  }

  await Contest.findByIdAndUpdate(contestId, { status: 'completed' });
};

module.exports = { distributePrizes };
