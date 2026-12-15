/* Account rules repeated from AccountValidator.java, only to answer while the user types.
   The server checks every rule again; its answer always wins. */
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 24;
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const length = value => [...(value || '')].length;
const localPart = email => (email || '').split('@')[0];

export function checkFullName(value) {
  const name = (value || '').trim().replace(/\s+/g, ' ');
  if (!name) return 'Ad soyad gerekli.';
  if (length(name) < 2) return 'Ad soyad en az 2 karakter olmalı.';
  if (name.length > 120) return 'Ad soyad en fazla 120 karakter olabilir.';
  return '';
}

export function checkUsername(value) {
  const raw = (value || '').trim();
  if (!raw) return 'Kullanıcı adı gerekli.';
  if (/\s/.test(raw)) return 'Kullanıcı adı boşluk içeremez.';
  if (raw.includes('@')) return 'Kullanıcı adı @ işareti içeremez.';
  const name = raw.toLowerCase();
  if (name.length < USERNAME_MIN || name.length > USERNAME_MAX) return `Kullanıcı adı ${USERNAME_MIN}–${USERNAME_MAX} karakter olmalı.`;
  if (!/^[a-z0-9._]+$/.test(name)) return 'Yalnızca İngilizce harf, rakam, alt çizgi (_) ve nokta (.) kullanılabilir.';
  if (name.startsWith('.') || name.endsWith('.') || name.includes('..')) return 'Nokta başta, sonda veya art arda olamaz.';
  return '';
}

export function checkEmail(value) {
  const email = (value || '').trim().toLowerCase();
  if (!email) return 'E-posta adresi gerekli.';
  const at = email.lastIndexOf('@');
  if (email.length > 254 || at < 1 || at > 64 || !/^[^\s@]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email))
    return 'Geçerli bir e-posta adresi girin (ör. ad@alanadi.com).';
  return '';
}

/** Optional; the server turns it into +90… form. Here only the obvious mistakes are caught. */
export function checkPhone(value) {
  const phone = (value || '').trim();
  if (!phone) return '';
  if (!/^\+?[0-9\s().\-/]+$/.test(phone)) return 'Telefon numarası yalnızca rakam, boşluk, +, -, ( ) içerebilir.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return 'Türkiye numarasını 05xx xxx xx xx biçiminde, yabancı numarayı + ve ülke koduyla girin.';
  return '';
}

/** The password checklist shown under the field; each item is met or not. */
export function passwordRules(password, { username, email } = {}) {
  const value = password || '';
  const lower = value.toLowerCase();
  const personal = [username, localPart(email)].filter(item => item && item.length >= 4)
    .some(item => lower.includes(item.toLowerCase()));
  return [
    { key: 'length', label: `En az ${PASSWORD_MIN} karakter`, met: length(value) >= PASSWORD_MIN },
    { key: 'max', label: `En fazla ${PASSWORD_MAX} karakter`, met: length(value) <= PASSWORD_MAX },
    { key: 'variety', label: 'Çok tekrarlı değil (en az 4 farklı karakter)', met: new Set(value).size >= 4 && value.trim().length > 0 },
    { key: 'personal', label: 'Kullanıcı adınızı veya e-postanızı içermiyor', met: value.length > 0 && !personal },
  ];
}

export function checkPassword(password, context) {
  if (!password) return 'Şifre gerekli.';
  const failed = passwordRules(password, context).find(rule => !rule.met);
  return failed ? `Şifre koşulu sağlanmadı: ${failed.label.toLocaleLowerCase('tr-TR')}.` : '';
}

export function checkConfirmation(password, confirmation) {
  if (!confirmation) return 'Şifre tekrarı gerekli.';
  return password === confirmation ? '' : 'Şifreler eşleşmiyor.';
}
