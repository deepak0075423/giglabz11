const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Match title is required'],
    trim: true
  },
  sport: {
    type: String,
    required: true,
    enum: ['cricket', 'football']
  },
  teamA: {
    type: String,
    required: true
  },
  teamB: {
    type: String,
    required: true
  },
  teamAShort: {
    type: String,
    required: true
  },
  teamBShort: {
    type: String,
    required: true
  },
  scheduledAt: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['upcoming', 'live', 'completed'],
    default: 'upcoming'
  },
  venue: {
    type: String,
    default: ''
  },
  result: {
    type: String,
    default: ''
  },
  thumbnail: {
    type: String,
    default: ''
  }
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);
