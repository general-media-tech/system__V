// (STO-F109 · seq 3170) أخطاء المتجر عالنت الضعيف: طلب أسعار واحد · أسماء الفروع محفوظة · الكتالوج ما بينقطع بعد ٢٠ ثانية · «الصورة مو مبنيّة» مو خطأ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const inv = [{ id: 'aaaaaaaa-0000-0000-0000-000000000001', price: 77, daraa: 2, haleb: 1 }, { id: 'aaaaaaaa-0000-0000-0000-000000000002', price: 5, daraa: 0, haleb: 0 }];
  const { browser, pg } = await H.open('store.html', { w: 390, h: 800, wait: 4000 });
  let P = [], C = 0, sig = null;
  await pg.route(/\/rest\/v1\/products\?select=id,price/, r => { P.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(inv) }); });
  await pg.route(/\/rest\/v1\/inv_columns/, r => { C++; return r.fulfill({ status: 200, contentType: 'application/json', body: '[{"key_name":"daraa"},{"key_name":"haleb"},{"key_name":"china"}]' }); });
  const run = o => pg.evaluate(async o => { _invAt = 0; if (o.fresh) _invOkAt = 0; if (o.wipe) localStorage.removeItem('gmt_store_inv_keys'); if (o.rec) { _invMiss = false; _lastRec = { products: [{ id: 's1', inv_id: 'aaaaaaaa-0000-0000-0000-000000000001', name: 'x', price: 1, images: ['a.jpg'], specs: [{ label: 'a', value: 'b' }] }], categories: [] }; } await _invRefresh(); const m = _invMap || {}; return { a: m['aaaaaaaa-0000-0000-0000-000000000001'], n: Object.keys(m).length }; }, o);
  let x = await run({ fresh: 1, wipe: 1, rec: 1 });
  ok(P.length === 1 && !/id=in\./.test(P[0]) && P[0].length < 400, 'طلب أسعار واحد ورابطه قصير: ' + P.length + ' · ' + (P[0] || '').length + ' حرف');
  ok(x.a && x.a.p === 77 && x.a.q === 3 && x.n === 2, 'السعر والكمّية صح، والباقي محفوظ لمّا يوصل الكتالوج الكامل: ' + JSON.stringify(x));
  ok(C === 1 && !/china/.test(P[0]), 'أسماء الفروع انجابت مرّة (بلا الصين)');
  await run({ fresh: 1 }); ok(C === 1 && P.length === 2, 'التحديث التاني: الأسماء من المحفوظ');
  await pg.evaluate(() => { localStorage.removeItem('gmt_session'); sessionStorage.removeItem('gmt_admin_mode'); });   /* زبون */
  await run({}); ok(P.length === 2, 'الزبون: أقلّ من ٥ دقايق ⇒ بلا طلب ' + P.length);
  await pg.evaluate(() => { _invMiss = true; }); await run({}); ok(P.length === 3, 'ناقص سعر ⇒ بينجاب فوراً');
  sig = await pg.evaluate(async () => { const o = window.fetch; let s = null; window.fetch = function (u, i) { if (/gmt_store\?/.test(String(u && u.url || u))) s = !!(i && i.signal); return o.apply(this, arguments); }; const src = String(fetchStoreRecord); window.fetch = o; return /_longSignal\(90000\)/.test(src); });
  ok(sig, 'الكتالوج الكامل بمهلة ٩٠ ثانية');
  const bugs = await pg.evaluate(async () => { localStorage.removeItem('gmt_bugs_v3'); const src = String(_gmtLensUrl); return /__gmtRealFetch \|\| fetch\)\(pub, \{ method: 'HEAD'/.test(src); });
  ok(bugs, 'سؤال «الصورة مبنيّة؟» ما بينكتب خطأ حرج');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
