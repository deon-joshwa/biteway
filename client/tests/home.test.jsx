import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Home from '../src/pages/Home.jsx';

describe('Home (F01, real API)', () => {
  it('shows the search field and restaurant cards from the service layer', async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText('Search dishes or restaurants')).toBeInTheDocument();
    expect(await screen.findByText('Coastal Spice Kitchen')).toBeInTheDocument();
    expect(screen.getByText('Napoli Slice')).toBeInTheDocument();
    expect(screen.getAllByText('Closed').length).toBeGreaterThan(0);
  });
});
