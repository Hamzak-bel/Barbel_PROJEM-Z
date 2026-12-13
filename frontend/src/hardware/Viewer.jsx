import { Component, lazy, Suspense, useCallback, useRef, useState } from 'react';
import { supportsWorkshop, useMedia } from '../immersive/ServiceCenter.jsx';
import { labels, severity, actions } from './catalog.js';

const Scene = lazy(()=>import('./HardwareScene.jsx'));
class Boundary extends Component {
  state = { failed:false };
  static getDerivedStateFromError() { return { failed:true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const cameras = {iso:'İzometrik',front:'Ön',top:'Üst',back:'Arka'};

export default function Viewer({ selected, choose, records, controller, light, request, step }) {
  const [failed,setFailed] = useState(()=>!supportsWorkshop());
  const [hover,setHover] = useState(null);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const fail = useCallback(()=>setFailed(true),[]);
  const { mode, motion, cameraAction, view, change } = controller;
  const isolate = mode==='isolate';
  const current = records.find(row=>row.component===selected);
  const modelled = records.filter(row=>row.component!=='OTHER');
  const index = modelled.indexOf(current);
  if (failed) return <p role="status">3D açılamadı. Bileşen listesi ve tespitler kullanılabilir.</p>;
  return <section className="viewer">
    <div className="lab-tools lab-scope" role="group" aria-label="Görünüm kapsamı">
      <button aria-pressed={!isolate && mode!=='focus'} onClick={()=>change('normal',0)}>Tam cihaz</button>
      <button aria-pressed={mode==='focus'} disabled={selected==='OTHER'} onClick={()=>change('focus')}>Arıza odağı</button>
      <button aria-pressed={isolate} disabled={selected==='OTHER'} onClick={()=>change('isolate',1)}>Tek parça</button>
    </div>
    <div className="lab-tools">
      {Object.entries(cameras).map(([id,text])=>
        <button key={id} onClick={()=>view(id)}>{text}</button>)}
      <button onClick={()=>view('iso')}>Kamerayı sıfırla</button>
      {isolate && !reduced && <button onClick={()=>Object.assign(motion.current,{restart:true,snap:false,target:1})}>Animasyonu oynat</button>}
    </div>
    <div className={'lab-canvas'+(isolate?' isolated'+(current?' fault-'+current.severity:''):'')} style={{cursor:hover?'pointer':'grab'}}>
      <Boundary fail={fail}><Suspense fallback={<p role="status">Model hazırlanıyor…</p>}>
        <Scene {...{mode,selected,records,choose,motion,cameraAction,reduced,fail,light,hover,setHover}} />
      </Suspense></Boundary>
      <button type="button" className="iso-skip" hidden ref={el=>{motion.current.skip=el;}}
        onClick={()=>{motion.current.snap=true;}}>Animasyonu geç</button>
      {isolate && <div className="iso-caption" aria-live="polite">
        <strong>{labels[selected]}</strong>
        {current ? <>
          <span className={current.severity}>⚠ {severity[current.severity]} · {actions[current.repairAction]}</span>
          <p title={current.diagnosisNote}>{current.diagnosisNote}</p>
        </> : <p>{request ? 'Bu parça için kayıtlı teknisyen tespiti yok.' : 'Genel inceleme · temsili model.'}</p>}
        {modelled.length>1 && index>=0 && <nav aria-label="Arızalar arasında geçiş">
          <button type="button" onClick={()=>step(-1)} aria-label="Önceki arıza">‹</button>
          <span>{index+1} / {modelled.length}</span>
          <button type="button" onClick={()=>step(1)} aria-label="Sonraki arıza">›</button>
        </nav>}
      </div>}
    </div>
    {!isolate && <label className="lab-slider">Ayrılma
      <input type="range" min="0" max="100" defaultValue={Math.round(motion.current.target*100)} ref={el=>{motion.current.slider=el;}}
        onInput={e=>change('exploded',Number(e.target.value)/100,true)} />
      <output ref={el=>{motion.current.output=el;}}>{Math.round(motion.current.target*100)}%</output>
    </label>}
    <div className="lab-tools">
      <button aria-pressed={mode==='exploded'} onClick={()=>change('exploded',1)}>Parçalarına Ayır</button>
      <button aria-pressed={mode==='xray'} onClick={()=>change('xray',0)}>X-Ray</button>
      {!!records.length && <button aria-pressed={mode==='fault'} onClick={()=>change('fault',0)}>Arıza görünümü</button>}
    </div>
  </section>;
}

// Modes: normal, exploded, xray, fault, focus and isolate (one part alone, centred and framed).
export function useViewer(initial='normal') {
  const [mode,setMode] = useState(initial);
  const [cameraAction,setCameraAction] = useState({view:'iso'});
  // An initial isolate view plays the short cinematic once; later mounts open directly.
  const motion = useRef(initial==='isolate' ? {target:1,snap:false,restart:true} : {target:0,snap:true});
  const view = angle => setCameraAction({view:angle});
  function change(next, target, snap=false) {
    if(target != null) Object.assign(motion.current,{target,snap});
    setMode(next);
    if (!snap) view('iso');
  }
  return { mode, motion, cameraAction, view, change };
}
