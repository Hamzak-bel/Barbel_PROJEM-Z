import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * In-app confirmation in a native modal dialog (top layer, focus trapped, Esc cancels).
 * Used instead of window.confirm so the page keeps its look and stays testable.
 */
export default function ConfirmDialog({ title, children, confirmLabel = 'Onayla', cancelLabel = 'Vazgeç', tone = 'primary',
  busy = false, onConfirm, onCancel }) {
  const dialog = useRef(null);
  const id = useId();
  useEffect(() => {
    const node = dialog.current, opener = document.activeElement;
    node.showModal();
    return () => { if (node.open) node.close(); opener?.focus?.(); };
  }, []);
  return createPortal(<dialog ref={dialog} className="confirm-dialog" aria-labelledby={id}
    onCancel={event => { event.preventDefault(); if (!busy) onCancel(); }}>
    <h2 id={id}>{title}</h2>
    <div className="confirm-body">{children}</div>
    <div className="confirm-actions">
      <button type="button" className="button" onClick={onCancel} disabled={busy} autoFocus>{cancelLabel}</button>
      <button type="button" className={`button ${tone}`} onClick={onConfirm} disabled={busy} aria-busy={busy}>
        {busy ? <><span className="button-spinner" aria-hidden="true" /> İşleniyor…</> : confirmLabel}
      </button>
    </div>
  </dialog>, document.body);
}
