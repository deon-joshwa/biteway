import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useOrderPolling } from '../hooks/useOrderPolling.js';
import OrderTimeline from '../components/orders/OrderTimeline.jsx';
import { ErrorState, Loading } from '../components/common/States.jsx';
import * as orderApi from '../services/orderApi.js';
import { getRestaurant } from '../services/restaurantApi.js';
import { prettyStatus } from '../utils/orderStatus.js';
import { formatPaise } from '../utils/money.js';
import { toApiError } from '../utils/apiError.js';

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { order, loading, error, refetch, isTerminal } = useOrderPolling(id);
  const [restaurantName, setRestaurantName] = useState('');
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!order?.restaurantId) return undefined;
    let cancelled = false;
    getRestaurant(order.restaurantId)
      .then((res) => {
        if (!cancelled) setRestaurantName(res.restaurant.name);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [order?.restaurantId]);

  if (loading && !order) {
    return (
      <main className="page">
        <Loading label="Loading your order…" />
      </main>
    );
  }
  if (!order) {
    return (
      <main className="page">
        <h1>Order details</h1>
        <ErrorState message={error || 'Order not found.'} onRetry={refetch} />
        <p style={{ textAlign: 'center', marginTop: 16 }}>
          <Link to="/orders">View all orders</Link>
        </p>
      </main>
    );
  }

  const isCustomerOwner = user && order.userId === user.id && user.role === 'customer';
  // Real-API actor matrix: customers cancel own PLACED orders, staff cancel
  // from PLACED/CONFIRMED, admins cancel from any non-terminal state.
  const canCancel =
    !isTerminal &&
    ((isCustomerOwner && order.status === 'PLACED') ||
      user?.role === 'admin' ||
      (user?.role === 'restaurant_staff' && (order.status === 'PLACED' || order.status === 'CONFIRMED')));

  async function cancelOrder() {
    setBusy(true);
    setActionError('');
    try {
      await orderApi.updateStatus(order.id, { status: 'CANCELLED' });
      setConfirmingCancel(false);
      await refetch();
    } catch (e) {
      setActionError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <p>
        <Link to="/orders">← All orders</Link>
      </p>
      {location.state?.placed ? (
        <div className="panel" role="status" style={{ background: 'var(--leaf-tint)', marginBottom: 16 }}>
          <strong>Order placed.</strong> {restaurantName || 'The restaurant'} has your order — pay{' '}
          <span className="money">{formatPaise(order.total)}</span> in cash on delivery.
        </div>
      ) : null}

      <h1>
        {order.orderNumber}{' '}
        <span className="badge open" style={{ textTransform: 'capitalize', verticalAlign: 'middle' }}>
          {prettyStatus(order.status)}
        </span>
      </h1>
      <p className="muted">
        {restaurantName || 'Restaurant'}, Placed {new Date(order.createdAt).toLocaleString('en-IN')},{' '}
        {isTerminal
          ? 'This order is finished — live updates have stopped.'
          : 'This page updates automatically every 30 seconds while your order is in progress.'}
      </p>

      <div className="two-col">
        <section className="panel" aria-labelledby="order-items-heading">
          <h2 id="order-items-heading" style={{ fontSize: 22 }}>
            Items
          </h2>
          {(order.items || []).map((i) => (
            <div className="summary-row" key={i.foodId}>
              <span>
                {i.name} × {i.quantity}
              </span>
              <span className="money">{formatPaise(i.lineTotal)}</span>
            </div>
          ))}
          <div className="summary-row">
            <span>Subtotal</span>
            <span className="money">{formatPaise(order.subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Delivery fee</span>
            <span className="money">{order.deliveryFee === 0 ? 'Free' : formatPaise(order.deliveryFee)}</span>
          </div>
          <div className="summary-row">
            <span>Tax (5%)</span>
            <span className="money">{formatPaise(order.tax)}</span>
          </div>
          <div className="summary-row total">
            <span>Paid on delivery (COD)</span>
            <span className="money">{formatPaise(order.total)}</span>
          </div>

          <h3 style={{ marginTop: 18 }}>Delivery to</h3>
          <p className="muted" style={{ marginBottom: 2 }}>
            {order.deliveryAddress?.line}, {order.deliveryAddress?.city} — {order.deliveryAddress?.pincode}
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            Phone {order.contactPhone}
            {order.instructions ? `, “${order.instructions}”` : ''}
          </p>

          {canCancel ? (
            <div style={{ marginTop: 18 }}>
              {!confirmingCancel ? (
                <button type="button" className="button danger small" onClick={() => setConfirmingCancel(true)}>
                  Cancel order
                </button>
              ) : (
                <span role="alert">
                  <span style={{ marginRight: 10 }}>Cancel this order?</span>
                  <button type="button" className="button danger small" disabled={busy} onClick={cancelOrder}>
                    Yes, cancel order
                  </button>{' '}
                  <button
                    type="button"
                    className="button secondary small"
                    disabled={busy}
                    onClick={() => setConfirmingCancel(false)}
                  >
                    Keep order
                  </button>
                </span>
              )}
              {actionError ? (
                <p className="field-error" role="alert">
                  {actionError}
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        <aside className="panel" aria-label="Order progress">
          <h2 style={{ fontSize: 22 }}>Progress</h2>
          <OrderTimeline order={order} />
          <button type="button" className="button secondary small" onClick={refetch}>
            Refresh status
          </button>
        </aside>
      </div>
    </main>
  );
}
