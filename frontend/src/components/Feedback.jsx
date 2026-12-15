import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const REGION_ID = 'toast-region';

/** The single stack every toast is rendered into; its position keeps clear of the support robot (forms.css).
 *  A modal <dialog> sits in the browser's top layer above everything in <body>, so while one is open
 *  (Hardware Lab, confirmations) the toast goes into a stack inside that dialog to stay visible. */
function toastRegion() {
  const modal = [...document.querySelectorAll('dialog[open]')].filter(d => d.matches(':modal')).at(-1);
  if (modal) {
    let inner = modal.querySelector(':scope > .toast-region');
    if (!inner) { inner = document.createElement('div'); inner.className = 'toast-region toast-region-modal'; modal.append(inner); }
    return inner;
  }
  let region = document.getElementById(REGION_ID);
  if (!region) {
    region = document.createElement('div');
    region.id = REGION_ID;
    region.className = 'toast-region';
    document.body.append(region);
  }
  return region;
}

/** A short-lived message in the shared toast stack. tone: success (default), info, warning or error. */
export function Toast({ text, tone = 'success', onClose, timeout = 4200 }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!text || !timeout) return;
    const timer = setTimeout(() => close.current(), timeout);
    return () => clearTimeout(timer);
  }, [text, timeout]);
  if (!text) return null;
  return createPortal(<div className="toast" data-tone={tone} role={tone === 'error' ? 'alert' : 'status'}>
    <span>{text}</span>
    <button type="button" aria-label="Bildirimi kapat" onClick={onClose}>×</button>
  </div>, toastRegion());
}

export function Feedback({ error, notice, dismiss }) {
  if (error) return <p role="alert" className="feedback error">{error}</p>;
  return <Toast text={notice} onClose={() => dismiss('')} />;
}
export function Skeleton({ devices }) {
  return <div className="skeleton" role="status" aria-label="Kayıtlar yükleniyor">
    <div className={devices ? 'dashboard-grid' : 'metrics-grid'}>
      {Array.from({ length: devices ? 2 : 4 }, (_, i) => <i key={i} />)}
    </div>
    <i />
  </div>;
}

export function Form({ children, onInput, ...props }) {
  const [errors, setErrors] = useState({});
  const prefix = useId();
  function validate({ target }) {
    const { name, validity } = target;
    if (!name || !validity) return;
    const message = validity.valid ? '' : validity.valueMissing ? 'Bu alanı doldurun.'
      : validity.typeMismatch ? 'Geçerli bir e-posta adresi girin.'
      : validity.rangeUnderflow ? 'Negatif tutar giremezsiniz.'
      : validity.stepMismatch ? 'En fazla iki ondalık basamak kullanın.' : target.validationMessage;
    if (message) {
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-describedby', prefix + name);
    } else {
      target.removeAttribute('aria-invalid');
      target.removeAttribute('aria-describedby');
    }
    setErrors(prev => ({ ...prev, [name]: message }));
  }
  return <form {...props} onInvalid={validate} onInput={e => {
    onInput?.(e);
    if (errors[e.target.name]) validate(e);
  }}>
    {children}
    {Object.entries(errors).map(([name, message]) => message &&
      <small className="field-error" id={prefix + name} key={name} role="alert">
        {fields[name]} — {message}
      </small>)}
  </form>;
}

const fields = {
  identifier: 'Kullanıcı adı veya e-posta', email: 'E-posta', password: 'Şifre', deviceType: 'Cihaz türü', brand: 'Marka', model: 'Model',
  serialNumber: 'Seri numarası', deviceId: 'Cihaz', issueDescription: 'Arıza açıklaması',
  estimatedCost: 'Tahmini maliyet', finalCost: 'Nihai maliyet',
};
