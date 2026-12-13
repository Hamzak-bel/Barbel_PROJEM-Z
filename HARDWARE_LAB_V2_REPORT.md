# Hardware Lab V2 — Rapor

Dal: `feature/hardware-lab-v2` · Başlangıç: `42e1012` · Commit'ler: `3358380` (izole görünüm), `aa42f93` (model detayları), ardından bu rapor.
Tarih: 2026-12-14. Backend, SQL, API sözleşmeleri, `package.json`/lockfile **değişmedi** (`git diff` boş).

## Yapılanlar
### Yeni `isolate` (Tek parça) modu — `HardwareScene.jsx`
- Seçili parça dışındaki tüm parçalar önce solar, sonra `visible=false` + **layer 1**'e taşınır: render edilmez ve R3F raycaster'ı (yalnız layer 0'ı test eder) tarafından seçilemez. Pinleri gizlenir; ekran shader'ı dahil alt mesh'ler hesaba katılır.
- Her parçanın **yerel Box3**'ü mount sırasında ölçülür (fan rotoru `InstancedMesh.computeBoundingBox`, ısı boruları, ekran düzlemi dahil). Parça, kutu merkezi vitrin noktasına (`SHOW`) gelecek şekilde konumlanır (yön/rotation hesaba katılır).
- **Kamera kadrajı**: kutunun 8 köşesi kamera eksenlerine izdüşürülür; hem dikey FOV hem yatay FOV (aspect) için gereken mesafe hesaplanır (+%18 pay). İzometrik / Ön / Üst / **Arka** görünümler aynı hesapla çalışır.
- İzolasyon oturunca zoom sınırları parçaya göre ayarlanır (min = 1.15·r, max = 9·r); başka moda geçince 2.4 / 52 sınırları geri gelir. Yavaş turntable dönüşü vardır; kullanıcı orbit başlatınca otomatik kamera hareketi ve dönüş durur. Her karede React state güncellenmez (ref + DOM).
- İzole modda emissive vurgu kapatılır: **gerçek malzeme rengi korunur**; arıza, önem derecesine göre renkli tuval çerçevesi ve başlıkla gösterilir.

### Sinematik geçiş
Tam cihaz → parçalanma → arızalı parçanın öne/merkeze çıkması → diğer parçaların kaybolması → kameranın yaklaşması (~2 sn, aşamalar örtüşür). **Animasyonu geç** butonu yalnız oynarken görünür; **Animasyonu oynat** tekrar başlatır. `prefers-reduced-motion` açıkken doğrudan izole görünüm açılır, oynat butonu gizlenir.

### Arayüz — `Viewer.jsx`, `HardwareLab.jsx`, `hardware-lab.css`
- Görünüm kapsamı: **Tam cihaz / Arıza odağı / Tek parça** (eski Birleştir ve Bileşene odaklan bunların yerini aldı; normal/exploded/xray/fault/focus modları korunuyor). Diğer (OTHER) seçiliyken odak ve tek parça devre dışı.
- İzole modda Ayrılma slider'ı gizlenir.
- Tuval üzerinde gerçek tespit başlığı: parça adı, seviye, işlem, teknisyen notu (2 satır; tamamı sağ panelde). Birden çok arızada `‹ n / N ›` geçişi (yalnız modeli olan parçalar; OTHER sağ listeden açılır). Kayıt yoksa "Bu parça için kayıtlı teknisyen tespiti yok." — arıza uydurulmaz.
- Varsayılan: **müşteri** + laptop + en az bir modellenmiş gerçek tespit → ilk tespit izole açılır. Teknisyen varsayılanı (Arıza görünümü) değişmedi; izole isteğe bağlı. Genel incelemede de kullanılabilir.

### Model detayları — `BoardModel.js`, `HardwarePart.jsx`
SSD: kontrolcü + işaret, DRAM, 2 NAND ve etiketleri, SMD kapasitörler, M-key boşluğu, vida yuvası. RAM: etiket, SMD sırası, anahtar çentiği. CPU/GPU: çıplak die, SMD'ler, pin-1 işareti. Fan: egzoz kanatçıkları, göbek etiketi. Dış ölçüler değişmedi; birleşik cihaz görünümü korunuyor.

## Testler (bu oturumda gerçekten çalıştırılanlar)
| Test | Sonuç |
|---|---|
| Baseline + son `npm --prefix frontend run build` | Başarılı |
| `node backend/scripts/api-regression.mjs` (demo parolaları env ile) | Başarılı · 10 cihaz, 12 demo talep, 3/3/2/3/1 |
| Gerçek API `/requests/{id}/diagnoses` (müşteri+teknisyen, salt okunur) | 200; **veritabanında hiç tespit kaydı yok** |
| Headless Edge (SwiftShader WebGL, geçici profil, CDP) · müşteri SR-12 | Sinematik kareleri, izole SSD/RAM/fan/CPU/anakart/ekran/güç bağlantısı kadrajı, 5 arıza geçişi + başa sarma, atla/oynat, arka görünüm, Tam cihaz'a dönüş (pin, slider, kamera geri), Arıza odağı, X-Ray, OTHER | Başarılı |
| Teknisyen SR-12 | Varsayılan Arıza görünümü; Tek parça çalışıyor | Başarılı |
| Gerçek API boş tespit (SR-12, mock yok) | Normal mod, arıza gösterilmiyor; izole "kayıt yok" | Başarılı |
| Genel inceleme / Akıllı telefon (SR-16) | 3D / "Bu cihaz türü için 3D model bulunmuyor." | Başarılı |
| Açık tema, 1366 / 768 / 390 px | Başarılı (ekran görüntüsüyle) |
| `prefers-reduced-motion` emülasyonu | Doğrudan izole, animasyon butonları yok |
| WebGL kapalı (`--disable-webgl`) | "3D açılamadı…" + 2D liste |
| Konsol | Yalnız giriş öncesi `/auth/me` 401 (beklenen) ve R3F kaynaklı `THREE.Clock` deprecation uyarısı (önceden vardı) |

**Önemli:** Arızalı senaryolar, gerçek tespit olmadığı için yalnız test tarayıcısında `/requests/12/diagnoses` GET yanıtı **"TEST VERİSİ" etiketli sahte kayıtlarla** değiştirilerek test edildi. Veritabanına hiçbir şey yazılmadı; demo kayıtlarına dokunulmadı.

## Test edilmeyenler / bilinen eksikler
- Gerçek MySQL'de kayıtlı bir tespitle uçtan uca izole görünüm (DB'de kayıt yok; teknisyenin tespit kaydedip müşterinin açması manuel denenmeli).
- Robotlu atölyedeki tezgâhtan açılış (aynı `LabDialog`/`HardwareLab` bileşeni, sidebar yolu test edildi; atölye içi yol tıklanarak denenmedi).
- Fiziksel mobil cihaz/dokunmatik orbit, gerçek GPU'da FPS, tam ekran, klavyeyle tam gezinme, çalışma anında WebGL context loss.
- `mvn package` / Java testleri yeniden çalıştırılmadı (backend değişmedi).
- Sinematik zamanlaması headless ortamda kaba örneklendi; gerçek tarayıcıda göz kontrolü önerilir.

## Manuel inceleme adımları
1. Teknisyen olarak atanmış laptop talebinde (ör. SR-12) Donanım Arıza Tespiti → SSD + RAM için tespit gir → kaydet.
2. Müşteri olarak aynı talepte **3D Arızayı Görüntüle** → sinematik, SSD tek başına, `‹ ›` ile RAM'e geç, döndür/yakınlaştır, Animasyonu geç/oynat.
3. Tam cihaz / Arıza odağı / Tek parça, iki tema, dar pencere. Test sonrası test tespitini kaldırmak gerekiyorsa API `PUT` gönderilmeyen kayıtları silmez; ayrı test talebi kullanılması önerilir.
