import { Link } from 'react-router-dom';
import SmartImage from '../common/SmartImage.jsx';
import { formatPaise } from '../../utils/money.js';

export default function RestaurantCard({ restaurant }) {
  return (
    <Link className="restaurant-card" to={`/restaurants/${restaurant.id}`}>
      <SmartImage src={restaurant.image} alt={restaurant.name} />
      <div className="restaurant-card-body">
        <h3>{restaurant.name}</h3>
        <p className="card-meta clamp-2">
          {restaurant.cuisine.join(', ')} — {restaurant.address}
        </p>
        <div className="micro-pill-row" aria-label="Restaurant details">
          {restaurant.reviewCount > 0 ? (
            <span className="micro-pill">
              ★ <span className="money">{Number(restaurant.rating).toFixed(1)}</span>
              <span className="muted">({restaurant.reviewCount})</span>
            </span>
          ) : (
            <span className="micro-pill">No reviews yet</span>
          )}
          <span className="micro-pill">
            Min <span className="money">{formatPaise(restaurant.minOrder)}</span>
          </span>
          {restaurant.etaMinutes ? <span className="micro-pill">~{restaurant.etaMinutes} min</span> : null}
        </div>
        <p className="restaurant-card-status" style={{ marginBottom: 0 }}>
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
