// GET/POST /groups, GET /groups/:id, POST /groups/:id/members, POST /groups/:id/expenses
// Every route requires a valid token; every group is scoped to req.user.id.
const express = require('express');
const { db, nowIso, addExpense, getBalances } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();
router.use(requireAuth);

function notFound(res) {
  return res.status(404).json({ error: 'not_found', message: 'Group not found' });
}

// Returns the group row if it exists and belongs to the current user, else null.
function findOwnedGroup(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return null;
  return (
    db
      .prepare('SELECT id, name, created_at FROM user_groups WHERE id = ? AND user_id = ?')
      .get(id, req.user.id) || null
  );
}

// Dashboard summary shape: { id, name, member_count, my_balance_cents, created_at }
function groupSummary(group) {
  const memberCount = db
    .prepare('SELECT COUNT(*) AS c FROM members WHERE group_id = ?')
    .get(group.id).c;
  const self = db
    .prepare('SELECT id FROM members WHERE group_id = ? AND is_self = 1')
    .get(group.id);
  const mine = self ? getBalances(group.id).find((b) => b.member_id === self.id) : null;
  return {
    id: group.id,
    name: group.name,
    member_count: memberCount,
    my_balance_cents: mine ? mine.balance_cents : 0,
    created_at: group.created_at,
  };
}

function expenseView(expenseId) {
  const e = db
    .prepare(
      `SELECT e.id, e.description, e.amount_cents, e.created_at, e.split_type,
              m.id AS payer_id, m.name AS payer_name,
              (SELECT COUNT(*) FROM shares s WHERE s.expense_id = e.id) AS split_count
       FROM expenses e JOIN members m ON m.id = e.paid_by_member_id
       WHERE e.id = ?`
    )
    .get(expenseId);
  return toExpense(e);
}

const sharesStmt = db.prepare(
  `SELECT s.member_id, m.name, s.share_cents
   FROM shares s JOIN members m ON m.id = s.member_id
   WHERE s.expense_id = ? ORDER BY s.member_id ASC`
);

function toExpense(e) {
  return {
    id: e.id,
    description: e.description,
    amount_cents: e.amount_cents,
    paid_by: { id: e.payer_id, name: e.payer_name },
    split_type: e.split_type,
    split_count: e.split_count,
    shares: sharesStmt.all(e.id),
    created_at: e.created_at,
  };
}

// Validates an exact split. Returns { shares } or { error } (the 400 message).
function parseExactShares(raw, amount, memberIds) {
  const bad = { error: 'Split amounts must add up to the total' };
  if (!Array.isArray(raw) || raw.length === 0) return bad;
  const seen = new Set();
  let sum = 0;
  for (const s of raw) {
    if (!s || !Number.isInteger(s.member_id) || !memberIds.has(s.member_id)) return bad;
    if (seen.has(s.member_id)) return bad;
    if (!Number.isInteger(s.share_cents) || s.share_cents < 0) return bad;
    seen.add(s.member_id);
    sum += s.share_cents;
  }
  if (sum !== amount) return bad;
  const shares = raw
    .map((s) => ({ member_id: s.member_id, share_cents: s.share_cents }))
    .sort((a, b) => a.member_id - b.member_id);
  return { shares };
}

function toMember(m) {
  return { id: m.id, name: m.name, is_self: m.is_self === 1 };
}

// GET /groups
router.get('/', (req, res, next) => {
  try {
    const groups = db
      .prepare(
        'SELECT id, name, created_at FROM user_groups WHERE user_id = ? ORDER BY created_at DESC, id DESC'
      )
      .all(req.user.id);
    res.json({ groups: groups.map(groupSummary) });
  } catch (err) {
    next(err);
  }
});

// POST /groups
router.post('/', (req, res, next) => {
  try {
    const raw = req.body && req.body.name;
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (name.length < 1 || name.length > 60) {
      return res.status(400).json({ error: 'invalid_name', message: 'Group name is required' });
    }

    const createdAt = nowIso();
    const groupId = db.transaction(() => {
      const info = db
        .prepare('INSERT INTO user_groups (user_id, name, created_at) VALUES (?, ?, ?)')
        .run(req.user.id, name, createdAt);
      const id = Number(info.lastInsertRowid);
      db.prepare(
        'INSERT INTO members (group_id, name, is_self, created_at) VALUES (?, ?, 1, ?)'
      ).run(id, 'You', createdAt);
      return id;
    })();

    const group = db
      .prepare('SELECT id, name, created_at FROM user_groups WHERE id = ?')
      .get(groupId);
    res.status(201).json({ group: groupSummary(group) });
  } catch (err) {
    next(err);
  }
});

// GET /groups/:id
router.get('/:id', (req, res, next) => {
  try {
    const group = findOwnedGroup(req);
    if (!group) return notFound(res);

    const members = db
      .prepare('SELECT id, name, is_self FROM members WHERE group_id = ? ORDER BY id ASC')
      .all(group.id)
      .map(toMember);

    const expenses = db
      .prepare(
        `SELECT e.id, e.description, e.amount_cents, e.created_at, e.split_type,
                m.id AS payer_id, m.name AS payer_name,
                (SELECT COUNT(*) FROM shares s WHERE s.expense_id = e.id) AS split_count
         FROM expenses e JOIN members m ON m.id = e.paid_by_member_id
         WHERE e.group_id = ?
         ORDER BY e.created_at DESC, e.id DESC`
      )
      .all(group.id)
      .map(toExpense);

    res.json({
      group: { id: group.id, name: group.name, created_at: group.created_at },
      members,
      balances: getBalances(group.id),
      expenses,
    });
  } catch (err) {
    next(err);
  }
});

// POST /groups/:id/members
router.post('/:id/members', (req, res, next) => {
  try {
    const group = findOwnedGroup(req);
    if (!group) return notFound(res);

    const raw = req.body && req.body.name;
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (name.length < 1 || name.length > 40) {
      return res.status(400).json({ error: 'invalid_name', message: 'Member name is required' });
    }

    const info = db
      .prepare('INSERT INTO members (group_id, name, is_self, created_at) VALUES (?, ?, 0, ?)')
      .run(group.id, name, nowIso());
    const member = db
      .prepare('SELECT id, name, is_self FROM members WHERE id = ?')
      .get(Number(info.lastInsertRowid));

    res.status(201).json({ member: toMember(member) });
  } catch (err) {
    next(err);
  }
});

// POST /groups/:id/expenses
router.post('/:id/expenses', (req, res, next) => {
  try {
    const group = findOwnedGroup(req);
    if (!group) return notFound(res);

    const body = req.body || {};
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 1 || description.length > 100) {
      return res
        .status(400)
        .json({ error: 'invalid_description', message: 'Description is required' });
    }

    const amount = body.amount_cents;
    if (!Number.isInteger(amount) || amount < 1) {
      return res
        .status(400)
        .json({ error: 'invalid_amount', message: 'Amount must be greater than zero' });
    }
    if (amount > 100000000) {
      return res
        .status(400)
        .json({ error: 'invalid_amount', message: 'Amount must be $1,000,000.00 or less' });
    }

    const payerId = body.paid_by_member_id;
    const payer = Number.isInteger(payerId)
      ? db.prepare('SELECT id FROM members WHERE id = ? AND group_id = ?').get(payerId, group.id)
      : null;
    if (!payer) {
      return res.status(400).json({ error: 'invalid_payer', message: 'Choose who paid' });
    }

    const splitType = body.split_type === undefined ? 'equal' : body.split_type;
    if (splitType !== 'equal' && splitType !== 'exact') {
      return res
        .status(400)
        .json({ error: 'invalid_split_type', message: 'Split must be equal or exact' });
    }

    let exactShares = null;
    if (splitType === 'exact') {
      const memberIds = new Set(
        db.prepare('SELECT id FROM members WHERE group_id = ?').all(group.id).map((m) => m.id)
      );
      const parsed = parseExactShares(body.shares, amount, memberIds);
      if (parsed.error) {
        return res.status(400).json({ error: 'invalid_shares', message: parsed.error });
      }
      exactShares = parsed.shares;
    }

    const expenseId = addExpense(group.id, description, amount, payer.id, undefined, exactShares);
    res.status(201).json({ expense: expenseView(expenseId), balances: getBalances(group.id) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
