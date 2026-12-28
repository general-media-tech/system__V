// (سجلّ الأخطاء «نفس عملية الكتابة تكرّرت خلال ثانيتين» · notify-inbox ×36) كبستين ورا بعض على نفس الإشعار ⇐ طلب واحد · والتبديل (مقروء ⇐ غير مقروء ⇐ مقروء) بيوصل كلّه
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const calls = []; let down = false;
  const o = await H.open('home.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_inbox_token','" + 'c'.repeat(64) + "')}catch(_){}", wait: 200 });
  await o.ctx.route('**/functions/v1/notify-inbox**', r => {
    const b = JSON.parse(r.request().postData() || '{}'); calls.push(b); if (down) return r.abort();
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'count' ? { ok: true, unread: 1, popup: null } : { ok: true, items: [] }) });
  });
  await o.pg.reload(); await sleep(2500);
  const n = a => calls.filter(c => c.action === a).length;
  const act = (a, id, x) => o.pg.evaluate(([a, id, x]) => GMTInbox.act(a, id, x), [a, id, x]);
  for (const [a, x] of [['snooze', { minutes: 30 }], ['read', null], ['archive', null], ['act', null]]) {
    calls.length = 0; await act(a, 7, x); await sleep(300); await act(a, 7, x);
    ok(n(a) === 1, '«' + a + '» مرّتين ورا بعض ⇐ طلب واحد: ' + n(a));
  }
  calls.length = 0; await act('read', 9); await act('unread', 9); await act('read', 9);
  ok(calls.filter(c => c.action !== 'count').map(c => c.action).join() === 'read,unread,read', 'التبديل بيوصل كلّه وبترتيبه: ' + calls.filter(c => c.action !== 'count').map(c => c.action).join());
  calls.length = 0; await act('read', 1); await act('read', 2);
  ok(n('read') === 2, 'إشعارين مختلفين ⇐ طلبين');
  calls.length = 0; down = true; await act('read', 5); down = false; await act('read', 5);
  ok(n('read') === 2, 'انقطع النت ⇐ الإعادة بتنبعت فوراً');
  calls.length = 0; await act('read', 6); await sleep(3300); await act('read', 6);
  ok(n('read') === 2, 'بعد ٣ ثواني ⇐ طلب جديد عادي');
  await o.browser.close(); console.log(pass + ' ✔ · ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
