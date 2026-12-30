import { NavLink, Route, Routes } from 'react-router-dom';
import Home from '../pages/Home.jsx';
import Restaurants from '../pages/Restaurants.jsx';
import RestaurantDetail from '../pages/RestaurantDetail.jsx';
import Search from '../pages/Search.jsx';

// F00 shell: page routes are filled in by F01-F08 on this branch.
function Placeholder({ title }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p className="muted">Coming in the full-run frontend tasks (F01–F08).</p>
    </main>
  );
}

export default function App() {
  return (
    <>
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
            <NavLink to="/cart">Cart</NavLink>
          </nav>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:id" element={<RestaurantDetail />} />
        <Route path="/search" element={<Search />} />
        <Route path="/cart" element={<Placeholder title="Cart" />} />
        <Route path="/checkout" element={<Placeholder title="Checkout" />} />
        <Route path="/login" element={<Placeholder title="Login" />} />
        <Route path="/register" element={<Placeholder title="Register" />} />
        <Route path="/orders" element={<Placeholder title="Orders" />} />
        <Route path="/orders/:id" element={<Placeholder title="Order" />} />
        <Route path="/profile" element={<Placeholder title="Profile" />} />
        <Route path="/admin" element={<Placeholder title="Admin" />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
      <footer className="site-footer">BiteWay — cash on delivery. Prices include tax shown at checkout.</footer>
    </>
  );
}
