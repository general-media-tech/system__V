// POS-F53 «المصروف والتحويل والمرتجع كمان خليهم ينحفظوا بلا إنترنت»: بينحفظوا بلا نت وبيتسجّلوا **مرّة وحدة** لمّا يرجع
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const [P] = await H.call('/rest/v1/products', [{ name: 'بطارية LP-E17', barcode: 'LPE17', price: 30, wholesale_price: 20, cost_price: 15, daraa: 10 }]);
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 }), pg = o.pg;
  const bk = await pg.evaluate(() => branch.key);
  const [INV] = await H.call('/rest/v1/invoices', [{ inv_number: 'T-500', branch_key: bk, total: 60, items_count: 2, paid_amount: 60, remaining_amount: 0, payment_status: 'paid', sale_type: 'نقدي', customer_name: 'زبون المرتجع', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: INV.id, product_id: P.id, product_name: 'بطارية LP-E17', qty: 2, unit_price: 30, total: 60, branch_key: bk }]);
  const dump = () => H.call('/__dump', undefined, 'GET');
  const D0 = await dump(), stock0 = Number(D0.products.find(x => x.id === P.id)[bk]);
  await pg.evaluate(k => { localStorage.removeItem('x'); return GMTOfflineOps.warm(k); }, bk); await pg.waitForTimeout(1500);
  const cached = await pg.evaluate(async ([k, i]) => ({ h: (await GMTOfflineOps.history(k)).length, it: (await GMTOfflineOps.items(k, i)).length }), [bk, INV.id]);
  ok(cached.h >= 1 && cached.it === 1, 'آخر الفواتير وبنودها محفوظة عالجهاز: ' + JSON.stringify(cached));

  let down = true; await o.ctx.route(/\/(rest|functions|storage)\/v1\//, r => down ? r.abort('internetdisconnected') : r.fallback()); await o.ctx.setOffline(true);
  const q = () => pg.evaluate(async () => (await GMTOfflineOps.list()).map(x => x.type + (x.err ? ':' + x.err : '')));

  await pg.evaluate(() => openExpenseRequest()); await pg.waitForSelector('#ex-title'); await pg.fill('#ex-title', 'أجرة نقل'); await pg.fill('#ex-amount', '25000'); await pg.click('#ex-save'); await pg.waitForTimeout(800);
  ok((await q()).join() === 'expense', 'المصروف بلا نت ⇒ انحفظ عالجهاز: ' + await q());
  await pg.evaluate(() => { const x = document.getElementById('gmt-exp-req'); if (x && x._gmtClose) x._gmtClose(); else if (x) x.remove(); });
  await pg.evaluate(() => openSendRemit()); await pg.waitForSelector('#sr-amount'); await pg.fill('#sr-amount', '40');
  await pg.evaluate(() => document.getElementById('gmt-send-remit')._setFile(new File([new Uint8Array([255, 216, 255, 217])], 'r.jpg', { type: 'image/jpeg' })));
  await pg.click('#sr-save'); await pg.waitForTimeout(900);
  ok((await q()).join() === 'expense,remit', 'التحويل بلا نت (مع صورته) ⇒ انحفظ: ' + await q() + ' ' + await pg.evaluate(() => (document.getElementById('sr-err') || {}).textContent || ''));
  await pg.evaluate(() => { const x = document.getElementById('gmt-send-remit'); if (x && x._gmtClose) x._gmtClose(); else if (x) x.remove(); });

  await pg.evaluate(() => openInvoiceHistory()); await pg.waitForTimeout(2500);
  await pg.evaluate(id => startRefundFromHistory(id), INV.id); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => (document.querySelector('.view.active') || {}).id === 'v-refund'), 'المرتجع بلا نت: الفاتورة وبنودها فتحت من الجهاز');
  await pg.evaluate(() => { confirmRefund(); }); await pg.waitForSelector('.gmtask-ov', { timeout: 20000 }); await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(900);
  ok((await q()).join() === 'expense,remit,refund', 'المرتجع انحفظ: ' + await q());
  ok(await pg.evaluate(() => /3 محفوظة/.test((document.getElementById('gmt-offq') || {}).textContent || '')), 'الشارة: «3 محفوظة بلا إنترنت»');

  await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => { const b = document.getElementById('gmt-offq'); return !!b && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0; }), 'الشارة ظاهرة فعلاً على الموبايل (ما بيشيلها مانع الأزرار العائمة)');
  await pg.click('#gmt-offq'); await pg.waitForSelector('#gmt-offq-panel [data-offq-x]');
  ok(await pg.evaluate(() => { const t = document.getElementById('gmt-offq-panel').textContent; return /مصروف/.test(t) && /تحويل للإدارة/.test(t) && /نفّذ المرتجع/.test(t); }), 'الشارة بتفتح قائمة «محفوظة على هالجهاز» (ابعت هلّق · إلغاء)');
  await pg.click('#gmt-offq-panel [data-offq-x]'); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !document.querySelector('#gmt-offq-panel [data-offq-x]')), '«إغلاق» بيسكّرها');
  down = false; await o.ctx.setOffline(false); await pg.waitForTimeout(3500); await pg.evaluate(() => GMTOfflineOps.sync()); await pg.waitForTimeout(1500);
  let D = await dump();
  const ex = () => (D.gmt_expenses || []).filter(x => x.title === 'أجرة نقل'), tr = () => (D.branch_transfers || []).filter(x => x.kind === 'pos_sent' && Number(x.amount) === 40);
  ok(ex().length === 1 && tr().length === 1 && /^po-docs:/.test(tr()[0].receipt_url || ''), `رجع النت ⇒ المصروف (${ex().length}) والتحويل (${tr().length}) انسجّلوا`);
  ok((await q()).join() === 'refund', 'بضلّ المرتجع ناطر كبسة: ' + await q());
  /* ردّ ضاع: نفس العملية مرّة تانية ⇒ ما بتتكرّر */
  await pg.evaluate(async ([e, t]) => { await GMTOfflineOps.add({ type: 'expense', row: { branch_key: e.branch_key, title: e.title, amount: e.amount, currency: e.currency, created_at: e.created_at }, label: 'x' });
    await GMTOfflineOps.add({ type: 'remit', row: { transfer_number: t.transfer_number, branch_key: t.branch_key, type: 'remit', kind: 'pos_sent', status: 'pending', amount: 40, created_at: t.created_at, transfer_date: t.transfer_date }, label: 'y' }); await GMTOfflineOps.sync(); }, [ex()[0], tr()[0]]);
  await pg.waitForTimeout(1500); D = await dump();
  ok(ex().length === 1 && tr().length === 1, `إعادة الإرسال ما كرّرت (مصروف ${ex().length} · تحويل ${tr().length}) — الطابور ${await q()}`);

  const id = await pg.evaluate(async () => (await GMTOfflineOps.list()).find(x => x.type === 'refund').id);
  await pg.evaluate(i => GMTOfflineOps.runRefund(i), id); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => (document.querySelector('.view.active') || {}).id === 'v-refund' && /OFFR-/.test(document.getElementById('refund-reason').value)), '«نفّذ المرتجع» ⇒ شاشة المرتجع معبّاية');
  await pg.evaluate(() => { confirmRefund(); }); await pg.waitForTimeout(6000);
  D = await dump(); const R = D.invoices.filter(x => String(x.original_invoice_id) === String(INV.id)), st = Number(D.products.find(x => x.id === P.id)[bk]);
  ok(R.length === 1 && Number(R[0].total) === -60 && st === stock0 + 2, `المرتجع اتنفّذ مرّة: ${R.length} · ${R[0] && R[0].total} · المخزون ${stock0}→${st}`);
  ok((await q()).length === 0, 'الطابور فضي: ' + await q());
  await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
