# OOP Mimarisini Güçlendirme — Refactoring Planı

## Amaç ve sınırlar

Bu belge, onaydan sonra uygulanabilecek bir plan sunar; **bu görevde kaynak kodu, API, frontend, veritabanı veya branch değiştirilmedi**. Plan, mevcut davranışı önce sabitleyip sonra küçük dikey dilimler halinde yeniden düzenlemeyi hedefler.

Korunacak temel sözleşmeler:

- Java 17 hedefi, mevcut Servlet/Tomcat/Maven/JDBC/Gson sürümleri.
- Mevcut endpoint ve HTTP metotları (`/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/devices`, `/api/requests`, `/api/requests/{id}`, `/api/requests/{id}/work`).
- MySQL'deki üç tablo ve alanları; FK, indeks, enum ve maliyet kısıtları.
- JSON alan adları, türleri, null davranışı ve başarı/hata HTTP kodları.
- Demo hesapları/verileri, cookie oturumu, rol ve cihaz sahipliği kontrolleri.
- Durum geçişleri: `ATANDI → İNCELEMEDE → ONARIMDA → TAMAMLANDI` ve `İNCELEMEDE/ONARIMDA → ONARILAMADI`.

Şu anki kaynak ağacında 11 Java türü ve altı paket var. `User`, `Device`, `ServiceRequest` POJO'ları ile DAO interface'leri henüz yok. `ServiceRepository` JDBC katmanı `Map<String,Object>` döndürüyor; `UserRole` tanımlı fakat kullanılmıyor; `RequestStatus` iş kuralında kullanılıyor. Backend'de `src/test` veya test sınıfı bulunmuyor. Bu planın amacı bu durumu kontrollü biçimde geliştirmek.

## Hedef mimari

```text
React (değişmez JSON sözleşmesi)
        │ HTTP / JSON
        ▼
ApiAuthFilter → ApiServlet + DTO/Mapper
                         │
                         ▼
                     ServiceApp
                 ┌───────┼────────┐
                 ▼       ▼        ▼
              UserDao DeviceDao ServiceRequestDao
                 │       │        │
                 └── JDBC implementasyonları ──┘
                            │ JDBC
                            ▼
                          MySQL

Model: abstract User → Customer / Technician; Device; ServiceRequest
Enum: UserRole ve mevcut RequestStatus
```

DAO interface'leri uygulama katmanına “veri nasıl okunuyor?” ayrıntısını göstermeden gerekli işlemleri tanımlar. JDBC implementasyonları SQL'in tek sahibi olur. Domain sınıfları veritabanı satırını değil, uygulamadaki kavram ve kuralları temsil eder. DTO'lar dışarı giden/gelen JSON sözleşmesini korur.

## Önerilen sınıflar ve sorumlulukları

### Model

| Tür | Önerilen alan/iş | Not |
|---|---|---|
| `abstract User` | Ortak `id`, ad, e-posta ve aktiflik; getter'lar; `abstract UserRole getRole()` | Ortak alanları private/final tut. Parola hash'ini API'ye çıkabilecek domain nesnesinin parçası yapma. Constructor ortak alanları doğrulasın. |
| `Customer extends User` | `getRole()` → `UserRole.USER` | Kullanıcı rolünün gerçek, tipli karşılığı. Mevcut JSON rol metni yine `USER` olur. |
| `Technician extends User` | `getRole()` → `UserRole.TECHNICIAN` | Mevcut DB/JSON rol metni yine `TECHNICIAN` olur. Sırf örnek için uzmanlık alanı eklenmez. |
| `Device` | `id`, tür, marka, model, seri no ve `Customer owner` | Cihaz türü DB'de serbest `VARCHAR` olduğu için enum'a çevrilmez. Cihaz sahibi bağımsız var olan Customer'dır. |
| `ServiceRequest` | `id`, `Device`, `Technician`, açıklama, `RequestStatus`, teşhis/not, `BigDecimal` maliyetler, oluşturma/güncelleme zamanları | Durum/maliyet değişikliği kontrollü metotlarla yapılır. `RequestStatus` korunur; `name()` ile DB'deki değer aynı kalır. |
| `UserRole` | Kullanıcı rolünü DB okuma ve uygulama içinde temsil et | `UserRole.valueOf(...)` ya da küçük bir parse metodu ile DB değeri tipli değere dönüştürülür; bilinmeyen değer açık veri hatası olur. |
| `RequestStatus` | Mevcut enum sabitleri ve geçiş kuralı | Sabitler/değerler değişmez. Service ve `ServiceRequest` aynı geçiş kuralını iki kere kopyalamaz. |

İlişki tasarımı: `Device` bir `Customer` referansı taşır; `ServiceRequest` bir `Device` ve atanmış `Technician` referansı taşır. Müşterinin cihaz listesi ayrıca modele eklenmez; liste DAO sorgusuyla alınır. Böylece iki yönlü nesne grafiği ve JSON döngüsü oluşturulmaz. Yeni ve DB'den yüklenmiş nesnelerin kimliklerini temsil etmek için tek ve açık bir kurucu/factory yaklaşımı belirlenir; gereksiz constructor overload'ları eklenmez.

**Parola hash'i sınırı:** `User` JSON olarak doğrudan serialize edilmemeli ve hash getter'ı response DTO'ya taşınmamalı. `UserDao` kimlik doğrulama için hash'i Service katmanına vermek zorunda kalırsa, bu değer `UserCredential` gibi dahili bir taşıyıcıda tutulur; login tamamlandıktan sonra response yalnız güvenli User alanlarından üretilir. Alternatif olarak `UserDao`'ya ham parola doğrulaması yüklemek (DAO'ya parola iş kuralı sokmak) tercih edilmez.

### DAO arayüzleri ve JDBC implementasyonları

Paket düzeni olarak `com.ekip.servis.dao` altında interface'ler; `com.ekip.servis.dao.jdbc` altında implementasyonlar önerilir. Projede bugün `dao.jdbc` klasörü/türü bulunmadığı için oluşturulacak yeni pakettir.

- **`UserDao`**: e-posta ile kullanıcı/credential bulma; etkin teknisyen bulma. DB rolünü `Customer` veya `Technician` nesnesine dönüştürme.
- **`DeviceDao`**: cihaz oluşturma; müşterinin cihazlarını listeleme; belirli kullanıcının sahip olduğu cihazı bulma.
- **`ServiceRequestDao`**: talep oluşturma; müşteri veya teknisyen kapsamlı listeleme; yetki kapsamlı detay bulma; teknisyenin iş alanlarını güncelleme.
- **`JdbcUserDao`, `JdbcDeviceDao`, `JdbcServiceRequestDao`**: mevcut `ServiceRepository` içindeki SQL'i aralarında taşır. Her kullanıcı girdisi PreparedStatement parametresi olarak kalır. JOIN sonuçları private mapper metotlarıyla domain nesnelerine kurulur; başka katman JDBC `ResultSet` görmez.
- **`DatabaseConnection`** mevcut yerel ayar ve bağlantı görevini korur; bağlantı havuzu veya yeni altyapı eklenmez.

Interface metotları `Map` yerine `Optional<User>`/`Optional<Device>` veya `List<Device>`/`List<ServiceRequest>` gibi açık tipler döndürür. Oluşturma metodu iş ihtiyacına göre persist edilmiş nesne ya da oluşturulan ID döndürebilir; API'nin bugünkü `id` cevabı aynı kalır.

### Service, Controller ve DTO sınırı

- `ServiceApp` `UserDao`, `DeviceDao`, `ServiceRequestDao` alanlarını constructor injection ile alır. Production `ApiServlet` başlangıcında somut JDBC implementasyonlarını kurar; testte sahte DAO verilebilir. DI framework eklenmez.
- Service metotları domain tipleri ve dar input tipleri alır/döndürür. Sahiplik, rol, maliyet, parola doğrulama ve durum kuralı Service/domain tarafında kalır.
- Controller içinde `Map<String,Object>` request body ve DAO sonucu kullanımı kaldırılır; JSON uç sınırında DTO'lara çevrilir.
- İnce tutulacak DTO seti: login request/session response; device create/response; service request create/work update/response; gerekiyorsa ortak message/error response. Her DTO yalnız mevcut alanları temsil eder. Tek bir genel `ApiDtos` mega sınıfı yapılmaz.
- `ServiceRequestResponse` mapper'ı iç içe domain nesnelerini mevcut düz JSON'a açar: `deviceId`, `technicianId`, `deviceType`, `brand`, `model`, `serialNumber`, `customerName`, durum/not/maliyet ve zaman alanları aynı kalır. User response parola hash'i veya aktiflik alanı sızdırmaz.
- Gson DTO'ları serialize/deserialize eder. DTO alan adları mevcut camelCase sözleşmesini karşılar; null alanların görünürlüğü, sayı türleri ve HTTP 200/201/400/401/403/404/500 yanıtları karakterizasyon testleriyle sabitlenir.

## OOP kavramlarının doğal kullanım kararı

| Kavram | Plandaki kullanım | Karar |
|---|---|---|
| Encapsulation | Model alanları private; doğrulama ve durum/maliyet değişikliği sınıf metotlarından | Güçlendirilecek. Her alana kontrolsüz setter açılmayacak. |
| Inheritance | Abstract `User` → `Customer`, `Technician` | Hedefte anlamlı ve istenen kullanım; ortak kimlik alanları tek yerde. |
| Polymorphism | `User` üzerinden rol veya kullanıcı davranışı çağrısı; alt türler kendi `getRole()` uygulamasını verir | Doğal; sadece boş/işlevsiz override eklenmez. |
| Abstraction | DAO interface'leri; Service'in JDBC ayrıntısından ayrılması | Güçlendirilecek. |
| Interface | `UserDao`, `DeviceDao`, `ServiceRequestDao` | Her arayüz tablo/iş alanı sorumluluğunda; genel amaçlı gereksiz arayüz yok. |
| Abstract class | Ortak User alanlarını taşıyan `abstract User` | Kullanıcı türleri arasında gerçek ortaklık bulunduğu için anlamlı. |
| Constructor | Ortak/alt sınıf alanlarını geçerli başlangıçta kurma | Anlamlı; geçersiz boş zorunlu alanlar oluşturulmasın. |
| Overriding | `Customer` ve `Technician` içindeki `getRole()` | Gerçek alt tür farkını temsil ediyorsa kullanılacak. Servlet override'ları da zaten sürer. |
| Overloading | Farklı imzalı aynı metot | İş gereksinimi doğurmuyor; yalnız ders kavramı görünsün diye eklenmeyecek. |
| Association | `Device`–`Customer`; `ServiceRequest`–`Device`/`Technician` referansları | İş kavramlarına uygun ve FK yapısıyla tutarlı. |
| Aggregation | Müşterinin cihaz koleksiyonunu sahiplik/lifecycle yönüyle taşıması | Ayrı `Customer.devices` koleksiyonu gerekmiyor; liste sorguyla alınır. FK tek başına Java aggregation değildir. |
| Composition | Bir nesnenin parça ömrünü tamamen sahiplenmesi | Bu domain'de zorunlu/değerli değil; Customer, Device, ServiceRequest bağımsız kayıtlar. Sırf kavram için composition eklenmez. |
| Enum | `UserRole`, `RequestStatus` | İkisi de kodda gerçek kullanım kazanır; dış metin/DB sözleşmesi aynı kalır. |
| Collections | DAO listeleri ve lookup sonuçları | `List<Device>`, `List<ServiceRequest>`; Map tabanlı heterojen veri taşımanın yerini alır. |
| Exception handling | DAO'nun SQL hatası, Service'in iş/validasyon hatası, Controller'ın HTTP dönüşümü | Var olan dış hata sözleşmesi korunarak türler daha açık hale getirilebilir. |
| `static` / `final` | Sabitler ve örnek durumu gerektirmeyen yardımcılar | Gerekli yerlerde sürer; entity davranışlarını her şeyi static yaparak nesnesizleştirmemek gerekir. |

## Aşama planı

Her aşama tamamlanıp testler geçmeden sonraki aşamaya başlanmamalı. Herhangi bir başarısızlıkta o aşamanın diff'i incelenir ve yalnız yeni değişiklikler geri alınır; `main` veya `feature/frontend-redesign` üzerinde geri alma yapılmaz.

### Aşama 0 — İzole branch ve davranış sözleşmesini sabitleme

- **Branch:** Onaydan sonra güncel `feature/frontend-redesign` dalının push edilmiş son commit'inden `refactor/oop-architecture` oluştur. `main`'e geçme/merge etme. Bu plan ve önceki analiz raporu kaynak kod değildir; refactor commit'lerine yanlışlıkla dahil edilmemelidir.
- **Dosyalar:** Önce kaynak değiştirme yok. Sonraki test aşamalarında `backend/src/test/...` altında testler; gerekiyorsa yalnız test scope'unda test bağımlılığı.
- **Eski → yeni:** Map tabanlı mevcut API'nin JSON örnekleri, durum geçiş matrisi ve mevcut demo akışı referans olarak kayıt altına alınır; kod aynı kalır.
- **Risk:** Test altyapısı bugün yok (`backend/src/test` ve test sınıfı bulunmuyor). Test aracı/versiyonu ayrıca seçilmeden runtime dependency eklenmemeli.
- **Test:** Build Java 17 release ile; demo kullanıcı/teknisyen login/logout; cihaz ekleme/sahiplik; talep açma; liste/detay; yetkisiz 401/403; tüm yasal/yasadışı durum geçişleri; mevcut JSON alanları ve status code için contract snapshot.

### Aşama 1 — Domain model sınıfları ve `UserRole`

- **Yeni dosyalar:** `model/User.java`, `Customer.java`, `Technician.java`, `Device.java`, `ServiceRequest.java`.
- **Değişecek:** `UserRole.java` gerçek rol türü/rol fabrikasında kullanılacak; `RequestStatus.java` korunur, gerekirse nesne davranışıyla çakışmaması için yalnız test eklenir.
- **Eski → yeni:** Hiçbir canlı API/JDBC yolu bu aşamada Map'ten çevrilmez; yeni modeller önce unit testlerle tek başına doğrulanır. Böylece eksik model tasarımı çalışan endpointi hemen etkilemez.
- **Risk:** Kimlik/rol ayrımı, null maliyet, `BigDecimal`, zaman ve DB'den gelen durum değerlerini hatalı modellemek.
- **Test:** User ortak alanları; Customer/Technician rolü; zorunlu Device alanları; Device-owner ve ServiceRequest-device/technician bağlantıları; geçerli/geçersiz status geçişleri; negatif maliyet reddi; enum değerlerinin DB string karşılığı.

### Aşama 2 — DAO interface'leri ve JDBC implementasyonları

- **Yeni dosyalar:** `dao/UserDao.java`, `DeviceDao.java`, `ServiceRequestDao.java`; `dao/jdbc/JdbcUserDao.java`, `JdbcDeviceDao.java`, `JdbcServiceRequestDao.java`. JOIN dönüşümü çok büyümezse mapper metotları implementasyon içinde private kalır; ancak gerçekten paylaşılırsa küçük bir mapper çıkarılır.
- **Değişecek:** Mevcut SQL `ServiceRepository`'den sorumluluklarına göre taşınır. Başta Service'in kullandığı mevcut repository yolu korunarak yeni DAO sorguları scratch/test veritabanında doğrulanır; geçiş tamamlanınca `ServiceRepository` kaldırılır.
- **Eski → yeni:** `findUser` Map yerine tipli kullanıcı/credential; `devices` listesi `List<Device>`; talepler `List<ServiceRequest>`/`Optional<ServiceRequest>` olur. Alan parametreleri PreparedStatement olarak kalır.
- **Risk:** JOIN satırlarını doğru Customer/Technician alt türüne çevirmek; OWNER/TECHNICIAN filtrelerini kaybetmemek; ID ve null maliyet tarih dönüşümleri; yeni sınıflarda SQL tekrarını artırmak.
- **Test:** Her DAO için insert/select/update; bulunmayan satır; müşteri sahibi olmayan cihaz; teknisyen ataması; FK; Unicode `İNCELEMEDE`; null ve ondalıklı maliyetler. Aynı test şeması mevcut tabloları kullanır; production/demo kayıtları temizlenmez.

### Aşama 3 — `ServiceApp`'i interface ve domain nesnelerine taşıma

- **Değişecek:** `service/ServiceApp.java`; DAO wiring'i yapan `ApiServlet` başlangıcı; `ServiceRepository` geçici façade ise aşamanın sonunda kaldırılır.
- **Eski → yeni:** Service artık `Map` alan adları yerine login/device/request DTO/domain tipleri alır. Constructor injection ile üç DAO alır; production constructor'da JDBC DAO'lar bağlanır. Test için fake DAO verilebilir, DI kütüphanesi eklenmez.
- **Risk:** Login hash doğrulamasını yanlış katmana taşımak; `UserRole`–DB ENUM dönüşümü; mevcut müşteri sahipliği/teknisyen erişim kontrollerini unutmak; `ServiceRequest.updateWork` içinde aynı terminal statusla kaydetme davranışını farkında olmadan değiştirmek.
- **Test:** Aşama 0 login, sahiplik, geçiş ve maliyet testlerinin aynısı; özellikle terminal talep güncelleme davranışı mevcut kuralla aynı kalmalı.

### Aşama 4 — Controller için tipli DTO ve mapper

- **Yeni dosyalar:** Az sayıda typed input/response DTO ve gerekirse `ApiDtoMapper`. DTO sınıfları JSON sınırında tutulur; domain nesnesi doğrudan Gson'a verilmez.
- **Değişecek:** `ApiServlet.java`, `ServiceApp.java`; ayrıca API response üreten testler. Endpoint rotası değişmez.
- **Eski → yeni:** Controller `Map<String,Object>` yerine Gson'ı belirli request DTO'suna parse eder; Service domain tipleri verir; mapper var olan düz response alanlarına çevirir. Error response için de mevcut yalnız `message` alanı korunur.
- **Risk:** JSON key casing, `null` alanların atlanması/gösterilmesi, Gson numeric dönüşümü, session `User` ile login JSON'ının farklı alanları, final maliyet/ID türü.
- **Test:** Her endpoint için önceki JSON'un alan adı/türü/null/status code eşitliği; geçerli/eksik/bozuk JSON; parolanın response'ta kesinlikle bulunmaması; React'in demo akışında deserialize edip render etmesi.

### Aşama 5 — Eski Map yolunu kaldırma ve tam regresyon

- **Değişecek:** Kalan `ServiceRepository` referansları, gereksiz Map dönüştürücüleri; güncellenmiş test/dokümanlar.
- **Eski → yeni:** Domain/DAO/Service iş verileri Map kullanmaz. Map kullanımı JSON error veya serbest JSON alanı için bile kalmışsa gerekçesi kontrol edilir; anlamsız soyutlama eklenmez.
- **Risk:** Eski sınıfın yanlışlıkla bazı query'de kalması; ekranın talep beklediği alanlarının kaybolması; demo veriyle Türkçe değerler.
- **Test:** Maven WAR Java 17 build; kullanıcı ve teknisyen uçtan uca; rol/sahiplik 401/403; cihaz/talep CRUD kapsamı; tüm durum geçişleri ve maliyetler; API JSON contract; frontend tasarım ve davranış smoke testi; demo verisi sayımları/değerleri; yerel parola/yedek dosyalarının Git dışı kalması.

## JSON sözleşmesi için kontrol listesi

Typed DTO'ya geçerken mevcut `ServiceRepository.requestMap` alanlarıyla (`dao/ServiceRepository.java:50-52`) karşılaştırılacak:

- Giriş: `id`, `name`, `email`, `role`; `passwordHash` ve `active` dışarı çıkmaz. Session `/auth/me`: `id`, `role`, `name`.
- Cihaz: `id`, `deviceType`, `brand`, `model`, `serialNumber`, `createdAt`.
- Servis talebi: `id`, `deviceId`, `technicianId`, `issueDescription`, `status`, `diagnosis`, `repairNotes`, `estimatedCost`, `finalCost`, `createdAt`, `updatedAt`, `deviceType`, `brand`, `model`, `serialNumber`, `customerName`.
- Cihaz/talep oluşturma başarı gövdesi: `id`, `message`; başarısızlık gövdesi `message`.
- HTTP rotaları/metotları ve 201/400/401/403/404/500 davranışı aynı kalır.

Contract testleri Map ile DTO sonuçlarını anahtar, değer türü ve null davranışı düzeyinde karşılaştırmalı. Mapper nested `Customer`, `Device`, `Technician` grafiğini doğrudan JSON'a serialize etmez; böylece dış API düz ve döngüsüz kalır.

## Onaydan sonraki branch ve güvenli çalışma kuralı

1. Önce `feature/frontend-redesign` clean ve güncel olduğu doğrulanır; var olan frontend değişiklikleri korunur.
2. Refactoring izni verildikten sonra yalnızca bu branch'in güncel commit'inden `refactor/oop-architecture` oluşturulur ve tüm Java/test değişiklikleri orada yapılır.
3. Her aşama için diff, test sonucu ve risk notu gözden geçirilir. Aşamalar küçük commit'lere ayrılır; bu plan dosyası veya demo yedeği yanlışlıkla stage edilmez.
4. Bu plan tek başına refactoring izni değildir. Kod, branch, DB veya API üzerinde uygulama yapılması için sonraki açık talimat beklenir. Merge `main`'e ayrıca kullanıcı onayı olmadan yapılmaz.

