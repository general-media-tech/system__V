// (PUR-R14 · المالك B1676 «بدنا نعمل هيك اضافات يدويه انا بضيف شو استلمت … ويتقسم بالفاتوره» + B1680 «وين فيني عدل او ضيف منتجات مع الشحنة او عرف منتجات»)
// متصفّح حقيقي: «➕ استلمت زيادة» (جوّا سطر · مجّاناً · بكلفة إضافية) + تراجع + الحفظ بيحافظ على eur + فاتورة مستلمة ممنوعة
// + «＋ عرّف منتج جديد» من جوّا تفكيك شحناتي بأوروبا + «✏️ وين بعدّل؟»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [CAM, BAT, STR] = await H.call('/rest/v1/products', [
    { name: 'كاميرا 700D اختبار', barcode: 'XR0001', price: 500, cost_price: 0 },
    { name: 'بطارية LP-E8 اختبار', barcode: 'XR0002', price: 30, cost_price: 0 },
    { name: 'حزام كاميرا اختبار', barcode: 'XR0003', price: 10, cost_price: 0 }]);
  const [IV] = await H.call('/rest/v1/import_log', [{ inv_number: 'EU-XR-0001', inv_type: 'germany', supplier: 'تجميع ألمانيا', status: 'transit', total_amount: 530.83, items_count: 2, total_qty: 2, eur_rate: 1.17,
    items_snapshot: [
      { id: CAM.id, name: CAM.name, qty: 1, unit_price: 511.05, orig_unit_price: 511.05, barcode: 'XR0001', sale_price: 500, eur: { rate: 1.17, total: 436.79, from_parcel: 'p-1' } },
      { id: STR.id, name: STR.name, qty: 1, unit_price: 19.78, orig_unit_price: 19.78, barcode: 'XR0003', sale_price: 10 }] }]);
  const [IV2] = await H.call('/rest/v1/import_log', [{ inv_number: 'EU-XR-0002', inv_type: 'germany', supplier: 'تجميع', status: 'arrived', total_amount: 10, items_count: 1, total_qty: 1,
    items_snapshot: [{ id: STR.id, name: STR.name, qty: 1, unit_price: 10, orig_unit_price: 10 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 6000 });
  const tot = () => pg.evaluate(() => Math.round(cart.reduce((a, c) => a + c.qty * c.unitPrice, 0) * 100) / 100);

  await pg.evaluate(id => openEdit(id), IV.id); await sleep(600);
  ok(await pg.isVisible('[data-xr-open]'), 'زرّ «➕ استلمت زيادة» ظاهر جنب منتجات الفاتورة (موبايل 390)');
  const t0 = await tot();

  /* (أ) كانت جوّا سطر الكاميرا ⇐ الكلفة بتنقسم حسب سعر المبيع */
  await pg.click('[data-xr-open]'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelector('[data-xr-modal]').hasAttribute('data-gmt-modal')), 'النافذة بـdata-gmt-modal (زرّ رجوع الهاتف)');
  await pg.fill('[data-xr-q]', 'LP-E8'); await sleep(150);
  await pg.click('[data-xr-pick="0"]'); await sleep(150);
  await pg.selectOption('[data-xr-from]', String(await pg.evaluate(id => cart.findIndex(c => String(c.product.id) === String(id)), CAM.id))); await sleep(150);
  const pv = await pg.textContent('[data-xr-prev]');
  ok(/ما تغيّر/.test(pv) && /5\.66٪|5\.66/.test(pv), 'المعاينة قبل الإضافة: النسبة + «المجموع ما تغيّر» — ' + pv.replace(/\s+/g, ' ').slice(0, 140));
  await pg.click('[data-xr-go]'); await sleep(300);
  const A = await pg.evaluate(id => { const b = cart[0], c = cart.find(x => String(x.product.id) === String(id)); return { bu: b.unitPrice, bn: b.notes, bx: b._raw && b._raw.extra, be: b._raw && b._raw.eur, cu: c.unitPrice, ce: c._raw && c._raw.eur }; }, CAM.id);
  ok(Math.abs((await tot()) - t0) < 0.01, 'مجموع الفاتورة ثابت بعد التقسيم: ' + t0 + ' ⇐ ' + (await tot()));
  ok(A.bx && A.bx.kind === 'inside' && /كانت جوّا/.test(A.bn) && A.bu > 0 && A.cu < 511.05, 'البطارية سطر جديد بكلفة من الكاميرا (' + A.bu + ') والكاميرا نزلت (' + A.cu + ')');
  ok(A.be && A.ce && Math.abs(A.be.total + A.ce.total - 436.79) < 0.01, 'اليورو انقسم كمان ومجموعه ثابت (' + A.be.total + ' + ' + A.ce.total + ')');
  ok(await pg.isVisible('[data-xr-undo]') && /كانت جوّا/.test(await pg.textContent('#cart-tbody')), 'السطر عليه علامة «➕ زيادة» + زرّ «↩️ تراجع» ظاهر');

  /* (ب) مجّاناً ⇐ كلفة صفر وما بتنعدّ «بسعر صفر» */
  await pg.click('[data-xr-open]'); await sleep(150);
  await pg.fill('[data-xr-q]', 'حزام'); await sleep(150); await pg.click('[data-xr-pick="0"]'); await sleep(100);
  await pg.check('[data-xr-kind="free"]'); await sleep(100); await pg.click('[data-xr-go]'); await sleep(300);
  ok(await pg.evaluate(() => cart[0].unitPrice === 0 && purZeroLines([{ qty: 1, unit_price: 0, notes: cart[0].notes }]).length === 0), 'الهديّة بكلفة صفر وما بتطلع تحذير «سعر صفر»');
  ok(Math.abs((await tot()) - t0) < 0.01, 'المجموع ما تغيّر بالهديّة');

  /* (ج) بكلفة إضافية + «دفعتها ولا لأ» */
  await pg.click('[data-xr-open]'); await sleep(150);
  await pg.fill('[data-xr-q]', 'حزام'); await sleep(150); await pg.click('[data-xr-pick="0"]'); await sleep(100);
  await pg.check('[data-xr-kind="paid"]'); await sleep(100);
  ok(await pg.isVisible('#xr-cost') && await pg.isVisible('[data-xr-paid]'), 'خانة الكلفة جنبها «دفعتها ولا لأ» (MONEY_INPUTS)');
  await pg.evaluate(() => { const m = document.getElementById('fx-eur-mode'); if (m) m.value = 'usd'; });
  await pg.fill('#xr-cost', '5'); await pg.fill('[data-xr-qty]', '2'); await sleep(100);
  await pg.click('[data-xr-go]'); await sleep(300);
  const t3 = await tot(), cash = await pg.inputValue('#in-cash-payment');
  ok(Math.abs(t3 - t0 - 10) < 0.01 && Math.abs(Number(cash) - t0) < 0.01, 'الزيادة المدفوعة بتزيد المجموع ١٠$ و«لسّا ما دفعتها» ⇐ المدفوع ضلّ ' + cash + ' (المتبقّي ١٠$)');

  /* (SH-D05d) المحوّل: نفس المخزن عبر المكوّن الموحّد — الزيادة ظاهرة بقائمته */
  const uc0 = await pg.evaluate(() => (window.GMTUndoCore ? GMTUndoCore.list('poextra').undo.map(x => x.label) : null));
  ok(Array.isArray(uc0) && uc0.length >= 1 && /زيادة/.test(uc0[0]), 'poextra: الزيادة بقائمة GMTUndoCore: ' + JSON.stringify(uc0));
  /* ↩️ تراجع */
  await pg.click('[data-xr-undo]'); await sleep(250);
  ok(Math.abs((await tot()) - t0) < 0.01 && (await pg.inputValue('#in-cash-payment')) === '', 'تراجع عن آخر زيادة ⇐ رجع المجموع وخانة المدفوع متل ما كانوا');
  const uc1 = await pg.evaluate(() => GMTUndoCore.list('poextra').undo.length);
  ok(uc1 === uc0.length - 1, 'poextra: بعد التراجع الخطوة طلعت من قائمة المكوّن (' + uc0.length + ' ⇒ ' + uc1 + ')');

  /* 💾 الحفظ العادي ⇐ eur ما بيضيع (كان بيضيع بأيّ تعديل لفاتورة أوروبا) + extra محفوظ */
  await pg.evaluate(async () => { window.GMTAsk && (GMTAsk.confirm = async () => true); try { await saveShipment(); } catch (e) {} }); await sleep(2500);
  const d = await H.call('/__dump', undefined, 'GET'); const row = d.import_log.find(r => r.id === IV.id);
  const snap = (row && (typeof row.items_snapshot === 'string' ? JSON.parse(row.items_snapshot) : row.items_snapshot)) || [];
  const cam = snap.find(x => String(x.id) === String(CAM.id)), bat = snap.find(x => String(x.id) === String(BAT.id));
  ok(snap.length === 4 && Math.abs(+row.total_amount - t0) < 0.01, 'انحفظت: ' + snap.length + ' سطور · المجموع ' + row.total_amount);
  ok(cam && cam.eur && cam.eur.from_parcel === 'p-1' && bat && bat.extra && bat.extra.kind === 'inside' && bat.eur, 'بعد الحفظ: اليورو ورابط القطعة (from_parcel) ضلّوا + علامة الزيادة');

  /* ⛔ فاتورة مستلمة */
  await pg.evaluate(id => openEdit(id), IV2.id); await sleep(400);
  await pg.click('[data-xr-open]'); await sleep(200);
  ok(!(await pg.$('[data-xr-modal]')), 'فاتورة مستلمة ⇐ ما بتنفتح (الزيادة بعد الاستلام بتسوية)');

  /* «＋ عرّف منتج جديد» من «➕ استلمت زيادة» */
  await pg.evaluate(id => openEdit(id), IV.id); await sleep(400);
  await pg.click('[data-xr-open]'); await sleep(150);
  await pg.fill('[data-xr-q]', 'غطاء عدسة جديد'); await sleep(150);
  await pg.click('[data-xr-newprod]'); await sleep(250);
  ok(await pg.isVisible('#npModal') && (await pg.inputValue('#np-name')) === 'غطاء عدسة جديد', '«＋ عرّف منتج جديد» بيفتح نافذة المنتج بالاسم');
  await pg.fill('#np-price', '8'); await pg.evaluate(() => saveNewProd()); await sleep(250);
  ok(await pg.evaluate(() => { const m = document.querySelector('[data-xr-modal]'); return !!m && /غطاء عدسة جديد/.test(m.innerText) && /جديد — بينحفظ مع الفاتورة/.test(m.innerText); }), 'المنتج الجديد رجع للنافذة مختار (مو للسلّة مباشرة)');
  await pg.click('[data-xr-close]'); await sleep(100);

  /* شحناتي بأوروبا: «✏️ وين بعدّل؟» + «＋ عرّف منتج جديد» جوّا التفكيك */
  await pg.evaluate(() => { try { closeModal && closeModal(); } catch (_) {} document.getElementById('addModal') && document.getElementById('addModal').classList.add('hidden'); });
  await H.call('/rest/v1/gmt_eu_parcels', [{ title: 'كاميرا مع بطارية', eur_price: 100, status: 'transit', invoice_id: IV.id, items: [{ product_id: CAM.id, name: CAM.name }] }]);
  await pg.evaluate(() => document.getElementById('btn-eu-parcels').click()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
  ok(await pg.evaluate(() => { const w = document.querySelector('[data-eu-where]'); return !!w && /استلمت زيادة/.test(w.textContent) && /عرّف منتج جديد/.test(w.textContent); }), '«✏️ وين بعدّل أو بضيف منتجات مع الشحنة؟» بأعلى شحناتي بأوروبا');
  await pg.evaluate(() => { const c = document.querySelector('[data-eu-card] [data-eu-more]'); if (c) c.click(); }); await sleep(200);
  await pg.evaluate(() => document.querySelector('[data-eu-split]').click()); await sleep(500);
  await pg.fill('[data-sp-row="0"] [data-sp-q]', 'شاحن جديد'); await sleep(900);
  ok(await pg.isVisible('[data-sp-row="0"] [data-sp-new]'), 'التفكيك: «＋ عرّف «شاحن جديد» منتج جديد» ظاهر');
  await pg.evaluate(() => { let n = 0; GMTAsk.prompt = async () => (n++ ? '25' : 'شاحن جديد LP-E8'); });
  await pg.click('[data-sp-row="0"] [data-sp-new]'); await sleep(900);
  const d2 = await H.call('/__dump', undefined, 'GET'); const np = d2.products.find(p => p.name === 'شاحن جديد LP-E8');
  ok(!!np && +np.price === 25 && !!np.barcode && await pg.evaluate(() => /شاحن جديد LP-E8/.test(document.querySelector('[data-sp-row="0"] [data-sp-q]').value)), 'انعرّف المنتج (سعر ٢٥ · باركود) وانربط بالقطعة');

  const je = errs.filter(e => !/Failed to load resource/.test(e));
  ok(!je.length, 'بلا أخطاء JS: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
