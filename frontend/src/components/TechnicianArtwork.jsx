import { useEffect, useRef, useState } from 'react';

// Transparent cut of technician-repair.jpeg: the white backdrop is removed and its cyan
// haze kept as translucent glow, so no light panel shows behind the illustration.
const ARTWORK_PATH = '/images/technician-repair-cutout.png';

export default function TechnicianArtwork() {
  const [missing, setMissing] = useState(false);

  const artwork = useRef(null);

  useEffect(() => {
    const root = artwork.current;
    if (!root) return;
    const motion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let clientX, clientY;

    function paint() {
      frame = 0;
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const normalize = ratio => Math.max(-1, Math.min(1, 2 * ratio - 1));
      root.style.setProperty('--mx', normalize((clientX - rect.left) / rect.width));
      root.style.setProperty('--my', normalize((clientY - rect.top) / rect.height));
      root.dataset.tracking = 'true';
    }

    function move(event) {
      if (!motion.matches || event.pointerType !== 'mouse') return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      delete root.dataset.tracking;
      root.style.removeProperty('--mx');
      root.style.removeProperty('--my');
    }

    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', reset);
    root.addEventListener('pointercancel', reset);
    motion.addEventListener('change', reset);
    return () => {
      reset();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', reset);
      root.removeEventListener('pointercancel', reset);
      motion.removeEventListener('change', reset);
    };
  }, [missing]);

  if (missing) return null;

  return (
    <div ref={artwork} className="technician-artwork" aria-hidden="true">
      <div className="artwork-scene">
        <div className="artwork-aura" />
        <div className="artwork-orbit artwork-orbit-one" />
        <div className="artwork-orbit artwork-orbit-two" />

        <img
          className="technician-artwork-image"
          src={ARTWORK_PATH}
          alt=""
          onError={() => setMissing(true)}
        />

        <svg className="artwork-circuit" viewBox="0 0 700 390" fill="none" focusable="false">
          <path d="M15 104h89l26 26h63m383 154h55l25-25h29M72 304h70l22-22h46m356-161h55l24 24h38" />
          <path d="M95 89v31m488 166v-32M174 328v-24m405-202v24" />
          <circle cx="193" cy="130" r="3" /><circle cx="575" cy="258" r="3" />
          <circle cx="210" cy="282" r="2" /><circle cx="586" cy="161" r="2" />
        </svg>

        <div className="artwork-hud artwork-hud-left"><span className="hud-ring"><i /></span><span className="hud-rule" /></div>
        <div className="artwork-hud artwork-hud-right"><span className="hud-corner" /><span className="hud-lines"><i /><i /><i /></span></div>
        <span className="artwork-spark artwork-spark-one" />
        <span className="artwork-spark artwork-spark-two" />
        <span className="artwork-spark artwork-spark-three" />
      </div>
      <div className="artwork-spotlight" />
    </div>
  );
}
