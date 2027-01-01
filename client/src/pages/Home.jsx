import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RestaurantCard from '../components/restaurant/RestaurantCard.jsx';
import { ErrorState, Loading } from '../components/common/States.jsx';
import { listRestaurants } from '../services/restaurantApi.js';
import { toApiError } from '../utils/apiError.js';

export default function Home() {
  const [restaurants, setRestaurants] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await listRestaurants({ limit: 50 });
      setRestaurants(res.data || []);
      setStatus('ready');
    } catch (e) {
      setError(toApiError(e).message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cuisines = [...new Set(restaurants.flatMap((r) => r.cuisine || []))];

  return (
    <main className="page">
      <section className="hero">
        <h1>Order in, eat well.</h1>
        <p className="muted">Local kitchens near you, cash on delivery, no account needed to browse.</p>
        <form
          className="hero-search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
          }}
        >
          <label className="muted" htmlFor="home-search" style={{ position: 'absolute', left: '-9999px' }}>
            Search dishes or restaurants
          </label>
          <input
            id="home-search"
            type="search"
            placeholder="Search dosa, biryani..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="button" type="submit">
            Search
          </button>
        </form>
        <div className="chip-row" aria-label="Cuisines">
          {cuisines.map((c) => (
            <Link key={c} className="chip" to={`/restaurants?cuisine=${encodeURIComponent(c)}`}>
              {c}
            </Link>
          ))}
        </div>
      </section>

      <h2>Restaurants near you</h2>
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
    </main>
  );
}
