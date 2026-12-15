import { LabButton } from './hardware/LabDialog.jsx';
import ServiceCenter, { supportsWorkshop, useMedia } from './immersive/ServiceCenter.jsx';
import { Feedback, Form, Skeleton } from './components/Feedback.jsx';
import Icon from './components/Icon.jsx';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { apiRequest, SESSION_ENDED_EVENT } from './api/apiClient.js';
import AccountSettings from './components/AccountSettings.jsx';
import ImmersiveLogin from './immersive/ImmersiveLogin.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import BarbelRobot from './components/BarbelRobot.jsx';
import { ReviewDashboard } from './components/Reviews.jsx';
import SupportAssistant from './components/SupportAssistant.jsx';
import HomePage from './components/HomePage.jsx';
import AdminPanel, { ADMIN_SECTIONS } from './components/AdminPanel.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import { forgetUnsavedChanges, hasUnsavedChanges, useUnsavedChanges } from './components/unsaved.js';
import { dateNumber, DeviceIcon, Empty, formatRequestId, OPEN_STATUSES, RequestDetail, RequestList, RequestOverview,
  STATUS_LABELS, StatusFlow } from './components/RequestViews.jsx';

const THEME_KEY = 'servis-masasi-theme';
const DEVICE_TYPES = ['Dizüstü bilgisayar', 'Masaüstü bilgisayar', 'Akıllı telefon', 'Tablet', 'Monitör', 'Yazıcı', 'Diğer'];

function storedTheme() {
  return document.documentElement.dataset.theme || 'dark';
}

export default function App() {
  const [theme, setTheme] = useState(storedTheme);
  const [user, setUser] = useState(null);
  const mobile = useMedia('(max-width: 760px), (pointer: coarse)');
  const [workshop,setWorkshop] = useState(false);
  const [panel,setPanel] = useState(null);
  const changePanel = useCallback(station => {
    setSelected(null);
    setError('');
    setNotice('');
    setPanel(station);
  }, []);
  const leaveWorkshop = useCallback(() => {
    setWorkshop(false);
    setPanel(null);
    setSelected(null);
  }, []);
  useEffect(() => { if (mobile && workshop) leaveWorkshop(); }, [mobile,workshop,leaveWorkshop]);
  const [view, setView] = useState('home');
  // A navigation that waits for the user to confirm leaving unsaved changes.
  const [leaving, setLeaving] = useState(null);
  const [requestFilter, setRequestFilter] = useState('ALL');
  const [devices, setDevices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [pendingForm, setPendingForm] = useState('');
  const actionPending = useRef(false);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Theme remains active for this page session. */ }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => current === 'dark' ? 'light' : 'dark');

  const loadData = useCallback(async (role) => {
    // Administrators read requests from /api/admin/*; their home page needs no list here.
    const [nextRequests, nextDevices] = await Promise.all([
      role === 'ADMIN' ? Promise.resolve([]) : apiRequest('/requests'), role === 'USER' ? apiRequest('/devices') : Promise.resolve([]),
    ]);
    setReady(true);
    setRequests(nextRequests);
    setDevices(nextDevices);
    if (selected) {
      const fresh = nextRequests.find((item) => item.id === selected.id);
      if (fresh) setSelected(fresh);
    }
  }, [selected]);

  useEffect(() => {
    let active = true;
    apiRequest('/auth/me').then((session) => {
      if (!active) return;
      setUser(session);
      setView('home');
      return loadData(session.role).catch(e => setError(e.message));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  // The server ended the session (password changed on another device, account signed out elsewhere):
  // leave the signed-in screens instead of showing errors on every request.
  useEffect(() => {
    function ended(event) {
      forgetUnsavedChanges();
      setUser(null); setReady(false); setRequests([]); setDevices([]); setSelected(null); setPanel(null); setView('home');
      setNotice(''); setError(event.detail || 'Oturumunuz sona erdi. Lütfen yeniden giriş yapın.');
    }
    window.addEventListener(SESSION_ENDED_EVENT, ended);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, ended);
  }, []);
  const clearMessages = useCallback(() => { setError(''); setNotice(''); }, []);

  const run = async (action, successMessage, form = '') => {
    if (actionPending.current) return;
    actionPending.current = true;
    setPendingForm(form);
    setError(''); setNotice(''); setBusy(true);
    try { await action(); if (successMessage) setNotice(successMessage); }
    catch (e) { setError(e.message); }
    finally { actionPending.current = false; setBusy(false); setPendingForm(''); }
  };

  const login = async (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    await run(async () => {
      const account = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: form.get('identifier'), password: form.get('password') }) });
      setUser({ id: account.id, name: account.name, username: account.username, role: account.role });
      setView('home'); await loadData(account.role);
    });
  };

  const logout = () => run(async () => {
    // Signing out inside the workshop keeps the tour open: the robot turns back into the visitor form.
    forgetUnsavedChanges();
    await apiRequest('/auth/logout', { method: 'POST' }); setView('home'); setPanel(null); setSelected(null); setReady(false); setUser(null); setRequests([]); setDevices([]); setSelected(null);
  });

  const addDevice = (event) => {
    event.preventDefault(); const element = event.currentTarget; const form = new FormData(element);
    run(async () => {
      await apiRequest('/devices', { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      element.reset(); await loadData('USER');
    }, 'Cihaz listenize eklendi.', 'device');
  };

  const addRequest = (event) => {
    event.preventDefault(); const element = event.currentTarget; const form = new FormData(element);
    run(async () => {
      await apiRequest('/requests', { method: 'POST', body: JSON.stringify({ deviceId: Number(form.get('deviceId')), issueDescription: form.get('issueDescription') }) });
      element.reset(); await loadData('USER');
    }, 'Servis talebiniz teknisyene iletildi.', 'request');
  };

  const saveWork = (event, saved) => {
    event.preventDefault();
    if (actionPending.current || !selected) return;
    const form = new FormData(event.currentTarget);
    run(async () => {
      const updated = await apiRequest(`/requests/${selected.id}/work`, { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      saved?.(); setSelected(updated); await loadData('TECHNICIAN');
    }, 'Talep bilgileri güncellendi.', 'work');
  };

  const [reviewRevision, setReviewRevision] = useState(0);
  const refresh = () => user && run(async () => {
    await loadData(user.role);
    setReviewRevision(n => n + 1);
  }, 'Bilgiler yenilendi.');
  // A saved profile updates the name everywhere it is shown: sidebar, top bar, robots and the workshop.
  const accountUpdated = useCallback(account => setUser(current => current && { ...current, name: account.fullName, username: account.username }), []);
  const technician = user?.role === 'TECHNICIAN';
  const openWorkshop = () => {
    if (!supportsWorkshop()) return setError('WebGL 2 kullanılamıyor. Klasik görünüm açık.');
    setError(''); setNotice(''); setWorkshop(true);
  };
  // Every in-app navigation goes through here, so leaving a form with unsaved changes asks first.
  const guard = action => { if (hasUnsavedChanges()) setLeaving(() => action); else action(); };
  const navigate = (nextView, filter = 'ALL') => guard(() => { setView(nextView); setRequestFilter(filter); setSelected(null); clearMessages(); });
  const openSection = key => key === 'queue' ? navigate('requests', 'OPEN') : navigate(key);
  const openRequest = (request) => { setView('requests'); setSelected(request); };
  const deviceProps = { onAdd:addDevice, onRequest:addRequest, busy, pendingForm };
  const detail = selected && <RequestDetail notify={setNotice} item={selected} role={user?.role} onBack={() => guard(() => setSelected(null))} onSave={saveWork} busy={busy} pendingForm={pendingForm} />;
  // The workshop is the same element for visitors and signed-in users, so signing in there keeps
  // the scene, the robot's position and the camera; only the robot's role form changes.
  let screen;
  if (workshop && !mobile) screen = <ServiceCenter user={user} requests={requests} devices={devices} statuses={STATUS_LABELS} logout={logout} exit={leaveWorkshop}
    theme={theme} toggle={toggleTheme} panel={panel} onPanel={changePanel} busy={busy} error={user ? error : ''}
    signIn={{ onSubmit: login, busy, error, notice, clearMessages }} onRequest={setSelected}>
    <Feedback error={error} notice={notice} dismiss={setNotice} />
    {panel && <div hidden={Boolean(selected)}>
      <StationContent key={panel.id} station={panel.id} devices={devices} requests={requests} filter={panel.filter}
        technician={technician} onSelect={setSelected} deviceProps={deviceProps} notify={setNotice} />
    </div>}
    {detail}
  </ServiceCenter>;
  else if (!user) screen = <ImmersiveLogin onSubmit={login} busy={busy} error={error} notice={notice} theme={theme} onToggleTheme={toggleTheme} onExplore={openWorkshop} clearMessages={clearMessages} />;
  if (screen) return <>{screen}<SupportAssistant role={user?.role || 'GUEST'} /></>;

  const admin = user.role === 'ADMIN';
  const adminSection = admin && ADMIN_SECTIONS[view];
  const page = view === 'reviews' ? { title: admin ? 'Müşteri Memnuniyeti' : 'Müşteri Değerlendirmeleri', description: '' }
    : view === 'home' ? { title: 'Ana sayfa', description: '' }
    : view === 'account' ? { title: 'Hesabım', description: 'Profil bilgilerinizi ve şifrenizi yönetin. Hesap rolünüz değiştirilemez.' }
    : adminSection ? adminSection
    : selected
    ? { title: technician ? 'Servis talebini güncelle' : 'Servis talebi detayı', description: technician ? 'Arıza tespitini, yapılan işlemi ve güncel servis durumunu kaydedin.' : 'Servis sürecini, teknisyen notlarını ve maliyet bilgilerini inceleyin.' }
    : technician
      ? requestFilter === 'OPEN' ? { title: 'İş kuyruğu', description: 'Açık servis talepleriniz; önce yeni atananlar.' }
        : { title: 'Servis talepleri', description: 'Size atanmış tüm talepler; tamamlanan ve onarılamayanlar dahil.' }
      : view === 'devices'
        ? { title: 'Cihazlarım', description: 'Cihazlarınızı kaydedin ve ihtiyaç duyduğunuzda servis talebi oluşturun.' }
        : { title: 'Servis taleplerim', description: 'Açtığınız servis taleplerinin durumunu ve maliyet bilgilerini takip edin.' };
  const navButton = (key, icon, label, count, filter) => <button key={key + (filter || '')} aria-current={view === key && (!filter || requestFilter === filter) ? 'page' : undefined}
    onClick={() => navigate(key, filter)}><Icon name={icon} /> <span>{label}</span>{count != null && <small>{count}</small>}</button>;
  const openCount = requests.filter(item => OPEN_STATUSES.includes(item.status)).length;
  const lab = (className, children) => <LabButton className={className} devices={devices} requests={requests} statuses={STATUS_LABELS} technician={technician}>{children}</LabButton>;
  const workshopAllowed = !mobile;

  return <>
    <div className="app-frame">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => navigate('home')} aria-label="BARBEL ana sayfa" title="Ana sayfa">
          <BrandLogo size={38} className="sidebar-logo" /><span className="brand-word">BARBEL</span></button>
        <nav className="side-nav" aria-label="Ana gezinme">
          {navButton('home', 'home', 'Ana sayfa')}
          {user.role === 'USER' && <>{navButton('devices', 'laptop', 'Cihazlarım', devices.length)}{navButton('requests', 'list', 'Servis taleplerim', requests.length)}</>}
          {technician && <>{navButton('requests', 'clock', 'İş kuyruğu', openCount, 'OPEN')}{navButton('requests', 'list', 'Servis talepleri', requests.length, 'ALL')}</>}
          {admin && <>{navButton('admin-customers', 'users', 'Müşteriler')}{navButton('admin-technicians', 'tool', 'Teknisyenler')}
            {navButton('admin-services', 'list', 'Servisler')}{navButton('admin-stats', 'chart', 'İstatistikler')}
            {navButton('admin-devices', 'laptop', 'Cihazlar')}{navButton('admin-payments', 'card', 'Ödemeler')}{navButton('admin-audit', 'audit', 'İşlem geçmişi')}</>}
          {(admin || technician) && navButton('reviews', 'chart', admin ? 'Müşteri Memnuniyeti' : 'Müşteri Değerlendirmeleri')}
          {navButton('account', 'user', 'Hesabım')}
          {!admin && lab('lab-nav', <><Icon name="cube" /><span>Donanım Laboratuvarı</span></>)}
        </nav>
        <div className="sidebar-bottom"><button type="button" className="profile" onClick={() => navigate('account')} title="Hesabım"><div className="avatar">{user.name?.slice(0, 1)}</div><div><strong>{user.name}</strong><span>{user.username ? `@${user.username} · ` : ''}{ROLE_ACCOUNTS[user.role]}</span></div></button><button className="logout-link" aria-label="Oturumu kapat" onClick={() => guard(logout)}><Icon name="logout" /> <span>Oturumu kapat</span></button></div>
      </aside>
      <main className="main-panel" id="top">
        <header className="topbar"><div><button type="button" className="breadcrumb" onClick={() => navigate('home')} title="Ana sayfa"><BrandLogo size={20} />BARBEL</button><span className="breadcrumb-sep">/</span><strong>{page.title}</strong></div><div className="topbar-actions">
          {workshopAllowed && !selected && view !== 'home' && <button className="button workshop-start" disabled={busy || !ready} onClick={() => guard(openWorkshop)}>3D Atölye Modu</button>}
          <ThemeToggle theme={theme} onToggle={toggleTheme} /><button className="icon-button" disabled={busy} aria-busy={busy} onClick={refresh} aria-label="Yenile" title="Yenile"><Icon name="refresh" /></button></div></header>
        <div className="content" key={(selected?.id ?? view) + ':' + requestFilter}>
          {view !== 'home' && <div className="page-heading"><div><h1>{page.title}</h1><p className="muted">{page.description}</p></div></div>}
          <Feedback error={error} notice={notice} dismiss={setNotice} />
          {view === 'home' && (ready ? <HomePage user={user} devices={devices} requests={requests} onOpen={openSection}
            workshop={workshopAllowed && !busy ? openWorkshop : null}
            renderCard={(card, body) => card.key === 'lab' ? <span key="lab" className="home-card-slot">{lab('home-card', body)}</span> : null} />
            : !error && <Skeleton />)}
          {view === 'account' && <AccountSettings onUpdated={accountUpdated} onLogout={() => guard(logout)} notify={setNotice} />}
          {adminSection && <AdminPanel section={view} notify={setNotice} onSection={navigate} />}
          {view === 'reviews' && (admin || technician) && <ReviewDashboard key={reviewRevision} admin={admin} />}
          {!admin && !['home', 'account', 'reviews'].includes(view) && <>
          {!ready && !error && <Skeleton devices={view === 'devices'} />}
          {ready && <>
          {!selected && <RoleAssistant user={user} devices={devices} requests={requests} view={view} filter={requestFilter}
            workshop={workshopAllowed && !busy ? openWorkshop : null} onNavigate={navigate} onOpen={openRequest} />}
          {user.role === 'USER' && view === 'devices' && <UserDevices devices={devices} requests={requests} {...deviceProps} />}
          {view === 'requests' && !selected && <RequestList requests={requests} technician={technician} onSelect={setSelected} filter={requestFilter} onFilter={setRequestFilter} />}
          {detail}
          </>}
          </>}
        </div>
      </main>
    </div>
    {leaving && <ConfirmDialog title="Kaydedilmemiş değişiklikler var" confirmLabel="Değişiklikleri bırak" cancelLabel="Sayfada kal" tone="danger"
      onCancel={() => setLeaving(null)} onConfirm={() => { const action = leaving; setLeaving(null); forgetUnsavedChanges(); action(); }}>
      <p>Bu sayfada kaydetmediğiniz değişiklikler var. Ayrılırsanız kaybolacaklar.</p>
    </ConfirmDialog>}
    <SupportAssistant role={user.role} />
  </>;
}

const ROLE_ACCOUNTS = { USER: 'Müşteri hesabı', TECHNICIAN: 'Teknisyen hesabı', ADMIN: 'Yönetici hesabı' };

function UserDevices({ devices, requests, onAdd, onRequest, busy, pendingForm }) {
  const [deviceDirty, setDeviceDirty] = useState(false);
  const [requestDirty, setRequestDirty] = useState(false);
  useUnsavedChanges('device', deviceDirty);
  useUnsavedChanges('request', requestDirty);
  const track = setDirty => event => setDirty([...new FormData(event.currentTarget).values()].some(Boolean));
  const first = !devices.length && !requests.length;
  const startHere = () => { const field = document.getElementById('device-form-type'); field?.scrollIntoView({ block: 'center' }); field?.focus(); };
  return <div className="dashboard-grid">
    {first && <section className="panel welcome-panel" aria-labelledby="welcome-title">
      <div className="panel-heading"><div><p className="eyebrow">YENİ HESAP</p><h2 id="welcome-title">BARBEL'e hoş geldiniz!</h2>
        <p>Hesabınız boş ve yalnızca size ait. Üç adımda ilk servis talebinizi oluşturabilirsiniz.</p></div></div>
      <ol className="welcome-steps">
        <li><strong>Cihazınızı ekleyin</strong><span>Tür, marka, model ve seri numarası yeterli.</span></li>
        <li><strong>Servis talebi açın</strong><span>Arızayı kısaca anlatın; talep uygun teknisyene atanır.</span></li>
        <li><strong>Süreci takip edin</strong><span>Durum, teşhis, maliyet ve geçmiş burada görünür.</span></li>
      </ol>
      <div><button type="button" className="button primary" onClick={startHere}>İlk cihazımı ekle</button></div>
    </section>}
    <section className="panel"><div className="panel-heading"><div><h2>Cihaz kaydet</h2><p>Servis talebi açmak için önce cihazınızı ekleyin.</p></div></div>
      <Form aria-busy={busy} className="form-grid" onSubmit={onAdd} onChange={track(setDeviceDirty)} onReset={() => setDeviceDirty(false)}>
        <label>Cihaz türü<select id="device-form-type" name="deviceType" defaultValue="" required><option value="" disabled>Cihaz türü seçin</option>{DEVICE_TYPES.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
        <label>Marka<input name="brand" placeholder="Örn. Lenovo" required /></label>
        <label>Model<input name="model" placeholder="Örn. ThinkPad E14" required /></label>
        <label>Seri numarası<input name="serialNumber" placeholder="Cihazın seri numarası" required /></label>
        <button className="button primary" disabled={busy}>{pendingForm === 'device' ? 'Kaydediliyor…' : 'Cihazı kaydet'}</button>
      </Form>
    </section>
    <section className="panel request-create"><div className="panel-heading"><div><h2>Servis talebi oluştur</h2><p>Arızayı kısaca anlatın, teknisyenimize iletelim.</p></div></div>
      {devices.length === 0 ? <div className="empty-inline">Talep açmadan önce bir cihaz ekleyin.</div> : <Form aria-busy={busy} className="stack-form" onSubmit={onRequest} onChange={track(setRequestDirty)} onReset={() => setRequestDirty(false)}><label>Cihaz<select name="deviceId" required defaultValue=""><option value="" disabled>Cihazınızı seçin</option>{devices.map((d) => <option value={d.id} key={d.id}>{d.brand} {d.model} · {d.serialNumber}</option>)}</select></label><label>Arıza açıklaması<textarea name="issueDescription" rows="3" maxLength="2000" placeholder="Cihazda karşılaştığınız sorunu yazın…" required /></label><button className="button primary" disabled={busy}>{pendingForm === 'request' ? 'Gönderiliyor…' : 'Talebi gönder'}</button></Form>}
    </section>
    <section className="panel device-panel"><div className="panel-heading"><div><h2>Kayıtlı cihazlar</h2><p>{devices.length} cihaz hesabınıza bağlı</p></div><span className="count-badge">{devices.length}</span></div>
      {devices.length === 0 ? <Empty title="Henüz cihaz yok" text="İlk cihazınızı yukarıdaki formdan ekleyin." /> : <div className="device-list">{devices.map((d) => <div className="device-row" key={d.id}><DeviceIcon type={d.deviceType} /><div className="device-info"><strong>{d.brand} {d.model}</strong><span>{d.deviceType} · Seri no {d.serialNumber}</span></div><LabButton initialDevice={d} devices={[d]} requests={requests.filter(r=>r.deviceId===d.id)} statuses={STATUS_LABELS}>Donanımı İncele</LabButton><span className="device-requests">{requests.filter((r) => r.deviceId === d.id).length} talep</span></div>)}</div>}
    </section>
    <section className="panel quick-panel"><p className="eyebrow">SERVİS SÜRECİ</p><h2>Talebinizin her adımı takipte.</h2><p className="muted">Servis aşamaları güncel durum bilgisine göre görüntülenir. Onarılamadı, sürecin alternatif sonuç durumudur.</p><StatusFlow status="ATANDI" compact /><p className="alternate-outcome">Alternatif sonuç: Onarılamadı</p></section>
  </div>;
}

function latest(requests, field) {
  return requests.reduce((best, item) => !best || dateNumber(item[field]) > dateNumber(best[field]) ? item : best, null);
}

function RoleAssistant({ user, devices, requests, view, filter, workshop, onNavigate, onOpen }) {
  const technician = user.role === 'TECHNICIAN';
  const open = requests.filter((item) => OPEN_STATUSES.includes(item.status));
  const workshopAction = { key: 'workshop', label: '3D atölye', onClick: workshop, disabled: !workshop,
    title: workshop ? 'İsteğe bağlı 3D atölye görünümü' : '3D atölye masaüstü tarayıcıda açılır.' };
  const lab = (props, label, key = 'lab') => ({ key, element: <LabButton className="robot-action" statuses={STATUS_LABELS} technician={technician} {...props}>{label}</LabButton> });

  if (technician) {
    const fresh = open.filter((item) => item.status === 'ATANDI').length;
    const recent = latest(requests, 'updatedAt');
    return <BarbelRobot role="TECHNICIAN" collapsible
      message="Hoş geldiniz teknisyen. Bugünkü servis işlerinize buradan hızlıca ulaşabilirsiniz."
      detail={open.length ? `Kuyrukta ${open.length} açık iş var${fresh ? `; ${fresh} tanesi yeni atandı` : ''}.` : 'Kuyrukta açık iş yok.'}
      actions={[
        { key: 'queue', label: 'İş kuyruğu', current: filter === 'ALL', onClick: () => onNavigate('requests') },
        { key: 'open', label: `Açık talepler (${open.length})`, current: filter === 'OPEN', onClick: () => onNavigate('requests', 'OPEN') },
        lab({ devices: [], requests }, 'Donanım laboratuvarı'),
        recent ? lab({ item: recent, status: STATUS_LABELS[recent.status] }, 'Son teşhis ekranı', 'last')
          : { key: 'last', label: 'Son teşhis ekranı', disabled: true, title: 'Henüz servis talebi yok.' },
        { key: 'account', label: 'Hesabım', onClick: () => onNavigate('account') },
        workshopAction,
      ]} />;
  }

  const newest = latest(requests, 'createdAt');
  const firstName = user.name?.split(' ')[0];
  const fresh = !devices.length && !requests.length;
  return <BarbelRobot role="USER" collapsible
    message={fresh ? `Aramıza hoş geldiniz${firstName ? `, ${firstName}` : ''}! Hesabınız hazır; henüz kayıtlı cihazınız ve servis talebiniz yok.`
      : `Hoş geldiniz${firstName ? `, ${firstName}` : ''}. Cihazlarınızı ve servis taleplerinizi buradan takip edebilirsiniz.`}
    detail={open.length ? `${open.length} aktif servis talebiniz var.` : devices.length ? 'Aktif servis talebiniz yok.' : 'Başlamak için ilk cihazınızı kaydedin; sonra tek adımda servis talebi açabilirsiniz.'}
    actions={[
      { key: 'devices', label: fresh ? 'İlk cihazımı ekle' : 'Cihazlarım', current: view === 'devices', onClick: () => onNavigate('devices') },
      { key: 'requests', label: 'Servis taleplerim', current: view === 'requests', onClick: () => onNavigate('requests') },
      { key: 'last', label: 'Son talebimi aç', disabled: !newest, title: newest ? formatRequestId(newest.id) : 'Henüz servis talebiniz yok.', onClick: () => onOpen(newest) },
      lab({ devices, requests }, 'Donanım laboratuvarı'),
      { key: 'account', label: 'Hesabım', onClick: () => onNavigate('account') },
      workshopAction,
    ]} />;
}

function StationContent({ station, devices, requests, technician, onSelect, deviceProps, filter, notify }) {
  const [deviceId, setDeviceId] = useState('');
  if (station === 'admin') return <AdminStation notify={notify} />;
  if (station === 'login') return <UserDevices devices={devices} requests={requests} {...deviceProps} />;
  if (station === 'control') return <RequestOverview requests={requests} technician={technician} />;
  if (station === 'devices') {
    const device = devices.find(item => String(item.id) === deviceId);
    return <>
      <section className="panel station-devices">
        <h2>Cihazlarım</h2>
        {!devices.length && <p>Henüz cihaz yok. Servis kabul noktasında cihaz kaydedebilirsiniz.</p>}
        {devices.map(item => <button type="button" key={item.id} aria-pressed={item === device}
          onClick={() => setDeviceId(String(item.id))}>
          <DeviceIcon type={item.deviceType} />
          <span><strong>{item.brand} {item.model}</strong><small>{item.deviceType} · {item.serialNumber}</small></span>
        </button>)}
      </section>
      {device && <RequestList key={device.id} compact title={device.brand+' '+device.model+' · Servis talepleri'}
        requests={requests.filter(item => item.deviceId === device.id)} onSelect={onSelect} />}
    </>;
  }
  const payment = station === 'payment';
  const rows = payment ? requests.filter(item => item.status === 'TAMAMLANDI' && item.finalCost != null) : requests;
  return <RequestList compact={station !== 'bench'} technician={technician} requests={rows} onSelect={onSelect} filter={filter}
    title={payment ? 'Nihai tutarı belirlenmiş tamamlanan servisler' : station === 'history' ? 'Geçmişini görmek için bir talep seçin' : undefined} />;
}

/* The administrator desk in the workshop: the same administrator screens as the classic view, behind section tabs. */
function AdminStation({ notify }) {
  const [section, setSection] = useState('admin-stats');
  return <div className="admin-stack">
    <nav className="admin-tabs" aria-label="Yönetim bölümleri">
      {Object.entries(ADMIN_SECTIONS).map(([key, value]) => <button type="button" key={key} className="button"
        aria-current={section === key ? 'page' : undefined} onClick={() => setSection(key)}>{value.title}</button>)}
    </nav>
    <AdminPanel key={section} section={section} notify={notify} onSection={setSection} />
  </div>;
}
