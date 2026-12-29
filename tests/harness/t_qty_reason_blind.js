// (SH-VISION ① + LNS-F55) سبب إلزامي لكلّ تعديل كمّية يدوي · العدّ الأعمى الافتراضي (من ١/١/٢٠٢٧ · الأدمن بيبدّله)
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
const row = async (id) => (await H.call('/rest/v1/products?id=eq.' + id + '&select=haleb,daraa,qty_manual_reason,qty_manual_at', undefined, 'GET'))[0];
const real = e => !/vibrate|favicon|net::ERR|Failed to load resource/i.test(e);
(async () => {
  const { prods } = await H.seed();
  const [A, B, C] = prods;
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 5000, mobile: false, init: H.ADMIN_INIT });
  await pg.waitForFunction(() => !!window.GMTStock && Array.isArray(allProducts) && allProducts.length > 2, null, { timeout: 20000 });
  await pg.evaluate(() => {
    window.__asked = []; window.__why = null;
    GMTAsk.prompt = async (m) => { __asked.push(m); return __why; };
    GMTAsk.confirm = async () => true; GMTAsk.alert = async () => {};
    if (window.GMTAuth) GMTAuth.ask = async () => true;
    invQtyUnlockSet('جرد — فكّ القفل');
  });
  const inline = (id, val) => pg.evaluate(async ({ id, val }) => {
    const p = allProducts.find(x => String(x.id) === String(id)); const el = document.createElement('span'); document.body.appendChild(el);
    __asked.length = 0; await startInlineEdit(el, id, 'haleb', Number(p.haleb) || 0);
    const inp = document.querySelector('input.inline-edit-input'); inp.value = String(val); inp.blur();
    await new Promise(r => setTimeout(r, 900)); return { asked: __asked.length, mem: p.haleb };
  }, { id, val });

  /* ① الجدول */
  const a0 = await row(A.id);
  let r = await inline(A.id, a0.haleb + 3);
  let x = await row(A.id);
  ok(r.asked === 1 && x.haleb === a0.haleb && r.mem === a0.haleb && !x.qty_manual_reason, '① الجدول: إلغاء السبب ⇐ ولا كتابة (' + x.haleb + ')');
  await pg.evaluate(() => { __why = 'إعادة عدّ فعلي'; });
  r = await inline(A.id, a0.haleb + 3); x = await row(A.id);
  ok(x.haleb === a0.haleb + 3 && x.qty_manual_reason === 'إعادة عدّ فعلي' && !!x.qty_manual_at, '① الجدول: مع سبب ⇐ الكمّية والسبب محفوظين ' + JSON.stringify(x));
  r = await inline(A.id, a0.haleb + 3);
  ok(r.asked === 0, '① الجدول: بلا تغيير ⇐ ما بيسأل');

  /* ② التعديل الجماعي */
  const bulk = (why) => pg.evaluate(async ({ id, why }) => {
    bulkGetSelectedProducts = () => allProducts.filter(p => String(p.id) === String(id));
    bulkOpenModal('inventory');
    document.getElementById('binv-branch').value = 'haleb'; document.getElementById('binv-mode-val').value = 'add';
    document.getElementById('binv-qty').value = '2'; document.getElementById('binv-why').value = why;
    await bulkDoInventory();
  }, { id: B.id, why });
  const b0 = await row(B.id);
  await bulk(''); x = await row(B.id);
  ok(x.haleb === b0.haleb && !x.qty_manual_reason, '② الجماعي: بلا سبب ⇐ ما تغيّر شي');
  await bulk('قطعة ضايعة انلقت'); x = await row(B.id);
  const inv = (await H.call('/rest/v1/branch_stock_transfers?select=note&order=id.asc', undefined, 'GET')).slice(-1)[0] || {};
  ok(x.haleb === b0.haleb + 2 && x.qty_manual_reason === 'قطعة ضايعة انلقت' && /قطعة ضايعة انلقت/.test(inv.note || ''), '② الجماعي: السبب على المنتج وعلى الفاتورة ' + JSON.stringify(x));

  /* ③ «تعديل الكميات» لمنتج واحد */
  const one = (why) => pg.evaluate(async ({ id, why }) => {
    const errs = [];
    GMTAsk.form = async (m, o) => { const v = Object.assign({}, ...o.fields.map(f => ({ [f.k]: f.value }))); v.haleb = String(Number(v.haleb) + 1); v.__why = why; const s = o.submit(v); if (s.error) { errs.push(s.error); return null; } return s; };
    await invQtyAdjust(id); return errs;
  }, { id: C.id, why });
  const c0 = await row(C.id);
  let e = await one('  '); x = await row(C.id);
  ok(e.length === 1 && x.haleb === c0.haleb, '③ تعديل الكميات: سبب فاضي ⇐ مرفوض');
  await one('تسوية بعد الجرد'); x = await row(C.id);
  ok(x.haleb === c0.haleb + 1 && x.qty_manual_reason === 'تسوية بعد الجرد', '③ تعديل الكميات: السبب محفوظ على المنتج ' + JSON.stringify(x));

  /* ④ نافذة المنتج (البديلة) */
  const modal = (val, why) => pg.evaluate(async ({ id, val, why }) => {
    __why = why; __asked.length = 0; await openProductModal(id); await new Promise(r => setTimeout(r, 400));
    const el = document.getElementById('bf-haleb'); if (val != null) el.value = String(val);
    await saveProduct(); await new Promise(r => setTimeout(r, 700)); try { closeModal('product-modal'); } catch (_) {}
    return __asked.length;
  }, { id: C.id, val, why });
  const c1 = await row(C.id);
  let n = await modal(c1.haleb + 5, ''); x = await row(C.id);
  ok(n === 1 && x.haleb === c1.haleb, '④ النافذة: تغيّرت الكمّية بلا سبب ⇐ ما انحفظ');
  n = await modal(c1.haleb + 5, 'تصحيح خطأ إدخال'); x = await row(C.id);
  ok(n === 1 && x.haleb === c1.haleb + 5 && x.qty_manual_reason === 'تصحيح خطأ إدخال', '④ النافذة: مع سبب ⇐ محفوظ ' + JSON.stringify(x));
  n = await modal(null, ''); x = await row(C.id);
  ok(n === 0 && x.haleb === c1.haleb + 5 && x.qty_manual_reason === 'تصحيح خطأ إدخال', '④ النافذة: بلا تغيير كمّية ⇐ ما بيسأل ولا بيبدّل السبب');

  /* ⑤ الاستيراد بكمّيات */
  const count = async () => (await H.call('/rest/v1/products?barcode=like.WHY*&select=barcode,haleb,qty_manual_reason&order=barcode', undefined, 'GET'));
  const imp = (why) => pg.evaluate(async (why) => { __why = why; pendingImportData = [{ name: 'وارد بكمّية', barcode: 'WHY1', haleb: 4 }, { name: 'وارد بلا كمّية', barcode: 'WHY2' }]; await importJsonData(); }, why);
  await imp(''); let L = await count();
  ok(L.length === 0, '⑤ الاستيراد: بلا سبب ⇐ ولا منتج');
  await imp('رصيد افتتاحي'); L = await count();
  ok(L.length === 2 && L[0].haleb === 4 && L[0].qty_manual_reason === 'رصيد افتتاحي' && !L[1].qty_manual_reason, '⑤ الاستيراد: السبب على اللي إلو كمّية ' + JSON.stringify(L));
  ok(!errs.filter(real).length, 'بلا أخطاء JS (الجرد) ' + errs.filter(real).slice(0, 2).join(' | '));
  await browser.close();

  /* ⑥ العدّ الأعمى الافتراضي */
  const h = await H.open('home.html', { wait: 2500, init: H.ADMIN_INIT });
  const at = (iso) => h.pg.evaluate(async (iso) => {
    if (!window.GMTBlind) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'gmt-blind.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    window.GMTClock = { now: () => new Date(iso) };
    return GMTBlind.isDefault();
  }, iso);
  ok((await at('2026-12-31T10:00:00')) === false, '⑥ تلقائي: قبل ١/١/٢٠٢٧ مو افتراضي');
  ok((await at('2027-01-02T10:00:00')) === true, '⑥ تلقائي: من ١/١/٢٠٢٧ افتراضي');
  ok(await h.pg.evaluate(() => GMTBlind.setMode('off')) === true && (await at('2027-03-01T10:00:00')) === false, '⑥ الأدمن طفاه ⇐ مطفي حتى بعد ٢٠٢٧');
  ok(await h.pg.evaluate(() => GMTBlind.setMode('on')) === true && (await at('2026-12-01T10:00:00')) === true, '⑥ الأدمن شغّله ⇐ شغّال من هلّق');
  const set = await H.call('/rest/v1/gmt_settings?key=eq.stocktake_blind&select=value', undefined, 'GET');
  ok(set.length === 1 && set[0].value === 'on', '⑥ الإعداد محفوظ سطر واحد بـgmt_settings ' + JSON.stringify(set));
  ok(!h.errs.filter(real).length, 'بلا أخطاء JS (الإعداد)');
  await h.browser.close();
  const s = await H.open('home.html', { wait: 2500, init: H.STAFF_INIT });
  ok(await s.pg.evaluate(async () => { await new Promise(ok => { const t = document.createElement('script'); t.src = 'gmt-blind.js'; t.onload = ok; document.head.appendChild(t); }); return window.GMTRole && GMTRole.isAdmin() ? 'admin' : GMTBlind.setMode('off'); }) === false, '⑥ الموظّف ما بيقدر يبدّل الإعداد');
  await s.browser.close();
  console.log('\nRESULT ' + (fails ? 'FAIL' : 'ALL PASS') + ' (' + pass + ' ✔ · ' + fails + ' ✘)');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
