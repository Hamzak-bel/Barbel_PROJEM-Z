import { Form } from '../components/Feedback.jsx';
import { useRef, useState } from 'react';
import TechnicianArtwork from '../components/TechnicianArtwork.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import BarbelRobot from '../components/BarbelRobot.jsx';
import '../styles/login.css';

const GUEST_GREETING = 'Merhaba, ben Barbel Robot. Servis takibi için giriş yapabilir veya atölyeyi keşfedebilirsiniz.';
const ACCOUNTS = {
  USER: { email: 'kullanici@servis.local', message: 'Müşteri hesabıyla devam ediyoruz. Şifrenizi girip cihazlarınıza ulaşın.' },
  TECHNICIAN: { email: 'teknisyen@servis.local', message: 'Teknisyen hesabıyla devam ediyoruz. Şifrenizi girip iş kuyruğunuzu açın.' },
};

export default function LoginPage({ onSubmit, busy, error, notice, theme, onToggleTheme, onExplore, exploreNote }) {
  const [showPassword, setShowPassword] = useState(false);
  const [account, setAccount] = useState(null);
  const form = useRef(null);
  function choose(role) {
    const fields = form.current?.elements;
    if (!fields) return;
    fields.email.value = ACCOUNTS[role].email;
    setAccount(role);
    fields.password.focus();
  }

  return (
    <main className="login-screen">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="login-theme-toggle" />
      <section className="login-story" aria-labelledby="login-headline">
        <a className="login-brand" href="#login" aria-label="BARBEL ana sayfa">
          <BrandLogo size={46} className="login-brand-logo" />
          <span>BARBEL<span className="login-brand-light"></span><small>TEKNİK SERVİS SİSTEMLERİ</small></span>
        </a>

        <div className="login-story-copy">
          <h1 id="login-headline">Teknik servisiniz,<br /><span>kontrol altında.</span></h1>
          <p className="login-description">Cihaz kaydından onarımın tamamlanmasına kadar tüm süreç tek bir güvenli çalışma alanında.</p>
        </div>

        <TechnicianArtwork />

        <div className="login-story-footer">
          <span>iletisim@barbel.com</span>
          <span className="login-footer-mark">© 2026 BarBel  • v1.0</span>
        </div>
      </section>

      <section className="login-panel-wrap" aria-label="Hesap girişi">
        <div className="login-auth-card">
          <div className="login-auth-card-heading">
            <h2>Giriş Yap</h2>
            <p>Servis hesabınıza erişim sağlayın.</p>
          </div>

          <BarbelRobot className="login-robot" message={account ? ACCOUNTS[account].message : GUEST_GREETING}
            detail={account ? null : exploreNote}
            actions={[
              { key: 'user', label: 'Kullanıcı girişi', current: account === 'USER', onClick: () => choose('USER') },
              { key: 'tech', label: 'Teknisyen girişi', current: account === 'TECHNICIAN', onClick: () => choose('TECHNICIAN') },
              { key: 'explore', label: 'Atölyeyi keşfet', onClick: onExplore, disabled: !onExplore || busy,
                title: onExplore ? 'Giriş yapmadan 3D atölyeyi gezin' : exploreNote },
            ]} />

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
        </div>
      </section>
    </main>
  );
}
