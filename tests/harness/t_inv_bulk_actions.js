// (INV-X12 · SH-D07 · seq A1939) العمليات الجماعية بالجرد: كلّ دالّة بتكتب عالمحدَّد بس، وبترفض الغلط بلا ما تكتب شي
// bulkDoPrice · bulkDoInventory · bulkDoMeta · bulkDoGenBarcodes · bulkMoveToGroup · bulkExtraGroup · invPriceSave
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
const get = q => H.call('/rest/v1/' + q, undefined, 'GET');
(async () => {
  await H.seed();
  const [A, B, C, D] = await H.call('/rest/v1/products', [
    { name: 'جماعي أ', barcode: 'BLK1', price: 100, net_cost: 90, cost_price: 50, haleb: 5, daraa: 1, group_name: 'قديمة' },
    { name: 'جماعي ب', barcode: '', price: 40, net_cost: 0, cost_price: 0, haleb: 2, daraa: 1, group_name: 'قديمة' },
    { name: 'جماعي ج', barcode: '', price: 0, net_cost: 0, cost_price: 10, haleb: 0, daraa: 1, group_name: 'قديمة' },
    { name: 'جماعي شاهد', barcode: 'BLK4', price: 77, net_cost: 7, cost_price: 5, haleb: 7, daraa: 1, group_name: 'قديمة', brand: 'X' }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 5000, mobile: false });
  await pg.evaluate(async () => {
    await bulkInit(); window.__m = [];
    GMTAsk.confirm = async m => { __m.push(m); return window.__yes !== false; };
    GMTAsk.alert = async m => { __m.push(m); };
    GMTAsk.prompt = async () => window.__name;
    if (window.GMTAuth) GMTAuth.ask = async () => true;
    const t0 = showToast; showToast = window.showToast = function (m) { __m.push(String(m)); return t0.apply(this, arguments); };
  });
  const run = (ids, type, vals, fn) => pg.evaluate(async ([ids, type, vals, fn]) => {
    __m.length = 0; bulkSelectedIds = new Set(bulkAllProducts.filter(p => ids.includes(p.id)).map(p => p.id));
    if (type) bulkOpenModal(type);
    for (const k in vals) { const e = document.getElementById(k); if (e.type === 'checkbox') e.checked = vals[k]; else e.value = vals[k]; }
    await window[fn](); return __m.join(' | ');
  }, [ids, type, vals, fn]);
  const row = async p => (await get('products?id=eq.' + p.id + '&select=*'))[0];
  const invs = async () => (await get('branch_stock_transfers?select=*'));
  let m, a, b, c, d;

  /* bulkDoPrice */
  await run([A.id, B.id], 'price', { 'bprice-pct-retail': '10' }, 'bulkDoPrice');
  [a, b, d] = [await row(A), await row(B), await row(D)];
  ok(a.price === 110 && b.price === 44 && d.price === 77, 'bulkDoPrice: +10٪ عالمحدَّد بس: ' + [a.price, b.price, d.price]);
  m = await run([A.id], 'price', { 'bprice-pct-retail': '-100' }, 'bulkDoPrice');
  ok((await row(A)).price === 110 && /أكبر من −100/.test(m), 'bulkDoPrice: −100٪ مرفوضة بلا كتابة');
  await pg.evaluate(() => { window.__yes = false; });
  m = await run([A.id], 'price', { 'bprice-pct-retail': '-60' }, 'bulkDoPrice');
  ok((await row(A)).price === 110 && /تحت الكلفة/.test(m), 'bulkDoPrice: تحت الكلفة ⇐ بيسأل، و«لا» ما بتكتب');
  await pg.evaluate(() => { window.__yes = true; });
  m = await run([C.id], 'price', { 'bprice-pct-retail': '10' }, 'bulkDoPrice');
  ok((await row(C)).price === 0 && /ما تغيّر شي/.test(m) && !/✅/.test(m), 'bulkDoPrice: نسبة على منتج بلا سعر ⇐ ما بيقول «تمّ»: ' + m.slice(0, 60));

  /* bulkDoInventory */
  m = await run([A.id, B.id], 'inventory', { 'binv-branch': 'haleb' }, 'bulkDoInventory');
  ok((await row(A)).haleb === 5 && (await row(B)).haleb === 2 && /اكتب الكمّية/.test(m), 'bulkDoInventory: خانة فاضية ⇐ ما بيصفّر المحدَّد');
  const n0 = (await invs()).length;
  m = await run([A.id, B.id], 'inventory', { 'binv-branch': 'haleb', 'binv-qty': '٣', 'binv-mode-val': 'add', 'binv-why': 'فحص' }, 'bulkDoInventory');
  [a, b, d] = [await row(A), await row(B), await row(D)];
  ok(a.haleb === 8 && b.haleb === 5 && d.haleb === 7 && a.daraa === 1, 'bulkDoInventory: +٣ بحلب للمحدَّد بس: ' + [a.haleb, b.haleb, d.haleb, a.daraa]);
  let iv = await invs(); const last = iv[iv.length - 1];
  ok(iv.length === n0 + 1 && last.status === 'received' && /تعديل جماعي/.test(last.title), 'bulkDoInventory: فاتورة تسوية وحدة مستلَمة: ' + last.title);
  ok(/جماعي أ: 5 ⇐ 8/.test(m), 'bulkDoInventory: التأكيد بيعرض قبل ⇐ بعد');
  m = await run([A.id, B.id], 'inventory', { 'binv-branch': 'haleb', 'binv-qty': '6', 'binv-mode-val': 'subtract', 'binv-why': 'فحص' }, 'bulkDoInventory');
  ok((await row(A)).haleb === 8 && (await row(B)).haleb === 5 && /الخصم أكبر من الموجود/.test(m) && (await invs()).length === iv.length, 'bulkDoInventory: خصم فوق الموجود ⇐ ما بيتغيّر شي ولا فاتورة');
  /* بيع من جهاز تاني بعد فتح الصفحة: القراءة حديثة */
  await H.call('/rest/v1/products?id=eq.' + A.id, { haleb: 4 }, 'PATCH');
  await run([A.id], 'inventory', { 'binv-branch': 'haleb', 'binv-qty': '1', 'binv-mode-val': 'subtract', 'binv-why': 'فحص' }, 'bulkDoInventory');
  ok((await row(A)).haleb === 3, 'bulkDoInventory: بيحسب على الكمّية الحالية بالقاعدة (4−1): ' + (await row(A)).haleb);
  await pg.evaluate(() => { window.__yes = false; });
  await run([A.id], 'inventory', { 'binv-branch': 'haleb', 'binv-qty': '0', 'binv-why': 'فحص' }, 'bulkDoInventory');
  ok((await row(A)).haleb === 3, 'bulkDoInventory: تعيين صفر + «لا» ⇐ ما بيكتب');
  await pg.evaluate(() => { window.__yes = true; bulkCloseModal(); });

  /* bulkDoMeta */
  await run([A.id], 'meta', { 'bmeta-brand': 'Canon', 'bmeta-link': 'https://example.com/#product=1' }, 'bulkDoMeta');
  [a, d] = [await row(A), await row(D)];
  ok(a.brand === 'Canon' && d.brand === 'X', 'bulkDoMeta: الماركة عالمحدَّد بس');
  ok(a.store_url === 'https://example.com/#product=1' && !('store_link' in a), 'bulkDoMeta: الرابط بيروح لعمود store_url الموجود فعلاً');
  m = await run([A.id], 'meta', { 'bmeta-link': 'مو رابط' }, 'bulkDoMeta');
  ok((await row(A)).store_url === a.store_url && /https/.test(m), 'bulkDoMeta: رابط غلط مرفوض');
  await pg.evaluate(() => bulkCloseModal());

  /* bulkDoGenBarcodes */
  await run([A.id, B.id, C.id], 'barcode', {}, 'bulkDoGenBarcodes');
  [a, b, c] = [await row(A), await row(B), await row(C)];
  const chk = x => /^200\d{10}$/.test(x) && [...x].reduce((s, n, i) => s + n * (i % 2 ? 3 : 1), 0) % 10 === 0;
  ok(a.barcode === 'BLK1' && chk(b.barcode) && chk(c.barcode) && b.barcode !== c.barcode, 'bulkDoGenBarcodes: للّي بلا باركود بس، فريد وبرقم تحقّق صحيح: ' + [a.barcode, b.barcode, c.barcode]);
  ok(await pg.evaluate(() => { const s = new Set(); for (let i = 0; i < 500; i++) s.add(bulkNewBarcode()); return s.size === 500; }), '٥٠٠ باركود ورا بعض ⇐ ولا تكرار');

  /* bulkMoveToGroup · bulkExtraGroup */
  await pg.evaluate(() => { window.__name = 'جديدة'; });
  await run([A.id], '', {}, 'bulkMoveToGroup');
  ok((await row(A)).group_name === 'جديدة' && (await row(D)).group_name === 'قديمة', 'bulkMoveToGroup: المحدَّد بس');
  const loc = await pg.evaluate(async id => { const o = sbFetch; window.__name = 'فاشلة'; bulkSelectedIds = new Set([id]); sbFetch = window.sbFetch = async () => ({ error: 'x' }); await bulkMoveToGroup(); sbFetch = window.sbFetch = o; return allProducts.find(p => p.id === id).group_name; }, A.id);
  ok(loc === 'جديدة' && (await row(A)).group_name === 'جديدة', 'bulkMoveToGroup: فشل الحفظ ⇐ المعروض ما بيكذب: ' + loc);
  await pg.evaluate(() => { window.__name = 'إضافية'; });
  await run([A.id], '', {}, 'bulkExtraGroup');
  a = await row(A);
  ok(/إضافية/.test(a.extra_groups || '') && a.group_name === 'جديدة' && !(await row(D)).extra_groups, 'bulkExtraGroup: إضافية بلا ما تتغيّر الأساسية');

  /* invPriceSave */
  const ps = v => pg.evaluate(async ([id, v]) => { bulkActiveFilter = 'no_price'; bulkRenderList(); const r = document.querySelector('[data-price-row="' + id + '"]'); r.querySelector('[data-pr-sale]').value = v; await invPriceSave(id); }, [C.id, v]);
  await ps('-5'); ok((await row(C)).price === 0, 'invPriceSave: سالب مرفوض');
  await ps('25'); ok((await row(C)).price === 25 && (await row(D)).price === 77, 'invPriceSave: 25 عالصفّ الصحيح');

  /* قائمة فاضية */
  const before = JSON.stringify([await row(A), await row(B), await row(C), await row(D)]);
  for (const f of ['bulkMoveToGroup', 'bulkExtraGroup', 'bulkDoGenBarcodes', 'bulkDoInventory']) await run([], '', {}, f);
  ok(JSON.stringify([await row(A), await row(B), await row(C), await row(D)]) === before, 'بلا تحديد ⇐ ولا كتابة');
  ok(!errs.filter(e => !/favicon|Failed to load resource|bulkMoveToGroup: x/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
