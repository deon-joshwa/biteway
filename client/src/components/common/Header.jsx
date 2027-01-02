import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';

function NavIcon({ path }) {
  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
}

const ICONS = {
  home: 'M3 10.5 12 3l9 7.5M5 9v11h14V9M9 20v-6h6v6',
  restaurants: 'M4 7h16M4 7v13h16V7M4 7l1.5-4h13L20 7M9 14h6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-4.3-4.3',
  orders: 'M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3ZM9 8h6M9 12h6',
  cart: 'M3 4h2l2.4 12.4A2 2 0 0 0 9.4 18h8.9a2 2 0 0 0 2-1.6L22 8H6',
  admin: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3ZM9 12l2 2 4-4',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
};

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
  // Menu button) and scroll is locked via overflow on html+body (no
  // position:fixed on body, so the page never jumps to y=0).
  useEffect(() => {
    if (!menuOpen) return undefined;
    document.documentElement.classList.add('menu-open');
    document.body.classList.add('menu-open');
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('menu-open');
      document.body.classList.remove('menu-open');
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);
  return (
    <>
      {menuOpen ? (
        <button
          type="button"
          className="menu-backdrop"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          onWheel={(e) => e.preventDefault()}
          onTouchMove={(e) => e.preventDefault()}
        />
      ) : null}
      <header className="site-header">
        <div className="header-inner">
          <NavLink className="brand" to="/">
            <span className="brand-mark" aria-hidden="true">
              B
            </span>
            <span className="brand-word">
              {'Bite'}
              <span className="brand-accent">Way</span>
            </span>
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
            {isCustomerView && count > 0 ? (
              <span className="cart-badge" aria-label={`${count} items in cart`}>
                {count}
              </span>
            ) : null}
          </button>
          <div id="mobile-nav" className={`header-navs${menuOpen ? ' open' : ''}`}>
            <nav className="main-nav" aria-label="Main">
              <NavLink to="/" end>
                <NavIcon path={ICONS.home} />
                Home
              </NavLink>
              <NavLink to="/restaurants">
                <NavIcon path={ICONS.restaurants} />
                Restaurants
              </NavLink>
              <NavLink to="/search">
                <NavIcon path={ICONS.search} />
                Search
              </NavLink>
              {isCustomerView ? (
                <>
                  <NavLink to="/orders">
                    <NavIcon path={ICONS.orders} />
                    Orders
                  </NavLink>
                  <NavLink to="/cart" className="cart-link">
                    <NavIcon path={ICONS.cart} />
                    Cart
                    {count > 0 ? <span className="cart-badge">{count}</span> : null}
                  </NavLink>
                </>
              ) : null}
            </nav>
            <div className="header-spacer" />
            <nav className="main-nav account-nav" aria-label="Account">
              {user ? (
                <>
                  {user.role === 'admin' || user.role === 'restaurant_staff' ? (
                    <NavLink to="/admin">
                      <NavIcon path={ICONS.admin} />
                      {user.role === 'restaurant_staff' ? 'Staff' : 'Admin'}
                    </NavLink>
                  ) : null}
                  <NavLink to="/profile" className="user-pill">
                    <span className="avatar-initial" aria-hidden="true">
                      {(user.name || '?').trim().charAt(0).toUpperCase()}
                    </span>
                    {user.name}
                  </NavLink>
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={async () => {
                      // Navigate away from any protected route BEFORE auth state
                      // clears, so ProtectedRoute never redirects us to /login.
                      await logout(() => navigate('/', { replace: true }));
                    }}
                  >
                    <NavIcon path={ICONS.logout} />
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login">Log in</NavLink>
                  <NavLink to="/register" className="button small account-register">
                    Register
                  </NavLink>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>
    </>
  );
}
