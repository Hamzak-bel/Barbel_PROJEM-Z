import { useEffect, useState } from 'react';
import LoginForm from './LoginForm.jsx';
import RegisterForm from './RegisterForm.jsx';
import '../styles/auth.css';

const MODES = [
  { id: 'login', label: 'Giriş Yap' },
  { id: 'register', label: 'Hesap Oluştur' },
];

/**
 * Sign-in and sign-up in one card, shared by the login page and the workshop window, so both
 * places use the same forms and the same API. The parent owns `mode` so Barbel Robot's buttons can
 * switch it. After a sign-up the card returns to sign-in with the new username filled in.
 */
export default function AuthPanel({ mode, onModeChange, signIn, account, focusEmail, onHint, onRegistered, onBusy, clearSignInMessages }) {
  const [prefill, setPrefill] = useState(null);
  const [notice, setNotice] = useState('');
  const [registering, setRegistering] = useState(false);
  // Picking a demo account afterwards replaces the name filled in after a sign-up.
  useEffect(() => { if (account) { setPrefill(null); setNotice(''); } }, [account]);

  function choose(next) {
    if (next === mode || registering || signIn.busy) return;
    setNotice('');
    clearSignInMessages?.();
    onModeChange(next);
  }

  function registered(result) {
    clearSignInMessages?.();
    setNotice(result.message || 'Hesabınız oluşturuldu, giriş yapabilirsiniz.');
    setPrefill({ identifier: result.username });   // a new object each time, so the form refills even for the same name
    onModeChange('login');
    onRegistered?.(result);
  }

  function keys(event) {
    const index = MODES.findIndex(item => item.id === mode);
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = MODES[(index + step + MODES.length) % MODES.length];
    choose(next.id);
    event.currentTarget.querySelector(`[data-mode="${next.id}"]`)?.focus();
  }

  return <div className={`auth-panel auth-mode-${mode}`}>
    <div className="auth-switch" role="tablist" aria-label="Hesap işlemi" onKeyDown={keys}>
      {MODES.map(item => <button key={item.id} type="button" role="tab" data-mode={item.id} id={`auth-tab-${item.id}`}
        aria-selected={mode === item.id} aria-controls="auth-tabpanel" tabIndex={mode === item.id ? 0 : -1}
        disabled={registering || signIn.busy} onClick={() => choose(item.id)}>{item.label}</button>)}
      <span className="auth-switch-thumb" aria-hidden="true" />
    </div>
    <div className="auth-view" key={mode} id="auth-tabpanel" role="tabpanel" aria-labelledby={`auth-tab-${mode}`}>
      {mode === 'register'
        ? <RegisterForm onRegistered={registered} onHint={onHint} autoFocus={focusEmail}
            onBusy={value => { setRegistering(value); onBusy?.(value); }} />
        : <LoginForm {...signIn} notice={notice || signIn.notice} account={account} prefill={prefill} focusEmail={focusEmail} />}
    </div>
  </div>;
}
