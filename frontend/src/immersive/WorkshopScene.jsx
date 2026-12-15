import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import WorkshopEnvironment from './WorkshopEnvironment.jsx';
import ServiceRobot from './ServiceRobot.jsx';
import { stations, canOpen } from './stations.js';
import { advance, nearby } from './movement.js';
import { ANTHRACITE, GOLD, shieldTexture } from './robotParts.js';

const directions = new Set(['KeyA','KeyS','KeyD','KeyW','ArrowLeft','ArrowRight','ArrowDown','ArrowUp']);
const ENTER = new Set(['Enter','NumpadEnter']);
// Enter belongs to the focused control when one is focused (form fields, buttons, links, open dialogs).
const OWN_ENTER = 'input, textarea, select, button, a[href], summary, [contenteditable="true"], [role="dialog"], dialog';
const head = new Vector3();

/* Administrator desk on top of the former tool cabinet: an anthracite monitor with a gold shield.
   Dimmed while the desk is locked for the signed-in role. */
function AdminDesk({ open }) {
  const shield = useMemo(shieldTexture, []);
  useEffect(() => () => shield.dispose(), [shield]);
  return <group position={[0,1.23,-.1]}>
    <mesh position={[0,.04,.1]}><boxGeometry args={[.5,.06,.3]} /><meshStandardMaterial color={ANTHRACITE} metalness={.5} roughness={.4} /></mesh>
    <mesh position={[0,.26,.12]}><boxGeometry args={[.08,.4,.08]} /><meshStandardMaterial color={ANTHRACITE} metalness={.5} roughness={.4} /></mesh>
    <mesh position={[0,.62,.12]}><boxGeometry args={[1.3,.72,.07]} /><meshStandardMaterial color={ANTHRACITE} metalness={.45} roughness={.35} /></mesh>
    <mesh position={[0,.62,.16]}><planeGeometry args={[1.2,.62]} /><meshBasicMaterial color={open ? '#2a2112' : '#15181d'} toneMapped={false} /></mesh>
    <mesh position={[0,.66,.165]}><planeGeometry args={[.36,.36]} /><meshBasicMaterial map={shield} transparent opacity={open ? 1 : .35} toneMapped={false} /></mesh>
    <mesh position={[0,.32,.162]}><planeGeometry args={[1.1,.025]} /><meshBasicMaterial color={GOLD} transparent opacity={open ? .9 : .3} toneMapped={false} /></mesh>
    <mesh position={[-.82,.12,.25]}><boxGeometry args={[.36,.18,.24]} /><meshStandardMaterial color="#3a414c" roughness={.6} /></mesh>
  </group>;
}

function Simulation({ active, reduced, onHint, interact, fail, user, onHover, activeId, marker, panel, day, balloon, summary, onRobotHover, onRobotSelect }) {
  const robot = useRef({ x:0, z:.7, vx:0, vz:0, angle:0, roll:0 });
  const keys = useRef(new Set());
  const current = useRef(null);
  const focus = useRef(new Vector3(0,2.06,0));
  const zoom = useRef(1);
  const { gl, camera, size } = useThree();

  const baseZoom = Math.min(size.width/18.6, size.height/13.9);
  useEffect(() => {
    camera.zoom = baseZoom;
    camera.updateProjectionMatrix();
  }, [camera,baseZoom]);

  useEffect(() => {
    if (!active) return;
    const canvas = gl.domElement;
    function wheel(event) {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      zoom.current = Math.max(.86, Math.min(1.35, zoom.current - Math.sign(event.deltaY)*.065));
    }
    canvas.addEventListener('wheel',wheel,{passive:false});
    return () => canvas.removeEventListener('wheel',wheel);
  }, [active,gl]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', fail);
    return () => canvas.removeEventListener('webglcontextlost', fail);
  }, [gl,fail]);

  useEffect(() => {
    if (!active) return;
    const held = keys.current;
    let enterDown = false;
    const clear = () => { held.clear(); enterDown = false; };
    function down(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (directions.has(event.code)) {
        if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        event.preventDefault();
        held.add(event.code);
      } else if (ENTER.has(event.code)) {
        // One press opens one station: held-down repeats are ignored until the key is released.
        if (event.repeat || enterDown || event.target.closest?.(OWN_ENTER) || document.querySelector('dialog[open]')) return;
        enterDown = true;
        if (current.current) { event.preventDefault(); interact(current.current.id); }
      }
    }
    const up = event => { held.delete(event.code); if (ENTER.has(event.code)) enterDown = false; };
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',clear);
    return () => {
      clear();
      window.removeEventListener('keydown',down);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',clear);
    };
  }, [active,interact]);

  useFrame(({pointer},delta) => {
    const r = robot.current;
    if (active) advance(r,keys.current,delta);
    else r.vx = r.vz = 0;
    if (marker.current && (Math.abs(r.vx)+Math.abs(r.vz) > .001 || !marker.current.style.left)) {
      marker.current.style.left = (r.x+8)*100/16+'%';
      marker.current.style.top = (r.z+5.5)*100/11+'%';
    }
    const station = nearby(r);
    if (current.current !== station) {
      current.current = station;
      onHint(station);
    }
    const target = focus.current;
    const blend = reduced ? 1 : 1-Math.exp(-(panel ? 11 : 6)*delta);
    const follow = .23 + Math.max(0,zoom.current-1)*.8;
    target.x += ((panel ? panel.x*.48 : r.x*follow)-target.x)*blend;
    target.z += ((panel ? panel.z*.42 : r.z*follow)-target.z)*blend;
    const desired = baseZoom * (panel ? 1.29 : zoom.current);
    if (Math.abs(camera.zoom-desired) > .01) {
      camera.zoom += (desired-camera.zoom)*blend;
      camera.updateProjectionMatrix();
    }
    const x = 1.5 + target.x + (reduced ? 0 : pointer.x*.68);
    const y = 10.8 + (reduced ? 0 : pointer.y*.45);
    camera.position.x += (x-camera.position.x)*blend;
    camera.position.y += (y-camera.position.y)*blend;
    camera.position.z = 14+target.z;
    camera.lookAt(target);
    // Keep the speech balloon over the robot's head (screen space, only when it moved).
    if (balloon.current) {
      head.set(r.x, 2.15, r.z).project(camera);
      // Clamped so the balloon never slides under the top bar or past the canvas edges.
      const card = balloon.current.firstElementChild, half = (card?.offsetWidth || 300)/2;
      const x = Math.round(Math.min(size.width-half-12, Math.max(half+12, (head.x+1)/2*size.width)));
      const y = Math.round(Math.max((card?.offsetHeight || 170)+84, (1-head.y)/2*size.height));
      const place = x+','+y;
      if (balloon.current.dataset.at !== place) {
        balloon.current.dataset.at = place;
        balloon.current.style.transform = `translate(`+x+`px,`+y+`px)`;
      }
    }
  }, -1);

  return <>
    <color attach="background" args={[day ? '#dbe6ee' : '#080f1c']} />
    <WorkshopEnvironment reduced={reduced} day={day} />
    {stations.map(station => {
      const {id,x,z,w,d} = station;
      const allowed = canOpen(station,user);
      return <group key={id} position={[x,0,z]}>
        <mesh position={[0,1.4,0]} onPointerOver={e => { e.stopPropagation(); onHover(station); }}
          onPointerOut={() => onHover(null)} onClick={e => { e.stopPropagation(); interact(id); }}>
          <boxGeometry args={[w,2.8,d]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh position={[0,.04,0]}>
          <boxGeometry args={[w+.18,.05,d+.18]} />
          <meshBasicMaterial color={!allowed ? '#506079' : activeId===id ? '#81fcda' : '#31899d'} />
        </mesh>
        {id === 'admin' && <AdminDesk open={allowed} />}
      </group>;
    })}
    <ServiceRobot robot={robot} reduced={reduced} role={user ? user.role : 'GUEST'} near={current} summary={summary}
      onHover={onRobotHover} onSelect={onRobotSelect} />
  </>;
}

export default function WorkshopScene({ paused, ...props }) {
  const [visible,setVisible] = useState(!document.hidden);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange',update);
    return () => document.removeEventListener('visibilitychange',update);
  }, []);
  const active = visible && !paused;
  const [settled,setSettled] = useState(false);
  useEffect(() => {
    if (!paused) { setSettled(false); return; }
    const timer = setTimeout(() => setSettled(true), props.reduced ? 0 : 380);
    return () => clearTimeout(timer);
  },[paused,props.reduced]);
  return <Canvas orthographic camera={{position:[1.5,10.8,14],zoom:70,near:.1,far:65}}
    dpr={[1,1.5]} frameloop={visible && (active || !settled) ? 'always' : 'never'} gl={{antialias:true,alpha:false}}>
    <Simulation active={active} {...props} />
  </Canvas>;
}
