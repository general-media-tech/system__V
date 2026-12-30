/* gmt-freeze.js — مين علّق الصفحة؟ (سجلّ الأخطاء «تجمّدت الواجهة» بلا سبب · STO-F112)
   الحارس بيكتب «تجمّدت» واسم الملفّ إذا المتصفّح عطاه. لمّا الاسم فاضي ما منعرف شي. هالملفّ بيزيد سطر «تفصيل تعليق» بنفس السجلّ (GMTBug.log):
   نوع المشغّل · وقت الرسم · هل المتصفّح مترجم الصفحة · متصفّح إنستغرام/فيسبوك · عدد العناصر. تسجيل بس: ما بيغيّر شي بالصفحة، وما بيسجّل روابط ولا بيانات زبون. */
(function (g) {
  'use strict';
  if (g.GMTFreeze) return;
  var MIN = 2500, last = 0, hid = false, doc = document;
  doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'hidden') hid = true; });
  function base(u) { return String(u || '').split(/[?#]/)[0].split('/').pop().slice(0, 40); }
  function ctx() {
    var c = doc.documentElement.className || '', ua = navigator.userAgent || '';
    return { tr: /translated-(rtl|ltr)/.test(c) || !!doc.querySelector('font[style*="vertical-align"]') ? 1 : 0, app: /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV/i.test(ua) ? 'facebook' : /; wv\)/.test(ua) ? 'webview' : '', dom: doc.getElementsByTagName('*').length, t: Math.round(performance.now() / 1000) };
  }
  /* إطار طويل ⇒ سطر مختصر. invoker ممكن يكون فيه رابط صورة أو ملفّ ⇒ آخر اسم بس */
  function brief(e) {
    var end = e.startTime + e.duration, S = Array.prototype.slice.call(e.scripts || []).sort(function (a, b) { return b.duration - a.duration; }), sum = S.reduce(function (t, k) { return t + k.duration; }, 0);
    return { ms: Math.round(e.duration), js: Math.round(sum), draw: e.renderStart ? Math.round(end - e.renderStart) : 0, layout: e.styleAndLayoutStart ? Math.round(end - e.styleAndLayoutStart) : 0,
      top: S.slice(0, 3).map(function (k) { var i = String(k.invoker || ''); return [k.invokerType, /:\/\//.test(i) ? base(i) : i.slice(0, 50), base(k.sourceURL) || 'بلا ملفّ', k.sourceFunctionName || '', k.sourceCharPosition, Math.round(k.duration) + 'ms', k.forcedStyleAndLayoutDuration > 50 ? 'رسم ' + Math.round(k.forcedStyleAndLayoutDuration) : ''].filter(function (x) { return x !== '' && x != null && x !== -1; }).join(' '); }) };
  }
  function send(d) {
    if (Date.now() - last < 60000) return; last = Date.now();
    var o = Object.assign({ type: 'تفصيل تعليق' }, d, ctx());
    setTimeout(function () { try { if (g.GMTBug && g.GMTBug.log) g.GMTBug.log('info', 'تفصيل تعليق ' + (d.ms / 1000).toFixed(1) + ' ثانية', o); } catch (_) {} }, 1800);
  }
  var laf = false;
  try {
    if (g.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).indexOf('long-animation-frame') >= 0) {
      new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.duration >= MIN && e.duration < 60000 && (e.blockingDuration == null || e.blockingDuration >= 1500)) send(brief(e));   /* إطار طويل بس الخيط فاضي = عم يستنّى تنزيل ملفّ، مو تعليق */ }); }).observe({ type: 'long-animation-frame', buffered: true }); laf = true;
    }
  } catch (_) {}
  if (!laf) { var p = performance.now(); setInterval(function () { var n = performance.now(), d = n - p - 1000; p = n; if (d >= MIN && d < 60000 && !hid && doc.visibilityState === 'visible') send({ ms: Math.round(d) }); hid = doc.visibilityState === 'hidden'; }, 1000); }
  g.GMTFreeze = { _brief: brief, _ctx: ctx };
})(window);
