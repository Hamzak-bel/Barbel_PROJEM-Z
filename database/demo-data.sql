-- Servis Masası presentation demo records.
-- Safe to re-run: device serials are unique and request inserts are checked against
-- the matching demo device, technician and complete issue description.
-- Does not create accounts, delete rows, change the schema or include credentials.
USE servis_db;

-- The existing Demo Kullanıcı and Demo Teknisyen accounts must be initialized first.
-- Devices are tied to the existing demo customer account.
INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Dizüstü bilgisayar', 'Huawei', 'MateBook D16', 'DEMO-SM-2026-001'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-001');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Dizüstü bilgisayar', 'Lenovo', 'ThinkPad E14', 'DEMO-SM-2026-002'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-002');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Dizüstü bilgisayar', 'ASUS', 'TUF Gaming A15', 'DEMO-SM-2026-003'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-003');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Dizüstü bilgisayar', 'Acer', 'Aspire 5', 'DEMO-SM-2026-004'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-004');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Dizüstü bilgisayar', 'Apple', 'MacBook Air M2', 'DEMO-SM-2026-005'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-005');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Akıllı telefon', 'Apple', 'iPhone 13', 'DEMO-SM-2026-006'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-006');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Akıllı telefon', 'Samsung', 'Galaxy A55', 'DEMO-SM-2026-007'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-007');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Tablet', 'Samsung', 'Galaxy Tab S9', 'DEMO-SM-2026-008'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-008');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Yazıcı', 'HP', 'LaserJet M404dn', 'DEMO-SM-2026-009'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-009');

INSERT INTO devices (owner_user_id, device_type, brand, model, serial_number)
SELECT u.id, 'Monitör', 'LG', 'UltraGear 27GN800', 'DEMO-SM-2026-010'
FROM users u
WHERE u.email = 'kullanici@servis.local' AND u.role = 'USER'
  AND NOT EXISTS (SELECT 1 FROM devices d WHERE d.serial_number = 'DEMO-SM-2026-010');

-- 3 ATANDI: notları/maliyetleri boş bırakılır; henüz incelenmemiştir.
INSERT INTO service_requests (device_id, technician_id, issue_description, status)
SELECT d.id, t.id, 'Cihaz açılıyor ancak ekrana görüntü gelmiyor. Harici monitörde de görüntü alınamıyor.', 'ATANDI'
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-001'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Cihaz açılıyor ancak ekrana görüntü gelmiyor. Harici monitörde de görüntü alınamıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status)
SELECT d.id, t.id, 'Klavyenin bazı tuşları basmıyor; özellikle E, R ve boşluk tuşu aralıklı çalışıyor.', 'ATANDI'
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-002'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Klavyenin bazı tuşları basmıyor; özellikle E, R ve boşluk tuşu aralıklı çalışıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status)
SELECT d.id, t.id, 'Wi-Fi bağlantısı birkaç dakikada bir kesiliyor ve yeniden bağlanması gerekiyor.', 'ATANDI'
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-003'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Wi-Fi bağlantısı birkaç dakikada bir kesiliyor ve yeniden bağlanması gerekiyor.');

-- 3 İNCELEMEDE: ilk tespit girilmiş, onarım yapılmış gibi gösterilmez.
INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, estimated_cost)
SELECT d.id, t.id, 'Cihaz yoğun kullanımda aşırı ısınıyor ve bazen kendiliğinden kapanıyor.', 'İNCELEMEDE',
       'Soğutma çıkışında hava akışının düşük olduğu gözlendi. Fan ve soğutucu bloğun ayrıntılı kontrolü sürüyor.', 1800.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-004'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Cihaz yoğun kullanımda aşırı ısınıyor ve bazen kendiliğinden kapanıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, estimated_cost)
SELECT d.id, t.id, 'Batarya adaptör takılıyken dolmuyor; cihaz yalnızca adaptör bağlıyken çalışıyor.', 'İNCELEMEDE',
       'Adaptör çıkışı normal ölçüldü. Batarya sağlığı ve şarj devresi test ediliyor; kesin parça ihtiyacı henüz belirlenmedi.', 3200.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-005'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Batarya adaptör takılıyken dolmuyor; cihaz yalnızca adaptör bağlıyken çalışıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, estimated_cost)
SELECT d.id, t.id, 'Telefonun dokunmatik ekranı özellikle alt kenarda dokunuşları algılamıyor.', 'İNCELEMEDE',
       'Ekran panelinde dokunmatik algılama kesintisi tespit edildi. Panel ve bağlantı flex kablosu kontrol ediliyor.', 5900.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-006'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Telefonun dokunmatik ekranı özellikle alt kenarda dokunuşları algılamıyor.');

-- 2 ONARIMDA: işlem başlamış, nihai maliyet henüz kaydedilmemiştir.
INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, repair_notes, estimated_cost)
SELECT d.id, t.id, 'Yazıcı birkaç sayfa bastıktan sonra kâğıdı giriş bölümünde sıkıştırıyor.', 'ONARIMDA',
       'Besleme silindirlerinde aşınma ve kâğıt yolunda toz birikimi görüldü.',
       'Kâğıt yolu temizlendi; besleme silindirleri değiştiriliyor. Test baskıları devam ediyor.', 2400.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-009'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Yazıcı birkaç sayfa bastıktan sonra kâğıdı giriş bölümünde sıkıştırıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, repair_notes, estimated_cost)
SELECT d.id, t.id, 'Monitörde özellikle yüksek yenileme hızında kısa süreli görüntü titremesi oluyor.', 'ONARIMDA',
       'Farklı kablo ve kaynakla yapılan kontrolde güç kartı bağlantısında kararsızlık belirlendi.',
       'Güç kartı bağlantıları yenileniyor; uzun süreli görüntü ve sıcaklık testi sürüyor.', 2900.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-010'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Monitörde özellikle yüksek yenileme hızında kısa süreli görüntü titremesi oluyor.');

-- 3 TAMAMLANDI: teşhis, yapılan işlem, tahmini ve nihai maliyet kayıtlıdır.
INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, repair_notes, estimated_cost, final_cost)
SELECT d.id, t.id, 'Telefonun bataryası kısa sürede tükeniyor ve bekleme sırasında olağandışı güç kaybı yaşanıyor.', 'TAMAMLANDI',
       'Batarya kapasitesi üretici sınırının altına düşmüş; arka planda olağandışı güç tüketimi görülmemiştir.',
       'Batarya yenilendi, şarj döngüsü ve bekleme tüketimi testleri tamamlandı.', 4200.00, 3950.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-007'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Telefonun bataryası kısa sürede tükeniyor ve bekleme sırasında olağandışı güç kaybı yaşanıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, repair_notes, estimated_cost, final_cost)
SELECT d.id, t.id, 'Tablet açılış sırasında hata veriyor ve başlangıç ekranında uzun süre takılı kalıyor.', 'TAMAMLANDI',
       'Sistem güncellemesi kesintiye uğradığı için açılış bölümü bozulmuş; depolama testi normal sonuçlanmıştır.',
       'Kurtarma ortamından sistem yazılımı onarıldı ve cihazın açılış/uyku testleri tamamlandı.', 3100.00, 2850.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-008'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Tablet açılış sırasında hata veriyor ve başlangıç ekranında uzun süre takılı kalıyor.');

INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, repair_notes, estimated_cost, final_cost)
SELECT d.id, t.id, 'Bilgisayar normalden yavaş çalışıyor; uygulamalar açılırken uzun süre bekliyor.', 'TAMAMLANDI',
       'Depolama sürücüsünde sağlık uyarısı ve başlangıçta gereksiz çalışan yazılımlar tespit edildi.',
       'SSD yenilendi, sistem başlangıç girdileri düzenlendi ve performans kontrolü yapıldı.', 3600.00, 3450.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-001'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Bilgisayar normalden yavaş çalışıyor; uygulamalar açılırken uzun süre bekliyor.');

-- 1 ONARILAMADI: ekonomik/yedek parça gerekçesi açık, inceleme bedeli kaydedilmiş.
INSERT INTO service_requests (device_id, technician_id, issue_description, status, diagnosis, repair_notes, estimated_cost, final_cost)
SELECT d.id, t.id, 'Cihaz açıldıktan kısa süre sonra kapanıyor; fan sesi normalden yüksek geliyor.', 'ONARILAMADI',
       'Anakart güç devresinde çok katmanlı hasar ve işlemci çevresinde sıvı teması korozyonu tespit edildi.',
       'Anakart onarımı için gerekli yedek parça temin edilemiyor ve onarım maliyeti cihazın güncel değerini aşıyor. Cihaz onarılamadı; yalnızca arıza tespit bedeli alındı.', 6800.00, 350.00
FROM devices d JOIN users t ON t.email = 'teknisyen@servis.local' AND t.role = 'TECHNICIAN'
WHERE d.serial_number = 'DEMO-SM-2026-002'
  AND NOT EXISTS (SELECT 1 FROM service_requests r WHERE r.device_id=d.id AND r.technician_id=t.id AND r.issue_description='Cihaz açıldıktan kısa süre sonra kapanıyor; fan sesi normalden yüksek geliyor.');
