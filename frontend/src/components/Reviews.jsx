import { useEffect, useState } from 'react';
import { apiRequest } from '../api/apiClient.js';
import '../styles/reviews.css';

const labels = ['Puan seçin', 'Çok kötü', 'Memnun kalmadım', 'Orta', 'Memnun kaldım', 'Çok memnun kaldım'];
const scores = [1, 2, 3, 4, 5];
const mean = rows => rows.length
  ? (rows.reduce((sum, row) => sum + row.rating, 0) / rows.length).toLocaleString('tr-TR', { maximumFractionDigits: 2 })
  : '—';
const day = date => new Date(date).toLocaleDateString('sv-SE');

function useReviews(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    apiRequest(url).then(result => { if (active) setData(result); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [url, retry]);
  const pending = error ? <div role="alert">{error} <button className="button" onClick={() => setRetry(retry + 1)}>Tekrar dene</button></div>
    : <p role="status">Değerlendirmeler yükleniyor…</p>;
  return { data, setData, pending };
}

function Card({ row }) {
  return <article className="review-box">
    <strong>{row.device} · #{row.requestId} {row.demo && <small> · DEMO</small>}</strong>
    <span className="muted">{row.technician} · {new Date(row.createdAt).toLocaleDateString('tr-TR')}</span>
    <b><span className="review-gold">{'★'.repeat(row.rating)}</span> {labels[row.rating]}</b>
    <div className="review-text">{row.comment || 'Yorum eklenmedi.'}</div>
  </article>;
}

export function CustomerReview({ id, notify }) {
  const url = '/requests/' + id + '/review';
  const { data, setData, pending } = useReviews(url);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!data) return pending;
  const row = data.reviews[0];
  async function save(event) {
    event.preventDefault();
    if (busy || !rating) return;
    setBusy(true);
    setError('');
    try {
      const comment = event.currentTarget.elements.comment.value;
      setData(await apiRequest(url, { method: row ? 'PUT' : 'POST', body: JSON.stringify({ rating, comment }) }));
      setEditing(false);
      notify(row ? 'Değerlendirmeniz güncellendi.' : 'Değerlendirmeniz kaydedildi. Teşekkürler!');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section className="review-box">
    <strong>Hizmet değerlendirmesi</strong>
    {editing ? <form onSubmit={save} className="review-form">
      <div className="review-stars" role="radiogroup" aria-label="Hizmet puanı" onMouseLeave={() => setHover(0)}>
        {scores.map(n => <label key={n} onMouseEnter={() => setHover(n)}>
          <input type="radio" name="rating" required checked={rating === n} disabled={busy}
            aria-label={n + ' yıldız · ' + labels[n]} onChange={() => setRating(n)} />
          <span className={n <= (hover || rating) ? 'review-gold' : ''}>★</span>
        </label>)}
      </div>
      <output>{labels[hover || rating]}</output>
      <label>Yorum (isteğe bağlı, en fazla 1000 karakter)
        <textarea name="comment" rows="3" maxLength={1000} defaultValue={row?.comment} disabled={busy} />
      </label>
      {error && <div role="alert">{error}</div>}
      <div><button className="button primary" disabled={!rating || busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>{' '}
        <button className="button" type="button" disabled={busy} onClick={() => setEditing(false)}>Vazgeç</button></div>
    </form> : <>
      {row && <Card row={row} />}
      <button className="button primary" onClick={() => {
        setRating(row?.rating || 0); setHover(0); setError(''); setEditing(true);
      }}>{row ? 'Değerlendirmeyi düzenle' : 'Hizmeti Değerlendir'}</button>
    </>}
  </section>;
}

export function ReviewDashboard({ admin }) {
  const { data, pending } = useReviews('/reviews');
  const [date, setDate] = useState('');
  const [score, setScore] = useState('');
  const [tech, setTech] = useState('');
  if (!data) return pending;
  const { reviews, completed } = data;
  if (!reviews.length) return <div className="review-box">Henüz değerlendirme yok. Tamamlanan servisler puanlandığında burada görünecek.</div>;
  const names = new Map(reviews.map(r => [String(r.technicianId), r.technician]));
  const rows = reviews.filter(r => (!date || day(r.createdAt) === date) &&
    (!score || r.rating === Number(score)) && (!tech || r.technicianId === Number(tech)));
  const counts = scores.map(n => rows.filter(r => r.rating === n).length);
  return <section className="review-form">
    {admin && <div className="review-grid">
      <label>Tarih<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      <label>Puan<select value={score} onChange={e => setScore(e.target.value)}>
        <option value="">Tüm puanlar</option>{scores.map(n => <option key={n} value={n}>{n} yıldız</option>)}
      </select></label>
      <label>Teknisyen<select value={tech} onChange={e => setTech(e.target.value)}>
        <option value="">Tüm teknisyenler</option>{[...names].map(([id, name]) => <option key={id} value={id}>{name} · #{id}</option>)}
      </select></label>
      <button className="button" onClick={() => { setDate(''); setScore(''); setTech(''); }}>Filtreleri temizle</button>
    </div>}
    <div className="review-grid" aria-live="polite">
      <div className="review-box">Ortalama puan<strong>★ {mean(rows)} / 5</strong></div>
      <div className="review-box">Değerlendirme sayısı<strong>{rows.length}</strong></div>
      {admin && <div className="review-box">Tüm tamamlanan servislerde katılım
        <strong>{(reviews.length / completed).toLocaleString('tr-TR', { style: 'percent', maximumFractionDigits: 1 })} · {reviews.length}/{completed}</strong></div>}
    </div>
    {!rows.length ? <p>Bu filtrelere uygun değerlendirme yok.</p> : <>
      {admin && <div className="review-grid">
        <div className="review-box"><strong>Puan dağılımı</strong>
          {scores.map(n => <div key={n} className="review-bar">{n} ★
            <div><i style={{ width: counts[n-1] / rows.length * 100 + '%' }} /></div>{counts[n-1]}</div>)}
        </div>
        <div className="review-box"><strong>Teknisyen ortalamaları</strong>
          {[...names].map(([id, name]) => {
            const group = rows.filter(r => r.technicianId === Number(id));
            return group.length > 0 && <div key={id}>{name} · #{id} — ★ {mean(group)} ({group.length})</div>;
          })}
        </div>
      </div>}
      <strong>Son değerlendirmeler</strong>
      <div className="review-grid">{rows.map(row => <Card key={row.requestId} row={row} />)}</div>
    </>}
  </section>;
}
