import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import PasswordInput from '../components/common/PasswordInput.jsx';
import * as authApi from '../services/authApi.js';
import { addressSchema, profileSchema, schemaErrors } from '../utils/validators.js';
import { apiErrorText } from '../utils/apiError.js';

const EMPTY_ADDRESS = { label: '', line: '', city: '', pincode: '' };

export default function Profile() {
  const { user, setUser } = useAuth();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [message, setMessage] = useState('');
  const [serverError, setServerError] = useState('');

  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [addressErrors, setAddressErrors] = useState({});
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwNotice, setPwNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!user) return null;
  const addresses = user.addresses || [];

  async function saveProfile(e) {
    e.preventDefault();
    const parsed = profileSchema.safeParse(profileForm);
    if (!parsed.success) {
      setProfileErrors(schemaErrors(parsed.error));
      return;
    }
    setProfileErrors({});
    setBusy(true);
    try {
      const res = await authApi.updateMe(parsed.data);
      setUser(res.user);
      setMessage('Profile saved.');
      setServerError('');
    } catch (err) {
      setServerError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!pwForm.currentPassword) nextErrors.currentPassword = 'Enter your current password';
    if (!pwForm.newPassword || pwForm.newPassword.length < 8) {
      nextErrors.newPassword = 'Password must be at least 8 characters';
    }
    if (pwForm.confirmPassword !== pwForm.newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }
    setPwErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    setPwNotice(null);
    try {
      const res = await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setUser(res.user);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwNotice({ kind: 'success', text: 'Password updated.' });
    } catch (err) {
      setPwNotice({ kind: 'error', text: apiErrorText(err) });
    } finally {
      setBusy(false);
    }
  }

  async function saveAddress(e) {
    e.preventDefault();
    const parsed = addressSchema.safeParse(addressForm);
    if (!parsed.success) {
      setAddressErrors(schemaErrors(parsed.error));
      return;
    }
    setAddressErrors({});
    setBusy(true);
    try {
      const res = await authApi.addAddress(parsed.data);
      setUser(res.user);
      setAddressForm(EMPTY_ADDRESS);
      setMessage('Address saved.');
      setServerError('');
    } catch (err) {
      setServerError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function removeAddress(id) {
    try {
      const res = await authApi.deleteAddress(id);
      setUser(res.user);
      setMessage('Address removed.');
    } catch (err) {
      setServerError(apiErrorText(err));
    }
  }

  const field = (id, key, label, value, setValue, errors, type = 'text') =>
    type === 'password' ? (
      <PasswordInput
        key={key}
        id={id}
        label={label}
        autoComplete={key.includes('current') ? 'current-password' : 'new-password'}
        value={value[key] ?? ''}
        error={errors[key]}
        onChange={(e) => setValue({ ...value, [key]: e.target.value })}
      />
    ) : (
    <div className="field" key={key}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value[key] ?? ''}
        aria-describedby={errors[key] ? `${id}-error` : undefined}
        aria-invalid={Boolean(errors[key])}
        onChange={(e) => setValue({ ...value, [key]: e.target.value })}
      />
      {errors[key] ? (
        <p className="field-error" id={`${id}-error`}>
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  return (
    <main className="page">
      <h1>Profile</h1>
      <p className="muted">
        {user.email}, {user.role.replace('_', ' ')}
        {user.restaurantId ? ' (own restaurant staff)' : ''}
      </p>
      {message ? (
        <p role="status" style={{ color: 'var(--leaf-dark)', fontWeight: 600 }}>
          {message}
        </p>
      ) : null}
      {serverError ? (
        <p className="field-error" role="alert">
          {serverError}
        </p>
      ) : null}

      <div className="two-col">
        <section className="panel" aria-labelledby="profile-heading">
          <h2 id="profile-heading" style={{ fontSize: 22 }}>
            Your details
          </h2>
          <form onSubmit={saveProfile} noValidate>
            {field('profile-name', 'name', 'Full name', profileForm, setProfileForm, profileErrors)}
            {field('profile-phone', 'phone', 'Phone', profileForm, setProfileForm, profileErrors, 'tel')}
            <button type="submit" className="button" disabled={busy}>
              Save profile
            </button>
          </form>
        </section>

        <section className="panel" aria-labelledby="addresses-heading">
          <h2 id="addresses-heading" style={{ fontSize: 22 }}>
            Saved addresses ({addresses.length}/5)
          </h2>
          {addresses.length === 0 ? (
            <p className="muted">No saved addresses yet. Add one below for faster checkout.</p>
          ) : (
            addresses.map((a) => (
              <div className="cart-line" key={a.id}>
                <div>
                  <strong>{a.label}</strong>
                  <p className="card-meta" style={{ margin: 0 }}>
                    {a.line}, {a.city} — {a.pincode}
                  </p>
                </div>
                <button type="button" className="button danger small" onClick={() => removeAddress(a.id)}>
                  Remove
                </button>
              </div>
            ))
          )}

          {addresses.length >= 5 ? (
            <p className="muted" style={{ marginTop: 12 }}>
              You have the maximum of 5 saved addresses. Remove one to add another.
            </p>
          ) : (
            <form onSubmit={saveAddress} noValidate style={{ marginTop: 16 }}>
              {field('addr-label', 'label', 'Label', addressForm, setAddressForm, addressErrors)}
              {field('addr-line', 'line', 'Address line', addressForm, setAddressForm, addressErrors)}
              {field('addr-city', 'city', 'City', addressForm, setAddressForm, addressErrors)}
              {field('addr-pincode', 'pincode', 'Pincode', addressForm, setAddressForm, addressErrors)}
              <button type="submit" className="button secondary" disabled={busy}>
                Add address
              </button>
            </form>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="password-heading" style={{ marginTop: 20 }}>
        <h2 id="password-heading" style={{ fontSize: 22 }}>
          Change password
        </h2>
        <p className="muted">Other signed-in sessions stay signed in until they expire.</p>
        {pwNotice ? (
          <p
            role={pwNotice.kind === 'error' ? 'alert' : 'status'}
            className={pwNotice.kind === 'error' ? 'field-error' : undefined}
            style={pwNotice.kind === 'success' ? { color: 'var(--leaf-dark)', fontWeight: 600 } : undefined}
          >
            {pwNotice.text}
          </p>
        ) : null}
        <form onSubmit={submitPassword} noValidate>
          {field('pw-current', 'currentPassword', 'Current password', pwForm, setPwForm, pwErrors, 'password')}
          {field('pw-new', 'newPassword', 'New password', pwForm, setPwForm, pwErrors, 'password')}
          {field('pw-confirm', 'confirmPassword', 'Confirm new password', pwForm, setPwForm, pwErrors, 'password')}
          <button type="submit" className="button" disabled={busy}>
            Change password
          </button>
        </form>
      </section>
    </main>
  );
}
