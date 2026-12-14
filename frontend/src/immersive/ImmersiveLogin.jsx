import { useCallback, useEffect, useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import RobotPortrait from './RobotPortrait.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import ServiceCenter, { supportsWorkshop, useMedia } from './ServiceCenter.jsx';
import '../styles/immersive-login.css';

export default function ImmersiveLogin(props) {
  const mobile = useMedia('(max-width: 760px), (pointer: coarse)');
  const [mode,setMode] = useState('intro');
  const login = useCallback(() => setMode('login'), []);
  useEffect(() => {
    if (mobile) login();
  }, [mobile,login]);

  function explore() {
    if (supportsWorkshop()) setMode('explore');
    else login();
  }

  if (mobile || mode === 'login' || props.error) {
    return <div className="workshop-login"><LoginPage {...props} /></div>;
  }

  const theme = <ThemeToggle theme={props.theme} onToggle={props.onToggleTheme} />;
  if (mode === 'intro') return <main className="workshop-intro">
    <header><span>TEKNİK SERVİS YÖNETİMİ</span>{theme}</header>
    <section>
      <div className="workshop-copy">
        <p className="workshop-eyebrow">ETKİLEŞİMLİ ATÖLYE</p>
        <h1 className="intro-brand"><BrandLogo size={112} />BARBEL</h1>
        <p>Servis robotunun kontrolünü al, onarım masasını keşfet veya doğrudan hesabına giriş yap.</p>
        <div className="workshop-actions">
          <button className="button primary explore" onClick={explore}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10" /></svg>Atölyeyi Keşfet</button>
          <button className="button direct" onClick={login}>Doğrudan Giriş Yap</button>
        </div>
      </div>
      <RobotPortrait />
    </section>
  </main>;

  return <ServiceCenter login={login} exit={() => setMode('intro')} theme={props.theme} toggle={props.onToggleTheme} />;
}
