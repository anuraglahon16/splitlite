import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../auth/SessionProvider.jsx';

export default function Header() {
  const { user, signOut } = useSession();
  const navigate = useNavigate();

  function handleLogout() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <header className="app-header">
      <div className="container header-inner">
        <Link to="/groups" className="brand">SplitLite</Link>
        <div className="header-right">
          {user && <span className="header-email">{user.email}</span>}
          <button type="button" className="btn btn-secondary btn-small" data-testid="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
