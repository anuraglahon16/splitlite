# SplitLite

A small Splitwise-style app for sharing expenses in a group. Create a group, add the people in it, log who paid for what, and see each person's balance update immediately.

Built with the [Sprint Zero](KIT-README.md) Claude Code kit: specs first, then a parallel backend and frontend build, then browser-driven QA.

## The core loop

1. Sign up or log in.
2. Create a group (e.g. "Goa Trip") and add members by name.
3. Add an expense: description, amount, who paid, and how to split it, either **equally** (the default) or **by exact amounts** per person.
4. The Balances panel shows who owes what ("Priya owes $50.00", "You are owed $70.00") and updates right away. Balances always net to zero.

## Run it

Needs Node.js 18 or newer. No accounts, keys, or `.env`: data lives in a local SQLite file.

```bash
# Terminal 1: API on http://localhost:3001
cd server
npm install
node seed.js      # creates the database and demo data
node index.js

# Terminal 2: app on http://localhost:5173
cd client
npm install
npm run dev
```

Demo login: `demo@splitlite.app` / `demo1234` (two groups, "Goa Trip" and "Flat 4B", already filled in).

## Specs

The six Sprint Zero spec documents are in [`docs/`](docs/):

| File | What's in it |
|---|---|
| [scope.md](docs/scope.md) | Build level, core loop, and everything cut |
| [reference-brief.md](docs/reference-brief.md) | What Splitwise does, feature by feature |
| [prd.md](docs/prd.md) | What SplitLite is and why, with acceptance criteria |
| [decisions.md](docs/decisions.md) | Every scope cut and deviation, with reasons |
| [user-stories.md](docs/user-stories.md) | Stories with criteria the browser tests drive |
| [api-contract.md](docs/api-contract.md) | The shared interface between backend and frontend |

## Build level

The app was built at **MVP** (git tag `mvp-submission`), then raised to Sprint Zero's **Prod** level (tag `prod-level`). Prod adds validation messages on every form, loading states, a "Try again" screen when the server is unreachable, a crash screen, a "Page not found" page, and a session-expired notice. It adds no new features.

## Tests

With both servers running:

```bash
node qa/api.mjs           # 36 API contract checks
npm i playwright && npx playwright install chromium
node qa/browser.mjs qa/screenshots   # 34 browser checks, including 9 error paths
```

Screenshots from the last run are in [`qa/screenshots/`](qa/screenshots/).

## Stack

React + Vite (client), Express (server), SQLite via better-sqlite3, login with self-issued JWTs (bcryptjs for passwords). Plain JavaScript.

Not hardened for the public internet: there's no rate limiting, and the token secret falls back to a development default unless `JWT_SECRET` is set. See [decisions.md](docs/decisions.md) for what's next.
