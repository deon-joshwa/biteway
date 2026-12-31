import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import ProtectedRoute from '../src/app/ProtectedRoute.jsx';
import Profile from '../src/pages/Profile.jsx';
import { setSession } from './helpers/fakeApi.js';

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <AuthProvider>
        <Routes>
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  setSession('customer@example.com');
});

afterEach(() => {
  cleanup();
});

describe('Profile (regression: fields must not show [object Object])', () => {
  it('shows the loaded user name and phone in the inputs', async () => {
    renderProfile();

    const nameInput = await screen.findByLabelText('Full name');
    expect(nameInput.value).toBe('Asha Rao');
    expect(screen.getByLabelText('Phone').value).toBe('9876543210');

    // Address form starts empty — each input must be bound to its own key.
    for (const label of ['Label', 'Address line', 'City', 'Pincode']) {
      expect(screen.getByLabelText(label).value).toBe('');
    }
    expect(document.body.textContent).not.toContain('[object Object]');
  });

  it('updates the displayed value while typing and saves', async () => {
    renderProfile();

    const nameInput = await screen.findByLabelText('Full name');
    fireEvent.change(nameInput, { target: { value: 'Asha Verma' } });
    expect(nameInput.value).toBe('Asha Verma');

    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument();
  });
});
