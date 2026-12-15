/*
 * Read-only browser regression of features that existed before account management: logo lightbox,
 * support assistant, request detail (history, payment, diagnoses), Hardware Lab, the 3D workshop
 * with locked stations (Robot V2: sign-in opens inside the workshop), technician form, day/night.
 * Signs in with the demo accounts; changes no data.
 *
 *   DEMO_USER_PASSWORD=... DEMO_TECH_PASSWORD=... node frontend/scripts/ui-regression-check.mjs
 */
import { launch, HELPERS } from './cdp.mjs';

const BASE = process.env.UI_BASE || 'http://localhost:5173/';
const USER_PW = process.env.DEMO_USER_PASSWORD, TECH_PW = process.env.DEMO_TECH_PASSWORD;
if (!USER_PW || !TECH_PW) throw new Error('Set DEMO_USER_PASSWORD and DEMO_TECH_PASSWORD.');
const results = [];
const page = await launch({ port: 9340 });
const run = code => page.eval(HELPERS + code);
const assert = (value, message) => { if (!value) throw new Error(message); };
async function check(name, fn) {
  try { await fn(); results.push(['ok', name]); } catch (error) { results.push(['FAIL', name, error.message.split('\n')[0]]); }
}
async function home() {
  await run(`await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-BARBEL-Request': '1' } }).catch(() => {});`);
  await page.goto(BASE);
  await page.waitFor(`document.querySelector('.auth-switch')`);
}
async function signIn(identifier, password) {
  await run(`const f = $('.login-form'); setValue(f.elements.identifier, '${identifier}'); setValue(f.elements.password, '${password}'); f.requestSubmit();`);
  await page.waitFor(`document.querySelector('.app-frame .profile')`, 10000, 'signed in');
}

try {
  await page.size(1366, 900);
  await home();
  await check('Logo büyütme açılır, ESC ile kapanır', async () => {
    await run(`$('.login-logo-zoom').click();`);
    await page.waitFor(`document.querySelector('dialog.logo-lightbox[open]')`, 3000, 'lightbox');
    await page.key('Escape', 'Escape');
    await page.waitFor(`!document.querySelector('dialog.logo-lightbox[open]')`, 3000, 'lightbox closed');
  });
  await check('Destek robotu açılır ve kapanır; giriş butonunu kapatmaz', async () => {
    await run(`$('.support-trigger').click();`);
    await page.waitFor(`document.querySelector('.support-panel')`, 3000, 'support panel');
    const covered = await run(`const b = $('.login-submit'); const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));`);
    await run(`$('.support-trigger').click();`);
    await page.waitFor(`!document.querySelector('.support-panel')`, 3000, 'support closed');
    assert(!covered, 'sign-in button covered by the support panel');
  });
  await check('Demo müşteri e-posta ile girer; ana sayfa, sonra demo verisi görünür', async () => {
    await signIn('kullanici@servis.local', USER_PW);
    await page.waitFor(`document.querySelector('.home-hero h1')?.textContent.includes("BARBEL'e hoş geldiniz")`, 10000, 'customer home');
    await page.waitFor(`document.querySelectorAll('.home-card').length >= 4`, 5000, 'home cards');
    await run(`byText('.home-card', 'Cihazlarım').click();`);
    await page.waitFor(`document.querySelectorAll('.device-row').length >= 10`, 10000, 'demo devices');
  });
  await check('Talep detayı: işlem geçmişi, demo ödeme, teşhis özeti', async () => {
    await run(`byText('.side-nav button', 'Servis taleplerim').click();`);
    await page.waitFor(`document.querySelector('.row-open')`, 8000, 'request rows');
    await run(`$('.row-open').click();`);
    await page.waitFor(`document.querySelector('.detail-main') && [...document.querySelectorAll('.activity h3')].length >= 2`, 8000, 'detail');
    await page.waitFor(`![...document.querySelectorAll('.activity p')].some(p => p.textContent === 'Yükleniyor…')`, 8000, 'activity loaded');
    const text = await run(`return $('.detail-main').textContent;`);
    assert(text.includes('İşlem geçmişi') && text.includes('Demo ödeme'), 'sections missing');
  });
  await check('Hardware Lab açılır (3D veya 2D yedek) ve kapanır', async () => {
    await run(`byText('.side-nav button', 'Donanım Laboratuvarı').click();`);
    await page.waitFor(`document.querySelector('dialog.hardware-dialog[open]')`, 8000, 'lab dialog');
    await page.waitFor(`document.querySelector('dialog.hardware-dialog canvas') || document.querySelector('dialog.hardware-dialog .lab-fallback, dialog.hardware-dialog [class*=fallback]')`, 20000, 'lab view');
    await run(`$('dialog.hardware-dialog .lab-close').click();`);
    await page.waitFor(`!document.querySelector('dialog.hardware-dialog[open]')`, 5000, 'lab closed');
  });
  await check('Teknisyen kullanıcı adıyla girer; kuyruk ve Hardware Lab', async () => {
    await home();
    await signIn('barbel_teknisyen', TECH_PW);
    await page.waitFor(`document.querySelector('.home-technician .home-card')`, 10000, 'technician home');
    await run(`byText('.home-card', 'Servis Talepleri').click();`);
    await page.waitFor(`document.querySelectorAll('.row-open').length >= 12`, 10000, 'all requests');
    await run(`byText('.side-nav button', 'İş kuyruğu').click();`);
    await page.waitFor(`document.querySelector('.page-heading h1')?.textContent === 'İş kuyruğu' && document.querySelector('.row-open')`, 8000, 'open queue');
    await run(`$('.row-open').click();`);
    await page.waitFor(`document.querySelector('.work-form')`, 8000, 'work form');
  });
  await check('Atölye (misafir): kilitli istasyon giriş penceresini atölyede açar', async () => {
    await home();
    await run(`byText('.robot-action', 'Atölyeyi keşfet').click();`);
    await page.waitFor(`document.querySelector('.station-map [data-station=devices]')`, 30000, 'workshop');
    await run(`$('.station-map [data-station=devices]').click();`);
    await page.waitFor(`document.querySelector('dialog.workshop-signin[open] .login-form')`, 5000, 'sign-in inside the workshop');
    assert(await run(`return !!$('.workshop-view');`), 'still in the workshop');
  });
  await check('Atölye: teknisyen girişi → robot teknisyen formu, Onarım istasyonu Hardware Lab', async () => {
    await run(`const f = $('dialog .login-form'); setValue(f.elements.identifier, 'barbel_teknisyen'); setValue(f.elements.password, '${TECH_PW}'); f.requestSubmit();`);
    await page.waitFor(`document.querySelector('.workshop-view.workshop-technician') && !document.querySelector('dialog.workshop-signin[open]') && document.querySelector('.scene-bar .signout:enabled') && !document.querySelector('.station-stage[inert]')`, 30000, 'technician form');
    await run(`$('.station-map [data-station=bench]').click();`);
    await page.waitFor(`document.querySelector('dialog.hardware-dialog[open]')`, 8000, 'lab from the bench');
    await run(`$('dialog.hardware-dialog .lab-close').click();`);
  });
  await check('Atölye: gündüz/gece', async () => {
    const before = await run(`return document.documentElement.dataset.theme;`);
    await run(`$('.scene-bar .theme-toggle').click();`);
    const after = await run(`return document.documentElement.dataset.theme;`);
    await run(`$('.scene-bar .theme-toggle').click();`);
    assert(before !== after, `${before} → ${after}`);
  });
  await check('Atölyeden klasik görünüme dönüş', async () => {
    await run(`byText('.scene-bar button', 'Klasik Görünüme Dön').click();`);
    await page.waitFor(`document.querySelector('.app-frame .profile')`, 8000, 'classic view');
  });
} finally {
  const appErrors = page.logs.filter(l => !/status of 401 .*\/api\/auth\/(me|logout)/.test(l.text));
  results.forEach(r => console.log(r.join(' | ')));
  console.log('console (filtered):', JSON.stringify(appErrors, null, 1));
  console.log('reading \'id\':', page.logs.some(l => l.text.includes("reading 'id'")));
  const failed = results.filter(r => r[0] !== 'ok').length;
  console.log(JSON.stringify({ result: failed ? 'failed' : 'passed', passed: results.length - failed, failed, profile: page.profile }));
  await run(`await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-BARBEL-Request': '1' } }).catch(() => {});`).catch(() => {});
  await page.close();
  if (failed) process.exitCode = 1;
}
