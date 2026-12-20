// (SH-D05b) مصفوفة التراجع الموحّد: صفّ «orders» عبر محوّل GMTUndoCore.attach — القائمة · التراجع · الإعادة · اختصار Ctrl+Z/Y · العملية الخطرة.
// المخزن (localStorage) والتأكيد والتحذيرات بقيت بـorders.html (t_orders_undo بدون تعديل) — هون نثبّت إنو المكوّن الموحّد بيشوفها ويشغّلها.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dbOrder = async id => { const r = await fetch(H.M + '/rest/v1/gmt_orders?id=eq.' + id + '&select=*'); return (await r.json())[0]; };
(async () => {
  await H.seed();
  const [o0] = await H.call('/rest/v1/gmt_orders', [{ name: 'زبون المصفوفة', phone: '0933111888', address: 'حلب', product: 'عدسة', qty: 1, price: 50, status: 'pending', serial_code: 'UM-1' }]);
  const id = o0.id;
  const o = await H.open('orders.html', { w: 1366, h: 800, wait: 5000, init: H.ADMIN_INIT + ";try{localStorage.removeItem('gmt_ord_undo_v1');localStorage.removeItem('gmt_ord_redo_v1')}catch(e){}" });
  const pg = o.pg;
  ok(await pg.evaluate(() => !!(window.GMTUndoCore && GMTUndoCore.attach && GMTUndoCore.list('orders'))), 'المكوّن الموحّد محمّل ومحوّل orders مربوط');
  ok(await pg.evaluate(() => typeof GMTUndo.undo === 'function' && typeof GMTUndo.redo === 'function' && typeof GMTUndo.panel === 'function'), 'الاسم العامّ GMTUndo (undo/redo/panel) باقٍ لأزرار الصفحة');
  let L = await pg.evaluate(() => GMTUndoCore.list('orders'));
  ok(L.undo.length === 0 && L.redo.length === 0, 'قبل أي تعديل: القائمة فاضية');
  let r = await pg.evaluate(() => GMTUndoCore.undo('orders'));
  ok(r.ok === false && /لا تعديل/.test(r.msg), 'تراجع بلا خطوة ⇒ ok:false (لا تراجع وهمي)');
  await pg.evaluate(async id => { const x = orders.find(z => String(z.id) === String(id)); await sbUpdate(id, { address: 'دمشق المزة' }); Object.assign(x, { address: 'دمشق المزة' }); }, id);
  L = await pg.evaluate(() => GMTUndoCore.list('orders'));
  ok(L.undo.length === 1 && /UM-1/.test(L.undo[0].label) && L.undo[0].risky === false, 'تعديل العنوان ظهر بقائمة المكوّن (غير خطِر): ' + (L.undo[0] || {}).label);
  r = await pg.evaluate(() => GMTUndoCore.undo('orders'));
  ok(r.ok === true && (await dbOrder(id)).address === 'حلب', 'GMTUndoCore.undo(orders) كتب القيمة القديمة بالقاعدة فعلاً');
  L = await pg.evaluate(() => GMTUndoCore.list('orders'));
  ok(L.undo.length === 0 && L.redo.length === 1, 'الخطوة انتقلت لقائمة الإعادة');
  r = await pg.evaluate(() => GMTUndoCore.redo('orders'));
  ok(r.ok === true && (await dbOrder(id)).address === 'دمشق المزة', 'GMTUndoCore.redo(orders) أعاد الكتابة');
  // اختصار Ctrl+Z / Ctrl+Y (معالج الأوردرات — بيحترم حقول الإدخال ونوافذ التأكيد)
  await pg.mouse.click(5, 400); await pg.keyboard.press('Control+z'); await sleep(900);
  ok((await dbOrder(id)).address === 'حلب', 'Ctrl+Z تراجع');
  await pg.keyboard.press('Control+y'); await sleep(900);
  ok((await dbOrder(id)).address === 'دمشق المزة', 'Ctrl+Y أعاد');
  // عملية خطرة: الحالة ⇒ risky + تأكيد
  await pg.evaluate(async id => { const x = orders.find(z => String(z.id) === String(id)); await sbUpdate(id, { status: 'shipped' }); Object.assign(x, { status: 'shipped' }); }, id);
  await sleep(2200);
  L = await pg.evaluate(() => GMTUndoCore.list('orders'));
  ok(L.undo[0].risky === true, 'تعديل الحالة معلَّم risky بقائمة المكوّن');
  const p = pg.evaluate(() => GMTUndoCore.undo('orders')); await sleep(600);
  const ask = await pg.evaluate(() => (document.querySelector('.gmtask-ov') || {}).innerText || '');
  ok(/الحالة/.test(ask), 'العملية الخطرة عبر المكوّن بتطلب تأكيد الأوردرات (مو تأكيد مكرّر)');
  await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov button')].find(b => b.textContent.trim() === 'تراجع').click());
  r = await p; ok(r.ok === true && (await dbOrder(id)).status === 'pending', 'بعد التأكيد رجعت الحالة');
  const real = o.errs.filter(e => !/status of (4\d\d|503)|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' | '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
