import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiRequest } from '../api/apiClient.js';

const HardwareLab = lazy(()=>import('./HardwareLab.jsx'));

export function LabDialog({ close, ...props }) {
  const dialog = useRef(null);
  const [saving,setSaving] = useState(false);
  const [dirty,setDirty] = useState(false);
  const [warning,setWarning] = useState('');
  useEffect(()=>{
    const node = dialog.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  function leave() {
    if (saving || (dirty && !window.confirm('Kaydedilmemiş tespitler silinsin mi?'))) return;
    close();
  }
  async function fullscreen() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await dialog.current.querySelector('.lab-surface').requestFullscreen();
    } catch { setWarning('Tam ekran kullanılamıyor. Mevcut görünüm korunuyor.'); }
  }
  return createPortal(<dialog className="hardware-dialog" aria-label="Donanım Laboratuvarı" ref={dialog}
    onCancel={e=>{e.preventDefault();leave();}}>
    <div className="lab-surface">
      <header><strong>Donanım Laboratuvarı</strong>
        <button onClick={fullscreen}>Tam ekran</button>
        <button className="lab-close" disabled={saving} onClick={leave}>Kapat</button>
      </header>
      {warning && <p role="status">{warning}</p>}
      <Suspense fallback={<p role="status">Laboratuvar hazırlanıyor…</p>}>
        <HardwareLab {...props} {...{saving,setSaving,dirty,setDirty}} />
      </Suspense>
    </div>
  </dialog>,document.body);
}

export function LabButton({ children, className = 'button lab-open', ...props }) {
  const [open,setOpen] = useState(false);
  return <>
    <button type="button" className={className} onClick={()=>setOpen(true)}>{children}</button>
    {open && <LabDialog {...props} close={()=>setOpen(false)} />}
  </>;
}

export function DiagnosisSummary({ item, technician, status }) {
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  useEffect(()=>{
    let current = true;
    apiRequest('/requests/'+item.id+'/diagnoses')
      .then(value=>{if(current) setData(value);})
      .catch(e=>{if(current) setError(e.message);});
    return ()=>{current=false;};
  },[item]);
  return <section className="activity diagnosis-summary">
    <h3>Donanım arıza tespiti</h3>
    {error ? <p role="alert">{error}</p> : !data ? <p>Yükleniyor…</p> :
      data.diagnoses.length ? <p>{data.diagnoses.length} bileşen için tespit kaydedildi.</p> :
        <p>Arıza bilgisi henüz girilmedi.</p>}
    {(technician || !!data?.diagnoses.length) &&
      <LabButton item={item} status={status} onSaved={setData} technician={technician}>
        {technician ? 'Donanım Arıza Tespiti' : '3D Arızayı Görüntüle'}
      </LabButton>}
  </section>;
}
