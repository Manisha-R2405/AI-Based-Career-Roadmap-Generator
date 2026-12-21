const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../config/database');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { isValidEmail, sanitizeText } = require('../utils/validators');

function signToken(user) {
  return jwt.sign({ userId: user.id, email: user.email }, jwtSecret, {
    expiresIn: jwtExpiresIn,
  });
}

function register(req, res, next) {
  try {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = String(req.body?.password || '');
    const confirmPassword = req.body?.confirmPassword !== undefined ? String(req.body.confirmPassword) : password;

    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and confirm password do not match.' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Account already exists. Please log in.',
      });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);

    const userId = Number(result.lastInsertRowid);
    const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(userId);
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome aboard.',
      token,
      user,
      hasProfile: false,
    });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false,
        message: 'Account already exists. Please log in.',
      });
    }
    return next(err);
  }
}

function login(req, res, next) {
  try {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const db = getDb();
    const userRecord = db
      .prepare('SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?')
      .get(email);

    if (!userRecord || !bcrypt.compareSync(password, userRecord.password_hash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password. Please check your credentials.',
      });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };
    const token = signToken(user);
    const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(user.id);

    return res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user,
      hasProfile: Boolean(profile),
    });
  } catch (err) {
    return next(err);
  }
}

function me(req, res, next) {
  try {
    const db = getDb();
    const profile = db.prepare('SELECT id, user_category, target_career FROM profiles WHERE user_id = ?').get(req.user.id);
    const skillCount = db.prepare('SELECT COUNT(*) AS count FROM user_skills WHERE user_id = ?').get(req.user.id).count;

    return res.json({
      success: true,
      user: req.user,
      hasProfile: Boolean(profile),
      skillCount,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  me,
};
