import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';
import AuthForm from '../components/AuthForm.jsx';

function validate({ password }) {
  if (password.length < 6) return 'Password must be at least 6 characters';
  return '';
}

export default function SignupPage() {
  const { session, loading, signUp } = useSession();
  const navigate = useNavigate();

  if (loading) return <p className="loading">Loading…</p>;
  if (session) return <Navigate to="/groups" replace />;

  return (
    <AuthForm
      title="Create your account"
      buttonText="Sign up"
      busyText="Creating account…"
      buttonTestId="signup-button"
      validate={validate}
      onSubmit={async (email, password) => {
        await signUp(email, password);
        navigate('/groups', { replace: true });
      }}
      footer={
        <>
          Already have an account? <Link to="/login" data-testid="go-to-login">Log in instead</Link>
        </>
      }
    />
  );
}
