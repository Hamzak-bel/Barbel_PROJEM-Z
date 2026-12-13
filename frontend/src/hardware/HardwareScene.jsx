import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Color, Vector3 } from 'three';
import HardwarePart from './HardwarePart.jsx';
import { layout } from './layout.js';
import { labels } from './catalog.js';

const axes = { iso:[5,7,12], front:[0,2,13], top:[0,14,.01] };
const outer = new Set(['TOP_CASE','KEYBOARD','TOUCHPAD','BOTTOM_CASE','LID']);
const chipCover = new Set(['HEAT_PIPES','CABLES']);
const featured = ['DISPLAY','RAM','SSD','BATTERY','COOLING_SYSTEM','KEYBOARD'];
const ease = x => x*x*(3-2*x);
const clamp = x => Math.max(0,Math.min(1,x));

function Part({ id, progress, refs, selected, mode, fault, reduced, choose, hover, setHover, label }) {
  const group = useRef();
  const anchor = useMemo(()=>new Vector3(),[]);
  const tint = useMemo(()=>new Color(),[]);
  const [home,offset,phase,pin,rotation] = layout[id];
  const picked = selected === id;
  const faded = mode==='focus' && !picked;
  const ghost = (mode==='xray' || mode==='fault') && (outer.has(id) || chipCover.has(id)) && !fault;
  const materials = useRef([]);
  useEffect(() => {
    const node = group.current;
    refs.current[id] = node;
    materials.current = [];
    node.traverse(child => {
      if (child.material) materials.current.push(child.material);
    });
    return () => { delete refs.current[id]; };
  },[id,refs]);

  useFrame(({camera,clock},dt)=>{
    const node = group.current;
    const p = progress.current;
    const phaseAt = index => ease(clamp((p-index*.06)/.76));
    const k = phaseAt(phase);
    const rise = phase===1 ? 1.38*ease(clamp((p-.06)/.55))+(offset[1]-1.38)*k :
      phase===4 ? .92*phaseAt(2)+(offset[1]-.92)*k : offset[1]*k;
    // Clear the chips vertically before sliding the palm rest forward.
    const slide = phase===1 ? ease(clamp((p-.23)/.7)) : id==='BOTTOM_CASE' ? ease(clamp((p-.54)/.46)) : k;
    node.position.set(home[0]+offset[0]*slide,home[1]+rise,home[2]+offset[2]*slide);
    const pulse = reduced ? 0 : .13*Math.sin(clock.elapsedTime*3);
    tint.set(fault ? fault.severity==='HIGH' ? '#ff3b29' : '#ff880c' :
      picked || hover===id ? '#00c7e6' : '#000000');
    tint.multiplyScalar(fault ? .85+pulse : picked ? .58 : .29);
    for(const material of materials.current){
      if (!material.emissive) continue;
      const opacity = faded ? .052 : ghost ? .14 : 1;
      if(material.transparent !== (opacity<1)){
        material.transparent = opacity<1;
        material.depthWrite = opacity===1;
        material.needsUpdate = true;
      }
      material.opacity = opacity;
      material.emissive.lerp(tint,reduced?1:1-Math.exp(-16*dt));
    }
    const tag = label.current[id];
    if(tag){
      const show = (fault && mode!=='focus') || picked || hover===id || (p>.86 && featured.includes(id) && mode!=='focus');
      anchor.set(...pin).applyEuler(node.rotation).add(node.position).project(camera);
      tag.hidden = !show || Math.abs(anchor.x)>.99 || Math.abs(anchor.y)>.98 || Math.abs(anchor.z)>1;
      if(!tag.hidden){
        tag.style.left = (50+anchor.x*50)+'%';
        tag.style.top = (50-anchor.y*50)+'%';
      }
    }
  });
  function select(e) {
    if(ghost || faded || e.delta>5) return;
    e.stopPropagation();
    choose(id);
  }
  return <group ref={group} position={home} rotation={rotation}
    onClick={select} onPointerOver={e=>{if(!ghost && !faded){e.stopPropagation();setHover(id);}}}
    onPointerOut={()=>setHover(null)}>
    <HardwarePart id={id} reduced={reduced} hideScreen={faded || !!fault} />
  </group>;
}

function Rig({ refs, progress, motion, cameraAction, selected, mode, reduced, fail }) {
  const { camera, gl, size } = useThree();
  const controls = useRef();
  const goal = useRef();
  const center = useMemo(()=>new Vector3(),[]);
  const direction = useMemo(()=>new Vector3(),[]);
  const transition = useRef(0);
  useEffect(()=>{
    const orbit = new OrbitControls(camera,gl.domElement);
    orbit.enablePan = false;
    orbit.enableDamping = !reduced;
    orbit.dampingFactor = .14;
    orbit.minDistance = 2.4;
    orbit.maxDistance = 52;
    orbit.target.set(0,1.36,-.38);
    orbit.update();
    controls.current = orbit;
    orbit.addEventListener('start',()=>{ transition.current=0; });
    gl.domElement.addEventListener('webglcontextlost',fail);
    return ()=>{
      gl.domElement.removeEventListener('webglcontextlost',fail);
      orbit.dispose();
    };
  },[camera,gl,reduced,fail]);
  useEffect(()=>{
    goal.current = cameraAction.view;
    transition.current = .62;
  },[cameraAction,size.width,size.height,mode,selected]);

  useFrame((_,dt)=>{
    const orbit = controls.current;
    if(!orbit) return;
    const m = motion.current;
    const remaining = m.target-progress.current;
    const step = dt/(remaining>0?1.45:1.12);
    if(remaining){
      if (Math.abs(remaining)<=step) transition.current=.32;
      progress.current = reduced || m.snap ? m.target : progress.current+Math.sign(remaining)*Math.min(Math.abs(remaining),step);
      if(m.slider) m.slider.value = String(Math.round(progress.current*100));
      if(m.output) m.output.textContent = Math.round(progress.current*100)+'%';
    }
    const focus = mode==='focus' && refs.current[selected];
    if(transition.current>0 || remaining){
      const blend = reduced || transition.current<=dt && !remaining ? 1 : 1-Math.exp(-8*dt);
      transition.current = Math.max(0,transition.current-dt);
      const fit = Math.max(1,1.16*size.height/size.width);
      const p = progress.current;
      center.set(4.3*p,1.62+p*.14,-.38+p*1.21);
      if(focus) center.copy(focus.position);
      const distance = focus ? (['TOP_CASE','BOTTOM_CASE','DISPLAY','MOTHERBOARD','KEYBOARD','LID','BEZEL','SPEAKERS'].includes(selected)?12:5.6) : 13.3+10.8*p;
      direction.fromArray(axes[goal.current] || axes.iso);
      if (!focus && goal.current === 'iso') direction.set(5-3*p,7+6*p,12);
      direction.setLength(distance*fit).add(center);
      camera.position.lerp(direction,blend);
      orbit.target.lerp(center,blend);
    }
    orbit.update();
  }, -1);
  return null;
}

export default function HardwareScene({ mode, selected, records, choose, motion, cameraAction, reduced, fail, light, hover, setHover }) {
  const refs = useRef({});
  const label = useRef({});
  const progress = useRef(motion.current.target);
  const faults = Object.fromEntries(records.map(r=>[r.component,r]));
  return <>
    <Canvas camera={{position:[5,7,12], fov:40, near:.06, far:100}} dpr={[1,1.5]}
      gl={{antialias:true}} style={{position:'absolute',inset:0}}>
      <color attach="background" args={[light?'#e4edf5':'#091321']} />
      <hemisphereLight args={['#f1faff','#6682aa',1.72]} />
      <directionalLight position={[-4,8,5]} intensity={2.2} />
      <directionalLight position={[3,3,-6]} color="#5ad8ff" intensity={2.1} />
      <directionalLight position={[5,-5,2]} intensity={1.05} />
      <Rig {...{refs,progress,motion,cameraAction,selected,mode,reduced,fail}} />
      {Object.keys(layout).map(id=><Part key={id} fault={faults[id]}
        {...{id,progress,refs,selected,mode,reduced,choose,hover,setHover,label}} />)}
    </Canvas>
    {Object.keys(layout).map(id=><button key={id} type="button" hidden ref={el=>{label.current[id]=el;}}
      className={'part-pin '+(faults[id]?'fault '+faults[id].severity:'')+(selected===id?' picked':'')}
      onClick={()=>choose(id)}>{faults[id]?'⚠ ':''}{labels[id]}</button>)}
  </>;
}
