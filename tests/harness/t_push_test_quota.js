// (المالك seq 2236 «🚨 HTTP 429 push-subscribe — تجارب كثيرة») «تجربة إشعار» ≤٣/ساعة: الجهاز بيعدّ ويرفض الرابعة محلّياً ⇒ لا 429 ولا خطأ حرج
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const STUB = (supported) => `
(function(){
  window.__sub = null; window.__swl = [];
  ${supported ? `
  window.Notification = function(){}; Notification.permission = 'default'; Notification.requestPermission = async () => (Notification.permission = 'granted');
  window.PushManager = function(){};
  const reg = { active: { postMessage(){} }, pushManager: { getSubscription: async () => window.__sub, subscribe: async () => (window.__sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/TEST', toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }; }, unsubscribe: async () => { window.__sub = null; return true; } }) } };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, getRegistrations: async () => [reg], controller: null, addEventListener(t, f){ window.__swl.push([t, f]); } } });
  ` : `try { delete window.PushManager; } catch(e) { window.PushManager = undefined; }`}
})();`;
(async () => {
  await H.seed();
  const o = await H.open('pos.html', { init: H.STAFF_INIT + STUB(true), w: 390, mobile: true, wait: 5500 });
  const calls = [];
  await o.ctx.route('**/functions/v1/push-subscribe**', async r => { const b = JSON.parse(r.request().postData() || '{}'); calls.push(b); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: true, key: 'BEl' + 'A'.repeat(84), items: [] }) }); });
  await o.pg.evaluate(() => { window.__sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/T', toJSON() { return { endpoint: this.endpoint, keys: { auth: 'A'.repeat(22), p256dh: 'B'.repeat(87) } }; } }; });
  const res = [];
  for (let i = 0; i < 4; i++) res.push(await o.pg.evaluate(() => GMTPush.test()));
  const n = calls.filter(c => c.action === 'test').length;
  ok(n === 3, 'أربع ضغطات ⇒ ٣ طلبات للخادم فقط: ' + n);
  ok(res[3] && res[3].ok === false && res[3].err === 'rate' && /٣ مرّات/.test(res[3].msg || ''), 'الرابعة تُرفض محلّياً برسالة واضحة: ' + (res[3] && res[3].msg));
  ok(res.slice(0, 3).every(r => r && r.ok === true), 'أوّل ٣ نجحت');
  // نافذة الساعة: تجارب أقدم من ساعة لا تُحتسب
  await o.pg.evaluate(() => localStorage.setItem('gmt_push_tests', JSON.stringify([Date.now() - 3700000, Date.now() - 3650000, Date.now() - 100000])));
  const r5 = await o.pg.evaluate(() => GMTPush.test());
  ok(r5 && r5.ok === true, 'بعد انتهاء النافذة (أقدم من ساعة) تُقبل التجربة');
  const crit = await o.pg.evaluate(() => { try { return (window.GMTErr && GMTErr.list ? GMTErr.list() : []).filter(e => /429/.test(e.title || e.msg || '')).length; } catch (e) { return 0; } });
  ok(crit === 0, 'لا خطأ 429 مسجَّل');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ EXC', e.message); process.exit(1); });
