import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { registerSchema, schemaErrors } from '../utils/validators.js';
import { toApiError } from '../utils/apiError.js';

const FIELDS = [
  { id: 'register-name', key: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { id: 'register-email', key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { id: 'register-password', key: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters' },
  { id: 'register-phone', key: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(schemaErrors(parsed.error));
      setServerError('');
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await register(parsed.data);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="auth-wrap auth-card">
        <h1>Create your account</h1>
        <p className="muted">Save addresses, track orders, and check out faster next time.</p>
        <form onSubmit={onSubmit} noValidate>
          {FIELDS.map((f) => (
            <div className="field" key={f.key}>
              <label htmlFor={f.id}>{f.label}</label>
              {f.key === 'password' ? (
                <div className="password-field-wrap">
                  <input
                    id={f.id}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={f.autoComplete}
                    value={form[f.key]}
                    aria-describedby={errors[f.key] ? `${f.id}-error` : f.hint ? `${f.id}-hint` : undefined}
                    aria-invalid={Boolean(errors[f.key])}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              ) : (
                <input
                  id={f.id}
                  type={f.type}
                  autoComplete={f.autoComplete}
                  value={form[f.key]}
                  aria-describedby={errors[f.key] ? `${f.id}-error` : f.hint ? `${f.id}-hint` : undefined}
                  aria-invalid={Boolean(errors[f.key])}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              )}
              {f.hint && !errors[f.key] ? (
                <p className="muted" id={`${f.id}-hint`} style={{ fontSize: 13, marginTop: 4 }}>
                  {f.hint}
                </p>
              ) : null}
              {errors[f.key] ? (
                <p className="field-error" id={`${f.id}-error`}>
                  {errors[f.key]}
                </p>
              ) : null}
            </div>
          ))}
          {serverError ? (
            <p className="field-error" role="alert">
              {serverError}
            </p>
          ) : null}
          <button type="submit" className="button" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p style={{ marginTop: 14 }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </main>
  );
}
