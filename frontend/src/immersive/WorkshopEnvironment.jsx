import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { assembly } from './assembly.js';
import { furniture, stations } from './world.js';

const ink = '#101c2d', steel = '#47647c', shell = '#a7bdcc', blue = '#233953';
const cyan = '#55eaff', mint = '#a2ef89';
const sides = [-1, 1];
const room = assembly(box => {
  box(0,-.24,0,12.35,.44,9.35,ink,.12);
  for (let x=-5.5; x<6; x++) for (let z=-4; z<=4; z++)
    box(x,-.04,z,.982,.08,.982,(x+z+.5)%2 ? '#293e54' : '#2c4258');
  for (let i=-5; i<=5; i++) box(i,1.94,-4.55,.98,4,.18,blue);
  for (const s of sides) {
    box(5.79*s,2,-4.51,.55,4,.4,steel,.06);
    box(5.99*s,1.25,-2.7,.18,2.55,3.7,blue);
    box(5.99*s,2.55,-2.7,.25,.12,3.8,steel);
    box(6*s,.16,1.8,.14,.32,5.5,steel);
    for(let i=0;i<6;i++) box(5.89*s,1.56+i*.1,-2.25,.06,.045,1.7,ink);
  }
  box(0,3.98,-4.5,12.2,.16,.36,steel,.04);
  box(0,3.24,-4.33,5.3,1,.22,ink,.09);
  // Anti-static worktop, drawers and instrument stands.
  box(0,.8,-2.46,2.18,.48,.13,ink,.04);
  box(0,1.12,-3.15,4.6,.16,1.65,shell,.05);
  box(0,1.21,-3.1,4.35,.03,1.45,blue);
  for(const s of sides) {
    box(1.78*s,.54,-3.15,.88,1.08,1.45,ink,.05);
    for(let i=0;i<3;i++){
      box(1.78*s,.22+i*.32,-2.4,.8,.28,.08,steel,.025);
      box(1.78*s,.27+i*.32,-2.35,.35,.04,.06,ink);
    }
    box(s,1.55,-3.77,.12,.66,.14,steel);
    box(s,2,-3.74,1.71,.92,.14,ink,.05);
    box(s,2,-3.66,1.55,.78,.02,'#082e47');
    box(s*.94,1.26,-2.78,1.17,.065,.68,shell,.028);
    box(s*.94,1.3,-2.86,1,.015,.32,ink);
    box(s*.94,1.3,-2.55,.36,.012,.14,steel);
    box(s*.94,1.63,-3.16,1.17,.72,.06,steel,.025,-.16);
    box(s*.94,1.63,-3.12,1.06,.61,.02,ink,0,-.16);
  }
  // Parts rack and tool chest.
  for(const x of [-5.4,-3]) box(x,1.52,-3.6,.12,3.04,1.12,steel);
  for(let i=0;i<4;i++) {
    const y=.18+i*.91;
    box(-4.2,y,-3.6,2.55,.12,1.2,steel);
    if(i<3) for(let j=0;j<3;j++){
      const x=-5+j*.8;
      box(x,y+.34,-3.57,.68,.54,.94,(j+i)%3 ? blue : '#297888',.04);
      box(x,y+.39,-3.09,.32,.13,.02,shell);
      box(x,y+.54,-3.08,.26,.06,.02,ink);
    }
  }
  box(4.2,.84,-3.6,2.55,1.68,1.2,ink,.06);
  for(let i=0;i<5;i++){
    box(4.2,.23+i*.31,-2.98,2.4,.26,.09,'#356785',.025);
    box(4.2,.28+i*.31,-2.91,1.95,.05,.05,shell);
  }
  box(4.2,2.43,-4.23,2.46,1.4,.1,ink);
  for(let i=0;i<7;i++){
    box(3.3+.3*i,2.48,-4.1,.066,.86,.09,shell);
    box(3.3+.3*i,2.2,-4.08,.14,.4,.14,i%2 ? '#3699a2' : '#c88a40',.035);
  }
  for(const {x,z} of [stations[0],stations[2]]){
    box(x,.12,z,1.55,.24,1.1,ink,.08);
    box(x,.86,z,1.13,1.45,.8,steel,.11);
    box(x,.89,z+.4,.88,1.15,.05,ink,.02);
    box(x,1.68,z,1.48,.88,.5,shell,.09);
    box(x,1.68,z+.25,1.37,.76,.06,ink,.04);
  }
});

const lighting = assembly(box => {
  box(0,3.88,-4.28,11.2,.04,.06,cyan);
  box(0,1.1,-2.32,4.35,.035,.03,cyan);
  for(const s of sides) {
    box(5.96*s,.33,1.8,.045,.03,5.35,cyan);
    box(5.78*s,2,-4.29,.045,3.56,.03,cyan);
    box(4*s,.85,.69,.07,.75,.04,s<0 ? mint : cyan);
    for(let i=0;i<5;i++){
      box(s-.57+i*.25,2.2,-3.63,.17,.07,.02,i===2 ? mint : cyan);
      box(s*.94-.4+i*.13,1.6,-3.07,.055,.1+i*.055,.015,cyan,0,-.16);
    }
    for(let i=0;i<7;i++) box(s*5.53,.008,3.5-i*.24,.32,.01,.09,'#7795a5',0,0,0);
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

export default function WorkshopEnvironment({ reduced, scan }) {
  const pulses = useRef();
  const scanner = useRef();
  const screens = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    pulses.current.children.forEach(ring => {
      ring.material.opacity = reduced ? .8 : .68 + .24*Math.sin(t*2.6);
    });
    screens.current.position.y = reduced ? 1.9 : 1.88 + .13*Math.sin(t*2);
    const age = t - scan.current;
    scanner.current.visible = age < 1.6;
    scanner.current.position.y = reduced ? 1.7 : 1.32 + .68*Math.sin(Math.min(1,age/1.6)*Math.PI);
  });
  return <>
    <hemisphereLight args={['#e8f7ff','#586e9c',1.65]} />
    <directionalLight position={[4,9,5]} intensity={2.1} />
    <pointLight position={[-2,3,-2]} color={cyan} intensity={12} distance={6} />
    <mesh geometry={room}><meshStandardMaterial vertexColors roughness={.68} metalness={.17} /></mesh>
    <mesh geometry={lighting}><meshBasicMaterial vertexColors toneMapped={false} /></mesh>
    <Sign text="SERVİS MASASI" position={[0,3.24,-4.19]} width={4.9} />
    <Sign text="ONARIM" position={[0,.79,-2.36]} width={1.84} />
    {furniture.map(({x,z,w,d}) => <mesh key={x} position={[x,.008,z]} rotation={[-Math.PI/2,0,0]} scale={[w*.66,d*.75,1]}>
      <circleGeometry args={[1,32]} /><meshBasicMaterial color="#030d1c" transparent opacity={.45} />
    </mesh>)}
    {[stations[0],stations[2]].map(({id,x,z,name}) =>
      <Sign key={id} text={name} position={[x,1.78,z+.29]} width={1.36} color={x<0 ? mint : cyan} />)}
    <group ref={pulses}>
      {stations.map(({id,x,z,d}) => <mesh key={id} position={[x,.025,z+d/2+.83]} rotation={[-Math.PI/2,0,0]}>
        <ringGeometry args={[.63,.67,48]} /><meshBasicMaterial color={id==='login'?mint:cyan} transparent />
      </mesh>)}
    </group>
    <group ref={screens}>{sides.map(x => <mesh key={x} position={[x,0,-3.62]}>
      <boxGeometry args={[1.22,.035,.02]} /><meshBasicMaterial color={mint} />
    </mesh>)}</group>
    <mesh ref={scanner} visible={false} position={[.94,1.4,-2.98]}>
      <boxGeometry args={[1.26,.055,.34]} /><meshBasicMaterial color={mint} />
    </mesh>
  </>;
}
