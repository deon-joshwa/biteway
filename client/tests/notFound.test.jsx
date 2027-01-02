import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../src/app/App.jsx';

afterEach(() => {
  cleanup();
});

describe('404 route', () => {
  it('shows a friendly page-not-found with links home, not dev placeholder copy', async () => {
    render(
      <MemoryRouter initialEntries={['/this-page-does-not-exist']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Browse restaurants' })).toHaveAttribute('href', '/restaurants');
    expect(document.body.textContent).not.toContain('Coming in the full-run');
    expect(document.title).toBe('Page not found — BiteWay');
  });
});
