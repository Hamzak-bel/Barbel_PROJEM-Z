import { useEffect, useState } from 'react';
import { apiRequest } from '../api/apiClient.js';
import '../styles/activity.css';

function useDetail(item, resource) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    setError('');
    setData(null);
    apiRequest(`/requests/${item.id}/${resource}`)
      .then(value => { if (current) setData(value); })
      .catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [item, resource]);
  return { data, setData, error, setError };
}

const date = value => new Date(value).toLocaleString('tr-TR');

export function History({ item, labels }) {
  const { data, error } = useDetail(item, 'history');
  return <section className="activity">
    <h3>İşlem geçmişi</h3>
    {error ? <p role="alert">{error}</p> : !data ? <p>Yükleniyor…</p> : !data.length
      ? <p>Güncel durum · {labels[item.status]}. Kayıtlı işlem geçmişi bulunmuyor.</p>
      : <ol>{data.map(event => <li key={event.id}>
        <strong>{event.previousStatus ? labels[event.previousStatus] + ' → ' : 'Talep açıldı · '}{labels[event.newStatus]}</strong>
        <time dateTime={event.createdAt}>{date(event.createdAt)}</time>
        {event.note && <p>{event.note}</p>}
      </li>)}</ol>}
  </section>;
}
