const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');

const signToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: existing.email === email ? 'Email already registered' : 'Username already taken'
      });
    }

    const signupBonus = parseInt(process.env.SIGNUP_BONUS_COINS) || 1000;
    const user = await User.create({ username, email, password, coinBalance: signupBonus });

    await CoinTransaction.create({
      userId: user._id,
      type: 'credit',
      amount: signupBonus,
      reason: 'signup_bonus',
      description: 'Welcome bonus coins!',
      balanceBefore: 0,
      balanceAfter: signupBonus
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: `Welcome ${username}! You received ${signupBonus} coins as a welcome bonus.`,
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        coinBalance: user.coinBalance
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = signToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        coinBalance: user.coinBalance,
        totalWinnings: user.totalWinnings,
        contestsJoined: user.contestsJoined
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        coinBalance: user.coinBalance,
        totalWinnings: user.totalWinnings,
        contestsJoined: user.contestsJoined,
        contestsWon: user.contestsWon,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { register, login, getMe };
