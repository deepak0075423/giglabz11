const Player = require('../models/Player');
const UserTeam = require('../models/UserTeam');

const cricketPoints = (stats) => {
  let points = 0;

  // Batting
  if (stats.runs) {
    points += stats.runs;
    if (stats.fours) points += stats.fours;
    if (stats.sixes) points += stats.sixes * 2;
    if (stats.runs >= 100) points += 16;
    else if (stats.runs >= 50) points += 8;
    if (stats.runs === 0 && stats.battingDismissed) points -= 2;

    // Strike rate bonus (min 10 balls)
    if (stats.ballsFaced >= 10) {
      const sr = (stats.runs / stats.ballsFaced) * 100;
      if (sr > 170) points += 6;
      else if (sr >= 150) points += 4;
      else if (sr >= 130) points += 2;
    }
  }

  // Bowling
  if (stats.wickets) {
    points += stats.wickets * 25;
    if (stats.wickets >= 5) points += 16;
    else if (stats.wickets >= 4) points += 8;
  }
  if (stats.maidens) points += stats.maidens * 8;
  if (stats.dotBalls) points += stats.dotBalls;

  // Economy rate bonus (min 2 overs)
  if (stats.oversBowled >= 2) {
    const runs = stats.runsConceded || 0;
    const economy = runs / stats.oversBowled;
    if (economy < 5) points += 6;
    else if (economy < 6) points += 4;
    else if (economy < 7) points += 2;
  }

  // Fielding
  if (stats.catches) points += stats.catches * 8;
  if (stats.stumpings) points += stats.stumpings * 12;
  if (stats.directRunOuts) points += stats.directRunOuts * 12;
  if (stats.indirectRunOuts) points += stats.indirectRunOuts * 6;

  return points;
};

const footballPoints = (stats, role) => {
  let points = 0;

  // Goals
  if (stats.goals) {
    const goalPts = { forward: 12, midfielder: 10, defender: 8, goalkeeper: 6 };
    points += stats.goals * (goalPts[role] || 10);
  }

  // Assists
  if (stats.assists) points += stats.assists * 8;

  // Clean sheet (GK, DEF, MID)
  if (stats.cleanSheet) {
    if (role === 'goalkeeper' || role === 'defender') points += 10;
    else if (role === 'midfielder') points += 6;
  }

  // GK saves
  if (role === 'goalkeeper' && stats.saves) {
    points += stats.saves * 3;
    if (stats.saves >= 3) points += 5;
  }

  // Cards
  if (stats.yellowCards) points -= stats.yellowCards * 4;
  if (stats.redCard) points -= 8;

  // Own goals
  if (stats.ownGoals) points -= stats.ownGoals * 6;

  // Minutes played
  if (stats.minutesPlayed >= 90) points += 3;
  else if (stats.minutesPlayed >= 45) points += 2;

  return points;
};

const calculatePlayerPoints = (player) => {
  const stats = player.stats || {};
  if (player.sport === 'cricket') return cricketPoints(stats);
  if (player.sport === 'football') return footballPoints(stats, player.role);
  return 0;
};

// Calculate and save points for all teams in a match
const finalizeMatchPoints = async (matchId) => {
  const teams = await UserTeam.find({ matchId }).populate('players captain viceCaptain');

  for (const team of teams) {
    let totalPoints = 0;

    for (const player of team.players) {
      let pts = calculatePlayerPoints(player);

      const captainId = team.captain._id ? team.captain._id.toString() : team.captain.toString();
      const vcId = team.viceCaptain._id ? team.viceCaptain._id.toString() : team.viceCaptain.toString();
      const playerId = player._id.toString();

      if (playerId === captainId) pts = pts * 2;
      else if (playerId === vcId) pts = pts * 1.5;

      totalPoints += pts;
    }

    team.totalPoints = Math.round(totalPoints * 10) / 10;
    team.status = 'completed';
    await team.save();
  }

  return teams.length;
};

module.exports = { finalizeMatchPoints, calculatePlayerPoints };
