// (INV-F91 · سجلّ 3289) سلّة جهاز المستودع بتنزل على النقطة من الجهاز نفسه: فوق الموجود · مرّة وحدة · المجهول بيضلّ · الموظّف ما بيشوف الزرّ
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), U = '%D9%85%D8%B3%D8%AA%D9%88%D8%AF%D8%B9.html#quick';
(async () => {
  const { prods } = await H.seed(), P = prods.map(p => String(p.id)), BC = prods.map(p => p.barcode);
  await H.call('/rest/v1/products?id=eq.' + P[0], { haleb: 3 }, 'PATCH'); await H.call('/rest/v1/products?id=eq.' + P[1], { haleb: 0 }, 'PATCH');
  const q = async id => (await H.call('/rest/v1/products?id=eq.' + id + '&select=haleb', undefined, 'GET'))[0].haleb;
  const { browser, pg, errs } = await H.open(U, { w: 390, mobile: true, wait: 5000 });
  await pg.evaluate(() => { localStorage.removeItem('gmt_basket_v1'); }); await pg.reload(); await sleep(4500);
  await pg.evaluate(() => { window.__said = []; GMTAsk.confirm = async t => { __said.push(t); return true; }; if (window.GMTAuth) GMTAuth.ask = async () => true; });
  await pg.selectOption('[data-q="purpose"]', 'count');
  for (const c of [BC[0], BC[0], BC[1], '999000111222']) { await pg.fill('[data-q="code"]', c); await pg.press('[data-q="code"]', 'Enter'); await sleep(150); }
  const say = () => pg.evaluate(() => document.querySelector('[data-q="msg"]').innerText), press = async () => { await pg.locator('.row [data-act="stockin"]').first().click(); await sleep(2500); };
  await press(); ok(/اختار النقطة/.test(await say()) && await q(P[0]) === 3, 'بلا نقطة ⇐ ما بينزل شي');
  await pg.selectOption('[data-q="branch"]', 'haleb'); ok(/حلب/.test(await pg.locator('.row [data-act="stockin"]').first().innerText()), 'الزرّ بيكتب اسم النقطة');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/stockin.png' });
  const snap = await pg.evaluate(() => GMTBasket.snapshot());
  await press(); const a = await q(P[0]), b = await q(P[1]);
  ok(a === 5 && b === 1, 'انضافت فوق الموجود: 3+2=' + a + ' · 0+1=' + b); ok(/3 ⇐ 5/.test((await pg.evaluate(() => __said)).join()), 'التأكيد بيبيّن شو بيصير بالموجود');
  const T = (await H.call('/rest/v1/branch_stock_transfers?to_branch=eq.haleb&select=*', undefined, 'GET')).filter(t => String(t.note).includes(snap.id)); ok(T.length === 1 && T[0].status === 'received', 'فاتورة وحدة مستلَمة وعليها رقم السلّة');
  const left = await pg.evaluate(() => GMTBasket.snapshot()); ok(left.items.length === 1 && left.items[0].unknown && left.id !== snap.id, 'المجهول ضلّ بسلّة جديدة');
  /* نفس السلّة كمان مرّة (رجوع من محفوظة/ملفّ) */
  await pg.evaluate(s => GMTBasket.restore(s), snap); await press(); ok(/نازلة من قبل/.test(await say()) && await q(P[0]) === 5, 'نفس السلّة ما بتنزل مرّتين');
  await pg.evaluate(s => { GMTBasket.clear(); GMTBasket.setMeta({ from: s.id, branch: 'haleb', purpose: 'count' }); }, snap); await pg.fill('[data-q="code"]', BC[0]); await pg.press('[data-q="code"]', 'Enter'); await sleep(400); await press(); ok(/نازلة من قبل/.test(await say()) && await q(P[0]) === 5, 'ولا ملفّ الإكسل تبعها — ' + await say() + JSON.stringify(await pg.evaluate(() => GMTBasket.snapshot())));
  const e = errs.filter(x => !/Failed to load|favicon|status of/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 2)); await browser.close();
  const s = await H.open(U, { init: H.STAFF_INIT, w: 390, mobile: true, wait: 5000 }); ok(await s.pg.locator('[data-act="stockin"]').count() === 0, 'الموظّف ما بيشوف الزرّ'); await s.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
