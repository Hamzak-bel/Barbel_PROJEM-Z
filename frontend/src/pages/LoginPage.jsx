import { useState } from 'react';
import TechnicianArtwork from '../components/TechnicianArtwork.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import BarbelRobot from '../components/BarbelRobot.jsx';
import LoginForm, { DEMO_ACCOUNTS } from '../components/LoginForm.jsx';
import LogoLightbox from '../components/LogoLightbox.jsx';
import '../styles/login.css';

const GUEST_GREETING = 'Merhaba, ben Barbel Robot. Servis takibi için giriş yapabilir veya atölyeyi keşfedebilirsiniz.';

export default function LoginPage({ onSubmit, busy, error, notice, theme, onToggleTheme, onExplore, exploreNote }) {
  const [account, setAccount] = useState(null);
  const [logo, setLogo] = useState(false);

  return (
    <main className="login-screen">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="login-theme-toggle" />
      <section className="login-story" aria-labelledby="login-headline">
        <div className="login-brand">
          <button type="button" className="login-logo-zoom" onClick={() => setLogo(true)} aria-haspopup="dialog" aria-label="BARBEL logosunu büyüt">
            <BrandLogo size={46} className="login-brand-logo" />
          </button>
          <span>BARBEL<span className="login-brand-light"></span><small>TEKNİK SERVİS SİSTEMLERİ</small></span>
        </div>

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

          <BarbelRobot className="login-robot" message={account ? DEMO_ACCOUNTS[account].message : GUEST_GREETING}
            detail={account ? null : exploreNote}
            actions={[
              { key: 'user', label: 'Kullanıcı girişi', current: account === 'USER', onClick: () => setAccount('USER') },
              { key: 'tech', label: 'Teknisyen girişi', current: account === 'TECHNICIAN', onClick: () => setAccount('TECHNICIAN') },
              { key: 'explore', label: 'Atölyeyi keşfet', onClick: onExplore, disabled: !onExplore || busy,
                title: onExplore ? 'Giriş yapmadan 3D atölyeyi gezin' : exploreNote },
            ]} />

          <LoginForm onSubmit={onSubmit} busy={busy} error={error} notice={notice} account={account} />
        </div>
      </section>
      {logo && <LogoLightbox onClose={() => setLogo(false)} />}
    </main>
  );
}
