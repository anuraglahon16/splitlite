# Sprint Zero — Scope

## Reference

- **Company URL:** https://www.splitwise.com
- **Repo URL:** not provided

## Build configuration

- **Project type:** web-app
- **Stack profile:** node-react
- **Data layer:** local

A React+Vite UI talking to an Express API, with data and auth stored locally in SQLite (no external account needed).

## Build level

**MVP**

Real signup/login with a self-issued JWT and real data in SQLite; the one core loop (group → expense → balances) works end-to-end, with no polish beyond that.

## Core loop

A logged-in user creates a group (e.g. "Goa Trip") and adds members by name. They add an expense (description, amount, who paid), split equally among all members by default or by exact amounts per member, and the group page immediately shows each member's net balance ("Priya owes $30", "You are owed $90"), updating after every new expense.

## Excludes

- Members as real user accounts — group members are just names inside a group (the logged-in user is one of them)
- Invites, email or SMS notifications
- Percentage or share-based splits (exact-amount splits were added back after the first build; see decisions.md)
- Itemised splits
- Settle-up and recording payments
- Debt simplification across groups
- Multiple currencies and currency conversion
- Receipt photos and file uploads
- Comments on expenses
- Recurring expenses
- Expense categories and icons
- Editing or deleting expenses (add-only for MVP)
- Activity feed
- Friends list outside of groups
- Charts, reports, and spending totals
- Search and filters
- CSV export
- Payment integrations (PayPal, Venmo, etc.)
- Mobile app
- Dark mode and theming
- Account settings and profile pictures
- Password reset

## Assumptions made during scoping

- [ASSUMED] Single currency, displayed as USD ($), amounts stored in cents to avoid rounding errors.
- [ASSUMED] When an amount does not divide evenly, the leftover cents go to the first members in order so shares always sum to the total.
- [ASSUMED] When a group is created, the logged-in user is automatically added as the first member (labelled "You").
- [ASSUMED] Members can be added to a group after creation but not removed (removal is out of scope with editing/deleting).
