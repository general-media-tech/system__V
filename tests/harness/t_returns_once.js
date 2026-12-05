// (ORD-D03 · ORD-B4 · seq A1356 · دراسة SAT ج «المخزون مرّة واحدة · كود إغلاق · صورة · تقرير لكلّ منتج/زبون/شركة»)
// ① 🐞 إعادة شحن مرتجع مستلَم: الخصم القديم المُرجَع بينمسح ⇐ الشحنة الجديدة بتنخصم من جديد (كانت تطلع بلا خصم) · الفاتورة المُرجَعة بتنفكّ ⇐ فاتورة بيع جديدة
// ② مرتجع ما انستلم (المخزون ما رجع) ⇐ إعادة الشحن ما بتلمس الخصم (ما في خصم مرّتين)
// ③ 🔑 كود الإغلاق: بالإنشاء أو عند «وصل للمكتب» ⇐ عالبطاقة وبرسالة التبليغ · ④ 📷 صورة المرتجع ⇐ تيليغرام الإدارة ومكانها عالمرتجع · ⑤ التقرير لكلّ منتج/زبون + فلتر + Excel
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
const RI = o => typeof o.return_info === 'string' ? JSON.parse(o.return_info) : o.return_info;
(async () => {
  await H.seed();
  const recv = { stage: 'received', reason: 'رفض الاستلام', at: '2026-12-01T10:00:00Z', received_at: '2026-12-02T10:00:00Z', received_by: 'سامر', condition: 'سليمة', history: [] };
  const base = { phone: '0933000222', qty: 1, price: 50, branch: 'haleb', shipping_company: 'سات', shipped_at: '2026-11-30T10:00:00Z', returned_at: '2026-12-02T10:00:00Z',
    items_json: JSON.stringify([{ name: 'فلاش A', qty: 2, price: 25 }]), product: 'فلاش A × 2', tracking_number: 'SAT1', stock_deducted: null, invoice_id: null, invoice_number: null, linked_invoice_id: null, is_locked: false, source: null, return_info: null };
  const rows = await H.call('/rest/v1/gmt_orders', [
    Object.assign({}, base, { name: 'متجر رجع', status: 'returned', source: 'store', serial_code: 'S-1', transfer_state: 'received', transfer_at: '2026-12-01T10:00:00Z', carrier_live: { cls: 'ret', status: 'مرتجع' },
      stock_deducted: { at: '2026-11-30T10:00:00Z', branch: 'haleb', lines: [{ ok: true, pid: '1', qty: 2, name: 'فلاش A', restored: true }], restored_at: '2026-12-02T10:00:00Z' }, return_info: recv }),
    Object.assign({}, base, { name: 'فاتورة رجعت', status: 'returned', serial_code: 'S-2', invoice_number: 'INV-55', invoice_id: '55', linked_invoice_id: '55', is_locked: true,
      return_info: Object.assign({}, recv, { refund_done: true, refund_inv: 'R-INV-55', invoice_no: 'INV-55' }) }),
    Object.assign({}, base, { name: 'ما انستلم', status: 'returned', source: 'store', serial_code: 'S-3',
      stock_deducted: { at: '2026-11-30T10:00:00Z', branch: 'haleb', lines: [{ ok: true, pid: '1', qty: 2, name: 'فلاش A' }] }, return_info: Object.assign({}, recv, { stage: 'arrived', received_at: null }) }),
    Object.assign({}, base, { name: 'كود وصورة', phone: '0933000333', status: 'shipped', serial_code: 'S-4', returned_at: null, items_json: JSON.stringify([{ name: 'مايك B', qty: 1, price: 50 }]), product: 'مايك B' })]);
  const id = n => rows.find(r => r.name === n).id;
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  let sent = [];
  await pg.route('**/functions/v1/gmt-tg/**', r => { const u = r.request().url(); if (/sendPhoto/.test(u)) { sent.push(u); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"result":{"message_id":777}}' }); } r.fulfill({ status: 200, body: '{"ok":true}' }); });
  const ans = (form, choose, prompt) => pg.evaluate(([form, choose, prompt]) => {
    window.__asked = []; window.__opened = []; window.open = u => { window.__opened.push(u); return null; };
    GMTAsk.form = async (m, o) => { window.__asked.push({ form: o.title, f: (o.fields || []).map(x => x.k) }); const r = await o.submit(Object.assign({}, form)); return r.result || r; };
    GMTAsk.choose = async (m, o) => { window.__asked.push({ m: String(m).slice(0, 160), c: (o.choices || []).map(x => x.k) }); return choose.shift(); };
    GMTAsk.prompt = async (m) => { window.__asked.push('prompt:' + String(m).slice(0, 80)); return prompt; };
    GMTAsk.confirm = async () => true; GMTAsk.alert = async m => { window.__asked.push('alert:' + String(m).slice(0, 400)); };
    window._ordAdmOk = async () => true;
  }, [form, choose, prompt]);

  /* ① أوردر متجر: المخزون رجع ⇐ إعادة الشحن بتمسح الخصم القديم (بالسجلّ) ⇐ الشحن الجاي بيخصم */
  await ans({}, []); await pg.evaluate(i => orderReship(i), id('متجر رجع')); await sleep(700);
  let d = await dump(), o = d.gmt_orders.find(x => x.id === id('متجر رجع')), h = RI(o).history;
  const need = await pg.evaluate(i => storeStockNeeded(orders.find(x => x.id == i)), id('متجر رجع'));
  ok(o.status === 'pending' && !o.stock_deducted && h.length === 1 && h[0].stock_prev && h[0].stock_prev.restored_at, '🐞 إعادة شحن أوردر متجر مرتجع: الخصم القديم (المُرجَع) راح للسجلّ ⇐ `stock_deducted` فاضي');
  ok(!o.transfer_state && !o.carrier_live, 'وحالة الشحنة القديمة («مرتجع» عند الشركة) و«وصلت الحوالة» ما بيضلّوا عالشحنة الجديدة');
  ok(need === true, '⇐ «إرسال للشحن» الجاي بيخصم المخزون من جديد (كان بيطلع بلا خصم)');
  /* ① ب الفاتورة المُرجَعة */
  await ans({}, []); await pg.evaluate(i => orderReship(i), id('فاتورة رجعت')); await sleep(700);
  d = await dump(); o = d.gmt_orders.find(x => x.id === id('فاتورة رجعت')); h = RI(o).history;
  const al = await pg.evaluate(() => (window.__asked.find(x => typeof x === 'string' && /^alert:/.test(x)) || ''));
  ok(o.status === 'pending' && !o.invoice_number && !o.invoice_id && !o.is_locked && h[0].prev_invoice && h[0].prev_invoice.no === 'INV-55', 'فاتورتها انعمل إلها مرتجع ⇐ انفكّ الربط (والقديمة بالسجلّ) ⇐ بتحتاج فاتورة بيع جديدة');
  ok(/فاتورة بيع جديدة/.test(al) && /INV-55/.test(al), 'رسالة واضحة: «لازم فاتورة بيع جديدة» — مو صامت');
  /* ② ما انستلم ⇐ الخصم بيضلّ (البضاعة ما رجعت) */
  await ans({}, []); await pg.evaluate(i => orderReship(i), id('ما انستلم')); await sleep(700);
  d = await dump(); o = d.gmt_orders.find(x => x.id === id('ما انستلم'));
  ok(o.status === 'pending' && o.stock_deducted && o.stock_deducted.lines.length === 1 && !RI(o).history[0].stock_prev, 'مرتجع ما انستلم (المخزون ما رجع) ⇐ الخصم بيضلّ ⇐ ما في خصم مرّتين');

  /* ③ كود الإغلاق */
  await ans({ reason: 'ما ردّ', ret_company: 'سات', ret_tracking: '', close_code: '', invoice_no: '', note: '' }, []);
  await pg.evaluate(i => orderMarkReturned(i), id('كود وصورة')); await sleep(600);
  const fk = await pg.evaluate(() => (window.__asked.find(x => x.form) || {}).f || []);
  ok(fk.indexOf('close_code') !== -1, 'نموذج المرتجع فيه «كود إغلاق المرتجع»');
  await ans({}, ['wa'], 'K-4471'); await pg.evaluate(i => returnArrived(i), id('كود وصورة')); await sleep(800);
  d = await dump(); o = d.gmt_orders.find(x => x.id === id('كود وصورة'));
  const q = await pg.evaluate(() => ({ a: window.__asked, op: window.__opened }));
  ok(RI(o).stage === 'arrived' && RI(o).close_code === 'K-4471' && q.a.some(x => typeof x === 'string' && /كود إغلاق/.test(x)), '«وصل للمكتب» بلا كود ⇐ بيسأل عنه وبيحفظه (K-4471)');
  ok(q.op.some(u => /K-4471/.test(decodeURIComponent(u))), 'رسالة التبليغ (واتساب) فيها كود الإغلاق');
  const card = await pg.evaluate(i => { switchTab('returned'); const c = document.querySelector('#section-returned #card-' + i); return c ? (c.querySelector('[data-ret-code]') || {}).innerText || '' : ''; }, id('كود وصورة'));
  ok(/K-4471/.test(card), 'الكود عالبطاقة: ' + card);
  /* ④ الاستلام ⇐ عرض الصورة ⇐ تيليغرام */
  await ans({ by: 'رنا', condition: 'تالفة', condition_note: 'كسر', loss: '0', cost: '0', currency: 'usd', rate: '' }, ['__co', 'go']);
  await pg.evaluate(() => { window.__picked = 0; window.returnPhoto = (function (orig) { return (i) => { window.__picked++; const b = new Blob([new Uint8Array([255, 216, 255, 217])], { type: 'image/jpeg' }); return orig(i, b); }; })(window.returnPhoto); });
  await pg.evaluate(i => returnReceive(i), id('كود وصورة')); await sleep(1500);
  d = await dump(); o = d.gmt_orders.find(x => x.id === id('كود وصورة'));
  const ph = await pg.evaluate(() => ({ p: window.__picked, ch: window.__asked.filter(x => x.c).map(x => x.c.join('|')) }));
  ok(ph.ch.some(c => c === 'go') && ph.p === 1, 'بعد «استلمناه» بيعرض «📷 صوّر هلّق» (اختياري)');
  ok(sent.length === 1 && RI(o).photo_tg && RI(o).photo_tg.msg === 777 && RI(o).photo_at, 'الصورة راحت لمجموعة الإدارة بتيليغرام ومكانها انحفظ عالمرتجع (مو تخزين عامّ)');
  const c2 = await pg.evaluate(i => { switchTab('returned'); const c = document.querySelector('#section-returned #card-' + i); return { ok: !!(c && c.querySelector('[data-ret-photo-ok]')), btn: c ? (c.querySelector('[data-ret-photo]') || {}).innerText || '' : '' }; }, id('كود وصورة'));
  ok(c2.ok && /صورة تانية/.test(c2.btn), 'البطاقة: «📷 صورة البضاعة محفوظة» + زرّ «صورة تانية»');

  /* ⑤ التقرير */
  await ans({}, []); await pg.evaluate(() => returnsReport()); await sleep(300);
  const rp = await pg.evaluate(() => { const w = document.getElementById('ret-report'); if (!w) return null;
    w.querySelectorAll('details').forEach(x => x.open = true);
    const rows = g => [...w.querySelectorAll('[data-rr-g="' + g + '"]')].map(b => b.innerText.replace(/\s+/g, ' '));
    return { modal: w.hasAttribute('data-gmt-modal'), prod: rows('product'), cust: rows('customer'), co: rows('company'), csv: w._csv }; });
  ok(rp && rp.modal, 'التقرير نافذة بـdata-gmt-modal');
  ok(rp && rp.prod.some(t => /فلاش A 3 مرتجع · 6 قطعة/.test(t)) && rp.prod.some(t => /مايك B 1 مرتجع · 1 قطعة/.test(t)), 'حسب المنتج بالكمّية: ' + JSON.stringify(rp && rp.prod));
  ok(rp && rp.cust.some(t => /0933000333/.test(t)) && rp.co.some(t => /^سات 4 مرتجع/.test(t)), 'حسب الزبون وحسب الشركة: ' + JSON.stringify(rp && [rp.cust, rp.co]));
  await pg.click('#ret-report [data-rr-g="product"][data-rr-k="مايك B"]'); await sleep(200);
  const flt = await pg.evaluate(() => ({ sum: document.querySelector('#ret-report [data-rr-sum]').innerText, csv: document.getElementById('ret-report')._csv.split('\n').length }));
  ok(/^1 مرتجع/.test(flt.sum) && flt.csv === 2, 'كبسة على منتج ⇐ فلترة القائمة والـExcel (1)');
  ok(rp && /كود الإغلاق/.test(rp.csv.split('\n')[0]) && /K-4471/.test(rp.csv), 'Excel فيه كود الإغلاق');
  await pg.keyboard.press('Escape'); await sleep(150);
  ok(await pg.evaluate(() => !document.getElementById('ret-report')), 'Esc بيسكّر التقرير');
  const real = errs.filter(e => !/favicon|404|400|406|status of 503|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
