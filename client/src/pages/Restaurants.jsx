import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import RestaurantCard from '../components/restaurant/RestaurantCard.jsx';
import { EmptyState, ErrorState, Loading } from '../components/common/States.jsx';
import { listRestaurants } from '../services/restaurantApi.js';
import { toApiError } from '../utils/apiError.js';

export default function Restaurants() {
  const [searchParams, setSearchParams] = useSearchParams();
  const cuisine = searchParams.get('cuisine') || '';
  const minRating = searchParams.get('minRating') || '';
  const q = searchParams.get('q') || '';

  const [all, setAll] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await listRestaurants({ limit: 50 });
      setAll(res.data || []);
      setStatus('ready');
    } catch (e) {
      setError(toApiError(e).message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cuisines = useMemo(() => [...new Set(all.flatMap((r) => r.cuisine || []))], [all]);

  const filtered = all.filter(
    (r) =>
      (!cuisine || (r.cuisine || []).some((c) => c.toLowerCase() === cuisine.toLowerCase())) &&
      (!minRating || r.rating >= Number(minRating)) &&
      (!q || `${r.name} ${r.description} ${(r.cuisine || []).join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  );

  const update = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, String(v));
      else next.delete(k);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <main className="page">
      <h1>Restaurants</h1>
      <p className="muted">Closed kitchens are shown too — ordering is disabled until they reopen.</p>

      <div className="filters" aria-label="Filters">
        <div className="field">
          <label htmlFor="filter-q">Search</label>
          <input
            id="filter-q"
            type="search"
            value={q}
            placeholder="Name or cuisine"
            onChange={(e) => update({ q: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="filter-cuisine">Cuisine</label>
          <select id="filter-cuisine" value={cuisine} onChange={(e) => update({ cuisine: e.target.value })}>
            <option value="">All cuisines</option>
            {cuisines.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-rating">Minimum rating</label>
          <select id="filter-rating" value={minRating} onChange={(e) => update({ minRating: e.target.value })}>
            <option value="">Any rating</option>
            <option value="4">4.0 and up</option>
            <option value="4.3">4.3 and up</option>
            <option value="4.5">4.5 and up</option>
          </select>
        </div>
        <div className="field" style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button
            type="button"
            className="button secondary"
            onClick={() => setSearchParams({}, { replace: true })}
          >
            Clear filters
          </button>
        </div>
      </div>

      {status === 'loading' && <Loading label="Loading restaurants…" />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}
      {status === 'ready' && filtered.length === 0 && (
        <EmptyState title="No restaurants match those filters">
          <p className="muted">Try a different cuisine or rating, or clear the filters to see everything.</p>
          <button type="button" className="button" onClick={() => setSearchParams({}, { replace: true })}>
            Clear filters
          </button>
        </EmptyState>
      )}
      {status === 'ready' && filtered.length > 0 && (
        <>
          <h2 className="sr-only">Restaurant results</h2>
          <div className="card-grid">
            {filtered.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
