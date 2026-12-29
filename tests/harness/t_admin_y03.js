// (ADMIN-Y03 · seq 3082) المركز المالي: المحاسبة · الديون · المصاريف · الأصول لحالهم، وولا زرّ بيضيع، والروابط القديمة بتوصل
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
const st = pg => pg.evaluate(() => ({ fin: getComputedStyle(document.getElementById('main-secs')).display === 'none', t: document.querySelector('#topbar .tb-title').textContent, act: activeTab, url: location.search, tabs: [...document.querySelectorAll('#main-tabs .main-tab')].filter(b => b.offsetParent).map(b => b.textContent.trim()), btns: [...document.querySelectorAll('#app-content button')].map(b => b.getAttribute('data-exp-add') || b.getAttribute('data-fin-link') || (b.hasAttribute('data-gd-newbtn') ? 'newdebt' : '')).filter(Boolean), txt: document.getElementById('app-content').innerText, ov: document.documentElement.scrollWidth - innerWidth }));
const real = e => !/status of|Failed to|favicon|ERR_|غير متاحة/.test(e);
const open = (u, w) => H.open(u, { w, h: 900, mobile: w < 800, admin: true, init: H.ADMIN_INIT + ";localStorage.setItem('gmt_admin_onboard_v2','1');", wait: 4000 });
(async () => {
  await H.seed(); const now = new Date().toISOString();
  await H.call('/rest/v1/gmt_expenses', [{ id: 'e-br', title: 'مصروف درعا تجربة', amount: 11, currency: 'usd', branch_key: 'daraa', approved: false, created_at: now }, { id: 'e-gen', title: 'مصروف عام تجربة', amount: 22, currency: 'usd', branch_key: null, approved: false, created_at: now }]);
  const flow = async w => {
    const { browser, pg, errs } = await open('admin_pos.html', w), L = w + ': ';
    const click = async s => { await pg.click(s); await pg.waitForTimeout(500); }, back = async () => { await pg.evaluate(() => history.back()); await pg.waitForTimeout(600); };
    await click('.main-sec[data-sec="invoices"]'); await click(`.main-tab[onclick="switchTab('debts')"]`);
    let v = await st(pg); ok(!v.fin && v.act === 'debts' && /غير محصَّلة/.test(v.txt) && !v.btns.includes('newdebt') && v.btns.includes('debts') && /الآجلة/.test(v.tabs.join()), L + 'الفواتير ⇐ الآجلة بس، ورابط لباقي الديون ' + v.url);
    await click('[data-fin-link="debts"]'); v = await st(pg); ok(v.fin && v.t === 'المركز المالي' && v.btns.includes('newdebt') && /غير محصَّلة/.test(v.txt) && v.tabs.length === 4, L + 'المركز المالي ⇐ الديون كاملة · ' + v.tabs.join(' · '));
    await back(); v = await st(pg); ok(!v.fin && v.act === 'debts' && /center=pos/.test(v.url), L + 'رجوع ⇐ الآجلة بأدمن نقاط البيع ' + v.url);
    await click('.main-sec[data-sec="box"]'); await click(`.main-tab[onclick="switchTab('expenses')"]`); v = await st(pg);
    ok(!v.fin && /مصروف درعا/.test(v.txt) && !/مصروف عام تجربة/.test(v.txt) && v.btns.join() === 'branch,expenses', L + 'مصاريف الفروع بس ' + v.btns.join());
    ok(await pg.evaluate(() => _expScope().every(e => e.branch_key)), L + '«موافقة على الكل» ما بتلمس المصروف العام المخبّى');
    await click('[data-fin-link="expenses"]'); v = await st(pg); ok(v.fin && /مصروف درعا/.test(v.txt) && /مصروف عام تجربة/.test(v.txt) && ['branch', 'drawing', 'general'].every(x => v.btns.includes(x)), L + 'المركز المالي ⇐ كلّ المصاريف والأزرار ' + v.btns.join());
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + `/y03_exp_${w}.png` });
    await click(`.main-tab[onclick="switchTab('accounting')"]`); await pg.waitForTimeout(500); v = await st(pg); ok(v.fin && v.txt.length > 400 && v.ov <= 0, L + 'المحاسبة ' + v.txt.length); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + `/y03_acc_${w}.png` });
    await click(`.main-tab[onclick="switchTab('assets')"]`); v = await st(pg); ok(v.fin && /أصل/.test(v.txt), L + 'الأصول');
    await pg.reload(); await pg.waitForTimeout(3500); v = await st(pg); ok(v.fin && v.act === 'assets', L + 'التحديث بيضلّ بمحلّه ' + v.url);
    await click('#fin-back'); v = await st(pg); ok(!v.fin && v.act === 'overview' && v.url === '' && v.t === 'لوحة الإدارة', L + 'رجوع لأدمن نقاط البيع');
    await click('.main-sec[data-sec="box"]'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + `/y03_box_${w}.png` }); await click('#fin-go'); v = await st(pg); ok(v.fin && v.act === 'accounting', L + 'من الصندوق ⇐ المركز المالي بكبسة');
    ok(!errs.filter(real).length, L + 'بلا أخطاء ' + errs.filter(real).slice(0, 1)); await browser.close();
  };
  const link = async (u, act, re) => { const { browser, pg } = await open(u, 390); const v = await st(pg), m = re ? await pg.evaluate(r => new RegExp(r).test(document.body.innerText), re) : true; ok(v.fin && v.act === act && m && v.ov <= 0, 'رابط ' + u + ' ⇐ ' + v.act); await browser.close(); };
  await Promise.all([flow(390), flow(1366)]);
  await Promise.all([link('admin_pos.html?center=fin', 'accounting'), link('admin_pos.html?tab=debts', 'debts'), link('admin_pos.html?tab=expenses&add=general', 'expenses', 'مصروف عام'), link('admin_pos.html?tab=assets', 'assets')]);
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
