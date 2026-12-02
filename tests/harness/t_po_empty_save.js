// (PUR-F09) لا فاتورة شراء فاضية: الشراء الفوري · فاتورة الاستيراد · تعديل فاتورة محفوظة (حذف كلّ السطور)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'منتج فاضي اختبار 1', barcode: 'EM0001', price: 40, cost_price: 0 },
    { name: 'منتج فاضي اختبار 2', barcode: 'EM0002', price: 30, cost_price: 0 }]);
  const [IV] = await H.call('/rest/v1/import_log', [{ inv_number: 'IMP-2026-0198', inv_type: 'china', supplier: 'مورّد', status: 'transit', total_amount: 50, items_count: 2, total_qty: 4,
    items_snapshot: [
      { id: A.id, name: A.name, qty: 2, unit_price: 10, orig_unit_price: 10, barcode: 'EM0001' },
      { id: B.id, name: B.name, qty: 2, unit_price: 15, orig_unit_price: 15, barcode: 'EM0002' }] }]);
  const count = async () => (await H.call('/__dump', undefined, 'GET')).import_log.length;
  const n0 = await count();
  const { browser, pg } = await H.open('purchase.html', { w: 1366, h: 900, mobile: false, wait: 6000 });
  const toastTxt = () => pg.evaluate(() => [...document.querySelectorAll('body *')].map(e => e.children.length ? '' : e.textContent).join('|'));

  /* (1) الشراء الفوري بلا بنود */
  await pg.evaluate(async () => { openInstantModal(); await new Promise(r => setTimeout(r, 300)); insCart = []; document.getElementById('ins-branch').value = 'haleb'; await saveInstantPurchase(); });
  await pg.waitForTimeout(500);
  ok((await toastTxt()).includes('ما في ولا بند بالفاتورة'), '(١) الشراء الفوري الفاضي ⇒ رسالة المنع ظاهرة');
  ok(await count() === n0, '(١) لا صفّ import_log جديد');

  /* (2) فاتورة الاستيراد بسلّة فاضية */
  await pg.evaluate(async () => { cart.length = 0; await saveShipment(); });
  await pg.waitForTimeout(500);
  ok(await count() === n0, '(٢) فاتورة الاستيراد بسلّة فاضية ⇒ لا حفظ');

  /* (3) تعديل فاتورة محفوظة وحذف كلّ السطور */
  await pg.evaluate(id => { openInvFromList(id); }, IV.id); await pg.waitForTimeout(700);
  await pg.evaluate(() => toggleInvEdit()); await pg.waitForTimeout(300);
  await pg.evaluate(async () => { window.GMTAsk.confirm = async () => true; await deleteInvItem(1); await deleteInvItem(0); }); await pg.waitForTimeout(800);
  const left = await pg.evaluate(() => d_items_ref.length);
  ok(left === 0, '(٣) حُذفت كلّ السطور بالشاشة');
  await pg.evaluate(async () => { try { await saveInvEdits(); } catch (e) {} });
  await pg.waitForTimeout(1200);
  await pg.evaluate(async () => { try { await saveInvCloud(); } catch (e) {} });
  await pg.waitForTimeout(1200);
  const d = await H.call('/__dump', undefined, 'GET'); const row = d.import_log.find(r => r.id === IV.id);
  const snap = row && (typeof row.items_snapshot === 'string' ? JSON.parse(row.items_snapshot) : row.items_snapshot) || [];
  ok(snap.length === 2 && +row.total_amount === 50, '(٣) الفاتورة المخزّنة لم تتغيّر: ' + snap.length + ' بنود · ' + row.total_amount);
  ok((await toastTxt()).includes('ما في ولا بند بالفاتورة'), '(٣) رسالة المنع ظاهرة');
  ok(await count() === n0 + 0, '(٣) لا صفوف جديدة');

  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
