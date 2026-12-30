import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Search from '../src/pages/Search.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';

describe('Search (F03, mock API)', () => {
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
});
