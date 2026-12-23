// (WEB-F21) الموقع: اسم الشركة بصيغة وحدة · ولا خبر جديد ⇒ قسم الأخبار وروابطه بينخفوا، وبيرجعوا مع أوّل خبر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const news = d => H.call('/rest/v1/news_cards', [{ id: 'n' + Date.now(), sort_order: 1, is_active: true, title_ar: 'وصول دفعة جديدة', description_ar: 'د', tag_ar: 'خبر', published_at: d }]);
const look = async () => {
  const { browser, pg, errs } = await H.open('site.html', { w: 390, h: 844, wait: 3500 });
  const r = await pg.evaluate(() => { const v = e => !!(e && e.getClientRects().length); return { sec: v(document.getElementById('news-sec')), foot: v(document.querySelector('footer a[href="#news-sec"]')), br: v(document.getElementById('branches')), t: document.body.textContent, over: document.documentElement.scrollWidth - innerWidth }; });
  r.errs = errs.filter(e => !/Failed to load|favicon/.test(e)); await browser.close(); return r;
};
(async () => {
  await H.seed();
  await H.call('/rest/v1/services', [{ id: 's1', sort_order: 1, is_active: true, title_ar: 'خدمات جنرال ميديا تك', description_ar: 'شحن سريع وأمن', icon_name: 'store', url: '/store' }]).catch(() => {});
  await H.call('/rest/v1/quick_links', [{ id: 'q1', sort_order: 1, is_active: true, title_ar: 'متجر جنرال ميديا تك', description_ar: 'شحن سريع وأمن', icon_name: 'store', url: '/store' }]);
  await news('2024-05-10T00:00:00Z');
  let r = await look();
  ok(/متجر جنرال ميديا تيك/.test(r.t) && !/ميديا تك(?![\u0600-\u06ff])/.test(r.t), 'الاسم «جنرال ميديا تيك» وين ما كان');
  ok(/شحن سريع وآمن/.test(r.t), '«سريع وآمن»');
  ok(!r.sec && !r.foot && r.br, 'خبر قديم بس ⇒ القسم ورابطه بالتذييل مخفيّين، والفروع ظاهرة');
  ok(r.over <= 1 && !r.errs.length, 'بلا طفح وبلا أخطاء ' + r.errs.slice(0, 1));
  await news(new Date().toISOString()); r = await look();
  ok(r.sec && r.foot && /وصول دفعة جديدة/.test(r.t), 'أوّل خبر جديد ⇒ رجع القسم ورابطه');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
