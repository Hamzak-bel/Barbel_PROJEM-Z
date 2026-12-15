import { LabDialog } from '../hardware/LabDialog.jsx';
import StationMap from './StationMap.jsx';
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import AuthPanel from '../components/AuthPanel.jsx';
import { hoverSound, playRobotSound } from '../components/robotSound.js';
import { stations, canOpen, lockReason } from './stations.js';
import { PALETTES } from './robotParts.js';

const WorkshopScene = lazy(() => import('./WorkshopScene.jsx'));
const OPEN = ['ATANDI', 'İNCELEMEDE', 'INCELEMEDE', 'ONARIMDA'];
const station = id => stations.find(s => s.id === id);
const newest = (items, field) => items.reduce((best, item) => !best || new Date(item[field]) > new Date(best[field]) ? item : best, null);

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

/* Sign-in and sign-up window inside the workshop: the same AuthPanel as the login page, so the tour
   is not left. After a sign-up it switches to sign-in in the same window; a successful sign-in
   closes it (see the role effect below) and the robot changes form where it stands. */
const WORKSHOP_TEXT = {
  login: { title: 'Atölyede giriş yap', text: 'Giriş yaptıktan sonra atölyede kalırsınız; Barbel Robot hesabınızın rolüne dönüşür.' },
  register: { title: 'Atölyede hesap oluştur', text: 'Atölyeden çıkmadan müşteri hesabınızı oluşturun. Ardından burada giriş yapabilirsiniz.' },
};
function WorkshopSignIn({ account, signIn, onClose, clearMessages }) {
  const dialog = useRef(null);
  const [mode, setMode] = useState(account === 'REGISTER' ? 'register' : 'login');
  const [hint, setHint] = useState('');
  const [done, setDone] = useState('');
  const [registering, setRegistering] = useState(false);
  const locked = signIn.busy || registering;
  // Layout effect: the dialog must be modal before the form's own effect focuses the first field.
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.open && node.close();
  }, []);
  // Registering reports through the hint callback; the window cannot be closed while a request runs.
  const onHint = useCallback(text => setHint(text), []);
  const text = WORKSHOP_TEXT[mode];
  return <dialog ref={dialog} className="workshop-signin" aria-labelledby="workshop-signin-title" aria-describedby="workshop-signin-robot"
    onCancel={event => { event.preventDefault(); if (!locked) onClose(); }}
    onClick={event => { if (event.target === dialog.current && !locked) onClose(); }}>
    <div className="login-auth-card" aria-busy={locked}>
      <header>
        <h2 id="workshop-signin-title">{text.title}</h2>
        <button type="button" className="support-icon" onClick={onClose} disabled={locked} aria-label="Pencereyi kapat">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </header>
      <p id="workshop-signin-robot" className="workshop-signin-robot" aria-live="polite">
        <strong>Barbel Robot:</strong> {mode === 'register' ? hint || text.text : done || text.text}
      </p>
      <AuthPanel mode={mode} onModeChange={next => { setMode(next); setHint(''); if (next === 'register') setDone(''); }}
        account={account === 'ANY' || account === 'REGISTER' ? null : account} focusEmail clearSignInMessages={clearMessages}
        signIn={signIn} onHint={onHint} onBusy={setRegistering}
        onRegistered={result => setDone(`Hesabınız hazır, ${result.username}! Şifrenizi yazıp giriş yapın; atölyede kalacaksınız.`)} />
    </div>
  </dialog>;
}

/* Speech balloon that follows the robot: options change with the signed-in role. */
function RobotBalloon({ anchor, open, role, user, lines, actions, onClose }) {
  const tone = role.toLowerCase();
  return <div ref={anchor} className={`robot-balloon robot-balloon-${tone}`} hidden={!open}>
    <div className="robot-balloon-card" key={role} role="group" aria-label={PALETTES[role].label}>
      <header><strong>{PALETTES[role].label}</strong>{user && <span>{user.name}</span>}
        <button type="button" onClick={onClose} aria-label="Konuşma balonunu kapat">×</button></header>
      {lines.map(line => <p key={line}>{line}</p>)}
      <div className="robot-balloon-actions">
        {actions.map(action => <button type="button" key={action.label} disabled={action.disabled} title={action.title}
          onClick={() => { playRobotSound('click'); action.run(); }}>{action.label}</button>)}
      </div>
    </div>
  </div>;
}

const ROLE_NAMES = { USER: 'Müşteri', TECHNICIAN: 'Teknisyen', ADMIN: 'Yönetici' };

export default function ServiceCenter({ devices = [], requests = [], statuses, user, logout, exit, theme, toggle, panel, onPanel, busy, error, signIn, onRequest, children }) {
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [lab,setLab] = useState(null);
  const [near,setNear] = useState(null);
  const [hover,setHover] = useState(null);
  const [account,setAccount] = useState(null);
  const [talk,setTalk] = useState(true);
  const role = user ? user.role : 'GUEST';
  const active = hover || near;
  const close = useRef(null);
  const marker = useRef(null);
  const balloon = useRef(null);
  const openSignIn = useCallback(kind => { setHover(null); setAccount(kind || 'ANY'); }, []);

  // A successful sign-in closes the window; the robot turns into the role form with a short sound.
  const lastRole = useRef(role);
  useEffect(() => {
    if (lastRole.current === role) return;
    lastRole.current = role;
    setAccount(null);
    setTalk(true);
    playRobotSound('morph');
  }, [role]);

  const interact = useCallback(id => {
    const target = station(id);
    if (busy || lab || panel || account) return;
    if (!canOpen(target,user)) { if (!user) openSignIn(); return; }
    if (id === 'bench') { setHover(null); setLab({}); return; }
    if (!user) openSignIn();
    else onPanel(target);
  }, [user,onPanel,busy,panel,lab,account,openSignIn]);

  useEffect(() => {
    if (panel) {
      close.current?.focus();
      setHover(null);
    }
  }, [panel]);

  useEffect(() => {
    function escape(event) {
      if (event.key !== 'Escape' || busy || document.querySelector('dialog[open]') || event.target.closest?.('[role="dialog"]')) return;
      if (panel) onPanel(null);
      else exit();
    }
    window.addEventListener('keydown',escape);
    return () => window.removeEventListener('keydown',escape);
  }, [panel,onPanel,exit,busy]);

  const open = requests.filter(item => OPEN.includes(item.status));
  const latest = newest(requests, 'createdAt');
  const lastWorked = newest(requests, 'updatedAt');
  const summary = useMemo(() => user?.role === 'USER'
    ? { devices: devices.length, active: open.length, last: latest && { id: latest.id, status: statuses?.[latest.status] || latest.status } } : null,
  [user, devices.length, open.length, latest, statuses]);

  const talkProps = role === 'USER' ? {
    lines: [`Hoş geldiniz${user.name ? ', ' + user.name.split(' ')[0] : ''}. Tabletimde yalnızca sizin kayıtlarınız var.`,
      `${devices.length} cihaz · ${open.length} aktif talep${latest ? ` · son talep SR-${String(latest.id).padStart(4,'0')}` : ''}`],
    actions: [
      { label: 'Cihazlarım', run: () => onPanel(station('devices')) },
      { label: 'Servis taleplerim', run: () => onPanel(station('history')) },
      { label: 'Son talebim', disabled: !latest, title: latest ? undefined : 'Henüz servis talebiniz yok.', run: () => { onPanel(station('history')); onRequest(latest); } },
      { label: 'Donanım Lab', run: () => setLab({}) },
    ],
  } : role === 'TECHNICIAN' ? {
    lines: ['Teknisyen modu hazır: alet kemeri, tarayıcı ve vizör takılı.', `Kuyrukta ${open.length} açık iş. Onarım masasına yaklaşınca parça taraması başlar.`],
    actions: [
      { label: 'İş kuyruğu', run: () => onPanel(station('bench')) },
      { label: `Açık talepler (${open.length})`, run: () => onPanel({ ...station('bench'), filter: 'OPEN' }) },
      { label: 'Teşhis ekranı', disabled: !lastWorked, title: lastWorked ? `SR-${String(lastWorked.id).padStart(4,'0')}` : 'Henüz talep yok.', run: () => setLab({ item: lastWorked }) },
      { label: 'Hardware Lab', run: () => setLab({}) },
    ],
  } : role === 'ADMIN' ? {
    lines: [`Yönetici Barbel hazır${user.name ? ', ' + user.name.split(' ')[0] : ''}. Kalkan rozeti ve sistem paneli takılı.`,
      'Yönetim masasına yaklaşıp Enter ile yönetici panelini açabilirsiniz. Her işlem kayıt altına alınır.'],
    actions: [
      { label: 'Yönetim paneli', run: () => onPanel(station('admin')) },
      { label: 'Donanım Lab', run: () => setLab({}) },
      { label: 'Klasik görünüm', run: exit },
    ],
  } : {
    lines: ['Merhaba, ben Barbel Robot! Atölyeyi gezebilir, buradan güvenle giriş yapabilir ya da yeni bir müşteri hesabı oluşturabilirsiniz.'],
    actions: [
      { label: 'Kullanıcı girişi', run: () => openSignIn('USER') },
      { label: 'Teknisyen girişi', run: () => openSignIn('TECHNICIAN') },
      { label: 'Yönetici girişi', run: () => openSignIn('ADMIN') },
      { label: 'Hesap oluştur', run: () => openSignIn('REGISTER') },
      { label: 'Keşfe devam', run: () => setTalk(false) },
    ],
  };

  const paused = Boolean(lab || panel || account);
  return <main className={`workshop-view workshop-${role.toLowerCase()}`}>
    <div className="station-stage" inert={paused}>
      <div className="scene-canvas" style={{cursor:hover && canOpen(hover,user) ? 'pointer' : 'default'}}>
      <SceneBoundary fail={exit}>
        <Suspense fallback={<p className="scene-load" role="status">Atölye hazırlanıyor…</p>}>
          <WorkshopScene marker={marker} paused={paused} panel={panel} reduced={reduced} interact={interact} day={theme === 'light'}
            onHint={setNear} onHover={setHover} activeId={active?.id} user={user} fail={exit}
            balloon={balloon} summary={summary} onRobotHover={hoverSound} onRobotSelect={() => { playRobotSound('click'); setTalk(value => !value); }} />
        </Suspense>
      </SceneBoundary>
      <RobotBalloon anchor={balloon} open={talk && !paused} role={role} user={user} {...talkProps} onClose={() => setTalk(false)} />
      </div>
      <StationMap marker={marker} user={user} active={active} interact={interact} onHover={setHover} />
      <header className="scene-bar">
        <span className="scene-brand"><BrandLogo size={30} />BARBEL</span>
        <strong>{user ? user.name : 'Atölye'}<small>{user ? ROLE_NAMES[user.role] : 'Ziyaretçi'}</small></strong>
        {user?.role==='TECHNICIAN' && <button className="button exit queue" onClick={()=>onPanel(station('bench'))}>Servis kuyruğu</button>}
        <ThemeToggle theme={theme} onToggle={toggle} />
        <button className="button exit" disabled={busy} onClick={exit}>{user ? 'Klasik Görünüme Dön' : 'Keşiften Çık'}</button>
        {user ? <button className="button exit signout" disabled={busy} onClick={logout}>Oturumu kapat</button>
          : <button className="button primary enter" onClick={() => openSignIn()}>Giriş Yap</button>}
      </header>
      <footer className="scene-tips">
        {error && <span role="alert" className="scene-hint">{error}</span>}
        <div aria-live="polite">{active && <span className="scene-hint" key={active.id}>
          {active.name} · {!canOpen(active,user) ? lockReason(active,user)+(user ? '' : ' — tıklayınca giriş açılır') :
            (hover && hover !== near ? 'Tıkla' : 'Enter')+' — '+(user || active.id==='bench' ? active.action : 'Giriş penceresini aç')}
        </span>}</div>
        <div className="key-guide"><kbd>WASD</kbd> veya <kbd>↑ ← ↓ →</kbd> Hareket <kbd>Enter</kbd> Etkileşim <kbd>Fare tekeri</kbd> Yakınlaştır <kbd>Esc</kbd> Çıkış</div>
      </footer>
    </div>
    {lab && <LabDialog close={()=>setLab(null)} devices={user && !lab.item ? devices : []} requests={user && !lab.item ? requests : []}
      item={lab.item} status={lab.item ? statuses?.[lab.item.status] : undefined} statuses={statuses} technician={user?.role==='TECHNICIAN'} />}
    {account && !user && signIn && <WorkshopSignIn account={account} signIn={signIn} clearMessages={signIn.clearMessages} onClose={() => setAccount(null)} />}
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
