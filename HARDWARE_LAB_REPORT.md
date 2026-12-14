# Hardware Lab • teslim raporu

Dal feature/hardware-lab. Korunan taban 2f3a2ce, açıklamalı etiket v2.0-immersive-service-center. Main ile birleştirilmedi.

## Sunum akışı

1. Atölyede onarım masasında Enter ile genel modeli açın. Kaydırıcıyı hareket ettirin, RAM seçip odaklanın. Kapatınca robot aynı yerde kalır.
2. Teknisyen kendisine atanmış açık talepte listeden veya modelden bir parça seçer. Seviye, açıklama ve işlem doldurulur. Birden çok tespit birlikte kaydedilebilir.
3. Müşteri kendi talebini açar. Kayıtlı tespitler arasında gezinip ilgili parçaya odaklanır. Turuncu ve yüksek seviyede kırmızı etiketlerin yanında metin bulunur. Tahmini ve nihai maliyetler mevcut talebe aittir. Normal parça rengi test sonucu değildir.

## Görüntüleme

LabDialog, HardwareLab ve Inspector aynı seçim ve düzenleme akışını klasik menü, cihaz satırı, talep detayı ve atölye için paylaşır. catalog.js parça kimliklerini ve genel belirtileri taşır. 23 kimliğin 22’si layout.js ile çizilir. OTHER listede kalır. Dizüstü dışındaki cihazlarda parça listesi kullanılır.

ShellModel ve BoardModel kasa, ekran, PCB, çipler, bağlantılar, batarya ve soğutma grubunu üretir. HardwarePart geometrileri sahneye yerleştirir. HardwareScene kareler arası süreyle konumları hesaplar. Fazlar 87 ms aralıkla başlar. Tam ayrılma 1,45 s, birleşme 1,12 s, kamera geçişi yaklaşık 620 ms sürer. Üst kasa yana açılır, alt kasa aşağı ve öne çekilir. CPU ve GPU kartla hareket eder. Bu bir söküm kılavuzu değildir.

Viewer ve sahne gerektiğinde yüklenir. OrbitControls, sınırlı piksel oranı (1–1,5), tekrarlı geometri ve azaltılmış hareket tercihi kullanılır. Yeni paket eklenmedi. Vite gzip sonuçları HardwareLab JS 5,21 kB, HardwareScene 9,94 kB, ortak Three çekirdeği 101,73 kB ve renderer 88,90 kB. Bunlar dosya boyutlarıdır. FPS ölçülmedi.

## Veri ve yetki

Yeni kurulumda database/schema.sql, mevcut final sprint kurulumunda yedekten sonra database/migrations/003-component-diagnoses.sql kullanılır. İki kez uygulama başarılı. component_diagnoses tablosunda talep ve teknisyen dış anahtarları, talep ve bileşen için ortak benzersizlik, teknisyen ve güncelleme zamanı indeksi bulunur.

GET /api/requests/{id}/diagnoses müşteri sahibine veya atanan teknisyene diagnoses ve editable döndürür. PUT aynı yolda yalnız atanan teknisyenin açık, ödenmemiş talebinde çalışır. Örnek gövde aşağıdadır.

```json
{"diagnoses":[{"component":"SSD","severity":"MEDIUM","diagnosisNote":"Okuma sırasında bağlantı kesildi.","repairAction":"INSPECTION"}]}
```

ApiServlet → ComponentDiagnosisService → ComponentDiagnosisDao → JdbcComponentDiagnosisDao. Constructor ile verilen arayüz JDBC ayrıntılarını servisten ayırır. ComponentDiagnosis record, HardwareComponent, RepairAction ve DiagnosisSeverity tiplerini kullanır. ApiDtos.ComponentDiagnosisResponse mevcut talep JSON’unu genişletmeden ayrı cevap sağlar.

Kimlik oturumdan alınır. Not 1–1500 karakterdir. Tek pakette yinelenen bileşen reddedilir. Talep satırı kilitlenir ve uygunluk yeniden kontrol edilir. Parametreli SQL ve ortak transaction ile gönderilen parçalar eklenir veya güncellenir. Listede gönderilmeyen kayıtlar silinmez. Kapanmış ve ödenmiş talepler salt okunur. Mevcut tespit güncellenir, ayrı tespit revizyon günlüğü tutulmaz.

## Doğrulama

| Alan | Sonuç |
| --- | --- |
| Maven ve Tomcat | 11/11 geçti, atlanan yok. 56 sınıf sürümü 61 (Java 17). WAR üretildi ve Tomcat üzerinde API çalıştı. |
| API regresyonu | Sağlık, oturum, roller, cihaz/talep JSON, detay, çıkış geçti. 10 demo cihaz ve 12 demo talep. Müşteri verisi özeti önce ve sonra aynı. |
| Tespit API | Boş liste, iki bileşen, sabit kayıt kimliğiyle güncelleme, müşteri okuma ve yazma engeli, oturumsuz ve kapsam dışı erişim, geçersiz enum, not ve yinelenen bileşen kontrolü geçti. Zaman düzeltmesinden sonra yeni kaydın API tarihi sunucu saatinden 30 saniyeden az farklıydı. |
| Gerçek Edge oturumları | Geçici talepte teknisyen RAM ve SSD kaydetti. Müşteri yenileme sonrası iki işaret ve salt okunur detay gördü. Odak çalıştı. Test verileri temizlendi. Son sorguda 0 tespit ve 0 LABTEST/SPRINT cihazı vardı. |
| 3D ve klasik | Misafir E, konumun korunması ve hareketin sürmesi, müşteri menüsü ve cihazı, teknisyen istasyonu ve kuyruğu, monitörde liste doğrulandı. Ayrılma %100, elle %43, birleşme %0. X-Ray, odak, üst görünüm, sıfırlama ve yüzeyden üst kasa seçimi denendi. |
| Uyum | Java, SQL ve JS kimlikleri 23/3/5 eşleşti. Üretim derlemesi başarılı. 390, 768, 1366 px genişliklerinde laboratuvar taşması yok. İki tema denendi. WebGL kapatılınca RAM listeden seçildi. Son Edge kontrollerinde konsol hatası yok. |
| Belgeler | Sekiz SVG yüklendi. Bölüm bağlantıları, arama ve tema 360/768/1366 px çevrimdışı rehber testinde çalıştı. |

## Sınırlar

Masaüstünde otomatik Edge testleri kullanıldı. Fiziksel telefonda, çalışma sırasında WebGL bağlam kaybında ve tam ekran izin reddinde ayrıca test yapılmadı. Tüm açılarda etiket çakışması veya parçaların geometrik kesişmesi için otomatik garanti yoktur. Aynı parçaya eşzamanlı iki düzenleme için yük testi yapılmadı. Yerel SQL yedeğinin tablo ve bitiş bilgileri kontrol edildi, geri yükleme denenmedi.

## Git sırası

00a48db taban, a00c643 model, b7dbf86 kamera ve modlar, bbecaab kalıcılık, 3c15f33 editör, 3014066 zaman düzeltmesi, 7d7300d navigasyon, 5e33796 katman ve kamera iyileştirmesi. Son belge commit’i bu raporu ve HARDWARE_LAB_CHECKPOINT.md dosyasını içerir.
