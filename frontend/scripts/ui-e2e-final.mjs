/*
 * The 34-step end-to-end delivery scenario in a clean, extension-free headless Edge/Chrome against the real
 * backend: a new customer signs up, registers a laptop and opens a request; the administrator creates a
 * technician and assigns the request; the technician records a Hardware Lab diagnosis and completes the
 * repair; the customer sees the result, makes the demo payment, edits the profile and changes the password;
 * logo navigation from every section; workshop sign-in for all three roles and the four robot forms.
 *
 * It WRITES data (accounts "qa_e2e_<tag>", "qa_e2e_t_<tag>", one device, one request, one payment, audit
 * rows). Accounts cannot be deleted, so run it only against Tomcat started on a TEST database.
 *
 *   DEMO_ADMIN_PASSWORD=... node frontend/scripts/ui-e2e-final.mjs
 *   UI_SHOTS=C:/temp/e2e node frontend/scripts/ui-e2e-final.mjs      (screenshots of key steps)
 */
import { launch, HELPERS } from './cdp.mjs';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';

const BASE = process.env.UI_BASE || 'http://localhost:5173/';
const SHOTS = process.env.UI_SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const ADMIN_PW = process.env.DEMO_ADMIN_PASSWORD;
if (!ADMIN_PW) throw new Error('Set DEMO_ADMIN_PASSWORD.');
const tag = randomBytes(3).toString('hex');
const CUSTOMER = { fullName: `Ece Test ${tag}`, username: `qa_e2e_${tag}`, email: `qa_e2e_${tag}@example.test` };
const TECH = { fullName: `Kaan Teknik ${tag}`, username: `qa_e2e_t_${tag}`, email: `qa_e2e_t_${tag}@example.test` };
const PW1 = `E2e-${randomBytes(6).toString('base64url')}-ilk1`;
const PW2 = `E2e-${randomBytes(6).toString('base64url')}-yeni2`;
const TECH_PW = `E2e-${randomBytes(6).toString('base64url')}-tek3`;
const SERIAL = `QA-E2E-${tag}`.toUpperCase();

const page = await launch({ port: 9351 });
const results = [];
let step = 0;
const run = code => page.eval(HELPERS + code);
const waitFor = (expression, timeout = 10000, label = expression) => page.waitFor(`(() => { ${HELPERS} return (${expression}); })()`, timeout, label);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = async name => { if (SHOTS) await page.shot(`${SHOTS}/${String(step).padStart(2, '0')}-${name}.png`); };
const assert = (value, message) => { if (!value) throw new Error(message); };
let stop = false;
async function check(name, fn, { critical = true } = {}) {
  step++;
  if (stop) { results.push(['SKIP', step, name, 'an earlier critical step failed']); return; }
  try { await fn(); results.push(['ok', step, name]); }
  catch (error) { results.push(['FAIL', step, name, error.message.split('\n')[0]]); await shot('fail'); if (critical) stop = true; }
}
const api = (path, method = 'GET', body) => run(`const r = await fetch('/api${path}', { method: '${method}', credentials: 'same-origin',
  headers: { 'X-BARBEL-Request': '1', 'Content-Type': 'application/json' }${body ? `, body: JSON.stringify(${JSON.stringify(body)})` : ''} });
  let json = null; try { json = await r.json(); } catch {} return { status: r.status, json };`);
const nav = label => run(`byText('.side-nav button', ${JSON.stringify(label)}).click();`);
async function fresh(width = 1366, height = 900) {
  await page.size(width, height);
  await page.goto(BASE);
  await run(`localStorage.setItem('servis-masasi-theme', 'dark'); localStorage.removeItem('barbel-robot-collapsed');`);
  await page.goto(BASE);
  await waitFor(`$('.auth-switch') || $('.app-frame')`);
}
async function uiSignOut() {
  await run(`$('.logout-link').click();`);
  await waitFor(`$('.auth-switch')`, 8000, 'sign-in page after sign-out');
}
async function uiSignIn(shortcut, identifier, password) {
  if (shortcut) { await run(`byText('.robot-action', ${JSON.stringify(shortcut)}).click();`); await sleep(150); }
  await run(`const f = $('.login-form'); setValue(f.elements.identifier, ${JSON.stringify(identifier)}); setValue(f.elements.password, ${JSON.stringify(password)}); f.requestSubmit();`);
  await waitFor(`$('.app-frame .profile')`, 10000, 'signed in');
}
const requestNumber = id => `SR-${String(id).padStart(4, '0')}`;
let requestId, assignedAtStart;

try {
  // ---------- customer ----------
  await check('BARBEL giriş ekranı açılır', async () => {
    await fresh();
    await run(`await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-BARBEL-Request': '1' } }).catch(() => {});`);
    await fresh();
    assert(await run(`return !!$('.login-form') && !!$('.auth-switch') && !!$('.barbel-robot');`), 'sign-in page');
    await shot('login');
  });
  await check('Yeni müşteri hesabı oluşturulur (giriş ekranına döner, otomatik giriş yok)', async () => {
    await run(`byText('.robot-action', 'Hesap oluştur').click();`);
    await waitFor(`$('.auth-register')`);
    await run(`fill($('.auth-register'), ${JSON.stringify({ ...CUSTOMER, phone: '', password: PW1, passwordConfirm: PW1 })}); $('.auth-register').requestSubmit();`);
    await waitFor(`$('.login-form [name=identifier]')?.value === ${JSON.stringify(CUSTOMER.username)}`, 10000, 'back on sign-in with the username');
    assert((await api('/auth/me')).status === 401, 'signed in automatically');
  });
  await check('Kullanıcı adı ile giriş yapılır', async () => {
    await run(`const f = $('.login-form'); setValue(f.elements.password, ${JSON.stringify(PW1)}); f.requestSubmit();`);
    await waitFor(`$('.app-frame .profile')`, 10000, 'signed in');
    const me = (await api('/auth/me')).json;
    assert(me.username === CUSTOMER.username && me.role === 'USER', JSON.stringify(me));
  });
  await check('Müşteri ana sayfası: kişisel karşılama, 4 kart, maskot', async () => {
    await waitFor(`$('.home-user .home-card')`, 8000, 'customer home');
    const state = await run(`return { h: $('.home-hero h1').textContent, cards: $$('.home-card strong').map(e => e.textContent).join(), mascot: !!$('.home-mascot') };`);
    assert(state.h.includes('Ece') && state.cards === 'Cihazlarım,Servis Taleplerim,Donanım Lab,Hesabım' && state.mascot, JSON.stringify(state));
    await shot('customer-home');
  });
  await check('Cihazlarım kartından yeni laptop eklenir', async () => {
    await run(`byText('.home-card', 'Cihazlarım').click();`);
    await waitFor(`$('#device-form-type')`, 8000, 'device form');
    await run(`setValue($('#device-form-type').form.elements.brand, 'Taslak');`);
    await sleep(100);
    await run(`$('.sidebar .brand').focus();`);
    await page.key('Enter', 'Enter', '\r');
    await waitFor(`$('dialog.confirm-dialog[open]')`, 3000, 'device draft warning');
    await run(`byText('dialog.confirm-dialog button', 'Sayfada kal').click();`);
    assert(await run(`return $('#device-form-type').form.elements.brand.value === 'Taslak';`), 'device draft lost');
    await run(`const f = $('#device-form-type').form; fill(f, { deviceType: 'Dizüstü bilgisayar', brand: 'Lenovo', model: 'ThinkPad E14 E2E', serialNumber: ${JSON.stringify(SERIAL)} }); f.requestSubmit();`);
    await waitFor(`byText('.device-row', ${JSON.stringify(SERIAL)})`, 8000, 'device listed');
  });
  await check('Servis talebi oluşturulur', async () => {
    await run(`const f = $('.request-create form'); const s = f.elements.deviceId; const o = [...s.options].find(o => o.textContent.includes(${JSON.stringify(SERIAL)}));
      setValue(s, o.value); setValue(f.elements.issueDescription, 'Ekran açılmıyor, fan sesi geliyor. Uçtan uca test talebi.'); f.requestSubmit();`);
    await waitFor(`$('#toast-region .toast')`, 8000, 'toast');
    const mine = (await api('/requests')).json.filter(r => r.serialNumber === SERIAL);
    assert(mine.length === 1, 'request count ' + mine.length);
    requestId = mine[0].id;
  });
  await check('Talep otomatik olarak aktif bir teknisyene atanır (durum Atandı)', async () => {
    const item = (await api(`/requests/${requestId}`)).json;
    assert(item.status === 'ATANDI' && item.technicianName, JSON.stringify(item));
    assignedAtStart = item.technicianName;
    await nav('Servis taleplerim');
    await waitFor(`byText('.row-open, tr, .request-row', ${JSON.stringify(requestNumber(requestId))}) || byText('body *', ${JSON.stringify(requestNumber(requestId))})`, 8000, 'request listed');
  });
  await check('Müşteri hesabından çıkış yapılır', async () => { await uiSignOut(); });

  // ---------- administrator ----------
  await check('Yönetici hesabıyla giriş ("Yönetici girişi" kısayolu, aynı form)', async () => {
    await uiSignIn('Yönetici girişi', 'barbel_yonetici', ADMIN_PW);
    assert((await api('/auth/me')).json.role === 'ADMIN', 'role');
  });
  await check('Yönetici ana sayfası: yönetim kartları ve kalkan rozetli maskot', async () => {
    await waitFor(`$('.home-admin .home-card')`, 8000, 'admin home');
    const state = await run(`return { cards: $$('.home-card strong').map(e => e.textContent), badge: !!$('.home-mascot .mascot-badge') };`);
    assert(['Müşteri Yönetimi', 'Teknisyen Yönetimi', 'Servis Yönetimi', 'Sistem İstatistikleri'].every(c => state.cards.includes(c)) && state.badge, JSON.stringify(state));
    await shot('admin-home');
  });
  await check('Yeni müşteri ve servis talebi görüntülenir; otomatik atama en az işi olan teknisyene yapılmış', async () => {
    await nav('Müşteriler');
    await waitFor(`$('.table-panel table')`, 8000, 'customers');
    await run(`setValue($('.search-field input'), ${JSON.stringify(CUSTOMER.username)});`);
    await waitFor(`$$('.table-panel tbody tr').length === 1`, 5000, 'search result');
    await run(`$('.table-panel tbody .row-open').click();`);
    await waitFor(`$('.account-card input[name=fullName]') && $('.device-row')`, 8000, 'customer detail');
    const text = await run(`return $('.content').textContent;`);
    assert(text.includes(SERIAL) && text.includes(requestNumber(requestId)), 'device or request missing in the detail');
    const stats = (await api('/admin/stats')).json;
    const active = stats.workload.filter(w => w.active);
    const chosen = active.find(w => w.name === assignedAtStart);
    assert(chosen && active.every(w => chosen.open - 1 <= w.open || w === chosen), 'not the least busy technician: ' + JSON.stringify(active));
    await nav('Servisler');
    await waitFor(`$('.admin-filters')`, 8000, 'services');
    await run(`setValue($('.admin-filters .search-field input'), ${JSON.stringify(requestNumber(requestId))});`);
    await waitFor(`$$('.table-panel tbody tr').length === 1`, 5000, 'request in services');
  });
  await check('Test teknisyen hesabı oluşturulur', async () => {
    await nav('Teknisyenler');
    await waitFor(`byText('button', 'Yeni teknisyen ekle')`, 8000, 'technicians');
    await run(`byText('button', 'Yeni teknisyen ekle').click();`);
    await run(`const f = byText('.panel form', 'Yeni teknisyen'); fill(f, ${JSON.stringify({ ...TECH, password: TECH_PW, passwordConfirm: TECH_PW })}); f.requestSubmit();`);
    await waitFor(`byText('#toast-region .toast', 'Teknisyen hesabı oluşturuldu')`, 8000, 'created toast');
    await waitFor(`byText('.table-panel tbody td', ${JSON.stringify(TECH.fullName)})`, 8000, 'listed');
  });
  await check('Servis talebi yeni teknisyene atanır (onay penceresi, geçmiş notu)', async () => {
    await nav('Servisler');
    await waitFor(`$('.admin-filters')`, 8000, 'services');
    await run(`setValue($('.admin-filters .search-field input'), ${JSON.stringify(requestNumber(requestId))});`);
    await waitFor(`$$('.table-panel tbody tr').length === 1`, 5000, 'one request');
    await run(`$('.table-panel tbody .row-open').click();`);
    await waitFor(`$('.admin-assign select')?.options.length > 1`, 8000, 'assign control');
    await run(`const s = $('.admin-assign select'); const o = [...s.options].find(o => o.textContent.startsWith(${JSON.stringify(TECH.fullName)})); setValue(s, o.value);`);
    await run(`byText('.admin-assign button', 'Yeniden ata').click();`);
    await waitFor(`$('dialog.confirm-dialog[open]')`, 3000, 'confirm');
    await run(`byText('dialog.confirm-dialog button', 'Ata').click();`);
    await waitFor(`$('.admin-assign')?.textContent.includes(${JSON.stringify(TECH.fullName)})`, 8000, 'new technician shown');
    await waitFor(`$$('.activity li p').some(p => p.textContent.includes('Yönetici ataması') && p.textContent.includes(${JSON.stringify(TECH.fullName)}))`, 8000, 'history note');
    assert((await api(`/requests/${requestId}`)).json.status === 'ATANDI', 'status must not change');
    await shot('admin-assigned');
  });
  await check('Yönetim işlem geçmişi: teknisyen oluşturma ve atama kayıtları, gizli bilgi yok', async () => {
    await nav('İşlem geçmişi');
    await waitFor(`$('.table-panel tbody tr')`, 8000, 'audit rows');
    const text = await run(`return $('.table-panel').textContent;`);
    assert(text.includes('Teknisyen hesabı oluşturuldu') && text.includes(TECH.username), 'technician creation missing');
    assert(text.includes('teknisyen atandı') && text.includes(requestNumber(requestId)), 'assignment missing');
    assert(!text.includes(TECH_PW) && !/pbkdf2|hash/i.test(text), 'secret in the audit log');
    await uiSignOut();
  });

  // ---------- technician ----------
  await check('Teknisyen hesabıyla giriş yapılır', async () => {
    await uiSignIn('Teknisyen girişi', TECH.username, TECH_PW);
    assert((await api('/auth/me')).json.role === 'TECHNICIAN', 'role');
  });
  await check('Teknisyen ana sayfası: İş Kuyruğu, Servis Talepleri, Donanım Lab, Hesabım', async () => {
    await waitFor(`$('.home-technician .home-card')`, 8000, 'technician home');
    const cards = await run(`return $$('.home-card strong').map(e => e.textContent).join();`);
    assert(cards === 'İş Kuyruğu,Servis Talepleri,Donanım Lab,Hesabım', cards);
  });
  await check('Atanan servis talebi iş kuyruğunda açılır', async () => {
    await run(`byText('.home-card', 'İş Kuyruğu').click();`);
    await waitFor(`$('.page-heading h1')?.textContent === 'İş kuyruğu' && $('.row-open')`, 8000, 'queue');
    assert(await run(`return $$('.row-open').length === 1;`), 'new technician must have exactly one open job');
    await run(`$('.row-open').click();`);
    await waitFor(`$('.work-form')`, 8000, 'work form');
    assert(await run(`return $('.detail-title').textContent.includes(${JSON.stringify(SERIAL)});`), 'wrong request');
  });
  await check('Hardware Lab üzerinden arıza teşhisi eklenir (RAM, yüksek, değişim)', async () => {
    await waitFor(`byText('.diagnosis-summary button', 'Donanım Arıza Tespiti')`, 8000, 'lab button');
    await run(`byText('.diagnosis-summary button', 'Donanım Arıza Tespiti').click();`);
    await waitFor(`$('dialog.hardware-dialog[open] .lab-parts [data-part=RAM]')`, 20000, 'lab dialog');
    await run(`$('dialog.hardware-dialog .lab-parts [data-part=RAM]').click();`);
    await waitFor(`$('dialog.hardware-dialog .lab-inspector select[name=severity]')`, 5000, 'inspector');
    await run(`const i = $('dialog.hardware-dialog .lab-inspector'); setValue(i.querySelector('[name=severity]'), 'HIGH');
      setValue(i.querySelector('[name=diagnosisNote]'), 'Bellek testinde hata görüldü; modül değiştirilecek.'); setValue(i.querySelector('[name=repairAction]'), 'REPLACEMENT');`);
    await waitFor(`$('dialog.hardware-dialog .save-diagnoses') && !$('dialog.hardware-dialog .save-diagnoses').disabled`, 3000, 'save enabled');
    await shot('lab-draft');
    await run(`$('dialog.hardware-dialog .save-diagnoses').click();`);
    await waitFor(`byText('dialog.hardware-dialog[open] .toast-region-modal .toast', 'Donanım tespitleri kaydedildi.')`, 8000, 'saved notice');
    assert(await run(`const toast = $('dialog.hardware-dialog .toast');
      const r = toast.getBoundingClientRect();
      return toast.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));`), 'modal toast covered');
    const saved = (await api(`/requests/${requestId}/diagnoses`)).json;
    assert(saved.diagnoses.length === 1 && saved.diagnoses[0].component === 'RAM' && saved.diagnoses[0].severity === 'HIGH', JSON.stringify(saved));
    await run(`$('dialog.hardware-dialog .lab-close').click();`);
    await waitFor(`!$('dialog.hardware-dialog[open]')`, 5000, 'lab closed');
  });
  const work = async (values, expectStatus) => {
    await run(`const f = $('.work-form'); for (const [k, v] of Object.entries(${JSON.stringify(values)})) setValue(f.elements[k], v); f.requestSubmit();`);
    await waitFor(`$('.work-form') && $('.work-form').getAttribute('aria-busy') !== 'true'`, 8000, 'saved');
    for (let i = 0; i < 40 && (await api(`/requests/${requestId}`)).json.status !== expectStatus; i++) await sleep(200);
    const item = (await api(`/requests/${requestId}`)).json;
    assert(item.status === expectStatus, `status ${item.status}, expected ${expectStatus}`);
    return item;
  };
  await check('Servis durumu ilerletilir: Atandı → İncelemede → Onarımda', async () => {
    await work({ status: 'İNCELEMEDE', diagnosis: 'RAM modülü arızalı, bellek testi başarısız.', estimatedCost: '750' }, 'İNCELEMEDE');
    await work({ status: 'ONARIMDA', repairNotes: 'Yeni RAM modülü takılıyor.' }, 'ONARIMDA');
  });
  await check('Onarım tamamlanır (durum Tamamlandı)', async () => {
    const item = await work({ status: 'TAMAMLANDI', repairNotes: 'RAM modülü değiştirildi, testler başarılı.', finalCost: '850' }, 'TAMAMLANDI');
    assert(item.repairNotes.includes('değiştirildi'), 'repair notes');
  });
  await check('Onarım ücreti belirlenir (nihai 850 ₺, tahmini 750 ₺; tamamlama ile aynı kayıtta)', async () => {
    const item = (await api(`/requests/${requestId}`)).json;
    assert(Number(item.finalCost) === 850 && Number(item.estimatedCost) === 750, JSON.stringify(item));
  });
  await check('Servis geçmişi: atama değişikliği ve üç durum geçişi sıralı', async () => {
    await waitFor(`$$('.activity li').length >= 4`, 8000, 'history rows');
    const history = (await api(`/requests/${requestId}/history`)).json;
    const statuses = history.map(h => h.newStatus);
    assert(['İNCELEMEDE', 'ONARIMDA', 'TAMAMLANDI'].every(s => statuses.includes(s)), JSON.stringify(statuses));
    assert(history.some(h => h.note?.startsWith('Yönetici ataması')), 'assignment event');
    await shot('technician-history');
    await uiSignOut();
  });

  // ---------- customer again ----------
  await check('Müşteri hesabıyla yeniden giriş yapılır', async () => { await uiSignIn(null, CUSTOMER.username, PW1); });
  await check('Gerçek teşhis ve servis durumu müşteriye görünür', async () => {
    await nav('Servis taleplerim');
    await waitFor(`$('.row-open')`, 8000, 'request rows');
    await run(`$$('.row-open').find(b => b.closest('tr, .request-row, li, div').textContent.includes(${JSON.stringify(requestNumber(requestId))}))?.click() ?? $('.row-open').click();`);
    await waitFor(`$('.detail-main') && byText('.diagnosis-summary p', '1 bileşen için tespit kaydedildi')`, 8000, 'detail with diagnosis');
    const text = await run(`return $('.detail-main').textContent;`);
    assert(text.includes('RAM modülü arızalı') && text.includes('Tamamlandı'), 'detail content');
    assert(!(await run(`return !!$('.work-form');`)), 'customer sees the technician form');
    await run(`byText('.diagnosis-summary button', '3D Arızayı Görüntüle').click();`);
    await waitFor(`byText('dialog.hardware-dialog[open] .lab-parts button', 'RAM')`, 20000, 'read-only lab');
    assert(!(await run(`return !!$('dialog.hardware-dialog .save-diagnoses');`)), 'customer can edit diagnoses');
    await run(`$('dialog.hardware-dialog .lab-close').click();`);
    await waitFor(`!$('dialog.hardware-dialog[open]')`, 5000, 'lab closed');
  });
  await check('Demo ödeme ve makbuz akışı (850 ₺, makbuz penceresi)', async () => {
    await waitFor(`byText('.activity button', 'Demo Ödeme Yap')`, 8000, 'pay button');
    await run(`byText('.activity button', 'Demo Ödeme Yap').click();`);
    await waitFor(`byText('.activity dialog[open] button', 'Demoyu onayla')`, 3000, 'confirm');
    await run(`byText('.activity dialog[open] button', 'Demoyu onayla').click();`);
    await waitFor(`byText('.activity strong', 'Ödendi')`, 8000, 'paid');
    const { payment } = (await api(`/requests/${requestId}/payment`)).json;
    assert(payment?.serviceRequestId === requestId && payment.paymentMethod === 'DEMO', 'wrong payment');
    assert(payment.paymentStatus === 'PAID' && Number(payment.amount) === 850, JSON.stringify(payment));
    await run(`$('.receipt-open').click();`);
    await waitFor(`$('dialog.receipt[open]')`, 3000, 'receipt');
    const receipt = await run(`return $('dialog.receipt').textContent;`);
    assert(receipt.includes(SERIAL) && receipt.includes('DEMO') && receipt.includes(TECH.fullName), 'receipt content');
    await shot('receipt');
    await run(`byText('dialog.receipt button', 'Kapat').click();`);
  });
  await check('Profil bilgileri güncellenir (ad ve telefon)', async () => {
    await nav('Hesabım');
    await waitFor(`$('.account-form [name=fullName]')`);
    await run(`fill($$('.account-form')[0], { fullName: 'Ece Güncel ${tag}', phone: '0532 000 11 22' }); $$('.account-form')[0].requestSubmit();`);
    await waitFor(`$('.profile strong').textContent === 'Ece Güncel ${tag}'`, 8000, 'sidebar name');
  });
  await check('Bildirim destek robotunun altında kalmaz', async () => {
    await waitFor(`$('#toast-region .toast')`, 5000, 'toast');
    const state = await run(`const t = $('#toast-region .toast'), s = $('.support-trigger');
      return { covered: overlap(t, s), toast: Number(getComputedStyle($('#toast-region')).zIndex), support: Number(getComputedStyle($('.support-assistant')).zIndex) };`);
    assert(!state.covered && state.toast > state.support, JSON.stringify(state));
    await shot('toast');
  });
  await check('Değişiklik yokken "Profili kaydet" pasif, spinner yok', async () => {
    const b = await run(`const b = byText('.account-form button', 'Profili kaydet'); return { disabled: b.disabled, busy: b.getAttribute('aria-busy'), spinner: !!b.querySelector('.button-spinner'),
      after: getComputedStyle(b, '::after').content, hint: !!$('.dirty-hint') };`);
    assert(b.disabled && b.busy !== 'true' && !b.spinner && ['none', 'normal'].includes(b.after) && !b.hint, JSON.stringify(b));
  });
  await check('Şifre değiştirilir', async () => {
    await run(`fill($$('.account-form')[1], { currentPassword: ${JSON.stringify(PW1)}, newPassword: ${JSON.stringify(PW2)}, newPasswordConfirm: ${JSON.stringify(PW2)} }); $$('.account-form')[1].requestSubmit();`);
    await waitFor(`$$('.account-form')[1].querySelector('.account-status.ok')?.textContent.includes('değiştirildi')`, 8000, 'password changed');
  });
  await check('Eski şifreyle giriş başarısız (401)', async () => {
    await uiSignOut();
    await run(`const f = $('.login-form'); setValue(f.elements.identifier, ${JSON.stringify(CUSTOMER.username)}); setValue(f.elements.password, ${JSON.stringify(PW1)}); f.requestSubmit();`);
    await waitFor(`$('.login-feedback-error')`, 8000, 'error message');
    assert(!(await run(`return !!$('.app-frame');`)) && (await api('/auth/me')).status === 401, 'signed in with the old password');
  });
  await check('Yeni şifreyle giriş yapılır', async () => { await uiSignIn(null, CUSTOMER.username, PW2); });
  await check('Her bölümden logo ile ana sayfaya dönülür (müşteri, teknisyen, yönetici)', async () => {
    const roundTrip = async role => {
      const labels = await run(`return $$('.side-nav button > span').map(b => b.textContent.trim()).filter(t => t && !/Ana sayfa|Donanım/.test(t));`);
      assert(labels.length >= 2, role + ' nav ' + labels);
      for (const label of labels) {
        await run(`byText('.side-nav button', ${JSON.stringify(label)}).click();`);
        await waitFor(`!$('.home-hero')`, 5000, `${role}: ${label} opened`);
        await run(`window.__stay = 1; $('.sidebar .brand').focus();`);
        await page.key('Enter', 'Enter', '\r');
        await waitFor(`$('.home-hero')`, 5000, `${role}: logo from ${label}`);
        assert(await run(`return window.__stay === 1;`), 'page reloaded');
      }
      return labels.length;
    };
    const counts = [await roundTrip('müşteri')];
    await uiSignOut(); await uiSignIn('Teknisyen girişi', TECH.username, TECH_PW); counts.push(await roundTrip('teknisyen'));
    await uiSignOut(); await uiSignIn('Yönetici girişi', 'barbel_yonetici', ADMIN_PW); counts.push(await roundTrip('yönetici'));
    await uiSignOut();
    console.log('logo round trips (customer, technician, admin):', counts.join(', '));
  });

  // ---------- workshop ----------
  const forms = {};
  const workshopSignIn = async (button, identifier, password, role) => {
    if (await run(`return !!$('.workshop-view');`)) {
      await run(`byText('.scene-bar button', 'Klasik Görünüme Dön').click();`);
      await waitFor(`$('.app-frame .profile')`, 8000, 'classic');
      await uiSignOut();
    }
    await fresh();
    await run(`byText('.robot-action', 'Atölyeyi keşfet').click();`);
    await waitFor(`$('.robot-balloon:not([hidden]) .robot-balloon-card')`, 30000, 'workshop balloon');
    forms.GUEST = await run(`return $('.robot-balloon-card').getAttribute('aria-label');`);
    await run(`byText('.robot-balloon button', ${JSON.stringify(button)}).click();`);
    await waitFor(`$('dialog.workshop-signin[open] .login-form')`, 5000, 'sign-in dialog');
    await run(`const f = $('dialog .login-form'); setValue(f.elements.identifier, ${JSON.stringify(identifier)}); setValue(f.elements.password, ${JSON.stringify(password)}); f.requestSubmit();`);
    await waitFor(`$('.workshop-view.workshop-${role.toLowerCase()}') && !$('dialog.workshop-signin[open]')`, 10000, role + ' inside the workshop');
    await waitFor(`$('.robot-balloon-card')?.getAttribute('aria-label') !== ${JSON.stringify(forms.GUEST)}`, 8000, 'robot form changed');
    forms[role] = await run(`return $('.robot-balloon-card').getAttribute('aria-label');`);
    await sleep(1500);
    await shot('workshop-' + role.toLowerCase());
  };
  await check('Atölyeden müşteri, teknisyen ve yönetici girişleri ayrı ayrı', async () => {
    const webgl = await run(`return !!document.createElement('canvas').getContext('webgl2');`);
    assert(webgl, 'WebGL 2 is not available in this browser');
    await workshopSignIn('Kullanıcı girişi', CUSTOMER.username, PW2, 'USER');
    assert(await run(`return $('.station-map [data-station=admin]').getAttribute('aria-disabled') === 'true';`), 'admin desk must be locked for the customer');
    await workshopSignIn('Teknisyen girişi', TECH.username, TECH_PW, 'TECHNICIAN');
    await workshopSignIn('Yönetici girişi', 'barbel_yonetici', ADMIN_PW, 'ADMIN');
  });
  await check('Dört robot formu ve yönetim istasyonu', async () => {
    assert(forms.GUEST === 'Barbel Robot' && forms.USER === 'Müşteri Barbel' && forms.TECHNICIAN === 'Teknisyen Barbel' && forms.ADMIN === 'Yönetici Barbel', JSON.stringify(forms));
    await run(`$('.station-map [data-station=admin]').click();`);
    await waitFor(`$('.station-panel .admin-tabs') && $$('.station-panel .admin-metric').length === 8`, 10000, 'admin desk panel');
    await shot('admin-desk');
    await run(`byText('.station-panel button', 'Atölyeye dön').click();`);
    await waitFor(`!$('.station-panel')`, 5000, 'back in the workshop');
    await run(`byText('.scene-bar button', 'Klasik Görünüme Dön').click();`);
    await waitFor(`$('.app-frame .profile')`, 8000, 'classic');
    await uiSignOut();
  });
} finally {
  const appErrors = page.logs.filter(l => !/status of 40[01349]|429|THREE\.Clock/.test(l.text));
  results.forEach(r => console.log(r.join(' | ')));
  console.log('console (filtered):', JSON.stringify(appErrors, null, 1));
  console.log('reading \'id\':', page.logs.some(l => l.text.includes("reading 'id'")));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(JSON.stringify({ result: failed ? 'failed' : 'passed', steps: results.length, passed: results.length - failed, failed, tag, requestId, profile: page.profile }));
  await page.close();
  if (failed) process.exitCode = 1;
}
