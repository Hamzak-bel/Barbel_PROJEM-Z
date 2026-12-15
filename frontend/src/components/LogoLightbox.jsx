import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const CLOSE_MS = 180;

/* Large BARBEL mark in a modal dialog: Esc, the close button or a click outside closes it. */
export default function LogoLightbox({ onClose }) {
  const dialog = useRef(null);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    const node = dialog.current, opener = document.activeElement;
    node.showModal();
    // Close while still in the document, then hand the focus back to the logo button.
    return () => { if (node.open) node.close(); opener?.focus?.(); };
  }, []);
  useEffect(() => {
    if (!closing) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(onClose, reduced ? 0 : CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing, onClose]);
  const close = () => setClosing(true);
  return createPortal(<dialog ref={dialog} className="logo-lightbox" data-closing={closing || undefined} aria-labelledby="logo-lightbox-title"
    onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === dialog.current) close(); }}>
    <figure>
      <button type="button" className="logo-lightbox-close" onClick={close} autoFocus aria-label="Logoyu kapat">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
      </button>
      <img src="/images/logo-mark-large.png" width="768" height="768" alt="BARBEL logosu" />
      <figcaption id="logo-lightbox-title">BARBEL <small>Teknik Servis Sistemleri</small></figcaption>
    </figure>
  </dialog>, document.body);
}
