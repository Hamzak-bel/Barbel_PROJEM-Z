# Final QA Raporu — Hardware Lab V2 kritik düzeltmeler

Tarih: 2026-12-14 · Dal: `feature/hardware-lab-v2` · Backend, SQL, API sözleşmeleri, `package.json` değişmedi. Push/merge yapılmadı.

## 1. Bulunan kök nedenler ve düzeltmeler

| Sorun | Kök neden | Düzeltme (dosya) |
|---|---|---|
| Arıza odağı her cihazda ekran paneline gidiyor | Tespit yoksa `selected` sabit `'DISPLAY'` başlatılıyordu; "Arıza odağı" gerçek tespit yerine o anki manuel seçime (`change('focus')`) odaklanıyordu. Veritabanında hiç tespit olmadığından her cihazda ekran seçiliydi. | Hedef yalnız gerçek `ComponentDiagnosis` kayıtlarından (modeli olanlar, OTHER hariç) seçilir. Kayıt yoksa seçim `null`, buton devre dışı, "Arızalı bileşen henüz belirlenmedi" mesajı. (`HardwareLab.jsx`, `Viewer.jsx`, `Inspector.jsx`) |
| Arıza odağı / manuel inceleme karışık | Tek `focus` modu iki amaca hizmet ediyordu | "Arıza odağı" (gerçek tespit, `‹ n/N ›` geçişi) ve "Seçili parçaya yaklaş" (manuel) ayrı butonlar; başlık kutusu "ARIZA ODAĞI" / "BİLEŞEN İNCELEMESİ" / "TEK PARÇA" diye ayırır. |
| Kamera yanlış hedef | Odak kamerası parçanın grup orijinine bakıyordu; mesafe sabit 12 / 5.6 | Hedef = parçanın Box3 geometrik merkezi; mesafe kutu köşelerinin yatay+dikey FOV'a izdüşümünden (×1.6 bağlam). (`HardwareScene.jsx`) |
| Kamera geçişinde takılma | Hareket atlandığında (`snap`, reduced-motion) ilerleme tek karede bitiyor, kamera takip süresi uzatılmıyordu → karışım yarıda donuyordu | Herhangi bir hareket sürdükçe kamera takibi ≥0.32 sn devam eder ve son karede tam hedefe oturur. |
| Normal modda her seçimde kamera sıfırlanıyor | Kamera efekti `selected`'a bağımlıydı | Seçim yalnız odak/tek parça modunda kamerayı hareket ettirir. |
| Odakta diğer arızalar da parlıyor | Soluk parçalara da arıza emissive'i uygulanıyordu | Odakta yalnız odaklanan parça vurgulanır; bağlam %14 opak ve nötr. |
| 3D etiketler üst üste biniyor | Her parça kendi etiketini bağımsız gösteriyordu | Parçalardan sonra çalışan tek yerleşim geçişi: önceliğe göre (seçili > hover > yüksek arıza > arıza > diğer) yerleştirir, çakışanı 30/60 px yukarı kaldırır (uzun bağlantı çizgisi), yine sığmazsa gizler. Tuval dışına taşan etiket gösterilmez. |
| Butonlar birbirine değiyor | Ardışık `.lab-tools` satırları arasında dikey boşluk 0 | Gruplanmış araç çubuğu (Görünüm / Kamera), `gap: 10px 18px`; mod butonları ayrı satır. (`hardware-lab.css`) |
| 768 px'te 3D alanı 363 px'e sıkışıyor | ≤1050 px'te 2 sütun (285 px panel) | ≤900 px tek sütun → 768 px'te 662 px tuval. |
| Yatay liste kaydırma çubuğu butonlara değiyor | Kaydırma çubuğu için pay yok | `padding-bottom`, `scrollbar-gutter: stable`, snap. |
| Seçim menüsü / başlık taşması | `min-width` eksik, başlık sarılabiliyordu | Menü `min-width:0` + ellipsis; başlık tek satır, Tam ekran/Kapat `flex:none`. Diyalogda `overflow-x: hidden`. |

Cihaz değiştirildiğinde `LoadLab` anahtar ile yeniden kurulur: seçim, mod, kamera ve sahne sıfırlanır (test: SR-12 → SR-11 → SR-10 geçişlerinde önceki seçim taşınmadı).

## 2. Test yöntemi
Headless Microsoft Edge (SwiftShader WebGL, geçici profil) + Chrome DevTools Protocol betiği; yeni paket yok. Kamera doğrulaması için sahne, her yerleşmiş kamera hareketinden sonra tuvale `data-view` yazar: hedef, parçanın geometrik merkezi ve parçanın 8 köşesinin kadraj içinde olup olmadığı (`inView`).

## 3. Sonuçlar — SİMÜLE veri (yalnız test tarayıcısı, DB'ye yazılmadı)
Simülasyon: `GET /requests/12/diagnoses` → RAM, SSD, COOLING_SYSTEM, BATTERY, MOTHERBOARD, DISPLAY (çoklu); `GET /requests/11/diagnoses` → BATTERY (tekli). Notlar "SİMÜLE TEST VERİSİ" etiketlidir.

| Senaryo | Müşteri | Teknisyen |
|---|---|---|
| Arıza odağı RAM / SSD / Fan / Batarya / Anakart / Ekran: doğru parça seçili, hedef = geometrik merkez (±0.02), parça tamamen kadrajda | 6/6 ✅ | 6/6 ✅ |
| Çoklu arızada `›` ile sırayla geçiş, sayaç `n / 6` | ✅ | ✅ |
| Manuel parça (Klavye) → "Bileşen incelemesi", Arıza odağı basılı değil; tekrar Arıza odağı → RAM | ✅ | ✅ |
| Arıza odağı → Tek parça geçişi yerleşiyor | ✅ | ✅ |
| Tekli arıza (SR-11 Batarya) | ✅ (varsayılan tek parça, odak doğru) | ✅ (varsayılan arıza görünümü, odak doğru) |
| Varsayılan görünüm | Tek parça (ilk gerçek arıza) | Arıza görünümü (değişmedi) |

## 4. Sonuçlar — GERÇEK veritabanı (mock yok)
- Veritabanında hiçbir talepte tespit kaydı yok (salt okunur API sorgusu, 15 talep, iki rol).
- SR-12, SR-11, SR-10 × müşteri + teknisyen: seçim yok, "Arızalı bileşen henüz belirlenmedi" mesajı, Arıza odağı devre dışı, rastgele arızalı parça gösterilmiyor ✅ (önceden ekran paneline odaklanıyordu).
- Genel inceleme: "Genel inceleme · arıza kaydı yok." ✅
- `node backend/scripts/api-regression.mjs`: ✅ 10 cihaz, 12 demo talep, 3/3/2/3/1. Demo verisi değişmedi.

## 5. Responsive (parçalara ayrılmış görünüm, en kalabalık etiket durumu)
360, 390, 540, 768, 1024, 1366, 1920 px × koyu ve açık tema = 14 kombinasyon:

| Ölçüt | Önce | Sonra |
|---|---|---|
| Birbirine değen/çakışan buton çifti | 768–1920 px'te 8–12 | 0 |
| Çakışan 3D etiket | 1–3 | 0 |
| Görünür alan dışına taşan kontrol | yok (liste hariç) | 0 |
| Sayfa/diyalog yatay kaydırması | yok | yok |
| Tam ekran / Kapat ekranda | ✅ | ✅ |
| Seçim menüsü ekranda | ✅ | ✅ |
| Liste kaydırma çubuğu–buton boşluğu | ~0 | 10–25 px |
| 3D alan (768 px) | 363×510 | 662×510 |

Ekran görüntüleriyle 360/768/1366 koyu ve 390 açık tema görsel olarak kontrol edildi.

## 6. Build ve konsol
- `npm --prefix frontend run build` ✅
- Konsol: yeni hata yok. Yalnız beklenen `/api/auth/me` ve test betiğinin kendi `/auth/logout` çağrısından 401 kayıtları, `favicon.ico` 404 (önceden var).

## 7. Bilinen eksikler / test edilmeyenler
- Gerçek veritabanında **arızalı** kayıtla uçtan uca test yapılamadı (DB'de kayıt yok; demo verisini bozmamak için yazılmadı). Arızalı senaryoların tamamı simüle veriyle doğrulandı.
- Fiziksel mobil cihaz, dokunmatik orbit, gerçek GPU'da FPS.
- Headless ortamda soğuk başlangıçta (ilk Vite derlemesi + CPU render) kamera yerleşmesi 8 sn'yi aşabildi. **Düzeltme (son rötuş turu):** bunun bir kısmı gerçek bir hataydı — uzun karelerde kamera hedefe varmadan durabiliyordu; bkz. bölüm 9.2.
- Etiket yerleşimi metin genişliğini karakter sayısından tahmin eder (DOM ölçümü yok); çok uzun etiketlerde birkaç piksel pay farkı olabilir.
- Masaüstü giriş öncesi tanıtım ekranı ve robotlu atölye bu düzeltme kapsamında değiştirilmedi.

## 8. Manuel doğrulama önerisi
Teknisyen olarak bir laptop talebinde RAM + SSD tespiti kaydedin → müşteri olarak açın → Arıza odağı'nın RAM'e, `›` ile SSD'ye gittiğini; tespiti olmayan başka bir laptop talebinde mesajın göründüğünü kontrol edin.

---

# Son rötuşlar — BARBEL marka, giriş görseli, atölye gündüz modu, demo arıza verisi

Tarih: 2026-12-14 · Dal: `feature/hardware-lab-v2` · Backend kodu, şema, migration'lar, API ve `package.json` değişmedi. Push/merge yapılmadı.

## 9. Kök nedenler ve düzeltmeler

### 9.1 Görsel / marka
| Sorun | Kök neden | Düzeltme |
|---|---|---|
| Giriş görselinin arkasında beyaz panel | `technician-repair.jpeg` beyaz zeminli; arkasındaki aura degradesi açık renkli (`#e6f7ff` merkez) ve görsel `multiply` ile bu açık zemine basılıyordu | `technician-repair-cutout.png`: yalnız kenara bağlı beyaz zemin şeffaflaştırıldı (camgöbeği hologram pusu yarı saydam parıltı olarak kaldı, figür/masa opak). Aura koyu camgöbeği ışık havuzu; görselde rim-light + temas gölgesi. Açık temada da kutu kalmaması için %7 altı alfa sıfırlandı. |
| Logoların arkasında beyaz kutu | `logo.png` aslında beyaz zeminli JPEG (alfa yok); beyaz karo üstünde gösteriliyordu | `logo-mark.png`: logo kırpıldı, beyaz → alfa dönüşümü (oran korunur). Ortak `BrandLogo` bileşeni; B çevresinde ölçülü `drop-shadow` parıltısı (açık temada yumuşak gölge + hafif mavi hale). `logo.png` orijinal haliyle duruyor (favicon). |
| "Servis Masası" kalıntıları | Sidebar, giriş öncesi tanıtım başlığı ve 3D atölye tabelası eski adı taşıyordu | Görünen tüm marka alanları **logo + BARBEL**: giriş ekranı, tanıtım ekranı, sidebar (müşteri/teknisyen), üst bar breadcrumb, 3D atölye üst barı, atölye duvar tabelası (logo canvas dokusuna çizilir), makbuz başlığı. Teknik tanımlayıcılar (`servis-masasi-theme` localStorage anahtarı, paket/sınıf adları, endpoint'ler) bilinçli olarak değiştirilmedi. |

### 9.2 Atölye gündüz modu ve Hardware Lab
| Sorun | Kök neden | Düzeltme |
|---|---|---|
| Atölyede gündüz modu çalışmıyor | Tema yalnız HTML arayüzüne uygulanıyordu; `ServiceCenter` temayı 3D sahneye hiç iletmiyordu, sahne renkleri/ışıkları sabit kodluydu, atölye üst bar/harita/ipucu stilleri de sabit koyuydu | `day` bilgisi `WorkshopScene → WorkshopEnvironment / IndustrialDetails`'e iletilir: açık arka plan, güçlü hemisfer + sıcak güneş ışığı, pişmiş vertex renklerinin açık atölye tonuna karıştırılmış kopyası (`daylight()`), koyu tonlu tabela yazıları, hafif zemin gölgeleri. Üst bar, istasyon haritası ve ipuçları için açık tema stilleri. Gece görünümü değişmedi. |
| Müşteri tek parça sinematiği sürerken "Arıza odağı"na basınca kamera bazen yarı yolda kalıyordu | Uzun bir karede (`dt ≥ 0.32 s`: yavaş GPU, kısılmış sekme) geçiş süresi parçalar hâlâ hareket ederken tükeniyordu; sonraki karede ne hareket ne süre kalmadığı için hedefe tam oturtan son kare hiç çalışmıyordu | Parçalar hareket ettiği sürece geçiş süresi en az 0.32 sn tutulur; son kare her zaman hedefe oturur. 8× CPU yavaşlatmasıyla önce yeniden üretildi (r38 fan: hedef `[-3.85,1.99,-1.14]`, merkez `[-4.28,2.03,-1.27]`), düzeltme sonrası 12/12 doğru. |
| Teknisyen panelinde "Tespitleri kaydet" butonu form alanıyla üst üste görünüyordu | Yapışkan (sticky) buton devre dışıyken genel `opacity:.5` ile yarı saydam oluyor, altından kayan alanlar içinden görünüyordu; ayrıca genel "meşgul" halkası boş durumda da gösteriliyordu | Buton her durumda opak, altında panel renginde şerit; meşgul halkası yalnız kayıt sürerken (`aria-busy`). |

## 10. Eklenen demo veri (`database/demo-data.sql`)
Ayrı `DEMO-LAB-2026-` seri öneki: API regresyonunun kontrol ettiği 10 `DEMO-SM` cihaz / 12 talep yapısı aynen korunur. Tekrar çalıştırılabilir: cihaz seri no, talep cihaz+açıklama, tespit (talep, bileşen) ile kontrol edilir; hiçbir kayıt silinmez/güncellenmez.

| Cihaz | Talep durumu | Bileşen tespitleri (seviye · işlem) |
|---|---|---|
| Dell Latitude 5420 | İncelemede | Menteşeler (Yüksek · Onarım), Klavye aşınması (Orta · Değişim), Touchpad (Düşük · İnceleme) |
| HP EliteBook 840 G8 | Onarımda | Soğutma fanı gürültü/toz (Yüksek · Bakım), Batarya %58 (Orta · Değişim) |
| MSI Modern 15 | İncelemede | RAM temassızlığı (Yüksek · Onarım), SSD sağlık (Orta · Değişim), Wi-Fi modülü (Düşük · İnceleme) |
| Lenovo IdeaPad 5 15 | İncelemede | Güç soketi gevşek (Yüksek · Onarım), Ekran paneli çizgi (Orta · Değişim) |

Yerel veritabanına uygulandı (2 kez çalıştırıldı): 4 cihaz, 4 talep, 10 tespit eklendi; ikinci çalıştırmada sayılar değişmedi. Veritabanında önceden bulunan 2 tespit kaydına dokunulmadı.
Aşınma 3D modelde fiziksel çizik olarak çizilmez; doğru bileşen seçilir/odaklanır ve teknisyen açıklaması başlık kutusunda ve inspector'da gösterilir.

## 11. Test sonuçları (gerçek veritabanı, mock yok)
Headless Edge + CDP, SwiftShader WebGL.

| Kontrol | Sonuç |
|---|---|
| Giriş ekranı 390/768/1024/1366/1920 × koyu/açık: logo yüklü, şeffaf, karo yok, marka metni BARBEL, çakışma 0, yatay kaydırma yok, illüstrasyon cut-out (blend: normal) | 10/10 ✅ |
| Tanıtım ekranı koyu/açık: logo + BARBEL | 2/2 ✅ |
| Müşteri ve teknisyen paneli 5 genişlik × 2 tema: sidebar logo + BARBEL, breadcrumb (≥1051 px), çakışma 0, "Servis Masası" metni 0 | 20/20 ✅ |
| Atölye (ziyaretçi + müşteri) gece → gündüz → gece: ortalama parlaklık 39 → 210 → 39, sahne anında değişiyor; üst bar logo + BARBEL | ✅ |
| Hardware Lab yeni 4 laptop, teknisyen: Arıza odağı + `›` ile 10 bileşen; hedef = geometrik merkez, parça tamamen kadrajda; Menteşe ve Klavye kendi bölgelerine odaklanıyor | 10/10 ✅ |
| Aynı akış müşteri (başlangıç: tek parça sinematiği) | 10/10 ✅ (düzeltme öncesi 7/10) |
| Tek parça görünümü yerleşmesi (8 durum) | 8/8 ✅ |
| Lab düzeni (3 arızalı talep) 390/768/1024/1366/1920 × koyu/açık: değen buton 0, taşan kontrol 0, etiket çakışması 0, yatay kaydırma yok | 10/10 ✅ |
| Önceki simüle çoklu arıza regresyonu (müşteri + teknisyen, 6 bileşen) | 12/12 ✅ |
| `node backend/scripts/api-regression.mjs` | ✅ 10 demo cihaz, 12 demo talep, 3/3/2/3/1 |
| `npm --prefix frontend run build` | ✅ |
| Konsol | Son çalıştırmalarda hata yok (beklenen `/api/auth/me` 401 hariç) |

## 12. Bilinen eksikler
- `Cannot read properties of undefined (reading 'id')` istisnası ilk marka testinde 3 kez görüldü (önceki turun başlangıç ölçümünde de 1 kez). Yığın izi kaydı açıkken yapılan sonraki 4 tam test turunda tekrar oluşmadı; kaynağı belirlenemedi. Çok sayıda dosya değişikliğinden hemen sonraki ilk çalıştırmada görüldüğü için Vite modül yenilemesiyle ilgili olabilir, ancak bu doğrulanmadı.
- Maven testleri çalıştırılmadı: backend kodu bu turda değişmedi; API regresyonu çalıştırıldı.
- Fiziksel mobil/tablet cihaz ve gerçek GPU'da test yapılmadı; atölye mobilde zaten kapalı (klasik görünüm).
- Hardware Lab penceresinin kendi başlığında logo yok (başlık "Donanım Laboratuvarı"; marka metni içermediği için eklenmedi).
- Aşınma/çizik gibi yüzey kusurları 3D modelde görselleştirilmez (bkz. bölüm 10).
## 13. Eski demo taleplere bileşen tespitleri
`database/demo-data.sql` sonuna eklendi; yerel veritabanına uygulanmadan önce yedek alındı: `database/backups/servis_db-before-demo-diagnoses-20261214.sql` (git'e girmez, `.gitignore`).
Talepler seri no + tam şikâyet metniyle eşleşir (id'ye bağlı değil); yalnız eksik (talep, bileşen) kayıtları eklenir. Durum mantığı: ATANDI → ön kontrol (İnceleme), TAMAMLANDI → yapılmış işlem, ONARILAMADI → onarılmayan bulgular (İşlem yok).

| Talep | Cihaz · durum | Tespitler |
|---|---|---|
| SR-8 | Huawei MateBook D16 · Atandı | RAM (Orta), Grafik yongası (Yüksek), Anakart (Düşük) |
| SR-18 | Huawei MateBook D16 · Tamamlandı | SSD (Yüksek · Değişim), Soğutma fanı (Düşük · Bakım) |
| SR-9 | Lenovo ThinkPad E14 · Atandı | Klavye, Menteşeler (uygulamada girilmiş mevcut kayıtlar korundu), + Batarya eskimesi (Düşük) |
| SR-19 | Lenovo ThinkPad E14 · Onarılamadı | Anakart (Yüksek), İşlemci (Orta), Soğutma fanı (Orta) — İşlem yok |
| SR-10 | ASUS TUF Gaming A15 · Atandı | Wi-Fi modülü (Orta), Kablolar/anten (Düşük), USB portu (Düşük) |
| SR-11 | Acer Aspire 5 · İncelemede | Soğutma fanı (Yüksek · Bakım), Soğutucu/termal macun (Orta · Bakım), Isı boruları (Düşük) |
| SR-12 | Apple MacBook Air M2 · İncelemede | Batarya (Yüksek), Güç bağlantısı (Orta), Anakart şarj devresi (Düşük) |
| SR-13 | Apple iPhone 13 · İncelemede | Ekran paneli (Yüksek · Değişim), Ekran flex kablosu (Orta) |
| SR-14 | HP LaserJet M404dn · Onarımda | Diğer: besleme silindirleri (Yüksek · Değişim), Sensör kablosu (Düşük) |
| SR-15 | LG UltraGear 27GN800 · Onarımda | Bağlantı kablosu (Yüksek · Onarım), DisplayPort (Orta), Panel (Düşük) |
| SR-16 | Samsung Galaxy A55 · Tamamlandı | Batarya (Yüksek · Değişim), Şarj portu (Düşük · Bakım) |
| SR-17 | Samsung Galaxy Tab S9 · Tamamlandı | Depolama (Düşük · İnceleme), Batarya kalibrasyonu (Düşük · Bakım) |

Veritabanı: tespit 12 → 41 (+29); ikinci çalıştırmada değişmedi. Cihaz (17), talep (19), ödeme (1), talep durumları ve demo dışı talepler (SR-4/5/7) değişmedi.
Toplam demo: **14 cihaz, 16 servis talebi, 41 donanım tespiti** (yalnız uygulamada girilmiş 2 kayıt seed'den farklı metinlidir).

Test (gerçek veritabanı, müşteri + teknisyen): 7 laptop talebinde başlangıç seçimi, Arıza odağı + `›` ile her tespit (geometrik merkez, tamamen kadrajda) ve Tek parça yerleşmesi; 5 laptop dışı talepte 2D liste ("3D model bulunmuyor") ve doğru kayıt sayısı → **78/78 ✅**. `api-regression.mjs` ✅ (10/12, 3/3/2/3/1).
`reading 'id'` istisnası bu turun ilk test çalıştırmasında 2 kez daha görüldü (yığın izi boş); tekrar ve sıfır profilli 2 çalıştırmada oluşmadı. Kaynağı hâlâ belirlenemedi.