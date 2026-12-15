import { parts, severity, actions } from './catalog.js';

function money(value) {
  return value == null ? 'Belirlenmedi' : new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'}).format(value);
}

export default function Inspector({ selected, current, draft, editable, item, edit, saving }) {
  // Nothing is preselected when there is no diagnosis: a part is never assumed to be faulty.
  if (!selected) return <>
    <h2>Bileşen seçilmedi</h2>
    {item && <p className="lab-fault-empty">Arızalı bileşen henüz belirlenmedi.</p>}
    <p>{editable ? 'Tespit eklemek için listeden veya modelden bir bileşen seçin.' : 'Bilgi için listeden veya modelden bir bileşen seçin.'}</p>
    {item && <dl><dt>Tahmini tutar</dt><dd>{money(item.estimatedCost)}</dd>
      <dt>Nihai tutar</dt><dd>{money(item.finalCost)}</dd></dl>}
  </>;
  const [name, description, symptoms] = parts[selected];
  const fields = draft || { component:selected, severity:current?.severity || '',
    diagnosisNote:current?.diagnosisNote || '', repairAction:current?.repairAction || '' };
  const update = e => edit({...fields,[e.target.name]:e.target.value});
  return <>
    <h2>{name}</h2>
    <p>{description}</p>
    <h3>Genel belirtiler</h3><p>{symptoms}</p>
    {item && <>
      <h3>Teknisyen tespiti</h3>
      {current ? <div className="diagnosis-record">
        <strong className={current.severity}>⚠ {severity[current.severity]} · {actions[current.repairAction]}</strong>
        <p>{current.diagnosisNote}</p>
        <small>Tespit · {new Date(current.createdAt).toLocaleString('tr-TR')}</small>
        {current.createdAt!==current.updatedAt && <small>Güncelleme · {new Date(current.updatedAt).toLocaleString('tr-TR')}</small>}
      </div> : <p>Arıza bilgisi henüz girilmedi.</p>}
      <dl><dt>Tahmini tutar</dt><dd>{money(item.estimatedCost)}</dd>
        <dt>Nihai tutar</dt><dd>{money(item.finalCost)}</dd></dl>
    </>}
    {editable && <fieldset disabled={saving}>
      <legend>{current?'Tespiti güncelle':'Tespit ekle'}</legend>
      <label>Arıza seviyesi<select name="severity" value={fields.severity} onChange={update}>
        <option value="">Seçin</option>{Object.entries(severity).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></label>
      <label>Teknisyen açıklaması<textarea name="diagnosisNote" rows="4" maxLength={1500} value={fields.diagnosisNote} onChange={update} /></label>
      <label>Planlanan işlem<select name="repairAction" value={fields.repairAction} onChange={update}>
        <option value="">Seçin</option>{Object.entries(actions).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></label>
      {draft && <button onClick={()=>edit(null)}>Taslağı geri al</button>}
    </fieldset>}
  </>;
}
