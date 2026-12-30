// (LNS-F65) سلّة المسح: قائمة المنتجات ما بتنزل إلا لمّا تنفتح السلّة · والمسح قبل ما توصل ما بيضيع · والنت المقطوع بيحاول من جديد
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const RE = /products\?select=id,name,barcode,image_url&order=id/;
(async () => {
  await H.seed(); const P = (await (await fetch(H.M + '/rest/v1/products?select=id,name,barcode&barcode=not.is.null&limit=20')).json()).filter(p => String(p.barcode || '').length >= 4); if (P.length < 2) { console.log('✘ بيانات'); process.exit(1); }
  const A = String(P[0].barcode), B = String(P[1].barcode); let hits = 0, mode = 'ok', gate = null;
  const o = await H.open('home.html', { init: H.ADMIN_INIT + ";try{if(!sessionStorage.__z){sessionStorage.__z=1;localStorage.removeItem('gmt_basket_v1')}}catch(e){}", w: 390, h: 844, wait: 6000, before: ctx => { ctx.on('request', q => { if (RE.test(decodeURIComponent(q.url())) && q.method() === 'GET') hits++; }); } }), pg = o.pg;
await pg.route(u => RE.test(decodeURIComponent(String(u))), async r => { if (r.request().method() === 'OPTIONS') return r.fallback(); if (mode === 'down') return r.abort(); if (gate) await gate; return r.fallback(); });
  ok(hits === 0, 'فتح الرئيسية: القائمة ما نزلت');
  ok(await pg.evaluate(() => getComputedStyle(document.getElementById('gmt-basket-btn')).display !== 'none'), 'وزرّ 🧺 ظاهر');
  const scan = c => pg.evaluate(async code => { document.activeElement && document.activeElement.blur(); for (const ch of code) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, c);
  const items = () => pg.evaluate(() => GMTBasket.items().map(i => [i.barcode, i.qty, !!i.unknown, i.name]));
  let go; gate = new Promise(r => { go = r; });
  await pg.evaluate(() => document.getElementById('gmt-basket-btn').click()); await pg.waitForTimeout(300); ok(hits > 0, 'فتح السلّة ⇒ القائمة انطلبت');
  await scan(A); await pg.waitForTimeout(400); await scan(A); await pg.evaluate(c => { GMTBasketBar._addCode(c, 'manual'); }, B); await pg.waitForTimeout(300);
  ok((await items()).length === 0 && await pg.evaluate(() => /عم توصل/.test(document.querySelector('[data-bb-msg]').textContent)), 'قبل ما توصل: بيقول إنّها عم توصل');
  go(); await pg.waitForTimeout(900); let I = await items();
  ok(I.length === 2 && I.some(x => x[0] === A && x[1] === 2 && !x[2] && x[3]) && I.some(x => x[0] === B && x[1] === 1 && !x[2]), 'وصلت ⇒ التلات مسحات انضافوا بأسمائهم: ' + JSON.stringify(I).slice(0, 160));
  await scan(B); await pg.waitForTimeout(300); I = await items(); ok(I.some(x => x[0] === B && x[1] === 2), 'وبعدها المسح فوري');
  const h0 = hits; await pg.evaluate(() => { GMTBasketBar.close(); document.getElementById('gmt-basket-btn').click(); }); await pg.waitForTimeout(400); ok(hits === h0, 'سكّرها وفتحها ⇒ ما بتنزل من جديد');
  gate = null; mode = 'down'; await pg.evaluate(() => GMTBasket.clear()); await pg.reload(); await pg.waitForTimeout(4500); await pg.evaluate(() => document.getElementById('gmt-basket-btn').click()); await pg.waitForTimeout(500);
  await pg.evaluate(c => { GMTBasketBar._addCode(c, 'manual'); }, A); for (let k = 0; k < 10; k++) { I = await items(); if (I.length) break; await pg.waitForTimeout(1000); } ok(I.length === 1 && I[0][2] && I[0][0] === A, 'النت مقطوع ⇒ الباركود بينحفظ للمراجعة وما بيضيع');
  mode = 'ok'; await scan(B); for (let k = 0; k < 20; k++) { I = await items(); if (I.length > 1) break; await pg.waitForTimeout(500); } ok(I.some(x => x[0] === B && !x[2]), 'رجع النت ⇒ بيعرف المنتج لحاله');
  const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
