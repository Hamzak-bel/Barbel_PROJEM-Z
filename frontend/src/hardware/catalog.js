// Positions in model units. Soldered chips follow the main board.
export const parts = {
  DISPLAY: ['Ekran paneli','Görüntüyü ışığa dönüştürür.','Çizgiler, titreme veya karanlık görüntü.'],
  LID: ['Ekran kapağı','Paneli dış darbelerden korur.','Çatlak veya eğilme.'],
  BEZEL: ['Ekran çerçevesi','Panel kenarlarını sabitler.','Açıklık veya gevşeme.'],
  HINGES: ['Menteşeler','Ekranın açısını korur.','Sert açılma veya boşluk.'],
  KEYBOARD: ['Klavye','Tuş girişini iletir.','Tepkisiz veya tekrarlayan tuşlar.'],
  TOUCHPAD: ['Touchpad','İşaretçi hareketlerini algılar.','İmleç kayması veya tıklama sorunu.'],
  TOP_CASE: ['Üst kasa','Klavye ve bilek desteğini taşır.','Esneme veya çatlama.'],
  BOTTOM_CASE: ['Alt kasa','İç bileşenleri korur ve hava akışına alan sağlar.','Kırık tırnak veya tıkanmış ızgara.'],
  MOTHERBOARD: ['Anakart','Güç ve veri yollarını birleştirir.','Açılmama veya bağlantı kesintileri.'],
  CPU: ['İşlemci','Program komutlarını yürütür. Bu modelde lehimlidir.','Donma veya beklenmedik kapanma.'],
  GPU: ['Grafik yongası','Grafik işlemlerini yürütür. Bu modelde lehimlidir.','Görüntü bozulması veya grafik hataları.'],
  RAM: ['RAM','Çalışan uygulamaların geçici verilerini tutar.','Bellek hataları veya yeniden başlama.'],
  SSD: ['M.2 SSD','İşletim sistemi ve dosyaları saklar.','Disk algılanmaması veya okuma hataları.'],
  COOLING_SYSTEM: ['Soğutma fanı','Isınan havayı uzaklaştırır.','Aşırı ses veya ısınma.'],
  HEAT_PIPES: ['Isı boruları','Isıyı yongalardan radyatöre taşır.','Yük altında sıcaklık artışı.'],
  HEATSINK: ['Soğutucu blok','Isıyı kanatlara yayar.','Sıcaklık artışı ve performans düşüşü.'],
  BATTERY: ['Batarya','Taşınabilir enerji sağlar.','Şarj süresinin kısalması.'],
  WIFI_MODULE: ['Wi-Fi modülü','Kablosuz ağ iletişimini sağlar.','Ağların görünmemesi veya bağlantı kopması.'],
  SPEAKERS: ['Hoparlörler','Ses çıkışı sağlar.','Cızırtı veya tek kanaldan ses.'],
  POWER_CONNECTOR: ['Güç bağlantısı','Adaptör gücünü karta iletir.','Kesintili şarj.'],
  PORTS: ['Bağlantı portları','Harici cihazlarla veri alışverişi sağlar.','Bağlı cihazın algılanmaması.'],
  CABLES: ['Bağlantı kabloları','Bileşenler arasında sinyal taşır.','Aralıklı sinyal kaybı.'],
  OTHER: ['Diğer','Listede ayrı bir modeli bulunmayan parça.','Teknisyen notuna bakın.'],
};
export const severity = {LOW:'Düşük',MEDIUM:'Orta',HIGH:'Yüksek'};
export const actions = {INSPECTION:'İnceleme',REPAIR:'Onarım',REPLACEMENT:'Değişim',MAINTENANCE:'Bakım',NO_ACTION:'İşlem yok'};
export const labels = Object.fromEntries(Object.entries(parts).map(([k,v]) => [k,v[0]]));
export const isLaptop = type => /dizüstü|laptop|notebook/i.test(type || '');
