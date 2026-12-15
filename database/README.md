# BARBEL ve MySQL

Yeni kurulum için [Windows rehberini](../docs/INSTALL_GUIDE.md) izleyin. `schema.sql` yedi tabloyu kurar. Tomcat eksik demo hesaplarını oluşturduktan sonra `demo-data.sql` ile 14 cihaz, 16 talep ve 41 teşhis eklenir. İki dosya da `servis_db` seçer.

Mevcut kurulumda önce tam yedek alın. Eksik migration dosyalarını sırasıyla uygulayın. 004 hesap alanlarını, 005 ADMIN rolünü ve yönetim geçmişini ekler. Yerel ayarları ve özel yedekleri paylaşmayın.