# Decisions

_Sprint Zero build compared to Splitwise. Level: MVP._

## Why this document exists

SplitLite is a deliberately small version of Splitwise. It proves one thing works end to end: a signed-in user creates a group, adds people, logs shared expenses split equally, and always sees correct balances. Splitwise has dozens of features layered on top of that loop. This document records every feature we left out or simplified and why, so stakeholders can see that each cut was a choice tied to the MVP level and the core loop, not an oversight.

## Scope decisions

### Members are names, not accounts

- **Reference does:** every group member is a real Splitwise user who is invited and can log in to see the group.
- **We chose to:** treat members as plain names stored inside the group; only the group's creator logs in.
- **Reason:** excluded in scope. Real member accounts need invites, email delivery, and shared permissions, none of which are needed to prove the balance maths in the core loop.

### No invites or notifications

- **Reference does:** invites members by email or SMS and sends email and push alerts when expenses change.
- **We chose to:** send nothing.
- **Reason:** excluded in scope, and meaningless without member accounts.

### Equal split by default, exact amounts as the one option

- **Reference does:** splits equally, by exact amounts, by percentage, by shares, or itemised per line item.
- **We chose to:** split equally among all group members by default (leftover cents go to the first members), with one alternative: type an exact dollar amount per member, which must add up to the total. Percentage, share-based, and itemised splits stay out.
- **Reason:** the first build was equal-only. On review, the product owner asked for a way to choose how much each person pays, because real shared costs (rent for a bigger room, someone who skipped drinks) are often uneven. Exact amounts covers that with one extra form section and reuses the same per-member share records, so the balance maths did not change. A member set to $0 simply doesn't share that expense, which also covers "split among only some members". Percentages and shares would add conversion and rounding rules for little extra value at MVP.

### One payer per expense

- **Reference does:** allows several people to pay for one expense.
- **We chose to:** record exactly one payer per expense.
- **Reason:** the core loop names "who paid" as a single person, and multiple payers would complicate the add-expense form for the MVP.

### No settle-up or payments

- **Reference does:** records cash payments or pays through PayPal and Venmo to clear balances.
- **We chose to:** show balances only, with no way to record a payment.
- **Reason:** excluded in scope. The core loop ends at seeing who owes what.

### No debt simplification

- **Reference does:** rewrites a group's debts into the fewest possible payments.
- **We chose to:** show each member's net balance only.
- **Reason:** excluded in scope. Net balances already answer "who owes what" for the MVP.

### Add-only expenses

- **Reference does:** lets users edit and delete expenses, with an edit history.
- **We chose to:** allow adding expenses only.
- **Reason:** excluded in scope. Editing and deleting add forms, confirmation flows, and history that the core loop does not need.

### Members can't be removed

- **Reference does:** lets you remove members from a group.
- **We chose to:** allow adding members but not removing or renaming them.
- **Reason:** removing a member who has expenses raises balance questions that sit outside the MVP core loop. Logged as a scoping assumption.

### Members added later don't share earlier expenses

- **Reference does:** lets the payer choose exactly who shares each expense.
- **We chose to:** split each expense among the members present when it is added; later members do not owe for earlier expenses. To leave someone out of an expense, use the exact-amounts split and give them $0.
- **Reason:** keeps balances correct and predictable without a separate participant picker.

### Groups only, no friends list

- **Reference does:** tracks one-to-one balances with friends outside groups, and an overall balance across everything.
- **We chose to:** support expenses inside groups only, with balances per group.
- **Reason:** excluded in scope. The core loop is defined around a group.

### Single currency

- **Reference does:** supports any currency, with conversion on the Pro plan.
- **We chose to:** use US dollars only, stored as whole cents.
- **Reason:** excluded in scope. One currency removes conversion and keeps the balance maths exact.

### No receipts, comments, categories, or recurring expenses

- **Reference does:** attaches receipt photos, comments on expenses, tags categories with icons, and repeats expenses on a schedule.
- **We chose to:** record only description, amount, payer, and date.
- **Reason:** all four are excluded in scope. None changes how balances are calculated.

### No activity feed, search, charts, or export

- **Reference does:** shows a timeline of changes, searches past expenses, charts spending, and exports CSV.
- **We chose to:** show the group's expense list, newest first.
- **Reason:** excluded in scope. A plain list is all the core loop needs to confirm what was logged.

### No account settings, password reset, or profile pictures

- **Reference does:** has account settings, password reset by email, avatars, and Google and Apple sign-in.
- **We chose to:** offer email and password signup and login only.
- **Reason:** excluded in scope. Login and sessions are required at MVP; account management around them is not.

### Web only, no offline mode

- **Reference does:** has iOS and Android apps with offline entry and sync.
- **We chose to:** build a single web app that needs a connection to its local server.
- **Reason:** mobile app is excluded in scope, and offline sync is far beyond the MVP core loop.

### No Pro tier, ads, or daily limits

- **Reference does:** monetises with Splitwise Pro, shows ads on the free tier, and caps new expenses per day.
- **We chose to:** have no plans, no ads, and no limits.
- **Reason:** monetisation is outside the core loop and would only get in the way of the demo.

### No dark mode or theming

- **Reference does:** offers a dark theme.
- **We chose to:** ship one light theme.
- **Reason:** excluded in scope.

## Technical decisions

### Stack: node-react with the local data layer

- **We chose:** a React (Vite) frontend, an Express backend, and a local SQLite database with login handled by our own backend using signed tokens.
- **Reason:** the local data layer runs straight after cloning with no account, keys, or setup file, which is what a reviewer needs to run the demo. Sprint Zero ships from a small catalog of stacks so the build stays predictable.

### Money stored as whole cents

- **We chose:** store every amount as an integer number of cents and display it as dollars.
- **Reason:** decimal money causes rounding drift. With whole cents, a group's balances always add up to exactly zero, which is the core loop's main promise.

### Balances calculated on read

- **We chose:** work out balances from the expense list each time a group is opened, instead of storing them.
- **Reason:** there is nothing to get out of sync, and at demo scale the calculation is instant.

### Testing: Playwright via MCP

- **We chose:** Playwright driven by the QA sub-agent through the Playwright MCP.
- **Reason:** browser-driven tests catch the real user journey, including signup, login, logout, and protected pages. MCP means the agent drives the browser without us wiring a test framework by hand.

### Build level: MVP, then raised to Prod

- **First build:** MVP. The goal was to show the idea works with real logins and saved data. That version passed QA and is preserved at git tag `mvp-submission`, since the assignment brief asks for MVP.
- **Then:** the product owner asked for a "real production" feel. We applied Sprint Zero's own definition of Prod: validation with visible messages on every form, loading states, recovery screens (load failure with "Try again", crash screen, page not found, session expired), and an error-path test per loop. No new features.
- **Why not more:** security hardening (rate limits, a required token secret), new features (settle up, edit and delete), and deployment were offered and deliberately left out. Each is a separate decision; see "What we'd add next".
- **Contract impact:** no endpoints or response shapes changed. One error message was split out: amounts over $1,000,000.00 now say so, instead of the misleading "Amount must be greater than zero".

## Deviations found during the build

### QA ran through the Playwright library, not the Playwright MCP

- **Planned:** the QA sub-agent drives the browser through the Playwright MCP.
- **What happened:** the MCP was registered and connected, but its browser tools did not load into the build session, and the sub-agents had no shell on this Windows machine. The orchestrator ran the same checks itself with the Playwright library in headless Chromium (`qa/browser.mjs`, 34 checks including 9 Prod error paths), plus contract tests against the API (`qa/api.mjs`, 36 checks). The exact-split browser test caught a real bug on its first run: the frontend's API helper dropped the new `split_type` and `shares` fields, so exact splits were silently saved as equal. Fixed and re-tested green.
- **Impact:** none on what was tested. The auth dance, protected routes, and the core loop were all driven in a real browser.

### New member's zero balance is added on the page, not returned by the API

- **Contract says:** `POST /groups/:id/members` returns only `{ member }`.
- **Frontend does:** adds a balance row of $0.00 ("settled up") for the new member locally, since a new member shares no existing expenses. The next page load gets the same value from the server.
- **Impact:** none; the contract was not changed. If members could ever join existing expenses, the endpoint should return `balances` like the expense endpoint does.

### Internal table name

- The groups table is called `user_groups` because `groups` is a reserved word in SQLite. Internal only; no response field changed.

## What we'd add next

1. **Settle up.** Recording a payment is the natural end of the loop and reuses the same expense-and-share model. Highest value for little work.
2. **Edit and delete expenses.** Mistakes happen, and without this a typo stays in the balances forever.
3. **Equal split among selected members.** Tick who shares an expense and split equally among them, which is quicker than typing $0 for people in the exact-amounts split.
4. **Percentage and share-based splits.** Exact amounts already covers uneven bills; these are convenience on top.
5. **Security hardening before any real deployment.** Require a real token secret outside development, rate-limit login attempts, and add security headers. Not needed on localhost, but required before going online.
6. **Member accounts and invites.** The biggest jump in value, since it makes the group shared, but also the biggest jump in work (email, permissions).
