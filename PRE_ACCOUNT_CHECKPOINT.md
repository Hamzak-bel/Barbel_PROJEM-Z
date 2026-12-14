# BARBEL • Hesap yönetimi öncesi checkpoint

Hesap yönetimi geliştirmesinden önce alınmış, çalışan sürümün geri dönüş noktası.

## Özet

| Alan | Değer |
| --- | --- |
| Checkpoint tarihi | 14.12.2026 |
| Geliştirme dalı | `feature/barbel-robot-assistant` |
| Kod durumu commit'i | `670c699` (docs: use the BARBEL name in the project documents) |
| Checkpoint commit'i | Bu belgeyi ekleyen commit (yedek dal ve etiket onu gösterir) |
| Yedek dal | `backup/pre-account-management` |
| Git etiketi | `v3.0-pre-account-management` (açıklamalı) |
| Veritabanı yedeği | `database/backups/barbel_db-pre-account-management-20261214-053147.sql` |
| Yedek boyutu | 25 173 bayt |
| SHA-256 | `ae90fee4f86135bdbf3ca065578f4a0dc1dde376220bf38831a446626a915c8a` |

Yedek dosyası ve yanındaki `.sha256` dosyası `database/backups/` klasöründedir. Bu klasör `.gitignore` ile dışlanır, yani GitHub'da bulunmaz. Yedeği ayrıca güvenli bir yere kopyalayın.

Uygulamanın veritabanı adı `servis_db`'dir. Yedek dosyasındaki `barbel_db` öneki yalnızca dosya adıdır. Dump `--databases` kullanmadan alındı; bu yüzden içinde `CREATE DATABASE` veya `USE` satırı yoktur ve hangi veritabanına yükleneceğini siz seçersiniz.

## Tablo ve kayıt sayıları

| Tablo | Kayıt |
| --- | ---: |
| `users` | 2 |
| `devices` | 17 |
| `service_requests` | 19 |
| `service_request_history` | 0 |
| `payments` | 1 |
| `component_diagnoses` | 41 |

API'nin gördüğü demo kapsamı: 10 demo cihaz ve 12 demo talep. Talep durumları: ATANDI 3, İNCELEMEDE 3, ONARIMDA 2, TAMAMLANDI 3, ONARILAMADI 1. Kalan cihaz ve talepler demo dışındaki gerçek kayıtlardır ve yedeğe dahildir.

## Test sonuçları

| Test | Sonuç |
| --- | --- |
| Maven testleri (`mvn test package`) | 11 test, 0 hata, 0 başarısız, 4 atlanan (veritabanı gerektiren testler) |
| Java 17 WAR | `backend/target/servis.war` üretildi (`maven.compiler.release` 17) |
| Frontend production build | Başarılı (`npm run build`) |
| API regresyonu (`backend/scripts/api-regression.mjs`) | Geçti: health, oturum, cihaz/talep JSON, demo sayıları, rol yetkisi, çıkış |
| Müşteri ve teknisyen girişi | API regresyonu ve tarayıcı testleri ile doğrulandı |
| Hardware Lab V2 tarayıcı regresyonu | 78/78 |
| Barbel Robot V2 tarayıcı testi | 32/32: üç rol, atölyede giriş, dönüşüm, Enter, WASD, logo büyütme, destek penceresi, ses ve sessiz modu |
| Destek başlığı ve balon yerleşimi | 390–1920 px, açık/koyu tema: misafir, müşteri, teknisyen düzgün |
| Yedek geri yükleme testi | Geçici bir veritabanına yüklendi. Altı tablonun kayıt sayıları canlı veritabanıyla birebir eşleşti. Geçici veritabanı sonra silindi; canlı veritabanına dokunulmadı. |

Robot V1 tarayıcı testinde 37/38 geçti. Kalan kontrol, misafir kilitli istasyona tıkladığında klasik giriş sayfasına dönülmesini bekliyordu. V2'de bu bilerek değişti: giriş artık atölyenin içinde açılıyor. Yeni davranış ayrıca test edildi ve geçti.

## Bilinen eksiklikler

- Destek penceresinde telefon ve çalışma saatleri tanımlı değil. `frontend/src/config/support.js` içinde `null` bırakıldılar ve arayüzde "Henüz tanımlanmadı" olarak görünürler; gerçek bilgiler girilmeli.
- Robotun küçük 3D parçaları (alet kemeri, tarayıcı) varsayılan kamera uzaklığında küçük görünür; yakınlaştırınca okunur.
- Test tarayıcısındaki konsol hataları yalnızca tarayıcı eklentilerinden (Video Speed Control) gelir; uygulama kaynaklı hata görülmedi.
- `service_request_history` tablosu boştur; durum geçmişi şu an bu tabloya yazılmıyor.
- Atlanan 4 Maven testi veritabanı bağlantısı gerektirdiği için `mvn test` sırasında çalışmaz.

## Teknoloji sürümleri

| Bileşen | Sürüm |
| --- | --- |
| Java hedefi | 17 (`maven.compiler.release`) |
| Maven | 3.10.3 (`.tools/`) |
| Tomcat | 10.1.63 (`.tools/`) |
| Jakarta Servlet API | 6.0.0 |
| MySQL Server | 8.4.9 |
| MySQL Connector/J | 9.5.0 |
| Gson | 2.15.0 |
| JUnit Jupiter | 5.11.4 |
| React / React DOM | 19.2 |
| Vite | 8 |
| Three.js | 0.187.0 |
| @react-three/fiber | 9.8.2 |

## Kaynak kodu geri dönüşü

Mevcut çalışmayı kaybetmemek için önce durumu kontrol edin:

```bash
git status
git fetch origin --tags
```

Checkpoint'i yeni bir dalda açmak en güvenli yoldur:

```bash
git switch -c restore/pre-account-management v3.0-pre-account-management
```

Yalnızca incelemek için:

```bash
git switch --detach v3.0-pre-account-management
```

Bir dosyayı checkpoint hâline döndürmek için:

```bash
git restore --source v3.0-pre-account-management -- <dosya-yolu>
```

`git reset --hard` ve force push kullanmayın; commit edilmemiş değişiklikleri siler ve uzak geçmişi bozar.

## Veritabanı geri yükleme

1. Önce sağlama toplamını doğrulayın:

   ```powershell
   (Get-FileHash database\backups\barbel_db-pre-account-management-20261214-053147.sql -Algorithm SHA256).Hash
   ```

   Sonuç yukarıdaki SHA-256 değeriyle aynı olmalıdır.
2. Yedeği önce ayrı bir veritabanında deneyin:

   ```sql
   CREATE DATABASE barbel_restore_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

   ```bash
   mysql -u <kullanici> -p --default-character-set=utf8mb4 barbel_restore_test < database/backups/barbel_db-pre-account-management-20261214-053147.sql
   ```

   Tablo sayılarını yukarıdaki tabloyla karşılaştırın.
3. Canlı veritabanını geri yüklemeden önce mevcut hâlinin de yedeğini alın:

   ```bash
   mysqldump -u <kullanici> -p --single-transaction --routines --triggers servis_db > database/backups/servis_db-before-restore-<tarih>.sql
   ```

4. Tomcat'i durdurun. Sonra yedeği `servis_db`'ye yükleyin; dump tabloları önce silip yeniden oluşturur:

   ```bash
   mysql -u <kullanici> -p --default-character-set=utf8mb4 servis_db < database/backups/barbel_db-pre-account-management-20261214-053147.sql
   ```

5. Deneme veritabanını silin: `DROP DATABASE barbel_restore_test;`

Parolayı komut satırına yazmayın; `-p` ile sorulmasına izin verin. Bağlantı bilgileri `backend/database.local.properties` dosyasındadır ve Git'e eklenmez.

## Uygulamayı yeniden başlatma

1. MySQL servisinin çalıştığını kontrol edin.
2. WAR'ı Java 17 hedefiyle yeniden üretin:

   ```bash
   cd backend
   ../.tools/apache-maven-3.10.3/bin/mvn package
   ```

3. Tomcat'i durdurun, `backend/target/servis.war` dosyasını Tomcat `webapps/` klasörüne kopyalayın ve Tomcat'i yeniden başlatın. Uygulama `/servis` bağlamında açılır.
4. Frontend için `frontend/` klasöründe `npm install` (gerekirse), ardından `npm run dev` çalıştırın; adres `http://localhost:5173`'tür. Production için `npm run build` çalıştırın.
5. API kontrolü: demo parolalarını ortam değişkeni olarak verip `node backend/scripts/api-regression.mjs` çalıştırın; sonuç `"result": "passed"` olmalıdır.
