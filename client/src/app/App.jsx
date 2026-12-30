import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import Header from '../components/common/Header.jsx';
import StickyCartBar from '../components/cart/StickyCartBar.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Home from '../pages/Home.jsx';
import Restaurants from '../pages/Restaurants.jsx';
import RestaurantDetail from '../pages/RestaurantDetail.jsx';
import Search from '../pages/Search.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import Profile from '../pages/Profile.jsx';
import Cart from '../pages/Cart.jsx';
import Checkout from '../pages/Checkout.jsx';
import Orders from '../pages/Orders.jsx';
import OrderDetail from '../pages/OrderDetail.jsx';
import Admin from '../pages/Admin.jsx';

// Placeholder routes are replaced by their real pages in F05-F08 on this branch.
function Placeholder({ title }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p className="muted">Coming in the full-run frontend tasks (F05–F08).</p>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Header />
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
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
        <StickyCartBar />
        <footer className="site-footer">BiteWay — cash on delivery. Prices include tax shown at checkout.</footer>
      </CartProvider>
    </AuthProvider>
  );
}
