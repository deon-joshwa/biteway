import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import Checkout from '../src/pages/Checkout.jsx';
import OrderDetail from '../src/pages/OrderDetail.jsx';
import { FOODS, setSession } from './helpers/fakeApi.js';

const biryani = FOODS.find((f) => f.name === 'Chicken Dum Biryani');

beforeEach(() => {
  localStorage.clear();
  setSession('customer@example.com');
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
});

afterEach(() => {
  cleanup();
});

describe('Checkout (F06, real API)', () => {
  it('quotes server totals (delivery + 5% tax) and places a COD order', async () => {
    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    // Server quote: 17900 subtotal + 4000 delivery + 895 tax (5%) = 22795 paise.
    expect(await screen.findByText('₹227.95')).toBeInTheDocument();
    expect(screen.getByText('Tax (5%)')).toBeInTheDocument();
    // The checkout form defaults the phone from the loaded profile; wait for
    // that async default before placing (quote can resolve first).
    expect(await screen.findByDisplayValue('9876543210')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByText(/Order placed/)).toBeInTheDocument();
    expect(screen.getByText(/BW-\d{6}-\d{4}/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('biteway_cart_v1'))).toEqual([]);
  });

  it('applies a coupon to the quote and places the discounted COD order', async () => {
    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('₹227.95')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('9876543210')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Coupon code'), { target: { value: 'WELCOME10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply coupon' }));

    // 10% off 17900 = 1790 discount; tax on discounted 16110; total 20916.
    expect(await screen.findByText('Coupon applied: -₹17.90')).toBeInTheDocument();
    expect(await screen.findByText('₹209.16')).toBeInTheDocument();
    expect(screen.getByText(/Discount \(WELCOME10\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
    expect(await screen.findByText(/Order placed/)).toBeInTheDocument();
  });
});
