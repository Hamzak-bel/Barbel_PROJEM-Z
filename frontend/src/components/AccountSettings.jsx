import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../api/apiClient.js';
import { PasswordChecklist } from './AuthFields.jsx';
import { checkConfirmation, checkEmail, checkFullName, checkPassword, checkPhone, checkUsername, passwordRules } from './accountRules.js';
import { useUnsavedChanges } from './unsaved.js';
import '../styles/auth.css';

const ROLE_NAMES = { USER: 'Müşteri', TECHNICIAN: 'Teknisyen', ADMIN: 'Yönetici' };
const date = value => value ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long' }).format(new Date(value)) : '—';
const same = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
const readable = phone => phone?.startsWith('+90') && phone.length === 13
  ? `0${phone.slice(3, 6)} ${phone.slice(6, 9)} ${phone.slice(9, 11)} ${phone.slice(11)}` : phone || '';

/** One labelled field of the classic panel, with its message linked for screen readers. */
function Field({ label, name, error, note, children, ...input }) {
  const id = useId();
  const described = [error && `${id}-e`, note && `${id}-n`].filter(Boolean).join(' ') || undefined;
  return <label>{label}
    {children ? children({ id, described }) : <input name={name} aria-invalid={error ? 'true' : undefined} aria-describedby={described} {...input} />}
    {note && !error && <small className="field-note" id={`${id}-n`}>{note}</small>}
    {error && <small className="field-error-inline" id={`${id}-e`} role="alert">{error}</small>}
  </label>;
}

function Secret({ label, name, error, note, rulesId, ...input }) {
  const [visible, setVisible] = useState(false);
  return <Field label={label} error={error} note={note}>{({ described }) => <span className="password-row">
    <input name={name} type={visible ? 'text' : 'password'} spellCheck={false} autoCapitalize="none" aria-invalid={error ? 'true' : undefined}
      aria-describedby={[described, rulesId].filter(Boolean).join(' ') || undefined} {...input} />
    <button type="button" onClick={() => setVisible(value => !value)} aria-pressed={visible} aria-label={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.8 10s2.8-5 8.2-5 8.2 5 8.2 5-2.8 5-8.2 5-8.2-5-8.2-5Z" /><circle cx="10" cy="10" r="2.2" />{visible && <path d="M3 17 17 3" />}</svg>
    </button>
  </span>}</Field>;
}

/** Sends one form at a time; a second submit while the first runs is ignored. */
function useSubmit() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  async function run(action) {
    if (pending.current) return;
    pending.current = true; setBusy(true);
    try { await action(); } finally { pending.current = false; setBusy(false); }
  }
  return [busy, run];
}

/**
 * "Hesabım": the signed-in user's own profile and password. The server takes the user from the
 * session, never from the form, and keeps the role; the role is shown here read-only.
 */
export default function AccountSettings({ onUpdated, onLogout, notify }) {
  const [account, setAccount] = useState(null);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    let current = true;
    apiRequest('/account').then(value => current && setAccount(value)).catch(e => current && setLoadError(e.message));
    return () => { current = false; };
  }, []);

  if (loadError) return <p role="alert" className="feedback error">{loadError}</p>;
  if (!account) return <div className="skeleton" role="status" aria-label="Hesap bilgileri yükleniyor"><i /><i /></div>;
  return <div className="account-grid">
    <ProfileCard account={account} notify={notify} onSaved={value => { setAccount(value); onUpdated(value); }} />
    <div className="account-card">
      <PasswordCard account={account} notify={notify} />
      <section className="panel account-card">
        <div className="panel-heading"><div><h2>Oturum</h2><p>Bu cihazdaki oturumunuzu kapatın.</p></div></div>
        <div className="account-actions"><button type="button" className="button" onClick={onLogout}>Oturumu kapat</button></div>
      </section>
    </div>
  </div>;
}

function ProfileCard({ account, onSaved, notify }) {
  const initial = useMemo(() => ({ fullName: account.fullName, username: account.username, email: account.email,
    phone: readable(account.phone), currentPassword: '' }), [account]);
  const [values, setValues] = useState(initial);
  const [server, setServer] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, submit] = useSubmit();
  const form = useRef(null);
  useEffect(() => setValues(initial), [initial]);

  const loginChanged = !same(values.username, account.username) || !same(values.email, account.email);
  const changed = loginChanged || values.fullName.trim() !== account.fullName || values.phone.trim() !== readable(account.phone);
  useUnsavedChanges('profile', changed);
  const errors = Object.fromEntries(Object.entries({
    fullName: checkFullName(values.fullName), username: checkUsername(values.username), email: checkEmail(values.email),
    phone: checkPhone(values.phone), currentPassword: loginChanged && !values.currentPassword ? 'Değişikliği onaylamak için mevcut şifrenizi girin.' : '',
  }).filter(([, message]) => message));
  const shown = name => server[name] || (touched[name] ? errors[name] : '');

  function change(event) {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
    setServer(({ [name]: _gone, ...rest }) => rest);
    setStatus(null);
  }
  const blur = event => setTouched(current => ({ ...current, [event.target.name]: true }));

  const save = event => {
    event.preventDefault();
    setTouched({ fullName: true, username: true, email: true, phone: true, currentPassword: true });
    const first = ['fullName', 'username', 'email', 'phone', 'currentPassword'].find(name => errors[name]);
    if (first) { form.current.elements[first]?.focus(); return; }
    submit(async () => {
      try {
        const updated = await apiRequest('/account/profile', { method: 'PUT', body: JSON.stringify({
          fullName: values.fullName, username: values.username, email: values.email,
          phone: values.phone.trim() ? values.phone : null, currentPassword: loginChanged ? values.currentPassword : null,
        }) });
        setServer({}); setTouched({});
        setStatus({ ok: true, text: 'Profil bilgileriniz kaydedildi.' });
        notify?.('Profil bilgileriniz güncellendi.');
        onSaved(updated);
      } catch (error) {
        setServer(error.fields || {});
        setStatus({ ok: false, text: error.message });
      }
    });
  };

  return <section className="panel account-card">
    <div className="account-identity"><div className="avatar" aria-hidden="true">{account.fullName.slice(0, 1)}</div>
      <div><strong>{account.fullName}</strong><span>@{account.username}</span></div></div>
    <dl className="account-meta">
      <div><dt>Hesap rolü</dt><dd>{ROLE_NAMES[account.role] || account.role} <small>(değiştirilemez)</small></dd></div>
      <div><dt>Üyelik tarihi</dt><dd>{date(account.createdAt)}</dd></div>
    </dl>
    <form ref={form} className="stack-form account-form" noValidate aria-busy={busy} onSubmit={save}>
      <div className="panel-heading"><div><h2>Profil bilgileri</h2><p>Kullanıcı adı veya e-posta değişikliği için mevcut şifreniz istenir.</p></div></div>
      <Field label="Ad soyad" name="fullName" value={values.fullName} onChange={change} onBlur={blur} autoComplete="name" maxLength={120} error={shown('fullName')} />
      <div className="form-grid">
        <Field label="Kullanıcı adı" name="username" value={values.username} onChange={change} onBlur={blur} autoComplete="username"
          autoCapitalize="none" spellCheck={false} maxLength={24} error={shown('username')} note="3–24 karakter; harf, rakam, _ ve nokta." />
        <Field label="Telefon (isteğe bağlı)" name="phone" type="tel" inputMode="tel" value={values.phone} onChange={change} onBlur={blur}
          autoComplete="tel" maxLength={20} placeholder="0532 123 45 67" error={shown('phone')} note="Kaldırmak için alanı boşaltın." />
      </div>
      <Field label="E-posta" name="email" type="email" value={values.email} onChange={change} onBlur={blur} autoComplete="email"
        autoCapitalize="none" spellCheck={false} maxLength={254} error={shown('email')} note="E-posta doğrulaması yapılmıyor." />
      {loginChanged && <div className="account-reauth">
        <Secret label="Mevcut şifreniz" name="currentPassword" value={values.currentPassword} onChange={change} onBlur={blur}
          autoComplete="current-password" error={shown('currentPassword')} note="Giriş bilgileriniz değiştiği için kimliğinizi doğrulayın." />
      </div>}
      {status && <p className={`account-status ${status.ok ? 'ok' : 'bad'}`} role={status.ok ? 'status' : 'alert'}>{status.text}</p>}
      <div className="account-actions">
        {/* disabled = nothing to save or a save is running; only the running save shows the spinner */}
        <button className="button primary" disabled={busy || !changed} aria-busy={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Kaydediliyor…</> : 'Profili kaydet'}</button>
        {changed && !busy && <button type="button" className="button" onClick={() => { setValues(initial); setServer({}); setTouched({}); setStatus(null); }}>Vazgeç</button>}
        {changed && !busy && <span className="dirty-hint" role="status">Kaydedilmemiş değişiklikleriniz var.</span>}
      </div>
    </form>
  </section>;
}

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', newPasswordConfirm: '' };

function PasswordCard({ account, notify }) {
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [server, setServer] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, submit] = useSubmit();
  const form = useRef(null);
  const rulesId = useId();
  const context = { username: account.username, email: account.email };
  const rules = passwordRules(values.newPassword, context);
  const errors = Object.fromEntries(Object.entries({
    currentPassword: values.currentPassword ? '' : 'Mevcut şifrenizi girin.',
    newPassword: checkPassword(values.newPassword, context) || (values.newPassword && values.newPassword === values.currentPassword ? 'Yeni şifre mevcut şifrenizden farklı olmalı.' : ''),
    newPasswordConfirm: checkConfirmation(values.newPassword, values.newPasswordConfirm),
  }).filter(([, message]) => message));
  const shown = name => server[name] || (touched[name] ? errors[name] : '');
  useUnsavedChanges('password', Object.values(values).some(Boolean));
  function change(event) {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
    setServer(({ [name]: _gone, ...rest }) => rest);
    setStatus(null);
  }
  const blur = event => setTouched(current => ({ ...current, [event.target.name]: true }));

  const save = event => {
    event.preventDefault();
    setTouched({ currentPassword: true, newPassword: true, newPasswordConfirm: true });
    const first = Object.keys(EMPTY_PASSWORDS).find(name => errors[name]);
    if (first) { form.current.elements[first]?.focus(); return; }
    submit(async () => {
      try {
        const result = await apiRequest('/account/password', { method: 'POST', body: JSON.stringify(values) });
        setValues(EMPTY_PASSWORDS); setTouched({}); setServer({});
        setStatus({ ok: true, text: result.message });
        notify?.('Şifreniz değiştirildi.');
      } catch (error) {
        setServer(error.fields || {});
        setStatus({ ok: false, text: error.message });
      }
    });
  };

  return <section className="panel account-card">
    <form ref={form} className="stack-form account-form" noValidate aria-busy={busy} onSubmit={save}>
      <div className="panel-heading"><div><h2>Şifre değiştir</h2><p>Değişiklikten sonra diğer cihazlardaki oturumlarınız kapanır.</p></div></div>
      <input type="text" name="username" autoComplete="username" value={account.username} readOnly hidden />
      <Secret label="Mevcut şifre" name="currentPassword" value={values.currentPassword} onChange={change} onBlur={blur} autoComplete="current-password" error={shown('currentPassword')} />
      <Secret label="Yeni şifre" name="newPassword" value={values.newPassword} onChange={change} onBlur={blur} autoComplete="new-password" maxLength={128} rulesId={rulesId} error={shown('newPassword')} />
      <PasswordChecklist rules={rules} id={rulesId} />
      <Secret label="Yeni şifre tekrarı" name="newPasswordConfirm" value={values.newPasswordConfirm} onChange={change} onBlur={blur} autoComplete="new-password" maxLength={128} error={shown('newPasswordConfirm')} />
      {status && <p className={`account-status ${status.ok ? 'ok' : 'bad'}`} role={status.ok ? 'status' : 'alert'}>{status.text}</p>}
      <div className="account-actions"><button className="button primary" disabled={busy} aria-busy={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Değiştiriliyor…</> : 'Şifreyi değiştir'}</button></div>
    </form>
  </section>;
}
