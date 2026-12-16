// (LNS-D05a) GMTBasket: إضافة · +١ لنفس المنتج · remove · undoLast · clear · persistence · ضربة سكانر سريعة تُلتقط · كتابة بطيئة لا · باركود مجهول
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  const { browser, ctx, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 3500 });
  const src = fs.readFileSync(path.join(__dirname, '../../gmt-scanbasket.js'), 'utf8');
  await pg.addScriptTag({ content: src });
  const R = await pg.evaluate(async () => {
    const o = {}, B = GMTBasket; B.clear(); B.setProducts([{ id: 'p1', name: 'كاميرا', barcode: '6901234567890' }, { id: 'p2', name: 'عدسة', barcode: '0123456789012' }]);
    o.a1 = B.add('6901234567890'); o.a2 = B.add('6901234567890'); o.a3 = B.add('p2', 3, 'manual'); o.unk = B.add('9999999999');
    o.items = B.items().map(i => i.pid + ':' + i.qty).join(','); o.count = B.count();
    o.u = B.undoLast(); o.afterUndo = B.items().map(i => i.pid + ':' + i.qty).join(','); B.set('p1', 5); o.set = B.items()[0].qty; B.remove('p2'); o.afterRm = B.items().length;
    o.url = B.to('purchase'); o.persist = JSON.parse(localStorage.getItem('gmt_basket_v1')).items.length; B.clear(); o.cleared = B.count();
    // سكانر: ٦ حروف بفاصل ٥م.ث ثمّ Enter خارج input
    B.listen({}); const press = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    for (const c of '0123456789012') { press(c); await new Promise(r => setTimeout(r, 5)); } press('Enter'); o.scan = B.count();
    for (const c of '6901234567890') { press(c); await new Promise(r => setTimeout(r, 120)); } press('Enter'); o.slow = B.count();   // كتابة بطيئة ⇒ لا
    const inp = document.createElement('input'); document.body.appendChild(inp); inp.focus(); for (const c of '6901234567890') inp.dispatchEvent(new KeyboardEvent('keydown', { key: c, bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); o.inInput = B.count();
    return o; });
  ok(R.a1.ok && R.a2.qty === 2 && R.a3.qty === 3, 'إضافة + «+١ لنفس المنتج» + بالـpid: ' + R.items);
  ok(R.unk.unknown === true && R.items === 'p1:2,p2:3' && R.count === 5, 'باركود مجهول ⇒ unknown ولا يضيف');
  ok(R.u === true && R.afterUndo === 'p1:2,p2:0'.replace(',p2:0', '') || R.afterUndo === 'p1:2', 'undoLast يلغي آخر إضافة: ' + R.afterUndo);
  ok(R.set === 5 && R.afterRm === 1, 'set + remove');
  ok(/^\?basket=b[0-9a-z]+&a=purchase$/.test(R.url) && R.persist === 1, 'رابط التسليم + persistence: ' + R.url);
  ok(R.cleared === 0, 'clear');
  ok(R.scan === 1, 'ضربة سكانر سريعة تُلتقط (p2)');
  ok(R.slow === 1, 'كتابة بطيئة (١٢٠م.ث بين الحروف) ما بتنلتقط');
  ok(R.inInput === 1, 'داخل input ما بتنلتقط');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
