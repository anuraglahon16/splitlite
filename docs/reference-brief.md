# Reference brief — Splitwise

**Company URL:** https://www.splitwise.com
**Repo URL:** not provided
**Language(s):** n/a

Sources: Splitwise App Store listing (apps.apple.com/us/app/splitwise/id458023433), MoneyCrashers Splitwise review (moneycrashers.com/splitwise-review/), and the public splitwise.com product site. No public source repo exists, so the data model below is inferred from the product's behaviour, not read from code.

---

## What it does

Splitwise keeps track of shared expenses between people who spend money together, such as roommates splitting rent and bills, friends on a trip, couples, or colleagues ordering lunch. Instead of settling up after every purchase, each person logs what they paid and how it should be split, and Splitwise keeps a running balance of who owes whom. People settle the net amount later, in one payment, rather than dozens of small ones.

## Core user flow

1. A user signs up and creates a group for a shared situation, for example "Goa Trip" or "Flat 4B".
2. They add the people they share costs with to the group.
3. Someone pays for something, such as a $120 dinner, and adds it as an expense: description, amount, who paid, and how it is split (equally by default).
4. Splitwise recalculates every member's balance in the group. The payer is "owed" the others' shares, and each other member "owes" their share.
5. As more expenses are added, balances net out, and the group page always shows the current figure for each person.
6. Eventually members "settle up" by recording a payment, which brings balances back to zero.

## How it works (high level)

- Every expense records one or more payers and one or more participants with a share each. Balances are not stored as such but derived by summing what each person paid minus what each person owes across all expenses and payments.
- Groups are containers for expenses. A person's overall balance with a friend is the sum across all shared groups plus non-group expenses.
- "Simplify debts" rewrites the set of who-owes-whom into the smallest number of payments that clears every balance.
- Data syncs across the web app and native iOS and Android apps, and entries can be made offline and synced later.

## Feature inventory

| Feature | What it does |
|---------|--------------|
| Accounts and login | Email/password signup and login, plus Google and Apple sign-in |
| Groups | Named containers for shared expenses (trip, home, couple, other) with a group type and cover image |
| Group members | Add people by name, email, or phone. They're invited by email or SMS and get their own account |
| Friends list | Track one-to-one balances with individual friends outside any group |
| Add expense | Description, amount, date, payer, and split among chosen participants |
| Equal split | Divide an expense evenly among participants (the default) |
| Unequal splits | Split by exact amounts, percentages, or shares |
| Itemised split | Assign individual line items on a bill to different people |
| Multiple payers | One expense paid by more than one person |
| Group balances | Each member's net position in the group ("owes $30", "is owed $90") |
| Overall balance | Your total owed or owing across all groups and friends |
| Simplify debts | Reduces the group's debts to the minimum number of payments |
| Settle up | Record a cash payment, or pay through PayPal or Venmo integrations |
| Edit and delete expenses | Change or remove an expense, with edit history |
| Comments | Discussion thread on each expense |
| Receipt photos | Attach an image of a receipt to an expense |
| Categories | Tag expenses (food, rent, utilities, transport) with icons |
| Recurring expenses | Repeat an expense weekly or monthly (e.g. rent) |
| Multiple currencies | Log expenses in any currency; Pro adds conversion |
| Search | Search past expenses (Pro) |
| Charts and totals | Spending breakdowns by category and over time (Pro) |
| CSV export | Download a group's expenses |
| Activity feed | Timeline of every change across your groups |
| Notifications | Email and push alerts when expenses are added or changed |
| Reminders | Nudge a friend to pay what they owe |
| Card transaction import | Pull purchases in from a linked US bank card (Pro) |
| Offline mode | Add expenses without a connection; sync later |
| Default group split | Set a default unequal split for a group (Pro) |
| Ads and daily limit | Free tier shows ads and caps new expenses per day (reported as 3 to 4) |

## Data model (if repo provided)

No repo provided. Inferred from behaviour:

- **User** has many group memberships and friendships.
- **Group** has many members (users) and many expenses.
- **Expense** belongs to a group (or to a friendship), has a total, a date, a description, and a list of per-user shares (paid amount and owed amount).
- **Payment** (settle-up) is a special expense that moves money from one user to another.
- **Balance** is derived: for each user, sum of paid minus sum of owed across expenses and payments.

## Key files and folders (if repo provided)

No repo provided.

| Path | What it does |
|------|--------------|
| n/a | n/a |

## Who it's for

The person setting it up is whoever organises the shared spending, such as the friend who books the trip or the roommate who pays the utilities, and creates the group. End users are everyone in the group, who add their own expenses and check what they owe.

## Things worth flagging

- Balance maths is the heart of the product. Rounding matters: a $100 bill split three ways must still add up to exactly $100, so storing money as whole cents and assigning leftover cents deterministically is essential.
- In the real product every member is a real account, which forces invites, email delivery, and permissions. A single-user MVP can treat members as plain names inside a group and still prove the balance logic.
- Balances are derived from expenses, not stored. Recomputing on read keeps the data consistent with no sync bugs, and is cheap at MVP scale.
- Most of the visible feature surface (splits, currencies, settle-up, simplify debts, receipts) layers onto the same expense-and-share model, so a clean core model makes later features cheap to add.
- No AI or LLM integration was found in the product.
