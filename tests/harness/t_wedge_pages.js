// (LNS-F41 · seq 2580) قارئ الباركود المربوط بصفحات الأوردرات والإدارة والتسويات: كيبورد عربي ⇒ الكود بيتصلّح بخانة البحث · كتابة الاسم بالإيد ما بتنلمس.
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
(async () => {
  await H.seed();
  for (const [page, sel, prep] of [['orders.html', '#searchInput', ''], ['admin_pos.html', '#inv-search', "switchTab('invoices')"], ['أداة_التسويات.html', '', '']]) {
    const { browser, pg, errs } = await H.open(page, { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
    await pg.evaluate(SCAN); if (prep) { await pg.evaluate(p => { eval(p); }, prep); await pg.waitForTimeout(900); }
    ok(await pg.evaluate(() => !!window.GMTWedge && document.querySelectorAll('script[src*="gmt-wedge.js"]').length === 1), page + ': محمّل مرّة وحدة');
    const q = sel || await pg.evaluate(() => { const e = [...document.querySelectorAll('input[type=search],input[type=text],input:not([type])')].find(x => x.offsetParent); if (!e) return ''; e.id = e.id || 'zz-q'; return '#' + e.id; });
    if (q && await pg.$(q)) {
      await pg.evaluate(([q]) => __scan('trk4530099x', { el: q, lay: 'ar' }), [q]); const v = await pg.evaluate(q => (document.querySelector(q) || {}).value, q);
      ok(v === 'trk4530099x', page + ': مسحة بكيبورد عربي بخانة البحث ⇒ ' + v);
      await pg.fill(q, ''); await pg.focus(q); await pg.keyboard.type('محمد الخطيب', { delay: 90 }); await pg.keyboard.press('Enter'); ok(await pg.evaluate(q => document.querySelector(q).value, q) === 'محمد الخطيب', page + ': اسم مكتوب بالإيد ما تغيّر');
    } else console.log('   (' + page + ' بلا خانة ظاهرة هلّق)');
    const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, page + ': بلا أخطاء ' + js.slice(0, 1)); await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
