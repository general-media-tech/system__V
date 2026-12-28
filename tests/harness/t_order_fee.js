// (ACC-D14 · seq 2056 + 2073) رسم الأوردر = احتياط مرتجعات: 2$ لكلّ أوردر، و1$ تحت 20$ (20$ بالضبط ⇐ 2$) — الأوردرات والمتجر نفس القاعدة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const o = await H.open('orders.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
  const r = await o.pg.evaluate(() => [0, 5, 19.99, 20, 90, 500, 500.01, 2000].map(p => suggestShippingFee(p, 6)));
  ok(r.join() === '0,1,1,2,2,2,5,5', 'الأوردرات (seq 2108): 0⇐0 · 5 و19.99⇐1$ · 20 و90 و500⇐2$ · فوق 500 (500.01 و2000)⇐5$ (بلا أثر للكمّية): ' + r.join());
  const f = await o.pg.evaluate(() => { const p = document.getElementById('in-price'); p.value = '90'; foldShipFee(); return { price: p.value, fee: document.getElementById('in-ship-fee').value, lbl: document.getElementById('in-ship-fee').closest('div.rounded-xl').querySelector('label').textContent }; });
  ok(f.price === '92' && f.fee === '2' && /احتياط مرتجعات/.test(f.lbl), 'مبلغ 90 ⇐ بينضاف 2$ تلقائياً ⇐ 92 · العنوان «رسم الأوردر — احتياط مرتجعات»: ' + JSON.stringify(f));
  const g = await o.pg.evaluate(() => { const p = document.getElementById('in-price'), e = document.getElementById('in-ship-fee'), c = document.getElementById('in-collect'); e.value = '7'; onShipFeeInput(); const a = p.value; resetShipFee(); const b = p.value; resetShipFee(); return { a, b, again: p.value, fee: e.value, col: c && c.value }; });
  ok(g.a === '97' && g.b === '92' && g.again === '92' && g.fee === '2' && g.col === '92', '«إعادة الاقتراح» بعد 7$ ⇐ المبلغ والتحصيل 92 (مو 97 ولا 99): ' + JSON.stringify(g));
  const x = await o.pg.evaluate(() => { const m = document.getElementById('exportModal'), v = () => getComputedStyle(m).display; openExportModal(); const a = v(); closeModal('exportModal'); return { a, b: v(), st: statusAr('prepared') }; });
  ok(x.a === 'flex' && x.b === 'none' && x.st === 'محضّرة', 'نافذة التصدير بتفتح وبتتسكّر · «محضّرة» بالعربي: ' + JSON.stringify(x));
  const d = await o.pg.evaluate(async () => { const calls = [], of = window.fetch; window.fetch = async (u, i) => { if (String(u).includes('gmt_reservations')) { calls.push((i && i.method) || 'GET'); return new Response(i && i.method === 'POST' ? '[' + i.body + ']' : '[]', { status: 200 }); } return of(u, i); };
    reservations = [{ id: 991, name: 'حجز تجربة', status: 'reserved', created_at: '2026-01-01' }]; document.getElementById('res-edit-id').value = '991'; let off = null; const oo = GMTUndoCore.offer; GMTUndoCore.offer = (k, z) => { off = z; };
    await deleteReservation(); const n1 = reservations.length; if (off) await off.undo(); GMTUndoCore.offer = oo; window.fetch = of; return { n1, n2: reservations.length, id: (reservations[0] || {}).id, calls: calls.join() }; });
  ok(d.n1 === 0 && d.n2 === 1 && d.id === 991 && d.calls === 'DELETE,POST', 'حذف الحجز ⇐ «تراجع» بيرجّعه بنفس رقمه: ' + JSON.stringify(d));
  await o.browser.close();
  const s = await H.open('store.html', { init: '', w: 1366, h: 900, mobile: false, wait: 4000 });
  const st = await s.pg.evaluate(() => [0, 12, 19.99, 20, 150, 500, 501].map(p => storeOrderFee(p)));
  ok(st.join() === '0,1,1,2,2,2,5', 'المتجر نفس القاعدة: ' + st.join());
  await s.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
