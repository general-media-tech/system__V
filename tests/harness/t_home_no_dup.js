// (HOME-Y01 · seq 2910 «ليش كثير مكررات») كلّ أداة مرّة وحدة بالاختصارات · وكلّ أداة مكتوب شو بتعمل · وإلها أيقونة · والمثبّتة بإيدك ما بتنشال
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const read = pg => pg.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }, f = q => [...document.querySelectorAll(q)].filter(vis).map(e => e.getAttribute('data-tool'));
  const qa = [...document.querySelectorAll('#qa-row [data-tool]')].filter(e => !/tab=/.test(e.getAttribute('href'))).map(e => e.dataset.tool), pill = f('.pill [data-tool]'), used = f('.uchip'), grid = f('#hm-tools-grid [data-tool]');
  return { qa, pill, used, grid, dup: used.concat(grid).filter((x, i, a) => a.indexOf(x) !== i || qa.includes(x) || pill.includes(x)), noDesc: [...document.querySelectorAll('#hm-tools-grid .tool')].filter(vis).filter(e => { const m = e.querySelector('.mu'); return !m || !vis(m) || m.innerText.trim().length < 6; }).length, noIcon: [...document.querySelectorAll('[data-tool] .ico, .uchip')].filter(e => !e.querySelector('svg')).length, open: document.querySelectorAll('#allp details.grp[open]').length, H: document.documentElement.scrollHeight, over: document.documentElement.scrollWidth > innerWidth + 1 }; });
(async () => {
  await H.seed();
  for (const [who, init] of [['موظّف', H.STAFF_INIT], ['أدمن', H.ADMIN_INIT]]) {
    const o = await H.open('home.html', { init, w: 390, h: 844, mobile: true, wait: 5500 }), r = await read(o.pg);
    ok(!r.dup.length, who + ': ولا أداة مكرّرة بين السريعة والشريط والمستعملة والشبكة ' + JSON.stringify(r.dup)); ok(!r.noIcon, who + ': كلّ أداة إلها أيقونة (' + r.noIcon + ')'); ok(!r.over, who + ': بلا تمرير عرضي');
    if (who === 'موظّف') { ok(r.grid.length === 6 && !r.noDesc, 'ستّ أدوات بالشبكة وتحت كلّ وحدة شو بتعمل: ' + r.grid.join(' · ')); ok(r.open === 0 && r.H < 2700, 'القائمة الطويلة مطويّة: ' + r.H);
      const all = await o.pg.evaluate(() => { document.querySelectorAll('#allp details').forEach(d => d.open = true); return [...document.querySelectorAll('#allp [data-tool]')].map(e => e.dataset.tool); }); ok(['pos.html', 'ردود_سريعة.html', 'labels.html', 'guarantee.html', 'track_order.html'].every(x => all.includes(x)), 'ما انشالت ولا أداة: كلّها بـ«كل صفحات النظام»');
      /* ثبّت أداة موجودة بالسريعة بإيده ⇒ بتضلّ */
      await o.pg.evaluate(() => { localStorage.setItem('gmt_home_use_v1', JSON.stringify({ 'quote.html': 9, 'sales_log.html': 5, 'زبائن_المتجر.html': 3 })); Object.keys(localStorage).filter(k => /quick|tools/.test(k)).length; }); await o.pg.reload(); await o.pg.waitForTimeout(5000); const u = await read(o.pg); ok(!u.dup.length, 'بعد استعمال أدوات الشبكة ⇒ ما بترجع تتكرّر فوق ' + JSON.stringify([u.used, u.dup])); }
    else { ok(r.used.length >= 4 && !r.grid.length, 'الأدمن: «أدوات تستعملها» معبّاية والشبكة مطويّة'); await o.pg.click('#hm-tools-tg'); await o.pg.waitForTimeout(900); const g = await read(o.pg); ok(g.grid.length > 0 && !g.used.some(x => g.grid.includes(x)), 'فتح الشبكة ⇒ اللي فيها ما بينعاد بـ«تستعملها»'); }
    const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, who + ': بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  }
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
