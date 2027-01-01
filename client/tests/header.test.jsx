import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import Header from '../src/components/common/Header.jsx';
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

  it('closes the drawer on Escape and on backdrop click, locking scroll via classes only', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { container } = renderHeader();
    const toggle = await screen.findByRole('button', { name: 'Menu' });

    fireEvent.click(toggle);
    // Scroll lock is class-based (html + body .menu-open); no fixed-body/top hack,
    // so the sticky header + drawer stay on screen and scroll position is preserved.
    expect(document.documentElement.classList.contains('menu-open')).toBe(true);
    expect(document.body.classList.contains('menu-open')).toBe(true);
    expect(document.body.style.top).toBe('');
    expect(document.body.style.overflow).toBe('');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
    expect(document.body.classList.contains('menu-open')).toBe(false);
    expect(container.querySelector('.header-navs').classList.contains('open')).toBe(false);
    expect(document.activeElement).toBe(toggle);
    expect(scrollToSpy).not.toHaveBeenCalled();

    fireEvent.click(toggle);
    expect(document.body.classList.contains('menu-open')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
    expect(document.body.classList.contains('menu-open')).toBe(false);
    scrollToSpy.mockRestore();
  });

  it('hides Orders and Cart from admins (customer-only ordering routes)', async () => {
    setSession('admin@example.com');
    renderHeader();
    expect(await screen.findByRole('link', { name: 'Admin' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Orders' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Cart' })).toBeNull();
  });
});
