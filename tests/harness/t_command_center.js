// seq B1587 — «مركز قيادة المشروع»: (١) المولّد بيقرا مصادر الحقيقة (لا أرقام باليد) · (٢) الصفحة بتفتح بكلّ تبويب بلا أخطاء
// ولا تمرير أفقي (هاتف + لابتوب) · (٣) الرسائل بنصّها الحرفي بتنفتح من الأرشيف · (٤) فشل التحميل ≠ فاضي (رسالة + إعادة محاولة)
// · (٥) التبويب بالرابط (#) ⇒ زرّ الرجوع بيرجع للتبويب السابق.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = require('./h.js');
const ROOT = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };

cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_build.py')], { stdio: 'inherit' });
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'command_center.json'), 'utf8'));
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'command_center_messages.json'), 'utf8')).messages;
ok(D.tools.length >= 20 && D.tools.every(t => t.code && t.items.length), '(١) كلّ أداة من «حسب الأداة» إلها بنود: ' + D.tools.length);
ok(D.tools.every(t => t.session === 'A' || t.session === 'B'), '(١ب) كلّ أداة إلها جلسة من جدول التقسيم');
const W = D.tools.reduce((a, t) => a + t.weight, 0), Dn = D.tools.reduce((a, t) => a + t.done_weight, 0);
ok(Math.abs(D.kpi.overall_progress - Math.round(1000 * Dn / W) / 10) < 0.11, '(١ج) النسبة العامة موزونة = ' + D.kpi.overall_progress + '%');
ok(D.tools.every(t => t.items.every(i => i.status !== 'cancelled' || true)) && D.kpi.items === D.tools.reduce((a, t) => a + t.items.length, 0), '(١د) عدد البنود = مجموع بنود الأدوات');
ok(M.length > 1000 && M.some(m => m.seq === '1588'), '(١هـ) الأرشيف الحرفي محمّل لحدّ آخر رسالة (seq 1588): ' + M.length);
ok(D.releases.length > 100 && D.releases[0].v >= D.releases[1].v, '(١و) الإصدارات من «شو الجديد» الأحدث فوق');
ok(D.sessions.A && D.sessions.B, '(١ز) نشاط الجلستين من git');
ok(Object.keys(D.meta.method).length >= 5, '(١ح) طريقة الحساب مكتوبة');
const src = fs.readFileSync(path.join(ROOT, 'مركز_القيادة.html'), 'utf8');
ok(!/gmt_owner_log/.test(src.replace(/<!--[\s\S]*?-->/g, '')), '(١ط) الصفحة ما بتقرا القاعدة مباشرة — من الأرشيف المنشور بس');

(async () => {
  for (const w of [390, 1366]) {
    console.log('— ' + w);
    await H.seed();
    const { browser, pg, errs } = await H.open('مركز_القيادة.html', { w, h: 860, mobile: w < 800, wait: 3000 });
    for (const tab of ['home', 'errors', 'plans', 'msgs', 'sessions', 'journey', 'tasks', 'lessons', 'add', 'export']) {
      await pg.evaluate(t => { location.hash = '#' + t; }, tab); await pg.waitForTimeout(tab === 'msgs' || tab === 'errors' ? 2500 : 500);
      const r = await pg.evaluate(() => ({ len: document.querySelector('#cc-main').innerText.length, hs: document.documentElement.scrollWidth > innerWidth + 2,
        sel: (document.querySelector('.tab[aria-selected=true]') || {}).dataset }));
      ok(r.len > 80 && !r.hs && r.sel && r.sel.tab === tab, '(٢) تبويب ' + tab + ' مرسوم بلا تمرير أفقي (' + r.len + ')');
    }
    await pg.evaluate(() => { location.hash = '#msgs'; }); await pg.waitForTimeout(2000);
    await pg.fill('#mq', 'ادرجهم'); await pg.waitForTimeout(300);
    await pg.click('#ml .li.click'); await pg.waitForTimeout(1500);
    ok((await pg.evaluate(() => (document.querySelector('#ml .full') || {}).textContent || '')) === 'ادرجهم لو مو امنة عادي احسن ما تستهاك توكينز', '(٣) الرسالة بنصّها الحرفي الكامل');
    await pg.evaluate(() => { location.hash = '#plans'; }); await pg.waitForTimeout(400);
    await pg.fill('#pq', 'PUR-F12'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => /PUR-F12/.test(document.querySelector('#pl').innerText) && document.querySelectorAll('#pl details[open]').length >= 1), '(٢ب) بحث البنود بالمعرّف');
    await pg.fill('#pq', '');
    await pg.goBack(); await pg.waitForTimeout(600);
    ok(await pg.evaluate(() => location.hash === '#msgs' && /طلباتي/.test(document.querySelector('#cc-main').innerText)), '(٥) الرجوع بيرجّع للتبويب السابق مو برّا الصفحة');
    ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/i.test(e)).length, '(٢ج) بلا أخطاء جافاسكربت' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    if (w === 1366) await pg.screenshot({ path: path.join(__dirname, 'cc_page.png') });
    await browser.close();
  }
  // (٤) فشل التحميل
  const { browser, pg } = await H.open('مركز_القيادة.html', { w: 390, h: 800, wait: 200 });
  await pg.route('**/data/command_center.json*', r => r.fulfill({ status: 500, body: 'x' }));
  await pg.reload(); await pg.waitForTimeout(2500);
  ok(await pg.evaluate(() => !document.querySelector('#cc-err').classList.contains('hide') && !!document.querySelector('#cc-retry')), '(٤) فشل التحميل ⇒ رسالة واضحة + إعادة المحاولة');
  await browser.close();
  console.log(`\n${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
