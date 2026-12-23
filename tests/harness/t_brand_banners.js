// (STO-F90 · seq 2467–2471) بنرات الماركات: القديم المدموج ما بينعرض · الشعارات بتتبدّل · الكبسة بتفتح منتجات الماركة · نفسها بالموقع
const H = require('./h.js'), fs = require('fs'), path = require('path'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const OLD = 'https://general-media-tech.github.io/system__V/img/p/s/1000571728_1776016874032.jpg';
const st = { categories: [{ id: 'c1', name: 'قسم', order: 0, banners: [{ image: OLD, link: '' }] }], banners: [{ id: 'b1', image: OLD, link: '', title: '' }], offers: [], branches: [], packages: [],
  products: [{ id: 'p1', name: 'DJI Mini 4', price: 100, category_id: 'c1', images: [] }, { id: 'p2', name: 'حقيبة', price: 20, category_id: 'c1', images: [], specs: [{ label: 'الماركة', value: 'Godox' }] }, { id: 'p3', name: 'شيء عادي', price: 5, category_id: 'c1', images: [] }] };
const V = `try{ localStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
(async () => {
  const B = (() => { const g = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(__dirname, '../../gmt-brands.js'), 'utf8'))(g, g); return g.GMTBrands; })();
  const miss = B.list.filter(b => { const f = path.join(__dirname, '../..', b.logo.split('?')[0]); return !fs.existsSync(f) || !/<svg/.test(fs.readFileSync(f, 'utf8')) || /<script/i.test(fs.readFileSync(f, 'utf8')); });
  ok(B.list.length >= 17 && !miss.length, 'كلّ ماركة إلها شعار SVG سليم (' + B.list.length + ') ' + miss.map(x => x.k));
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]); const home = r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(st) });
  const o = await H.open('logo.jpg', { init: V, w: 390, h: 844, mobile: true, wait: 0 }); await o.ctx.route(/home\.json/, home);
  await o.pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(3500);
  const a = await o.pg.evaluate(() => ({ old: /1000571728/.test(document.getElementById('main-content').innerHTML), n: document.querySelectorAll('#main-banner-slider .gbr').length, btn: [...document.querySelectorAll('#main-banner-slider button.gbr')].map(x => x.dataset.brand).sort().join(), on: (document.querySelector('#main-banner-slider .banner-slide.active .gbr') || {}).dataset?.brand, src: document.querySelectorAll('#main-banner-slider .gbr img[src]').length, w: (document.querySelector('#main-banner-slider .banner-slide.active img') || {}).naturalWidth }));
  ok(!a.old && a.n === B.list.length, 'البنر المدموج مو معروض، والماركات كلّها موجودة ' + a.n);
  ok(a.btn === 'dji,godox', 'زرّ «تصفّح منتجات» للّي إلها منتجات بس: ' + a.btn); ok(a.w > 0 && a.src <= 4, 'الشعار انرسم، والباقي بيتحمّل لدوره (' + a.src + ')');
  await o.pg.waitForTimeout(4600); const on2 = await o.pg.evaluate(() => document.querySelector('#main-banner-slider .banner-slide.active .gbr').dataset.brand); ok(on2 !== a.on, 'بيتبدّل لحاله: ' + a.on + ' ⇐ ' + on2);
  await o.pg.evaluate(() => document.querySelector('#main-banner-slider [data-brand="dji"]').click()); await o.pg.waitForTimeout(500);
  const s = await o.pg.evaluate(() => ({ v: document.getElementById('search-input').value, c: [...document.querySelectorAll('#search-results-section h4')].filter(x => /DJI Mini/.test(x.textContent)).length, all: document.querySelectorAll('#search-results-section .sr-row h4').length })); ok(s.v === 'DJI' && s.c === 1 && s.all === 1, 'الكبسة بتفتح منتجات الماركة ' + JSON.stringify(s));
  await o.pg.goto(H.BASE + 'store.html?x=1#q=Godox', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(3500); ok(await o.pg.evaluate(() => document.getElementById('search-input').value === 'Godox' && !!document.getElementById('search-results-section')), 'رابط الموقع #q= بيفتح البحث');
  const e1 = o.errs.filter(x => !/Failed to load|favicon|status of|ERR_/.test(x)); ok(!e1.length, 'المتجر بلا أخطاء JS ' + e1.slice(0, 2)); await o.browser.close();
  const w = await H.open('logo.jpg', { init: V, w: 1366, h: 900, wait: 0 }); await w.ctx.route(/home\.json/, home); await w.pg.goto(H.BASE + 'site.html', { waitUntil: 'load' }); await w.pg.waitForTimeout(3500);
  const q = await w.pg.evaluate(() => { const b = document.getElementById('brands-box'); return { n: b.querySelectorAll('.gbr').length, on: b.querySelectorAll('.gbr.on').length, btn: b.querySelectorAll('button.gbr').length, h: b.offsetHeight, hs: document.documentElement.scrollWidth - innerWidth }; });
  ok(q.n === B.list.length && q.on === 1 && q.btn === 2 && q.h > 150 && q.hs <= 1, 'الموقع: نفس البنرات وبروابطها ' + JSON.stringify(q));
  const e2 = w.errs.filter(x => !/Failed to load|favicon|status of|ERR_/.test(x)); ok(!e2.length, 'الموقع بلا أخطاء JS ' + e2.slice(0, 2)); await w.pg.evaluate(() => document.getElementById('brands-sec').scrollIntoView({ block: 'center' })); await w.pg.waitForTimeout(700); if (process.env.SHOT) await w.pg.screenshot({ path: process.env.SHOT }); await w.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack.slice(0, 400)); process.exit(1); });
