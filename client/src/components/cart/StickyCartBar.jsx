import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { formatPaise } from '../../utils/money.js';

// Mobile sticky cart bar (AGENTS.md section 11). CSS hides it at >=720px.
export default function StickyCartBar() {
  const { count, subtotal } = useCart();
  const location = useLocation();
  if (!count || location.pathname === '/cart' || location.pathname === '/checkout') return null;
  return (
    <Link className="sticky-cart-bar" to="/cart" aria-label={`View cart, ${count} ${count === 1 ? 'item' : 'items'}, ${formatPaise(subtotal)}`}>
      <span>
        {count} {count === 1 ? 'item' : 'items'}, <span className="money">{formatPaise(subtotal)}</span>
      </span>
      <span>View cart</span>
    </Link>
  );
}
