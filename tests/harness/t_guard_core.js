// (SH-F07a) GMTGuard: safe · normal موافقة/رفض · danger (تأكيد + auth) · classify · تسجيل التدقيق · بلا GMTAsk ⇒ يرفض
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 3500 });
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../../gmt-guard.js'), 'utf8') });
  const R = await pg.evaluate(async () => {
    const o = {}, logs = []; window.GMTAudit = { log: e => logs.push(e.action + ':' + (e.reason || '')) };
    let asks = 0, auths = 0, answer = true, authAns = true;
    window.GMTAsk = { confirm: async () => { asks++; return answer; } }; window.GMTAuth = { ask: async () => { auths++; return authAns; } };
    o.safe = await GMTGuard.require({ level: 'safe' });
    o.n1 = await GMTGuard.require({ level: 'normal', summary: 'تعديل اسم' }); answer = false; o.n2 = await GMTGuard.require({ level: 'normal', summary: 'تعديل اسم' });
    answer = true; o.d1 = await GMTGuard.require({ level: 'danger', summary: 'تصفير الصندوق 120$' }); const a1 = auths;
    authAns = false; o.d2 = await GMTGuard.require({ level: 'danger', summary: 'حذف فاتورة' }); authAns = true;
    answer = false; const a2 = auths; o.d3 = await GMTGuard.require({ level: 'danger', summary: 'حذف فاتورة' }); o.noAuthOnCancel = (auths === a2);
    o.auto = (await GMTGuard.require({ summary: 'ترحيل 50$' })).level; o.auto2 = (await GMTGuard.require({ summary: 'تعديل ملاحظة' })).level;
    o.cl = [GMTGuard.classify('حذف الفاتورة'), GMTGuard.classify('تعديل الاسم'), GMTGuard.classify('مرتجع جزئي')];
    o.asks = asks; o.a1 = a1; o.logs = logs; delete window.GMTAsk; o.noAsk = await GMTGuard.require({ level: 'normal', summary: 'x' }); return o; });
  ok(R.safe.ok && R.safe.level === 'safe', 'safe ⇒ يمرّ فوراً');
  ok(R.n1.ok === true && R.n2.ok === false && R.n2.reason === 'cancel', 'normal: موافقة ✓ / رفض ✗');
  ok(R.d1.ok === true && R.a1 === 1, 'danger: تأكيد + GMTAuth.ask مرّة وحدة');
  ok(R.d2.ok === false && R.d2.reason === 'auth', 'danger: كلمة السرّ غلط ⇒ مرفوض');
  ok(R.d3.ok === false && R.noAuthOnCancel, 'danger: رفض التأكيد ⇒ ما بيسأل كلمة السرّ أصلاً');
  ok(R.auto === 'danger' && R.auto2 === 'normal', 'مستوى تلقائي من الملخّص: «ترحيل» خطير · «تعديل ملاحظة» عادي');
  ok(JSON.stringify(R.cl) === JSON.stringify(['danger', 'normal', 'danger']), 'classify: ' + R.cl.join(','));
  ok(R.logs.some(x => /^guard_pass/.test(x)) && R.logs.some(x => /guard_deny:cancel/.test(x)) && R.logs.some(x => /guard_deny:auth/.test(x)), 'التدقيق: pass + deny(cancel) + deny(auth)');
  ok(R.noAsk.ok === false && R.noAsk.reason === 'no_ask', 'بلا GMTAsk ⇒ يرفض (لا يمرّر بصمت)');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
