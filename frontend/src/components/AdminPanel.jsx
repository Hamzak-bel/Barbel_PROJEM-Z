import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/apiClient.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import StatCard from './StatCard.jsx';
import Icon from './Icon.jsx';
import { DeviceIcon, Empty, formatDate, formatMoney, formatRequestId, OPEN_STATUSES, RequestDetail, RequestList,
  RequestTable, STATUS_FILTERS, STATUS_LABELS, StatusBadge } from './RequestViews.jsx';
import { checkEmail, checkFullName, checkPhone, checkUsername } from './accountRules.js';
import { useUnsavedChanges } from './unsaved.js';
import '../styles/admin.css';

/*
 * Administrator screens. Every number and row comes from /api/admin/*; the server checks the ADMIN role
 * again on each call, so hiding a control here is only convenience, never the protection itself.
 */

export const ADMIN_SECTIONS = {
  'admin-stats': { title: 'Sistem istatistikleri', description: 'Hesap, cihaz, servis ve demo ödeme sayıları; doğrudan veritabanından.' },
  'admin-customers': { title: 'Müşteri yönetimi', description: 'Müşteri hesaplarını arayın, bilgilerini düzenleyin, hesabı aktif veya pasif yapın.' },
  'admin-technicians': { title: 'Teknisyen yönetimi', description: 'Teknisyen ekleyin, iş yüklerini izleyin; açık işi olan teknisyen yalnızca devirle pasif yapılır.' },
  'admin-services': { title: 'Servis yönetimi', description: 'Tüm servis talepleri. Açık talepler yalnızca aktif bir teknisyene atanabilir.' },
  'admin-devices': { title: 'Cihazlar', description: 'Sistemdeki tüm kayıtlı cihazlar ve sahipleri.' },
  'admin-payments': { title: 'Ödemeler ve makbuzlar', description: 'Demo ödeme kayıtları. Gerçek para aktarılmaz.' },
  'admin-audit': { title: 'Yönetici işlem geçmişi', description: 'Yönetici işlemleri; şifre veya gizli bilgi kaydedilmez.' },
};

/** Loads {@code path} (nothing while it is null); {@code reload} fetches again, e.g. after a change. */
function useAdminData(path) {
  const [state, setState] = useState({ data: null, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return;
    let current = true;
    setState(previous => ({ data: previous.data, error: '' }));
    apiRequest(path).then(data => current && setState({ data, error: '' }))
      .catch(error => current && setState({ data: null, error: error.message }));
    return () => { current = false; };
  }, [path, version]);
  return { ...state, reload: useCallback(() => setVersion(value => value + 1), []) };
}

function Loading({ data, error, children }) {
  if (error) return <p role="alert" className="feedback error">{error}</p>;
  if (!data) return <div className="skeleton" role="status" aria-label="Yükleniyor"><i /></div>;
  return children(data);
}

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const timer = setTimeout(() => setDebounced(value), delay); return () => clearTimeout(timer); }, [value, delay]);
  return debounced;
}

const query = params => {
  const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return search.size ? `?${search}` : '';
};

export default function AdminPanel({ section, notify, onSection }) {
  if (section === 'admin-stats') return <AdminStats onSection={onSection} />;
  if (section === 'admin-customers') return <AccountsSection key="USER" role="USER" notify={notify} />;
  if (section === 'admin-technicians') return <AccountsSection key="TECHNICIAN" role="TECHNICIAN" notify={notify} />;
  if (section === 'admin-services') return <ServicesSection notify={notify} />;
  if (section === 'admin-devices') return <DevicesSection />;
  if (section === 'admin-payments') return <PaymentsSection />;
  return <AuditSection />;
}

/* ---------- statistics ---------- */

function AdminStats({ onSection }) {
  const stats = useAdminData('/admin/stats');
  return <Loading {...stats}>{data => {
    const open = OPEN_STATUSES.reduce((sum, status) => sum + (data.byStatus?.[status] || 0), 0);
    const cards = [
      ['Müşteri', data.customers, 'cyan', `${data.activeCustomers} aktif · ${data.customers - data.activeCustomers} pasif`],
      ['Teknisyen', data.technicians, 'info', `${data.activeTechnicians} aktif`],
      ['Cihaz', data.devices, 'neutral'],
      ['Servis talebi', data.requests, 'cyan'],
      ['Açık talep', open, 'warning'],
      ['Tamamlanan', data.byStatus?.TAMAMLANDI || 0, 'success'],
      ['Onarılamayan', data.byStatus?.ONARILAMADI || 0, 'danger'],
      ['Demo ödeme', data.payments, 'cost', formatMoney(data.paymentTotal)],
    ];
    const max = Math.max(1, ...STATUS_FILTERS.map(status => data.byStatus?.[status] || 0));
    return <div className="admin-stack">
      <div className="metrics-grid admin-metrics">
        {cards.map(([label, value, tone, note], index) => <div className="admin-metric" key={label}>
          <StatCard label={label} value={value} tone={tone} index={index} />{note && <small>{note}</small>}
        </div>)}
      </div>
      <div className="admin-columns">
        <section className="panel"><div className="panel-heading"><div><h2>Durum dağılımı</h2><p>Tüm servis talepleri</p></div></div>
          <ul className="admin-bars">{STATUS_FILTERS.map(status => {
            const count = data.byStatus?.[status] || 0;
            return <li key={status}><StatusBadge status={status} /><span className="admin-bar"><i style={{ width: `${(count / max) * 100}%` }} /></span><strong>{count}</strong></li>;
          })}</ul>
        </section>
        <section className="panel"><div className="panel-heading"><div><h2>Teknisyen iş yükü</h2><p>Açık ve toplam talepler</p></div>
          <button type="button" className="button" onClick={() => onSection('admin-technicians')}>Teknisyenler</button></div>
          {!data.workload.length ? <Empty title="Teknisyen yok" text="Henüz teknisyen hesabı oluşturulmadı." />
            : <div className="table-scroll"><table><thead><tr><th>TEKNİSYEN</th><th>DURUM</th><th>AÇIK</th><th>TOPLAM</th></tr></thead><tbody>
              {data.workload.map(row => <tr key={row.technicianId}><td>{row.name}</td><td><ActiveBadge active={row.active} /></td><td>{row.open}</td><td>{row.total}</td></tr>)}
            </tbody></table></div>}
        </section>
      </div>
    </div>;
  }}</Loading>;
}

function ActiveBadge({ active }) {
  return <span className={`active-badge ${active ? 'is-active' : 'is-passive'}`}>{active ? 'Aktif' : 'Pasif'}</span>;
}

/* ---------- customers and technicians ---------- */

function AccountsSection({ role, notify }) {
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const q = useDebounced(search.trim());
  const accounts = useAdminData('/admin/accounts' + query({ role, q, active }));
  const technician = role === 'TECHNICIAN';

  if (selected) return <AccountDetail id={selected} role={role} notify={notify}
    onBack={() => { setSelected(null); accounts.reload(); }} />;
  return <div className="admin-stack">
    {technician && (creating
      ? <TechnicianForm notify={notify} onClose={created => { setCreating(false); if (created) accounts.reload(); }} />
      : <div><button type="button" className="button primary" onClick={() => setCreating(true)}>Yeni teknisyen ekle</button></div>)}
    <section className="panel table-panel">
      <div className="panel-heading"><div><h2>{technician ? 'Teknisyenler' : 'Müşteriler'}</h2>
        <p>{accounts.data ? `${accounts.data.length} hesap listeleniyor` : 'Yükleniyor…'}</p></div></div>
      <div className="table-tools">
        <label className="search-field"><span className="search-icon" aria-hidden="true"><Icon name="search" /></span>
          <input value={search} onChange={event => setSearch(event.target.value)} maxLength={100}
            placeholder="Ad, kullanıcı adı, e-posta veya telefon ara" aria-label="Hesaplarda ara" /></label>
        <label className="filter-field"><span>Durum</span><select value={active} onChange={event => setActive(event.target.value)} aria-label="Hesap durumuna göre filtrele">
          <option value="">Tümü</option><option value="true">Aktif</option><option value="false">Pasif</option></select></label>
      </div>
      <Loading {...accounts}>{rows => !rows.length
        ? <Empty title="Hesap bulunamadı" text="Arama sözcüğünü veya filtreyi değiştirin." />
        : <div className="table-scroll"><table aria-label={technician ? 'Teknisyenler' : 'Müşteriler'}><thead><tr>
          <th>HESAP</th><th>İLETİŞİM</th>{!technician && <th>CİHAZ</th>}<th>TALEP</th><th>AÇIK</th><th>DURUM</th><th aria-label="İşlem" /></tr></thead><tbody>
          {rows.map(row => <tr key={row.id}>
            <td><strong>{row.fullName}</strong><span className="table-sub">@{row.username}</span></td>
            <td>{row.email}<span className="table-sub">{row.phone || 'Telefon yok'}</span></td>
            {!technician && <td>{row.devices}</td>}<td>{row.requests}</td><td>{row.openRequests}</td>
            <td><ActiveBadge active={row.active} /></td>
            <td><button type="button" className="row-open" onClick={() => setSelected(row.id)}>Detaylar</button></td>
          </tr>)}
        </tbody></table></div>}</Loading>
    </section>
  </div>;
}

function AccountDetail({ id, role, notify, onBack }) {
  const detail = useAdminData(`/admin/accounts/${id}`);
  const [request, setRequest] = useState(null);
  if (request) return <AdminRequest id={request} notify={notify} onBack={() => { setRequest(null); detail.reload(); }} backLabel="← Hesaba dön" />;
  return <div className="admin-stack">
    <button type="button" className="back-link" onClick={onBack}>← {role === 'TECHNICIAN' ? 'Teknisyenlere' : 'Müşterilere'} dön</button>
    <Loading {...detail}>{data => <>
      <div className="admin-columns">
        <AccountEditor account={data.account} notify={notify} onSaved={detail.reload} />
        <AccountStatus account={data.account} notify={notify} onChanged={detail.reload} />
      </div>
      {role === 'USER' && <section className="panel"><div className="panel-heading"><div><h2>Cihazlar</h2><p>{data.devices.length} kayıtlı cihaz</p></div></div>
        {!data.devices.length ? <Empty title="Cihaz yok" text="Bu müşteri henüz cihaz kaydetmedi." />
          : <div className="device-list">{data.devices.map(device => <div className="device-row" key={device.id}><DeviceIcon type={device.deviceType} />
            <div className="device-info"><strong>{device.brand} {device.model}</strong><span>{device.deviceType} · Seri no {device.serialNumber}</span></div>
            <span className="device-requests">{device.requests} talep</span></div>)}</div>}
      </section>}
      <RequestList requests={data.requests} admin compact overview={false} onSelect={item => setRequest(item.id)}
        title={role === 'TECHNICIAN' ? 'Atanmış servis talepleri' : 'Servis talepleri'} />
    </>}</Loading>
  </div>;
}

const PROFILE_FIELDS = ['fullName', 'username', 'email', 'phone'];
const readablePhone = phone => phone?.startsWith('+90') && phone.length === 13 ? `0${phone.slice(3, 6)} ${phone.slice(6, 9)} ${phone.slice(9, 11)} ${phone.slice(11)}` : phone || '';

function AccountEditor({ account, notify, onSaved }) {
  const initial = useMemo(() => ({ fullName: account.fullName, username: account.username, email: account.email, phone: readablePhone(account.phone) }), [account]);
  const [values, setValues] = useState(initial);
  const [server, setServer] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setValues(initial), [initial]);
  const changed = PROFILE_FIELDS.some(name => values[name].trim() !== initial[name]);
  useUnsavedChanges('admin-account', changed);
  const errors = Object.fromEntries(Object.entries({ fullName: checkFullName(values.fullName), username: checkUsername(values.username),
    email: checkEmail(values.email), phone: checkPhone(values.phone) }).filter(([, message]) => message));
  const change = event => { const { name, value } = event.target; setValues(current => ({ ...current, [name]: value })); setServer({}); setStatus(null); };

  async function save(event) {
    event.preventDefault();
    if (busy || !changed || Object.keys(errors).length) return;
    setBusy(true);
    try {
      await apiRequest(`/admin/accounts/${account.id}`, { method: 'PUT', body: JSON.stringify({ ...values, phone: values.phone.trim() || null }) });
      setStatus({ ok: true, text: 'Hesap bilgileri kaydedildi.' });
      notify('Hesap bilgileri güncellendi.');
      onSaved();
    } catch (error) {
      setServer(error.fields || {});
      setStatus({ ok: false, text: error.message });
    } finally { setBusy(false); }
  }
  const labels = { fullName: 'Ad soyad', username: 'Kullanıcı adı', email: 'E-posta', phone: 'Telefon (isteğe bağlı)' };
  return <section className="panel account-card">
    <form className="stack-form" noValidate onSubmit={save} aria-busy={busy}>
      <div className="panel-heading"><div><h2>Hesap bilgileri</h2><p>{account.accountLabel} · Üyelik {formatDate(account.createdAt)}. Rol ve şifre buradan değiştirilemez.</p></div></div>
      {PROFILE_FIELDS.map(name => {
        const error = server[name] || (values[name] !== initial[name] ? errors[name] : '');
        return <label key={name}>{labels[name]}<input name={name} value={values[name]} onChange={change} aria-invalid={error ? 'true' : undefined}
          type={name === 'email' ? 'email' : name === 'phone' ? 'tel' : 'text'} autoComplete="off" spellCheck={false} />
          {error && <small className="field-error" role="alert">{error}</small>}</label>;
      })}
      {status && <p className={`account-status ${status.ok ? 'ok' : 'bad'}`} role={status.ok ? 'status' : 'alert'}>{status.text}</p>}
      <div className="account-actions">
        <button className="button primary" disabled={busy || !changed} aria-busy={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Kaydediliyor…</> : 'Kaydet'}</button>
        {changed && !busy && <button type="button" className="button" onClick={() => { setValues(initial); setServer({}); setStatus(null); }}>Vazgeç</button>}
        {changed && !busy && <span className="dirty-hint" role="status">Kaydedilmemiş değişiklikleriniz var.</span>}
      </div>
    </form>
  </section>;
}

function AccountStatus({ account, notify, onChanged }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const technician = account.role === 'TECHNICIAN';
  const needsTransfer = technician && account.active && account.openRequests > 0;
  const others = useAdminData(needsTransfer && asking ? '/admin/accounts?role=TECHNICIAN&active=true' : null);
  const targets = needsTransfer && Array.isArray(others.data) ? others.data.filter(row => row.id !== account.id) : [];

  async function confirm() {
    if (needsTransfer && !transferTo) { setError('Açık işleri devretmek için bir teknisyen seçin.'); return; }
    setBusy(true); setError('');
    try {
      await apiRequest(`/admin/accounts/${account.id}/status`, { method: 'POST',
        body: JSON.stringify({ active: !account.active, transferTo: needsTransfer ? Number(transferTo) : null }) });
      notify(account.active ? 'Hesap pasif yapıldı; açık oturumları kapatıldı.' : 'Hesap yeniden aktif yapıldı.');
      setAsking(false); onChanged();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  return <section className="panel account-card">
    <div className="panel-heading"><div><h2>Hesap durumu</h2><p>Hesaplar silinmez; pasif hesap giriş yapamaz ve açık oturumları sonlandırılır.</p></div></div>
    <dl className="account-meta">
      <div><dt>Durum</dt><dd><ActiveBadge active={account.active} /></dd></div>
      <div><dt>Servis talebi</dt><dd>{account.requests} ({account.openRequests} açık)</dd></div>
    </dl>
    {needsTransfer && <p className="admin-note">Bu teknisyenin {account.openRequests} açık talebi var. Pasif yapmak için işler başka bir aktif teknisyene devredilir.</p>}
    <div className="account-actions">
      <button type="button" className={`button ${account.active ? 'danger' : 'primary'}`} onClick={() => { setError(''); setAsking(true); }}>
        {account.active ? 'Hesabı pasif yap' : 'Hesabı aktif yap'}</button>
    </div>
    {asking && <ConfirmDialog title={account.active ? `${account.fullName} pasif yapılsın mı?` : `${account.fullName} aktif yapılsın mı?`}
      confirmLabel={account.active ? 'Pasif yap' : 'Aktif yap'} tone={account.active ? 'danger' : 'primary'} busy={busy}
      onConfirm={confirm} onCancel={() => setAsking(false)}>
      <p>{account.active ? 'Hesap giriş yapamaz ve açık oturumları hemen kapanır. Kayıtları silinmez; daha sonra yeniden aktif yapılabilir.'
        : 'Hesap yeniden giriş yapabilir.'}</p>
      {needsTransfer && <label className="stack-form">Açık işlerin devredileceği teknisyen
        <select value={transferTo} onChange={event => setTransferTo(event.target.value)}>
          <option value="">{others.data ? (targets.length ? 'Teknisyen seçin' : 'Başka aktif teknisyen yok') : 'Yükleniyor…'}</option>
          {targets.map(row => <option key={row.id} value={row.id}>{row.fullName} · {row.openRequests} açık iş</option>)}
        </select></label>}
      {error && <p role="alert" className="feedback error">{error}</p>}
    </ConfirmDialog>}
  </section>;
}

const EMPTY_TECHNICIAN = { fullName: '', username: '', email: '', phone: '', password: '', passwordConfirm: '' };

function TechnicianForm({ notify, onClose }) {
  const [values, setValues] = useState(EMPTY_TECHNICIAN);
  const [server, setServer] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useUnsavedChanges('admin-technician', Object.values(values).some(Boolean));
  const change = event => { const { name, value } = event.target; setValues(current => ({ ...current, [name]: value })); setServer(({ [name]: _gone, ...rest }) => rest); };
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      await apiRequest('/admin/technicians', { method: 'POST', body: JSON.stringify({ ...values, phone: values.phone.trim() || null }) });
      notify('Teknisyen hesabı oluşturuldu.');
      setValues(EMPTY_TECHNICIAN);
      onClose(true);
    } catch (e) { setServer(e.fields || {}); setError(e.message); } finally { setBusy(false); }
  }
  const field = (name, label, props = {}) => <label>{label}<input name={name} value={values[name]} onChange={change} required={name !== 'phone'}
    aria-invalid={server[name] ? 'true' : undefined} autoComplete="off" {...props} />{server[name] && <small className="field-error" role="alert">{server[name]}</small>}</label>;
  return <section className="panel">
    <form className="stack-form" onSubmit={submit} aria-busy={busy}>
      <div className="panel-heading"><div><h2>Yeni teknisyen</h2><p>Hesap teknisyen rolüyle açılır. Şifreyi teknisyene güvenli bir yoldan iletin; şifre hiçbir kayıtta tutulmaz.</p></div></div>
      <div className="form-grid">
        {field('fullName', 'Ad soyad', { maxLength: 120 })}{field('username', 'Kullanıcı adı', { maxLength: 24, autoCapitalize: 'none' })}
        {field('email', 'E-posta', { type: 'email', maxLength: 254 })}{field('phone', 'Telefon (isteğe bağlı)', { type: 'tel', maxLength: 20 })}
        {field('password', 'Geçici şifre', { type: 'password', autoComplete: 'new-password', maxLength: 128 })}
        {field('passwordConfirm', 'Şifre tekrarı', { type: 'password', autoComplete: 'new-password', maxLength: 128 })}
      </div>
      {error && <p role="alert" className="feedback error">{error}</p>}
      <div className="account-actions">
        <button className="button primary" disabled={busy} aria-busy={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Oluşturuluyor…</> : 'Teknisyeni oluştur'}</button>
        <button type="button" className="button" disabled={busy} onClick={() => onClose(false)}>Vazgeç</button>
      </div>
    </form>
  </section>;
}

/* ---------- service requests ---------- */

function ServicesSection({ notify }) {
  const [status, setStatus] = useState('');
  const [technician, setTechnician] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const q = useDebounced(search.trim());
  const technicians = useAdminData('/admin/accounts?role=TECHNICIAN');
  const requests = useAdminData('/admin/requests' + query({ status, technician, q }));
  if (selected) return <AdminRequest id={selected} notify={notify} onBack={() => { setSelected(null); requests.reload(); }} />;
  return <section className="panel table-panel">
    <div className="panel-heading"><div><h2>Servis talepleri</h2><p>{requests.data ? `${requests.data.length} kayıt listeleniyor` : 'Yükleniyor…'}</p></div></div>
    <div className="table-tools admin-filters">
      <label className="search-field"><span className="search-icon" aria-hidden="true"><Icon name="search" /></span>
        <input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} placeholder="SR-0001, müşteri, marka, model veya seri no" aria-label="Taleplerde ara" /></label>
      <label className="filter-field"><span>Durum</span><select value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">Tüm durumlar</option>{STATUS_FILTERS.map(value => <option key={value} value={value}>{STATUS_LABELS[value]}</option>)}</select></label>
      <label className="filter-field"><span>Teknisyen</span><select value={technician} onChange={event => setTechnician(event.target.value)}>
        <option value="">Tüm teknisyenler</option>{(technicians.data || []).map(row => <option key={row.id} value={row.id}>{row.fullName}{row.active ? '' : ' (pasif)'}</option>)}</select></label>
    </div>
    <Loading {...requests}>{rows => !rows.length ? <Empty title="Eşleşen talep yok" text="Filtreleri veya arama sözcüğünü değiştirin." />
      : <RequestTable requests={rows} admin onSelect={item => setSelected(item.id)} />}</Loading>
  </section>;
}

function AdminRequest({ id, notify, onBack, backLabel = '← Taleplere dön' }) {
  const request = useAdminData(`/requests/${id}`);
  return <Loading {...request}>{item => <RequestDetail item={item} role="ADMIN" notify={notify} onBack={onBack} backLabel={backLabel}>
    <AssignControl item={item} notify={notify} onAssigned={request.reload} />
  </RequestDetail>}</Loading>;
}

function AssignControl({ item, notify, onAssigned }) {
  const technicians = useAdminData('/admin/accounts?role=TECHNICIAN&active=true');
  const [target, setTarget] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const closed = !OPEN_STATUSES.includes(item.status);
  const options = (technicians.data || []).filter(row => row.id !== item.technicianId);
  const chosen = options.find(row => String(row.id) === target);
  async function assign() {
    setBusy(true); setError('');
    try {
      await apiRequest(`/admin/requests/${item.id}/assign`, { method: 'POST', body: JSON.stringify({ technicianId: target }) });
      notify(`${formatRequestId(item.id)} ${chosen?.fullName || 'seçilen teknisyene'} atandı.`);
      setAsking(false); setTarget(''); onAssigned();
    } catch (e) { setError(e.message); setAsking(false); } finally { setBusy(false); }
  }
  return <section className="activity admin-assign">
    <h3>Teknisyen ataması</h3>
    <p>Şu anki teknisyen: <strong>{item.technicianName || '—'}</strong></p>
    {closed ? <p className="muted">Kapanmış talepler ({STATUS_LABELS[item.status]}) yeniden atanamaz.</p> : <>
      <div className="admin-assign-row">
        <label className="filter-field"><span>Yeni teknisyen</span><select value={target} onChange={event => { setTarget(event.target.value); setError(''); }}>
          <option value="">{technicians.data ? (options.length ? 'Aktif teknisyen seçin' : 'Başka aktif teknisyen yok') : 'Yükleniyor…'}</option>
          {options.map(row => <option key={row.id} value={row.id}>{row.fullName} · {row.openRequests} açık iş</option>)}</select></label>
        <button type="button" className="button primary" disabled={!target} onClick={() => setAsking(true)}>Yeniden ata</button>
      </div>
      <p className="muted">Atama işlem geçmişine ve yönetici kayıtlarına yazılır; durum değişmez.</p>
    </>}
    {error && <p role="alert" className="feedback error">{error}</p>}
    {asking && <ConfirmDialog title={`${formatRequestId(item.id)} yeniden atansın mı?`} confirmLabel="Ata" busy={busy} onConfirm={assign} onCancel={() => setAsking(false)}>
      <p>{item.technicianName} → <strong>{chosen?.fullName}</strong>. Önceki teknisyen talebi artık güncelleyemez.</p>
    </ConfirmDialog>}
  </section>;
}

/* ---------- devices, payments, audit ---------- */

function DevicesSection() {
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const devices = useAdminData('/admin/devices' + query({ q }));
  return <section className="panel table-panel">
    <div className="panel-heading"><div><h2>Kayıtlı cihazlar</h2><p>{devices.data ? `${devices.data.length} cihaz` : 'Yükleniyor…'}</p></div></div>
    <div className="table-tools"><label className="search-field"><span className="search-icon" aria-hidden="true"><Icon name="search" /></span>
      <input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} placeholder="Marka, model, seri no veya sahip ara" aria-label="Cihazlarda ara" /></label></div>
    <Loading {...devices}>{rows => !rows.length ? <Empty title="Cihaz bulunamadı" text="Arama sözcüğünü değiştirin." />
      : <div className="table-scroll"><table aria-label="Cihazlar"><thead><tr><th>CİHAZ</th><th>SAHİBİ</th><th>TALEP</th><th>KAYIT</th></tr></thead><tbody>
        {rows.map(row => <tr key={row.id}>
          <td className="request-device"><DeviceIcon type={row.deviceType} /><strong>{row.brand} {row.model}</strong><span className="table-sub">{row.deviceType} · {row.serialNumber}</span></td>
          <td>{row.ownerName}<span className="table-sub">@{row.ownerUsername}</span></td><td>{row.requests}</td><td>{formatDate(row.createdAt)}</td>
        </tr>)}
      </tbody></table></div>}</Loading>
  </section>;
}

function PaymentsSection() {
  const payments = useAdminData('/admin/payments');
  return <section className="panel table-panel">
    <div className="panel-heading"><div><h2>Demo ödemeler</h2><p>Simülasyon kayıtlarıdır; gerçek para aktarılmadı.</p></div></div>
    <Loading {...payments}>{rows => !rows.length ? <Empty title="Ödeme kaydı yok" text="Müşteriler tamamlanan talepler için demo ödeme yaptığında burada görünür." />
      : <div className="table-scroll"><table aria-label="Demo ödemeler"><thead><tr><th>TALEP</th><th>MÜŞTERİ</th><th>CİHAZ</th><th>TEKNİSYEN</th><th>TUTAR</th><th>DURUM</th><th>REFERANS</th></tr></thead><tbody>
        {rows.map(row => <tr key={row.payment.serviceRequestId}>
          <td><strong className="request-id">{formatRequestId(row.payment.serviceRequestId)}</strong><span className="table-sub">{row.payment.paidAt ? new Date(row.payment.paidAt).toLocaleString('tr-TR') : '—'}</span></td>
          <td>{row.customerName}</td><td>{row.device}</td><td>{row.technicianName}</td><td className="price">{formatMoney(row.payment.amount)}</td>
          <td>{row.payment.paymentStatus === 'PAID' ? 'Ödendi (demo)' : 'Ödenmedi'}</td><td><code>{row.payment.transactionReference || '—'}</code></td>
        </tr>)}
      </tbody></table></div>}</Loading>
  </section>;
}

function AuditSection() {
  const audit = useAdminData('/admin/audit');
  return <section className="panel table-panel">
    <div className="panel-heading"><div><h2>İşlem geçmişi</h2><p>Son 200 yönetici işlemi</p></div></div>
    <Loading {...audit}>{rows => !rows.length ? <Empty title="Henüz işlem yok" text="Yönetici işlemleri burada listelenir." />
      : <div className="table-scroll"><table aria-label="Yönetici işlem geçmişi"><thead><tr><th>ZAMAN</th><th>YÖNETİCİ</th><th>İŞLEM</th><th>HEDEF</th><th>AYRINTI</th></tr></thead><tbody>
        {rows.map(row => <tr key={row.id}>
          <td>{new Date(row.createdAt).toLocaleString('tr-TR')}</td><td>{row.adminName}</td><td>{row.actionLabel}</td>
          <td>{row.targetType === 'REQUEST' ? formatRequestId(row.targetId) : `Hesap #${row.targetId}`}</td><td>{row.details}</td>
        </tr>)}
      </tbody></table></div>}</Loading>
  </section>;
}
