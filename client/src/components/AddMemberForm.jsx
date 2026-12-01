import { useState } from 'react';
import { useApi } from '../api/useApi.js';

export default function AddMemberForm({ groupId, onAdded }) {
  const api = useApi();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (busy) return;
    if (!trimmed) {
      setError('Member name is required');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await api.addMember(groupId, trimmed);
      onAdded(data.member);
      setName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit} noValidate>
      <div className="field grow">
        <label htmlFor="member-name">Member name</label>
        <input
          id="member-name"
          name="name"
          maxLength={40}
          placeholder="e.g. Priya"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary" data-testid="add-member-button" disabled={busy}>
        {busy ? 'Adding…' : 'Add member'}
      </button>
      {error && <p className="form-error full" role="alert">{error}</p>}
    </form>
  );
}
