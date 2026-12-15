import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

/*
 * Account management end-to-end check against the running application (Tomcat + MySQL).
 * It WRITES data: it creates customer accounts whose usernames start with "e2e_", one device and one
 * service request for them, a diagnosis, status changes and a demo payment. At the end it prints the
 * created user ids; remove them with backend/scripts/account-e2e-cleanup.sql (see README → Testler).
 * Use a test database or a local copy; never run it against real customer data.
 *
 *   DEMO_TECH_PASSWORD=... node backend/scripts/account-e2e.mjs
 */
const base = process.env.SERVIS_API_BASE || 'http://127.0.0.1:8080/servis/api';
const techLogin = process.env.DEMO_TECH_LOGIN || 'barbel_teknisyen';
const techPassword = process.env.DEMO_TECH_PASSWORD;
if (!techPassword) throw new Error('Set DEMO_TECH_PASSWORD; passwords are not stored in this script.');

const tag = randomBytes(3).toString('hex');
const PASSWORD = `uçtan uca test ${tag} parolası`;
const NEW_PASSWORD = `yepyeni ${tag} parola cümlesi`;
const results = [];
const created = [];

function check(name, fn) {
  return fn().then(() => { results.push(['ok', name]); }, error => { results.push(['FAIL', name, error.message]); });
}

async function call(path, { method = 'GET', cookie, body, csrf = true } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(csrf && method !== 'GET' ? { 'X-BARBEL-Request': '1' } : {}),
    },
    ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  const cookieHeader = response.headers.get('set-cookie');
  return { status: response.status, json, cookie: cookieHeader ? cookieHeader.split(';', 1)[0] : null, raw: text };
}

async function login(identifier, password) {
  const r = await call('/auth/login', { method: 'POST', body: { identifier, password } });
  assert.equal(r.status, 200, `login ${identifier}: ${r.status} ${r.raw}`);
  assert.ok(r.cookie, 'login sets a session cookie');
  return { cookie: r.cookie, user: r.json };
}

function registration(name, extra = {}) {
  return { fullName: `E2E ${name}`, username: `e2e_${name}_${tag}`, email: `e2e.${name}.${tag}@test.local`,
    password: PASSWORD, passwordConfirm: PASSWORD, ...extra };
}

async function register(name, extra) {
  const body = registration(name, extra);
  const r = await call('/auth/register', { method: 'POST', body });
  assert.equal(r.status, 201, `register ${name}: ${r.status} ${r.raw}`);
  return { ...body, response: r };
}

async function main() {
  const state = {};

  // ---------- 1–5: sign-up, no auto sign-in, both identifiers, empty panel ----------
  await check('1 yeni müşteri hesabı (telefonsuz) 201', async () => {
    state.a = await register('ayse');
    assert.equal(state.a.response.json.username, state.a.username);
    assert.ok(!JSON.stringify(state.a.response.json).match(/hash|password/i), 'no password data in the answer');
  });
  await check('2 üyelik oturum açmaz', async () => {
    assert.equal(state.a.response.cookie, null, 'no session cookie after sign-up');
  });
  await check('3 kullanıcı adıyla giriş (büyük harfle)', async () => {
    state.aSession = await login(state.a.username.toUpperCase(), PASSWORD);
    created.push(state.aSession.user.id);
    assert.equal(state.aSession.user.role, 'USER');
    assert.equal(state.aSession.user.username, state.a.username);
  });
  await check('4 e-posta ile giriş (büyük harfle)', async () => {
    const s = await login(state.a.email.toUpperCase(), PASSWORD);
    assert.equal(s.user.id, state.aSession.user.id);
    state.aSecond = s;   // a second device, used to check session ending after the password change
  });
  await check('5 yeni müşteri paneli boş', async () => {
    const devices = await call('/devices', { cookie: state.aSession.cookie });
    const requests = await call('/requests', { cookie: state.aSession.cookie });
    assert.deepEqual(devices.json, []);
    assert.deepEqual(requests.json, []);
    const account = await call('/account', { cookie: state.aSession.cookie });
    assert.equal(account.status, 200);
    assert.equal(account.json.phone ?? null, null, 'no phone (Gson leaves null fields out)');
    assert.ok(!('passwordHash' in account.json) && !('sessionVersion' in account.json));
  });

  // ---------- 6–16: device, request, technician, diagnosis, status, history, payment ----------
  await check('6 laptop eklendi', async () => {
    const r = await call('/devices', { method: 'POST', cookie: state.aSession.cookie,
      body: { deviceType: 'Dizüstü bilgisayar', brand: 'E2E', model: 'Laptop 14', serialNumber: `E2E-${tag}` } });
    assert.equal(r.status, 201, r.raw);
    state.deviceId = r.json.id;
  });
  await check('7 servis talebi oluşturuldu', async () => {
    const r = await call('/requests', { method: 'POST', cookie: state.aSession.cookie,
      body: { deviceId: state.deviceId, issueDescription: 'E2E: SSD görünmüyor, sistem açılmıyor.' } });
    assert.equal(r.status, 201, r.raw);
    state.requestId = r.json.id;
  });
  await check('8 otomatik teknisyen ataması', async () => {
    state.tech = await login(techLogin, techPassword);
    const r = await call(`/requests/${state.requestId}`, { cookie: state.aSession.cookie });
    assert.equal(r.json.status, 'ATANDI');
    assert.equal(r.json.technicianId, state.tech.user.id, 'only active technician (fewest open requests) gets it');
  });
  await check('9–10 teknisyen yeni talebi görüyor', async () => {
    const queue = await call('/requests', { cookie: state.tech.cookie });
    assert.ok(queue.json.some(r => r.id === state.requestId));
  });
  await check('11 Hardware Lab teşhisi kaydedildi', async () => {
    const r = await call(`/requests/${state.requestId}/diagnoses`, { method: 'PUT', cookie: state.tech.cookie,
      body: { diagnoses: [{ component: 'SSD', severity: 'HIGH', diagnosisNote: 'E2E: SSD denetleyicisi yanıt vermiyor.', repairAction: 'REPLACEMENT' }] } });
    assert.equal(r.status, 200, r.raw);
    const seen = await call(`/requests/${state.requestId}/diagnoses`, { cookie: state.aSession.cookie });
    assert.equal(seen.json.diagnoses.length, 1);
    assert.equal(seen.json.editable, false, 'customer view is read-only');
  });
  const work = (status, extra = {}) => call(`/requests/${state.requestId}/work`, { method: 'POST', cookie: state.tech.cookie,
    body: { status, diagnosis: 'SSD arızalı', repairNotes: 'SSD değiştirildi', estimatedCost: '1500', ...extra } });
  await check('12 durum ilerletildi (İNCELEMEDE → ONARIMDA)', async () => {
    assert.equal((await work('İNCELEMEDE')).status, 200);
    assert.equal((await work('ONARIMDA')).status, 200);
  });
  await check('13 gerçek servis geçmişi', async () => {
    const h = await call(`/requests/${state.requestId}/history`, { cookie: state.aSession.cookie });
    assert.equal(h.status, 200);
    assert.deepEqual(h.json.map(e => [e.previousStatus ?? null, e.newStatus]),
      [[null, 'ATANDI'], ['ATANDI', 'İNCELEMEDE'], ['İNCELEMEDE', 'ONARIMDA']]);
    assert.equal(h.json[0].actorName, 'E2E ayse');
    assert.equal(h.json[0].actorRole, 'USER');
    assert.equal(h.json[2].actorRole, 'TECHNICIAN');
    assert.ok(h.json.every(e => e.createdAt));
  });
  await check('14 onarım tamamlandı', async () => {
    const r = await work('TAMAMLANDI', { finalCost: '1750' });
    assert.equal(r.status, 200, r.raw);
    assert.equal(r.json.status, 'TAMAMLANDI');
  });
  await check('15 demo ödeme ve makbuz verisi', async () => {
    const pay = await call(`/requests/${state.requestId}/payment`, { method: 'POST', cookie: state.aSession.cookie, body: { amount: '1750' } });
    assert.equal(pay.status, 201, pay.raw);
    assert.equal(pay.json.payment.paymentStatus, 'PAID');
    assert.ok(pay.json.payment.transactionReference);
    const again = await call(`/requests/${state.requestId}/payment`, { method: 'POST', cookie: state.aSession.cookie, body: { amount: '1750' } });
    assert.notEqual(again.status, 200, 'second payment refused');
  });
  await check('16 müşteri sonucu görüyor', async () => {
    const r = await call(`/requests/${state.requestId}`, { cookie: state.aSession.cookie });
    assert.equal(r.json.status, 'TAMAMLANDI');
    assert.equal(Number(r.json.finalCost), 1750);
    const h = await call(`/requests/${state.requestId}/history`, { cookie: state.aSession.cookie });
    assert.equal(h.json.length, 4);
  });

  // ---------- 17–21: profile, login change, password, sessions ----------
  await check('17 profil (ad, telefon) güncellendi; şifre istenmedi', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: state.aSession.cookie,
      body: { fullName: 'E2E Ayşe Yılmaz', username: state.a.username, email: state.a.email, phone: '0532 123 45 67' } });
    assert.equal(r.status, 200, r.raw);
    assert.equal(r.json.phone, '+905321234567');
    assert.equal(r.json.role, 'USER');
    const me = await call('/auth/me', { cookie: state.aSession.cookie });
    assert.equal(me.json.name, 'E2E Ayşe Yılmaz', 'session name follows the profile');
  });
  await check('17b telefon kaldırıldı', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: state.aSession.cookie,
      body: { fullName: 'E2E Ayşe Yılmaz', username: state.a.username, email: state.a.email, phone: '' } });
    assert.equal(r.status, 200, r.raw);
    assert.equal(r.json.phone ?? null, null);
  });
  state.newUsername = `e2e_ayse2_${tag}`;
  state.newEmail = `e2e.ayse2.${tag}@test.local`;
  await check('18 kullanıcı adı + e-posta değişti (şifreyle)', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: state.aSession.cookie,
      body: { fullName: 'E2E Ayşe Yılmaz', username: state.newUsername.toUpperCase(), email: state.newEmail, phone: null, currentPassword: PASSWORD } });
    assert.equal(r.status, 200, r.raw);
    assert.equal(r.json.username, state.newUsername, 'stored in lower case');
    assert.equal((await call('/auth/login', { method: 'POST', body: { identifier: state.a.username, password: PASSWORD } })).status, 401, 'old username no longer works');
    await login(state.newEmail, PASSWORD);
    state.aThird = await login(state.newUsername, PASSWORD);
  });
  await check('19 şifre değişti', async () => {
    const r = await call('/account/password', { method: 'POST', cookie: state.aSession.cookie,
      body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, newPasswordConfirm: NEW_PASSWORD } });
    assert.equal(r.status, 200, r.raw);
    assert.ok(r.cookie && r.cookie !== state.aSession.cookie, 'this session gets a new id');
    state.aAfter = r.cookie;
  });
  await check('20 eski şifre geçersiz, yeni şifre geçerli', async () => {
    assert.equal((await call('/auth/login', { method: 'POST', body: { identifier: state.newUsername, password: PASSWORD } })).status, 401);
    await login(state.newUsername, NEW_PASSWORD);
  });
  await check('21 eski oturumlar geçersiz (session_version)', async () => {
    assert.equal((await call('/requests', { cookie: state.aSecond.cookie })).status, 401, 'other device ended');
    assert.equal((await call('/requests', { cookie: state.aThird.cookie })).status, 401, 'another older session ended');
    assert.equal((await call('/requests', { cookie: state.aSession.cookie })).status, 401, 'the old id of this session is gone');
    assert.equal((await call('/requests', { cookie: state.aAfter })).status, 200, 'the session that changed the password goes on');
  });

  // ---------- negative cases ----------
  state.b = await register('baris', { phone: '+49 151 23456789' });
  const bSession = await login(state.b.username, PASSWORD);
  created.push(bSession.user.id);
  const reg = (body, label) => call('/auth/register', { method: 'POST', body: { ...registration(`x${label}`), ...body } });
  await check('N1 mükerrer kullanıcı adı 409', async () => {
    const r = await reg({ username: state.b.username }, 1);
    assert.equal(r.status, 409); assert.ok(r.json.fields.username);
  });
  await check('N2 mükerrer e-posta 409', async () => {
    const r = await reg({ email: state.b.email }, 2);
    assert.equal(r.status, 409); assert.ok(r.json.fields.email);
  });
  await check('N3 büyük/küçük harfle mükerrer 409', async () => {
    const r = await reg({ username: state.b.username.toUpperCase(), email: state.b.email.toUpperCase() }, 3);
    assert.equal(r.status, 409); assert.ok(r.json.fields.username && r.json.fields.email);
  });
  await check('N4 eş zamanlı mükerrer üyelik: tek hesap', async () => {
    const body = i => ({ ...registration('yaris'), email: `e2e.yaris${i}.${tag}@test.local` });
    const answers = await Promise.all([0, 1, 2, 3, 4].map(i => call('/auth/register', { method: 'POST', body: body(i) })));
    const codes = answers.map(r => r.status).sort();
    assert.deepEqual(codes, [201, 409, 409, 409, 409], codes.join(','));
    const s = await login(`e2e_yaris_${tag}`, PASSWORD);
    created.push(s.user.id);
  });
  await check('N5 geçersiz kullanıcı adı ve e-posta 400', async () => {
    for (const username of ['ab', 'ali veli', 'ali@x', 'çağrı', '.ali', 'a'.repeat(25)]) {
      const r = await reg({ username }, 5);
      assert.equal(r.status, 400, username); assert.ok(r.json.fields.username, username);
    }
    for (const email of ['ali', 'ali@', '@x.com', 'ali@x']) {
      const r = await reg({ email }, 5);
      assert.equal(r.status, 400, email); assert.ok(r.json.fields.email, email);
    }
  });
  await check('N6 yetersiz / eşleşmeyen şifre 400', async () => {
    let r = await reg({ password: 'kisa sifre', passwordConfirm: 'kisa sifre' }, 6);
    assert.equal(r.status, 400); assert.ok(r.json.fields.password);
    r = await reg({ passwordConfirm: PASSWORD + 'x' }, 6);
    assert.equal(r.status, 400); assert.ok(r.json.fields.passwordConfirm);
    r = await reg({ password: 'aaaaaaaaaaaaaaa', passwordConfirm: 'aaaaaaaaaaaaaaa' }, 6);
    assert.equal(r.status, 400, 'repetitive password');
  });
  await check('N7 boş zorunlu alanlar 400', async () => {
    const r = await call('/auth/register', { method: 'POST', body: {} });
    assert.equal(r.status, 400);
    for (const field of ['fullName', 'username', 'email', 'password', 'passwordConfirm']) assert.ok(r.json.fields[field], field);
    assert.ok(!r.json.fields.phone, 'phone is optional');
  });
  await check('N8 telefonsuz kayıt başarılı (adım 1) ve yabancı numara kabul', async () => {
    const account = await call('/account', { cookie: bSession.cookie });
    assert.equal(account.json.phone, '+4915123456789');
  });
  await check('N9 yanlış şifre 401, aynı mesaj', async () => {
    const wrong = await call('/auth/login', { method: 'POST', body: { identifier: state.b.username, password: 'yanlış parola 123' } });
    const missing = await call('/auth/login', { method: 'POST', body: { identifier: `yok_${tag}`, password: 'yanlış parola 123' } });
    assert.equal(wrong.status, 401); assert.equal(missing.status, 401);
    assert.equal(wrong.json.message, missing.json.message, 'no hint whether the account exists');
  });
  await check('N10 tekrarlı başarısız giriş 429', async () => {
    let last;
    for (let i = 0; i < 6; i++) last = await call('/auth/login', { method: 'POST', body: { identifier: state.b.email, password: `yanlis ${i} parola` } });
    assert.equal(last.status, 429, `got ${last.status}`);
    const blockedEvenIfRight = await call('/auth/login', { method: 'POST', body: { identifier: state.b.email, password: PASSWORD } });
    assert.equal(blockedEvenIfRight.status, 429, 'blocked for a short while');
  });
  await check('N11 oturumsuz profil erişimi 401', async () => {
    assert.equal((await call('/account')).status, 401);
    assert.equal((await call('/account/profile', { method: 'PUT', body: { fullName: 'x' } })).status, 401);
    assert.equal((await call('/account/password', { method: 'POST', body: {} })).status, 401);
  });
  await check('N12 başka kullanıcının profilini değiştirme (id alanı reddedilir)', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: bSession.cookie,
      body: { id: String(state.aSession.user.id), fullName: 'Hack', username: state.b.username, email: state.b.email } });
    assert.equal(r.status, 400, r.raw);
    const a = await call('/account', { cookie: state.aAfter });
    assert.equal(a.json.fullName, 'E2E Ayşe Yılmaz');
  });
  await check('N13 TECHNICIAN/ADMIN rolüyle üyelik reddedilir', async () => {
    for (const role of ['TECHNICIAN', 'ADMIN']) {
      const r = await call('/auth/register', { method: 'POST', body: { ...registration(`rol${role.toLowerCase()}`), role } });
      assert.equal(r.status, 400, role);
      const signIn = await call('/auth/login', { method: 'POST', body: { identifier: `e2e_rol${role.toLowerCase()}_${tag}`, password: PASSWORD } });
      assert.equal(signIn.status, 401, 'no account was created');
    }
  });
  await check('N14 profil üzerinden rol değiştirme reddedilir', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: bSession.cookie,
      body: { fullName: 'E2E baris', username: state.b.username, email: state.b.email, role: 'TECHNICIAN' } });
    assert.equal(r.status, 400);
    assert.equal((await call('/account', { cookie: bSession.cookie })).json.role, 'USER');
    assert.equal((await call('/requests/1/work', { method: 'POST', cookie: bSession.cookie, body: { status: 'ONARIMDA' } })).status, 403);
  });
  await check('N15 yanlış mevcut şifreyle hassas profil değişikliği', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: bSession.cookie,
      body: { fullName: 'E2E baris', username: `e2e_baris2_${tag}`, email: state.b.email, currentPassword: 'yanlış parola 999' } });
    assert.equal(r.status, 400); assert.ok(r.json.fields.currentPassword);
    const missing = await call('/account/profile', { method: 'PUT', cookie: bSession.cookie,
      body: { fullName: 'E2E baris', username: state.b.username, email: `e2e.baska.${tag}@test.local` } });
    assert.equal(missing.status, 400); assert.ok(missing.json.fields.currentPassword, 'e-mail change also asks for the password');
  });
  await check('N16 yanlış mevcut şifreyle parola değiştirme', async () => {
    const r = await call('/account/password', { method: 'POST', cookie: bSession.cookie,
      body: { currentPassword: 'yanlış parola 999', newPassword: NEW_PASSWORD, newPasswordConfirm: NEW_PASSWORD } });
    assert.equal(r.status, 400); assert.ok(r.json.fields.currentPassword);
  });
  await check('N17 başka müşterinin verilerine erişim 404', async () => {
    assert.equal((await call(`/requests/${state.requestId}`, { cookie: bSession.cookie })).status, 404);
    assert.equal((await call(`/requests/${state.requestId}/history`, { cookie: bSession.cookie })).status, 404);
    assert.equal((await call(`/requests/${state.requestId}/payment`, { cookie: bSession.cookie })).status, 404);
    assert.equal((await call(`/requests/${state.requestId}/diagnoses`, { cookie: bSession.cookie })).status, 404);
    const r = await call('/requests', { method: 'POST', cookie: bSession.cookie, body: { deviceId: state.deviceId, issueDescription: 'başkasının cihazı' } });
    assert.equal(r.status, 403, 'cannot open a request for another customer device');
    assert.equal((await call('/devices', { cookie: bSession.cookie })).json.length, 0);
  });
  await check('N18 çıkıştan sonra korumalı API 401', async () => {
    const s = await login(state.newUsername, NEW_PASSWORD);
    assert.equal((await call('/auth/logout', { method: 'POST', cookie: s.cookie })).status, 200);
    assert.equal((await call('/account', { cookie: s.cookie })).status, 401);
  });
  await check('N19 şifre değişiminden önceki oturumla erişim 401', async () => {
    assert.equal((await call('/account', { cookie: state.aSecond.cookie })).status, 401);
  });
  await check('N20 CSRF başlığı olmadan değişiklik 403', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: bSession.cookie, csrf: false,
      body: { fullName: 'CSRF', username: state.b.username, email: state.b.email } });
    assert.equal(r.status, 403);
  });
  await check('N21 XSS içeren ad metin olarak saklanır', async () => {
    const r = await call('/account/profile', { method: 'PUT', cookie: bSession.cookie,
      body: { fullName: '<img src=x onerror=alert(1)>', username: state.b.username, email: state.b.email } });
    assert.equal(r.status, 200);
    assert.equal(r.json.fullName, '<img src=x onerror=alert(1)>', 'stored as plain text; React escapes it when shown');
  });
  await check('N22 SQL enjeksiyonu girişte etkisiz', async () => {
    const r = await call('/auth/login', { method: 'POST', body: { identifier: "' OR '1'='1", password: "' OR '1'='1" } });
    assert.equal(r.status, 401);
  });

  const failed = results.filter(row => row[0] !== 'ok');
  results.forEach(row => console.log(row.join(' | ')));
  console.log(JSON.stringify({ result: failed.length ? 'failed' : 'passed', passed: results.length - failed.length, failed: failed.length,
    tag, createdUserIds: [...new Set(created)] }, null, 2));
  if (failed.length) process.exitCode = 1;
}

main().catch(error => {
  console.error(error);
  console.log(JSON.stringify({ result: 'error', tag, createdUserIds: created }));
  process.exitCode = 1;
});
