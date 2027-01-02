import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { CartProvider } from '../src/context/CartContext.jsx';
import Admin from '../src/pages/Admin.jsx';
import { RESTAURANTS, fakeState, setSession } from './helpers/fakeApi.js';

function renderAdmin(email) {
  setSession(email);
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <Admin />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  fakeState.orders = [];
});

afterEach(() => {
  cleanup();
});

describe('Admin (F08, real API)', () => {
  it('blocks customers from the staff/admin board', async () => {
    renderAdmin('customer@example.com');
    expect(await screen.findByText('Staff or admin account required')).toBeInTheDocument();
  });

  async function gotoTab(tabName, headingName) {
    const link = await screen.findByRole('link', { name: tabName });
    fireEvent.click(link);
    // Wait for the tab to become active (aria-current="page") before checking heading
    await waitFor(() => {
      const activeLink = screen.getByRole('link', { name: tabName });
      expect(activeLink).toHaveAttribute('aria-current', 'page');
    }, { timeout: 3000 });
    // Wait for the new tab's heading to appear (navigation + render)
    return waitFor(() => screen.findByRole('heading', { name: headingName }), { timeout: 3000 });
  }

  it('lets an admin edit a food item and see the change in the table', async () => {
    renderAdmin('admin@example.com');
    await gotoTab('Foods', 'Foods');
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Neer Dosa' }));
    const nameInput = screen.getByLabelText('Food name');
    fireEvent.change(nameInput, { target: { value: 'Neer Dosa Deluxe' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save food' }));
    expect(await screen.findByText('Neer Dosa Deluxe')).toBeInTheDocument();
    expect(screen.getByText('Food saved.')).toBeInTheDocument();
  });

  it('lets an admin create a staff account for a restaurant from the board', async () => {
    renderAdmin('admin@example.com');

    expect(await gotoTab('Staff', 'Staff accounts')).toBeInTheDocument();
    // Existing staff account from the fixtures is listed.
    expect(screen.getByText('staff@example.com')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add staff/ }));

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'New Staff' } });
    fireEvent.change(screen.getByLabelText('Staff email'), { target: { value: 'newstaff@example.com' } });
    fireEvent.change(screen.getByLabelText('Staff phone'), { target: { value: '9812345678' } });
    fireEvent.change(screen.getByLabelText('Staff password'), { target: { value: 'password123' } });
    const coastal = RESTAURANTS.find((r) => r.name.includes('Coastal'));
    // Restaurant is preselected to the first restaurant so Create works immediately.
    expect(screen.getByLabelText('Staff restaurant').value).toBe(coastal.id);
    fireEvent.change(screen.getByLabelText('Staff restaurant'), { target: { value: coastal.id } });

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Staff account created.')).toBeInTheDocument();
    expect(screen.getByText('newstaff@example.com')).toBeInTheDocument();
  });

  it('shows the backend field error inside the Staff section when validation fails', async () => {
    renderAdmin('admin@example.com');
    expect(await gotoTab('Staff', 'Staff accounts')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Add staff/ }));

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Short Pw' } });
    fireEvent.change(screen.getByLabelText('Staff email'), { target: { value: 'shortpw@example.com' } });
    fireEvent.change(screen.getByLabelText('Staff phone'), { target: { value: '9812345678' } });
    fireEvent.change(screen.getByLabelText('Staff password'), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/password: String must contain at least 8/)).toBeInTheDocument();
    expect(screen.queryByText('shortpw@example.com')).toBeNull();
  });

  it('filters the foods table by search text and restaurant', async () => {
    renderAdmin('admin@example.com');
    await gotoTab('Foods', 'Foods');
    expect(await screen.findByText('Neer Dosa')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: 'biryani' } });
    await waitFor(() => expect(screen.queryByText('Neer Dosa')).toBeNull());
    expect(screen.getByText('Chicken Dum Biryani')).toBeInTheDocument();

    const coastal = RESTAURANTS.find((r) => r.name.includes('Coastal'));
    fireEvent.change(screen.getByLabelText('Filter foods by restaurant'), { target: { value: coastal.id } });
    await waitFor(() => expect(screen.queryByText('Chicken Dum Biryani')).toBeNull());
  });

  it('shows a filters empty message and marks the active sub-nav section', async () => {
    renderAdmin('admin@example.com');
    expect(await gotoTab('Staff', 'Staff accounts')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Foods' }));
    // NavLink sets aria-current="page" on the active tab.
    expect(await screen.findByRole('link', { name: 'Foods' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Orders' })).not.toHaveAttribute('aria-current');

    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: 'zzzz-nothing' } });
    expect(await screen.findByText('No foods match your search/filters.')).toBeInTheDocument();
  });

  it('shows the analytics overview cards for an admin', async () => {
    renderAdmin('admin@example.com');
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByText("Today's orders")).toBeInTheDocument();
    expect(screen.getByText("Today's revenue")).toBeInTheDocument();
  });

  it('shows the restaurants list with edit actions instead of a permanent form', async () => {
    renderAdmin('admin@example.com');
    await gotoTab('Restaurants', 'Restaurants');
    expect(await screen.findByRole('button', { name: 'Edit Coastal Spice Kitchen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New restaurant/ })).toBeInTheDocument();
    // The old always-on 12-field form is gone from the page surface.
    expect(screen.queryByLabelText('Restaurant name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Coastal Spice Kitchen' }));
    expect(screen.getByLabelText('Restaurant name')).toHaveValue('Coastal Spice Kitchen');
    expect(screen.queryByLabelText('Rating')).toBeNull();
  });

  it('renders a static pill (not a select) for terminal orders and hides dead pagination', async () => {
    const coastal = RESTAURANTS.find((r) => r.name.includes('Coastal'));
    fakeState.orders = [
      {
        id: 'order-terminal-1',
        orderNumber: 'BW-TEST-1',
        userId: 'user-1',
        restaurantId: coastal.id,
        items: [{ foodId: 'f1', name: 'Neer Dosa', unitPrice: 6000, quantity: 2, lineTotal: 12000 }],
        deliveryAddress: { label: 'Home', line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575001' },
        contactPhone: '9812345678',
        instructions: '',
        paymentMethod: 'COD',
        subtotal: 12000,
        deliveryFee: 4000,
        tax: 600,
        discount: 0,
        couponCode: '',
        total: 16600,
        status: 'DELIVERED',
        statusHistory: [],
        createdAt: new Date().toISOString(),
      },
    ];
    const { container } = renderAdmin('admin@example.com');
    await gotoTab('Orders', 'Orders board');
    expect(await screen.findByText('BW-TEST-1')).toBeInTheDocument();
    expect(container.querySelector('td .badge')?.textContent).toMatch(/^delivered$/i);
    expect(screen.queryByLabelText('Move to')).toBeNull();
    expect(screen.getByText('Showing 1 of 1 orders')).toBeInTheDocument();
    expect(screen.queryByText(/Page 1 of 1/)).toBeNull();
  });

  it('uploads a food image and fills the food image URL from the response', async () => {
    const { container } = renderAdmin('admin@example.com');
    await gotoTab('Foods', 'Foods');
    fireEvent.click(await screen.findByRole('button', { name: /Add food/ }));

    const file = new File(['x'], 'dish.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Upload food image'), { target: { files: [file] } });

    expect(await screen.findByText('Image uploaded.')).toBeInTheDocument();
    expect(container.querySelector('#food-image').value).toMatch(/^\/api\/uploads\/[a-f0-9]{24}$/);
  });

  it('shows the staff restaurant name only once (badge pill) next to the Foods heading', async () => {
    renderAdmin('staff@example.com');
    await gotoTab('Foods', 'Foods');

    const staffUser = fakeState.users.find((u) => u.email === 'staff@example.com');
    const ownRestaurant = RESTAURANTS.find((r) => r.id === staffUser.restaurantId);
    const heading = screen.getByRole('heading', { name: 'Foods' });
    const headRow = heading.closest('.admin-section-head');
    expect(headRow).not.toBeNull();
    expect(headRow.querySelector('.badge.open')?.textContent).toBe(ownRestaurant.name);
    expect(headRow.textContent.split(ownRestaurant.name).length - 1).toBe(1);
  });
});
