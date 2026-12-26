// seq 2821 «صفحة الموظّفين … لمّا مرّر بالماوس لتحت فيها تعليق»: نافذة الصلاحيات كانت ملزوقة عاليمين، والبكرة بنصّ الشاشة ما بتحرّك شي
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_users', Array.from({ length: 8 }, (_, i) => ({ username: 'w' + i, display_name: 'موظّف تجريبي ' + i, branch_key: 'haleb', is_active: true, password_hash: '*' })));
  const { browser, pg, errs } = await H.open('الأمان_والمستخدمون.html', { init: H.ADMIN_INIT, w: 1366, h: 620, mobile: false, wait: 3000 });
  if (await pg.isVisible('#gate-pw')) { await pg.fill('#gate-pw', '2003'); await pg.click('#gate .btn'); }
  await pg.waitForSelector('.ucard [data-u-perm]', { timeout: 9000 }); await pg.evaluate(() => document.querySelector('.ucard [data-u-perm]').click()); await pg.waitForSelector('[data-pf]', { timeout: 5000 }); await pg.waitForTimeout(500);
  const g = await pg.evaluate(() => { const i = document.querySelector('[data-pf]'); let l = i; while (l && getComputedStyle(l).overflowY !== 'auto') l = l.parentElement; l.id = 'w-list'; const d = l.parentElement.getBoundingClientRect(), c = i.getBoundingClientRect(); return { l: d.left, r: d.right, t: d.top, b: d.bottom, cw: c.width, ch: c.height, page: scrollY }; });
  ok(Math.abs((g.l + g.r) / 2 - 683) < 12, 'النافذة بنصّ الشاشة: ' + Math.round(g.l) + '–' + Math.round(g.r)); ok(g.cw <= 24 && g.ch <= 24, 'مربّع الصحّ بحجمه: ' + g.cw + '×' + g.ch);
  const top = () => pg.evaluate(() => document.getElementById('w-list').scrollTop);
  for (const [name, x, y] of [['نصّها', 683, 310], ['راسها', 683, g.t + 20], ['أزرارها', 683, g.b - 20], ['الفراغ جنبها', 60, 310]]) { const a = await top(); await pg.mouse.move(x, y); await pg.mouse.wheel(0, 200); await pg.waitForTimeout(350); const b = await top(); ok(b - a > 150 && b - a < 260, 'البكرة فوق ' + name + ' ⇒ بتنزل مرّة وحدة: ' + a + '→' + b); }
  ok(await pg.evaluate(() => scrollY) === g.page, 'الصفحة ورا النافذة ما بتتحرّك');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/perm.png' });
  const e = errs.filter(x => !/Failed to load|status of|favicon|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1));
  await browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
