import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  // Ordering is customer-only on the API; don't show dead-end links to staff/admin.
  const isCustomerView = !user || user.role === 'customer';
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // While the mobile drawer is open: Escape closes it (focus returns to the
  // Menu button) and body scroll is locked so the page behind doesn't drift.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);
  return (
    <header className="site-header">
      {menuOpen ? (
        <button
          type="button"
          className="menu-backdrop"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}
      <div className="header-inner">
        <NavLink className="brand" to="/">
          Bite<span>Way</span>
        </NavLink>
        <button
          ref={menuButtonRef}
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          Menu
        </button>
        <div id="mobile-nav" className={`header-navs${menuOpen ? ' open' : ''}`}>
        <nav className="main-nav" aria-label="Main">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/restaurants">Restaurants</NavLink>
          <NavLink to="/search">Search</NavLink>
          {isCustomerView ? (
            <>
              <NavLink to="/orders">Orders</NavLink>
              <NavLink to="/cart" className="cart-link">
                Cart
                {count > 0 ? <span className="cart-badge">{count}</span> : null}
              </NavLink>
            </>
          ) : null}
        </nav>
        <div className="header-spacer" />
        <nav className="main-nav" aria-label="Account">
          {user ? (
            <>
              {user.role === 'admin' || user.role === 'restaurant_staff' ? <NavLink to="/admin">Admin</NavLink> : null}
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
      </div>
    </header>
  );
}
