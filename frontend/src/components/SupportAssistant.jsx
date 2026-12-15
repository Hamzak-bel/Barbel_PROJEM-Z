import { useEffect, useId, useRef, useState } from 'react';
import BrandLogo from './BrandLogo.jsx';
import { hoverSound, playRobotSound, setRobotSound, useRobotSound } from './robotSound.js';
import { ROLE_TIPS, SUPPORT_CONTACT, SUPPORT_FAQ } from '../config/support.js';
import '../styles/support.css';

const MISSING = 'Henüz tanımlanmadı';

/* Barbel Robot head: eyes follow the pointer a little; blinking and the idle tilt are CSS. */
function RobotHead() {
  const eyes = useRef(null);
  const head = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0, x = 0, y = 0;
    function move(event) {
      x = event.clientX; y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }
    function update() {
      frame = 0;
      const box = head.current?.getBoundingClientRect();
      if (!box || !eyes.current) return;
      const dx = x - (box.left + box.width / 2), dy = y - (box.top + box.height / 2);
      const length = Math.hypot(dx, dy) || 1, reach = Math.min(1, length / 240);
      eyes.current.style.transform = `translate(${(dx / length) * 3.2 * reach}px, ${(dy / length) * 2.4 * reach}px)`;
    }
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, []);
  return <svg ref={head} className="support-head" viewBox="0 0 64 64" aria-hidden="true">
    <path className="support-antenna" d="M32 12V5" /><circle className="support-antenna-tip" cx="32" cy="5" r="3.4" />
    <rect className="support-ear" x="3" y="25" width="8" height="16" rx="4" /><rect className="support-ear" x="53" y="25" width="8" height="16" rx="4" />
    <rect className="support-shell" x="8" y="12" width="48" height="42" rx="18" />
    <rect className="support-visor" x="14" y="20" width="36" height="25" rx="12" />
    <g ref={eyes} className="support-eyes"><rect x="21" y="26" width="7" height="12" rx="3.5" /><rect x="36" y="26" width="7" height="12" rx="3.5" /></g>
    <path className="support-mouth" d="M27 49h10" />
  </svg>;
}

export default function SupportAssistant({ role = 'GUEST' }) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const sound = useRobotSound();
  const trigger = useRef(null);
  useEffect(() => {
    const show = () => { setMinimized(false); setOpen(true); };
    window.addEventListener('barbel:open-support', show);
    return () => window.removeEventListener('barbel:open-support', show);
  }, []);
  const heading = useRef(null);
  const id = useId();
  const tone = role.toLowerCase();

  useEffect(() => { if (open && !minimized) heading.current?.focus(); }, [open, minimized]);
  // Toasts move aside while the window is open (forms.css: :root[data-support-open] .toast-region).
  useEffect(() => {
    const root = document.documentElement;
    if (open) root.dataset.supportOpen = ''; else delete root.dataset.supportOpen;
    return () => { delete root.dataset.supportOpen; };
  }, [open]);

  function toggle() {
    playRobotSound('click');
    setMinimized(false);
    setOpen(value => !value);
  }
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function keys(event) {
    if (event.key === 'Escape') { event.stopPropagation(); close(); }
  }

  return <div className={`support-assistant support-${tone}`} data-open={open || undefined}>
    {open && <section className="support-panel" role="dialog" aria-modal="false" aria-labelledby={id} data-minimized={minimized || undefined} onKeyDown={keys}>
      <header className="support-top">
        <BrandLogo size={28} />
        <h2 id={id} ref={heading} tabIndex={-1}>BARBEL <span>Destek</span></h2>
        <button type="button" className="support-icon" onClick={() => setRobotSound(!sound)} aria-pressed={sound}
          aria-label={sound ? 'Robot seslerini kapat' : 'Robot seslerini aç'} title={sound ? 'Sesler açık' : 'Sesler kapalı'}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8h3l4-3v10l-4-3H3z" />{sound ? <path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.5 5a7 7 0 0 1 0 10" /> : <path d="m13 8 4 4m0-4-4 4" />}</svg>
        </button>
        <button type="button" className="support-icon" onClick={() => setMinimized(value => !value)} aria-expanded={!minimized}
          aria-label={minimized ? 'Destek penceresini genişlet' : 'Destek penceresini küçült'}>
          <svg viewBox="0 0 20 20" aria-hidden="true">{minimized ? <path d="M5 12l5-5 5 5" /> : <path d="M5 10h10" />}</svg>
        </button>
        <button type="button" className="support-icon" onClick={close} aria-label="Destek penceresini kapat">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </header>
      {!minimized && <div className="support-body">
        <p className="support-greeting">Merhaba, ben Barbel Robot. Burada iletişim bilgilerini ve kısa kullanım rehberini bulabilirsiniz.
          <small>Otomatik bir yardımcıyım; canlı destek temsilcisi değilim.</small></p>
        <h3>İletişim</h3>
        <dl className="support-contact">
          <div><dt>E-posta</dt><dd>{SUPPORT_CONTACT.email ? <a href={`mailto:${SUPPORT_CONTACT.email}`}>{SUPPORT_CONTACT.email}</a> : <em>{MISSING}</em>}</dd></div>
          <div><dt>Telefon</dt><dd>{SUPPORT_CONTACT.phone ? <a href={`tel:${SUPPORT_CONTACT.phone.replace(/[^\d+]/g, '')}`}>{SUPPORT_CONTACT.phone}</a> : <em>{MISSING}</em>}</dd></div>
          <div><dt>Çalışma saatleri</dt><dd>{SUPPORT_CONTACT.hours || <em>{MISSING}</em>}</dd></div>
        </dl>
        <h3>Kısa rehber</h3>
        <p className="support-tip">{ROLE_TIPS[role] || ROLE_TIPS.GUEST}</p>
        <h3>Sık sorulan sorular</h3>
        <div className="support-faq">{SUPPORT_FAQ.map(item => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div>
      </div>}
    </section>}
    <button ref={trigger} type="button" className="support-trigger" onClick={toggle} onPointerEnter={hoverSound}
      aria-expanded={open} aria-label={open ? 'Barbel Robot destek penceresini kapat' : 'Barbel Robot destek penceresini aç'}>
      <RobotHead />
    </button>
  </div>;
}
