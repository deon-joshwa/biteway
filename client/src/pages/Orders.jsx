import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, Loading } from '../components/common/States.jsx';
import * as orderApi from '../services/orderApi.js';
import { listRestaurants } from '../services/restaurantApi.js';
import StatusBadge from '../components/orders/StatusBadge.jsx';
import { formatPaise } from '../utils/money.js';
import { toApiError } from '../utils/apiError.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [restaurantNames, setRestaurantNames] = useState({});
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    // Staff/admin accounts have no order history endpoint access — never fire
    // /api/orders/my for them (it 403s); the guard below renders directly.
    if (user && user.role !== 'customer') return;
    setStatus('loading');
    try {
      const [mine, restaurants] = await Promise.all([
        orderApi.listMine({ limit: 50 }),
        listRestaurants({ limit: 50 }).catch(() => ({ data: [] })),
      ]);
      setOrders(mine.data || []);
      const names = {};
      for (const r of restaurants.data || []) names[r.id] = r.name;
      setRestaurantNames(names);
      setStatus('ready');
    } catch (e) {
      setError(toApiError(e).message);
      setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  useEffect(() => {
    load();
  }, [load]);

  if (user && user.role !== 'customer') {
    return (
      <main className="page">
        <h1>Your orders</h1>
        <div className="state-box" role="alert">
          <h2>Customer accounts only</h2>
          <p className="muted">
            Order history is for customer accounts. This {user.role === 'admin' ? 'admin' : 'restaurant staff'} account
            manages orders from the Admin board instead.
          </p>
          <Link className="button" to="/admin">
            Go to Admin board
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
      {status === 'ready' &&
        orders.map((o) => (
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
          </Link>
        ))}
    </main>
  );
}
