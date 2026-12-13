import IndustrialDetails from './IndustrialDetails.jsx';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { assembly } from './assembly.js';
import { furniture, stations } from './world.js';

const ink = '#101c2d', steel = '#47647c', shell = '#a7bdcc', blue = '#233953';
const cyan = '#55eaff', mint = '#a2ef89';
const sides = [-1, 1];
const room = assembly(box => {
  box(0,-.24,0,16.35,.44,11.6,ink,.12);
  for(let x=-7.5;x<8;x++) for(let z=-5;z<=5;z++)
    box(x,-.04,z,.982,.08,.982,(x+z+.5)%2 ? '#293e54' : '#2c4258');
  for(let i=-7;i<=7;i++) box(i,2,-5.55,.98,4,.18,blue);
  for (const s of sides) {
    box(7.72*s,2,-5.51,.55,4,.4,steel,.06);
    box(7.99*s,1.25,-3.7,.18,2.55,3.7,blue);
    box(7.99*s,2.55,-3.7,.25,.12,3.8,steel);
    box(8*s,.16,1.8,.14,.32,7.5,steel);
  }
  box(0,3.98,-5.5,16,.16,.36,steel,.04);
  box(0,3.24,-5.33,5.3,1,.22,ink,.09);
  box(-5.4,3.18,-3.64,3.14,.58,.21,ink,.04);
  // Anti-static worktop, drawers and instrument stands.
  box(0,.8,-3.36,2.18,.48,.13,ink,.04);
  box(0,1.12,-4.05,4.6,.16,1.65,shell,.05);
  box(0,1.21,-4.00,4.35,.03,1.45,blue);
  for(const s of sides) {
    box(1.78*s,.54,-4.05,.88,1.08,1.45,ink,.05);
    for(let i=0;i<3;i++){
      box(1.78*s,.22+i*.32,-3.30,.8,.28,.08,steel,.025);
      box(1.78*s,.27+i*.32,-3.25,.35,.04,.06,ink);
    }
    box(s,1.55,-4.67,.12,.66,.14,steel);
    box(s,2,-4.64,1.71,.92,.14,ink,.05);
    box(s,2,-4.56,1.55,.78,.02,'#082e47');
    box(s*.94,1.26,-3.68,1.17,.065,.68,shell,.028);
    box(s*.94,1.3,-3.76,1,.015,.32,ink);
    box(s*.94,1.3,-3.45,.36,.012,.14,steel);
    box(s*.94,1.63,-4.06,1.17,.72,.06,steel,.025,-.16);
    box(s*.94,1.63,-4.02,1.06,.61,.02,ink,0,-.16);
  }

  for(const {x,z,w,d,id} of stations) {
    if(id==='bench' || id==='devices') continue;
    box(x,.1,z,w,.2,d,ink,.06);
    box(x,.64,z,w*.9,1.04,d*.86,steel,.08);
    box(x,1.18,z,w,.13,d,shell,.05);
    box(x,1.61,z,w*.96,.76,.24,ink,.06);
  }
});
const lighting = assembly(box => {
  box(0,3.88,-5.28,15.2,.04,.06,cyan);
  box(0,1.1,-3.22,4.35,.035,.03,cyan);
  for(const s of sides) {
    box(7.96*s,.33,1.8,.045,.03,7.35,cyan);
    box(7.78*s,2,-5.29,.045,3.56,.03,cyan);
    for(let i=0;i<5;i++){
      box(s-.57+i*.25,2.2,-4.53,.17,.07,.02,i===2 ? mint : cyan);
      box(s*.94-.4+i*.13,1.6,-3.97,.055,.1+i*.055,.015,cyan,0,-.16);
    }
  }
});

function Sign({ text, position, width, color = cyan }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = 'bold 134px Arial';
    ctx.fillText(text,512,144,970);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, [text,color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh position={position}>
    <planeGeometry args={[width,width*192/1024]} />
    <meshBasicMaterial map={texture} transparent toneMapped={false} />
  </mesh>;
}

export default function WorkshopEnvironment({ reduced }) {
  const pulses = useRef();
  const lights = useRef();
  const screens = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    pulses.current.children.forEach(ring => {
      ring.material.opacity = reduced ? .8 : .68 + .24*Math.sin(t*2.6);
    });
    screens.current.position.y = reduced ? 1.9 : 1.88 + .13*Math.sin(t*2);
    lights.current.position.x = reduced ? 0 : .28*Math.sin(t*1.6);
  });
  return <>
    <hemisphereLight args={['#e8f7ff','#586e9c',1.65]} />
    <directionalLight position={[4,9,5]} intensity={2.1} />
    <pointLight position={[-2,3,-2]} color={cyan} intensity={12} distance={6} />
    <IndustrialDetails />
    <mesh geometry={room}><meshStandardMaterial vertexColors roughness={.68} metalness={.17} /></mesh>
    <mesh geometry={lighting}><meshBasicMaterial vertexColors toneMapped={false} /></mesh>
    <Sign text="SERVİS MASASI" position={[0,3.24,-5.19]} width={4.9} />
    <Sign text="GİRİŞ" position={[-7, .14, 5.32]} width={1.5} />
    <Sign text="ONARIM" position={[0,.79,-3.26]} width={1.84} />
    {furniture.map(({x,z,w,d}) => <mesh key={x} position={[x,.008,z]} rotation={[-Math.PI/2,0,0]} scale={[w*.66,d*.75,1]}>
      <circleGeometry args={[1,32]} /><meshBasicMaterial color="#030d1c" transparent opacity={.45} />
    </mesh>)}
    {stations.filter(s => s.id !== 'bench').map(({id,x,z,w,name}) =>
      <Sign key={id} text={name.toLocaleUpperCase('tr-TR')} position={id==='devices' ? [x,3.18,-3.51] : [x,1.62,z+.13]} width={w*.94} color={x<0 ? mint : cyan} />)}
    <group ref={pulses}>
      {stations.map(({id,x,z,d}) => <mesh key={id} position={[x,.025,z+(z>2?-1:1)*(d/2+.83)]} rotation={[-Math.PI/2,0,0]}>
        <ringGeometry args={[.63,.67,48]} /><meshBasicMaterial color={id==='login'?mint:cyan} transparent />
      </mesh>)}
    </group>
    <group ref={screens}>{sides.map(x => <mesh key={x} position={[x,0,-4.52]}>
      <boxGeometry args={[1.22,.035,.02]} /><meshBasicMaterial color={mint} />
    </mesh>)}</group>
    <group ref={lights}>
      {[[-5.7,.835],[4.6,4.27],[5.7,.645]].map(([x,z]) => <mesh key={x} position={[x,.77,z]}>
        <boxGeometry args={[.26,.07,.02]} /><meshBasicMaterial color={mint} />
      </mesh>)}
    </group>
  </>;
}
