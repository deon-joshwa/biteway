import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { loginSchema, schemaErrors } from '../utils/validators.js';
import { toApiError } from '../utils/apiError.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(schemaErrors(parsed.error));
      setServerError('');
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await login(parsed.data);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setServerError(toApiError(err, 'Invalid email or password').message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="auth-wrap auth-card">
        <h1>Log in</h1>
        <p className="muted">Welcome back. Your orders and saved addresses live here.</p>
        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={form.email}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              aria-invalid={Boolean(errors.email)}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {errors.email ? (
              <p className="field-error" id="login-email-error">
                {errors.email}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="password-field-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                aria-invalid={Boolean(errors.password)}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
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
            {errors.password ? (
              <p className="field-error" id="login-password-error">
                {errors.password}
              </p>
            ) : null}
          </div>
          {serverError ? (
            <p className="field-error" role="alert">
              {serverError}
            </p>
          ) : null}
          <button type="submit" className="button" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p style={{ marginTop: 14 }}>
          New to BiteWay? <Link to="/register">Create an account</Link>
        </p>

      </div>
    </main>
  );
}
