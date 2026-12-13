import { Form } from '../components/Feedback.jsx';
import { useState } from 'react';
import TechnicianArtwork from '../components/TechnicianArtwork.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import '../styles/login.css';

export default function LoginPage({ onSubmit, busy, error, notice, theme, onToggleTheme }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="login-screen">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="login-theme-toggle" />
      <section className="login-story" aria-labelledby="login-headline">
        <a className="login-brand" href="#login" aria-label="Servis Masası ana sayfa">
          <span className="login-brand-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M17.8 4.5a8.3 8.3 0 0 0 9.7 10.8L16.1 26.7a4.5 4.5 0 0 1-6.4-6.4L21.1 8.9a8.3 8.3 0 0 0-3.3-4.4Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><circle cx="10.8" cy="21.1" r="1.4" fill="currentColor"/></svg>
          </span>
          <span>SERVİS<span className="login-brand-light">MASASI</span><small>TEKNİK OPERASYON</small></span>
        </a>

        <div className="login-story-copy">
          <p className="login-kicker"><span /> TEKNİK SERVİS YÖNETİM PLATFORMU</p>
          <h1 id="login-headline">Teknik servisiniz,<br /><span>kontrol altında.</span></h1>
          <p className="login-description">Cihaz kaydından onarımın tamamlanmasına kadar tüm süreç tek bir güvenli çalışma alanında.</p>
        </div>

        <TechnicianArtwork />

        <div className="login-story-footer">
          <span>iletisim@barbel.com</span>
          <span className="login-footer-mark">© 2026 BarBel Tech • v1.0</span>
        </div>
      </section>

      <section className="login-panel-wrap" aria-label="Hesap girişi">
        <div className="login-auth-card">
          <div className="login-auth-card-heading">
            <h2>Giriş Yap</h2>
            <p>Servis hesabınıza erişim sağlayın.</p>
          </div>

          <Form aria-busy={busy} onSubmit={onSubmit} className="login-form">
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
          <div className="login-card-bottom"><span>Kullanıcı ve teknisyen hesapları</span><span className="login-lock" aria-hidden="true">●</span></div>
        </div>
      </section>
    </main>
  );
}
