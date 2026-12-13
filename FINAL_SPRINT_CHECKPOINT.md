# Final sprint • feature/final-development-sprint

Taban bdd0e08. Yerel yedek alındı, Git dışında. API başlangıç özeti 10 cihaz, 12 talep, SHA256 34f05013f0b51613cd1ae985dbb8fd12ef596b38e1afd7736bc784342bea9201.
Sıra: geçmiş → demo ödeme → makbuz → diyagramlar → çevrimdışı site → rehberler → regresyon ve teslim. Merge yok.
Her kurulumda database/schema.sql veya mevcut veritabanında database/migrations dosyaları sırayla uygulanır.

- 1. Geçmiş tamamlandı. 001-history iki kez uygulandı. Maven 7/7, rollback, yetki ve tekrar kontrolü, WAR ve Vite başarılı.

- 2. 002-payments iki kez uygulandı. Maven 8/8, eş zamanlı ödeme, yanlış tutar, rol, sahiplik, eksik tutar, ödenmiş tutar kilidi geçti. WAR Tomcat’e kopyalandı. Vite başarılı.

- 3. Makbuz. Edge geçici cihaz 23, talep 25, dört olay, filtre, ödeme, print görünümü ve PDF üretimi (35264 bayt), iki tema × altı genişlik başarılı.

- 4. Sekiz SVG, Node ile düzenlenebilir render.mjs kaynağından üretildi. XML ayrıştırması geçti. Test kayıtları silindi, API özeti değişmedi.

- 5. docs/index.html çevrimdışı Edge kontrolü geçti. 15 bölüm, 8 yerel görsel, arama ve 360/768/1366 genişlikte sayfa taşması yok.

- 6. 20 kaynak örneği ve 58 soru-cevap, iki kişilik prova ve güvenli alternatif plan hazır.

- 7. Final testleri geçti. Maven 8/8, 46 sınıf Java 17, WAR dağıtımı, Vite ve API, iki tema ve altı genişlik, ayrı şema ve demo bütünlüğü doğrulandı. FINAL_DEVELOPMENT_REPORT.md kapsamı ve sınırları açıklar. Sırada manuel inceleme ve prova var. Main ile merge için kullanıcı onayı bekleniyor.
