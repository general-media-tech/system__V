// (ADMIN-Y04 · seq 3080) الأقسام الأربعة بأدمن نقاط البيع: كلّ تبويب إله مكان · الرابط والتحديث والرجوع · الأداة المنفردة والممنوح متل ما كانوا
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
const vis = pg => pg.evaluate(() => ({ secs: [...document.querySelectorAll('.main-sec')].filter(b => b.offsetParent).map(b => b.dataset.sec), on: (document.querySelector('.main-sec.active') || {}).dataset?.sec,
  tabs: [...document.querySelectorAll('#main-tabs .main-tab')].filter(b => b.offsetParent).map(b => b.id === 'fin-go' ? b.id : (b.getAttribute('onclick') || '').match(/switchTab\('([^']+)/)?.[1] || b.id), act: activeTab, url: location.search, ov: document.documentElement.scrollWidth - innerWidth }));
(async () => {
  await H.seed();
  const run = async (w) => {
    const { browser, pg, errs } = await H.open('admin_pos.html', { w, h: 900, mobile: w < 800, admin: true, init: H.ADMIN_INIT + ";localStorage.setItem('gmt_admin_onboard_v2','1');", wait: 3500 });
    const L = w + ': ';
    const click = async s => { await pg.click(s); await pg.waitForTimeout(350); }, back = async () => { await pg.evaluate(() => history.back()); await pg.waitForTimeout(500); };
    let v = await vis(pg); ok(v.secs.join() === 'today,invoices,box,branches' && v.on === 'today' && v.act === 'overview', L + 'أربعة أقسام وبيفتح على اليوم ' + JSON.stringify(v));
    const seen = {}; for (const s of v.secs) { await click(`.main-sec[data-sec="${s}"]`); const x = await vis(pg); x.tabs.forEach(t => seen[t] = s); const cut = await pg.evaluate(() => [...document.querySelectorAll('.main-sec, #main-tabs .main-tab')].filter(b => b.offsetParent).filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.height < 43; }).map(b => b.textContent.trim() + Math.round(b.getBoundingClientRect().height))); ok(!cut.length, L + s + ': كلّ زرّ ظاهر كامل و44px ' + cut.join()); ok(x.on === s && x.ov <= 0, L + 'قسم ' + s + ' ⇐ ' + x.tabs.join(' · ') + ' (تمرير ' + x.ov + ')'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + `/y04_${s}_${w}.png` }); }
    const all = await pg.evaluate(() => [...document.querySelectorAll('#main-tabs .main-tab:not([data-solo])')].map(b => b.id === 'fin-go' ? b.id : (b.getAttribute('onclick') || '').match(/switchTab\('([^']+)/)?.[1] || b.id)).then(a => a.filter(t => t !== 'accounting' || !seen['fin-go']));
    ok(all.length >= 12 && all.every(t => seen[t]), L + 'ولا تبويب ضاع: ' + all.filter(t => !seen[t]).join() + ' (' + all.length + ')');
    // الرجوع والرابط
    await click('.main-sec[data-sec="today"]'); await click('.main-sec[data-sec="box"]'); await click(`.main-tab[onclick="switchTab('closings')"]`);
    v = await vis(pg); ok(v.act === 'closings' && v.url === '?tab=closings', L + 'الرابط بيتبع التبويب ' + v.url);
    await back(); v = await vis(pg); ok(v.act === 'transfers' && v.url === '?tab=transfers' && v.on === 'box', L + 'رجوع ⇐ التبويب اللي قبله ' + v.act + v.url);
    await back(); v = await vis(pg); ok(v.act === 'overview' && v.url === '' && /admin_pos/.test(pg.url()), L + 'رجوع تاني ⇐ اليوم، وبلا ما يطلع من الصفحة');
    // نافذة فوق تبويب: الرجوع بيسكّر النافذة أوّل
    await click('.main-sec[data-sec="invoices"]'); await pg.evaluate(() => { window.__m = GMTModal.open({ title: 'تجربة', html: '<p>x</p>' }); }); await pg.waitForTimeout(300);
    await back(); v = await vis(pg); const open = await pg.evaluate(() => !!(window.__m && window.__m.el && window.__m.el.isConnected && getComputedStyle(window.__m.el).display !== 'none'));
    ok(!open && v.act === 'invoices', L + 'الرجوع سكّر النافذة وضلّ بالفواتير'); await back(); v = await vis(pg); ok(v.act === 'overview', L + 'وبعدها رجع لليوم');
    // تنبيه جوّا قسم مسكّر
    await pg.evaluate(() => { const b = document.getElementById('admin-sc-badge'); b.textContent = '3'; b.style.display = 'flex'; }); await pg.waitForTimeout(100);
    ok(await pg.evaluate(() => { const i = document.querySelector('.main-sec[data-sec="branches"] .sec-n'); return !i.hidden && +i.textContent >= 3; }), L + 'رقم الجرود بيبيّن على «الفروع» وهو مسكّر');
    // التحديث
    await click('.main-sec[data-sec="box"]'); await click(`.main-tab[onclick="switchTab('expenses')"]`); await pg.reload(); await pg.waitForTimeout(3500); v = await vis(pg);
    ok(v.act === 'expenses' && v.on === 'box', L + 'التحديث بيرجّعك لمحلّك: ' + v.act + '/' + v.on);
    ok(!errs.filter(e => !/status of|Failed to|favicon|ERR_|غير متاحة/.test(e)).length, L + 'بلا أخطاء ' + errs.slice(0, 1)); await browser.close();
  };
  const solo = async () => { const { browser, pg } = await H.open('admin_pos.html?tab=customers', { w: 390, h: 844, mobile: true, admin: true, init: H.ADMIN_INIT, wait: 3500 }); const v = await vis(pg); ok(!v.secs.length && !v.tabs.length && v.act === 'customers', 'أداة منفردة: بلا أقسام ' + JSON.stringify(v)); await browser.close(); };
  await Promise.all([run(390), run(1366), solo()]);
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
