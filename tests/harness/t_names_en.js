// (PRT-F61 · المالك seq 2792) أسماء المنتجات على الفواتير (الحرارية وA4) بالإنجليزي — وما في اسم بينقص نصّه
const H = require('./h.js'); require('../../gmt-names-en.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  const E = GMTNameEn;
  ok(E('أرجل هبوط مرتفعة DJI Mini 4 Pro') === 'Extended Landing Gear for DJI Mini 4 Pro', 'أرجل الهبوط ما بتصير «DJI Mini 4 Pro»');
  ok(E('كفر سيليكون EOS R8 · زهري') === 'Silicone Case for Canon EOS R8 · Pink', 'كفر + لون');
  ok(E('شنتاية  ظهر  كانون  قياس  ميديوم') === 'Canon Backpack, Medium', 'مسافات مكرّرة');
  ok(E('EW-83H lens hood هود') === 'EW-83H lens hood', 'الكلمة العربية المكرّرة بتنشال');
  ok(E('تريغر Yongnuo RF603C II لاسلكي') === 'Yongnuo RF603C II Wireless Trigger' && E('محوّل Nanlite إلى Bowens') === 'Nanlite to Bowens Mount Adapter', 'المنتجات الجديدة إلها اسم إنجليزي');
  ok(E('منتج جديد غريب X9') === 'منتج جديد غريب X9', 'اسم ما انترجم ⇒ كما هو كامل');
  ok(E('Canon R6') === 'Canon R6' && E(null) === '', 'إنجليزي/فاضي كما هو');
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 1200, h: 900, wait: 4000, mobile: false });
  const r = await pg.evaluate(() => { const it = [{ prod: { id: 'x', name: 'طقم فلاتر لـ DJI Neo (6 قطع)' }, qty: 1, price: 5 }, { prod: { id: 'y', name: '<b>شي</b>' }, qty: 1, price: 5 }];
    return { a4: buildRowsB(it), th: buildRowsCanon(it), st: GMTInvoiceTpl.rows([{ name: 'عدة تنظيف كاميرا', qty: 1, price: 1 }]) }; });
  for (const k of ['a4', 'th']) ok(r[k].includes('<bdi dir="ltr">Filter Set for DJI Neo (6 pcs)</bdi>') && r[k].includes('&lt;b&gt;') && !r[k].includes('<b>شي'), (k === 'a4' ? 'ورقة A4' : 'الحرارية') + ': إنجليزي ومهروب');
  ok(r.st.includes('Camera Cleaning Kit'), 'قالب المتجر/عرض السعر');
  const tr = await pg.evaluate(async () => { let h = ''; const w = { document: { write: x => { h += x; }, open() {}, close() {} }, closed: false, focus() {}, print() {}, close() {} }; const o0 = window.open; window.open = () => w;
    try { await GMTTransferPrint.print({ transfer_number: 'T1', id: 't1', from_branch_name: 'حلب', to_branch_name: 'درعا', items: [{ product_name: 'عدة تنظيف كاميرا', qty: 2 }] }, { fetchItems: async () => [{ product_name: 'عدة تنظيف كاميرا', qty: 2 }], products: [] }); await new Promise(r => setTimeout(r, 800)); } catch (e) { h += 'ERR ' + e.message; } window.open = o0; return h + [...document.querySelectorAll('iframe')].map(f => f.srcdoc || (f.contentDocument || {}).documentElement?.outerHTML || '').join(''); });
  ok(tr.includes('Camera Cleaning Kit'), 'فاتورة النقل بالإنجليزي' + (tr.includes('Camera') ? '' : ': ' + tr.slice(0, 200)));
  if (process.env.SHOT) { await pg.setContent('<table dir="rtl" border=1>' + r.a4 + '</table>'); await pg.screenshot({ path: process.env.SHOT }); }
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
