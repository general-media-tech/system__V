// (STO-F107 · seq 3101) البحث الأوّل ورابط #q= على موبايل ضعيف: ما في كتلة طويلة · آخر كلمة هي يلي بتبيّن · المسح بالنصّ ما بيرجّع نتائج
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const W = ['بطارية كانون', 'عدسة كانون RF', 'شاحن سوني', 'ترايبود معدني', 'مايك لاسلكي', 'إضاءة ليد'];
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'منوّع' }], products: Array.from({ length: 700 }, (_, i) => ({ id: 'p' + i, name: W[i % 6] + ' LP-E' + i + ' موديل ' + (i * 7), price: 10 + i, images: ['logo.jpg'], category_ids: ['c1'], alt_names: 'canon sony ' + i, compat: 'EOS R' + (i % 9), options: i % 5 ? [] : [{ name: 'لون', values: [{ name: 'أسود ' + i }, { name: 'أبيض ' + i }] }] })) }]);
  const { browser, pg, ctx, errs } = await H.open('store.html', { w: 390, mobile: true, init: "try{localStorage.removeItem('gmt_session')}catch(e){}", wait: 3500 });
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 10 });
  const n = () => pg.evaluate(() => document.querySelectorAll('[data-sr-id]').length);
  const r = await pg.evaluate(async () => { let max = 0, last = performance.now(), on = true; (function t() { const x = performance.now(); max = Math.max(max, x - last); last = x; if (on) setTimeout(t, 0); })();
    const t0 = performance.now(); performSearch('شاحن'); const sync = performance.now() - t0; const wait = !!document.querySelector('#search-results-section'); while (!document.querySelector('[data-sr-id]') && performance.now() - t0 < 20000) await new Promise(r => setTimeout(r, 20)); on = false; return { sync: Math.round(sync), wait, total: Math.round(performance.now() - t0) }; });
  ok(r.sync < 400, 'أوّل بحث على موبايل أبطأ ١٠× بيرجّع الصفحة فوراً ' + JSON.stringify(r));
  ok(r.wait, 'وبيبيّن للزبون إنّو عم يبحث أو النتائج نفسها');
  ok(await n() >= 100, 'كلّ النتائج بتبيّن (' + await n() + ')');
  await pg.evaluate(() => { _srC = new WeakMap(); performSearch('مايك'); performSearch('ترايبود'); }); await pg.waitForTimeout(6000);
  ok(await pg.evaluate(() => Array.from(document.querySelectorAll('[data-sr-id]')).every(e => +e.dataset.srId.slice(1) % 6 === 3) && document.querySelectorAll('#search-results-section').length === 1), 'كلمتين ورا بعض ⇐ الأخيرة بس');
  await pg.evaluate(() => { _srC = new WeakMap(); performSearch('إضاءة'); performSearch(''); }); await pg.waitForTimeout(5000);
  ok(await n() === 0 && await pg.evaluate(() => !document.querySelector('#search-results-section') && !document.getElementById('main-content').classList.contains('gmt-searching')), 'مسح البحث بالنصّ ⇐ الصفحة العادية بترجع وبتضلّ');
  const bad = errs.filter(e => !/favicon|404|Failed to load|net::/.test(e)); ok(!bad.length, 'بلا أخطاء JS ' + bad.slice(0, 2));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
