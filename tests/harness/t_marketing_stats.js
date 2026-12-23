// (NOTIF-X06 · seq 803) سجلّ الحملات: نسبة الضغط · بيان ناقص ⇐ «—» · تنزيل CSV آمن
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const js = o => o.errs.filter(e => !/Failed to load resource|status of (400|401|404|406|409)|Estimating/.test(e));
const T = new Date().toISOString(), C = (id, title, status, stats, clicks) => ({ id, title, body: '', topics: [], channels: ['push', 'telegram'], scheduled_at: T, status, source: 'manual', stats, clicks });
const camps = [C(1, '=HYPERLINK("x")', 'sent', { push: { targets: 10, sent: 8, failed: 2 } }, 2), C(2, 'بلا إحصاء', 'sent', {}, 5), C(3, 'مسودّة', 'draft', null, 0), C(4, 'نصّ، بفاصلة', 'sent', JSON.stringify({ push: { targets: 4, sent: 4, failed: 0 } }), 0), C(5, 'صفر', 'sent', { push: { targets: 3, sent: 0, failed: 3 } }, 1)];
(async () => {
  await H.seed();
  const o = await H.open('إدارة_الإشعارات.html', { init: H.ADMIN_INIT + ";localStorage.setItem('gmt_inbox_token','" + 'e'.repeat(64) + "')", w: 390, mobile: true, wait: 1500 }), pg = o.pg; let items = camps;
  await o.ctx.route('**/functions/v1/marketing**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: true, items, subscribers: 7, byTopic: {}, channel: '', auto: true, bot: true }) }));
  await o.ctx.route('**/rest/v1/rpc/gmt_notify_stats**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await pg.reload(); await sleep(2500); await pg.click('.tab[data-t="camps"]'); await sleep(1200);
  const v = await pg.evaluate(() => ({ c: [...document.querySelectorAll('#mk-list [data-ctr]')].map(x => x.textContent).join('|'), n: (document.getElementById('mk-note') || {}).textContent || '', b: document.getElementById('mk-csv').hidden, sw: document.documentElement.scrollWidth }));
  ok(v.c === '25.0%|—|—|0.0%|—', 'نسبة الضغط: ' + v.c); ok(/غير مقيسَين/.test(v.n) && !v.b, 'ملاحظة شو المقيس + زرّ التنزيل ظاهر'); ok(v.sw <= 391, 'الجدول ما بيمطّ الصفحة (' + v.sw + ')');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/nmk.png', fullPage: true });
  const [d] = await Promise.all([pg.waitForEvent('download'), pg.click('#mk-csv')]); const t = require('fs').readFileSync(await d.path(), 'utf8'), L = t.split('\r\n');
  ok(/^campaigns-\d{4}-\d\d-\d\d\.csv$/.test(d.suggestedFilename()) && t.charCodeAt(0) === 0xFEFF && L.length === 6, 'الملفّ: ' + d.suggestedFilename() + ' · ' + L.length + ' سطور');
  ok(L[1].startsWith('"\'=HYPERLINK(""x"")"') && /25\.0%$/.test(L[1]), 'معادلة بالعنوان ما بتتنفّذ بالإكسل');
  items = []; await pg.reload(); await sleep(2000); await pg.click('.tab[data-t="camps"]'); await sleep(900);
  ok(await pg.evaluate(() => document.getElementById('mk-csv').hidden && /لا حملات/.test(document.getElementById('mk-list').textContent)), 'بلا حملات ⇒ الزرّ مخفيّ');
  ok(!js(o).length, 'لا أخطاء JS ' + js(o).slice(0, 2).join(' | ')); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
