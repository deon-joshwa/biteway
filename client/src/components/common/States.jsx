export function Loading({ label = 'Loading…' }) {
  return (
    <div role="status" aria-label={label}>
      <p className="muted">{label}</p>
      <div className="card-grid" aria-hidden="true">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="state-box">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function ErrorState({ message, onRetry, headingLevel = 2 }) {
  const Heading = `h${headingLevel}`;
  return (
    <div className="state-box" role="alert">
      <Heading>Something went wrong</Heading>
      <p className="error-text">{message}</p>
      {onRetry ? (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}
