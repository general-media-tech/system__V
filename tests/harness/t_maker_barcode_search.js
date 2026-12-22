// (INV-F40a) باركود الشركة المصنِّعة (products.maker_barcode) صار يُبحَث ويُمسَح: البحث الذكي · ماسح الأدمن · أعمدة نقطة البيع · مُطبِّع الجرد
const H = require('./h.js'); const fs = require('fs');
let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { w: 390, h: 800, wait: 2500 });
  const r = await pg.evaluate(() => {
    const A = window.GMTAdminScan.create({ branch: 't', storage: { getItem() { return null; }, setItem() {}, removeItem() {} },
      products: [{ id: 1, name: 'كاميرا', barcode: '111', maker_barcode: '4960999999999' }, { id: 2, name: 'عدسة', barcode: '222' }] });
    const s = A.add('4960999999999'), n = A.add('999000');
    const S = window.GMTSuggest;
    return { scan: s && s.type, scanItem: s && s.item && s.item.pid, none: n && n.type,
      hit: !!(S && S.hitsProduct('4960999999999', { name: 'كاميرا', barcode: '111', maker_barcode: '4960999999999' })),
      miss: !!(S && S.hitsProduct('4960999999999', { name: 'كاميرا', barcode: '111' })) };
  });
  ok(r.scan === 'product' && String(r.scanItem) === '1', 'مسح باركود الشركة بماسح الأدمن ⇒ يفتح المنتج · ' + JSON.stringify(r));
  ok(r.none !== 'product', 'باركود مجهول ⇒ لا منتج');
  ok(r.hit && !r.miss, 'البحث الذكي: يلقاه بـmaker_barcode ولا يلقاه بدونه');
  const src = fs.readFileSync('pos.html', 'utf8'), inv = fs.readFileSync('inventory.html', 'utf8');
  ok(/_xc = \[[^\]]*'maker_barcode'\]/.test(src) && /_xc2 = \[[^\]]*'maker_barcode'\]/.test(src), 'أعمدة نقطة البيع الاختيارية فيها maker_barcode');
  ok(/maker_barcode: p\.maker_barcode/.test(inv) && /\(p\.maker_barcode \|\| ''\)\.toLowerCase\(\)\.includes\(q\)/.test(inv), 'الجرد: المُطبِّع يحتفظ به + البحث يطابقه');
  await browser.close(); console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
})();
