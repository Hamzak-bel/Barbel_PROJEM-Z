# Java Kaynak Kodları ve OOP Analizi

Bu rapor, kaynak kodu değiştirmeden, `backend/src/main/java` altındaki gerçek Java dosyaları incelenerek hazırlandı. Satır numaraları bu incelemedeki dosya sürümlerine göredir. Backend WAR hedefi Java 17'dir (`backend/pom.xml:7-9, 31-37`).

## 1. Gerçek Java paketleri ve sınıflar

Backend'de altı uygulama paketi bulunuyor: `controller`, `dao`, `filter`, `model`, `service` ve `util`. İncelenen kaynaklarda 11 Java türü vardır. `model` paketinde kullanıcı/cihaz/talep POJO sınıfları yoktur; yalnızca iki enum vardır. Uygulamadaki veri nesneleri çoğunlukla `Map<String,Object>` ve `List<Map<String,Object>>` ile taşınır. Bu, raporun OOP değerlendirmesinde önemli bir bulgudur.

### `com.ekip.servis.controller`

#### `HealthApiServlet`

- **Dosya:** `backend/src/main/java/com/ekip/servis/controller/HealthApiServlet.java:1-20`
- **Görevi:** `GET /api/health` için bağlantı/dağıtım kontrolü niteliğinde sabit JSON yanıtı üretir.
- **Değişkenleri:** Tanımlı alan yok. `doGet` parametreleri `HttpServletRequest request` ve `HttpServletResponse response`.
- **Constructor:** Yazılmamış; Java'nın erişimi sınıfla aynı olan örtük parametresiz constructor'ı vardır. Tomcat servlet'i oluşturur.
- **Önemli metot:** `doGet` (14-19), JSON içerik türünü ve UTF-8'i ayarlar, 200 döndürür.
- **Bağlantılar ve çalışma aşaması:** `HttpServlet` sınıfından türemiştir; istek filtreden geçtikten sonra servlet eşlemesinde çağrılır. `/api/health` bu sınıfa tam URL eşlemesiyle gider.

#### `ApiServlet`

- **Dosya:** `backend/src/main/java/com/ekip/servis/controller/ApiServlet.java:1-49`
- **Görevi:** API isteklerini HTTP path ve metoda göre ilgili uygulama servisine yönlendirir; JSON gövdesi/yanıtı ve oturumu yönetir.
- **Değişkenleri:** `app` (`ServiceApp`, 14), `gson` (`Gson`, 15), `BODY_TYPE` (`static final Type`, 16). Alanlar `private final`; JSON gövdesi türü ortak bir sabit olarak tutulur.
- **Constructor:** Açıkça yazılmamış örtük parametresiz constructor; servlet container örnekler.
- **Önemli metotlar:** `doGet` / `doPost` (17-18) `handle` metoduna yönlendirir. `handle` (19-43) `/auth/login`, `/auth/logout`, `/auth/me`, `/devices`, `/requests`, detay ve `/work` rotalarını yürütür. `body` (44) Gson ile JSON okur. `userId`, `isTech`, `userInfo` (45-47) oturum bilgisini kullanır. `writeError` (48) JSON hata üretir.
- **Bağlantılar ve çalışma aşaması:** `ApiAuthFilter`'dan sonra çalışır; `ServiceApp` ile iş kuralı, Gson ile JSON dönüşümü yapar. Başarılı girişte mevcut oturumu geçersiz kılıp yeni oturuma kullanıcı kimliği, rolü ve adını yazar (28).
- **Dikkat:** `handle` içindeki `GET /health` dalı (24), ayrı `HealthApiServlet`'in daha özel `/api/health` eşlemesi nedeniyle normal Servlet URL çözümlemesinde kullanılmaz; aynı sağlık işlevinin iki yerde tanımlanmış olması bakımda kafa karıştırabilir.

### `com.ekip.servis.service`

#### `ServiceApp`

- **Dosya:** `backend/src/main/java/com/ekip/servis/service/ServiceApp.java:1-45`
- **Görevi:** Giriş, sahiplik, durum geçişleri, maliyet doğrulaması gibi iş kurallarını DAO çağrılarından önce/sonra uygular.
- **Değişkenleri:** `private final ServiceRepository repository` (11); alan başlatıcısında oluşturulur.
- **Constructor:** Açıkça tanımlanmamış; örtük parametresiz constructor alan başlatıcısını çalıştırır.
- **Önemli metotlar:** `login` (12-17); `devices` / `addDevice` (18-22); `addRequest` (23-27); `requests` / `request` (28-31); `updateWork` (32-38). Yardımcı doğrulamalar `text`, `optional`, `parseStatus`, `number`, `money` (40-44).
- **Bağlantılar ve çalışma aşaması:** `ApiServlet` çağırır, `ServiceRepository` üzerinden veritabanı işlemi yaptırır. Mevcut oturumdaki kullanıcı/teknisyen kimliğini Controller sağlar.

### `com.ekip.servis.dao`

#### `ServiceRepository`

- **Dosya:** `backend/src/main/java/com/ekip/servis/dao/ServiceRepository.java:1-54`
- **Görevi:** JDBC kullanarak kullanıcı, cihaz ve servis talebi tablolarına erişir; satırları JSON'a uygun Map'lere dönüştürür.
- **Değişkenleri:** Örnek alanı yok; metotlar yerel JDBC değişkenleri ve SQL metinleri kullanır.
- **Constructor:** Örtük parametresiz constructor.
- **Önemli metotlar:** `findUser` (11-15), `createDevice` / `devices` (16-24), `createRequest` (26-29), `requests` / `request` (31-38), `ownsDevice` (39-41), `demoTechnicianId` (42-44), `updateWork` (45-49); `requestMap` ve `iso` (50-53) sonuç dönüşümünde kullanılır.
- **Bağlantılar ve çalışma aşaması:** `ServiceApp` tarafından çağrılır. `DatabaseConnection.open()` bağlantı verir. JDBC `PreparedStatement`, `ResultSet`, `Connection` kullanarak MySQL'e erişir.

### `com.ekip.servis.filter`

#### `ApiAuthFilter`

- **Dosya:** `backend/src/main/java/com/ekip/servis/filter/ApiAuthFilter.java:1-25`
- **Görevi:** `/api/*` isteklerinde oturum ve rol kontrolünü Controller çalışmadan önce yapar.
- **Değişkenleri:** `private final Gson gson` (12).
- **Constructor:** Örtük parametresiz constructor.
- **Önemli metotlar:** `doFilter` (13-23) sağlık ve giriş isteğini serbest geçirir, diğer isteklerde oturumu/rolü kontrol eder; `deny` (24) 401/403 JSON yanıtı üretir.
- **Bağlantılar ve çalışma aşaması:** Servlet `Filter` arayüzünü uygular ve `FilterChain` üzerinden uygun isteği `ApiServlet`'e iletir. `/devices` kullanıcı rolüyle, `/requests/{id}/work` teknisyen rolüyle sınırlandırılır.

### `com.ekip.servis.model`

#### `UserRole`

- **Dosya:** `backend/src/main/java/com/ekip/servis/model/UserRole.java:1-3`
- **Görevi:** `USER` ve `TECHNICIAN` rol adlarını enum sabiti olarak tanımlar.
- **Değişken/constructor/metot:** Alan veya kullanıcı tanımlı constructor/metot yoktur; enum sabitleri Java tarafından oluşturulur.
- **Bağlantılar ve kullanım:** Kaynak kod genelinde bu enum'a başvuru bulunmadı. Yetki kontrolleri şu an `ApiAuthFilter` ve `ApiServlet` içinde String değerleriyle yapılır. Bu nedenle enum mevcut ama kullanılmıyor.

#### `RequestStatus`

- **Dosya:** `backend/src/main/java/com/ekip/servis/model/RequestStatus.java:1-14`
- **Görevi:** Servis durumlarını ve izin verilen bir sonraki durumları tutar.
- **Değişken/constructor:** Beş enum sabiti (4); özel alan ve constructor yok.
- **Önemli metot:** `canTransitionTo` (6-13), `ATANDI → İNCELEMEDE`, `İNCELEMEDE → ONARIMDA/ONARILAMADI`, `ONARIMDA → TAMAMLANDI/ONARILAMADI` geçişlerini tanımlar. Sonuç durumlarından yeni duruma geçiş yoktur.
- **Bağlantılar ve çalışma aşaması:** `ServiceApp.updateWork` (34-35) mevcut ve istenen durumu karşılaştırırken kullanır.

### `com.ekip.servis.util`

#### `DatabaseConnection`

- **Dosya:** `backend/src/main/java/com/ekip/servis/util/DatabaseConnection.java:1-52`
- **Görevi:** Git dışındaki yerel properties dosyasından JDBC bilgilerini okuyup bağlantı açar.
- **Değişken/constructor:** Örnek alanı yok; private constructor (14) sınıfın örneklenmesini engeller.
- **Önemli metotlar:** `open` (16-32) ayarları yükler, Connector/J sürücüsünü yükleyip bağlantı açar. `configPath` (34-45) sistem özelliği, ortam değişkeni veya üst klasörlerdeki yerel ayarı arar. `required` (47-50) zorunlu ayarı doğrular.
- **Bağlantılar ve çalışma aşaması:** Her `ServiceRepository` JDBC işleminde çağrılır. JDBC bağlantısı try-with-resources bloklarında kapatılır.

#### `DatabaseSchemaInstaller`

- **Dosya:** `backend/src/main/java/com/ekip/servis/util/DatabaseSchemaInstaller.java:1-57`
- **Görevi:** Geliştirici/kurulum aracı olarak `database/schema.sql` komutlarını çalıştırır ve beklenen tabloları doğrular; normal API isteğinin parçası değildir.
- **Değişken/constructor:** Örnek alanı yok; private constructor (16).
- **Önemli metot:** `static main` (18-55) yerel ayar dosyasını okur, JDBC bağlantısı ve Statement açar, SQL'i `;` ile böler, komutları çalıştırıp tablo adlarını doğrular.
- **Bağlantılar ve çalışma aşaması:** `DatabaseConnection`'ı değil, bu bağımsız CLI aracında doğrudan `DriverManager` kullanır. Uygulama ilk kurulurken elle çalıştırılır.

#### `PasswordHasher`

- **Dosya:** `backend/src/main/java/com/ekip/servis/util/PasswordHasher.java:1-36`
- **Görevi:** Parolayı rastgele salt ile PBKDF2-HMAC-SHA256 kullanarak hash'ler ve doğrular.
- **Değişken/constructor:** `private static final int ITERATIONS` (10); private constructor (11). Instance alanı yok.
- **Önemli metotlar:** `hash` (13-18) 16 bayt salt üretir; `verify` (20-28) hash biçimini çözer ve sabit zaman karşılaştırması yapar; private `derive` (30-35) 256 bit anahtar türetir, parola karakterlerini işlem bitince temizler.
- **Bağlantılar ve çalışma aşaması:** `DemoDataInitializer` yeni demo hesabı yazarken `hash`, `ServiceApp.login` ise `verify` çağırır.

#### `DemoDataInitializer`

- **Dosya:** `backend/src/main/java/com/ekip/servis/util/DemoDataInitializer.java:1-23`
- **Görevi:** Web uygulaması başlarken iki yerel demo hesabını varsa korur, yoksa ekler.
- **Değişken/constructor:** Örnek alanı yok; örtük parametresiz constructor; `@WebListener` ile container oluşturur.
- **Önemli metotlar:** Override edilmiş `contextInitialized` (12-18), `ensureAccount` (19-22). Hesap var mı diye parametreli SELECT, yoksa hash'li parola içeren INSERT çalıştırır.
- **Bağlantılar ve çalışma aşaması:** Tomcat web uygulamasını başlatırken ServletContextListener çağrılır. `DatabaseConnection` ve `PasswordHasher` kullanır. DB bağlantısı başarısız olursa log yazar; uygulama başlangıcı devam eder.

## 2. OOP kavramları

### Class ve Object (sınıf ve nesne)

- **Tanım:** Sınıf bir türün yapısını ve davranışlarını tanımlar; nesne o sınıftan çalışan somut örnektir.
- **Projede:** Kullanılıyor.
- **Örnek:** `ApiServlet` sınıfı (`controller/ApiServlet.java:13`) Servlet sınıfıdır. Container'ın örneği içinde `app` alanı bir `ServiceApp` nesnesidir (14); `ServiceApp` örneği de kendi `ServiceRepository` nesnesini oluşturur (`service/ServiceApp.java:11`).
- **Neden:** HTTP yönlendirme ve iş kurallarını ayrı nesnelerin sorumluluğuna vermek için.
- **Hocanın sorusu:** “`ServiceApp` bir sınıf mı, nesne mi?” **Cevap:** Kaynak koddaki `ServiceApp` sınıfın adıdır; `new ServiceApp()` ile oluşturulan değer nesnedir.

### Encapsulation (kapsülleme)

- **Tanım:** İç durumu gizleyip erişimi kontrollü metotlarla sunma.
- **Projede:** Kısmen kullanılıyor; model alanlarıyla güçlü kapsülleme yok.
- **Örnek:** `PasswordHasher` sabit ve yardımcı metodunu `private` tutar (`util/PasswordHasher.java:10-11, 30`). `ServiceApp.repository` private'tır (11). Fakat DB satırları alanları olan tipli model sınıfları yerine değiştirilebilir `Map<String,Object>` olarak dışarı verilir (`dao/ServiceRepository.java:13, 23, 51`).
- **Neden:** Yardımcı detayları dışarı kapatmak ve iş akışını metodun arkasında tutmak için; Map kullanımı ise tip güvenliğini ve alan kapsüllemesini azaltır.
- **Hocanın sorusu:** “Projedeki kapsülleme neden tam değil?” **Cevap:** Bazı alan/metotlar private olsa da kullanıcı, cihaz, talep için private alan/getter-setter içeren domain nesneleri yok; Map anahtarlarıyla veri taşınıyor.

### Inheritance (kalıtım)

- **Tanım:** Bir sınıfın başka sınıftan alan ve davranış alması.
- **Projede:** Evet, Servlet kütüphanesinden kalıtım kullanılıyor; kendi model sınıfları arasında kalıtım yok.
- **Örnek:** `HealthApiServlet extends HttpServlet` (`controller/HealthApiServlet.java:12`) ve `ApiServlet extends HttpServlet` (`controller/ApiServlet.java:13`).
- **Neden:** Servlet container'ın HTTP servlet sözleşmesiyle uyumlu olmak ve GET/POST işleyicilerini özelleştirmek için.
- **Hocanın sorusu:** “Teknisyen, Kullanıcı sınıfından mı türüyor?” **Cevap:** Hayır. Projede `User` veya `Technician` sınıfı bulunmuyor; bu tür bir kalıtım mevcut değil.

### Polymorphism (çok biçimlilik)

- **Tanım:** Üst tür veya arayüz üzerinden çağrılan davranışın gerçek alt türün uygulamasını çalıştırması.
- **Projede:** Servlet API metotlarını override ederek kullanılıyor.
- **Örnek:** `ApiServlet.doGet` ve `doPost` (17-18), `ApiAuthFilter.doFilter` (13), `DemoDataInitializer.contextInitialized` (12) üst sınıf/arayüz çağrılarının projeye özgü uygulamalarıdır.
- **Neden:** Tomcat'in genel Servlet/Filter/Listener sözleşmelerine, uygulamanın davranışını kendi sınıflarımızla takmasını sağlar.
- **Hocanın sorusu:** “Tomcat `doGet` metodunu çağırınca hangi kod çalışır?” **Cevap:** Eşleşen servlet sınıfında override edilen `doGet`; `ApiServlet` bu çağrıyı `handle` metoduna aktarır.

### Abstraction (soyutlama)

- **Tanım:** Kullanıcıya gerekli işlemleri gösterip iç ayrıntıları arka tarafta tutmak.
- **Projede:** Katman ayrımı ve Servlet arayüzleriyle sınırlı ölçüde var; projeye ait interface/abstract DAO sözleşmesi yok.
- **Örnek:** Controller `ServiceApp` çağırır; Service JDBC SQL ayrıntısı yerine `ServiceRepository` metotlarını kullanır (`ApiServlet.java:31-36`, `ServiceApp.java:18-37`).
- **Neden:** HTTP işleme, iş kuralı ve SQL'i ayrı yerlerde tutmak için. Bununla birlikte ServiceApp doğrudan tek somut repository sınıfına bağlıdır.
- **Hocanın sorusu:** “Katmanlar tek başına tam soyutlama mı?” **Cevap:** Hayır; sorumluluk ayrımına yardımcı olur ama DAO için interface olmadığından veri erişim uygulaması değiştirilebilir bir sözleşmeyle soyutlanmamıştır.

### Interface (arayüz)

- **Tanım:** Sınıfların uygulaması gereken metot sözleşmesini belirler.
- **Projede:** Dış Servlet API arayüzleri uygulanıyor; bizim projede tanımlanmış bir interface yok.
- **Örnek:** `ApiAuthFilter implements Filter` (`filter/ApiAuthFilter.java:11`), `DemoDataInitializer implements ServletContextListener` (`util/DemoDataInitializer.java:11`).
- **Neden:** Servlet container ile filtre ve uygulama yaşam döngüsü entegrasyonu için.
- **Hocanın sorusu:** “`ServiceRepository` bir interface mi?” **Cevap:** Hayır; doğrudan SQL/JDBC içeren somut bir `class`tır (`dao/ServiceRepository.java:10`).

### Abstract Class (soyut sınıf)

- **Tanım:** Doğrudan örneklenemeyen; ortak kod veya eksik davranışı alt sınıflara bırakan sınıf.
- **Projede:** Projemizde tanımlanmış abstract class yok.
- **Örnek:** `HttpServlet` kütüphaneden gelen soyut taban sınıftır; biz `ApiServlet` ve `HealthApiServlet` ile ondan türüyoruz. Ancak bu, projeye ait abstract class yazdığımız anlamına gelmez.
- **Neden:** Servlet API'nin ortak davranışı framework tarafından sağlanır.
- **Hocanın sorusu:** “`ApiServlet` abstract mı?” **Cevap:** Hayır, bildiriminde `abstract` yok; normal concrete sınıftır.

### Constructor (yapıcı metot)

- **Tanım:** Nesne oluşturulurken başlangıç durumunu ayarlar; sınıf adıyla aynıdır ve dönüş türü yazılmaz.
- **Projede:** Özel constructor kullanan utility sınıflar var; diğerlerinde örtük parametresiz constructor kullanılır.
- **Örnek:** `DatabaseConnection()` private (`util/DatabaseConnection.java:14`), `PasswordHasher()` private (`util/PasswordHasher.java:11`); `ServiceApp` için constructor yazılmamış, repository alanı field initializer ile oluşturulmuş (`service/ServiceApp.java:11`). Enum sabitlerini Java oluşturur.
- **Neden:** Utility sınıfı örneklenmesini engellemek; servis bağımlılığını örnek oluşturulurken hazır etmek için.
- **Hocanın sorusu:** “Private constructor ne işe yarar?” **Cevap:** Dışarıdaki kodun `new DatabaseConnection()` demesini engeller; sınıfın sunduğu static `open()` kullanılır.

### Method Overloading (metot aşırı yükleme)

- **Tanım:** Aynı sınıfta aynı isimli, farklı parametre listeli birden fazla metot tanımlama.
- **Projede:** İncelenen Java sınıflarında kullanıcı tarafından yazılmış overloading yok.
- **Örnek:** `ServiceApp` metot adları farklıdır: `devices`, `addDevice`, `requests`, `request` (`service/ServiceApp.java:18-37`). Java kütüphanesindeki overload'lar bizim sınıfımızda tanımlanmış sayılmaz.
- **Neden:** Mevcut kodda aynı iş adını farklı parametre biçimleriyle sunma ihtiyacı olmamış.
- **Hocanın sorusu:** “`request(id, userId, technician)` ile `requests(userId, technician)` overload mı?” **Cevap:** Hayır; isimleri farklı.

### Method Overriding (metot ezme)

- **Tanım:** Alt sınıfın üst sınıf/arayüz metodunun aynı imzasına kendi uygulamasını yazması.
- **Projede:** Evet.
- **Örnek:** `@Override protected void doPost(...)` (`controller/ApiServlet.java:18`); `@Override public void doFilter(...)` (`filter/ApiAuthFilter.java:13`); `contextInitialized` (`util/DemoDataInitializer.java:12`).
- **Neden:** Servlet API'nin beklediği giriş noktalarına uygulama davranışını bağlamak.
- **Hocanın sorusu:** “`@Override` ne sağlar?” **Cevap:** Metodun gerçekten üst türdeki metodu ezdiğini derleyiciye doğrulatır; imza yanlışsa hata verir.

### Access Modifiers (erişim belirleyiciler)

- **Tanım:** Bir tür/alan/metoda hangi kodun erişebileceğini belirler.
- **Projede:** `public`, `private`, `protected` kullanılıyor.
- **Örnek:** Public API servis metotları (`ServiceApp.java:12, 18, 19...`), private repository alanı ve yardımcı metotlar (`ServiceApp.java:11, 40-44`), protected Servlet işleyicisi (`ApiServlet.java:17-18`). Utility constructor'ları private'tır.
- **Neden:** Dışarı açılan işlemlerle sınıf içi yardımcı ayrıntıları ayırmak.
- **Hocanın sorusu:** “`protected doGet` neden public değil?” **Cevap:** Servlet üst sınıfındaki erişim düzeyi korunur; Servlet container/alt sınıf sözleşmesine uygun override edilir.

### Association (ilişki)

- **Tanım:** İki sınıfın birbirini kullanması veya referansla tanıması.
- **Projede:** Evet.
- **Örnek:** `ApiServlet` bir `ServiceApp` alanı taşır (`controller/ApiServlet.java:14`); `ServiceApp` bir `ServiceRepository` alanı taşır (`service/ServiceApp.java:11`). `ServiceRepository` `DatabaseConnection`'ın static metodunu çağırır (dao:3, 12).
- **Neden:** İstek Controller'dan iş kuralına, oradan veriye ilerler.
- **Hocanın sorusu:** “Controller-Service ilişkisi nedir?” **Cevap:** Kod düzeyinde bir kullanım/association ilişkisidir: Controller service nesnesine çağrı yapar.

### Aggregation (paylaştırılmış bütün-parça)

- **Tanım:** Bütün-parça ilişkisi; parça nesnesi bütünden bağımsız yaşayabilir.
- **Projede:** Açıkça modellenmiş aggregation yok.
- **Örnek:** `Device` nesnelerinden oluşan `ServiceRequest` modeli bulunmuyor; SQL yabancı anahtarları Java aggregation kavramını tek başına kanıtlamaz.
- **Neden:** Nesne grafiği ile bu ilişki kurulmamış; veriler Map ve ilişkisel DB ile aktarılıyor.
- **Hocanın sorusu:** “FK varsa aggregation kullandık mı?” **Cevap:** Tek başına hayır. Foreign key veritabanı ilişkisidir; Java nesne sahipliği/lifecycle ilişkisi tanımlandığını göstermez.

### Composition (güçlü bütün-parça)

- **Tanım:** Parçanın ömrü bütüne sıkı bağlı olan sahiplik ilişkisi.
- **Projede:** Domain nesneleri arasında composition yok; sınıf bağımlılığında composition benzeri kurulum vardır.
- **Örnek:** `ServiceApp` kendi `ServiceRepository` örneğini alan başlatıcısında oluşturup private tutar (`service/ServiceApp.java:11`). Bu, bağımlılık sahipliği örneğidir; domain bileşimi veya yaşam süresi garantisi olarak abartılmamalıdır.
- **Neden:** MVP'de servis katmanı için tek repository örneğini hazır etmek.
- **Hocanın sorusu:** “Bir talep cihazı composition ile mi içeriyor?” **Cevap:** Kaynakta `ServiceRequest` nesnesi yok; yalnızca DB `device_id` tutuyor, dolayısıyla hayır.

### Enum

- **Tanım:** Sınırlı ve isimli sabit değer kümesi.
- **Projede:** Evet; servis durumları kural da içeriyor. Rol enum'u ise kullanılmıyor.
- **Örnek:** `RequestStatus` sabitleri ve `canTransitionTo` (`model/RequestStatus.java:3-13`). `UserRole` sabitleri (`model/UserRole.java:3`).
- **Neden:** Durumları rastgele metin yerine sınırlı kümeyle ifade etmek ve geçiş kuralını tek yerde tutmak.
- **Hocanın sorusu:** “`canTransitionTo` enum'a neden konmuş?” **Cevap:** Hangi durumdan hangisine izin verildiğini durum türünün yanında açıkça tutar; Service bunu çağırır.

### Collections (koleksiyonlar)

- **Tanım:** Birden fazla değeri ortak API ile tutup dolaşmayı sağlar.
- **Projede:** Evet.
- **Örnek:** Repository `List<Map<String,Object>>` ve `ArrayList` kullanır (`dao/ServiceRepository.java:21-24, 31-33`); `LinkedHashMap` sırayı koruyan sonuç haritasıdır (13); schema installer `Set`/`TreeSet` kullanır (`util/DatabaseSchemaInstaller.java:46-50`); boş map için `Collections.emptyMap()` kullanılır (`controller/ApiServlet.java:44`).
- **Neden:** Sıfır/birden fazla DB satırını döndürmek, JSON alanlarını adla taşımak ve tablo adlarını benzersiz sıralı doğrulamak.
- **Hocanın sorusu:** “`ArrayList` veritabanı mıdır?” **Cevap:** Hayır; sadece sorgu sonuçlarını bellekte taşıyan koleksiyondur. Kalıcı kayıt MySQL'dedir.

### Exception Handling (istisna/hata yönetimi)

- **Tanım:** Çalışma sırasında beklenmeyen durumları yakalayıp kaynakları kapatmak veya anlaşılır yanıt üretmek.
- **Projede:** Evet.
- **Örnek:** `ApiServlet.handle` farklı hata türlerini 403/404/400/500'e çevirir (`controller/ApiServlet.java:39-42`). `DatabaseConnection` dosyayı try-with-resources ile kapatır (19); repository JDBC kaynakları try-with-resources içindedir (`dao/ServiceRepository.java:12, 17, 22`). `PasswordHasher.verify` bozuk hash biçimini false'a çevirir (21-28).
- **Neden:** Teknik hata ile kullanıcıya dönen mesajı ayırmak, JDBC/stream kaynaklarını sızıntısız kapatmak.
- **Hocanın sorusu:** “Try-with-resources ne sağlar?” **Cevap:** Bloktan normal veya hatayla çıkıldığında `AutoCloseable` kaynaklarını otomatik kapatır.

### `static` ve `final`

- **Tanım:** `static` üyeyi sınıfa bağlar; `final` değişkenin yeniden atanmasını (primitive değer veya referans) engeller.
- **Projede:** İkisi de var.
- **Örnek:** `PasswordHasher.ITERATIONS` `private static final` (`util/PasswordHasher.java:10`); `DatabaseConnection.open` ve yardımcılar static (16, 47); `DatabaseSchemaInstaller.main` static (18); `ApiServlet.BODY_TYPE` static final (16). `private final ServiceApp app` gibi final referans alanları tekrar başka nesneye atanmaz (`controller/ApiServlet.java:14-15`).
- **Neden:** Sabit yapılandırma değerlerini ve nesneye bağlı olmayan araç işlemlerini örnek oluşturmadan sunmak; bağımlılık referanslarını sabitlemek.
- **Hocanın sorusu:** “`final ServiceRepository repository` nesneyi değişmez yapar mı?” **Cevap:** Hayır. Referans başka bir Repository nesnesine çevrilemez; referansın gösterdiği nesnenin iç davranışı otomatik olarak immutable olmaz.

## 3. Katmanlı mimari

| Katman | Bu projedeki gerçek karşılığı | Sorumluluk ve çağrı yönü |
|---|---|---|
| Controller | `ApiServlet`, `HealthApiServlet` | HTTP metod/path, JSON, oturum; Service çağırır. |
| Filter | `ApiAuthFilter` | Controller'dan önce kimlik/rol izni; izinliyse FilterChain ile devam eder. |
| Service | `ServiceApp` | Giriş, sahiplik, durum geçişi ve maliyet kontrolleri; DAO çağırır. |
| DAO | `ServiceRepository` | SQL/JDBC, satırları Map/listelere dönüştürme; `DatabaseConnection` çağırır. |
| Model | `RequestStatus`, `UserRole` | Enum domain sabitleri; `UserRole` şu anda kullanılmıyor. Kullanıcı/cihaz/talep entity sınıfı yok. |
| Utility | `DatabaseConnection`, `PasswordHasher`, `DemoDataInitializer`, `DatabaseSchemaInstaller` | Ortak altyapı, hash, başlangıç demo hesabı ve elle çalıştırılan şema aracı. |

Özet akış: **React → HTTP/JSON → Vite `/api` proxy → `ApiAuthFilter` → `ApiServlet` → `ServiceApp` → `ServiceRepository` → JDBC/`DatabaseConnection` → MySQL**. Yanıt aynı zincirin ters yönünde JSON olarak döner. `frontend/src/api/apiClient.js:3-17` isteklerde `credentials: 'include'` kullanır; böylece session cookie istekle gönderilir.

Burada klasik katman ayrımı vardır, ancak DAO arayüzü yoktur ve DAO entity yerine Map döndürür. Dolayısıyla mimari, eğitimde çizilen daha güçlü model katmanlı mimarinin sadeleştirilmiş MVP biçimidir.

## 4. Kullanıcı akışları: başlangıçtan sona

### Giriş

1. React `App.jsx` login handler'ı `POST /auth/login` çağırır; `apiClient.js:3-10` bunu `/api` taban yoluna ekler ve cookie'yi etkinleştirir.
2. `ApiAuthFilter.doFilter` login POST yolunu oturum kontrolünden geçirir (`ApiAuthFilter.java:16`).
3. `ApiServlet.handle` JSON'u `body` ile Map'e çözer (26-27, 44), `ServiceApp.login` çağırır.
4. `ServiceApp.login` e-postayı normalize eder; `ServiceRepository.findUser` SELECT ile kullanıcıyı bulur; aktiflik ve `PasswordHasher.verify` kontrol edilir (`ServiceApp.java:12-16`). Hash ve active alanları yanıttan çıkarılır.
5. `ApiServlet` önce eski session'ı geçersizleştirir, sonra yeni session'a id/rol/ad koyar (28); Gson kullanıcı JSON'unu yazar.

### Cihaz kaydetme

1. React `POST /devices` ile JSON formunu yollar.
2. `ApiAuthFilter` oturum ve `USER` rolü ister (`ApiAuthFilter.java:17-19`).
3. `ApiServlet` session `userId` değerini `app.addDevice`'e aktarır ve başarılı kayda 201 döndürür (`ApiServlet.java:31-32`).
4. `ServiceApp.addDevice` tür, marka, model ve seri numarasını zorunlu alan olarak kontrol eder (`ServiceApp.java:19-21`).
5. `ServiceRepository.createDevice` alanları PreparedStatement parametreleri olarak ekler (`ServiceRepository.java:16-19`); MySQL FK cihazı oturum kullanıcısına bağlar.

### Servis talebi oluşturma

1. React `POST /requests` içinde cihaz kimliği ve arıza açıklaması yollar.
2. Filter yalnızca oturumlu `USER` rolüne izin verir (`ApiAuthFilter.java:20`).
3. `ApiServlet` `ServiceApp.addRequest` çağırır (34).
4. Service gövdeyi doğrular, `ownsDevice(device, owner)` ile cihaz sahipliğini teyit eder; sonra uygun teknisyen kimliğini repository'den alır (`ServiceApp.java:23-27`).
5. `ServiceRepository.createRequest` PreparedStatement ile `service_requests` satırı ekler (`dao/ServiceRepository.java:26-29`). DB varsayılanı durumu `ATANDI` yapar.

### Teknisyen talepleri görüntüleme

1. React `GET /requests` çağırır.
2. Filter oturum ister; GET için teknisyen rolü tek seçenek değildir, iki yetkili rol de kendi liste sorgusuna ulaşır.
3. `ApiServlet` oturum rolünden `isTech` belirleyip `app.requests(userId, tech)` çağırır (`ApiServlet.java:33`).
4. Repository parametreli kullanıcı kimliğine göre talepleri cihaz ve müşteri tablolarıyla JOIN eder; teknisyense `technician_id`, müşteriyse cihaz sahibi filtresi uygular (`ServiceRepository.java:31-34`).
5. ResultSet satırları `requestMap` ile JSON uyumlu Map'lere, liste ise Gson ile JSON'a dönüşür.

### Teknisyen servis durumunu güncelleme

1. React `POST /requests/{id}/work` ile durum, teşhis/not ve maliyetleri yollar.
2. Filter path'in `/work` olduğuna göre `TECHNICIAN` rolünü zorunlu kılar (`ApiAuthFilter.java:21`).
3. `ApiServlet` ID'yi ayrıştırıp `app.updateWork` çağırır (`ApiServlet.java:36`).
4. Service önce talebi bu teknisyenin erişebildiği kapsamda okur; `RequestStatus.canTransitionTo` ile geçişi, `money` ile negatif maliyeti kontrol eder (`ServiceApp.java:32-38, 44`).
5. Repository `UPDATE`'i PreparedStatement ile çalıştırır ve `id + technician_id` koşulunu tekrar uygular (`ServiceRepository.java:45-48`).
6. Service güncel kaydı yeniden okur ve API Gson ile yanıtlar.

### Müşteri güncel durumu görüntüleme

React yenileme veya sayfayı açarken `GET /requests` (liste) ya da `GET /requests/{id}` (detay) çağırır. Filter session ister. Controller session'daki kullanıcı id/rolü Service'e verir. Repository müşteri sorgusunu `devices.owner_user_id` ile sınırlar (`ServiceRepository.java:31-37`); böylece başka kullanıcının talebi döndürülmez. Frontend durum enum metni ve maliyet alanlarından kart/çizelgeyi üretir. Geçmiş hareketler için ayrı tablo olmadığından API yalnızca güncel durumu ve kayıtlı notları sağlar.

### Çıkış

React `POST /auth/logout` gönderir. Filter oturum ister. `ApiServlet.handle`, varsa `HttpSession.invalidate()` çağırır ve JSON mesajı döndürür (`ApiServlet.java:29`). Sonraki korumalı istek session bulamaz ve Filter 401 verir.

## 5. Kod kalitesi ve risk değerlendirmesi

| Öncelik | Bulgu | Kaynak ve etkisi |
|---|---|---|
| **Yüksek (internete açık gerçek kullanımda)** | Demo hesap parolaları kaynak kodda düz metindir; demo hesapları otomatik açılır. | `DemoDataInitializer.java:14-15`; `README.md:9`. Veritabanında hash saklansa da bilinen demo parolası oturum açmaya yeter. Sınıf projenin sunum/local demo hesabını oluşturuyor; gerçek kullanıcı parolaları bu biçimde yazılmamalı. |
| **Orta** | Tür güvenliği zayıf: `Map<String,Object>` hem request body hem sonuç nesnesidir. | `ServiceApp.java:12,19,23,29,32`; `ServiceRepository.java:11-13, 31-51`; Controller body için TypeToken Map kullanır (`ApiServlet.java:16,44`). Yanlış anahtar/tür derleme sırasında değil çalışma anında hata verebilir. |
| **Orta** | Servis kapandıktan sonra aynı son durumla tekrar `updateWork` yapılması ve maliyet/not düzenlenmesi engellenmiyor; final maliyet yalnızca negatiflik açısından doğrulanıyor. | `ServiceApp.java:34-37,44`; `RequestStatus.java:11-12` yalnız farklı duruma geçişi kapatır. Terminal statüde aynı değeri yeniden seçmek geçiş kontrolünü geçer. Bu kural mı yoksa açık bırakılmış esneklik mi olacağı ürün kararıdır. |
| **Orta** | CSRF token veya Origin doğrulaması kaynakta görünmüyor; session cookie ile POST yapan uçlar vardır. | `ApiAuthFilter.java:13-23`, `ApiServlet.java:25-36`; session kullanılıyor, ancak bu sınıflar CSRF kontrolü yapmıyor. Sunucu ve cookie güvenlik ayarlarının deployment ortamında ayrıca değerlendirilmesi gerekir. |
| **Düşük** | `UserRole` şu an kullanılmıyor; rol karşılaştırmaları String literal. | `UserRole.java:3`; arama sonucu yalnız enum bildirimi. Yazım tutarsızlığı riskini artırabilir, fakat mevcut davranış çalışıyor. |
| **Düşük** | Sağlık kontrolü için iki implementasyon var; `ApiServlet` içindeki dalın erişilebilir olmaması beklenir. | `HealthApiServlet.java:11-18`, `ApiServlet.java:24`. Exact servlet mapping `/api/health`, `/api/*`'den daha özel olduğundan ikinci dal gereksiz/yanıltıcı. |
| **Düşük** | `throws Exception` geniş kullanımı hata türünü bulanıklaştırıyor; Controller'da genel catch de tüm beklenmeyenleri tek 500 mesajına çeviriyor. | `ServiceApp.java:12,18-37`; `ServiceRepository.java:11-47`; `ApiServlet.java:42`. Kullanıcıya teknik ayrıntı sızmaması iyi, log ise genel bir mesajla teknik istisnayı kaydediyor. |
| **Düşük** | Schema installer SQL'i `;` karakterinde metinsel olarak ayırıyor; SQL yorumları/prosedür içindeki noktalı virgül gibi geniş SQL durumlarını anlayan bir parser değil. | `DatabaseSchemaInstaller.java:34-44`. Mevcut basit şema için çalışır; genel amaçlı migration aracı değildir. |

### Olumlu güvenlik ve kaynak yönetimi noktaları

- İstekten gelen SQL değerleri `PreparedStatement` parametreleriyle bağlanıyor. Örnek: `createDevice` (dao:17-18), `findUser` (dao:12-13), `updateWork` (dao:46-47). Liste sorgusundaki dinamik WHERE parçası kullanıcı metninden değil boolean `technician` seçeneğinden üretiliyor (`dao:32`). Mevcut kodda belirgin kullanıcı girdisi kaynaklı SQL injection yolu görülmedi.
- JDBC bağlantı, PreparedStatement ve ResultSet kullanımları try-with-resources ile kapatılıyor; ör. `ServiceRepository.java:12-14, 17-19, 22-24, 46-48`.
- Parola DB'de düz metin değil PBKDF2 hash biçimindedir; salt `SecureRandom` ile üretilir ve eşitlik `MessageDigest.isEqual` ile yapılır (`PasswordHasher.java:13-26`).
- Cihaz sahipliği Service seviyesinde ve liste/detay sorgularında DB koşuluyla sınanır (`ServiceApp.java:25`, `ServiceRepository.java:39-41, 35-37`).
- `ApiAuthFilter` oturum ve role göre endpointleri sınırlar; Controller'ın session kullanımı bu filtreden sonra gelir (`ApiAuthFilter.java:17-22`). Login sırasında eski session'ın invalid edilmesi session fixation riskini azaltır (`ApiServlet.java:28`).
- API beklenmeyen hatanın ayrıntısını kullanıcıya vermeyip genel mesaj döndürür (42). Sunucu loguna istisna eklenir.

### Kod tekrarı ve sınıf sorumlulukları

- `ServiceRepository` tek somut repository içinde kullanıcı, cihaz ve talep SQL'lerini topluyor. Üç tablo küçük MVP için anlaşılır olsa da sınıf 54 satırda çok sorumluluk üstlenmeye başlıyor.
- DAO metotlarında SQL/JDBC resource blokları ve `Map` doldurma kodu tekrarlanıyor (`ServiceRepository.java:11-53`). Bu kısmen normal JDBC tekrarına benzer; tipli mapper/entity olmadığından alan haritalama elle yapılıyor.
- `ApiServlet` route dispatch, session, JSON ve hata dönüşümünü tek `handle` içinde yapıyor (19-49). MVP'de takip edilebilir, route sayısı arttıkça büyüme riski taşır.
- `HealthApiServlet` ile Controller içindeki health dalı olası gereksiz tekrardır (önceki tablo).
- Kullanılmayan bir metot tespit edilmedi. `UserRole` kullanılmayan enum'dur. `ApiServlet` health dalı ise route mapping nedeniyle pratikte erişilemeyen kod olarak değerlendirilmelidir.
- `ServiceApp` iş kurallarını Service'te tutması bakımından katman amacına uygun. Ancak entity sınıfları/interfaces olmadığı için modeller veri aktarımında genel Map'e dönüşmüş; bu durum kapsülleme ve derleme zamanı tip kontrolünü zayıflatır.

## 6. Gerçek olmayan veya kullanılmayan OOP öğeleri

Kaynakta `User`, `Technician`, `Device`, `ServiceRequest` Java sınıfları yoktur. DAO interface'i, proje tarafından tanımlanmış interface, abstract class, aggregation/composition domain modeli, metot overload örneği yoktur. `UserRole` enum'u kaynakta tanımlıdır ancak hiçbir kod tarafından kullanılmıyor. Bu kavramlar proje için “kullanılıyor” diye sunulmamalıdır.

## 7. Sunum provası için kısa soru-cevaplar

1. **İş kuralı hangi katmanda?** `ServiceApp`; örneğin sahiplik ve durum geçişi.
2. **SQL nerede?** `ServiceRepository`; Controller ve React'te değil.
3. **PreparedStatement neden var?** Değerleri SQL metninden ayırıp parametre olarak bağlamak; injection riskini azaltmak.
4. **Rol koruması sadece React'te mi?** Hayır; backend `ApiAuthFilter` ve `ServiceRepository` sorguları da kontrol ediyor.
5. **Neden `RequestStatus` enum?** İzinli durum adlarını ve geçiş kuralını tipli, merkezi bir yerde tutmak.
6. **Uygulama polymorphism'i nerede kullanıyor?** Servlet API metotlarını `@Override` ederek container'a kendi davranışını sağlıyor.
7. **`final` nesneyi değişmez mi yapar?** Hayır; yalnızca değişkenin başka nesneye yeniden atanmasını engeller.
8. **İşlem geçmişi nerede?** Ayrı history tablosu/sınıfı yok; talep satırı güncel durum/notları tutuyor. Bu nedenle gerçek ara adım tarihçesi üretilemez.

