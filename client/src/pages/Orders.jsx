import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, Loading } from '../components/common/States.jsx';
import * as orderApi from '../services/orderApi.js';
import { listRestaurants } from '../services/restaurantApi.js';
import StatusBadge from '../components/orders/StatusBadge.jsx';
import { formatPaise } from '../utils/money.js';
import { toApiError } from '../utils/apiError.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Orders() {
  const { user } = useAuth();
  const { reorderFrom } = useCart();
  const [orders, setOrders] = useState([]);
  const [restaurantNames, setRestaurantNames] = useState({});
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;

  const load = useCallback(async () => {
    // Staff/admin accounts have no order history endpoint access — never fire
    // /api/orders/my for them (it 403s); the guard below renders directly.
    if (user && user.role !== 'customer') return;
    setStatus('loading');
    try {
      const [mine, restaurants] = await Promise.all([
        orderApi.listMine({ limit, page }),
        listRestaurants({ limit: 50 }).catch(() => ({ data: [] })),
      ]);
      setOrders(mine.data || []);
      setTotal(mine.total || 0);
      const names = {};
      for (const r of restaurants.data || []) names[r.id] = r.name;
      setRestaurantNames(names);
      setStatus('ready');
    } catch (e) {
      setError(toApiError(e).message);
      setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, page]);

  useEffect(() => {
    load();
  }, [load]);

  if (user && user.role !== 'customer') {
    const isStaff = user.role === 'restaurant_staff';
    return (
      <main className="page">
        <h1>Your orders</h1>
        <div className="state-box" role="alert">
          <h2>Customer accounts only</h2>
          <p className="muted">
            Order history is for customer accounts. This {isStaff ? 'staff' : 'admin'} account
            manages orders from the {isStaff ? 'Staff' : 'Admin'} board instead.
          </p>
          <Link className="button" to="/admin">
            Go to {isStaff ? 'Staff' : 'Admin'} board
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>Your orders</h1>
      {status === 'loading' && <Loading label="Loading your orders…" />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}
      {status === 'ready' && orders.length === 0 && (
        <EmptyState title="No orders yet">
          <p className="muted">Your placed orders will show up here. Browse restaurants to add dishes.</p>
          <Link className="button" to="/restaurants">
            Browse restaurants
          </Link>
        </EmptyState>
      )}
      {status === 'ready' && orders.length > 0 && (
        <>
          {orders.map((o) => {
            const isTerminal = o.status === 'DELIVERED' || o.status === 'CANCELLED';
            return (
              <Link key={o.id} className="order-card" to={`/orders/${o.id}`}>
                <strong>{o.orderNumber}</strong>{' '}
                <StatusBadge status={o.status} />
                <p className="card-meta" style={{ marginTop: 6, marginBottom: 2 }}>
                  {o.restaurantName || restaurantNames[o.restaurantId] || 'Restaurant'},{' '}
                  {(o.items || []).map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                </p>
                <p className="card-meta" style={{ margin: 0 }}>
                  {new Date(o.createdAt).toLocaleString('en-IN')}, <span className="money">{formatPaise(o.total)}</span>,
                  Cash on delivery
                </p>
                {isTerminal && (
                  <button
                    type="button"
                    className="button secondary small"
                    style={{ marginTop: 8 }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      reorderFrom(o);
                    }}
                  >
                    Reorder
                  </button>
                )}
              </Link>
            );
          })}
          {total > limit && (
            <div className="pagination-bar" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="button secondary small"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="page-label">
                Page {page} of {Math.max(1, Math.ceil(total / limit))}
              </span>
              <button
                type="button"
                className="button secondary small"
                disabled={page * limit >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
              <span className="muted pagination-showing">Showing {orders.length} of {total} orders</span>
            </div>
          )}
        </>
      )}
    </main>
  );
}