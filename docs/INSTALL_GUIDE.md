# BARBEL — Kurulum rehberi

Bu rehber projeyi yeni bir Windows bilgisayarda sıfırdan çalıştırmayı ve mevcut bir kurulumu final sürüme yükseltmeyi anlatır. Komutlar proje kökünden (README.md'nin bulunduğu klasör) çalıştırılır.

## 1. Gerekenler

| Araç | Sürüm | Not |
|---|---|---|
| JDK | 17 veya üstü | `java -version` |
| Maven | 3.9+ | Proje içinde `.tools/apache-maven-*` da kullanılabilir |
| MySQL Server | 8.x (8.4 ile test edildi) | `mysql` istemcisi PATH'te olmalı |
| Apache Tomcat | 10.1 (Jakarta Servlet 6) | `CATALINA_HOME` bu klasörü göstermeli |
| Node.js | Vite 8 uyumlu (20.19+ / 22.12+) | `npm` ile gelir |

Spring veya başka bir backend çatısı yoktur; backend saf Jakarta Servlet + JDBC'dir.

## 2. Yeni (temiz) kurulum

Sıra önemlidir: **şema → backend'i bir kez başlat (demo hesaplar oluşur) → demo verisi**.

```powershell
# 1) Veritabanı ve 8 tablo (servis_db adını kullanır)
cmd /c "mysql -u root -p < database/schema.sql"

# 2) Yerel bağlantı ayarı (Git'e girmez)
Copy-Item backend/database.local.properties.example backend/database.local.properties
notepad backend/database.local.properties        # db.password satırını doldurun
$env:SERVIS_DB_CONFIG = (Resolve-Path backend/database.local.properties).Path

# 3) İlk yerel demo kurulumu için üç ayrı, güçlü parola girin.
# PowerShell bu değerleri komut geçmişine yazmaz. Aynı pencereden Tomcat'i başlatın.
foreach ($key in 'DEMO_USER_PASSWORD','DEMO_TECH_PASSWORD','DEMO_ADMIN_PASSWORD') {
    $secret = Read-Host $key -AsSecureString
    Set-Item "Env:$key" ([System.Net.NetworkCredential]::new('', $secret).Password)
}

# Backend
mvn -f backend/pom.xml package
Copy-Item backend/target/servis.war "$env:CATALINA_HOME/webapps/"
& "$env:CATALINA_HOME/bin/startup.bat"

# 4) Demo cihaz ve talepleri (backend demo hesaplarını oluşturduktan sonra)
cmd /c "mysql -u root -p servis_db < database/demo-data.sql"

# 5) Arayüz
npm --prefix frontend ci
npm --prefix frontend run dev                     # http://localhost:5173
```

Notlar:

- `schema.sql` ve `demo-data.sql` dosyaları `USE servis_db` içerir. Farklı adlı bir veritabanı (ör. test veritabanı) kurmak için dosyanın bir kopyasında `servis_db` adını değiştirin; asıl dosyayı başka bir veritabanına karşı çalıştırmayın.
- `schema.sql` yalnız `CREATE TABLE IF NOT EXISTS` kullanır; var olan tabloyu değiştirmez veya silmez.
- Demo hesaplar (`barbel_musteri`, `barbel_teknisyen`, `barbel_yonetici`) yalnız `demo.seed=true` ayarında ya da `db.url` localhost'u gösterdiğinde oluşur. Paylaşılan veya herkese açık bir kurulumda `demo.seed=false` yazın. Demo şifreleri bu belgede değil, yalnız ders ortamında sözlü/yerel notla paylaşılır; kaynak koddaki örnek ayar dosyası gerçek şifre içermez.
- Parolalar yalnız eksik demo hesapları oluşturulurken okunur. Eksik bir değer kurulum günlüğüne değişken adıyla yazılır. Üç değeri sağlayıp Tomcat'i yeniden başlatın. Mevcut hesapların parolaları değişmez. Testler bittikten sonra bu PowerShell penceresini kapatın.
- Sağlık kontrolü: `http://localhost:8080/servis/api/health`. Demo SQL öncesinde üç hesapla da giriş yapılabildiğini kontrol edin.

### Yerel demo bilgileri

`demo.seed=false` localhost dahil her yerde yeni demo hesaplarını engeller. Değer tanımlı değilse yerel veritabanı için otomatik kurulum denenir. Şifreler var olan hesapları değiştirmez. Yeni demo hesaplarında güçlü ve birbirinden farklı parolalar seçin.

Yalnız kişisel geliştirme bilgisayarında, istenirse `frontend/.env.development.local` dosyasında BARBEL_DEMO_USER, BARBEL_DEMO_TECHNICIAN ve BARBEL_DEMO_ADMIN değerlerini ilgili demo parolalarına ayarlayın. Vite yeniden başladığında aynı kaynaktan yerel erişimde “Demo hesap bilgileri” bölümünde gösterilir. Bu dosyaya gerçek kullanıcı veya MySQL parolası yazmayın. Yerel bilgisayardaki herkes demo parolalarını okuyabilir. Paylaşılan sistemde dosyayı oluşturmayın. Bu değişkenler Tomcat ayarlarından bağımsızdır.

## 3. Mevcut kurulumu final sürüme yükseltme

MySQL'de DDL (ALTER TABLE, CREATE TABLE) işlemleri **transaction ile geri alınamaz**. Bu yüzden önce yedek alın ve yedeği doğrulayın.

```powershell
New-Item -ItemType Directory -Force database/backups
mysqldump -u root -p --single-transaction --routines --events --triggers --result-file=database/backups/servis_db-before-005.sql servis_db
Get-FileHash database/backups/servis_db-before-005.sql -Algorithm SHA256
```

İsteğe bağlı ama önerilir: yedeği boş bir test veritabanına geri yükleyip tablo sayılarını karşılaştırın.

Ardından eksik migration dosyalarını sırayla uygulayın (MySQL istemcisinde, proje kökünden):

```sql
USE servis_db;
SOURCE database/migrations/001-history.sql
SOURCE database/migrations/002-payments.sql
SOURCE database/migrations/003-component-diagnoses.sql
SOURCE database/migrations/004-accounts.sql
SOURCE database/migrations/005-admin.sql
SOURCE database/migrations/006-reviews.sql
```

- 006, mevcut v4.0 kurulumunda yalnızca yeni service_reviews tablosunu ekler. Demo verileri yüklendikten sonra isteğe bağlı olarak MySQL içinde `USE servis_db;` ve `SOURCE database/demo-reviews.sql` çalıştırın.
- 005, `users.role` enum'una `ADMIN` ekler ve `admin_audit_log` tablosunu oluşturur. Kayıt silmez, tekrar çalıştırılabilir; 004 uygulanmadan çalışmaz.
- Sonra yeni WAR'ı dağıtıp Tomcat'i yeniden başlatın.

## 4. Yönetici hesabı açma

Yönetici hesabı herkese açık üyelikle açılamaz. Proje bilgisayarında:

```powershell
powershell -ExecutionPolicy Bypass -File backend\scripts\create-admin.ps1
```

Program ad, kullanıcı adı, e-posta ve şifreyi sorar; şifre ekranda görünmez ve komut geçmişine yazılmaz. Teknisyen için `create-technician.ps1` aynı şekilde çalışır (yönetici panelinden de teknisyen açılabilir).

## 5. Geri yükleme

Uygulamayı durdurun, sonra:

```powershell
cmd /c "mysql -u root -p servis_db < database/backups/servis_db-before-005.sql"
```

Geri dönüşte uygulama sürümünü yedekle eşleşen şemayla birlikte doğrulayın.

## 6. Testler

Testleri **canlı veritabanında değil**, test veritabanında çalıştırın (bazı betikler kayıt oluşturur; hesap silme olmadığı için bu kayıtlar kalır).

İkinci bölümdeki kurulumu **ayrı bir test şemasında** yapın. SERVIS_DB_CONFIG ile hem Maven hem Tomcat aynı test şemasına bağlanmalı. Önce Maven testlerini yalnız demo teknisyeninin bulunduğu veride çalıştırın. Yazma testleri yeni teknisyenler ekleyerek otomatik atamayı değiştirir. Tekrar için yeni bir test şeması kullanın. Tarayıcı betikleri Node 22.12+ ve Edge veya Chrome gerektirir.

```powershell
mvn -f backend/pom.xml '-Dservis.db.integration=true' '-Dservis.sprint.integration=true' test
node backend/scripts/api-regression.mjs
node backend/scripts/account-e2e.mjs
node backend/scripts/admin-api-check.mjs                 # salt okunur kontroller
$env:ADMIN_CHECK_WRITES='test-database'; node backend/scripts/admin-api-check.mjs   # + yazma senaryoları
node frontend/scripts/ui-regression-check.mjs
node frontend/scripts/ui-account-check.mjs
node frontend/scripts/ui-admin-check.mjs
node frontend/scripts/ui-e2e-final.mjs
npm --prefix frontend run build
```

`backend/scripts/account-e2e-cleanup.sql` yalnız belirli hesap testlerini temizler. Yönetici ve teslim testlerinin kayıtlarını kapsamaz.
