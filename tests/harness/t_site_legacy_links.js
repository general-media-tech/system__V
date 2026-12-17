// (B16/12 · الموقع الرسمي) روابط قديمة بجدول الموقع («/warranty» «/track» «/news/1» …) كانت ٤٠٤ على GitHub Pages ⇒ بتنترجم لصفحات النظام أو بتنشال
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const post = (p, b) => fetch('http://127.0.0.1:' + (process.env.MOCK_PORT || 8197) + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
(async () => {
  await H.seed();
  await post('/rest/v1/hero_slides', [{ id: 'h1', sort_order: 1, is_active: true, title_ar: 'ت', subtitle_ar: 'عنوان', description_ar: 'وصف', btn1_label_ar: 'كفالة', btn1_url: '/warranty', btn2_label_ar: 'مراكز', btn2_url: '/service-centers', bg_color: 'light' }]);
  await post('/rest/v1/quick_links', [{ id: 'q1', sort_order: 1, is_active: true, title_ar: 'تتبع', description_ar: 'د', icon_name: 'shipping', url: '/track' }, { id: 'q2', sort_order: 2, is_active: true, title_ar: 'متجر', description_ar: 'د', icon_name: 'store', url: 'https://general-media-tech.github.io/store/' }, { id: 'q3', sort_order: 3, is_active: true, title_ar: 'دعم', description_ar: 'د', icon_name: 'support', url: '/support' }]);
  await post('/rest/v1/nav_items', [{ id: 'n1', sort_order: 1, is_active: true, label_ar: 'الرئيسية', url: '/' }, { id: 'n2', sort_order: 2, is_active: true, label_ar: 'المنتجات', url: '/products' }, { id: 'n3', sort_order: 3, is_active: true, label_ar: 'عن الشركة', url: '/about' }]);
  await post('/rest/v1/news_cards', [{ id: 'w1', sort_order: 1, is_active: true, title_ar: 'خبر', description_ar: 'د', tag_ar: 'خبر', link_url: '/news/1' }]);
  const { browser, pg, errs } = await H.open('site.html', { w: 1366, h: 900, wait: 4500, mobile: false });
  const hrefs = await pg.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({ t: a.textContent.trim().replace(/\s+/g, ' ').slice(0, 20), h: a.getAttribute('href') })));
  const rooted = hrefs.filter(x => /^\/(?!\/)/.test(x.h));
  ok(!rooted.length, 'ولا رابط «/…» جذري (كلّها ٤٠٤ على GitHub Pages): ' + rooted.slice(0, 3).map(x => x.t + '⇒' + x.h).join(' · '));
  ok(!hrefs.some(x => /general-media-tech\.github\.io\/store\/?$/.test(x.h)), 'رابط المتجر القديم general-media-tech.github.io/store/ بطل');
  const map = Object.fromEntries(hrefs.map(x => [x.t, x.h]));
  ok(hrefs.some(x => x.t.startsWith('كفالة') && x.h === 'search.html'), '/warranty ⇒ search.html');
  ok(hrefs.some(x => x.t.startsWith('تتبع') && x.h === 'track_order.html'), '/track ⇒ track_order.html');
  ok(hrefs.some(x => x.t.startsWith('مراكز') && x.h === '#branches'), '/service-centers ⇒ #branches');
  ok(hrefs.some(x => x.t.startsWith('المنتجات') && x.h === 'store.html'), '/products ⇒ store.html');
  const news = await pg.evaluate(() => { const c = document.querySelector('#news-scroll .nc'); return c ? { tag: c.tagName, more: /اقرأ المزيد/.test(c.textContent) } : null; });
  ok(news && news.tag === 'DIV' && !news.more, 'بطاقة الخبر بلا رابط (/news/1 ما إلها صفحة) وبلا «اقرأ المزيد»');
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS: ' + real.slice(0, 1).join(''));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
