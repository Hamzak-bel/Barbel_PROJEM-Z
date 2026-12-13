# Immersive Service Center V2

Dal feature/immersive-login-v2. Başlangıç 0240495, geri dönüş etiketi v1.0-immersive-login. Backend ve veri kapsam dışı.


- 1. Yerel V1 ve GitHub 0240495 üzerinde eşleşti. Açıklamalı etiket gönderildi, ayrı dal açıldı. Önceki yedekler korunuyor.

- 2. İstasyon izinleri ve ortak React içerikleri hazır. Ödeme ve geçmiş bileşenleri doğrulandı. Vite build geçti. Etkileşim testleri bağlantı sonrası.

- 3. Auth ve misafir ServiceCenter üzerinde birleşti. Klasik → 3D → E ile servis kabul → klasik dönüş gerçek müşteri oturumunda ve build doğrulandı.

- 4. Geniş oda, endüstriyel yüzeyler, kablolar, raf ve tezgâhlar, LED göz ve gövde hareketleri hazır. Edge sahne görüntüsü ve Vite build kontrol edildi.

- 5. HUD, canlı mini harita, kilitler ve fare seçimi tamamlandı. Edge müşteri akışında beş istasyon ve klasik dönüş geçti. Ödeme onayı açılıp iptal edildi.

- 6. Kamera odağı, tekerlekle yakınlaştırma ve 380 ms sonra panelde render duraklatma eklendi. Edge ile fare seçimi, klavye rol kilidi, mini harita hareketi, panelde durma ve Esc kontrol edildi.

- 7. Üretimde three-core, three-renderer ve WorkshopScene ayrı yükleniyor. Preview gerçek girişte 0, keşifte 3 modül indirdi. Vite 500 kB uyarısı artık yok.

- 8. Her iki rol, misafir, API regresyonu, production build, Vite preview, WebGL fallback, mobil ve konsol kontrolleri tamamlandı. Yazma yapılmadı. Sınırlar IMMERSIVE_V2_REPORT.md içinde. Sonraki adım manuel inceleme, merge yok.
