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

  it('shows the minimum-order met line exactly once when the minimum is met', async () => {
    localStorage.setItem(
      'biteway_cart_v1',
      JSON.stringify([
        {
          foodId: biryani.id,
          name: biryani.name,
          price: biryani.price,
          image: biryani.image,
          isVeg: biryani.isVeg,
          restaurantId: biryani.restaurantId,
          restaurantName: 'Malabar Biryani House',
          quantity: 1,
        },
      ]),
    );
    const { container } = render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <Cart />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/met ✓/)).toBeInTheDocument();
    const metLines = [...container.querySelectorAll('p')].filter(
      (p) => p.textContent.includes('Minimum order') && p.textContent.includes('met ✓'),
    );
    expect(metLines).toHaveLength(1);
    expect(metLines[0].textContent).toMatch(/₹[\d,]+\.\d{2}/);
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
