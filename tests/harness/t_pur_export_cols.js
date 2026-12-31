// (PUR-F56 · seq 2451) تصدير فاتورة الشراء وطباعتها: الصور حقيقية · النشرة بعرض الهاتف · فلترة الأعمدة بتنطبق على HTML وExcel ولا بتسرّب الكلفة.
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dir = path.join(__dirname, '../../img/p'); const pics = fs.readdirSync(dir).filter(f => /\.jpe?g$/i.test(f)).slice(0, 2);
(async () => {
  await H.seed();
  const base = 'http://127.0.0.1:' + (process.env.BASE_PORT || 8765);
  const P = await H.call('/rest/v1/products', [
    { name: 'فلتر <b>تجربة</b>', barcode: 'PXC-A', price: 91, china: 0, image_url: 'img/p/' + pics[0] },
    { name: 'عدسة تجربة', barcode: 'PXC-B', price: 92, china: 0, image_url: base + '/img/p/' + pics[1] } ]);
  await H.call('/rest/v1/import_log', { id: 984, inv_number: 'CN-PXC', inv_type: 'china', status: 'transit', cost_shipping: 777.25, items_snapshot: [
    { id: P[0].id, name: P[0].name, barcode: 'PXC-A', image_url: P[0].image_url, qty: 2, unit_price: 43.21, min_price: 61.5, whole_price: 71.5, sale_price: 91.5 },
    { id: P[1].id, name: P[1].name, barcode: 'PXC-B', image_url: P[1].image_url, qty: 1, unit_price: 43.21, min_price: 61.5, whole_price: 71.5, sale_price: 91.5, notes: 'ملاحظة سطر' },
    { name: 'رفّ محلّ', qty: 1, unit_price: 30, asset: true }, { name: 'بند صفري', qty: 0, unit_price: 5 } ] });
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6500 });
  const n0 = errs.length, bad = []; let probe = 0;   /* فحص وجود الدالّة (__probe__) بينرفض عن قصد */ pg.on('response', x => { if (x.status() >= 400 && /__probe__/.test(x.request().postData() || '')) probe++; else if (x.status() >= 400) bad.push(x.status() + ' ' + x.url().slice(-120)); });
  try {
    await pg.evaluate(() => { window.print = () => {}; window.GMTPrintWhenReady = () => {};
      window.__f = []; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = b => { window.__f.push(b); return o(b); }; HTMLAnchorElement.prototype.click = function () {}; });
    await pg.evaluate(() => openInvFromList('984')); await sleep(900);
    // ① النشرة
const plh = await pg.evaluate(async () => { let t = ''; window.open = () => ({ closed: false, document: { open() { t = ''; }, write: x => { t += x; }, close() {} } }); await printPriceList(); return t; });
    const w = await pg.context().newPage(); await w.setViewportSize({ width: 390, height: 844 }); await w.setContent(plh); await sleep(1200);
    let r = await w.evaluate(() => ({ imgs: [...document.images].map(i => [i.naturalWidth, i.src.slice(0, 5)]), vp: !!document.querySelector('meta[name=viewport]'), t: document.body.textContent, rows: document.querySelectorAll('tbody tr').length, b: document.querySelectorAll('tbody b').length }));
    ok(r.imgs.length === 2 && r.imgs.every(x => x[0] > 20 && x[1] === 'data:' && Math.max(x[0], 0) <= 200), 'النشرة: الصور ظاهرة فعلاً ' + JSON.stringify(r.imgs));
    ok(r.vp, 'النشرة: بعرض الهاتف (viewport)');
    ok(r.rows === 2 && !/رفّ محلّ|بند صفري/.test(r.t), 'النشرة: بلا أصول المحلّ والبنود الصفرية');
    ok(!r.b && !/43\.21/.test(r.t), 'النشرة: الأسماء مهرّبة وبلا كلفة');
    if (process.env.SHOT) await w.screenshot({ path: process.env.SHOT + '-pl.png' });
    await w.close();
    // ② الطباعة
    await pg.evaluate(() => doPrint()); await sleep(300);
    r = await pg.evaluate(async () => { const L = [...document.getElementById('inv-print-iframe').contentDocument.images]; await Promise.all(L.map(i => i.decode().catch(() => {})));
      return { n: L.length, big: L.filter(i => i.closest('#inv-items-tbl') && /^(blob|http)/.test(i.src) && i.naturalWidth > 220).length, small: L.filter(i => /^data:image\/jpeg/.test(i.src) && i.naturalWidth > 20 && i.naturalWidth <= 200).length }; });
    ok(r.small === 2 && !r.big, 'طباعة الفاتورة: كلّ الصور موجودة وبنسخ صغيرة (سبب صفحات الموبايل الفاضية · seq 2453) ' + JSON.stringify(r));
    // ③ HTML
    const html = async () => { await pg.evaluate(() => { window.__f = []; return exportInvHTML(); }); await sleep(200); return pg.evaluate(() => window.__f[window.__f.length - 1].text()); };
    let h = await html();
    ok(/43\.21/.test(h) && /GMT-PURCHASES-BACKUP/.test(h) && /importToSystem\(\)/.test(h) && /777\.25/.test(h) && /61\.5/.test(h) && /71\.5/.test(h), 'بلا فلترة: النسخة الاحتياطية الكاملة متل ما كانت');
    ok((h.match(/<img src="data:image/g) || []).length === 2, 'HTML: الصور مدموجة بالملفّ');
    const p2 = await pg.context().newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message)); await p2.setContent(h); await sleep(200);
    ok(!e2.length && await p2.evaluate(() => typeof toggleEdit === 'function'), 'سكربت النسخة الكاملة سليم ' + e2.join('|'));
    await pg.evaluate(() => { toggleCol('col-purchase', true); toggleCol('col-min', true); toggleCol('col-whole', true); });
    h = await html();
    ok(!/43\.21|777\.25|61\.5|71\.5|86\.42/.test(h), 'الأعمدة المخفية ما بتنكتب بالملفّ ولا بأيّ مكان مخفي فيه');
    ok(!/سعر الشراء|الحدّ الأدنى|الجملة \$|التكاليف/.test(h) && /المبيع \$/.test(h) && />92</.test(h), 'العناوين: المخفي راح والمبيع باقي');
    ok(!/SB_KEY|GMT-PURCHASES-BACKUP|importToSystem|editBtn/.test(h), 'نسخة العرض: بلا بيانات كاملة ولا أزرار تعديل');
    await p2.setViewportSize({ width: 390, height: 844 }); await p2.setContent(h); await sleep(200);
    r = await p2.evaluate(() => ({ th: document.querySelectorAll('thead th').length, td: Math.max(...[...document.querySelectorAll('tbody tr')].map(t => t.children.length)), sw: document.documentElement.scrollWidth }));
    ok(r.th === 6 && r.td === 6, 'عدد الأعمدة متطابق ' + JSON.stringify(r)); ok(r.sw <= 392, 'الملفّ ما بيطلع عن عرض الهاتف');
    if (process.env.SHOT) await p2.screenshot({ path: process.env.SHOT + '-html.png' });
    await pg.evaluate(() => toggleCol('col-img', true)); h = await html(); ok(!/<img/.test(h) && !/صورة/.test(h), 'إخفاء الصورة بينطبق كمان');
    await pg.evaluate(() => toggleCol('col-img', false));
    // ④ Excel
    await pg.evaluate(async () => { window.__f = []; await exportInvExcel(); }); await sleep(400);
    r = await pg.evaluate(async () => { const b = window.__f[window.__f.length - 1]; if (!b) return null; const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await b.arrayBuffer());
      const ws = wb.worksheets[0]; const all = []; wb.eachSheet(s => s.eachRow(q => all.push(...[].concat(q.values).map(String)))); return { n: wb.worksheets.length, hd: [].concat(ws.getRow(3).values).filter(Boolean), all: all.join('|'), im: ws.getImages().length }; });
    ok(r && r.n === 1 && r.hd.join() === 'اسم المنتج,صورة,الكمية,المبيع $,ملاحظات', 'Excel: الأعمدة ' + (r && r.hd.join()));
    ok(r && !/43\.21|777\.25|61\.5|71\.5/.test(r.all) && /\b92\b/.test(r.all) && r.im === 2, 'Excel: بلا قيم مخفية والصور موجودة ' + (r && r.im));
    ok(errs.length - n0 <= probe && !bad.length, 'التصدير بلا أخطاء جديدة ' + errs.slice(n0, n0 + 2).join('|') + bad.join('|'));
  } catch (e) { ok(false, 'توقّف: ' + e.message.slice(0, 300)); }
  await browser.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
