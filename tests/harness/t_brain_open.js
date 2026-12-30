/* t_brain_open — (BRAIN-Y12) «افتح الجرد» وأخواتها ⇒ زرّ للشاشة الصحّ، محلّي بلا ذكاء خارجي */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js'), fs = require('fs'), path = require('path');
const T = mkRunner('t_brain_open'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0;
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const got = await pg.evaluate(async L => { const f = []; for (const x of L) { const a = String(await GMTBrain.ask(x.q)); if (a.indexOf('href="' + x.u + '"') < 0) f.push(x.q + ' ⇒ ' + a.slice(0, 60)); } return f; }, P.openQ);
  ok(P.openQ.length >= 100 && !got.length, 'صيغ فتح الشاشات: ' + (P.openQ.length - got.length) + '/' + P.openQ.length + ' ' + got.slice(0, 3).join(' ¦ '));
  ok(llm === 0, 'بلا ذكاء خارجي ' + llm);
  const hrefs = await pg.evaluate(async () => { const out = []; for (const n of ['الجرد','المشتريات','الأوردرات','نقطة البيع','إدارة نقطة البيع','الإدارة','سجل المبيعات','التسويات','المنتجات','العروض','الديون','المصاريف','الزبائن','المحاسبة','الكفالة','الصيانة','إدارة المتجر','المتجر','الملصقات','الإشعارات','مركز القيادة','المستخدمين','سجل الأجهزة','فحص السعر','النواقص','المحذوفات','المستودع','شو الجديد']) { const m = /href="([^"?]+)/.exec(String(await GMTBrain.ask('افتح ' + n))); out.push(m ? m[1] : 'لا:' + n); } return out; });
  const miss = hrefs.filter(h => !fs.existsSync(path.join(__dirname, '../..', h)));
  ok(!miss.length, 'كلّ رابط صفحة موجودة: ' + miss.join(' ¦ '));
  const bad = await pg.evaluate(async L => { const f = []; for (const x of L) if (/text-decoration:none">افتح «/.test(String(await GMTBrain.ask(x)))) f.push(x); return f; }, P.openNot);
  ok(!bad.length, 'جمل تانية ما بتفتح شاشة: ' + bad.join(' ¦ '));
  await browser.close(); T.done();
})();
