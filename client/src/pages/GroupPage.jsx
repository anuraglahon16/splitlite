import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import AddMemberForm from '../components/AddMemberForm.jsx';
import AddExpenseForm from '../components/AddExpenseForm.jsx';
import LoadError from '../components/LoadError.jsx';
import { formatDate, formatMoney, formatShare } from '../components/format.js';
import { useApi } from '../api/useApi.js';

function BalanceText({ cents }) {
  if (cents > 0) return <span className="pos">is owed {formatMoney(cents)}</span>;
  if (cents < 0) return <span className="neg">owes {formatMoney(cents)}</span>;
  return <span className="muted">settled up</span>;
}

export default function GroupPage() {
  const { id } = useParams();
  const api = useApi();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setNotFound(false);
    setError('');
    api
      .getGroup(id)
      .then((res) => !cancelled && setData(res))
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404) setNotFound(true);
        else setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [api, id, attempt]);

  function handleMemberAdded(member) {
    // A new member shares no existing expenses, so their balance starts at zero.
    setData((prev) => ({
      ...prev,
      members: [...prev.members, member],
      balances: [...prev.balances, { member_id: member.id, name: member.name, balance_cents: 0 }],
    }));
  }

  function handleExpenseAdded({ expense, balances }) {
    setData((prev) => ({ ...prev, expenses: [expense, ...prev.expenses], balances }));
  }

  let body;
  if (notFound) {
    body = (
      <div className="card center">
        <h1>Group not found</h1>
        <Link to="/groups" data-testid="back-to-groups">Back to groups</Link>
      </div>
    );
  } else if (error) {
    body = <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  } else if (!data) {
    body = <p className="loading">Loading…</p>;
  } else {
    body = (
      <>
        <Link to="/groups" className="back-link">← All groups</Link>
        <h1>{data.group.name}</h1>

        <div className="group-grid">
          <section className="card">
            <h2>Members</h2>
            <ul className="member-list" data-testid="members-list">
              {data.members.map((m) => (
                <li key={m.id}>{m.name}</li>
              ))}
            </ul>
            <AddMemberForm groupId={id} onAdded={handleMemberAdded} />
          </section>

          <section className="card">
            <h2>Balances</h2>
            <ul className="balance-list" data-testid="balances-list">
              {data.balances.map((b) => (
                <li key={b.member_id} data-testid={`balance-${b.member_id}`}>
                  <span className="balance-name">{b.name}</span>
                  <BalanceText cents={b.balance_cents} />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="card">
          <h2>Expenses</h2>
          <AddExpenseForm groupId={id} members={data.members} onAdded={handleExpenseAdded} />
          {data.expenses.length === 0 ? (
            <p className="empty">No expenses yet. Add the first one above.</p>
          ) : (
            <ul className="expense-list" data-testid="expenses-list">
              {data.expenses.map((x) => (
                <li key={x.id} className="expense-row">
                  <div>
                    <div className="expense-desc">{x.description}</div>
                    <div className="muted small">
                      <span>{`Paid by ${x.paid_by.name}`}</span>
                      <span className="dot">·</span>
                      <span>{formatDate(x.created_at)}</span>
                    </div>
                    <div className="muted small">{formatShare(x.amount_cents, x.split_count, x.split_type, x.shares)}</div>
                  </div>
                  <div className="expense-amount">{formatMoney(x.amount_cents)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="container">{body}</main>
    </>
  );
}
