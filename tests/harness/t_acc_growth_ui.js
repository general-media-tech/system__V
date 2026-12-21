// (ACC-D01 م٢ · جواب المالك 19 ك١) بطاقة «💼 حساب المالك» بالمحاسبة بتعرض «📈 النموّ والمستحقّ»: ما دفعه من جيبه = مستحقّ له وسحوباته بتتقاصّ منه
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  for (const W of [390, 1366]) {
    await H.seed();
    await H.call('/rest/v1/gmt_fin_moves', [{ kind: 'owner_in', amount: 3000, at: '2026-11-05', note: 'إيداع' }, { kind: 'owner_out', amount: 800, at: '2026-11-20', note: 'سحوبات' }]);
    await H.call('/rest/v1/gmt_expenses', [
      { branch_key: 'admin', title: 'اشتراك Claude', amount: 100, currency: 'usd', approved: true, is_general: true, kind: 'مصروف', note: 'من: جيب المالك', created_at: '2026-11-12T10:00:00Z' },
      { branch_key: 'admin', title: 'مشتريات من جيبه', amount: 1500, currency: 'usd', approved: true, is_general: true, kind: 'مشتريات', note: '[PO:9001:g:1] من: جيب المالك', created_at: '2026-11-10T10:00:00Z' }]);
    const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 });
    await pg.evaluate(() => switchTab('accounting')); await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => { const g = document.querySelector('[data-owner-growth]'); return g ? { txt: g.innerText.replace(/\s+/g, ' '), bal: (g.querySelector('[data-owner-balance]') || {}).innerText || '', hOver: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 } : null; });
    ok(!!r, W + ': بلوك «النموّ والمستحقّ» ظاهر بحساب المالك');
    if (r) {
      ok(/3,?000\.00/.test(r.txt) && /1,?600\.00/.test(r.txt) && /800\.00/.test(r.txt), W + ': إيداعات 3000 · من جيبه 1600 (مشتريات 1500 + اشتراك 100) · سحب 800 ← ' + r.txt.slice(0, 170));
      ok(/3,?800\.00/.test(r.txt), W + ': صافي الضخّ 3800 (مثال المالك)');
      ok(/المستحقّ لك على الشركة/.test(r.bal) && /800\.00/.test(r.bal), W + ': المستحقّ له = 1600 − 800 = 800 ← ' + r.bal);
      ok(!r.hOver, W + ': بلا تمرير أفقي بالصفحة');
    }
    const real = errs.filter(e => !/Failed to load resource/.test(e));   // 400 من rpc/add_branch_stock = مسبار الصفحة عند التحميل (قديم)
    ok(!real.length, W + ': لا أخطاء JS ' + JSON.stringify(real.slice(0, 2)));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
