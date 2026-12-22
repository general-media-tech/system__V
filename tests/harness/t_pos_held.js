// (A1943) القطع المودعة: نقطة البيع بتبيّنها وبتنبّه إذا البيع أكتر من الموجود فعلياً · ورقم فاتورة النقل بيتخطّى المستعمل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed(); const [A, B] = prods.map(p => String(p.id));
  await H.call('/rest/v1/products?id=eq.' + A, { daraa: 5 }, 'PATCH'); await H.call('/rest/v1/products?id=eq.' + B, { daraa: 3 }, 'PATCH');
  const c = (br, who, items) => ({ kind: 'consign', holder_name: who, branch_key: br, status: 'open', log: [], created_at: '2026-12-01T00:00:00Z', items });
  await H.call('/rest/v1/gmt_custody', c('daraa', 'بلال', [{ pid: A, qty: 3, back: 1, sold: 0, held: true }, { pid: B, qty: 1, back: 0, sold: 0 }]));
  await H.call('/rest/v1/gmt_custody', c('haleb', 'عبيدة', [{ pid: B, qty: 2, back: 0, sold: 0, held: true }]));
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 8000 });
  await pg.waitForFunction(() => typeof allProducts !== 'undefined' && allProducts.length && document.querySelector('[data-pos-held]'), null, { timeout: 15000 }).catch(() => {});
  const tags = await pg.$$eval('[data-pos-held]', x => x.map(e => e.getAttribute('data-pos-held') + '|' + e.textContent.trim()));
  ok(tags.length === 1 && tags[0].startsWith(A + '|') && /2 مجمّد عند ناس$/.test(tags[0]), 'الإشعار على القطع المودعة من هالفرع بس (الصيانة وفرع تاني لأ): ' + tags.join(' ; '));
  const r = await pg.evaluate(async A => {
    const T = []; const old = window.showToast; window.showToast = (m, t) => { T.push(m); }; showToast = window.showToast;
    const p = allProducts.find(x => String(x.id) === A); cart = {}; cart[A] = { prod: p, qty: 3, price: 1, _seq: 1 }; updateFab(); const a = T.length;
    cart[A].qty = 4; updateFab(); updateFab(); const b = T.slice(); cart[A].qty = 2; updateFab(); cart[A].qty = 5; updateFab(); const c = T.length;
    cart = {}; updateFab();
    localStorage.setItem('gmt_custody_sale', JSON.stringify({ no: 'CUS-0001', at: Date.now(), branch: 'daraa', holder: 'بلال', items: [{ pid: A, qty: 2 }] })); T.length = 0; posFillCustodySale(); cart[A].qty = 5; updateFab();
    const d = T.filter(x => /مجمّد عند ناس/.test(x)).length; showToast = old; return { a, b, c, d };
  }, A);
  ok(r.a === 0, '3 من 5 (2 برّا) ⇒ بلا تنبيه');
  ok(r.b.length === 1 && /مجمّد عند ناس 2 \(بلال × 2\) — الباقي للبيع 3/.test(r.b[0]), '4 ⇒ تنبيه واحد مع مين القطع: ' + r.b.join('|'));
  ok(r.c === 2, 'نقّص وزاد من جديد ⇒ بيرجع ينبّه');
  ok(r.d === 0, 'بيع القطع المودعة نفسها ⇒ بلا تنبيه');
  /* (POS-F28 · seq 2327) مجمّد = ما بينباع: من البطاقة · من الكمّية · من صفحة المنتج · عند الحفظ · والبطاقة بتعرض المتاح */
  const f = await pg.evaluate(async A => {
    const T = []; const old = window.showToast; window.showToast = (m, t) => { T.push(m); }; showToast = window.showToast; const o = {};
    localStorage.removeItem('gmt_custody_sale'); cart = {}; await posLoadHeld(); renderProds();
    o.badge = (document.querySelector('[data-pos-held="' + A + '"]').closest('.prod-card,[data-id],div[onclick]') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 160);
    const p = allProducts.find(x => String(x.id) === A); o.stock = p.daraa; o.avail = posAvail(p);
    for (let i = 0; i < 6; i++) toggleProd(p.id); o.card = cart[A].qty; updQtyCart(A, 5); o.typed = cart[A].qty; addToCartFromDetail(A); o.detail = cart[A].qty; o.msg = T.filter(x => /مجمّد عند ناس/.test(x)).length;
    cart = {}; updateFab(); _posHeld[A] = { n: 5, who: ['بلال × 5'] }; T.length = 0; toggleProd(p.id); o.none = !cart[A] && /مجمّد عند ناس 5/.test(T.join()); renderProds();
    o.still = !!document.querySelector('[data-pos-held="' + A + '"]'); await posLoadHeld(); showToast = old; window.showToast = old; return o;
  }, A);
  ok(f.stock === 5 && f.avail === 3 && f.card === 3 && f.typed === 3 && f.detail === 3 && f.msg >= 3, 'بيبيع 3 بس من 5 (عدد الفرع ضلّ 5) مهما كبس أو كتب: ' + JSON.stringify(f).slice(0, 200));
  ok(f.none && f.still, 'كلّها مجمّدة ⇒ ما بتنضاف، وبتضلّ ظاهرة بعلامتها');
  // رقم الفاتورة
  const n0 = await pg.evaluate(async () => { const s = window.GMTStock; return s && s.newTransferNumber ? await s.newTransferNumber() : null; });
  const nx = k => 'TRF-' + String(Number(n0.slice(4)) + k).padStart(n0.length - 4, '0');
  const row = k => ({ transfer_number: nx(k), from_branch: 'haleb', to_branch: 'daraa', status: 'received', title: 'x' });
  await H.call('/rest/v1/branch_stock_transfers', row(1)); await H.call('/rest/v1/branch_stock_transfers', row(2));
  const n1 = await pg.evaluate(() => GMTStock.newTransferNumber());
  ok(n1 === nx(3), 'رقمين مستعملين ⇒ بيتخطّاهن: ' + n0 + ' ⇐ ' + n1);
  const js = errs.filter(e => !/404|Failed to load|favicon|ERR_/.test(e)); ok(!js.length, 'بلا أخطاء JS ' + js.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
