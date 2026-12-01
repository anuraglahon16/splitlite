import { useState } from 'react';
import { useApi } from '../api/useApi.js';

export default function CreateGroupForm({ onCreated }) {
  const api = useApi();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (busy) return;
    if (!trimmed) {
      setError('Group name is required');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await api.createGroup(trimmed);
      onCreated(data.group);
      setName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card inline-form" onSubmit={handleSubmit} noValidate>
      <div className="field grow">
        <label htmlFor="group-name">Group name</label>
        <input
          id="group-name"
          name="name"
          maxLength={60}
          placeholder="e.g. Goa Trip"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary" data-testid="create-group-button" disabled={busy}>
        {busy ? 'Creating…' : 'Create group'}
      </button>
      {error && <p className="form-error full" role="alert">{error}</p>}
    </form>
  );
}
