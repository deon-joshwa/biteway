import { formatPaise } from '../../utils/money.js';

/**
 * Horizontal food row (AGENTS.md section 11: text left, image right on mobile).
 * F02 ships the add-to-cart button as a placeholder (`onAdd` optional);
 * F05 wires it to CartContext and passes quantity controls.
 */
export default function FoodRow({ food, restaurantName, onAdd, quantity, onIncrement, onDecrement, orderingDisabled }) {
  const unavailable = !food.isAvailable;
  const disabled = unavailable || orderingDisabled || !onAdd;
  return (
    <article className="food-row">
      <div className="food-row-text">
        <p style={{ marginBottom: 4, display: 'flex', gap: 8, alignItems: 'center' }}>
          {food.isVeg ? (
            <span className="veg-mark" aria-label="Vegetarian" title="Vegetarian">●</span>
          ) : (
            <span className="nonveg-mark" aria-label="Non-vegetarian" title="Non-vegetarian">▲</span>
          )}
          <span className="badge price money">{formatPaise(food.price)}</span>
          {restaurantName ? <span className="badge open">{restaurantName}</span> : null}
        </p>
        <h3>{food.name}</h3>
        <p className="card-meta" style={{ marginBottom: 0 }}>{food.description}</p>
        <div className="row-actions">
          {unavailable ? (
            <button type="button" className="button secondary small" disabled>
              Unavailable
            </button>
          ) : quantity !== undefined && onIncrement && onDecrement ? (
            <span className="qty-controls" aria-label={`Quantity for ${food.name}`}>
              <button type="button" onClick={() => onDecrement(food)} aria-label={`Decrease quantity of ${food.name}`}>
                −
              </button>
              <span className="qty-value">{quantity}</span>
              <button type="button" onClick={() => onIncrement(food)} aria-label={`Increase quantity of ${food.name}`}>
                +
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="button small"
              disabled={disabled}
              onClick={() => onAdd && onAdd(food)}
              title={orderingDisabled ? 'Restaurant is closed' : !onAdd ? 'Cart arrives in the next frontend task' : undefined}
            >
              Add to cart
            </button>
          )}
          {unavailable ? <span className="muted">Not available right now</span> : null}
        </div>
      </div>
      <img src={food.image} alt="" loading="lazy" />
    </article>
  );
}
