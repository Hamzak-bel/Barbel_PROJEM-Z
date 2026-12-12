# Teknik Servis ve Arıza Takip Sistemi — Proje Yol Haritası

> **Durum:** MVP mimarisi ve kararları kesinleştirildi; temel Maven WAR ve React/Vite iskeleti oluşturuluyor.
>
> **Kapsam sınırı:** İki rol (Kullanıcı, Teknisyen), tek demo teknisyen, cihaz kaydı, servis talebi açma ve onarım takibi. Yönetici, kayıt ekranı, bildirim, dosya yükleme ve talep geçmişi MVP dışıdır.

## 1. Amaç ve başarı ölçütü

Kullanıcının (müşteri) cihazını kaydedip servis talebi açabildiği ve teknisyenin inceleme/onarımla ilgili süreci güncellediği, localhost'ta çalışan küçük ama katmanlı bir web uygulaması yapılacaktır.

Başarı ölçütleri:

- Kullanıcı ve teknisyen yalnızca kendi işlerine uygun ekran ve işlemlere erişir.
- Kullanıcı yalnızca kendi cihaz ve taleplerini görür.
- Talep durumu ve maliyet bilgisi müşteri tarafından izlenebilir.
- Veritabanı erişimi backend DAO katmanında kalır.
- OOP konuları gerçek iş kuralları içinde kullanılır.
- Ekip uygulamayı kurup örnek senaryoyu uçtan uca gösterebilir.

## 2. Önerilen teknoloji seçimi

| Alan | Öneri | Kullanım amacı |
|---|---|---|
| Backend çalışma ortamı | **JDK 27 yerel; Java 17 derleme hedefi (kararlaştırıldı)** | Geliştirme ortamı ve Java 17 uyumlu sınıf dosyaları üretme |
| Backend web katmanı | **Jakarta Servlet API (kararlaştırıldı)** | React'ten gelen JSON API isteklerini karşılama |
| Frontend | **React 19.2 + Vite 8 (kararlaştırıldı)** | Bileşen tabanlı kullanıcı arayüzü ve geliştirme sunucusu |
| Frontend çalışma araçları | **Node.js 24 LTS + npm** | Vite/React geliştirme ve derleme |
| JSON dönüştürme | Gson 2.15.0 | Servlet ile JSON istek/yanıtlarını dönüştürme |
| Veritabanı erişimi | JDBC ve MySQL Connector/J | Parametreli SQL, bağlantı ve kayıt işlemleri |
| Veritabanı | MySQL 8.x | Kullanıcı, cihaz ve servis taleplerini kalıcı tutma |
| Ön yüz | React/JSX, HTML, CSS, JavaScript | Bileşen tabanlı ekranlar ve etkileşim |
| Backend sunucusu | **Tomcat 10.1 (kararlaştırıldı)** | Java Servlet API uygulamasını localhost'ta çalıştırma |
| Frontend geliştirme sunucusu | Vite yerel sunucusu | React arayüzünü geliştirme sırasında sunma |
| Geliştirme | IntelliJ IDEA, Git (GitHub isteğe bağlı) | Kodlama ve sürüm geçmişi |
| Veritabanı sürücüsü | MySQL Connector/J 9.5.0 | Java JDBC ile MySQL 8.x bağlantısı |

### Backend yaklaşımı: Servlet API

**Karar: React arayüz + Servlet API backend.** React bileşenleri ekranı oluşturur; Servlet Controller'ları JSON isteklerini alır ve Service katmanına yönlendirir. Böylece Java/JDBC/OOP backend'i React frontend'inden ayrı öğrenilebilir.

**Spring Boot alternatifi:** Hazır yapılandırma, gömülü sunucu, REST API ve daha kolay büyütme sunar. Ancak Spring MVC, dependency injection, yapılandırma ve ek anotasyonlar öğrenme kapsamını artırır. Ekip Spring'i zaten biliyorsa veya danışman özellikle istiyorsa Spring Boot + Spring MVC düşünülebilir; bu projede React frontend'i Servlet API backend'iyle JSON üzerinden konuşturun.

**Frontend/backend ayrımı:** React kaynakları proje kökündeki `frontend/` altında, Java Servlet backend'i Maven yapısındaki `src/main/java` altında tutulur. Geliştirme sırasında Vite ve Tomcat aynı bilgisayarda ayrı portlarda çalışır. React, `/api` isteklerini Vite proxy üzerinden Tomcat'e yollar; böylece geliştirme sırasında CORS ayarı ihtiyacı azaltılır. CORS, farklı adres/porttan gelen web isteklerini tarayıcının kontrol etmesi kuralıdır.

**Bağımlılık disiplini:** Maven ile Servlet API (Tomcat tarafından sağlanan), MySQL Connector/J ve JSON dönüştürme için tek bir küçük Java kütüphanesi; frontend tarafında npm ile React ve Vite. İlk sürümde ORM, Lombok, ek UI framework'ü, mikroservis veya Docker kullanılmayacak.

## 3. Mimari ve haberleşme

Kararlaştırılan istek akışı:

`React ekranı → frontend/src/api/apiClient.js → HTTP/JSON isteği (/api) → Vite proxy → Servlet Controller → Service → DAO → JDBC → MySQL`

Geliştirme sırasında React ve Tomcat aynı bilgisayarda ayrı portlarda çalışır. Vite, tarayıcıdan gelen `/api` çağrılarını Tomcat'e aktarır. Servlet isteği Service katmanına yönlendirir; Service iş kurallarını uygular, DAO ise JDBC ile MySQL'e erişir. SQL React'te veya Servlet Controller'da bulunmaz. Yanıt JSON biçiminde geri döner; React yanıtı alıp ekran durumunu günceller. JSP kullanılmaz.

- **Model:** MVP'de `User`, `Technician`, `Device`, `ServiceRequest` ve rol/durum enum'ları veriyi ve anlamlı davranışları temsil eder. `RepairUpdate` ayrı sınıfı ilk sürüm kapsamı dışındadır.
- **Controller:** HTTP/JSON API isteğini alır, oturum/rol denetimi yapar, Service çağırır ve JSON yanıt verir. SQL yazmaz.
- **Service:** İş kuralları ve kullanım senaryoları; örneğin talep sahibinin doğrulanması, atama ve izin verilen durum geçişleri.
- **DAO:** JDBC bağlantısı, PreparedStatement, ResultSet ve CRUD sorguları. Ekran/HTTP bilgisi bilmez.
- **Database:** MySQL şeması, ilişkiler, kısıtlar ve geliştirme verisi.
- **View:** React bileşenleri (JSX), CSS ve tarayıcı JavaScript'i. JSON API'den veri ister; veritabanına bağlanmaz ve iş kuralı içermez.

İlk sürüm React'in Vite ile çalışan tek sayfa arayüzü (SPA) ve Servlet JSON API'sidir. SPA, sayfa değişimlerini tarayıcıda güncelleyen tek web uygulaması yaklaşımıdır. Ayrı bir büyük frontend framework'ü eklenmez.

## 4. Özellik kapsamı

### Temel sürüm (MVP)

- Oturum açma ve rol bazlı yönlendirme: kullanıcı ve teknisyen.
- Kullanıcının cihaz eklemesi ve kendi cihaz listesini görüntülemesi.
- Kayıtlı cihaza bağlı servis talebi oluşturma (arıza açıklaması ve kayıt tarihi).
- Kullanıcının kendi taleplerini, güncel durumunu ve maliyetini görmesi.
- Teknisyen yalnızca kendisine atanmış talepleri listeler; arıza tespiti, yapılan işlem, durum ve maliyet girer. Yeni talepler tek demo teknisyene otomatik atanır.
- Durum akışı: `ATANDI → İNCELEMEDE → ONARIMDA → TAMAMLANDI`; `İNCELEMEDE` veya `ONARIMDA` durumlarından `ONARILAMADI` terminal durumuna geçilebilir. `TAMAMLANDI` ve `ONARILAMADI` son durumlardır. Geçişler Service içinde doğrulanır.
- Form doğrulama, anlaşılır hata mesajları, rol kontrolü ve temel örnek veriler.

İlk teslim yalnızca bu temel akışla sınırlandırılır; ek özellik kapsamı bu yol haritasına dahil değildir.

## 5. Ekranlar ve erişimler

| Ekran | Rol | İçerik/işlem |
|---|---|---|
| Giriş | Tümü | E-posta/kullanıcı adı ve parola |
| Ana sayfa / özet | Tümü | Role göre kısa özet ve hızlı bağlantılar |
| Cihazlarım | Kullanıcı | Cihaz listeleme ve yeni cihaz formu |
| Cihaz ekle | Kullanıcı | Marka, model, seri no, cihaz türü |
| Servis talebi oluştur | Kullanıcı | Cihaz seçimi ve arıza açıklaması |
| Taleplerim / talep detayı | Kullanıcı | Durum, teknisyen bilgisi ve maliyet |
| Servis talepleri | Teknisyen | Servis taleplerini görüntüleme |
| Servis talebi çalışma ekranı | Teknisyen | Tespit, onarım notu, durum ve maliyet güncelleme |
| Erişim/hata sayfaları | Tümü | Yetkisiz erişim, bulunamadı ve doğrulama hataları |

## 6. Java sınıfları ve OOP planı

Sınıflar ihtiyaç oldukça açılmalı; her tabloya otomatik olarak ayrı sınıf veya her eyleme ayrı interface üretmek gerekmiyor.

### Model

- `class User`: Kullanıcı (müşteri işlemlerini yapan rol) için ortak hesap alanları; sınıf somut, alanları private olur.
- `Technician extends User`: teknisyen hesabını User nesnesi olarak da kullanabilmeyi sağlar; `UserRole.TECHNICIAN` değerini constructor ile sabitler. Ek alan yok; MVP'de uzmanlık bilgisi iş akışına gerekli değil.
- `Device`: sahibi, tür, marka, model, seri numarası.
- `ServiceRequest`: cihaz kimliği, atanmış teknisyen kimliği, arıza açıklaması, durum, teşhis/onarım notları, tahmini/nihai maliyet ve zamanlar; geçerli durum geçişini ve negatif olmayan maliyeti kontrol eden davranışlar içerir.
- `enum UserRole`, `enum RequestStatus`: rol ve durum değerlerini serbest metin yerine sınırlar.

### Interface ve servis/DAO

- `UserDao`, `DeviceDao`, `ServiceRequestDao`: `findByEmail`, `findByOwnerId`, `findByTechnicianId`, `create`, `findById`, `updateWork` gibi gereken kayıt işlemlerini soyutlar; `dao.jdbc` içindeki JDBC sınıfları uygular.
- `AuthService`, `DeviceService`, `ServiceRequestService`: giriş ve iş kuralları. Ayrı `AssignmentService` yok; yeni talebin demo teknisyene atanması Service içinde küçük bir işlem olur.
- `PasswordHasher` interface'i, yalnızca gerçekten birden fazla uygulama veya testte sahteleyebilme ihtiyacı varsa eklenebilir. Parola düz metin saklanmamalı; basit ama güvenilir bir parola hash yaklaşımı seçilmelidir.
- Polymorphism, `User` referansının `Technician` nesnesi tutması ve ortak davranış çağrısı gibi doğal alanlarda kullanılabilir. Rol bazlı erişimin tek başına sınıf kalıtımına bırakılmaması gerekir.
- Abstraction, DAO interface'leri ve `User` referansıyla `Technician` nesnesini ele alma biçiminde kullanılır; `User` somut sınıftır.
- `ArrayList`/Collections, DAO sonuçlarını liste olarak taşıma, teknisyen işleri ve müşteri cihazlarını görüntüleme için kullanılabilir. Kalıcı veri kaynağı yine MySQL'dir.

## 7. Veritabanı taslağı

Kesinleşen MVP tabloları, alanları ve ilişkileri §13'teki ER diyagramında gösterilmiştir. Yalnızca `users`, `devices` ve `service_requests` kullanılır.

- **users**: `id` PK, ad, e-posta (unique), parola özeti, rol, aktiflik, oluşturulma zamanı.
- **devices**: `owner_user_id` FK → users, cihaz türü, marka, model, seri numarası ve kayıt zamanı.
- **service_requests**: `device_id` FK → devices, `technician_id` FK → users, arıza açıklaması, durum, teşhis/onarım notları, tahmini/nihai maliyet, oluşturulma ve güncellenme zamanı. Talep sahibi cihaz sahibinden türetilir; atama ilk kayıtta yapılır.

İlişki özeti: Bir kullanıcı çok cihaz sahibi olabilir; bir cihazın çok talebi olabilir; bir teknisyen çok talebe atanabilir. FK, NOT NULL, unique ve RESTRICT silme davranışı veri bütünlüğünü korur. Kullanıcı `active` ile pasifleştirilir; cihaz/talep fiziksel silinmez. Para alanı için kayan nokta yerine `DECIMAL(10,2)` kullanılır. Ayrı işlem geçmişi tablosu yoktur.



## 8. Önerilen klasör ve paket yapısı

Java backend ve React frontend için önerilen taslak:

```text
javaproje/
├── .gitignore
├── README.md
├── roadmap.md
├── checklist.md
├── PROJECT_STRUCTURE.md
├── database/
│   ├── schema.sql
│   └── seed.sql
├── frontend/
│   ├── package.json
│   ├── index.html
│   ├── vite.config.js
│   └── src/ (React/JSX)
└── backend/
    ├── pom.xml
    └── src/main/java/com/ekip/servis/
        ├── model/
        ├── dao/jdbc/
        ├── service/
        ├── controller/
        ├── filter/
        └── util/
```

Java backend mevcut Maven projesinde, React frontend ise `frontend/` klasöründe ayrı npm projesi olur. Vite geliştirme sunucusu API çağrılarını Tomcat'e proxy eder. `package-lock.json` aynı npm bağımlılık kurulumunu tekrar edebilmek için npm tarafından üretilir; el ile yazılmaz.

## 9. Tek bilgisayarda geliştirme düzeni

Frontend ve backend aynı bilgisayarda geliştirilir. Katmanları ayrı tutmak yine önemlidir: önce API/veri sözleşmesini belirleyin, ardından backend ve React tarafını sırayla tamamlayıp entegre edin. Git geçmişi değişiklikleri takip etmek için kullanılabilir; ayrı ekip dalları veya PR zorunlu değildir.

## 10. Aşamalar ve tamamlanma kontrol listesi

Aşamalar, uygulama geliştirildikçe sırayla ilerlemek içindir. Kodlama başlamadan önce kapsam ve teknoloji kararlarını doğrulayın.

### Aşama 0 — Kapsam ve kararlar

- [ ] MVP özelliklerini ve React/Vite ile ayrı frontend yaklaşımını kesinleştir.
- [ ] Servlet API + React/Vite yaklaşımını, Java/Tomcat/Maven ve Node.js sürümlerini danışman/ders ortamıyla doğrula.
- [ ] Durum akışını, rollerin izinlerini, ekran adlarını ve sınıf/tablo sözleşmelerini tek sayfalık mimari notta kararlaştır.
- [ ] **Teknoloji:** Markdown/Git. **Neden:** Erken kapsam mutabakatı entegrasyon sürprizlerini azaltır. **Kontrol:** Geliştirici müşteri-talep-teknisyen senaryosunu ve katman akışını açıklayabilmeli.

### Aşama 1 — Geliştirme ortamı ve depo

- [ ] Java JDK, IntelliJ IDEA, Git, MySQL Server/Workbench ve Node.js/npm kurulumlarını tek bilgisayarda kontrol et.
- [ ] Maven WAR/Tomcat backend'i ve Vite/React frontend çalışma düzenini belirle; iskeleti yalnızca onaydan sonra oluştur.
- [ ] Git deposu, `.gitignore` ve README iş akışını kur; GitHub kullanımı isteğe bağlıdır.
- [ ] **Teknoloji:** JDK, IntelliJ, Maven, Tomcat, Node.js/npm, Git (GitHub isteğe bağlı). **Kontrol:** Backend ve frontend yerel geliştirme sunucuları aynı bilgisayarda başlatılabilir.

### Aşama 2 — Veri modeli ve JDBC

- [ ] ER taslağını yukarıdaki tablolardan çıkar; FK, unique, null ve silme davranışlarını netleştir.
- [ ] MySQL şemasını ve tekrarlanabilir örnek veriyi oluştur.
- [ ] JDBC bağlantı ayarlarını ortam/yerel dosyada tut; gerçek parola ve sırları repoya koyma.
- [ ] DAO'larda parametreli `PreparedStatement` ve kaynak kapatmada try-with-resources kullan.
- [ ] **Teknoloji:** MySQL, JDBC, IntelliJ Database araçları. **Neden:** Kalıcı veri ve ilişkiler. **Kontrol:** DAO CRUD işlemleri örnek kayıtlarla çalışır; bozuk FK/boş zorunlu alan senaryosu reddedilir.

### Aşama 3 — Model ve iş kuralları

- [ ] Model constructor'larını, private alanları ve doğrulamaları oluştur.
- [ ] Talep durum geçişlerini ve rol izinlerini Service katmanında uygula.
- [ ] User/Technician ayrımını ve gerekli enum'ları kararlaştır; gereksiz kalıtım/interface ekleme.
- [ ] **Teknoloji:** Java OOP ve Collections. **Kontrol:** Model ve Service sorumlulukları tanımlanmış; durum ve sahiplik kuralları belirli.

### Aşama 4 — Backend JSON API ve oturum

- [ ] Giriş/çıkış akışını, oturumdaki kullanıcıyı ve rol kontrolünü kur.
- [ ] Servlet API Controller → Service → DAO çağrı zincirini tamamla; JSON istek/yanıt sözleşmesini uygula.
- [ ] Kullanıcı cihaz/talep akışını ve teknisyen güncellemesini ekle; yeni taleplerin teknisyene atanma kuralını uygula.
- [ ] **Teknoloji:** Servlet JSON API, HTTP session, JDBC. **Kontrol:** Tarayıcıdan giriş yapılır, URL/işlem rol dışı kullanıcıya kapatılır, veriler doğru kullanıcı hesabına bağlı kalır.

### Aşama 5 — Arayüz

- [ ] Ortak menü, giriş formu, liste/tablo, detay, form ve durum rozeti bileşenlerini hazırla.
- [ ] Kullanıcı ve teknisyen React ekranlarını rol ihtiyaçlarına göre bağla.
- [ ] Boş liste, başarılı işlem, doğrulama hatası ve yetkisiz erişim durumlarını görünür kıl.
- [ ] **Teknoloji:** React, JSX, CSS, JavaScript. **Kontrol:** Ekranlar farklı pencere genişliklerinde okunur; klavye ile form kullanılabilir; tarayıcı konsolunda hata yoktur.

### Aşama 6 — Entegrasyon ve uçtan uca senaryo

- [ ] React frontend ve Java backend API sözleşmesini, URL, JSON alanı, model ve DAO isimlerinin uyumunu kontrol et.
- [ ] Senaryo: kullanıcı cihaz ekler ve talep açar → talep demo teknisyenine otomatik atanır → teknisyen tespit/onarım ve maliyet girer → kullanıcı sonucu görüntüler.
- [ ] Hatalı giriş, başka müşterinin talebine erişim, atanmamış teknisyenin güncellemesi ve geçersiz durum geçişini dene.
- [ ] **Teknoloji:** GitHub, Vite, Tomcat, MySQL, tarayıcı. **Kontrol:** Baştan sona senaryo veritabanında beklenen kayıt ve ilişkileri üretir; rol sınırları geçilir.

### Aşama 7 — Son kontrol, dokümantasyon ve sunum

- [ ] README'ye ön koşullar, yerel veritabanı kurulumu, yapılandırma, çalıştırma ve demo hesaplarını (gerçek sır içermeden) yaz.
- [ ] Kodda SQL'in React/Controller içine sızmadığını, SQL enjeksiyonuna karşı PreparedStatement kullanıldığını ve parolaların düz metin olmadığını gözden geçir.
- [ ] README adımlarını aynı bilgisayardaki temiz çalışma kopyasında izleyip uygulamayı çalıştır.
- [ ] Sunum için sınıf ilişkilerini, React ↔ API ↔ JDBC katman akışını, veritabanı ER diyagramını ve rol senaryosunu hazırla.
- [ ] **Teknoloji:** IntelliJ, MySQL, Git ve tarayıcı. **Kontrol:** Temiz ortamdan README'yi izleyerek çalıştırma ve demoyu tekrar edebilme.

## 11. Yerel güvenlik ve kalite ilkeleri

- Her istekte oturum ve rol yetkisini backend tarafında doğrulayın; yalnızca menüyü gizlemek güvenlik değildir.
- Kullanıcıya gösterilen kayıtların sahipliğini Service sorgusunda/koşulunda doğrulayın.
- SQL parametrelerini birleştirmek yerine PreparedStatement kullanın.
- Parolaları açık metin tutmayın; uygun güçlü hash kullanın ve varsayılan hesap sırlarını repoya eklemeyin.
- Form girdilerini sunucuda doğrulayın; JavaScript doğrulaması yalnızca kullanıcı deneyimi içindir.
- Basit localhost sürümünde HTTPS veya dağıtık kimlik sistemi gerekmiyor; internete açılma kapsam dışıdır.

## 12. Karar durumu

MVP kapsamı, iki rolün izinleri, demo teknisyene otomatik atama, durum akışı, üç tablo ve JSON API rotaları §13'te kesinleştirildi. Hesap kimlik bilgileri yerel demo verisinde tutulacak; gerçek sırlar Git'e eklenmeyecek. Onarım geçmişi tutulmayacak; teknisyen son teşhis/not/durum/maliyet alanlarını güncelleyecek. Kalan belirsizlik teknik karar değil, makinede Git/Node/npm/Maven/Tomcat/MySQL araçlarının bulunup bulunmamasıdır.

---

**Kapsam kapısı:** İskelet oluşturma kullanıcı tarafından onaylanmıştır. Özellik kodlaması checklist görevleriyle, ilişkili işler gruplanarak sürdürülecektir.

## 13. Kesinleşen MVP kararları (2026-12-12)

### Roller ve izinler

- **Kullanıcı (`USER`):** giriş/çıkış; kendi cihazlarını listeleme ve ekleme; yalnızca kendi cihazı için talep açma; kendi taleplerinin durum, teşhis/onarım notu ve maliyetini görüntüleme. Talep durumunu, teknisyen notunu veya maliyeti değiştiremez.
- **Teknisyen (`TECHNICIAN`):** yalnızca kendisine atanmış talepleri görme; teşhis, onarım notu, durum ve tahmini/nihai maliyeti güncelleme. Talep sahibi, cihazı ve ilk arıza açıklamasını değiştiremez.
- Kayıt/rol atama ekranı ve yönetici yoktur. Yerel seed verisinde bir demo kullanıcı ve bir demo teknisyen bulunur. Yeni talepler otomatik olarak bu demo teknisyene atanır.
- Tüm erişim kontrolleri backend Filter/Service tarafında yapılır; arayüzde buton gizlemek tek başına yetki sayılmaz.

### Servis talebi durum akışı

`ATANDI → İNCELEMEDE → ONARIMDA → TAMAMLANDI`

`İNCELEMEDE` veya `ONARIMDA` durumundan `ONARILAMADI` durumuna geçilebilir. `TAMAMLANDI` ve `ONARILAMADI` terminal durumlardır; başka geçiş yoktur. Durumu yalnızca atanan teknisyen değiştirebilir. Yeni talep, otomatik atamayla `ATANDI` durumunda oluşturulur. `YENİ` ve `İPTAL` MVP'de kullanılmaz.

### Veritabanı taslağı

```mermaid
erDiagram
  users ||--o{ devices : owns
  devices ||--o{ service_requests : has
  users ||--o{ service_requests : assigned_to
  users {
    BIGINT id PK
    VARCHAR full_name
    VARCHAR email UK
    VARCHAR password_hash
    ENUM role
    BOOLEAN active
    TIMESTAMP created_at
  }
  devices {
    BIGINT id PK
    BIGINT owner_user_id FK
    VARCHAR device_type
    VARCHAR brand
    VARCHAR model
    VARCHAR serial_number
    TIMESTAMP created_at
  }
  service_requests {
    BIGINT id PK
    BIGINT device_id FK
    BIGINT technician_id FK
    TEXT fault_description
    ENUM status
    TEXT diagnosis
    TEXT repair_notes
    DECIMAL estimated_cost
    DECIMAL final_cost
    TIMESTAMP created_at
    TIMESTAMP updated_at
  }
```

`service_requests` tablosunda ayrıca `customer_id` tutulmaz; talebin sahibi cihazın `owner_user_id` alanından bulunur ve Service bu sahipliği doğrular. Para alanları `DECIMAL(10,2)` olur. `serial_number`, `diagnosis`, `repair_notes` ve maliyetler ilk kayıt anında boş olabilir. E-posta benzersizdir. Kullanıcı pasifleştirilir; ilişkili cihaz/talep fiziksel silinmez ve FK silme davranışı RESTRICT olur. MVP'de ayrı onarım geçmişi tablosu yoktur.

### JSON API ve yerel adresler

| İşlem | Endpoint | Yetki |
|---|---|---|
| Giriş | `POST /api/auth/login` | Açık |
| Çıkış / oturum bilgisi | `POST /api/auth/logout`, `GET /api/auth/me` | Oturum |
| Cihazlar | `GET/POST /api/devices` | Kullanıcı; yalnız kendi kayıtları |
| Talepler | `GET/POST /api/requests`, `GET /api/requests/{id}` | Kullanıcı kendi kayıtları; teknisyen atanan kayıtları |
| Onarım güncelleme | `POST /api/requests/{id}/work` | Atanan teknisyen |

Gövde ve yanıtlar JSON'dur; oturum HttpSession cookie'si ile taşınır. React fetch istekleri cookie'yi gönderir. Vite `http://localhost:5173` adresinde çalışır ve `/api` isteklerini `http://localhost:8080/servis` adresine proxy eder. Tomcat WAR bağlam yolu `/servis` olur.

### Geliştirme araçları durumu

JDK 27/IntelliJ, Git 2.56.1, Node.js 24.22.3/npm 11.19.1, Maven 3.10.3, Tomcat 10.1.63 ve MySQL 8.4.9 sunucusu/istemcisi doğrulandı. Maven, Tomcat ve Node.js 24 depoda izlenmeyen yerel `.tools/` altında; gerekli kullanıcı ortamı yolları kaydedildi. MySQL servisi çalışıyor ancak `root` parolası henüz bilinmediğinden kimlik doğrulama kurulumu sonraki DB adımında yapılacak. Yeni PATH/JAVA_HOME değerlerinin IntelliJ'e yüklenmesi için IDE'yi yeniden başlatın. Maven/React bağımlılıklarının indirilmesi henüz yapılmadı.

### Bir günlük ekip paylaşımı

- **Üye A:** Maven/Servlet backend, model-Service-DAO, JDBC ve MySQL şema/seed.
- **Üye B:** React/Vite ekranları, stiller, API istemcisi.
- **Ortak:** API sözleşmesine uyum, aynı bilgisayarda sırayla entegrasyon, demo akışı ve README. Her iki üye aynı çalışma kopyasını kullanır; aynı dosya üzerinde eşzamanlı değişiklik yapılmaz.
