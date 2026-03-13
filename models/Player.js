const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Player name is required'],
    trim: true
  },
  sport: {
    type: String,
    required: true,
    enum: ['cricket', 'football']
  },
  team: {
    type: String,
    required: true
  },
  role: {
    type: String,
    required: true
  },
  creditValue: {
    type: Number,
    required: true,
    min: 1,
    max: 15
  },
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  selectionPercent: {
    type: Number,
    default: 0
  },
  fantasyPoints: {
    type: Number,
    default: 0
  },
  stats: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Player', playerSchema);
