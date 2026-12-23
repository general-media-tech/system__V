// (CRIT-D07) الموافقة على مصروف والصندوق ما نقص ⇒ ما بيقول «✅ خُصمت» · وإلغاء فاتورة نقل تراجعها فشل ⇒ ما بيقول «لم يتغيّر شيء»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const get = p => H.call(p, undefined, 'GET');
(async () => {
  await H.seed();
  const mk = (t, a) => ({ title: t, amount: a, currency: 'usd', branch_key: 'haleb', approved: false, voided: false, created_at: new Date().toISOString() });
  await H.call('/rest/v1/gmt_expenses', [mk('كهربا', 11), mk('نت', 12), mk('ضيافة', 13), mk('توصيل', 14)]);
  const P = (await get('/rest/v1/products?select=*&limit=3'));
  const [T] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-77', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', status: 'pending', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/stock_transfer_items', [0, 1].map(i => ({ transfer_id: T.id, product_id: P[i].id, product_name: 'قطعة ' + (i + 1), qty: 2, requested_qty: 2 })));
  const { browser, pg, errs } = await H.open('admin_pos.html', { w: 390, h: 844, wait: 6000, init: H.ADMIN_INIT });
  await pg.evaluate(async () => {
    window.__t = []; window.__a = []; const s = showToast; window.showToast = showToast = function (m, k) { __t.push(String(m)); return s.apply(this, arguments); };
    GMTAsk.choose = async () => 'box'; GMTAsk.confirm = async () => true; GMTAsk.alert = async m => { __a.push(String(m)); };
    if (!allExpenses.length) await loadExpenses(); if (typeof loadStockTransfersAdmin === 'function') await loadStockTransfersAdmin();
  });
  const id = t => pg.evaluate(t => (allExpenses.find(e => e.title === t) || {}).id, t);
  const reset = () => pg.evaluate(() => { __t = []; __a = []; }), out = async () => { await pg.waitForTimeout(700); return pg.evaluate(() => ({ t: __t.join('|'), a: __a.join('|') })); };
  const moves = async () => (await get('/rest/v1/branch_transfers?type=eq.expense&select=amount')).length;
  let cut = false; await pg.route(/branch_transfers/, r => (cut && r.request().method() === 'POST') ? r.abort('internetdisconnected') : r.fallback());

  await pg.evaluate(i => approveExpense(i), await id('كهربا')); let o = await out();
  ok(/خُصمت من صندوق الفرع/.test(o.t) && !o.a && await moves() === 1, '① عادي: انعتمد وانخصم متل قبل');
  cut = true; await reset(); await pg.evaluate(i => approveExpense(i), await id('نت')); o = await out();
  ok(!/خُصمت من صندوق/.test(o.t) && /ما انخصم من الصندوق/.test(o.a) && /نت/.test(o.a) && /12\$/.test(o.a), '② الصندوق ما نقص ⇒ نافذة بالاسم والمبلغ، وبلا «✅ خُصمت»: ' + o.a.replace(/\n/g, ' ').slice(0, 120));
  await reset(); await pg.evaluate(() => approveAllPendingExpenses()); o = await out();
  ok(/ما انخصم من الصندوق: 2/.test(o.t) && !/وخُصمت/.test(o.t) && /ضيافة/.test(o.a) && /توصيل/.test(o.a), '③ دفعة وحدة ⇒ نفس الحقيقة: ' + o.t);
  cut = false;

  await reset();
  const r = await pg.evaluate(async id => {
    const real = GMTStock.move; let n = 0; GMTStock.move = async (k, p, b, q) => k === 'add' ? (++n === 1 ? { ok: true } : { ok: false, error: 'انقطع' }) : { ok: false, error: 'انقطع' };
    await cancelStockTransferAdmin(id); GMTStock.move = real; return n;
  }, T.id); o = await out();
  ok(r === 2 && /ما قدرنا نرجّع ننقصهم/.test(o.a) && /قطعة 1/.test(o.a) && !/لم يتغيّر شيء/.test(o.a), '④ التراجع فشل ⇒ بيسمّي القطعة: ' + o.a.replace(/\n/g, ' ').slice(0, 170));
  await reset();
  await pg.evaluate(async id => { const real = GMTStock.move; let n = 0; GMTStock.move = async k => k === 'add' && ++n === 2 ? { ok: false, error: 'انقطع' } : { ok: true }; await cancelStockTransferAdmin(id); GMTStock.move = real; }, T.id); o = await out();
  ok(/لم يتغيّر شيء/.test(o.a), '⑤ التراجع كمل ⇒ «لم يتغيّر شيء» متل قبل');
  /* إبطال من جهازين */
  await reset(); const kid = await id('كهربا');
  await pg.evaluate(async i => { GMTAsk.prompt = async () => 'غلط'; const keep = allExpenses.slice(); await deleteExpense(i); allExpenses = keep; await deleteExpense(i); }, kid); o = await out();
  const back = (await get('/rest/v1/branch_transfers?type=eq.expense&select=amount,note')).filter(x => /إبطال مصروف/.test(x.note));
  ok(back.length === 1 && /مبطَل من قبل/.test(o.t), '⑥ إبطال مرّتين ⇒ المبلغ رجع للصندوق مرّة وحدة (' + back.length + ')');
  /* المبلغ تحصّل والعمولة لأ */
  const [I] = await H.call('/rest/v1/invoices', [{ inv_number: 'A-901', branch_key: 'haleb', branch_name: 'حلب', total: 50, paid_amount: 0, remaining_amount: 50, payment_status: 'unpaid', customer_name: 'زبون', created_at: new Date().toISOString() }]);
  await pg.route(/gmt_manual_debts/, r => r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.fallback());
  await reset(); await pg.evaluate(i => { __collectBusy = false; return collectDebtInvoice(i, 'full_with_comm', 50, 5); }, I.id); o = await out();
  const iv = (await get('/rest/v1/invoices?id=eq.' + I.id + '&select=remaining_amount'))[0];
  ok(Number(iv.remaining_amount) === 0 && /50\.00\$ تحصّل/.test(o.a) && /العمولة \(5\.00\$\) ما انسجّلت/.test(o.a) && !/خطأ:/.test(o.t), '⑦ تحصّل والعمولة ما انسجّلت ⇒ بيقول التنتين: ' + (o.a || o.t).replace(/\n/g, ' ').slice(0, 130));
  const js = errs.filter(e => !/Failed to load|favicon|status of|INTERNET/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
