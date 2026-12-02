// (المالك seq A1195 «ممكن اشتري وما استلم لبين ما ادفع» · A1199 «لحين نخلص الجرد المصدر الوحيد للدخول التسويات — الفورية بتدخل مع التسوية الجارية»)
//  الشراء الفوري: «📦 الاستلام» = ✅ هلّق · 📋 ضمّها للتسوية الجارية · 🕓 لسّا ما استلمت (+ «📦 استلمت» بعدين)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كروما استلام', barcode: 'KR-R1', price: 80, wholesale_price: 65, net_cost: 24, cost_price: 18, haleb: 0 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { window.GMTAsk.form = async () => ({ fee: '', st: 'paid' }); });   /* (ORD-F25) سؤال «أجرة الشحن» ⇐ فاضي = ما في */
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; window.__ch = []; GMTAsk.choose = async (m, o) => { window.__ch.push(m); return (o.choices && o.choices[0] && o.choices[0].k) || null; }; });
  const haleb = async () => Number(((await dump()).products || []).find(p => String(p.id) === String(A.id)).haleb);
  const save = async (mode, sup) => {
    await pg.evaluate(async ([a, mode, sup]) => {
      openInstantModal(); await new Promise(r => setTimeout(r, 400)); insCart = []; insAddToCart(a); insCart[0].qty = 10; insCart[0].unitPrice = 18;
      document.getElementById('ins-branch').value = 'haleb'; document.getElementById('ins-supplier').value = sup;
      if (mode) { const sel = document.getElementById('ins-receive'); sel.value = mode; sel.dispatchEvent(new Event('change')); }
      if (mode === 'pending') { window.__shipVis = document.getElementById('ins-ship-wrap').style.display !== 'none'; document.getElementById('ins-ship-co').value = 'المفتي'; document.getElementById('ins-ship-tn').value = '٢٥٩٢١٤'; }
      return saveInstantPurchase();
    }, [A.id, mode, sup]);
    await sleep(3500);
  };
  // ① بلا تسوية جارية ⇐ الافتراضي «هلّق» و«التسوية» معطّل
  const d0 = await pg.evaluate(async () => { openInstantModal(); document.getElementById('ins-branch').value = 'haleb'; await refreshReceiveDefault(); const s = document.getElementById('ins-receive'); return { v: s.value, dis: s.querySelector('option[value="settle"]').disabled }; });
  ok(d0.v === 'now' && d0.dis, '① ما في تسوية جارية ⇐ الافتراضي «✅ استلمتها هلّق» و«📋 التسوية» معطّل');
  await pg.evaluate(() => { const m = document.getElementById('instantModal'); m && m.classList.remove('open'); });
  // ② «🕓 لسّا ما استلمت» ⇐ المخزون ما تغيّر · الحالة pending_receipt · بعدين «📦 استلمت» ⇐ +10 مرّة وحدة
  await save('pending', 'مورّد عند المورّد');
  let D = await dump(); const I2 = (D.import_log || []).find(x => x.supplier === 'مورّد عند المورّد');
  ok(await pg.evaluate(() => window.__shipVis) && I2 && I2.shipping_company === 'المفتي' && I2.tracking_number === '259214', '② (ORD-F16 · B1265) «لسّا ما استلمت» ⇐ خانتا شركة الشحن ورقم الإيصال بيطلعوا وبينحفظوا (والأرقام العربية بتتحوّل): ' + (I2 && I2.shipping_company + ' ' + I2.tracking_number));
  ok(I2 && I2.status === 'transit' && await haleb() === 0, '② «لسّا ما استلمت» ⇐ الفاتورة «عند المورّد» (transit) والمخزون ما زاد: ' + (I2 && I2.status));
  await pg.evaluate(() => { try { switchTab('instant'); } catch (_) {} try { render(); } catch (_) {} }); await sleep(600);
  ok(await pg.evaluate(id => !!document.querySelector('[data-pending-receipt="' + id + '"]') && !!document.querySelector('[data-receive-btn="' + id + '"]'), I2.id), '② البطاقة: «🕓 عند المورّد» + زرّ «📦 استلمت»');
  await pg.evaluate(id => receivePendingInstant(id), I2.id); await sleep(1500);
  await pg.evaluate(id => receivePendingInstant(id), I2.id); await sleep(1000);
  D = await dump(); const I2b = (D.import_log || []).find(x => x.id === I2.id);
  ok(I2b.status === 'arrived' && await haleb() === 10, '② «📦 استلمت» ⇐ +10 بحلب وصارت واصلة — والضغطة التانية ما زادت شي: ' + (await haleb()));
  // ③ في تسوية جارية ⇐ الافتراضي «ضمّها للتسوية» ⇐ السطور بالتسوية والمخزون ما تغيّر
  const [T] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-T22', from_branch: 'rebuild', from_branch_name: 'تسوية', to_branch: 'haleb', to_branch_name: 'حلب', status: 'pending', title: 'تسوية تجربة' }]);
  const d3 = await pg.evaluate(async () => { openInstantModal(); document.getElementById('ins-branch').value = 'haleb'; await refreshReceiveDefault(); return document.getElementById('ins-receive').value; });
  ok(d3 === 'settle', '③ في تسوية جارية ⇐ الافتراضي «📋 ضمّها للتسوية الجارية»');
  await pg.evaluate(() => { const m = document.getElementById('instantModal'); m && m.classList.remove('open'); });
  const h0 = await haleb();
  await save('settle', 'مورّد للتسوية');
  D = await dump(); const I3 = (D.import_log || []).find(x => x.supplier === 'مورّد للتسوية');
  const lines = (D.stock_transfer_items || []).filter(l => String(l.transfer_id) === String(T.id));
  ok(I3 && I3.status === 'arrived' && /TRF-T22/.test(I3.shipping_notes || '') && await haleb() === h0, '③ الفاتورة سجلّ شراء (ملاحظة «دخلت عبر TRF-T22») والمخزون ما تغيّر');
  ok(lines.length === 1 && Number(lines[0].qty) === 10 && String(lines[0].product_id) === String(A.id) && Number(lines[0].unit_cost) === 18, '③ السطر انضاف للتسوية TRF-T22 (10 بكلفة 18) — باركوداته منها');
  // ④ (seq A1211) «التسوية» مؤقّت: لمّا ينطفى وضع الجرد بيختفي الخيار · وفوري «لسّا ما استلمت» بينحطّ بشحنة قادمة
  await pg.evaluate(async () => { GMTRole.isAdmin = () => true; await countModeOff(); });
  const d4 = await pg.evaluate(async () => { openInstantModal(); document.getElementById('ins-branch').value = 'haleb'; await refreshReceiveDefault(); const s = document.getElementById('ins-receive'); const o = s.querySelector('option[value="settle"]'); return { v: s.value, hidden: o.hidden }; });
  ok(d4.v === 'now' && d4.hidden, '④ «خلص الجرد» ⇐ خيار «التسوية» المؤقّت اختفى والافتراضي «هلّق»');
  await pg.evaluate(() => { const m = document.getElementById('instantModal'); m && m.classList.remove('open'); });
  const [I5] = await H.call('/rest/v1/import_log', [{ id: 9501, inv_number: 'PO-T-9501', inv_type: 'instant', status: 'transit', supplier: 'مورّد شحنة', dest_branch: 'haleb', total_amount: 50, cash_payment: 0, items_snapshot: [{ id: A.id, name: A.name, qty: 2, unit_price: 25 }] }]);
  const un = await pg.evaluate(() => { ships.push({ id: 9501, inv_number: 'PO-T-9501', inv_type: 'instant', status: 'transit' }, { id: 9502, inv_number: 'PO-T-9502', inv_type: 'instant', status: 'arrived' }); return GMTPoShip.unshipped(ships, []).map(x => x.inv_number); });
  ok(!un.includes('PO-T-9501') && !un.includes('PO-T-9502'), '④ (seq B1283 بدل A1211) الفوري = شراء محلّي ⇐ ما بيطلع بفواتير الاستيراد «بلا شحنة» (شحنته بـ«📥 لازم نستلمها» بالأوردرات)');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
