import { Component, lazy, Suspense, useCallback, useRef, useState } from 'react';
import { supportsWorkshop, useMedia } from '../immersive/ServiceCenter.jsx';

const Scene = lazy(()=>import('./HardwareScene.jsx'));
class Boundary extends Component {
  state = { failed:false };
  static getDerivedStateFromError() { return { failed:true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function Viewer({ selected, choose, records, controller, light }) {
  const [failed,setFailed] = useState(()=>!supportsWorkshop());
  const [hover,setHover] = useState(null);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const fail = useCallback(()=>setFailed(true),[]);
  const { mode, motion, cameraAction, view, change } = controller;
  if (failed) return <p role="status">3D açılamadı. Bileşen listesi ve tespitler kullanılabilir.</p>;
  return <section className="viewer">
    <div className="lab-tools">
      {Object.entries({iso:'İzometrik',front:'Ön',top:'Üst'}).map(([id,text])=>
        <button key={id} onClick={()=>view(id)}>{text}</button>)}
      <button onClick={()=>view('iso')}>Kamerayı sıfırla</button>
    </div>
    <div className="lab-canvas" style={{cursor:hover?'pointer':'grab'}}>
      <Boundary fail={fail}><Suspense fallback={<p role="status">Model hazırlanıyor…</p>}>
        <Scene {...{mode,selected,records,choose,motion,cameraAction,reduced,fail,light,hover,setHover}} />
      </Suspense></Boundary>
    </div>
    <label className="lab-slider">Ayrılma
      <input type="range" min="0" max="100" defaultValue={Math.round(motion.current.target*100)} ref={el=>{motion.current.slider=el;}}
        onInput={e=>change('exploded',Number(e.target.value)/100,true)} />
      <output ref={el=>{motion.current.output=el;}}>{Math.round(motion.current.target*100)}%</output>
    </label>
    <div className="lab-tools">
      <button aria-pressed={mode==='normal'} onClick={()=>change('normal',0)}>Birleştir</button>
      <button aria-pressed={mode==='exploded'} onClick={()=>change('exploded',1)}>Parçalarına Ayır</button>
      <button aria-pressed={mode==='xray'} onClick={()=>change('xray',0)}>X-Ray</button>
      <button disabled={selected==='OTHER'} onClick={()=>change('focus')}>Bileşene odaklan</button>
      {!!records.length && <button onClick={()=>change('fault',0)}>Arıza görünümü</button>}
    </div>
  </section>;
}

export function useViewer(hasFault) {
  const [mode,setMode] = useState(hasFault?'fault':'normal');
  const [cameraAction,setCameraAction] = useState({view:'iso'});
  const motion = useRef({target:0,snap:true});
  const view = angle => setCameraAction({view:angle});
  function change(next, target, snap=false) {
    if(target != null) Object.assign(motion.current,{target,snap});
    setMode(next);
    if (!snap) view('iso');
  }
  return { mode, motion, cameraAction, view, change };
}
