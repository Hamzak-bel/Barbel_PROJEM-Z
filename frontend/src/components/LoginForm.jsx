import { useEffect, useRef, useState } from 'react';
import { Form } from './Feedback.jsx';
import { AuthField, PasswordField, SubmitButton } from './AuthFields.jsx';

export const DEMO_ACCOUNTS = {
  USER: { identifier: 'kullanici@servis.local', message: 'Müşteri hesabıyla devam ediyoruz. Şifrenizi girip cihazlarınıza ulaşın.' },
  TECHNICIAN: { identifier: 'teknisyen@servis.local', message: 'Teknisyen hesabıyla devam ediyoruz. Şifrenizi girip iş kuyruğunuzu açın.' },
  // Only fills the form: the role always comes from the server session, never from this choice.
  ADMIN: { identifier: '', message: 'Yönetici girişi: kullanıcı adınızı ve şifrenizi girin. Yetki, hesabınızın rolüne göre sunucuda belirlenir.' },
};

/* The sign-in form used by the login page and by the workshop sign-in window.
   Choosing a demo account, or finishing a sign-up, fills in the username/e-mail and moves the focus
   to the password. The password itself is never stored or filled in. */
export default function LoginForm({ onSubmit, busy, error, notice, account, prefill, focusEmail = false }) {
  const forgot = useRef(null);
  const form = useRef(null);
  const [demo, setDemo] = useState({});
  async function showDemo(event) {
    if (!event.currentTarget.open) return setDemo({});
    if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
    try {
      const response = await fetch('/local-demo-access', { cache: 'no-store' });
      if (response.ok) setDemo(await response.json());
    } catch { /* Local demo credentials are optional. */ }
  }
  useEffect(() => {
    const fields = form.current?.elements;
    if (!fields) return;
    const value = prefill?.identifier || (account && DEMO_ACCOUNTS[account]?.identifier);
    if (value) {
      fields.identifier.value = value;
      fields.password.value = '';
      fields.password.focus();
    } else if (account === 'ADMIN') {
      fields.identifier.value = '';
      fields.password.value = '';
      fields.identifier.focus();
    } else if (focusEmail) fields.identifier.focus();
  }, [account, prefill, focusEmail]);

  return <>
    <Form ref={form} aria-busy={busy} onSubmit={onSubmit} className="login-form">
      <AuthField label="Kullanıcı adı veya e-posta" icon="user" name="identifier" type="text" autoComplete="username"
        autoCapitalize="none" spellCheck={false} placeholder="kullanici_adi veya ornek@barbel.com" required maxLength={254} />
      <PasswordField label="Şifre" name="password" autoComplete="current-password" placeholder="Şifrenizi girin" required />
      <button type="button" className="forgot-link" onClick={() => forgot.current.showModal()}>Şifremi Unuttum?</button>
      <SubmitButton busy={busy} busyLabel="Oturum açılıyor…">Sisteme Giriş Yap</SubmitButton>
    </Form>

    {error && <p className="login-feedback login-feedback-error" role="alert">{error}</p>}
    {notice && <p className="login-feedback login-feedback-success" role="status">{notice}</p>}

    <dialog className="forgot-dialog" ref={forgot} aria-label="Şifrenizi mi unuttunuz?" onKeyDown={e => e.stopPropagation()}>
      <h2>Şifrenizi mi unuttunuz?</h2>
      <p>Şifre sıfırlama özelliğimiz geliştirme aşamasındadır. Yardım almak için BARBEL destek ekibimizle iletişime geçebilirsiniz.</p>
      <button type="button" className="button primary" onClick={() => {
        forgot.current.close();
        forgot.current.parentElement.closest('dialog.workshop-signin')?.requestClose();
        window.dispatchEvent(new Event('barbel:open-support'));
      }}>Destek ekibine ulaş</button>
      <button type="button" className="button" onClick={() => forgot.current.close()}>Kapat</button>
    </dialog>
    <details className="login-demo-access" onToggle={showDemo}>
      <summary>Demo hesap bilgileri</summary>
      <p>Kullanıcı: <code>barbel_musteri</code> veya <code>kullanici@servis.local</code>
        {demo.USER && <><br />Şifre: <code>{demo.USER}</code></>}</p>
      <p>Teknisyen: <code>barbel_teknisyen</code> veya <code>teknisyen@servis.local</code>
        {demo.TECHNICIAN && <><br />Şifre: <code>{demo.TECHNICIAN}</code></>}</p>
      <p>Yönetici: <code>barbel_yonetici</code>
        {demo.ADMIN && <><br />Şifre: <code>{demo.ADMIN}</code></>}</p>
    </details>
  </>;
}
