// (WEB-D05) «خدماتنا» و«روابط سريعة» قسم واحد: كلّ وجهة مرّة وحدة · ولا بند بيضيع من الجدولين · (WEB-F01) بانر بلا صورة ما بيطلع فاضي ولا مكسور
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const OUT = process.env.SHOT_DIR || '';
const row = (i, o) => Object.assign({ sort_order: i + 1, is_active: true, icon_name: 'store' }, o);
/* نفس صفوف قاعدة الموقع الحيّة (٢٦ ك١) + بند مضاف من الإدارة بكلّ جدول */
const SVC = ['مراكز الخدمة|/service-centers', 'دعم فني مباشر|/support', 'كوبونات وعروض|/offers', 'تتبع الشحنات|/track', 'ضمان وكفالة|/warranty', 'تتبع طلباتك|/orders', 'المتجر الإلكتروني|https://general-media-tech.github.io/store/', 'طلب صيانة|repair.html'];
const QL = ['المتجر الإلكتروني|https://general-media-tech.github.io/store/|تسوق منتجات كانون الأصلية', 'تتبع طلباتك|/orders|تابع طلباتك بسهولة', 'تصفح كفالتك|/warranty|تحقق من حالة ضمان منتجك', 'تتبع الشحنات|/track|معرفة موقع شحنتك',
  'مراكز الخدمة|/service-centers|اعثر على أقرب مركز معتمد', 'الدعم الفني|/support|تواصل مع فريق الدعم المعتمد', 'كوبونات وعروض|/offers|احدث العروض والخصومات', 'الأسئلة الشائعة|/faq|إجابات لاستفساراتك', 'التوظيف|hiring.html|انضم إلينا'];
const read = pg => pg.evaluate(() => {
  const t = [...document.querySelectorAll('#svc-grid > *')];
  return { n: t.length, hrefs: t.map(e => (e.getAttribute('href') || '').replace(/\?.*$/, '')), titles: t.map(e => e.querySelector('b').textContent), text: document.getElementById('svc-grid').textContent,
    cols: new Set(t.map(e => Math.round(e.getBoundingClientRect().left))).size, over: document.documentElement.scrollWidth - innerWidth,
    old: !!document.querySelector('#ql-sec, #ql-grid') || /روابط سريعة/.test(document.querySelector('main') ? document.querySelector('main').textContent : ''),
    repair: !!document.querySelector('#footer a[href="repair.html"]') };
});
const shot = async (pg, name) => { if (!OUT) return; await pg.evaluate(() => document.querySelectorAll('.rev').forEach(e => e.classList.add('in'))); await pg.waitForTimeout(700); await (await pg.$('#svc-sec')).screenshot({ path: OUT + '/' + name + '.png' }); };
(async () => {
  await H.seed();
  await H.call('/rest/v1/service_cards', SVC.map((x, i) => { const [l, u] = x.split('|'); return row(i, { id: 's' + i, label_ar: l, url: u }); }));
  await H.call('/rest/v1/quick_links', QL.map((x, i) => { const [l, u, d] = x.split('|'); return row(i, { id: 'q' + i, title_ar: l, url: u, description_ar: d }); }));
  for (const [w, h, mob, name, cols] of [[390, 844, true, 'mobile', 1], [1366, 900, false, 'desktop', 3]]) {
    const { browser, pg, errs } = await H.open('site.html', { w, h, mobile: mob, wait: 4500 });
    const r = await read(pg);
    const dest = r.hrefs.map(x => /wa\.me/.test(x) ? 'wa' : x);
    ok(r.n === 7 && new Set(dest).size === 7, name + ': ٧ وجهات، كلّ وحدة مرّة ' + JSON.stringify(dest));
    ok(['store.html', 'track_order.html', 'search.html', '#branches', 'wa', 'hiring.html', 'repair.html'].every(d => dest.includes(d)), name + ': ولا وجهة ضاعت');
    ok(['المتجر الإلكتروني', 'تتبع طلباتك', 'مراكز الخدمة', 'كوبونات وعروض', 'تتبع الشحنات', 'الأسئلة الشائعة', 'التوظيف', 'طلب صيانة'].every(t => r.text.includes(t)), name + ': عناوين الجدولين ظاهرة (منها المضاف من الإدارة)');
    ok(!r.old && r.repair, name + ': قسم «روابط سريعة» انشال، ورابط طلب الصيانة باقٍ');
    ok(r.cols === cols && r.over <= 1, name + ': ' + cols + ' عمود وبلا تمرير أفقي (' + r.cols + '/' + r.over + ')');
    ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(r.text) && !errs.filter(e => !/Failed to load|favicon|404/.test(e)).length, name + ': بلا رموز تعبيرية وبلا أخطاء');
    await shot(pg, 'svc_' + name); await browser.close();
  }
  /* WEB-F01: بلا رابط صورة · فراغ · رابط معطوب ⇒ ما بينرسم · وإذا ما بقي شي الشريط بينخفي */
  await H.call('/rest/v1/banners', [row(0, { slot: 'bottom', image_url: 'gmt-icon-192.png' }), row(1, { slot: 'bottom', image_url: null }), row(2, { slot: 'bottom', image_url: '   ' }), row(3, { slot: 'bottom', image_url: 'no-such-banner.jpg' }),
    row(0, { slot: 'top', image_url: 'no-such-top.jpg' }), row(1, { slot: 'top', image_url: '' })]);
  const b = await H.open('site.html', { w: 390, h: 844, mobile: true, wait: 5000 });
  await b.pg.evaluate(() => document.querySelectorAll('.bn img').forEach(i => i.loading = 'eager')); await b.pg.waitForTimeout(1500);
  const r = await b.pg.evaluate(() => ({ bot: [...document.querySelectorAll('#banner-bottom img')].map(i => i.naturalWidth), dots: document.querySelectorAll('#bnr-bot-dots i').length,
    botShown: getComputedStyle(document.getElementById('banner-bottom')).display, top: getComputedStyle(document.getElementById('banner-top')).display }));
  ok(r.bot.length === 1 && r.bot[0] > 0 && !r.dots && r.botShown !== 'none', 'السفلي: البانر السليم بس ' + JSON.stringify(r.bot));
  ok(r.top === 'none', 'العلوي بلا صورة صالحة ⇒ مخفي');
  await b.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
