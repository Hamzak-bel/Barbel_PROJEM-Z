// Run only against a disposable test database with unreviewed demo requests.
import { launch, HELPERS } from './cdp.mjs';
import assert from 'node:assert/strict';

if (process.env.REVIEW_TEST_DB !== 'disposable') throw Error('Requires a disposable test database.');
const page = await launch({port: 9351});
const base = process.env.UI_BASE || 'http://localhost:5173/';
const run = code => page.eval(HELPERS + code);
const wait = selector => page.waitFor('document.querySelector(' + JSON.stringify(selector) + ')', 20000, selector);
async function login(identifier, password) {
  await wait('.login-form');
  await run(`const f=$('.login-form'); fill(f,${JSON.stringify({identifier,password})}); f.requestSubmit();`);
  await wait('.app-frame .profile');
}
async function openCompleted() {
  await wait('.side-nav');
  await run("byText('.side-nav button','Servis taleplerim').click()");
  await wait('.row-open');
  await run("byText('tbody tr','Tamamlandı').querySelector('.row-open').click()");
  await wait('section.review-box button');
}
async function save(score, text) {
  await run("$('.review-box button').click()");
  await wait('.review-stars');
  await run(`$$('.review-stars input')[${score-1}].click(); setValue($('.review-form textarea'),${JSON.stringify(text)});`);
  await run("$('.review-form button').click()");
  await wait('.review-text');
  assert.equal(await run("return $('.review-text').textContent"), text);
  assert.equal(await run("return $('.review-gold').textContent.length"), score);
}
try {
  await page.size(1366,900);
  await page.goto(base);
  await wait('.forgot-link');
  await run("$('.forgot-link').click()");
  await wait('.forgot-dialog[open]');
  await page.key('Escape','Escape');
  await page.waitFor("!document.querySelector('.forgot-dialog[open]')");
  await run("$('.forgot-link').click(); $('.forgot-dialog .primary').click()");
  await wait('.support-panel');
  await run("$('.support-trigger').click(); $('.forgot-link').click(); byText('.forgot-dialog button','Kapat').click()");
  await page.waitFor("!document.querySelector('.forgot-dialog[open]')");
  console.log('modal, Escape, support OK');
  await login('barbel_musteri',process.env.DEMO_USER_PASSWORD);
  await openCompleted();
  await save(5,'<b>Test</b>');
  assert.equal(await run("return !!$('.review-text b')"),false);
  await page.goto(base);
  await openCompleted();
  assert.equal(await run("return $('.review-text').textContent"),'<b>Test</b>');
  await save(4,'Güncellendi');
  console.log('create, text escaping, refresh, edit OK');
  for (const [id,password] of [['barbel_teknisyen',process.env.DEMO_TECH_PASSWORD],['barbel_yonetici',process.env.DEMO_ADMIN_PASSWORD]]) {
    await run("$('.logout-link').click()");
    await login(id,password);
    await run("byText('.side-nav button','Müşteri '+(" + (id==='barbel_teknisyen') + "?'Değerlendirmeleri':'Memnuniyeti')).click()");
    await wait('.review-text');
    assert.equal(await run("return $('.review-text').textContent"),'Güncellendi');
    for (const w of [1366,768,390]) {
      await page.size(w,850);
      await run("$('.topbar .theme-toggle').click()");
      await new Promise(resolve => setTimeout(resolve,400));
      assert(await run("return document.documentElement.scrollWidth <= innerWidth && $('.review-text').getBoundingClientRect().right <= innerWidth+1"),'overflow '+w);
    }
    await page.size(1366,900);
    console.log(id,'responsive OK');
  }
  assert(await run("return $('.review-form').textContent.includes('1/3')"));
  await run("setValue($('.review-grid select'),'2')");
  await page.waitFor("document.body.textContent.includes('Bu filtrelere')");
  console.log('stats and filter OK');
} finally { await page.close(); }
