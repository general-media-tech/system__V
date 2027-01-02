// (PUR-F106) ترحيل الواصل: بيعة بنفس اللحظة ما بتنمحي · ردّ ضايع ما بيضيف مرّتين · نت مقطوع ⇐ رسالة صريحة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', ['R-1', 'R-2', 'R-3', 'R-4', 'R-5', 'R-6', 'R-7', 'R-8'].map((b, i) => ({ name: 'قطعة ' + b, barcode: b, price: 50, haleb: i === 3 ? null : 10, china: 5 })));
  const all = async () => (await H.call('/__dump', undefined, 'GET')); const D = await all(); const P = b => D.products.find(x => x.barcode === b);
  await H.call('/rest/v1/import_log', ['R-1', 'R-2', 'R-3', 'R-4', 'R-5', 'R-6', 'R-7', 'R-8'].map(b => ({ inv_number: 'CN-' + b, inv_type: 'china', status: 'transit', source_branch: 'china', dest_branch: 'haleb', transfer_moved: {}, items_snapshot: [{ id: P(b).id, name: 'قطعة ' + b, barcode: b, qty: 3, unit_price: 10 }], created_at: '2026-12-20T00:00:00Z' })));
  const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, mobile: false, wait: 5000 });
  await pg.waitForFunction(() => typeof executeArrival === 'function' && Array.isArray(ships) && ships.length >= 8, null, { timeout: 15000 });
  const run = (b, mode) => pg.evaluate(async ([pid, inv, mode]) => {
    const F = window.fetch; let n = 0; window.__msg = []; const T = window.toast; window.toast = (m, k) => { window.__msg.push(String(m)); return T && T(m, k); };
    window.fetch = async function (u, o) { const mine = o && o.method === 'PATCH' && /\/products\?id=eq\./.test(String(u)) && /haleb/.test(String(o.body || ''));
      if (mine && !n++) {
        if (mode === 'sale') await F(String(u).split('&')[0], Object.assign({}, o, { body: JSON.stringify({ haleb: 9 }) }));
        if (mode === 'lost') { await F(u, o); throw new TypeError('Failed to fetch'); }
        if (mode === 'drop') throw new TypeError('Failed to fetch');
      }
      return F.apply(this, arguments); };
    try { await executeArrival(ships.find(x => x.inv_number === inv), 'china', [{ pid: String(pid), mv: 3, dest: 'haleb' }]); } finally { window.fetch = F; window.toast = T; } return { n, m: window.__msg.join(' | ') }; }, [P(b).id, 'CN-' + b, mode]);
  const q = async b => { const d = await all(); return { q: d.products.find(x => x.barcode === b).haleb, st: d.import_log.find(x => x.inv_number === 'CN-' + b).status, rc: (d.stock_receipts || []).filter(x => String(x.product_id) === String(P(b).id)).reduce((a, x) => a + Number(x.qty), 0) }; };
  await run('R-1', 'sale'); let r = await q('R-1'); ok(r.q === 12 && r.st === 'arrived' && r.rc === 3, 'بيعة بالأثناء: 10−1+3 = 12 (البيعة ما انمحت) ' + JSON.stringify(r));
  await run('R-2', 'lost'); r = await q('R-2'); ok(r.q === 13 && r.rc === 3, 'انكتبت وضاع الردّ ⇒ 13 مو 16 ' + JSON.stringify(r));
  await run('R-3', 'drop'); r = await q('R-3'); ok(r.q === 13 && r.st === 'arrived', 'انقطع قبل ما يوصل ⇒ عادها وصارت 13 ' + JSON.stringify(r));
  await run('R-4', ''); r = await q('R-4'); ok(r.q === 3, 'فرع فاضي (null) ⇒ 3 ' + JSON.stringify(r));
  // (PUR-F107) الاستلام ما بيتكرّر
  const go = (b, how) => pg.evaluate(async ([pid, inv, how]) => {
    const F = window.fetch; window.__al = []; window.alert = m => window.__al.push(String(m)); const s = ships.find(x => x.inv_number === inv), P0 = [{ pid: String(pid), mv: 3, dest: 'haleb' }];
    window.fetch = async function (u, o) { const m = (o && o.method) || 'GET', U = String(u);
      if (how === 'noread' && m === 'GET' && /\/products\?(id|barcode)=in/.test(U)) throw new TypeError('Failed to fetch');
      if (how === 'nosave' && m !== 'GET' && /import_log|stock_receipts/.test(U)) throw new TypeError('Failed to fetch');
      return F.apply(this, arguments); };
    try { if (how === 'noread' || how === 'open') { await markArrived(s.id); } else await executeArrival(s, 'china', P0, {}); } finally { window.fetch = F; }
    const ov = document.getElementById('gmt-arrival-ov'); return { al: window.__al.join(' | '), ov: !!ov }; }, [P(b).id, 'CN-' + b, how]);
  await H.call('/rest/v1/import_log?inv_number=eq.CN-R-5', { transfer_moved: { [P('R-5').id]: 3 } }, 'PATCH');
  let g = await go('R-5', ''); r = await q('R-5'); ok(r.q === 10 && /جهاز تاني/.test(g.al), 'جهاز تاني استلم ⇒ ما انضاف شي + رسالة: ' + r.q);
  const n0 = (await all()).products.length; g = await go('R-6', 'noread'); const n1 = (await all()).products.length;
  ok(n1 === n0 && !g.ov && /ما انضاف شي/.test(g.al), 'القراءة فشلت ⇒ ولا منتج مكرّر ولا نافذة (' + n0 + '→' + n1 + ')');
  await go('R-7', 'nosave'); r = await q('R-7'); ok(r.q === 13 && r.st === 'transit', 'النت راح بعد ما انضافت الكمّية ⇒ 13 والفاتورة لسّا مفتوحة');
  g = await go('R-7', 'open'); r = await q('R-7'); ok(r.q === 13 && r.st === 'arrived' && !g.ov, 'فتح «وصلت» من جديد ⇒ عرف إنها وصلت، بلا إضافة تانية ' + JSON.stringify(r));
  await H.call('/rest/v1/products?id=eq.' + P('R-6').id, { barcode: 'R-6-NEW' }, 'PATCH'); g = await go('R-6', 'open'); const n2 = (await all()).products.length;
  ok(n2 === n0 && g.ov, 'باركود المنتج تغيّر بعد الفاتورة ⇒ نفس المنتج، بلا نسخة مكرّرة (' + n0 + '→' + n2 + ') ' + g.al.slice(0, 80));
  ok(await pg.evaluate(() => !Object.keys(localStorage).some(k => k.startsWith('gmt_arr_pend_'))), 'ما ضلّ شي معلّق بالجهاز');
  // (PUR-F108) جهازين كبسوا بنفس اللحظة
  await H.call('/__opts', { unique_cols: { gmt_settings: ['key'] } });   // كالقاعدة: gmt_settings_pkey
  const two = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, mobile: false, wait: 5000 });
  await two.pg.waitForFunction(() => typeof executeArrival === 'function' && Array.isArray(ships) && ships.length >= 8, null, { timeout: 15000 });
  const hit = p => p.evaluate(async pid => { window.__al = []; window.alert = m => window.__al.push(String(m)); await executeArrival(ships.find(x => x.inv_number === 'CN-R-8'), 'china', [{ pid: String(pid), mv: 3, dest: 'haleb' }], {}); return window.__al.join('|'); }, P('R-8').id);
  const both = await Promise.all([hit(pg), hit(two.pg)]); r = await q('R-8');
  ok(r.q === 13 && r.rc === 3 && both.filter(x => /جهاز تاني/.test(x)).length === 1, 'جهازين بنفس اللحظة ⇒ 13 مو 16، وواحد بس مرّ ' + JSON.stringify(r) + ' ' + both.map(x => x.slice(0, 40)));
  const lk = (await all()).gmt_settings.filter(x => /^arr_lock:/.test(x.key)); ok(lk.length && lk.every(x => x.value === '|0'), 'القفل انفكّ بعد كلّ ترحيل');
  await two.browser.close(); await H.call('/__opts', { unique_cols: {} });
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
