import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header.jsx';
import CreateGroupForm from '../components/CreateGroupForm.jsx';
import LoadError from '../components/LoadError.jsx';
import { formatMoney, pluralMembers } from '../components/format.js';
import { useApi } from '../api/useApi.js';

function MyBalance({ cents }) {
  if (cents > 0) return <span className="pos">You are owed {formatMoney(cents)}</span>;
  if (cents < 0) return <span className="neg">You owe {formatMoney(cents)}</span>;
  return <span className="muted">Settled up</span>;
}

export default function GroupsPage() {
  const api = useApi();
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError('');
    api
      .listGroups()
      .then((data) => !cancelled && setGroups(data.groups))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [api, attempt]);

  return (
    <>
      <Header />
      <main className="container">
        <h1>Your groups</h1>
        <CreateGroupForm onCreated={(group) => setGroups((prev) => [group, ...(prev || [])])} />

        {error && <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />}
        {!groups && !error && <p className="loading">Loading…</p>}
        {groups && groups.length === 0 && (
          <p className="empty">No groups yet. Create your first one above.</p>
        )}
        {groups && groups.length > 0 && (
          <ul className="group-list">
            {groups.map((g) => (
              <li key={g.id}>
                <Link to={`/groups/${g.id}`} className="card group-card" data-testid={`group-card-${g.id}`}>
                  <h2 className="group-card-name">{g.name}</h2>
                  <p className="muted">{pluralMembers(g.member_count)}</p>
                  <p className="group-card-balance">
                    <MyBalance cents={g.my_balance_cents} />
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
