import { useCart } from '../../context/CartContext.jsx';
import { useLocation } from 'react-router-dom';

/**
 * Shows a top banner when the cart has items from a different restaurant.
 * Only renders when browsing a different restaurant (/restaurants/:id) or on /search.
 * Hides on /, /cart, and when viewing the active restaurant's page.
 */
export default function CrossRestaurantBanner({ children }) {
  const { items, restaurantId: cartRestaurantId, restaurantName, clearCart } = useCart();
  const location = useLocation();

  if (items.length === 0) return children;

  // Determine if we should show the banner
  // Show on /search always
  // Show on /restaurants/:id when the id !== cart.restaurantId
  // Hide on /, /cart, and when on the same restaurant page
  const isSearch = location.pathname === '/search';
  const restaurantMatch = location.pathname.match(/^\/restaurants\/([^/]+)$/);
  const isOtherRestaurant = restaurantMatch && restaurantMatch[1] !== cartRestaurantId;
  const shouldShow = isSearch || isOtherRestaurant;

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