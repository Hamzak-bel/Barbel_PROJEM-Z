import { Receipt } from './Receipt.jsx';
import { useEffect, useState, useRef } from 'react';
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
const ACTOR_ROLES = { USER: 'Müşteri', TECHNICIAN: 'Teknisyen', ADMIN: 'Yönetici' };

export function History({ item, labels }) {
  const { data, error } = useDetail(item, 'history');
  return <section className="activity">
    <h3>İşlem geçmişi</h3>
    {error ? <p role="alert">{error}</p> : !data ? <p>Yükleniyor…</p> : !data.length
      ? <p>Güncel durum · {labels[item.status]}. Bu talep için kayıtlı durum değişikliği yok; geçmiş, kayıt tutulmaya başlandıktan sonraki işlemleri gösterir.</p>
      : <ol>{data.map(event => <li key={event.id}>
        <strong>{!event.previousStatus ? 'Talep açıldı · ' + labels[event.newStatus]
          : event.previousStatus === event.newStatus ? 'Teknisyen değişti · ' + labels[event.newStatus]
          : labels[event.previousStatus] + ' → ' + labels[event.newStatus]}</strong>
        <time dateTime={event.createdAt}>{date(event.createdAt)}</time>
        {event.actorName && <span className="activity-actor">{event.actorName} · {ACTOR_ROLES[event.actorRole] || event.actorRole}</span>}
        {event.note && <p>{event.note}</p>}
      </li>)}</ol>}
  </section>;
}

/** Demo payment of a request. Only the customer (canPay) sees the payment button; staff only read it. */
export function PaymentPanel({ item, canPay, notify, money, number }) {
  const { data, setData, error, setError } = useDetail(item, 'payment');
  const confirm = useRef(null);
  const [pending, setPending] = useState(false);
  const payment = data?.payment;
  const eligible = item.status === 'TAMAMLANDI' && item.finalCost != null;

  async function pay() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const result = await apiRequest(`/requests/${item.id}/payment`, {
        method: 'POST', body: JSON.stringify({ amount: item.finalCost }),
      });
      if (!confirm.current) return;
      setData(result);
      notify('Demo ödeme kaydedildi. Gerçek para aktarılmadı.');
    } catch (e) {
      setError(e.message);
    } finally {
      confirm.current?.close();
      setPending(false);
    }
  }

  return <section className="activity" aria-busy={pending}>
    <h3>Demo ödeme</h3>
    {error && <p role="alert">{error}</p>}
    {payment?.paymentStatus === 'PAID' ? <>
      <strong>Ödendi · {money(payment.amount)}</strong>
      <p>{date(payment.paidAt)} · {payment.transactionReference}</p>
      <p>Simülasyon kaydıdır. Gerçek para aktarılmadı.</p>
      <Receipt item={item} payment={payment} technicianName={data.technicianName} number={number} money={money} />
    </> : payment ? <>
      <p>Ödenmedi · {eligible ? money(item.finalCost) : 'Ödeme için servis tamamlanmalı ve nihai tutar belirlenmelidir.'}</p>
      {canPay && eligible && <>
        <button className="button primary" disabled={pending} aria-busy={pending} onClick={() => confirm.current.showModal()}>Demo Ödeme Yap</button>
        <dialog ref={confirm} aria-labelledby="demo-title" onCancel={e => { if (pending) e.preventDefault(); }}>
          <h3 id="demo-title">{number} · {item.brand} {item.model}</h3>
          <strong>{money(item.finalCost)}</strong>
          <p>Bu bir eğitim simülasyonudur. Gerçek para transferi yapılmaz.</p>
          <button className="button" disabled={pending} onClick={() => confirm.current.close()}>Vazgeç</button>
          <button className="button primary" disabled={pending} aria-busy={pending} onClick={pay}>{pending ? 'Kaydediliyor…' : 'Demoyu onayla'}</button>
        </dialog>
      </>}
    </> : !error && <p>Yükleniyor…</p>}
  </section>;
}
