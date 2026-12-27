// (WEB-X01…X06 · seq 2554) صفحات الزبون: عنوان رئيسي · تكبير · تسمية الحقول · أسماء الأزرار · وصف ورابط أساسي لغوغل · صفحة 404
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '..', '..'), B = 'https://general-media-tech.github.io/system__V/', rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), MAP = rd('sitemap.xml');
const EMO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, bad = e => e.filter(x => !/Failed to load|status of|AudioContext|favicon/.test(x));
(async () => {
  await H.seed();
  for (const f of ['track_order.html', 'search.html', 'hiring.html', 'store.html']) {
    const s = rd(f), g = (r) => (s.match(r) || [])[1] || '', d = g(/<meta name="description" content="([^"]*)"/), c = g(/<link rel="canonical" href="([^"]*)"/);
    ok(c === B + f && MAP.includes('<loc>' + c + '</loc>') && /<meta name="robots" content="index,follow/.test(s) && d.length > 30 && !EMO.test(d), f + ': وصف + رابط أساسي مطابق للخريطة');
    if (f !== 'store.html') ok(g(/og:title" content="([^"]*)"/) === g(/<title>([^<]*)</) && g(/og:description" content="([^"]*)"/) === d && !/user-scalable|maximum-scale/.test(s), f + ': بطاقة المشاركة مطابقة · والتكبير مسموح');
  }
  const st = rd('store.html').replace(/<!--[\s\S]*?-->/g, ''); let n = 0, miss = 0;
  for (let i = st.indexOf('<img'); i >= 0; i = st.indexOf('<img', i + 4)) { let d = 0, j = i; for (; j < st.length; j++) { if (st.startsWith('${', j)) { d++; j++; continue; } if (st[j] === '}' && d) d--; if (st[j] === '>' && !d && st[j - 1] !== '=') break; } n++; if (!/\balt=/.test(st.slice(i, j))) miss++; }
  ok(n > 15 && !miss, 'المتجر: ولا صورة بلا نصّ بديل (' + n + ')');
  /* (ORD-F57) مسموح سكربت واحد بس: تحويل رابط التتبّع القديم لصفحة التتبّع على موقعنا — أيّ سكربت غيره بيفشّل */
  const redirect = /<script>\s*\/\* \(ORD-F57\)[^*]*\*\/\s*if \(\/\\\/track_order[^\n]*location\.replace\('https:\/\/general-media-tech\.github\.io\/system__V\/track_order\.html' \+ location\.search\);\s*<\/script>/;
  ok(redirect.test(rd('404.html')), '404: تحويل رابط التتبّع القديم لصفحتنا (ORD-F57)');
  const E = rd('404.html').replace(redirect, '');
  ok(/<html lang="ar" dir="rtl">/.test(E) && /noindex/.test(E) && !/<script|@import|prefers-color-scheme/.test(E) && !EMO.test(E) && !MAP.includes('404.html'), '404: عربية ثابتة وخارج الخريطة');
  const L = [...E.matchAll(/(?:href|src)="([^"]*)"/g)].map(m => m[1]); ok(L.length === 6 && L.every(u => u.startsWith(B) && fs.existsSync(path.join(ROOT, u.slice(B.length)))), '404: كلّ الروابط كاملة وصفحاتها موجودة');
  const go = async (u, o, fn) => { const x = await H.open(u, Object.assign({ w: 390, h: 844, wait: 2500 }, o)); const r = await fn(x.pg); r.e = bad(x.errs); r.over = await x.pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); await x.browser.close(); return r; };
  let r = await go('404.html', { w: 360, wait: 600 }, pg => pg.evaluate(() => ({ h: document.querySelector('h1').textContent, b: getComputedStyle(document.body).backgroundColor, m: Math.min(...[...document.querySelectorAll('nav a')].map(a => a.offsetHeight)) })));
  ok(r.h === 'الصفحة غير موجودة' && r.b === 'rgb(255, 255, 255)' && r.m >= 44 && r.over <= 0, '404: بتنعرض صحّ عالموبايل');
  for (const [u, k] of [['track_order.html', 't'], ['search.html', 's']]) {
    r = await go(u, {}, pg => pg.evaluate(k => { const l = document.querySelector('label[for="searchInput"]'), o = { l: !!l && l.control === document.getElementById('searchInput'), b: document.getElementById('searchBtn').getAttribute('aria-label') }; if (k === 's') { const m = document.getElementById('warrantyTypesModal'); openWarrantyModal(); o.o = !m.classList.contains('hidden'); closeWarrantyModal(); o.c = m.classList.contains('hidden'); o.t = document.getElementById(m.getAttribute('aria-labelledby')).textContent.trim(); o.x = !!m.querySelector('button[aria-label="إغلاق"]'); } return o; }, k));
    ok(r.l && r.b && r.over <= 0 && !r.e.length && (k === 't' || (r.o && r.c && r.x && r.t === 'أنواع الكفالات')), u + ': الحقل والأزرار إلهم أسماء ' + JSON.stringify(r));
  }
  r = await go('hiring.html', { w: 1100 }, pg => pg.evaluate(() => { const T = new Set(), B = [], R = []; STEPS.forEach(s => { let h; try { h = stepHtml(s); } catch (e) { return; } T.add(s.type); const d = new DOMParser().parseFromString(h, 'text/html'); d.querySelectorAll('input:not([type=file]):not([type=hidden]),select,textarea').forEach(e => { const a = e.getAttribute('aria-labelledby'); if (!((e.id && d.querySelector('label[for="' + e.id + '"]')) || (a && d.getElementById(a)) || e.getAttribute('aria-label'))) B.push(s.id + ':' + e.id); if (s.required && ['text', 'number', 'select', 'textarea'].includes(s.type) && e.getAttribute('aria-required') !== 'true') R.push(s.id); }); }); return { n: T.size, B, R }; }));
  ok(r.n >= 8 && !r.B.length && !r.R.length && !r.e.length, 'التوظيف: كلّ حقل مربوط بسؤاله ' + JSON.stringify(r));
  await H.call('/rest/v1/hero_slides', [1, 2].map(i => ({ id: 'h' + i, sort_order: i, is_active: true, title_ar: 'ت' + i, subtitle_ar: 'عنوان ' + i, description_ar: 'وصف', btn1_label_ar: 'كفالة', btn1_url: '/warranty', bg_color: 'light' })));
  const idx = pg => pg.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(e => e.classList.contains('on')));
  const site = mode => go('site.html', { w: 1280, wait: 1500 }, async pg => { if (mode === 'rm') { await pg.emulateMedia({ reducedMotion: 'reduce' }); await pg.reload(); await pg.waitForTimeout(2000); } else await pg.waitForTimeout(500);
    const o = await pg.evaluate(() => ({ h: document.querySelectorAll('main#main > h1').length === 1 && document.querySelectorAll('h1').length === 1, t: document.getElementById('main').tabIndex })); if (mode === 'free') { await pg.keyboard.press('Tab'); o.w = await pg.evaluate(() => document.activeElement.className === 'sr' ? document.activeElement.offsetWidth : 0); await pg.evaluate(() => document.activeElement.blur()); }
    if (mode === 'focus') await pg.evaluate(() => document.querySelector('.h-dot').focus()); o.a = await idx(pg); await pg.waitForTimeout(7300); o.b = await idx(pg); return o; });
  const [f, rm, fo] = await Promise.all([site('free'), site('rm'), site('focus')]);
  ok(f.h && f.t === -1 && f.w > 50 && !f.e.length, 'الموقع: عنوان رئيسي واحد · «تخطّي» بيبيّن ' + f.w); ok(f.a !== f.b, 'الشرائح بتدور عادي (ضابط)'); ok(rm.a === rm.b && fo.a === fo.b, '«تقليل الحركة» أو التركيز ⇒ ما بتدور');
  ok((rd('site.html').match(/aria-pressed="' \+/g) || []).length === 2, 'أزرار الفروع/الوكلاء إلها حالة');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
