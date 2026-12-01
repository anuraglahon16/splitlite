// Seeds the demo account. Safe to run repeatedly: it keeps the demo user row,
// resets its password, deletes all of its groups/members/expenses/shares, and
// re-inserts the sample data. It never deletes data.db (Windows locks the file).
// Run with: node seed.js
const bcrypt = require('bcryptjs');
const { db, nowIso, addExpense } = require('./db'); // requiring db creates the schema

const DEMO_EMAIL = 'demo@splitlite.app';
const DEMO_PASSWORD = 'demo1234';

const GROUPS = [
  {
    name: 'Goa Trip',
    created_at: '2026-11-21T10:15:00Z',
    members: ['Rohan', 'Priya', 'Kabir'],
    expenses: [
      ["Beach dinner at Fisherman's Wharf", 12000, 'You', '2026-11-21T21:30:00Z'],
      ['Taxi to Palolem', 8000, 'Rohan', '2026-11-22T14:05:00Z'],
      ['Scooter rental (3 days)', 4500, 'Priya', '2026-11-23T09:10:00Z'],
      ["Groceries from Delfino's", 3275, 'Kabir', '2026-11-24T17:45:00Z'],
      ['Sunset cruise tickets', 6000, 'You', '2026-11-25T16:20:00Z'],
    ],
  },
  {
    name: 'Flat 4B',
    created_at: '2026-11-22T18:40:00Z',
    members: ['Meera', 'Arjun'],
    expenses: [
      ['November electricity bill', 8640, 'You', '2026-11-23T08:00:00Z'],
      ['Airtel broadband', 2999, 'Meera', '2026-11-24T12:30:00Z'],
      ['Cleaning supplies', 1850, 'Arjun', '2026-11-26T19:15:00Z'],
      ['Drinking water cans', 1200, 'Meera', '2026-11-28T10:05:00Z'],
      // Exact split: the bigger room pays more.
      ['December rent', 90000, 'You', '2026-11-30T09:00:00Z', { You: 40000, Meera: 25000, Arjun: 25000 }],
    ],
  },
];

const seed = db.transaction(() => {
  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  // Upsert the demo user so its id stays stable across runs.
  let user = db.prepare('SELECT id FROM users WHERE email = ?').get(DEMO_EMAIL);
  if (user) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, user.id);
  } else {
    const info = db
      .prepare('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)')
      .run(DEMO_EMAIL, passwordHash, '2026-11-20T08:00:00Z');
    user = { id: Number(info.lastInsertRowid) };
  }

  // Wipe the demo user's existing data, children first.
  const groupFilter = 'SELECT id FROM user_groups WHERE user_id = ?';
  db.prepare(
    `DELETE FROM shares WHERE expense_id IN (SELECT id FROM expenses WHERE group_id IN (${groupFilter}))`
  ).run(user.id);
  db.prepare(`DELETE FROM expenses WHERE group_id IN (${groupFilter})`).run(user.id);
  db.prepare(`DELETE FROM members WHERE group_id IN (${groupFilter})`).run(user.id);
  db.prepare('DELETE FROM user_groups WHERE user_id = ?').run(user.id);

  const insertGroup = db.prepare(
    'INSERT INTO user_groups (user_id, name, created_at) VALUES (?, ?, ?)'
  );
  const insertMember = db.prepare(
    'INSERT INTO members (group_id, name, is_self, created_at) VALUES (?, ?, ?, ?)'
  );

  for (const g of GROUPS) {
    const groupId = Number(insertGroup.run(user.id, g.name, g.created_at).lastInsertRowid);

    // "You" first, then the named members, so ids ascend in that order.
    const memberIds = { You: Number(insertMember.run(groupId, 'You', 1, g.created_at).lastInsertRowid) };
    for (const name of g.members) {
      memberIds[name] = Number(insertMember.run(groupId, name, 0, g.created_at).lastInsertRowid);
    }

    for (const [description, amountCents, payer, createdAt, exact] of g.expenses) {
      const exactShares = exact
        ? Object.entries(exact).map(([name, cents]) => ({ member_id: memberIds[name], share_cents: cents }))
        : null;
      addExpense(groupId, description, amountCents, memberIds[payer], createdAt, exactShares);
    }
  }
});

seed();

console.log(`Seed complete (${nowIso()}).`);
console.log('Demo login:');
console.log(`  email:    ${DEMO_EMAIL}`);
console.log(`  password: ${DEMO_PASSWORD}`);
