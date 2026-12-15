// (ORD-D08b · SH-D09 · B1041 «طلع العرض على اللاب توب كيف مثل الهاتف») نموذج الأوردر بعمودين على ≥1024 وعمود واحد على الهاتف · بلا طفح أفقي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  for (const [w, h, two] of [[1366, 820, true], [390, 844, false]]) {
    const { browser, pg, errs } = await H.open('orders.html', { w, h, wait: 4500, init: H.ADMIN_INIT });
    await pg.evaluate(() => { document.getElementById('addModal').classList.remove('hidden'); });
    await pg.waitForTimeout(400);
    const m = await pg.evaluate(() => {
      const L = id => { const r = document.getElementById(id).getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width) }; };
      const f = document.getElementById('formAdd').getBoundingClientRect();
      return { name: L('in-name'), notes: L('in-notes'), price: L('in-price'), formH: Math.round(f.height), sw: document.documentElement.scrollWidth, iw: innerWidth,
               ids: ['in-name', 'in-phone', 'in-addr', 'in-price', 'in-company', 'in-branch', 'in-notes', 'add-items-container'].every(i => !!document.getElementById(i)) };
    });
    ok(m.ids, w + 'px: كلّ الحقول والـids موجودة');
    ok(m.sw <= m.iw, w + 'px: بلا طفح أفقي (' + m.sw + ' ≤ ' + m.iw + ')');
    if (two) ok(Math.abs(m.name.l - m.notes.l) > 200, w + 'px: عمودان — اسم الزبون والملاحظات بعمودين مختلفين (Δleft=' + Math.abs(m.name.l - m.notes.l) + ')');
    else ok(Math.abs(m.name.l - m.notes.l) < 20, w + 'px: عمود واحد على الهاتف (Δleft=' + Math.abs(m.name.l - m.notes.l) + ')');
    await pg.evaluate(() => { document.getElementById('addModal').classList.add('hidden'); const e = document.getElementById('editModal'); e && e.classList.remove('hidden'); });
    await pg.waitForTimeout(300);
    const e2 = await pg.evaluate(() => { const a = document.getElementById('edit-name').getBoundingClientRect(), b = document.getElementById('edit-notes').getBoundingClientRect(); return { dl: Math.abs(Math.round(a.left - b.left)), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    ok(e2.sw <= e2.iw, w + 'px: نافذة التعديل بلا طفح أفقي');
    ok(two ? e2.dl > 200 : e2.dl < 20, w + 'px: نافذة التعديل ' + (two ? 'عمودان' : 'عمود واحد') + ' (Δleft=' + e2.dl + ')');
    const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, w + 'px: لا أخطاء JS');
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
