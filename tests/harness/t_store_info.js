// (STO-F61 · seq A1727 «لازم يكون عندنا هيك شي بالمتجر … وحتى الضمان») صفحة «التوصيل والكفالة والتواصل»
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const INIT = `try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));}catch(e){}`;
(async () => {
  const gu = fs.readFileSync(path.join(__dirname, '../../guarantee.html'), 'utf8'), src = fs.readFileSync(path.join(__dirname, '../../gmt-store-info.js'), 'utf8');
  const blk = gu.slice(gu.indexOf('const coverageTexts = {')); const terms = [...blk.slice(0, blk.indexOf('};')).matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]);
  ok(terms.length === 12 && terms.every(t => src.includes("'" + t + "'")), 'شروط الكفالة مطابقة حرفياً لـguarantee.html (' + terms.length + ' شرط)');
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00Z', categories: [{ id: 'c1', name: 'عام', order: 1 }], products: [{ id: 'p1', name: 'منتج', price: 100, category_id: 'c1', images: [H.BASE + 'logo.jpg'], stock: 3 }], banners: [], offers: [] }]);
  const state = pg => pg.evaluate(() => { const m = document.getElementById('gmt-store-info'); if (!m) return null; const b = m.querySelector('.gmt-modal-box') || m; return { keys: [...m.querySelectorAll('[data-info]')].map(d => d.dataset.info).join(), open: [...m.querySelectorAll('[data-info][open]')].map(d => d.dataset.info).join(), txt: m.textContent, over: b.scrollWidth > b.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1, html: !!m.querySelector('img,script') }; });
  // ① بلا نصّ إرجاع ⇒ القسم مخفي
  const o = await H.open('store.html#info', { init: INIT, w: 390, h: 844, mobile: true, wait: 4500 }), pg = o.pg; let s = await state(pg);
  ok(s && s.keys === 'delivery,warranty,contact' && s.open === 'delivery', '① الرابط store.html#info بيفتحها · الإرجاع مخفي لأنّو ما إله نصّ: ' + (s && s.keys));
  ok(s && /رسم الطلب 2/.test(s.txt) && !s.over, '① رسم الطلب من حساب السلّة نفسه (2$) وبلا تمرير أفقي على الهاتف');
  await pg.evaluate(() => { const x = document.querySelector('#gmt-store-info .gmt-modal-x'); x.click(); }); await pg.waitForTimeout(500);
  ok(!(await state(pg)), '① الإغلاق بيسكّرها');
  ok(await pg.evaluate(() => [...document.querySelectorAll('#app-sidebar a')].some(a => /التوصيل والكفالة/.test(a.textContent))), '① موجودة بقائمة المتجر');
  await pg.evaluate(() => { const c = document.querySelector('#gmt-store-info'); openSidebar(); [...document.querySelectorAll('#app-sidebar a')].find(a => /التوصيل والكفالة/.test(a.textContent)).click(); }); await pg.waitForTimeout(1200);
  ok(!!(await state(pg)), '① والضغط عليها من القائمة بيفتحها');
  ok(await pg.evaluate(() => { const a = document.querySelector('#gmt-store-info [data-repair]'); return !!a && /repair\.html\?from=store/.test(a.href); }), '(seq 2892) طلب الصيانة بقسم الكفالة');
  await pg.evaluate(() => { document.querySelector('#gmt-store-info .gmt-modal-x').click(); openSidebar(); }); await pg.waitForTimeout(700); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/st-side.png' });
  await Promise.all([pg.waitForURL(/repair\.html\?from=store/, { timeout: 9000 }), pg.click('#sidebar-repair-link')]); await pg.waitForTimeout(800); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/st-rep.png' });
  ok(await pg.evaluate(() => { const b = document.getElementById('rp-back'); return b.textContent === 'المتجر' && /store\.html$/.test(b.href); }), '(seq 2892) من قائمة المتجر ⇒ صفحة الصيانة، والرجوع للمتجر'); await o.browser.close();
  // ② الإدارة بتكتب النصّ
  const a = await H.open('admin_store.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
  await a.pg.evaluate(() => switchTab('branches')); await a.pg.waitForTimeout(900);
  await a.pg.fill('#si-returns', 'شرط أول تجريبي\n<img src=x onerror=window.__x=1> شرط تاني'); await a.pg.click('#si-save'); await a.pg.waitForTimeout(900);
  ok(/انحفظ/.test(await a.pg.textContent('#si-msg')), '② الحفظ من إدارة المتجر: ' + await a.pg.textContent('#si-msg')); await a.browser.close();
  // ③ الزبون بيشوفه كنصّ
  const o3 = await H.open('store.html#info=returns', { init: INIT, w: 1366, h: 800, wait: 4500 }); s = await state(o3.pg);
  ok(s && s.keys === 'delivery,warranty,returns,contact' && s.open === 'returns' && /شرط أول تجريبي/.test(s.txt), '③ قسم الإرجاع ظهر، والرابط المباشر بيفتح عليه');
  ok(s && !s.html && !(await o3.pg.evaluate(() => window.__x)) && !s.over, '③ النصّ بينعرض كنصّ (ما بينفّذ HTML)');
  // ④ (STO-F82) الجدول من نفس الخانة + «لماذا تشتري منّا»
  await H.call('/rest/v1/gmt_settings?key=eq.store_info', { value: JSON.stringify({ returns: 'الحالة | المدّة | أجور الشحن\nمعيب | 48 ساعة | علينا\nغيّرت رأيك <b>x</b> | 3 أيام | على الزبون\nشرط عادي تحت الجدول' }) }, 'PATCH');
  const o4 = await H.open('store.html', { init: INIT, w: 390, h: 844, mobile: true, wait: 4500 }), q = o4.pg;
  const w = await q.evaluate(() => { const s = document.getElementById('why-slot'); return { n: [...s.querySelectorAll('[data-why]')].map(b => b.dataset.why).join(), h: s.hidden, t: s.innerText, over: document.documentElement.scrollWidth - innerWidth, a: [...s.querySelectorAll('button')].every(b => b.offsetHeight >= 44) }; });
  ok(!w.h && w.n === 'warranty,search.html,delivery,returns' && /موزّع Canon في سوريا/.test(w.t) && w.over <= 0 && w.a, '④ «لماذا تشتري منّا» ٤ بطاقات بلا سحب جانبي: ' + w.n);
  await q.evaluate(() => document.querySelector('[data-why=returns]').click()); await q.waitForTimeout(1300);
  const rt = await q.evaluate(() => { const d = document.querySelector('#gmt-store-info [data-info=returns]'); return { open: d.open, tr: d.querySelectorAll('tr').length, th: d.querySelectorAll('tr:first-child th').length, li: [...d.querySelectorAll('li')].map(x => x.innerText).join(), b: d.querySelectorAll('td b,th b').length, over: document.documentElement.scrollWidth - innerWidth }; });
  ok(rt.open && rt.tr === 3 && rt.th === 3 && rt.li === 'شرط عادي تحت الجدول' && !rt.b && rt.over <= 0, '④ البطاقة بتفتح الإرجاع: جدول ٣ أعمدة والشرط العادي تحته ' + JSON.stringify(rt));
  o3.errs.push(...o4.errs); await o4.browser.close();
  const er = o.errs.concat(o3.errs).filter(e => !/favicon|status of|Failed to load|AudioContext/.test(e)); ok(!er.length, 'لا أخطاء JS ' + er.slice(0, 2).join(' / '));
  await o3.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
