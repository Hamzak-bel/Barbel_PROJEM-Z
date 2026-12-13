import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import WorkshopEnvironment from './WorkshopEnvironment.jsx';
import ServiceRobot from './ServiceRobot.jsx';
import { stations, canOpen } from './stations.js';
import { advance, nearby } from './movement.js';

const directions = new Set(['KeyA','KeyS','KeyD','KeyW','ArrowLeft','ArrowRight','ArrowDown','ArrowUp']);

function Simulation({ active, reduced, onHint, interact, fail, user, onHover, activeId, marker }) {
  const robot = useRef({ x:0, z:.7, vx:0, vz:0, angle:0, roll:0 });
  const keys = useRef(new Set());
  const current = useRef(null);
  const focus = useRef(new Vector3(0,2.06,0));
  const { gl, camera, size } = useThree();

  useEffect(() => {
    camera.zoom = Math.min(size.width/18.6, size.height/13.9);
    camera.updateProjectionMatrix();
  }, [camera,size.width,size.height]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', fail);
    return () => canvas.removeEventListener('webglcontextlost', fail);
  }, [gl,fail]);

  useEffect(() => {
    if (!active) return;
    const held = keys.current;
    const clear = () => held.clear();
    function down(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (directions.has(event.code)) {
        event.preventDefault();
        held.add(event.code);
      } else if (event.code === 'KeyE' && !event.repeat && current.current) {
        interact(current.current.id);
      }
    }
    const up = event => held.delete(event.code);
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
    if (!active) return;
    const r = robot.current;
    advance(r,keys.current,delta);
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
    const blend = 1-Math.exp(-5*delta);
    target.x += (r.x*.26-target.x)*blend;
    target.z += (r.z*.14-target.z)*blend;
    const x = 1.5 + target.x + (reduced ? 0 : pointer.x*.68);
    const y = 10.8 + (reduced ? 0 : pointer.y*.45);
    camera.position.x += (x-camera.position.x)*blend;
    camera.position.y += (y-camera.position.y)*blend;
    camera.position.z = 14+target.z;
    camera.lookAt(target);
  }, -1);

  return <>
    <color attach="background" args={['#080f1c']} />
    <WorkshopEnvironment reduced={reduced} />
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
      </group>;
    })}
    <ServiceRobot robot={robot} reduced={reduced} />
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
  return <Canvas orthographic camera={{position:[1.5,10.8,14],zoom:70,near:.1,far:65}}
    dpr={[1,1.5]} frameloop={active ? 'always' : 'never'} gl={{antialias:true,alpha:false}}>
    <Simulation active={active} {...props} />
  </Canvas>;
}
