const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');

const getBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('coinBalance totalWinnings contestsJoined contestsWon');
    res.json({ success: true, ...user._doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const transactions = await CoinTransaction.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await CoinTransaction.countDocuments({ userId: req.user._id });

    res.json({
      success: true,
      transactions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getBalance, getTransactions };
