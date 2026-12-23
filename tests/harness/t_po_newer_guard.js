// (PUR-F76 · من A2) حماية B1238: «إذا في فاتورة أحدث فيها نفس المنتج ما منغيّر كلفته» — كانت تطلب import_log.notes (مو موجود ⇒ 400 مبلوعة) ⇒ ما اشتغلت أبداً.
// الـmock ما بيرفض الأعمدة الغريبة ⇒ منقلّد القاعدة الحقيقية: أيّ select فيه notes بلا shipping_ ⇐ 400 (42703).
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'عدسة الحماية', barcode: 'NG1', price: 90, cost_price: 10, haleb: 0 }, { name: 'فلتر الحماية', barcode: 'NG2', price: 40, cost_price: 5, haleb: 0 }]);
  const inv = (id, d, pid, up, st) => ({ id, inv_number: 'PO-N-' + id, inv_type: 'instant', status: st || 'transit', currency: 'USD', items_count: 1, total_qty: 1, total_amount: up, dest_branch: 'haleb', inv_date: d, items_snapshot: [{ id: pid, name: 'x', qty: 1, unit_price: up, orig_unit_price: up }] });
  await H.call('/rest/v1/import_log', [inv(8201, '2026-12-01', A.id, 30), inv(8202, '2026-12-10', A.id, 50, 'arrived'), inv(8203, '2026-12-02', B.id, 20)]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'count_mode', value: 'off' }]);
  const { browser, pg } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 7000 });
  await pg.waitForFunction(() => window.GMTPoReceive || (() => { const s = document.createElement('script'); s.src = 'gmt-poreceive.js'; document.head.appendChild(s); })(), null, { timeout: 10000, polling: 1500 });
  const run = (id, failNewer) => pg.evaluate(async ({ id, failNewer }) => {
    const of = window.fetch; GMTAsk.form = async () => ({ fee: '2', st: 'unpaid' }); GMTAsk.alert = async () => {}; GMTAsk.confirm = async () => false;
    window.fetch = async function (u, o) {
      const s = String(u), get = !(o && o.method) || o.method === 'GET';
      if (get && /import_log\?inv_date=gt\./.test(s) && (failNewer || /[,=]notes[,&]/.test(s))) return new Response(JSON.stringify({ code: '42703', message: 'column import_log.notes does not exist' }), { status: 400 });
      return of.apply(this, arguments);
    };
    try { const s = (await (await of(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.' + id, { headers: { apikey: GMT_DB.MAIN.key } })).json())[0]; const r = await GMTPoReceive.receive(s, { noLabels: true, skipRole: true }); return r; }
    finally { window.fetch = of; }
  }, { id, failNewer });
  const cost = async pid => (await H.call('/__dump', undefined, 'GET')).products.find(x => x.id === pid).cost_price;
  let r = await run(8201, false);
  ok(r && r.ok && await cost(A.id) === 10, 'فاتورة قديمة انستلمت وفي أحدث لنفس المنتج ⇐ الكلفة ما انكتبت فوق الأحدث: ' + await cost(A.id));
  ok(r && (r.fee && r.fee.kept || []).includes('PO-N-8202'), 'وبتقول ليش (الأحدث PO-N-8202): ' + JSON.stringify(r && r.fee && r.fee.kept));
  r = await run(8203, true);
  ok(r && r.ok && await cost(B.id) === 5 && (r.fee && r.fee.costBad || []).length === 1 && /كلفة 1 منتج ما انحفظت/.test(r.feeText), 'قراءة الفواتير الأحدث فشلت ⇐ ما منكتب الكلفة ومنبلّغ: ' + await cost(B.id) + ' ' + JSON.stringify(r && r.costBad));
  const src = require('fs').readFileSync(__dirname + '/../../gmt-poreceive.js', 'utf8');
  ok(!/select=[^'"]*[,=]notes[,&']/.test(src), 'ما في select لعمود notes بالملف');
  await browser.close(); console.log(`\n${pass}/${pass + fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
