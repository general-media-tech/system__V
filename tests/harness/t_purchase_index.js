// (PUR-F81 · seq 2652) صفحة المشتريات أسرع: فهرس المنتجات prodById = نفس جواب prods.find دايماً (إضافة · تبديل · حذف · قائمة جديدة) · fd بنفس النصّ القديم حرفياً
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? n++ : f++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/products', ['أ', 'ب', 'ج'].map((x, i) => ({ name: 'منتج ' + x, barcode: 'IX' + i, price: 10, haleb: 1, daraa: 1 })));
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 5000 });
  const r = await pg.evaluate(() => {
    const same = id => prodById(id) === prods.find(x => String(x.id) === String(id)), o = {}, a = prods[0], b = prods[1], keep = prods;
    o.first = prods.length >= 3 && same(a.id) && prodById(a.id) === a; o.none = prodById('مو موجود') === undefined && prodById(null) === undefined;
    prods.push({ id: 'new1', name: 'جديد' }); o.add = same('new1') && !!prodById('new1');
    const repl = Object.assign({}, a, { name: 'معدّل' }); prods[0] = repl; o.repl = prodById(a.id) === repl;
    prods[0] = b; prods[1] = repl; o.swap = prodById(a.id) === repl && prodById(b.id) === b;
    prods.splice(0, 1); o.del = prodById(b.id) === undefined && prodById(a.id) === repl;
    prods[0] = { id: 'other' }; o.gone = prodById(a.id) === undefined && !!prodById('other');
    prods = [{ id: 7, name: 'رقم' }]; o.list = prodById('7') === prods[0] && prodById(7) === prods[0]; prods = keep;
    const old = d => { if (!d) return '—'; try { return new Date(d).toLocaleDateString('ar-SY', { year: 'numeric', month: 'short', day: 'numeric' }); } catch (_) { return d; } };
    o.fd = [null, '', '2026-12-24', '2026-01-01T23:30:00Z', new Date().toISOString(), 'مو تاريخ', '2025-02-28'].every(d => fd(d) === old(d)); return o; });
  ok(r.first, 'بيلاقي المنتج'); ok(r.none, 'رقم مو موجود ⇒ لا شي'); ok(r.add, 'منتج انضاف بعد الفهرس ⇒ بينلاقى'); ok(r.repl, 'منتج تبدّل ⇒ النسخة الجديدة مو القديمة');
  ok(r.swap, 'الترتيب تبدّل ⇒ صحّ'); ok(r.del, 'منتج انحذف ⇒ ما بيرجع'); ok(r.gone, 'تبدّل بغيره بنفس العدد ⇒ القديم ما بيرجع'); ok(r.list, 'قائمة جديدة كاملة ⇒ صحّ (رقم أو نصّ)'); ok(r.fd, 'التاريخ بنفس النصّ القديم حرفياً');
  const own = errs.filter(e => !/status of 40[04]/.test(e)); ok(!own.length, 'بلا أخطاء JS ' + own.join(' | ')); await browser.close();
  console.log(f ? 'FAIL ' + f : 'ALL PASS ' + n); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
