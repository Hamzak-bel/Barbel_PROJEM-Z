import { useEffect, useRef, useState } from 'react';
import { Form } from './Feedback.jsx';

export const DEMO_ACCOUNTS = {
  USER: { email: 'kullanici@servis.local', message: 'Müşteri hesabıyla devam ediyoruz. Şifrenizi girip cihazlarınıza ulaşın.' },
  TECHNICIAN: { email: 'teknisyen@servis.local', message: 'Teknisyen hesabıyla devam ediyoruz. Şifrenizi girip iş kuyruğunuzu açın.' },
};

/* The sign-in form used by the login page and by the workshop sign-in window.
   Choosing an account fills in its e-mail and moves the focus to the password. */
export default function LoginForm({ onSubmit, busy, error, notice, account, focusEmail = false }) {
  const [showPassword, setShowPassword] = useState(false);
  const form = useRef(null);
  useEffect(() => {
    const fields = form.current?.elements;
    if (!fields) return;
    if (account) {
      fields.email.value = DEMO_ACCOUNTS[account].email;
      fields.password.focus();
    } else if (focusEmail) fields.email.focus();
  }, [account, focusEmail]);

  return <>
    <Form ref={form} aria-busy={busy} onSubmit={onSubmit} className="login-form">
      <label className="login-field">
        <span>E-posta adresi</span>
        <span className="login-input-shell"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="m3.5 5 6.5 5 6.5-5"/></svg><input name="email" type="email" autoComplete="username" placeholder="ornek@servis.local" required /></span>
      </label>
      <label className="login-field">
        <span>Şifre</span>
        <span className="login-input-shell"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="8.5" width="13" height="9" rx="2"/><path d="M6.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5M10 12v2"/></svg><input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Şifrenizi girin" required /><button className="login-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.8 10s2.8-5 8.2-5 8.2 5 8.2 5-2.8 5-8.2 5-8.2-5-8.2-5Z"/><circle cx="10" cy="10" r="2.2"/></svg></button></span>
      </label>
      <button className="login-submit" type="submit" disabled={busy}>{busy && <i className="button-spinner" aria-hidden="true" />}<span>{busy ? 'Oturum açılıyor…' : 'Sisteme Giriş Yap'}</span></button>
    </Form>

    {error && <p className="login-feedback login-feedback-error" role="alert">{error}</p>}
    {notice && <p className="login-feedback login-feedback-success" role="status">{notice}</p>}

    <details className="login-demo-access">
      <summary>Demo hesap bilgileri</summary>
      <p>Kullanıcı: <code>kullanici@servis.local</code></p>
      <p>Teknisyen: <code>teknisyen@servis.local</code></p>
      <p>İlk giriş parolaları: <code>Kullanici123!</code> / <code>Teknisyen123!</code></p>
    </details>
  </>;
}
