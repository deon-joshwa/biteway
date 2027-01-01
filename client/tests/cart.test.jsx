import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CartProvider, useCart } from '../src/context/CartContext.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import Cart from '../src/pages/Cart.jsx';
import { FOODS } from './helpers/fakeApi.js';
import { MemoryRouter } from 'react-router-dom';

const dosa = FOODS.find((f) => f.name === 'Neer Dosa');
const biryani = FOODS.find((f) => f.name === 'Chicken Dum Biryani');

function Probe() {
  const cart = useCart();
  const [error, setError] = useState('');
  return (
    <div>
      <span>count:{cart.count}</span>
      <span>subtotal:{cart.subtotal}</span>
      <button type="button" onClick={() => cart.addItem({ ...dosa, restaurantName: 'Coastal Spice Kitchen' })}>
        add dosa
      </button>
      <button
        type="button"
        onClick={() => {
          try {
            cart.addItem(biryani);
          } catch (e) {
            setError(e.message);
          }
        }}
      >
        add biryani
      </button>
      {error ? <span role="alert">{error}</span> : null}
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('CartContext (F05)', () => {
  it('adds, counts paise subtotal, persists and rejects a second restaurant', () => {
    render(
      <CartProvider>
        <Probe />
      </CartProvider>,
    );
    fireEvent.click(screen.getByText('add dosa'));
    fireEvent.click(screen.getByText('add dosa'));
    expect(screen.getByText('count:2')).toBeInTheDocument();
    expect(screen.getByText(`subtotal:${dosa.price * 2}`)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('biteway_cart_v1'))[0].quantity).toBe(2);
    fireEvent.click(screen.getByText('add biryani'));
    expect(screen.getByRole('alert')).toHaveTextContent(/Clear the cart/);
  });

  it('cart summary always shows the minimum-order line (snapshot-backed)', async () => {
    localStorage.setItem(
      'biteway_cart_v1',
      JSON.stringify([
        {
          foodId: dosa.id,
          name: dosa.name,
          price: dosa.price,
          image: '',
          isVeg: true,
          restaurantId: dosa.restaurantId,
          restaurantName: 'Coastal Spice Kitchen',
          restaurantMinOrder: 9900,
          quantity: 2,
        },
      ]),
    );
    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <Cart />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/Minimum order/)).toBeInTheDocument();
    expect(screen.getByText(/met ✓/)).toBeInTheDocument();
  });

  it('cart page shows the empty state with guidance', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <Cart />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.getByText('Browse restaurants to add dishes.')).toBeInTheDocument();
  });
});
