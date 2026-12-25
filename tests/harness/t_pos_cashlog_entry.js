// (A1854) «سجلّ حركات صندوقي» لازم له مدخل ظاهر بقائمة ⋯ بنقطة البيع (كان بس داخل «إحصائيات الفرع» المخفيّة) + «بعت للإدارة» كمان.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa';
(async () => {
  await H.seed();
  await H.call('/rest/v1/branch_transfers', [{ id: 7911, branch_key: BK, type: 'remit', kind: 'withdraw', status: 'received', amount: 250, method: 'شام كاش', confirmed_by: 'admin', note: 'سحب', created_at: new Date().toISOString() /* هالشهر دايماً: تاريخ ثابت كان بيوقع أوّل شهر جديد */ }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 860, wait: 6000 });
  await pg.evaluate(() => toggleHdrMoreMenu({ stopPropagation() {} })); await pg.waitForTimeout(500);
  const vis = id => pg.evaluate(i => { const e = document.getElementById(i); if (!e) return 'missing'; const r = e.getBoundingClientRect(); return (r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden') ? 'visible' : 'hidden'; }, id);
  ok(await vis('gmt-cashlog-menu') === 'visible', 'زرّ «🧾 سجلّ حركات صندوقي» ظاهر بقائمة ⋯');
  ok(await vis('gmt-sendremit-menu') === 'visible', 'زرّ «📤 بعت للإدارة» ظاهر بقائمة ⋯');
  /* (POS-S01m/n) الزرّ صار يفتح كشف الصندوق الكامل بصفحة «فرعي» (المالك 14 ك١: «هاد مو سجلّ أساساً») · والإشعارات (#sr-log) ضلّت بنافذة «بعت للإدارة» وبتنفحص تحت */
  await pg.click('#gmt-cashlog-menu'); await pg.waitForSelector('[data-cash-row]', { timeout: 15000 }).catch(() => {});
  ok(await vis('bp-cash') === 'visible' && await vis('branch-stats-bar') === 'visible', 'انفتح السجلّ: تبويب «الصندوق»');
  const stmt = await pg.evaluate(() => [...document.querySelectorAll('[data-cash-row]')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '));
  ok(/الإدارة سحبت من الصندوق/.test(stmt) && /−\$250/.test(stmt) && /إلك عند الإدارة \$250/.test(stmt), 'فيه الحركة بمبلغها ورصيدها: ' + stmt.slice(0, 120));
  await pg.click('#bp-back'); await pg.evaluate(() => toggleHdrMoreMenu({ stopPropagation() {} })); await pg.waitForTimeout(300);
  await pg.click('#gmt-sendremit-menu'); await pg.waitForSelector('#sr-log', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(2500);
  ok(await vis('gmt-send-remit') !== 'missing' && await vis('sr-log') === 'visible', 'وإشعارات الإدارة لسّا موجودة بـ«بعت للإدارة»');
  const log = await pg.evaluate(() => (document.getElementById('sr-log') || {}).innerText || '');
  ok(/رحّلت/.test(log), 'فيه الحركة: ' + log.replace(/\s+/g, ' ').slice(0, 80));
  ok(!errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)).length, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
