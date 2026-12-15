# BARBEL — Güvenlik incelemesi (final sürüm)

Kapsam BARBEL v4.1 sunucu tarafı ve rol denetimleridir. Her madde için uygulandığı yer ve doğrulayan test belirtilmiştir. Bu bir ders projesidir; üretim için eksikler en sonda listelenir.

## 1. Rol matrisi

✔ izinli · ✘ reddedilir (kod) · ◐ yalnız kendi / atanmış kaydı (başkasınınki 404)

| İşlem | Ziyaretçi | USER | TECHNICIAN | ADMIN |
|---|---|---|---|---|
| Üyelik (`/auth/register`, yalnız USER oluşturur) | ✔ | ✔ | ✔ | ✔ |
| Giriş / çıkış, Hesabım | — / ✘401 | ✔ | ✔ | ✔ |
| Değerlendirme oku, oluştur veya düzenle `/requests/{id}/review` | ✘401 | ◐ yalnız tamamlanan | ✘403 | ✘403 |
| Değerlendirme raporu `GET /reviews` | ✘401 | ✘403 | ◐ atanmış | ✔ tümü |
| Cihaz listele/ekle `/devices` | ✘401 | ◐ | ✘403 | ✘403 |
| Talep aç `POST /requests` | ✘401 | ◐ (kendi cihazı) | ✘403 | ✘403 |
| Talep oku, geçmiş, teşhis oku, ödeme oku | ✘401 | ◐ sahip | ◐ atanmış | ✔ tümü (salt okunur) |
| İş güncelle `/requests/{id}/work` | ✘401 | ✘403 | ◐ atanmış | ✘403 |
| Teşhis kaydet `PUT …/diagnoses` | ✘401 | ✘403 | ◐ atanmış, açık talep | ✘403 |
| Demo ödeme `POST …/payment` | ✘401 | ◐ sahip, TAMAMLANDI | ✘403 | ✘403 |
| `/admin/*` (istatistik, hesaplar, teknisyen oluşturma, atama, cihaz, ödeme, işlem geçmişi) | ✘401 | ✘403 | ✘403 | ✔ |
| Yönetici hesabı oluşturma | ✘ | ✘ | ✘ | ✘ (yalnız yerel CLI `create-admin.ps1`) |
| Hesap silme | ✘ (özellik yok) | ✘ | ✘ | ✘ |

Rol kontrolü iki katmanlıdır: `ApiAuthFilter` (yol ve rol) ve servis katmanı (`AdminService.requireAdmin`, `PaymentService`, `ComponentDiagnosisService`, `ServiceApp` sahiplik sorguları). Filtre tanımadığı rolü (ör. `GUEST`) oturumu kapatıp 403 ile reddeder; `UserRole.fromDatabase` bilinmeyen değerde istisna atar.

## 2. Kontrol listesi

| Tehdit | Önlem | Doğrulama |
|---|---|---|
| Yetki yükseltme (rol seçme) | Üyelik gövdesinde `role` izinli alan değil → 400; rol sunucuda USER atanır. Yönetici profil düzenlemesinde `role/password/active` → 400; SQL `role<>'ADMIN'` | admin-api-check: "public sign-up cannot choose a role", "mass assignment…"; AdminIntegrationTest `administratorCreatesTechniciansAndEditsProfilesWithoutTouchingRoles` |
| Rol bazlı erişim | Filtre + `requireAdmin` (hesap veritabanında aktif Admin mi?) | admin-api-check: anonim 401, USER/TECHNICIAN tüm admin uçlarında 403, admin müşteri/teknisyen uçlarında 403; AdminIntegrationTest `onlyAnActiveAdministratorReachesTheAdminService` |
| IDOR | Sahiplik/atama sorgu koşulunda (`findByIdForCustomer`, `findByIdForTechnician`); başkasının kaydı 404 | api-regression, ui-regression; admin-api-check "unknown ids and malformed input" |
| Mass assignment | `ApiServlet.body(…, izinli alanlar)` bilinmeyen alanı 400 ile reddeder | admin-api-check "mass assignment…" |
| CSRF | GET dışı isteklerde `X-BARBEL-Request: 1` zorunlu; çerez SameSite=Lax | admin-api-check "admin change without CSRF header → 403" |
| SQL enjeksiyonu | Tüm sorgular `PreparedStatement`; arama `Like.contains` ile `%`, `_`, `\` kaçışlanır ve 100 karakterle sınırlanır | admin-api-check "search input is data, not SQL" (`barbel%musteri` ve `barbel_m_steri` sonuç vermez, `' OR 1=1 --` boş döner) |
| XSS | React metni kaçışlar; `dangerouslySetInnerHTML` yok; 3D holo panelinde veri değil sabit bölüm adları çizilir | kod incelemesi (`grep dangerouslySetInnerHTML` → yok) |
| Session fixation | Girişte eski oturum `invalidate`, yeni kimlik | account-e2e / ui-account-check (önceki sprint) |
| Pasif hesabın oturumu | Pasif yapma `session_version`'ı artırır; filtre her istekte karşılaştırır → 401. Pasif hesap giriş yapamaz; yeniden aktif edilince eski oturum dönmez | AdminIntegrationTest `deactivationEndsSessionsAndBlocksSignInUntilReactivated`; admin-api-check "deactivation with transfer ends the old session…", "customer deactivation ends sessions…" |
| Kilitlenme | Yönetici kendini pasif yapamaz; son aktif yönetici `FOR UPDATE` sayımıyla korunur; yönetici hesapları panelden düzenlenemez | AdminIntegrationTest `administratorsCannotLockThemselvesOut`; admin-api-check "administrator accounts cannot be edited or deactivated here" |
| Tutarlılık / yarış | Pasif yapma + iş devri ve yeniden atama tek transaction'da, satırlar `FOR UPDATE` ile kilitli; atama yalnız aktif teknisyene | AdminIntegrationTest `technicianWithOpenWorkIsDeactivatedOnlyWithATransfer`, `reassignmentChangesWhoCanWorkOnTheRequest`; admin-api-check 409/400 senaryoları |
| Kaba kuvvet | `LoginThrottle`: hesap başına 15 dk'da 5, istemci başına 30 hatalı deneme → 429 | önceki sprint testleri |
| Gizli bilgi sızıntısı | API yanıtlarında hash/`session_version` yok; `admin_audit_log.details` yalnız görünür alan değişiklikleri; şifreler log'a yazılmaz; CLI şifreyi yankısız sorar | admin-api-check "account lists never contain passwords or hashes", "statistics … contain no secrets" |
| Demo hesap | Demo yönetici yalnız `demo.seed=true` veya localhost veritabanında oluşur; açık false değeri localhost üzerinde de önceliklidir. Vite geliştirme sunucusu ayrı yerel ayarla yalnız yerel demo parolalarını gösterebilir | `DemoDataInitializer.demoSeedEnabled`; kod incelemesi |
| Değerlendirme yetkisi ve bütünlüğü | `ReviewService` sahiplik ve tamamlanma durumunu doğrular. `JdbcReviewDao` yazarken koşulları yeniden denetler. UNIQUE tek kayıt sağlar. | `ReviewServiceTest`, `review-check.mjs`, `ui-reviews.mjs` |
| Git'te gizli bilgi | `database.local.properties`, `database/backups/` `.gitignore`'da; test betikleri şifreleri ortam değişkeninden okur | `git ls-files` ve `git grep` taraması |

## 3. Bilinen sınırlar (üretim için yapılmadı)

- HTTPS ve `Secure` çerez yerel ortamda kapalı.
- Vekil sunucu arkasında gerçek istemci IP'si okunmaz; hız sınırı tek sunucu belleğinde tutulur.
- E-posta/SMS doğrulaması, şifre sıfırlama, iki adımlı doğrulama yok (kapsam dışı).
- `admin_audit_log` uygulama tarafından yazılır; veritabanı yöneticisinin doğrudan SQL değişikliklerini kaydetmez.
- Ödeme yalnız eğitim simülasyonudur.
