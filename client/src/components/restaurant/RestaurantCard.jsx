import { Link } from 'react-router-dom';
import SmartImage from '../common/SmartImage.jsx';
import { formatPaise } from '../../utils/money.js';

export default function RestaurantCard({ restaurant }) {
  return (
    <Link className="restaurant-card" to={`/restaurants/${restaurant.id}`}>
      <SmartImage src={restaurant.image} alt={restaurant.name} />
      <div className="restaurant-card-body">
        <h3>{restaurant.name}</h3>
        <p className="card-meta">
          {restaurant.cuisine.join(', ')} — {restaurant.address}
        </p>
        <p className="card-meta">
          ★ {Number(restaurant.rating).toFixed(1)}
          {restaurant.reviewCount > 0 ? ` (${restaurant.reviewCount} reviews)` : ''}, Minimum{' '}
          <span className="price">{formatPaise(restaurant.minOrder)}</span>
        </p>
        <p className="card-badge-row">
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
