import { useState } from 'react';

const ARTWORK_PATH = '/images/technician-repair.jpeg';

export default function TechnicianArtwork() {
  const [missing, setMissing] = useState(false);

  if (missing) return null;

  return (
    <div className="technician-artwork" aria-hidden="true">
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
  );
}
