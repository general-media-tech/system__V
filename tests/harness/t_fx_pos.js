// (ACC-D14 · seq 2066 + 2072–2074) نقطة البيع بالليرة: سعر كلّ قطعة مجبور حسب وحدة المنتج (10/50/100) · الإجمالي = مجموع الأسطر (بلا تدوير للإجمالي)
// · المبلغ بالليرة بينحفظ بالفاتورة · الكاشير حرّ بالسعر بس بيبان تنبيه إذا اختلف عن سعر الإدارة · سعر بالليرة القديمة مرفوض · المرتجع بسعر فاتورته
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00+00:00' });
  await H.call('/rest/v1/gmt_settings', { key: 'fx_cfg', value: JSON.stringify({ default_unit: 50, times: ['12:00', '19:30'], off_days: [5], holidays: [] }) });
  const [P1, P2] = await H.call('/rest/v1/products', [{ name: 'كابل ليرة', barcode: 'FXP1', price: 4.99, cost_price: 2, daraa: 20 }, { name: 'فلاش ليرة', barcode: 'FXP2', price: 101, cost_price: 70, daraa: 20 }]);
  await H.call('/rest/v1/gmt_product_syp', { product_id: P2.id, unit: 10 });
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT + 'try{localStorage.removeItem("gmt_fx_rate_v1");localStorage.removeItem("gmt_fx_units_v1")}catch(e){};', w: 390, mobile: true, wait: 7000 });
  await pg.waitForFunction(() => window.GMTFx && GMTFx.sypOf(101, '__x', 140) === 14150, null, { timeout: 8000 }).catch(() => {});
  await pg.evaluate(() => GMTFx.units());
  const u = await pg.evaluate(([a, b]) => ({ p1: GMTFx.sypOf(4.99, a, 140), p2: GMTFx.sypOf(101, b, 140), p2_145: GMTFx.sypOf(101, b, 145) }), [P1.id, P2.id]);
  ok(u.p1 === 700 && u.p2 === 14140 && u.p2_145 === 14650, 'جبر القطعة: 4.99$×140=698.6 ⇐ 700 (وحدة 50) · 101$×140=14140 (وحدة 10 خاصّة) · بسعر 145 ⇐ 14650: ' + JSON.stringify(u));
  /* بيعة بالليرة: 2 كابل + 1 فلاش */
  await pg.evaluate(([a, b]) => { newInvoice(); addToCartFromDetail(a); addToCartFromDetail(a); addToCartFromDetail(b); saleType = 'نقدي'; document.getElementById('custName').value = 'زبون الليرة'; document.getElementById('custPhone').value = ''; invoiceCurrency = 'syp'; exchangeRate = 140; }, [P1.id, P2.id]);
  const scr = await pg.evaluate(() => { try { renderPrint(); } catch (e) {} return { tot: posSypTotal(Object.values(cart), Object.values(cart).reduce((s, i) => s + i.price * i.qty, 0)), pT: (document.getElementById('pTotal') || {}).textContent }; });
  ok(scr.tot === 15540 && (!scr.pT || scr.pT.replace(/,/g, '') === '15540'), 'الإجمالي = مجموع الأسطر 700×2 + 14140 = 15,540 (الشاشة والطباعة نفس الرقم): ' + JSON.stringify(scr));
  await pg.evaluate(() => saveAndFinish());
  let inv; for (let i = 0; i < 30; i++) { await pg.waitForTimeout(250); inv = ((await dump()).invoices || []).find(x => x.customer_name === 'زبون الليرة'); if (inv) break; }
  ok(inv && inv.currency === 'SYP' && Number(inv.exchange_rate) === 140 && Number(inv.syp_total) === 15540, 'الفاتورة انحفظت: SYP بسعر 140 والمبلغ بالليرة 15,540: ' + JSON.stringify(inv && { c: inv.currency, r: inv.exchange_rate, s: inv.syp_total, t: inv.total }));
  for (let i = 0; i < 30; i++) { const d = await dump(); if ((d.invoice_items || []).some(it => String(it.invoice_id) === String(inv.id))) break; await pg.waitForTimeout(250); }
  await pg.waitForTimeout(600); await closeDialogs(pg);
  /* الكاشير بيغيّر السعر ⇒ تنبيه · سعر بالليرة القديمة مرفوض */
  const w = await pg.evaluate(() => { openCurrencyModal(); selectCurrency('syp'); const i = document.getElementById('exchange-rate-input'); i.value = '145'; updateRatePreview(); const t1 = document.getElementById('rate-preview-text').textContent; i.value = '140'; updateRatePreview(); const t2 = document.getElementById('rate-preview-text').textContent; i.value = '14700'; confirmCurrencyModal(); const r = exchangeRate; closeCurrencyModal(); return { t1, t2, r }; });
  ok(/⚠️ مختلف عن سعر الإدارة \(140\)/.test(w.t1) && !/⚠️/.test(w.t2) && w.r !== 14700, 'الكاشير حرّ: 145 ⇐ «⚠️ مختلف عن سعر الإدارة» · 140 ⇐ بلا تنبيه · 14700 (قديمة) ⇐ مرفوض: ' + JSON.stringify(w));
  /* المرتجع بسعر فاتورته حتى لو سعر الإدارة صار 150 */
  await H.call('/rest/v1/gmt_fx_rates', { id: 2, pair: 'USD/SYP', source: 'manual', raw: 150, proposed: 150, approved: 150, status: 'approved', decided_by: 'عمرو', decided_at: '2026-12-21T00:00:00+00:00' });
  await pg.evaluate(async () => { await GMTFx.load(); invoiceCurrency = 'usd'; openInvoiceHistory(); await new Promise(r => setTimeout(r, 1500)); });
  await pg.evaluate(id => startRefundFromHistory(id), inv.id); await pg.waitForTimeout(1500);
  const rv = await pg.evaluate(() => ({ s: (document.getElementById('refund-syp-total') || {}).textContent || '', o: (document.getElementById('refund-orig-info') || {}).textContent || '', half: refundSypOf(Number(refundInvoice.total) / 2) }));
  ok(/15,540 ل\.س/.test(rv.s) && /140/.test(rv.s) && /15,540/.test(rv.o) && rv.half === 7770, 'المرتجع: «ترجّع للزبون 15,540 ل.س بسعر فاتورته 140» (مو بسعر اليوم 150) · نصّ المبلغ ⇐ 7,770: ' + JSON.stringify(rv).slice(0, 220));
  await pg.evaluate(() => confirmRefund().catch(() => {})); await pg.waitForTimeout(2500); await closeDialogs(pg);
  const rf = ((await dump()).invoices || []).filter(i => String(i.original_invoice_id) === String(inv.id));
  ok(rf.length === 1 && rf[0].currency === 'SYP' && Number(rf[0].exchange_rate) === 140 && Number(rf[0].syp_total) === -15540, 'فاتورة المرتجع: SYP بسعر 140 و−15,540 ل.س: ' + JSON.stringify(rf.map(x => ({ c: x.currency, r: x.exchange_rate, s: x.syp_total, t: x.total }))));
  const ri = ((await dump()).invoice_items || []).filter(it => String(it.invoice_id) === String(rf[0] && rf[0].id)).map(it => Number(it.cost_price)).sort((x, y) => x - y);
  ok(ri.join() === '2,70', 'بنود المرتجع بكلفة يوم البيعة الأصلية (2 و70): ' + ri.join());
  await browser.close();
  /* الربح بكلفة يوم البيع (seq 2075): البند المحفوظ بكلفته يتقدّم على كلفة المنتج الحاليّة */
  const ac = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  const pc = await ac.pg.evaluate(() => { _costById = { P: 70, Q: 30 }; _costByName = {}; _itemsByInv = { X: [{ product_id: 'P', qty: 2, cost_price: 60 }, { product_id: 'Q', qty: 1, cost_price: 0 }] }; return invCost('X'); });
  ok(pc.cost === 150 && pc.known, 'الكلفة: بند محفوظ بـ60 (الحاليّة 70) ⇐ 60×2 + بند قديم بلا كلفة ⇐ الحاليّة 30 = 150: ' + JSON.stringify(pc));
  await ac.browser.close();
  /* مراجعة البيع عند الإدارة: علامة «الكاشير باع بسعر مختلف» */
  const [IV] = await H.call('/rest/v1/invoices', [{ inv_number: 'FXR-1', branch_key: 'daraa', branch_name: 'درعا', total: 10, currency: 'SYP', exchange_rate: 145, central_rate: 140, syp_total: 1450, cashier_name: 'سامر', created_at: '2026-12-20T10:00:00+00:00' }]);
  const ad = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await ad.pg.evaluate(id => { try { openSaleReview(id); } catch (e) {} }, IV.id);
  await ad.pg.waitForFunction(() => document.querySelector('[data-fx-flag]'), null, { timeout: 8000 }).catch(() => {});
  const fl = await ad.pg.evaluate(() => (document.querySelector('[data-fx-flag]') || {}).textContent || '');
  ok(/145/.test(fl) && /140/.test(fl) && /3\.6%/.test(fl), 'الإدارة: «⚠️ الكاشير باع بسعر 145 بدل سعر الإدارة 140 (+3.6%)»: ' + fl);
  await ad.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
