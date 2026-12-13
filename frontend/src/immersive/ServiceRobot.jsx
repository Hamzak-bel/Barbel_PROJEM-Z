import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { assembly } from './assembly.js';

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

export default function ServiceRobot({ robot, reduced }) {
  const base = useRef();
  const body = useRef();
  const eyes = useRef();
  const wheels = useRef();
  useFrame(({clock}) => {
    const r = robot.current;
    base.current.position.set(r.x,0,r.z);
    base.current.rotation.y = r.angle;
    body.current.position.y = reduced ? 0 : Math.sin(clock.elapsedTime*2.8)*.027;
    const speed = Math.hypot(r.vx,r.vz);
    const t = clock.elapsedTime;
    body.current.rotation.x = reduced ? 0 : .034*speed;
    eyes.current.position.x = reduced ? 0 : .032*Math.sin(1.8*t);
    eyes.current.scale.y = reduced ? 1 : 1-.92*Math.pow(Math.max(0,Math.cos(1.6*t)),140);
    for(const wheel of wheels.current.children) wheel.rotation.x = r.roll;
  });
  return <group ref={base}>
    <mesh position={[0,.018,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[.67,32]} /><meshBasicMaterial color="#020816" transparent opacity={.64} />
    </mesh>
    <group ref={body}>
      <mesh geometry={casing}><meshStandardMaterial vertexColors roughness={.38} metalness={.19} /></mesh>
      <group position={[0,1.16,0]} ref={eyes}>
      {[-1,1].map(s => <mesh key={s} position={[s*.199,0,.411]} scale={[1,1.94,.45]}>
        <sphereGeometry args={[.066,16,12]} /><meshBasicMaterial color="#47faff" />
      </mesh>)}
      </group>
      <mesh position={[.32,1.72,-.08]}><sphereGeometry args={[.078,14,10]} /><meshBasicMaterial color="#87fbb3" /></mesh>
      <mesh position={[0,.55,.351]}><boxGeometry args={[.28,.052,.02]} /><meshBasicMaterial color="#63efff" /></mesh>
    </group>
    <group ref={wheels}>
      {[-1,1].map(s => <group key={s} position={[s*.428,.235,0]}>
        <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.235,.235,.18,24]} /><meshStandardMaterial color="#0b1422" roughness={.96} /></mesh>
        <mesh position={[s*.095,0,0]} rotation={[0,Math.PI/2,0]}><ringGeometry args={[.092,.15,22]} /><meshBasicMaterial color="#78dce4" /></mesh>
        <mesh position={[s*.1,.06,0]}><boxGeometry args={[.02,.116,.04]} /><meshBasicMaterial color="white" /></mesh>
      </group>)}
    </group>
  </group>;
}
