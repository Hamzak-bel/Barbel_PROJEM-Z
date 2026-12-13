import StationMap from './StationMap.jsx';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { stations, canOpen } from './stations.js';

const WorkshopScene = lazy(() => import('./WorkshopScene.jsx'));

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function useMedia(query) {
  const [matches,setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change',update);
    return () => media.removeEventListener('change',update);
  }, [query]);
  return matches;
}

export function supportsWorkshop() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

export default function ServiceCenter({ user, login, logout, exit, theme, toggle, panel, onPanel, busy, error, children }) {
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [near,setNear] = useState(null);
  const [hover,setHover] = useState(null);
  const active = hover || near;
  const close = useRef(null);
  const marker = useRef(null);
  const interact = useCallback(id => {
    const station = stations.find(s => s.id === id);
    if (busy || panel || !canOpen(station,user)) return;
    if (!user) login();
    else onPanel(station);
  }, [user,login,onPanel,busy,panel]);

  useEffect(() => {
    if (panel) {
      close.current?.focus();
      setHover(null);
    }
  }, [panel]);

  useEffect(() => {
    function escape(event) {
      if (event.key !== 'Escape' || busy || document.querySelector('dialog[open]')) return;
      if (panel) onPanel(null);
      else exit();
    }
    window.addEventListener('keydown',escape);
    return () => window.removeEventListener('keydown',escape);
  }, [panel,onPanel,exit,busy]);

  return <main className="workshop-view">
    <div className="station-stage" inert={Boolean(panel)}>
      <div className="scene-canvas" style={{cursor:hover && canOpen(hover,user) ? 'pointer' : 'default'}}>
      <SceneBoundary fail={login || exit}>
        <Suspense fallback={<p className="scene-load" role="status">Atölye hazırlanıyor…</p>}>
          <WorkshopScene marker={marker} paused={Boolean(panel)} panel={panel} reduced={reduced} interact={interact}
            onHint={setNear} onHover={setHover} activeId={active?.id} user={user} fail={login || exit} />
        </Suspense>
      </SceneBoundary>
      </div>
      <StationMap marker={marker} user={user} active={active} interact={interact} onHover={setHover} />
      <header className="scene-bar">
        <strong>{user ? user.name : 'Servis Masası'}<small>{user ? user.role === 'USER' ? 'Müşteri' : 'Teknisyen' : 'Ziyaretçi'}</small></strong>
        <ThemeToggle theme={theme} onToggle={toggle} />
        <button className="button exit" disabled={busy} onClick={exit}>{user ? 'Klasik Görünüme Dön' : 'Keşiften Çık'}</button>
        {user ? <button className="button exit signout" disabled={busy} onClick={logout}>Oturumu kapat</button>
          : <button className="button primary enter" onClick={login}>Giriş Yap</button>}
      </header>
      <footer className="scene-tips">
        {error && <span role="alert" className="scene-hint">{error}</span>}
        <div aria-live="polite">{active && <span className="scene-hint" key={active.id}>
          {active.name} · {!canOpen(active,user) ? 'Kilitli' :
            (hover && hover !== near ? 'Tıkla' : 'E')+' — '+(user ? active.action : 'Giriş panelini aç')}
        </span>}</div>
        <div className="key-guide"><kbd>WASD</kbd> veya <kbd>↑ ← ↓ →</kbd> Hareket <kbd>E</kbd> Etkileşim <kbd>Fare tekeri</kbd> Yakınlaştır <kbd>Esc</kbd> Çıkış</div>
      </footer>
    </div>
    {panel && canOpen(panel,user) && <div className="station-overlay">
      <section role="dialog" aria-modal="true" aria-label={panel.name} className="app-frame station-panel">
        <header><h1>{panel.name}</h1>
          <button ref={close} className="button primary close-station" disabled={busy} onClick={() => onPanel(null)}>Atölyeye dön</button>
        </header>
        {children}
      </section>
    </div>}
  </main>;
}
