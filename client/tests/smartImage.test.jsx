import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import RestaurantCard from '../src/components/restaurant/RestaurantCard.jsx';
import FoodRow from '../src/components/food/FoodRow.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import { FALLBACK_IMAGE_URL } from '../src/utils/images.js';

const brokenRestaurant = {
  id: '665f1a2b3c4d5e6f7a8b9d99',
  name: 'Broken Image Kitchen',
  description: 'Test restaurant',
  cuisine: ['Italian', 'Pizza'],
  address: 'Somewhere, Mangaluru',
  image: 'https://example.invalid/broken-restaurant.jpg',
  rating: 4.0,
  reviewCount: 0,
  isOpen: true,
  minOrder: 9900,
};

describe('SmartImage fallback (PR #4 review)', () => {
  it('swaps a broken restaurant image to the fallback, then to a placeholder block', () => {
    const { container } = render(
      <MemoryRouter>
        <RestaurantCard restaurant={brokenRestaurant} />
      </MemoryRouter>,
    );
    const img = container.querySelector('.restaurant-card img');
    expect(img.getAttribute('src')).toContain('broken-restaurant.jpg');

    fireEvent.error(img);
    expect(container.querySelector('.restaurant-card img').getAttribute('src')).toBe(FALLBACK_IMAGE_URL);

    fireEvent.error(container.querySelector('.restaurant-card img'));
    expect(container.querySelector('.restaurant-card img')).toBeNull();
    expect(screen.getByTestId('img-fallback')).toBeInTheDocument();
  });

  it('swaps a broken food image to the fallback', () => {
    const food = {
      id: '665f1a2b3c4d5e6f7a8c99',
      restaurantId: brokenRestaurant.id,
      name: 'Broken Burger',
      description: 'Test food',
      category: 'Burgers',
      price: 19900,
      image: 'https://example.invalid/broken-food.jpg',
      isVeg: false,
      isAvailable: true,
    };
    const { container } = render(
      <MemoryRouter>
        <CartProvider>
          <FoodRow food={food} />
        </CartProvider>
      </MemoryRouter>,
    );
    fireEvent.error(container.querySelector('.food-row img'));
    // FoodRow renders thumbnails, so the fallback URL is downsized to w=300.
    expect(container.querySelector('.food-row img').getAttribute('src')).toBe(
      FALLBACK_IMAGE_URL.replace('w=900', 'w=300')
    );
  });
});
