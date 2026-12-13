# Servis Masası — Java ve OOP rehberi

Kaynak kökü `backend/src/main/java/com/ekip/servis/`. Konumlar final sprint kaynaklarına göre güncellendi. Önceki inceleme 2036a2d commit'inde korunuyor.

## Bir talebi okurken nesneleri takip edin

Eski kodda `RequestStatus.valueOf((String)current.get("status"))` ile anahtarın yazımına ve dönüşüme güveniyorduk. Şimdi `current.getStatus()` doğrudan RequestStatus döndürür. Yanlış metot adı derlemede yakalanır. `request.getDevice().getOwner().getFullName()` ile müşteriye ulaşılır. JSON içinde aynı değer hâlâ customerName alanındadır.

| Kaynak | Nesne nasıl kurulur ve ne yapar? |
|---|---|
| model/User.java 6–37 | Soyut User'ın protected constructor'ı kimlik, ad, e-posta ve aktifliği alır. required boş metni reddeder. fromRole enum'a göre alt sınıf oluşturur. Parola özeti burada tutulmaz. |
| model/Customer.java ve Technician.java 3–10 | Her ikisi dört ortak değeri super ile User'a aktarır. getRole metodunu override ederek USER ve TECHNICIAN döndürürler. |
| model/UserRole.java 3–14 | fromDatabase rol metnini doğrular. Enum sabitleri için Java örnekleri oluşturur. |
| model/Device.java 7–35 | Constructor kimlik, Customer, tür, marka, model, seri numarası ve kayıt zamanını alır. Sahip zorunludur. Alanlar private final, okuma getter üzerinden yapılır. |
| model/ServiceRequest.java 8–75 | Constructor cihazı, teknisyeni, açıklamayı, durumu, notları, iki maliyeti ve zamanları bir araya getirir. Yeni kayıtta ID ve zamanlar boş olabilir. updateWork önce geçiş ve maliyetleri doğrular, sonra alanları değiştirir. |
| model/RequestStatus.java 3–14 | canTransitionTo farklı duruma geçişi denetler. Atandı → İncelemede → Onarımda → Tamamlandı. İncelemede ve Onarımda ayrıca Onarılamadı ile bitebilir. Aynı durumdaki not ve tutar düzenlemeleri sonuç durumlarında da mümkündür. |
| dao/UserDao.java 11–24 ve dao/jdbc/JdbcUserDao.java 16–60 | findCredentialsByEmail girişte kullanıcı ve hash'i Credentials kaydında toplar. findById cihaz sahibini getirir. findFirstActiveTechnician en düşük kimlikli etkin teknisyeni seçer. |
| dao/DeviceDao.java 11–15 ve dao/jdbc/JdbcDeviceDao.java 18–71 | create üretilen kimliği alır. findByOwnerId listeyi, findOwnedById tek cihazı sahibiyle sınırlar. |
| dao/ServiceRequestDao.java 11–19 ve dao/jdbc/JdbcServiceRequestDao.java 18–171 | create talebi yazar. findByCustomerId ve findByTechnicianId listeleri, findByIdForCustomer ve findByIdForTechnician detayları sınırlar. updateWork sorgusunda talep ve teknisyen kimliği birlikte aranır. |
| dao/jdbc/JdbcRowMapper.java 10–59 | Private constructor'lı yardımcı. user, technician, customer, device ve serviceRequest metotları JOIN sonucunu Java nesnelerine kurar. instant zamanı dönüştürür. |
| service/ServiceApp.java 10–102 | Constructor üç DAO alır. login aktiflik ve parola kontrolü yapar. devices, requests ve request okumayı yönlendirir. addDevice ve addRequest kayıtları kurar. updateWork yetkili kaydı okur, modele değişikliği uygulatır, yazar ve güncel zamanı veritabanından tekrar alır. money boş tutarı null olarak yorumlar. |
| controller/ApiServlet.java | Tomcat'in oluşturduğu servlet, app ve gson alanlarını taşır. doGet/doPost/doPut → handle → dispatch zinciri oturumu, yönlendirmeyi ve HTTP yanıtını yönetir. body gelen JSON'u, error hata mesajını dönüştürür. |
| controller/ApiDtos.java | Her record'un constructor parametreleri bildirimdeki alanlardır. LoginInput, DeviceInput, RequestInput ve WorkInput dört formu okur. RequestInput.id kimliği ayrıştırır. LoginResponse e-posta içerir, SessionResponse yalnız kimlik, rol ve adı verir. Created yeni ID ve mesajı, Message tek mesajı taşır. DeviceResponse.from ve RequestResponse.from düz JSON alanlarını seçer. |
| filter/ApiAuthFilter.java 10–24 | doFilter oturumu ve rolü kontrol eder. deny erişim reddini Gson ile yazar. |
| controller/HealthApiServlet.java 11–19 | doGet dağıtımın yanıt verdiğini gösterir. MySQL kontrolü yapmaz. |
| util/DatabaseConnection.java 13–51 ve DatabaseSchemaInstaller.java 15–56 | Private constructor kullanırlar. open yerel ayarları okuyup bağlantı açar. Installer.main ayrı çalıştırılan kurulum aracıdır. |
| util/DemoDataInitializer.java 10–22 ve PasswordHasher.java 9–35 | contextInitialized başlangıçta ensureAccount çağırır. hash rastgele salt üretir, verify kayıtlı özeti karşılaştırır, derive PBKDF2 uygular. PasswordHasher constructor'ı private'tır. |

DAO arayüzlerinin constructor'ı yoktur. JDBC uygulamaları, servletler, filtre ve listener örtük parametresiz constructor kullanır. Bağlantılar her işlemde yerel değişken olarak açılır ve try-with-resources ile kapanır.

## Derste anlatılabilecek örnekler

- **Kapsülleme** iç duruma erişimi sınırlar. Neden setStatus yok? ServiceRequest.updateWork geçersiz bir değişiklikte önceki değerleri korur.
- **Kalıtım** ortak alanları User'da toplar. Neden abstract? Her somut kullanıcı bir rol belirtir.
- **Çok biçimlilik ve overriding** aynı çağrının gerçek nesneye göre davranmasıdır. User türündeki user üzerinde getRole çağrısı Customer için USER, Technician için TECHNICIAN verir.
- **Soyutlama ve interface** veri işlemini uygulamasından ayırır. ServiceApp içindeki devices alanı DeviceDao türündedir. ApiServlet buraya JdbcDeviceDao nesnesi verir. SQL değiştiğinde aynı sözleşme korunabilir.
- **Association** nesnelerin birbirine referans vermesidir. Cihazın sahibi ve talebin teknisyeni bağımsız kayıtlardır. Ayrı bir aggregation koleksiyonu veya yaşam süresi bütüne bağlı composition tasarlanmadı. Uygulamaya özgü metot overloading örneği eklenmedi.
- **Erişim ve koleksiyonlar** private alanları sınıf içinde tutar, public metotlar diğer katmanlara açılır. List<ServiceRequest> birden fazla talebi, Optional tek kaydın yokluğunu temsil eder. static metot örneksiz çağrılır. final DAO referansının yeniden atanmasını engeller.

## HTTP akışları

React App.jsx → apiClient.js 3–17 → Vite → ApiAuthFilter → ApiServlet. Yanıtlar Gson üzerinden geri döner.

1. POST /api/auth/login → login → findCredentialsByEmail → verify. Başarıda eski oturum kapatılır, yeni oturumda userId, role ve name tutulur. GET /api/auth/me bunları okur.
2. POST /api/devices → addDevice → findById → DeviceDao.create. GET aynı yolda sahibin cihazlarını getirir.
3. POST /api/requests → addRequest → findOwnedById → findFirstActiveTechnician → create. Durum ATANDI olur.
4. Teknisyen GET /api/requests → requests → findByTechnicianId. Müşteride findByCustomerId çalışır.
5. POST /api/requests/{id}/work → updateWork → findByIdForTechnician → model → JDBC UPDATE ve gerekirse geçmiş INSERT → yeniden okuma.
6. Müşteri yenileyince liste güncellenir. React seçili satırdan detay gösterir. GET /api/requests/{id} ayrıca kapsamlı tek kayıt sunar.
7. POST /api/auth/logout → invalidate. Sonraki korumalı çağrı 401 döndürür.

## Sınırlar

Öncelikli konu, yerel demo hesaplarının bilinen parolalarıyla dış ortama açılmamasıdır. Eşzamanlı iki güncelleme arasında sürüm denetimi yoktur. JDBC değerleri PreparedStatement ile bağlanır. Oturum yoksa 401, rol engelinde 403, bulunamayan talepte 404, doğrulama hatasında 400 döner. Beklenmeyen hatalar loglanır ve 500 döner. Durum geçişleri service_request_history tablosuna yazılır. Önceki durum kilit altında kontrol edilir. Bu inceleme tüm olası girdiler için güvenlik garantisi vermez.

## Yeni tipler ve ilişkiler

PaymentService constructor aracılığıyla PaymentDao alır. JdbcPaymentDao bu interface’i uygular. find öncesinde ApiServlet, ServiceApp.request ile erişimi doğrular. pay kullanıcı rolünü kontrol eder. JDBC katmanı sahiplik koşuluyla satırı kilitler ve Payment.validate ile veritabanı tutarını denetler. PaymentStatus ve PaymentMethod sınırlı değerler taşır. PaymentInput.expected karşılaştırma için BigDecimal üretir. PaymentResponse ödeme ve teknisyen adını birleştirir.

ServiceRequestHistory ve Payment record bileşenleri private final alanlara karşılık gelir. Kurucu parametreleri record başlığındadır. ServiceApp.history önce rol kapsamını kontrol eder. JdbcServiceRequestDao.append aynı bağlantıya yazar. JdbcTransaction.Work bir fonksiyonel arayüzdür. run kendisine verilen işlemi çağırır ve hata halinde rollback yapar.

- `GET /api/requests/{id}/history` sahip veya atanmış teknisyene sıralı olayları verir. Eski olaylar tahmin edilmez.
- `GET /api/requests/{id}/payment` aynı kapsamda ödeme ve teknisyen adını döndürür.
- `POST /api/requests/{id}/payment` yalnız talep sahibine açıktır. Durum TAMAMLANDI ve nihai maliyet dolu olmalıdır. Tutar sunucudan alınır.

## Hardware Lab ile eklenen nesne ilişkileri

- model/ComponentDiagnosis.java bir record türüdür. Kurucusu bir talep kimliği, bileşen, seviye, not, planlanan işlem, teknisyen kimliği, kayıt kimliği ve zamanları bir arada tutar. Alanlar private final, okuma metotları component() gibi isimler taşır. serviceRequestId ile kurulan ilişki bir talebe birçok tespit bağlar.
- model/HardwareComponent, DiagnosisSeverity ve RepairAction geçerli değerleri sınırlar. Genel modelin çizimi bu değerlerden teşhis üretmez.
- service/ComponentDiagnosisService.java kurucusuna ServiceApp, ComponentDiagnosisDao ve PaymentService verilir. read erişimi, save ayrıca düzenleme hakkını ve Change listesini doğrular. Result, listeyi editable bilgisiyle taşır.
- dao/ComponentDiagnosisDao.java içindeki find ve save sözleşmesini dao/jdbc/JdbcComponentDiagnosisDao.java uygular. Servisin dao.save çağrısı çalışma anında verilen nesnenin metoduna gider. Bu, arayüz üzerinden çok biçimliliktir.
- controller/ApiDtos.java içindeki ComponentDiagnosisResponse HTTP yanıtıdır. Eski talep DTO'su değişmez.

