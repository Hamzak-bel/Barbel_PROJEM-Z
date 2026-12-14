import { DiagnosisSummary, LabButton } from './hardware/LabDialog.jsx';
import ServiceCenter, { supportsWorkshop, useMedia } from './immersive/ServiceCenter.jsx';
import { History, PaymentPanel } from './components/RequestActivity.jsx';
import { Feedback, Form, Skeleton } from './components/Feedback.jsx';
import StatusDonut from './components/StatusDonut.jsx';
import Icon from './components/Icon.jsx';
import StatCard from './components/StatCard.jsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from './api/apiClient.js';
import ImmersiveLogin from './immersive/ImmersiveLogin.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import BarbelRobot from './components/BarbelRobot.jsx';
import SupportAssistant from './components/SupportAssistant.jsx';

const THEME_KEY = 'servis-masasi-theme';
const STATUS_LABELS = {
  ATANDI: 'Atandı', İNCELEMEDE: 'İncelemede', INCELEMEDE: 'İncelemede', ONARIMDA: 'Onarımda',
  TAMAMLANDI: 'Tamamlandı', ONARILAMADI: 'Onarılamadı',
};
const STATUS_CLASSES = {
  ATANDI: 'atandi', İNCELEMEDE: 'incelemede', INCELEMEDE: 'incelemede', ONARIMDA: 'onarimda',
  TAMAMLANDI: 'tamamlandi', ONARILAMADI: 'onarilamadi',
};
const STATUS_FILTERS = ['ATANDI', 'İNCELEMEDE', 'ONARIMDA', 'TAMAMLANDI', 'ONARILAMADI'];
const NEXT_STATUSES = {
  ATANDI: ['İNCELEMEDE'],
  İNCELEMEDE: ['İNCELEMEDE', 'ONARIMDA', 'ONARILAMADI'],
  INCELEMEDE: ['İNCELEMEDE', 'ONARIMDA', 'ONARILAMADI'],
  ONARIMDA: ['ONARIMDA', 'TAMAMLANDI', 'ONARILAMADI'],
  TAMAMLANDI: ['TAMAMLANDI'], ONARILAMADI: ['ONARILAMADI'],
};
const FLOW_STAGES = [
  { status: 'ATANDI', label: 'Atandı', icon: '01' },
  { status: 'İNCELEMEDE', label: 'İncelemede', icon: '02' },
  { status: 'ONARIMDA', label: 'Onarımda', icon: '03' },
  { status: 'TAMAMLANDI', label: 'Tamamlandı', icon: '04' },
];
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
  const [view, setView] = useState('devices');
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
    const [nextRequests, nextDevices] = await Promise.all([
      apiRequest('/requests'), role === 'USER' ? apiRequest('/devices') : Promise.resolve([]),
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
      setView(session.role === 'USER' ? 'devices' : 'requests');
      return loadData(session.role).catch(e => setError(e.message));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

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
      const account = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      setUser(account); setView(account.role === 'USER' ? 'devices' : 'requests'); await loadData(account.role);
    });
  };

  const logout = () => run(async () => {
    // Signing out inside the workshop keeps the tour open: the robot turns back into the visitor form.
    await apiRequest('/auth/logout', { method: 'POST' }); setPanel(null); setSelected(null); setReady(false); setUser(null); setRequests([]); setDevices([]); setSelected(null);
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

  const saveWork = (event) => {
    event.preventDefault();
    if (actionPending.current || !selected) return;
    const form = new FormData(event.currentTarget);
    run(async () => {
      const updated = await apiRequest(`/requests/${selected.id}/work`, { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      setSelected(updated); await loadData('TECHNICIAN');
    }, 'Talep bilgileri güncellendi.', 'work');
  };

  const refresh = () => user && run(() => loadData(user.role), 'Bilgiler yenilendi.');
  const technician = user?.role === 'TECHNICIAN';
  const openWorkshop = () => {
    if (!supportsWorkshop()) return setError('WebGL 2 kullanılamıyor. Klasik görünüm açık.');
    setError(''); setNotice(''); setWorkshop(true);
  };
  const navigate = (nextView, filter = 'ALL') => { setView(nextView); setRequestFilter(filter); setSelected(null); };
  const openRequest = (request) => { setView('requests'); setSelected(request); };
  const deviceProps = { onAdd:addDevice, onRequest:addRequest, busy, pendingForm };
  const detail = selected && <RequestDetail notify={setNotice} item={selected} technician={technician} onBack={() => setSelected(null)} onSave={saveWork} busy={busy} pendingForm={pendingForm} />;
  // The workshop is the same element for visitors and signed-in users, so signing in there keeps
  // the scene, the robot's position and the camera; only the robot's role form changes.
  let screen;
  if (workshop && !mobile) screen = <ServiceCenter user={user} requests={requests} devices={devices} statuses={STATUS_LABELS} logout={logout} exit={leaveWorkshop}
    theme={theme} toggle={toggleTheme} panel={panel} onPanel={changePanel} busy={busy} error={user ? error : ''}
    signIn={{ onSubmit: login, busy, error, notice }} onRequest={setSelected}>
    <Feedback error={error} notice={notice} dismiss={setNotice} />
    {panel && <div hidden={Boolean(selected)}>
      <StationContent key={panel.id} station={panel.id} devices={devices} requests={requests} filter={panel.filter}
        technician={technician} onSelect={setSelected} deviceProps={deviceProps} />
    </div>}
    {detail}
  </ServiceCenter>;
  else if (!user) screen = <ImmersiveLogin onSubmit={login} busy={busy} error={error} notice={notice} theme={theme} onToggleTheme={toggleTheme} onExplore={openWorkshop} />;
  if (screen) return <>{screen}<SupportAssistant role={user?.role || 'GUEST'} /></>;

  const page = selected
    ? { title: technician ? 'Servis talebini güncelle' : 'Servis talebi detayı', description: technician ? 'Arıza tespitini, yapılan işlemi ve güncel servis durumunu kaydedin.' : 'Servis sürecini, teknisyen notlarını ve maliyet bilgilerini inceleyin.' }
    : technician
      ? { title: 'Servis kuyruğu', description: 'Atanmış servis taleplerini inceleyip onarım sürecini güncelleyin.' }
      : view === 'devices'
        ? { title: 'Cihazlarım', description: 'Cihazlarınızı kaydedin ve ihtiyaç duyduğunuzda servis talebi oluşturun.' }
        : { title: 'Servis taleplerim', description: 'Açtığınız servis taleplerinin durumunu ve maliyet bilgilerini takip edin.' };

  return <>
    <div className="app-frame">
      <aside className="sidebar">
        <a className="brand" href="#top"><BrandLogo size={38} className="sidebar-logo" /><span className="brand-word">BARBEL</span></a>
        <nav className="side-nav" aria-label="Ana gezinme">
          {user.role === 'USER' ? <>
            <button aria-current={view === 'devices' ? 'page' : undefined} onClick={() => navigate('devices')}><Icon name="laptop" /> <span>Cihazlarım</span><small>{devices.length}</small></button>
            <button aria-current={view === 'requests' ? 'page' : undefined} onClick={() => navigate('requests')}><Icon name="list" /> <span>Servis taleplerim</span><small>{requests.length}</small></button>
          </> : <button aria-current="page" onClick={() => navigate('requests')}><Icon name="list" /> <span>Servis kuyruğu</span><small>{requests.length}</small></button>}
          <LabButton className="lab-nav" devices={devices} requests={requests} statuses={STATUS_LABELS} technician={technician}>
            <Icon name="tool" /><span>Donanım Laboratuvarı</span>
          </LabButton>
        </nav>
        <div className="sidebar-bottom"><div className="profile"><div className="avatar">{user.name?.slice(0, 1)}</div><div><strong>{user.name}</strong><span>{user.role === 'USER' ? 'Müşteri hesabı' : 'Teknisyen hesabı'}</span></div></div><button className="logout-link" aria-label="Oturumu kapat" onClick={logout}><Icon name="logout" /> <span>Oturumu kapat</span></button></div>
      </aside>
      <main className="main-panel" id="top">
        <header className="topbar"><div><span className="breadcrumb"><BrandLogo size={20} />BARBEL</span><span className="breadcrumb-sep">/</span><strong>{page.title}</strong></div><div className="topbar-actions">
          {!mobile && !selected && <button className="button workshop-start" disabled={busy || !ready} onClick={openWorkshop}>3D Atölye Modu</button>}
          <ThemeToggle theme={theme} onToggle={toggleTheme} /><button className="icon-button" disabled={busy} aria-busy={busy} onClick={refresh} aria-label="Yenile" title="Yenile"><Icon name="refresh" /></button></div></header>
        <div className="content" key={selected?.id ?? view}>
          <div className="page-heading"><div><h1>{page.title}</h1><p className="muted">{page.description}</p></div></div>
          <Feedback error={error} notice={notice} dismiss={setNotice} />
          {!ready && !error && <Skeleton devices={view === 'devices'} />}
          {ready && <>
          {!selected && <RoleAssistant user={user} devices={devices} requests={requests} view={view} filter={requestFilter}
            workshop={!mobile && !busy ? openWorkshop : null} onNavigate={navigate} onOpen={openRequest} />}
          {user.role === 'USER' && view === 'devices' && <UserDevices devices={devices} requests={requests} {...deviceProps} />}
          {view === 'requests' && !selected && <RequestList requests={requests} technician={technician} onSelect={setSelected} filter={requestFilter} onFilter={setRequestFilter} />}
          {detail}
          </>}
        </div>
      </main>
    </div>
    <SupportAssistant role={user.role} />
  </>;
}

function UserDevices({ devices, requests, onAdd, onRequest, busy, pendingForm }) {
  return <div className="dashboard-grid">
    <section className="panel"><div className="panel-heading"><div><h2>Cihaz kaydet</h2><p>Servis talebi açmak için önce cihazınızı ekleyin.</p></div></div>
      <Form aria-busy={busy} className="form-grid" onSubmit={onAdd}>
        <label>Cihaz türü<select name="deviceType" defaultValue="" required><option value="" disabled>Cihaz türü seçin</option>{DEVICE_TYPES.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
        <label>Marka<input name="brand" placeholder="Örn. Lenovo" required /></label>
        <label>Model<input name="model" placeholder="Örn. ThinkPad E14" required /></label>
        <label>Seri numarası<input name="serialNumber" placeholder="Cihazın seri numarası" required /></label>
        <button className="button primary" disabled={busy}>{pendingForm === 'device' ? 'Kaydediliyor…' : 'Cihazı kaydet'}</button>
      </Form>
    </section>
    <section className="panel request-create"><div className="panel-heading"><div><h2>Servis talebi oluştur</h2><p>Arızayı kısaca anlatın, teknisyenimize iletelim.</p></div></div>
      {devices.length === 0 ? <div className="empty-inline">Talep açmadan önce bir cihaz ekleyin.</div> : <Form aria-busy={busy} className="stack-form" onSubmit={onRequest}><label>Cihaz<select name="deviceId" required defaultValue=""><option value="" disabled>Cihazınızı seçin</option>{devices.map((d) => <option value={d.id} key={d.id}>{d.brand} {d.model} · {d.serialNumber}</option>)}</select></label><label>Arıza açıklaması<textarea name="issueDescription" rows="3" maxLength="2000" placeholder="Cihazda karşılaştığınız sorunu yazın…" required /></label><button className="button primary" disabled={busy}>{pendingForm === 'request' ? 'Gönderiliyor…' : 'Talebi gönder'}</button></Form>}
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
        workshopAction,
      ]} />;
  }

  const newest = latest(requests, 'createdAt');
  const firstName = user.name?.split(' ')[0];
  return <BarbelRobot role="USER" collapsible
    message={`Hoş geldiniz${firstName ? `, ${firstName}` : ''}. Cihazlarınızı ve servis taleplerinizi buradan takip edebilirsiniz.`}
    detail={open.length ? `${open.length} aktif servis talebiniz var.` : devices.length ? 'Aktif servis talebiniz yok.' : 'Başlamak için ilk cihazınızı kaydedin.'}
    actions={[
      { key: 'devices', label: 'Cihazlarım', current: view === 'devices', onClick: () => onNavigate('devices') },
      { key: 'requests', label: 'Servis taleplerim', current: view === 'requests', onClick: () => onNavigate('requests') },
      { key: 'last', label: 'Son talebimi aç', disabled: !newest, title: newest ? formatRequestId(newest.id) : 'Henüz servis talebiniz yok.', onClick: () => onOpen(newest) },
      lab({ devices, requests }, 'Donanım laboratuvarı'),
      workshopAction,
    ]} />;
}

function DeviceIcon({ type }) {
  const value = (type || '').toLocaleLowerCase('tr-TR');
  const icon = /telefon|phone/.test(value) ? 'phone'
    : /tablet/.test(value) ? 'tablet'
    : /yazıcı|printer/.test(value) ? 'printer'
    : /monitör|monitor|masaüstü|desktop|^pc$/.test(value) ? 'desktop'
    : /dizüstü|laptop|notebook/.test(value) ? 'laptop' : 'tool';
  return <span className="device-symbol" title={type}><Icon name={icon} /></span>;
}

function RequestOverview({ requests, technician }) {
  const stats = useMemo(() => buildRequestStats(requests), [requests]);
  return (
    <div className="overview">
      <RequestMetrics stats={stats} technician={technician} />
      <StatusDonut stats={stats} />
    </div>
  );
}

function StationContent({ station, devices, requests, technician, onSelect, deviceProps, filter }) {
  const [deviceId, setDeviceId] = useState('');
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

const OPEN_STATUSES = ['ATANDI', 'İNCELEMEDE', 'INCELEMEDE', 'ONARIMDA'];

function RequestList({ requests, technician = false, onSelect, compact = false, title, filter, onFilter }) {
  const [search, setSearch] = useState('');
  // Controlled when onFilter is given; otherwise filter only sets the starting value.
  const [ownFilter, setOwnFilter] = useState(onFilter ? 'ALL' : filter ?? 'ALL');
  const statusFilter = onFilter ? filter : ownFilter;
  const setStatusFilter = onFilter ?? setOwnFilter;
  const visibleRequests = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('tr-TR');
    return requests.filter((request) => {
      const matchesStatus = statusFilter === 'ALL' || request.status === statusFilter || statusFilter === 'OPEN' && OPEN_STATUSES.includes(request.status);
      const haystack = [formatRequestId(request.id), request.customerName, request.brand, request.model]
        .filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
      return matchesStatus && (!query || haystack.includes(query));
    }).sort((a, b) => technician
      ? statusPriority(a.status) - statusPriority(b.status) || dateNumber(b.createdAt) - dateNumber(a.createdAt)
      : dateNumber(b.createdAt) - dateNumber(a.createdAt));
  }, [requests, technician, search, statusFilter]);

  return <>
    {!compact && <RequestOverview requests={requests} technician={technician} />}
    <section className="panel table-panel">
      <div className="panel-heading"><div><h2>{title || (technician ? 'Atanmış talepler' : 'Tüm talepleriniz')}</h2><p>{requests.length ? `${visibleRequests.length} kayıt listeleniyor` : 'Yeni gelişmeler burada görünecek.'}</p></div><span className="count-badge">{requests.length}</span></div>
      <div className="table-tools"><label className="search-field"><span className="search-icon" aria-hidden="true"><Icon name="search" /></span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={technician ? 'Talep, müşteri, marka veya model ara' : 'Talep numarası, marka veya model ara'} aria-label="Servis taleplerinde ara" /></label><label className="filter-field"><span>Durum</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Duruma göre filtrele"><option value="ALL">Tüm durumlar</option><option value="OPEN">Açık talepler</option>{STATUS_FILTERS.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></label></div>
      <div className="results" key={statusFilter + ':' + search}>
      {!requests.length ? <Empty title={compact ? 'Uygun kayıt bulunmuyor' : 'Bekleyen talep yok'} text={compact ? 'Bu bölümde gösterilecek servis talebi yok.' : technician ? 'Yeni atanan servis talepleri burada listelenir.' : 'Cihazlarınızdan birini seçerek servis talebi oluşturabilirsiniz.'} />
        : !visibleRequests.length ? <Empty title="Eşleşen talep bulunamadı" text="Arama sözcüğünü veya durum filtresini değiştirip tekrar deneyin." />
          : <RequestTable requests={visibleRequests} technician={technician} onSelect={onSelect} />}
      </div>
    </section>
  </>;
}

function buildRequestStats(requests) {
  const finals = requests.filter((item) => item.finalCost !== null && item.finalCost !== undefined && item.finalCost !== '');
  return {
    total: requests.length,
    active: requests.filter((item) => !['TAMAMLANDI', 'ONARILAMADI'].includes(item.status)).length,
    completed: requests.filter((item) => item.status === 'TAMAMLANDI').length,
    finalCost: finals.reduce((sum, item) => sum + Number(item.finalCost), 0),
    finalCostCount: finals.length,
    assigned: requests.filter((item) => item.status === 'ATANDI').length,
    reviewing: requests.filter((item) => ['İNCELEMEDE', 'INCELEMEDE'].includes(item.status)).length,
    repairing: requests.filter((item) => item.status === 'ONARIMDA').length,
    unrepairable: requests.filter((item) => item.status === 'ONARILAMADI').length,
  };
}

function RequestMetrics({ stats, technician }) {
  const cards = technician ? [
    ['Toplam talep', stats.total, 'metric-cyan'], ['Atanan', stats.assigned, 'metric-neutral'],
    ['İncelemede', stats.reviewing, 'metric-warning'], ['Onarımda', stats.repairing, 'metric-info'],
    ['Tamamlanan', stats.completed, 'metric-success'], ['Onarılamayan', stats.unrepairable, 'metric-danger'],
  ] : [
    ['Toplam talep', stats.total, 'metric-cyan'], ['Aktif talep', stats.active, 'metric-info'],
    ['Tamamlanan', stats.completed, 'metric-success'],
    ['Kayıtlı nihai maliyet', stats.finalCostCount ? formatMoney(stats.finalCost) : 'Henüz yok', 'metric-cost'],
  ];
  return <div className={`metrics-grid ${technician ? 'metrics-technician' : ''}`}>
    {cards.map(([label, value, tone], index) =>
      <StatCard key={label} label={label} value={value} tone={tone.slice(7)} index={index} />)}
  </div>;
}

function RequestTable({ requests, technician, onSelect }) {
  return <div className="table-scroll"><table aria-label="Servis talepleri"><thead><tr><th>TALEP</th>{technician && <th>MÜŞTERİ</th>}<th>CİHAZ</th><th>DURUM</th><th>MALİYET</th><th aria-label="İşlem" /></tr></thead><tbody>
    {requests.map((request) => <tr key={request.id}>
      <td><strong className="request-id">{formatRequestId(request.id)}</strong><span className="table-sub">{formatDate(request.createdAt)}</span></td>
      {technician && <td>{request.customerName}</td>}
      <td className="request-device"><DeviceIcon type={request.deviceType} /><strong>{request.brand} {request.model}</strong><span className="table-sub">{request.deviceType} · {request.serialNumber}</span></td>
      <td><StatusBadge status={request.status} /></td><td className="price">{formatMoney(request.finalCost ?? request.estimatedCost)}</td>
      <td><button className="row-open" type="button" onClick={() => onSelect(request)}>{technician ? 'İncele' : 'Detaylar'}</button></td>
    </tr>)}
  </tbody></table></div>;
}

function RequestDetail({ notify, item, technician, onBack, onSave, busy, pendingForm }) {
  return <div className="detail-layout"><section className="panel detail-main">
    <button className="back-link" onClick={onBack}>← Taleplere dön</button>
    <div className="detail-title"><div><p className="eyebrow">{formatRequestId(item.id)}</p><h2>{item.brand} {item.model}</h2><p className="muted">{item.deviceType} · Seri no {item.serialNumber}</p></div><StatusBadge status={item.status} /></div>
    <StatusFlow status={item.status} />
    <div className="detail-info-grid">
      <InfoCard icon={<Icon name="alert" />} title="Arıza açıklaması" text={item.issueDescription} empty="Arıza açıklaması bulunmuyor." />
      <InfoCard icon={<Icon name="search" />} title="Arıza tespiti" text={item.diagnosis} empty="Teknisyen tarafından henüz arıza tespiti eklenmedi." />
      <InfoCard icon={<Icon name="tool" />} title="Yapılan işlem" text={item.repairNotes} empty="Henüz yapılan bir işlem kaydedilmedi." />
    </div>
    {technician ? <Form aria-busy={busy} className="work-form" onSubmit={onSave}>
      <span className="section-label">SERVİS BİLGİLERİNİ GÜNCELLE</span>
      <label>Durum<select name="status" defaultValue={item.status}>{(NEXT_STATUSES[item.status] || [item.status]).map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></label>
      <label>Arıza tespiti<textarea name="diagnosis" rows="3" defaultValue={item.diagnosis || ''} placeholder="Tespit edilen arızayı açıklayın" /></label>
      <label>Yapılan işlem<textarea name="repairNotes" rows="3" defaultValue={item.repairNotes || ''} placeholder="Gerçekleştirilen onarım işlemini yazın" /></label>
      <div className="form-grid two"><label>Tahmini maliyet (₺)<input name="estimatedCost" type="number" min="0" step="0.01" defaultValue={item.estimatedCost ?? ''} placeholder="Belirlenmediyse boş bırakın" /></label><label>Nihai maliyet (₺)<input name="finalCost" type="number" min="0" step="0.01" defaultValue={item.finalCost ?? ''} placeholder="Onarım tamamlandığında girin" /></label></div>
      <button className="button primary" disabled={busy}>{pendingForm === 'work' ? <><span className="button-spinner" /> Kaydediliyor…</> : 'Güncellemeyi kaydet'}</button>
    </Form> : <CostSummary item={item} />}
    <PaymentPanel key={item.updatedAt} item={item} technician={technician} notify={notify} money={formatMoney} number={formatRequestId(item.id)} />
    <DiagnosisSummary item={item} technician={technician} status={STATUS_LABELS[item.status]} />
    <History item={item} labels={STATUS_LABELS} />
  </section>
    {!technician && <aside className="panel detail-aside"><span className="section-label">MALİYET ÖZETİ</span><div className="summary-line"><span>Tahmini tutar</span><strong>{formatMoney(item.estimatedCost)}</strong></div><div className="summary-line summary-final"><span>Nihai servis tutarı</span><strong>{formatMoney(item.finalCost)}</strong></div><p className="cost-note">Nihai tutar, teknisyen tarafından kaydedildiğinde burada görünür.</p></aside>}
  </div>;
}

function StatusFlow({ status, compact = false }) {
  const failed = status === 'ONARILAMADI';
  const currentIndex = FLOW_STAGES.findIndex((stage) => stage.status === status);
  const completedIndex = status === 'TAMAMLANDI' ? FLOW_STAGES.length - 1 : failed ? 0 : currentIndex;
  return <div className={`status-flow ${compact ? 'status-flow-compact' : ''} ${failed ? 'status-flow-failed' : ''}`} aria-label={`Servis durumu: ${STATUS_LABELS[status] || status}`}>
    <div className="flow-track" hidden={failed}>{!failed && FLOW_STAGES.map((stage, index) => {
      const complete = failed ? index === 0 : index < completedIndex || status === 'TAMAMLANDI' && index === completedIndex;
      const current = !failed && index === currentIndex && status !== 'TAMAMLANDI';
      return <div aria-current={current ? "step" : undefined} className={`flow-stage ${complete ? 'is-complete' : ''} ${current ? 'is-current' : ''}`} key={stage.status}>
        <span className="flow-node">{complete ? <Icon name="check" /> : stage.icon}</span><span className="flow-label">{stage.label}</span>
      </div>;
    })}</div>
    {failed ? <p className="flow-outcome"><StatusBadge status="ONARILAMADI" /> Bu talep alternatif sonuç olarak sonlandırıldı. Önceki aşamaların işlem geçmişi tutulmuyor.</p>
      : status === 'TAMAMLANDI' ? <p className="flow-outcome flow-outcome-success">Servis talebi tamamlandı.</p>
        : <p className="flow-outcome">Mevcut aşama: <StatusBadge status={status} /></p>}
  </div>;
}

function InfoCard({ icon, title, text, empty }) {
  return <article className="detail-info-card"><span className="info-icon" aria-hidden="true">{icon}</span><div><h3>{title}</h3><p className={text ? '' : 'empty-info'}>{text || empty}</p></div></article>;
}

function CostSummary({ item }) {
  return <div className="work-cost-summary"><span className="section-label">MEVCUT MALİYETLER</span><div className="summary-line"><span>Tahmini maliyet</span><strong>{formatMoney(item.estimatedCost)}</strong></div><div className="summary-line summary-final"><span>Nihai maliyet</span><strong>{formatMoney(item.finalCost)}</strong></div></div>;
}

function StatusBadge({ status }) { return <span className={`status-badge status-${STATUS_CLASSES[status] || ''}`}>{STATUS_LABELS[status] || status}</span>; }
function Empty({ title, text }) { return <div className="empty-state"><span className="empty-icon" aria-hidden="true"><Icon name="list" /></span><strong>{title}</strong><p>{text}</p></div>; }
function formatRequestId(id) { return `SR-${String(id).padStart(4, '0')}`; }
function statusPriority(status) { return ({ ATANDI: 0, 'İNCELEMEDE': 1, INCELEMEDE: 1, ONARIMDA: 2, TAMAMLANDI: 3, ONARILAMADI: 4 })[status] ?? 5; }
function dateNumber(value) { const date = value ? new Date(value).getTime() : 0; return Number.isFinite(date) ? date : 0; }
function formatMoney(value) { return value == null || value === '' ? 'Belirlenmedi' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(value)); }
function formatDate(value) { return value ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(value)) : '—'; }
