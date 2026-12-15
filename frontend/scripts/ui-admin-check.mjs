/*
 * Browser check of the final-release features in a clean headless Edge/Chrome: role home pages, logo
 * navigation, the unsaved-changes guard, the save button states, the toast stack beside the support robot,
 * the administrator panel (customers, technicians, services, devices, payments, audit), Admin Barbel and
 * the workshop administrator desk, plus layout at six widths in both themes.
 * It WRITES data through the real API (accounts "qa_ui_<tag>", one device, one request, one reassignment,
 * audit rows). Run it only against Tomcat started on a TEST database.
 *
 *   DEMO_ADMIN_PASSWORD=... DEMO_USER_PASSWORD=... DEMO_TECH_PASSWORD=... node frontend/scripts/ui-admin-check.mjs
 */
import { launch, HELPERS } from './cdp.mjs';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';

const BASE = process.env.UI_BASE || 'http://localhost:5173/';
const SHOTS = process.env.UI_SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const need = name => { const v = process.env[name]; if (!v) throw new Error(`Set ${name}`); return v; };
const ADMIN_PW = need('DEMO_ADMIN_PASSWORD'), USER_PW = need('DEMO_USER_PASSWORD'), TECH_PW = need('DEMO_TECH_PASSWORD');
const tag = randomBytes(3).toString('hex');
const QA_PW = `Qa-${randomBytes(8).toString('base64url')}9!`;
const results = [];
const page = await launch();
const shot = async name => { if (SHOTS) await page.shot(`${SHOTS}/${name}.png`); };
const run = code => page.eval(HELPERS + code);
// waitFor expressions may use the page helpers (byText, $, ...).
const waitFor = (expression, timeout, label = expression) => page.waitFor(`(() => { ${HELPERS} return (${expression}); })()`, timeout, label);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function check(name, fn) {
  try { await fn(); results.push(['ok', name]); }
  catch (error) { results.push(['FAIL', name, error.message.split('\n')[0]]); await shot(`fail-${results.length}`); }
}
const assert = (value, message) => { if (!value) throw new Error(message); };

async function fresh(width = 1366, height = 900, theme = 'dark', mobile = false) {
  await page.size(width, height, mobile);
  await page.goto(BASE);
  await run(`localStorage.setItem('servis-masasi-theme', '${theme}'); localStorage.removeItem('barbel-robot-collapsed');`);
  await page.goto(BASE);
  await waitFor(`document.querySelector('.auth-switch') || document.querySelector('.app-frame')`);
}
const api = (path, method = 'GET', body) => run(`const r = await fetch('/api${path}', { method: '${method}', credentials: 'same-origin',
  headers: { 'X-BARBEL-Request': '1', 'Content-Type': 'application/json' }${body ? `, body: JSON.stringify(${JSON.stringify(body)})` : ''} });
  let json = null; try { json = await r.json(); } catch {} return { status: r.status, json };`);
async function signOut() { await api('/auth/logout', 'POST'); }
async function signIn(identifier, password) {
  if (await run(`return !!$('.app-frame .logout-link');`)) {
    await run(`$('.logout-link').click();`);
    await waitFor(`$('.auth-switch')`, 8000, 'signed out');
  } else {
    await signOut();
    await fresh();
  }
  await run(`const f = $('.login-form'); setValue(f.elements.identifier, ${JSON.stringify(identifier)}); setValue(f.elements.password, ${JSON.stringify(password)}); f.requestSubmit();`);
  await waitFor(`document.querySelector('.app-frame .profile')`, 10000, 'signed in');
}
const nav = label => run(`byText('.side-nav button', ${JSON.stringify(label)}).click();`);

try {
  // ---------- test data: a customer with one open request ----------
  await fresh();
  const reg = await api('/auth/register', 'POST', { fullName: `QA UI ${tag}`, username: `qa_ui_${tag}`, email: `qa_ui_${tag}@example.test`, password: QA_PW, passwordConfirm: QA_PW });
  if (reg.status !== 201) throw new Error('setup register ' + JSON.stringify(reg));
  await api('/auth/login', 'POST', { identifier: `qa_ui_${tag}`, password: QA_PW });
  const device = await api('/devices', 'POST', { deviceType: 'Dizüstü bilgisayar', brand: 'QA', model: 'UI', serialNumber: `QA-ADM-UI-${tag}` });
  const opened = await api('/requests', 'POST', { deviceId: String(device.json.id), issueDescription: 'Arayüz yönetici testi' });
  if (opened.status !== 201) throw new Error('setup request ' + JSON.stringify(opened));
  const requestId = opened.json.id;
  await signOut();

  // ---------- sign-in page ----------
  await fresh();
  await check('Giriş: "Yönetici girişi" kısayolu formu temizler, kullanıcı adı alanını odaklar', async () => {
    await run(`byText('.robot-action', 'Yönetici girişi').click();`);
    await sleep(150);
    const state = await run(`return { focus: document.activeElement.name, value: $('.login-form').elements.identifier.value, bubble: $('.robot-bubble').textContent };`);
    assert(state.focus === 'identifier' && state.value === '' && state.bubble.includes('Yönetici'), JSON.stringify(state));
  });
  await check('Giriş öncesi logo büyütme penceresini açar (değişmedi)', async () => {
    await run(`$('.login-logo-zoom').click();`);
    await waitFor(`document.querySelector('dialog.logo-lightbox[open]')`, 3000, 'lightbox');
    await page.key('Escape', 'Escape');
    await waitFor(`!document.querySelector('dialog.logo-lightbox[open]')`, 3000, 'lightbox closed');
  });

  // ---------- customer: home, no admin access ----------
  await check('Müşteri: kişisel ana sayfa, 4 kart, yönetici menüsü yok, /api/admin 403', async () => {
    await signIn('barbel_musteri', USER_PW);
    await waitFor(`document.querySelector('.home-user .home-card')`, 8000, 'customer home');
    const state = await run(`return { cards: $$('.home-card').map(c => c.querySelector('strong').textContent), adminNav: !!byText('.side-nav button', 'Müşteriler'),
      mascot: !!$('.home-mascot'), heading: $('.home-hero h1').textContent };`);
    assert(state.cards.join() === 'Cihazlarım,Servis Taleplerim,Donanım Lab,Hesabım' && !state.adminNav && state.mascot && state.heading.startsWith("BARBEL'e hoş geldiniz"), JSON.stringify(state));
    assert((await api('/admin/stats')).status === 403, 'customer reached admin API');
  });
  await check('Hesabım: değişiklik yokken "Profili kaydet" pasif ve spinner yok; değişince aktif + uyarı', async () => {
    await nav('Hesabım');
    await waitFor(`document.querySelector('.account-form [name=fullName]')`);
    const clean = await run(`const b = byText('.account-form button', 'Profili kaydet');
      return { disabled: b.disabled, busy: b.getAttribute('aria-busy'), spinner: !!b.querySelector('.button-spinner'), after: getComputedStyle(b, '::after').content, hint: !!$('.dirty-hint') };`);
    assert(clean.disabled && clean.busy !== 'true' && !clean.spinner && (clean.after === 'none' || clean.after === 'normal') && !clean.hint, JSON.stringify(clean));
    await run(`setValue($('.account-form [name=fullName]'), 'Demo Kullanıcı X');`);
    const dirty = await run(`const b = byText('.account-form button', 'Profili kaydet'); return { disabled: b.disabled, hint: $('.dirty-hint')?.textContent };`);
    assert(!dirty.disabled && dirty.hint === 'Kaydedilmemiş değişiklikleriniz var.', JSON.stringify(dirty));
  });
  await check('Kaydedilmemiş değişiklik: logo uyarı penceresi açar, "Sayfada kal" korur, "bırak" ana sayfaya gider', async () => {
    await run(`$('.sidebar .brand').click();`);
    await waitFor(`document.querySelector('dialog.confirm-dialog[open]')`, 3000, 'leave dialog');
    await run(`byText('dialog.confirm-dialog button', 'Sayfada kal').click();`);
    await waitFor(`!document.querySelector('dialog.confirm-dialog[open]')`, 3000, 'dialog closed');
    assert(await run(`return $('.account-form [name=fullName]').value === 'Demo Kullanıcı X';`), 'value lost');
    await run(`$('.topbar .breadcrumb').click();`);
    await waitFor(`document.querySelector('dialog.confirm-dialog[open]')`, 3000, 'leave dialog again');
    await run(`byText('dialog.confirm-dialog button', 'Değişiklikleri bırak').click();`);
    await waitFor(`document.querySelector('.home-hero')`, 3000, 'home after leaving');
    await run(`byText('.home-card', 'Hesabım').click();`);
    await waitFor(`document.querySelector('.account-form [name=fullName]')`);
    assert(await run(`return $('.account-form [name=fullName]').value === 'Demo Kullanıcı';`), 'unsaved value must not be kept');
  });
  await check('Logo değişiklik yokken doğrudan ana sayfaya gider (sayfa yenilenmeden)', async () => {
    await run(`window.__stay = 1; $('.sidebar .brand').click();`);
    await waitFor(`document.querySelector('.home-hero')`, 3000, 'home');
    assert(await run(`return window.__stay === 1 && !document.querySelector('dialog.confirm-dialog[open]');`), 'page reloaded or dialog shown');
  });
  await check('Teknisyen: ana sayfa kartları; İş Kuyruğu açık talepler, Servis Talepleri tümü', async () => {
    await signIn('barbel_teknisyen', TECH_PW);
    await waitFor(`document.querySelector('.home-technician .home-card')`, 8000, 'technician home');
    const cards = await run(`return $$('.home-card strong').map(e => e.textContent).join();`);
    assert(cards === 'İş Kuyruğu,Servis Talepleri,Donanım Lab,Hesabım', cards);
    await run(`byText('.home-card', 'İş Kuyruğu').click();`);
    await waitFor(`document.querySelector('.page-heading h1')?.textContent === 'İş kuyruğu'`, 5000, 'queue');
    assert(await run(`return $('.filter-field select').value === 'OPEN';`), 'queue must filter open requests');
    assert((await api('/admin/accounts')).status === 403, 'technician reached admin API');
  });

  // ---------- administrator ----------
  await check('Yönetici: tek giriş formu, yönetici ana sayfası ve kartlar', async () => {
    await signIn('barbel_yonetici', ADMIN_PW);
    await waitFor(`document.querySelector('.home-admin .home-card')`, 8000, 'admin home');
    const state = await run(`return { cards: $$('.home-card strong').map(e => e.textContent), badge: !!$('.home-mascot .mascot-badge'),
      sub: $('.profile span').textContent, nav: $$('.side-nav button span').map(e => e.textContent) };`);
    assert(['Müşteri Yönetimi', 'Teknisyen Yönetimi', 'Servis Yönetimi', 'Sistem İstatistikleri', 'Hesabım'].every(c => state.cards.includes(c)), JSON.stringify(state.cards));
    assert(state.badge && state.sub.includes('Yönetici hesabı') && !state.nav.includes('Donanım Laboratuvarı'), JSON.stringify(state));
    await shot('admin-home-1366-dark');
  });
  await check('İstatistikler API ile aynı sayıları gösterir', async () => {
    await run(`byText('.home-card', 'Sistem İstatistikleri').click();`);
    await waitFor(`document.querySelectorAll('.admin-metric').length === 8`, 8000, 'stat cards');
    // Wait for the animated request counter to reach its database value.
    const stats = (await api('/admin/stats')).json;
    await waitFor(`[...document.querySelectorAll('.admin-metric')].some(m => m.textContent === 'Servis talebi' + ${stats.requests})`, 8000, 'request counter');
    const shown = await run(`return Object.fromEntries($$('.admin-metric').map(m => [m.querySelector('.stat-label, span, p')?.textContent, m.textContent]));`);
    const text = await run(`return $('.admin-metrics').textContent;`);
    assert(text.includes(`${stats.activeCustomers} aktif`) && text.includes(String(stats.requests)), JSON.stringify({ stats, shown }));
    const workload = await run(`return $$('.admin-columns table tbody tr').length;`);
    assert(workload === stats.technicians, `workload rows ${workload} vs ${stats.technicians}`);
  });
  await check('Müşteriler: arama, detay, cihaz ve talep listesi; şifre/hash görünmez', async () => {
    await nav('Müşteriler');
    await waitFor(`document.querySelector('.table-panel table')`, 8000, 'customers');
    await run(`setValue($('.search-field input'), 'qa_ui_${tag}');`);
    await waitFor(`document.querySelectorAll('.table-panel tbody tr').length === 1`, 5000, 'search result');
    await run(`$('.table-panel tbody .row-open').click();`);
    await waitFor(`document.querySelector('.account-card input[name=fullName]') && document.querySelector('.device-row')`, 8000, 'detail');
    const text = await run(`return document.querySelector('.content').textContent;`);
    assert(!/hash|pbkdf2/i.test(text) && text.includes(`QA-ADM-UI-${tag}`), 'detail content');
  });
  await check('Müşteri düzenleme: kaydet, bildirim robotun altında kalmaz', async () => {
    await run(`setValue($('.account-card input[name=fullName]'), 'QA UI Düzenlendi');`);
    await run(`byText('.account-card button', 'Kaydet').click();`);
    await waitFor(`document.querySelector('#toast-region .toast')`, 5000, 'toast');
    const state = await run(`const t = $('#toast-region .toast'), s = $('.support-trigger');
      return { covered: overlap(t, s), z: [getComputedStyle($('#toast-region')).zIndex, getComputedStyle($('.support-assistant')).zIndex], text: t.textContent };`);
    assert(!state.covered && Number(state.z[0]) > Number(state.z[1]), JSON.stringify(state));
    await waitFor(`document.querySelector('.account-identity, .account-card .panel-heading') && document.querySelector('.account-card input[name=fullName]').value === 'QA UI Düzenlendi'`, 5000, 'saved value');
  });
  await check('Destek paneli açıkken bildirim panelin üstüne binmez', async () => {
    await run(`$('.support-trigger').click();`);
    await waitFor(`document.querySelector('.support-panel')`, 3000, 'support panel');
    await run(`setValue($('.account-card input[name=fullName]'), 'QA UI Tekrar');`);
    await run(`byText('.account-card button', 'Kaydet').click();`);
    await waitFor(`[...document.querySelectorAll('#toast-region .toast')].length`, 5000, 'toast 2');
    await sleep(300);
    const covered = await run(`return $$('#toast-region .toast').some(t => overlap(t, $('.support-panel')));`);
    assert(!covered, 'toast overlaps the open support panel');
    await shot('toast-with-support-open');
    for (const [width, height] of [[360, 780], [390, 844], [768, 1024], [1024, 768], [1920, 1080], [1366, 900]]) {
      await page.size(width, height, width < 760);
      await sleep(100);
      const readable = await run(`const toast = $('#toast-region .toast');
        const r = toast.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
          toast.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));`);
      assert(readable, 'toast obscured at ' + width);
    }
    await run(`$('.support-panel [aria-label*="Kapat"], .support-panel [aria-label*="kapat"]')?.click();`);
    await page.key('Escape', 'Escape');
  });
  await check('Müşteri pasif yapılır (onay penceresi), oturumu biter, tekrar aktif edilir', async () => {
    await run(`byText('.account-card button', 'Hesabı pasif yap').click();`);
    await waitFor(`document.querySelector('dialog.confirm-dialog[open]')`, 3000, 'confirm');
    await run(`byText('dialog.confirm-dialog button', 'Pasif yap').click();`);
    await waitFor(`byText('.account-card .active-badge', 'Pasif')`, 5000, 'passive badge');
    const login = await run(`const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'X-BARBEL-Request': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: 'qa_ui_${tag}', password: ${JSON.stringify(QA_PW)} }) }); return r.status;`);
    assert(login === 401, 'deactivated account signed in: ' + login);
    // That sign-in attempt did not replace the admin session (it failed), so the admin is still signed in.
    await run(`byText('.account-card button', 'Hesabı aktif yap').click();`);
    await waitFor(`document.querySelector('dialog.confirm-dialog[open]')`, 3000, 'confirm');
    await run(`byText('dialog.confirm-dialog button', 'Aktif yap').click();`);
    await waitFor(`byText('.account-card .active-badge', 'Aktif')`, 5000, 'active badge');
  });
  let techName;
  await check('Teknisyen oluşturma formu; liste ve iş yükü', async () => {
    await nav('Teknisyenler');
    await waitFor(`byText('button', 'Yeni teknisyen ekle')`, 8000, 'technicians');
    await run(`byText('button', 'Yeni teknisyen ekle').click();`);
    techName = `QA UI Teknisyen ${tag}`;
    await run(`const f = byText('.panel form', 'Yeni teknisyen'); fill(f, { fullName: ${JSON.stringify(techName)}, username: 'qa_uit_${tag}', email: 'qa_uit_${tag}@example.test',
      password: ${JSON.stringify(QA_PW)}, passwordConfirm: ${JSON.stringify(QA_PW)} }); f.requestSubmit();`);
    await waitFor(`byText('#toast-region .toast', 'Teknisyen hesabı oluşturuldu')`, 8000, 'created toast');
    await waitFor(`byText('.table-panel tbody td', ${JSON.stringify(techName)})`, 8000, 'listed');
  });
  await check('Servisler: filtre, detay, aktif teknisyene yeniden atama ve geçmiş kaydı', async () => {
    await nav('Servisler');
    await waitFor(`document.querySelector('.admin-filters')`, 8000, 'services');
    await run(`setValue($('.admin-filters .search-field input'), 'SR-${String(requestId).padStart(4, '0')}');`);
    await waitFor(`document.querySelectorAll('.table-panel tbody tr').length === 1`, 5000, 'one request');
    await run(`$('.table-panel tbody .row-open').click();`);
    await waitFor(`document.querySelector('.admin-assign select')?.options.length > 1`, 8000, 'assign control');
    assert(!(await run(`return !!$('.work-form') || !!byText('button', 'Demo Ödeme Yap');`)), 'admin must not see technician or payment controls');
    await run(`const s = $('.admin-assign select'); const o = [...s.options].find(o => o.textContent.startsWith(${JSON.stringify(techName)})); setValue(s, o.value);`);
    await run(`byText('.admin-assign button', 'Yeniden ata').click();`);
    await waitFor(`document.querySelector('dialog.confirm-dialog[open]')`, 3000, 'assign confirm');
    await run(`byText('dialog.confirm-dialog button', 'Ata').click();`);
    await waitFor(`document.querySelector('.admin-assign')?.textContent.includes(${JSON.stringify(techName)})`, 8000, 'new technician shown');
    await waitFor(`[...document.querySelectorAll('.activity li strong')].some(e => e.textContent.startsWith('Teknisyen değişti'))`, 8000, 'history entry');
    const note = await run(`return [...document.querySelectorAll('.activity li p')].map(p => p.textContent).join('|');`);
    assert(note.includes('Yönetici ataması') && note.includes(techName), note);
  });
  await check('Cihazlar, ödemeler ve işlem geçmişi sayfaları gerçek kayıtları gösterir', async () => {
    await nav('Cihazlar');
    await waitFor(`byText('.table-panel td', 'QA-ADM-UI-${tag}')`, 8000, 'device row');
    await nav('Ödemeler');
    await waitFor(`document.querySelector('.table-panel table, .table-panel .empty-state')`, 8000, 'payments');
    await nav('İşlem geçmişi');
    await waitFor(`document.querySelector('.table-panel tbody tr')`, 8000, 'audit rows');
    const text = await run(`return $('.table-panel').textContent;`);
    assert(text.includes('Servis talebi atandı') || text.includes('atand'), 'assignment missing from the audit log');
    assert(!/Qa-|password|hash/i.test(text), 'audit log shows a secret');
  });
  await check('Yönetici Hesabım sayfası: rol "Yönetici", salt okunur', async () => {
    await nav('Hesabım');
    await waitFor(`document.querySelector('.account-meta')`, 8000, 'account');
    assert(await run(`return $('.account-meta').textContent.includes('Yönetici');`), 'role label');
  });
  await check('Atölye (yönetici): Yönetici Barbel balonu, yönetim masası paneli açar', async () => {
    await run(`$('.sidebar .brand').click();`);
    await waitFor(`document.querySelector('.home-hero .workshop-start')`, 5000, 'workshop button');
    await run(`$('.home-hero .workshop-start').click();`);
    await waitFor(`document.querySelector('.robot-balloon-card')?.textContent.includes('Yönetici Barbel')`, 30000, 'admin balloon');
    const lock = await run(`return { admin: $('.station-map [data-station=admin]').getAttribute('aria-disabled'), payment: $('.station-map [data-station=payment]').getAttribute('aria-disabled'),
      bar: $('.scene-bar strong').textContent };`);
    assert(lock.admin === null && lock.payment === 'true' && lock.bar.includes('Yönetici'), JSON.stringify(lock));
    await shot('workshop-admin');
    await run(`$('.station-map [data-station=admin]').click();`);
    await waitFor(`document.querySelector('.station-panel .admin-tabs') && document.querySelectorAll('.station-panel .admin-metric').length === 8`, 10000, 'admin desk panel');
    await run(`byText('.station-panel button', 'Atölyeye dön').click();`);
    await waitFor(`!document.querySelector('.station-panel')`, 5000, 'back in workshop');
    await run(`byText('.scene-bar button', 'Klasik Görünüme Dön').click();`);
    await waitFor(`document.querySelector('.app-frame .profile')`, 8000, 'classic');
  });
  await check('Atölye (müşteri): yönetim masası kilitli ve nedeni yazılı', async () => {
    await signIn('barbel_musteri', USER_PW);
    await waitFor(`document.querySelector('.home-hero .workshop-start')`, 8000, 'home');
    await run(`$('.home-hero .workshop-start').click();`);
    await waitFor(`document.querySelector('.station-map [data-station=admin]')`, 30000, 'workshop');
    const state = await run(`const b = $('.station-map [data-station=admin]'); return { disabled: b.getAttribute('aria-disabled'), title: b.title };`);
    assert(state.disabled === 'true' && state.title === 'Bu alan yönetici yetkisi gerektirir', JSON.stringify(state));
    await run(`$('.station-map [data-station=admin]').click();`);
    await sleep(300);
    assert(!(await run(`return !!$('.station-panel');`)), 'locked desk opened');
    await run(`byText('.scene-bar button', 'Klasik Görünüme Dön').click();`);
    await waitFor(`document.querySelector('.app-frame .profile')`, 8000, 'classic');
  });

  // ---------- layout ----------
  await signIn('barbel_yonetici', ADMIN_PW);
  for (const theme of ['dark', 'light']) {
    for (const [w, h] of [[360, 780], [390, 844], [768, 1024], [1024, 768], [1366, 900], [1920, 1080]]) {
      await check(`Yönetici ana sayfa + müşteriler ${w}px ${theme}: taşma yok, kartlar görünür`, async () => {
        await fresh(w, h, theme, w < 760);
        if (await run(`return document.documentElement.dataset.theme;`) !== theme) await run(`$('.theme-toggle, [aria-label*=tema]')?.click();`);
        await waitFor(`document.querySelector('.home-admin .home-card')`, 8000, 'admin home');
        const home = await run(`return { overflow: document.documentElement.scrollWidth - innerWidth, theme: document.documentElement.dataset.theme,
          cards: $$('.home-card').every(c => c.getBoundingClientRect().width > 150) };`);
        assert(home.overflow <= 1 && home.cards && home.theme === theme, JSON.stringify(home));
        await shot(`admin-home-${w}-${theme}`);
        await run(`byText('.home-card', 'Müşteri Yönetimi').click();`);
        await waitFor(`document.querySelector('.table-panel table')`, 8000, 'customers');
        const list = await run(`return { overflow: document.documentElement.scrollWidth - innerWidth };`);
        assert(list.overflow <= 1, JSON.stringify(list));
      });
    }
  }
} finally {
  const appErrors = page.logs.filter(l => !/401 \(Unauthorized\)|status of 40[01349]|429|THREE\.Clock/.test(l.text));
  results.forEach(r => console.log(r.join(' | ')));
  console.log('console (filtered):', JSON.stringify(appErrors, null, 1));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(JSON.stringify({ result: failed ? 'failed' : 'passed', passed: results.length - failed, failed, tag, profile: page.profile }));
  await page.close();
  if (failed) process.exitCode = 1;
}
