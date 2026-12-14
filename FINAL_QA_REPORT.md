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
- Headless ortamda soğuk başlangıçta (ilk Vite derlemesi + CPU render) kamera yerleşmesi 8 sn'yi aşabildi; uygulama hatası değil, tekrar ölçümde tüm durumlar yerleşti.
- Etiket yerleşimi metin genişliğini karakter sayısından tahmin eder (DOM ölçümü yok); çok uzun etiketlerde birkaç piksel pay farkı olabilir.
- Masaüstü giriş öncesi tanıtım ekranı ve robotlu atölye bu düzeltme kapsamında değiştirilmedi.

## 8. Manuel doğrulama önerisi
Teknisyen olarak bir laptop talebinde RAM + SSD tespiti kaydedin → müşteri olarak açın → Arıza odağı'nın RAM'e, `›` ile SSD'ye gittiğini; tespiti olmayan başka bir laptop talebinde mesajın göründüğünü kontrol edin.
