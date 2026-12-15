import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../api/apiClient.js';
import { AuthField, PasswordChecklist, PasswordField, SubmitButton } from './AuthFields.jsx';
import { checkConfirmation, checkEmail, checkFullName, checkPassword, checkPhone, checkUsername, passwordRules } from './accountRules.js';

const EMPTY = { fullName: '', username: '', email: '', phone: '', password: '', passwordConfirm: '' };
const ORDER = Object.keys(EMPTY);

/* What Barbel Robot says while the visitor fills in each field. */
export const REGISTER_HINTS = {
  fullName: 'Adınızı ve soyadınızı yazın; hesabınızda bu ad görünecek.',
  username: 'Kullanıcı adınızla da giriş yapabilirsiniz: 3–24 karakter; harf, rakam, alt çizgi ve nokta.',
  email: 'E-posta adresiniz de giriş için kullanılabilir. Şimdilik doğrulama e-postası gönderilmiyor.',
  phone: 'Telefon isteğe bağlı; teknisyen gerektiğinde size ulaşabilsin diye.',
  password: 'Uzun bir parola cümlesi en güvenlisidir. Listedeki maddelerin hepsi yeşile dönmeli.',
  passwordConfirm: 'Şifrenizi bir kez daha yazın, eşleştiğinden emin olayım.',
};

function validate(values) {
  const context = { username: values.username.trim(), email: values.email.trim() };
  return Object.fromEntries(Object.entries({
    fullName: checkFullName(values.fullName),
    username: checkUsername(values.username),
    email: checkEmail(values.email),
    phone: checkPhone(values.phone),
    password: checkPassword(values.password, context),
    passwordConfirm: checkConfirmation(values.password, values.passwordConfirm),
  }).filter(([, message]) => message));
}

/**
 * Customer sign-up. Always creates a USER account: the request has no role field and the server
 * would refuse one. On success it reports the new username; it does not sign in.
 */
export default function RegisterForm({ onRegistered, onHint, onBusy, autoFocus = false }) {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [server, setServer] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const form = useRef(null);
  const rulesId = useId();
  useEffect(() => { if (autoFocus) form.current?.elements.fullName?.focus(); }, [autoFocus]);

  const errors = useMemo(() => validate(values), [values]);
  const rules = passwordRules(values.password, { username: values.username.trim(), email: values.email.trim() });
  const shown = name => server[name] || (touched[name] ? errors[name] : '');

  function change(event) {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
    if (server[name]) setServer(({ [name]: _gone, ...rest }) => rest);
    setFailure('');
  }
  const blur = event => setTouched(current => ({ ...current, [event.target.name]: true }));
  const focus = event => onHint?.(REGISTER_HINTS[event.target.name]);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;   // a second click or Enter while the request runs does nothing
    setTouched(Object.fromEntries(ORDER.map(name => [name, true])));
    const first = ORDER.find(name => errors[name]);
    if (first) {
      form.current.elements[first]?.focus();
      setFailure('Lütfen işaretli alanları düzeltin.');
      return;
    }
    pending.current = true;
    setBusy(true); onBusy?.(true);
    setFailure('');
    try {
      const result = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({
        fullName: values.fullName, username: values.username, email: values.email,
        phone: values.phone.trim() ? values.phone : null, password: values.password, passwordConfirm: values.passwordConfirm,
      }) });
      setValues(EMPTY);
      onRegistered?.(result);
    } catch (error) {
      setServer(error.fields || {});
      setFailure(error.message);
      const field = ORDER.find(name => error.fields?.[name]);
      if (field) form.current?.elements[field]?.focus();
    } finally {
      pending.current = false;
      setBusy(false); onBusy?.(false);
    }
  }

  const field = name => ({ name, value: values[name], onChange: change, onBlur: blur, onFocus: focus, error: shown(name) });
  return <>
    <form ref={form} className="login-form auth-register" noValidate aria-busy={busy} onSubmit={submit}>
      <AuthField label="Ad soyad" icon="user" autoComplete="name" placeholder="Ayşe Yılmaz" maxLength={120} required {...field('fullName')} />
      <div className="auth-pair">
        <AuthField label="Kullanıcı adı" icon="at" autoComplete="username" autoCapitalize="none" spellCheck={false}
          placeholder="ayse.yilmaz" maxLength={24} required {...field('username')} />
        <AuthField label="Telefon" icon="phone" type="tel" autoComplete="tel" inputMode="tel" optional
          placeholder="0532 123 45 67" maxLength={20} {...field('phone')} />
      </div>
      <AuthField label="E-posta" icon="mail" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
        placeholder="ornek@barbel.com" maxLength={254} required {...field('email')} />
      <PasswordField label="Şifre" autoComplete="new-password" placeholder="En az 12 karakter" maxLength={128} required
        aria-describedby={rulesId} {...field('password')} />
      <PasswordChecklist rules={rules} id={rulesId} />
      <PasswordField label="Şifre tekrarı" icon="key" autoComplete="new-password" placeholder="Şifrenizi yeniden yazın" maxLength={128} required
        {...field('passwordConfirm')} />
      <SubmitButton busy={busy} busyLabel="Hesap oluşturuluyor…">Hesap Oluştur</SubmitButton>
    </form>
    {failure && <p className="login-feedback login-feedback-error" role="alert">{failure}</p>}
    <p className="auth-note">Üyelikle yalnızca müşteri hesabı açılır. E-posta doğrulaması henüz yok; teknisyen hesapları servis yöneticisi tarafından oluşturulur.</p>
  </>;
}
