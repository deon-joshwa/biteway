import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

/**
 * Dedicated back-office header shown only on /admin/* routes.
 * No storefront nav links, no drawer: a single 64px row with the brand,
 * an Admin pill, storefront link, user pill, and Log out.
 */
export default function AdminHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="site-header admin-header">
      <div className="header-inner admin-header-inner">
        <Link className="brand" to="/admin" aria-label="BiteWay admin home">
          <span className="brand-mark" aria-hidden="true">
            B
          </span>
          <span className="brand-word">
            {'Bite'}
            <span className="brand-accent">Way</span>
          </span>
        </Link>
        <span className="badge admin-badge">{user?.role === 'restaurant_staff' ? 'Staff' : 'Admin'}</span>
        <div className="admin-header-actions">
          <a className="admin-storefront-link" href="/" aria-label="View storefront">
            <span aria-hidden="true">↗</span>
            <span className="admin-storefront-text">View storefront</span>
          </a>
          {user ? (
            <>
              <span className="user-pill admin-user-pill" aria-label={`Signed in as ${user.name}`}>
                <span className="avatar-initial" aria-hidden="true">
                  {(user.name || '?').trim().charAt(0).toUpperCase()}
                </span>
                <span className="admin-user-name">{user.name}</span>
              </span>
              <button
                type="button"
                className="button secondary small"
                onClick={async () => {
                  // Navigate away from the protected admin route BEFORE auth
                  // state clears, so ProtectedRoute never redirects to /login.
                  await logout(() => navigate('/', { replace: true }));
                }}
              >
                Log out
              </button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export function AdminFooter() {
  const { user } = useAuth();
  return (
    <footer className="site-footer admin-footer">
      {user?.role === 'restaurant_staff' ? 'BiteWay Staff' : 'BiteWay Admin'}
    </footer>
  );
}
