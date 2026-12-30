import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import Admin from '../src/pages/Admin.jsx';

function renderAdmin(email) {
  localStorage.setItem('biteway_mock_session_email', email);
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
  localStorage.setItem('biteway_mock_orders_v1', '[]');
});

describe('Admin (F08, mock API)', () => {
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
});
