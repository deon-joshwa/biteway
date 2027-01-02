import { Suspense, lazy, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import Header from '../components/common/Header.jsx';
import AdminHeader, { AdminFooter } from '../components/common/AdminHeader.jsx';
import StickyCartBar from '../components/cart/StickyCartBar.jsx';
import CrossRestaurantBanner from '../components/cart/CrossRestaurantBanner.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Home from '../pages/Home.jsx';
import Restaurants from '../pages/Restaurants.jsx';
import RestaurantDetail from '../pages/RestaurantDetail.jsx';
import Search from '../pages/Search.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import Cart from '../pages/Cart.jsx';
import { Loading } from '../components/common/States.jsx';

// Authenticated/management routes load on demand so anonymous shoppers
// don't download that code in the initial bundle.
const Profile = lazy(() => import('../pages/Profile.jsx'));
const Checkout = lazy(() => import('../pages/Checkout.jsx'));
const Orders = lazy(() => import('../pages/Orders.jsx'));
const OrderDetail = lazy(() => import('../pages/OrderDetail.jsx'));
const Admin = lazy(() => import('../pages/Admin.jsx'));

function PageNotFound() {
  return (
    <main className="page">
      <div className="state-box">
        <h1>Page not found</h1>
        <p className="muted">We couldn&apos;t find that page. It may have moved, or the link was mistyped.</p>
        <p>
          <Link className="button" to="/">
            Back to home
          </Link>{' '}
          <Link className="button secondary" to="/restaurants">
            Browse restaurants
          </Link>
        </p>
      </div>
    </main>
  );
}

const ROUTE_TITLES = {
  '/': 'BiteWay — Order food',
  '/restaurants': 'Restaurants — BiteWay',
  '/search': 'Search dishes — BiteWay',
  '/cart': 'Cart — BiteWay',
  '/checkout': 'Checkout — BiteWay',
  '/login': 'Log in — BiteWay',
  '/register': 'Register — BiteWay',
  '/orders': 'Your orders — BiteWay',
  '/profile': 'Profile — BiteWay',
  '/admin': 'Admin — BiteWay',
};

function titleForPath(pathname) {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith('/restaurants/')) return 'Restaurant — BiteWay';
  if (pathname.startsWith('/orders/')) return 'Order details — BiteWay';
  if (pathname.startsWith('/admin')) return 'Admin — BiteWay';
  return 'Page not found — BiteWay';
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    document.title = titleForPath(location.pathname);
  }, [location.pathname]);

  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <AuthProvider>
      <CartProvider>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {isAdminRoute ? <AdminHeader /> : <Header />}
      <div id="main">
      <Suspense
        fallback={
          <main className="page">
            <Loading label="Loading page…" />
          </main>
        }
      >
      <CrossRestaurantBanner>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:id" element={<RestaurantDetail />} />
        <Route path="/search" element={<Search />} />
        <Route path="/cart" element={<Cart />} />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Admin />
            </ProtectedRoute>
          }
        />
        {['overview', 'restaurants', 'foods', 'staff', 'orders', 'coupons'].map((tab) => (
          <Route
            key={tab}
            path={`/admin/${tab}`}
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />
        ))}
        <Route path="*" element={<PageNotFound />} />
      </Routes>
      </CrossRestaurantBanner>
      </Suspense>
      </div>
        {!isAdminRoute ? <StickyCartBar /> : null}
        {isAdminRoute ? (
          <AdminFooter />
        ) : (
          <footer className="site-footer">BiteWay — cash on delivery. Tax and delivery are calculated at checkout.</footer>
        )}
      </CartProvider>
    </AuthProvider>
  );
}
