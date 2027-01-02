import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';

/**
 * Vibrant gradient promo banner shown beside the summary widget on Home.
 * Search submits to the existing /search?q= route — no new behavior.
 */
export default function PromoHero() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  return (
    <section className="promo-hero" aria-labelledby="promo-hero-heading">
      <h1 id="promo-hero-heading">Craving Something Fresh?</h1>
      <p className="promo-sub">Local kitchens, cash on delivery, no account needed to browse.</p>
      <div className="promo-features" aria-label="Highlights">
        <span className="glass-pill">Fresh local kitchens</span>
        <span className="glass-pill">Cash on delivery</span>
        <span className="glass-pill">Fast tracking</span>
      </div>
      <Link className="promo-cta" to="/restaurants">
        Browse restaurants
      </Link>
      <form
        className="promo-search"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
        }}
      >
        <label htmlFor="home-search" style={{ position: 'absolute', left: '-9999px' }}>
          Search dishes or restaurants
        </label>
        <input
          id="home-search"
          type="search"
          placeholder="Search dosa, biryani…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="button" type="submit">
          Search
        </button>
      </form>
    </section>
  );
}
