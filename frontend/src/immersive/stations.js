const both = ['USER', 'TECHNICIAN'];
export const stations = [
  { id:'login', name:'Servis kabul', action:'Cihaz kaydet veya talep oluştur', roles:['USER','GUEST'], x:-5.7, z:0, w:2.6, d:1.4 },
  { id:'devices', name:'Cihaz merkezi', action:'Cihazları ve talepleri aç', roles:['USER'], x:-5.4, z:-4.14, w:3.1, d:1.44 },
  { id:'bench', name:'Onarım', action:'Donanım Laboratuvarını Aç', roles:[...both,'ADMIN','GUEST'], x:0, z:-4.05, w:4.6, d:1.65 },
  { id:'control', name:'Kontrol merkezi', action:'İstatistikleri gör', roles:both, x:5.4, z:-4.14, w:3.1, d:1.44 },
  { id:'payment', name:'Ödeme', action:'Demo ödeme ve makbuzları aç', roles:['USER'], x:5.7, z:0, w:1.65, d:1.25 },
  { id:'history', name:'Servis geçmişi', action:'Talep geçmişini görüntüle', roles:both, x:4.6, z:3.7, w:1.9, d:1.1 },
  // The former tool cabinet, now the administrator desk. The server still checks the ADMIN role on every call.
  { id:'admin', name:'Yönetim masası', action:'Yönetici panelini aç', roles:['ADMIN'], x:-4.6, z:3.7, w:2.6, d:1.05 },
];

export function canOpen(station, user) {
  return Boolean(station?.roles.includes(user ? user.role : 'GUEST'));
}

/* Why a station is closed for the current visitor, in words the scene and map can show. */
export function lockReason(station, user) {
  if (!station || canOpen(station, user)) return '';
  if (station.roles.length === 1 && station.roles[0] === 'ADMIN') return 'Bu alan yönetici yetkisi gerektirir';
  const forUser = !station.roles.includes('TECHNICIAN');
  if (!user) return forUser ? 'Bu alan müşteri girişi gerektirir' : 'Bu alan giriş gerektirir';
  if (user.role === 'ADMIN') return 'Bu alan müşteri ve teknisyen işlemleri içindir; yönetim masasını kullanın';
  if (user.role === 'TECHNICIAN') return 'Bu alan müşteri hesabına özeldir';
  return 'Bu alan teknisyen erişimi gerektirir';
}
