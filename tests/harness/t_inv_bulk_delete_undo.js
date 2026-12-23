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
  /* (INV-F43) منتج بيفشل رجوعه ⇐ بيضلّ بالسلّة وبينذكر اسمه، والتاني بيتعلّم «رجع» */
  const f = await pg.evaluate(async (ids) => {
    const rows = allProducts.filter(p => ids.map(String).includes(String(p.id))).map(p => ({ id: p.id, name: p.name }));
    const real = window.fetch, patched = [], toasts = [], rt = window.showToast; let n = 0;
    window.showToast = (m, k) => { toasts.push([m, k]); return rt(m, k); };
    window.fetch = async (u, o) => { const m = (o && o.method) || 'GET', s = String(u);
      if (m === 'POST' && /\/products$/.test(s)) return (++n === 1) ? new Response(JSON.stringify({ message: 'رفض تجريبي' }), { status: 400 }) : new Response('', { status: 201 });
      if (m === 'PATCH' && /gmt_trash/.test(s)) { patched.push(s); return new Response(null, { status: 204 }); }
      return real(u, o); };
    _bulkUndoRows = rows; await bulkUndoDelete(); window.fetch = real; window.showToast = rt;
    return { rows, patched, toasts };
  }, ids);
  const t = (f.toasts.find(x => /رجع/.test(x[0])) || ['', ''])
  ok(f.rows.length === 2 && f.patched.length === 1 && f.patched[0].includes(String(f.rows[1].id)) && !f.patched[0].includes(String(f.rows[0].id)), 'اللي ما رجع بيضلّ بالسلّة: ' + (f.patched[0] || '').split('row_id=')[1]);
  ok(t[0].includes(f.rows[0].name) && /رفض تجريبي/.test(t[0]) && t[1] === 'warning', 'الرسالة بتسمّي اللي ما رجع والسبب: ' + t[0]);
  ok(!errs.filter(e => !/favicon|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
