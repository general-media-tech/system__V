// (23 ك1) بلا نت: صوت/صورة/كود مو محفوظ ⇒ فشل شبكة عادي — وصفحة «لا يوجد اتصال» بس للصفحات (كانت ترجع HTML 503 لملفّ صوت وتنحسب خطأ حرج)
const vm = require('vm'), fs = require('fs'), path = require('path'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const L = {}, B = 'https://x.test/system__V/', cache = { match: async () => undefined, put: async () => {}, keys: async () => [] };
const self = { addEventListener: (n, f) => { (L[n] = L[n] || []).push(f); }, registration: { scope: B }, location: new URL(B + 'sw.js'), clients: {}, skipWaiting() {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../sw.js'), 'utf8'), { self, location: self.location, caches: { open: async () => cache, match: async () => undefined, keys: async () => [] }, fetch: () => Promise.reject(new TypeError('offline')), Response, Request, Headers, URL, console, setTimeout, clearTimeout, AbortController, Promise });
const go = async (u, mode, destination) => { let p = null; const e = { request: { url: B + u, method: 'GET', mode, destination, headers: new Headers() }, respondWith: x => { p = x; }, waitUntil() {} }; for (const f of L.fetch) { f(e); if (p) break; } return p; };
(async () => {
  let r = await go('sounds/ui/click.mp3', 'cors', ''); ok(r && r.type === 'error', 'ملفّ صوت بلا نت ⇒ فشل شبكة (بلا HTML)');
  r = await go('gmt-x.js', 'no-cors', 'script'); ok(r && r.type === 'error', 'ملفّ كود بلا نت ⇒ فشل شبكة');
  r = await go('orders.html', 'navigate', 'document'); ok(r && r.status === 503 && /لا يوجد اتصال/.test(await r.text()), 'صفحة ما انفتحت قبل ⇒ «لا يوجد اتصال» متل ما هي');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
