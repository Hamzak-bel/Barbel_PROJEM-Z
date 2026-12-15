import { useRef } from 'react';
import { createPortal } from 'react-dom';
import BrandLogo from './BrandLogo.jsx';

export function Receipt({ item, payment, technicianName, number, money }) {
  const dialog = useRef(null);
  const rows = [
    ['Talep', number], ['Müşteri', item.customerName], ['Cihaz', item.brand + ' ' + item.model],
    ['Seri numarası', item.serialNumber], ['Arıza', item.issueDescription],
    ['Yapılan işlem', item.repairNotes || 'İşlem notu girilmedi.'], ['Teknisyen', technicianName],
    ['Ödeme tarihi', new Date(payment.paidAt).toLocaleString('tr-TR')],
    ['İşlem referansı', payment.transactionReference], ['Nihai maliyet', money(payment.amount)],
  ];
  return <>
    <button className="button primary receipt-open" onClick={() => dialog.current.showModal()}>Makbuzu görüntüle</button>
    {createPortal(<dialog className="receipt" ref={dialog} aria-labelledby="receipt-title">
      <header><BrandLogo size={26} />BARBEL</header>
      <h2 id="receipt-title">Servis makbuzu</h2>
      <strong>DEMO — Mali Belge Değildir</strong>
      <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <footer>
        <button className="button" onClick={() => dialog.current.close()}>Kapat</button>
        <button className="button primary" onClick={() => window.print()}>Yazdır / PDF</button>
      </footer>
    </dialog>, document.body)}
  </>;
}
