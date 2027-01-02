import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FoodRow from '../components/food/FoodRow.jsx';
import SmartImage from '../components/common/SmartImage.jsx';
import { EmptyState, ErrorState, Loading } from '../components/common/States.jsx';
import { getMenu, getRestaurant } from '../services/restaurantApi.js';
import * as reviewApi from '../services/reviewApi.js';
import * as orderApi from '../services/orderApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPaise } from '../utils/money.js';
import { apiErrorText, toApiError } from '../utils/apiError.js';

export default function RestaurantDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [reviewForm, setReviewForm] = useState({ orderId: '', rating: 5, comment: '' });
  const [reviewError, setReviewError] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Only show loading if we don't have data yet
      if (!hasLoadedRef.current) setStatus('loading');
      try {
        const [{ restaurant: r }, menu, reviewsRes] = await Promise.all([
          getRestaurant(id),
          getMenu(id),
          reviewApi.listForRestaurant(id, { limit: 50 }).catch(() => ({ data: [] })),
        ]);
        if (cancelled) return;
        setRestaurant(r);
        setReviews(reviewsRes.data || []);
        setFoods(menu.data || []);
        setCategories([...new Set((menu.data || []).map((f) => f.category))]);
        setStatus('ready');
        hasLoadedRef.current = true;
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
  }, [id]);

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

  // Delivered orders of this customer at this restaurant that can be reviewed.
  useEffect(() => {
    if (!user || user.role !== 'customer') {
      setEligibleOrders([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await orderApi.listMine({ limit: 50 });
        const eligible = (res.data || []).filter((o) => o.restaurantId === id && o.status === 'DELIVERED');
        if (cancelled) return;
        setEligibleOrders(eligible);
        setReviewForm((prev) => ({
          ...prev,
          orderId: eligible.some((o) => o.id === prev.orderId) ? prev.orderId : eligible[0]?.id || '',
        }));
      } catch {
        if (!cancelled) setEligibleOrders([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, user]);

  const unreviewedOrders = eligibleOrders.filter(
    (o) => !reviews.some((r) => r.orderId === o.id && r.user?.id === user?.id)
  );

  async function submitReview(e) {
    e.preventDefault();
    setReviewError('');
    setReviewBusy(true);
    try {
      const res = await reviewApi.createReview({
        restaurantId: id,
        orderId: reviewForm.orderId,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      });
      const newReview = res.review;
      // Optimistically update local state - add new review to list
      setReviews((prev) => [newReview, ...prev]);
      // Update restaurant review count and rating
      setRestaurant((prev) => {
        if (!prev) return prev;
        const newCount = prev.reviewCount + 1;
        const newRating = ((prev.rating * prev.reviewCount) + Number(reviewForm.rating)) / newCount;
        return { ...prev, reviewCount: newCount, rating: newRating };
      });
      setReviewForm((prev) => ({ ...prev, comment: '' }));
      // Remove the order from unreviewedOrders
      setEligibleOrders((prev) => prev.filter((o) => o.id !== reviewForm.orderId));
    } catch (err) {
      setReviewError(apiErrorText(err));
    } finally {
      setReviewBusy(false);
    }
  }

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
        <ErrorState message={error || 'Restaurant not found.'} onRetry={() => window.location.reload()} />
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
      <div className="detail-hero">
        <SmartImage src={restaurant.image} alt={restaurant.name} loading="eager" />
        <div className="detail-hero-body">
          <h1 style={{ marginBottom: 4 }}>{restaurant.name}</h1>
          <p className="muted" style={{ marginBottom: 8 }}>
            {restaurant.cuisine.join(', ')} — {restaurant.address}
          </p>
          <div className="micro-pill-row" style={{ marginTop: 0, marginBottom: 10 }}>
            {restaurant.reviewCount > 0 ? (
              <span className="micro-pill money">
                ★ {Number(restaurant.rating).toFixed(1)} ({restaurant.reviewCount}{' '}
                {restaurant.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            ) : (
              <span className="micro-pill">No reviews yet</span>
            )}
            <span className="micro-pill">
              Min <span className="money">{formatPaise(restaurant.minOrder)}</span>
            </span>
            {restaurant.etaMinutes ? <span className="micro-pill">~{restaurant.etaMinutes} min</span> : null}
            {restaurant.opensAt && restaurant.closesAt ? (
              <span className="micro-pill">
                Open {restaurant.opensAt} – {restaurant.closesAt}
              </span>
            ) : null}
          </div>
          <p style={{ marginBottom: 0 }}>
            {restaurant.isOpen ? (
              <span className="badge open">Open now</span>
            ) : (
              <span className="badge closed">Closed — browse the menu, ordering is disabled</span>
            )}
          </p>
        </div>
      </div>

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
          {foods.map((f, index) => (
            <FoodRow key={f.id} food={f} restaurantName={restaurant.name} showRestaurant={false} orderingDisabled={!restaurant.isOpen || Boolean(user && user.role !== 'customer')} loading={index < 3 ? 'eager' : 'lazy'} />
          ))}
        </div>
      )}

      <section aria-labelledby="restaurant-reviews-heading" style={{ marginTop: 28 }}>
        <h2 id="restaurant-reviews-heading">Reviews{restaurant.reviewCount > 0 ? ` (${restaurant.reviewCount})` : ''}</h2>
        {reviews.length === 0 ? (
          <p className="muted">No reviews yet for this restaurant.</p>
        ) : (
          reviews.map((r) => (
            <article key={r.id} className="panel" style={{ marginBottom: 12 }}>
              <p>
                <strong>{r.user?.name || 'Customer'}</strong> <span className="badge price">★ {r.rating}</span>
              </p>
              {r.comment ? <p>{r.comment}</p> : null}
              <p className="card-meta" style={{ margin: 0 }}>
                {new Date(r.createdAt).toLocaleDateString('en-IN')}
              </p>
            </article>
          ))
        )}

        {user?.role === 'customer' ? (
          unreviewedOrders.length > 0 ? (
            <form onSubmit={submitReview} className="panel" style={{ marginTop: 16 }}>
              <h3>Write a review</h3>
              <div className="field">
                <label htmlFor="review-order">Your delivered order</label>
                <select
                  id="review-order"
                  value={reviewForm.orderId}
                  onChange={(e) => setReviewForm({ ...reviewForm, orderId: e.target.value })}
                  required
                >
                  {unreviewedOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} — {new Date(o.createdAt).toLocaleDateString('en-IN')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="review-rating">Your rating</label>
                <select
                  id="review-rating"
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} star{n === 1 ? '' : 's'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="review-comment">Review (optional)</label>
                <textarea
                  id="review-comment"
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  rows={3}
                  maxLength={500}
                />
              </div>
              {reviewError ? (
                <p className="field-error" role="alert">
                  {reviewError}
                </p>
              ) : null}
              <button type="submit" className="button" disabled={reviewBusy}>
                Post review
              </button>
            </form>
          ) : eligibleOrders.length > 0 ? (
            <p className="muted">You have already reviewed every delivered order from this restaurant.</p>
          ) : (
            <p className="muted">Get a delivery from this restaurant to leave a review.</p>
          )
        ) : !user ? (
          <p className="muted">
            <Link to="/login">Log in</Link> to write a review.
          </p>
        ) : null}
      </section>
    </main>
  );
}
