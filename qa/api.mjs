const B = 'http://localhost:3001';
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${cond ? '' : extra}`); };
async function call(method, path, body, token) {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
const email = `qa${Date.now()}@test.dev`;
let r = await call('POST', '/auth/signup', { email, password: 'secret1' });
ok('signup 201 + token + user', r.s === 201 && r.j.access_token && r.j.user.email === email && !r.j.user.password_hash, JSON.stringify(r));
const t = r.j.access_token;
r = await call('POST', '/auth/signup', { email, password: 'secret1' });
ok('dup signup 409 msg', r.s === 409 && r.j.message === 'Email already registered', JSON.stringify(r));
r = await call('POST', '/auth/signup', { email: 'x' + email, password: '123' });
ok('short pw 400', r.s === 400 && r.j.message === 'Password must be at least 6 characters', JSON.stringify(r));
r = await call('POST', '/auth/login', { email, password: 'wrong!!' });
ok('bad login 401 msg', r.s === 401 && r.j.message === 'Invalid email or password', JSON.stringify(r));
r = await call('POST', '/auth/login', { email: 'demo@splitlite.app', password: 'demo1234' });
ok('demo login 200', r.s === 200 && r.j.access_token, JSON.stringify(r));
const demo = r.j.access_token;
r = await call('GET', '/auth/me', null, t);
ok('me 200', r.s === 200 && r.j.user.email === email);
r = await call('GET', '/groups');
ok('groups no token 401', r.s === 401);
r = await call('GET', '/groups', null, 'garbage');
ok('groups bad token 401', r.s === 401);
r = await call('GET', '/groups', null, demo);
const names = r.j.groups.map(g => g.name);
ok('demo groups', names.includes('Goa Trip') && names.includes('Flat 4B'), JSON.stringify(names));
const demoGroupId = r.j.groups[0].id;
// sum to zero across demo groups
for (const g of r.j.groups) { const d = await call('GET', '/groups/' + g.id, null, demo); ok(`demo ${g.name} sums 0 & my_balance matches`, d.j.balances.reduce((a, b) => a + b.balance_cents, 0) === 0 && d.j.balances.find(b => b.member_id === d.j.members.find(m => m.is_self).id).balance_cents === g.my_balance_cents); }
r = await call('GET', '/groups', null, t);
ok('new user empty groups', r.s === 200 && r.j.groups.length === 0);
r = await call('GET', '/groups/' + demoGroupId, null, t);
ok('other user group 404', r.s === 404 && r.j.message === 'Group not found');
r = await call('POST', '/groups', { name: '  ' }, t);
ok('blank group 400', r.s === 400);
r = await call('POST', '/groups', { name: 'Goa Test' }, t);
ok('create group 201', r.s === 201 && r.j.group.member_count === 1 && r.j.group.my_balance_cents === 0, JSON.stringify(r));
const gid = r.j.group.id;
let g = await call('GET', '/groups/' + gid, null, t);
ok('You auto-member', g.j.members.length === 1 && g.j.members[0].name === 'You' && g.j.members[0].is_self === true, JSON.stringify(g.j.members));
const you = g.j.members[0].id;
const ids = {};
for (const n of ['Rohan', 'Priya', 'Kabir']) { r = await call('POST', `/groups/${gid}/members`, { name: n }, t); ok('add ' + n, r.s === 201 && r.j.member.name === n && r.j.member.is_self === false); ids[n] = r.j.member.id; }
r = await call('POST', `/groups/${gid}/members`, { name: '' }, t);
ok('blank member 400', r.s === 400);
r = await call('POST', `/groups/${gid}/expenses`, { description: 'Beach dinner', amount_cents: 12000, paid_by_member_id: you }, t);
ok('expense 201 + balances', r.s === 201 && r.j.expense.split_count === 4 && JSON.stringify(r.j.balances.map(b => b.balance_cents)) === '[9000,-3000,-3000,-3000]', JSON.stringify(r.j));
r = await call('POST', `/groups/${gid}/expenses`, { description: 'Taxi', amount_cents: 8000, paid_by_member_id: ids.Rohan }, t);
ok('second expense balances', JSON.stringify(r.j.balances.map(b => b.balance_cents)) === '[7000,3000,-5000,-5000]', JSON.stringify(r.j.balances));
r = await call('POST', `/groups/${gid}/expenses`, { description: 'Too much', amount_cents: 100000001, paid_by_member_id: you }, t);
ok('over $1M 400 with its own message', r.s === 400 && r.j.message === 'Amount must be $1,000,000.00 or less', JSON.stringify(r));
for (const [body, label] of [[{ description: 'x', amount_cents: 0, paid_by_member_id: you }, 'zero amt'], [{ description: '', amount_cents: 100, paid_by_member_id: you }, 'blank desc'], [{ description: 'x', amount_cents: 100, paid_by_member_id: 999999 }, 'bad payer']]) { r = await call('POST', `/groups/${gid}/expenses`, body, t); ok(label + ' 400', r.s === 400, JSON.stringify(r)); }
g = await call('GET', '/groups/' + gid, null, t);
ok('expenses newest first', g.j.expenses[0].description === 'Taxi' && g.j.expenses[0].paid_by.name === 'Rohan' && /Z$/.test(g.j.expenses[0].created_at), JSON.stringify(g.j.expenses));
// remainder split, 3 members
r = await call('POST', '/groups', { name: 'Three' }, t); const g3 = r.j.group.id;
g = await call('GET', '/groups/' + g3, null, t); const y3 = g.j.members[0].id;
await call('POST', `/groups/${g3}/members`, { name: 'A' }, t); await call('POST', `/groups/${g3}/members`, { name: 'B' }, t);
r = await call('POST', `/groups/${g3}/expenses`, { description: 'Hundred', amount_cents: 10000, paid_by_member_id: y3 }, t);
ok('remainder split 6666/-3333/-3333', JSON.stringify(r.j.balances.map(b => b.balance_cents)) === '[6666,-3333,-3333]', JSON.stringify(r.j.balances));
r = await call('POST', `/groups/${g3}/members`, { name: 'Late' }, t);
g = await call('GET', '/groups/' + g3, null, t);
ok('late member settled', g.j.balances.find(b => b.name === 'Late').balance_cents === 0);
// exact split
r = await call('POST', '/groups', { name: 'Flat' }, t); const gf = r.j.group.id;
g = await call('GET', '/groups/' + gf, null, t); const yf = g.j.members[0].id;
const meera = (await call('POST', `/groups/${gf}/members`, { name: 'Meera' }, t)).j.member.id;
const arjun = (await call('POST', `/groups/${gf}/members`, { name: 'Arjun' }, t)).j.member.id;
r = await call('POST', `/groups/${gf}/expenses`, { description: 'Rent', amount_cents: 90000, paid_by_member_id: yf, split_type: 'exact', shares: [{ member_id: yf, share_cents: 40000 }, { member_id: meera, share_cents: 25000 }, { member_id: arjun, share_cents: 25000 }] }, t);
ok('exact split 201 + balances 50000/-25000/-25000', r.s === 201 && r.j.expense.split_type === 'exact' && r.j.expense.shares.length === 3 && JSON.stringify(r.j.balances.map(b => b.balance_cents)) === '[50000,-25000,-25000]', JSON.stringify(r.j));
r = await call('POST', `/groups/${gf}/expenses`, { description: 'Bad', amount_cents: 1000, paid_by_member_id: yf, split_type: 'exact', shares: [{ member_id: yf, share_cents: 500 }] }, t);
ok('exact sum mismatch 400', r.s === 400 && r.j.error === 'invalid_shares' && r.j.message === 'Split amounts must add up to the total', JSON.stringify(r));
r = await call('POST', `/groups/${gf}/expenses`, { description: 'Bad', amount_cents: 1000, paid_by_member_id: yf, split_type: 'exact', shares: [{ member_id: 999999, share_cents: 1000 }] }, t);
ok('exact foreign member 400', r.s === 400 && r.j.error === 'invalid_shares');
r = await call('POST', `/groups/${gf}/expenses`, { description: 'Bad', amount_cents: 1000, paid_by_member_id: yf, split_type: 'thirds' }, t);
ok('bad split_type 400', r.s === 400 && r.j.error === 'invalid_split_type');
r = await call('POST', `/groups/${gf}/expenses`, { description: 'Snacks', amount_cents: 1000, paid_by_member_id: meera, split_type: 'exact', shares: [{ member_id: yf, share_cents: 0 }, { member_id: meera, share_cents: 500 }, { member_id: arjun, share_cents: 500 }] }, t);
ok('exact with $0 member: split_count 2, You unchanged', r.j.expense.split_count === 2 && JSON.stringify(r.j.balances.map(b => b.balance_cents)) === '[50000,-24500,-25500]', JSON.stringify(r.j));
g = await call('GET', '/groups/' + gid, null, t);
ok('equal expenses report split_type equal + shares', g.j.expenses.every(x => x.split_type === 'equal' && x.shares.length === x.split_count));

r = await call('GET', '/nope');
ok('unknown route 404 json', r.s === 404 && r.j && r.j.error === 'not_found');
console.log(`\n${pass}/${pass + fail} passed`);
