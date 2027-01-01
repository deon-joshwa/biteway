import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FoodRow from '../components/food/FoodRow.jsx';
import { EmptyState, ErrorState, Loading } from '../components/common/States.jsx';
import { getMenu, getRestaurant } from '../services/restaurantApi.js';
import { formatPaise } from '../utils/money.js';
import { toApiError } from '../utils/apiError.js';

export default function RestaurantDetail() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatus('loading');
      try {
        const [{ restaurant: r }, menu] = await Promise.all([getRestaurant(id), getMenu(id)]);
        if (cancelled) return;
        setRestaurant(r);
        setFoods(menu.data || []);
        setCategories([...new Set((menu.data || []).map((f) => f.category))]);
        setStatus('ready');
      } catch (e) {
        if (!cancelled) {
          setError(toApiError(e, 'Restaurant not found.').message);
          setStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (!restaurant) return;
    let cancelled = false;
    (async () => {
      try {
        // Only send veg when the toggle is on: the real API treats veg=false
        // as a non-veg-only filter.
        const menu = await getMenu(id, { category, veg: vegOnly ? true : undefined });
        if (!cancelled) setFoods(menu.data || []);
      } catch {
        if (!cancelled) setError('Could not load the menu. Please try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, category, vegOnly, restaurant]);

  const shownCount = useMemo(() => foods.length, [foods]);

  if (status === 'loading') {
    return (
      <main className="page">
        <Loading label="Loading restaurant…" />
      </main>
    );
  }
  if (status === 'error' || !restaurant) {
    return (
      <main className="page">
        <ErrorState message={error || 'Restaurant not found.'} onRetry={() => setReloadKey((k) => k + 1)} />
        <p style={{ textAlign: 'center', marginTop: 16 }}>
          <Link to="/restaurants">Browse restaurants</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="page">
      <p>
        <Link to="/restaurants">← All restaurants</Link>
      </p>
      <h1>{restaurant.name}</h1>
      <p className="muted">
        {restaurant.cuisine.join(', ')} — {restaurant.address}. ★ {Number(restaurant.rating).toFixed(1)}
        {restaurant.reviewCount > 0 ? ` (${restaurant.reviewCount} reviews)` : ''}, Minimum order <span className="price">{formatPaise(restaurant.minOrder)}</span>
      </p>
      <p>
        {restaurant.isOpen ? (
          <span className="badge open">Open now</span>
        ) : (
          <span className="badge closed">Closed — browse the menu, ordering is disabled</span>
        )}
      </p>

      <div className="filters filters-two" aria-label="Menu filters">
        <div className="field">
          <label htmlFor="menu-category">Category</label>
          <select id="menu-category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="menu-veg">Diet</label>
          <select
            id="menu-veg"
            value={vegOnly ? 'true' : ''}
            onChange={(e) => setVegOnly(e.target.value === 'true')}
          >
            <option value="">Veg and non-veg</option>
            <option value="true">Vegetarian only</option>
          </select>
        </div>
      </div>

      <h2>Menu {shownCount ? `(${shownCount})` : ''}</h2>
      {foods.length === 0 ? (
        <EmptyState title="No dishes match those filters">
          <p className="muted">Try another category, or show veg and non-veg together.</p>
        </EmptyState>
      ) : (
        <div className="food-list">
          {foods.map((f) => (
            <FoodRow key={f.id} food={f} restaurantName={restaurant.name} orderingDisabled={!restaurant.isOpen} />
          ))}
        </div>
      )}
    </main>
  );
}
