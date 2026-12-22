// (المالك: تحديث تطبيق مثبّت عالق عند 91%) sw.js install: مهلة ٢٠ث لكلّ ملفّ + محاولة ثانية ⇒ ملفّ معلَّق ما بيوقّف التثبيت. الاختبار بمؤقّتات مصغَّرة ×١٠٠
const fs = require('fs'), vm = require('vm');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const src = fs.readFileSync(__dirname + '/../../sw.js', 'utf8');
  const listeners = {}, stored = {}, msgs = []; let skipped = false, fetches = {};
  const CORE_HANG = '__hang__', CORE_404 = '__404__';
  const self = {
    addEventListener: (t, f) => { listeners[t] = f; }, skipWaiting: () => { skipped = true; },
    clients: { matchAll: async () => [{ postMessage: m => msgs.push(m) }], claim: async () => {} },
    location: { origin: 'https://x.test' }, registration: { scope: 'https://x.test/' },
  };
  const ctx = { self, console: { log() {}, warn() {}, error() {} }, URL, Request, Response, Promise, AbortController, Error,
    setTimeout: (f, ms) => setTimeout(f, Math.max(1, ms / 100)), clearTimeout, fetch: (u, o) => {
      fetches[u] = (fetches[u] || 0) + 1;
      if (/hang/.test(String(u))) return new Promise((_, rej) => { o && o.signal && o.signal.addEventListener('abort', () => rej(new Error('abort'))); });
      if (/__404__/.test(String(u))) return Promise.resolve({ ok: false, status: 404 });
      return Promise.resolve({ ok: true, status: 200, clone() { return this; } });
    },
    caches: { open: async () => ({ put: async (u, r) => { stored[u] = 1; }, add: async () => { throw new Error('c.add لا يجوز: بلا مهلة'); }, keys: async () => [], match: async () => undefined, delete: async () => true }), keys: async () => [], match: async () => undefined, delete: async () => true } };
  ctx.globalThis = ctx; ctx.window = ctx;
  vm.createContext(ctx);
  // نحقن ملفّين سيّئين بقائمة CORE
  const patched = src.replace(/CORE\s*=\s*\[/, "CORE = ['./__hang__.js', './__404__.js', ");
  vm.runInContext(patched, ctx);
  let p; listeners.install({ waitUntil: x => { p = x; } });
  const t0 = Date.now(); await p;
  const dt = Date.now() - t0;
  ok(skipped, 'التثبيت اكتمل واستدعى skipWaiting رغم ملفّ معلَّق (' + dt + 'ms مصغَّرة)');
  ok(fetches['./__hang__.js'] === 2, 'الملفّ المعلَّق جرّب مرّتين ثمّ استسلم: ' + fetches['./__hang__.js']);
  ok(fetches['./__404__.js'] === 2, 'ملفّ 404 جرّب مرّتين: ' + fetches['./__404__.js']);
  const n = Object.keys(stored).length;
  ok(n >= 80 && !stored['./__hang__.js'] && !stored['./__404__.js'], 'باقي الملفّات تخزّنت (' + n + ') والسيّئة لا');
  const v = msgs.find(m => m && m.type === 'gmt-upd-verify');
  ok(v && v.failed === 2 && v.total === n + 2, 'تقرير السلامة: فشل ٢ من ' + (v && v.total));
  const last = msgs.filter(m => m && m.type === 'gmt-upd-progress').pop();
  ok(last && last.done === last.total, 'شريط التقدّم وصل ١٠٠٪: ' + (last && last.done + '/' + last.total));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ EXC', e.stack.split('\n').slice(0, 3).join(' | ')); process.exit(1); });
