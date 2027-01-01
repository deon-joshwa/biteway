import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FoodRow from '../components/food/FoodRow.jsx';
import { EmptyState, ErrorState, Loading } from '../components/common/States.jsx';
import { searchFoods } from '../services/foodApi.js';
import { listRestaurants } from '../services/restaurantApi.js';
import { toApiError } from '../utils/apiError.js';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const veg = searchParams.get('veg') || '';
  const minPriceRupees = searchParams.get('minPrice') || '';
  const maxPriceRupees = searchParams.get('maxPrice') || '';

  const [results, setResults] = useState([]);
  const [restaurantNames, setRestaurantNames] = useState({});
  const [restaurantMinOrders, setRestaurantMinOrders] = useState({});
  const [restaurantClosed, setRestaurantClosed] = useState({});
  // Results must not render as orderable until the closed-map is known;
  // rendering first let closed-restaurant dishes show active buttons.
  const [restaurantStatus, setRestaurantStatus] = useState('loading');
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all = await searchFoods({ limit: 50 });
        if (!cancelled) setCategories([...new Set((all.data || []).map((f) => f.category))]);
      } catch {
        /* categories are a filter nicety; the main search below surfaces errors */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // The real API has no restaurantName on foods and treats veg=false as a
  // non-veg-only filter, so only send veg when the diet filter is on and
  // resolve names from the restaurant list by restaurantId.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await listRestaurants({ limit: 50 });
        const names = {};
        const closed = {};
        const minOrders = {};
        for (const r of res.data || []) {
          names[r.id] = r.name;
          closed[r.id] = !r.isOpen;
          minOrders[r.id] = r.minOrder;
        }
        if (!cancelled) {
          setRestaurantNames(names);
          setRestaurantMinOrders(minOrders);
          setRestaurantClosed(closed);
          setRestaurantStatus('ready');
        }
      } catch {
        // Unknown open/closed state: results still render below, but with
        // ordering disabled (see orderingDisabled) rather than assumed open.
        if (!cancelled) setRestaurantStatus('failed');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await searchFoods({
        q,
        category,
        veg: veg === 'true' ? true : undefined,
        minPrice: minPriceRupees ? Math.round(Number(minPriceRupees) * 100) : undefined,
        maxPrice: maxPriceRupees ? Math.round(Number(maxPriceRupees) * 100) : undefined,
        limit: 50,
      });
      setResults(res.data || []);
      setStatus('ready');
    } catch (e) {
      setError(toApiError(e).message);
      setStatus('error');
    }
  }, [q, category, veg, minPriceRupees, maxPriceRupees]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const update = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v !== '' && v != null) next.set(k, String(v));
      else next.delete(k);
    }
    setSearchParams(next, { replace: true });
  };

  const hasActiveFilters = q || category || veg || minPriceRupees || maxPriceRupees;

  return (
    <main className="page">
      <h1>Search food</h1>
      <p className="muted">Dishes from every restaurant. Filters combine: category, veg, and price in rupees.</p>

      <div className="filters-header">
        <h2>Filters</h2>
        <button
          type="button"
          className="filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="filters-panel"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {filtersOpen ? 'Hide filters' : 'Show filters'}
        </button>
      </div>
      <div
        id="filters-panel"
        className={`filters${filtersOpen ? ' open' : ''}`}
        aria-label="Search filters"
        role="region"
      >
        <div className="field field-dish">
          <label htmlFor="search-q">Dish</label>
          <input
            id="search-q"
            type="search"
            value={q}
            placeholder="Biryani, dosa, salad…"
            onChange={(e) => update({ q: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="search-category">Category</label>
          <select id="search-category" value={category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="search-veg">Diet</label>
          <select id="search-veg" value={veg} onChange={(e) => update({ veg: e.target.value })}>
            <option value="">Veg and non-veg</option>
            <option value="true">Vegetarian only</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="search-min">Min price (₹)</label>
          <input
            id="search-min"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={minPriceRupees}
            placeholder="Any"
            onChange={(e) => update({ minPrice: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="search-max">Max price (₹)</label>
          <input
            id="search-max"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={maxPriceRupees}
            placeholder="Any"
            onChange={(e) => update({ maxPrice: e.target.value })}
          />
        </div>
        {hasActiveFilters && (
          <div className="field field-clear" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="button" className="button secondary" onClick={() => setSearchParams({}, { replace: true })}>
              Clear filters
            </button>
          </div>
        )}
      </div>

      {(status === 'loading' || restaurantStatus === 'loading') && <Loading label="Searching dishes…" />}
      {status === 'error' && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {status === 'ready' && restaurantStatus !== 'loading' && results.length === 0 && (
        <EmptyState title="No dishes match those filters">
          <p className="muted">Try a different dish name or a wider price range. Browse restaurants to add dishes.</p>
          <button type="button" className="button" onClick={() => setSearchParams({}, { replace: true })}>
            Clear filters
          </button>
        </EmptyState>
      )}
      {status === 'ready' && restaurantStatus !== 'loading' && results.length > 0 && (
        <>
          <h2 className="results-heading">
            {results.length} {results.length === 1 ? 'dish' : 'dishes'} found
          </h2>
          <div className="food-list">
            {results.map((f, index) => (
              <FoodRow
                key={f.id}
                food={f}
                restaurantName={restaurantNames[f.restaurantId] || f.restaurantName}
                restaurantMinOrder={restaurantMinOrders[f.restaurantId]}
                restaurantClosed={Boolean(restaurantClosed[f.restaurantId])}
                orderingDisabled={restaurantStatus !== 'ready' || Boolean(restaurantClosed[f.restaurantId])}
                loading={index < 3 ? 'eager' : 'lazy'}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
