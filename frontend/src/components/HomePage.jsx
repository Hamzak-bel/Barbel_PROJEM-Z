import Icon from './Icon.jsx';
import { OPEN_STATUSES } from './RequestViews.jsx';
import '../styles/home.css';

/* Light SVG mascot: waves once, blinks, and bobs; all motion is CSS and stops for prefers-reduced-motion. */
export function HomeMascot({ role }) {
  return <svg className={`home-mascot mascot-${role.toLowerCase()}`} viewBox="0 0 120 140" aria-hidden="true">
    <ellipse className="mascot-shadow" cx="60" cy="134" rx="30" ry="4" />
    <g className="mascot-body">
      <path className="mascot-antenna" d="M60 20V8" /><circle className="mascot-antenna-tip" cx="60" cy="7" r="4.5" />
      <rect className="mascot-shell" x="22" y="20" width="76" height="62" rx="26" />
      <rect className="mascot-visor" x="31" y="31" width="58" height="38" rx="18" />
      <g className="mascot-eyes"><rect x="44" y="40" width="9" height="16" rx="4.5" /><rect x="67" y="40" width="9" height="16" rx="4.5" /></g>
      <path className="mascot-smile" d="M52 62q8 6 16 0" />
      <rect className="mascot-torso" x="38" y="86" width="44" height="36" rx="14" />
      <circle className="mascot-core" cx="60" cy="102" r="6" />
      {role === 'ADMIN' && <path className="mascot-badge" d="M60 94l-7 3v5c0 4 3 7 7 8 4-1 7-4 7-8v-5z" />}
      <rect className="mascot-arm" x="24" y="90" width="12" height="26" rx="6" />
      <g className="mascot-wave"><rect className="mascot-arm" x="84" y="72" width="12" height="28" rx="6" /></g>
    </g>
  </svg>;
}

function cardsFor(role, { devices, requests }) {
  const open = requests.filter(item => OPEN_STATUSES.includes(item.status)).length;
  if (role === 'ADMIN') return [
    { key: 'admin-customers', icon: 'users', title: 'Müşteri Yönetimi', text: 'Müşteri hesaplarını arayın, düzenleyin, aktif veya pasif yapın.' },
    { key: 'admin-technicians', icon: 'tool', title: 'Teknisyen Yönetimi', text: 'Teknisyen ekleyin, iş yükünü görün, açık işleri devredin.' },
    { key: 'admin-services', icon: 'list', title: 'Servis Yönetimi', text: 'Tüm servis taleplerini filtreleyin ve aktif teknisyene atayın.' },
    { key: 'admin-stats', icon: 'chart', title: 'Sistem İstatistikleri', text: 'Hesap, cihaz, talep ve demo ödeme sayıları veritabanından.' },
    { key: 'admin-devices', icon: 'laptop', title: 'Cihazlar', text: 'Kayıtlı tüm cihazlar ve sahipleri.' },
    { key: 'admin-payments', icon: 'card', title: 'Ödemeler ve makbuzlar', text: 'Demo ödeme kayıtları; gerçek para aktarılmaz.' },
    { key: 'admin-audit', icon: 'audit', title: 'İşlem geçmişi', text: 'Yönetici işlemlerinin kaydı.' },
    { key: 'account', icon: 'user', title: 'Hesabım', text: 'Profil bilgileriniz ve şifreniz.' },
  ];
  if (role === 'TECHNICIAN') return [
    { key: 'queue', icon: 'clock', title: 'İş Kuyruğu', text: open ? `${open} açık iş sizi bekliyor.` : 'Şu anda açık işiniz yok.', badge: open },
    { key: 'requests', icon: 'list', title: 'Servis Talepleri', text: 'Size atanmış tüm talepler; tamamlanan ve onarılamayanlar dahil.', badge: requests.length },
    { key: 'lab', icon: 'cube', title: 'Donanım Lab', text: 'Dizüstü modellerinde parça bazında arıza tespiti.' },
    { key: 'account', icon: 'user', title: 'Hesabım', text: 'Profil bilgileriniz ve şifreniz.' },
  ];
  return [
    { key: 'devices', icon: 'laptop', title: 'Cihazlarım', text: devices.length ? `${devices.length} kayıtlı cihaz; yeni cihaz ekleyin veya talep açın.` : 'İlk cihazınızı ekleyerek başlayın.', badge: devices.length },
    { key: 'requests', icon: 'list', title: 'Servis Taleplerim', text: open ? `${open} aktif talebiniz var.` : 'Taleplerinizin durumu ve maliyetleri.', badge: requests.length },
    { key: 'lab', icon: 'cube', title: 'Donanım Lab', text: 'Cihazınızdaki tespit edilen arızaları 3D modelde görün.' },
    { key: 'account', icon: 'user', title: 'Hesabım', text: 'Profil bilgileriniz ve şifreniz.' },
  ];
}

const GREETINGS = {
  USER: 'Cihazlarınızı ve servis taleplerinizi buradan yönetebilirsiniz.',
  TECHNICIAN: 'Bugünkü servis işleriniz bir tık uzağınızda.',
  ADMIN: 'Sistemin tamamını buradan yönetebilirsiniz. Her işlem kayıt altına alınır.',
};

/**
 * The signed-in home page: a personal welcome, the mascot and large cards for the role's sections.
 * {@code renderCard} lets the caller turn a card into a ready-made control (the lab dialog button).
 */
export default function HomePage({ user, devices, requests, onOpen, renderCard, workshop }) {
  const firstName = user.name?.split(' ')[0];
  const cards = cardsFor(user.role, { devices, requests });
  return <div className={`home home-${user.role.toLowerCase()}`}>
    <section className="home-hero">
      <HomeMascot role={user.role} />
      <div className="home-greeting">
        <p className="home-balloon" role="status">Merhaba{firstName ? ` ${firstName}` : ''}! 👋</p>
        <h1>BARBEL'e hoş geldiniz{firstName ? `, ${firstName}` : ''}</h1>
        <p className="muted">{GREETINGS[user.role]}</p>
        {workshop && <button type="button" className="button workshop-start" onClick={workshop}>3D Atölye Modu</button>}
      </div>
    </section>
    <nav className="home-cards" aria-label="Bölümler">
      {cards.map(card => {
        const body = <>
          <span className="home-card-icon" aria-hidden="true"><Icon name={card.icon} /></span>
          <strong>{card.title}</strong><span>{card.text}</span>
          {!!card.badge && <small className="home-card-badge" aria-label={`${card.badge} kayıt`}>{card.badge}</small>}
        </>;
        return renderCard?.(card, body) ?? <button type="button" key={card.key} className="home-card" onClick={() => onOpen(card.key)}>{body}</button>;
      })}
    </nav>
  </div>;
}
