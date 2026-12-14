# Teknik Servis ve Arıza Takip MVP
## Donanım Laboratuvarı

[Uygulama ve test raporu](HARDWARE_LAB_REPORT.md) · [Kontrol noktaları](HARDWARE_LAB_CHECKPOINT.md)

Menüden veya atölyede onarım masasına yaklaşıp Enter ile açın. Misafir genel modeli inceler. Atanmış teknisyen açık bir talepte parça, seviye, açıklama ve işlem seçerek kaydeder. Müşteri kendi talep detayından tespitleri görür. Boş liste cihazın test edildiğini göstermez. Model temsili olup otomatik teşhis yapmaz.

Mevcut final sprint kurulumunda yalnız 003 eksikse yedekten sonra sadece bu dosyayı uygulayın. Önceki sürümler için sıra aşağıdadır.

## Final sprint

[Çevrimdışı teknik site](docs/index.html) · [Öğrenme](docs/LEARNING_GUIDE.md) · [Sunum](docs/PRESENTATION_GUIDE.md) · [Sonuçlar](FINAL_DEVELOPMENT_REPORT.md)

Yeni kurulumda `database/schema.sql` yeterlidir. Mevcut veritabanını önce yedekleyin. WAR dağıtımından önce proje kökünden MySQL istemcisinde çalıştırın.

```sql
USE servis_db;
SOURCE database/migrations/001-history.sql
SOURCE database/migrations/002-payments.sql
SOURCE database/migrations/003-component-diagnoses.sql
```

- `GET /api/requests/{id}/history` sahip veya atanmış teknisyene sıralı olayları verir. Eski olaylar tahmin edilmez.
- `GET /api/requests/{id}/payment` aynı kapsamda ödeme ve teknisyen adını döndürür.
- `POST /api/requests/{id}/payment` yalnız talep sahibine açıktır. Durum TAMAMLANDI ve nihai maliyet dolu olmalıdır. Tutar sunucudan alınır.

Ödenmiş talep detayında makbuz görüntülenebilir ve A4 olarak yazdırılabilir. Gerçek para veya kart bilgisi kullanılmaz. Demo hesaplarıyla yalnız yerel ortamda çalıştırın.

İki entegrasyon bayrağı yerel demo ortamı gerektirir. Sprint testi geçici kayıt oluşturup siler. API testi için aşağıdaki ortam değişkenlerini tanımlayın ve Tomcat'i çalıştırın.

```powershell
mvn -f backend/pom.xml '-Dservis.db.integration=true' '-Dservis.sprint.integration=true' clean test
mvn -f backend/pom.xml package
npm --prefix frontend run build
node backend/scripts/api-regression.mjs
```

## OOP mimarisi ve testler

[Paketler](PROJECT_STRUCTURE.md) · [Ders rehberi](OOP_ANALYSIS.md) · [Test raporu](OOP_REFACTOR_REPORT.md)

Proje kökünde `mvn -f backend/pom.xml test` model testlerini çalıştırır. Yerel demo verisi kuruluysa PowerShell'de `mvn -f backend/pom.xml '-Dservis.db.integration=true' package` JDBC kontrolünü de çalıştırıp WAR üretir.

Tomcat açıkken DEMO_USER_PASSWORD ve DEMO_TECH_PASSWORD ortam değişkenlerini yerel oturumda tanımlayın. `node backend/scripts/api-regression.mjs` başlangıçtaki demo dağılımını bekler. SERVIS_API_BASE ile Vite üzerinden de çalıştırılabilir.

React 19.2 + Vite 8 arayüzü, Java 17 hedefli Jakarta Servlet WAR backend'i ve MySQL 8 şeması.

## Yerelde çalıştırma

1. Tomcat 10.1'i başlatın ve `backend/target/servis.war` dosyasını Tomcat `webapps/` klasörüne kopyalayın. Uygulama `/servis` bağlamında açılır.
2. `frontend/` klasöründe `npm run dev` çalıştırın ve Vite adresini açın (varsayılan `http://localhost:5173`). `/api` çağrıları otomatik Tomcat'e proxy edilir.
3. Tomcat başlangıçta iki yerel demo hesabını (parolaları PBKDF2 hash olarak) otomatik ekler. Demo giriş bilgilerini yalnız yerel ortamda kullanın.
4. İlk bağlantı kontrolü React ekranında görünür; doğrudan API: `http://localhost:8080/servis/api/health`.

Maven WAR'ı derlemek için proje kökünde `mvn -f backend/pom.xml package` çalıştırın. React üretim derlemesi için `frontend/` altında `npm run build` çalıştırın.

## Veritabanı

`database/schema.sql` `servis_db` veritabanı ile `users`, `devices`, `service_requests`, `service_request_history`, `payments` ve `component_diagnoses` tablolarını kurar. MySQL parolanızı repoya yazmayın. `backend/database.local.properties.example` dosyasını `backend/database.local.properties` adıyla kopyalayıp mevcut yerel parolanızı yalnızca bu yerel dosyada belirtin. Gerçek parola dosyası Git tarafından yok sayılır. `DatabaseSchemaInstaller` bu şemayı uygular; Tomcat başlangıcında demo hesapları yoksa eklenir.

### Sunum demo kayıtları

`database/demo-data.sql`, var olan `kullanici@servis.local` ve `teknisyen@servis.local` hesaplarına bağlı 10 kurgusal cihaz ve 12 servis talebi ekler. Önce backend'i bir kez başlatıp demo hesaplarının oluşmasını sağlayın. Ardından MySQL Workbench'te dosyayı açıp çalıştırın veya proje kökünde şu komutu kullanın:

```powershell
cmd /c "mysql -u root -p servis_db < database/demo-data.sql"
```

Komut parola sorar; parolayı kaynak dosyaya yazmayın. Demo cihazlarının seri numaraları `DEMO-SM-2026-` öneki taşır. Aynı SQL dosyası tekrar çalıştırılabilir; aynı demo cihazı ve aynı talep açıklaması ikinci kez eklenmez. Dosya tablo yapısını değiştirmez ve mevcut kullanıcıları silmez. Yeni bilgisayarda önce `database/schema.sql` uygulayın, backend'i başlatıp demo hesaplarını oluşturun, son olarak demo verisi dosyasını yükleyin.

Veritabanını yerelde yedeklemek için (yedek dosyası Git'e dahil edilmez):

```powershell
New-Item -ItemType Directory -Force database/backups
mysqldump -u root -p --single-transaction servis_db > database/backups/servis_db.sql
```

Geri yükleme gerektiğinde önce uygulamayı durdurup hedef veritabanını seçin, sonra:

```powershell
cmd /c "mysql -u root -p servis_db < database/backups/servis_db.sql"
```

## Klasör özeti

- `backend/src/main/java/com/ekip/servis/`: Servlet, iş modeli ve JDBC katmanlarının Java paket kökü.
- `backend/src/main/java/com/ekip/servis/controller/`: HTTP/JSON uçları; `HealthApiServlet` ilk bağlantı denemesidir.
- `backend/src/main/java/com/ekip/servis/util/`: ortak altyapı; `DatabaseConnection` yerel JDBC ayarını okur.
- `backend/src/main/resources/`: classpath kaynakları için Maven konumu (şimdilik kaynak dosyası gerekmiyor).
- `database/`: MySQL kurulum SQL'i ve veritabanı notları.
- `frontend/src/api/`: React'in JSON API istemcisi.
- `frontend/src/styles/`: React görünüm stilleri; `frontend/src/pages/` ve `components/` MVP ekranları büyüdükçe kullanılacak.
- `frontend/vite.config.js`: `/api` çağrılarını `localhost:8080/servis` hedefine yönlendirir.
