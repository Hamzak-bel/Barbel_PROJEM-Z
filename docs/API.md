# BARBEL — HTTP API

Taban yol: `http://localhost:8080/servis/api` (geliştirmede Vite `/api` yolunu buraya iletir). Gövdeler JSON'dur (UTF-8).

## Ortak kurallar

- Oturum çerezle (JSESSIONID, HttpOnly, SameSite=Lax) taşınır. Girişte eski oturum geçersiz kılınıp yenisi verilir.
- **GET dışındaki her istek** `X-BARBEL-Request: 1` başlığını taşımalıdır; yoksa 403 (CSRF koruması).
- Gövdeden yalnız belgelenmiş alanlar okunur. Bilinmeyen alan (ör. `role`, `id`, `active`, `password`) gönderilirse **400**.
- Kimlik ve rol her zaman oturumdan gelir; gövdedeki kullanıcı kimliğine güvenilmez.
- Hata yanıtı: `{"message": "...", "fields": {"alan": "mesaj"}}` (`fields` yalnız doğrulama hatalarında).

| Kod | Anlamı |
|---|---|
| 400 | Kural ihlali, bilinmeyen alan, geçersiz değer |
| 401 | Oturum yok, süresi dolmuş veya şifre/pasiflik nedeniyle kapatılmış |
| 403 | Rol yetmiyor, CSRF başlığı yok, tanınmayan rol |
| 404 | Kayıt yok ya da bu kullanıcıya görünmüyor (IDOR'a karşı 403 yerine 404) |
| 409 | Kullanılan kullanıcı adı/e-posta, mevcut durumla çelişen yönetici işlemi |
| 429 | Çok fazla hatalı giriş (Retry-After başlığı ile) |
| 500 | Beklenmeyen hata (ayrıntı istemciye verilmez) |

## Kimlik ve hesap

| Yöntem ve yol | Rol | Açıklama |
|---|---|---|
| GET `/health` | Herkes | Sağlık yanıtı |
| POST `/auth/register` | Herkes | `fullName, username, email, phone?, password, passwordConfirm` → 201. Yalnız USER oluşturur; otomatik giriş yok |
| POST `/auth/login` | Herkes | `identifier` (kullanıcı adı veya e-posta), `password` → `id, name, username, email, role`. Pasif hesap girilemez |
| POST `/auth/logout` | Oturum | Oturumu kapatır |
| GET `/auth/me` | Oturum | `id, role, name, username` |
| GET `/account` | Oturum | Hesap bilgisi (hash içermez) |
| PUT `/account/profile` | Oturum | `fullName, username, email, phone, currentPassword?` (kullanıcı adı/e-posta değişiminde şifre istenir) |
| POST `/account/password` | Oturum | `currentPassword, newPassword, newPasswordConfirm`; diğer oturumları kapatır |

## Cihaz ve talepler

| Yöntem ve yol | Rol | Açıklama |
|---|---|---|
| GET/POST `/devices` | USER | Kendi cihazları / `deviceType, brand, model, serialNumber` |
| GET `/requests` | Oturum | USER: kendi talepleri · TECHNICIAN: atanmış talepler · ADMIN: tümü |
| POST `/requests` | USER | `deviceId, issueDescription` → 201; en az işi olan aktif teknisyene atanır |
| GET `/requests/{id}` | Oturum | Sahip, atanmış teknisyen veya ADMIN; diğerlerine 404 |
| GET `/requests/{id}/history` | Aynı | Durum ve atama geçmişi |
| POST `/requests/{id}/work` | TECHNICIAN | `status, diagnosis, repairNotes, estimatedCost, finalCost` (yalnız atanmış teknisyen) |
| GET/PUT `/requests/{id}/diagnoses` | GET: aynı · PUT: TECHNICIAN | Bileşen tespitleri; yönetici ve müşteri için salt okunur |
| GET `/requests/{id}/payment` | Aynı | Ödeme ve teknisyen adı |
| POST `/requests/{id}/payment` | USER (sahip) | `amount`; talep TAMAMLANDI ve nihai tutar dolu olmalı. Tutar sunucudaki `final_cost` ile karşılaştırılır |

## Yönetici (`/admin/*`, yalnız ADMIN)

`ApiAuthFilter` bu yolları ADMIN olmayan oturumlara 403 ile kapatır; `AdminService` her çağrıda hesabın veritabanında **aktif bir yönetici** olduğunu ayrıca doğrular. Yanıtların hiçbiri şifre, parola hash'i veya `session_version` içermez.

| Yöntem ve yol | Açıklama |
|---|---|
| GET `/admin/stats` | Müşteri (aktif), teknisyen (aktif), yönetici, cihaz, talep sayıları; `byStatus`; `workload` (teknisyen başına açık/toplam iş); demo ödeme sayısı ve toplamı |
| GET `/admin/accounts?role=USER\|TECHNICIAN\|ADMIN&q=&active=true\|false` | Hesap listesi. Rol verilmezse USER listelenir. Bilinmeyen rol 400. `q` LIKE için kaçışlanır (`%`, `_` harfiyen aranır) |
| GET `/admin/accounts/{id}` | Hesap, cihazları ve talepleri |
| PUT `/admin/accounts/{id}` | `fullName, username, email, phone`. Başka alan 400. Yönetici hesabı 403 (yönetici kendi bilgisini Hesabım sayfasından değiştirir). Kullanılan ad/e-posta 409 |
| POST `/admin/accounts/{id}/status` | `{"active": false, "transferTo": 7}`. Pasif yapma oturumları kapatır. Açık işi olan teknisyen `transferTo` olmadan 409; pasif/geçersiz hedef 400; kendini veya son aktif yöneticiyi pasif yapma 409 |
| POST `/admin/technicians` | Üyelik alanlarıyla yeni teknisyen → 201. Zayıf şifre 400, kullanılan ad 409 |
| GET `/admin/requests?status=&technician=&q=` | Tüm talepler; `q` talep no (`SR-0012`), müşteri, marka, model, seri no |
| POST `/admin/requests/{id}/assign` | `{"technicianId": "7"}`. Yalnız aktif teknisyen; aynı teknisyen 400; kapalı talep 409. Durum değişmez; geçmişe ve işlem kaydına yazılır |
| GET `/admin/devices?q=` | Cihazlar, sahip kullanıcı adı, talep sayısı |
| GET `/admin/payments` | Demo ödemeler (müşteri, cihaz, teknisyen) |
| GET `/admin/audit` | Son 200 yönetici işlemi |

### Örnek

```http
POST /servis/api/admin/accounts/2/status
X-BARBEL-Request: 1
Content-Type: application/json

{"active": false}
```

```json
409 {"message": "Teknisyenin 3 açık servis talebi var. Pasif yapmadan önce bu işleri aktif bir teknisyene devredin."}
```

İşlem geçmişi (`admin_audit_log`) eylemleri: hesap düzenleme, pasif/aktif yapma, teknisyen oluşturma, iş devri, talep atama. `details` alanı yalnız değişen görünür alanları (ör. "Ad: A → B") içerir; şifre, hash veya oturum bilgisi yazılmaz.
