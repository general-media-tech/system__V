/* gmt-netlite.js — قراءات المتجر بمشوار واحد بدل اتنين (STO-F113 · نت ضعيف)
   المتصفّح بيسأل «مسموح؟» قبل كلّ طلب فيه ترويسات خاصّة (preflight)، يعني كلّ قراءة مشوارين للخادم. نفس المفتاح العامّ بالعنوان ⇒ قراءة بسيطة بلا سؤال، ونفس الجواب.
   بيمشي بس على: GET · /rest/v1/ · المفتاح العامّ نفسه (بلا جلسة موظّف) · بلا أيّ ترويسة تانية. أيّ شي غير هيك بيمرّ متل ما هو. رفض 401/403 ⇒ بيرجع للطريقة القديمة لحاله.
   لازم ينحمل قبل gmt-core.js: الحارس فوقه بيشوف العنوان الأصلي بلا المفتاح. */
(function (g) {
  'use strict';
  if (g.__gmtNetLite || !g.fetch || !g.Headers) return;
  var F = g.fetch, off = false, API = /^https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\//;
  function lite(u, o) {
    if (off || typeof u !== 'string' || !o || !o.headers || o.body || !API.test(u) || (o.method && String(o.method).toUpperCase() !== 'GET') || /[?&]apikey=|#/.test(u)) return null;
    var h = new Headers(o.headers), k = h.get('apikey'), a = h.get('authorization'), keep = {}, ok = !!k && (!a || a === 'Bearer ' + k);
    h.forEach(function (v, n) { if (n === 'accept') keep.Accept = v; else if (!/^(apikey|authorization|content-type|x-client-info)$/.test(n) && !(n === 'accept-profile' && v === 'public')) ok = false; });
    return ok ? [u + (u.indexOf('?') < 0 ? '?' : '&') + 'apikey=' + encodeURIComponent(k), Object.assign({}, o, { headers: keep })] : null;
  }
  g.fetch = function (u, o) {
    var L = null; try { L = lite(u, o); } catch (_) {}
    if (!L) return F.apply(g, arguments);
    return F.call(g, L[0], L[1]).then(function (r) { if (r.status !== 401 && r.status !== 403) return r; off = true; return F.call(g, u, o); });
  };
  g.__gmtNetLite = { _lite: lite };
})(window);
