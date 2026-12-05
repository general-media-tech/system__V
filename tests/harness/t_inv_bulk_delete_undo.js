// (INV-F12 · seq A1160) الحذف الجماعي بلا «اكتب حذف» ⇐ حذف ⇐ زرّ «↺ تراجع» بيرجّعهم كما كانوا
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
(async () => {
  const { prods } = await H.seed();
  const ids = prods.slice(0, 2).map(p => p.id);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 5000, mobile: false });
  const r = await pg.evaluate(async (ids) => {
    if (typeof bulkInit === 'function') await bulkInit();
    bulkSelectedIds = new Set(ids.map(String)); ids.forEach(i => bulkSelectedIds.add(i));
    const html = bulkBuildDeleteModal(bulkGetSelectedProducts());
    GMTAsk.confirm = async () => true;
    await bulkDoDelete();
    await new Promise(r => setTimeout(r, 300));
    const bar = document.getElementById('bulk-undo-bar');
    return { html, bar: bar && bar.textContent, undoRows: (_bulkUndoRows || []).length };
  }, ids);
  ok(!/اكتب "حذف"/.test(r.html) && !/disabled/.test((r.html.match(/<button id="bulk-del-btn"[^>]*>/) || [''])[0]), 'النافذة: زرّ الحذف شغّال بلا كتابة');
  const left = await H.call('/rest/v1/products?select=id&id=in.(' + ids.join(',') + ')', undefined, 'GET');
  ok(Array.isArray(left) && left.length === 0, 'انحذفوا من القاعدة');
  ok(/انحذف 2 منتج/.test(r.bar || '') && r.undoRows === 2, 'بيطلع شريط «↺ تراجع» بنسختهم الكاملة: ' + r.bar);
  await pg.evaluate(async () => { await bulkUndoDelete(); await new Promise(r => setTimeout(r, 300)); });
  const back = await H.call('/rest/v1/products?select=id,name&id=in.(' + ids.join(',') + ')', undefined, 'GET');
  ok(Array.isArray(back) && back.length === 2, 'التراجع رجّعهم: ' + JSON.stringify(back).slice(0, 120));
  const gone = await pg.evaluate(() => !document.getElementById('bulk-undo-bar'));
  ok(gone, 'الشريط اختفى بعد التراجع');
  ok(!errs.filter(e => !/favicon|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
