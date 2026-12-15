# BARBEL ve MySQL

Yeni kurulum için [Windows rehberini](../docs/INSTALL_GUIDE.md) izleyin. `schema.sql` sekiz tabloyu kurar. Tomcat eksik demo hesaplarını oluşturduktan sonra `demo-data.sql` ile 14 cihaz, 16 talep ve 41 teşhis eklenir. İki dosya da `servis_db` seçer.

Mevcut kurulumda önce tam yedek alın. Eksik migration dosyalarını sırasıyla uygulayın. 004 hesap alanlarını, 005 ADMIN rolünü ve yönetim geçmişini ekler. Yerel ayarları ve özel yedekleri paylaşmayın.
## v4.1 · Değerlendirmeler

Yedekten sonra UTF-8 bağlantıyla hedef veritabanını seçin. Mevcut v4.0 sisteminde proje kökünden MySQL istemcisinde çalıştırın.

```sql
USE servis_db;
SOURCE database/migrations/006-reviews.sql
-- İsteğe bağlı, demo-data.sql sonrasında
SOURCE database/demo-reviews.sql
```

`service_requests.id` ile `service_reviews.service_request_id` arasında 1 → 0..1 ilişkisi vardır. FK talebin varlığını, UNIQUE tek kayıt kuralını, CHECK puanın 1–5 olmasını sağlar. Müşteri cihazın owner_user_id alanından, teknisyen talebin technician_id alanından bulunur. created_at ilk değerlendirme, updated_at son değişiklik zamanıdır. Örnekler is_demo ile işaretlenir. Kullanıcı örneği düzenlediğinde bu işaret kalkar. Demo betiği sadece birebir eşleşen, değerlendirilmemiş örnekleri ekler.