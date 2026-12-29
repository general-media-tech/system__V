// HOME-F20 (seq 2910 «كثير مكررات … مدمجة بشي آخر وطالعة لبرا»): الأداة المكرّرة جوّا أمّها، وولا أداة ضاعت، والبحث بيلاقيها
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  for (const [w, h, mobile] of [[1366, 900, false], [390, 844, true]]) {
    const o = await H.open('home.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 5000 }), pg = o.pg;
    const r = await pg.evaluate(() => { document.querySelectorAll('#allp details.grp').forEach(d => d.open = true); const T = GMTTools, q = f => document.querySelector('#allp a[data-tool="' + f + '"]'), top = f => { const a = q(f); return !!a && !a.closest('.insd'); };
      return { lost: T.all.filter(x => !x.p && !q(x.f)).map(x => x.t), bad: Object.keys(T.inside).filter(m => !top(m) || T.inside[m].some(c => { const a = q(c), d = a && a.closest('.insd'); return !d || d.dataset.in !== m; })),
        tops: [...document.querySelectorAll('#allp a.lr')].filter(a => !a.closest('.insd')).length, all: document.querySelectorAll('#allp a.lr').length, dup: document.querySelectorAll('#allp a.lr').length - new Set([...document.querySelectorAll('#allp a.lr')].map(a => a.dataset.tool)).size, s: T.search('التسعير', 'admin').some(x => x.f === 'inventory.html?check=no_price'), over: document.documentElement.scrollWidth - innerWidth }; });
    ok(!r.lost.length, w + ': ولا أداة ضاعت ' + r.lost); ok(!r.bad.length, w + ': كلّ فرعيّة جوّا أمّها ' + r.bad); ok(!r.dup, w + ': بلا تكرار'); ok(r.s, w + ': البحث بيلاقي الفرعيّة'); ok(r.over <= 0, w + ': بلا زحلقة'); console.log('   ظاهر ' + r.tops + ' من ' + r.all);
    const S = '#allp .insd[data-in="inventory.html"]'; await pg.locator(S + '>summary').click(); await pg.waitForTimeout(200);
    ok(await pg.locator(S + ' a[data-tool="inventory.html?check=no_price"]').isVisible(), w + ': كبسة «جوّاها» بتفتح القائمة'); if (SHOT) { await pg.locator('#g-stock').screenshot({ path: SHOT + '/in' + w + '.png' }); await pg.locator('#qa-row').screenshot({ path: SHOT + '/qa' + w + '.png' }); }
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  const o = await H.open('home.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  const s = await o.pg.evaluate(() => { const c = [...document.querySelectorAll('#allp a.lr')].map(a => a.dataset.tool); return { lost: GMTTools.all.filter(x => !x.p && (!window.GMTPerm || GMTPerm.can(x.f)) && !/^admin_pos\.html\?tab=/.test(x.f) && !c.includes(x.f)).map(x => x.t), locked: document.querySelectorAll('#allp [data-locked]').length }; });
  ok(!s.lost.length && !s.locked, 'الموظّف: كلّ المسموح له ظاهر وبلا مقفل ' + s.lost); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(2); });
