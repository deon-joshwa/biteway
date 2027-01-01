import { useId, useState } from 'react';

/** Password field with a Show/Hide toggle (keyboard focusable, aria-pressed). */
export default function PasswordInput({ id, label, value, onChange, error, autoComplete, hint }) {
  const [shown, setShown] = useState(false);
  const fallbackId = useId();
  const inputId = id || fallbackId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <div className="password-wrap">
        <input
          id={inputId}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          onChange={onChange}
        />
        <button
          type="button"
          className="password-toggle"
          aria-pressed={shown}
          aria-label={shown ? 'Hide password' : 'Show password'}
          onClick={() => setShown((v) => !v)}
        >
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && !error ? (
        <p className="muted" id={`${inputId}-hint`} style={{ fontSize: 13, marginTop: 4 }}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="field-error" id={`${inputId}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
