import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api/apiClient.js';

const STATUS_LABELS = {
  ATANDI: 'Atandı', İNCELEMEDE: 'İncelemede', ONARIMDA: 'Onarımda',
  TAMAMLANDI: 'Tamamlandı', ONARILAMADI: 'Onarılamadı',
};
const STATUS_CLASSES = {
  ATANDI: 'atandi', İNCELEMEDE: 'incelemede', ONARIMDA: 'onarimda',
  TAMAMLANDI: 'tamamlandi', ONARILAMADI: 'onarilamadi',
};
const NEXT_STATUSES = {
  ATANDI: ['İNCELEMEDE'],
  İNCELEMEDE: ['İNCELEMEDE', 'ONARIMDA', 'ONARILAMADI'],
  ONARIMDA: ['ONARIMDA', 'TAMAMLANDI', 'ONARILAMADI'],
  TAMAMLANDI: ['TAMAMLANDI'], ONARILAMADI: ['ONARILAMADI'],
};

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('requests');
  const [devices, setDevices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async (role) => {
    const [nextRequests, nextDevices] = await Promise.all([
      apiRequest('/requests'), role === 'USER' ? apiRequest('/devices') : Promise.resolve([]),
    ]);
    setRequests(nextRequests);
    setDevices(nextDevices);
    if (selected) {
      const fresh = nextRequests.find((item) => item.id === selected.id);
      if (fresh) setSelected(fresh);
    }
  }, [selected]);

  useEffect(() => {
    apiRequest('/auth/me').then((session) => {
      setUser(session);
      setView(session.role === 'USER' ? 'devices' : 'requests');
      return loadData(session.role);
    }).catch(() => {});
  }, []);

  const run = async (action, successMessage) => {
    setError(''); setNotice(''); setBusy(true);
    try { await action(); if (successMessage) setNotice(successMessage); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const login = async (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    await run(async () => {
      const account = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      setUser(account); setView(account.role === 'USER' ? 'devices' : 'requests'); await loadData(account.role);
    });
  };

  const logout = () => run(async () => {
    await apiRequest('/auth/logout', { method: 'POST' }); setUser(null); setRequests([]); setDevices([]); setSelected(null);
  });

  const addDevice = (event) => {
    event.preventDefault(); const element = event.currentTarget; const form = new FormData(element);
    run(async () => {
      await apiRequest('/devices', { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      element.reset(); await loadData('USER');
    }, 'Cihaz listenize eklendi.');
  };

  const addRequest = (event) => {
    event.preventDefault(); const element = event.currentTarget; const form = new FormData(element);
    run(async () => {
      await apiRequest('/requests', { method: 'POST', body: JSON.stringify({ deviceId: Number(form.get('deviceId')), issueDescription: form.get('issueDescription') }) });
      element.reset(); await loadData('USER');
    }, 'Servis talebiniz teknisyene iletildi.');
  };

  const saveWork = (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    run(async () => {
      const updated = await apiRequest(`/requests/${selected.id}/work`, { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      setSelected(updated); await loadData('TECHNICIAN');
    }, 'Talep bilgileri güncellendi.');
  };

  const refresh = () => user && run(() => loadData(user.role));

  if (!user) return (
    <main className="login-layout">
      <section className="login-aside"><p className="eyebrow">SERVİS MASASI</p><h1>Onarım süreci artık daha görünür.</h1><p>Cihaz kaydından teslimata kadar her adım tek ekranda.</p><div className="aside-stat"><strong>01</strong><span>Talebini oluştur</span><strong>02</strong><span>Durumu takip et</span></div></section>
      <section className="login-card"><div className="brand-mark">S</div><p className="eyebrow">HOŞ GELDİNİZ</p><h2>Hesabınıza giriş yapın</h2><p className="muted">Kullanıcı veya teknisyen hesabınızla devam edin.</p>
        <form onSubmit={login} className="stack-form"><label>E-posta<input name="email" type="email" autoComplete="username" placeholder="ornek@servis.local" required /></label><label>Parola<input name="password" type="password" autoComplete="current-password" placeholder="Parolanız" required /></label><button className="button primary" disabled={busy}>{busy ? 'Giriş yapılıyor…' : 'Giriş yap'}</button></form>
        <div className="demo-hint"><strong>Demo hesapları</strong><span>Kullanıcı: kullanici@servis.local</span><span>Teknisyen: teknisyen@servis.local</span><span>İlk giriş parolası: Kullanici123! / Teknisyen123!</span></div>
        <Feedback error={error} notice={notice} />
      </section>
    </main>
  );

  return (
    <div className="app-frame">
      <aside className="sidebar"><a className="brand" href="#top"><span className="brand-mark">S</span><span>Servis<span className="brand-light">Masası</span></span></a><div className="workspace-label">ÇALIŞMA ALANI</div>
        <nav className="side-nav">
          {user.role === 'USER' ? <>
            <button className={view === 'devices' ? 'active' : ''} onClick={() => { setView('devices'); setSelected(null); }}>⌂ <span>Cihazlarım</span><small>{devices.length}</small></button>
            <button className={view === 'requests' ? 'active' : ''} onClick={() => { setView('requests'); setSelected(null); }}>▤ <span>Servis taleplerim</span><small>{requests.length}</small></button>
          </> : <button className="active" onClick={() => { setView('requests'); setSelected(null); }}>▤ <span>Servis kuyruğu</span><small>{requests.length}</small></button>}
        </nav>
        <div className="sidebar-bottom"><div className="profile"><div className="avatar">{user.name?.slice(0, 1)}</div><div><strong>{user.name}</strong><span>{user.role === 'USER' ? 'Müşteri hesabı' : 'Teknisyen hesabı'}</span></div></div><button className="logout-link" onClick={logout}>↪ <span>Oturumu kapat</span></button></div>
      </aside>
      <main className="main-panel" id="top"><header className="topbar"><div><span className="breadcrumb">Servis Masası</span><span className="breadcrumb-sep">/</span><strong>{user.role === 'TECHNICIAN' ? 'İş kuyruğu' : view === 'devices' ? 'Cihazlarım' : selected ? 'Talep detayı' : 'Servis taleplerim'}</strong></div><button className="icon-button" onClick={refresh} aria-label="Yenile">↻</button></header>
        <div className="content"><div className="page-heading"><div><p className="eyebrow">{user.role === 'TECHNICIAN' ? 'TEKNİSYEN PANELİ' : 'MÜŞTERİ PANELİ'}</p><h1>{user.role === 'TECHNICIAN' ? 'Servis kuyruğu' : view === 'devices' ? 'Cihazlarım' : selected ? 'Talep detayı' : 'Servis taleplerim'}</h1><p className="muted">{user.role === 'TECHNICIAN' ? 'Atanmış talepleri inceleyin ve onarım sürecini güncelleyin.' : 'Cihazlarınızı kaydedin, servis sürecini adım adım takip edin.'}</p></div><div className="today-chip"><span className="live-dot" /> Sistem hazır</div></div>
          <Feedback error={error} notice={notice} />
          {user.role === 'USER' && view === 'devices' && <UserDevices devices={devices} requests={requests} onAdd={addDevice} onRequest={addRequest} busy={busy} />}
          {view === 'requests' && !selected && <RequestList requests={requests} technician={user.role === 'TECHNICIAN'} onSelect={setSelected} />}
          {selected && <RequestDetail item={selected} technician={user.role === 'TECHNICIAN'} onBack={() => setSelected(null)} onSave={saveWork} busy={busy} />}
        </div>
      </main>
    </div>
  );
}

function Feedback({ error, notice }) {
  if (!error && !notice) return null;
  return <div className={`feedback ${error ? 'error' : 'success'}`} role="status">{error || notice}</div>;
}

function UserDevices({ devices, requests, onAdd, onRequest, busy }) {
  return <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><h2>Cihaz kaydet</h2><p>Servis talebi açmak için önce cihazınızı ekleyin.</p></div><span className="panel-icon">＋</span></div>
    <form className="form-grid" onSubmit={onAdd}><label>Cihaz türü<input name="deviceType" placeholder="Dizüstü bilgisayar" required /></label><label>Marka<input name="brand" placeholder="Lenovo" required /></label><label>Model<input name="model" placeholder="ThinkPad E14" required /></label><label>Seri numarası<input name="serialNumber" placeholder="Seri no" required /></label><button className="button primary" disabled={busy}>Cihazı kaydet <span>→</span></button></form></section>
    <section className="panel request-create"><div className="panel-heading"><div><h2>Servis talebi oluştur</h2><p>Arızayı kısaca anlatın, teknisyenimize iletelim.</p></div><span className="panel-icon violet">↗</span></div>
      {devices.length === 0 ? <div className="empty-inline">Talep açmadan önce bir cihaz ekleyin.</div> : <form className="stack-form" onSubmit={onRequest}><label>Cihaz<select name="deviceId" required defaultValue=""><option value="" disabled>Cihazınızı seçin</option>{devices.map((d) => <option value={d.id} key={d.id}>{d.brand} {d.model} · {d.serialNumber}</option>)}</select></label><label>Arıza açıklaması<textarea name="issueDescription" rows="3" maxLength="2000" placeholder="Cihazda karşılaştığınız sorunu yazın…" required /></label><button className="button primary" disabled={busy}>Talebi gönder <span>→</span></button></form>}</section>
    <section className="panel device-panel"><div className="panel-heading"><div><h2>Kayıtlı cihazlar</h2><p>{devices.length} cihaz hesabınıza bağlı</p></div><span className="count-badge">{devices.length}</span></div>
      {devices.length === 0 ? <Empty title="Henüz cihaz yok" text="İlk cihazınızı yukarıdaki formdan ekleyin." /> : <div className="device-list">{devices.map((d) => <div className="device-row" key={d.id}><div className="device-symbol">▱</div><div className="device-info"><strong>{d.brand} {d.model}</strong><span>{d.deviceType} · Seri no {d.serialNumber}</span></div><span className="device-requests">{requests.filter((r) => r.deviceId === d.id).length} talep</span></div>)}</div>}</section>
    <section className="panel quick-panel"><p className="eyebrow">SERVİS DURUMU</p><h2>Her adımda<br />bilgilisiniz.</h2><p className="muted">Açtığınız talepler teknisyen kuyruğuna otomatik olarak atanır. Güncel durumu Servis taleplerim ekranından izleyebilirsiniz.</p><div className="status-steps"><span><i>1</i> Atandı</span><b>→</b><span><i>2</i> İncelemede</span><b>→</b><span><i>3</i> Onarım</span></div></section>
  </div>;
}

function RequestList({ requests, technician, onSelect }) {
  return <section className="panel table-panel"><div className="panel-heading"><div><h2>{technician ? 'Atanmış talepler' : 'Tüm talepleriniz'}</h2><p>{requests.length ? `${requests.length} kayıt listeleniyor` : 'Yeni gelişmeler burada görünecek.'}</p></div><span className="count-badge">{requests.length}</span></div>
    {!requests.length ? <Empty title="Bekleyen talep yok" text={technician ? 'Yeni atanan servis talepleri burada listelenir.' : 'Cihazlarınızdan birini seçerek servis talebi oluşturabilirsiniz.'} /> : <div className="table-scroll"><table><thead><tr><th>TALEP</th>{technician && <th>MÜŞTERİ</th>}<th>CİHAZ</th><th>DURUM</th><th>MALİYET</th><th /></tr></thead><tbody>{requests.map((r) => <tr key={r.id} onClick={() => onSelect(r)}><td><strong className="request-id">SR-{String(r.id).padStart(4, '0')}</strong><span className="table-sub">{formatDate(r.createdAt)}</span></td>{technician && <td>{r.customerName}</td>}<td><strong>{r.brand} {r.model}</strong><span className="table-sub">{r.deviceType}</span></td><td><StatusBadge status={r.status} /></td><td>{formatMoney(r.finalCost ?? r.estimatedCost)}</td><td><button className="row-open" aria-label="Detayı aç">→</button></td></tr>)}</tbody></table></div>}</section>;
}

function RequestDetail({ item, technician, onBack, onSave, busy }) {
  return <div className="detail-layout"><section className="panel detail-main"><button className="back-link" onClick={onBack}>← Taleplere dön</button><div className="detail-title"><div><p className="eyebrow">SR-{String(item.id).padStart(4, '0')}</p><h2>{item.brand} {item.model}</h2><p className="muted">{item.deviceType} · Seri no {item.serialNumber}</p></div><StatusBadge status={item.status} /></div><div className="issue-box"><span className="section-label">ARIZA AÇIKLAMASI</span><p>{item.issueDescription}</p></div>
    {technician ? <form className="work-form" onSubmit={onSave}><span className="section-label">SERVİS GÜNCELLEMESİ</span><label>Durum<select name="status" defaultValue={item.status}>{(NEXT_STATUSES[item.status] || [item.status]).map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></label><label>Arıza tespiti<textarea name="diagnosis" rows="3" defaultValue={item.diagnosis || ''} placeholder="Tespit edilen arıza…" /></label><label>Yapılan işlem<textarea name="repairNotes" rows="3" defaultValue={item.repairNotes || ''} placeholder="Yapılan onarım…" /></label><div className="form-grid two"><label>Tahmini maliyet (₺)<input name="estimatedCost" type="number" min="0" step="0.01" defaultValue={item.estimatedCost ?? ''} /></label><label>Nihai maliyet (₺)<input name="finalCost" type="number" min="0" step="0.01" defaultValue={item.finalCost ?? ''} /></label></div><button className="button primary" disabled={busy}>Güncellemeyi kaydet <span>→</span></button></form> : <div className="notes-grid"><div><span className="section-label">ARIZA TESPİTİ</span><p>{item.diagnosis || 'Henüz eklenmedi.'}</p></div><div><span className="section-label">YAPILAN İŞLEM</span><p>{item.repairNotes || 'Henüz eklenmedi.'}</p></div></div>}</section>
    <aside className="panel detail-aside"><span className="section-label">TALEP ÖZETİ</span><div className="summary-line"><span>Durum</span><StatusBadge status={item.status} /></div><div className="summary-line"><span>Oluşturulma</span><strong>{formatDate(item.createdAt)}</strong></div>{technician && <div className="summary-line"><span>Müşteri</span><strong>{item.customerName}</strong></div>}<div className="summary-line"><span>Tahmini tutar</span><strong>{formatMoney(item.estimatedCost)}</strong></div><div className="summary-line"><span>Nihai tutar</span><strong>{formatMoney(item.finalCost)}</strong></div><div className="help-card"><span>?</span><p>Bir sorunuz mu var?<br /><small>Servis sürecinizle ilgili bilgi için servis ekibinizle iletişime geçin.</small></p></div></aside></div>;
}

function StatusBadge({ status }) { return <span className={`status-badge status-${STATUS_CLASSES[status] || ''}`}>{STATUS_LABELS[status] || status}</span>; }
function Empty({ title, text }) { return <div className="empty-state"><span className="empty-icon">▤</span><strong>{title}</strong><p>{text}</p></div>; }
function formatMoney(value) { return value == null ? '—' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(value)); }
function formatDate(value) { return value ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(value)) : '—'; }
