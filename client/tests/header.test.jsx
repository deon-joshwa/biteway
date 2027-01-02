import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import Header from '../src/components/common/Header.jsx';
import ProtectedRoute from '../src/app/ProtectedRoute.jsx';
import { setSession } from './helpers/fakeApi.js';

function renderHeader() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <Header />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('Header role-gated nav', () => {
  it('shows Orders and Cart to guests, without Admin', async () => {
    renderHeader();
    expect(await screen.findByRole('link', { name: 'Orders' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cart' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();
  });

  it('shows Orders and Cart to customers, without Admin', async () => {
    setSession('customer@example.com');
    renderHeader();
    expect(await screen.findByRole('link', { name: 'Orders' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cart' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();
  });

  it('toggles the mobile menu drawer from the Menu button', async () => {
    const { container } = renderHeader();
    const toggle = await screen.findByRole('button', { name: 'Menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.header-navs').classList.contains('open')).toBe(true);
  });

  it('closes the drawer on Escape and on backdrop click, locking body scroll while open', async () => {
    const { container } = renderHeader();
    const toggle = await screen.findByRole('button', { name: 'Menu' });

    fireEvent.click(toggle);
    // Scroll lock is class-based (html.menu-open / body.menu-open overflow:hidden)
    // so the page never jumps to y=0 — the old inline-style check is replaced.
    expect(document.body.classList.contains('menu-open')).toBe(true);
    expect(document.documentElement.classList.contains('menu-open')).toBe(true);
    // Backdrop renders outside <header> (sibling), header paints above it.
    expect(container.querySelector('header .menu-backdrop')).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.body.classList.contains('menu-open')).toBe(false);
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
    expect(container.querySelector('.header-navs').classList.contains('open')).toBe(false);
    expect(document.activeElement).toBe(toggle);

    fireEvent.click(toggle);
    expect(document.body.classList.contains('menu-open')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.body.classList.contains('menu-open')).toBe(false);
  });

  it('logs out from a protected page to home, not /login', async () => {
    setSession('customer@example.com');
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <AuthProvider>
          <CartProvider>
            <Header />
            <Routes>
              <Route path="/" element={<p>Home landing</p>} />
              <Route path="/login" element={<p>Login landing</p>} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <p>Protected profile</p>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Protected profile')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Log out/ }));

    expect(await screen.findByText('Home landing')).toBeInTheDocument();
    expect(screen.queryByText('Login landing')).toBeNull();
    expect(screen.queryByText('Protected profile')).toBeNull();
  });

  it('hides Orders and Cart from admins (customer-only ordering routes)', async () => {
    setSession('admin@example.com');
    renderHeader();
    expect(await screen.findByRole('link', { name: 'Admin' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Orders' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Cart' })).toBeNull();
  });
});
