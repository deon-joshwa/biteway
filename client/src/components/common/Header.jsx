import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="site-header">
      <div className="header-inner">
        <NavLink className="brand" to="/">
          Bite<span>Way</span>
        </NavLink>
        <nav className="main-nav" aria-label="Main">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/restaurants">Restaurants</NavLink>
          <NavLink to="/search">Search</NavLink>
          <NavLink to="/orders">Orders</NavLink>
          <NavLink to="/cart">
            Cart{/* cart count badge is added by F05 */}
          </NavLink>
        </nav>
        <div className="header-spacer" />
        <nav className="main-nav" aria-label="Account">
          {user ? (
            <>
              <NavLink to="/profile">{user.name}</NavLink>
              <button
                type="button"
                className="button secondary small"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
