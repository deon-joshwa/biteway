import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import RestaurantDetail from '../src/pages/RestaurantDetail.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import { RESTAURANTS } from '../src/mocks/mockData.js';

function renderDetail(id) {
  return render(
    <MemoryRouter initialEntries={[`/restaurants/${id}`]}>
      <CartProvider>
        <Routes>
          <Route path="/restaurants/:id" element={<RestaurantDetail />} />
        </Routes>
      </CartProvider>
    </MemoryRouter>,
  );
}

describe('RestaurantDetail (F02, mock API)', () => {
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
});
