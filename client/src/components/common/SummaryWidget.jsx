import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import { CartContext } from '../../context/CartContext.jsx';
import * as adminApi from '../../services/adminApi.js';
import SmartImage from './SmartImage.jsx';
import { formatPaise } from '../../utils/money.js';

/**
 * Compact summary widget shown beside the promo hero on listing pages.
 * - Admin signed in: Orders Today quick stat -> /admin
 * - Cart has items (customer/guest): Your Cart count + subtotal + dish thumbnails -> /cart
 * - Otherwise: Open Now count + overlapping restaurant covers -> /restaurants
 * Data comes from page fetches (openCount/openCovers props); admin stats are
 * fetched fail-soft so a stats outage never breaks the listing page.
 */
const EMPTY_CART = { items: [], count: 0, subtotal: 0, restaurantName: null, clearCart: () => {} };

export default function SummaryWidget({ openCount = null, openCovers = [] }) {
  // Read contexts directly so the widget degrades to the Open-Now state in
  // harnesses that mount a page without the full provider tree.
  const auth = useContext(AuthContext);
  const user = auth?.user || null;
  const cart = useContext(CartContext) || EMPTY_CART;
  const [todayOrders, setTodayOrders] = useState(null);

  useEffect(() => {
    if (user?.role !== 'admin') return undefined;
    let cancelled = false;
    adminApi
      .getStats()
      .then((res) => {
        if (!cancelled) setTodayOrders(res?.today?.orders ?? 0);
      })
      .catch(() => {
        if (!cancelled) setTodayOrders(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (user?.role === 'admin') {
    return (
      <section className="summary-widget" aria-label="Orders today">
        <p className="summary-label">Orders today</p>
        <p className="summary-value">{todayOrders ?? '—'}</p>
        <p className="summary-sub">Delivered revenue and counters live on the board.</p>
        <p style={{ marginTop: 8, marginBottom: 0 }}>
          <Link className="button small" to="/admin">
            Open admin board
          </Link>
        </p>
      </section>
    );
  }

  if (cart.count > 0) {
    return (
      <section className="summary-widget" aria-label="Your cart">
        <p className="summary-label">Your cart</p>
        <p className="summary-value">
          {cart.count} {cart.count === 1 ? 'item' : 'items'}
        </p>
        <p className="summary-sub">
          Subtotal <span className="money">{formatPaise(cart.subtotal)}</span>
          {cart.restaurantName ? (
            <>
              {' '}
              · from <strong>{cart.restaurantName}</strong>
            </>
          ) : null}
        </p>
        <div className="thumb-stack">
          {(cart.items || []).slice(0, 4).map((i) => (
            <SmartImage key={i.foodId} src={i.image} alt={i.name} loading="eager" />
          ))}
        </div>
        <p style={{ marginTop: 8, marginBottom: 0, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link className="button small" to="/cart">
            View cart
          </Link>
          <button type="button" className="button secondary small" onClick={() => cart.clearCart?.()}>
            Clear cart
          </button>
        </p>
      </section>
    );
  }

  return (
    <section className="summary-widget" aria-label="Open now">
      <p className="summary-label">Open now</p>
      <p className="summary-value">{openCount ?? '—'} open</p>
      <p className="summary-sub">Kitchens ready to take your order right now.</p>
      {openCovers.length > 0 ? (
        <div className="thumb-stack">
          {openCovers.slice(0, 4).map((cover, idx) => {
            const src = typeof cover === 'string' ? cover : cover?.src;
            const name = typeof cover === 'string' ? '' : cover?.name || '';
            return <SmartImage key={`${src}-${idx}`} src={src} alt={name} loading="lazy" />;
          })}
        </div>
      ) : null}
      <p style={{ marginTop: 8, marginBottom: 0 }}>
        <Link className="button small" to="/restaurants">
          Browse restaurants
        </Link>
      </p>
    </section>
  );
}
