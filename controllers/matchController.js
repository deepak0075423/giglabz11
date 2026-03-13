const Match = require('../models/Match');
const Player = require('../models/Player');
const Contest = require('../models/Contest');
const { finalizeMatchPoints } = require('../services/pointsService');
const { distributePrizes } = require('../services/prizeService');

const getMatches = async (req, res) => {
  try {
    const { sport, status } = req.query;
    const filter = {};
    if (sport) filter.sport = sport;
    if (status) filter.status = status;

    const matches = await Match.find(filter).sort({ scheduledAt: 1 });
    res.json({ success: true, matches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMatch = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found' });

    const players = await Player.find({ matchId: match._id, isActive: true });
    const contests = await Contest.find({ matchId: match._id, status: { $in: ['open', 'live'] } });

    res.json({ success: true, match, players, contests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createMatch = async (req, res) => {
  try {
    const match = await Match.create(req.body);
    res.status(201).json({ success: true, match });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateMatchStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const match = await Match.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!match) return res.status(404).json({ success: false, message: 'Match not found' });

    // Trigger points calculation and prize distribution on match completion
    if (status === 'completed') {
      await finalizeMatchPoints(match._id);

      const contests = await Contest.find({ matchId: match._id, status: { $in: ['open', 'live'] } });
      for (const contest of contests) {
        await distributePrizes(contest._id);
      }
    }

    res.json({ success: true, match, message: status === 'completed' ? 'Match completed, prizes distributed!' : 'Status updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Seed demo data
const seedDemoData = async (req, res) => {
  try {
    const existingMatches = await Match.countDocuments();
    if (existingMatches > 0) {
      return res.json({ success: true, message: 'Demo data already exists' });
    }

    // Create cricket match
    const cricketMatch = await Match.create({
      title: 'IND vs AUS - 3rd ODI',
      sport: 'cricket',
      teamA: 'India',
      teamB: 'Australia',
      teamAShort: 'IND',
      teamBShort: 'AUS',
      scheduledAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      venue: 'Wankhede Stadium, Mumbai',
      status: 'upcoming'
    });

    // Create football match
    const footballMatch = await Match.create({
      title: 'MCI vs LIV - Premier League',
      sport: 'football',
      teamA: 'Manchester City',
      teamB: 'Liverpool',
      teamAShort: 'MCI',
      teamBShort: 'LIV',
      scheduledAt: new Date(Date.now() + 5 * 60 * 60 * 1000),
      venue: 'Etihad Stadium, Manchester',
      status: 'upcoming'
    });

    // Cricket players - India
    const cricketPlayers = [
      { name: 'Rohit Sharma', team: 'India', role: 'batsman', creditValue: 10.5 },
      { name: 'Shubman Gill', team: 'India', role: 'batsman', creditValue: 9.5 },
      { name: 'Virat Kohli', team: 'India', role: 'batsman', creditValue: 11 },
      { name: 'KL Rahul', team: 'India', role: 'wicketkeeper', creditValue: 9 },
      { name: 'Hardik Pandya', team: 'India', role: 'allrounder', creditValue: 9.5 },
      { name: 'Ravindra Jadeja', team: 'India', role: 'allrounder', creditValue: 9 },
      { name: 'Mohammed Shami', team: 'India', role: 'bowler', creditValue: 9 },
      { name: 'Jasprit Bumrah', team: 'India', role: 'bowler', creditValue: 10 },
      { name: 'Kuldeep Yadav', team: 'India', role: 'bowler', creditValue: 8.5 },
      { name: 'Shreyas Iyer', team: 'India', role: 'batsman', creditValue: 8.5 },
      { name: 'Axar Patel', team: 'India', role: 'allrounder', creditValue: 8 },
      // Australia
      { name: 'David Warner', team: 'Australia', role: 'batsman', creditValue: 10 },
      { name: 'Mitchell Marsh', team: 'Australia', role: 'allrounder', creditValue: 9 },
      { name: 'Steve Smith', team: 'Australia', role: 'batsman', creditValue: 10.5 },
      { name: 'Glenn Maxwell', team: 'Australia', role: 'allrounder', creditValue: 9.5 },
      { name: 'Pat Cummins', team: 'Australia', role: 'bowler', creditValue: 10 },
      { name: 'Mitchell Starc', team: 'Australia', role: 'bowler', creditValue: 9.5 },
      { name: 'Josh Hazlewood', team: 'Australia', role: 'bowler', creditValue: 8.5 },
      { name: 'Alex Carey', team: 'Australia', role: 'wicketkeeper', creditValue: 8.5 },
      { name: 'Travis Head', team: 'Australia', role: 'batsman', creditValue: 9 },
      { name: 'Cameron Green', team: 'Australia', role: 'allrounder', creditValue: 8.5 },
      { name: 'Adam Zampa', team: 'Australia', role: 'bowler', creditValue: 8 }
    ];

    for (const p of cricketPlayers) {
      await Player.create({ ...p, sport: 'cricket', matchId: cricketMatch._id });
    }

    // Football players
    const footballPlayers = [
      { name: 'Ederson', team: 'Manchester City', role: 'goalkeeper', creditValue: 9 },
      { name: 'Kyle Walker', team: 'Manchester City', role: 'defender', creditValue: 8.5 },
      { name: 'Ruben Dias', team: 'Manchester City', role: 'defender', creditValue: 9 },
      { name: 'Manuel Akanji', team: 'Manchester City', role: 'defender', creditValue: 8 },
      { name: 'Josko Gvardiol', team: 'Manchester City', role: 'defender', creditValue: 8.5 },
      { name: 'Kevin De Bruyne', team: 'Manchester City', role: 'midfielder', creditValue: 11 },
      { name: 'Rodri', team: 'Manchester City', role: 'midfielder', creditValue: 9.5 },
      { name: 'Bernardo Silva', team: 'Manchester City', role: 'midfielder', creditValue: 9 },
      { name: 'Phil Foden', team: 'Manchester City', role: 'midfielder', creditValue: 10 },
      { name: 'Erling Haaland', team: 'Manchester City', role: 'forward', creditValue: 12 },
      { name: 'Jeremy Doku', team: 'Manchester City', role: 'forward', creditValue: 8.5 },
      // Liverpool
      { name: 'Alisson Becker', team: 'Liverpool', role: 'goalkeeper', creditValue: 9.5 },
      { name: 'Trent Alexander-Arnold', team: 'Liverpool', role: 'defender', creditValue: 10 },
      { name: 'Virgil van Dijk', team: 'Liverpool', role: 'defender', creditValue: 9.5 },
      { name: 'Ibrahima Konate', team: 'Liverpool', role: 'defender', creditValue: 8.5 },
      { name: 'Andrew Robertson', team: 'Liverpool', role: 'defender', creditValue: 9 },
      { name: 'Alexis Mac Allister', team: 'Liverpool', role: 'midfielder', creditValue: 9 },
      { name: 'Dominik Szoboszlai', team: 'Liverpool', role: 'midfielder', creditValue: 9 },
      { name: 'Curtis Jones', team: 'Liverpool', role: 'midfielder', creditValue: 8 },
      { name: 'Mohamed Salah', team: 'Liverpool', role: 'forward', creditValue: 12 },
      { name: 'Darwin Nunez', team: 'Liverpool', role: 'forward', creditValue: 10 },
      { name: 'Luis Diaz', team: 'Liverpool', role: 'forward', creditValue: 9.5 }
    ];

    for (const p of footballPlayers) {
      await Player.create({ ...p, sport: 'football', matchId: footballMatch._id });
    }

    // Create contests for cricket match
    await Contest.create([
      {
        matchId: cricketMatch._id,
        name: 'Grand League',
        entryFee: 100,
        maxTeams: 100,
        totalPrizePool: 5000,
        sport: 'cricket',
        type: 'grand_league',
        prizeBreakdown: [
          { rankFrom: 1, rankTo: 1, prize: 2000 },
          { rankFrom: 2, rankTo: 2, prize: 1000 },
          { rankFrom: 3, rankTo: 3, prize: 500 },
          { rankFrom: 4, rankTo: 10, prize: 200 },
          { rankFrom: 11, rankTo: 25, prize: 100 }
        ]
      },
      {
        matchId: cricketMatch._id,
        name: 'Head to Head',
        entryFee: 50,
        maxTeams: 2,
        totalPrizePool: 90,
        sport: 'cricket',
        type: 'head_to_head',
        prizeBreakdown: [{ rankFrom: 1, rankTo: 1, prize: 90 }]
      },
      {
        matchId: cricketMatch._id,
        name: 'Mini League',
        entryFee: 25,
        maxTeams: 20,
        totalPrizePool: 300,
        sport: 'cricket',
        type: 'small_league',
        prizeBreakdown: [
          { rankFrom: 1, rankTo: 1, prize: 150 },
          { rankFrom: 2, rankTo: 3, prize: 60 },
          { rankFrom: 4, rankTo: 5, prize: 15 }
        ]
      }
    ]);

    // Create contests for football match
    await Contest.create([
      {
        matchId: footballMatch._id,
        name: 'Mega Contest',
        entryFee: 75,
        maxTeams: 50,
        totalPrizePool: 2500,
        sport: 'football',
        type: 'grand_league',
        prizeBreakdown: [
          { rankFrom: 1, rankTo: 1, prize: 1000 },
          { rankFrom: 2, rankTo: 2, prize: 500 },
          { rankFrom: 3, rankTo: 5, prize: 200 },
          { rankFrom: 6, rankTo: 10, prize: 100 }
        ]
      },
      {
        matchId: footballMatch._id,
        name: 'Small League',
        entryFee: 30,
        maxTeams: 10,
        totalPrizePool: 200,
        sport: 'football',
        type: 'small_league',
        prizeBreakdown: [
          { rankFrom: 1, rankTo: 1, prize: 100 },
          { rankFrom: 2, rankTo: 3, prize: 40 },
          { rankFrom: 4, rankTo: 5, prize: 10 }
        ]
      }
    ]);

    res.json({ success: true, message: 'Demo data seeded successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getMatches, getMatch, createMatch, updateMatchStatus, seedDemoData };
