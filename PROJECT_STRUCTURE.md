# Servis Masası proje yapısı

## Backend

backend/pom.xml Java 17 hedefli servis.war üretir. Aşağıdaki paketler backend/src/main/java/com/ekip/servis altındadır.

| Paket | Dosyalar ve görevler |
|---|---|
| controller | ApiServlet.java HTTP ve oturumu yönetir. ApiDtos.java giriş ve yanıt record tiplerini toplar. HealthApiServlet.java sağlık yanıtı verir. |
| filter | ApiAuthFilter.java oturum ve rol denetimi yapar. |
| service | ServiceApp.java kullanıcı, cihaz ve talep işlemlerini koordine eder. |
| model | User.java soyut temeldir. Customer.java ve Technician.java alt sınıflardır. Device.java ve ServiceRequest.java ilişkileri taşır. UserRole.java ve RequestStatus.java enum tipleridir. |
| dao | UserDao.java, DeviceDao.java ve ServiceRequestDao.java veri erişim sözleşmeleridir. |
| dao/jdbc | JdbcUserDao.java, JdbcDeviceDao.java ve JdbcServiceRequestDao.java sorguları çalıştırır. JdbcRowMapper.java satırları nesnelere çevirir. |
| util | DatabaseConnection.java, DatabaseSchemaInstaller.java, DemoDataInitializer.java ve PasswordHasher.java bağlantı, kurulum, demo hesapları ve parola işlemlerini yürütür. |

## Veri ve arayüz

database/schema.sql tabloları kurar. devices.owner_user_id → users.id, service_requests.device_id → devices.id ve service_requests.technician_id → users.id bağlantıları vardır. database/demo-data.sql örnek kayıtları ekler.

frontend/src/main.jsx React'i başlatır. App.jsx cihaz formunu, talep listesini, istatistikleri ve detay ekranlarını içerir. pages/LoginPage.jsx giriş sayfasıdır. components/ThemeToggle.jsx ve components/TechnicianArtwork.jsx tema kontrolünü ve giriş görselini sunar. styles/style.css ve styles/login.css stilleri içerir. api/apiClient.js istekleri frontend/vite.config.js üzerinden Tomcat'e yollar.

## Testler ve ders notları

- backend/src/test/java/com/ekip/servis/model/DomainModelTest.java model kurallarını sınar.
- backend/src/test/java/com/ekip/servis/dao/jdbc/JdbcDaoReadIntegrationTest.java yerel demo verilerini okur.
- backend/scripts/api-regression.mjs çalışan API'yi kontrol eder.
- [OOP rehberi](OOP_ANALYSIS.md), [onaylı plan](OOP_REFACTOR_PLAN.md) ve [uygulama raporu](OOP_REFACTOR_REPORT.md) mimariyi ve testleri açıklar.

## Final sprint dosyaları

- `model/ServiceRequestHistory.java` olay verisini, `Payment.java`, `PaymentMethod.java` ve `PaymentStatus.java` simülasyonu tanımlar.
- `dao/PaymentDao.java` sözleşmesi, `dao/jdbc/JdbcPaymentDao.java` kilitli yazma, `service/PaymentService.java` rol kontrolü, `dao/jdbc/JdbcTransaction.java` bağlantı ve geri alma yönetimidir.
- `JdbcServiceRequestDao` geçmişi aynı transaction içinde ekler. `ApiDtos.java` PaymentInput ve PaymentResponse içerir.
- `database/migrations/001-history.sql`, `002-payments.sql` ve `003-component-diagnoses.sql` mevcut kurulumları genişletir. Üç ek tablo service_requests.id alanına bağlıdır. Olayı oluşturan kullanıcı users.id ile ilişkilidir.
- `frontend/src/components/RequestActivity.jsx` geçmiş, simülasyon ve onay penceresini, `Receipt.jsx` baskı görünümünü sağlar. `frontend/src/styles/activity.css` bu alanları biçimlendirir.
- `backend/src/test/java/com/ekip/servis/dao/jdbc/SprintIntegrationTest.java` yerel yazma testlerini içerir.
- `docs/index.html` bağımsız rehberdir. `docs/assets` CSS ve JavaScript, `docs/diagrams` görseller ve üretim kaynağıdır.

## Hardware Lab

- frontend/src/hardware/ ortak paneli, bileşen sözlüğünü, 3D parçaları ve kamera kontrollerini içerir.
- backend/src/main/java/com/ekip/servis/ altında model/ComponentDiagnosis, service/ComponentDiagnosisService ve dao/ComponentDiagnosisDao ile dao/jdbc/JdbcComponentDiagnosisDao bulunur.
- controller/ApiServlet ve ApiDtos mevcut oturumla tespit isteklerini taşır.
- database/migrations/003-component-diagnoses.sql tabloyu kurar. HARDWARE_LAB_REPORT.md test kapsamını açıklar.
