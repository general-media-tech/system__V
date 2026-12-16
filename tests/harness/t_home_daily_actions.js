// (HOME · B1980) إجراءات الرئيسية السريعة من الاستعمال الفعلي: الأدمن +٣ (نقل مخزون · فاتورة شراء · تقفيل) · الموظّف الـ٧ كما هي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  let o = await H.open('home.html', { init: H.ADMIN_INIT, w: 1366, h: 900, wait: 5000, mobile: false });
  const a = await o.pg.evaluate(() => [...document.querySelectorAll('.qa .qai')].map(x => ({ t: x.textContent.trim(), h: x.getAttribute('href'), svg: !!x.querySelector('svg') })));
  ok(a.length === 10, 'الأدمن: ١٠ إجراءات (' + a.length + ')');
  const g = t => a.find(x => x.t.indexOf(t) >= 0);
  ok(g('نقل مخزون') && /tab=stocktransfers/.test(g('نقل مخزون').h), 'نقل مخزون ⇐ تبويب النقل');
  ok(g('فاتورة شراء') && /^purchase\.html/.test(g('فاتورة شراء').h), 'فاتورة شراء ⇐ المشتريات');
  ok(g('تقفيل') && /tab=closings/.test(g('تقفيل').h), 'تقفيل ⇐ تبويب التقفيلات');
  ok(a.every(x => x.svg), 'كلّها بأيقونة');
  ok(a.map(x => x.t).slice(0, 4).join('|').indexOf('فاتورة') === 0, 'فاتورة أوّلاً');
  ok(a[a.length - 1].t.indexOf('كفالة') >= 0, 'كفالة آخر إجراء (قرار المالك: «حطها تحت»)');
  const ordA = await o.pg.evaluate(() => { const p = id => { const e = typeof id === 'string' ? document.querySelector(id) : id; return e ? e.getBoundingClientRect().top : 1e9; }; return { wait: p('#wait-slot'), kpi: p('.g.c4'), qa: p('.qa'), hero: p('.hero'), brain: p('.brain-entry') }; });
  ok(ordA.wait < ordA.kpi && ordA.kpi < ordA.qa && ordA.qa < ordA.hero && ordA.hero < ordA.brain, 'الأدمن: ينتظرك ⇐ أرقام ⇐ إجراءات ⇐ أكثر فرع ⇐ العقل ' + JSON.stringify(ordA));
  const cols = await o.pg.evaluate(() => getComputedStyle(document.querySelector('.qa')).gridTemplateColumns.split(' ').length);
  ok(cols === 5, 'شبكة ٥ أعمدة على الكمبيوتر (' + cols + ')');
  const real = o.errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await o.browser.close();
  o = await H.open('home.html', { init: H.STAFF_INIT, w: 1366, h: 900, wait: 5000, mobile: false });
  const s = await o.pg.evaluate(() => [...document.querySelectorAll('.qa .qai')].map(x => x.textContent.trim()));
  ok(s.length === 7 && !s.some(t => /نقل مخزون|فاتورة شراء|تقفيل/.test(t)), 'الموظّف: ٧ كما هي بلا إجراءات الأدمن (' + s.length + ')');
  const ordS = await o.pg.evaluate(() => { const p = sel => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().top : 1e9; }; return { qa: p('.qa'), kpi: p('.g.c4'), wait: p('#wait-slot') }; });
  ok(ordS.qa < ordS.kpi && ordS.kpi < ordS.wait, 'الموظّف: إجراءات ⇐ أرقام نقطته ⇐ ينتظرك ' + JSON.stringify(ordS));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
