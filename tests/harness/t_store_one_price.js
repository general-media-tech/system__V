// (seq 2408 «ما عاد في شي اسمه سعر المتجر … السعر واحد ومكان تخزينه 1») المتجر وإدارته والنسخة الخفيفة بيقروا سعر الجرد حتى لو النسخة المحفوظة قديمة
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const HELD = '71fac2f7-24d0-4583-ab3e-d7e220ec4332';
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', [{ name: 'فلتر سعر واحد 58', barcode: 'OP1', price: 12, haleb: 3 }, { name: 'فلتر سعر واحد 67', barcode: 'OP2', price: 15, haleb: 3 }, { name: 'ستاند سعر واحد', barcode: 'OP3', price: 40, haleb: 2 }]);
  const wit = [{ name: 'بطارية', price: 3.8, qty: 2 }, { name: 'شاحن', price: 3.4, qty: 1 }], base = { images: ['https://img.example/a.png'], description: 'وصف كافٍ للمنتج حتى يظهر للزبون في الواجهة', category_id: 'c1', category_ids: ['c1'], stock: 1 };
  /* الأسعار بسجلّ المتجر قديمة عن قصد */
  const list = [{ ...base, id: 'fam', name: 'فلتر سعر واحد', price: 9, options: [{ type: 'القطر', affectsPrice: true, values: [{ name: '58', inv_id: A.id, price: 9 }, { name: '67', inv_id: B.id, price: 10 }, { name: '67 طقم', inv_id: B.id, price: 11, with: wit }] }] },
    { ...base, id: 'one', name: 'ستاند سعر واحد', inv_id: C.id, price: 33 }];
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-12-01T00:00:00Z', categories: [{ id: 'c1', name: 'قسم' }], products: list });
  const c = await H.open('store.html', { w: 390, h: 844, wait: 7000, init: "try{localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()));}catch(e){}" });
  const s = await c.pg.evaluate(() => (store.products || []).map(p => [p.id, p.price, (p.options || []).flatMap(o => o.values.map(v => v.price))]));
  const f = s.find(x => x[0] === 'fam') || [], o = s.find(x => x[0] === 'one') || [];
  ok(f[1] === 12 && JSON.stringify(f[2]) === '[12,15,26]', 'الزبون: خيارات العائلة بسعر الجرد (والطقم + ملحقاته): ' + JSON.stringify(f));
  ok(o[1] === 40, 'والمنتج البسيط بسعر الجرد: ' + o[1]);
  const h = await c.pg.evaluate(id => { const S = GMTStoreSync, p = { id: 'x', price: 31.4, options: [{ affectsPrice: true, values: [{ name: 'بدون', inv_id: id, price: 31.4 }, { name: 'مع', inv_id: id, price: 38.6, with: [{ price: 3.8, qty: 1 }, { price: 3.4, qty: 1 }] }] }] };
    const wait = S.invPriced(p, () => 38.6), after = S.invPriced(p, () => 30), miss = S.invPriced(p, () => undefined); return { wait: wait === p, after: [after.price, after.options[0].values.map(v => v.price)], miss: miss === p }; }, HELD);
  ok(h.wait, 'سعر ناطر موافقة المالك ⇒ الزبون بيضلّ يشوف سعر اليوم (ما بينط)');
  ok(JSON.stringify(h.after) === '[30,[30,37.2]]', 'أوّل ما يتغيّر سعر الجرد بيمشي عليه فوراً: ' + JSON.stringify(h.after));
  ok(h.miss, 'تعذّرت قراءة الجرد ⇒ القائمة متل ما هي');
  ok(!c.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'المتجر بلا أخطاء JS ' + c.errs.slice(0, 2).join(' / ')); await c.browser.close();
  const a = await H.open('admin_store.html', { w: 1366, h: 900, mobile: false, wait: 4500, init: H.ADMIN_INIT });
  const ad = await a.pg.evaluate(() => adminData.products.map(p => [p.id, p.price]));
  ok(JSON.stringify(ad) === '[["fam",12],["one",40]]', 'إدارة المتجر بتعرض سعر الجرد: ' + JSON.stringify(ad)); await a.browser.close();
  /* حارس: ما ترجع «سعر المتجر» كسعر مستقلّ بالواجهات */
  const bad = ['gmt-product-edit.js', 'bridge.html', 'inventory.html', 'مراجعة_الأسعار_والمشتريات.html', 'admin_store.html'].filter(x => /اعتمد سعر المتجر|السعر في المتجر \$|سعر المتجر \$|data-s-same/.test(fs.readFileSync(path.join(__dirname, '../..', x), 'utf8')));
  ok(!bad.length, 'ولا شاشة فيها «سعر المتجر» كسعر تاني ' + bad.join(' · '));
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.stack); process.exit(1); });
