# Servis Masası • 3D giriş öncesi güvenli sürüm

13 Aralık 2026 · Geliştirme dalı `feature/final-development-sprint`

| Referans | Değer |
|---|---|
| Test edilen uygulama | `28cc465a2d58b1805d00c50be2bd97f2465fbca2` |
| Yedek dal | `backup/pre-immersive-login` |
| Açıklamalı etiket | `v2.0-pre-immersive-login` |
| Sonraki çalışma dalı | `feature/immersive-login` |

Yedek dal ve etiket uygulama commit’inde sabit kalır. Bu belge geliştirme dalında ayrı bir commit’tir. Yeni çalışma dalı belgeyi de içerir. Henüz 3D geliştirme yapılmadı.

## Çalışan özellikler

- Müşteri ve teknisyen oturumları, rol ve sahiplik kontrolleri, cihaz kaydı, servis talebi ve teknisyen kuyruğu.
- Arama, filtreler, istatistikler, işlem geçmişi, maliyetler, demo ödeme ve A4 makbuz.
- Premium UI V2, iki tema, dengelenmiş işlem butonları, JPEG teknisyen görseli, HUD ve fare hareketi. Görselin üst kenarı metinden ayrıldı.
- Çevrimdışı teknik site, diyagramlar ve sunum rehberleri.

## Checkpoint doğrulaması

- `npm --prefix frontend run build` başarılı.
- `mvn -o -f backend/pom.xml '-Dservis.db.integration=true' test` başarılı. Beş model ve bir JDBC okuma testi geçti. Test kaydı oluşturup silen iki SprintIntegrationTest bu kontrolde atlandı.
- `node backend/scripts/api-regression.mjs` yerel demo ortamında geçti. Sağlık, oturum, JSON, roller, çıkış ve 10 demo cihaz ile 12 demo talebin dağılımı doğrulandı.
- Edge’de iki tema, butonlar, imleç hareketi ve başlangıca dönüş, azaltılmış hareket, dokunmatik mod ve müşteri girişi denendi. Konsol hatası görülmedi.

## Yerel MySQL yedeği

`database/backups/servis_db-pre-immersive-20261213-224441.sql` yalnızca yerel bilgisayarda bulunur. 13.175 bayt. Beş tablo tanımı ve tamamlanma kaydı doğrulandı. Geri yükleme yapılmadı.

SHA-256 `28217194CC733D543E2FD44E954DED58E52EF9E0F26FE49BA7D9F142C3B58138`

## Güvenli geri dönüş

Önce çalışma durumunu kontrol edin. Kaydedilmemiş iş varsa ayrı bir commit ile koruyun. Aşağıdaki komutlar etiketi doğrular ve eski sürümden yeni bir kurtarma dalı açar.

```powershell
git status -sb
git fetch origin --tags
git rev-parse 'v2.0-pre-immersive-login^{commit}'
git rev-parse origin/backup/pre-immersive-login
git switch -c recovery/pre-immersive-login v2.0-pre-immersive-login
```

İki hash de yukarıdaki uygulama kimliğiyle eşleşmelidir. Yeni çalışmaya dönmek için `git switch feature/immersive-login` kullanın. Git veritabanını değiştirmez.

Yedeği doğrulamak için proje kökünde aşağıdaki komutu çalıştırın.

```powershell
Get-FileHash database/backups/servis_db-pre-immersive-20261213-224441.sql -Algorithm SHA256
```

Veri kurtarma gerekirse yalnız yeni ve boş bir veritabanında deneyin. Aşağıdaki MySQL istemcisi komutlarında CREATE başarısız olursa durun. Çalışan servis_db üzerine yüklemeyin.

```sql
CREATE DATABASE servis_recovery_20261213 CHARACTER SET utf8mb4;
USE servis_recovery_20261213;
SOURCE database/backups/servis_db-pre-immersive-20261213-224441.sql
SHOW TABLES;
```
