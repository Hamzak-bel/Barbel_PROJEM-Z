import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import RobotPortrait from './RobotPortrait.jsx';
import '../styles/immersive-login.css';

const WorkshopScene = lazy(() => import('./WorkshopScene.jsx'));

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function useMedia(query) {
  const [matches,setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change',update);
    return () => media.removeEventListener('change',update);
  }, [query]);
  return matches;
}

function ProjectInfo({ close }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="project-info" aria-labelledby="info-title" onCancel={close}>
    <h2 id="info-title">Servis Masası</h2>
    <p>Müşteriler cihazlarını kaydeder, arızalarını bildirir ve onarım sürecini takip eder. Teknisyenler kendilerine atanan taleplere tespit, işlem ve maliyet bilgilerini ekler.</p>
    <p>Tamamlanan servislerde demo ödeme ve makbuz görüntüleme sunulur. Gerçek para aktarılmaz.</p>
    <button className="button primary" onClick={close}>Atölyeye dön</button>
  </dialog>;
}

export default function ImmersiveLogin(props) {
  const mobile = useMedia('(max-width: 760px), (pointer: coarse)');
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [mode,setMode] = useState('intro');
  const [hint,setHint] = useState('');
  const [info,setInfo] = useState(false);
  const [scan,setScan] = useState(0);
  const login = useCallback(() => setMode('login'), []);
  const interact = useCallback(id => {
    if (id === 'login') login();
    if (id === 'info') setInfo(true);
    if (id === 'bench') setScan(n => n+1);
  }, [login]);

  useEffect(() => {
    if (!scan) return;
    const timer = setTimeout(() => setScan(0),1600);
    return () => clearTimeout(timer);
  }, [scan]);

  useEffect(() => {
    if (mobile) login();
  }, [mobile,login]);

  useEffect(() => {
    if (mode !== 'explore') return;
    const escape = event => {
      if (event.key === 'Escape' && !info) setMode('intro');
    };
    window.addEventListener('keydown',escape);
    return () => window.removeEventListener('keydown',escape);
  }, [mode,info]);

  function explore() {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return login();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { return login(); }
    setHint('');
    setScan(0);
    setInfo(false);
    setMode('explore');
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
        <h1>Servis <span>Masası</span></h1>
        <p>Servis robotunun kontrolünü al, onarım masasını keşfet veya doğrudan hesabına giriş yap.</p>
        <div className="workshop-actions">
          <button className="button primary explore" onClick={explore}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10" /></svg>Atölyeyi Keşfet</button>
          <button className="button direct" onClick={login}>Doğrudan Giriş Yap</button>
        </div>
      </div>
      <RobotPortrait />
    </section>
  </main>;

  return <main className="workshop-view">
    <SceneBoundary fail={login}>
      <Suspense fallback={<p className="scene-load" role="status">Atölye hazırlanıyor…</p>}>
        <WorkshopScene paused={info} reduced={reduced} interact={interact} onHint={setHint} fail={login} />
      </Suspense>
    </SceneBoundary>
    <header className="scene-bar">
      <strong>Servis Masası</strong>
      {theme}
      <button className="button exit" onClick={() => setMode('intro')}>Keşiften Çık</button>
      <button className="button primary enter" onClick={login}>Giriş Yap</button>
    </header>
    <footer className="scene-tips">
      <div aria-live="polite">{hint && <span className="scene-hint" key={hint}>
        {scan && hint === 'Cihazı incele' ? 'Görsel tarama · Yalnızca animasyon' : 'E — ' + hint}
      </span>}</div>
      <div className="key-guide"><kbd>WASD</kbd> veya <kbd>↑ ← ↓ →</kbd> Hareket <kbd>E</kbd> Etkileşim <kbd>Esc</kbd> Çıkış</div>
    </footer>
    {info && <ProjectInfo close={() => setInfo(false)} />}
  </main>;
}
