// (QRP-D02 · س1176) «شارك إلى GMT»: manifest share_target + الصفحة تقرأ المشاركة وتعبّي البحث والرقم
const H = require('./h.js');
const fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const man = JSON.parse(fs.readFileSync(__dirname + '/../../manifest.json', 'utf8'));
  const st = man.share_target || {};
  ok(st.method === 'GET' && /ردود|%D8%B1/.test(st.action || ''), 'manifest.share_target يشير لصفحة الردود');
  ok(st.params && st.params.text === 'text' && st.params.url === 'url' && st.params.title === 'title', 'params: title/text/url');
  ok(fs.existsSync(__dirname + '/../../' + decodeURIComponent((st.action || '').replace('./', ''))), 'الصفحة الهدف موجودة');
  await H.seed();
  const q = '?title=' + encodeURIComponent('عدسة كانون') + '&text=' + encodeURIComponent('بدي عدسة كانون 50mm رقمي 0933123456') + '&url=' + encodeURIComponent('https://example.com/x');
  const { browser, pg, errs } = await H.open('ردود_سريعة.html' + q, { w: 1100, h: 800, wait: 2500, init: H.ADMIN_INIT });
  const v = await pg.$eval('#q', e => e.value), ph = await pg.$eval('#phone', e => e.value);
  ok(/عدسة كانون/.test(v) && /50mm/.test(v) && !/http/.test(v) && !/0933/.test(v), 'البحث معبّأ بنصّ المشاركة بلا رابط ولا رقم (' + v + ')');
  ok(ph === '0933123456', 'الرقم انسحب لخانة الزبون (' + ph + ')');
  const real = errs.filter(x => !/Failed to load|status of|AudioContext/.test(x)); ok(!real.length, 'لا أخطاء JS ' + JSON.stringify(real.slice(0, 1)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
