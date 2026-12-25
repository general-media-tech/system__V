/* gmt-brain-load.js — عقل النظام بيتحمّل وقت الحاجة (LNS-F51 · المالك seq 2660 «موظف مانه أدمن: الأشياء اللي ما بيحتاجها ما تنزل»)
   gmt-brain.js = ٢٥٠ ك.ب كانت تنزل وتنقرا بكلّ فتحة لنقطة البيع، و٨٣٪ منها ما بينستعمل إلا لمّا ينفتح العقل.
   الأدمن ⇐ بيتحمّل لحاله متل قبل (بلا ما يوقّف الصفحة) · الموظّف ⇐ أوّل ما يكبس 🧠. نفس الزرّ ونفس النافذة. */
(function (g) {
  'use strict';
  if (g.GMTBrain) return;
  var doc = g.document, SRC = 'gmt-brain.js?v=20261215b1317', P = null, errs = [];
  function load() {
    return P || (P = new Promise(function (ok, no) {
      var s = doc.createElement('script'); s.src = SRC;
      s.onload = function () { ok(g.GMTBrain); }; s.onerror = function () { P = null; s.remove(); no(new Error('تعذّر تحميل عقل النظام')); }; doc.head.appendChild(s);
    }));
  }
  function open() {
    var a = arguments; return load().then(function (B) { return B && !B.__lazy ? B.open.apply(B, a) : null; }).catch(function () { var t = 'ما قدرت افتح عقل النظام. تأكّد من النت وجرّب كمان مرّة.'; if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(t, 'warn'); else if (typeof g.showToast === 'function') g.showToast(t, 'err'); });
  }
  g.GMTBrain = { __lazy: true, load: load, open: open };
  /* الأخطاء اللي صارت قبل ما ينفتح ⇐ العقل بيشوفها متل قبل */
  function keep(x) { if (g.GMTBrain.__lazy && errs.length < 40) errs.push(x); }
  g.addEventListener('error', function (e) { keep('[JS] ' + (e.message || '') + ' @ ' + (e.filename || '').split('/').pop() + ':' + (e.lineno || '')); });
  g.addEventListener('unhandledrejection', function (e) { keep('[Promise] ' + String((e.reason && e.reason.message) || e.reason).slice(0, 200)); });
  g.__gmtBrainEarly = errs;
  function bar(n) {   /* نفس زرّ gmt-brain.js بالشريط العلوي */
    if (doc.getElementById('gmt-brain-btn')) return; var h = doc.querySelector('.gmt-refresh-bar') || doc.getElementById('gmt-refresh-bar');
    if (!h) { if (n < 20) setTimeout(function () { bar(n + 1); }, 500); return; }
    var b = doc.createElement('button'); b.id = 'gmt-brain-btn'; b.type = 'button'; b.title = '🧠 عقل النظام — اسأل عن أيّ خطأ أو خطوة'; b.setAttribute('aria-label', 'عقل النظام'); b.setAttribute('data-keep-fab', '1'); b.textContent = '🧠';
    b.style.cssText = 'position:relative;width:30px;height:30px;border-radius:9px;border:1px solid rgba(0,0,0,.08);background:#fff;color:#0f172a;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1;padding:0;font-family:inherit'; b.onclick = function () { g.GMTBrain.open(); }; h.insertBefore(b, h.firstChild);
  }
  function go() { var adm = false; try { adm = !!(g.GMTRole && g.GMTRole.isAdmin()); } catch (_) {} if (adm) load().catch(function () {}); else bar(0); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', go); else go();
})(window);
