# Teknik Servis ve Arıza Takip MVP
## OOP mimarisi ve testler

[Paketler](PROJECT_STRUCTURE.md) · [Ders rehberi](OOP_ANALYSIS.md) · [Test raporu](OOP_REFACTOR_REPORT.md)

Proje kökünde `mvn -f backend/pom.xml test` model testlerini çalıştırır. Yerel demo verisi kuruluysa PowerShell'de `mvn -f backend/pom.xml '-Dservis.db.integration=true' package` JDBC kontrolünü de çalıştırıp WAR üretir.

Tomcat açıkken DEMO_USER_PASSWORD ve DEMO_TECH_PASSWORD ortam değişkenlerini yerel oturumda tanımlayın. `node backend/scripts/api-regression.mjs` başlangıçtaki demo dağılımını bekler. SERVIS_API_BASE ile Vite üzerinden de çalıştırılabilir.

React 19.2 + Vite 8 arayüzü, Java 17 hedefli Jakarta Servlet WAR backend'i ve MySQL 8 şeması.

## Yerelde çalıştırma

1. Tomcat 10.1'i başlatın ve `backend/target/servis.war` dosyasını Tomcat `webapps/` klasörüne kopyalayın. Uygulama `/servis` bağlamında açılır.
2. `frontend/` klasöründe `npm run dev` çalıştırın ve Vite adresini açın (varsayılan `http://localhost:5173`). `/api` çağrıları otomatik Tomcat'e proxy edilir.
3. Tomcat başlangıçta iki yerel demo hesabını (parolaları PBKDF2 hash olarak) otomatik ekler. Kullanıcı: `kullanici@servis.local` / `Kullanici123!`; Teknisyen: `teknisyen@servis.local` / `Teknisyen123!`.
4. İlk bağlantı kontrolü React ekranında görünür; doğrudan API: `http://localhost:8080/servis/api/health`.

Maven WAR'ı derlemek için proje kökünde `mvn -f backend/pom.xml package` çalıştırın. React üretim derlemesi için `frontend/` altında `npm run build` çalıştırın.

## Veritabanı

`database/schema.sql` `servis_db` veritabanı ile `users`, `devices` ve `service_requests` tablolarını kurar. MySQL parolanızı repoya yazmayın. `backend/database.local.properties.example` dosyasını `backend/database.local.properties` adıyla kopyalayıp mevcut yerel parolanızı yalnızca bu yerel dosyada belirtin. Gerçek parola dosyası Git tarafından yok sayılır. `DatabaseSchemaInstaller` bu şemayı uygular; Tomcat başlangıcında demo hesapları yoksa eklenir.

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
