// (INV-F40a) باركود الشركة المصنِّعة (products.maker_barcode) صار يُبحَث ويُمسَح: البحث الذكي · ماسح الأدمن · أعمدة نقطة البيع · مُطبِّع الجرد
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const H = require('./h.js'); const fs = require('fs'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'منتج بباركود الشركة', barcode: 'OWN-BAR-01', maker_barcode: 'MKR-BAR-12345', price: 99, haleb: 2 }]);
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
  const posFallbacks = [
    /_normScan\(p\.maker_barcode\)/,
    /\(p\.maker_barcode\|\|''\)\.toLowerCase\(\)\.includes\(q\)/,
    /\(p\.maker_barcode\|\|''\)\.toLowerCase\(\)\.includes\(q\.toLowerCase\(\)\)/
  ];
  ok(posFallbacks.every(re => re.test(src)), 'نقطة البيع: مسار المسح الدقيق وفولباك البحث اليدوي والجرد والبحث الرئيسي تقرأ باركود الشركة');
  ok(/maker_barcode: p\.maker_barcode/.test(inv) && /\(p\.maker_barcode \|\| ''\)\.toLowerCase\(\)\.includes\(q\)/.test(inv), 'الجرد: المُطبِّع يحتفظ به + البحث يطابقه');
  await browser.close();

  const productPage = await H.open('المنتجات.html', { w: 390, h: 844, wait: 5000 });
  try {
    await productPage.pg.fill('#q', 'MKR-BAR-12345'); await sleep(250);
    let pr = await productPage.pg.evaluate(() => ({ count: document.getElementById('cnt').textContent, modal: !!document.querySelector('[data-maker-barcode]'), value: document.querySelector('[data-maker-barcode]')?.textContent || '' }));
    ok(/1 منتج/.test(pr.count) && pr.modal && /MKR-BAR-12345/.test(pr.value), 'صفحة المنتجات: البحث بباركود الشركة يطابق ويعرضه في البطاقة للقراءة فقط');
    await productPage.pg.evaluate(() => { const x = document.querySelector('[data-maker-barcode]')?.closest('.ov'); if (x) x.querySelector('[data-x]')?.click(); window.GMTScan = { camera: cb => cb('MKR-BAR-12345') }; document.getElementById('scan').click(); }); await sleep(250);
    pr = await productPage.pg.evaluate(() => ({ modal: !!document.querySelector('[data-maker-barcode]'), value: document.querySelector('[data-maker-barcode]')?.textContent || '' }));
    ok(pr.modal && /MKR-BAR-12345/.test(pr.value), 'صفحة المنتجات: قراءة الماسح تطابق maker_barcode تطابقاً تاماً وتفتح المنتج');
    pr = await productPage.pg.evaluate(() => { const el = document.querySelector('[data-maker-barcode]'); return { tag: el && el.tagName, editable: !!(el && el.querySelector('input,textarea,button,[contenteditable="true"]')) }; });
    ok(pr.tag === 'DIV' && !pr.editable, 'باركود الشركة ظاهر للقراءة فقط بلا حقل تحرير أو زر حفظ');
  } finally { await productPage.browser.close(); }
  console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
})();
