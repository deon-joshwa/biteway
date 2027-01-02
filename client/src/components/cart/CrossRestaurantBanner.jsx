import { useCart } from '../../context/CartContext.jsx';
import { useLocation } from 'react-router-dom';

/**
 * Shows a top banner when the cart has items from a different restaurant.
 * Only renders when browsing a different restaurant's detail page.
 * Hides on /, /cart, /search (widget covers it there), and the active restaurant.
 */
export default function CrossRestaurantBanner({ children }) {
  const { items, restaurantId: cartRestaurantId, restaurantName, clearCart } = useCart();
  const location = useLocation();

  if (items.length === 0) return children;

  // Only on another restaurant's detail page. On /search the summary widget
  // already surfaces the active cart (with its own Clear action), so a second
  // banner there duplicated the same status.
  const restaurantMatch = location.pathname.match(/^\/restaurants\/([^/]+)$/);
  const shouldShow = Boolean(restaurantMatch && restaurantMatch[1] !== cartRestaurantId);

  if (!shouldShow) return children;

  return (
    <>
      <div className="cross-restaurant-banner" role="status" aria-live="polite">
        <div className="cross-restaurant-content">
          <span className="cross-restaurant-icon" aria-hidden="true">⚠</span>
          <span className="cross-restaurant-text">
            Your cart has items from <strong>{restaurantName || 'another restaurant'}</strong>.
          </span>
          <button
            type="button"
            className="button secondary small"
            onClick={() => clearCart()}
          >
            Clear cart
          </button>
        </div>
      </div>
      {children}
    </>
  );
}