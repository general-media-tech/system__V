// (STO-Y20) المنتجات بترسم أوّل ما تجهز بيانتها: ملفّات الحساب والبطاقة والتثبيت البطيئة ما بتوقّفها، وبعدها كلّ شي بيوصل ويشتغل
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const cats = [{ id: 'c1', name: 'عدسات', order: 1 }], IMG = 'https://x.test/a.jpg', P = Array.from({ length: 8 }, (_, i) => ({ id: 's_' + i, name: 'منتج ' + i, price: 10 + i, images: [IMG], category_id: 'c1', stock: 3 }));
const full = { id: 1, updated_at: '2026-11-01T10:00:00Z', categories: cats, banners: [], offers: [], branches: [], products: P.map(p => ({ ...p, description: 'وصف كامل ' + p.id, specs: [{ label: 'الوزن', value: '100 غ' }] })) }, light = { ...full, __src_updated_at: full.updated_at, products: P };
const SLOW = /gmt-(store-card|store-onboard|store-info|store-ref|store-account|pwa|fitrow)\.js/;
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [full]);
  const o = await H.open('logo.jpg', { w: 390, h: 844, wait: 0, init: "try{localStorage.removeItem('gmt_session')}catch(e){}" }), pg = o.pg, at = {}, t0 = () => Date.now(); let slow = 4000;
  await o.ctx.route(SLOW, async r => { await new Promise(z => setTimeout(z, slow)); return r.continue(); });
  await o.ctx.route(/home\.json/, async r => { await new Promise(z => setTimeout(z, 700)); at.home = t0(); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(light) }); });
  pg.on('request', q => { if (/rest\/v1\/gmt_store\?.*select=\*/.test(q.url()) && !at.full) at.full = t0(); });
  await pg.goto(H.BASE + 'store.html?skip_intro=1#product=s_3', { waitUntil: 'commit' });
  const seen = await pg.waitForFunction(() => document.querySelectorAll('.pc').length >= 8 && (performance.timing.domContentLoadedEventStart ? 'بعد الجهوزيّة' : 'loading'), null, { timeout: 3800, polling: 50 }).then(h => h.jsonValue()).catch(() => null);
  ok(seen === 'loading', 'المنتجات ظهرت والملفّات البطيئة لسّا عم تنزل (' + seen + ')');
  ok(await pg.evaluate(() => !window.GMTStoreInfo && !window.GMTStoreOnboard), 'وفعلاً ما كانوا وصلوا');
  await pg.evaluate(() => { const b = document.createElement('div'); b.innerHTML = [...document.querySelectorAll('[onclick*="GMTStoreInfo.open"]')].map(x => '<i onclick="' + x.getAttribute('onclick').replace(/"/g, '&quot;') + '"></i>').join(''); b.querySelectorAll('i').forEach(i => i.onclick(new Event('click', { cancelable: true }))); });
  await pg.waitForFunction(() => document.readyState !== 'loading' && window.GMTStoreInfo && window.GMTStoreOnboard && window.GMTStoreRef && window.GMTStoreCard, null, { timeout: 12000 }).then(() => ok(true, 'بعدها كلّ الملفّات وصلت')).catch(() => ok(false, 'ملفّ ما وصل'));
  ok(at.full && at.home && at.full >= at.home, 'الكتالوج الكامل ما زاحم الخفيف (بلّش بعده بـ' + (at.full - at.home) + ' ملّي)');
  await pg.waitForFunction(() => store.__light === false && /وصف كامل s_3/.test(document.getElementById('product-modal')?.innerText || ''), null, { timeout: 12000 }).then(() => ok(true, 'رابط المنتج انفتح وكمّل وصفه')).catch(() => ok(false, 'رابط المنتج ما كمّل'));
  ok(await pg.evaluate(() => /الوزن/.test(document.getElementById('product-modal').innerText)), 'ومواصفاته'); ok(await pg.evaluate(() => { try { GMTStoreInfo.open('delivery'); return true; } catch (_) { return false; } }), '«التوصيل» بيفتح');
  ok(await pg.evaluate(() => [...document.querySelectorAll('img[src*="logo-sm"],img[src*="canon-sm"]')].every(i => !i.complete || i.naturalWidth > 100)), 'الشعارات الخفيفة موجودة');
  /* النسخة الخفيفة ما وصلت ⇒ الكامل بيبلّش فوراً */
  await pg.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); slow = 0; at.full = 0; await o.ctx.unroute(/home\.json/); await o.ctx.route(/store_?\/?home\.json/, r => r.abort());
  await pg.goto(H.BASE + 'store.html?skip_intro=1&b=2', { waitUntil: 'commit' }); await pg.waitForFunction(() => document.querySelectorAll('.pc').length >= 8 && store.__light === false, null, { timeout: 9000 }).then(() => ok(true, 'بلا النسخة الخفيفة: الكامل بيكفّي')).catch(() => ok(false, 'بلا الخفيفة ما ظهر شي'));
  const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 2)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
