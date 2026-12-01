// JWT signing and the requireAuth middleware.
const jwt = require('jsonwebtoken');
const { db } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'sprint-zero-dev-secret';

function signToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
}

// Public shape of a user. Never includes password_hash.
function publicUser(row) {
  return { id: row.id, email: row.email, created_at: row.created_at };
}

function unauthorized(res) {
  return res
    .status(401)
    .json({ error: 'unauthorized', message: 'Invalid or expired token.' });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return unauthorized(res);

  try {
    const payload = jwt.verify(match[1], JWT_SECRET, { algorithms: ['HS256'] });
    const user = db
      .prepare('SELECT id, email, created_at FROM users WHERE id = ?')
      .get(Number(payload.sub));
    if (!user) return unauthorized(res);
    req.user = user;
    next();
  } catch (err) {
    return unauthorized(res);
  }
}

module.exports = { signToken, publicUser, requireAuth };
