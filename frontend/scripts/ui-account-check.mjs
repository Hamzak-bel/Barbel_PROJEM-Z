/*
 * Browser check of account management in a clean, extension-free headless Edge/Chrome.
 * It WRITES data through the real API (customer accounts "ui_<tag>" with "@test.local" e-mails, one
 * device); remove them afterwards with backend/scripts/account-e2e-cleanup.sql. Run against a test DB.
 *
 *   node frontend/scripts/ui-account-check.mjs            (Vite on :5173, Tomcat on :8080)
 *   UI_SHOTS=C:/temp/shots node frontend/scripts/ui-account-check.mjs
 */
import { launch, HELPERS } from './cdp.mjs';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';

const BASE = process.env.UI_BASE || 'http://localhost:5173/';
const SHOTS = process.env.UI_SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const tag = randomBytes(3).toString('hex');
const PASSWORD = `arayüz testi ${tag} parolası`;
const results = [];
if (!process.env.DEMO_TECH_PASSWORD) throw new Error('Set DEMO_TECH_PASSWORD.');
const page = await launch({ port: 9356 });
const shot = async name => { if (SHOTS) await page.shot(`${SHOTS}/${name}.png`); };
const run = (code) => page.eval(HELPERS + code);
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
  await page.waitFor(`document.querySelector('.auth-switch') || document.querySelector('.app-frame')`);
  // Switch with the real theme button when the stored value did not apply.
  if (await run(`return document.documentElement.dataset.theme;`) !== theme) await run(`$('.login-theme-toggle, .theme-toggle, [aria-label*=tema]')?.click();`);
}
async function signOutIfNeeded() {
  await run(`await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-BARBEL-Request': '1' } }).catch(() => {});`);
}

try {
  // ---------- classic sign-up ----------
  await fresh();
  await check('Robot "Hesap oluştur" üyelik moduna geçer', async () => {
    await run(`byText('.robot-action', 'Hesap oluştur').click();`);
    await page.waitFor(`document.querySelector('.auth-register')`);
    const state = await run(`return { heading: $('.login-auth-card-heading h2').textContent, bubble: $('.robot-bubble').textContent,
      selected: $('.auth-switch [aria-selected=true]').textContent };`);
    assert(state.heading === 'Hesap Oluştur' && state.selected === 'Hesap Oluştur', JSON.stringify(state));
    assert(state.bubble.includes('hoş geldiniz'), state.bubble);
  });
  await check('Alan odağında robot ipucu verir', async () => {
    await run(`$('.auth-register').elements.username.focus();`);
    await page.waitFor(`document.querySelector('.robot-bubble').textContent.includes('3–24')`, 3000, 'robot username hint');
  });
  await check('Boş gönderimde doğrulama mesajları, telefon isteğe bağlı', async () => {
    await run(`$('.auth-register').requestSubmit();`);
    const errors = await run(`return $$('.auth-register .auth-error').length;`);
    const phoneError = await run(`return !!$('.auth-register [name=phone]').closest('.auth-field').querySelector('.auth-error');`);
    const focused = await run(`return document.activeElement.name;`);
    assert(errors === 5 && !phoneError, `errors ${errors}, phone ${phoneError}`);
    assert(focused === 'fullName', 'focus moves to the first wrong field: ' + focused);
  });
  await check('Dinamik şifre gereksinimleri', async () => {
    await run(`fill($('.auth-register'), { username: 'ui_${tag}', password: 'kısa' });`);
    const before = await run(`return $$('.auth-rules li.is-met').length;`);
    await run(`fill($('.auth-register'), { password: '${PASSWORD}' });`);
    const after = await run(`return $$('.auth-rules li.is-met').length;`);
    await run(`fill($('.auth-register'), { password: 'xui_${tag}xxxxxxxx' });`);
    const personal = await run(`return $('.auth-rules li:last-child').classList.contains('is-met');`);
    assert(before < 4 && after === 4 && !personal, `${before} ${after} ${personal}`);
  });
  await check('Şifre göster/gizle', async () => {
    const types = await run(`const f = $('.auth-register [name=password]'); const b = f.parentElement.querySelector('.login-password-toggle');
      const a = f.type; b.click(); await new Promise(r => setTimeout(r, 50)); const c = f.type; b.click(); await new Promise(r => setTimeout(r, 50)); return [a, c, f.type];`);
    assert(types.join() === 'password,text,password', types.join());
  });
  await check('Eşleşmeyen şifre tekrarı uyarısı', async () => {
    await run(`fill($('.auth-register'), { password: '${PASSWORD}', passwordConfirm: '${PASSWORD}x' });`);
    const text = await run(`return $('.auth-register [name=passwordConfirm]').closest('.auth-field').querySelector('.auth-error')?.textContent;`);
    assert(text === 'Şifreler eşleşmiyor.', text);
  });
  await shot('register-errors-1366-dark');
  await check('Mükerrer kullanıcı adı sunucu hatası alana bağlanır', async () => {
    await run(`fill($('.auth-register'), { fullName: 'UI Test', username: 'BARBEL_MUSTERI', email: 'ui.dup.${tag}@test.local', phone: '', password: '${PASSWORD}', passwordConfirm: '${PASSWORD}' });
      $('.auth-register').requestSubmit();`);
    await page.waitFor(`[...document.querySelectorAll('.auth-register .auth-error')].some(e => e.textContent.includes('başka bir hesapta'))`, 8000, 'duplicate error');
  });
  await check('Çift gönderim tek istek üretir; yükleniyor durumu', async () => {
    const result = await run(`
      let calls = 0; const original = window.fetch;
      window.fetch = (...args) => { if (String(args[0]).includes('/auth/register')) calls++; return original(...args); };
      fill($('.auth-register'), { username: 'ui_${tag}', email: 'ui.${tag}@test.local' });
      const form = $('.auth-register'); form.requestSubmit(); await new Promise(r => setTimeout(r, 0)); form.requestSubmit(); form.requestSubmit();
      await new Promise(r => setTimeout(r, 30));
      const busy = $('.auth-register .login-submit').disabled && $('.auth-register .login-submit').textContent.includes('oluşturuluyor');
      for (let i = 0; i < 100 && $('.auth-register'); i++) await new Promise(r => setTimeout(r, 100));
      window.fetch = original; return { calls, busy };`);
    assert(result.calls === 1, 'register calls: ' + result.calls);
    assert(result.busy, 'button shows the loading state');
  });
  await check('Üyelik sonrası giriş ekranı, başarı mesajı, kullanıcı adı dolu, şifre boş, otomatik giriş yok', async () => {
    await page.waitFor(`document.querySelector('.login-form [name=identifier]')`);
    const state = await run(`return { id: $('.login-form [name=identifier]').value, pw: $('.login-form [name=password]').value,
      notice: $('.login-feedback-success')?.textContent, focus: document.activeElement.name, bubble: $('.robot-bubble').textContent,
      me: (await fetch('/api/auth/me')).status };`);
    assert(state.id === `ui_${tag}` && state.pw === '' && state.notice?.includes('başarıyla'), JSON.stringify(state));
    assert(state.focus === 'password' && state.me === 401 && state.bubble.includes('hazır'), JSON.stringify(state));
  });
  await shot('register-done-1366-dark');
  await check('Kullanıcı adıyla giriş → ana sayfa, boş müşteri paneli ve karşılama', async () => {
    await run(`const f = $('.login-form'); setValue(f.elements.password, '${PASSWORD}'); f.requestSubmit();`);
    await page.waitFor(`document.querySelector('.home-hero h1')?.textContent === "BARBEL'e hoş geldiniz, UI"`, 10000, 'personal home');
    await run(`byText('.home-card', 'Cihazlarım').click();`);
    await page.waitFor(`document.querySelector('.welcome-panel')`, 10000, 'welcome panel');
    const state = await run(`return { name: $('.profile strong').textContent, sub: $('.profile span').textContent,
      robot: $('.barbel-robot .robot-bubble').textContent, devices: $('.device-panel .count-badge').textContent,
      nav: $$('.side-nav small').map(e => e.textContent) };`);
    assert(state.name === 'UI Test' && state.sub.includes(`@ui_${tag}`), JSON.stringify(state));
    assert(state.robot.includes('Aramıza hoş geldiniz') && state.devices === '0' && state.nav.join() === '0,0', JSON.stringify(state));
  });
  await shot('new-customer-1366-dark');
  await check('"İlk cihazımı ekle" formu odaklar', async () => {
    await run(`byText('.welcome-panel button', 'İlk cihazımı ekle').click();`);
    assert(await run(`return document.activeElement.id === 'device-form-type';`), 'device type select focused');
  });
  await check('Hesabım: rol salt okunur, ad değişince sidebar/üst bar/robot güncellenir', async () => {
    await run(`byText('.side-nav button', 'Hesabım').click();`);
    await page.waitFor(`document.querySelector('.account-form [name=fullName]')`);
    const role = await run(`return $('.account-meta').textContent;`);
    assert(role.includes('Müşteri') && role.includes('değiştirilemez'), role);
    assert(await run(`return !$('[name=role]');`), 'no role input');
    await run(`fill($$('.account-form')[0], { fullName: 'UI Yeni Ad', phone: '0532 111 22 33' }); $$('.account-form')[0].requestSubmit();`);
    await page.waitFor(`document.querySelector('.profile strong').textContent === 'UI Yeni Ad'`, 8000, 'sidebar name');
    const reauth = await run(`return !!$('.account-reauth');`);
    assert(!reauth, 'no password asked for name/phone');
    await run(`byText('.side-nav button', 'Cihazlarım').click();`);
    await page.waitFor(`document.querySelector('.barbel-robot .robot-bubble')?.textContent.includes('UI')`, 5000, 'robot name');
  });
  await check('Kullanıcı adı değişimi mevcut şifre ister; yanlış şifre alanda hata', async () => {
    await run(`byText('.side-nav button', 'Hesabım').click();`);
    await page.waitFor(`document.querySelector('.account-form [name=username]')`);
    await run(`fill($$('.account-form')[0], { username: 'ui2_${tag}' });`);
    await page.waitFor(`document.querySelector('.account-reauth')`, 3000, 'reauth field');
    await run(`$$('.account-form')[0].requestSubmit();`);
    assert(await run(`return $('.account-reauth .field-error-inline')?.textContent.includes('mevcut şifrenizi');`), 'missing password message');
    await run(`fill($$('.account-form')[0], { currentPassword: 'yanlış parola 12345' }); $$('.account-form')[0].requestSubmit();`);
    await page.waitFor(`document.querySelector('.account-reauth .field-error-inline')?.textContent.includes('hatalı')`, 8000, 'wrong password');
    await run(`fill($$('.account-form')[0], { username: 'ui_${tag}' });`);
  });
  await shot('account-1366-dark');
  await check('Şifre değiştir → eski şifre geçersiz', async () => {
    const NEW = `yeni arayüz ${tag} parolası`;
    await run(`fill($$('.account-form')[1], { currentPassword: '${PASSWORD}', newPassword: '${NEW}', newPasswordConfirm: '${NEW}' }); $$('.account-form')[1].requestSubmit();`);
    await page.waitFor(`document.querySelector('.account-status.ok')?.textContent.includes('değiştirildi')`, 8000, 'password changed');
    const old = await run(`return (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-BARBEL-Request': '1' }, body: JSON.stringify({ identifier: 'ui_${tag}', password: '${PASSWORD}' }) })).status;`);
    assert(old === 401, 'old password: ' + old);
  });
  await check('Hesabım → Oturumu kapat', async () => {
    await run(`byText('.account-actions button', 'Oturumu kapat').click();`);
    await page.waitFor(`document.querySelector('.auth-switch')`, 8000, 'login page after logout');
  });

  // ---------- e-mail sign-in, technician account page ----------
  await check('E-posta ile giriş (büyük harf)', async () => {
    await run(`const f = $('.login-form'); setValue(f.elements.identifier, 'UI.${tag}@TEST.LOCAL'); setValue(f.elements.password, 'yeni arayüz ${tag} parolası'); f.requestSubmit();`);
    await page.waitFor(`document.querySelector('.app-frame .profile')`, 10000, 'signed in by e-mail');
  });
  await check('Başka cihazda şifre değişince bu sekme giriş ekranına döner', async () => {
    // A second device with its own cookie jar (Node fetch) signs in and changes the password.
    const api = process.env.SERVIS_API_BASE || 'http://127.0.0.1:8080/servis/api';
    const headers = { 'Content-Type': 'application/json', 'X-BARBEL-Request': '1' };
    const NEW = `yeni arayüz ${tag} parolası`, NEWER = `en yeni arayüz ${tag} parolası`;
    const login = await fetch(api + '/auth/login', { method: 'POST', headers, body: JSON.stringify({ identifier: 'ui_' + tag, password: NEW }) });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const change = await fetch(api + '/account/password', { method: 'POST', headers: { ...headers, Cookie: cookie },
      body: JSON.stringify({ currentPassword: NEW, newPassword: NEWER, newPasswordConfirm: NEWER }) });
    assert(change.status === 200, 'second device changed the password: ' + change.status);
    await run(`$('.topbar .icon-button[aria-label=Yenile]').click();`);
    await page.waitFor(`document.querySelector('.auth-switch')`, 8000, 'back to the login page');
    const message = await run(`return $('.login-feedback-error')?.textContent;`);
    assert(message?.includes('Oturumunuz sona erdi'), message);
    await shot('session-ended');
  });
  await check('Teknisyen: Hesabım ve rol', async () => {
    await fresh();
    await run(`byText('.robot-action', 'Teknisyen girişi').click(); await new Promise(r => setTimeout(r, 100));
      const f = $('.login-form'); setValue(f.elements.password, ${JSON.stringify(process.env.DEMO_TECH_PASSWORD)}); f.requestSubmit();`);
    await page.waitFor(`document.querySelector('.app-frame .profile')`, 10000, 'technician signed in');
    await run(`byText('.side-nav button', 'Hesabım').click();`);
    await page.waitFor(`document.querySelector('.account-meta')`);
    const meta = await run(`return $('.account-meta').textContent;`);
    assert(meta.includes('Teknisyen'), meta);
    await shot('account-technician-1366-dark');
    await signOutIfNeeded();
  });

  // ---------- themes and widths ----------
  for (const theme of ['dark', 'light']) {
    for (const [w, h] of [[360, 780], [390, 844], [768, 1024], [1024, 768], [1366, 900], [1920, 1080]]) {
      await check(`Üyelik ekranı ${w}px ${theme}: taşma yok, destek robotu butonları kapatmıyor`, async () => {
        await fresh(w, h, theme, w < 760);
        await run(`$('.auth-switch [data-mode=register]').click();`);
        await page.waitFor(`document.querySelector('.auth-register')`);
        const state = await run(`
          const overflow = document.documentElement.scrollWidth - innerWidth;
          const support = $('.support-trigger');
          const submit = $('.auth-register .login-submit'); submit.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 300));
          const covered = support && visible(support) ? overlap(support, submit) : false;
          const tabCovered = support && visible(support) ? $$('.auth-switch button').some(b => overlap(support, b)) : false;
          const r = submit.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { overflow, covered, tabCovered, hit: submit.contains(top), theme: document.documentElement.dataset.theme };`);
        assert(state.theme === theme, 'theme ' + state.theme);
        assert(state.overflow <= 1, 'horizontal overflow ' + state.overflow);
        assert(state.hit && !state.covered && !state.tabCovered, JSON.stringify(state));
        await shot(`register-${w}-${theme}`);
      });
    }
  }

  // ---------- keyboard ----------
  await check('Klavye: sekmeler ok tuşlarıyla, form Enter ile gönderilir', async () => {
    await fresh();
    await run(`$('.auth-switch [data-mode=login]').focus();`);
    await page.key('ArrowRight', 'ArrowRight');
    await page.waitFor(`document.querySelector('.auth-register')`, 3000, 'arrow switches tab');
    await run(`$('.auth-register').elements.fullName.focus();`);
    await page.key('Enter', 'Enter', '\r');
    await page.waitFor(`document.querySelectorAll('.auth-register .auth-error').length >= 4`, 3000, 'Enter submits');
  });

  // ---------- workshop ----------
  await check('Atölye: robot balonunda "Hesap oluştur", pencerede üyelik → giriş → robot müşteri formu', async () => {
    await fresh(1366, 900);
    const webgl = await run(`return !!document.createElement('canvas').getContext('webgl2');`);
    if (!webgl) throw new Error('WebGL 2 not available in this headless browser');
    await run(`byText('.robot-action', 'Atölyeyi keşfet').click();`);
    await page.waitFor(`document.querySelector('.robot-balloon:not([hidden])')`, 30000, 'workshop balloon');
    await page.waitFor(`[...document.querySelectorAll('.robot-balloon button')].some(b => b.textContent === 'Hesap oluştur')`, 5000, 'balloon action');
    await shot('workshop-guest');
    await run(`byText('.robot-balloon button', 'Hesap oluştur').click();`);
    await page.waitFor(`document.querySelector('dialog.workshop-signin[open] .auth-register')`, 5000, 'workshop register dialog');
    const paused = await run(`return { inert: $('.station-stage').inert, focus: document.activeElement.name, title: $('#workshop-signin-title').textContent };`);
    assert(paused.inert && paused.focus === 'fullName' && paused.title.includes('hesap oluştur'), JSON.stringify(paused));
    await shot('workshop-register');
    await run(`fill($('dialog .auth-register'), { fullName: 'UI Atölye', username: 'ui_ws_${tag}', email: 'ui.ws.${tag}@test.local', password: '${PASSWORD}', passwordConfirm: '${PASSWORD}' });
      $('dialog .auth-register').elements.fullName.focus();`);
    // W typed into a field stays in the field (no robot movement); then Enter submits the form.
    await page.key('w', 'KeyW', 'w');
    const typed = await run(`return $('dialog .auth-register').elements.fullName.value;`);
    assert(typed === 'UI Atölyew', 'W went into the field: ' + typed);
    await run(`const f = $('dialog .auth-register'); setValue(f.elements.fullName, 'UI Atölye'); f.elements.passwordConfirm.focus();`);
    await page.key('Enter', 'Enter', '\r');
    await page.waitFor(`document.querySelector('dialog.workshop-signin[open] .login-form [name=identifier]')?.value === 'ui_ws_${tag}'`, 10000, 'switched to sign-in in the same window');
    const bubble = await run(`return $('#workshop-signin-robot').textContent;`);
    assert(bubble.includes('hazır'), bubble);
    await shot('workshop-registered');
    await run(`const f = $('dialog .login-form'); setValue(f.elements.password, '${PASSWORD}'); f.elements.password.focus();`);
    await page.key('Enter', 'Enter', '\r');
    await page.waitFor(`!document.querySelector('dialog.workshop-signin[open]') && document.querySelector('.workshop-view.workshop-user')`, 10000, 'signed in inside the workshop');
    const bar = await run(`return $('.scene-bar strong').textContent;`);
    assert(bar.includes('UI Atölye') && bar.includes('Müşteri'), bar);
    await page.waitFor(`document.querySelector('.robot-balloon-user')`, 5000, 'customer robot balloon');
    await shot('workshop-customer');
  });
  await check('Atölye: ESC pencereyi kapatır, atölyede kalınır', async () => {
    await signOutIfNeeded();
    await fresh(1366, 900);
    await run(`byText('.robot-action', 'Atölyeyi keşfet').click();`);
    await page.waitFor(`document.querySelector('.scene-bar .enter')`, 30000, 'workshop');
    await run(`$('.scene-bar .enter').click();`);
    await page.waitFor(`document.querySelector('dialog.workshop-signin[open]')`);
    await run(`$('.auth-switch [data-mode=register]').click();`);
    await page.key('Escape', 'Escape');
    await page.waitFor(`!document.querySelector('dialog.workshop-signin[open]') && document.querySelector('.workshop-view')`, 3000, 'ESC closes the dialog only');
  });
} finally {
  const appErrors = page.logs.filter(l => !/401 \(Unauthorized\).*\/api\/(auth\/me|auth\/login|account)|status of 40[09]|429/.test(l.text));
  results.forEach(r => console.log(r.join(' | ')));
  console.log('console (filtered):', JSON.stringify(appErrors, null, 1));
  console.log('reading \'id\':', page.logs.some(l => l.text.includes("reading 'id'")));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(JSON.stringify({ result: failed ? 'failed' : 'passed', passed: results.length - failed, failed, tag, profile: page.profile }));
  await page.close();
  if (failed) process.exitCode = 1;
}
