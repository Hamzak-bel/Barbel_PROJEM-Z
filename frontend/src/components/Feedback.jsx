import { useEffect, useId, useState } from 'react';

export function Feedback({ error, notice, dismiss }) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => dismiss(''), 4200);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);
  if (error) return <p role="alert" className="feedback error">{error}</p>;
  return notice && <div className="toast" role="status">{notice}
    <button type="button" aria-label="Bildirimi kapat" onClick={() => dismiss('')}>×</button>
  </div>;
}

export function Skeleton({ devices }) {
  return <div className="skeleton" role="status" aria-label="Kayıtlar yükleniyor">
    <div className={devices ? 'dashboard-grid' : 'metrics-grid'}>
      {Array.from({ length: devices ? 2 : 4 }, (_, i) => <i key={i} />)}
    </div>
    <i />
  </div>;
}

export function Form({ children, ...props }) {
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
  email: 'E-posta', password: 'Şifre', deviceType: 'Cihaz türü', brand: 'Marka', model: 'Model',
  serialNumber: 'Seri numarası', deviceId: 'Cihaz', issueDescription: 'Arıza açıklaması',
  estimatedCost: 'Tahmini maliyet', finalCost: 'Nihai maliyet',
};
