// (BRAIN-F38a · seq 2910) فاتورة شراء فيها منتجات ناقصة ⇐ «العقل يجهّز المنتجات الناقصة (N)» ⇐ الجرد بيفتح الطابور عليهم. الاقتراحات ما بتنحفظ لحالها
// ملاحظة: لحتى تنوصل الصفحتين، الاختبار بيحطّ أسطر الوصل نفسها (المكتوبة بأوّل gmt-enrich-new.js) على نسخة الصفحة بالذاكرة. انوصلت؟ بيفحص الصفحة متل ما هي
const fs = require('fs'), path = require('path'), H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const TAG = '<script src="gmt-enrich-new.js?v=20261215b2034"></script>';
const BTN = "${window.GMTEnrichNew?GMTEnrichNew.button(d.items,{byId:prodById,nonStock:_purNonStock,num:d.invNum}):''}\n  ";
const hook = f => { let s = fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'); if (/gmt-enrich-new\.js/.test(s)) { console.log('  · ' + f + ' موصولة أصلاً'); return s; }
  const rep = (a, b, n) => { const k = s.split(a).length - 1; if (k !== n) throw new Error(f + ': مكان الوصل تغيّر (' + k + '/' + n + '): ' + a.slice(0, 60)); s = s.split(a).join(b); };
  if (f === 'inventory.html') {
    rep("  GMTEnrichQueue.open({\n    key: qk, title: name, products: list, operator: posWho(), fresh: !!sel.fresh || isR, resumeFresh: isR && !sel.fresh,\n",
      "  invEnrichOpen(list, qk, name, { fresh: !!sel.fresh || isR, resumeFresh: isR && !sel.fresh });\n}\nfunction invEnrichOpen(list, key, title, opt) {\n  GMTEnrichQueue.open({\n    key, title, products: list, operator: posWho(), fresh: !!(opt && opt.fresh), resumeFresh: !!(opt && opt.resumeFresh),\n", 1);
    s = s.replace(/(<script src="gmt-enrich-queue\.js[^>]*><\/script>)/, '$1\n' + TAG.replace('"></', '" defer></'));
  } else { rep('<table id="inv-items-tbl"', BTN + '<table id="inv-items-tbl"', 2); s = s.replace(/(<script src="gmt-specs\.js[^>]*><\/script>)/, '$1\n  ' + TAG); }
  return s; };
const before = async ctx => { for (const f of ['inventory.html', 'purchase.html']) { const body = hook(f); await ctx.route(u => u.pathname === '/' + f, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body })); } };
const real = e => !/favicon|404|Failed to load|ERR_/.test(e);
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [
    { name: 'Godox ناقص', barcode: 'N1', price: 50, haleb: 1, specs: { __desc: 'وصف بس' }, image_url: 'https://x.example/a.jpg' },
    { name: 'Godox كامل', barcode: 'N2', price: 60, haleb: 1, specs: { 'اللون': 'أسود' }, image_url: 'https://x.example/b.jpg' },
    { name: 'Godox بلا صورة', barcode: 'N3', price: 70, haleb: 1, specs: { 'اللون': 'أسود' } }]);
  const [A, B, C] = P.map(p => String(p.id)), li = (p, o) => Object.assign({ id: p.id, name: p.name, qty: 1, unit_price: 10 }, o);
  const inv = (id, num, type, items) => ({ id, inv_number: num, inv_type: type, supplier: 'م', inv_date: '2026-11-01', status: 'transit', total_amount: 30, items_snapshot: items, created_at: '2026-11-01T00:00:00Z' });
  await H.call('/rest/v1/import_log', [
    inv(971, 'IMP-971', 'china', [li(P[0]), li(P[0]), li(P[1]), li(P[2], { asset: true }), { id: 'deleted-id', name: 'محذوف', qty: 1 }, { name: 'غير مربوط', qty: 1, unlinked: true }]),
    inv(972, 'IMP-972', 'china', [li(P[1])]), inv(973, 'INS-973', 'instant', [li(P[0]), li(P[2])])]);
  const link = async (pg, id) => { await pg.evaluate(id => openInvFromList(id), String(id)); await pg.waitForSelector('#inv-items-tbl', { timeout: 10000 }); return pg.evaluate(() => { const L = document.querySelectorAll('#invPage [data-enrich-inv]'); return L.length ? { n: L.length, t: L[0].innerText.trim(), href: L[0].getAttribute('href'), target: L[0].target } : null; }); };

  let o = await H.open('purchase.html', { before, w: 1366, h: 900, mobile: false, wait: 7000 }), b;
  b = await link(o.pg, 971);
  ok(b && b.n === 1 && b.t === 'العقل يجهّز المنتجات الناقصة (1)', 'ناقص مرّتين + كامل + أصل للمحل + محذوف + غير مربوط ⇐ (1): ' + (b && b.t));
  ok(b && b.href === 'inventory.html?enrich=' + encodeURIComponent(A) + '&inv=' + encodeURIComponent('IMP-971') && b.target === '_blank', 'الرابط فيه الناقص بس ورقم الفاتورة: ' + (b && b.href));
  await o.pg.emulateMedia({ media: 'print' }); ok(await o.pg.evaluate(() => { const e = document.querySelector('[data-enrich-inv]'); return !!e && !e.getClientRects().length; }), 'الزرّ ما بينطبع'); await o.pg.emulateMedia({ media: 'screen' });
  ok(await link(o.pg, 972) === null, 'فاتورة كلّها كاملة ⇐ لا زرّ');
  b = await link(o.pg, 973); ok(b && /\(2\)$/.test(b.t) && b.href.indexOf([A, C].map(encodeURIComponent).join(',')) > 0, 'فاتورة فورية ⇐ (2)');
  ok(await o.pg.evaluate(() => { const L = []; for (let i = 0; i < 65; i++) L.push({ id: 'p' + i }); const h = GMTEnrichNew.button(L, { byId: id => ({ id }), num: '"><b>' }); return /\(65\)/.test(h) && h.match(/enrich=([^&]*)/)[1].split(',').length === 60 && !/"><b>/.test(h); }), 'أكتر من ٦٠ ⇐ أوّل ٦٠ بالرابط، والرقم مهرَّب');
  ok(!o.errs.filter(real).length, 'المشتريات بلا أخطاء: ' + o.errs.filter(real).slice(0, 2).join(' | ')); await o.browser.close();

  /* الموظّف */
  o = await H.open('purchase.html', { before, init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await o.pg.evaluate(() => { GMTRole.isAdmin = () => false; }); ok(await link(o.pg, 971) === null, 'مو أدمن ⇐ لا زرّ'); await o.browser.close();

  /* الجرد: الطابور الحقيقي وعقل مزيّف */
  const BR = `window.__calls=0; window.__writes=[]; document.addEventListener('DOMContentLoaded', () => { const t = setInterval(() => { if (!window.GMTBrain || !GMTBrain.importProduct || !window.GMTEnrichQueue) return; clearInterval(t);
    const f0 = GMTEnrichQueue.open; GMTEnrichQueue.open = x => { window.__open = { key: x.key, title: x.title, ids: x.products.map(p => String(p.id)), save: typeof x.save, up: typeof x.upload, fresh: x.fresh }; return f0(x); };
    GMTBrain.importProduct = async () => { window.__calls++; while (!window.__go) await new Promise(r => setTimeout(r, 100)); return { name: 'x', name_en: 'Godox', brand: 'Godox', model: 'M1', description_ar: 'وصف', specs: [{ k: 'الوزن', v: '1 كغ' }], compat: [], images: ['https://www.img.example/p.png'], confidence: 'low', notes: '' }; }; }, 20); });`;
  const row = async id => JSON.stringify((await H.call('/rest/v1/products?id=eq.' + id + '&select=*', undefined, 'GET'))[0]);
  const was = await row(A);
  o = await H.open('inventory.html?enrich=' + encodeURIComponent(A) + ',nope&inv=IMP-971', { before, init: H.ADMIN_INIT + BR, wait: 1 });
  await o.ctx.route('https://www.img.example/**', r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>' }));   /* بعد open: المسار الأحدث بيغلب 404 العام */
  await o.pg.waitForTimeout(3000); await o.pg.evaluate(() => { window.__go = 1; });
  await o.pg.waitForSelector('#gmt-enrich-q [data-img-src]', { timeout: 40000 }).catch(() => {});
  const q = await o.pg.evaluate(() => ({ o: window.__open, calls: window.__calls, url: location.search, src: (document.querySelector('#gmt-enrich-q [data-img-src]') || {}).innerText, tiles: document.querySelectorAll('#gmt-enrich-q [data-img-tile]').length, srcs: document.querySelectorAll('#gmt-enrich-q [data-img-src]').length, st: GMTEnrichQueue.state() && GMTEnrichQueue.state().items.map(x => x.st).join() }));
  ok(q.o && q.o.ids.join() === A && q.o.save === 'function' && q.o.up === 'function' && !q.o.fresh, 'الجرد فتح الطابور بالمنتج الناقص بس وبنفس دالّة الحفظ: ' + JSON.stringify(q.o));
  ok(q.o && q.o.title === 'منتجات الفاتورة IMP-971' && /^inv:/.test(q.o.key), 'العنوان فيه رقم الفاتورة');
  ok(q.calls === 1 && q.st === 'ready', 'العقل جاب الاقتراح لحاله');
  ok(q.tiles >= 1 && q.srcs === q.tiles && /المصدر:.*img\.example/.test(q.src || ''), 'كلّ صورة تحتها مصدرها: ' + q.src);
  ok(await row(A) === was, 'بلا «حفظ» ما انكتب شي عالمنتج');
  ok(q.url === '', 'الرابط تنضّف (تحديث الصفحة ما بيعيدها): «' + q.url + '»');
  await o.pg.evaluate(() => document.querySelector('#gmt-enrich-q [data-act="save"]').click()); await o.pg.waitForTimeout(1500);
  const now = JSON.parse(await row(A)), old = JSON.parse(was); ok(now.specs && now.specs['الوزن'] === '1 كغ' && ['price', 'wholesale_price', 'cost_price', 'haleb', 'daraa'].every(k => now[k] === old[k]), 'بعد «حفظ»: المواصفات انكتبت والأسعار والكمّيات متل ما هي');
  ok(!o.errs.filter(real).length, 'الجرد بلا أخطاء: ' + o.errs.filter(real).slice(0, 2).join(' | ')); await o.browser.close();

  const SPY = `document.addEventListener('DOMContentLoaded', () => { window.__toasts = []; const t = setInterval(() => { if (typeof showToast !== 'function' || !window.GMTEnrichQueue) return; clearInterval(t); const f = showToast; window.showToast = (m, k) => { __toasts.push(m); return f(m, k); }; GMTEnrichQueue.open = () => { window.__open = 1; }; }, 20); });`;
  o = await H.open('inventory.html?enrich=nope', { before, init: H.ADMIN_INIT + SPY, wait: 7000 });
  let z = await o.pg.evaluate(() => ({ t: window.__toasts.join(' | '), o: window.__open })); ok(/ما لقيت منتجات هالفاتورة/.test(z.t) && !z.o && !o.errs.filter(real).length, 'معرّف غلط ⇐ رسالة وما في خطأ'); await o.browser.close();
  o = await H.open('inventory.html?enrich=' + encodeURIComponent(A), { before, init: H.ADMIN_INIT + SPY + `document.addEventListener('DOMContentLoaded', () => { const t = setInterval(() => { if (window.GMTRole) { clearInterval(t); GMTRole.isAdmin = () => false; } }, 10); });`, wait: 7000 });
  z = await o.pg.evaluate(() => ({ t: (window.__toasts || []).join(' | '), o: window.__open })); ok(!z.o, 'مو أدمن ⇐ الطابور ما بينفتح'); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAIL crash'); process.exit(1); });
