import { stations, canOpen } from './stations.js';

export default function StationMap({ marker, user, active, interact, onHover }) {
  return <nav className="station-map" aria-label="Atölye haritası">
    <div className="map-floor">
      {stations.map((s,i) => <span key={s.id} className={active === s ? 'lit' : ''}
        style={{left:(s.x+8)*100/16+'%',top:(s.z+5.5)*100/11+'%'}}>{i+1}</span>)}
      <i ref={marker} aria-label="Robot konumu" />
    </div>
    {stations.map((s,i) => <button key={s.id} data-station={s.id} disabled={!canOpen(s,user)}
      className={active === s ? 'lit' : ''} onClick={() => interact(s.id)}
      onPointerEnter={() => onHover(s)} onPointerLeave={() => onHover(null)}>
      <b>{i+1}</b>{s.name}
      {!canOpen(s,user) && <svg viewBox="0 0 16 16" aria-label="Kilitli" role="img">
        <rect x="3" y="7" width="10" height="8" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>
      </svg>}
    </button>)}
  </nav>;
}
