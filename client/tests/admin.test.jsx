import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import Admin from '../src/pages/Admin.jsx';
import { RESTAURANTS, fakeState, setSession } from './helpers/fakeApi.js';

function renderAdmin(email) {
  setSession(email);
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Admin />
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

  it('lets an admin edit a food item and see the change in the table', async () => {
    renderAdmin('admin@example.com');
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Neer Dosa' }));
    const nameInput = screen.getByLabelText('Food name');
    fireEvent.change(nameInput, { target: { value: 'Neer Dosa Deluxe' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save food' }));
    expect(await screen.findByText('Neer Dosa Deluxe')).toBeInTheDocument();
    expect(screen.getByText('Food saved.')).toBeInTheDocument();
  });

  it('lets an admin create a staff account for a restaurant from the board', async () => {
    renderAdmin('admin@example.com');

    expect(await screen.findByRole('heading', { name: 'Staff accounts' })).toBeInTheDocument();
    // Existing staff account from the fixtures is listed.
    expect(screen.getByText('staff@example.com')).toBeInTheDocument();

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
    expect(await screen.findByRole('heading', { name: 'Staff accounts' })).toBeInTheDocument();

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
    expect(await screen.findByText('Neer Dosa')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search foods'), { target: { value: 'biryani' } });
    await waitFor(() => expect(screen.queryByText('Neer Dosa')).toBeNull());
    expect(screen.getByText('Chicken Dum Biryani')).toBeInTheDocument();

    const coastal = RESTAURANTS.find((r) => r.name.includes('Coastal'));
    fireEvent.change(screen.getByLabelText('Filter foods by restaurant'), { target: { value: coastal.id } });
    await waitFor(() => expect(screen.queryByText('Chicken Dum Biryani')).toBeNull());
  });

  it('shows a filters empty message and marks the active sub-nav section', async () => {
    const scrollSpy = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollSpy;
    renderAdmin('admin@example.com');
    expect(await screen.findByRole('heading', { name: 'Staff accounts' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Foods' }));
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    Element.prototype.scrollIntoView = originalScrollIntoView;
    expect(screen.getByRole('link', { name: 'Foods' })).toHaveAttribute('aria-current', 'true');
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

  it('uploads a food image and fills the food image URL from the response', async () => {
    const { container } = renderAdmin('admin@example.com');
    expect(await screen.findByRole('heading', { name: 'Staff accounts' })).toBeInTheDocument();

    const file = new File(['x'], 'dish.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Upload food image'), { target: { files: [file] } });

    expect(await screen.findByText('Image uploaded.')).toBeInTheDocument();
    expect(container.querySelector('#food-image').value).toMatch(/^\/api\/uploads\/[a-f0-9]{24}$/);
  });

  it('paginates foods to page 2 when there are more than 50 (limit: 50)', async () => {
    const template = fakeState.foods[0];
    for (let i = 1; i <= 55; i += 1) {
      fakeState.foods.push({ ...template, id: `bulk-${i}`, name: `Bulk Dish ${i}` });
    }
    renderAdmin('admin@example.com');
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.queryByText('Bulk Dish 55')).toBeNull();

    // First Next button on the page belongs to the Foods pagination bar.
    fireEvent.click(screen.getAllByRole('button', { name: 'Next' })[0]);

    expect(await screen.findByText('Bulk Dish 55')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  });
});
