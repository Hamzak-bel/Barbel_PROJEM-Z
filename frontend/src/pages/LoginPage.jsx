import { useState } from 'react';
import TechnicianArtwork from '../components/TechnicianArtwork.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import BarbelRobot from '../components/BarbelRobot.jsx';
import { DEMO_ACCOUNTS } from '../components/LoginForm.jsx';
import AuthPanel from '../components/AuthPanel.jsx';
import LogoLightbox from '../components/LogoLightbox.jsx';
import '../styles/login.css';

const GUEST_GREETING = 'Merhaba, ben Barbel Robot. Servis takibi için giriş yapabilir, yeni hesap oluşturabilir veya atölyeyi keşfedebilirsiniz.';
const REGISTER_GREETING = 'Aramıza hoş geldiniz! Birkaç bilgiyle müşteri hesabınızı birlikte oluşturalım.';
const HEADINGS = {
  login: { title: 'Giriş Yap', text: 'Servis hesabınıza erişim sağlayın.' },
  register: { title: 'Hesap Oluştur', text: 'Cihazlarınızı kaydedip servis talebi açmak için ücretsiz müşteri hesabı oluşturun.' },
};

export default function LoginPage({ onSubmit, busy, error, notice, theme, onToggleTheme, onExplore, exploreNote, clearMessages }) {
  const [account, setAccount] = useState(null);
  const [logo, setLogo] = useState(false);
  const [mode, setMode] = useState('login');
  const [hint, setHint] = useState('');
  const [welcome, setWelcome] = useState('');
  function changeMode(next) { setMode(next); setHint(''); if (next === 'register') { setAccount(null); setWelcome(''); } }
  function pickAccount(kind) { changeMode('login'); setWelcome(''); setAccount(kind); }
  const message = mode === 'register' ? hint || REGISTER_GREETING
    : welcome || (account ? DEMO_ACCOUNTS[account].message : GUEST_GREETING);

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
            <h2>{HEADINGS[mode].title}</h2>
            <p>{HEADINGS[mode].text}</p>
          </div>

          <BarbelRobot className="login-robot" message={message}
            detail={mode === 'login' && !account && !welcome ? exploreNote : null}
            actions={[
              { key: 'user', label: 'Kullanıcı girişi', current: mode === 'login' && account === 'USER', onClick: () => pickAccount('USER') },
              { key: 'tech', label: 'Teknisyen girişi', current: mode === 'login' && account === 'TECHNICIAN', onClick: () => pickAccount('TECHNICIAN') },
              { key: 'admin', label: 'Yönetici girişi', current: mode === 'login' && account === 'ADMIN', onClick: () => pickAccount('ADMIN') },
              { key: 'register', label: 'Hesap oluştur', current: mode === 'register', disabled: busy, onClick: () => changeMode('register') },
              { key: 'explore', label: 'Atölyeyi keşfet', onClick: onExplore, disabled: !onExplore || busy,
                title: onExplore ? 'Giriş yapmadan 3D atölyeyi gezin' : exploreNote },
            ]} />

          <AuthPanel mode={mode} onModeChange={changeMode} account={account} onHint={setHint} clearSignInMessages={clearMessages}
            signIn={{ onSubmit, busy, error, notice }}
            onRegistered={result => setWelcome(`Hesabınız hazır, ${result.username}! Şimdi şifrenizle giriş yapabilirsiniz.`)} />
        </div>
      </section>
      {logo && <LogoLightbox onClose={() => setLogo(false)} />}
    </main>
  );
}
