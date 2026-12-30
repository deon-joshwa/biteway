import { Link } from 'react-router-dom';
import { formatPaise } from '../../utils/money.js';

export default function RestaurantCard({ restaurant }) {
  return (
    <Link className="restaurant-card" to={`/restaurants/${restaurant.id}`}>
      <img src={restaurant.image} alt="" loading="lazy" />
      <div className="restaurant-card-body">
        <h3>{restaurant.name}</h3>
        <p className="card-meta">
          {restaurant.cuisine.join(' · ')} — {restaurant.address}
        </p>
        <p className="card-meta">
          ★ {Number(restaurant.rating).toFixed(1)} ({restaurant.reviewCount} reviews) · Minimum{' '}
          <span className="price">{formatPaise(restaurant.minOrder)}</span>
        </p>
        <p style={{ marginTop: 8 }}>
          {restaurant.isOpen ? (
            <span className="badge open">Open now</span>
          ) : (
            <span className="badge closed">Closed</span>
          )}
        </p>
      </div>
    </Link>
  );
}
