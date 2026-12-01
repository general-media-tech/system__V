// (seq B1272 «المستندات خاصّة — ادخل الإدارة … شو هالتخبيص انا هون ادمن») — الرمز مكانه GMTAuth.admin.token (كان GMTAuth.token — مو موجود)
//  ① أدمن إله جلسة ⇐ المستند بينفتح مباشرة بلا تنبيه · ② الجلسة منتهية ⇐ نافذة دخول الإدارة (مو تنبيه بيوقف) ⇐ بعد الدخول بينفتح
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 8000 });
  await pg.route('**/functions/v1/gmt-admin', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ url: 'https://example.invalid/signed' }) }));
  await pg.waitForFunction(() => !!window.GMTPoDocs && !!window.GMTAuth && !!GMTAuth.admin, null, { timeout: 15000 });
  const r1 = await pg.evaluate(async () => { window.__opened = []; window.__alerts = []; window.open = (u) => { window.__opened.push(u); return { document: { write() {} }, location: {} }; };
    const t0 = window.toast; window.toast = (m) => window.__alerts.push(m); try { window.showToast = (m) => window.__alerts.push(m); } catch (_) {}
    GMTAuth.admin.token = () => 'tok-live'; GMTAuth.admin.login = async () => { window.__login = (window.__login || 0) + 1; return 'admin'; };
    const u = await GMTPoDocs.openDoc({ path: 'po/inv-1/x.jpg' }); return { u, login: window.__login || 0, alerts: window.__alerts }; });
  ok(r1.u === 'https://example.invalid/signed' && r1.login === 0 && !r1.alerts.some(a => /ادخل الإدارة/.test(a)), '① أدمن إله جلسة ⇐ بينفتح مباشرة بلا «ادخل الإدارة»: ' + JSON.stringify(r1));
  const r2 = await pg.evaluate(async () => { let tok = ''; window.__login = 0; window.__alerts = [];
    GMTAuth.admin.token = () => tok; GMTAuth.admin.login = async () => { window.__login++; tok = 'tok-new'; return 'admin'; };
    const u = await GMTPoDocs.openDoc({ path: 'po/inv-1/x.jpg' }); return { u, login: window.__login, alerts: window.__alerts }; });
  ok(r2.login === 1 && r2.u === 'https://example.invalid/signed' && !r2.alerts.some(a => /ادخل الإدارة باسمك/.test(a)), '② الجلسة منتهية ⇐ نافذة الدخول ⇐ بعدها بينفتح: ' + JSON.stringify(r2));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
