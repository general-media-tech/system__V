// PUR-F88 (المالك seq 2682 «اذا منتج مو معرف اساوي له باركود»): فاتورة شراء فيها بنود بلا باركود ⇐ قبل الطباعة «ولّد إلهم باركود واطبع»
// باركود محلّ EAN-13 بيبلّش بـ2 · بينحفظ بالمنتج نفسه (بس إذا لسّا بلا باركود) · ما بيتكرّر · البند المو مربوط بمنتج ما بيتولّدله · سطر تدقيق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ean = c => { if (!/^\d{13}$/.test(c)) return false; let s = 0; for (let i = 0; i < 12; i++) s += +c[i] * (i % 2 ? 3 : 1); return (10 - s % 10) % 10 === +c[12]; };
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', [{ name: 'ستاند بلا باركود', barcode: '', price: 10, china: 5 }, { name: 'حقيبة بلا باركود', price: 5, china: 5 }, { name: 'رأس فيه باركود', barcode: 'HAS1', price: 30, china: 5 }]);
  await H.call('/rest/v1/import_log', [{ id: 881, inv_number: 'IMP-2026-0881', inv_type: 'china', status: 'transit', items_snapshot: [
    { id: A.id, name: A.name, barcode: '', qty: 2, unit_price: 2 }, { id: A.id, name: A.name, barcode: '', qty: 1, unit_price: 2 },
    { id: B.id, name: B.name, qty: 3, unit_price: 2 }, { id: C.id, name: C.name, barcode: 'HAS1', qty: 1, unit_price: 7 }, { name: 'شي مو بالنظام', qty: 1, unit_price: 1 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.evaluate(() => { window.__pm = null; window.GMTPhomemo = { open: it => { window.__pm = it; } }; window.__ask = []; GMTAsk.choose = async (m, o) => { window.__ask.push(m); return window.__pick || null; }; });
  await pg.evaluate(() => openInvFromList('881')); await sleep(700);
  // ① «رجوع» ⇐ ولا شي بينكتب ولا بينطبع
  await pg.evaluate(() => { window.__pick = null; return printBarcodesRoll(); }); await sleep(400);
  let d = await H.call('/__dump', undefined, 'GET'), pa = d.products.find(x => x.id === A.id);
  ok(!pa.barcode && (await pg.evaluate(() => __pm)) === null, '«رجوع» ⇐ ولا باركود انكتب ولا طباعة');
  const q = await pg.evaluate(() => __ask[0] || '');
  ok(/4 بند بلا باركود/.test(q) && /1 منهم مو مربوطين/.test(q) && /بيبلّش بـ2/.test(q), 'السؤال بيشرح: كم بند · مين مو مربوط · نوع الباركود');
  // ② «ولّد واطبع»
  await pg.evaluate(() => { window.__pick = 'gen'; return printBarcodesRoll(); }); await sleep(1200);
  d = await H.call('/__dump', undefined, 'GET'); pa = d.products.find(x => x.id === A.id); const pb = d.products.find(x => x.id === B.id), pc = d.products.find(x => x.id === C.id);
  ok(ean(pa.barcode) && ean(pb.barcode) && pa.barcode[0] === '2' && pb.barcode[0] === '2' && pa.barcode !== pb.barcode, 'باركود EAN-13 صحيح بيبلّش بـ2 لكلّ منتج · مختلفين: ' + pa.barcode + ' · ' + pb.barcode);
  ok(pc.barcode === 'HAS1', 'المنتج اللي إله باركود ما انلمس');
  const pm = await pg.evaluate(() => __pm) || [];
  ok(pm.filter(x => x.barcode === pa.barcode).reduce((a, x) => a + x.qty, 0) === 3 && pm.some(x => x.barcode === pb.barcode && x.qty === 3) && pm.some(x => x.barcode === 'HAS1'), 'انطبعوا بالباركود الجديد (نفس المنتج بسطرين = نفس الباركود)');
  ok(!pm.some(x => /مو بالنظام/.test(x.name)), 'البند المو مربوط بمنتج ما انطبع');
  const au = (d.gmt_audit_log || d.gmt_audit || []).filter(x => x.action === 'product_barcode_generated');
  ok(au.length === 2, 'سطر تدقيق لكلّ باركود انعمل (' + au.length + ')');
  ok(!errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)).length, 'بلا أخطاء JS');
  await browser.close();
  console.log(fails ? `FAIL ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
