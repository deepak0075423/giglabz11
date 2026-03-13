const mongoose = require('mongoose');

const prizeBreakdownSchema = new mongoose.Schema({
  rankFrom: { type: Number, required: true },
  rankTo: { type: Number, required: true },
  prize: { type: Number, required: true }
}, { _id: false });

const contestSchema = new mongoose.Schema({
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  entryFee: {
    type: Number,
    required: true,
    min: 0
  },
  maxTeams: {
    type: Number,
    required: true,
    min: 2
  },
  currentTeams: {
    type: Number,
    default: 0
  },
  totalPrizePool: {
    type: Number,
    required: true
  },
  prizeBreakdown: [prizeBreakdownSchema],
  status: {
    type: String,
    enum: ['open', 'live', 'completed', 'cancelled'],
    default: 'open'
  },
  sport: {
    type: String,
    enum: ['cricket', 'football'],
    required: true
  },
  teamSize: {
    type: Number,
    default: 11
  },
  creditLimit: {
    type: Number,
    default: 100
  },
  type: {
    type: String,
    enum: ['grand_league', 'head_to_head', 'small_league'],
    default: 'small_league'
  }
}, { timestamps: true });

module.exports = mongoose.model('Contest', contestSchema);
