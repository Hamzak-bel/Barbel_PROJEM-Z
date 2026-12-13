# Teknik Servis ve Arıza Takip Sistemi — Checklist

Bu liste, [roadmap.md](roadmap.md) içindeki sadeleştirilmiş MVP kapsamına göre hazırlanmıştır. Roller **Kullanıcı** (kullanıcı işlemlerini yapan kişi) ve **Teknisyen** olarak iki tanedir. Yönetici rolü ve MVP dışı özellikler kapsamda değildir.

Görevler iki kişinin tek bilgisayarda birlikte çalışmasına göre düzenlenmiştir. Kısa sürede tamamlamak için görevler gruplu yürütülür: **Üye A** backend/veritabanı, **Üye B** React arayüzü, **Ortak** entegrasyon ve teslim.

## 1. Geliştirme ortamı ve kurulum

- [x] **[Ortak] Java, Servlet API, Tomcat, Maven ve React frontend araçlarını kararlaştır.**
  - **Yapılacak:** Ders ortamı ve IntelliJ uyumluluğuna göre sürümleri seçin. Karar: bilgisayardaki JDK 27 ile geliştirme, Java 17 hedefi (`--release 17`); Jakarta Servlet API, Tomcat 10.1 ve Maven WAR; frontend için React 19.2, Vite 8 ve Node.js 24 LTS.
  - **Teknoloji:** JDK, IntelliJ IDEA, Tomcat, Maven, Node.js 24 LTS ve npm.
  - **Tamamlandı:** Seçilen teknoloji/sürümler proje planına kaydedildi.

- [x] **[Ortak] Maven WAR ve React/Vite başlangıç iskeletlerini oluştur.**
  - **Yapılan:** `backend/pom.xml`, `/api/health` Servlet'i ve `frontend/` altındaki Vite/React giriş dosyaları, proxy, API istemcisi ve temel stil oluşturuldu. Maven bağımlılıkları indirildi, WAR Java 17 hedefiyle paketlendi; npm bağımlılıkları kuruldu ve Vite üretim derlemesi başarılı.
  - **Teknoloji:** Maven WAR, Jakarta Servlet, React, Vite, npm.
  - **Tamamlandı:** Maven `package` ve Vite `build` başarılı; WAR Tomcat 10.1'e dağıtıldı; `/servis/api/health` ve Vite proxy `/api/health` çağrıları `status: ok` yanıtı verdi.

- [x] **[Ortak] Geliştirme araçlarını tek bilgisayarda hazırla.**
  - **Yapılan:** JDK 27/JAVA_HOME, mevcut Git 2.56.1, Node.js 24.22.3/npm 11.19.1, Maven 3.10.3, Tomcat 10.1.63 ve MySQL 8.4.9 sunucusu/istemcisi doğrulandı. Maven/Tomcat/Node 24 taşınabilir araçları yerel `.tools/` altında; `.tools/` Git'ten hariç tutulur. PATH ve `JAVA_HOME`, `MAVEN_HOME`, `CATALINA_HOME` kullanıcı ortamına eklendi.
  - **Sınır:** MySQL84 servisi çalışıyor; `root` hesabıyla boş parola denemesi reddedildi. DB kimlik bilgisi ayrıca yerel yapılandırma aşamasında gerekecek. Yeni ortam değişkenlerinin IntelliJ'de görünmesi için IDE/terminal yeniden başlatılmalıdır.
  - **Teknoloji:** IntelliJ IDEA, JDK, Git, Node.js/npm, Maven, Tomcat, MySQL.
  - **Tamamlandı:** Komutlar ve sürümler bu bilgisayarda doğrulandı; Maven WAR hedefi Java 17 (`--release 17`).

- [x] **[Ortak] Git sürüm kontrolü ve depo kullanımını belirle.**
  - **Yapılan:** Yerel Git deposu `main` dalında başlatıldı. Çalışan MVP ve güncel belgeler `2d9aabb` (`chore: save tested MVP before frontend redesign`) commit'i olarak kaydedildi. `.gitignore` yerel MySQL ayarını, `.tools`, Maven çıktısını ve `node_modules` klasörünü dışarıda tutuyor.
  - **GitHub:** Özel `Hamzak-bel/teknik-servis-mvp` deposu `origin` remote'u olarak ayarlandı. GitHub `main` dalının commit'i yerel `main` ile aynı. `v1.0-mvp` annotated etiketi çalışan `2d9aabb` commit'ine eklendi ve gönderildi. `feature/frontend-redesign` branch'i `main`'den oluşturulup gönderildi; tasarım değişikliği henüz yapılmadı.
  - **Öğrenme notu:** Stage commit'e girecek dosyaları seçer; commit yerel bir anlık kayıt oluşturur; push commit'i GitHub'a gönderir. Branch (`main`) çalışma çizgisidir; `origin` uzak deponun yerel adıdır.
  - **Teknoloji:** Git, GitHub.
  - **Tamamlandı:** Kaynak ve belgeler Git geçmişinde izleniyor; ilk yedek, sürüm etiketi ve geliştirme branch'i GitHub'da doğrulandı.

- [x] **[Ortak] Yerel ayar ve sır yönetimini planla.**
  - **Yapılacak:** DB bağlantı bilgilerini kaynak koda sabitlemeyin; yerel yapılandırma dosyasını repoya eklememe ve örnek ayar paylaşma yöntemini belirleyin.
  - **Teknoloji:** Git ignore kuralları, yerel properties/ortam ayarı.
  - **Tamamlandı:** Gerçek DB parolası Git geçmişine girmiyor; yerel ayar güvenli biçimde yapılandırılabiliyor.

## 2. Proje mimarisi

- [x] **[Ortak] İstek ve yanıt akışını kesinleştir.**
  - **Yapılacak:** React ekranı → apiClient.js → HTTP/JSON → Vite `/api` proxy → Servlet Controller → Service → DAO/JDBC → MySQL akışını belgeleyin. JSON yanıtının React tarafından işlenmesini ve SQL'in API Servlet'lerinde/React'te olmayacağını netleştirin.
  - **Teknoloji:** React, Vite, Servlet API, Java, JDBC, MySQL.
  - **Tamamlandı:** Onaylanan istek/yanıt akışı roadmap.md içinde kayıtlı ve geliştirici örnek cihaz isteğinin her katmandan nasıl geçtiğini açıklayabiliyor.

- [x] **[Ortak] Katmanların sorumluluklarını ve paketleri belirle.**
  - **Yapılacak:** Java backend paketlerini `model`, `dao`, `dao.jdbc`, `service`, `controller`, `filter` ve `util` sorumluluklarıyla; React frontend'i `frontend/src/api`, `components`, `pages` ve `styles` altında planlayın. `database/` SQL betikleri Java paketlerinden ayrı kalır.
  - **Teknoloji:** Java paket yapısı, Maven WAR, React/Vite klasör yapısı.
  - PROJECT_STRUCTURE.md gerçek paket ve dosyaları listeler.

- [x] **[Ortak] İki rolün izinlerini ve durum akışını kesinleştir.**
  - **Karar:** Kullanıcı yalnızca kendi cihaz/taleplerini görür, cihaz ekler ve kendi cihazı için talep açar; teknisyen yalnızca kendisine atanan talepleri görür ve teşhis, onarım notu, durum ve maliyeti günceller. İki demo hesaptan başka kayıt açma yoktur; yönetici ve kayıt ekranı MVP dışıdır.
  - **Durum:** Yeni talepler otomatik olarak tek demo teknisyene atanır ve `ATANDI` başlar. İzin verilen geçişler `ATANDI → İNCELEMEDE → ONARIMDA → TAMAMLANDI` veya `İNCELEMEDE/ONARIMDA → ONARILAMADI`; son durumlar terminaldir.
  - **Teknoloji:** Java enum, Service kuralları, Jakarta Servlet oturumu.
  - **Tamamlandı:** Roller, kayıt sahipliği ve geçerli geçişler bu dosyada, roadmap.md ve PROJECT_STRUCTURE.md'de aynı şekilde kayıtlı.

- [x] **[Ortak] URL, form ve veri sözleşmelerini paylaş.**
  - **Karar:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET/POST /api/devices`, `GET/POST /api/requests`, `GET /api/requests/{id}`, `POST /api/requests/{id}/work`. JSON kullanılacak; Vite `/api` yolunu `http://localhost:8080/servis` adresine iletir. Oturum cookie'si fetch isteklerinde gönderilir.
  - **Teknoloji:** React fetch, Vite proxy, Servlet API, JSON.
  - **Tamamlandı:** HTTP rotaları ve rol izinleri kararlaştırıldı, proje belgelerine işlendi.

## 3. Veritabanı tasarımı

- [x] **[Ortak] İlişki diyagramını ve tablo alanlarını belirle.**
  - **Yapılacak:** Kullanıcı/teknisyen hesapları, cihazlar, servis talepleri ve ihtiyaç varsa işlem notlarının ilişkilerini çizin. İki rolü kullanıcı tablosundaki rol alanıyla temsil et.
  - **Teknoloji:** MySQL Workbench veya ER diyagram aracı.
  - **Tamamlandı:** PK, FK ve bire-çok ilişkiler diyagramda belli; kullanıcı-cihaz-talep bağlantısı takip edilebiliyor.

- [x] **[Ortak] Tablo alanları ve kısıtları belirle.**
  - **Yapılacak:** `users` (rol, ad, e-posta, parola özeti, aktiflik), `devices` (sahip, tür, marka, model, seri no), `service_requests` (cihaz, sahibi, durum, açıklama, maliyet, tarih) alanlarını netleştirin. İşlem notlarının ayrı tablo olup olmayacağına MVP ihtiyacına göre karar verin.
  - **Teknoloji:** MySQL 8.x, ER diyagramı.
  - **Tamamlandı:** Her alanın tipi, null/unique kuralı ve ilişkisi dokümante; maliyet sabit hassasiyetli decimal olarak planlanmış.

- [x] **[Ortak] Veri silme ve geçmiş saklama davranışını belirle.**
  - **Karar:** Kullanıcılar `active` alanıyla pasifleştirilir; cihaz ve talepler MVP'de fiziksel silinmez. İlişkili kaydı korumak için FK silme davranışı RESTRICT olur. Durum geçmişi ayrı tutulur. Notların güncel değeri talep satırındadır.
  - **Teknoloji:** MySQL foreign key ve kısıtları.
  - **Tamamlandı:** Her FK için silme davranışı belli ve ilişkisiz kayıt bırakmıyor.

- [x] **[Ortak] Geliştirme verisi ve başlangıç hesabı yöntemini planla.**
  - **Karar:** Seed dosyasında bir demo Kullanıcı ve tek demo Teknisyen hesabı bulunur; yeni talep otomatik Teknisyene atanır. Parolalar hash olarak tutulur, gerçek parola Git'e eklenmez.
  - **Teknoloji:** MySQL geliştirme verisi.
  - **Tamamlandı:** Yeni kurulan yerel DB'de Kullanıcı ve Teknisyen rolleri için temel akış başlatılabiliyor.

- [x] **[Ortak] Şema kurulum ve JDBC yapılandırma yaklaşımını belirle.**
  - **Karar:** `schema.sql` tabloları `users`, `devices`, `service_requests` sırasıyla oluşturacak; JDBC ayarları yerel yapılandırmadan okunacak ve gerçek sır depoya eklenmeyecek.
  - **Teknoloji:** MySQL, JDBC, MySQL Connector/J.
  - **Tamamlandı:** Boş DB'den gerekli tablolar oluşturulabiliyor; bağlantı ayarı kaynak koda sır olarak yazılmıyor.

- [x] **[Üye A] MVP MySQL şemasını ve yerel JDBC ayar örneğini hazırla.**
  - **Yapılan:** `database/schema.sql` üç ilişki tablosunu, FK/unique/check kısıtlarını ve indeksleri kurar. `DatabaseConnection` yerel `backend/database.local.properties` dosyasını okur; `.example` dosyası parola içermez.
  - **Tamamlandı:** `DatabaseSchemaInstaller` şemayı MySQL'e uyguladı ve JDBC metadata üzerinden `users`, `devices`, `service_requests` tablolarını doğruladı. Gerçek parola yalnızca Git dışı yerel dosyada; var olan parola değiştirilmedi.

## 4. Java ve OOP sınıfları

- [x] **[Ortak] Ortak `User` ve `Technician` model kararını kesinleştir.**
  - Soyut User ortak alanları taşır. Customer ve Technician getRole metodunu ezer.
  - **Teknoloji:** Java class, inheritance, encapsulation.
  - **Tamamlandı:** Ortak/teknisyene özel alanlar ayrılmış; private alanlar ve constructor sorumlulukları belirli.

- [x] **[Ortak] Cihaz ve servis talebi model alanlarını belirle.**
  - **Yapılacak:** `Device` ve `ServiceRequest` için zorunlu alanları, constructor'ları ve anlamlı doğrulamaları belirleyin. Talep durumu ve maliyet değişikliği kontrollü davranışlarla yapılsın.
  - **Teknoloji:** Java sınıfları, constructor, encapsulation.
  - **Tamamlandı:** Sahibi/cihazı/açıklaması olmayan talep ve geçersiz maliyet gibi durumlar model tasarımında engelleniyor.

- [x] **[Ortak] Rol ve servis durumu enum'larını planla.**
  - **Karar:** Roller `USER`, `TECHNICIAN`; durumlar `ATANDI`, `İNCELEMEDE`, `ONARIMDA`, `TAMAMLANDI`, `ONARILAMADI`.
  - **Teknoloji:** Java enum.
  - **Tamamlandı:** Rol/durum adları UI, Service ve DB arasında aynı anlamda kullanılıyor.

- [x] **[Ortak] DAO sözleşmelerini belirle.**
  - **Karar:** `UserDao` e-posta ile bulma; `DeviceDao` oluşturma/sahibe göre listeleme; `ServiceRequestDao` oluşturma, kimliğe/sahibe/teknisyene göre bulma ve onarım alanlarını güncelleme işlemlerini sağlar.
  - **Teknoloji:** Java interface, JDBC.
  - **Tamamlandı:** DAO yalnız veri erişiminden sorumlu; HTTP veya React bağımlılığı yok; gereksiz interface yok.

- [x] **[Üye A] Service ve koleksiyon kullanımını belirle.**
  - **Yapılacak:** Kimlik doğrulama, cihaz, talep işlemleri ve durum kurallarını Service sorumluluklarına ayırın; liste sonuçlarını `List`/`ArrayList` ile taşıyın.
  - **Teknoloji:** Java OOP, Collections.
  - **Tamamlandı:** İş kuralları Controller'dan ayrılmış; ArrayList kalıcı DB yerine geçmiyor; abstraction/polymorphism gerçek ihtiyaca bağlanmış.

## 5. Backend geliştirme

- [x] **[Üye A] JDBC bağlantı katmanını kur.**
  - **Yapılacak:** Yerel ayarlardan MySQL bağlantısı açan yardımcı yapı planlayın/oluşturun ve JDBC kaynaklarını güvenli kapatın.
  - **Teknoloji:** Java JDBC, MySQL Connector/J.
  - **Tamamlandı:** `DatabaseConnection` yerel ayar dosyasından JDBC bağlantısı açıyor. Kullanıcının güncellediği mevcut kimlik bilgileriyle bağlantı başarılı oldu; sır çıktıya yazılmadı.

- [x] **[Üye A] Gerekli DAO sorgularını hazırla.**
  - **Yapılacak:** Kullanıcıyı bulma, cihaz kaydı/listeleme, servis talebi oluşturma/listeleme ve teknisyen güncelleme sorgularını uygulayın.
  - **Teknoloji:** JDBC, PreparedStatement, MySQL.
  - **Tamamlandı:** SQL yalnız DAO'da bulunuyor; parametreler PreparedStatement ile bağlanıyor; DAO model nesneleri/liste döndürüyor.

- [x] **[Üye A] Kullanıcıya ait cihaz ve talepleri Service ile sınırla.**
  - **Yapılacak:** Giriş yapan kullanıcının kimliğini kullanarak kendi kayıtlarını listeleyin; cihaz sahibi ile talep sahibinin uyuşmasını doğrulayın.
  - **Teknoloji:** Java Service, DAO.
  - **Tamamlandı:** Başka kullanıcıya ait cihazla talep açılamıyor ve başka kullanıcının kayıtları döndürülmüyor.

- [x] **[Üye A] Talep durumu, onarım notu ve maliyet güncellemesini uygula.**
  - **Yapılacak:** Geçerli durum geçişlerini, boş açıklama ve negatif maliyet kontrollerini Service'te yapın. Talep tarihçesi MVP'de ayrı tutulmayacaksa mevcut talep kaydını güncelleyin.
  - **Teknoloji:** Java Service, enum, JDBC, MySQL decimal.
  - **Tamamlandı:** Geçersiz güncelleme reddediliyor; geçerli güncelleme kalıcılaşıyor ve kullanıcı görünümünde izlenebiliyor.

- [x] **[Üye A] JSON API Servlet uçlarını oluştur.**
  - **Yapılacak:** HTTP API isteklerini alıp Service çağrılarına yönlendirin; JSON yanıt üretin. Servlet içine SQL koymayın.
  - **Teknoloji:** Jakarta Servlet API, HTTP GET/POST, JSON dönüştürme kütüphanesi (seçilecek).
  - **Tamamlandı:** Her API rotası doğru Service metoduna gidiyor; JSON istek/yanıtları seçilen kütüphaneyle çevriliyor; hata yanıtları tutarlı.

- [x] **[Üye A] API isteklerinde HTTP yanıtlarını düzenle.**
  - **Yapılacak:** API başarı ve hata durumlarında uygun HTTP durum kodu ve JSON gövdesi döndürün; React yanıtı işleyip ekranı güncellesin.
  - **Teknoloji:** Servlet response, HTTP status code, JSON.
  - **Tamamlandı:** React başarı mesajı gösteriyor; tekrar gönderim davranışı kullanıcıya açık.

- [x] **[Üye A] Hata ve boş sonuç mesajlarını View'a aktar.**
  - **Yapılacak:** Service/API hatalarını JSON biçiminde döndürün; React bunları form mesajlarına veya hata görünümüne aktarır. Teknik ayrıntıyı kullanıcıya göstermeyin.
  - **Teknoloji:** Servlet JSON yanıtı, React state.
  - **Tamamlandı:** API hata yanıtı kontrollü; React boş liste ve hata durumunu anlaşılır gösteriyor.

## 6. Frontend geliştirme

- [x] **[Üye B] React uygulama iskeletini ve ortak stilleri hazırla.**
  - **Yapılacak:** Başlık, iki role göre navigasyon alanı, içerik düzeni, buton/form/tablo ve durum görünümü için tutarlı temel oluşturun.
  - **Teknoloji:** React, JSX, HTML, CSS.
  - **Tamamlandı:** React uygulaması ortak navigasyon ve stillerle açılıyor; localhost'ta okunabilir.

- [x] **[Üye B] Giriş ekranını hazırla.**
  - **Yapılacak:** E-posta/kullanıcı adı, parola, hata mesajı ve giriş sonrası akış alanlarını tasarlayın.
  - **Teknoloji:** React JSX, CSS.
  - **Tamamlandı:** Form backend'in belirlediği alan adlarıyla giriş isteği gönderiyor.
  - **Login tasarım güncellemesi:** Giriş arayüzü `LoginPage.jsx` bileşenine ayrıldı; erişilebilir şifre göster/gizle kontrolü, `TechnicianArtwork.jsx` harici görsel bileşeni ve CSS/SVG HUD efektleri, hareket azaltma tercihini gözeten animasyonlar ve mobil/tablet düzeni eklendi. Görsel `frontend/public/images/technician-repair.jpeg` dosyasından yüklenir. Mevcut `/auth/login` isteği, cookie oturumu, hata mesajları ve rol bazlı yönlendirme korundu. Kayıt, parola sıfırlama ve beni hatırla akışları MVP'de bulunmadığı için eklenmedi.
  - **Doğrulama:** `frontend` dizininde `npm run build` başarılı. Çalışan Vite proxy ve backend üzerinden kullanıcı ile teknisyen login/logout çağrıları başarılı; dönen roller ve oturum cookie'si doğrulandı.
  - **Yerleşim düzeltmesi:** Boş dekoratif `<div>` elemanları grid’in doğrudan öğeleri olup otomatik ek satır/sütun oluşturuyordu; bu elemanlar kaldırıldı ve iki içerik paneli aynı grid satırında açıkça 1. ve 2. sütuna yerleştirildi. Eski genel `.login-card` kurallarıyla çakışmayı önlemek için kart sınıfı `login-auth-card` yapıldı. Chrome ekran görüntüleri 1920×1080, 1600×900, 1366×768 ve 390×844 boyutlarında kontrol edildi; mobil ölçümde belge genişliği viewport genişliğine eşit (390 px).
  - **İllüstrasyon/animasyon doğrulaması:** 1600×900 Chrome kontrolünde iki grid sütunu 800/800 px, kart 520 px ortalı; JPEG doğal oranı korunarak 550×378 px kutuda yüklendi. Gerçek animasyon ölçümünde floating görsel transform'u, HUD halka dönüş matrisi ve devre stroke offset'i 750 ms arayla değişti. `prefers-reduced-motion` etkinleştirildiğinde animasyon süresi 0.01 ms/tek tekrar olarak doğrulandı; mobil belge genişliği 390 px kaldı.

- [x] **[Üye B] Kullanıcı cihaz ekranlarını hazırla.**
  - **Yapılacak:** Cihaz listesi ve cihaz ekleme formunda tür, marka, model ve seri numarası alanlarını gösterin.
  - **Teknoloji:** React JSX, CSS; JavaScript/JSX.
  - **Tamamlandı:** Liste, boş durum ve cihaz ekleme formu mevcut; alanlar backend sözleşmesiyle uyumlu.

- [x] **[Üye B] Kullanıcı servis talebi ve takip ekranlarını hazırla.**
  - **Yapılacak:** Kullanıcının cihaz seçip arızayı bildireceği formu; kendi taleplerini, durum ve maliyet bilgisini göreceği liste/detayı oluşturun.
  - **Teknoloji:** React JSX, CSS.
  - **Tamamlandı:** Talep açma ve takip için gereken alanlar gösteriliyor; başka kullanıcıye ait kayıt bilgisi UI'a aktarılmıyor.

- [x] **[Üye B] Teknisyen servis ekranını hazırla.**
  - **Yapılacak:** Servis taleplerini görme ve seçilen talebe tespit, onarım notu, durum ve maliyet girme arayüzü oluşturun.
  - **Teknoloji:** React JSX, CSS.
  - **Tamamlandı:** Teknisyen iş akışının her alanı formda yer alıyor ve güncelleme isteği doğru endpoint'e gidiyor.

- [x] **[Üye B] Hata ve erişim ekranlarını hazırla.**
  - **Yapılacak:** Yetkisiz erişim, bulunamayan kayıt ve form doğrulama hataları için kısa, yönlendirici mesajlar gösterin.
  - **Teknoloji:** React JSX, CSS.
  - **Tamamlandı:** Hatalı akış kullanıcıya anlaşılır mesaj ve uygun geri dönüş bağlantısı sunuyor.

## 7. Frontend ve backend entegrasyonu

- [x] **[Ortak] Kullanıcı cihaz kaydetme/listeleme akışını bağla.**
  - Form ApiServlet üzerinden ServiceApp ve DeviceDao ile çalışır. Sahip kimliği oturumdan gelir.
  - **Teknoloji:** React fetch API, Servlet JSON API, Java Service, JDBC, MySQL.
  - **Tamamlandı:** Tarayıcıdan eklenen cihaz DB'de doğru kullanıcıya bağlı ve listede görünür.

- [x] **[Ortak] Kullanıcı servis talebi oluşturma/takip akışını bağla.**
  - **Yapılacak:** Cihaz seçimi ve arıza açıklamasını Service'e iletin; oluşan talebi kullanıcı listesi/detayına taşıyın.
  - **Teknoloji:** React, fetch API, Servlet JSON API, JDBC, MySQL.
  - **Tamamlandı:** Talep DB'de doğru cihaz/sahiple kayıtlı ve kullanıcı ekranında durumuyla görünür.

- [x] **[Ortak] Teknisyen güncelleme akışını bağla.**
  - **Yapılacak:** Servis listesi ve güncelleme formunu Service ve DAO ile bütünleştirin.
  - **Teknoloji:** React, fetch API, Servlet JSON API, Java, JDBC.
  - **Tamamlandı:** Teknisyenin kaydettiği durum/not/maliyet kullanıcı talep detayında gösterilir.

- [x] **[Ortak] URL, HTTP methodu, alan adları ve hata akışlarını birlikte gözden geçir.**
  - **Yapılacak:** React API çağrılarıyla Servlet URL eşlemelerini ve JSON alanlarıyla Java model/Service alanlarını karşılaştırın.
  - **Teknoloji:** Git, IntelliJ, Vite, Tomcat.
  - **Tamamlandı:** Her React API çağrısı doğru endpoint ve HTTP yöntemiyle çalışır; yanıt/hata kullanıcı arayüzünde uygun gösterilir.
  - **Smoke doğrulaması:** Kullanıcı giriş yaptı, cihaz/talep oluşturdu; teknisyen atanan talebi güncelledi; kullanıcı yeni durumu gördü. Kullanıcının teknisyen güncelleme uç noktasına erişimi HTTP 403 ile reddedildi. Geçici doğrulama kayıtları silindi.

- [x] **[Ortak] Tarayıcıda manuel MVP testlerini tamamla.**
  - **Sonuç:** Kullanıcının bildirdiği üzere giriş, cihaz ekleme, talep oluşturma, arıza tespiti, onarım notu, maliyet, durum güncelleme ve hata kontrollerini kapsayan 18 testin 18'i başarılı.
  - **Kanıt kaynağı:** Kullanıcının tarayıcı üzerinden yaptığı manuel test bildirimi; bu oturumda testleri tekrar etmedim.

## 8. Kullanıcı girişi ve yetkilendirme

- [x] **[Ortak] Parola saklama ve doğrulama yaklaşımını belirle.**
  - **Yapılacak:** Açık metin parola saklamayın; uygun parola hash yaklaşımını seçin ve kullanıcı tablosunda hash tutun.
  - **Teknoloji:** Java parola hash mekanizması, MySQL.
  - **Tamamlandı:** DB'de parola açık metin değil; doğru parola doğrulanıyor, yanlış parola kabul edilmiyor.

- [x] **[Ortak] Kimlik doğrulama Service akışını oluştur.**
  - **Yapılacak:** E-posta/kullanıcıyı bulup parola ve aktiflik kontrolü yapın; oturum için gereken kullanıcı kimliği/rolü döndürün.
  - **Teknoloji:** Java Service, UserDao.
  - **Tamamlandı:** Başarısız girişte oturum açılmıyor ve hassas bilgi açıklanmıyor.

- [x] **[Ortak] React giriş/çıkış ekranı ile Servlet oturum akışını bağla.**
  - **Yapılacak:** Başarılı girişte kullanıcı kimliği/rolünü oturuma koyun; çıkışta oturumu sonlandırın.
  - **Teknoloji:** React, fetch, Servlet, HTTP Session.
  - **Tamamlandı:** Kullanıcı ve Teknisyen için giriş sonrası uygun ekran açılıyor; çıkış sonrası korumalı API erişimi engelleniyor.

- [x] **[Ortak] Oturum, rol ve kayıt sahipliğini backend'de doğrula.**
  - **Yapılacak:** Oturumsuz erişimi engelleyin; teknisyen işlemlerinde teknisyen rolünü, kullanıcı kayıtlarında sahipliği kontrol edin. Menü gizlemek tek başına yetki kontrolü değildir.
  - **Teknoloji:** Servlet Filter/Controller, Java Service.
  - **Tamamlandı:** URL veya form alanı elle değiştirilerek başka role/kullanıcıya ait işlem yapılamıyor.

## 9. Dokümantasyon ve proje teslimi

- [x] **[Ortak] README kurulum ve çalıştırma adımlarını yaz.**
  - **Yapılacak:** JDK/Maven/Tomcat/Node.js/npm/MySQL gereksinimleri, yerel DB kurulumu, yapılandırma, Vite ve Tomcat'i başlatma, demo hesaplarını edinme adımlarını açıklayın.
  - **Teknoloji:** Markdown, Git.
  - **Tamamlandı:** README'de Maven WAR ve Vite komutları, Tomcat dağıtımı, MySQL şeması/yerel sır ayarı, demo hesapları ve klasör özeti yer alıyor.

- [x] Mimari ve tablo ilişkileri PROJECT_STRUCTURE.md içinde belgelendi.
  - **Yapılacak:** Katman akışı, ana sınıflar ve tablolar arası ilişkileri kısa açıklama/diyagramla gösterin.
  - **Teknoloji:** Markdown, ER/UML çizim aracı.
  - **Tamamlandı:** Diyagramlar iki rolü ve teslim edilen MVP yapısını doğru yansıtıyor.

- [ ] **[Ortak] Teslim öncesi temiz kurulum ve demo provası yap.**
  - **Yapılacak:** Projeyi aynı bilgisayardaki temiz çalışma kopyasında kurun; kullanıcı cihaz ekleyip talep açsın, teknisyen güncellesin ve kullanıcı sonucu görsün.
  - **Teknoloji:** Git, IntelliJ, Maven, Node.js/npm, Vite, Tomcat, MySQL, tarayıcı.
  - **Tamamlandı:** README ile uygulama açılıyor ve iki rolün ana senaryosu tekrar edilebilir.

- [ ] **[Ortak] Sunum akışını hazırla.**
  - **Yapılacak:** Mimari/OOP, backend akışı, ekranlar ve Kullanıcı → Teknisyen senaryosunu sırayla anlatacak bir sunum akışı oluştur.
  - **Teknoloji:** Uygulama, mimari/ER diyagramı ve sunum aracı.
  - **Tamamlandı:** Projenin amacı, katmanları ve ana senaryosu anlaşılır biçimde anlatılabiliyor.

## 10. Sunum demo verisi

- [x] Mevcut `users` → `devices` → `service_requests` ilişkileri, demo hesapları ve durum geçişleri incelendi; onaylı frontend değişiklikleri `0edcb9d` commit'i olarak `feature/frontend-redesign` dalına push edildi.
- [x] `database/demo-data.sql` oluşturuldu: 10 cihaz ve 12 talep için sentetik seri numaralı, tekrar çalıştırmaya karşı korumalı kayıtlar.
- [x] Yerel veritabanı yedeği al (`database/backups/servis_db-before-demo-20261213-171519.sql`); yedek klasörü `.gitignore` ile Git dışında.
- [x] Demo SQL'i iki kez çalıştır; tekrar çalıştırmada mükerrer oluşmadı. SQL doğrulaması 10 cihaz, 12 talep ve durum dağılımı 3/3/2/3/1 verdi; yanlış FK, atanan talepte erken teşhis/onarım ve maliyetsiz kapanmış kayıt bulunmadı.
- [x] Vite üretim derlemesi başarılı. API üzerinden müşteri/teknisyen girişleri, iki rolde 10 cihaz/12 demo talep, durum dağılımı ve 10.600,00 ₺ kayıtlı nihai tutar doğrulandı. Vite `:5173` ve Tomcat health `:8080/servis/api/health` erişilebilir.
- [x] Kullanıcı manuel olarak demo kartları, arama/filtre, takip çizelgeleri ve açık/koyu tema görünümünü inceledi ve onayladı.
- [x] README'ye başka bilgisayarda kurulum, yedekleme ve geri yükleme yönergeleri eklendi.
- [x] Kullanıcının manuel inceleme ve commit onayı alındı; demo veri değişiklikleri istenen mesajla `feature/frontend-redesign` dalına kaydedildi.

## 11. OOP mimari refactoring

- [x] Stage 0: `refactor/oop-architecture` branch'i güncel `feature/frontend-redesign` tabanından oluşturuldu; `OOP_ANALYSIS.md` ve `OOP_REFACTOR_PLAN.md` branch'e korunarak kaydedildi.
- [x] Mevcut API davranışını salt-okuma regresyon betiğiyle kayda al: `backend/scripts/api-regression.mjs`. Login/session, cihaz/talep JSON alanları, null alanların JSON'dan çıkarılması, 401/403 rol kontrolleri, logout ve 10 demo cihaz/12 talep durum dağılımı doğrulandı.
- [x] Baseline `mvn -f backend/pom.xml -q test` başarılı; mevcut backend'de test sınıfı olmadığı ayrıca kaydedildi. API smoke/regresyon betiği yerel Tomcat/MySQL üzerinde başarılı.
- [x] Stage 1: abstract `User`, `Customer`, `Technician`, `Device`, `ServiceRequest` ve `UserRole.fromDatabase`/`User.fromRole` eklendi. JUnit Jupiter yalnız `test` scope'unda; domain testleri 4/4 geçti (roller, ilişki, zorunlu alanlar, geçişler, maliyet ve hata atomikliği).
- [x] Stage 2: `UserDao`, `DeviceDao`, `ServiceRequestDao` ile `JdbcUserDao`, `JdbcDeviceDao`, `JdbcServiceRequestDao` oluşturuldu. `JdbcRowMapper` tipli ilişkileri kuruyor. Yerel DB read-only entegrasyon testi 1/1, domain testleri 4/4 geçti; test hiçbir satır yazmadı.
- [x] Stage 3 ve 4 kapsamında ServiceApp DAO arayüzlerine, ApiServlet tipli DTO dönüşümüne geçti.
- [x] Stage 5 kapsamında eski yollar kaldırıldı. Maven 6/6, WAR dağıtımı, Vite build, API okuma/yazma ve JSON karşılaştırması geçti. Görsel tekrar kontrolü açık.

## 12. Premium frontend V2

- [x] İzole dal, ortak tema, giriş, navigasyon, istatistikler, dağılım, mobil liste ve form geri bildirimi tamamlandı.
- [x] Altı aşamada üretim derlemesi ve erişim kontrolleri geçti. Edge ile iki rol, iki tema ve altı genişlik kontrol edildi.
- [x] Geçici kayıtlarla müşteri ve teknisyen akışı tamamlandı. Test satırları temizlendi. API regresyonu ve Maven 6/6 geçti.
- [x] LCP ve CLS ölçümleri ile test kapsamı [V2 raporuna](FRONTEND_V2_REPORT.md) kaydedildi.
- [ ] V2 manuel tasarım onayı.

## Final sprint • doğrulama

- [x] Yerel yedek, izole dal, iki tekrar çalıştırılabilir migration ve temiz şema kurulumu
- [x] Başlangıç olayı, gerçek geçişler, tekrarsız geçmiş, yetki ve rollback
- [x] Demo ödeme, sunucu tutarı, çift gönderim ve ödenen maliyetin korunması
- [x] A4 makbuzu ve Edge PDF üretimi
- [x] 8 Maven testi, Java 17, WAR, Tomcat, API regresyonu ve Vite build
- [x] Her iki rol, tema, altı genişlik, arama, filtre ve geçici kayıt temizliği
- [x] Sekiz SVG, çevrimdışı site, 20 ders ve 58 soruluk sunum rehberi
- [ ] İnsan gözüyle son kontrol, iki kişilik prova ve onay sonrası merge
