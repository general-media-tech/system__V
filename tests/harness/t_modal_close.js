// (SH-F21 · 22 ك1) كلّ نافذة لازم تتسكّر: زرّ «إغلاق» كان ميّتاً (onclick بمتغيّر محلّي) بلوحة التدقيق · التسويات · إغلاق اليوم ·
// والنداء من الكود (_gmtClose) كان يرفض نوافذ dismissible:false · ورجوع الهاتف كان يترك الصفحة مقفولة عن التمرير
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const st = pg => pg.evaluate(() => ({ n: GMTModal.count(), lock: document.body.classList.contains('gmt-modal-open') || getComputedStyle(document.body).overflowY === 'hidden' }));
const clickClose = (pg, id) => pg.evaluate(i => { const m = document.getElementById(i); if (!m) return 'ما انفتحت'; const b = [...m.querySelectorAll('button')].find(b => /إغلاق|^\s*[×✕✖]\s*$/.test(b.textContent) || /إغلاق/.test(b.title || '') || /\.close\(\)/.test(b.getAttribute('onclick') || '')); if (!b) return 'بلا زرّ'; b.click(); return document.getElementById(i) ? 'لسا مفتوحة' : 'تسكّرت'; }, id);
(async () => {
  await H.seed();
  // ① الجرد: لوحة التدقيق
  let o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg;
  await pg.evaluate(() => { GMTIntegrity.open(); }); await pg.waitForTimeout(1500);
  ok(await clickClose(pg, 'intg-ov') === 'تسكّرت', '① لوحة «تدقيق الفواتير والجرد»: زرّ إغلاق بيسكّرها');
  await pg.evaluate(() => { GMTIntegrity.open(); }); await pg.waitForTimeout(500); await pg.evaluate(() => { GMTIntegrity.open(); }); await pg.waitForTimeout(500);
  ok((await st(pg)).n === 1, '① فتحها مرّتين ⇒ نافذة وحدة (ما بتتكدّس)');
  await clickClose(pg, 'intg-ov'); await pg.waitForTimeout(900); await pg.evaluate(() => { GMTIntegrity.open(); }); await pg.waitForTimeout(1200);
  await pg.goBack({ waitUntil: 'commit', timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(800); let s = await st(pg);
  ok(s.n === 0 && !s.lock && await pg.evaluate(() => !document.getElementById('intg-ov')), '① رجوع الهاتف: تسكّرت والصفحة بتتمرّر: ' + JSON.stringify(s)); 
  // نافذة بخطوتين (متل الودائع والاشتراكات): رجوع ⇒ خطوة لورا وبتضلّ · رجوع تاني ⇒ بتتسكّر · وولا مرّة منطلع من الصفحة
  await pg.evaluate(() => { window.__step = 2; GMTModal.open({ title: 'خطوات', body: 'x', onBack: () => { if (window.__step > 1) { window.__step--; return true; } return false; } }); }); await pg.waitForTimeout(500);
  await pg.evaluate(() => history.back()); await pg.waitForTimeout(700); const a1 = [(await st(pg)).n, await pg.evaluate(() => window.__step)];
  await pg.evaluate(() => history.back()); await pg.waitForTimeout(700); const a2 = (await st(pg)).n;
  ok(a1[0] === 1 && a1[1] === 1 && a2 === 0 && /inventory/.test(pg.url()), '① نافذة بخطوات: رجوع خطوة ⇐ رجوع بيسكّر ⇐ الصفحة باقية: ' + JSON.stringify([a1, a2]));
  await o.browser.close();
  // ② لوحة نقطة البيع: التسويات
  o = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 }); pg = o.pg;
  const br = await pg.evaluate(() => ((window.branches || []).find(b => b.key_name) || { key_name: 'haleb' }).key_name);
  await pg.evaluate(k => { try { GMTSettlements.open(k); } catch (e) { window.__e = String(e); } }, br); await pg.waitForTimeout(1500);
  const c2 = await clickClose(pg, 'settl-ov'); ok(c2 === 'تسكّرت' && (await st(pg)).n === 0, '② لوحة التسويات: ' + c2 + ' ' + (await pg.evaluate(() => window.__e || ''))); await o.browser.close();
  // ③ نقطة البيع: إغلاق اليوم
  o = await H.open('pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 }); pg = o.pg;
  await pg.evaluate(async () => { if (!branch || !branch.key) branch = { key: 'haleb', name: 'حلب' }; await openDailyClose(); }); await pg.waitForTimeout(900);
  const c3 = await clickClose(pg, 'daily-close-modal'); ok(c3 === 'تسكّرت' && !(await st(pg)).lock, '③ إغلاق اليوم بنقطة البيع: ' + c3);
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(2); });
