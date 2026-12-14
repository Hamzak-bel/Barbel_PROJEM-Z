const both = ['USER', 'TECHNICIAN'];
export const stations = [
  { id:'login', name:'Servis kabul', action:'Cihaz kaydet veya talep oluştur', roles:['USER','GUEST'], x:-5.7, z:0, w:2.6, d:1.4 },
  { id:'devices', name:'Cihaz merkezi', action:'Cihazları ve talepleri aç', roles:['USER'], x:-5.4, z:-4.14, w:3.1, d:1.44 },
  { id:'bench', name:'Onarım', action:'Donanım Laboratuvarını Aç', roles:[...both,'GUEST'], x:0, z:-4.05, w:4.6, d:1.65 },
  { id:'control', name:'Kontrol merkezi', action:'İstatistikleri gör', roles:both, x:5.4, z:-4.14, w:3.1, d:1.44 },
  { id:'payment', name:'Ödeme', action:'Demo ödeme ve makbuzları aç', roles:['USER'], x:5.7, z:0, w:1.65, d:1.25 },
  { id:'history', name:'Servis geçmişi', action:'Talep geçmişini görüntüle', roles:both, x:4.6, z:3.7, w:1.9, d:1.1 },
];

export function canOpen(station, user) {
  return Boolean(station?.roles.includes(user ? user.role : 'GUEST'));
}

/* Why a station is closed for the current visitor, in words the scene and map can show. */
export function lockReason(station, user) {
  if (!station || canOpen(station, user)) return '';
  const forUser = !station.roles.includes('TECHNICIAN');
  if (!user) return forUser ? 'Bu alan müşteri girişi gerektirir' : 'Bu alan giriş gerektirir';
  if (user.role === 'TECHNICIAN') return 'Bu alan müşteri hesabına özeldir';
  return 'Bu alan teknisyen erişimi gerektirir';
}
