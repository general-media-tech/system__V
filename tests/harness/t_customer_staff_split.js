// (ADMIN-F04e · المالك seq 637 «نفصل المتجر او صفحات الزبون … عن صفحات التطبيق اللي للموظفين» — الخيار ب: نفس الرابط، والزبون ما بتنفتح إله صفحة موظّفين أبداً)
// ① كلّ صفحة بالجذر مصنّفة (GMTTools.pageKind) · الداخلية فيها الحارس · القوائم القديمة ما بتناقض القائمة الوحيدة
// ② زائر بلا جلسة: كلّ صفحة موظّفين/إدارة ⇒ بوّابة دخول وبس (ولا أداة ظاهرة) · ③ صفحات الزبون ووجوه الزبون (كفالة ?w= · أماكن ?public=1) مفتوحة
// ④ الموظّف والأدمن متل ما كانوا · ⑤ الدخول بيرجّعه لنفس الرابط
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '..', '..'), src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const VISITOR = 'window.print=()=>{};window.open=()=>null;';
global.window = globalThis; if (!global.document) global.document = { readyState: 'loading', addEventListener() {}, documentElement: {}, createElement: () => ({}) };
require('../../gmt-tools.js'); const T = window.GMTTools;
const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
const kinds = {}; files.forEach(f => { const k = T.pageKind(f, ''); (kinds[k] = kinds[k] || []).push(f); });

/* حالة الشاشة للزائر: البوّابة ظاهرة؟ وفي شي تاني ظاهر؟ */
const look = pg => pg.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.01; };
  const L = document.getElementById('gmt-lock');
  return { lock: !!L && vis(L) && !!L.querySelector('button[data-lk]'), /* .gmtask-ov = نافذة سؤال «دخول الإدارة» نفسها (في صفحات بتفتحها لحالها) — مسموحة بس إذا فيها كلمة سرّ */
    other: [...document.body.children].filter(e => e !== L && !(e.classList.contains('gmtask-ov') && e.querySelector('input[type=password]')) && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName) && vis(e)).map(e => e.tagName + '#' + e.id).slice(0, 4),
    txt: document.body.innerText.replace(/\s+/g, ' ').trim(), pw: [...document.querySelectorAll('input[type=password]')].some(vis) };
});
async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const x = list[i++]; try { await fn(x); } catch (e) { ok(false, x + ': ' + String(e.message || e).slice(0, 160)); } } })); }

(async () => {
  // ① التصنيف
  ok(!kinds[null], 'كلّ صفحة بالجذر مصنّفة (زبون/موظّف/إدارة/بوّابة)' + (kinds[null] ? ' — ناقصة: ' + kinds[null].join(' · ') + ' ⇐ ضيفها بسجلّ gmt-tools.js أو PAGE_KIND' : ': ' + Object.entries(kinds).map(([k, v]) => k + ' ' + v.length).join(' · ')));
  ok(T.pageKind('صفحة_جديدة_بلا_تصنيف.html', '') === null, 'مضادّ: صفحة مو مسجّلة ⇒ null (الفحص فوق بيمسكها)');
  const inner = [].concat(kinds.staff || [], kinds.admin || []);
  const noGuard = inner.filter(f => { const s = src(f), a = s.search(/<script[^>]+src="gmt-tools\.js/), b = s.search(/<script[^>]+src="gmt-account\.js/); return a < 0 || b < 0 || a > b || /<script[^>]+src="gmt-(tools|account)\.js[^>]*(defer|async)/.test(s) || /GMT_NO_GUARD/.test(s); });
  ok(inner.length > 50 && !noGuard.length, 'كلّ صفحة داخلية (' + inner.length + ') بتحمّل السجلّ ثمّ الحارس بلا تأجيل' + (noGuard.length ? ' — ناقصة: ' + noGuard.join(' · ') : ''));
  const cv = src('gmt-core.js').match(/if \(\/\^\(([a-z_|]+)\)\\\.html\$\/\.test\(f\)\) return true;/);
  const cust = f => T.isCustomerPage(f, '');
  ok(cv && cv[1].split('|').every(x => cust(x + '.html')) && T.isCustomerPage('guarantee.html', '?w=W1') && !T.isCustomerPage('guarantee.html', '?w=') && !T.isCustomerPage('guarantee.html', '?prefill=1'), 'customerView بـgmt-core ما بيناقض القائمة: ' + (cv && cv[1]));
  const br = src('gmt-brain.js'), bl = JSON.parse(br.match(/CUSTOMER_PAGES = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  ok(bl.every(cust), 'قائمة العقل (CUSTOMER_PAGES) ما بتناقض القائمة الوحيدة: ' + bl.length);

  await H.seed();
  await H.call('/rest/v1/warranties', [{ short_id: 'W300', customer_name: 'سامي', product_name: 'Canon EOS R50', serial_no: 'SN-1', status: 'active', expiry_date: '2027-10-01', purchase_date: '2026-10-01', warranty_type: 'standard', activated_at: '2026-10-02' }]);
  // ② الزائر على الداخلية — وكمان صفحات «بوّابة» (إلها دخولها)
  const bad = [];
  await pool(inner, 10, async f => {
    const r = await H.open(encodeURIComponent(f), { init: VISITOR, w: 390, h: 844, wait: 2800 }), s = await look(r.pg); await r.browser.close();
    if (!s.lock || s.other.length || s.txt.length > 420 || !/زبون؟/.test(s.txt)) bad.push(f + ' ' + JSON.stringify({ l: s.lock, o: s.other, t: s.txt.slice(0, 60) }));
  });
  ok(!bad.length, 'زائر: ' + inner.length + ' صفحة داخلية ⇒ بوّابة الدخول لحالها (بلا أيّ أداة) + روابط الزبون' + (bad.length ? ' — ' + bad.join(' | ') : ''));
  await pool(['home.html', 'pos.html'], 2, async f => {
    const r = await H.open(f, { init: VISITOR, w: 390, h: 844, wait: 4500 }), s = await look(r.pg);
    const tools = await r.pg.evaluate(() => [...document.querySelectorAll('a[href]')].filter(a => a.offsetParent && /(orders|inventory|admin_pos|purchase|sales_log)\.html/.test(a.getAttribute('href'))).length);
    ok(!s.lock && !tools && (f === 'pos.html' ? /اختر فرعك/.test(s.txt) : s.pw), f + ': شاشة دخولها هي — بلا أدوات'); await r.browser.close();
  });
  // ③ الزبون
  await pool([...kinds.customer, 'guarantee.html?w=W300', 'أماكن_الوصول.html?public=1'], 4, async u => {
    const [f, q] = u.split('?'), r = await H.open(encodeURIComponent(f) + (q ? '?' + q : ''), { init: VISITOR, w: 390, h: 844, wait: 4500 }), s = await look(r.pg);
    ok(!s.lock && !(await r.pg.evaluate(() => document.documentElement.classList.contains('gmt-locked'))) && s.txt.length > 60, 'زبون: ' + u + ' مفتوحة'); await r.browser.close();
  });
  // ④ الموظّف/الأدمن بلا قفل · جلسة فاضية = زائر
  for (const [nm, init, list] of [['موظّف', H.STAFF_INIT, ['orders.html', 'inventory.html', 'المنتجات.html', 'plan.html', 'guarantee.html']], ['أدمن', H.ADMIN_INIT + "try{localStorage.removeItem('gmt_session')}catch(_){}", ['orders.html', 'admin_pos.html', 'sales_log.html']]])
    await pool(list, 4, async f => { const r = await H.open(encodeURIComponent(f), { init, w: 1366, h: 850, mobile: false, wait: 3500 }); ok(!(await look(r.pg)).lock, nm + ': ' + f + ' بلا بوّابة'); await r.browser.close(); });
  let r = await H.open('orders.html', { init: "try{localStorage.setItem('gmt_session','{}')}catch(_){}", wait: 2500 }); ok((await look(r.pg)).lock, 'جلسة فاضية {} = زائر'); await r.browser.close();
  // الرابط بلا «.html» = نفس الصفحة
  r = await H.open('__none__', { init: VISITOR, wait: 50 });
  await r.ctx.route(/\/(orders|admin_pos)$/, x => x.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: src(x.request().url().split('/').pop() + '.html') }));
  for (const p of ['orders', 'admin_pos']) { await r.pg.goto(H.BASE + p, { waitUntil: 'domcontentloaded' }); await r.pg.waitForTimeout(3000); ok((await look(r.pg)).lock, 'رابط مختصر «' + p + '» ⇒ نفس البوّابة'); }
  await r.browser.close();
  // ⑤ الدخول بيرجّع لنفس الرابط
  r = await H.open('orders.html?tab=inbound', { init: VISITOR + "try{localStorage.setItem('gmt_whatsnew_seen','999999');localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()))}catch(_){}", w: 390, h: 844, wait: 3000 });
  if (process.env.SHOTS) await r.pg.screenshot({ path: process.env.SHOTS + '/gate_390.png' });
  const nav = []; r.pg.on('request', q => { if (q.isNavigationRequest() && q.frame() === r.pg.mainFrame()) nav.push(q.url().split('/').pop()); });   /* الأوردرات بتنضّف ?tab= من الشريط بعد ما تقراه ⇒ منفحص الطلب نفسه */
  await r.pg.click('#gmt-lock [data-lk="login"]'); await r.pg.waitForSelector('#f-user', { timeout: 15000 });
  await r.pg.waitForTimeout(1500); await r.pg.fill('#f-user', 'samer'); await r.pg.fill('#f-pw', '1234'); await r.pg.press('#f-pw', 'Enter');
  await r.pg.waitForURL(/orders\.html/, { timeout: 15000 }).catch(() => {}); await r.pg.waitForTimeout(2500);
  ok(nav.join(' ⇐ ') === 'home.html ⇐ orders.html?tab=inbound' && /orders\.html/.test(r.pg.url()) && !(await look(r.pg)).lock, 'سجّل دخوله ⇒ رجع لنفس رابط الأوردرات مفتوح: ' + nav.join(' ⇐ '));
  ok(await r.pg.evaluate(() => !sessionStorage.getItem('gmt_after_login')), 'الرجوع مرّة وحدة (بعدها الرئيسية عادية)');
  await r.pg.evaluate(() => sessionStorage.setItem('gmt_after_login', JSON.stringify({ f: 'https://evil.example/x.html', q: '', at: Date.now() })));
  ok(await r.pg.evaluate(() => GMTPerm.returnTo() === ''), 'رابط رجوع غريب ⇒ بينتجاهل'); await r.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
