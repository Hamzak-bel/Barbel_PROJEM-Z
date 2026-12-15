import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, DoubleSide, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { assembly } from './assembly.js';
import { AMBER, ANTHRACITE, GOLD, PALETTES, ROLES, adminHoloTexture, badgeTexture, chestTexture, holoTexture, shieldTexture, tabletTexture } from './robotParts.js';

const pearl = '#d8ebf2', graphite = '#142336';
const casing = assembly(box => {
  box(0,.53,0,.81,.64,.65,pearl,.21);
  box(0,.83,0,.52,.18,.5,graphite,.06);
  box(0,1.13,0,1.1,.71,.79,pearl,.26);
  box(0,1.15,.303,.97,.545,.205,'#061121',.1);
  box(0,.55,.328,.42,.2,.04,graphite,.02);
  box(.32,1.57,-.08,.045,.28,.045,graphite);
  for(const s of [-1,1]) {
    box(.35*s,.54,.17,.084,.34,.18,'#728aa4',.035);
    box(.546*s,1.12,.115,.15,.15,.12,'#81ded9',.044);
    box(.545*s,1.1,0,.11,.32,.32,'#4c657f',.045);
    box(.473*s,.59,0,.16,.32,.39,pearl,.07,0,s*.15);
  }
});

// Technician kit baked into one mesh: tool belt with pouches, hanging tools, backpack, visor frame.
const techKit = assembly(box => {
  const leather = '#6b4619', steel = '#b9c6d3', dark = '#1a1430';
  box(0,.33,.345,.84,.085,.04,leather,.015);            // belt, front
  box(0,.33,-.345,.84,.085,.04,leather,.015);           // belt, back
  box(0,.33,.37,.11,.1,.03,AMBER,.01);                  // buckle
  for (const s of [-1,1]) box(.3*s,.29,.39,.14,.13,.075,'#4a3014',.02);   // pouches
  box(-.3,.42,.39,.045,.12,.045,'#7c3aed',.012);        // screwdriver handle in the left pouch
  box(-.3,.5,.39,.012,.06,.012,steel);                  // screwdriver tip
  box(.3,.42,.39,.02,.13,.02,steel);                    // pliers jaw
  box(.33,.42,.39,.02,.13,.02,steel,0,0,-.25);
  box(.13,.22,.372,.035,.17,.02,steel,.008,0,.18);       // wrench handle hanging under the belt
  box(.11,.12,.372,.09,.05,.02,steel,.01,0,.18);         // wrench jaw
  box(-.12,.22,.372,.03,.15,.02,steel,.006,0,-.15);      // second spanner
  box(0,.56,-.44,.52,.38,.18,dark,.05);                 // backpack
  box(0,.62,-.535,.4,.05,.012,AMBER);                   // backpack light strip
  box(0,.47,-.535,.3,.09,.012,'#2b2150',.01);           // backpack pocket
  box(.2,.82,-.45,.03,.14,.03,steel);                   // backpack aerial
  box(0,1.36,.425,.98,.045,.06,'#3a2a12',.015);          // visor frame
  for (const s of [-1,1]) box(.5*s,1.27,.4,.04,.16,.06,'#3a2a12',.012);
});

// Administrator armour baked into one mesh: anthracite plates over the pearl casing, gold trims,
// shoulder guards and a crest on the head. It leaves the face screen and the chest free.
const adminKit = assembly(box => {
  const trim = '#c98a1c', dark = '#1f232a';
  box(0,1.505,-.02,1.02,.07,.7,ANTHRACITE,.03);          // head cap
  box(0,1.56,-.02,.14,.08,.5,GOLD,.02);                // crest
  box(0,1.13,-.405,1.02,.6,.04,ANTHRACITE,.02);         // head back plate
  for (const s of [-1,1]) {
    box(.565*s,1.36,-.02,.06,.1,.74,trim,.02);          // head side trim
    box(.6*s,.86,.06,.22,.08,.34,GOLD,.03);              // shoulder guard top
    box(.62*s,.8,.06,.2,.12,.3,ANTHRACITE,.04);          // shoulder guard
    box(.43*s,.55,.0,.06,.34,.46,ANTHRACITE,.02);        // torso side plates
  }
  box(0,.55,-.345,.7,.5,.05,ANTHRACITE,.03);            // torso back plate
  box(0,.79,.34,.6,.045,.05,GOLD,.015);                 // collar trim
  box(0,.31,.34,.62,.06,.05,trim,.015);                 // waist trim
  box(0,.55,-.38,.26,.3,.04,dark,.02);                  // back console
  box(0,.62,-.402,.18,.03,.01,GOLD);                    // console light strip
});

const forward = new Vector3(0,1,0);
function along(from, to) {
  const dir = new Vector3(...to).sub(new Vector3(...from));
  return { position: new Vector3(...from).add(dir.clone().multiplyScalar(.5)).toArray(), length: dir.length(),
    quaternion: new Quaternion().setFromUnitVectors(forward, dir.normalize()).toArray() };
}
const micBoom = along([-.63,1.03,.08],[-.4,.86,.44]);

const ease = t => t*t*(3-2*t);
const pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2*Math.pow(t-1,3) + 1.2*Math.pow(t-1,2);   // ease-out with a small overshoot
const MORPH_SECONDS = 1.35;

function Glow({ color, opacity = 1, ...props }) {
  return <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} toneMapped={false} {...props} />;
}

export default function ServiceRobot({ robot, reduced, role = 'GUEST', near, summary, onHover, onSelect }) {
  const base = useRef(), body = useRef(), eyes = useRef(), wheels = useRef();
  const arms = useRef([]), mech = useRef(), mechUpper = useRef(), mechLower = useRef();
  const beam = useRef(), holo = useRef(), scan = useRef(), shell = useRef(), sweep = useRef(), hud = useRef();
  const kits = { GUEST: useRef(), USER: useRef(), TECHNICIAN: useRef(), ADMIN: useRef() };
  const adminHolo = useRef(), adminRing = useRef();
  const chest = useRef();
  const state = useRef({ role, previous: role, morph: 1, levels: { GUEST: 0, USER: 0, TECHNICIAN: 0, ADMIN: 0, [role]: 1 }, holo: 0, chestRole: role });

  // Materials whose colour follows the role (and blends during the transformation).
  const mats = useMemo(() => ({
    eye: new MeshBasicMaterial({ color: PALETTES[role].eye, toneMapped: false }),
    accent: new MeshBasicMaterial({ color: PALETTES[role].accent, toneMapped: false }),
    tip: new MeshBasicMaterial({ color: PALETTES[role].tip, toneMapped: false }),
    ring: new MeshBasicMaterial({ color: PALETTES[role].ring, toneMapped: false }),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const from = useRef(Object.fromEntries(Object.keys(mats).map(k => [k, new Color(PALETTES[role][k])])));
  const chests = useMemo(() => Object.fromEntries(ROLES.map(r => [r, chestTexture(r)])), []);
  const tablet = useMemo(() => tabletTexture(summary || {}), [summary?.devices, summary?.active, summary?.last?.id, summary?.last?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const holoMap = useMemo(holoTexture, []);
  const badge = useMemo(badgeTexture, []);
  const shieldMap = useMemo(shieldTexture, []);
  const adminHoloMap = useMemo(adminHoloTexture, []);
  useEffect(() => () => tablet.dispose(), [tablet]);
  useEffect(() => () => { Object.values(chests).forEach(t => t.dispose()); holoMap.dispose(); badge.dispose(); shieldMap.dispose(); adminHoloMap.dispose(); Object.values(mats).forEach(m => m.dispose()); }, [chests, holoMap, badge, shieldMap, adminHoloMap, mats]);

  useEffect(() => {
    const s = state.current;
    if (s.role === role) return;
    for (const key of Object.keys(mats)) from.current[key].copy(mats[key].color);
    s.previous = s.role; s.role = role; s.morph = reduced ? 1 : 0; s.start = null;
  }, [role, reduced, mats]);

  useFrame(({ clock, camera }, delta) => {
    const r = robot.current, s = state.current, t = clock.elapsedTime, dt = Math.min(delta, .05);
    base.current.position.set(r.x,0,r.z);
    base.current.rotation.y = r.angle;
    const speed = Math.hypot(r.vx,r.vz);
    // The customer and the administrator forms move calmly; the technician sways while working.
    const calm = s.role === 'USER' || s.role === 'ADMIN';

    // Transformation progress: colours blend, the old kit folds away, the new kit pops out, the chest screen flips at half way.
    // Timed on the clock (not per frame) so slow frames do not stretch the transformation.
    if (s.morph < 1) { s.start ??= t; s.morph = Math.min(1, (t - s.start)/MORPH_SECONDS); }
    const m = s.morph, blend = ease(m);
    const palette = PALETTES[s.role];
    for (const key of Object.keys(mats)) mats[key].color.copy(from.current[key]).lerp(new Color(palette[key]), blend);
    for (const name of ROLES) {
      const target = name === s.role ? (m < .38 ? 0 : pop((m-.38)/.62)) : name === s.previous && m < 1 ? 1-ease(Math.min(1,m/.38)) : 0;
      s.levels[name] = target;
      const kit = kits[name].current;
      kit.visible = target > .002;
      kit.scale.setScalar(Math.max(.002, target));
    }
    const chestRole = m < .5 ? s.previous : s.role;
    if (s.chestRole !== chestRole) { s.chestRole = chestRole; chest.current.map = chests[chestRole]; chest.current.needsUpdate = true; }
    const morphing = m < 1;
    shell.current.visible = sweep.current.visible = morphing;
    if (morphing) {
      const glow = Math.sin(Math.PI*m);
      shell.current.material.opacity = .42*glow;
      shell.current.material.color.set(palette.accent);
      shell.current.scale.set(1+.12*glow, .2+.8*ease(Math.min(1,m*1.6)), 1+.12*glow);
      sweep.current.position.y = .1 + 1.85*ease(m);
      sweep.current.material.opacity = .85*glow;
      sweep.current.material.color.set(palette.accent);
    }

    // Body motion: the customer form is calmer, the technician sways a little more while working.
    body.current.position.y = reduced ? 0 : Math.sin(t*(calm ? 1.7 : 2.8))*(calm ? .016 : .027) + (morphing ? .06*Math.sin(Math.PI*m) : 0);
    body.current.rotation.x = reduced ? 0 : .034*speed;
    body.current.rotation.y = reduced || s.role !== 'TECHNICIAN' ? 0 : .12*Math.sin(t*.45)*Math.max(0, Math.sin(t*.9));
    eyes.current.position.x = reduced ? 0 : .032*Math.sin((calm ? 1.1 : 1.8)*t);
    eyes.current.scale.y = reduced ? 1 : 1-.92*Math.pow(Math.max(0,Math.cos((calm ? 1.1 : 1.6)*t)),140);
    for(const wheel of wheels.current.children) wheel.rotation.x = r.roll;

    // Arms: the visitor waves now and then, the customer holds the tablet, the technician aims the scanner.
    const [left, right] = arms.current;
    const cycle = t % 7, waving = s.role === 'GUEST' && !reduced && cycle < 2.2 && speed < .3;
    const pose = s.role === 'USER' ? [-1.22, .1] : s.role === 'TECHNICIAN' ? [-.62, .18] : s.role === 'ADMIN' ? [-.95, -.05] : waving ? [-.35, 2.25 + .32*Math.sin(t*9)] : [0, .12];
    const k = reduced ? 1 : 1-Math.exp(-8*dt);
    right.rotation.x += (pose[0]-right.rotation.x)*k;
    right.rotation.z += (pose[1]-right.rotation.z)*k;
    left.rotation.x += ((s.role === 'USER' ? -.35 : 0)-left.rotation.x)*k;
    left.rotation.z += (-.12-left.rotation.z)*k;

    // Administrator idle: the small system panel floats beside the raised hand, the gold ring turns slowly.
    if (s.levels.ADMIN > 0) {
      adminRing.current.rotation.z = reduced ? 0 : -t*.18;
      adminHolo.current.position.y = 1.55 + (reduced ? 0 : .03*Math.sin(t*1.2));
      adminHolo.current.lookAt(camera.position);
      adminHolo.current.children[0].material.opacity = .86*s.levels.ADMIN;
    }

    // Technician idle: the shoulder arm checks the tool belt, the scanner pulses, the HUD ring turns.
    if (s.levels.TECHNICIAN > 0) {
      const check = reduced ? 0 : Math.sin(t*.8);
      mech.current.rotation.y = reduced ? .4 : .5 + .7*check;
      mechUpper.current.rotation.z = reduced ? .5 : .45 + .25*Math.sin(t*1.3);
      mechLower.current.rotation.z = reduced ? -1 : -1.05 + .35*Math.sin(t*1.3+1);
      hud.current.rotation.z = reduced ? 0 : t*.5;
      const atBench = near?.current?.id === 'bench';
      s.holo += ((atBench ? 1 : 0)-s.holo)*(reduced ? 1 : 1-Math.exp(-6*dt));
      holo.current.visible = scan.current.visible = s.holo > .02;
      holo.current.scale.setScalar(Math.max(.01, s.holo));
      if (holo.current.visible) {
        holo.current.lookAt(camera.position);
        holo.current.children[0].material.opacity = .82*s.holo*(reduced ? 1 : .9+.1*Math.sin(t*20));
        scan.current.position.y = .35 + (reduced ? .5 : .5+.45*Math.sin(t*2.4));
      }
      const pulse = atBench ? 1 : reduced ? 0 : Math.max(0, Math.sin(t*1.25)) ** 6;
      beam.current.visible = pulse > .05;
      beam.current.material.opacity = .32*pulse;
    }
  });

  const hover = event => { event.stopPropagation(); onHover?.(event); };
  return <group ref={base}>
    <mesh position={[0,.018,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[.67,32]} /><meshBasicMaterial color="#020816" transparent opacity={.64} />
    </mesh>
    <mesh position={[0,.95,0]} onPointerOver={hover} onClick={e => { e.stopPropagation(); onSelect?.(); }}>
      <boxGeometry args={[1.25,1.95,1.15]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
    <group ref={body}>
      <mesh geometry={casing}><meshStandardMaterial vertexColors roughness={.38} metalness={.19} /></mesh>
      <group position={[0,1.16,0]} ref={eyes}>
        {[-1,1].map(s => <mesh key={s} position={[s*.199,0,.411]} scale={[1,1.94,.45]} material={mats.eye}><sphereGeometry args={[.066,16,12]} /></mesh>)}
      </group>
      <mesh position={[.32,1.72,-.08]} material={mats.tip}><sphereGeometry args={[.078,14,10]} /></mesh>
      {[-1,1].map(s => <mesh key={s} position={[.622*s,1.12,.115]} rotation={[0,0,Math.PI/2]} material={mats.accent}><cylinderGeometry args={[.05,.05,.012,16]} /></mesh>)}
      <mesh position={[0,.55,.349]}><planeGeometry args={[.44,.26]} /><meshBasicMaterial ref={chest} map={chests[role]} toneMapped={false} /></mesh>
      {[-1,1].map((s,i) => <group key={s} ref={el => { arms.current[i] = el; }} position={[.6*s,.74,.08]}>
        <mesh position={[0,.02,0]}><sphereGeometry args={[.07,14,10]} /><meshStandardMaterial color="#4c657f" roughness={.5} /></mesh>
        <mesh position={[0,-.18,0]}><boxGeometry args={[.1,.34,.1]} /><meshStandardMaterial color={pearl} roughness={.4} /></mesh>
        <mesh position={[0,-.39,0]} material={mats.accent}><sphereGeometry args={[.065,14,10]} /></mesh>
        {s > 0 && <TechScanner beam={beam} state={state} />}
      </group>)}

      {/* Visitor form: BARBEL emblem ring on the head and a cyan floor ring. */}
      <group ref={kits.GUEST}>
        <mesh position={[0,1.5,.12]} rotation={[-Math.PI/2,0,0]} material={mats.accent}><torusGeometry args={[.2,.012,8,40]} /></mesh>
        <mesh position={[0,.025,0]} rotation={[-Math.PI/2,0,0]} material={mats.ring}><ringGeometry args={[.72,.75,48]} /></mesh>
      </group>

      {/* Customer form: headset with microphone, support badge, digital tablet, soft mint ring. */}
      <group ref={kits.USER}>
        <mesh position={[0,1.12,-.22]}><torusGeometry args={[.63,.026,8,40,Math.PI]} /><meshStandardMaterial color="#1d3b35" roughness={.5} /></mesh>
        {[-1,1].map(s => <mesh key={s} position={[.63*s,1.12,-.04]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.13,.13,.07,20]} /><meshStandardMaterial color="#1d3b35" roughness={.5} /></mesh>)}
        <mesh position={micBoom.position} quaternion={micBoom.quaternion}><cylinderGeometry args={[.014,.014,micBoom.length,8]} /><meshStandardMaterial color="#1d3b35" /></mesh>
        <mesh position={[-.4,.86,.44]} material={mats.accent}><sphereGeometry args={[.035,12,8]} /></mesh>
        <mesh position={[-.3,.74,.336]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.075,.075,.018,24]} /><meshStandardMaterial color="#1d3b35" /></mesh>
        <mesh position={[-.3,.74,.347]}><circleGeometry args={[.068,28]} /><meshBasicMaterial map={badge} toneMapped={false} /></mesh>
        <group position={[.53,.7,.47]} rotation={[-.6,-.55,0]}>
          <mesh><boxGeometry args={[.42,.3,.024]} /><meshStandardMaterial color="#0f2a25" roughness={.4} metalness={.3} /></mesh>
          <mesh position={[0,0,.013]}><planeGeometry args={[.38,.26]} /><meshBasicMaterial map={tablet} toneMapped={false} /></mesh>
        </group>
        <mesh position={[0,.025,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.7,.76,48]} /><meshBasicMaterial color={PALETTES.USER.ring} transparent opacity={.55} toneMapped={false} /></mesh>
      </group>

      {/* Administrator form: anthracite armour with gold trims, shield badge, BARBEL crest, a small
          holographic system panel beside the raised hand and a slowly turning gold ring. */}
      <group ref={kits.ADMIN}>
        <mesh geometry={adminKit}><meshStandardMaterial vertexColors roughness={.42} metalness={.55} /></mesh>
        <mesh position={[.3,.72,.372]}><circleGeometry args={[.09,24]} /><meshBasicMaterial map={shieldMap} transparent toneMapped={false} /></mesh>
        <mesh position={[0,1.6,-.02]} material={mats.tip}><sphereGeometry args={[.045,12,8]} /></mesh>
        <group ref={adminHolo} position={[.95,1.55,.35]}>
          <mesh><planeGeometry args={[.62,.39]} /><meshBasicMaterial map={adminHoloMap} transparent opacity={.86} side={DoubleSide} toneMapped={false} depthWrite={false} /></mesh>
        </group>
        <group ref={adminRing} position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}>
          <mesh><ringGeometry args={[.72,.75,56]} /><Glow color={GOLD} /></mesh>
          {[0,1,2,3].map(i => <mesh key={i}><ringGeometry args={[.79,.83,12,1,i*Math.PI/2,.9]} /><Glow color={GOLD} opacity={.7} /></mesh>)}
        </group>
      </group>

      {/* Technician form: belt with tools, backpack, visor, headlamp, shoulder arm, HUD ring and bench hologram. */}
      <group ref={kits.TECHNICIAN}>
        <mesh geometry={techKit}><meshStandardMaterial vertexColors roughness={.55} metalness={.25} /></mesh>
        <mesh position={[0,1.22,.432]}><boxGeometry args={[.9,.22,.012]} /><Glow color="#b79bff" opacity={.34} /></mesh>
        <mesh position={[0,1.425,.4]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.045,.045,.05,16]} /><Glow color={AMBER} /></mesh>
        <mesh position={[0,.66,-.532]}><boxGeometry args={[.06,.06,.01]} /><Glow color="#b79bff" /></mesh>
        <group ref={mech} position={[-.42,1.49,-.18]}>
          <mesh><cylinderGeometry args={[.08,.09,.06,16]} /><meshStandardMaterial color="#2b2150" metalness={.5} roughness={.4} /></mesh>
          <group ref={mechUpper} position={[0,.04,0]}>
            <mesh position={[0,.15,0]}><boxGeometry args={[.06,.3,.06]} /><meshStandardMaterial color="#d6d0ea" metalness={.3} roughness={.35} /></mesh>
            <mesh position={[0,.3,0]}><sphereGeometry args={[.045,12,8]} /><Glow color={AMBER} /></mesh>
            <group ref={mechLower} position={[0,.3,0]}>
              <mesh position={[0,.12,0]}><boxGeometry args={[.05,.24,.05]} /><meshStandardMaterial color="#d6d0ea" metalness={.3} roughness={.35} /></mesh>
              {[-1,1].map(s => <mesh key={s} position={[.025*s,.27,0]} rotation={[0,0,-.3*s]}><boxGeometry args={[.018,.08,.03]} /><meshStandardMaterial color="#2b2150" /></mesh>)}
            </group>
          </group>
        </group>
        <group ref={hud} position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}>
          <mesh material={mats.accent}><ringGeometry args={[.74,.765,56]} /></mesh>
          {[0,1,2,3,4,5].map(i => <mesh key={i}><ringGeometry args={[.8,.84,10,1,i*Math.PI/3,.42]} /><Glow color={AMBER} /></mesh>)}
        </group>
        <group ref={holo} position={[0,2.25,.1]}>
          <mesh><planeGeometry args={[1.05,.62]} /><meshBasicMaterial map={holoMap} transparent opacity={.8} side={DoubleSide} toneMapped={false} depthWrite={false} /></mesh>
        </group>
        <mesh ref={scan} position={[0,.8,.85]}><boxGeometry args={[1.1,.012,.55]} /><Glow color="#c4a8ff" opacity={.5} depthWrite={false} /></mesh>
      </group>
    </group>

    {/* Holographic shell and rising ring of the role transformation. */}
    <mesh ref={shell} position={[0,1,0]} visible={false}><cylinderGeometry args={[.78,.78,2,40,1,true]} /><meshBasicMaterial transparent opacity={0} side={DoubleSide} depthWrite={false} toneMapped={false} /></mesh>
    <mesh ref={sweep} rotation={[Math.PI/2,0,0]} visible={false}><torusGeometry args={[.8,.025,8,48]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} toneMapped={false} /></mesh>

    <group ref={wheels}>
      {[-1,1].map(s => <group key={s} position={[s*.428,.235,0]}>
        <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.235,.235,.18,24]} /><meshStandardMaterial color="#0b1422" roughness={.96} /></mesh>
        <mesh position={[s*.095,0,0]} rotation={[0,Math.PI/2,0]} material={mats.ring}><ringGeometry args={[.092,.15,22]} /></mesh>
        <mesh position={[s*.1,.06,0]}><boxGeometry args={[.02,.116,.04]} /><meshBasicMaterial color="white" /></mesh>
      </group>)}
    </group>
  </group>;
}

/* Diagnostic scanner on the right forearm, with its scan beam. Shown only in the technician form. */
function TechScanner({ beam, state }) {
  return <TechOnly state={state}>
    <mesh position={[0,-.24,.075]}><boxGeometry args={[.13,.15,.05]} /><meshStandardMaterial color="#2b2150" metalness={.4} roughness={.4} /></mesh>
    <mesh position={[0,-.24,.101]}><planeGeometry args={[.1,.11]} /><Glow color="#b79bff" /></mesh>
    <mesh position={[0,-.33,.075]}><cylinderGeometry args={[.025,.025,.03,12]} /><Glow color={AMBER} /></mesh>
    <mesh ref={beam} position={[0,-.8,.075]} rotation={[Math.PI,0,0]} visible={false}><coneGeometry args={[.26,.9,24,1,true]} /><Glow color="#b79bff" opacity={.3} side={DoubleSide} depthWrite={false} /></mesh>
  </TechOnly>;
}

// The scanner lives on the arm (so it follows the arm pose) but scales with the technician kit.
function TechOnly({ state, children }) {
  const group = useRef();
  useFrame(() => {
    const level = state.current.levels.TECHNICIAN;
    group.current.visible = level > .002;
    group.current.scale.setScalar(Math.max(.002, level));
  });
  return <group ref={group}>{children}</group>;
}
