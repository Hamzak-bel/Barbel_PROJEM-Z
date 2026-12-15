import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Box3, Color, Matrix4, Vector3 } from 'three';
import HardwarePart from './HardwarePart.jsx';
import { layout } from './layout.js';
import { labels } from './catalog.js';

const axes = { iso:[5,7,12], front:[0,2,13], top:[0,14,.01], back:[0,2,-13] };
const outer = new Set(['TOP_CASE','KEYBOARD','TOUCHPAD','BOTTOM_CASE','LID']);
const chipCover = new Set(['HEAT_PIPES','CABLES']);
const featured = ['DISPLAY','RAM','SSD','BATTERY','COOLING_SYSTEM','KEYBOARD'];
// Showcase point: the isolated part's bounding-box centre is moved here.
const SHOW = new Vector3(0,1.6,0);
const HIDDEN_LAYER = 1;
const ease = x => x*x*(3-2*x);
const clamp = x => Math.max(0,Math.min(1,x));

// Local bounding box of everything a part renders (shell, fan rotor, pipes, screen),
// measured in the part's own unrotated frame so it does not depend on its position.
function measure(node) {
  const box = new Box3(), piece = new Box3(), relative = new Matrix4();
  node.updateWorldMatrix(true,true);
  const inverse = node.matrixWorld.clone().invert();
  node.traverse(child=>{
    if(!child.isMesh) return;
    let geometryBox;
    if(child.isInstancedMesh) { child.computeBoundingBox(); geometryBox = child.boundingBox; }
    else {
      if(!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      geometryBox = child.geometry.boundingBox;
    }
    box.union(piece.copy(geometryBox).applyMatrix4(relative.multiplyMatrices(inverse,child.matrixWorld)));
  });
  const center = box.getCenter(new Vector3());
  const half = box.getSize(new Vector3()).multiplyScalar(.5);
  // Corners relative to the centre, already turned by the part's own rotation.
  const corners = [];
  for(const x of [-1,1]) for(const y of [-1,1]) for(const z of [-1,1])
    corners.push(new Vector3(x*half.x,y*half.y,z*half.z).applyEuler(node.rotation));
  return { offset:center.applyEuler(node.rotation), radius:Math.max(.2,half.length()), corners };
}

const right = new Vector3(), up = new Vector3(), view = new Vector3(), worldUp = new Vector3(0,1,0);
// Smallest camera distance along `direction` at which every box corner fits inside
// both the vertical and the horizontal field of view (with a small margin).
function frameDistance(camera, part, direction) {
  const tanV = Math.tan(camera.fov*Math.PI/360);
  const tanH = tanV*camera.aspect;
  view.copy(direction).normalize();
  right.crossVectors(worldUp,view).normalize();
  up.crossVectors(view,right);
  let distance = 0;
  for(const c of part.corners){
    const depth = c.dot(view);
    distance = Math.max(distance, depth+Math.abs(c.dot(right))/tanH, depth+Math.abs(c.dot(up))/tanV);
  }
  return Math.max(distance*1.18, part.radius*1.2);
}

function Part({ id, progress, iso, refs, bounds, selected, mode, fault, reduced, choose, hover, setHover, want }) {
  const group = useRef();
  const anchor = useMemo(()=>new Vector3(),[]);
  const showcase = useMemo(()=>new Vector3(),[]);
  const tint = useMemo(()=>new Color(),[]);
  const hidden = useRef(false);
  const [home,offset,phase,pin,rotation] = layout[id];
  const picked = selected === id;
  const isolate = mode==='isolate';
  const faded = mode==='focus' && !picked;
  const ghost = (mode==='xray' || mode==='fault') && (outer.has(id) || chipCover.has(id)) && !fault;
  const blocked = faded || ghost || (isolate && !picked);
  const materials = useRef([]);
  useEffect(() => {
    const node = group.current;
    refs.current[id] = node;
    bounds.current[id] = measure(node);
    materials.current = [];
    node.traverse(child => {
      if (child.material) materials.current.push(child.material);
    });
    return () => { delete refs.current[id]; delete bounds.current[id]; };
  },[id,refs,bounds]);

  useFrame(({camera,clock},dt)=>{
    const node = group.current;
    const p = progress.current;
    const s = iso.current;
    const phaseAt = index => ease(clamp((p-index*.06)/.76));
    const k = phaseAt(phase);
    const rise = phase===1 ? 1.38*ease(clamp((p-.06)/.55))+(offset[1]-1.38)*k :
      phase===4 ? .92*phaseAt(2)+(offset[1]-.92)*k : offset[1]*k;
    // Clear the chips vertically before sliding the palm rest forward.
    const slide = phase===1 ? ease(clamp((p-.23)/.7)) : id==='BOTTOM_CASE' ? ease(clamp((p-.54)/.46)) : k;
    node.position.set(home[0]+offset[0]*slide,home[1]+rise,home[2]+offset[2]*slide);
    if(picked && s>0 && bounds.current[id]) node.position.lerp(showcase.copy(SHOW).sub(bounds.current[id].offset),ease(s));

    // Hidden parts leave both rendering and raycasting (the raycaster only tests layer 0).
    const gone = !picked && s>.98;
    if(gone!==hidden.current){
      hidden.current = gone;
      node.visible = !gone;
      node.traverse(child=>child.layers.set(gone?HIDDEN_LAYER:0));
    }
    const fade = picked ? 1 : 1-ease(clamp(s/.6));
    const pulse = reduced ? 0 : .13*Math.sin(clock.elapsedTime*3);
    tint.set(fault ? fault.severity==='HIGH' ? '#ff3b29' : '#ff880c' :
      picked || hover===id ? '#00c7e6' : '#000000');
    // Close-up keeps the real material colour: no glow in isolate, the fault is shown by the caption and frame.
    // In focus only the focused part glows; the faded context stays neutral.
    tint.multiplyScalar(isolate || faded ? 0 : fault ? .85+pulse : picked ? .58 : .29);
    for(const material of materials.current){
      if (!material.emissive) continue;
      // Focus keeps the rest of the device faintly visible so the part is seen in place.
      const opacity = (faded ? .14 : ghost ? .14 : 1)*fade;
      if(material.transparent !== (opacity<1)){
        material.transparent = opacity<1;
        material.depthWrite = opacity===1;
        material.needsUpdate = true;
      }
      material.opacity = opacity;
      material.emissive.lerp(tint,reduced?1:1-Math.exp(-16*dt));
    }
    const show = !isolate && s===0 && ((fault && mode!=='focus') || picked || hover===id ||
      (p>.86 && featured.includes(id) && mode!=='focus'));
    anchor.set(...pin).applyEuler(node.rotation).add(node.position).project(camera);
    const onScreen = Math.abs(anchor.x)<=.99 && Math.abs(anchor.y)<=.98 && Math.abs(anchor.z)<=1;
    // Only a request: Labels decides the final placement so that labels never overlap.
    want.current[id] = show && onScreen ? { x:anchor.x, y:anchor.y,
      rank: picked ? 4 : hover===id ? 3 : fault ? (fault.severity==='HIGH' ? 2.5 : 2) : 1 } : null;
  });
  function select(e) {
    if(blocked || e.delta>5) return;
    e.stopPropagation();
    choose(id);
  }
  return <group ref={group} position={home} rotation={rotation}
    onClick={select} onPointerOver={e=>{if(!blocked){e.stopPropagation();setHover(id);}}}
    onPointerOut={()=>setHover(null)}>
    <HardwarePart id={id} reduced={reduced} hideScreen={faded || !!fault || (isolate && !picked)} />
  </group>;
}

// After each settled camera move the canvas records what it is looking at
// (data-view: part, mode, whether the whole part box is inside the frame). Used by QA checks.
function report(gl, camera, node, box, selected, mode, target) {
  const view = { part:selected || null, mode, target:target.toArray().map(v=>+v.toFixed(2)) };
  if(node && box){
    const middle = node.position.clone().add(box.offset);
    view.center = middle.toArray().map(v=>+v.toFixed(2));
    view.inView = box.corners.every(c=>{
      const p = c.clone().add(middle).project(camera);
      return Math.abs(p.x)<=1.001 && Math.abs(p.y)<=1.001 && p.z<1;
    });
  }
  gl.domElement.dataset.view = JSON.stringify(view);
}

function Rig({ refs, bounds, progress, iso, motion, cameraAction, selected, mode, reduced, fail }) {
  const { camera, gl, size } = useThree();
  const controls = useRef();
  const goal = useRef();
  const manual = useRef(false);
  const reported = useRef(false);
  const center = useMemo(()=>new Vector3(),[]);
  const direction = useMemo(()=>new Vector3(),[]);
  const close = useMemo(()=>new Vector3(),[]);
  const transition = useRef(0);
  // Picking another part only moves the camera when the view follows the selection.
  const follow = mode==='focus' || mode==='isolate' ? selected : '';
  useEffect(()=>{
    const orbit = new OrbitControls(camera,gl.domElement);
    orbit.enablePan = false;
    orbit.enableDamping = !reduced;
    orbit.dampingFactor = .14;
    orbit.minDistance = 2.4;
    orbit.maxDistance = 52;
    orbit.autoRotateSpeed = .8;
    orbit.target.set(0,1.36,-.38);
    orbit.update();
    controls.current = orbit;
    // Any user orbit stops the automatic camera move and the turntable.
    orbit.addEventListener('start',()=>{ transition.current=0; manual.current=true; orbit.autoRotate=false; });
    gl.domElement.addEventListener('webglcontextlost',fail);
    return ()=>{
      gl.domElement.removeEventListener('webglcontextlost',fail);
      orbit.dispose();
    };
  },[camera,gl,reduced,fail]);
  useEffect(()=>{
    goal.current = cameraAction.view;
    transition.current = .62;
    manual.current = false;
    reported.current = false;
  },[cameraAction,size.width,size.height,mode,follow]);

  useFrame((_,dt)=>{
    const orbit = controls.current;
    if(!orbit) return;
    const m = motion.current;
    if(m.restart){
      // Cinematic: whole device -> exploded -> faulty part forward -> others vanish -> camera closes in.
      m.restart = false;
      progress.current = 0;
      iso.current = 0;
      transition.current = .62;
      manual.current = false;
      reported.current = false;
    }
    const remaining = m.target-progress.current;
    const step = dt/(remaining>0?1.45:1.12);
    if(remaining){
      progress.current = reduced || m.snap ? m.target : progress.current+Math.sign(remaining)*Math.min(Math.abs(remaining),step);
      if(m.slider) m.slider.value = String(Math.round(progress.current*100));
      if(m.output) m.output.textContent = Math.round(progress.current*100)+'%';
    }
    const isoGoal = mode==='isolate' ? 1 : 0;
    const isoMoving = iso.current!==isoGoal;
    if(isoMoving){
      if(reduced || m.snap) iso.current = isoGoal;
      // The part starts leaving once the device has opened enough (stages overlap).
      else if(isoGoal) { if(progress.current>=.35 || m.target<.35) iso.current = Math.min(1,iso.current+dt/1.1); }
      else iso.current = Math.max(0,iso.current-dt/.55);
    }
    // While parts move (also when a move is skipped and jumps to its end) the camera keeps
    // following for a short time, so it always finishes exactly on the final target.
    if((remaining || isoMoving) && !manual.current) transition.current = Math.max(transition.current,.32);
    const playing = mode==='isolate' && (!!remaining || isoMoving);
    if(m.skip && m.skip.hidden===playing) m.skip.hidden = !playing;

    const box = bounds.current[selected];
    const node = refs.current[selected];
    const focus = mode==='focus' && node && box;
    const s = box ? iso.current : 0;
    if(!manual.current && (transition.current>0 || remaining || isoMoving)){
      const blend = reduced || transition.current<=dt && !remaining && !isoMoving ? 1 : 1-Math.exp(-8*dt);
      // While parts still move, keep time for at least one more frame: a long frame (slow GPU,
      // throttled tab) must not use up the transition before the final snap-to-target frame runs.
      transition.current = Math.max(remaining || isoMoving ? .32 : 0, transition.current-dt);
      const fit = Math.max(1,1.16*size.height/size.width);
      const p = progress.current;
      center.set(4.3*p,1.62+p*.14,-.38+p*1.21);
      direction.fromArray(axes[goal.current] || axes.iso);
      let distance;
      if(focus){
        // Aim at the part's real geometric centre; frame it with some device context around it.
        center.copy(node.position).add(box.offset);
        distance = Math.min(40,Math.max(2.6,frameDistance(camera,box,direction)*1.6));
      } else {
        if (goal.current === 'iso') direction.set(5-3*p,7+6*p,12);
        distance = (13.3+10.8*p)*fit;
      }
      direction.setLength(distance).add(center);
      if(s>0){
        const e = ease(s);
        close.fromArray(axes[goal.current] || axes.iso);
        close.setLength(frameDistance(camera,box,close)).add(SHOW);
        direction.lerp(close,e);
        center.lerp(SHOW,e);
      }
      camera.position.lerp(direction,blend);
      orbit.target.lerp(center,blend);
    }
    // Zoom limits follow the isolated part once it is settled; normal limits come back afterwards.
    const settled = mode==='isolate' && box && s===1 && !isoMoving && transition.current<=0;
    orbit.minDistance = settled ? box.radius*1.15 : 2.4;
    orbit.maxDistance = settled ? box.radius*9 : 52;
    orbit.autoRotate = settled && !reduced && !manual.current;
    orbit.update(dt);
    if(!reported.current && transition.current<=0 && !remaining && !isoMoving){
      reported.current = true;
      report(gl,camera,(focus || mode==='isolate') && node,box,selected,mode,orbit.target);
    }
  }, -1);
  return null;
}

const LIFTS = [0,30,60];
// Runs after every Part (mounted later, same priority): places the requested labels by
// rank, lifts a label up to two steps when it would overlap, hides it if it still does.
function Labels({ want, label }) {
  const { size } = useThree();
  const last = useRef({});
  useFrame(()=>{
    const placed = [];
    const order = Object.entries(want.current).filter(([,w])=>w).sort((a,b)=>b[1].rank-a[1].rank);
    const shown = new Set();
    for(const [id,w] of order){
      const tag = label.current[id];
      if(!tag) continue;
      const x = (w.x+1)/2*size.width, y = (1-w.y)/2*size.height;
      const width = tag.textContent.length*6.4+20, height = 24;
      const lift = LIFTS.find(l=>{
        const r = { l:x-width/2-3, r:x+width/2+3, t:y-26-l-height-3, b:y-26-l+3 };
        if(r.l<0 || r.r>size.width || r.t<0) return false;
        return !placed.some(p=>r.l<p.r && p.l<r.r && r.t<p.b && p.t<r.b);
      });
      if(lift==null) continue;
      placed.push({ l:x-width/2-3, r:x+width/2+3, t:y-26-lift-height-3, b:y-26-lift+3 });
      shown.add(id);
      const key = Math.round(x)+','+Math.round(y)+','+lift;
      if(last.current[id]!==key){
        last.current[id] = key;
        tag.style.left = x+'px';
        tag.style.top = y+'px';
        tag.style.setProperty('--lift',lift+'px');
      }
      if(tag.hidden) tag.hidden = false;
    }
    for(const id in label.current){
      const tag = label.current[id];
      if(tag && !shown.has(id) && !tag.hidden){ tag.hidden = true; last.current[id] = null; }
    }
  });
  return null;
}

export default function HardwareScene({ mode, selected, records, choose, motion, cameraAction, reduced, fail, light, hover, setHover }) {
  const refs = useRef({});
  const bounds = useRef({});
  const label = useRef({});
  const want = useRef({});
  const progress = useRef(motion.current.target);
  const iso = useRef(mode==='isolate' ? 1 : 0);
  const faults = Object.fromEntries(records.map(r=>[r.component,r]));
  return <>
    <Canvas camera={{position:[5,7,12], fov:40, near:.06, far:100}} dpr={[1,1.5]}
      gl={{antialias:true}} style={{position:'absolute',inset:0}}>
      <color attach="background" args={[light?'#e4edf5':'#091321']} />
      <hemisphereLight args={['#f1faff','#6682aa',1.72]} />
      <directionalLight position={[-4,8,5]} intensity={2.2} />
      <directionalLight position={[3,3,-6]} color="#5ad8ff" intensity={2.1} />
      <directionalLight position={[5,-5,2]} intensity={1.05} />
      <Rig {...{refs,bounds,progress,iso,motion,cameraAction,selected,mode,reduced,fail}} />
      {Object.keys(layout).map(id=><Part key={id} fault={faults[id]}
        {...{id,progress,iso,refs,bounds,selected,mode,reduced,choose,hover,setHover,want}} />)}
      <Labels want={want} label={label} />
    </Canvas>
    {Object.keys(layout).map(id=><button key={id} type="button" hidden ref={el=>{label.current[id]=el;}}
      className={'part-pin '+(faults[id]?'fault '+faults[id].severity:'')+(selected===id?' picked':'')}
      onClick={()=>choose(id)}>{faults[id]?'⚠ ':''}{labels[id]}</button>)}
  </>;
}
