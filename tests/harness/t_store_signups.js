// (seq B1317 · TASK-B0620 · STO-F11) «لما بسجل دخول بيطلع عندنا في شاشه … نراسل الزبون … كليشه مثل تبعيت الاوردرات»
// زبائن_المتجر.html: المسجّلين الأحدث فوق · «جديد» لحتى نتواصل · «💬 واتساب» برقمه (963…) وبالكليشة (الاسم + الكوبون وصلاحيته) ⇐ بينعلّم «تواصلنا» + سجلّ
// · تعديل الكليشة بينحفظ بـgmt_settings · الكوبون المستعمل ما بينذكر بالرسالة · بحث
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const fut = new Date(Date.now() + 5 * 864e5).toISOString();
  await H.call('/rest/v1/gmt_customers', [
    { id: 7001, name: 'رنا الأحمد', phone: '0966111222', city: 'حلب', source: 'store_signup', signup_at: '2026-12-02T10:00:00Z', signup_coupon: 'W-AAA111' },
    { id: 7002, name: 'سامي', phone: '0944555666', city: 'دمشق', source: 'store_signup', signup_at: '2026-12-02T12:00:00Z', signup_coupon: 'W-BBB222' },
    { id: 7003, name: 'زبون كاشير قديم', phone: '0933000000' }]);
  await H.call('/rest/v1/gmt_coupons', [{ code: 'W-AAA111', kind: 'welcome', is_used: false, expires_at: fut }, { code: 'W-BBB222', kind: 'welcome', is_used: true, expires_at: fut }]);
  const { browser, pg, errs } = await H.open('زبائن_المتجر.html', { init: H.ADMIN_INIT + ';window.__opened=[];window.open=(u)=>{window.__opened.push(u);return null;};', wait: 4000 });
  const rows = await pg.evaluate(() => [...document.querySelectorAll('[data-sg-row]')].map(r => r.innerText.replace(/\s+/g, ' ')));
  ok(rows.length === 2 && /سامي/.test(rows[0]) && /رنا/.test(rows[1]), 'المسجّلين بالمتجر بس (مو زبائن الكاشير) · الأحدث فوق: ' + rows.map(r => r.slice(0, 12)).join(' | '));
  ok(rows.every(r => /جديد/.test(r)) && /W-AAA111/.test(rows[1]) && /حلب/.test(rows[1]), 'كلّ واحد «جديد» + كوبونه + مدينته');
  /* (seq A2 · 24 ك1) الحفظ فشل ⇐ ما بينعلّم «تواصلنا» */
  await pg.route(/\/gmt_customers\?id=eq\./, r => r.request().method() === 'PATCH' ? r.fulfill({ status: 503, body: '{}' }) : r.fallback());
  await pg.click('[data-sg-done="7001"]'); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => /ما انحفظت/.test(document.getElementById('msg').textContent) && document.querySelectorAll('[data-sg-row]').length === 2), 'الحفظ فشل ⇐ بيقولها والزبون بيضلّ «جديد»');
  await pg.unroute(/\/gmt_customers\?id=eq\./);
  await pg.click('[data-sg-wa="7001"]'); await pg.waitForTimeout(800);
  const u = await pg.evaluate(() => window.__opened[0] || '');
  const txt = decodeURIComponent((u.split('text=')[1] || ''));
  ok(/^https:\/\/wa\.me\/963966111222\?/.test(u), '«💬 واتساب» ⇐ رقمه الدولي 963966111222');
  ok(/مرحباً رنا الأحمد/.test(txt) && /W-AAA111/.test(txt) && /صالح حتى/.test(txt) && /store\.html/.test(txt), 'الكليشة: الاسم + الكوبون وصلاحيته + رابط المتجر');
  let db = await H.call('/__dump');
  const c1 = (db.gmt_customers || []).find(c => c.id === 7001);
  ok(c1 && c1.contacted_at && c1.contacted_by, 'بعد المراسلة ⇐ «تواصلنا» بالقاعدة (مين ووقتيش)');
  ok((db.gmt_audit || []).some(a => a.action === 'signup_contact'), 'المراسلة بتنسجّل بسجلّ التدقيق');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-sg-row]').length === 1), 'فلتر «ما تواصلنا معهم» ⇐ بيختفي اللي تواصلنا معه');
  await pg.click('[data-sg-wa="7002"]'); await pg.waitForTimeout(600);
  const t2 = decodeURIComponent(((await pg.evaluate(() => window.__opened[1] || '')).split('text=')[1] || ''));
  ok(/مرحباً سامي/.test(t2) && !/W-BBB222/.test(t2), 'كوبون مستعمل ⇐ ما بينذكر بالرسالة');
  await pg.click('[data-sg-tpl]'); await pg.fill('#tpl', 'أهلاً {الاسم} من {المدينة} — {الكوبون}'); await pg.click('[data-sg-tpl-save]'); await pg.waitForTimeout(600);
  db = await H.call('/__dump');
  ok(((db.gmt_settings || []).find(r => r.key === 'store_signup_msg') || {}).value === 'أهلاً {الاسم} من {المدينة} — {الكوبون}', 'تعديل الكليشة بينحفظ (gmt_settings.store_signup_msg)');
  await pg.click('#seg [data-f="all"]'); await pg.fill('#q', 'دمشق'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-sg-row]').length === 1 && /سامي/.test(document.querySelector('[data-sg-row]').innerText)), 'البحث بالمدينة');
  ok(!errs.filter(e => !/favicon|404|Failed to load resource|net::/i.test(e)).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
