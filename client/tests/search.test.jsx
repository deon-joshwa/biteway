import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Search from '../src/pages/Search.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';

describe('Search (F03, real API)', () => {
  it('returns dishes from a restaurant for a query, with the restaurant named', async () => {
    render(
      <MemoryRouter initialEntries={['/search?q=biryani']}>
        <CartProvider>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Chicken Dum Biryani')).toBeInTheDocument();
    expect(screen.getAllByText('Malabar Biryani House').length).toBeGreaterThan(0);
  });

  it('marks dishes from a closed restaurant as Closed with ordering disabled', async () => {
    render(
      <MemoryRouter initialEntries={['/search?q=margherita']}>
        <CartProvider>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>,
    );

    const dish = await screen.findByText('Margherita Classica');
    const row = dish.closest('article');
    expect(within(row).getByText(/Napoli Slice \(Closed\)/)).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  });
});
