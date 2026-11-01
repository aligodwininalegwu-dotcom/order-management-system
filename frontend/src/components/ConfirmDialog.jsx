import { useId, useRef } from 'react';
import useFocusTrap from '../hooks/useFocusTrap';

// Accessible replacement for window.confirm(): labelled, focus-trapped, closes on Escape.
export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Keep it', tone = 'default', onResolve }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  useFocusTrap(ref, () => onResolve(false));

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onResolve(false)}>
      <div ref={ref} className="dialog glass-strong" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descId} tabIndex={-1}>
        <h2 id={titleId}>{title}</h2>
        <p id={descId}>{message}</p>
        <div className="dialog-actions">
          <button type="button" className="btn-secondary" onClick={() => onResolve(false)}>
            {cancelLabel}
          </button>
          <button type="button" className={tone === 'danger' ? 'btn-danger' : 'btn-accent'} onClick={() => onResolve(true)}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
