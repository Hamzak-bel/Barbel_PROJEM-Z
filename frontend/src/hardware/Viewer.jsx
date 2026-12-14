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

// faults: the request's real diagnoses that have a model (OTHER excluded), in API order.
export default function Viewer({ selected, choose, records, faults, controller, light, request, step, showFault }) {
  const [failed,setFailed] = useState(()=>!supportsWorkshop());
  const [hover,setHover] = useState(null);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const fail = useCallback(()=>setFailed(true),[]);
  const { mode, motion, cameraAction, view, change } = controller;
  const isolate = mode==='isolate';
  const current = records.find(row=>row.component===selected);
  const index = faults.indexOf(current);
  // Fault focus = focus on a real diagnosis; focus on any other part is a manual inspection.
  const faultFocus = mode==='focus' && index>=0;
  const modelled = selected && selected!=='OTHER';
  const caption = isolate || mode==='focus';
  if (failed) return <p role="status">3D açılamadı. Bileşen listesi ve tespitler kullanılabilir.</p>;
  return <section className="viewer">
    <div className="lab-toolbar">
      <div className="lab-tools lab-scope" role="group" aria-label="Görünüm">
        <button aria-pressed={!caption} onClick={()=>change('normal',0)}>Tam cihaz</button>
        <button aria-pressed={faultFocus} disabled={!faults.length} onClick={showFault}
          title={faults.length ? 'Kayıtlı arızalı bileşene odaklan' : 'Arızalı bileşen henüz belirlenmedi'}>Arıza odağı</button>
        <button aria-pressed={isolate} disabled={!modelled} onClick={()=>change('isolate',1)}>Tek parça</button>
      </div>
      <div className="lab-tools lab-camera" role="group" aria-label="Kamera">
        {Object.entries(cameras).map(([id,text])=>
          <button key={id} onClick={()=>view(id)}>{text}</button>)}
        <button aria-pressed={mode==='focus' && !faultFocus} disabled={!modelled} onClick={()=>change('focus')}>Seçili parçaya yaklaş</button>
        <button onClick={()=>view('iso')}>Kamerayı sıfırla</button>
        {isolate && !reduced && <button onClick={()=>Object.assign(motion.current,{restart:true,snap:false,target:1})}>Animasyonu oynat</button>}
      </div>
    </div>
    {!faults.length && <p className="lab-fault-empty" role="status">
      {request ? 'Arızalı bileşen henüz belirlenmedi. Teknisyen tespiti kaydedildiğinde burada gösterilir.' : 'Genel inceleme · arıza kaydı yok.'}</p>}
    <div className={'lab-canvas'+(isolate?' isolated':'')+(caption && current?' fault-'+current.severity:'')} style={{cursor:hover?'pointer':'grab'}}>
      <Boundary fail={fail}><Suspense fallback={<p role="status">Model hazırlanıyor…</p>}>
        <Scene {...{mode,selected,records,choose,motion,cameraAction,reduced,fail,light,hover,setHover}} />
      </Suspense></Boundary>
      <button type="button" className="iso-skip" hidden ref={el=>{motion.current.skip=el;}}
        onClick={()=>{motion.current.snap=true;}}>Animasyonu geç</button>
      {caption && modelled && <div className="lab-caption" aria-live="polite">
        <small>{faultFocus ? 'Arıza odağı' : isolate ? 'Tek parça' : 'Bileşen incelemesi'}</small>
        <strong>{labels[selected]}</strong>
        {current ? <>
          <span className={current.severity}>⚠ {severity[current.severity]} · {actions[current.repairAction]}</span>
          <p title={current.diagnosisNote}>{current.diagnosisNote}</p>
        </> : <p>{request ? 'Bu parça için kayıtlı teknisyen tespiti yok.' : 'Genel inceleme · temsili model.'}</p>}
        {faults.length>1 && index>=0 && <nav aria-label="Arızalar arasında geçiş">
          <button type="button" onClick={()=>step(-1)} aria-label="Önceki arıza">‹</button>
          <span>{index+1} / {faults.length}</span>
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
