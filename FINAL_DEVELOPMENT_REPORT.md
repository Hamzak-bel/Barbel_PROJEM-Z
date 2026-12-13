# Servis Masası • Final geliştirme raporu

Dal `feature/final-development-sprint`. Taban `bdd0e08`. Önceki dallarla birleştirilmedi. Premium UI V2 ve mevcut HTTP sözleşmeleri korundu. Ek bağımlılık yok.

## Değişiklikler ve Git

| Commit | Sonuç |
|---|---|
| 7056893 | Geçmiş tablosu, işlem sınırı, tarihli liste |
| d71a598 | Kilitli demo ödeme, sunucu doğrulaması ve müşteri onayı |
| fffa34b | Makbuz ve A4 baskı |
| 3c8c76d | UML sınıf, ER, mimari, kullanım, giriş, servis, ödeme ve durum diyagramları |
| 3166b27 | Çevrimdışı teknik site |
| 8d3fef4 | İki öğrenci için öğrenme ve sunum rehberleri |

Son belge kaydını da görmek için `git log --oneline bdd0e08..HEAD` çalıştırın.

## Final sprint dosyaları

- `model/ServiceRequestHistory.java` olay verisini, `Payment.java`, `PaymentMethod.java` ve `PaymentStatus.java` simülasyonu tanımlar.
- `dao/PaymentDao.java` sözleşmesi, `dao/jdbc/JdbcPaymentDao.java` kilitli yazma, `service/PaymentService.java` rol kontrolü, `dao/jdbc/JdbcTransaction.java` bağlantı ve geri alma yönetimidir.
- `JdbcServiceRequestDao` geçmişi aynı transaction içinde ekler. `ApiDtos.java` PaymentInput ve PaymentResponse içerir.
- `database/migrations/001-history.sql` ve `002-payments.sql` mevcut kurulumları genişletir. İki yeni tablo service_requests.id alanına bağlıdır. Olayı oluşturan kullanıcı users.id ile ilişkilidir.
- `frontend/src/components/RequestActivity.jsx` geçmiş, simülasyon ve onay penceresini, `Receipt.jsx` baskı görünümünü sağlar. `frontend/src/styles/activity.css` bu alanları biçimlendirir.
- `backend/src/test/java/com/ekip/servis/dao/jdbc/SprintIntegrationTest.java` yerel yazma testlerini içerir.
- `docs/index.html` bağımsız rehberdir. `docs/assets` CSS ve JavaScript, `docs/diagrams` görseller ve üretim kaynağıdır.

## Yeni API

- `GET /api/requests/{id}/history` sahip veya atanmış teknisyene sıralı olayları verir. Eski olaylar tahmin edilmez.
- `GET /api/requests/{id}/payment` aynı kapsamda ödeme ve teknisyen adını döndürür.
- `POST /api/requests/{id}/payment` yalnız talep sahibine açıktır. Durum TAMAMLANDI ve nihai maliyet dolu olmalıdır. Tutar sunucudan alınır.

Geçmiş ayrı bir DAO yerine talep DAO’sunda tutulur. İlk olayın aktörü müşteri, geçişin aktörü atanmış teknisyendir. Not düzenlemesi olay üretmez. Payment ve ServiceRequestHistory değişmez record tipleridir. UNPAID veritabanında ödeme satırı bulunmadığını gösterir.

## Son kontroller

```powershell
mvn -f backend/pom.xml '-Dservis.db.integration=true' '-Dservis.sprint.integration=true' clean test
mvn -f backend/pom.xml package
npm --prefix frontend run build
node backend/scripts/api-regression.mjs
```

- Maven clean test 8/8 geçti. Beş model testi, bir JDBC okuma ve iki yazma testi. Atlanan yok. Derlenmiş 46 sınıfta major 61 doğrulandı. WAR üretildi, yerel Tomcat’e dağıtıldı. Vite production build geçti.
- Geçmiş testi yanlış kullanıcı ve teknisyeni reddetti. Geçersiz aktör FK ile zorlanan INSERT hatası önceki UPDATE’i geri aldı. Bu test ortak transaction yardımcısını doğrudan sınar. Aynı durum yeniden gönderildiğinde fazladan olay oluşmadı.
- Ödeme testinde tamamlanmamış talep, eksik maliyet, yanlış rol, yanlış sahip, uyuşmayan tutar, tekrar ödeme ve ödenen maliyeti değiştirme veya temizleme reddedildi. İki eş zamanlı JDBC girişiminden biri başarılı oldu. Bu bir yük testi değildir.
- HTTP regresyonu sağlık, giriş, session, cihaz ve talep JSON, roller ve çıkışı doğruladı. Yeni okuma yolları her iki rolde eski kayıtlar için boş geçmiş ve UNPAID döndürdü. Oturumsuz 401 ve bulunamayan talepte 404 doğrulandı.
- Edge’de geçici cihaz 23 ve talep 25 oluşturuldu. Teknisyen dört gerçek olaya ulaşacak şekilde ilerledi. Müşteri arama ve filtre ile talebi buldu, 95,25 TL simülasyonunu onayladı. Makbuz açıldı ve baskı modunda uygulama kökü gizlendi. PDF üretildi (35.264 bayt). Fiziksel yazıcı denenmedi.
- 360, 390, 768, 1024, 1366 ve 1920 px genişliklerde açık ve koyu tema kontrol edildi. Giriş, cihazlar, talepler, detay, teknisyen kuyruğu, iş formu ve ödenmiş detayda ölçülen sayfa taşması yok. Tema yenilemede korundu. Edge konsol hatası görülmedi.
- İki migration ikişer kez uygulandı. Ayrı geçici şemada beş tablo ve altı dış anahtar doğrulandı. Geçici şema kaldırıldı. Bu kontrol boş şema kurulumudur, ayrı tam Tomcat kurulumu değildir.
- Test ödemeleri, geçmişleri, talepleri ve cihazları bağımlılık sırasıyla temizlendi. Kullanıcı silinmedi. 10 demo cihaz, 12 demo talep ve 3/3/2/3/1 dağılımı değişmedi. Önce ve sonra müşteri API özeti `34f05013f0b51613cd1ae985dbb8fd12ef596b38e1afd7736bc784342bea9201`. Bu özet tüm veritabanının birebir karşılaştırması değildir. Otomatik artan anahtarlarda boşluk kalabilir.
- docs/index.html dosya yolundan açıldı. Sekiz SVG yüklendi, bölüm hedefleri çözüldü. Arama, tema düğmesi, açılır bölüm ve üç genişlik kontrol edildi. Pano izinleri ve fiziksel baskı elle gözden geçirilmeli.

## Sınırlar ve teslim

Yerel demo hesaplarıyla dış ağa yayınlamayın. Özel CSRF koruması ve hız sınırlaması eklenmedi. Ödeme yalnız simülasyondur. Makbuz mali belge değildir ve güncel servis notunu gösterir. Aynı durumdaki not güncellemelerinde son yazma kazanabilir. Geçmiş yalnız gerçek durum değişimlerini kapsar. Eski tarihler üretilmez.

Kalan işler manuel kontrol, sunum provası, isteğe bağlı marka incelemesi ve açık onayla merge. Gerçek ödeme, stok, üyelik, yönetici ve e-posta kapsam dışıdır.
