import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { EmptyState } from '../components/common/States.jsx';
import { getRestaurant } from '../services/restaurantApi.js';
import { formatPaise, DEFAULT_MONEY_RULES } from '../utils/money.js';

export default function Cart() {
  const cart = useCart();
  const { user } = useAuth();
  const orderingDisabledForRole = Boolean(user && user.role !== 'customer');
  const [restaurant, setRestaurant] = useState(null);

  useEffect(() => {
    if (!cart.restaurantId) {
      setRestaurant(null);
      return undefined;
    }
    let cancelled = false;
    getRestaurant(cart.restaurantId)
      .then((res) => {
        if (!cancelled) setRestaurant(res.restaurant);
      })
      .catch(() => {
        if (!cancelled) setRestaurant(null);
      });
    return () => {
      cancelled = true;
    };
  }, [cart.restaurantId]);

  if (cart.items.length === 0) {
    return (
      <main className="page">
        <h1>Cart</h1>
        <EmptyState title="Your cart is empty">
          <p className="muted">Browse restaurants to add dishes.</p>
          <Link className="button" to="/restaurants">
            Browse restaurants
          </Link>
        </EmptyState>
      </main>
    );
  }

  const rules = DEFAULT_MONEY_RULES();
  const freeAt = rules.freeDeliveryThresholdPaise;
  const toFreeDelivery = Math.max(0, freeAt - cart.subtotal);
  // Prefer the live restaurant minimum, falling back to the snapshot stored
  // when the item was added, so the minimum line renders (and gates checkout)
  // identically before/after the fetch settles on every viewport.
  const minOrder = restaurant?.minOrder ?? cart.items[0]?.restaurantMinOrder ?? null;
  const belowMinimum = minOrder != null && cart.subtotal < minOrder;
  const checkoutDisabled = belowMinimum || orderingDisabledForRole;

  return (
    <main className="page">
      <h1>Cart</h1>
      {orderingDisabledForRole ? (
        <div className="state-box" role="alert" style={{ textAlign: 'left', marginBottom: 16 }}>
          <h2>Customer accounts only</h2>
          <p className="muted">
            Ordering is for customer accounts, so checkout is disabled for this {user.role === 'admin' ? 'admin' : 'staff'}{' '}
            account. You can keep browsing menus.
          </p>
          <Link className="button" to="/admin">
            Go to Admin board
          </Link>
        </div>
      ) : null}
      {restaurant || cart.restaurantName ? (
        <p className="muted">
          Ordering from <strong>{restaurant?.name || cart.restaurantName}</strong>
          {restaurant && !restaurant.isOpen ? ' — this restaurant is currently closed.' : ''}
        </p>
      ) : null}

      <div className="two-col">
        <section className="panel" aria-label="Cart items">
          {cart.items.map((item) => (
            <div className="cart-line cart-line-grid" key={item.foodId}>
              <div style={{ minWidth: 0 }}>
                <strong>{item.name}</strong>
                <p className="card-meta" style={{ margin: 0 }}>
                  <span className="money">{formatPaise(item.price)}</span> each
                </p>
              </div>
              <span className="qty-controls" aria-label={`Quantity for ${item.name}`}>
                <button type="button" onClick={() => cart.decrement(item.foodId)} aria-label={`Decrease quantity of ${item.name}`}>
                  −
                </button>
                <span className="qty-value">{item.quantity}</span>
                <button type="button" onClick={() => cart.increment({ id: item.foodId })} aria-label={`Increase quantity of ${item.name}`}>
                  +
                </button>
              </span>
              <span className="money" style={{ minWidth: 76, textAlign: 'right', fontWeight: 700 }}>
                {formatPaise(item.price * item.quantity)}
              </span>
              <button type="button" className="button danger small" onClick={() => cart.removeItem(item.foodId)}>
                Remove
              </button>
            </div>
          ))}
          <div style={{ marginTop: 14 }}>
            <button type="button" className="button secondary small" onClick={cart.clearCart}>
              Clear cart
            </button>
          </div>
        </section>

        <aside className="panel" aria-label="Order summary">
          <h2 style={{ fontSize: 22 }}>Summary</h2>
          <div className="summary-row">
            <span>Subtotal</span>
            <span className="money">{formatPaise(cart.subtotal)}</span>
          </div>
          <p className="muted" style={{ marginTop: 10 }}>
            {toFreeDelivery > 0 ? (
              <>
                Add <span className="money">{formatPaise(toFreeDelivery)}</span> more for free delivery.
              </>
            ) : (
              'Free delivery unlocked.'
            )}
          </p>
          <div className="progress-track" aria-hidden="true">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, (cart.subtotal / freeAt) * 100)}%`, background: belowMinimum ? undefined : 'var(--leaf)' }}
            />
          </div>
          {minOrder != null ? (
            <p className="muted">
              Minimum order <span className="money">{formatPaise(minOrder)}</span>
              {belowMinimum ? (
                <span className="error-text" role="alert">
                  {' '}
                  — your subtotal is below the minimum. Add {formatPaise(minOrder - cart.subtotal)} more.
                </span>
              ) : (
                ' — met ✓'
              )}
            </p>
          ) : (
            <p className="muted" role="status">
              Minimum order — checking with the restaurant…
            </p>
          )}
          <p className="muted">Delivery fee and tax are calculated at checkout — the server total is final.</p>
          <Link
            className="button"
            to="/checkout"
            style={{ width: '100%', pointerEvents: checkoutDisabled ? 'none' : 'auto', opacity: checkoutDisabled ? 0.5 : 1 }}
            aria-disabled={checkoutDisabled}
          >
            Go to checkout
          </Link>
          <p style={{ marginTop: 10, marginBottom: 0 }}>
            <Link to={cart.restaurantId ? `/restaurants/${cart.restaurantId}` : '/restaurants'}>Add more dishes</Link>
          </p>
        </aside>
      </div>
    </main>
  );
}
