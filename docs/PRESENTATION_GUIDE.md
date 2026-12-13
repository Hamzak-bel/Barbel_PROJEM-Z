# İki kişilik sunum • 12 dakika

> Servis Masası, bir cihazın hangi aşamada olduğunu ve işlemin hangi maliyetle tamamlandığını müşteriyle teknisyenin aynı kayıttan izlemesini sağlar. Bir talebin tarayıcıdan veritabanına gidişini, gerçek durum geçmişini ve eğitim amaçlı ödeme kaydını göstereceğiz.

## Prova akışı

| Dakika | Konuşmacı | Gösterim |
|---|---|---|
| 0–2 | A | Problemi anlatın. Müşteri olarak cihazları, filtreyi ve geçmişi boş eski bir talebi gösterin. |
| 2–4 | B | UML’de içi boş üçgeni User yönünde izleyin. Kesik çizgili üçgen JDBC sınıfının interface uygulamasıdır. Device sahibiyle bağımsızdır. |
| 4–6 | A | Sunum için benzersiz bir seriyle cihaz ve talep oluşturun. Talep numarasını not edin. React → Vite → Filter → Servlet → Service → JDBC zincirini gösterin. Çıkış yapın. |
| 6–8 | B | Teknisyen olarak aynı numarayı arayın. İnceleme, onarım, tamamlandı adımlarını ayrı kaydedin. Gerçekçi kısa tespit, işlem ve örnek nihai tutar girin. Çıkış yapın. |
| 8–10 | A | Müşteri olarak dört olayı okuyun. Sadece yeni talepte demo ödemeyi onaylayın. Referansı ve A4 önizlemeyi gösterin. Yazdırmayı iptal edin. |
| 10–12 | B | ER üzerinde users → devices → service_requests bağlantısını izleyin. Geçmiş çok, ödeme en fazla bir. Kilit, benzersiz anahtar ve rollback testinin farklı görevlerini anlatın. |

## Güvenli yedek plan

Sunumdan önce index.html ve diyagramları çevrimdışı açın. API yanıt vermiyorsa sağlık yolunu kontrol edin. Veritabanını sıfırlamayın. İstek zaman aşımında önce talebi yeniden okuyun. Ödeme varsa tekrar denemeyin. Yazma yapılamıyorsa diyagramlar ve SprintIntegrationTest üzerinden beklenen sonucu anlatın. Bunu canlı başarı gibi sunmayın. Parola dosyası veya geliştirici araçlarında cookie göstermeyin.

## Soru atölyesi

Önce yanıtı kapatıp sınıfı bulun. Sonra diğer öğrenci kuralı ihlal eden bir örnek önersin. İlk sorular OOP, son yedi soru zorlayıcı takip sorularıdır.

1. **final bir nesneyi bütünüyle değişmez yapar mı?** Hayır. Referansın yeniden atanmasını engeller. Nesnenin kendi metotları yine durum değiştirebilir.

2. **Customer neden User türevidir?** Bir müşteri bir kullanıcıdır ve ortak kimlik davranışına ihtiyaç duyar.

3. **Metodu kim seçer?** JVM çalışma anında Customer veya Technician uygulamasını çalıştırır.

4. **ServiceApp neden SQL yazmaz?** Sahiplik kuralını yönetir. Sorguyu JDBC sınıfı yürütür.

5. **Uygulayan sınıf hangisi?** JdbcPaymentDao iki metodu da uygular.

6. **new User mümkün mü?** Hayır. Somut alt sınıf ya da User.fromRole kullanılır.

7. **Constructor miras alınır mı?** Hayır. Alt sınıf kendi constructor içinden super çağırır.

8. **Override neyi denetler?** Derleyici gerçekten bir üst metotla eşleşme olup olmadığına bakar.

9. **DeviceResponse.from ile bu metot overload mı?** Hayır. Ayrı record türlerinde tanımlılar.

10. **Atandı doğrudan tamamlanabilir mi?** Hayır. İnceleme ve onarım gerekir.

11. **Sırayı kim belirler?** ORDER BY id. Liste ekleme sırasını korur.

12. **Geçmiş eklenemezse ne olur?** Aynı bağlantıdaki talep değişikliği de geri alınır.

13. **Composition diyebilir miyiz?** Hayır. Cihaz silinince müşteri yok olmaz. Ayrı bir bütün-parça aggregation modeli de kurulmadı.

14. **Sınıf ile nesne arasındaki fark nedir?** Device bir tanımdır. Yeni bir Device oluşturulduğunda belirli bir cihazın verileri bellekte yer alır.

15. **User neden protected constructor kullanıyor?** Alt sınıflar ortak kimliği başlatabilsin diye. Aynı paketten de erişilebilir.

16. **super hangi sınıfa gider?** Customer constructor içinde User constructor çağrılır.

17. **User.fromRole neden static?** Somut kullanıcı henüz oluşmadan tipe göre nesne üretebilir.

18. **record neden seçildi?** Payment ve geçmiş sabit veriyi taşır. Kurucu ve erişim metotları otomatik üretilir.

19. **Record tüm iç nesneleri dondurur mu?** Hayır. Referanslar final olur. İçerideki değişebilir nesne kendi davranışını sürdürebilir.

20. **Interface ile abstract class farkı ne?** DAO sözleşmeleri davranış bildirir. User ortak örnek alanları ve constructor da taşır.

21. **Bağımlılık enjeksiyonu nerede?** ApiServlet, PaymentService oluştururken JdbcPaymentDao verir.

22. **Cihazın sahibini hangi nesne taşır?** Device içindeki Customer owner alanı.

23. **Talep hangi nesneleri birleştirir?** ServiceRequest cihazı ve atanmış Technician nesnesini tutar.

24. **Neden Optional?** Tek kayıt sorgusunun sonuç vermeyebileceğini imzada gösterir.

25. **Neden BigDecimal?** Ondalık para değerlerini ikili kayan nokta hatasına uğratmadan karşılaştırmak için.

26. **compareTo neden kullanılıyor?** 100.0 ile 100.00 farklı ölçekli olsa da sayısal olarak eşittir.

27. **Kimlik doğrulama nerede?** ServiceApp.login etkin hesabı ve PasswordHasher.verify sonucunu kontrol eder.

28. **Salt ne sağlar?** Aynı parolaya sahip hesaplarda farklı hash değerleri oluşur.

29. **Girişte neden eski session kapanıyor?** Doğrulanmış kimlik yeni oturumda tutulur.

30. **401 ve 403 farkı nedir?** Filter oturum yoksa 401, rol uygun değilse 403 verir. Giriş reddi de 403 döner.

31. **404 neden sahiplik hatasında kullanılabilir?** Erişim kapsamı dışındaki talebin varlığı açıklanmaz.

32. **Cihazı kim kaydedebilir?** USER rolü. ServiceApp ayrıca Customer türünü doğrular.

33. **Atamayı kim yapar?** ServiceApp.addRequest ilk etkin teknisyeni bulur.

34. **Kayıt numarası nereden gelir?** MySQL AUTO_INCREMENT üretir. JDBC getGeneratedKeys ile alır.

35. **Neden PreparedStatement?** Parametreleri SQL metninden ayırır ve türlerini belirler.

36. **Bağlantılar nasıl kapanır?** try-with-resources blok sonunda JDBC kaynaklarını kapatır.

37. **Neden aynı bağlantı gerekli?** Yerel JDBC transaction kapsamı bağlantıya aittir.

38. **İlk olayda önceki durum nedir?** SQL NULL. Gson bu alanı JSON içinde atlayabilir.

39. **Durum grafiği olay geçmişi mi?** Hayır. Çizelge güncel durumdan türetilir. Gerçek kayıtlar geçmiş listesindedir.

40. **Onarılamadı nereden seçilebilir?** İnceleme ve onarım aşamalarından.

41. **Neden ödeme ayrı tabloda?** Servisin tamamlanması ile tutarın ödenmesi farklı olaylardır.

42. **Ödeme tutarını kim belirler?** Kilitleme sorgusu final_cost değerini alır. Gönderilen tutar farklıysa reddedilir.

43. **Sıfır ile null farkı ne?** Sıfır belirlenmiş bir değerdir. Null ise tutar belirlenmemiştir ve ödeme reddedilir.

44. **Makbuz neden mali belge değil?** Yalnız yerel simülasyon kaydı var. Banka veya resmi belge entegrasyonu yok.

45. **Vite neden kullanıldı?** JSX geliştirme sunucusu ve üretim derlemesi sağlar. Yerelde /api yolunu Tomcat’e iletir.

46. **Props ile state farkı ne?** item üst bileşenden gelir. data ve pending bileşenin değişen yerel durumudur.

47. **Neden useEffect kullanılır?** Seçilen kayda bağlı dış veri isteğini eşitlemek için.

48. **Tema nerede saklanıyor?** Tarayıcı localStorage içinde servis-masasi-theme anahtarında.

49. **JSON dönüşümünü kim yapar?** Sunucuda Gson, tarayıcıda response.json ve JSON.stringify.

50. **Filtre ek sorgu gönderiyor mu?** Hayır. Yetkili liste bellekte süzülür.

51. **A4 çıktı nasıl oluşur?** Receipt dialog içeriği print CSS ile ayrılır. Tarayıcının yazdırma motoru kullanılır.

52. **İki müşteri sekmesi birlikte öderse ne olur?** Aynı talep satırında kilit alınır. İkinci işlem ödemeyi görür. UNIQUE ek güvencedir.

53. **Geçmiş yazarken hata olursa ne olur?** JdbcTransaction iki yazmayı geri alır. Test geçersiz aktör FK değeri ile bu yolu sınar.

54. **İki teknisyen düzenlemesi çakışırsa ne olur?** Sahiplik ve önceki durum kontrol edilir. Aynı durumdaki notlar için sürüm alanı yoktur. Son yazma kazanabilir.

55. **Ödeme sonrası fiyat değişebilir mi?** Uygulama ödenen tutardan farklı veya boş nihai maliyeti reddeder. Doğrudan yönetici SQL işlemleri bu denetimin dışındadır.

56. **Eski makbuzdaki not sabit mi?** Hayır. Güncel servis notu gösterilir. Ödeme referansı ve ödenen tutar ayrı satırdadır.

57. **API testi neden tek başına yeterli değil?** Tarayıcı yerleşimini ve baskıyı sınamaz. Edge akışı ve JDBC testleri farklı hataları yakalar.

58. **Git dalı veritabanını da geri alır mı?** Hayır. SQL verisi bağımsızdır. Ayrı yedek ve migration gerekir.
