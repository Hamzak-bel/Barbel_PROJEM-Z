import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/apiClient.js';
import { Feedback } from '../components/Feedback.jsx';
import { parts, labels, severity, actions, isLaptop } from './catalog.js';
import Viewer, { useViewer } from './Viewer.jsx';
import Inspector from './Inspector.jsx';
import './hardware-lab.css';

export default function HardwareLab({ item, devices=[], requests=[], initialDevice, status, statuses, ...props }) {
  const [choice,setChoice] = useState(initialDevice ? 'd'+initialDevice.id : '');
  const request = item || requests.find(r=>'r'+r.id===choice);
  const device = request || devices.find(d=>'d'+d.id===choice);
  function switchItem(e) {
    if (props.dirty && !window.confirm('Kaydedilmemiş tespitler silinsin mi?')) return;
    props.setDirty(false);
    setChoice(e.target.value);
  }
  return <>
    {!item && !!(devices.length+requests.length) && <label className="lab-selector">İnceleme
      <select value={choice} onChange={switchItem} disabled={props.saving}>
        <option value="">Genel dizüstü bilgisayar modeli</option>
        {requests.map(r=><option value={'r'+r.id} key={'r'+r.id}>SR-{r.id} · {r.brand} {r.model} · {statuses?.[r.status] || r.status}</option>)}
        {devices.map(d=><option key={'d'+d.id} value={'d'+d.id}>{d.brand} {d.model} · {d.serialNumber} · Genel inceleme</option>)}
      </select>
    </label>}
    <LoadLab key={item?.id || choice} {...props} item={request} device={device} status={status || statuses?.[request?.status]} />
  </>;
}

function LoadLab({ item, ...props }) {
  const [data,setData] = useState(item ? null : { diagnoses:[], editable:false });
  const [error,setError] = useState('');
  useEffect(()=>{
    if (!item) return;
    let mounted = true;
    apiRequest('/requests/'+item.id+'/diagnoses')
      .then(result=>{if(mounted)setData(result);})
      .catch(e=>{if(mounted)setError(e.message);});
    return ()=>{mounted=false;};
  },[item?.id]);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Tespitler yükleniyor…</p>;
  return <Workspace {...props} {...{item,data,setData}} />;
}

function Workspace({ item, device, status, technician, data, setData, onSaved, saving, setSaving, setDirty }) {
  const records = data.diagnoses;
  const editable = technician && data.editable;
  const supported = !device || isLaptop(device.deviceType);
  // Customers opening a real diagnosis see the first modelled faulty part on its own.
  const shown = records.find(row=>row.component!=='OTHER');
  const isolateFirst = !technician && supported && !!shown;
  const [selected,setSelected] = useState((isolateFirst ? shown : records[0])?.component || 'DISPLAY');
  const [drafts,setDrafts] = useState({});
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [flat,setFlat] = useState(!supported || matchMedia('(max-width: 700px)').matches);
  const savingRef = useRef(false);
  const controller = useViewer(isolateFirst ? 'isolate' : records.length>0 ? 'fault' : 'normal');
  const current = records.find(row=>row.component===selected);
  const light = document.documentElement.dataset.theme === 'light';
  function choose(id) {
    setSelected(id);
    if (id==='OTHER' && ['focus','isolate'].includes(controller.mode)) controller.change('normal',0);
  }
  function focus(record, keep) {
    if (!record) return;
    choose(record.component);
    if (supported && record.component!=='OTHER') {
      setFlat(false);
      if (!keep) controller.change('focus');
    }
  }
  function step(direction) {
    // Stepping inside the single-part view keeps it (modelled parts only); the camera re-frames the next part.
    const keep = controller.mode==='isolate';
    const list = keep ? records.filter(row=>row.component!=='OTHER') : records;
    if (!list.length) return;
    const index = list.indexOf(current);
    focus(list[(Math.max(index,0)+direction+list.length)%list.length], keep);
  }
  function edit(change) {
    const next={...drafts};
    if(change) next[selected]=change;
    else delete next[selected];
    setDrafts(next);
    setDirty(Object.keys(next).length>0);
  }
  async function save() {
    if(!editable || savingRef.current) return;
    const diagnoses = Object.values(drafts);
    const invalid = diagnoses.find(d=>!d.diagnosisNote.trim() || !d.severity || !d.repairAction);
    if(invalid) {
      choose(invalid.component);
      setError(labels[invalid.component]+' için seviye, açıklama ve işlem girin.');
      return;
    }
    savingRef.current=true;
    setSaving(true);
    setError('');
    try {
      const result=await apiRequest('/requests/'+item.id+'/diagnoses',{method:'PUT',body:JSON.stringify({diagnoses})});
      setData(result);
      onSaved?.(result);
      setDrafts({});
      setDirty(false);
      setNotice('Donanım tespitleri kaydedildi.');
      controller.change('fault',0);
    } catch(e) { setError(e.message); }
    finally { savingRef.current=false; setSaving(false); }
  }
  return <div className="lab-grid">
    <aside className="lab-parts">
      <h2>{device ? device.brand+' '+device.model : 'Dizüstü bilgisayar'}</h2>
      {device && <p>{device.deviceType} · {device.serialNumber}</p>}
      {item && <strong>SR-{item.id} · {status || item.status}</strong>}
      <h3>Bileşenler</h3>
      <div className="part-list">{Object.keys(parts).map(id=>{
        const row=records.find(record=>record.component===id);
        return <button key={id} data-part={id} aria-pressed={selected===id} onClick={()=>choose(id)}>
          {labels[id]} {drafts[id] ? <small>Taslak</small> : row && <small className={row.severity}>⚠ {severity[row.severity]}</small>}
        </button>;
      })}</div>
    </aside>
    <main className="lab-main">
      <div className="lab-tools">
        {supported && <button onClick={()=>setFlat(!flat)}>{flat?'3D modeli aç':'2D liste'}</button>}
        {records.length>0 && <>
          {records.length>1 && <button onClick={()=>step(-1)}>Önceki arıza</button>}
          {supported && <button onClick={()=>focus(current || records[0])}>Arızaya Odaklan</button>}
          {records.length>1 && <button onClick={()=>step(1)}>Sonraki arıza</button>}
        </>}
      </div>
      {!flat && supported ? <Viewer {...{selected,choose,records,controller,light,step}} request={!!item} /> :
        <div className="lab-flat">
          <h2>{supported?'Bileşen listesi':'Bu cihaz türü için 3D model bulunmuyor.'}</h2>
          {records.map(row=><button key={row.id} onClick={()=>choose(row.component)}>
            ⚠ {labels[row.component]} · {severity[row.severity]} · {actions[row.repairAction]}
          </button>)}
          {!records.length && <p>İncelemek için listeden bir bileşen seçin.</p>}
        </div>}
      <p>{supported && 'Temsili model · Ayrılma bir söküm talimatı değildir. '}Otomatik teşhis yapılmaz. Kayıt olmayan parçaların test edildiği varsayılmaz.</p>
      {selected==='OTHER' && <p>Diğer bileşenin model üzerinde sabit bir konumu yoktur.</p>}
    </main>
    <aside className="lab-inspector">
      <Inspector {...{selected,current,item,editable,edit,saving}} draft={drafts[selected]} />
      {editable && <button className="button primary save-diagnoses" disabled={saving || !Object.keys(drafts).length}
        onClick={save}>{saving?'Kaydediliyor…':'Tespitleri kaydet ('+Object.keys(drafts).length+')'}</button>}
      {technician && item && !editable && <p>Bu talebin tespitleri salt okunur.</p>}
      <Feedback error={error} notice={notice} dismiss={setNotice} />
    </aside>
  </div>;
}
