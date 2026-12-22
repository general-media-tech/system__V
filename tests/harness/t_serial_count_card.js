// (INV-F40b) ماسح الأدمن: مسح باركود منتج serial_req ⇒ شريحة «🔢 n مسجَّلة من m» (قراءة فقط) · بلا serial_req ⇒ لا شريحة · 🔍 الأرقام تفتح القائمة
const H = require('./h.js');
let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
const sl = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 900, wait: 3500 });
  const info = await pg.evaluate(() => {
    const p = (window.allProducts || []);
    const base = p.find(x => x.barcode && x.id != null);
    return { n: p.length, role: !!(window.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()), fn: typeof window.openAdminScanner };
  });
  console.log('  حالة:', JSON.stringify(info));
  // منتجان: واحد serial_req (رصيد 5 بالفرع) وواحد عادي — عبر allProducts مباشرةً
  const prep = await pg.evaluate(() => {
    const bk = (window.branch && branch.key) || 'main';
    window.allProducts = (window.allProducts || []).filter(x => !String(x.id).startsWith('T-'));
    allProducts.push({ id: 'T-1', name: 'كاميرا تجريبية', barcode: '9990000000011', serial_req: 'serial', [bk]: 5, price: 10 }, { id: 'T-2', name: 'كفر تجريبي', barcode: '9990000000028', [bk]: 3, price: 1 }, { id: 'T-3', name: 'كاميرا بلا أرقام مسجلة', barcode: '9990000000035', serial_req: 'imei', [bk]: 2, price: 20 });
    window.__calls = []; const of = window.fetch; window.fetch = function (u) { const s = String(u); if (/gmt_serials\?product_id=in/.test(s)) { __calls.push(s); return Promise.resolve(new Response(JSON.stringify([{ product_id: 'T-1', code: 'SN-A' }, { product_id: 'T-1', code: 'SN-B' }, { product_id: 'T-1', code: 'SN-C' }]), { status: 200, headers: { 'content-type': 'application/json' } })); } return of.apply(this, arguments); };
    return bk;
  });
  await pg.evaluate(() => { try { window.GMTRole = Object.assign(window.GMTRole || {}, { isAdmin: () => true }); } catch (_) {} openAdminScanner(); });
  await sl(600);
  for (const code of ['9990000000011', '9990000000028', '9990000000035']) { await pg.fill('[data-entry]', code); await pg.press('[data-entry]', 'Enter'); await sl(500); }
  await sl(800);
  const r = await pg.evaluate(() => ({ chips: [].map.call(document.querySelectorAll('[data-ser-n]'), x => x.textContent.trim()), spans: document.querySelectorAll('[data-ser-chip]').length, plain: document.querySelector('[data-ser-chip="T-2"]')?.textContent.trim(), zero: document.querySelector('[data-ser-chip="T-3"]')?.textContent.trim(), calls: (window.__calls || []).length, list: !!document.querySelector('[data-ser-list]') }));
  ok(r.chips.some(x => /3 مسجَّلة من 5/.test(x)), 'منتج serial_req (٣ أرقام · رصيد ٥) ⇒ «٣ من ٥» · ' + JSON.stringify(r));
  ok(r.chips.some(x => /0 مسجَّلة من 2/.test(x)) && /ما في أرقام مسجَّلة بعد/.test(r.zero || ''), 'n=0 ⇒ «ما في أرقام مسجَّلة بعد» (عرض صريح لحالة الصفر)');
  ok(r.spans === 3 && r.plain === '', 'صفّ المنتج العادي لا يظهر بطاقة عدّاد');
  ok(r.calls >= 1 && r.calls <= 2, 'استعلام مجمَّع واحد لا استعلام لكلّ صفّ (' + r.calls + ')');
  await pg.click('[data-ser-list]'); await sl(300);
  const lst = await pg.evaluate(() => [].map.call(document.querySelectorAll('[data-ser-code]'), x => x.textContent.trim()));
  ok(lst.join() === 'SN-A,SN-B,SN-C', '🔍 الأرقام ⇒ قائمة الأرقام الثلاثة · ' + lst.join());
  await browser.close(); console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
})();
