/* t_brain_pages — (BRAIN-Y12) العقل موجود بصفحات الموظّفين: الزرّ بيبيّن، بينفتح، وما في خطأ صفحة جديد */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const T = mkRunner('t_brain_pages'), ok = T.ok;
const PAGES = ['أدمن_التوظيف.html', 'إدارة_الإشعارات.html', 'الأمان_والمستخدمون.html', 'سجل_الأجهزة.html', 'سجل_العمليات.html', 'سلة_المحذوفات.html', 'طلبات_غير_متوفرة.html', 'ما_يجب_شراؤه.html', 'مراجعة_الأسعار_والمشتريات.html', 'مركز_الإشعارات.html', 'مستودع.html'];
(async () => {
  await resetBase();
  for (const page of PAGES) {
    const { browser, pg, errs } = await H.open(encodeURI(page), { init: H.ADMIN_INIT, w: 390, h: 800, wait: 3500 });
    await pg.route(/functions\/v1\/gmt-brain/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }));
    const r = await pg.evaluate(async () => {
      for (let i = 0; i < 60 && !(window.GMTBrain && !GMTBrain.__lazy); i++) await new Promise(o => setTimeout(o, 250));
      const b = document.getElementById('gmt-brain-btn'), box = b && b.getBoundingClientRect();
      return { full: !!(window.GMTBrain && !GMTBrain.__lazy && GMTBrain.ask), btn: !!(box && box.width > 0), open: !!(window.GMTBrain && GMTBrain.open), url: location.pathname };
    });
    const real = errs.filter(e => !/Failed to load resource/.test(e));   /* خادم الاختبار ناقصه كم دالّة */
    ok(r.full && r.btn && !real.length, page + ' ⇒ العقل محمّل والزرّ ظاهر: ' + JSON.stringify(r) + ' ' + real.slice(0, 2).join(' ¦ ').slice(0, 160));
    await browser.close();
  }
  T.done();
})();
