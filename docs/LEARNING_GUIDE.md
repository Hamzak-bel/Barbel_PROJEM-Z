# Servis Masası • Bir talebin yolculuğu

Biriniz kodu izlerken diğeriniz her adımda “Bu bilgi nereden geldi ve yanlış olursa kim reddeder?” sorusunu sorsun. Beş bölümde bir rolleri değişin. Kod satırları yer bulmaya yarayan alıntılardır.

## 1. Bir isteğin yolu

React bir URL çağırır. Servlet yöntem ve yola göre işlemi seçer. Dönüşte Gson sonucu JSON yapar. İkiniz de bir GET için gidiş ve dönüş yolunu ayrı çizin.

`backend/src/main/java/com/ekip/servis/controller/ApiServlet.java:34`

```
Object result = dispatch(req, res);
```

## 2. Sınıf ve nesne

Sınıf tanımdır. new ile bu talebe özgü bir örnek oluşur. Aynı cihazın iki arızası neden iki ayrı talep nesnesi gerektirir?

`backend/src/main/java/com/ekip/servis/service/ServiceApp.java:51`

```
ServiceRequest request = new ServiceRequest(null, device, tech, issue, RequestStatus.ATANDI,
```

## 3. Model

Cihazın sahibi yalnız bir sayı olarak dolaşmaz. owner üzerinden müşterinin adı da okunabilir. getOwner ile getId çağrılarını zincirleyin.

`backend/src/main/java/com/ekip/servis/model/Device.java:9`

```
private final Customer owner;
```

## 4. Soyut User

Kimlik alanları ortak, rol sonucu alt türe bağlıdır. User değişkeni tanımlanabilir ama new User yapılamaz. Bunun nedenini iki örnekle anlatın.

`backend/src/main/java/com/ekip/servis/model/User.java:32`

```
public abstract UserRole getRole();
```

## 5. Müşteri ve teknisyen

fromRole veritabanı rolünü somut tipe dönüştürür. USER dalını bulun ve hangi constructor çağrılıyor gösterin.

`backend/src/main/java/com/ekip/servis/model/User.java:24`

```
case TECHNICIAN -> new Technician(id, fullName, email, active);
```

## 6. Kapsülleme

Durumun doğrudan değiştirilmesi yerine updateWork çağrılır. Geçersiz maliyetin neden kısmi değişiklik bırakmadığını atama sırasından okuyun.

`backend/src/main/java/com/ekip/servis/model/ServiceRequest.java:47`

```
BigDecimal validatedFinalCost = nonNegative(nextFinalCost, "Nihai maliyet");
```

## 7. Kalıtım ve çok biçimlilik

Değişken User tipindedir. Gerçek sınıfın getRole uygulaması çalışır. İki demo girişinde aynı satırın sonucunu tahmin edin.

`backend/src/main/java/com/ekip/servis/controller/ApiServlet.java:58`

```
session.setAttribute("role", user.getRole().name());
```

## 8. DAO sözleşmesi

Interface hangi sonucun beklendiğini söyler. SQL içermez. PaymentService constructor içine hangi sınıfın verildiğini bulun.

`backend/src/main/java/com/ekip/servis/dao/PaymentDao.java:9`

```
Payment find(long id) throws SQLException, IOException;
```

## 9. JDBC

Soru işaretinin değeri ayrı gönderilir. 1 ilk parametredir. SQL metnine kullanıcı girdisi birleştirmememizin gerekçesini tartışın.

`backend/src/main/java/com/ekip/servis/dao/jdbc/JdbcPaymentDao.java:21`

```
query.setLong(1, id);
```

## 10. Servis katmanı

Cihazın varlığı yetmez. İstek oturum sahibine ait olmalıdır. Başka kimlik verildiğinde hangi exception üretiliyor?

`backend/src/main/java/com/ekip/servis/service/ServiceApp.java:47`

```
Device device = devices.findOwnedById(deviceId, owner)
```

## 11. DTO ve Gson

DTO dışarı sunulan alanları sınırlar. RequestResponse.from ile ServiceRequest alanlarını karşılaştırın. Hash neden yanıtta yok?

`backend/src/main/java/com/ekip/servis/controller/ApiServlet.java:35`

```
res.getWriter().write(gson.toJson(result));
```

## 12. Servlet ve Filter

Filter izin verdiğinde zincir ilerler. Oturumsuz GET /api/requests ile sağlık isteğini karşılaştırın.

`backend/src/main/java/com/ekip/servis/filter/ApiAuthFilter.java:16`

```
if(path.equals("/api/health")||(path.equals("/api/auth/login")&&request.getMethod().equals("POST"))){chain.doFilter(req,res);return;}
```

## 13. Session ve yetki

Sunucu başarılı girişte kimliği saklar. Gövdedeki bir kullanıcı numarasına güvenilmez. Rol ve sahiplik denetimlerini ayrı gösterin.

`backend/src/main/java/com/ekip/servis/controller/ApiServlet.java:57`

```
session.setAttribute("userId", user.getId());
```

## 14. MySQL ilişkileri

Talep bir cihazı işaret eder. Cihaz sahibinden kullanıcıya ulaşılır. Tek cihazın birden çok talebi olabilir. ER üzerinde yolu izleyin.

`database/schema.sql:38`

```
CONSTRAINT fk_requests_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT,
```

## 15. Transaction

Komutlar ayrı ayrı kesinleşmez. Geçmiş INSERT başarısızsa önceki UPDATE de geri alınır. Rollback testindeki geçersiz aktörü bulun.

`backend/src/main/java/com/ekip/servis/dao/jdbc/JdbcTransaction.java:16`

```
connection.setAutoCommit(false);
```

## 16. Geçmiş

Teknisyen not düzeltirse geçiş olmayabilir. İlk kaydın previous_status değeri null olur. Eski bir talebin boş listesini yorumlayın.

`backend/src/main/java/com/ekip/servis/dao/jdbc/JdbcServiceRequestDao.java:96`

```
if (previous != request.getStatus())
```

## 17. Demo ödeme

Tutar kilitlenen talep satırından gelir. İstemci tutarı yalnız karşılaştırılır. İkinci eş zamanlı isteğin nerede durduğunu izleyin.

`backend/src/main/java/com/ekip/servis/dao/jdbc/JdbcPaymentDao.java:41`

```
cost = row.getBigDecimal("final_cost");
```

## 18. React ve API

useDetail seçili talep için veri getirir. State değişince React ekranı günceller. Geç dönen eski yanıtı current nasıl engelliyor?

`frontend/src/components/RequestActivity.jsx:13`

```
apiRequest(`/requests/${item.id}/${resource}`)
```

## 19. Git

Her aşamanın amacı commit mesajında görünür. git show 7056893 ile geçmiş entegrasyonunu okuyun. Dal değiştirmeden farkı açıklayın.

`Proje kökü`

```
git log --oneline bdd0e08..HEAD
```

## 20. Test

Başlangıç ve bir geçiş beklenir. Aynı durum iki kez gönderilse de liste iki satırdır. Testi çalıştırmadan önce sonucu tahmin edin.

`backend/src/test/java/com/ekip/servis/dao/jdbc/SprintIntegrationTest.java:60`

```
assertEquals(2, events.size());
```

## Birlikte doğrulayın

Yerel demo şemasında `mvn -f backend/pom.xml "-Dservis.db.integration=true" "-Dservis.sprint.integration=true" test` çalıştırın. Yazma testleri kendi seri numaralarını üretir. Test raporunda atlanan testleri de okuyun. Şimdi geçmiş ve ödemenin neden farklı tablolarda olduğunu kodu kapatıp birbirinize anlatın.

## 21. Bir RAM tespitini izleyin

1. frontend/src/hardware/catalog.js dosyasında RAM anahtarını bulun. Aynı kimlik model/HardwareComponent.java içinde yer alır. Türkçe etiket değişse bile veri kimliği korunur.
2. controller/ApiServlet.java içinde diagnoses yolunu bulun. İstekle gelen teknisyen adına neden güvenemeyiz? Geçerli kullanıcıyı sunucu oturumdan belirler.
3. service/ComponentDiagnosisService.java içinde save metoduna bakın. RAM iki kez gönderilirse doğrulama kaydı durdurur. Ayrı bir istekte aynı parça güncellenebilir.
4. dao/jdbc/JdbcComponentDiagnosisDao.java içinde FOR UPDATE ifadesini bulun. Servisin kapanması ile kaydın aynı anda yapılması riskine karşı talep kilit altında tekrar kontrol edilir. Tek işlemde gönderilen değişiklikler birlikte kaydedilir.
5. Müşterinin GET yanıtındaki diagnoses dizisini HardwareScene.jsx ile karşılaştırın. Renk teknisyenin kaydından gelir. Dizinin boş olması için doğru yorum “tespit girilmedi” olur.
