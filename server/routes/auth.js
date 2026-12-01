// POST /auth/signup, POST /auth/login, GET /auth/me
const express = require('express');
const bcrypt = require('bcryptjs');
const { db, nowIso } = require('../db');
const { signToken, publicUser, requireAuth } = require('../auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', (req, res, next) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'invalid_email', message: 'Enter a valid email' });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: 'invalid_password', message: 'Password must be at least 6 characters' });
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'email_taken', message: 'Email already registered' });
    }

    const info = db
      .prepare('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)')
      .run(email, bcrypt.hashSync(password, 10), nowIso());
    const user = db
      .prepare('SELECT id, email, created_at FROM users WHERE id = ?')
      .get(Number(info.lastInsertRowid));

    res.status(201).json({ access_token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', (req, res, next) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return res
        .status(401)
        .json({ error: 'invalid_credentials', message: 'Invalid email or password' });
    }

    res.json({ access_token: signToken(row), user: publicUser(row) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
