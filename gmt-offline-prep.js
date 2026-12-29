/* gmt-offline-prep.js — GMTOfflinePrep: «جهّز الجهاز للعمل بلا إنترنت» (POS-F52 · المالك seq 2934)
   بيطلب صفحات الموظّفين وملفّاتها من خلال عامل الخدمة فبتنحفظ على الجهاز، بدل ما ينطلب من الموظّف يفتح كلّ أداة مرّة.
   الكتابة ما بتتغيّر: البيع (طابور نقطة البيع) والأوردرات والكفالات (GMTSync) وحدها بتنحفظ بلا إنترنت. */
(function (g) {
  'use strict';
  if (g.GMTOfflinePrep) return;
  var PAGES = ['home.html', 'pos.html', 'orders.html', 'inventory.html', 'guarantee.html', 'sales_log.html', 'labels.html', 'scanner.html',
    'quote.html', 'purchase.html', 'المنتجات.html', 'ما_يجب_شراؤه.html', 'إعدادات_الأجهزة.html', 'أماكن_الوصول.html', 'morning.html', 'العروض_والتسعير.html', 'admin_pos.html', 'الإدارة.html'];
  var LS = 'gmt_offline_ready';
  var abs = function (u) { return new URL(u, g.location.href); };
  /* ملفّات الموقع نفسه اللي بتذكرها الصفحة: وسوم src/href + أيّ تحميل كسول باسم gmt-*.js جوّا السكربت */
  function refs(text) {
    var out = [], m, re = /(?:src|href)\s*=\s*["']([^"'<>+\s]+\.(?:js|css)(?:\?[^"'<>+\s]*)?)["']/g, lazy = /["'`]((?:js\/|lib\/)?(?:gmt|pos)[\w-]*\.js(?:\?v=\w+)?)["'`]/g;
    while ((m = re.exec(text))) out.push(m[1]);
    while ((m = lazy.exec(text))) out.push(m[1]);
    return out.filter(function (u) { return abs(u).origin === g.location.origin; });
  }
  async function get(u) { var r = await fetch(abs(u).href); if (!r.ok) throw new Error(r.status); return r.text(); }
  async function run(step) {
    if (!(g.navigator && navigator.serviceWorker)) throw new Error('هالمتصفّح ما بيدعم العمل بلا إنترنت');
    await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(function (res) { navigator.serviceWorker.addEventListener('controllerchange', res, { once: true }); setTimeout(res, 4000); });
    if (!navigator.serviceWorker.controller) throw new Error('حدّث الصفحة وكبّس الزرّ مرّة تانية');
    if (g.caches) await caches.open('gmt-staff');
    var seen = {}, files = [], failed = [], done = 0, i;
    for (i = 0; i < PAGES.length; i++) {
      try { refs(await get(PAGES[i])).forEach(function (u) { var k = abs(u).href; if (!seen[k]) { seen[k] = 1; files.push(u); } }); } catch (_) { failed.push(PAGES[i]); }
      if (step) step(++done, PAGES.length + files.length);
    }
    for (i = 0; i < files.length; i++) {
      try {
        var t = await get(files[i]);
        if (/\.js(\?|$)/.test(files[i]) && !/^lib\//.test(files[i])) refs(t).forEach(function (u) { var k = abs(u).href; if (!seen[k]) { seen[k] = 1; files.push(u); } });
      } catch (e) { if (String(e && e.message) !== '404') failed.push(files[i]); }   /* 404 = اسم مذكور بتعليق أو كود قديم، مو ملفّ */
      if (step) step(++done, PAGES.length + files.length);
    }
    var res = { at: new Date().toISOString(), pages: PAGES.length, files: files.length, failed: failed };
    try { localStorage.setItem(LS, JSON.stringify(res)); } catch (_) {}
    return res;
  }
  function last() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (_) { return null; } }
  g.GMTOfflinePrep = { run: run, last: last, PAGES: PAGES };
})(window);
