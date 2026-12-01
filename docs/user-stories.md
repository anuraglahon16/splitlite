# User stories

_Level: Prod (raised from MVP). Expanded from `docs/prd.md`. Error-path criteria for every Must-have story are in "Error paths (Prod level)" below._

Routes used throughout: `/` (landing), `/signup`, `/login`, `/groups` (dashboard, protected), `/groups/:id` (group page, protected). Money is shown as `$` with two decimals, e.g. `$30.00`.

## Must-have

### Story 1 — Sign up

**Story:** As a new user, I want to sign up with email and password so that I can access the product.

**Acceptance criteria:**

- Given a visitor on `/signup`, when they see the page, then there is an "Email" field, a "Password" field, and a "Sign up" button.
- Given a visitor on `/signup`, when they enter a new email and a password of at least 6 characters and click "Sign up", then they are taken to `/groups` and the heading "Your groups" is visible.
- Given a visitor on `/signup`, when they enter an email that is already registered and click "Sign up", then the message "Email already registered" is visible and they stay on `/signup`.
- Given a visitor on `/signup`, when they enter a password shorter than 6 characters, then the message "Password must be at least 6 characters" is visible and no account is created.

**Priority:** Must-have
**Effort:** Small

### Story 2 — Log in

**Story:** As a returning user, I want to log in so that I can see my own data.

**Acceptance criteria:**

- Given a visitor on `/login`, when they see the page, then there is an "Email" field, a "Password" field, and a "Log in" button.
- Given a registered user on `/login`, when they enter the correct email and password and click "Log in", then they are taken to `/groups` and see their own groups.
- Given a registered user on `/login`, when they enter a wrong password and click "Log in", then the message "Invalid email or password" is visible and they stay on `/login`.
- Given the seeded demo user `demo@splitlite.app` / `demo1234`, when they log in, then the dashboard shows the groups "Goa Trip" and "Flat 4B".

**Priority:** Must-have
**Effort:** Small

### Story 3 — Session persists across reload

**Story:** As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.

**Acceptance criteria:**

- Given a signed-in user on `/groups`, when they reload the page, then they are still on `/groups` and the heading "Your groups" is visible.
- Given a signed-in user on `/groups/:id`, when they reload the page, then they still see that group's name and balances.

**Priority:** Must-have
**Effort:** Small

### Story 4 — Log out

**Story:** As a signed-in user, I want to log out so that my session ends.

**Acceptance criteria:**

- Given a signed-in user on any protected page, when they look at the header, then a "Log out" button is visible.
- Given a signed-in user, when they click "Log out", then they are taken to `/login`.
- Given a user who just logged out, when they visit `/groups` directly, then they are redirected to `/login`.

**Priority:** Must-have
**Effort:** Small

### Story 5 — Protected pages redirect visitors

**Story:** As the product owner, I want group pages hidden from visitors so that only signed-in users see their data.

**Acceptance criteria:**

- Given a visitor who is not signed in, when they visit `/groups`, then they are redirected to `/login`.
- Given a visitor who is not signed in, when they visit `/groups/1`, then they are redirected to `/login`.
- Given a request to the API with no token or an invalid token, when it calls `GET /groups`, then the response is `401`.

**Priority:** Must-have
**Effort:** Small

### Story 6 — See my groups

**Story:** As a signed-in user, I want to see a list of my groups so that I can pick the one I'm working on.

**Acceptance criteria:**

- Given a signed-in user with groups, when they open `/groups`, then each group is shown as a card with its name and member count (e.g. "4 members"), and clicking the card opens `/groups/:id`.
- Given a signed-in user with no groups, when they open `/groups`, then the message "No groups yet. Create your first one above." is visible.
- Given two users, when user A opens `/groups`, then none of user B's groups appear.

**Priority:** Must-have
**Effort:** Small

### Story 7 — Create a group

**Story:** As a signed-in user, I want to create a group with a name so that I can track a shared situation.

**Acceptance criteria:**

- Given a signed-in user on `/groups`, when they see the page, then there is a "Group name" field and a "Create group" button.
- Given a signed-in user on `/groups`, when they type "Ski Weekend" into "Group name" and click "Create group", then a card named "Ski Weekend" with "1 member" appears in the list.
- Given the new group, when the user opens it, then the member list contains exactly one member, "You".
- Given an empty "Group name", when the user clicks "Create group", then no group is created.

**Priority:** Must-have
**Effort:** Small

### Story 8 — Add members by name

**Story:** As a group owner, I want to add members to the group by name so that I can split expenses with them.

**Acceptance criteria:**

- Given a group owner on `/groups/:id`, when they see the page, then there is a "Member name" field and an "Add member" button.
- Given the owner types "Priya" into "Member name" and clicks "Add member", then "Priya" appears in the "Members" list and the field is cleared.
- Given a member was added, when the owner reloads the page, then the member is still in the list.
- Given an empty "Member name", when the owner clicks "Add member", then no member is added.

**Priority:** Must-have
**Effort:** Small

### Story 9 — Add an expense split equally

**Story:** As a group owner, I want to add an expense with a description, an amount, and who paid, split equally among all members, so that the cost is shared fairly.

**Acceptance criteria:**

- Given a group owner on `/groups/:id`, when they see the page, then there is a "Description" field, an "Amount" field, a "Paid by" dropdown listing every member, and an "Add expense" button.
- Given a group with members You, Rohan, Priya, and Kabir, when the owner enters "Beach dinner", amount "120", selects "You" as payer, and clicks "Add expense", then "Beach dinner" appears at the top of the "Expenses" list showing "$120.00" and "Paid by You".
- Given the expense was added, when the owner reloads the page, then it is still listed.
- Given a group of three members, when an expense of $100.00 is added, then the shares are $33.34, $33.33, and $33.33 (first member gets the extra cent) and they add up to exactly $100.00.
- Given an amount of 0, a negative amount, or a blank description, when the owner clicks "Add expense", then no expense is added.

**Priority:** Must-have
**Effort:** Medium

### Story 9b — Split by exact amounts

**Story:** As a group owner, I want to choose how much each member pays for an expense, with an equal split as the default, so that uneven costs are shared correctly.

**Acceptance criteria:**

- Given a group owner on `/groups/:id`, when they see the expense form, then there is a "Split" dropdown with the options "Equally" (selected by default) and "By exact amounts".
- Given "Split" is "Equally", when the owner adds an expense, then it behaves exactly as in Story 9.
- Given the owner selects "By exact amounts", then an amount box labelled with each member's name appears, plus a line reading "$X.XX left to assign" that updates as they type ("Adds up to the total" when it matches, "$X.XX over the total" when it's too much).
- Given a group with You, Meera, and Arjun and no expenses, when the owner enters "December rent", amount "900", paid by You, split by exact amounts You 400, Meera 250, Arjun 250, and clicks "Add expense", then the balances read: You "is owed $500.00", Meera "owes $250.00", Arjun "owes $250.00", and the expense row reads "Split by exact amounts · You $400.00, Meera $250.00, Arjun $250.00".
- Given exact amounts that don't add up to the total, when the owner clicks "Add expense", then the message "Split amounts must add up to the total" is visible and no expense is added.
- Given a member left at $0 in an exact split, then that member does not appear in the expense's split and their balance doesn't change.
- Given an expense was just added, then the "Split" dropdown resets to "Equally".

**Priority:** Must-have
**Effort:** Medium

### Story 10 — See balances update immediately

**Story:** As a group owner, I want to see each member's net balance on the group page, updated immediately after each new expense, so that I know who owes what.

**Acceptance criteria:**

- Given a group page, when it loads, then a "Balances" section lists every member with one of: "is owed $X.XX" (green), "owes $X.XX" (red), or "settled up".
- Given a new group with You, Rohan, Priya, and Kabir and no expenses, when the owner adds "Beach dinner" for $120 paid by You, then without reloading the balances read: You "is owed $90.00", Rohan "owes $30.00", Priya "owes $30.00", Kabir "owes $30.00".
- Given that state, when the owner adds "Taxi" for $80 paid by Rohan, then without reloading the balances read: You "is owed $70.00", Rohan "is owed $30.00", Priya "owes $50.00", Kabir "owes $50.00".
- Given any group, when balances are shown, then the amounts owed and owed-to sum to zero.

**Priority:** Must-have
**Effort:** Medium

### Story 11 — See the expense list

**Story:** As a group owner, I want to see the list of expenses in a group so that I can check what has been logged.

**Acceptance criteria:**

- Given a group with expenses, when the owner opens `/groups/:id`, then the "Expenses" list shows every expense newest first, each with description, amount, "Paid by [name]", and date.
- Given a group with no expenses, when the owner opens it, then the message "No expenses yet. Add the first one above." is visible.

**Priority:** Must-have
**Effort:** Small

## Error paths (Prod level)

Each line is driven by `qa/browser.mjs`. Network failures and crashes are simulated by intercepting API requests in the browser.

- **Stories 1–2 (sign up, log in).** Given `/login`, when the email is "not-an-email" and "Log in" is clicked, then "Enter a valid email" is visible. While a request is in flight the button reads "Logging in…" / "Creating account…" and is disabled.
- **Story 3 (session).** Given a stored token that the server rejects, when the user opens `/groups`, then they land on `/login` and "Your session has expired. Please log in again." is visible.
- **Story 5 (protected pages).** Given any unknown URL such as `/no-such-page`, then the heading "Page not found" is visible.
- **Story 6 (see my groups).** Given the server can't be reached, when `/groups` loads, then "Could not reach the server. Please try again." and a "Try again" button are visible; when the server is back and "Try again" is clicked, then the group cards appear.
- **Story 7 (create a group).** Given an empty "Group name", when "Create group" is clicked, then "Group name is required" is visible and no card is added.
- **Story 8 (add members).** Given an empty "Member name", when "Add member" is clicked, then "Member name is required" is visible.
- **Stories 9 and 9b (add an expense).** Given an empty "Description", then "Description is required"; given amount 0, then "Amount must be greater than zero"; given amount 2000000, then "Amount must be $1,000,000.00 or less"; in each case the expense list doesn't change. Given the server can't be reached when "Add expense" is clicked, then "Could not reach the server. Please try again." is visible, no expense is added, and the description stays filled in.
- **All pages (crash).** Given the API returns malformed data, then a "Something went wrong" screen with a "Reload page" button is visible instead of a blank page; after the data is fixed, "Reload page" restores the app.

## Should-have

### Story 12 — Landing page

**Story:** As a visitor, I want a simple landing page that explains the product so that I know what it is before I sign up.

**Acceptance criteria:**

- Given a visitor on `/`, when the page loads, then the product name "SplitLite", a one-line description, and "Log in" and "Sign up" buttons are visible.
- Given a visitor on `/`, when they click "Log in", then they are taken to `/login`; when they click "Sign up", then they are taken to `/signup`.
- Given a signed-in user, when they visit `/`, then they are taken to `/groups`.

**Priority:** Should-have
**Effort:** Small

### Story 13 — Show each person's share

**Story:** As a group owner, I want each expense to show what each person's share was so that the equal split is transparent.

**Acceptance criteria:**

- Given an expense of $120.00 in a four-member group, when it is shown in the list, then it reads "Split equally · $30.00 each".
- Given an uneven split like $100.00 among three, when it is shown, then it reads "Split equally · ~$33.33 each".

**Priority:** Should-have
**Effort:** Small

### Story 14 — Your balance on the dashboard

**Story:** As a signed-in user, I want to see my own balance for each group on the dashboard so that I know where I stand without opening each group.

**Acceptance criteria:**

- Given the demo user on `/groups`, when the page loads, then each group card shows "You are owed $X.XX", "You owe $X.XX", or "Settled up".

**Priority:** Should-have
**Effort:** Small

## Nice-to-have

- As a group owner, I want to split an expense by percentage or shares.
- As a group owner, I want to record a settle-up payment.
- As a group owner, I want to edit or delete an expense I logged by mistake.
- As a user, I want to invite members by email so they can see the group too.
- As a user, I want to see my overall balance across all groups.

## Edge cases to discuss

- An amount with more than two decimals (e.g. "10.005") should be rounded to the nearest cent before saving.
- A group with only one member ("You"): adding an expense is allowed, and your balance stays "settled up" because you owe the whole amount to yourself.
- Two members with the same name ("Priya" twice) are allowed; they're separate members with separate ids. The "Paid by" dropdown shows them in the order they were added.
- Visiting `/groups/:id` for a group owned by another user or a non-existent group shows "Group not found" with a link back to `/groups` (the API returns 404).

## Questions for the team

1. Should the dashboard show your balance per group (Story 14) in the first build, or only if time allows? Current plan: build it, since it is cheap and makes the demo better.
