import { useCart } from '../../context/CartContext.jsx';

/**
 * Shows a top banner when the cart has items from a different restaurant.
 * Provides a single "Clear cart" action and context for the "Replace & add" buttons on dish cards.
 */
export default function CrossRestaurantBanner({ children }) {
  const { items, restaurantName, clearCart } = useCart();

  if (items.length === 0) return children;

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