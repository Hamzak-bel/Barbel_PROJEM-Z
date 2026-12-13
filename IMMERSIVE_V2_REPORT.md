# Servis Masası • Immersive Service Center V2

V1 dalı ve açıklamalı `v1.0-immersive-login` etiketi 0240495a6b80bc370c69a389769dd94963e65ea0 üzerindedir. Yerel ve uzak kimlikler doğrulandı. Çalışma dalı `feature/immersive-login-v2`. Main ve önceki yedekler değiştirilmedi.

## Kullanım

Klasik girişten sonra ana listelerdeki **3D Atölye Modu** düğmesini kullanın. Düzenleme ekranında açık bir formu kaybetmemek için önce listeye dönün. WASD veya yön tuşlarıyla ilerleyin. E yakındaki istasyonu açar. Nesneye veya mini harita altındaki istasyon adına da tıklayabilirsiniz. Tekerlek yakınlaştırır. Esc önce açık paneli kapatır, sonra klasik görünüme döner. Oturumu kapat ayrı bir işlemdir.

| İstasyon | Erişim ve veri |
|---|---|
| Servis kabul | Misafire LoginPage, müşteriye UserDevices ile mevcut cihaz ve talep formları |
| Cihaz merkezi | Müşterinin devices listesinden seçim, deviceId ile süzülen yetkili talepler ve RequestDetail |
| Onarım | Teknisyenin atanmış RequestList kuyruğu ve mevcut durum, not, maliyet formu |
| Kontrol merkezi | İki rol için API’nin izin verdiği talepler üzerinde buildRequestStats, RequestMetrics ve StatusDonut |
| Ödeme | Müşterinin TAMAMLANDI ve nihai tutarı belirlenmiş talepleri. RequestDetail içindeki PaymentPanel ödeme kaydına göre onay veya Receipt gösterir |
| Servis geçmişi | Her iki rolün erişebildiği talep detayında gerçek History. Kayıt yoksa mevcut durum ve boş geçmiş açıklaması |

## Entegrasyon

App.jsx oturum, veri ve mevcut form işleyicilerini yönetmeye devam eder. ServiceCenter.jsx hem misafir hem oturumlu görünümü sunar. stations.js rol izinlerini ve koordinatları paylaşır. Yetkisiz seçimler kontrol edilir. Güvenlik sınırı sunucudaki rol ve sahiplik denetimidir. Yeni endpoint, SQL veya bağımlılık yok. Mevcut API istemcisi, ödeme ve geçmiş kodu değişmedi.

WorkshopEnvironment ve IndustrialDetails atölye bölümlerini, giriş kapısını, bankoyu, kabloları, elektronik bileşenleri, cihaz dolabını, araçları, ekranları, ışık ve havalandırmayı kodla oluşturur. Sabit parçalar birleştirildi. 48 zemin çizgisi tek instanced mesh kullanır. ServiceRobot hızla eğilir, gözleri hareket eder. StationMap konum işaretini ref üzerinden günceller. WorkshopScene yakınlık ve fare seçimini işler. Panel açılırken hareket durur. Kamera hedefe geçtikten sonra render döngüsü duraklar. Hareket azaltma ve görünmeyen sekme davranışı korundu.

## Performans

Vite 8 üretim derlemesi geçti. Paket ayırma öncesinde V2 atölye dosyası 938,50 kB idi. vite.config.js içinde Three çekirdeği ile çizici ayrıldı. Uyarı sınırı değiştirilmedi.

| JavaScript | kB | gzip kB |
|---|---:|---:|
| Ana uygulama | 271,62 | 84,54 |
| WorkshopScene | 195,95 | 62,78 |
| three-renderer | 365,02 | 88,90 |
| three-core | 383,11 | 101,73 |

500 kB uyarısı kalktı. Üç dosya toplamda 944,08 kB, gzip ile 253,41 kB. Ayırma toplamı biraz artırdı. Avantajı motor dosyalarının ayrı önbelleğe alınabilmesidir. Vite preview üzerinde Edge kaynak listesinde doğrudan giriş ve müşteri panelinde sıfır, atölye açıldığında üç 3D dosyası görüldü. FPS ve fiziksel GPU benchmark ölçümü yapılmadı.

## Doğrulama

- Edge başsız tarayıcı ve yerel API ile müşteri, teknisyen ve misafir akışları denendi. Giriş varsayılan olarak klasik paneli açtı. Mod geçişinde yeniden parola gerekmedi. Atölyeden oturum kapatma geçti.
- Misafir için yalnız servis kabul açıktı. Kişisel cihaz veya talep isteği görülmedi. E gerçek formu açtı. Müşteri onarıma mini harita ve klavyeyle giremedi. Teknisyen kabul, cihaz ve ödeme istasyonlarını açamadı.
- Müşteri cihaz ve talep formuna ulaştı. ThinkPad seçimi ilgili taleplere filtrelendi. Ödeme onayı açılıp iptal edildi. Teknisyen atanan talep ve nihai maliyet alanına ulaştı. İki rolün istatistik ve geçmiş panelleri açıldı.
- Fareyle 3D banko seçimi, robot hareketi, mini harita konum değişimi, açık panelde hareketin durması, Esc ve klasik dönüş doğrulandı. WebGL kapalıyken misafir formu ve oturumlu klasik ekran çalıştı.
- 768, 1024, 1366 ve 1920 px genişliklerde tema değiştirilerek sayfa ve üst çubuk taşması ölçüldü. Yatay taşma yoktu. 390 px genişliğe geçildiğinde 3D kaldırıldı ve oturum korundu.
- V1’deki geçici konsol hataları V2 testlerinde, iki paralel tarayıcı akışında ve teknisyen kontrol panelinin art arda açılıp kapatılmasında tekrarlanmadı. Önceki hatanın kök nedeni kesinleştirilemedi.
- Node API regresyonu geçti. Oturum, rol, JSON, 10 demo cihaz, 12 demo talep ve dağılım doğrulandı. Müşteri yanıt özeti önceki değerle aynı. 0240495 tabanına göre backend, database, paket dosyaları ve API istemcisi için Git farkı yok.
- Veri yazılmadı. Yerel ödeme ve geçmiş tablolarında satır yoktu. Bu turda ödeme tamamlama, makbuz üretimi, dolu geçmiş ve teknisyen güncellemesini kaydetme denenmedi. Arayüz ve mevcut regresyon kontrolleri kapsamlı yetki testi yerine geçmez.

## Commit sırası

e3d76c5 güvenli taban · 2b1a220 ortak ekranlar · 34ee016 oturumlu mod · 3e11bf6 ortam ve robot · ccd7639 harita · c52caac kamera · 7a9e84c paket ayrımı. Son kayıt rapor ve checkpoint dosyalarını içerir. Manuel inceleme bekleniyor.
