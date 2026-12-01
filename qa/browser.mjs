import { chromium } from 'playwright';
const W = 'http://localhost:5173';
const shots = process.argv[2];
let pass = 0, fail = 0;
async function step(name, fn) {
  try { await fn(); pass++; console.log('PASS  ' + name); }
  catch (e) { fail++; console.log('FAIL  ' + name + '\n      ' + String(e.message).split('\n')[0]); }
}
const expect = (c, m) => { if (!c) throw new Error(m); };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const email = `aisha${Date.now()}@gmail.com`;
const balanceOf = async (name) => (await page.locator('[data-testid="balances-list"] li', { has: page.locator('.balance-name', { hasText: new RegExp(`^${name}$`) }) }).innerText()).replace(/\s+/g, ' ').trim();
const waitBalance = async (name, text) => { try { await waitBalance0(name, text); } catch (e) { throw new Error(`${name} "${text}" not found; balances: ${(await page.locator('[data-testid="balances-list"]').innerText()).replace(/\s+/g, ' ')}`); } };
const waitBalance0 = async (name, text) => { await page.waitForFunction(([n, t]) => [...document.querySelectorAll('[data-testid="balances-list"] li')].some(li => li.querySelector('.balance-name')?.textContent === n && li.innerText.replace(/\s+/g, ' ').includes(t)), [name, text], { timeout: 5000 }); };

await step('landing page shows SplitLite + Log in + Sign up', async () => {
  await page.goto(W + '/');
  await page.getByText('SplitLite').first().waitFor();
  await page.getByRole('link', { name: 'Sign up' }).or(page.getByRole('button', { name: 'Sign up' })).first().waitFor();
  await page.getByRole('link', { name: 'Log in' }).or(page.getByRole('button', { name: 'Log in' })).first().waitFor();
  await page.screenshot({ path: shots + '/01-landing.png' });
});
await step('protected: /groups redirects to /login when signed out', async () => {
  await page.goto(W + '/groups'); await page.waitForURL('**/login');
});
await step('protected: /groups/1 redirects to /login when signed out', async () => {
  await page.goto(W + '/groups/1'); await page.waitForURL('**/login');
});
await step('signup: short password shows message', async () => {
  await page.goto(W + '/signup');
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('123');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.getByText('Password must be at least 6 characters').waitFor({ timeout: 3000 });
  expect(page.url().endsWith('/signup'), 'left signup');
});
await step('signup: new account lands on /groups with "Your groups" + empty state', async () => {
  await page.getByLabel('Password').fill('goa2026!');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.waitForURL('**/groups');
  await page.getByRole('heading', { name: 'Your groups' }).waitFor();
  await page.getByText('No groups yet. Create your first one above.').waitFor();
});
await step('session persists across reload', async () => {
  await page.reload(); await page.getByRole('heading', { name: 'Your groups' }).waitFor();
  expect(page.url().endsWith('/groups'), 'not on /groups');
});
await step('create group "Goa Trip" -> card with "1 member"', async () => {
  await page.getByLabel('Group name').fill('Goa Trip');
  await page.getByRole('button', { name: 'Create group' }).click();
  const card = page.locator('[data-testid^="group-card-"]', { hasText: 'Goa Trip' });
  await card.waitFor(); expect((await card.innerText()).includes('1 member'), 'no "1 member"');
  await card.click(); await page.waitForURL(/\/groups\/\d+$/);
});
let groupUrl;
await step('group page: only member is "You", empty expenses message', async () => {
  groupUrl = page.url();
  await page.getByRole('heading', { name: 'Goa Trip' }).waitFor();
  const members = await page.locator('[data-testid="members-list"] li').allInnerTexts();
  expect(JSON.stringify(members) === '["You"]', 'members ' + JSON.stringify(members));
  await page.getByText('No expenses yet. Add the first one above.').waitFor();
});
await step('add members Rohan, Priya, Kabir (field clears)', async () => {
  for (const n of ['Rohan', 'Priya', 'Kabir']) {
    await page.getByLabel('Member name').fill(n);
    await page.getByRole('button', { name: 'Add member' }).click();
    await page.locator('[data-testid="members-list"] li', { hasText: n }).waitFor();
    expect(await page.getByLabel('Member name').inputValue() === '', 'field not cleared');
  }
  const opts = await page.getByLabel('Paid by').locator('option').allInnerTexts();
  expect(['You', 'Rohan', 'Priya', 'Kabir'].every(n => opts.includes(n)), 'Paid by options ' + opts);
});
await step('core loop: $120 dinner paid by You -> balances update without reload', async () => {
  await page.getByLabel('Description').fill('Beach dinner');
  await page.getByLabel('Amount').fill('120');
  await page.getByLabel('Paid by').selectOption({ label: 'You' });
  await page.getByRole('button', { name: 'Add expense' }).click();
  await waitBalance('You', 'is owed $90.00');
  for (const n of ['Rohan', 'Priya', 'Kabir']) await waitBalance(n, 'owes $30.00');
  const first = await page.locator('[data-testid="expenses-list"] li').first().innerText();
  expect(first.includes('Beach dinner') && first.includes('$120.00') && first.includes('Paid by You') && first.includes('$30.00 each'), 'expense row: ' + first);
});
await step('core loop: $80 taxi paid by Rohan -> +70 / +30 / -50 / -50', async () => {
  await page.getByLabel('Description').fill('Taxi');
  await page.getByLabel('Amount').fill('80');
  await page.getByLabel('Paid by').selectOption({ label: 'Rohan' });
  await page.getByRole('button', { name: 'Add expense' }).click();
  await waitBalance('You', 'is owed $70.00'); await waitBalance('Rohan', 'is owed $30.00');
  await waitBalance('Priya', 'owes $50.00'); await waitBalance('Kabir', 'owes $50.00');
  const first = await page.locator('[data-testid="expenses-list"] li').first().innerText();
  expect(first.includes('Taxi') && first.includes('Paid by Rohan'), 'newest-first broken: ' + first);
  await page.screenshot({ path: shots + '/02-core-loop.png', fullPage: true });
});
await step('data persists after reload', async () => {
  await page.reload(); await waitBalance('Priya', 'owes $50.00');
  expect((await page.locator('[data-testid="expenses-list"] li').count()) === 2, 'expense count');
});
await step('split defaults to Equally after reload', async () => {
  expect(await page.getByLabel('Split').inputValue() === 'equal', 'not equal');
});
await step('invalid expense (0 amount) is not added', async () => {
  await page.getByLabel('Description').fill('Nothing'); await page.getByLabel('Amount').fill('0');
  await page.getByRole('button', { name: 'Add expense' }).click(); await page.waitForTimeout(600);
  expect((await page.locator('[data-testid="expenses-list"] li').count()) === 2, 'zero expense was added');
});
await step('split defaults to "Equally" and offers "By exact amounts"', async () => {
  expect(await page.getByLabel('Split').inputValue() === 'equal', 'default not equal');
  const opts = await page.getByLabel('Split').locator('option').allInnerTexts();
  expect(JSON.stringify(opts) === '["Equally","By exact amounts"]', 'options ' + opts);
});
await step('exact split that does not add up is rejected', async () => {
  await page.getByLabel('Description').fill('Hotel');
  await page.getByLabel('Amount').fill('200');
  await page.getByLabel('Paid by').selectOption({ label: 'Priya' });
  await page.getByLabel('Split').selectOption({ label: 'By exact amounts' });
  await page.getByLabel('You', { exact: true }).fill('50');
  await page.getByTestId('split-left').filter({ hasText: '$150.00 left to assign' }).waitFor();
  await page.getByRole('button', { name: 'Add expense' }).click();
  await page.getByText('Split amounts must add up to the total').waitFor({ timeout: 3000 });
  expect((await page.locator('[data-testid="expenses-list"] li').count()) === 2, 'bad split was added');
});
await step('exact split $200 hotel (You 50, Rohan 0, Priya 100, Kabir 50) updates balances', async () => {
  await page.getByLabel('Priya', { exact: true }).fill('100');
  await page.getByLabel('Kabir', { exact: true }).fill('50');
  await page.getByTestId('split-left').filter({ hasText: 'Adds up to the total' }).waitFor();
  await page.getByRole('button', { name: 'Add expense' }).click();
  // before: You +70, Rohan +30, Priya -50, Kabir -50. Priya paid 200, owes 100 -> +100 net
  await waitBalance('You', 'is owed $20.00'); await waitBalance('Rohan', 'is owed $30.00');
  await waitBalance('Priya', 'is owed $50.00'); await waitBalance('Kabir', 'owes $100.00');
  const first = await page.locator('[data-testid="expenses-list"] li').first().innerText();
  expect(first.includes('Split by exact amounts · You $50.00, Priya $100.00, Kabir $50.00'), 'row: ' + first);
  expect(await page.getByLabel('Split').inputValue() === 'equal', 'split did not reset');
  await page.screenshot({ path: shots + '/05-exact-split.png', fullPage: true });
});
await step('dashboard card shows "4 members" and "You are owed $20.00"', async () => {
  await page.goto(W + '/groups');
  const t = await page.locator('[data-testid^="group-card-"]', { hasText: 'Goa Trip' }).innerText();
  expect(t.includes('4 members') && t.includes('You are owed $20.00'), 'card: ' + t);
});
await step('log out -> /login, then /groups redirects to /login', async () => {
  await page.getByRole('button', { name: 'Log out' }).click(); await page.waitForURL('**/login');
  await page.goto(W + '/groups'); await page.waitForURL('**/login');
});
await step('login: wrong password shows "Invalid email or password"', async () => {
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('nope123');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByText('Invalid email or password').waitFor({ timeout: 3000 });
});
await step('login: correct password -> /groups with own group', async () => {
  await page.getByLabel('Password').fill('goa2026!');
  await page.getByRole('button', { name: 'Log in' }).click(); await page.waitForURL('**/groups');
  await page.locator('[data-testid^="group-card-"]', { hasText: 'Goa Trip' }).waitFor();
});
await step('signup with existing email shows "Email already registered"', async () => {
  await page.getByRole('button', { name: 'Log out' }).click(); await page.waitForURL('**/login');
  await page.goto(W + '/signup');
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('goa2026!');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.getByText('Email already registered').waitFor({ timeout: 3000 });
});
await step('demo login sees Goa Trip + Flat 4B; other user group is "Group not found"', async () => {
  await page.goto(W + '/login');
  await page.getByLabel('Email').fill('demo@splitlite.app'); await page.getByLabel('Password').fill('demo1234');
  await page.getByRole('button', { name: 'Log in' }).click(); await page.waitForURL('**/groups');
  await page.locator('[data-testid^="group-card-"]', { hasText: 'Goa Trip' }).waitFor();
  await page.locator('[data-testid^="group-card-"]', { hasText: 'Flat 4B' }).waitFor();
  await page.screenshot({ path: shots + '/03-demo-dashboard.png' });
  await page.goto(groupUrl); await page.getByRole('heading', { name: 'Group not found' }).waitFor();
});
await step('demo Goa Trip page renders balances + expenses', async () => {
  await page.goto(W + '/groups');
  await page.locator('[data-testid^="group-card-"]', { hasText: 'Goa Trip' }).click();
  await page.locator('[data-testid="expenses-list"] li').first().waitFor();
  await page.screenshot({ path: shots + '/04-demo-goa.png', fullPage: true });
});
await step('no uncaught page errors', async () => { expect(errors.length === 0, errors.join(' | ')); });

// ---------- Prod level: error paths (one or more per loop) ----------
const API = 'http://localhost:3001';
const expenseCount = () => page.locator('[data-testid="expenses-list"] li').count();
await step('ERR validation: blank member name shows "Member name is required"', async () => {
  await page.getByRole('button', { name: 'Add member' }).click();
  await page.getByText('Member name is required').waitFor({ timeout: 3000 });
});
await step('ERR validation: blank description / zero / >$1M amount show messages, nothing saved', async () => {
  const before = await expenseCount();
  await page.getByRole('button', { name: 'Add expense' }).click();
  await page.getByText('Description is required').waitFor({ timeout: 3000 });
  await page.getByLabel('Description').fill('Villa deposit');
  await page.getByLabel('Amount').fill('0');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await page.getByText('Amount must be greater than zero').waitFor({ timeout: 3000 });
  await page.getByLabel('Amount').fill('2000000');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await page.getByText('Amount must be $1,000,000.00 or less').waitFor({ timeout: 3000 });
  expect(await expenseCount() === before, 'an invalid expense was saved');
});
await step('ERR network: add expense while server unreachable shows message, nothing added', async () => {
  const before = await expenseCount();
  await page.route(`${API}/groups/*/expenses`, (r) => r.abort());
  await page.getByLabel('Amount').fill('45');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await page.getByText('Could not reach the server. Please try again.').waitFor({ timeout: 3000 });
  expect(await expenseCount() === before, 'expense appeared despite failure');
  expect(await page.getByLabel('Description').inputValue() === 'Villa deposit', 'form was cleared on failure');
  await page.unroute(`${API}/groups/*/expenses`);
});
await step('ERR load failure: dashboard shows error + "Try again" recovers', async () => {
  await page.route(`${API}/groups`, (r) => r.abort());
  await page.goto(W + '/groups');
  await page.getByTestId('load-error').waitFor();
  await page.getByText('Could not reach the server. Please try again.').waitFor();
  await page.screenshot({ path: shots + '/06-load-error.png' });
  await page.unroute(`${API}/groups`);
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.locator('[data-testid^="group-card-"]', { hasText: 'Goa Trip' }).waitFor();
});
await step('ERR crash: malformed data shows "Something went wrong" screen, not a blank page', async () => {
  await page.route(`${API}/groups`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"groups":"oops"}' }));
  await page.goto(W + '/groups');
  await page.getByTestId('crash-screen').waitFor();
  await page.getByRole('button', { name: 'Reload page' }).waitFor();
  await page.unroute(`${API}/groups`);
  await page.getByRole('button', { name: 'Reload page' }).click();
  await page.getByRole('heading', { name: 'Your groups' }).waitFor();
});
await step('ERR unknown URL shows "Page not found"', async () => {
  await page.goto(W + '/no-such-page');
  await page.getByRole('heading', { name: 'Page not found' }).waitFor();
});
await step('ERR expired session: bad token -> /login with "Your session has expired" notice', async () => {
  await page.evaluate(() => localStorage.setItem('splitlite_token', 'expired.or.tampered'));
  await page.goto(W + '/groups');
  await page.waitForURL('**/login');
  await page.getByText('Your session has expired. Please log in again.').waitFor({ timeout: 3000 });
  await page.screenshot({ path: shots + '/07-session-expired.png' });
});
await step('ERR login validation: bad email shows "Enter a valid email"', async () => {
  await page.getByLabel('Email').fill('not-an-email'); await page.getByLabel('Password').fill('whatever');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByText('Enter a valid email').waitFor({ timeout: 3000 });
});
await step('ERR blank group name shows "Group name is required"', async () => {
  await page.getByLabel('Email').fill('demo@splitlite.app'); await page.getByLabel('Password').fill('demo1234');
  await page.getByRole('button', { name: 'Log in' }).click(); await page.waitForURL('**/groups');
  await page.locator('[data-testid^="group-card-"]', { hasText: 'Flat 4B' }).waitFor();
  const before = await page.locator('[data-testid^="group-card-"]').count();
  await page.getByRole('button', { name: 'Create group' }).click();
  await page.getByText('Group name is required').waitFor({ timeout: 3000 });
  expect(await page.locator('[data-testid^="group-card-"]').count() === before, 'blank group created');
});
console.log(`\n${pass}/${pass + fail} browser checks passed`);
await browser.close();
