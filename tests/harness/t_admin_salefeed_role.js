// (ADMIN-F08 · موافقة المالك ٢٢ ك١ «صلّح زرّ 🧾 جديدة») مؤشّر المبيعات الجديدة للأدمن بس — الموظّف الممنوح تبويباً لا زرّ ولا قراءة ولا فتح فاتورة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const G = JSON.stringify(['admin_pos.html?tab=expenses']);
const STAFF = H.STAFF_INIT + `;try{localStorage.setItem('gmt_grants_2', ${JSON.stringify(G)});}catch(e){}`;
const see = pg => pg.evaluate(() => { const b = document.getElementById('gmt-sale-feed-btn'); return { btn: !!(b && b.offsetParent), panel: !!document.getElementById('gmt-sale-feed-panel') }; });
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_settings', { key: 'tool_grants_2', value: G });
  const [S, A] = await Promise.all([H.open('admin_pos.html', { init: STAFF, w: 1366, h: 860, mobile: false, wait: 5000 }), H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 860, mobile: false, wait: 5000 })]);
  try {
    let r = await see(A.pg); ok(r.btn && r.panel, 'الأدمن: الزرّ ظاهر ' + JSON.stringify(r));
    r = await see(S.pg); ok(!r.btn && !r.panel, 'الموظّف الممنوح «المصاريف»: لا زرّ ولا قائمة ' + JSON.stringify(r));
    const m = await S.pg.evaluate(async () => { const urls = [], o = window.sb; window.sb = function (x, u) { urls.push(String(u)); return o.apply(this, arguments); }; await GMTAdminSaleFeed.poll(); await openSaleReview(1); window.sb = o; const ov = document.getElementById('modal'); return { urls, open: ov && getComputedStyle(ov).display !== 'none' }; });
    ok(!m.urls.length && !m.open, 'الموظّف: ولا قراءة فواتير ولا نافذة مراجعة حتى من الكونسول ' + JSON.stringify(m));
    await S.pg.evaluate(() => GMTRole.grant('فاحص')); await S.pg.waitForTimeout(300);
    r = await see(S.pg); ok(r.panel, 'دخول الأدمن من نفس الصفحة ⇒ الزرّ بيطلع بلا تحديث ' + JSON.stringify(r));
    await A.pg.evaluate(() => { document.getElementById('gmt-sale-feed-btn').click(); GMTRole.revoke(); }); await A.pg.waitForTimeout(300);
    r = await see(A.pg); ok(!r.btn && !r.panel, 'خروج الأدمن والقائمة مفتوحة ⇒ الزرّ والقائمة بيختفوا ' + JSON.stringify(r));
    const e = A.errs.concat(S.errs).filter(x => !/favicon|ERR_|status of|Failed to load resource/.test(x)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2));
  } finally { await Promise.all([S.browser.close(), A.browser.close()]); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
