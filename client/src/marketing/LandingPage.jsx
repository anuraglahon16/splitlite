import { Link, Navigate } from 'react-router-dom';
import { useSession } from '../auth/SessionProvider.jsx';

export default function LandingPage() {
  const { session, loading } = useSession();

  if (loading) return <p className="loading">Loading…</p>;
  if (session) return <Navigate to="/groups" replace />;

  return (
    <div className="landing">
      <div className="landing-inner">
        <h1 className="landing-title">SplitLite</h1>
        <p className="landing-tagline">
          Split shared expenses with your group and always know who owes what.
        </p>
        <div className="landing-actions">
          <Link to="/signup" className="btn btn-primary" data-testid="hero-cta-signup">
            Sign up
          </Link>
          <Link to="/login" className="btn btn-secondary" data-testid="hero-login">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
