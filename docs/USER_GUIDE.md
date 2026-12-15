# BARBEL — Kullanıcı ve yönetici rehberi

BARBEL'de üç rol vardır: **Müşteri** (USER), **Teknisyen** (TECHNICIAN) ve **Yönetici** (ADMIN). Herkes aynı giriş formunu kullanır; rol, girişten sonra sunucudaki hesaptan belirlenir. Giriş ekranındaki "Yönetici girişi" kısayolu yalnız formu temizler ve odaklar, ayrı bir yetki vermez.

Girişten sonra her rol kendi **ana sayfasını** görür. Sol üstteki BARBEL logosu ve üst yol (breadcrumb) her zaman ana sayfaya döner. Kaydedilmemiş bir değişiklik varsa önce onay penceresi açılır. Girişten önce logoya tıklamak logoyu büyütür.

## Müşteri

1. **Hesap oluştur** sekmesinden üye olun (ad, kullanıcı adı, e-posta, isteğe bağlı telefon, en az 12 karakterli şifre). Üyelikten sonra otomatik giriş yapılmaz; kullanıcı adınız giriş formuna hazır yazılır.
2. **Cihazlarım** → cihaz ekleyin (tür, marka, model, seri no).
3. **Servis taleplerim** → cihazı seçip arızayı yazın. Talep, en az açık işi olan aktif teknisyene otomatik atanır.
4. Talep detayında durum adımlarını, geçmişi ve teknisyenin bileşen tespitlerini görürsünüz.
5. Talep **Tamamlandı** olduğunda demo ödemeyi onaylayın; makbuz görüntülenir ve A4 yazdırılabilir. Gerçek para veya kart bilgisi kullanılmaz.
6. **Hesabım**: ad, kullanıcı adı, e-posta, telefon ve şifre değiştirilebilir. Kaydet düğmesi yalnız değişiklik olduğunda etkinleşir. Şifre değişince diğer cihazlardaki oturumlar kapanır. Hesap silme yoktur.

## Teknisyen

1. **İş kuyruğu** açık işleri, **Servis talepleri** tüm atanmış işleri gösterir.
2. Talep detayında durum (inceleniyor → onarımda → tamamlandı / onarılamadı), teşhis, onarım notu, tahmini ve nihai tutar girilir.
3. **Donanım Laboratuvarı**'nda bileşen tespitleri (RAM, depolama vb.) kaydedilir.
4. Teknisyen hesabı herkese açık üyelikle açılamaz: yönetici panelinden veya yerel komut satırından açılır.

## Yönetici

Yönetici ana sayfası özet sayılar ve bölüm kartları gösterir. Menüdeki bölümler:

| Bölüm | Ne yapılır |
|---|---|
| **İstatistikler** | Müşteri/teknisyen (aktif-pasif), cihaz, talep sayıları; durum dağılımı; teknisyen iş yükü; demo ödeme toplamı |
| **Müşteriler** | Ara (ad, kullanıcı adı, e-posta), aktif/pasif filtresi, detay (cihazlar, talepler), profil düzenle, pasif/aktif yap |
| **Teknisyenler** | Yeni teknisyen oluştur, düzenle, iş yükünü gör, pasif yap |
| **Servisler** | Tüm talepleri durum, teknisyen ve metinle (ör. `SR-0012`, marka, seri no) filtrele; detay, geçmiş, teşhis (salt okunur); talebi başka aktif teknisyene ata |
| **Cihazlar** | Tüm cihazlar ve sahipleri |
| **Ödemeler** | Demo ödemeler ve makbuzlar |
| **İşlem geçmişi** | Yöneticilerin yaptığı son 200 işlem (kim, ne, hangi kayıt, ne zaman) |

Kurallar:

- **Silme yoktur.** Hesaplar yalnız pasif yapılır; pasif hesap giriş yapamaz ve açık oturumları hemen kapanır. Yeniden aktif yapılınca kişi yeniden giriş yapmalıdır.
- **Açık işi olan teknisyen** ancak işleri başka bir aktif teknisyene devredilerek pasif yapılabilir; panel devredilecek teknisyeni sorar.
- **Yeniden atama** talebin durumunu değiştirmez; talep geçmişine "Yönetici ataması: A → B" notu düşer. Kapalı (tamamlanmış/onarılamamış) talep yeniden atanamaz.
- Rol değiştirilemez; yönetici hesapları panelden düzenlenemez ve yönetici kendini pasif yapamaz. Son aktif yönetici pasif yapılamaz.
- Yönetici şifreleri veya parola hash'lerini hiçbir ekranda göremez; işlem geçmişi de şifre/hash/oturum bilgisi içermez.
- Yönetici teşhis kaydetmez ve ödeme yapmaz; bunlar teknisyen ve müşteri işleridir.

### 3D atölye

Atölye görünümünde yönetici, **Yönetici Barbel** robot formuyla (antrasit gövde, altın detaylar, kalkan rozeti) görünür. **Yönetim masası** istasyonu yalnız yöneticiye açıktır; diğer roller "Bu alan yönetici yetkisi gerektirir" uyarısı görür. Atölye yalnız masaüstü genişliklerde açılır.

## Bildirimler ve destek robotu

Bildirimler (toast) ekranın sağ altında, destek robotunun üstünde yığılır; destek paneli açıkken panelin soluna, dar ekranda ekranın üstüne taşınır. Destek robotu role göre ipuçları verir; uydurma iletişim bilgisi göstermez.

## Şifre desteği ve hizmet değerlendirme

Giriş ekranında **Şifremi Unuttum?** bağlantısını seçin. **Destek ekibine ulaş** düğmesi BARBEL Robot iletişim panelini açar. Pencereyi Kapat veya Esc ile kapatabilirsiniz. Bu sürümde otomatik şifre sıfırlama yoktur.

- **Müşteri** olarak Servis taleplerim bölümünden tamamlanan bir talebin detaylarını açın. Hizmeti Değerlendir düğmesine basın. Yıldızları fareyle veya klavyenin yön tuşlarıyla seçin. İsterseniz yorum yazıp Kaydet düğmesine basın. Aynı ekrandan değerlendirmeyi düzenleyebilirsiniz.
- **Teknisyen** olarak Müşteri Değerlendirmeleri bölümünde kendi işlerinizin puanını, cihazı, talep numarasını, tarihi ve yorumları okuyabilirsiniz.
- **Yönetici** olarak Müşteri Memnuniyeti bölümünde gün, yıldız ve teknisyen filtrelerini birlikte kullanabilirsiniz. Katılım oranı tüm tamamlanan talepleri kapsar. DEMO etiketi örnek yorumları gösterir.