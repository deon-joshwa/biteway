import { useState } from 'react';

/**
 * Floating white filter sidebar for listing pages (Home / Restaurants / Search).
 * On mobile it collapses behind a Show/Hide filters pill toggle so results
 * stay above the fold; on desktop it is a sticky 240px card.
 * Children are <FilterGroup> accordions built by each page from its existing
 * URL-param filters — no new API params are introduced here.
 */
export default function FilterSidebar({ children, footer }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="sidebar-toggle-wrap">
        <button
          type="button"
          className="filters-toggle"
          aria-expanded={open}
          aria-controls="filter-sidebar"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Hide filters' : 'Show filters'}
        </button>
      </div>
      <aside id="filter-sidebar" className={`filter-sidebar${open ? ' open' : ''}`} aria-label="Filters">
        {children}
        {footer}
      </aside>
    </>
  );
}

export function FilterGroup({ title, activeCount = 0, defaultOpen = false, children }) {
  return (
    <details className="filter-group" open={defaultOpen}>
      <summary>
        <span>{title}</span>
        {activeCount > 0 ? <span className="filter-count-pill">+{activeCount}</span> : null}
      </summary>
      <div className="filter-group-body">{children}</div>
    </details>
  );
}
