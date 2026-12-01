# API contract

_Sprint Zero build. Stack: node-react. Data layer: local. Level: Prod (raised from MVP; endpoints and shapes unchanged, one error message split out)._

## Auth

The backend exposes `POST /auth/signup`, `POST /auth/login`, and `GET /auth/me`. Signup and login return `{ access_token, user }`. The client stores `access_token` in `localStorage` under the key `splitlite_token` and sends it as `Authorization: Bearer <token>` on every protected call. The backend signs and verifies its own JWT (HS256, secret from `JWT_SECRET`, defaulting to `"sprint-zero-dev-secret"`, 7-day expiry). Log out is client-side only: the client deletes the stored token. There is no logout endpoint.

Invalid, missing, or expired tokens return `401 Unauthorized`. Every group is scoped to the authenticated user by `user_id`. List endpoints return only the current user's groups. Ownership is checked on every read and write of a group, its members, and its expenses; a group the user does not own returns `404` (not `403`) so its existence is not revealed.

## Base URL

`http://localhost:3001` (node-react backend). The frontend runs on `http://localhost:5173`. The backend enables CORS for `http://localhost:5173`.

## Entities

- `User` — an account with an email and password. Only used for login; never a group member directly.
- `Group` — a named container for shared expenses, owned by one user.
- `Member` — a name inside a group. Exactly one member per group has `is_self: true`; it represents the owner and is displayed as "You". Its stored `name` is `"You"`.
- `Expense` — a description, an amount in cents, the member who paid, and a `split_type`: `"equal"` (split equally among the members who existed in the group when it was created) or `"exact"` (the amounts given per member). Shares are stored as `Share` rows (`expense_id`, `member_id`, `share_cents`); only shares above zero are stored.
- `Balance` — derived, never stored. For each member: total `amount_cents` of expenses they paid minus the sum of their `share_cents`. Positive means they are owed; negative means they owe; zero means settled up.

## Money and splitting rules

- All money is an integer number of US cents (`amount_cents`, `share_cents`, `balance_cents`). The frontend formats it as `$X.XX`. The frontend converts the typed dollar amount to cents with `Math.round(parseFloat(value) * 100)` before sending.
- Equal split: `base = floor(amount_cents / n)`, `remainder = amount_cents - base * n`. Members are ordered by `id` ascending; the first `remainder` members get `base + 1`, the rest get `base`. Shares always sum to exactly `amount_cents`.
- Exact split: the client sends one `share_cents` per member; each is an integer `>= 0`, every `member_id` belongs to the group and appears at most once, and they sum to exactly `amount_cents`. Members omitted or at `0` don't share the expense.
- Balances in a group always sum to exactly `0`.

## Endpoints

### POST /auth/signup

**Purpose:** create an account and sign in.
**Auth:** public
**Request body:**

```json
{ "email": "aisha.khan@gmail.com", "password": "goa2026!" }
```

**Response:** `201 Created`

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": 2, "email": "aisha.khan@gmail.com", "created_at": "2026-12-01T09:30:00Z" }
}
```

**Notes:** email is trimmed and lowercased. Password must be at least 6 characters, otherwise `400 { "error": "invalid_password", "message": "Password must be at least 6 characters" }`. Missing or malformed email returns `400 { "error": "invalid_email", "message": "Enter a valid email" }`. Duplicate email returns `409 { "error": "email_taken", "message": "Email already registered" }`.

### POST /auth/login

**Purpose:** sign in with an existing account.
**Auth:** public
**Request body:**

```json
{ "email": "demo@splitlite.app", "password": "demo1234" }
```

**Response:** `200 OK`

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": 1, "email": "demo@splitlite.app", "created_at": "2026-11-20T08:00:00Z" }
}
```

**Notes:** wrong email or password returns `401 { "error": "invalid_credentials", "message": "Invalid email or password" }`.

### GET /auth/me

**Purpose:** confirm the stored token is valid and return the current user (used on page load to restore the session).
**Auth:** required
**Request body:** none
**Response:** `200 OK`

```json
{ "user": { "id": 1, "email": "demo@splitlite.app", "created_at": "2026-11-20T08:00:00Z" } }
```

**Notes:** `401` if the token is missing, invalid, or expired; the client then clears the token and treats the user as signed out.

### GET /groups

**Purpose:** list the current user's groups for the dashboard.
**Auth:** required
**Request body:** none
**Response:** `200 OK`

```json
{
  "groups": [
    {
      "id": 1,
      "name": "Goa Trip",
      "member_count": 4,
      "my_balance_cents": 15250,
      "created_at": "2026-11-21T10:15:00Z"
    },
    {
      "id": 2,
      "name": "Flat 4B",
      "member_count": 3,
      "my_balance_cents": -4300,
      "created_at": "2026-11-22T18:40:00Z"
    }
  ]
}
```

**Notes:** newest group first. `my_balance_cents` is the balance of the group's `is_self` member. Empty list returns `{ "groups": [] }`.

### POST /groups

**Purpose:** create a group. The owner is added automatically as the first member (`name: "You"`, `is_self: true`).
**Auth:** required
**Request body:**

```json
{ "name": "Ski Weekend" }
```

**Response:** `201 Created`

```json
{
  "group": {
    "id": 3,
    "name": "Ski Weekend",
    "member_count": 1,
    "my_balance_cents": 0,
    "created_at": "2026-12-01T09:45:00Z"
  }
}
```

**Notes:** name is trimmed; blank or longer than 60 characters returns `400 { "error": "invalid_name", "message": "Group name is required" }`.

### GET /groups/:id

**Purpose:** everything the group page needs in one call: the group, its members, its balances, and its expenses.
**Auth:** required
**Request body:** none
**Response:** `200 OK`

```json
{
  "group": { "id": 1, "name": "Goa Trip", "created_at": "2026-11-21T10:15:00Z" },
  "members": [
    { "id": 1, "name": "You", "is_self": true },
    { "id": 2, "name": "Rohan", "is_self": false },
    { "id": 3, "name": "Priya", "is_self": false },
    { "id": 4, "name": "Kabir", "is_self": false }
  ],
  "balances": [
    { "member_id": 1, "name": "You", "balance_cents": 7000 },
    { "member_id": 2, "name": "Rohan", "balance_cents": 3000 },
    { "member_id": 3, "name": "Priya", "balance_cents": -5000 },
    { "member_id": 4, "name": "Kabir", "balance_cents": -5000 }
  ],
  "expenses": [
    {
      "id": 2,
      "description": "Taxi to Palolem",
      "amount_cents": 8000,
      "paid_by": { "id": 2, "name": "Rohan" },
      "split_type": "equal",
      "split_count": 4,
      "shares": [
        { "member_id": 1, "name": "You", "share_cents": 2000 },
        { "member_id": 2, "name": "Rohan", "share_cents": 2000 },
        { "member_id": 3, "name": "Priya", "share_cents": 2000 },
        { "member_id": 4, "name": "Kabir", "share_cents": 2000 }
      ],
      "created_at": "2026-11-22T14:05:00Z"
    },
    {
      "id": 1,
      "description": "Beach dinner at Fisherman's Wharf",
      "amount_cents": 12000,
      "paid_by": { "id": 1, "name": "You" },
      "split_type": "equal",
      "split_count": 4,
      "shares": [
        { "member_id": 1, "name": "You", "share_cents": 3000 },
        { "member_id": 2, "name": "Rohan", "share_cents": 3000 },
        { "member_id": 3, "name": "Priya", "share_cents": 3000 },
        { "member_id": 4, "name": "Kabir", "share_cents": 3000 }
      ],
      "created_at": "2026-11-21T21:30:00Z"
    }
  ]
}
```

**Notes:** `members` and `balances` are ordered by member `id` ascending. `expenses` are newest first. `split_type` is `"equal"` or `"exact"`. `split_count` is how many members share the expense (shares above zero). `shares` lists each sharing member's amount, ordered by member `id`. Group not found or not owned by the user returns `404 { "error": "not_found", "message": "Group not found" }`.

### POST /groups/:id/members

**Purpose:** add a member to a group by name.
**Auth:** required
**Request body:**

```json
{ "name": "Priya" }
```

**Response:** `201 Created`

```json
{ "member": { "id": 3, "name": "Priya", "is_self": false } }
```

**Notes:** name is trimmed; blank or longer than 40 characters returns `400 { "error": "invalid_name", "message": "Member name is required" }`. Duplicate names are allowed. A new member does not share expenses that already exist. `404` if the group is not found or not owned by the user.

### POST /groups/:id/expenses

**Purpose:** add an expense, split equally among all current members of the group (default) or by exact amounts per member.
**Auth:** required
**Request body (equal split, the default):**

```json
{ "description": "Beach dinner at Fisherman's Wharf", "amount_cents": 12000, "paid_by_member_id": 1 }
```

`"split_type": "equal"` may be sent explicitly; omitting it means equal.

**Request body (exact split):**

```json
{
  "description": "December rent",
  "amount_cents": 90000,
  "paid_by_member_id": 1,
  "split_type": "exact",
  "shares": [
    { "member_id": 1, "share_cents": 40000 },
    { "member_id": 2, "share_cents": 25000 },
    { "member_id": 3, "share_cents": 25000 }
  ]
}
```

**Response:** `201 Created`

```json
{
  "expense": {
    "id": 1,
    "description": "Beach dinner at Fisherman's Wharf",
    "amount_cents": 12000,
    "paid_by": { "id": 1, "name": "You" },
    "split_type": "equal",
    "split_count": 4,
    "shares": [
      { "member_id": 1, "name": "You", "share_cents": 3000 },
      { "member_id": 2, "name": "Rohan", "share_cents": 3000 },
      { "member_id": 3, "name": "Priya", "share_cents": 3000 },
      { "member_id": 4, "name": "Kabir", "share_cents": 3000 }
    ],
    "created_at": "2026-11-21T21:30:00Z"
  },
  "balances": [
    { "member_id": 1, "name": "You", "balance_cents": 9000 },
    { "member_id": 2, "name": "Rohan", "balance_cents": -3000 },
    { "member_id": 3, "name": "Priya", "balance_cents": -3000 },
    { "member_id": 4, "name": "Kabir", "balance_cents": -3000 }
  ]
}
```

**Notes:** returns the updated balances so the page can update immediately without a second request. Validation: description trimmed, 1 to 100 characters, else `400 { "error": "invalid_description", "message": "Description is required" }`; `amount_cents` must be an integer of at least 1, else `400 { "error": "invalid_amount", "message": "Amount must be greater than zero" }`, and at most 100000000, else `400 { "error": "invalid_amount", "message": "Amount must be $1,000,000.00 or less" }`; `paid_by_member_id` must be a member of this group, else `400 { "error": "invalid_payer", "message": "Choose who paid" }`; `split_type`, if sent, must be `"equal"` or `"exact"`, else `400 { "error": "invalid_split_type", "message": "Split must be equal or exact" }`; for `"exact"`, `shares` must follow the exact-split rules above, else `400 { "error": "invalid_shares", "message": "Split amounts must add up to the total" }`. `shares` is ignored for `"equal"`. `404` if the group is not found or not owned by the user.

### Endpoints deliberately not provided

These are ruled out by `docs/scope.md` and `docs/decisions.md`, so they are not part of the contract: updating or deleting groups (no group settings in the MVP), updating or deleting members (members can be added only), updating or deleting expenses (add-only), and getting a single member or expense on its own (the group page loads everything via `GET /groups/:id`).

## Conventions

- All request and response bodies are JSON.
- Timestamps are ISO 8601 UTC strings (e.g. `"2026-01-15T09:30:00Z"`).
- IDs are SQLite integer primary keys, consistently across every entity.
- The backend never returns `user_id` or `password_hash` in response bodies.
- `POST` returns `201 Created` with the created resource.
- Error responses use shape: `{ "error": "short_code", "message": "Human readable." }`. The frontend shows `message` to the user as-is.
- Unknown routes return `404 { "error": "not_found", "message": "Not found" }`.

## Seed data

`node seed.js` (in `server/`) is idempotent: it creates the schema if missing, deletes and recreates the demo user's data, and prints the demo login.

- Demo user: `demo@splitlite.app` / `demo1234`.
- Group "Goa Trip": members You, Rohan, Priya, Kabir; at least 4 expenses with realistic descriptions (e.g. "Beach dinner at Fisherman's Wharf", "Scooter rental (3 days)", "Taxi to Palolem", "Groceries from Delfino's").
- Group "Flat 4B": members You, Meera, Arjun; at least 3 expenses (e.g. "November electricity bill", "Airtel broadband", "Cleaning supplies"), paid by different members so balances are mixed, plus one exact-split expense ("December rent", $900: You $400, Meera $250, Arjun $250).

## What agents must NOT do

- Do not add or remove endpoints without updating this file first.
- Do not change response shapes. The frontend and backend engineers build against this document in parallel, and shape drift breaks the build.
- Do not skip JWT middleware on protected routes.
- Do not store or send money as decimals. Cents only.
