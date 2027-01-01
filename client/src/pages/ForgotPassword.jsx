import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import * as authApi from '../services/authApi.js';
import { schemaErrors } from '../utils/validators.js';

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) {
      setError(schemaErrors(parsed.error).email || 'Enter a valid email address');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await authApi.forgotPassword({ email: parsed.data.email });
    } catch {
      // Anti-enumeration: the confirmation below is identical whether or not
      // the account exists (and while the backend endpoint from REQ-002 lands).
    } finally {
      setBusy(false);
      setSubmitted(true);
    }
  }

  return (
    <main className="page">
      <div className="auth-wrap auth-card">
        <h1>Forgot password?</h1>
        {submitted ? (
          <div role="status">
            <p>
              If an account exists for <strong>{email.trim()}</strong>, password reset instructions will be sent to
              it.
            </p>
            <p className="muted">
              No email yet? An administrator can also reset your password from the Admin board — ask Person A for
              help.
            </p>
            <p style={{ marginTop: 14 }}>
              <Link to="/login">Back to log in</Link>
            </p>
          </div>
        ) : (
          <>
            <p className="muted">Enter your account email and we will send password reset instructions.</p>
            <form onSubmit={onSubmit} noValidate>
              <div className="field">
                <label htmlFor="forgot-email">Email</label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-describedby={error ? 'forgot-email-error' : undefined}
                  aria-invalid={Boolean(error)}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {error ? (
                  <p className="field-error" id="forgot-email-error">
                    {error}
                  </p>
                ) : null}
              </div>
              <button type="submit" className="button" disabled={busy} style={{ width: '100%' }}>
                {busy ? 'Sending…' : 'Send reset instructions'}
              </button>
            </form>
            <p style={{ marginTop: 14 }}>
              Remembered it? <Link to="/login">Log in</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
