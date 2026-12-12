# Proje Klasör ve Paket Yapısı

Bu tasarım [roadmap.md](roadmap.md) ve [checklist.md](checklist.md) ile uyumludur: frontend React/Vite, backend Java Servlet API/JDBC/MySQL; roller Kullanıcı ve Teknisyen. JDK 27 yerel geliştirme, Java 17 derleme hedefi (`--release 17`), Jakarta Servlet API, Tomcat 10.1, Maven WAR, React 19.2, Vite 8 ve Node.js 24 LTS/npm kullanılır. **İlk dikey MVP akışı tamamlandı:** oturum açma, cihaz/talep oluşturma ve teknisyen güncellemesi MySQL üzerinden çalışır.

## 1. Klasör ağacı

```text
javaproje/
├── .gitignore
├── .tools/                             # Yerel, Git'te izlenmeyen araçlar
├── README.md
├── roadmap.md
├── checklist.md
├── PROJECT_STRUCTURE.md
├── database/
│   ├── schema.sql
│   └── seed.sql
├── frontend/                         # React uygulaması (npm projesi)
│   ├── package.json
│   ├── package-lock.json             # npm tarafından üretilecek
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/
│       │   └── apiClient.js
│       ├── components/
│       │   ├── Navigation.jsx
│       │   └── StatusBadge.jsx
│       ├── pages/
│           ├── LoginPage.jsx
│           ├── UserDevicesPage.jsx
│           ├── UserRequestsPage.jsx
│           ├── RequestDetailPage.jsx
│           └── TechnicianRequestsPage.jsx
│       └── styles/
│           └── style.css
└── backend/                           # Java Servlet WAR (Maven projesi)
    ├── pom.xml
    └── src/
        └── main/
            ├── java/com/ekip/servis/
            │   ├── model/
            │   │   ├── User.java
            │   │   ├── Technician.java
            │   │   ├── Device.java
            │   │   ├── ServiceRequest.java
            │   │   ├── UserRole.java
            │   │   └── RequestStatus.java
            │   ├── dao/
            │   │   ├── UserDao.java
            │   │   ├── DeviceDao.java
            │   │   ├── ServiceRequestDao.java
            │   │   └── jdbc/
            │   │       ├── JdbcUserDao.java
            │   │       ├── JdbcDeviceDao.java
            │   │       └── JdbcServiceRequestDao.java
            │   ├── service/
            │   │   ├── AuthService.java
            │   │   ├── DeviceService.java
            │   │   └── ServiceRequestService.java
            │   ├── controller/
            │   │   ├── AuthApiServlet.java
            │   │   ├── DeviceApiServlet.java
            │   │   └── ServiceRequestApiServlet.java
            │   ├── filter/
            │   │   └── ApiAuthFilter.java
            │   └── util/
            │       └── DatabaseConnection.java
            └── resources/
                └── (yalnızca sır içermeyen ayar örneği gerekiyorsa)
```

Ağaç planlanan hedef yapıdır; mevcut IntelliJ projesinde bulunan `src/Main.java` gibi dosyalar bu planla otomatik değiştirilmez. Uygulama iskeleti oluşturma aşamasında mevcut başlangıç projesinin bu hedefe nasıl taşınacağı ayrıca ele alınır.

## 2. Kullanılan terimler

- **Frontend:** Kullanıcının tarayıcıda gördüğü ve etkileşim kurduğu arayüz.
- **Backend:** İstekleri doğrulayan, iş kurallarını çalıştıran ve veritabanına erişen sunucu kodu.
- **Paket:** Java sınıflarını görevlerine göre isim alanlarında gruplamak için kullanılan düzen. Örneğin `model` paketi iş nesnelerini tutar.
- **API:** Frontend'in backend'e belirli bir adres ve biçim üzerinden istek göndermesini sağlayan sözleşme.
- **JSON:** Java ve JavaScript arasında veri taşımak için kullanılan metin biçimi.
- **SPA (Single Page Application):** Tek temel HTML sayfası yükleyip ekran içeriğini React ile güncelleyen uygulama biçimi.
- **JSX:** JavaScript içinde HTML'e benzeyen arayüz tanım biçimi.
- **Vite:** React kaynaklarını geliştirme sırasında sunan ve teslim için derleyen araç.
- **Node.js/npm:** Vite ve React frontend bağımlılıklarını çalıştıran JavaScript ortamı ve paket yöneticisi.
- **Servlet:** Java backend'inde HTTP isteğini karşılayan sunucu sınıfı.
- **DAO/JDBC:** DAO veritabanı işlemlerini ayıran tasarım yaklaşımıdır; JDBC Java'nın SQL veritabanına bağlanma arabirimidir.
- **WAR:** Java web uygulamasının Tomcat üzerinde çalıştırılabilen paket biçimi.

## 3. Kök dizindeki belgeler ve yapılandırma

### `.gitignore` — Git/depo düzeni

- **Neden var, içinde ne bulunur?** IDE geçicileri, derleme çıktıları (`backend/target`), Node paketleri (`frontend/node_modules`), Vite derleme çıktısı, yerel araç arşivleri (`.tools/`) ve kişisel yapılandırma gibi depoya girmemesi gereken yollar.
- **Teknoloji/katman:** Git yapılandırması; uygulama katmanı değil.
- **İletişim:** Git bu kuralları kullanıp belirtilen yerel dosyaları değişiklik takibinden çıkarır.
- **Ne zaman oluşturulur?** Kurulum ve depo aşamasında.
- **Olmasaydı:** Geçici dosyalar, büyük bağımlılık klasörleri veya yerel sırlar depoya eklenebilirdi.

### `.tools/` — Bu bilgisayara özel geliştirme araçları

- **Neden var, içinde ne bulunur?** Bu bilgisayarda PATH'te olmayan Maven, Tomcat ve Node.js 24 taşınabilir sürümleri. Klasör `.gitignore` ile depodan hariç tutulur.
- **Teknoloji/katman:** Maven, Apache Tomcat, Node.js/npm; geliştirme ortamı, uygulama katmanı değil.
- **İletişim:** Maven `backend/pom.xml` dosyasını işler; Tomcat WAR'ı çalıştırır; Node/npm `frontend/package.json` dosyasını kullanır.
- **Ne zaman oluşturuldu?** Ortam araçları hazırlanırken.
- **Olmasaydı:** İlgili araçların ayrı indirilip kullanıcıya özel yolların PATH/JAVA_HOME ayarlarında tutulması gerekirdi.

### `README.md` — Kurulum ve çalıştırma kılavuzu

- **Neden var, içinde ne bulunur?** JDK, Maven, Tomcat, Node.js/npm ve MySQL ön koşulları; DB kurulum adımları; backend/frontend'i localhost'ta başlatma yönergeleri.
- **Teknoloji/katman:** Markdown dokümantasyonu.
- **İletişim:** Geliştirici yönergeleri izleyerek backend'i Tomcat'te, frontend'i Vite'ta çalıştırır.
- **Ne zaman oluşturulur?** Kurulum kararları sırasında açılır, teslimden önce gerçek yönergelerle tamamlanır.
- **Olmasaydı:** Projeyi tekrar çalıştırmak için geliştiricinin hafızasına veya sözlü yönergelere ihtiyaç olurdu.

### `roadmap.md`, `checklist.md`, `PROJECT_STRUCTURE.md` — Plan belgeleri

- **Neden var, içinde ne bulunur?** Sırasıyla proje kapsamı ve yol haritası, görev ilerlemesi, bu klasör planının gerekçeleri.
- **Teknoloji/katman:** Markdown; uygulama kodundan bağımsız dokümantasyon.
- **İletişim:** Geliştirme kararları ve ilerleme bu belgelerde takip edilir; uygulama bu dosyaları çalıştırmaz.
- **Ne zaman oluşturulur?** Planlama aşamasında (mevcut belgeler).
- **Olmasaydı:** Kapsam ve mimari kararlar tek yerde bulunmaz, görev ilerlemesi görünmez olurdu.

## 4. Veritabanı klasörü: `database/`

Bu klasör MySQL veritabanı katmanının kurulum betiklerini tutar. Java DAO'ları betikleri doğrudan çalıştırmaz; geliştirici bu SQL'i MySQL'de uygular.

### `database/schema.sql`

- **Neden/İçerik:** `users`, `devices`, `service_requests` tabloları ile PK/FK, unique ve zorunlu alan kurallarını tanımlar.
- **Teknoloji/katman:** MySQL SQL; veritabanı.
- **İletişim:** Tablo ve sütun isimleri Java model/DAO SQL'leriyle uyuşur.
- **Ne zaman:** ER modeli kararlaştırılınca.
- **Olmasaydı:** Şema elle ve farklı biçimde kurulabilir, backend'in beklediği alanlarla uyuşmayabilirdi.

### `database/seed.sql`

- **Neden/İçerik:** Yerel demo için kullanıcı, tek/örnek teknisyen ve gerekli başlangıç kayıtlarını üretir. Gerçek parola veya kişisel veri koyulmaz.
- **Teknoloji/katman:** MySQL SQL; veritabanı.
- **İletişim:** Önce `schema.sql` çalışır; sonra başlangıç verileri eklenir ve DAO'lar bunları okur.
- **Ne zaman:** Şema netleştikten sonra.
- **Olmasaydı:** Her yeni kurulumda demo verisini elle oluşturmak gerekirdi.

## 5. Frontend: `frontend/`

React kaynakları Java backend'den ayrı tutulur. Bu klasör Node.js/npm projesidir; Java paketi değildir.

### `frontend/package.json`

- **Neden/İçerik:** React, React DOM ve Vite bağımlılıklarını ve geliştirme/derleme komutlarını tanımlar.
- **Teknoloji/katman:** npm/JSON; frontend.
- **İletişim:** npm bu dosyaya bakarak Vite ve React araçlarını kurar/çalıştırır.
- **Ne zaman:** Frontend iskeleti kurulduğunda Vite tarafından üretilir, gerektiğinde güncellenir.
- **Olmasaydı:** Frontend bağımlılıklarını ve çalıştırma komutlarını standart biçimde yönetmek zorlaşırdı.

### `frontend/package-lock.json`

- **Neden/İçerik:** Kurulan npm paketlerinin kesin sürüm ağacını kaydeder.
- **Teknoloji/katman:** npm JSON kilit dosyası; frontend yapılandırması.
- **İletişim:** npm `npm ci` ile aynı paket sürümlerini yeniden kurabilir.
- **Ne zaman:** İlk npm kurulumunda otomatik üretilir.
- **Olmasaydı:** Farklı zamanlarda kurulum, uyumsuz alt paket sürümleri getirebilirdi. Elle düzenlenmez.

### `frontend/index.html`

- **Neden/İçerik:** Tarayıcıya verilen temel HTML kabuğu ve React'in bağlanacağı boş DOM noktası.
- **Teknoloji/katman:** HTML; frontend.
- **İletişim:** Vite bu dosyadan giriş modülünü yükler; React `main.jsx` üzerinden sayfa içeriğini oluşturur.
- **Ne zaman:** Vite iskeletiyle oluşur.
- **Olmasaydı:** Tarayıcının uygulama JavaScript'ini başlatacağı HTML sayfası olmazdı.

### `frontend/vite.config.js`

- **Neden/İçerik:** Vite yerel sunucu ayarları; geliştirme sırasında `/api` isteklerinin Tomcat backend'ine proxy edilmesi.
- **Teknoloji/katman:** JavaScript yapılandırması, Vite; frontend geliştirme aracı.
- **İletişim:** Tarayıcı aynı Vite adresine API çağrısı yapar; Vite isteği Tomcat'e geçirir. Bu, farklı portların tarayıcıda doğrudan konuşmasına bağlı CORS sorunlarını azaltır.
- **Ne zaman:** Vite iskeleti ve backend portu kararlaştırılınca.
- **Olmasaydı:** Yerel frontend/backend farklı portlarda doğrudan konuşurken ek CORS ayarı gerekebilirdi.

### `frontend/src/styles/style.css`

- **Neden/İçerik:** React ekranlarının ortak renk, boşluk, tablo, form ve durum etiketi stilleri.
- **Teknoloji/katman:** CSS; frontend.
- **İletişim:** `main.jsx` veya uygulama kabuğu bu dosyayı yükler; React bileşenlerindeki className değerleri stilleri kullanır.
- **Ne zaman:** İlk ekran iskeletiyle beraber.
- **Olmasaydı:** Görünüm varsayılan tarayıcı stillerine kalır ve ekranlar tutarsız görünürdü.

### `frontend/src/main.jsx`

- **Neden/İçerik:** React uygulamasını HTML kabuğundaki noktaya bağlayan giriş JavaScript'i.
- **Teknoloji/katman:** JavaScript/JSX, React DOM; frontend.
- **İletişim:** `App.jsx` bileşenini başlatır ve ortak CSS'i yükler.
- **Ne zaman:** Vite iskeletinden sonra.
- **Olmasaydı:** React ağaç yapısı tarayıcı sayfasına bağlanamazdı.

### `frontend/src/App.jsx`

- **Neden/İçerik:** Uygulamanın ana ekran akışını, oturum durumuna göre navigasyonu ve sayfaların gösterimini bir araya getirir.
- **Teknoloji/katman:** React component/JSX; frontend.
- **İletişim:** Sayfa ve ortak bileşenleri kullanır; veri çağrıları için `apiClient.js`'i çağırır.
- **Ne zaman:** Ana React iskeletinde.
- **Olmasaydı:** Ekranların nerede ve hangi role göre gösterildiği dağınık kalırdı.

### `frontend/src/api/apiClient.js`

- **Neden/İçerik:** Backend API'lerine giden fetch isteklerini ve JSON yanıt/hata işlemeyi ortaklaştırır.
- **Teknoloji/katman:** JavaScript Fetch API; frontend/backend iletişim sınırı.
- **İletişim:** React sayfalarından çağrılır; Vite `/api` isteklerini Servlet endpoint'lerine iletir.
- **Ne zaman:** API sözleşmeleri kararlaştırılınca.
- **Olmasaydı:** Her React sayfası adres, JSON başlığı ve hata işlemeyi kendisi tekrar ederdi.

### `frontend/src/components/Navigation.jsx`

- **Neden/İçerik:** Kullanıcı veya teknisyenin ana ekran bağlantılarını gösteren ortak navigasyon.
- **Teknoloji/katman:** React JSX; frontend.
- **İletişim:** `App.jsx` içinde kullanılır ve seçilen ekranı değiştirir.
- **Ne zaman:** İlk temel ekranlar hazırlanırken.
- **Olmasaydı:** Her sayfada menü tekrar yazılır, görünüm tutarsızlaşırdı.

### `frontend/src/components/StatusBadge.jsx`

- **Neden/İçerik:** Talep durumunu kısa, görsel bir etiket olarak gösterir.
- **Teknoloji/katman:** React JSX/CSS; frontend.
- **İletişim:** Kullanıcı ve teknisyen talep sayfalarına durum değerini prop (bileşene verilen veri) olarak alır.
- **Ne zaman:** Talep listeleri oluşturulurken.
- **Olmasaydı:** Her ekranda durum gösterimi ayrı yazılırdı. Bileşen gereksiz bulunursa tek ekranda tutulabilir.

### `frontend/src/pages/` ekran bileşenleri

- **`LoginPage.jsx`:** Kullanıcı/teknisyen giriş ekranı. React formu `apiClient.js` üzerinden Auth API'sine gönderir; başarılı yanıtta ana uygulama görünümüne geçer.
- **`UserDevicesPage.jsx`:** Kullanıcının cihazlarını listeler ve cihaz ekleme formunu sunar; Device API'den aldığı veriyi gösterir.
- **`UserRequestsPage.jsx`:** Kullanıcının kendi taleplerini listeler ve yeni servis talebi oluşturma formunu içerir.
- **`RequestDetailPage.jsx`:** Seçili talebin durumunu, teknisyen notunu ve maliyetini gösterir; ortak StatusBadge bileşenini kullanır.
- **`TechnicianRequestsPage.jsx`:** Teknisyenin üzerinde çalışacağı talepleri listeler ve seçili talep için güncelleme formu sağlar.

Bu dosyaların tümü **React/JSX frontend** katmanındadır. Sayfalar API client üzerinden JSON ister; SQL veya MySQL bağlantısı içermez. İskelet ve ekran geliştirme aşamasında oluşturulurlar. Sayfa bileşenleri olmasaydı ilgili rolün işlemleri tarayıcıda bulunmazdı.

## 6. Backend: `backend/`

Backend Java 17 ile yazılır, Maven ile WAR olarak paketlenir ve Tomcat 10.1 üzerinde çalışır.

### `backend/pom.xml`

- **Neden/İçerik:** Java sürümü, WAR paketleme, Jakarta Servlet API (Tomcat sağlar), MySQL Connector/J ve JSON dönüştürmek için tek kütüphane (ör. Gson) bağımlılıklarını tanımlar.
- **Teknoloji/katman:** Maven/XML; backend yapılandırması.
- **İletişim:** Maven buradaki ayarla backend'i derler; Vite frontend'inden bağımsızdır.
- **Ne zaman:** Java/Tomcat/JDBC ve JSON yaklaşımı kesinleşince.
- **Olmasaydı:** Bağımlılık ve paketleme adımları tekrarlanamaz, backend WAR üretmezdi.

### `backend/src/main/java/com/ekip/servis/model/` — İş nesneleri

- **`User.java`:** Kullanıcı hesabını temsil eden somut temel sınıftır; id, ad, e-posta, parola özeti ve rol gibi ortak alanları kapsüller. İş nesnesi/model katmanındadır; Technician tarafından genişletilir ve AuthService/DAO ile kullanılır.
- **`Technician.java`:** `User` sınıfından miras alır ve constructor'da `TECHNICIAN` rolünü sabitler. MVP'de uzmanlık alanı eklenmez; kullanıcıya ait ortak alanlar `User` içinde kalır.
- **`Device.java`:** Cihaz sahibi, türü, markası, modeli ve seri numarasını bir nesnede tutar; DeviceService/DAO ile konuşur.
- **`ServiceRequest.java`:** Cihaz, kullanıcı, teknisyen, açıklama, durum ve maliyeti taşır; Service kuralları için temel nesnedir.
- **`UserRole.java`, `RequestStatus.java`:** Serbest metin yerine geçerli rol ve durum değerlerini sınırlar; Service, DAO ve API bu değerleri kullanır.

Hepsi Java backend model katmanındadır; constructor ve private alanlar nesnelerin tutarlı oluşturulmasına yardım eder. Veritabanı ve iş kuralları tasarımı sonrası oluşturulurlar. Olmasalardı aynı veriler birçok metot arasında ayrı parametrelerle taşınır, sınıf sorumlulukları belirsizleşirdi.

> MVP'de tespit/onarım notları doğrudan `ServiceRequest` alanlarında tutulur. Ayrı `RepairUpdate` sınıfı ve tablosu yoktur.

### `backend/src/main/java/com/ekip/servis/dao/` — DAO sözleşmeleri

Interface, hangi veri işlemlerinin sunulduğunu belirler; JDBC ayrıntısı uygulama sınıfında kalır.

- **`UserDao.java`:** Kullanıcı bulma ve rol bilgili hesabı okuma sözleşmesi; AuthService çağırır, JdbcUserDao uygular.
- **`DeviceDao.java`:** Cihaz ekleme ve belli kullanıcıya ait cihazları listeleme sözleşmesi; DeviceService çağırır, JdbcDeviceDao uygular.
- **`ServiceRequestDao.java`:** Talep oluşturma, kullanıcı/teknisyen için listeleme ve güncelleme sözleşmesi; ServiceRequestService çağırır, JdbcServiceRequestDao uygular.
- **`dao/jdbc/JdbcUserDao.java`, `JdbcDeviceDao.java`, `JdbcServiceRequestDao.java`:** Sözleşmeleri JDBC PreparedStatement ve MySQL ile gerçekleştirir; satırları model nesnelerine dönüştürür.

Bunlar Java backend/veri erişim katmanıdır. Şema tamamlanıp sorgular belli olunca yazılır. DAO ayrımı olmasaydı SQL Controller/Service içine yayılır ve DB ayrıntısı web koduna bağlanırdı.

### `backend/src/main/java/com/ekip/servis/service/` — İş kuralları

- **`AuthService.java`:** Kullanıcı hesabı/parola doğrulama ve login/logout senaryoları; UserDao ile haberleşir, AuthApiServlet tarafından çağrılır.
- **`DeviceService.java`:** Cihaz alanlarını ve oturumdaki kullanıcının sahipliğini doğrular; DeviceDao ile kalıcılaştırır.
- **`ServiceRequestService.java`:** Kullanıcının kendi cihazına talep açmasını, teknisyen durum/not/maliyet güncellemesini ve geçerli durum geçişlerini yönetir; ServiceRequestDao kullanır.

Teknoloji/katman Java backend iş mantığıdır. Model ve DAO sözleşmelerinden sonra oluşturulur. Bu katman olmasaydı kurallar Servlet'lere veya SQL sorgularına dağılırdı.

### `backend/src/main/java/com/ekip/servis/controller/` — JSON API Servlet'leri

- **`AuthApiServlet.java`:** Login/logout ve oturum bilgisi isteklerini karşılar. AuthService kullanır, JSON cevap verir.
- **`DeviceApiServlet.java`:** Cihaz listeleme/ekleme API isteklerini alır; session kullanıcısını DeviceService'e iletir.
- **`ServiceRequestApiServlet.java`:** Talep oluşturma/listeleme/detay ve teknisyen güncelleme isteklerini alır; ServiceRequestService'e yönlendirir.
- **`HealthApiServlet.java` (iskelet):** `/api/health` için basit JSON sağlık yanıtı döndürür; yalnız WAR'ın Tomcat'te cevap verip vermediğini görmek için oluşturuldu.

Bunlar Jakarta Servlet API kullanan **backend controller** sınıflarıdır; HTTP metodu ve JSON gövdesini yönetir, iş kuralı için Service'i çağırır, SQL çalıştırmaz. API sözleşmeleri netleştikten sonra yazılırlar. Olmasalardı React'ten Java işlevlerine HTTP üzerinden erişim olmazdı.

### `filter/ApiAuthFilter.java` — API oturum/rol kapısı

- **Neden/İçerik:** Login gibi açık uçlar dışında API isteklerinde oturum/rol kontrolünü ortaklaştırır.
- **Teknoloji/katman:** Jakarta Servlet Filter; backend web güvenliği.
- **İletişim:** Servlet'lerden önce çalışır; oturumdaki rolü inceler, uygun değilse JSON hata yanıtıyla isteği durdurur.
- **Ne zaman:** Auth API ve session akışı tasarlanırken; yalnız ortak kontrol gerçekten gerekliyse.
- **Olmasaydı:** Her API metodunda aynı oturum/rol kontrolü tekrarlanabilir ve bir endpoint unutulabilirdi.

### `util/DatabaseConnection.java` — JDBC bağlantısı

- **Neden/İçerik:** Yerel yapılandırmadan JDBC Connection oluşturma/sağlama.
- **Teknoloji/katman:** Java JDBC; backend-veri erişim altyapısı.
- **İletişim:** JDBC DAO sınıfları kullanır; Servlet ve React çağırmaz.
- **Ne zaman:** MySQL ve JDBC yapılandırması aşamasında.
- **Olmasaydı:** Her DAO bağlantı kodunu tekrarlar, ayarlar farklılaşırdı.

### `backend/src/main/resources/` — Sır içermeyen backend kaynakları

- **Neden/İçerik:** Gerekirse varsayılan veya örnek yapılandırma; gerçek DB parolası burada Git'e yazılmaz.
- **Teknoloji/katman:** Java classpath kaynakları; backend.
- **İletişim:** DatabaseConnection yapılandırmayı okuyabilir; yerel sırlar ortam değişkeni/kişisel dosyada tutulur.
- **Ne zaman:** Konfigürasyon kararı gerektirirse.
- **Olmasaydı:** Uygulama ayarları kod içine gömülebilirdi. Gerekmiyorsa klasör boş tutulmaz/oluşturulmaz.

## 7. İstek akışları

### Kullanıcı cihazı

1. Kullanıcı React `UserDevicesPage` ekranında formu gönderir.
2. `apiClient.js` JSON POST isteğini `/api/devices` adresine yapar.
3. Geliştirme sırasında Vite bu isteği Tomcat'e proxy eder.
4. `DeviceApiServlet` oturumu tanıyıp `DeviceService` çağırır.
5. Service sahiplik/girdi kuralını uygular; `DeviceDao` ve JDBC MySQL'e kaydeder.
6. JSON sonuç React'e döner ve ekran cihaz listesini günceller.

### Teknisyen talep güncellemesi

1. Teknisyen React `TechnicianRequestsPage` üzerinden talebi seçip değişiklik gönderir.
2. API isteği Vite proxy ve `ServiceRequestApiServlet` üzerinden backend'e ulaşır.
3. Service rolü, durum geçişini, maliyeti ve talep üzerindeki yetkiyi doğrular.
4. DAO JDBC ile MySQL'i günceller.
5. React yeni JSON yanıtını alır; kullanıcı talep detayında güncel durumu görür.

## 8. Oluşturma sırası

İlk iskelet oluşturma onayı verilmiştir. Kaynak kod geliştirme görevleri bundan sonra checklist sırasıyla ilerler.

1. [x] **Tamamlandı:** JDK 27 yerel geliştirme JDK'sı olarak doğrulandı; Java 17 derleme hedefi (`--release 17`), Servlet API, Tomcat 10.1, Maven WAR, React 19.2, Vite 8 ve Node.js 24 LTS/npm seçildi. Diğer araçların kurulumu ayrı checklist görevidir.
2. [x] **Ortak:** API sözleşmesi, roller, servis durumları ve proxy adresi kararlaştırıldı.
3. [x] **Ortak:** Üç tablo, alanlar, ilişkiler ve silme yaklaşımı belirlendi.
4. [ ] **Üye A:** Java model, enum ve Service kurallarını gerçekleştir.
5. [ ] **Üye A:** JDBC DAO ve JSON API Servlet'lerini ekle.
6. [ ] **Üye B:** React giriş, kullanıcı ve teknisyen ekranlarını ekle.
7. [ ] **Ortak:** Vite ve Tomcat'i localhost'ta birlikte çalıştırıp akışı bağla.
8. [ ] **Ortak:** README'yi gerçek kurulum/çalıştırma adımlarıyla tamamla.

## 9. Kesinleşen uyum kararları

Yeni talepler seed verisindeki tek demo teknisyene otomatik atanır. Durum akışı `ATANDI → İNCELEMEDE → ONARIMDA → TAMAMLANDI` veya `İNCELEMEDE/ONARIMDA → ONARILAMADI`; son iki durum terminaldir. Kullanıcı yalnızca kendi cihaz/taleplerini okur ve kendi cihazına talep açar. Atanan Teknisyen talebi günceller. DB tabloları `users`, `devices`, `service_requests`; ayrıntılı alanlar/ilişkiler roadmap.md §13'te tanımlıdır. Geliştirme tek bilgisayarda iki kişi arasında Üye A backend/veritabanı, Üye B React, ortak entegrasyon şeklinde bölünür.
