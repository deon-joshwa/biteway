import { useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import SmartImage from '../common/SmartImage.jsx';
import { formatPaise } from '../../utils/money.js';

/**
 * Horizontal food row (AGENTS.md section 11: text left, image right on mobile).
 * Add-to-cart wired to CartContext in F05 (was a placeholder in F02).
 */
export default function FoodRow({ food, restaurantName, restaurantClosed = false, orderingDisabled, loading = 'lazy', showRestaurant = true }) {
  const cart = useCart();
  const [error, setError] = useState('');
  const quantity = cart.quantityOf(food.id);
  const unavailable = !food.isAvailable;
  const isCrossRestaurant = cart.hasCrossRestaurantConflict(food);

  function add() {
    setError('');
    try {
      cart.addItem({ ...food, restaurantName: restaurantName || food.restaurantName || null });
    } catch (e) {
      setError(e.message);
    }
  }

  function replaceAndAdd() {
    setError('');
    cart.clearCartAndAdd({ ...food, restaurantName: restaurantName || food.restaurantName || null });
  }

  return (
    <article className="food-row">
      <div className="food-row-text">
        <p className="food-badges">
          {food.isVeg ? (
            <span className="veg-mark" role="img" aria-label="Vegetarian" title="Vegetarian">
              <span aria-hidden="true">●</span>
            </span>
          ) : (
            <span className="nonveg-mark" role="img" aria-label="Non-vegetarian" title="Non-vegetarian">
              <span aria-hidden="true">▲</span>
            </span>
          )}
          <span className="badge price money">{formatPaise(food.price)}</span>
          {showRestaurant && restaurantName ? (
            <span className={`badge ${restaurantClosed ? 'closed' : 'open'}`}>
              {restaurantName}
              {restaurantClosed ? ' (Closed)' : ''}
            </span>
          ) : null}
          {food.category ? <span className="micro-pill">{food.category}</span> : null}
        </p>
        <h3>{food.name}</h3>
        <p className="card-meta clamp-2" style={{ marginBottom: 0 }}>{food.description}</p>
        <div className="row-actions">
          {unavailable ? (
            <button type="button" className="button secondary small" disabled>
              Unavailable
            </button>
          ) : quantity ? (
            <span className="qty-controls" aria-label={`Quantity for ${food.name}`}>
              <button type="button" onClick={() => cart.decrement(food.id)} aria-label={`Decrease quantity of ${food.name}`}>
                −
              </button>
              <span className="qty-value">{quantity}</span>
              <button type="button" onClick={() => cart.increment(food)} disabled={orderingDisabled} aria-label={`Increase quantity of ${food.name}`}>
                +
              </button>
            </span>
          ) : isCrossRestaurant ? (
            <button
              type="button"
              className="button small"
              disabled={orderingDisabled}
              onClick={replaceAndAdd}
              title={
                orderingDisabled
                  ? restaurantClosed
                    ? 'Restaurant is closed'
                    : 'Ordering unavailable right now'
                  : undefined
              }
            >
              Replace & add
            </button>
          ) : (
            <button
              type="button"
              className="button small"
              disabled={orderingDisabled}
              onClick={add}
              title={
                orderingDisabled
                  ? restaurantClosed
                    ? 'Restaurant is closed'
                    : 'Ordering unavailable right now'
                  : undefined
              }
            >
              Add to cart
            </button>
          )}
          {unavailable ? <span className="muted">Not available right now</span> : null}
        </div>
        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <SmartImage src={food.image} alt={food.name} size="thumb" loading={loading} />
    </article>
  );
}
