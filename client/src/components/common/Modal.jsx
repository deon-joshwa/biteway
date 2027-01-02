import { useEffect, useId, useRef } from 'react';

/**
 * Accessible modal for admin create/edit forms.
 * Closes on Escape and backdrop click; locks html/body scroll while open
 * (class-based, no position:fixed on body, so no scroll jump). Focus moves
 * to the panel on open; Tab cycles within via native focus order containment
 * is intentionally light (first/last wrap) to keep behavior predictable.
 */
export default function Modal({ open, onClose, title, children }) {
  const titleId = useId();
  const panelRef = useRef(null);
  // Callers pass inline onClose arrows, so the prop identity changes on every
  // parent render (e.g. each keystroke). Keep the latest callback in a ref and
  // depend only on `open` in the effect below, otherwise the effect re-runs
  // per keystroke and steals focus back to the panel.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    panelRef.current?.focus();
    function onKeyDown(event) {
      if (event.key === 'Escape') onCloseRef.current?.();
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        const visible = [...focusable].filter((el) => !el.disabled && el.offsetParent !== null);
        if (visible.length === 0) return;
        const first = visible[0];
        const last = visible[visible.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('modal-open');
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="modal-close" aria-label="Close dialog" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
