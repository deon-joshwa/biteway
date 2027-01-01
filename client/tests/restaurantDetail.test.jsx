import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import RestaurantDetail from '../src/pages/RestaurantDetail.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { RESTAURANTS, fakeState, setSession } from './helpers/fakeApi.js';

function renderDetail(id) {
  return render(
    <MemoryRouter initialEntries={[`/restaurants/${id}`]}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/restaurants/:id" element={<RestaurantDetail />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
});

describe('RestaurantDetail (F02, real API)', () => {
  it('renders the menu with veg markers and prices in paise', async () => {
    renderDetail(RESTAURANTS[0].id);
    expect(await screen.findByText('Neer Dosa')).toBeInTheDocument();
    expect(screen.getByText('₹60.00')).toBeInTheDocument();
    expect(screen.getAllByLabelText('Vegetarian').length).toBeGreaterThan(0);
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });

  it('shows a closed badge for a closed restaurant', async () => {
    renderDetail(RESTAURANTS[2].id);
    expect(await screen.findByText('Margherita Classica')).toBeInTheDocument();
    expect(screen.getByText(/Closed — browse the menu/)).toBeInTheDocument();
  });

  it('lets a customer review a delivered order and shows the aggregate rating', async () => {
    setSession('customer@example.com');
    const customer = fakeState.users.find((u) => u.email === 'customer@example.com');
    const coastal = RESTAURANTS[0];
    fakeState.orders = [
      {
        id: 'order-review-1',
        orderNumber: 'BW-REV-0001',
        userId: customer.id,
        restaurantId: coastal.id,
        items: [{ foodId: 'f1', name: 'Neer Dosa', unitPrice: 6000, quantity: 1, lineTotal: 6000 }],
        deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
        contactPhone: customer.phone,
        paymentMethod: 'COD',
        subtotal: 6000,
        deliveryFee: 4000,
        tax: 300,
        discount: 0,
        total: 10300,
        status: 'DELIVERED',
        statusHistory: [{ status: 'DELIVERED', at: new Date().toISOString(), by: customer.id }],
        createdAt: new Date().toISOString(),
      },
    ];

    renderDetail(coastal.id);
    expect(await screen.findByText('No reviews yet for this restaurant.')).toBeInTheDocument();

    const orderSelect = await screen.findByLabelText('Your delivered order');
    expect(orderSelect.value).toBe('order-review-1');
    fireEvent.change(screen.getByLabelText('Your rating'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Review (optional)'), { target: { value: 'Tasty dosa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post review' }));

    expect(await screen.findByText('Tasty dosa')).toBeInTheDocument();
    expect(await screen.findByText(/★ 4\.0 \(1 review\)/)).toBeInTheDocument();
  });
});
