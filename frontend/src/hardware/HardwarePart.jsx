import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Object3D, Vector3 } from 'three';
import { shell } from './ShellModel.js';
import { electronics } from './BoardModel.js';

const shapes = { ...shell, ...electronics };
const finishes = {
  CPU:[.7,.25], GPU:[.53,.36], LID:[.57,.33], TOP_CASE:[.58,.32],
  BOTTOM_CASE:[.55,.41], DISPLAY:[.32,.105], KEYBOARD:[.05,.74],
  SPEAKERS:[.01,.93], HEATSINK:[.68,.27], HINGES:[.6,.29],
};

function Fan({ reduced }) {
  const rotor = useRef();
  useLayoutEffect(() => {
    const blade = new Object3D();
    for(let i=0;i<24;i++) {
      const angle = i*Math.PI/12;
      blade.position.set(.485*Math.cos(angle),0,.485*Math.sin(angle));
      blade.rotation.y = .35-angle;
      blade.updateMatrix();
      rotor.current.setMatrixAt(i,blade.matrix);
    }
    rotor.current.instanceMatrix.needsUpdate = true;
  },[]);
  useFrame((_,dt) => { if(!reduced) rotor.current.rotation.y -= dt*2.2; });
  return <>
    <instancedMesh ref={rotor} args={[null,null,24]}>
      <boxGeometry args={[.49,.091,.058]} /><meshStandardMaterial color="#617788" roughness={.58} />
    </instancedMesh>
    <mesh><cylinderGeometry args={[.257,.257,.179,36]} /><meshStandardMaterial color="#233649" /></mesh>
    <mesh position={[0,.092,0]}><cylinderGeometry args={[.19,.19,.006,32]} /><meshStandardMaterial color="#cbd6df" roughness={.7} /></mesh>
    <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.77,.046,8,48]} /><meshStandardMaterial color="#8495a6" /></mesh>
  </>;
}

function Pipe({ offset }) {
  const curve = useMemo(() => new CatmullRomCurve3([
    [.99,0,offset],[-.84,0,offset],[-1.45,0,offset-.085],[-1.8,0,-.61+offset],[-2.18,0,-.816+offset],
  ].map(v=>new Vector3(...v))),[offset]);
  return <mesh><tubeGeometry args={[curve,32,.063,10,false]} />
    <meshStandardMaterial color="#ef935b" roughness={.32} metalness={.58} />
  </mesh>;
}

function Screen() {
  return <mesh position={[0,0,.031]}>
    <planeGeometry args={[8.05,4.47]} />
    <shaderMaterial vertexShader={`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 v;
      void main(){
        vec3 c=vec3(.011,.038,.089);
        for(int i=0;i<12;i++){
          float n=float(i)/12.;
          float y=.47+.19*sin(5.*v.x+n*2.)+.32*n-.11;
          float d=abs(v.y-y);
          c+=vec3(.012,.28,.39)*(.008/(.012+d));
        }
        gl_FragColor=vec4(c,1.);
      }`} />
  </mesh>;
}

export default function HardwarePart({ id, reduced, hideScreen }) {
  const [metalness,roughness] = finishes[id] || [.18,.55];
  return <>
    {shapes[id] && <mesh geometry={shapes[id]}>
      <meshStandardMaterial vertexColors metalness={metalness} roughness={roughness} />
    </mesh>}
    {id==='COOLING_SYSTEM' && <Fan reduced={reduced} />}
    {id==='HEAT_PIPES' && <><Pipe offset={-.078} /><Pipe offset={.078} /></>}
    {id==='DISPLAY' && !hideScreen && <Screen />}
  </>;
}
