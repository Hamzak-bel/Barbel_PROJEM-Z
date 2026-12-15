import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

const icons = { cyan: 'list', neutral: 'clock', warning: 'search', info: 'tool', success: 'check', danger: 'alert', cost: 'cost' };

export default function StatCard({ label, value, tone, index }) {
  const number = useRef(null);
  useEffect(() => {
    if (typeof value !== 'number' || !value || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    let frame;
    function tick(now) {
      const t = Math.min(1, (now - start) / 600);
      if (!number.current) return;   // unmounted mid-animation
      number.current.textContent = Math.round(value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <article className={'metric-card metric-' + tone} style={{ '--order': index }}>
    <span>{label}</span><i><Icon name={icons[tone]} /></i>
    <strong aria-label={String(value)}><span ref={number} aria-hidden="true">{value}</span></strong>
  </article>;
}
