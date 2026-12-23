// (INV-F03) 🧮 المخزون مقابل المستندات: كلّ (منتج × فرع) رقمه ≠ مجموع مستنداته + السبب + «حركته» — قراءة بس
const H = require('./h.js'); const path = require('path'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const iso = m => new Date(Date.UTC(2026, 11, 1, 10, m)).toISOString();
(async () => {
  /* ═ أ) الحساب النقيّ ═ */
  global.window = global; global.document = { getElementById: () => null };
  require('../../gmt-prodmoves.js'); require('../../gmt-stockproof.js');
  const T = (id, f, t, st, m) => ({ id, transfer_number: 'TRF-' + id, from_branch: f, to_branch: t, status: st, created_at: iso(m), received_at: null });
  let mid = 0; const M = (p, br, b, d, m, o) => Object.assign({ id: ++mid, item_id: p, branch_key: br, qty_before: b, qty_after: b + d, delta: d, created_at: iso(m), reason: d > 0 ? 'adjust_up' : 'adjust_down', ref_type: 'products_update', ref_id: null, user_name: 'فاحص' }, o || {});
  const I = (t, p, q, o) => Object.assign({ transfer_id: t, product_id: p, qty: q, received_at: null, notes: null }, o || {});
  const B = [{ key: 'haleb', name: 'حلب' }, { key: 'daraa', name: 'درعا' }];
  const base = { branches: B, products: [], moves: [M('z', 'haleb', 0, 1, 0)], transfers: [], titems: [], sales: [] };
  const run = o => { const d = Object.assign({}, base, o); d.moves = base.moves.concat(o.moves || []); return GMTStockProof.build(d); };
  const one = (r, p, b) => r.rows.find(x => x.p.id === p && x.b === b); const sum = w => w.reduce((s, x) => s + x.d, 0);
  const cnt = (p, q) => ({ transfers: [T('9', 'rebuild', 'haleb', 'received', 1)], titems: [I('9', p, q, { received_at: iso(1), notes: 'قبل 0 ⇐ بعد ' + q + ' (+' + q + ')' })], moves: [M(p, 'haleb', 0, q, 1, { ref_type: 'rebuild', ref_id: 'TRF-9' })] });
  let c = cnt('a', 10), r;
  r = run(Object.assign({}, c, { products: [{ id: 'a', haleb: 8 }], moves: c.moves.concat(M('a', 'haleb', 10, -2, 5, { reason: 'sale', ref_type: 'sale' })), sales: [{ product_id: 'a', branch_key: 'haleb', qty: 2, created_at: iso(5), inv_number: 'S1', invoice_id: 's1' }] }));
  ok(!one(r, 'a', 'haleb'), 'جرد 10 − بيع بفاتورة 2 = 8 ⇐ مطابق (ما بيطلع)');
  r = run(Object.assign({}, c, { products: [{ id: 'a', haleb: 13 }], moves: c.moves.concat(M('a', 'haleb', 10, 3, 5)) })); let x = one(r, 'a', 'haleb');
  ok(x && x.diff === 3 && x.exp === 10 && x.why.length === 1 && x.why[0].t === 'manual' && /فاحص/.test(x.why[0].txt), 'تعديل يدوي +3 ⇐ الفرق 3 والسبب باسم اللي عدّل');
  r = run(Object.assign({}, c, { products: [{ id: 'a', haleb: 6 }] })); x = one(r, 'a', 'haleb'); ok(x && x.diff === -4 && x.why[0].t === 'jump', 'الرقم نزل 4 بلا أيّ سجلّ ⇐ «تغيّر بلا سجلّ»');
  r = run(Object.assign({}, c, { products: [{ id: 'a', haleb: 10 }], sales: [{ product_id: 'a', branch_key: 'haleb', qty: 1, created_at: iso(6), inv_number: 'S7', invoice_id: 's7' }] })); x = one(r, 'a', 'haleb');
  ok(x && x.diff === 1 && x.why[0].t === 'sale' && /S7/.test(x.why[0].txt), 'فاتورة بيع ما نزلت كمّيتها ⇐ +1 ورقم الفاتورة');
  r = run({ products: [{ id: 'b', haleb: 5, daraa: 0 }], transfers: [T('5', 'haleb', 'daraa', 'cancelled', 4)], titems: [I('5', 'b', 2)], moves: [M('b', 'haleb', 7, -2, 4, { reason: 'transfer_out', ref_type: 'transfer_out', ref_id: 'TRF-5' })] }); x = one(r, 'b', 'haleb');
  ok(x && x.diff === -2 && x.why[0].t === 'transfer' && /ملغاة/.test(x.why[0].txt), 'نقل ملغى وما رجعت بضاعته ⇐ −2 ورقم الفاتورة');
  r = run({ products: [{ id: 'b', haleb: 5, daraa: 4 }], transfers: [T('6', 'haleb', 'daraa', 'received', 4)], titems: [I('6', 'b', 2, { received_at: iso(8) })], moves: [M('b', 'haleb', 7, -2, 4, { reason: 'transfer_out', ref_id: 'TRF-6' }), M('b', 'daraa', 0, 2, 8, { reason: 'transfer_in', ref_id: '6' }), M('b', 'daraa', 2, 2, 9, { reason: 'transfer_in', ref_id: '6' })] });
  ok(one(r, 'b', 'daraa') && one(r, 'b', 'daraa').diff === 2 && /\+2.*\+4/.test(one(r, 'b', 'daraa').why[0].txt), 'استلام انحسب مرّتين ⇐ «المكتوب +2 واللي تحرّك +4»');
  r = run({ products: [{ id: 'b', haleb: 5, daraa: 2 }], transfers: [T('7', 'haleb', 'daraa', 'received', 4)], titems: [I('7', 'b', 2, { received_at: iso(8) })], moves: [M('b', 'haleb', 7, -2, 4, { reason: 'transfer_out' }), M('b', 'daraa', 0, 2, 8, { reason: 'transfer_in' })] });
  ok(!r.rows.some(q => q.p.id === 'b' && q.st === 'diff'), 'نقل قديم حركته بلا رقم فاتورة بس بنفس الكمّية والوقت ⇐ محسوب مستند');
  r = run({ products: [{ id: 'd', haleb: 0, daraa: 9 }] }); x = one(r, 'd', 'daraa'); ok(x && x.st === 'old' && !x.diff, 'رصيد من قبل السجلّ بلا جرد ⇐ لحاله (مو «غلط»)');
  r = run({ products: [{ id: 'e', haleb: 4 }], relink: { old1: 'e' }, moves: [M('old1', 'haleb', 4, 1, 3), M('e', 'haleb', 5, -1, 4)] }); ok(!r.rows.some(q => q.p.id === 'e' && q.st === 'diff'), 'منتج اندمج: حركات الرقم القديم محسوبة · +1 −1 = صفر');
  /* مجموع الأسباب = الفرق دايماً (٣٠٠ حالة عشوائيّة) */
  let bad = 0, seed = 7; const rnd = k => { seed = (seed * 16807) % 2147483647; return seed % k; };
  for (let q = 0; q < 300; q++) {
    const mv = [], tr = [], ti = [], sl = []; let v = rnd(20), s0 = v;
    for (let k = 0; k < 6; k++) { const d = rnd(9) - 4 || 1, t = 10 + k * 3, z = rnd(5); if (rnd(6) === 0) v += 1; mv.push(M('r', 'haleb', v, d, t, z === 0 ? {} : z === 1 ? { reason: 'sale', ref_type: 'sale' } : z === 2 ? { reason: 'transfer_out', ref_id: 'TRF-r' + k } : z === 3 ? { reason: 'transfer_in' } : { reason: 'purchase', ref_type: 'purchase', ref_id: 'P1' }));
      if (z === 1 && rnd(2)) sl.push({ product_id: 'r', branch_key: 'haleb', qty: rnd(4) + 1, created_at: iso(t), invoice_id: 'i' + k }); if (z === 2) { tr.push(T('r' + k, 'haleb', 'daraa', rnd(3) ? 'received' : 'cancelled', t)); ti.push(I('r' + k, 'r', rnd(5) + 1)); } v += d; }
    if (rnd(3) === 0) { const aq = rnd(20); tr.push(T('an', 'rebuild', 'haleb', 'received', 2)); ti.push(I('an', 'r', 1, { received_at: iso(2), notes: 'قبل 0 ⇐ بعد ' + aq + ' (+1)' })); mv.unshift(M('r', 'haleb', 0, aq || 1, 2, { ref_type: 'rebuild', ref_id: 'TRF-an' })); }
    else if (rnd(2)) { tr.push(T('an', 'rebuild', 'haleb', 'received', 2)); ti.push(I('an', 'r', 1, { received_at: iso(2), notes: 'قبل 0 ⇐ بعد ' + rnd(20) + ' (+1)' })); }
    r = run({ products: [{ id: 'r', haleb: v + (rnd(3) ? 0 : 2) }], moves: mv, transfers: tr, titems: ti, sales: sl }); x = r.rows.find(y => y.p.id === 'r' && y.b === 'haleb' && y.st === 'diff');
    if (x && (Math.abs(sum(x.why) - x.diff) > 1e-6 || x.why.some(w => w.t === 'unknown'))) bad++;
  }
  ok(bad === 0, 'مجموع الأسباب = الفرق بلا «ما لقينا تفسير» بـ300 حالة عشوائيّة (المخالف ' + bad + ')');
  { const it = (id, q, nm) => ({ id, qty: q, name: nm || id });
    const L = [{ id: 1, inv_number: 'EU-1', inv_type: 'germany', status: 'transit', created_at: iso(1), items_snapshot: [it('a', 5), it('b', 2), it('zz', 1)], transfer_moved: {} },
      { id: 2, inv_number: 'EU-1b', inv_type: 'germany', status: 'arrived', transferred: true, parent_po: 'EU-1', created_at: iso(2), items_snapshot: JSON.stringify([it('a', 3), it('c', 4)]) },
      { id: 3, inv_number: 'EU-2', inv_type: 'germany', status: 'transit', created_at: iso(3), items_snapshot: [it('a', 1)] }, { id: 4, inv_number: 'EU-9', inv_type: 'germany', status: 'cancelled', items_snapshot: [it('a', 50)] }];
    const t = GMTStockProof.transit(L, [{ id: 'a', germany: 6 }, { id: 'b', germany: 9 }, { id: 'c', germany: 0 }]), e = t.find(q => q.num === 'EU-1'), v = k => e.rows.find(q => q.name === k);
    ok(t.length === 2 && v('a').left === 2 && v('a').v === 'ok' && v('b').v === 'col' && v('zz').v === 'link' && v('c').v === 'extra' && e.bad === 3, 'بضاعة الطريق: باقي · عمود غلط · غير مربوط · وصل بالجزئيّة ومو بالأمّ (INV-F15b)'); }
  ok(!/method\s*:\s*['"](POST|PATCH|DELETE|PUT)/.test(fs.readFileSync(path.join(__dirname, '../../gmt-stockproof.js'), 'utf8')), 'الملفّ ما فيه ولا كتابة عالقاعدة');

  /* ═ ب) الشاشة ═ */
  await H.seed(); await H.call('/__opts', { stock_log: true });
  const D = await H.call('/__dump', undefined, 'GET'), P = D.products; const id0 = String(P[0].id), id1 = String(P[1].id);
  await H.call('/rest/v1/rpc/add_branch_stock', { p_product_id: id0, p_branch_key: 'haleb', p_qty: 1 });   /* حركة تعطي بداية السجلّ */
  await H.call('/rest/v1/products?id=eq.' + id1, { haleb: Number(P[1].haleb || 0) + 7 }, 'PATCH');
  await H.call('/__opts', { stock_log: false });
  await H.call('/rest/v1/products?id=eq.' + String(P[2].id), { daraa: Number(P[2].daraa || 0) + 3 }, 'PATCH');   /* بلا سجلّ */
  await H.call('/rest/v1/stock_moves', [{ item_id: String(P[2].id), branch_key: 'daraa', delta: 1, qty_before: Number(P[2].daraa || 0) - 1, qty_after: Number(P[2].daraa || 0), reason: 'purchase', ref_type: 'purchase', ref_id: 'PO-1', created_at: iso(1) }]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T1', inv_type: 'germany', status: 'transit', supplier: 'مورّد تجربة', items_snapshot: [{ id: id0, name: P[0].name, qty: 4 }, { id: id1, name: P[1].name, qty: 2 }] }]);
  await H.call('/rest/v1/products?id=eq.' + id0, { germany: 4 }, 'PATCH');
  const before = JSON.stringify((await H.call('/__dump', undefined, 'GET')).products.map(p => [p.haleb, p.daraa]));
  for (const [w, h] of [[390, 844], [1366, 800]]) {
    const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile: w < 700, wait: 5000 });
    const writes = []; pg.on('request', q => { if (q.method() !== 'GET' && /rest\/v1\/(products|stock_|branch_|rpc\/(add|deduct))/.test(q.url()) && !/__probe__/.test(q.postData() || '')) writes.push(q.url()); });
    if (w === 390) { ok(await pg.evaluate(() => { const b = document.getElementById('sproof-more'); return !!b && getComputedStyle(b).display !== 'none'; }), w + ': الزرّ موجود بقائمة «المزيد»'); await pg.evaluate(() => document.getElementById('sproof-more').click()); }
    else {
      const vis = await pg.evaluate(() => { const b = document.getElementById('sproof-btn'); return !!(b && b.offsetParent); }); ok(vis, w + ': الزرّ ظاهر بشريط الجرد للأدمن');
      await pg.evaluate(() => document.getElementById('sproof-btn').click());
    }
    await pg.waitForSelector('#gmt-sproof [data-sp-row]', { timeout: 15000 });
    const g = await pg.evaluate(([a, b]) => { const R = [...document.querySelectorAll('#gmt-sproof [data-sp-row]')].map(e => [e.getAttribute('data-sp-row'), e.innerText.replace(/\s+/g, ' '), [...e.querySelectorAll('[data-sp-why]')].map(z => z.getAttribute('data-sp-why'))]); const bx = document.querySelector('#gmt-sproof .sp-box'); return { R, over: bx.scrollWidth - bx.clientWidth, note: document.querySelector('#gmt-sproof [data-sp-note]').innerText }; }, [id0, id1]);
    const a1 = g.R.find(q => q[0] === id1 + '|haleb'), a2 = g.R.find(q => q[0] === String(P[2].id) + '|daraa');
    ok(a1 && /\+7/.test(a1[1]) && a1[2][0] === 'manual', w + ': تعديل يدوي +7 ظاهر بسببه'); ok(a2 && /\+3/.test(a2[1]) && a2[2].includes('jump'), w + ': تغيّر بلا سجلّ +3 ظاهر');
    ok(g.over <= 0, w + ': بلا طفح أفقي'); await pg.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/sproof_' + w + '.png' });
    await pg.click('#gmt-sproof [data-sp-csv]'); ok(await pg.evaluate(() => /تعديل يدوي/.test(document.getElementById('gmt-sproof')._lastCsv || '')), w + ': Excel فيه الأسباب');
    await pg.fill('#gmt-sproof [data-sp-q]', P[1].barcode); ok(await pg.evaluate(() => document.querySelectorAll('#gmt-sproof [data-sp-row]').length) === 1, w + ': البحث بالباركود');
    await pg.click('#gmt-sproof [data-sp-mv]'); await pg.waitForSelector('#movement-modal [data-pm-row]', { timeout: 10000 });
    ok(await pg.evaluate(() => { const m = document.getElementById('movement-modal'), s = document.getElementById('gmt-sproof'); const r = m.getBoundingClientRect(), e = document.elementFromPoint(r.width / 2, r.height / 2); return !!s && m.contains(e); }), w + ': «حركته» بتفتح فوق التقرير');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150); ok(await pg.evaluate(() => !document.getElementById('movement-modal') && !!document.getElementById('gmt-sproof')), w + ': Esc بيسكّر الحركة بس');
    await pg.fill('#gmt-sproof [data-sp-q]', ''); await pg.click('#gmt-sproof [data-sp-tab="road"]'); await pg.waitForSelector('#gmt-sproof [data-sp-po]', { timeout: 10000 });
    ok(await pg.evaluate(() => { const b = document.querySelector('#gmt-sproof .sp-box'); return document.querySelectorAll('#gmt-sproof [data-sp-v="col"]').length === 1 && b.scrollWidth <= b.clientWidth; }), w + ': تبويب «بضاعة الطريق» بالحكم لكلّ بند'); await pg.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/sproof_road_' + w + '.png' });
    await pg.click('#gmt-sproof [data-sp-x]'); ok(await pg.evaluate(() => !document.getElementById('gmt-sproof')), w + ': رجوع بيسكّر');
    ok(!writes.length, w + ': ولا كتابة: ' + writes.length); const e = errs.filter(q => !/404|Failed to load/.test(q)); ok(!e.length, w + ': بلا أخطاء ' + e.slice(0, 2).join(' | '));
    if (w === 390) {   /* نصّ البيانات ما وصل ⇐ خطأ صريح، مو تقرير كاذب */
      await pg.context().route('**/stock_transfer_items**', q => q.abort()); await pg.evaluate(() => openStockProof()); await pg.waitForSelector('#gmt-sproof [data-sp-again]', { timeout: 10000 }); ok(await pg.evaluate(() => !document.querySelector('#gmt-sproof [data-sp-row]')), 'جدول ما وصل ⇐ «جرّب كمان مرّة» بلا أرقام');
    }
    await browser.close();
  }
  { const { browser, pg } = await H.open('inventory.html', { init: H.STAFF_INIT, w: 1366, h: 800, mobile: false, wait: 4000 });
    ok(await pg.evaluate(() => { const b = document.getElementById('sproof-btn'); return !b || !b.offsetParent; }), 'الموظّف: الزرّ مخفي'); await browser.close(); }
  ok(before === JSON.stringify((await H.call('/__dump', undefined, 'GET')).products.map(p => [p.haleb, p.daraa])), 'المخزون بعد التقرير متل قبله');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
