import { useLayoutEffect, useMemo, useRef } from 'react';
import { CatmullRomCurve3, Object3D, Vector3 } from 'three';
import { assembly, daylight } from './assembly.js';

const steel = '#7893a8', ink = '#0b1828', trim = '#244765', cyan = '#59e1f4';
const sides = [-1,1];

const structure = assembly(box => {
  // Roof trusses, air ducts, service bays and a recessed entrance.
  for(const s of sides) {
    box(5.24*s,3.82,-4.97,4.06,.22,.85,steel,.045);
    box(3.04*s,1.95,-5.28,.28,3.9,.32,steel,.03);
    box(5.34*s,3.23,-5.29,3.25,.58,.2,ink);
    for(let i=0;i<13;i++) box(5.34*s-1.42+i*.235,3.23,-5.15,.095,.45,.14,steel,0,0,-.27);
    for(let i=0;i<3;i++) box(7.88*s,1.12,-4.85+i*1.22,.13,2.13,1.06,trim,.045);
    box(-7.94,1.59,3.73+s*1.49,.26,3.25,.23,steel);
    box(-7.99,1.5,3.73+s*.73,.15,3,1.39,trim);
    box(-7.88,1.97,3.73+s*.73,.08,.66,1.09,ink);
    box(-7.84,1.97,3.73+s*.73,.04,.5,.92,'#237b8b');
  }
  box(-7.94,3.15,3.73,.42,.34,3.23,steel);
  // Glass cabinet with tablets, closed laptops and component trays.
  for(const x of [-6.88,-5.4,-3.92]) box(x,1.47,-4.16,.095,2.85,1.32,steel);
  for(let i=0;i<4;i++) box(-5.4,.27+.86*i,-4.16,3.07,.085,1.39,steel);
  for(let i=0;i<3;i++){
    const y=.42+i*.86;
    box(-6.13,y,-4.1,1.08,.11,.79,ink,.04);
    box(-6.13,y+.087,-4.1,1.08,.064,.79,steel,.024);
    box(-6.13,y+.125,-4.1,.15,.01,.13,ink);
    for(let k=0;k<3;k++) {
      const x=-5.07+k*.4;
      box(x,y+.24,-3.84,.32,.61,.07,ink,.03,-.18);
      box(x,y+.25,-3.79,.25,.49,.02,k===1?'#2a8f8f':trim,0,-.18);
    }
  }
  // Diagnostics console and terminal fascias.
  box(5.4,2,-4.86,3.04,1.64,.24,ink,.065);
  box(5.4,2.28,-4.73,2.85,.85,.04,trim);
  for(const x of [4.28,5.4,6.52]) box(x,1.3,-3.74,.8,.08,.37,ink,.025);
  for(const [x,z,w] of [[5.7,.56,1.22],[4.6,4.2,1.46],[-5.7,.61,2.06],[5.4,-3.51,2.5]]) {
    box(x,.68,z,w,.72,.085,ink,.045);
    for(let i=0;i<4;i++) box(x-w*.22,.5+i*.09,z+.055,w*.32,.036,.02,steel);
    box(x+w*.22,.67,z+.05,w*.28,.34,.04,trim);
  }
  // Acceptance counter and payment keypad.
  box(-5.7,.62,.72,2.68,.91,.17,trim,.075);
  box(-5.7,1.13,.71,2.82,.12,.4,steel,.04);
  box(-5.7,1.28,.37,1.36,.08,.45,ink,.03);
  box(5.7,1.28,.38,.62,.1,.41,ink,.02);
  for(let i=0;i<4;i++) for(let j=0;j<3;j++)
    box(5.53+i*.114,1.34,.275+j*.1,.075,.02,.065,steel);
  // Rolling toolbox with tool rail, work mat and circuit board.
  box(-4.6,.62,3.7,2.6,1.06,1.05,ink,.07);
  for(let i=0;i<4;i++){
    box(-4.6,.28+i*.235,4.23,2.44,.19,.06,trim,.02);
    box(-4.6,.32+i*.235,4.28,1.2,.04,.07,steel);
  }
  box(-4.6,1.18,3.7,2.7,.09,1.12,steel,.03);
  box(-4.95,1.25,3.7,1.39,.06,.85,'#177762');
  for(let i=0;i<4;i++){
    box(-5.44+i*.31,1.32,3.64,.23,.08,.26,ink);
    box(-5.44+i*.31,1.3,3.92,.13,.06,.11,'#d3b364');
  }
  for(let i=0;i<3;i++){
    box(-4.05+i*.24,1.26,3.7,.055,.05,.77,steel);
    box(-4.05+i*.24,1.28,3.95,.119,.1,.35,i===1?'#df9840':trim,.04);
  }
});

const accents = assembly(box => {
  for(const s of sides) {
    box(5.23*s,3.69,-4.59,3.89,.068,.08,cyan);
    box(3.04*s,2,-5.1,.047,3.6,.04,cyan);
    box(s*2.68,.016,2.95,.04,.012,4.95,'#76a5b7');
    box(s*5.12,.016,-1.93,4.9,.012,.046,'#76a5b7');
    box(s*5.12,.016,2.25,4.9,.012,.046,'#76a5b7');
  }
  box(-7.69,3.12,3.73,.035,.078,2.8,'#9adf8a');
  box(-5.7,.88,.82,2.36,.055,.015,'#98eab6');
  box(5.7,1.03,.63,1.12,.045,.02,cyan);
  box(4.6,1.02,4.26,1.38,.04,.025,cyan);
  for(let i=0;i<3;i++) box(-5.4,.99+i*.86,-3.54,2.84,.025,.035,cyan);
  for(let i=0;i<16;i++) box(4.18+i*.16,2.31,-4.68,.08,.16+.41*Math.abs(Math.sin(i*.61)),.025,i%3?cyan:'#99f0bc');
});

function Cable({ shift, day }) {
  const path = useMemo(() => new CatmullRomCurve3([
    new Vector3(shift,1.51,-4.53), new Vector3(shift+.18,1.3,-4.38),
    new Vector3(shift+.42,1.28,-3.89), new Vector3(shift+.1,1.3,-3.67),
  ]),[shift]);
  return <mesh><tubeGeometry args={[path,18,.032,6,false]} /><meshStandardMaterial roughness={.96} color={day ? '#3b5168' : '#081422'} /></mesh>;
}

function SafetyStripes() {
  const lines = useRef();
  useLayoutEffect(() => {
    const mark = new Object3D();
    mark.rotation.y = -.42;
    for(let i=0;i<48;i++) {
      mark.position.set((i<24?-1:1)*7.47,.024,-1.54+(i%24)*.28);
      mark.updateMatrix();
      lines.current.setMatrixAt(i,mark.matrix);
    }
    lines.current.instanceMatrix.needsUpdate = true;
  },[]);
  return <instancedMesh ref={lines} args={[null,null,48]}>
    <boxGeometry args={[.38,.015,.104]} /><meshStandardMaterial color="#c6ac6f" />
  </instancedMesh>;
}

export default function IndustrialDetails({ day }) {
  return <>
    <mesh geometry={day ? daylight(structure,.5) : structure}>
      <meshStandardMaterial vertexColors roughness={day ? .62 : .43} metalness={day ? .2 : .46} />
    </mesh>
    <mesh geometry={accents}><meshBasicMaterial vertexColors /></mesh>
    <mesh position={[-5.4,1.57,-3.436]}>
      <boxGeometry args={[3,2.66,.032]} />
      <meshPhysicalMaterial transparent opacity={.24} color="#70def4" roughness={.14} clearcoat={.8} depthWrite={false} />
    </mesh>
    <Cable shift={1.47} day={day} /><Cable shift={-1.9} day={day} />
    <SafetyStripes />
  </>;
}
