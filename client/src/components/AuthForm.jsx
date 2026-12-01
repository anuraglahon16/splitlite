import { useState } from 'react';
import { Link } from 'react-router-dom';

// Shared email + password form used by the login and signup pages.
export default function AuthForm({ title, buttonText, buttonTestId, onSubmit, validate, footer }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const clientError = validate ? validate({ email, password }) : '';
    if (clientError) {
      setError(clientError);
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSubmit(email.trim(), password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <Link to="/" className="brand auth-brand">SplitLite</Link>
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1>{title}</h1>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          data-testid="email-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={buttonTestId === 'signup-button' ? 'new-password' : 'current-password'}
          data-testid="password-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" data-testid={buttonTestId} disabled={busy}>
          {buttonText}
        </button>
        <p className="auth-footer">{footer}</p>
      </form>
    </div>
  );
}
