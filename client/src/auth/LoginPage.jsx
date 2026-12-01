import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { clearNotice, peekNotice, useSession } from './SessionProvider.jsx';
import AuthForm from '../components/AuthForm.jsx';

export default function LoginPage() {
  const { session, loading, signIn } = useSession();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(peekNotice);

  if (loading) return <p className="loading">Loading…</p>;
  if (session) return <Navigate to="/groups" replace />;

  return (
    <AuthForm
      title="Welcome back"
      notice={notice}
      onAttempt={() => {
        clearNotice();
        setNotice('');
      }}
      buttonText="Log in"
      busyText="Logging in…"
      buttonTestId="login-button"
      onSubmit={async (email, password) => {
        await signIn(email, password);
        navigate('/groups', { replace: true });
      }}
      footer={
        <>
          New to SplitLite? <Link to="/signup" data-testid="go-to-signup">Create an account</Link>
        </>
      }
    />
  );
}
