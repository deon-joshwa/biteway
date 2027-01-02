import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import RestaurantCard from '../components/restaurant/RestaurantCard.jsx';
import { ErrorState, Loading } from '../components/common/States.jsx';
import FilterSidebar, { FilterGroup } from '../components/common/FilterSidebar.jsx';
import PromoHero from '../components/common/PromoHero.jsx';
import SummaryWidget from '../components/common/SummaryWidget.jsx';
import { listRestaurants } from '../services/restaurantApi.js';
import { toApiError } from '../utils/apiError.js';

const CACHE_KEY = 'biteway_restaurants_cache';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function loadFromCache() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    return data;
  } catch {
    return null;
  }
}

function saveToCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // Ignore cache errors
  }
}

export default function Home() {
  const [restaurants, setRestaurants] = useState(() => loadFromCache() || []);
  const [status, setStatus] = useState(() => loadFromCache() ? 'ready' : 'loading');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    // Don't clear restaurants on reload - keep previous data visible
    // Only set loading if we don't have data yet
    if (!restaurants.length) setStatus('loading');
    try {
      const res = await listRestaurants({ limit: 50 });
      const data = res.data || [];
      setRestaurants(data);
      saveToCache(data);
      setStatus('ready');
    } catch (e) {
      setError(toApiError(e).message);
      // Don't clear restaurants on error - keep showing what we have
      if (!restaurants.length) setStatus('error');
    }
  }, [restaurants.length]);

  useEffect(() => {
    load();
  }, [load]);

  const cuisines = useMemo(
    () => [...new Set(restaurants.flatMap((r) => r.cuisine || []))],
    [restaurants],
  );
  const openRestaurants = restaurants.filter((r) => r.isOpen);

  return (
    <main className="page">
      <div className="listing-shell">
        <FilterSidebar>
          <FilterGroup title="Cuisine" defaultOpen activeCount={0}>
            {cuisines.map((c) => (
              <Link key={c} className="filter-tree-link" to={`/restaurants?cuisine=${encodeURIComponent(c)}`}>
                <span aria-hidden="true">↳</span> {c}
              </Link>
            ))}
          </FilterGroup>
          <FilterGroup title="Dietary">
            <Link className="filter-tree-link" to="/search?veg=true">
              <span aria-hidden="true">↳</span> Vegetarian
            </Link>
            <Link className="filter-tree-link" to="/search">
              <span aria-hidden="true">↳</span> Veg &amp; non-veg
            </Link>
          </FilterGroup>
          <FilterGroup title="Quick picks">
            <Link className="filter-tree-link" to="/restaurants?minRating=4.3">
              <span aria-hidden="true">↳</span> Rated 4.3+
            </Link>
            <Link className="filter-tree-link" to="/search?category=Biryani">
              <span aria-hidden="true">↳</span> Biryani
            </Link>
            <Link className="filter-tree-link" to="/search?category=Breakfast">
              <span aria-hidden="true">↳</span> Breakfast
            </Link>
          </FilterGroup>
        </FilterSidebar>

        <div className="listing-main">
          <div className="split-row">
            <PromoHero />
            <SummaryWidget
              openCount={status === 'ready' ? openRestaurants.length : null}
              openCovers={openRestaurants.map((r) => ({ src: r.image, name: r.name }))}
            />
          </div>

          <div className="section-head">
            <h2>Restaurants near you</h2>
          </div>
          {status === 'loading' && <Loading label="Loading restaurants…" />}
          {status === 'error' && <ErrorState message={error} onRetry={load} />}
          {status === 'ready' && restaurants.length === 0 && (
            <p className="muted">No restaurants are listed yet. Check back soon.</p>
          )}
          {status === 'ready' && restaurants.length > 0 && (
            <div className="card-grid">
              {restaurants.map((r) => (
                <RestaurantCard key={r.id} restaurant={r} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
