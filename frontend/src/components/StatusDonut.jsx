import { memo } from 'react';


const segments = [
  ['Atandı', 'assigned', 'cyan'],
  ['İncelemede', 'reviewing', 'warning'],
  ['Onarımda', 'repairing', 'info'],
  ['Tamamlandı', 'completed', 'success'],
  ['Onarılamadı', 'unrepairable', 'danger'],
];

export default memo(function StatusDonut({ stats }) {
  let offset = 0;
  return <section className="panel distribution" aria-label="Durum dağılımı">
    <h2>Durum dağılımı</h2>
    {!stats.total ? <p className="muted">İlk talebinizle birlikte dağılım burada görünür.</p> : <>
      <div className="donut">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {segments.map(([, key, tone]) => {
            const size = 100 * stats[key] / stats.total;
            const start = offset;
            offset += size;
            const length = size === 100 ? size : size * .98;
            return size > 0 && <circle key={key} cx="50" cy="50" r="42" pathLength="100"
              fill="none" strokeWidth="10" stroke={'var(--color-' + tone + ')'}
              strokeDasharray={length + ' ' + (100 - length)} strokeDashoffset={-start} />;
          })}
        </svg>
        <strong>{stats.total}<small>talep</small></strong>
      </div>
      <ul>{segments.map(([name, key, tone]) =>
        <li key={key}><i style={{ background: 'var(--color-' + tone + ')' }} />{name}<b>{stats[key]}</b></li>)}</ul>
    </>}
  </section>;
});
