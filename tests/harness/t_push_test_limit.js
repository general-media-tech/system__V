// (seq 2240) زرّ «إشعار تجربة» يحدّ نفسه ٣ بالساعة على الجهاز ⇒ ما بيوصل 429 للخادم ولا بيتسجّل «خطأ حرج»
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const vm = require('vm'), fs = require('fs');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const store = {}; let calls = 0;
const win = { GMT_DB: { MAIN: { url: 'https://x.test', key: 'k' } }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, document: { readyState: 'loading', addEventListener() {}, getElementById() { return null; } }, addEventListener() {}, matchMedia: () => ({ matches: false }) };
win.window = win;
win.fetch = async () => { calls++; return { json: async () => ({ ok: true }) }; };
const sub = { toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: { auth: 'a' } }) };
const nav = { userAgent: 'test', platform: 'x', maxTouchPoints: 0, serviceWorker: { addEventListener() {}, ready: Promise.resolve({ pushManager: { getSubscription: async () => sub } }) } };
const ctx = vm.createContext(Object.assign(win, { navigator: nav, location: { pathname: '/home.html' }, Notification: { permission: 'granted' }, PushManager: {}, fetch: win.fetch, console, setTimeout, Date, JSON, Promise, Uint8Array }));
vm.runInContext(fs.readFileSync('gmt-push.js', 'utf8'), ctx);
(async () => {
  const P = win.GMTPush; ok(!!P && typeof P.test === 'function', 'GMTPush.test موجودة');
  const r1 = await P.test(), r2 = await P.test(), r3 = await P.test();
  ok(r1.ok && r2.ok && r3.ok && calls === 3, 'أوّل ٣ تجارب بتوصل للخادم (' + calls + ')');
  const r4 = await P.test();
  ok(r4.ok === false && r4.err === 'rate' && calls === 3, 'الرابعة بالساعة محجوبة محلّياً ولا تصل للخادم (calls=' + calls + ')');
  ok(/٣ مرّات/.test(r4.msg) && /دقيقة/.test(r4.msg), 'الرسالة بتقول الحدّ ومتى يجرّب: ' + r4.msg);
  store.gmt_push_tests = JSON.stringify([Date.now() - 3700000, Date.now() - 3650000, Date.now() - 3601000]);
  const r5 = await P.test(); ok(r5.ok && calls === 4, 'بعد مرور الساعة بيرجع يسمح');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
