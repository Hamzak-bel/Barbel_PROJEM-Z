# Servis Masası • Immersive Login V1

Dal `feature/immersive-login`, başlangıç `b68caf6`. Çalışan önceki uygulama `backup/pre-immersive-login` ve `v2.0-pre-immersive-login` ile 28cc465 üzerinde korunuyor. Main ile birleştirme yapılmadı.

## Akış

Masaüstünde yerel SVG robotlu kapak açılır. Doğrudan giriş var olan LoginPage bileşenini kullanır. Atölyeyi Keşfet seçilince WebGL 2 denetlenir ve React.lazy ile WorkshopScene yüklenir. Ekran 760 px veya daha darsa ya da birincil işaretçi kaba hassasiyetliyse normal giriş açılır. Hata sınırı, WebGL desteği yokluğu ve bağlam kaybı için giriş formuna dönüş vardır.

- WASD veya yön tuşlarıyla sürün. Solda servis kabul, arkada onarım masası, sağda bilgi terminali bulunur.
- E ile yakındaki noktayı kullanın. Tarama yalnızca görsel efekt üretir. Bilgi penceresi ve görünmeyen sekme sahneyi duraklatır.
- Esc keşiften çıkar. Bilgi penceresi açıksa önce pencere kapanır. Üst çubuktan doğrudan giriş yapılabilir.

## Paketler ve mimari

Resmi npm kayıtlarında `npm view` ile doğrulanan [three 0.187.0](https://www.npmjs.com/package/three/v/0.187.0) ve [@react-three/fiber 9.8.2](https://www.npmjs.com/package/@react-three/fiber/v/9.8.2) package.json ve package-lock.json içinde sabitlendi. Fiber, React ve React DOM için >=19 <19.4, Three için >=0.156 ister. Projenin ^19.2.0 aralığı, önceden kilitli React/React DOM 19.3.1 ve Vite 8.4.2 korundu. Drei, fizik motoru, CDN veya dış model eklenmedi.

App.jsx girişte ImmersiveLogin bileşenini açar. LoginPage, API istemcisi ve oturum kodu aynıdır. Vite optimizeDeps yalnız geliştirme ön taramasını düzenler. Proxy korunur.

| frontend/src/immersive | Görev |
|---|---|
| ImmersiveLogin.jsx, RobotPortrait.jsx | Kapak, yerel SVG, seçim, bilgi penceresi, HUD ve hata sınırı |
| WorkshopScene.jsx | Canvas, ortografik kamera, tuşlar, görünürlük, istasyon tetikleri |
| WorkshopEnvironment.jsx, assembly.js | Birleştirilmiş renkli geometriler, programatik tabelalar, tarama ve ışıklar |
| ServiceRobot.jsx | Gövde, ekran yüz, LED gözler, anten, dönen tekerlekler |
| world.js, movement.js | İstasyon verisi, sınırlar, çarpışma ve zamana göre yumuşatma |

styles/immersive-login.css tema değişkenlerini kullanır. Piksel oranı 1–1,5 aralığındadır. Her karede React state yazılmaz. Hareket azaltma tercihinde dekoratif salınımlar ve fare tepkisi kapanır.

## Kontroller

- Vite üretim derlemesi geçti. Giriş paketi 267,00 kB, ayrı atölye paketi 933,82 kB (gzip 247,92 kB). Vite 500 kB uyarısı verdi. Doğrudan girişte kaynak listesinde 3D modül isteği görülmedi.
- Node ile 15, 30, 60 ve 120 FPS simülasyonunda dört yön için 16 kontrol geçti. Sınır, istasyon yakınlığı ve tekerlek dönüşü denetlendi.
- Edge başsız tarayıcıda gerçek sahne görüntülendi. Farenin iki farklı konumunda kamera tepkisi ekran görüntülerinden doğrulandı. Üç istasyona klavyeyle gidildi. E ile tarama, bilgi penceresi ve gerçek giriş açıldı. Esc ve çıkış düğmesi çalıştı. Form açıldığında canvas kaldırıldı.
- Müşteri ve teknisyen demo girişleri, ilgili cihaz listesi ve teknisyen kuyruğu, çıkış, 390 px normal giriş ve WebGL kapalı giriş geçti. İki temada 768, 1024, 1366 ve 1920 px kapakta yatay taşma saptanmadı. Azaltılmış harekette kapak animasyon sayısı sıfırdı.
- Bir paralel tarayıcı koşusunda kısmi Uncaught kayıtları alındı. Kök neden belirlenemedi. Aynı akışın bağımsız tekrarlarında, sahne kontrollerinde ve son iki hesap testinde konsol hatası görülmedi.
- Mevcut API regresyonu geçti. 10 demo cihaz ve 12 demo talep, müşteri özeti 34f05013f0b51613cd1ae985dbb8fd12ef596b38e1afd7736bc784342bea9201. Backend ve database dizinlerinde b68caf6 tabanına göre Git farkı yok. Şema veya kayıt yazma işlemi yapılmadı. Bu kontrol tam veritabanı karşılaştırması değildir.
- Fiziksel mobil cihaz, farklı GPU performansı, zorlanmış ağ kesintisi ve çalışma anında WebGL bağlam kaybı denenmedi. Çarpışma basit oda ve mobilya sınırlarına dayanır.

## Git kayıtları

884cae4 paketler · 4dbd72e atölye · c551a9b robot · f04c1cf kamera ve kontrol · 98eb184 giriş entegrasyonu · c7c7c05 görsel düzenleme. Son aşama bu rapor ve checkpoint kaydıdır.
