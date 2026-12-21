<p align="center">
  <img src="frontend/public/images/logo-mark.png" width="92" alt="BARBEL logosu">
</p>
<h1 align="center">BARBEL Teknik Servis Yönetim Sistemi</h1>
<p align="center">
  Nesne Yönelimli Programlama dersi · İki kişilik öğrenci ekibi · Java 17
</p>
<p align="center">
  <a href="#ekip">Ekip</a> ·
  <a href="#kurulum">Kurulum</a> ·
  <a href="#java-ve-nesne-yönelimli-tasarım">Java ve OOP</a> ·
  <a href="docs/diagrams/BARBEL_UML_Diyagramlari.pdf">13 diyagram · PDF</a> ·
  <a href="https://github.com/OUR-PROJECT-BARBEL/teknik-servis-mvp/tree/v4.1-barbel-final">v4.1 Final</a>
</p>

BARBEL, bir cihazın servise kabulünden onarım sonucuna kadar geçen süreci tek bir talep numarasıyla izler. Müşteri arızayı bildirir, teknisyen teşhis ve işlemleri kaydeder, yönetici iş yükünü takip eder. Her durum değişikliği servis geçmişine yazılır.

![Teknisyen rolünde BARBEL Robot ve 3D servis istasyonları](docs/screenshots/workshop.png)

## Ekip

BARBEL, iki kişilik öğrenci ekibinin ortak projesidir.

| Geliştirici | GitHub |
|---|---|
| Hamza AKBEL | [@Hamzak-bel](https://github.com/Hamzak-bel) |
| Mehmet Talha BARAZAMA | [@talhabrzm](https://github.com/talhabrzm) |

## Üç rol, bir servis talebi

| Rol | Yapabildiği işlemler |
| --- | --- |
| **Müşteri** | Cihaz kaydeder, talep açar, kendi servis geçmişini ve teşhislerini inceler. Tamamlanan iş için demo ödeme yapıp makbuzu görüntüler. |
| **Teknisyen** | Kendisine atanan işleri görür, bileşen teşhisi ekler, durumu ve onarım ücretini günceller. |
| **Yönetici** | Hesapları yönetir, teknisyen oluşturur, işleri devreder ve sistem istatistikleriyle işlem geçmişini inceler. |

| Müşteri ana sayfası | Teknisyen iş kuyruğu |
| --- | --- |
| [![Müşterinin dört ana sayfa kartı](docs/screenshots/home.png)](docs/screenshots/home.png) | [![Teknisyenin açık işleri ve durum dağılımı](docs/screenshots/queue.png)](docs/screenshots/queue.png) |

### Hardware Lab V2 ve BARBEL Robot

Hardware Lab V2, dizüstü bilgisayarın 3D modelini parçalara ayırarak incelemeyi sağlar. Teknisyen aynı talebe birden fazla bileşen teşhisi kaydedebilir. Müşteri kayıtları salt okunur görür. 3D desteklenmediğinde 2D liste kullanılabilir.

| Hardware Lab V2 | Yönetici istatistikleri |
| --- | --- |
| [![Donanım laboratuvarında dizüstü bilgisayar bileşenleri](docs/screenshots/lab.png)](docs/screenshots/lab.png) | [![Yönetici panelinde durum dağılımı ve iş yükü](docs/screenshots/admin.png)](docs/screenshots/admin.png) |

Ekran görüntüleri örnek verilerle çalışan uygulamadan alınmıştır. Demo ödeme gerçek para transferi yapmaz.

Atölyede BARBEL Robot ziyaretçi, müşteri, teknisyen ve yönetici için farklı görünümler alır. **WASD** veya **yön tuşları** ile hareket edilir, **Enter** ile istasyon açılır, **Esc** ile kapatılır. Yönetim istasyonu yalnızca yöneticiye açıktır.

## Java ve nesne yönelimli tasarım

React arayüzü HTTP üzerinden JSON gönderir. Tomcat üzerindeki Jakarta Servlet katmanı isteği karşılar. Servisler iş kurallarını uygular, DAO sınıfları JDBC üzerinden MySQL'e erişir.

| Kavram | Kaynak kodda karşılığı |
| --- | --- |
| Soyutlama ve kalıtım | [User](backend/src/main/java/com/ekip/servis/model/User.java) ortak kimlik alanlarını tanımlar. Customer, Technician ve Admin bu sınıftan türetilir. |
| Çok biçimlilik | [Technician](backend/src/main/java/com/ekip/servis/model/Technician.java) ve diğer alt sınıflar `getRole()` metodunu kendi rollerine göre uygular. |
| Kapsülleme | [ServiceRequest.updateWork](backend/src/main/java/com/ekip/servis/model/ServiceRequest.java) durum ve tutarları değiştirmeden önce doğrular. Geçiş kuralları [RequestStatus](backend/src/main/java/com/ekip/servis/model/RequestStatus.java) içindedir. |
| Arayüz ve bağımlılıkların kurucudan verilmesi | [ServiceApp](backend/src/main/java/com/ekip/servis/service/ServiceApp.java), [ServiceRequestDao](backend/src/main/java/com/ekip/servis/dao/ServiceRequestDao.java) arayüzünü kullanır. [ApplicationServices](backend/src/main/java/com/ekip/servis/util/ApplicationServices.java) JDBC uygulamasını kurucuya verir. |

[![UML sınıf diyagramı — User hiyerarşisi ve servis talebi ilişkileri](docs/diagrams/uml.svg)](docs/diagrams/uml.png)

**Sınıflar ve veri** · [Servis ve DTO](docs/diagrams/backend.svg) · [DAO ve JDBC](docs/diagrams/dao.svg) · [ER](docs/diagrams/er.svg) · [Sistem mimarisi](docs/diagrams/system.svg)

**İş akışları** · [Kullanım senaryoları](docs/diagrams/use.svg) · [Giriş](docs/diagrams/login.svg) · [Talep açma](docs/diagrams/request.svg) · [İş güncelleme](docs/diagrams/work.svg) · [Aktivite](docs/diagrams/activity.svg) · [Durum](docs/diagrams/status.svg) · [Ödeme](docs/diagrams/payment.svg)

## Proje yapısı

| Dizin | İçerik |
| --- | --- |
| [backend](backend/) | Java 17, Jakarta Servlet, Gson, JDBC, Maven WAR ve JUnit testleri |
| [frontend](frontend/) | React, Vite, JSX, CSS, Three.js ve React Three Fiber |
| [database](database/) | MySQL şeması, 001–006 migration dosyaları ve örnek veriler |
| [docs](docs/) | Kurulum, API, kullanım kılavuzu, yetki matrisi ve diyagramlar |

## v4.1 · Hizmet değerlendirmesi

Müşteri **Servis taleplerim → Detaylar → Hizmeti Değerlendir** yoluyla tamamlanan hizmete 1–5 yıldız verir. Yorum isteğe bağlıdır. Aynı yerde eski puanı ve yorumu düzenleyebilir. Teknisyen **Müşteri Değerlendirmeleri** ekranında yalnızca kendi işlerini okur. Yönetici **Müşteri Memnuniyeti** ekranında tarihi, puanı ve teknisyeni seçebilir. Katılım kartı her zaman tüm tamamlanan servisleri gösterir.

**Şifremi Unuttum?** penceresi BARBEL desteğini açar. Şifre sıfırlama, e-posta ve token işlemi yoktur.

Mevcut v4.0 kurulumuna önce [006 migration](database/migrations/006-reviews.sql) dosyasını uygulayın. [Demo puanları](database/demo-reviews.sql) isteğe bağlıdır. [API ve doğrulama](docs/API.md) · [Değerlendirme sırası](docs/diagrams/review.svg)

### Yeni dosyalar ve OOP · kısa rapor

| Yol | Görevi |
| --- | --- |
| `backend/src/main/java/com/ekip/servis/model/Review.java` | Değiştirilemeyen bir Java record sınıfıdır. Puanı, yorumu ve talep üzerinden okunan cihaz ile teknisyen bilgilerini taşır. Aynı nesne JSON yanıtı için de kullanılır. |
| `dao/ReviewDao.java` | Veriye erişim arayüzüdür. `request` sahiplik ve durumu, `report` sonuç listesini ve tamamlanan iş sayısını verir. `save` kayıt ekler veya günceller. |
| `dao/jdbc/JdbcReviewDao.java` | Arayüzü MySQL için uygular. Parametreli SQL kullanır. Aynı talebe iki eşzamanlı kayıt gelirse benzersiz anahtar ikinciyi engeller. |
| `service/ReviewService.java` | Kurucu metot bir ReviewDao alır. Özel `check` metodu yetki ve durum denetimini kapsüller. `read`, `save` ve `report` bu kuralları uygular. |
| `frontend/src/components/Reviews.jsx` ve `styles/reviews.css` | Yıldız seçimi, yorum formu, erişilebilir kartlar, filtreler ve dağılım grafiğini oluşturur. |
| `database/migrations/006-reviews.sql` ve `database/demo-reviews.sql` | İlki tabloyu kurar. İkincisi tanımlı üç demo talebine örnek yorum ekler. |
| `ReviewServiceTest.java`, `frontend/scripts/ui-reviews.mjs`, `backend/scripts/review-check.mjs` | Sırasıyla iş kurallarını, tarayıcı akışını ve HTTP yetkilerini sınar. |

Java yolları ilk satırdaki paket altında devam eder. Mevcut **ApplicationServices** kurucuda JDBC uygulamasını verir. Testte aynı arayüzü uygulayan bellek sınıfı kullanılır. Böylece çok biçimlilik sayesinde servis kodunu değiştirmeden veri kaynağı değişir. **ApiServlet** oturumdan rolü ve kullanıcıyı okur. **Report** içindeki `List<Review>` birden fazla sonucu taşır.

## Kurulum

### Hızlı kurulum (Windows)

Projeyi yeni bir bilgisayara indirdikten sonra proje klasöründe iki dosya yeterlidir:

1. **`kurulum.bat`** · Bir kez çift tıklayın. Eksikse Java 17, Node.js, Git ve MySQL 8.4'ü winget ile kurar. Maven ve Tomcat'i `.tools` klasörüne indirir. MySQL root şifresini sorar, `servis_db` tablolarını oluşturur, `backend/database.local.properties` dosyasını yazar ve frontend bağımlılıklarını kurar. MySQL ilk kez kuruluyorsa açılan pencerede bir root şifresi belirleyin.
2. **`baslat.bat`** · Projeyi her çalıştırmak istediğinizde çift tıklayın. Uygulama: [localhost:5173](http://localhost:5173). Kapatmak için `durdur.bat`.

Betik tekrar çalıştırılabilir; kurulu olan adımları atlar ve var olan tablolara veya ayar dosyasına dokunmaz.

### Elle kurulum

JDK 17 veya üstü, Maven 3.9+, MySQL 8.x, Tomcat 10.1 ve Node.js 22.12+ gerekir. Aşağıdaki adımlar Windows için özetlenmiştir.

1. [Kurulum rehberindeki](docs/INSTALL_GUIDE.md) sırayla yeni veritabanı için `database/schema.sql` çalıştırın. Mevcut kurulumda önce yedek alıp yalnız eksik migration dosyalarını uygulayın.
2. `backend/database.local.properties.example` dosyasını aynı klasöre `database.local.properties` adıyla kopyalayın. Bağlantıyı, `SERVIS_DB_CONFIG` yolunu ve yerel demo için üç parola değişkenini rehbere göre ayarlayın. Paylaşılan ortamda `demo.seed=false` kullanın.
3. Proje kökünde `mvn -f backend/pom.xml package` çalıştırın. Oluşan `backend/target/servis.war` dosyasını Tomcat'in `webapps` dizinine kopyalayın ve Tomcat'i başlatın.
4. [API sağlık kontrolünü](http://localhost:8080/servis/api/health) açın. Demo hesapları oluşturulduysa isteğe bağlı `database/demo-data.sql` ile örnek cihaz ve talepleri yükleyin.
5. Proje kökünde `npm --prefix frontend ci` ve ardından `npm --prefix frontend run dev` çalıştırın. [Yerel uygulamayı açın](http://localhost:5173).

Normal üyelik müşteri hesabı oluşturur. Yönetici ve teknisyen hesapları için [yerel hesap komutlarına](docs/INSTALL_GUIDE.md#4-yönetici-hesabı-açma) bakın.

## Teknik belgeler ve sürüm

[Kullanıcı ve yönetici kılavuzu](docs/USER_GUIDE.md) · [API başvurusu](docs/API.md) · [Yetki matrisi](docs/SECURITY_REVIEW.md) · [Testler](docs/INSTALL_GUIDE.md#6-testler)

[**v4.1-barbel-final**](https://github.com/OUR-PROJECT-BARBEL/teknik-servis-mvp/tree/v4.1-barbel-final) · Şifre desteği ve müşteri memnuniyeti. 46 Maven testi (16 MySQL entegrasyonu dahil), API kontrolleri, değerlendirme akışı ve frontend production derlemesi geçti.

Önceki sürüm · [**v4.0-barbel-final**](https://github.com/OUR-PROJECT-BARBEL/teknik-servis-mvp/releases/tag/v4.0-barbel-final) · [Uygulama commit’i](https://github.com/OUR-PROJECT-BARBEL/teknik-servis-mvp/commit/25db949e35efcfee3f88cf19ec760acb155b85a1) · 42 Maven testi (16 MySQL entegrasyonu dahil) ve 34 adımlı uçtan uca teslim senaryosu geçti.
