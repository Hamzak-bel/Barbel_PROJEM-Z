import { useState } from 'react';
import { hoverSound } from './robotSound.js';
import '../styles/robot.css';

const COLLAPSE_KEY = 'barbel-robot-collapsed';
const ROLE_LABELS = { GUEST: 'Ziyaretçi asistanı', USER: 'Müşteri asistanı', TECHNICIAN: 'Teknisyen asistanı', ADMIN: 'Yönetici asistanı' };

function readCollapsed() {
  try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
}

/* Small vector face; the visor tint follows the active role. */
export function RobotFace({ className = '' }) {
  return <svg className={`robot-face ${className}`} viewBox="0 0 64 64" aria-hidden="true">
    <path className="robot-antenna" d="M32 13V5" />
    <circle className="robot-antenna-tip" cx="32" cy="5" r="3.2" />
    <rect className="robot-ear" x="4" y="25" width="8" height="16" rx="4" />
    <rect className="robot-ear" x="52" y="25" width="8" height="16" rx="4" />
    <rect className="robot-head" x="9" y="13" width="46" height="40" rx="17" />
    <rect className="robot-visor" x="15" y="21" width="34" height="23" rx="11" />
    <g className="robot-eyes">
      <rect x="22" y="27" width="6" height="10" rx="3" />
      <rect x="36" y="27" width="6" height="10" rx="3" />
    </g>
    <path className="robot-mouth" d="M28 48h8" />
  </svg>;
}

/**
 * Barbel Robot: a role-aware helper card with a speech bubble and quick actions.
 * Each action is { key, label, onClick, disabled, title, current } or { key, element } for a ready-made control.
 */
export default function BarbelRobot({ role = 'GUEST', message, detail, actions = [], collapsible = false, className = '' }) {
  const [collapsed, setCollapsed] = useState(() => collapsible && readCollapsed());
  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* Preference stays for this page only. */ }
  }
  const tone = role.toLowerCase();
  if (collapsed) return <section className={`barbel-robot is-collapsed robot-${tone} ${className}`} aria-label="Barbel Robot">
    <RobotFace />
    <strong>Barbel Robot</strong>
    <button type="button" className="robot-toggle" onClick={toggle} aria-expanded="false">Asistanı aç</button>
  </section>;

  return <section className={`barbel-robot robot-${tone} ${className}`} aria-label="Barbel Robot">
    <div className="robot-avatar" onPointerEnter={hoverSound}><RobotFace /><span className="robot-status" aria-hidden="true" /></div>
    <div className="robot-body">
      <header className="robot-header">
        <strong>Barbel Robot</strong><span className="robot-role">{ROLE_LABELS[role] || ROLE_LABELS.GUEST}</span>
        {collapsible && <button type="button" className="robot-toggle" onClick={toggle} aria-expanded="true">Gizle</button>}
      </header>
      <p className="robot-bubble" key={message} aria-live="polite">{message}{detail && <span className="robot-detail">{detail}</span>}</p>
      {!!actions.length && <div className="robot-actions" role="group" aria-label="Hızlı işlemler">
        {actions.map(action => action.element
          ? <span className="robot-slot" key={action.key}>{action.element}</span>
          : <button type="button" key={action.key} data-action={action.key} className="robot-action" onClick={action.onClick}
            disabled={action.disabled} title={action.title} aria-current={action.current ? 'page' : undefined}>
            {action.label}
          </button>)}
      </div>}
    </div>
  </section>;
}
