import { useId, useState } from 'react';

/* Shared input pieces for the sign-in, sign-up and account forms, in the login card's style. */
const ICONS = {
  user: <><circle cx="10" cy="6.5" r="3.2" /><path d="M3.8 17.2c.8-3.3 3.2-5 6.2-5s5.4 1.7 6.2 5" /></>,
  at: <><circle cx="10" cy="10" r="3" /><path d="M13 10v1.3a2.2 2.2 0 0 0 4.4 0V10a7.4 7.4 0 1 0-3 6" /></>,
  mail: <><rect x="2.5" y="4" width="15" height="12" rx="2" /><path d="m3.5 5 6.5 5 6.5-5" /></>,
  phone: <><rect x="5.5" y="2.5" width="9" height="15" rx="2" /><path d="M8.5 14.5h3" /></>,
  lock: <><rect x="3.5" y="8.5" width="13" height="9" rx="2" /><path d="M6.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5M10 12v2" /></>,
  key: <><circle cx="6.5" cy="13.5" r="3.5" /><path d="m9 11 7.5-7.5M14 6l2 2M12 8l1.5 1.5" /></>,
};

export function FieldIcon({ name }) {
  return <svg viewBox="0 0 20 20" aria-hidden="true">{ICONS[name]}</svg>;
}

/**
 * One labelled input. `error` is shown under the field and linked with aria-describedby,
 * `hint` is a quieter line that stays when there is no error.
 */
export function AuthField({ label, icon, error, hint, optional, children, className = '', 'aria-describedby': extra, ...input }) {
  const id = useId();
  const described = [error && `${id}-error`, hint && `${id}-hint`, extra].filter(Boolean).join(' ') || undefined;
  return <div className={`login-field auth-field ${error ? 'has-error' : ''} ${className}`}>
    <label htmlFor={id}>{label}{optional && <small className="auth-optional">İsteğe bağlı</small>}</label>
    <span className="login-input-shell">
      <FieldIcon name={icon} />
      <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={described} {...input} />
      {children}
    </span>
    {hint && !error && <small className="auth-hint" id={`${id}-hint`}>{hint}</small>}
    {error && <small className="auth-error" id={`${id}-error`} role="alert">{error}</small>}
  </div>;
}

/** Password input with a show/hide toggle; the toggle never submits the form. */
export function PasswordField({ icon = 'lock', ...props }) {
  const [visible, setVisible] = useState(false);
  return <AuthField icon={icon} type={visible ? 'text' : 'password'} spellCheck={false} autoCapitalize="none" {...props}>
    <button className="login-password-toggle" type="button" onClick={() => setVisible(value => !value)}
      aria-pressed={visible} aria-label={visible ? 'Şifreyi gizle' : 'Şifreyi göster'} title={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M1.8 10s2.8-5 8.2-5 8.2 5 8.2 5-2.8 5-8.2 5-8.2-5-8.2-5Z" /><circle cx="10" cy="10" r="2.2" />
        {visible && <path d="M3 17 17 3" />}
      </svg>
    </button>
  </AuthField>;
}

/** Live checklist under a new password. */
export function PasswordChecklist({ rules, id }) {
  return <ul className="auth-rules" id={id} aria-label="Şifre gereksinimleri">
    {rules.map(rule => <li key={rule.key} className={rule.met ? 'is-met' : ''}>
      <span aria-hidden="true">{rule.met ? '✓' : '•'}</span>{rule.label}
      <span className="sr-only">{rule.met ? ' — sağlandı' : ' — henüz sağlanmadı'}</span>
    </li>)}
  </ul>;
}

export function SubmitButton({ busy, busyLabel, children, className = 'login-submit' }) {
  return <button className={className} type="submit" disabled={busy} aria-busy={busy}>
    {busy && <i className="button-spinner" aria-hidden="true" />}<span>{busy ? busyLabel : children}</span>
  </button>;
}
