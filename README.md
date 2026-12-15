# BARBEL • Teknik Servis Yönetim Sistemi

BARBEL, bir cihazın servise kabulünden teşhis, onarım ve demo ödemeye kadar yapılan işlemleri aynı talep üzerinden takip eder. Cihazlar, iş atamaları, durum geçmişi ve makbuzlar MySQL'de tutulur.

| Rol | Yetki kapsamı |
|---|---|
| Müşteri (USER) | Kendi cihazları ve talepleri, teşhis görüntüleme, demo ödeme ve makbuz |
| Teknisyen (TECHNICIAN) | Atanmış işler, Hardware Lab üzerinde bileşen teşhisi, durum ve ücret güncelleme |
| Yönetici (ADMIN) | Hesaplar, teknisyen yükü, iş devri, cihaz ve ödeme listeleri, istatistik ve işlem geçmişi |

Girişten sonra sol üstteki BARBEL düğmesi rolün ana sayfasına döner. Giriş ekranındaki logo büyütülür. 3D atölye ve rol robotları isteğe bağlıdır. Atölyede WASD veya yön tuşlarıyla hareket edilir, Enter ile istasyon açılır ve Esc ile çıkılır. Demo ödemede gerçek para transferi yoktur.

## Windows üzerinde ilk çalıştırma

1. JDK 17 veya üstü, Maven 3.9+, MySQL Server ve istemcisi 8.x, Tomcat 10.1 ve Node.js 22.12+ kurun. JAVA_HOME ve CATALINA_HOME ilgili kurulum klasörlerini göstermeli. [Kurulum rehberini](docs/INSTALL_GUIDE.md) izleyin.
2. MySQL hizmetini başlatıp proje kökünden `cmd /c "mysql -u root -p < database/schema.sql"` çalıştırın. Yeni şema 001–005 değişikliklerini içerir. Mevcut kurulumda önce tam yedek alın, yalnız eksik migration dosyalarını sırayla uygulayın.
3. `backend/database.local.properties.example` dosyasını yanına `database.local.properties` adıyla kopyalayın. Yerel MySQL bağlantısını ayarlayın. SERVIS_DB_CONFIG değişkenine dosyanın mutlak yolunu verin.
4. Yerel demo için kurulum rehberindeki üç parola değişkenini Tomcat başlamadan ayarlayın. `barbel_musteri`, `barbel_teknisyen` ve `barbel_yonetici` örnek hesaplardır. Paylaşılan ortamda `demo.seed=false` kullanın. Bu seçenek mevcut hesapları silmez.
5. `mvn -f backend/pom.xml package` ile üretilen `backend/target/servis.war` dosyasını Tomcat webapps klasörüne kopyalayın ve bin/startup.bat çalıştırın. [Sağlık kontrolünü](http://localhost:8080/servis/api/health) açın. Demo hesapları hazırsa isteğe bağlı `cmd /c "mysql -u root -p servis_db < database/demo-data.sql"` komutu 14 cihaz, 16 talep ve 41 bileşen teşhisi yükler.
6. `npm --prefix frontend ci` ardından `npm --prefix frontend run dev` çalıştırın. [BARBEL'i açın](http://localhost:5173). Arayüz ayrı çalışır. Üretim çıktısı için `npm --prefix frontend run build` kullanın.
7. Müşteri uygulamada üye olabilir. Yönetici için `powershell -File backend/scripts/create-admin.ps1`, teknisyen için `powershell -File backend/scripts/create-technician.ps1` çalıştırın. Yönetici paneli de teknisyen oluşturabilir.

## Kaynak ve mimari

- **backend/** — Maven WAR. `com.ekip.servis` altında controller ve filter HTTP isteklerini ve oturumları yönetir. service iş kurallarını, model alan nesnelerini, dao sözleşmeleri ve dao.jdbc SQL işlemlerini içerir. util bağlantıyı ve servis kurulumunu, cli yerel hesap komutlarını sağlar.
- **frontend/** — React, JSX, CSS, Vite. Three.js ve React Three Fiber sahneleri `src/hardware` ve `src/immersive` altındadır. Vite /api isteklerini Tomcat /servis/api adresine iletir.
- **database/** — Şema, örnek kayıtlar ve sıralı migration dosyaları.
- **docs/** — [Kullanıcı ve yönetici kılavuzu](docs/USER_GUIDE.md) · [API](docs/API.md) · [Yetki matrisi](docs/SECURITY_REVIEW.md) · [Mimari](docs/diagrams/system.svg)

Jakarta Servlet ve Gson JSON sınırını oluşturur. User alt sınıfları Customer, Technician ve Admin rolü belirler. ApplicationServices DAO uygulamalarını servislerin kurucularına verir. JDBC işlemleri MySQL InnoDB üzerinde çalışır. Talep ve ilk geçmiş olayı birlikte kaydedilir.

## Diyagramlar

[Tüm diyagramlar · PDF](docs/diagrams/BARBEL_UML_Diyagramlari.pdf) · [Alan modeli](docs/diagrams/uml.svg) · [Servisler ve DTO](docs/diagrams/backend.svg) · [DAO](docs/diagrams/dao.svg) · [ER](docs/diagrams/er.svg) · [Kullanım senaryoları](docs/diagrams/use.svg) · [Giriş](docs/diagrams/login.svg) · [Talep](docs/diagrams/request.svg) · [İş güncelleme](docs/diagrams/work.svg) · [Aktivite](docs/diagrams/activity.svg) · [Durum](docs/diagrams/status.svg) · [Ödeme](docs/diagrams/payment.svg)

SVG ve PNG çıktıları aynı klasördedir. DOT kaynakları Graphviz ile düzenlenebilir. Sıra ve durum diyagramları için `node docs/diagrams/render.mjs` çalıştırılır.

## Test

Varsayılan Maven testleri veritabanı gerektirmez. MySQL entegrasyonu için ayrı, temiz demo şeması kullanın. [Test sırası ve ortam değişkenleri](docs/INSTALL_GUIDE.md#6-testler) yazma içeren senaryoları açıklar. Canlı veride çalıştırmayın.