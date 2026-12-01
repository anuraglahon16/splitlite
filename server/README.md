# SplitLite server

Express API on **http://localhost:3001**, storing data in a local SQLite file (`server/data.db`) and issuing its own login tokens (JWT).

**No account, API key, or `.env` file is needed.** Everything runs locally.

## Run it

From the `server/` folder (PowerShell or any shell):

```
npm install
node seed.js
node index.js
```

- `node seed.js` creates the database tables if needed, loads demo data, and prints the demo login. It is safe to run again at any time; it resets only the demo account's data.
- `node index.js` starts the API on port 3001. Tables are also created automatically on start.

Demo login (also printed by the seed): `demo@splitlite.app` / `demo1234`.

## Optional settings

- `JWT_SECRET` — secret used to sign tokens. Defaults to `sprint-zero-dev-secret`.
- `DB_PATH` — path to the SQLite file. Defaults to `server/data.db`.

## Files

- `index.js` — app setup, CORS for `http://localhost:5173`, 404 and error handlers.
- `db.js` — SQLite connection, schema, equal-split and balance helpers.
- `auth.js` — token signing and the `requireAuth` middleware.
- `routes/auth.js` — `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`.
- `routes/groups.js` — `GET /groups`, `POST /groups`, `GET /groups/:id`, `POST /groups/:id/members`, `POST /groups/:id/expenses`.
- `seed.js` — demo data ("Goa Trip" and "Flat 4B").

Money is always whole cents. Each expense is split equally among the members present when it was added; balances are worked out on every read and always sum to zero.
