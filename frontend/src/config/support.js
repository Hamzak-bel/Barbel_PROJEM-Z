// Support contact details shown by the Barbel Robot support window. Edit here only.
// A field left as null is shown as "henüz tanımlanmadı" and gets no link; never put a placeholder number here.
export const SUPPORT_CONTACT = {
  // Already published on the sign-in page footer.
  email: 'iletisim@barbel.com',
  // Not provided yet: add a real number such as '+90 212 000 00 00' to show a "tel:" link.
  phone: null,
  // Not provided yet: e.g. 'Hafta içi 09:00–18:00'.
  hours: null,
};

export const SUPPORT_FAQ = [
  { q: 'Servis talebini nasıl oluştururum?', a: 'Müşteri hesabıyla giriş yapın, Cihazlarım bölümünde cihazınızı kaydedin, ardından "Servis talebi oluştur" formuna arızayı yazın.' },
  { q: 'Talebimin durumunu nereden görürüm?', a: 'Servis taleplerim listesinde her talebin durumu görünür. Detayda süreç adımları, teknisyen notları ve maliyet yer alır.' },
  { q: 'Donanım Laboratuvarı ne işe yarar?', a: 'Dizüstü bilgisayarlar için 3D modelde teknisyenin işaretlediği arızalı parçaları gösterir. Diğer cihaz türlerinde arızalar liste olarak görünür.' },
  { q: '3D atölyeyi nasıl kullanırım?', a: 'Robotu WASD veya yön tuşlarıyla sürün, bir istasyona yaklaşıp Enter ile açın. Esc ile çıkabilirsiniz. Atölye isteğe bağlıdır ve masaüstü tarayıcıda açılır.' },
  { q: 'Bazı istasyonlar neden kilitli?', a: 'İstasyonlar hesap rolüne göre açılır. Kilitli bir istasyonun üzerine geldiğinizde hangi erişimin gerektiği yazılır.' },
];

export const ROLE_TIPS = {
  GUEST: 'Giriş yapmadan atölyeyi gezebilir ve onarım masasındaki genel modeli inceleyebilirsiniz.',
  USER: 'Yalnızca kendi cihazlarınızı ve servis taleplerinizi görürsünüz. Son talebinize panelden tek tıkla ulaşabilirsiniz.',
  ADMIN: 'Müşteri, teknisyen ve servis yönetimi sol menüdedir. Hesaplar silinmez; pasif yapılan hesap giriş yapamaz. Her yönetici işlemi işlem geçmişine yazılır.',
  TECHNICIAN: 'İş kuyruğunda açık talepleri filtreleyebilir, Donanım Laboratuvarı\'nda parça bazında tespit kaydedebilirsiniz.',
};
