// تكرار وهمي بسجلّ الأخطاء («نفس عملية الكتابة تكرّرت خلال ثانيتين — خطر ازدواج»): رسمات مركز القيادة المتتالية ⇒ طلب واحد · الإشعارات: نفس الطلب وهوّ بالطريق ⇒ طلب واحد
const H = require('./h.js'); const fs = require('fs'), path = require('path'), vm = require('vm');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { browser, pg } = await H.open('مركز_القيادة.html', { w: 390, h: 844, wait: 3000 });
  const r = await pg.evaluate(async () => {
    const of = window.fetch, C = {}; window.GMTSandbox = Object.assign(window.GMTSandbox || {}, { active: true });
    window.fetch = function (u, o) { const m = String(u).match(/\/rpc\/(gmt_cc_(?:accounts_list|links_status|questions_status))/); if (!m) return of.apply(this, arguments); C[m[1]] = (C[m[1]] || 0) + 1; return new Promise(ok => setTimeout(() => ok(new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } })), 400)); };
    location.hash = '#ext'; await new Promise(r => setTimeout(r, 300)); const el = document.querySelector('#ccs') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ccs' }));
    CCX.simple(el); CCX.simple(el); CCX.simple(el); await new Promise(r => setTimeout(r, 1500)); return C;
  });
  ok(Object.keys(r).length === 3 && Object.values(r).every(n => n <= 1), 'ثلاث رسمات ورا بعض ⇒ كلّ قائمة انطلبت مرّة وحدة: ' + JSON.stringify(r)); await browser.close();
  /* gmt-push.js: call() لحالها */
  const src = fs.readFileSync(path.join(__dirname, '../../gmt-push.js'), 'utf8'), a = src.indexOf('  var FLY = {};'), b = src.indexOf('  function b64urlToU8');
  let n = 0; const box = { fnUrl: () => 'x', anon: () => 'k', fetch: () => { n++; return new Promise(ok => setTimeout(() => ok({ json: () => Promise.resolve({ ok: true, n }) }), 30)); }, setTimeout, Promise, JSON };
  vm.createContext(box); vm.runInContext(src.slice(a, b) + ';this.call=call;', box);
  const [x, y] = await Promise.all([box.call({ action: 'subscribe', e: 1 }), box.call({ action: 'subscribe', e: 1 })]); ok(n === 1 && x.ok && y.ok, 'نفس الاشتراك مرّتين بنفس اللحظة ⇒ طلب واحد والجوابين وصلوا');
  await box.call({ action: 'subscribe', e: 1 }); ok(n === 2, 'بعد ما خلص ⇒ الطلب الجديد بيروح عادي'); await Promise.all([box.call({ action: 'test', e: 1 }), box.call({ action: 'test', e: 1 })]); ok(n === 4, 'التجربة ما بتنضمّ (كلّ وحدة إشعار)');
  console.log(fails ? `FAIL ${fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
