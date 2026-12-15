import { CustomerReview } from './Reviews.jsx';
import { useMemo, useState } from 'react';
import { DiagnosisSummary } from '../hardware/LabDialog.jsx';
import { History, PaymentPanel } from './RequestActivity.jsx';
import { Form } from './Feedback.jsx';
import StatusDonut from './StatusDonut.jsx';
import StatCard from './StatCard.jsx';
import Icon from './Icon.jsx';
import { useUnsavedChanges } from './unsaved.js';

// Service request views shared by the customer, technician and administrator screens.

export const STATUS_LABELS = {
  ATANDI: 'Atandı', İNCELEMEDE: 'İncelemede', INCELEMEDE: 'İncelemede', ONARIMDA: 'Onarımda',
  TAMAMLANDI: 'Tamamlandı', ONARILAMADI: 'Onarılamadı',
};
const STATUS_CLASSES = {
  ATANDI: 'atandi', İNCELEMEDE: 'incelemede', INCELEMEDE: 'incelemede', ONARIMDA: 'onarimda',
  TAMAMLANDI: 'tamamlandi', ONARILAMADI: 'onarilamadi',
};
export const STATUS_FILTERS = ['ATANDI', 'İNCELEMEDE', 'ONARIMDA', 'TAMAMLANDI', 'ONARILAMADI'];
export const OPEN_STATUSES = ['ATANDI', 'İNCELEMEDE', 'INCELEMEDE', 'ONARIMDA'];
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

export function DeviceIcon({ type }) {
  const value = (type || '').toLocaleLowerCase('tr-TR');
  const icon = /telefon|phone/.test(value) ? 'phone'
    : /tablet/.test(value) ? 'tablet'
    : /yazıcı|printer/.test(value) ? 'printer'
    : /monitör|monitor|masaüstü|desktop|^pc$/.test(value) ? 'desktop'
    : /dizüstü|laptop|notebook/.test(value) ? 'laptop' : 'tool';
  return <span className="device-symbol" title={type}><Icon name={icon} /></span>;
}

export function RequestOverview({ requests, technician }) {
  const stats = useMemo(() => buildRequestStats(requests), [requests]);
  return <div className="overview">
    <RequestMetrics stats={stats} technician={technician} />
    <StatusDonut stats={stats} />
  </div>;
}

/**
 * Searchable, filterable request table. {@code role} chooses the columns: technicians and administrators
 * also see the customer, administrators the technician too.
 */
export function RequestList({ requests, technician = false, admin = false, onSelect, compact = false, title, filter, onFilter, overview = !compact }) {
  const [search, setSearch] = useState('');
  // Controlled when onFilter is given; otherwise filter only sets the starting value.
  const [ownFilter, setOwnFilter] = useState(onFilter ? 'ALL' : filter ?? 'ALL');
  const statusFilter = onFilter ? filter : ownFilter;
  const setStatusFilter = onFilter ?? setOwnFilter;
  const staff = technician || admin;
  const visibleRequests = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('tr-TR');
    return requests.filter((request) => {
      const matchesStatus = statusFilter === 'ALL' || request.status === statusFilter || statusFilter === 'OPEN' && OPEN_STATUSES.includes(request.status);
      const haystack = [formatRequestId(request.id), request.customerName, request.technicianName, request.brand, request.model]
        .filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
      return matchesStatus && (!query || haystack.includes(query));
    }).sort((a, b) => technician
      ? statusPriority(a.status) - statusPriority(b.status) || dateNumber(b.createdAt) - dateNumber(a.createdAt)
      : dateNumber(b.createdAt) - dateNumber(a.createdAt));
  }, [requests, technician, search, statusFilter]);

  return <>
    {overview && <RequestOverview requests={requests} technician={technician} />}
    <section className="panel table-panel">
      <div className="panel-heading"><div><h2>{title || (technician ? 'Atanmış talepler' : admin ? 'Servis talepleri' : 'Tüm talepleriniz')}</h2><p>{requests.length ? `${visibleRequests.length} kayıt listeleniyor` : 'Yeni gelişmeler burada görünecek.'}</p></div><span className="count-badge">{requests.length}</span></div>
      <div className="table-tools"><label className="search-field"><span className="search-icon" aria-hidden="true"><Icon name="search" /></span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={staff ? 'Talep, müşteri, marka veya model ara' : 'Talep numarası, marka veya model ara'} aria-label="Servis taleplerinde ara" /></label><label className="filter-field"><span>Durum</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Duruma göre filtrele"><option value="ALL">Tüm durumlar</option><option value="OPEN">Açık talepler</option>{STATUS_FILTERS.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></label></div>
      <div className="results" key={statusFilter + ':' + search}>
      {!requests.length ? <Empty title={compact ? 'Uygun kayıt bulunmuyor' : 'Bekleyen talep yok'} text={compact ? 'Bu bölümde gösterilecek servis talebi yok.' : technician ? 'Yeni atanan servis talepleri burada listelenir.' : admin ? 'Sistemde henüz servis talebi yok.' : 'Cihazlarınızdan birini seçerek servis talebi oluşturabilirsiniz.'} />
        : !visibleRequests.length ? <Empty title="Eşleşen talep bulunamadı" text="Arama sözcüğünü veya durum filtresini değiştirip tekrar deneyin." />
          : <RequestTable requests={visibleRequests} technician={technician} admin={admin} onSelect={onSelect} />}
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

export function RequestTable({ requests, technician, admin, onSelect }) {
  return <div className="table-scroll"><table aria-label="Servis talepleri"><thead><tr><th>TALEP</th>{(technician || admin) && <th>MÜŞTERİ</th>}<th>CİHAZ</th>{admin && <th>TEKNİSYEN</th>}<th>DURUM</th><th>MALİYET</th><th aria-label="İşlem" /></tr></thead><tbody>
    {requests.map((request) => <tr key={request.id}>
      <td><strong className="request-id">{formatRequestId(request.id)}</strong><span className="table-sub">{formatDate(request.createdAt)}</span></td>
      {(technician || admin) && <td>{request.customerName}</td>}
      <td className="request-device"><DeviceIcon type={request.deviceType} /><strong>{request.brand} {request.model}</strong><span className="table-sub">{request.deviceType} · {request.serialNumber}</span></td>
      {admin && <td>{request.technicianName}</td>}
      <td><StatusBadge status={request.status} /></td><td className="price">{formatMoney(request.finalCost ?? request.estimatedCost)}</td>
      <td><button className="row-open" type="button" onClick={() => onSelect(request)}>{technician ? 'İncele' : 'Detaylar'}</button></td>
    </tr>)}
  </tbody></table></div>;
}

/**
 * One request. The assigned technician edits it; the customer pays the demo payment; the administrator
 * reads everything and may get an extra control (children), such as reassignment.
 */
export function RequestDetail({ notify, item, role, onBack, onSave, busy, pendingForm, backLabel = '← Taleplere dön', children }) {
  const technician = role === 'TECHNICIAN';
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges('work', technician && dirty);
  return <div className="detail-layout"><section className="panel detail-main">
    <button className="back-link" onClick={onBack}>{backLabel}</button>
    <div className="detail-title"><div><p className="eyebrow">{formatRequestId(item.id)}</p><h2>{item.brand} {item.model}</h2><p className="muted">{item.deviceType} · Seri no {item.serialNumber}{role === 'ADMIN' ? ` · ${item.customerName} · Teknisyen: ${item.technicianName}` : ''}</p></div><StatusBadge status={item.status} /></div>
    <StatusFlow status={item.status} />
    <div className="detail-info-grid">
      <InfoCard icon={<Icon name="alert" />} title="Arıza açıklaması" text={item.issueDescription} empty="Arıza açıklaması bulunmuyor." />
      <InfoCard icon={<Icon name="search" />} title="Arıza tespiti" text={item.diagnosis} empty="Teknisyen tarafından henüz arıza tespiti eklenmedi." />
      <InfoCard icon={<Icon name="tool" />} title="Yapılan işlem" text={item.repairNotes} empty="Henüz yapılan bir işlem kaydedilmedi." />
    </div>
    {children}
    {technician ? <Form aria-busy={busy} className="work-form" onInput={() => setDirty(true)} onSubmit={event => onSave(event, () => setDirty(false))}>
      <span className="section-label">SERVİS BİLGİLERİNİ GÜNCELLE</span>
      <label>Durum<select name="status" defaultValue={item.status}>{(NEXT_STATUSES[item.status] || [item.status]).map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></label>
      <label>Arıza tespiti<textarea name="diagnosis" rows="3" defaultValue={item.diagnosis || ''} placeholder="Tespit edilen arızayı açıklayın" /></label>
      <label>Yapılan işlem<textarea name="repairNotes" rows="3" defaultValue={item.repairNotes || ''} placeholder="Gerçekleştirilen onarım işlemini yazın" /></label>
      <div className="form-grid two"><label>Tahmini maliyet (₺)<input name="estimatedCost" type="number" min="0" step="0.01" defaultValue={item.estimatedCost ?? ''} placeholder="Belirlenmediyse boş bırakın" /></label><label>Nihai maliyet (₺)<input name="finalCost" type="number" min="0" step="0.01" defaultValue={item.finalCost ?? ''} placeholder="Onarım tamamlandığında girin" /></label></div>
      <button className="button primary" disabled={busy} aria-busy={pendingForm === 'work'}>{pendingForm === 'work' ? <><span className="button-spinner" aria-hidden="true" /> Kaydediliyor…</> : 'Güncellemeyi kaydet'}</button>
    </Form> : <CostSummary item={item} />}
    {role === 'USER' && item.status === 'TAMAMLANDI' && <CustomerReview key={item.id} id={item.id} notify={notify} />}
    <PaymentPanel key={item.updatedAt} item={item} canPay={role === 'USER'} notify={notify} money={formatMoney} number={formatRequestId(item.id)} />
    <DiagnosisSummary item={item} technician={technician} status={STATUS_LABELS[item.status]} />
    <History item={item} labels={STATUS_LABELS} />
  </section>
    {role === 'USER' && <aside className="panel detail-aside"><span className="section-label">MALİYET ÖZETİ</span><div className="summary-line"><span>Tahmini tutar</span><strong>{formatMoney(item.estimatedCost)}</strong></div><div className="summary-line summary-final"><span>Nihai servis tutarı</span><strong>{formatMoney(item.finalCost)}</strong></div><p className="cost-note">Nihai tutar, teknisyen tarafından kaydedildiğinde burada görünür.</p></aside>}
  </div>;
}

export function StatusFlow({ status, compact = false }) {
  const failed = status === 'ONARILAMADI';
  const currentIndex = FLOW_STAGES.findIndex((stage) => stage.status === status);
  const completedIndex = status === 'TAMAMLANDI' ? FLOW_STAGES.length - 1 : failed ? 0 : currentIndex;
  return <div className={`status-flow ${compact ? 'status-flow-compact' : ''} ${failed ? 'status-flow-failed' : ''}`} aria-label={`Servis durumu: ${STATUS_LABELS[status] || status}`}>
    <div className="flow-track" hidden={failed}>{!failed && FLOW_STAGES.map((stage, index) => {
      const complete = index < completedIndex || status === 'TAMAMLANDI' && index === completedIndex;
      const current = index === currentIndex && status !== 'TAMAMLANDI';
      return <div aria-current={current ? "step" : undefined} className={`flow-stage ${complete ? 'is-complete' : ''} ${current ? 'is-current' : ''}`} key={stage.status}>
        <span className="flow-node">{complete ? <Icon name="check" /> : stage.icon}</span><span className="flow-label">{stage.label}</span>
      </div>;
    })}</div>
    {failed ? <p className="flow-outcome"><StatusBadge status="ONARILAMADI" /> Bu talep alternatif sonuç olarak sonlandırıldı. Önceki aşamalar aşağıdaki işlem geçmişinde görünür.</p>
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

export function StatusBadge({ status }) { return <span className={`status-badge status-${STATUS_CLASSES[status] || ''}`}>{STATUS_LABELS[status] || status}</span>; }
export function Empty({ title, text }) { return <div className="empty-state"><span className="empty-icon" aria-hidden="true"><Icon name="list" /></span><strong>{title}</strong><p>{text}</p></div>; }
export function formatRequestId(id) { return `SR-${String(id).padStart(4, '0')}`; }
function statusPriority(status) { return ({ ATANDI: 0, 'İNCELEMEDE': 1, INCELEMEDE: 1, ONARIMDA: 2, TAMAMLANDI: 3, ONARILAMADI: 4 })[status] ?? 5; }
export function dateNumber(value) { const date = value ? new Date(value).getTime() : 0; return Number.isFinite(date) ? date : 0; }
export function formatMoney(value) { return value == null || value === '' ? 'Belirlenmedi' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(value)); }
export function formatDate(value) { return value ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(value)) : '—'; }
