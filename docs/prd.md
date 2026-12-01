# SplitLite — PRD

_Built with Sprint Zero. Reference: Splitwise. Level: Prod (raised from MVP; see section 6b)._

## 1. Problem statement

When friends, roommates, or travel companions share costs, someone always ends up keeping a messy spreadsheet or a chain of chat messages to work out who owes what. People forget who paid for dinner, mis-divide the total, and argue at the end of the trip. SplitLite gives one person a simple place to log shared expenses for a group and always see each member's correct net balance, so the group can settle up once, with no disputes.

## 2. Goals

- Enable a new user to sign up, create a group with three or more members, and log their first expense in under two minutes.
- Enable a user to see every member's correct net balance immediately after adding an expense, with no page refresh or manual calculation.
- Guarantee balances in a group always net to exactly zero (every cent owed is a cent someone is owed).
- Let a first-time viewer understand the product from the demo account in under 30 seconds.

## 3. Non-goals

From the scope excludes:

- Members are not real user accounts. They are names inside a group, and only the group's creator logs in to see it.
- No invites, email, or SMS notifications.
- No percentage, share-based, or itemised splits. Expenses split equally among all members by default, or by exact dollar amounts per member.
- No settle-up or recording payments.
- No debt simplification.
- No multiple currencies or conversion; everything is in US dollars.
- No receipt photos or file uploads.
- No comments on expenses.
- No recurring expenses.
- No expense categories or icons.
- No editing or deleting expenses (add-only).
- No activity feed.
- No friends list outside of groups.
- No charts, reports, or spending totals.
- No search or filters.
- No CSV export.
- No payment integrations (PayPal, Venmo).
- No mobile app.
- No dark mode or theming.
- No account settings or profile pictures.
- No password reset.

Also out of scope at this level, from the reference: multiple payers on one expense, expenses outside a group, overall cross-group balance, offline mode, reminders, card transaction import, ads, and daily expense limits.

## 4. Users & use cases

Aisha is organising a four-day trip to Goa with three friends. She signs up, creates a "Goa Trip" group, and adds Rohan, Priya, and Kabir. When she pays $120 for the first night's dinner, she logs it as an expense paid by her. The group page instantly shows that Rohan, Priya, and Kabir each owe $30 and she is owed $90. Later Rohan pays $80 for a taxi, and every balance updates.

Marcus shares a flat with two roommates and is tired of tracking the utility bills in a notes app. He creates a "Flat 4B" group, logs the electricity bill he paid and the internet bill his roommate paid, and can see at a glance who owes whom at the end of the month.

A reviewer watching the demo logs in with the demo account and lands on a dashboard that already has two realistic groups full of expenses, so they can see balances working without typing anything.

## 5. User stories

### Must-have

- As a new user, I want to sign up with email and password so that I can access the product.
- As a returning user, I want to log in so that I can see my own data.
- As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.
- As a signed-in user, I want to log out so that my session ends.
- As a signed-in user, I want to see a list of my groups so that I can pick the one I'm working on.
- As a signed-in user, I want to create a group with a name so that I can track a shared situation.
- As a group owner, I want to add members to the group by name so that I can split expenses with them.
- As a group owner, I want to add an expense with a description, an amount, and who paid, split equally among all members, so that the cost is shared fairly.
- As a group owner, I want to optionally split an expense by exact amounts per member (equal is the default) so that uneven costs like rent for a bigger room are shared correctly.
- As a group owner, I want to see each member's net balance on the group page, updated immediately after each new expense, so that I know who owes what.
- As a group owner, I want to see the list of expenses in a group so that I can check what has been logged.

### Should-have

- As a visitor, I want a simple landing page that explains the product with a "Log in" and "Sign up" button so that I know what it is before I sign up.
- As a group owner, I want each expense to show what each person's share was so that the equal split is transparent.
- As a group owner, I want to see an empty-state message on a group with no expenses so that I know what to do next.

### Nice-to-have

- As a group owner, I want to split an expense by percentage or shares.
- As a group owner, I want to record a settle-up payment.
- As a group owner, I want to edit or delete an expense I logged by mistake.
- As a user, I want to invite members by email so they can see the group too.
- As a user, I want to see my overall balance across all groups.

## 6. Acceptance criteria

**Sign up.** Given a visitor on the signup page, when they submit a new email and a password of at least 6 characters, then an account is created, they are signed in, and they land on the groups dashboard. Given an email that is already registered, when they submit, then an error message "Email already registered" is shown and no account is created.

**Log in.** Given a registered user on the login page, when they submit the correct email and password, then they land on the groups dashboard. Given a wrong password, when they submit, then an "Invalid email or password" message appears and they stay on the login page.

**Session persists.** Given a signed-in user on the dashboard, when they reload the page, then they remain signed in and still see their groups.

**Log out.** Given a signed-in user, when they click "Log out", then they are returned to the login page, and visiting the dashboard URL redirects them back to login.

**Protected pages.** Given a visitor who is not signed in, when they visit the dashboard or any group URL directly, then they are redirected to the login page.

**List groups.** Given a signed-in user, when they open the dashboard, then they see only the groups they created, each with its name and member count. Another user's groups never appear.

**Create a group.** Given a signed-in user on the dashboard, when they enter a group name and submit, then the group is saved, appears in the list, and the user is automatically its first member, shown as "You".

**Add members.** Given a group owner on a group page, when they type a member name and click "Add member", then the name appears in the member list and persists after reload. A blank name is rejected.

**Add an expense.** Given a group with at least two members, when the owner enters a description, an amount, and selects who paid, and submits, then the expense appears at the top of the expense list with its amount, payer, and date, and persists after reload. Each member's share equals the amount divided by the number of members, with any leftover cents assigned to the first members so the shares add up to the exact amount.

**Split by exact amounts.** Given a group owner adding an expense, the "Split" choice defaults to "Equally". When they choose "By exact amounts", an amount box appears for each member with a running "$X.XX left to assign" message. When the boxes add up to the total, the expense is saved with those shares (a member left at $0 doesn't share it). If they don't add up, "Split amounts must add up to the total" is shown and nothing is saved.

**See balances.** Given a group with expenses, when the owner views the group page, then each member shows a net balance: "owes $X" (in red) if they owe, "is owed $X" (in green) if owed, or "settled up" if zero. After adding a new expense, the balances update without a manual refresh. The balances across all members always sum to zero.

**List expenses.** Given a group with expenses, when the owner opens it, then expenses are listed newest first, each with description, amount, payer name, and date.

## 6b. Prod-level error paths

Every Must-have story also has an error path:

- **Sign up / log in.** An invalid email shows "Enter a valid email"; a blank password shows "Enter your password". The button reads "Creating account…" / "Logging in…" and is disabled while the request runs, so a double click can't submit twice.
- **Session.** If a stored session is no longer valid (expired or tampered), the user is sent to the login page with "Your session has expired. Please log in again." The same happens if it expires mid-use.
- **Protected pages.** An unknown URL shows "Page not found" with a link home instead of a blank screen.
- **Groups list and group page.** If data can't load (server down, no connection), the page shows "Could not reach the server. Please try again." with a "Try again" button that reloads only the data.
- **Create a group / add a member.** A blank name shows "Group name is required" / "Member name is required" and nothing is saved.
- **Add an expense.** A blank description, a zero or negative amount, or an amount over $1,000,000.00 each show a specific message and nothing is saved. A negative exact-split amount shows "Split amounts can't be negative". If the request fails, the message is shown and the form keeps what the user typed so they can retry.
- **Unexpected crash.** Any rendering error shows a "Something went wrong" screen with "Reload page" and "Go to your groups", never a blank page.

## 7. Risks & assumptions

**Risks**

- Rounding errors in the balance maths would break trust in the core loop. Money must be stored as whole cents (integers) in SQLite, never as decimals.
- Data is stored in a local SQLite file, so it lives on one machine only. Fine for a demo, not for real multi-device use.
- The login token is signed with a built-in development secret by default. Acceptable for a local demo; it must be replaced before any real deployment.

**Assumptions**

- [ASSUMPTION] All amounts are in US dollars.
- [ASSUMPTION] Every expense is split equally among all current members of the group at the moment it is added. Members added later do not share earlier expenses.
- [ASSUMPTION] The group creator is automatically a member, displayed as "You".
- [ASSUMPTION] Members can be added but not removed or renamed.
- [ASSUMPTION] An expense amount must be greater than zero and at most $1,000,000.

## 8. Open questions

- Should a member who was added after an expense see "settled up" for that expense, or be excluded entirely from its history? Current answer: excluded; their balance only reflects expenses added after they joined.
- Should the dashboard show each group's balance for "You"? Useful, but not required by the core loop; treated as a should-have if cheap.

## 9. Success metrics

- **Leading:** a reviewer can complete signup, group creation, two members, and one expense in a single session without guidance.
- **Leading:** QA's browser test of the core loop passes on a clean build.
- **Lagging:** in a demo, the balances shown match a hand calculation for every seeded and newly added expense, every time.
