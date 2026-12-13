# Hardware Lab

Dal feature/hardware-lab. Taban 2f3a2ce, etiket v2.0-immersive-service-center.


- 1. V2 yerel ve uzak 2f3a2ce ile eşleşti. Etiket gönderildi. Yerel yedek database/backups/before-hardware-lab-20261214-001520.sql. Beş tablo ve tamamlanma satırı doğrulandı. API başlangıç testi 10 demo cihaz ve 12 talep ile geçti.

- 2. Temsili bilgisayarın 21 grubu, kaplama ve elektronik ayrıntıları ile 24 kanatlı fan hazır. HardwarePart modül derlemesi başarılı. Sahne incelemesi entegrasyondan sonra.

- 3. Viewer, OrbitControls, kademeli hareket, X-Ray, odak ve arıza modülleri derlendi. API ve görsel entegrasyon sırada.

- 4. 003-component-diagnoses iki kez uygulandı. WAR Tomcat’e dağıtıldı. Maven 11/11 geçti. GET ve PUT gerçek oturum, iki bileşen, güncelleme, doğrulama, yetki ve temizlik kontrolü başarılı.

- 5. Ortak dialog ve tespit paneli bağlandı. Geçici kayıtla Edge teknisyen RAM + SSD yazma, müşteri yenileme, iki renkli etiket ve salt okunur odak testi başarılı. Geçici veri temizlendi. Zaman dilimi görsel kontrolde tekrar sınanacak.

- 5a. MySQL TIMESTAMP okuması Unix milisaniyesine çevrildi. Taze API tespitinin sunucu zamanı ile farkı 30 saniyeden az. Geçici satırlar temizlendi.

- 6. Misafir E, müşteri cihaz ve menü, teknisyen atölye laboratuvarı ve servis kuyruğu test edildi. Robot aynı konumda kaldı ve kapanınca hareket etti. Monitörde 2D liste açıldı.

- 7. 22 model grubu ve OTHER eşleşmesi doğrulandı. Edge 390/768/1366 px, iki tema, WebGL kapalı liste, yüzey seçimi, %100 → %43 → %0 hareketi geçti. Vite üretim derlemesi başarılı.

- 8. Maven 11/11, Java 17 WAR, üretim derlemesi, API regresyonu, enum eşlemesi ve çevrimdışı belgeler geçti. Demo verisi özeti aynı. Test sınırları HARDWARE_LAB_REPORT.md içinde.
