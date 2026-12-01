// SQLite connection, schema, and the shared money/balance helpers.
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// "groups" is an SQL keyword, so the table is called user_groups.
function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES user_groups(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      is_self INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES user_groups(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      paid_by_member_id INTEGER NOT NULL REFERENCES members(id),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shares (
      expense_id INTEGER NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES members(id),
      share_cents INTEGER NOT NULL,
      PRIMARY KEY (expense_id, member_id)
    );

    CREATE INDEX IF NOT EXISTS idx_groups_user ON user_groups(user_id);
    CREATE INDEX IF NOT EXISTS idx_members_group ON members(group_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_group ON expenses(group_id);
  `);

  // Added after v1: how the expense was split ('equal' or 'exact').
  const cols = db.prepare('PRAGMA table_info(expenses)').all().map((c) => c.name);
  if (!cols.includes('split_type')) {
    db.exec("ALTER TABLE expenses ADD COLUMN split_type TEXT NOT NULL DEFAULT 'equal'");
  }
}

// ISO 8601 UTC without milliseconds, e.g. "2026-12-01T09:30:00Z".
function nowIso(date = new Date()) {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

// Equal split: memberIds must be sorted by id ascending.
// The first `remainder` members get one extra cent.
function splitEqual(amountCents, memberIds) {
  const n = memberIds.length;
  const base = Math.floor(amountCents / n);
  const remainder = amountCents - base * n;
  return memberIds.map((memberId, i) => ({
    member_id: memberId,
    share_cents: i < remainder ? base + 1 : base,
  }));
}

// Inserts an expense and its frozen Share rows. Returns the new expense id.
// exactShares (optional): [{ member_id, share_cents }] already validated to sum to amountCents.
// Only shares above zero are stored, so split_count = people who actually share it.
const addExpenseTx = db.transaction(
  (groupId, description, amountCents, payerId, createdAt, exactShares) => {
    let shares;
    if (exactShares) {
      shares = exactShares;
    } else {
      const memberIds = db
        .prepare('SELECT id FROM members WHERE group_id = ? ORDER BY id ASC')
        .all(groupId)
        .map((m) => m.id);
      shares = splitEqual(amountCents, memberIds);
    }

    const info = db
      .prepare(
        'INSERT INTO expenses (group_id, description, amount_cents, paid_by_member_id, created_at, split_type) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(groupId, description, amountCents, payerId, createdAt, exactShares ? 'exact' : 'equal');
    const expenseId = Number(info.lastInsertRowid);

    const insertShare = db.prepare(
      'INSERT INTO shares (expense_id, member_id, share_cents) VALUES (?, ?, ?)'
    );
    for (const s of shares) {
      if (s.share_cents > 0) insertShare.run(expenseId, s.member_id, s.share_cents);
    }
    return expenseId;
  }
);

function addExpense(groupId, description, amountCents, payerId, createdAt = nowIso(), exactShares = null) {
  return addExpenseTx(groupId, description, amountCents, payerId, createdAt, exactShares);
}

// Balance per member = total paid - total of their shares. Ordered by member id.
function getBalances(groupId) {
  const members = db
    .prepare('SELECT id, name FROM members WHERE group_id = ? ORDER BY id ASC')
    .all(groupId);

  const paid = new Map(
    db
      .prepare(
        'SELECT paid_by_member_id AS member_id, SUM(amount_cents) AS total FROM expenses WHERE group_id = ? GROUP BY paid_by_member_id'
      )
      .all(groupId)
      .map((r) => [r.member_id, r.total])
  );

  const owed = new Map(
    db
      .prepare(
        `SELECT s.member_id AS member_id, SUM(s.share_cents) AS total
         FROM shares s JOIN expenses e ON e.id = s.expense_id
         WHERE e.group_id = ? GROUP BY s.member_id`
      )
      .all(groupId)
      .map((r) => [r.member_id, r.total])
  );

  return members.map((m) => ({
    member_id: m.id,
    name: m.name,
    balance_cents: (paid.get(m.id) || 0) - (owed.get(m.id) || 0),
  }));
}

createSchema();

module.exports = { db, createSchema, nowIso, splitEqual, addExpense, getBalances };
