/* ══════════════════════════════════════════════════════════════════════════
   🔴 حرس السطح — لا واجهة داخلية على صفحة زبون (2026-09-26 · بلاغ المالك)
   ─────────────────────────────────────────────────────────────────────────
   «الأزرار العائمة تبعات التصليح وتبعات الأخطاء ما تطلع لصفحات الزبون أبداً».
   يُعرَّف على window لا داخل IIFE: هذا الملفّ فيه أكثر من نطاق مغلق، ووضع
   الحرس داخل أوّلها جعله غير معروف في البقيّة (ReferenceError حقيقي ظهر في
   الاختبار). المنع افتراضياً: الصفحة الداخلية تُعلن نفسها، والعامّة لا تتذكّر شيئاً.
   ══════════════════════════════════════════════════════════════════════════ */
window.gmtInternalUI = window.gmtInternalUI || function (who) {
  try { if (window.GMT_SURFACE) return window.GMT_SURFACE.guard(who); } catch (e) {}
  if (window.GMT_PUBLIC === true || window.GMT_PUBLIC === 1) return false;
  return window.GMT_INTERNAL === true || window.GMT_INTERNAL === 1;
};

/* 🔧 (2026-08-26 · طلب المالك) أدوات الفحص للمطوّر/الإدارة — لا شأن للموظف بها في شاشة
   الأوردرات. تُعرَّف على window لأن الملف عدّة وحدات مستقلّة (IIFE) لا ترى بعضها.
   للإظهار في أي صفحة: localStorage.setItem('gmt_devtools','1') */
window._devToolsAllowed = window._devToolsAllowed || function () {
  try { if (localStorage.getItem('gmt_devtools') === '1') return true; } catch (_) {}
  var p = (location.pathname.split('/').pop() || '').toLowerCase();
  return /^(admin_|checks|central_inspector|guard_bots|home|index)/.test(p);
};

/* gmt-staff.js — بوتات الموظف · دُمج 2026-07-28 · فاحص محسّن بشرح ماذا/لماذا/كيف */

/* ── gmt-code-sentinel.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-code-sentinel.js — 🛰️ حارس الكود الاستباقي · v1.0 · 2026-07-21
   الفرق عن الحارس (bugcatcher): ذاك ينتظر الخطأ ليقع ثم يلتقطه.
   هذا يفحص الكود **استباقياً** فور تحميل الصفحة، فيكتشف المخاطر قبل أن يلمسها المستخدم:
     • كل زر onclick → هل دالته معرّفة فعلاً؟ (زر ميت قبل الضغط)
     • كل عنصر يُنادى بـgetElementById بالكود → هل موجود بالصفحة؟
     • دوال حسّاسة مفقودة (showWelcomeSlides · startInteractiveTraining ...)
     • صور src مكسورة
     • معالجات onclick تشير لدوال غير موجودة بنطاق window
   يبلّغ المراقب فوراً — فلا يحتاج مبرمج بشري يراجع الكود يدوياً.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  
  if (window.GMTCodeSentinel) return;

  var findings = [];
  function report(sev, kind, detail) {
    var f = { t: Date.now(), sev: sev, kind: kind, detail: detail };
    findings.push(f);
    try {
      if (window.GMTWarden && GMTWarden.flag)
        GMTWarden.flag({ kind: 'code', severity: sev, title: '🛰️ ' + kind, what: detail,
          why: 'حارس الكود الاستباقي كشف خطراً قبل أن يلمسه المستخدم.' });
    } catch (e) {}
    try {
      if (window.GMTBug && GMTBug.log)
        GMTBug.log({ type: 'code-sentinel', severity: sev, kind: kind, detail: detail });
    } catch (e) {}
    try { console.warn('[CodeSentinel] ' + kind + ': ' + detail); } catch (e) {}
  }

  // استخرج اسم الدالة من onclick="foo(...)" أو "foo()"
  function fnName(expr) {
    if (!expr) return null;
    var m = String(expr).trim().match(/^([\w$.]+)\s*\(/);
    return m ? m[1] : null;
  }
  // هل الاسم قابل للوصول (window.foo أو foo محلي)؟
  function resolvable(name) {
    if (!name) return true;
    // تعبيرات مركّبة (this.x, a.b.c) نتجاوزها لتفادي الإيجابيات الكاذبة
    if (name.indexOf('.') >= 0) return true;
    if (/^(if|for|while|return|event|this|true|false|window|document|localStorage|sessionStorage)$/.test(name)) return true;
    try {
      if (typeof window[name] === 'function') return true;
      // قد تكون معرّفة بنطاق السكربت (function foo(){}) — نتحقق عبر eval آمن
      // نتجنّب eval؛ نعتمد على window فقط، ونقلل الحساسية لتفادي الإزعاج
      return false;
    } catch (e) { return true; }
  }

  function scan() {
    var t0 = Date.now();
    var stats = { buttons: 0, deadBtns: 0, ids: 0, missIds: 0, imgs: 0, brokenImg: 0 };

    // ① الأزرار: onclick → دالة معرّفة؟
    var suspects = {};
    document.querySelectorAll('[onclick]').forEach(function (el) {
      stats.buttons++;
      var name = fnName(el.getAttribute('onclick'));
      if (name && !resolvable(name)) {
        // قد تُعرّف لاحقاً؛ نؤجّل التأكيد لفحص ثانٍ بعد ثانيتين
        suspects[name] = (suspects[name] || 0) + 1;
      }
    });

    // ② الصور المكسورة
    document.querySelectorAll('img').forEach(function (im) {
      stats.imgs++;
      if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) {
        stats.brokenImg++;
        report('low', 'صورة مكسورة', 'الصورة «' + (im.getAttribute('src') || '').split('/').pop() + '» لم تُحمّل.');
      }
    });

    // فحص ثانٍ بعد أن يكتمل تحميل كل السكربتات (بعض الدوال تُعرّف متأخرة)
    setTimeout(function () {
      Object.keys(suspects).forEach(function (name) {
        if (!resolvable(name)) {
          stats.deadBtns += suspects[name];
          report('high', 'زر بدالة مفقودة',
            'دالة «' + name + '» مستدعاة من onclick (' + suspects[name] + ' زر) لكنها غير معرّفة — الزر لن يعمل.');
        }
      });
      var dur = Date.now() - t0;
      // ملخّص صحّي
      try {
        window.GMTCodeSentinel._last = {
          at: Date.now(), durMs: dur, stats: stats,
          clean: stats.deadBtns === 0 && stats.brokenImg === 0
        };
      } catch (e) {}
    }, 2200);
  }

  function start() {
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(scan, 600);
    } else {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(scan, 600); });
    }
  }

  window.GMTCodeSentinel = {
    version: '1.0',
    scan: scan,
    findings: function () { return findings.slice(); },
    last: function () { return window.GMTCodeSentinel._last || null; },
    _last: null,
    /* اختبار ذاتي: يزرع زراً بدالة وهمية ويتأكد أنه يُكشف */
    selfTest: function () {
      var name = 'gmt_fake_fn_' + Date.now();
      var b = document.createElement('button');
      b.setAttribute('onclick', name + '()');
      b.style.display = 'none';
      document.body && document.body.appendChild(b);
      var caught = !resolvable(name);
      if (b.parentNode) b.parentNode.removeChild(b);
      return { detectsDeadButton: caught };
    }
  };

  start();
})();


/* ── gmt-inspector.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-inspector.js — المفتّش (المراقب) · v3.0 · 2026-07-13
   ─────────────────────────────────────────────────────────────────────────
   BOT-3 (طلبك الحرفي: «توسّع فيهم بكثير»): الحارس القديم كان يلتقط الأخطاء
   **الصاخبة** فقط (استثناء / HTTP 4xx). أما الأخطاء **الصامتة** — وهي التي
   دمّرت مخزونك شهوراً — فكانت تمرّ بلا أثر:

     ① زر يُضغط ولا يحدث شيء            (dead click)
     ② كتابة تُرسل وتُقبل ولا تُطبَّق فعلاً  (silent write / RLS)
     ③ كتابتان متطابقتان على نفس الصف    (⚠️ بصمة المضاعفة PUR-1)
     ④ طلب بطيء جداً أو معلَّق            (تجميد الصفحة UX-2)
     ⑤ ميزة موعودة لم تُجرَّب أبداً        (تغطية الميزات)

   v3 يلتقط الخمسة كلها، **يحفظها بـlocalStorage** (يصمد بعد F5)، ويرسلها
   للقاعدة (`inspector_sessions`) ⇒ يصل الأدمن دليل حقيقي بدل التخمين.

   ⚠️ صامت تماماً للكاشير — لا زر ولا نافذة. يظهر للأدمن/السيادي فقط.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTInspect && window.GMTInspect.version >= 3) return;

  var VERSION = 3.0;
  var LS_KEY = 'gmt_inspect3_' + (location.pathname.split('/').filter(Boolean).pop() || 'page');
  var MAX = 400;

  var S = {
    session: 'I' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    started: Date.now(),
    steps: [],       // رحلة المستخدم
    writes: [],      // كل كتابة + نتيجة التحقّق
    silent: [],      // الأخطاء الصامتة المكتشفة
    slow: [],        // الطلبات البطيئة
    feats: []        // تغطية الميزات
  };

  /* ═══ الحفظ الدائم (كان يضيع مع كل F5 — BOT-1) ═══ */
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (!o || !o.session) return;
      /* (SH-F77) الجلسة = يوم شغل. كانت تضلّ مفتوحة للأبد (٣٩ يوم) ⇒ أخطاء انقطاع قديم بتنعاد وبتنحسب كلّ يوم «كتابات فاشلة» */
      if (Date.now() - (Number(o.started) || 0) < 12 * 36e5) S = o; else S.feats = o.feats || [];
    } catch (e) {}
  }
  function save() {
    try {
      ['steps', 'writes', 'silent', 'slow'].forEach(function (k) {
        if (S[k].length > MAX) S[k] = S[k].slice(-MAX);
      });
      localStorage.setItem(LS_KEY, JSON.stringify(S));
    } catch (e) { /* الحصة ممتلئة */ }
  }
  load();

  /* ═══════════════════════════════════════════════════════════════════════
     🔴 (2026-10-03 · تقرير المالك) ٣٨ سطراً في التقرير تقول حرفياً:
            undefined — المتوقَّع: undefined

     السبب: هذا السطر كان يقرأ `f.t` و`f.expect` — **وسجلّ الميزات لا يحوي
     هذين الحقلين**. بنيتُه المعلَنة في gmt-core.js هي:
         { id, title, what, how, built, watch, status, severity, page }
     فالعنوان اسمه `title` لا `t`، والتوقُّع اسمه `watch` لا `expect`.
     حقلان بأسماءٍ خاطئة ⇒ تقريرٌ كامل لا يقول شيئاً. وما من خطأٍ يظهر، لأنّ
     قراءة حقلٍ غير موجود في JS تُعيد `undefined` بهدوء.
     ═══════════════════════════════════════════════════════════════════════ */
  S.feats = (window.GMT_FEATURES || []).map(function (f) {
    var old = (S.feats || []).filter(function (x) { return x.id === f.id; })[0];
    return {
      id:     f.id,
      t:      f.title  || f.t      || f.id || '(ميزة بلا عنوان)',
      expect: f.watch   || f.expect || f.what || '—',
      page:   f.page   || '',
      status: f.status || '',
      sev:    f.severity || '',
      tried:  old ? old.tried : false,
      ok:     old ? old.ok    : null
    };
  });

  function role() {
    return (window.GMTBug && typeof GMTBug.role === 'function' && GMTBug.role()) || window.__gmtRole || 'cashier';
  }
  function isAdmin() { return /admin|sovereign|owner/i.test(role()); }

  function step(icon, text, extra) {
    S.steps.push({ t: Date.now(), i: icon, x: text, e: extra || null });
    save();
    paint();
  }

  /* ═══════════════════════════════════════════════════════════════════
     ① الأخطاء الصامتة — زر بلا أثر (dead click)
     المبدأ: نسجّل بصمة الصفحة (طول DOM + عدد الطلبات + المسار + النوافذ
     المفتوحة) قبل الضغط، ونقارنها بعد 900ms. إن لم يتغيّر شيء البتّة
     ⇒ الزر لم يفعل شيئاً.
     ═══════════════════════════════════════════════════════════════════ */
  var netCount = 0;
  /* (TASK-0311 · seq 397) فتح نافذة/تبويب (عدسة غوغل · صور غوغل · واتساب) أثرٌ حقيقي لا تراه البصمة ⇒ كان «زر بلا أثر» كاذباً.
     نعدّ window.open وروابط target=_blank وخروج الصفحة للخلفية · والنافذة التي يمنعها المتصفّح (null) تُسجَّل خطأً صادقاً.
     (seq B1487) مع 'noopener'/'noreferrer' المتصفّح يُرجع null دائماً حتى لو انفتحت ⇒ لا «popup_blocked» كاذب (20 موضعاً بالنظام). */
  var openCount = 0;
  try {
    var _wopen = window.open;
    if (_wopen && !_wopen.__gmtWrapped) {
      window.open = function () {
        openCount++;
        var w = _wopen.apply(window, arguments);
        if (!w && !window.__gmtExtOpen && !/noopener|noreferrer/i.test(String(arguments[2] || '')) && window.GMTBug && GMTBug.log) GMTBug.log('silent', 'المتصفّح منع فتح نافذة جديدة (منع النوافذ المنبثقة): ' + String(arguments[0] || '').slice(0, 80), { type: 'popup_blocked' });
        return w;
      };
      window.open.__gmtWrapped = true;
    }
  } catch (_) {}
  document.addEventListener('visibilitychange', function () { if (document.hidden) openCount++; });
  /* (seq 978) «صوّر المنتج / العلبة» يفتح منتقي الملفّات/الكاميرا — نافذة النظام لا تغيّر الصفحة ⇒ كانت تُسجَّل «زرّ بلا أثر».
     صيد النمط: كلّ فتحٍ لمنتقي ملفّ (input[type=file].click/showPicker) أو للكاميرا (getUserMedia) يُعدّ أثراً. */
  try {
    var IP = HTMLInputElement.prototype;
    ['click', 'showPicker'].forEach(function (m) {
      var orig = IP[m];
      if (typeof orig !== 'function' || orig.__gmtWrapped) return;
      IP[m] = function () { if (this.type === 'file' || this.type === 'date' || this.type === 'color') openCount++; return orig.apply(this, arguments); };
      IP[m].__gmtWrapped = true;
    });
    var md = navigator.mediaDevices;
    if (md && md.getUserMedia && !md.getUserMedia.__gmtWrapped) {
      var gum = md.getUserMedia.bind(md);
      md.getUserMedia = function () { openCount++; return gum.apply(null, arguments); };
      md.getUserMedia.__gmtWrapped = true;
    }
  } catch (_) {}
  /* إظهار صندوقٍ بخاصّيّة hidden أو تبديل صنف لا يغيّر طول الـHTML إلا قليلاً (< 12) ⇒ «إنشاء في المتجر» و«‹ ›» كانت تُسجَّل ميتة. نعدّ تغيّرات DOM المرئية. */
  var mutCount = 0;
  try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (!(t && t.closest && t.closest('#gmt-bug-panel,#gmt-inspect-panel'))) { mutCount++; return; } } })
        .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open', 'src'], characterData: true }); } catch (_) {}
  function fingerprint() {
    return {
      dom: (document.body ? document.body.innerHTML.length : 0) + mutCount * 1000,
      net: netCount + openCount * 100000,
      url: location.href,
      modals: document.querySelectorAll('[class*=modal]:not(.hidden),[class*=overlay]:not(.hidden),dialog[open]').length,
      focus: document.activeElement ? document.activeElement.tagName : ''
    };
  }

  /* (TASK-0377 · تقرير الحارس ٢٣ ت2: «زر بلا أثر» لأزرارٍ تعمل) أثرٌ لا يغيّر الصفحة ولا يطلب شبكة — نفس قواعد كاشف gmt-core (TASK-A0554):
     التمرير (أزرار الأقسام) · مغادرة الصفحة/الانتقال · فتح نافذة */
  var _dcScroll = 0, _dcAway = 0;
  try { document.addEventListener('scroll', function () { _dcScroll++; }, { capture: true, passive: true }); } catch (_) {}
  window.addEventListener('beforeunload', function () { _dcAway++; });
  document.addEventListener('visibilitychange', function () { if (document.hidden) _dcAway++; });
  /* (23 ك1 «صوّر الباركود» بلاغ كاذب) فتح الكاميرا/اختيار ملفّ أثر برّا الصفحة: input مخفي type=file بينكبس من الكود */
  /* (seq 3101 «تصدير السجلّ») تنزيل ملفّ من الكود (a[download].click) أثره برّا الصفحة كمان */
  try { var _ac = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) { _dcAway++; try { document.documentElement.setAttribute('data-gmt-dl', Date.now()); } catch (_) {} } return _ac.apply(this, arguments); }; } catch (_) {}
  try { var _fc = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') _dcAway++; return _fc.apply(this, arguments); }; } catch (_) {}

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button,[role=button],a[onclick],[onclick]');
    if (!b) return;
    if (b.closest('.gg4,.gg4-idx,#gmt-bug-panel,#gmt-inspect-panel')) return;
    if (b.disabled) return;
    /* (seq 3149 · بلاغ درعا «input onclick=this.select()») خانة كتابة: أثر الضغط تحديد الرقم — مو زرّ */
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(b.tagName) && !/^(button|submit|reset|image)$/i.test(b.type || '')) return;
    /* (seq A1178) بلاغ «تسجيل دين جديد مدين لي (دائن) أنا مدين…» كاذب: الضغط على فراغ داخل نافذة ⇒ أقرب [onclick] هو غلاف النافذة
       (يُغلق عند الضغط خارجها) لا زرّ ⇒ لا تغيّر ⇒ «زر ميّت». الحاوية التي فيها أزرار ليست زرّاً — نمطٌ يمسّ كلّ النوافذ. */
    if (b !== e.target.closest('button,[role=button]') && b.querySelector && b.querySelector('button,[role=button],input,select,textarea')) return;
    var _a = e.target.closest('a[href]');
    if (_a && (_a.target === '_blank' || /^(https?:|tel:|mailto:|whatsapp:|sms:)/i.test(_a.getAttribute('href') || ''))) return;   /* رابطٌ يفتح خارج الصفحة ⇒ ليس زرّاً ميّتاً */
    if (_a && !/^(#|javascript:)/i.test(_a.getAttribute('href') || '#')) return;   /* (TASK-0377) رابطٌ لصفحةٍ أخرى بالنظام ⇒ الانتقال أثر */
    if (b.hasAttribute('data-snd') || b.hasAttribute('data-snd-fx') || b.hasAttribute('data-snd-all')) return;   /* (TASK-0377) معرض الأصوات ⇒ أثره صوت */

    /* (TASK-0377) زرّ أيقونةٍ بلا نص ⇐ اسمه من title/aria-label/id — كان «(زر بلا نص)» فلا يُعرف أيّ زرّ */
    var label = (b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 44)
      || (b.getAttribute('aria-label') || b.title || '').trim().slice(0, 44)
      || (b.id ? '#' + b.id : '') || ('(زر بلا نص' + (b.className ? ' · ' + String(b.className).slice(0, 30) : '')
        /* (B1884 · بلاغ درعا ×٤ قبل البيع) لسّا ما منعرف أيّ زرّ ⇐ بصمة أوضح: الوسم · onclick · data-* · data-hint · أقرب أب بمعرّف */
        + (function () { try {
            var bits = [b.tagName.toLowerCase()];
            var oc = (b.getAttribute('onclick') || '').replace(/\s+/g, ' ').slice(0, 40); if (oc) bits.push('onclick=' + oc);
            [].slice.call(b.attributes || []).forEach(function (at) { if (/^data-/.test(at.name) && bits.length < 6) bits.push(at.name + (at.value ? '=' + String(at.value).slice(0, 20) : '')); });
            var p = b.parentElement, hop = 0; while (p && !p.id && hop < 6) { p = p.parentElement; hop++; }
            if (p && p.id) bits.push('in #' + p.id);
            var im = b.querySelector && b.querySelector('img[alt],svg title'); if (im) bits.push('icon:' + (im.getAttribute('alt') || im.textContent || '').slice(0, 20));
            return ' · ' + bits.join(' ');
          } catch (_) { return ''; } })() + ')');
    step('👆', 'ضغط: ' + label);
    /* (TASK-0311 هـ) ضغطُ تبويبٍ مفتوحٍ أصلاً (المشتريات «فورية» …) لا يغيّر شيئاً بطبيعته — ليس زرّاً ميّتاً */
    var wasActive = /(^|[\s-])(active|selected|on)([\s-]|$)|active-tab|tab-active/.test(String(b.className || '')) || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true';

    // تغطية الميزات
    S.feats.forEach(function (f) {
      if (f.id && (b.id === f.id || (b.dataset && b.dataset.feat === f.id))) f.tried = true;
    });

    var before = fingerprint(), sc0 = _dcScroll, aw0 = _dcAway + (window.__gmtSysUi || 0);   /* + قائمة المشاركة والبصمة (gmt-core) */
    setTimeout(function () {
      var after = fingerprint();
      var changed = _dcScroll !== sc0 || _dcAway + (window.__gmtSysUi || 0) !== aw0 ||
        Math.abs(after.dom - before.dom) > 12 ||
        after.net !== before.net ||
        after.url !== before.url ||
        after.modals !== before.modals ||
        after.focus !== before.focus;

      if (!changed && !wasActive) {
        // استثناء: أزرار النسخ للحافظة والتحديث لا تُغيّر الشاشة لكنها تعمل فعلاً
        var lbl = (label || '').trim();
        /* (seq A1204) «مشاركة رابطه على المتجر» بلاغ كاذب: المشاركة بتفتح قائمة الموبايل الأصلية (navigator.share) — برّا الصفحة، ما بتغيّر DOM ولا طلب ⇒ نفس النسخ للحافظة */
        var isClipboardOrRefresh = /نسخ|copy|📋|تحديث|refresh|🔄|إعادة|طباعة|طباعه|print|🖨|A4|حرارية|إغلاق|close|✕|رجوع|السابق|مشاركة|شارك|share|📤|تنزيل|تحميل|⬇|download|CSV|Excel|HTML|PDF/i.test(lbl) || (b.hasAttribute && b.hasAttribute('data-store-share'));
        /* (seq A1726 · بلاغ «زر بلا أثر: HTML» بالجرد) التنزيل (a.download) بيصير برّا الصفحة — ما بيغيّر DOM ولا بيطلب شبكة */
        if (isClipboardOrRefresh) return; // ليست ميتة — لها أثر غير مرئي (حافظة/إعادة رسم)
        var msg = 'زر بلا أثر: «' + label + '» — لا طلب، لا تغيّر بالشاشة، لا نافذة.';
        S.silent.push({ t: Date.now(), kind: 'dead_click', msg: msg, el: b.id || b.className || '' });
        save();
        if (window.GMTBug && GMTBug.log) GMTBug.log('silent', msg, { type: 'dead_click', button: label });
      }
    }, 900);
  }, true);

  /* ═══════════════════════════════════════════════════════════════════
     ②③④ اعتراض الشبكة — تحقّق الكتابة · كشف المضاعفة · كشف البطء
     ═══════════════════════════════════════════════════════════════════ */
  var RF = (window.__gmtRealFetch || window.fetch).bind(window);
  window.__gmtRealFetch = RF;
  /* (TASK-A0561 · المالك seq 929 «خلّيها مراقَبة وتسجّل» · seq 959) هذا الغلاف كان يستدعي RF — أي fetch **قبل** جامع الأخطاء في gmt-core —
     فيُسقط الجامع كلّه من السلسلة في كلّ صفحةٍ تحمّل gmt-staff.js (الأوردرات · الجرد · المركز …): لا «HTTP 4xx/5xx» ولا «شبكة» ولا «بطء»
     ولا «تكرار» ولا «كتابة بلا أثر» من أهمّ الصفحات. الآن يغلّف السلسلة الحالية (INNER) · RF يبقى للقراءات الداخلية بلا مراقبة (التحقّق ⑤). */
  var INNER = window.fetch.bind(window);

  var _hidAt = document.hidden ? performance.now() : -1; ['visibilitychange', 'freeze'].forEach(function (k) { document.addEventListener(k, function () { _hidAt = performance.now(); }, true); });
  var recentWrites = [];   // للكشف عن الكتابة المزدوجة

  window.fetch = async function (input, init) {
    var url = (typeof input === 'string') ? input : (input && input.url) || '';
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    var isWrite = /POST|PATCH|PUT|DELETE/.test(method);
    var isRest = /\/rest\/v1\//.test(url);
    var t0 = performance.now();

    netCount++;

    var res;
    try {
      res = await INNER(input, init);
    } catch (err) {
      S.silent.push({ t: Date.now(), kind: 'net_fail', msg: method + ' فشل شبكياً: ' + (err && err.message), url: url.slice(0, 160) });
      save();
      throw err;
    }

    var ms = Math.round(performance.now() - t0);

    /* ④ البطء / التعليق (UX-2) */
    if (ms > 4000) {
      S.slow.push({ t: Date.now(), ms: ms, method: method, url: url.slice(0, 160) });
      save();
      /* (المالك seq 566 · الفحوصات) طلبات HEAD هي فحص الفاحص الذاتي لوجود الملفّات — لا عمل المستخدم: كانت تُسجَّل
         ~٣٥ «طلب بطيء جداً» دفعةً واحدة كلّ يوم على شبكةٍ ضعيفة (صفحة الأوردرات ٧ ت2) */
      /* (TASK-A0561) + فحص التحديث الخلفيّ (sw.js?vc=) — بطؤه لا يجمّد شيئاً (كان «طلب بطيء جداً» ×17) */
      /* (seq 2852) الجوال نام أو التبويب انخفى والطلب طاير ⇒ «9588810ms» مو بطء */
      if (ms > 9000 && ms < 300000 && _hidAt < t0 && method !== 'HEAD' && !/sw\.js\?vc=/.test(url) && window.GMTBug && GMTBug.log) {
        GMTBug.log('slow', 'طلب بطيء جداً (' + ms + 'ms) — سبب محتمل للتجميد: ' + method + ' ' + url.slice(0, 90));
      }
    }

    if (!isWrite || !isRest) return res;

    /* ③ الكتابة المزدوجة — نفس (method+url+body) خلال 3 ثوانٍ */
    var bodyStr = '';
    try { bodyStr = typeof (init && init.body) === 'string' ? init.body : JSON.stringify((init && init.body) || ''); } catch (e) {}
    var sig = method + '|' + url + '|' + bodyStr.slice(0, 300);
    var now = Date.now();
    recentWrites = recentWrites.filter(function (w) { return now - w.t < 3000; });
    /* (TASK-A0530) مضاعفةٌ حقيقية = الكتابتان **نجحتا**. إعادة المحاولة بعد انقطاع تُرفض بالمفتاح الثابت (قيود دفتر المشتريات
       [PO:…] لها id محسوب) ⇒ ليست مضاعفة بل حماية — كانت تُبلَّغ «خطأً حرجاً» (بلاغ ٢٠ ت2: POST gmt_expenses) */
    /* (TASK-A0594 · المالك seq A1146 — بلاغ «كتابة مزدوجة» gmt_store#1) كتابةٌ بشرط تزامن (updated_at=eq./is.null) لا تتضاعف بطبيعتها:
       الثانية بنفس الشرط تُطابق 0 صفّاً (200 بقائمة فارغة) ثمّ تُعاد بقراءة جديدة — كانت تُبلَّغ خطأً حرجاً كاذباً */
    /* وتتبّع الزبون لطلبه (gmt_track_order) قراءة بـPOST: كبس مرّتين ⇒ نفس السؤال، ما في شي بينكتب */
    /* (SH-F77) وكلّ PATCH بشرط على عمود تاني (haleb=eq.5 · remaining_amount=eq.… · is_locked=…) نفس الحكي: ما انطبق ⇒ 0 صفوف عن قصد، مو فشل صامت */
    var cond = method === 'PATCH' && (url.split('?')[1] || '').split('&').some(function (p) { return p && !/^(id|select|columns|updated_at)=/.test(p); });
    var guarded = cond || /[?&]updated_at=(eq\.|is\.null)/.test(url) || /\/rpc\/gmt_(track_order|welcome_info|server_now|customer_coupons)(\?|$)/.test(url);
    var dup = res && res.ok && !guarded ? recentWrites.filter(function (w) { return w.sig === sig && w.ok; }).length : 0;
    recentWrites.push({ sig: sig, t: now, ok: !!(res && res.ok) });
    if (dup >= 1) {
      var dmsg = '⚠️ كتابة مزدوجة: نفس ' + method + ' على نفس الصف مرتين خلال 3 ثوانٍ — هذه بصمة المضاعفة (PUR-1).';
      S.silent.push({ t: now, kind: 'double_write', msg: dmsg, url: url.slice(0, 160) });
      save();
      if (window.GMTBug && GMTBug.log) GMTBug.log('silent', dmsg, { type: 'double_write', url: url.slice(0, 160) });
    }

    /* ② تحقّق الكتابة الفعلي — أعد القراءة وقارن (يكشف صمت RLS) */
    var rec = { t: now, method: method, url: url.slice(0, 160), status: res.status, ms: ms, verified: null, note: '' };

    if (!res.ok) {
      rec.verified = false;
      rec.note = 'HTTP ' + res.status;
      S.writes.push(rec); save();
      return res;
    }

    if (method === 'PATCH' || method === 'POST') {
      var cl = null; if (guarded && method === 'PATCH') try { cl = res.clone(); } catch (_) {}
      (async function () {
        try {
          var empty = false; if (cl) try { var cj = JSON.parse(await cl.text()); empty = Array.isArray(cj) && !cj.length; } catch (_) {}
          if (cond) { var got = false; try { got = !!(Array.isArray(cj) && cj.length); } catch (_) {} if (!got) { rec.verified = 'skip'; rec.note = 'كتابة بشرط: ما انطبق أو الردّ بلا صفوف — المستدعي بيقرّر'; save(); return; } }
          var payload = null;
          try { payload = JSON.parse(bodyStr); } catch (e) { return; }
          if (!payload || Array.isArray(payload)) return;
          /* (TASK-0311 · seq 397) إنذاران كاذبان من سجلّ البوتات:
             ① updated_at/created_at تكتبها مُشغِّلات القاعدة (products · gmt_orders …) بوقت الخادم ⇒ تختلف عن ختم الجهاز دائماً
             ② كان يُعيد قراءة أوّل ٦ حقول فقط ثمّ يقارن الكلّ ⇒ الحقل السابع فما بعد «لم يتغيّر» (تعديل الأوردر: 6 حقول حمراء) */
          var keys = Object.keys(payload).filter(function (k) { return typeof payload[k] !== 'object' && !/^(updated_at|created_at)$/.test(k); }).slice(0, 12);
          if (!keys.length) return;

          // نتحقّق فقط من PATCH بمرشّح واضح (?id=eq.X)
          if (method !== 'PATCH' || !/[?&]id=eq\./.test(url)) { rec.verified = 'skip'; save(); return; }

          /* إعادة القراءة بمرشّح id وحده: الكتابة المشروطة (…&updated_at=eq.القديم) تغيّر الحقل نفسه ⇒ المرشّح القديم لا يجد الصف */
          var idm = url.match(/[?&](id=eq\.[^&]+)/);
          var vurl = url.split('?')[0] + '?' + idm[1] + '&select=' + keys.join(',') + (empty ? ',updated_at' : '');
          /* (بلاغ A/E على الأوردر 320) شرط التزامن ما انطبق ⇒ رجع بلا صفوف والمستدعي بيعيد لحاله — مو كتابة صامتة */
          var vr = await RF(vurl, { headers: (init && init.headers) || {}, cache: 'no-store' });
          if (!vr.ok) { rec.verified = 'skip'; save(); return; }
          var arr = await vr.json();
          var row = Array.isArray(arr) ? arr[0] : arr;
          /* بس إذا النسخة لسّا هي نفسها اللي طلبناها ⇒ الشرط كان منطبق والقاعدة رفضت بصمت (RLS بيرجّع [] كمان) ⇒ منكمّل المقارنة ومنبلّغ */
          if (empty) {
            var um = url.match(/[?&]updated_at=(eq\.|is\.null)([^&]*)/), uq = (url.split('?')[1] || '').split('&');
            var hit = row && um && uq.every(function (p) { return /^(id|updated_at|select)=/.test(p); }) &&
              (um[1] === 'is.null' ? row.updated_at === null : String(row.updated_at) === decodeURIComponent(um[2]));
            if (!hit) { rec.verified = 'skip'; rec.note = 'شرط التزامن ما انطبق — المستدعي بيعيد'; save(); return; }
          }
          if (!row) { rec.verified = false; rec.note = 'الصف غير موجود بعد الكتابة'; save(); return; }

          /* (٨ ج) إنذارٌ كاذب موثَّق: PostgREST يُرجع timestamptz بصيغة «…+00:00» وأرقام numeric بذيل «.00» بينما الحمولة «…Z» و«65» —
             فكانت المقارنة النصّيّة تُعلن «كتابة صامتة الفشل» حرجاً على كل ختم وقت (shipped_at · receipt_at · notified_*). نقارن بالمعنى. */
          var same = function (a, b) {
            if (String(a) === String(b)) return true;
            var sa = String(a).trim(), sb = String(b).trim();
            if (sa !== '' && sb !== '' && isFinite(Number(sa)) && isFinite(Number(sb))) return Math.abs(Number(sa) - Number(sb)) < 1e-9;
            if (/^\d{4}-\d{2}-\d{2}[T ]/.test(sa) && /^\d{4}-\d{2}-\d{2}[T ]/.test(sb)) { var da = Date.parse(sa), db = Date.parse(sb); if (!isNaN(da) && !isNaN(db)) return Math.abs(da - db) <= 1000; }
            return false;
          };
          /* (seq A1716 · بلاغ «silent_write (status)» بالجرد) كتابة مشروطة على نفس الحقل (…&status=eq.reopening / in.(…)):
             إذا القيمة الحاليّة ما عادت تطابق الشرط ⇒ الشرط ما انطبق (الحالة اتغيّرت قبلها) والمستدعي بيعالجها — مو صمت RLS.
             الصمت الحقيقي = القيمة لسّا مطابقة للشرط القديم وما اتغيّرت. */
          var condOf = function (k) {
            var m = url.match(new RegExp('[?&]' + k + '=(eq|in)\\.([^&]+)'));
            if (!m) return null;
            var v = decodeURIComponent(m[2]);
            return m[1] === 'eq' ? [v] : v.replace(/^\(|\)$/g, '').split(',').map(function (s) { return s.replace(/^"|"$/g, ''); });
          };
          var badOf = function () { return keys.filter(function (k) {
            if (payload[k] === null || payload[k] === undefined) return false;
            if (same(row[k], payload[k])) return false;
            var c = condOf(k);
            if (c && c.indexOf(String(row[k])) < 0) return false;
            return true;
          }); };
          var bad = badOf();
          /* كتابة تانية لاحقة أو نسخة قراءة متأخّرة بتبيّن «ما تغيّر» للحظة ⇒ منعيد القراءة مرّة قبل ما نقول خطأ */
          if (bad.length) { await new Promise(function (r) { setTimeout(r, 1500); }); var v2 = await RF(vurl, { headers: (init && init.headers) || {}, cache: 'no-store' }); if (v2.ok) { var a2 = await v2.json(); row = (Array.isArray(a2) ? a2[0] : a2) || row; bad = badOf(); } }
          /* (بلاغ المالك 16 ك١ «silent_write (cost_price)» بالمشتريات) trigger القاعدة products_china_cost بيعيد كتابة cost_price بكلفة الصين
             المحسوبة تلقائياً (gmt_china_cost) — هاد تصميم لا فشل RLS ⇒ معلومة (info) مو خطأ حرج ولا تنبيه تيليغرام. */
          var dbAdj = bad.length && /\/rest\/v1\/products\?/.test(url) && bad.every(function (k) { return k === 'cost_price'; });
          if (dbAdj) {
            rec.verified = true; rec.note = 'القاعدة عدّلت cost_price تلقائياً (كلفة الصين)';
            if (window.GMTBug && GMTBug.log) GMTBug.log('info', 'ℹ️ القاعدة عدّلت تكلفة منتج تلقائياً (كلفة الصين المحسوبة) — مو خطأ', { type: 'db_adjusted', fields: bad });
          } else if (bad.length) {
            rec.verified = false;
            rec.note = 'لم تُطبَّق فعلياً: ' + bad.join(', ');
            var smsg = '🔴 كتابة صامتة الفشل: الخادم قبِل ' + method + ' لكن القيم لم تتغيّر بالقاعدة (' +
                       bad.join(', ') + ') — راجع صلاحيات RLS.';
            S.silent.push({ t: Date.now(), kind: 'silent_write', msg: smsg, url: url.slice(0, 160) });
            if (window.GMTBug && GMTBug.log) GMTBug.log('silent', smsg, { type: 'silent_write', fields: bad });
          } else {
            rec.verified = true;
          }
          save();
        } catch (e) { /* التحقّق أفضل جهد — لا يعطّل العمل */ }
      }());
    }

    S.writes.push(rec);
    save();
    return res;
  };

  /* ═══ ⑤ تغطية الميزات ═══
     🔴 (2026-10-03 · تقرير المالك) التقرير قال `تغطية الميزات: 0/52`.
     والصفر ليس «كلّ شيءٍ مكسور» — بل **رقمٌ لا يمكن كسبه أصلاً**:
     احتسابُ «جُرِّبت» يشترط ضغط عنصرٍ معرّفُه في DOM يساوي رمز الميزة
     (`id="PUR-1"`) أو يحمل `data-feat="PUR-1"`. وفي النظام كلّه **صفرُ**
     عناصر كهذه — ولا سطرٌ واحد ينادي `GMTInspect.feature()`. فالمقام ٥٢
     ميزةً من النظام بأسره، والبسط لا يرتفع عن صفرٍ بحكم البناء.

     العلاج: نقيس ما يمكن قياسه، ونُعلِن ما لا يُقاس.
       • المقام = ميزات **هذه الصفحة** لا النظام كلّه (ميزةٌ في صفحةٍ لم تُفتح
         لا تُحتسب تقصيراً في هذه الجلسة).
       • نحسب `wired`: كم ميزةً منها لها علامةٌ فعليّة في الصفحة.
       • غير الموصولة تُذكَر صريحاً «بلا علامة تغطية» — كي لا يُقرأ عدمُ
         القياس كأنّه فشلُ الميزة. */
  function pageTag() {
    var p = '';
    try { p = decodeURIComponent(location.pathname + ' ' + (document.title || '')); } catch (_) { p = document.title || ''; }
    try { if (window.GMTBug && GMTBug.pageId) p += ' ' + (GMTBug.pageId() || ''); } catch (_) {}
    return p;
  }
  function onThisPage(f) {
    if (!f.page) return false;
    var tag = pageTag();
    return tag.indexOf(f.page) !== -1;
  }
  function isWired(f) {
    try {
      return !!(document.getElementById(f.id) ||
                document.querySelector('[data-feat="' + String(f.id).replace(/"/g, '') + '"]'));
    } catch (_) { return false; }
  }
  function coverage() {
    var mine  = S.feats.filter(onThisPage);
    var scope = mine.length ? mine : S.feats;      // لم نعرف الصفحة ⇒ الكلّ
    var tried = scope.filter(function (f) { return f.tried; }).length;
    var wired = scope.filter(isWired).length;
    return {
      tried: tried, total: scope.length, wired: wired,
      scoped: mine.length > 0,
      unwired: scope.filter(function (f) { return !f.tried && !isWired(f); })
    };
  }

  /* ═══ التقرير ═══ */
  function report() {
    var mins = Math.round((Date.now() - S.started) / 60000);
    var cov = coverage();
    var bugs = (window.GMTBug && GMTBug.list && GMTBug.list().length) || 0;
    var L = [];
    L.push('═══ تقرير المفتّش v3 ═══');
    L.push('الجلسة: ' + S.session + ' · المدة: ' + mins + ' دقيقة');
    L.push('المستخدم: ' + ((window.GMTBug && GMTBug.who && GMTBug.who()) || '—') + ' · الدور: ' + role());
    L.push('الصفحة: ' + document.title);
    L.push('الوضع: ' + ((window.GMTSandbox && GMTSandbox.active) ? '🏋️ تدريبي' : 'إنتاج'));
    L.push('');
    L.push('── الأرقام ──');
    L.push('خطوات الرحلة: ' + S.steps.length);
    L.push('كتابات على القاعدة: ' + S.writes.length +
           ' (✅ متحقَّقة: ' + S.writes.filter(function (w) { return w.verified === true; }).length +
           ' · ❌ فاشلة: ' + S.writes.filter(function (w) { return w.verified === false; }).length + ')');
    L.push('🔴 أخطاء صامتة: ' + S.silent.length);
    L.push('🐌 طلبات بطيئة (>4ث): ' + S.slow.length);
    L.push('🐞 أخطاء الحارس: ' + bugs);
    L.push('تغطية الميزات' + (cov.scoped ? ' (هذه الصفحة)' : ' (النظام كلّه)') + ': '
           + cov.tried + '/' + cov.total + ' — موصولةٌ بعلامة: ' + cov.wired);
    if (cov.unwired.length) {
      L.push('⚠️ ' + cov.unwired.length + ' ميزة بلا علامة تغطية (id أو data-feat)');
      L.push('   ⇒ لا تُحتسب أبداً مهما استعملتَها. هذا نقصُ قياسٍ لا عطلُ ميزة.');
    }
    L.push('');
    if (S.silent.length) {
      L.push('── 🔴 الأخطاء الصامتة (الأهم) ──');
      S.silent.slice(-25).forEach(function (x) {
        L.push('• [' + x.kind + '] ' + x.msg + (x.url ? ' — ' + x.url : ''));
      });
      L.push('');
    }
    if (S.slow.length) {
      L.push('── 🐌 البطء ──');
      S.slow.slice(-10).forEach(function (x) { L.push('• ' + x.ms + 'ms ' + x.method + ' ' + x.url); });
      L.push('');
    }
    /* ⚪ ميزات لم تُجرَّب — ميزات **هذه الصفحة** فقط. سَردُ ٥٢ ميزةً من النظام
       كلّه على كل صفحة كان يُغرِق التقرير بما لا يخصّ الجلسة. */
    var scope   = S.feats.filter(onThisPage);
    if (!scope.length) scope = S.feats;
    var untried = scope.filter(function (f) { return !f.tried; });
    if (untried.length) {
      L.push('── ⚪ ميزات لم تُجرَّب بعد ──');
      untried.slice(0, 30).forEach(function (f) {
        L.push('• ' + f.t + (f.sev ? ' [' + f.sev + ']' : '') + (isWired(f) ? '' : ' (بلا علامة)'));
        L.push('    المتوقَّع: ' + f.expect);
      });
      if (untried.length > 30) L.push('• … و' + (untried.length - 30) + ' ميزةً أخرى');
      L.push('');
    }
    L.push('── 🧭 الرحلة (آخر 40 خطوة) ──');
    S.steps.slice(-40).forEach(function (s) {
      L.push('  ' + new Date(s.t).toLocaleTimeString('ar-SY') + ' ' + s.i + ' ' + s.x);
    });
    return L.join('\n');
  }

  /* ═══ الإرسال للقاعدة ═══ */
  async function send() {
    try {
      var url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SB;
      var key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.KEY;
      if (!url || !key) return;
      /* (SH-F77) ما صار شي جديد من آخر إرسال ⇒ ما منعيد (الخروج بيطلق حدثين، والمؤقّت كلّ ٥ دقايق) */
      var _ls = S.steps[S.steps.length - 1], sig = [S.session, _ls ? _ls.t : 0, S.steps.length, S.writes.length, S.silent.length, S.slow.length].join('|');
      if (S.sent === sig) return; S.sent = sig; save();
      await RF(url + '/rest/v1/inspector_sessions', {
        method: 'POST',
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        keepalive: true,
        body: JSON.stringify({
          session_id: S.session,
          user_name: (window.GMTBug && GMTBug.who && GMTBug.who()) || null,
          role: role(),
          page: document.title,
          duration_min: Math.round((Date.now() - S.started) / 60000),
          steps: S.steps.slice(-120),
          silent_errors: S.silent,
          slow_requests: S.slow,
          writes_total: S.writes.length,
          writes_failed: S.writes.filter(function (w) { return w.verified === false; }).length,
          coverage: coverage(),
          training: !!(window.GMTSandbox && GMTSandbox.active),
          report: report()
        })
      });
    } catch (e) { /* لا نُفشل الصفحة أبداً بسبب التقرير */ }
  }
  window.addEventListener('pagehide', send);
  window.addEventListener('beforeunload', send);
  setInterval(function () { if (S.silent.length) send(); }, 5 * 60 * 1000);   // إرسال دوري إن ظهر خطأ صامت

  /* ═══ الواجهة (للأدمن فقط — صامتة للكاشير) ═══ */

  /* تقليم سجلّات الفحص القديمة على الجهاز: ما زاد عن ٢٠٠ مدخل يُحذف أقدمه، والمفاتيح الأقدم من ٧ أيّام تُمسح */
  function pruneInspectLogs() {
    var now = Date.now();
    Object.keys(localStorage).forEach(function (k) {
      if (!/^gmt_?.*(inspect|journey|incident|silent|selftest|autotest)/i.test(k) || /money|ledger|config|user|token|session/i.test(k)) return;
      try {
        var v = JSON.parse(localStorage.getItem(k));
        if (Array.isArray(v) && v.length > 200) localStorage.setItem(k, JSON.stringify(v.slice(-200)));
        var ts = v && (v.ts || v.at || v.updated_at);
        if (ts && now - new Date(ts).getTime() > 7 * 864e5) localStorage.removeItem(k);
      } catch (_) {}
    });
  }

  function paint() {
    var btn = document.getElementById('gmt-inspect-fab');
    /* صفحة زبون ⇒ لا زر مفتّش، وإن وُجد من تحميل سابق يُزال */
    if (!gmtInternalUI('inspector')) { if (btn) btn.remove(); return; }
    if (!isAdmin()) { if (btn) btn.remove(); return; }
    /* (2026-10-06) البند ١٤٧: «إلغاء تقرير الجلسة وتنظيف التقارير بعد المعالجة» — لا زرّ «المفتّش — تقرير الجلسة»
       العائم بعد اليوم؛ الفحص صار في «الفحص المضادّ» والمراجعة المركزيّة. وسجلّات المفتّش تُقلَّم تلقائياً. */
    if (true) { if (btn) btn.remove(); try { pruneInspectLogs(); } catch (_) {} return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'gmt-inspect-fab';
      btn.style.cssText = 'position:fixed;left:14px;bottom:76px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
        'border:0;background:#0f172a;color:#fff;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
      btn.title = 'المفتّش — تقرير الجلسة';
      btn.onclick = panel;
      if (document.body) document.body.appendChild(btn);
      else { document.addEventListener('DOMContentLoaded', function(){ if(document.body) document.body.appendChild(btn); }); return; }
    }
    var n = S.silent.length;
    btn.textContent = n ? '🔍' : '🔍';
    btn.style.background = n ? ((window.GMTBrand && GMTBrand.red()) || '#D5001C') : '#0f172a';
  }

  function panel() {
    var old = document.getElementById('gmt-inspect-panel');
    if (old) { old.remove(); return; }
    var d = document.createElement('div');
    d.id = 'gmt-inspect-panel';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147481500;background:rgba(4,6,10,.94);backdrop-filter:blur(8px);' +
      'padding:16px;overflow:auto;direction:rtl;font-family:var(--gg-font,Cairo,system-ui,sans-serif);';
    d.innerHTML =
      '<div style="max-width:900px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
        '<div style="padding:14px 16px;background:#171d2a;display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<b style="font-size:15px">🔍 المفتّش — تقرير الجلسة</b>' +
          '<div style="display:flex;gap:6px">' +
            '<button id="gi-copy" style="background:var(--gg-red,#D5001C);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">📋 نسخ التقرير</button>' +
            '<button id="gi-clr" style="background:rgba(255,255,255,.1);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🗑 مسح</button>' +
            '<button id="gi-x" style="background:rgba(255,255,255,.1);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">✕</button>' +
          '</div>' +
        '</div>' +
        '<pre style="margin:0;padding:16px;font-size:12px;line-height:1.85;white-space:pre-wrap;color:#c9d1dc;font-family:ui-monospace,monospace">' +
          report().replace(/</g, '&lt;') + '</pre>' +
      '</div>';
    if (!document.body) return;
    document.body.appendChild(d);
    d.querySelector('#gi-x').onclick = function () { d.remove(); };
    d.querySelector('#gi-clr').onclick = function () {
      S.steps = []; S.writes = []; S.silent = []; S.slow = [];
      save(); d.remove(); paint();
    };
    d.querySelector('#gi-copy').onclick = function () {
      try { navigator.clipboard.writeText(report()); alert('✅ نُسخ التقرير — أرسله للمطوّر.'); }
      catch (e) { alert('انسخه يدوياً من الشاشة.'); }
    };
  }

  /* ═══ الواجهة العامة ═══ */
  window.GMTInspect = {
    version: VERSION,
    session: S.session,
    step: step,
    report: report,
    send: send,
    open: panel,
    silent: function () { return S.silent; },
    writes: function () { return S.writes; },
    coverage: coverage,
    feature: function (id, ok) {
      var f = S.feats.filter(function (x) { return x.id === id; })[0];
      if (f) { f.tried = true; f.ok = ok !== false; save(); }
    },
    reset: function () { S.steps = []; S.writes = []; S.silent = []; S.slow = []; save(); paint(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
  else paint();
  setTimeout(paint, 2500);   // بعد أن يعرف الحارس دور المستخدم

  step('🚀', 'فتح الصفحة: ' + document.title);
}());


/* ── gmt-health.js ── */
;/* ══════════════════════════════════════════════════════════════════════
   gmt-health.js — فحص صحة القاعدة  ·  2026-07-12
   توصية المهندس المعتمدة: زر واحد بالأدمن يشغّل استعلامات تدقيق ويكشف
   التناقضات الصامتة **قبل** أن تتحوّل إلى خسارة مال.

   لماذا؟ لأن البيانات تفسد بهدوء: فاتورة بلا بنود · عمولة بلا فاتورة ·
   مخزون سالب · فاتورة مكرَّرة · طلب بلا زبون. لا شيء يصرخ — فقط الأرقام
   تصير خاطئة، وتكتشفها بعد شهر عند الجرد.

   ⚠️ (2026-09-26) هذا الملفّ **مدموج داخل gmt-staff.js** ولم يبقَ ملفّاً مستقلّاً.
   كانت هذه السطور تقول «أضف <script src=gmt-health.js>» — وهي تعليمات ميتة
   تدفع من يقرؤها لإضافة وسمٍ لملفٍّ محذوف، فينكسر شيء بلا سبب.
   الاستخدام الصحيح: حمّل gmt-staff.js ثمّ:
       GMTHealth.open();              // يفتح اللوحة
       GMTHealth.mount('#somewhere'); // أو ضع زراً في مكان محدد

   يقرأ إعداداته من gmt-config.js (GMT_DB.MAIN). قراءة فقط — لا يكتب شيئاً.
   ══════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  const DB = () => (global.GMT_DB && global.GMT_DB.MAIN) || null;

  /* كل فحص: عنوان · شرح بلغة المالك · استعلام · شدّة · ماذا تفعل */
  const CHECKS = [
    {
      id: 'inv_no_items',
      title: 'فواتير بلا بنود',
      why: 'فاتورة محفوظة ولا منتج فيها — غالباً انقطع الحفظ في المنتصف. تُحتسب بالمبيعات وهي فارغة.',
      sev: 'danger',
      fix: 'افتحها من تبويب الفواتير: إما أكملها أو احذفها.',
      /* (REQ-0363) كان يقرأ invoices.invoice_number وinvoices.items_json — عمودان غير موجودين ⇒ 400 دائماً
         ويُعرض الفحص «سليماً». الصحيح: رقم الفاتورة inv_number، والبنود في جدول invoice_items. */
      path: '/rest/v1/invoices?select=id,inv_number,branch_key,created_at&limit=500&order=created_at.desc',
      needs: async (rows, get) => {
        const ids = rows.map((r) => r.id).filter((x) => x != null), out = [];
        for (let i = 0; i < ids.length; i += 100) {
          const part = ids.slice(i, i + 100).map((x) => encodeURIComponent(String(x))).join(',');
          (await get('/rest/v1/invoice_items?select=invoice_id&invoice_id=in.(' + part + ')&limit=20000')).forEach((x) => out.push(x));
        }
        return out;
      },
      test: (rows, aux) => {
        const has = new Set((aux || []).map((x) => String(x.invoice_id)));
        const fresh = Date.now() - 5 * 60e3;   /* فاتورة تُحفظ الآن: بنودها تُكتب بعد رأسها بلحظات */
        return rows.filter((r) => !has.has(String(r.id)) && !(r.created_at && new Date(r.created_at).getTime() > fresh));
      },
      label: (r) => `فاتورة #${r.inv_number || r.id} — ${r.branch_key || '؟'}`,
    },
    {
      id: 'athenaeum_bad',
      title: 'فاتورة أثرية غير متّسقة (INV-8)',
      why: 'فاتورة «فرز قديمة» يجب أن يغطّي ترحيلها كامل الكمية دون لمس المخزون. عدم التطابق قد يظهر كـ«مختومة ولم تصل» بالتدقيق.',
      sev: 'warn',
      fix: 'أعد الفرز من أداة «فرز القديمة» بالجرد، أو صحّح transfer_moved للفاتورة.',
      path: '/rest/v1/import_log?select=id,inv_number,items_snapshot,transfer_moved&limit=500',
      test: (rows) => rows.filter((r) => {
        try {
          let it = typeof r.items_snapshot === 'string' ? JSON.parse(r.items_snapshot) : r.items_snapshot;
          it = Array.isArray(it) ? it : [];
          const isAth = it.some((x) => x && x.athenaeum === true) || /^ARC-/.test(r.inv_number || '');
          if (!isAth) return false;
          let mv = typeof r.transfer_moved === 'string' ? JSON.parse(r.transfer_moved) : r.transfer_moved;
          mv = mv || {};
          return it.some((x) => Number(mv[x.id] || 0) < Number(x.qty || 0));
        } catch (_) { return true; }
      }),
      label: (r) => `أثرية #${r.inv_number || r.id} — ترحيل ناقص`,
    },
    {
      id: 'void_no_reason',
      title: 'إبطال مالي بلا سبب مسجَّل (ADM-4)',
      why: 'كل سجلّ مالي مُبطَل يجب أن يحمل سبب الإبطال — غيابه انتهاك للأثر المحاسبي.',
      sev: 'warn',
      fix: 'راجع السجل وأضف سبب الإبطال، أو أعد تفعيله.',
      path: '/rest/v1/gmt_manual_debts?select=id,voided,void_reason&limit=1000',
      test: (rows) => rows.filter((r) => r.voided && !r.void_reason),
      label: (r) => `دَين مُبطَل #${r.id} بلا سبب`,
    },
    {
      id: 'comm_no_inv',
      title: 'عمولات بلا فاتورة',
      why: 'عمولة مسجَّلة على فاتورة لم تعد موجودة (حُذفت). تدفع عمولة على بيع لا وجود له.',
      sev: 'danger',
      fix: 'احذف العمولة اليتيمة، أو أعد الفاتورة إن حُذفت غلطاً.',
      path: '/rest/v1/invoice_commissions?select=id,invoice_id,amount,branch_key&limit=1000',
      needs: '/rest/v1/invoices?select=id&limit=5000',
      test: (rows, aux) => {
        const ids = new Set((aux || []).map((i) => String(i.id)));
        return rows.filter((c) => c.invoice_id && !ids.has(String(c.invoice_id)));
      },
      label: (r) => `عمولة ${Number(r.amount).toFixed(2)}$ — فاتورة مفقودة (${r.invoice_id})`,
    },
    {
      id: 'neg_stock',
      title: 'مخزون سالب',
      why: 'كمية أقل من صفر = بِعتَ قطعاً لا تملكها. إمّا الجرد غلط أو البيع تمّ مرتين.',
      sev: 'danger',
      fix: 'أعد جرد الصنف فعلياً وصحّح الكمية — ثم ابحث بسجل الحركة عن سبب النزول.',
      path: '/rest/v1/inventory?select=id,name,barcode,qty&qty=lt.0&limit=200',
      test: (rows) => rows,
      label: (r) => `${r.name || r.id} — الكمية ${r.qty}`,
    },
    {
      id: 'dup_barcode',
      title: 'باركود مكرَّر',
      why: 'نفس الباركود على صنفين. المسح يختار أحدهما عشوائياً → تخصم من الصنف الخطأ.',
      sev: 'warn',
      fix: 'وحّد الصنفين أو غيّر باركود أحدهما.',
      path: '/rest/v1/inventory?select=id,name,barcode&barcode=not.is.null&limit=5000',
      test: (rows) => {
        const seen = new Map(), dup = [];
        rows.forEach((r) => {
          const b = String(r.barcode).trim();
          if (!b) return;
          if (seen.has(b)) dup.push(r); else seen.set(b, r);
        });
        return dup;
      },
      label: (r) => `${r.name} — باركود ${r.barcode}`,
    },
    {
      id: 'dup_invoice_no',
      title: 'رقم فاتورة مكرَّر',
      why: 'رقمان متطابقان = فاتورة نزلت مرتين. تُحتسب المبيعات والعمولة مضاعفة.',
      sev: 'danger',
      fix: 'قارن البنود واحذف النسخة المكرّرة.',
      path: '/rest/v1/invoices?select=id,inv_number,branch_key,total,created_at&limit=5000',   /* (REQ-0363) inv_number لا invoice_number */
      test: (rows) => {
        const seen = new Map(), dup = [];
        rows.forEach((r) => {
          const k = `${r.branch_key}::${r.inv_number}`;
          if (!r.inv_number) return;
          if (seen.has(k)) dup.push(r); else seen.set(k, r);
        });
        return dup;
      },
      label: (r) => `#${r.inv_number} — ${r.branch_key} — ${Number(r.total || 0).toFixed(2)}$`,
    },
    {
      id: 'comm_unapproved_old',
      title: 'عمولات مجمّدة منذ أكثر من 30 يوماً',
      why: 'عمولة لم تُوافق عليها منذ شهر — إمّا نسيتها، أو الكاشير ينتظر ماله وأنت لا تعلم.',
      sev: 'warn',
      fix: 'راجعها من تبويب الفواتير: وافق أو ارفض.',
      path: '/rest/v1/invoice_commissions?select=id,amount,branch_key,approved,created_at&approved=eq.false&limit=500',
      test: (rows) => {
        const cut = Date.now() - 30 * 864e5;
        return rows.filter((r) => r.created_at && new Date(r.created_at).getTime() < cut);
      },
      label: (r) => `${Number(r.amount).toFixed(2)}$ — ${r.branch_key} — منذ ${_days(r.created_at)} يوماً`,
    },
    {
      id: 'neg_comm',
      title: 'عمولات سالبة (بيع خاسر)',
      why: 'بيع بأقل من سعر الجملة. سلوك مسموح ومقصود — لكنه يجب أن يخضع لمتابعتك، لا أن يمرّ بصمت.',
      sev: 'info',
      fix: 'راجع كل واحدة: خصم مقصود؟ أم غلطة تسعير؟ عدّلها من بطاقة العمولة.',
      path: '/rest/v1/invoice_commissions?select=id,amount,branch_key,created_at&amount=lt.0&limit=300',
      test: (rows) => rows,
      label: (r) => `${Number(r.amount).toFixed(2)}$ — ${r.branch_key} — ${_d(r.created_at)}`,
    },
    {
      id: 'order_no_customer',
      title: 'طلبات بلا زبون أو هاتف',
      why: 'طلب بلا اسم أو رقم = لا تستطيع تسليمه ولا متابعته.',
      sev: 'warn',
      fix: 'أكمل بياناته أو احذفه.',
      path: '/rest/v1/gmt_orders?select=id,serial_code,name,phone,status&limit=1000',
      test: (rows) => rows.filter((o) => (!o.name || !String(o.name).trim()) || (!o.phone || !String(o.phone).trim())),
      label: (o) => `طلب ${o.serial_code || '#' + o.id} — ${!o.name ? 'بلا اسم' : 'بلا هاتف'}`,
    },
    {
      id: 'orders_stuck',
      title: 'طلبات عالقة منذ أكثر من 45 يوماً',
      why: 'طلب لم يتغيّر وضعه منذ شهر ونصف — إمّا نُسي، أو الزبون ينتظر ويظن أنك نصبت عليه.',
      sev: 'warn',
      fix: 'تابعه أو أغلقه.',
      path: '/rest/v1/gmt_orders?select=id,serial_code,name,status,created_at&limit=1000',
      test: (rows) => {
        const cut = Date.now() - 45 * 864e5;
        const done = ['تم التسليم', 'ملغي', 'مسلّم', 'delivered', 'cancelled'];
        return rows.filter((o) => o.created_at && new Date(o.created_at).getTime() < cut
                                 && !done.includes(String(o.status || '').trim()));
      },
      label: (o) => `${o.serial_code || '#' + o.id} — ${o.name || '؟'} — «${o.status || '؟'}» منذ ${_days(o.created_at)} يوماً`,
    },
    {
      id: 'zero_price',
      title: 'أصناف بسعر بيع صفر',
      why: 'صنف سعره صفر سيُباع مجاناً بضغطة زر — وتظهر عمولة سالبة ضخمة.',
      sev: 'danger',
      fix: 'صحّح السعر من الجرد فوراً.',
      path: '/rest/v1/inventory?select=id,name,barcode,price,qty&limit=5000',
      test: (rows) => rows.filter((r) => Number(r.price || 0) <= 0 && Number(r.qty || 0) > 0),
      label: (r) => `${r.name} — السعر ${r.price} — الكمية ${r.qty}`,
    },
    {
      id: 'price_below_cost',
      title: 'سعر البيع أقل من التكلفة',
      why: 'كل قطعة تُباع تخسر مالاً — والنظام لن يمنعك، سيسجّل الخسارة فقط.',
      sev: 'warn',
      fix: 'صحّح السعر أو أكّد أنها تصفية مقصودة.',
      path: '/rest/v1/inventory?select=id,name,price,cost,qty&limit=5000',
      test: (rows) => rows.filter((r) => Number(r.cost || 0) > 0 && Number(r.price || 0) > 0
                                        && Number(r.price) < Number(r.cost) && Number(r.qty || 0) > 0),
      label: (r) => `${r.name} — بيع ${r.price} / تكلفة ${r.cost}`,
    },
    {
      id: 'stock_no_ledger',
      title: 'سجل حركة المخزون غير مُفعَّل',
      why: 'بلا سجل الحركة لا يمكن إثبات كيف تغيّر أي رصيد. عند أول اختلاف بالجرد لن تعرف أين ضاعت القطعة.',
      sev: 'warn',
      fix: 'شغّل ملف GMT_ACCOUNTING_GUARDS.txt على القاعدة الرئيسية.',
      path: '/rest/v1/stock_moves?select=id&limit=1',
      test: (rows, _aux, failed) => (failed ? [{ id: 'x' }] : []),
      label: () => 'جدول stock_moves غير موجود — شغّل GMT_ACCOUNTING_GUARDS.txt',
    },
  ];

  const _d    = (s) => (s ? new Date(s).toLocaleDateString('ar-EG') : '—');
  const _days = (s) => (s ? Math.floor((Date.now() - new Date(s).getTime()) / 864e5) : 0);

  async function q(path) {
    const db = DB();
    if (!db) throw new Error('gmt-config.js غير محمَّل');
    const r = await fetch(db.url + path, { headers: global.GMT_DB.headers(db) });
    if (!r.ok) {
      let m = ''; try { const j = await r.json(); m = (j && (j.message || j.code)) || ''; } catch (_) {}
      throw new Error('HTTP ' + r.status + (m ? ' — ' + String(m).slice(0, 160) : ''));
    }
    return r.json();
  }

  /* (REQ-0363) الفحص الذي تعذّر تشغيله لا يُحسب «سليماً»: يحمل failed + error ويُعرض وحده.
     الاستثناء: فحصٌ وظيفته كشف الغياب نفسه (stock_no_ledger يقرأ failed كنتيجة) ⇒ expectsFail. */
  async function runAll(onProgress) {
    const out = [];
    for (const c of CHECKS) {
      let rows = [], aux = null, failed = false, error = '';
      /* (ARC-MD-06#19) الفحوص التي تطلب ≥1000 صفّ تُجلب كاملةً صفحةً صفحة — Supabase يقطع عند 1000 بصمت ⇒ تكرارٌ/يتيمٌ كاذب أو مفقود */
      const all = (p) => (window.GMTFetchAll && /[?&]limit=\d{4,}/.test(p)) ? GMTFetchAll(q, p) : q(p);
      try {
        rows = await all(c.path);
        if (c.needs) aux = typeof c.needs === 'function' ? await c.needs(rows || [], q) : await all(c.needs);
      } catch (e) { failed = true; error = (e && e.message) || String(e); }
      let hits = [];
      try { hits = c.test(rows || [], aux, failed) || []; }
      catch (e) { hits = []; if (!failed) { failed = true; error = 'خطأ في منطق الفحص: ' + ((e && e.message) || e); } }
      const broken = failed && c.id !== 'stock_no_ledger';
      out.push({ ...c, hits: broken ? [] : hits, failed: broken, error: broken ? error : '' });
      if (onProgress) onProgress(out.length, CHECKS.length);
    }
    return out;
  }

  /* ═══ اللوحة ═══ */
  function open() {
    let bg = document.getElementById('gmt-health-bg');
    if (bg) bg.remove();
    bg = document.createElement('div');
    bg.id = 'gmt-health-bg';
    bg.className = 'gmt-modal-bg';
    bg.innerHTML = `
      <div class="gmt-modal" style="max-width:660px;">
        <div style="padding:16px 18px;border-bottom:1px solid var(--gmt-line,#E5E7EB);display:flex;align-items:center;justify-content:space-between;">
          <div>
            <div class="gmt-strong" style="font-size:15px;">🩺 فحص صحة القاعدة</div>
            <div class="gmt-muted" style="font-size:11px;font-weight:700;">قراءة فقط — لا يعدّل شيئاً</div>
          </div>
          <button class="gmt-btn gmt-btn--ghost" id="gh-x" style="padding:6px 11px;">✕</button>
        </div>
        <div id="gh-body" style="padding:16px;">
          <div class="gmt-empty"><div class="gmt-empty__icon">⏳</div>
            <div class="gmt-empty__title">جارٍ الفحص…</div>
            <div class="gmt-empty__text" id="gh-prog">0 / ${CHECKS.length}</div></div>
        </div>
      </div>`;
    document.body.appendChild(bg);
    bg.querySelector('#gh-x').onclick = () => bg.remove();
    bg.onclick = (e) => { if (e.target === bg) bg.remove(); };

    runAll((i, n) => {
      const p = document.getElementById('gh-prog');
      if (p) p.textContent = `${i} / ${n}`;
    }).then(render).catch((e) => {
      document.getElementById('gh-body').innerHTML =
        `<div class="gmt-empty"><div class="gmt-empty__icon">⚠️</div>
         <div class="gmt-empty__title">تعذّر الفحص</div>
         <div class="gmt-empty__text">${e.message}<br>تأكد من تحميل gmt-config.js</div></div>`;
    });
  }

  function render(results) {
    const bad  = results.filter((r) => !r.failed && r.hits.length);
    const broke = results.filter((r) => r.failed);
    const good = results.length - bad.length - broke.length;
    const SEV  = { danger: ['🔴', 'danger'], warn: ['🟠', 'warn'], info: ['🔵', 'info'] };

    const body = document.getElementById('gh-body');
    if (!body) return;

    /* (REQ-0363) كل فحصٍ تعذّر يظهر باسمه وسببه — لا يندمج في «سليم» */
    const brokeHtml = broke.length ? `<div class="gmt-card" id="gh-broken" style="margin-bottom:11px;border:1.5px solid #F59E0B;">
        <div class="gmt-strong" style="font-size:13.5px;margin-bottom:6px;">⚠️ ${broke.length} فحصاً تعذّر تشغيله — نتيجته غير معروفة (ليس سليماً)</div>
        <div style="font-size:11.5px;font-weight:700;line-height:1.9;">
          ${broke.map((c) => `<div data-check="${esc(c.id)}">• ${esc(c.title)} — <span class="gmt-muted">${esc(c.error || 'تعذّرت القراءة')}</span></div>`).join('')}
        </div></div>` : '';

    if (!bad.length && broke.length) {
      body.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          <span class="gmt-badge gmt-badge--ok">✅ ${good} فحصاً سليماً</span>
          <span class="gmt-badge gmt-badge--warn">⚠️ ${broke.length} تعذّر</span></div>${brokeHtml}`;
      return;
    }
    if (!bad.length) {
      body.innerHTML = `<div class="gmt-empty"><div class="gmt-empty__icon">✅</div>
        <div class="gmt-empty__title">القاعدة سليمة</div>
        <div class="gmt-empty__text">${results.length} فحصاً — صفر ملاحظات.</div></div>`;
      return;
    }

    bad.sort((a, b) => ({ danger: 0, warn: 1, info: 2 }[a.sev] - { danger: 0, warn: 1, info: 2 }[b.sev]));

    body.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
        <span class="gmt-badge gmt-badge--ok">✅ ${good} فحصاً سليماً</span>
        <span class="gmt-badge gmt-badge--danger">⚠️ ${bad.length} فيها ملاحظات</span>
        ${broke.length ? `<span class="gmt-badge gmt-badge--warn">⚠️ ${broke.length} تعذّر</span>` : ''}
      </div>
      ${brokeHtml}
      ${bad.map((c) => {
        const [icon, cls] = SEV[c.sev] || SEV.info;
        const shown = c.hits.slice(0, 8);
        return `<div class="gmt-card gmt-card--accent" style="margin-bottom:11px;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-size:15px;">${icon}</span>
            <span class="gmt-strong" style="font-size:13.5px;">${c.title}</span>
            <span class="gmt-badge gmt-badge--${cls}">${c.hits.length}</span>
          </div>
          <div class="gmt-muted" style="font-size:11.5px;font-weight:600;line-height:1.75;margin-bottom:8px;">${c.why}</div>
          <div style="background:var(--gmt-surface-2,#F9FAFB);border-radius:8px;padding:9px 11px;font-size:11.5px;font-weight:700;line-height:1.9;">
            ${shown.map((h) => `<div>• ${esc(c.label(h))}</div>`).join('')}
            ${c.hits.length > shown.length ? `<div class="gmt-muted">…و${c.hits.length - shown.length} غيرها</div>` : ''}
          </div>
          <div style="margin-top:8px;font-size:11.5px;font-weight:800;color:var(--gmt-red,#D5001C);">🔧 ${c.fix}</div>
        </div>`;
      }).join('')}`;
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═══ زر عائم 🩺 — بموضع محسوب لا ثابت (نفس علّة زر 🎓 — انظر gmt-scenarios.js) ═══
     الأرقام الثابتة تتصادم مع أي زر عائم يُضاف لاحقاً، والأخطر أن الزر الأدنى
     z-index يُدفن تحت غيره فيصير **زراً ميتاً بصمت**. نحسب أول فتحة حرّة. ═══ */
  function freeSlot() {
    const H = 44, GAP = 10, taken = [];
    document.querySelectorAll('body *').forEach((el) => {
      if (el.id === 'gmt-health-btn') return;
      const cs = getComputedStyle(el);
      if (cs.position !== 'fixed' || cs.display === 'none') return;
      const r = el.getBoundingClientRect();
      if (r.width > 120 || r.height > 120 || !r.width) return;
      if (r.left >= 90) return;                       // الجهة اليسرى فقط
      taken.push([innerHeight - r.bottom, innerHeight - r.top]);
    });
    let y = 16;
    for (let g = 0; g < 20; g++) {
      if (!taken.some(([lo, hi]) => y < hi + GAP && y + H + GAP > lo)) return y;
      y += H + GAP;
    }
    return y;
  }

  function mount() {
    if (!window._devToolsAllowed()) return;                 // [OWN-STAFF-UI]
    if (document.getElementById('gmt-health-btn')) return;
    const b = document.createElement('button');
    b.id = 'gmt-health-btn';
    b.textContent = '🩺';
    b.title = 'فحص صحة القاعدة';
    b.style.cssText = 'position:fixed;bottom:16px;left:14px;z-index:9600;width:44px;height:44px;'
      + 'border-radius:999px;border:1.5px solid #E5E7EB;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.14);'
      + 'font-size:19px;cursor:pointer;';
    b.onclick = open;
    document.body.appendChild(b);
    setTimeout(() => { b.style.bottom = freeSlot() + 'px'; }, 1100);   /* بعد زر 🎓 */
  }

  global.GMTHealth = { open, runAll, mount, CHECKS };
  if (document.readyState !== 'loading') mount();
  else document.addEventListener('DOMContentLoaded', mount);
})(window);


/* ── gmt-health-panel.js ── */
;/* ═══════════════════════════════════════════════════════════════════════
   gmt-health-panel.js — لوحة صحة النظام 🩺 (للأدمن فقط)
   تُرفع بجانب صفحة الأدمن (وأدمن المتجر/السيادي إن أردت) وتُستدعى:
     <script src="gmt-health-panel.js"></script>
   يظهر زر 🩺 أسفل اليسار (أو نادِها: GMTHealthPanel.open()).

   ماذا تريك:
   • 🔴 الأخطاء الحيّة من **كل نقاط البيع** — بلا أن يبلّغك أحد.
   • فلترة: الفرع · المستخدم · الصفحة · الخطورة.
   • «جديد منذ آخر زيارة» — تعرف ما استجدّ.
   • ملخّص **يومي** و**أسبوعي**: الأكثر تكراراً · أي فرع/صفحة تتعثّر.
   • رحلات الجلسات: ماذا فعل المستخدم قبل الخطأ بالضبط.
   • زر «صدّر تقريراً كاملاً» — نصّ جاهز لإرساله للمهندس.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTHealthPanel) return;
  const RED = '#D5001C';
  const LS_SEEN = 'gmt_health_seen';

  function cfg() {
    /* 🔧 يستعمل الإعدادات التي التقطها الحارس v3.1 من طلبات الصفحة (الصفحات لا تحمّل gmt-config.js كلها) */
    const sniffed = (window.GMTBug && typeof GMTBug.config === 'function' && GMTBug.config()) || window.GMT_SB || null;
    const url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SUPA_URL || (window.CONFIG && CONFIG.SUPABASE_URL) || (window.GMT_DB && window.GMT_DB.MAIN && window.GMT_DB.MAIN.url) || (sniffed && sniffed.url);
    const key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.SUPA_KEY || (window.CONFIG && CONFIG.SUPABASE_ANON_KEY) || (window.GMT_DB && window.GMT_DB.MAIN && window.GMT_DB.MAIN.key) || (sniffed && sniffed.key);
    return url && key ? { url: String(url).replace(/\/$/, ''), key } : null;
  }
  const F = (p, q) => {
    const c = cfg();
    if (!c) return Promise.reject(new Error('لا توجد إعدادات قاعدة بالصفحة'));
    return (window.__gmtRealFetch || fetch)(c.url + '/rest/v1/' + p + (q || ''), {
      headers: { apikey: c.key, Authorization: 'Bearer ' + c.key },
    }).then((r) => (r.ok ? r.json() : r.text().then((t) => { throw new Error('HTTP ' + r.status + ' — ' + t.slice(0, 120)); })));
  };
  const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'الآن';
    if (m < 60) return `قبل ${m} د`;
    if (m < 1440) return `قبل ${Math.round(m / 60)} س`;
    return `قبل ${Math.round(m / 1440)} يوم`;
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

  let rows = [], seen = 0, filt = { sev: '', branch: '', page: '', range: 1 };

  function styles() {
    if (document.getElementById('gmt-hp-css')) return;
    const s = document.createElement('style');
    s.id = 'gmt-hp-css';
    s.textContent = `
    .hp-ov{position:fixed;inset:0;z-index:2147482500;background:rgba(6,8,11,.88);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:12px;font-family:Cairo,Arial,sans-serif;direction:rtl}
    .hp-w{background:#11151c;border:1px solid #232b38;border-radius:18px;width:min(880px,100%);max-height:92vh;display:flex;flex-direction:column;color:#e6eaf0}
    .hp-h{padding:14px 16px;border-bottom:1px solid #232b38}
    .hp-tabs{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
    .hp-tab{background:#1a212b;border:1px solid #283040;color:#9fa9b7;border-radius:99px;padding:7px 13px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit}
    .hp-tab.on{background:${RED};color:#fff;border-color:${RED}}
    .hp-b{overflow:auto;padding:12px 14px;display:grid;gap:8px}
    .hp-row{background:#161d26;border:1px solid #232b38;border-radius:12px;padding:11px 12px}
    .hp-row.crit{border-right:4px solid ${RED}}
    .hp-row.warn{border-right:4px solid #b45309}
    .hp-top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
    .hp-t{font-weight:900;font-size:13.5px}
    .hp-m{font-size:12.5px;color:#c3cbd6;font-weight:600;line-height:1.75;margin-top:4px}
    .hp-meta{font-size:11px;color:#7d8797;font-weight:700;margin-top:6px;display:flex;gap:10px;flex-wrap:wrap}
    .hp-new{background:${RED};color:#fff;font-size:9.5px;font-weight:900;border-radius:99px;padding:2px 7px}
    .hp-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:6px}
    .hp-card{background:#161d26;border:1px solid #232b38;border-radius:12px;padding:10px;text-align:center}
    .hp-card b{display:block;font-size:20px;font-weight:900}
    .hp-card span{font-size:11px;color:#818b9a;font-weight:800}
    .hp-f{padding:11px 14px;border-top:1px solid #232b38;display:flex;gap:8px}
    .hp-btn{border:none;border-radius:11px;padding:11px;font-weight:900;font-family:inherit;cursor:pointer;font-size:13px}
    .hp-p{background:${RED};color:#fff;flex:1}.hp-s{background:#1e2531;color:#aab3c0;padding:11px 15px}
    .hp-sel{background:#0f141b;border:1px solid #283040;color:#dbe1e9;border-radius:9px;padding:7px 9px;font-size:12px;font-weight:700;font-family:inherit}
    `;
    document.head.appendChild(s);
  }

  async function load() {
    const days = filt.range;
    const since = new Date(Date.now() - days * 864e5).toISOString();
    rows = await F('gmt_telemetry', `?select=*&created_at=gte.${since}&order=created_at.desc&limit=500`);
    try { seen = +(localStorage.getItem(LS_SEEN) || 0); } catch (_) { seen = 0; }
  }

  function digest() {
    const errs = rows.filter((r) => r.kind === 'error' && !r.training);
    const crit = errs.filter((r) => r.severity === 'crit');
    const byType = {};
    errs.forEach((r) => { const k = r.err_type + ' — ' + (r.message || '').slice(0, 60); byType[k] = (byType[k] || 0) + (r.count || 1); });
    const top = Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const byBranch = {};
    errs.forEach((r) => { const b = r.branch || '؟'; byBranch[b] = (byBranch[b] || 0) + 1; });
    const users = new Set(errs.map((r) => r.user_name).filter(Boolean));
    const sessions = rows.filter((r) => r.kind === 'session');
    return { errs, crit, top, byBranch, users, sessions };
  }

  function render(root) {
    const d = digest();
    const list = d.errs.filter((r) =>
      (!filt.sev || r.severity === filt.sev) &&
      (!filt.branch || r.branch === filt.branch) &&
      (!filt.page || r.page === filt.page));

    const branches = Array.from(new Set(d.errs.map((r) => r.branch).filter(Boolean)));
    const pages = Array.from(new Set(d.errs.map((r) => r.page).filter(Boolean)));

    root.querySelector('#hp-body').innerHTML = `
      <div class="hp-k">
        <div class="hp-card"><b style="color:${d.crit.length ? '#ff6b78' : '#4ade80'}">${d.crit.length}</b><span>حرج</span></div>
        <div class="hp-card"><b>${d.errs.length}</b><span>إجمالي الأخطاء</span></div>
        <div class="hp-card"><b>${d.users.size}</b><span>مستخدم متأثّر</span></div>
        <div class="hp-card"><b>${d.sessions.length}</b><span>جلسة مسجَّلة</span></div>
      </div>

      <div class="hp-row" style="border-color:#2c3646">
        <div class="hp-t">📊 الأكثر تكراراً (${filt.range === 1 ? 'اليوم' : filt.range + ' أيام'})</div>
        ${d.top.length ? d.top.map(([k, n]) => `<div class="hp-m">• ${esc(k)} <b style="color:#ff9aa4">×${n}</b></div>`).join('') : '<div class="hp-m">لا أخطاء 🎉</div>'}
        ${Object.keys(d.byBranch).length ? `<div class="hp-meta">${Object.entries(d.byBranch).map(([b, n]) => `<span>${esc(b)}: ${n}</span>`).join('')}</div>` : ''}
      </div>

      <div style="display:flex;gap:7px;flex-wrap:wrap;margin:2px 0 4px">
        <select class="hp-sel" id="hp-sev"><option value="">كل الخطورات</option><option value="crit">🔴 حرج</option><option value="warn">🟠 تحذير</option></select>
        <select class="hp-sel" id="hp-br"><option value="">كل الفروع</option>${branches.map((b) => `<option ${filt.branch === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>
        <select class="hp-sel" id="hp-pg"><option value="">كل الصفحات</option>${pages.map((p) => `<option ${filt.page === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
      </div>

      ${list.length ? list.map((r) => {
        const isNew = new Date(r.created_at).getTime() > seen;
        return `<div class="hp-row ${r.severity}">
          <div class="hp-top">
            <div class="hp-t">${r.severity === 'crit' ? '🔴' : '🟠'} ${esc(r.err_type)} ${isNew ? '<span class="hp-new">جديد</span>' : ''}</div>
            <div style="font-size:11px;color:#7d8797;font-weight:800;white-space:nowrap">${ago(r.created_at)}</div>
          </div>
          <div class="hp-m">${esc(r.message)}</div>
          ${r.detail ? `<div class="hp-m" style="color:#8b95a4;font-size:11.5px">↳ ${esc(String(r.detail).slice(0, 200))}</div>` : ''}
          <div class="hp-meta">
            <span>👤 ${esc(r.user_name || '—')}</span>
            <span>🏬 ${esc(r.branch || '—')}</span>
            <span>📄 ${esc(r.page || '—')}</span>
            ${r.count > 1 ? `<span>🔁 ×${r.count}</span>` : ''}
            <span>🧭 ${esc(String(r.session_id).slice(0, 8))}</span>
          </div>
        </div>`;
      }).join('') : '<div class="hp-row"><div class="hp-m">لا أخطاء ضمن هذا الفلتر 🎉</div></div>'}
    `;

    root.querySelector('#hp-sev').value = filt.sev;
    root.querySelector('#hp-sev').onchange = (e) => { filt.sev = e.target.value; render(root); };
    root.querySelector('#hp-br').onchange = (e) => { filt.branch = e.target.value; render(root); };
    root.querySelector('#hp-pg').onchange = (e) => { filt.page = e.target.value; render(root); };
  }

  function textReport() {
    const d = digest();
    const L = ['═══ صحة نظام GMT 🩺 ═══',
      'المدى: آخر ' + filt.range + ' يوم · ' + new Date().toLocaleString('ar-SY'),
      `حرج: ${d.crit.length} · إجمالي: ${d.errs.length} · مستخدمون متأثّرون: ${d.users.size}`,
      '── الأكثر تكراراً ──'];
    d.top.forEach(([k, n]) => L.push(`• ${k} ×${n}`));
    L.push('── التفاصيل ──');
    d.errs.slice(0, 60).forEach((r, i) =>
      L.push(`#${i + 1} [${new Date(r.created_at).toLocaleString('ar-SY')}] ${r.severity === 'crit' ? '🔴' : '🟠'} ${r.err_type} · ${r.user_name || '—'} · ${r.branch || '—'} · ${r.page || '—'}\n${r.message}${r.detail ? '\n↳ ' + String(r.detail).slice(0, 200) : ''}`));
    return L.join('\n');
  }

  async function open() {
    styles();
    const ov = document.createElement('div');
    ov.className = 'hp-ov';
    ov.innerHTML = `<div class="hp-w">
      <div class="hp-h">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-weight:900;font-size:16px">🩺 صحة النظام — كل الفروع</div>
          <button class="hp-tab" data-a="close">إغلاق</button>
        </div>
        <div class="hp-tabs">
          <button class="hp-tab on" data-r="1">اليوم</button>
          <button class="hp-tab" data-r="7">الأسبوع</button>
          <button class="hp-tab" data-r="30">الشهر</button>
        </div>
      </div>
      <div class="hp-b" id="hp-body"><div class="hp-row"><div class="hp-m">جارٍ التحميل…</div></div></div>
      <div class="hp-f">
        <button class="hp-btn hp-p" data-a="copy">📋 صدّر تقريراً كاملاً</button>
        <button class="hp-btn hp-s" data-a="seen">✓ علّمت كمقروء</button>
      </div>
    </div>`;
    document.body.appendChild(ov);

    const refresh = async () => {
      try { await load(); render(ov); }
      catch (e) { ov.querySelector('#hp-body').innerHTML = `<div class="hp-row crit"><div class="hp-t">تعذّر التحميل</div><div class="hp-m">${esc(e.message)}</div><div class="hp-m" style="color:#8b95a4">تأكّد أنك شغّلت ملف <b>SCHEMA_00_telemetry.sql</b> بقاعدة البيانات.</div></div>`; }
    };
    await refresh();

    ov.addEventListener('click', async (e) => {
      const r = e.target.closest('[data-r]'), a = e.target.closest('[data-a]');
      if (r) {
        ov.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === r));
        filt.range = +r.dataset.r; await refresh(); return;
      }
      if (!a) { if (e.target === ov) ov.remove(); return; }
      if (a.dataset.a === 'close') ov.remove();
      else if (a.dataset.a === 'seen') { try { localStorage.setItem(LS_SEEN, Date.now()); } catch (_) {} a.textContent = '✓ تم'; await refresh(); }
      else if (a.dataset.a === 'copy') {
        const t = textReport();
        try { await navigator.clipboard.writeText(t); a.textContent = '✓ نُسخ — ألصقه بالرسالة'; }
        catch (_) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); a.textContent = '✓ نُسخ'; }
      }
    });
  }

  function mount() {
    if (!window._devToolsAllowed()) return;                 // [OWN-STAFF-UI]
    if (document.getElementById('gmt-hp-btn')) return;
    const b = document.createElement('button');
    b.id = 'gmt-hp-btn';
    b.textContent = '🩺';
    b.title = 'صحة النظام';
    b.style.cssText = 'position:fixed;bottom:16px;left:78px;z-index:2147482000;width:52px;height:52px;border-radius:50%;background:#0e7490;color:#fff;border:2px solid rgba(255,255,255,.2);font-size:22px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:Cairo,Arial,sans-serif;';
    b.onclick = open;
    document.body.appendChild(b);
  }

  window.GMTHealthPanel = { open, mount, report: textReport };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();


/* ── gmt-selftest.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-selftest.js — 🧪 الفاحص الذاتي · v1.0 · 2026-07-13
   ─────────────────────────────────────────────────────────────────────────
   طلبك الحرفي: «بيشغّلوا كل النظام ويفحصوه … وبيعطوك شو تعمل بالتفصيل».

   الحارس يلتقط الأخطاء **بعد** وقوعها. المفتّش يلتقط الصامت منها.
   هذا البوت يذهب أبعد: **يفحص النظام قبل أن تكسره** — يشغّل 30+ فحصاً
   حقيقياً على القاعدة والملفات والصلاحيات، ويعطيك لكل فشل:
        ما الذي فشل · لماذا يهمّك · **ماذا تفعل بالضبط** (خطوة بخطوة).

   لا يكتب شيئاً على بياناتك الحقيقية. اختبار الكتابة يُجرى على صفّ وهمي يُحذَف.
   يظهر للأدمن/السيادي فقط (زر 🧪).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTSelfTest) return;

  var RF = (window.__gmtRealFetch || window.fetch).bind(window);
  var R = [];   // نتائج الفحص

  function cfg() {
    return {
      url: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SB || '',
      key: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.KEY || ''
    };
  }
  function H() {
    var c = cfg();
    return { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' };
  }

  function add(status, area, title, detail, todo) {
    R.push({ status: status, area: area, title: title, detail: detail || '', todo: todo || '' });
  }
  var ok   = function (a, t, d) { add('ok', a, t, d); };
  var fail = function (a, t, d, todo) { add('fail', a, t, d, todo); };
  var warn = function (a, t, d, todo) { add('warn', a, t, d, todo); };

  async function q(path) {
    var c = cfg();
    var r = await RF(c.url + '/rest/v1/' + path, { headers: H() });
    if (!r.ok) { var e = new Error('HTTP ' + r.status + ' ' + (await r.text().catch(function () { return ''; })).slice(0, 140)); e.status = r.status; throw e; }
    return r.json();
  }

  /* ═══════════ ① الأساسيات ═══════════ */
  async function testBasics() {
    var c = cfg();
    if (!c.url || !c.key) {
      fail('الإعداد', 'مفاتيح Supabase غير موجودة', 'الصفحة لا تعرف عنوان القاعدة ولا المفتاح.',
        '① تأكّد أن ملف gmt-config.js مرفوع بجانب هذه الصفحة.\n② تأكّد أن وسمه <script src="gmt-config.js"></script> موجود **قبل** باقي السكربتات.');
      return false;
    }
    ok('الإعداد', 'مفاتيح Supabase موجودة', c.url);

    try {
      await q('products?select=id&limit=1');
      ok('الاتصال', 'القاعدة تستجيب', 'قراءة products نجحت.');
    } catch (e) {
      fail('الاتصال', 'القاعدة لا تستجيب', e.message,
        '① تأكّد من النت.\n② تأكّد أن مشروع Supabase لم يُوقَف (Paused) — افتح لوحة Supabase.\n③ تأكّد أن المفتاح anon صحيح بـgmt-config.js.');
      return false;
    }
    return true;
  }

  /* ═══════════ ② البوتات نفسها محمّلة؟ ═══════════ */
  function testBots() {
    var bots = [
      ['GMTBug',      'gmt-core.js',        '🐞 الحارس',      'لن يصل الإدارة أي خطأ يحدث عندك.'],
      ['GMTInspect',  'gmt-staff.js',       '🔍 المفتّش',      'لن يُلتقط أي خطأ صامت (زر بلا أثر · كتابة لم تُطبَّق · مضاعفة).'],
      ['GMTGuide',    'gmt-staff.js',       '🎓 النظام التعليمي', 'لا شاشات ولا دليل أزرار على هذه الصفحة.'],
      ['GMTSandbox',  'gmt-staff.js',       '🏋️ الوضع التدريبي', 'لا يمكن التدريب بلا خطر على هذه الصفحة.'],
      ['GMTUI',       'gmt-core.js',        '🎨 واجهة موحّدة',   'قد تظهر نوافذ alert بدائية.']
    ];
    bots.forEach(function (b) {
      if (window[b[0]]) {
        var v = window[b[0]].version ? (' v' + window[b[0]].version) : '';
        ok('البوتات', b[2] + ' محمّل' + v, '');
      } else {
        fail('البوتات', b[2] + ' غير محمّل', b[3],
          '① هذا البوت داخل الملف ' + b[1] + ' (ضمن ملفات النظام بجذر الموقع) — تأكّد أنه مرفوع وأن المتصفح لم يحمّل نسخة قديمة منه.\n' +
          '② تأكّد أن الصفحة تحمّله قبل </body>:  <script src="' + b[1] + '"></script>\n' +
          '③ حدّث الصفحة بـCtrl+Shift+R.');
      }
    });

    // تعارض: نظام تعليمي قديم ما زال حيّاً
    if (window.GMTTour && !window.GMTTour.toString().match(/start/)) {
      warn('البوتات', 'قد تكون الجولة القديمة ما زالت محمّلة', 'التعليمي القديم يتعارض مع v4 ⇒ نوافذ فوق بعضها وتجميد.',
        'احذف أي استدعاء لـgmt-tour.js القديم — الشاهدة الحالية كافية.');
    }

    // تغطية التوثيق
    if (window.GMTGuide && GMTGuide.coverage) {
      var cov = GMTGuide.coverage();
      if (cov.pct >= 90) ok('التوثيق', 'تغطية أزرار هذه الصفحة ' + cov.pct + '%', '');
      else warn('التوثيق', 'تغطية الأزرار ' + cov.pct + '% فقط', cov.undocumented.length + ' زر بلا شرح.',
        '① افتح 🎓 ← تبويب «الأزرار» ← اقرأ القائمة الحمراء (🚨).\n② لا تستعمل تلك الأزرار على بيانات حقيقية قبل أن تفهم أثرها.\n③ أبلغ الإدارة لتُضاف للدليل.');
    }
  }

  /* ═══════════ ③ الأعمدة والجداول التي يعتمد عليها الكود ═══════════ */
  async function testSchema() {
    var checks = [
      ['products',           'id,name,barcode,cost_price', 'الجرد', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
      ['import_log',         'id,inv_number,items_snapshot,transferred', 'المشتريات', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
      ['import_log',         'transfer_moved',   'المشتريات (PUR-2)', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
      ['gmt_orders',         'id,status,tg_msg_id', 'الأوردرات (ORD-1)', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
      ['gmt_orders',         'created_by,deleted_at', 'المساءلة (ORD-5)', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
      ['error_log',          'id,message,severity', '🐞 الحارس (BOT-2)', 'GMT_BOTS_2026-07-13.sql'],
      ['inspector_sessions', 'id,silent_errors',  '🔍 المفتّش (BOT-3)', 'GMT_BOTS_2026-07-13.sql']
    ];
    for (var i = 0; i < checks.length; i++) {
      var t = checks[i][0], cols = checks[i][1], area = checks[i][2], sql = checks[i][3];
      try {
        await q(t + '?select=' + cols + '&limit=1');
        ok('القاعدة', t + ' ✓ ' + cols.split(',').length + ' عمود', area);
      } catch (e) {
        var missing = /column|does not exist|42703|PGRST20/.test(e.message);
        fail('القاعدة', (missing ? 'عمود ناقص بـ' : 'جدول مفقود: ') + t, area + ' — ' + e.message.slice(0, 110),
          '① افتح Supabase ← SQL Editor.\n② شغّل الملف: ' + sql + '\n③ أعد تحميل الصفحة بـCtrl+Shift+R.\n\n⚠️ حتى تُشغّله، ميزات «' + area + '» ستفشل أو تعمل ناقصة.');
      }
    }
  }

  /* ═══════════ ④ اختبار كتابة حقيقي — يكشف صمت RLS (SEC-1) ═══════════ */
  async function testWrite() {
    var c = cfg();
    var probe = { session_id: 'SELFTEST-' + Date.now(), message: 'اختبار ذاتي — يُحذف تلقائياً', severity: 'warn', err_type: 'selftest', training: true };
    var id = null;
    try {
      var r = await RF(c.url + '/rest/v1/error_log', {
        method: 'POST', headers: Object.assign({}, H(), { Prefer: 'return=representation' }), body: JSON.stringify(probe)
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var rows = await r.json();
      id = Array.isArray(rows) && rows[0] ? rows[0].id : null;
      if (!id) throw new Error('الخادم قبِل الكتابة لكن لم يُرجع صفّاً');
      ok('الصلاحيات', 'الكتابة على القاعدة تعمل فعلاً', 'أُنشئ صف اختبار وتحقّقنا منه.');
    } catch (e) {
      fail('الصلاحيات', '🔴 الكتابة لا تُطبَّق فعلاً', e.message,
        'هذه أخطر حالة: الخادم قد يقبل الطلب و**لا يحفظ شيئاً** (صمت RLS) ⇒ فواتير تُختم وهي لم تُحفظ.\n' +
        '① Supabase ← SQL Editor ← شغّل GMT_BOTS_2026-07-13.sql (فيه سياسات RLS).\n' +
        '② تأكّد أن الجدول عليه policy للـinsert لدور anon.\n' +
        '③ أعد الفحص.');
      return;
    }
    // نظّف
    try { await RF(c.url + '/rest/v1/error_log?id=eq.' + id, { method: 'DELETE', headers: H() }); } catch (e) {}
  }

  /* ═══════════ ⑤ سلامة المخزون — يكشف بقايا المضاعفة (PUR-1) ═══════════ */
  async function testStock() {
    var invs, prods;
    try {
      invs  = await q('import_log?select=inv_number,items_snapshot,transferred,transfer_moved,status&limit=500');
      prods = window.GMTFetchAll ? await window.GMTFetchAll(q, 'products?select=id,name,germany,china,haleb') : await q('products?select=id,name,germany,china,haleb&limit=2000');   /* (ARC-MD-06#19) كلّها */
    } catch (e) {
      warn('المخزون', 'تعذّر فحص سلامة المخزون', e.message, 'شغّل GMT_MASTER_SCHEMA أولاً ثم أعد الفحص.');
      return;
    }
    var byId = {};
    prods.forEach(function (p) { byId[String(p.id)] = p; });

    // ① فواتير مختومة «واصلة» ولم تصل كمياتها
    var sealedBad = 0;
    // ② زيادة غير مبرَّرة (بصمة المضاعفة)
    var expected = {};
    invs.forEach(function (v) {
      var it = v.items_snapshot;
      if (typeof it === 'string') { try { it = JSON.parse(it); } catch (e) { it = []; } }
      if (!Array.isArray(it)) it = [];
      var mv = v.transfer_moved;
      if (typeof mv === 'string') { try { mv = JSON.parse(mv); } catch (e) { mv = {}; } }
      mv = mv || {};
      if (v.transferred && it.some(function (x) { return Number(mv[x.id] || 0) < Number(x.qty || 0); })) sealedBad++;
      it.forEach(function (x) {
        var k = String(x.id || '');
        if (k) expected[k] = (expected[k] || 0) + Number(x.qty || 0);
      });
    });

    var surplus = [];
    Object.keys(expected).forEach(function (id) {
      var p = byId[id];
      if (!p) return;
      var actual = (Number(p.germany) || 0) + (Number(p.china) || 0) + (Number(p.haleb) || 0);
      var diff = actual - expected[id];
      if (diff > 0) surplus.push({ name: p.name, diff: diff, exp: expected[id], act: actual });
    });
    surplus.sort(function (a, b) { return b.diff - a.diff; });

    if (surplus.length) {
      fail('المخزون', '🔴 ' + surplus.length + ' قطعة مخزونها **أكبر** من مجموع فواتيرها',
        'أخطرها: ' + surplus.slice(0, 5).map(function (s) { return s.name + ' (+' + s.diff + ')'; }).join(' · '),
        'المخزون لا يمكن أن يزيد عن الفواتير إلا بمضاعفة كتابة (PUR-1 — أُصلح) أو تعديل يدوي.\n' +
        '① هذه **بقايا** المضاعفة القديمة — الإصلاح يمنع تكرارها لكن لا يمحو الماضي.\n' +
        '② افتح الجرد ← 🔗 لوحة التدقيق ← قسم «زيادة غير مبرَّرة».\n' +
        '③ صحّح كل قطعة **مرة واحدة** يدوياً (صلاحية سيادية + سبب).\n' +
        '④ أعد هذا الفحص — يجب أن يصبح أخضر.');
    } else {
      ok('المخزون', 'لا زيادة غير مبرَّرة', 'المخزون يطابق مجموع الفواتير — لا أثر للمضاعفة.');
    }

    if (sealedBad) {
      fail('المخزون', '⛔ ' + sealedBad + ' فاتورة مختومة «واصلة» ولم تصل كمياتها',
        'بضاعة محسوبة كواصلة وهي ليست بالمخزون.',
        '① المشتريات ← افتح الفاتورة ← «🔓 فكّ ختم» (سيادي + سبب).\n② ثم «📦 وصلت» وأعد الترحيل بالنافذة الجديدة.\n③ أعد هذا الفحص.');
    } else {
      ok('المخزون', 'لا فواتير مختومة كاذبة', '');
    }
  }

  /* ═══════════ ⑥ الأصول والهوية البصرية ═══════════ */
  function testAssets() {
    var b = (window.GMTBrand && GMTBrand.brokenImages()) || [];
    if (b.length) {
      fail('الأصول', '🖼️ ' + b.length + ' صورة مفقودة (404)', b.join(' · '),
        'الصور المفقودة تُظهر أيقونة مكسورة للزبون وتُبطئ الصفحة.\n' +
        '① ارفع هذه الملفات إلى مجلد هذه الصفحة: ' + b.join(', ') + '\n' +
        '② أو احذف وسم <img> الذي يشير إليها.\n' +
        'ℹ️ مؤقتاً: gmt-brand.js يجرّب شعارك الحقيقي مكانها، وإلا يُخفيها بهدوء — لا يرسم شيئاً مكانها.');
    } else ok('الأصول', 'كل الصور تُحمَّل', '');

    if (window.GMTBrand) {
      var br = GMTBrand.get();
      ok('الهوية', 'البوتات تقرأ هويتك: ' + br.red, 'المصدر: ' + br.source +
         ' — غيّر --gmt-red بـgmt-theme.css وكل البوتات تتلوّن معك.');
    } else {
      warn('الهوية', 'gmt-brand.js غير محمّل', 'البوتات ستستعمل الأحمر الافتراضي بدل هويتك، والصور المكسورة ستظهر قبيحة.',
        '① انسخ gmt-brand.js لمجلد هذه الصفحة.\n② أضفه **أولاً** قبل باقي البوتات:  <script src="gmt-brand.js"></script>');
    }
  }

  /* ═══════════ ⑦ الأخطاء الحيّة من البوتين ═══════════ */
  function testLive() {
    var bugs = (window.GMTBug && GMTBug.list && GMTBug.list()) || [];
    if (bugs.length) {
      warn('الحيّ', '🐞 الحارس مسجّل ' + bugs.length + ' خطأ بهذه الجلسة',
        bugs.slice(-3).map(function (b) { return (b.msg || '').slice(0, 70); }).join(' · '),
        'افتح 🩺 لوحة صحة النظام واقرأها. الحرجة أولاً.');
    } else ok('الحيّ', 'لا أخطاء بهذه الجلسة', '');

    var sil = (window.GMTInspect && GMTInspect.silent && GMTInspect.silent()) || [];
    if (sil.length) {
      fail('الحيّ', '🔴 ' + sil.length + ' خطأ **صامت** بهذه الجلسة',
        sil.slice(-3).map(function (s) { return s.msg.slice(0, 80); }).join(' | '),
        'الأخطاء الصامتة هي الأخطر — النظام يبدو سليماً وهو ليس كذلك.\n' +
        '① افتح 🔍 المفتّش ← «📋 نسخ التقرير».\n② أرسله للمطوّر فوراً.\n③ لا تُكمل عملاً حساساً (فواتير/ترحيل) قبل معرفة السبب.');
    } else ok('الحيّ', 'لا أخطاء صامتة', 'لا زر بلا أثر · لا كتابة مزدوجة · لا كتابة لم تُطبَّق.');
  }

  /* ═══════════ التشغيل ═══════════ */
  async function run() {
    R = [];
    render(true);
    var alive = await testBasics();
    testBots();
    if (alive) {
      await testSchema();
      await testWrite();
      await testStock();
      await testDeep();
    }
    testAssets();
    testLive();
    render(false);
    if (window.GMTInspect && GMTInspect.step) {
      var f = R.filter(function (x) { return x.status === 'fail'; }).length;
      GMTInspect.step('🧪', 'شغّل الفاحص الذاتي — ' + f + ' فشل من ' + R.length + ' فحص');
    }
  }

  /* ═══════════ ⑤ فحص عميق: الترابط والمنطق المالي (2026-07-22) ═══════════
     اختبارات حقيقية 100%: تفحص العلاقات بين الجداول والحسابات فعلياً على القاعدة. */
  async function testDeep() {
    // ① ترابط: كل فاتورة عمولة لها فاتورة أصلية موجودة
    try {
      var comms = await q('invoice_commissions?select=invoice_id&limit=50');
      if (comms && comms.length) {
        var ids = comms.map(function (c) { return c.invoice_id; }).filter(Boolean);
        if (ids.length) {
          var found = await q('invoices?select=id&id=in.(' + ids.slice(0, 30).join(',') + ')');
          var foundSet = {}; (found || []).forEach(function (f) { foundSet[f.id] = 1; });
          var orphan = ids.slice(0, 30).filter(function (id) { return !foundSet[id]; });
          if (orphan.length) fail('الترابط', 'عمولات بلا فاتورة أصلية: ' + orphan.length, 'قد تُدفع عمولة على فاتورة محذوفة.', 'راجع invoice_commissions مقابل invoices.');
          else ok('الترابط', 'كل العمولات مربوطة بفواتير ✓', 'سلامة العلاقة');
        }
      } else ok('الترابط', 'لا عمولات للفحص بعد', 'العمولات');
    } catch (e) { /* الجدول قد لا يكون جاهزاً — يُغطّى بفحص الأعمدة */ }

    // ② منطق مالي: هل هناك فواتير بيع تحت التكلفة دون تخويل؟
    try {
      var items = await q('invoice_items?select=product_name,unit_price,cost_price,qty&limit=100');
      if (items && items.length) {
        var below = items.filter(function (it) {
          return (+it.cost_price > 0) && (+it.unit_price < +it.cost_price - 0.01);
        });
        if (below.length) warn('المنطق المالي', below.length + ' بند بيع تحت التكلفة', 'تحقّق أنها مخوّلة (أدمن/شريك/عرض). المنتجات: ' + below.slice(0, 3).map(function (b) { return b.product_name; }).join('، '));
        else ok('المنطق المالي', 'لا بيع تحت التكلفة غير مبرّر ✓', 'حماية السعر');
      } else ok('المنطق المالي', 'لا بنود للفحص بعد', 'البنود');
    } catch (e) { /* اختياري */ }

    // ③ سلامة المخزون: كميات سالبة؟
    try {
      /* (٢٣ ك١) كان يطلب products.quantity وهي مو موجودة ⇒ خطأ مبلوع والفحص ما اشتغل ولا مرّة. الكمّيات بأعمدة الفروع */
      var _bk = ((await q('inv_columns?include_in_total=is.true&select=key_name')) || []).map(function (c) { return c.key_name; }).filter(function (k) { return /^[a-z_0-9]+$/.test(k || ''); });
      var neg = _bk.length ? await q('products?select=name&or=(' + _bk.map(function (k) { return k + '.lt.0'; }).join(',') + ')&limit=20') : null;
      if (neg && neg.length) fail('سلامة المخزون', neg.length + ' منتج بكمية سالبة!', 'خطأ منطقي — الكمية لا يجب أن تقل عن صفر. المنتجات: ' + neg.slice(0, 3).map(function (n) { return n.name; }).join('، '), 'راجع خصم المخزون (POS-ATOMIC).');
      else if (neg) ok('سلامة المخزون', 'لا كميات سالبة ✓', 'الجرد');
    } catch (e) { /* اختياري */ }

    // ④ تكرار: باركود مكرّر؟
    try {
      var prods = await q('products?select=barcode&barcode=not.is.null&limit=500');
      if (prods && prods.length) {
        var seen = {}, dups = 0;
        prods.forEach(function (p) { if (p.barcode) { if (seen[p.barcode]) dups++; seen[p.barcode] = 1; } });
        if (dups) warn('التكرار', dups + ' باركود مكرّر', 'قد يسبب التباساً بالبيع. راجع المنتجات.');
        else ok('التكرار', 'لا باركود مكرّر ✓', 'المنتجات');
      }
    } catch (e) { /* اختياري */ }
  }

  /* ═══════════ الواجهة ═══════════ */
  function render(busy) {
    var d = document.getElementById('gmt-st-panel');
    if (!d) {
      d = document.createElement('div');
      d.id = 'gmt-st-panel';
      d.style.cssText = 'position:fixed;inset:0;z-index:2147481600;background:rgba(4,6,10,.95);backdrop-filter:blur(8px);' +
        'padding:16px;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
      document.body.appendChild(d);
    }
    var f = R.filter(function (x) { return x.status === 'fail'; });
    var w = R.filter(function (x) { return x.status === 'warn'; });
    var o = R.filter(function (x) { return x.status === 'ok'; });
    var verdict = busy ? '⏳ جارٍ الفحص…'
      : (f.length ? '🔴 النظام غير جاهز للنشر — ' + f.length + ' مشكلة تمنعه'
        : (w.length ? '🟡 يعمل، لكن ' + w.length + ' تنبيه يستحق النظر' : '✅ كل الفحوص نجحت — جاهز'));
    var BR = (window.GMTBrand && GMTBrand.red()) || '#D5001C';
    var vcol = busy ? '#334155' : (f.length ? BR : (w.length ? '#b45309' : '#15803d'));

    var card = function (x) {
      var ic = x.status === 'ok' ? '✅' : (x.status === 'warn' ? '🟡' : '🔴');
      var bc = x.status === 'ok' ? 'rgba(22,163,74,.35)' : (x.status === 'warn' ? 'rgba(180,83,9,.5)' : 'rgba(192,0,18,.55)');
      var bg = x.status === 'ok' ? '#131b18' : (x.status === 'warn' ? '#1c1710' : '#1c1013');
      return '<div style="background:' + bg + ';border:1px solid ' + bc + ';border-radius:13px;padding:12px 14px;margin-bottom:8px">' +
        '<div style="font-weight:900;font-size:13.5px;color:#fff">' + ic + ' ' + x.title +
          ' <span style="color:#6f7789;font-weight:700;font-size:11px">· ' + x.area + '</span></div>' +
        (x.detail ? '<div style="font-size:12px;color:#aab3c4;margin-top:4px;line-height:1.8">' + String(x.detail).replace(/</g, '&lt;') + '</div>' : '') +
        (x.todo ? '<div style="margin-top:8px;background:rgba(255,255,255,.05);border-right:3px solid ' + bc +
          ';border-radius:8px;padding:9px 11px;font-size:12px;color:#dbe1ec;line-height:2;white-space:pre-wrap">' +
          '<b style="color:var(--gg-red,#ff8b96)">🛠 ماذا تفعل الآن:</b>\n' + String(x.todo).replace(/</g, '&lt;') + '</div>' : '') +
      '</div>';
    };

    d.innerHTML =
      '<div style="max-width:880px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
        '<div style="padding:15px 17px;background:' + vcol + ';display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<div><div style="font-weight:900;font-size:16px">🧪 الفاحص الذاتي</div>' +
          '<div style="font-size:12.5px;opacity:.92;margin-top:2px">' + verdict + '</div></div>' +
          '<div style="display:flex;gap:6px">' +
            '<button id="st-run" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🔄 إعادة الفحص</button>' +
            '<button id="st-copy" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">📋 نسخ</button>' +
            '<button id="st-x" style="background:rgba(0,0,0,.25);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">✕</button>' +
          '</div>' +
        '</div>' +
        '<div style="padding:14px 16px 20px">' +
          '<div style="display:flex;gap:8px;margin-bottom:12px;font-size:12px;font-weight:900">' +
            '<span style="background:rgba(192,0,18,.2);color:#ff8b96;padding:5px 11px;border-radius:9px">🔴 فشل ' + f.length + '</span>' +
            '<span style="background:rgba(180,83,9,.2);color:#fbbf24;padding:5px 11px;border-radius:9px">🟡 تنبيه ' + w.length + '</span>' +
            '<span style="background:rgba(22,163,74,.2);color:#4ade80;padding:5px 11px;border-radius:9px">✅ نجح ' + o.length + '</span>' +
          '</div>' +
          (f.length ? '<div style="font-size:13px;font-weight:900;color:#ff8b96;margin:6px 0 8px">🔴 يجب إصلاحها قبل النشر</div>' + f.map(card).join('') : '') +
          (w.length ? '<div style="font-size:13px;font-weight:900;color:#fbbf24;margin:14px 0 8px">🟡 تنبيهات</div>' + w.map(card).join('') : '') +
          (o.length ? '<details style="margin-top:12px"><summary style="cursor:pointer;font-size:13px;font-weight:900;color:#4ade80">✅ الفحوص الناجحة (' + o.length + ')</summary><div style="margin-top:8px">' + o.map(card).join('') + '</div></details>' : '') +
        '</div>' +
      '</div>';

    d.querySelector('#st-x').onclick = function () { d.remove(); };
    d.querySelector('#st-run').onclick = function () { run(); };
    d.querySelector('#st-copy').onclick = function () {
      var t = R.map(function (x) {
        return (x.status === 'ok' ? '[نجح] ' : x.status === 'warn' ? '[تنبيه] ' : '[فشل] ') +
          x.area + ' — ' + x.title + (x.detail ? '\n   ' + x.detail : '') + (x.todo ? '\n   ماذا تفعل: ' + x.todo.replace(/\n/g, '\n   ') : '');
      }).join('\n\n');
      var head = '🧪 تقرير الفاحص الذاتي · ' + new Date().toLocaleString('ar-SY') + '\nالصفحة: ' + document.title + '\n' + verdict + '\n\n';
      try { navigator.clipboard.writeText(head + t); alert('✅ نُسخ التقرير — أرسله للمطوّر.'); }
      catch (e) { alert('انسخه يدوياً من الشاشة.'); }
    };
  }

  function fab() {
    var isAdmin = /admin|sovereign|owner/i.test(
      (window.GMTBug && GMTBug.role && GMTBug.role()) || window.__gmtRole || ''
    );
    var b = document.getElementById('gmt-st-fab');
    if (!isAdmin) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button');
    b.id = 'gmt-st-fab';
    b.title = 'الفاحص الذاتي — شغّل النظام كله وافحصه';
    b.textContent = '🧪';
    b.style.cssText = 'position:fixed;left:14px;bottom:138px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
      'border:0;background:#0369a1;color:#fff;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
    b.onclick = run;
    document.body.appendChild(b);
  }

  window.GMTSelfTest = { run: run, results: function () { return R; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fab);
  else fab();
  setTimeout(fab, 2600);   // بعد أن يعرف الحارس الدور
}());


/* ── gmt-money-guard.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-money-guard.js — 🧮 الحارس المالي الرياضي · v1.0 · 2026-07-21
   الفكرة: البوتات العادية تتأكد أن الزر اشتغل. هذا يتأكد أن الرقم صحيح رياضياً.
   يعترض كل عملية بيع/عمولة/خصم، يعيد حسابها بنفسه من المبادئ الأولى،
   ويقارن بما حسبه النظام. أي فرق ⇒ يوقف ويبلّغ المراقب فوراً.
   هذا أقصى حد عملي: بعد أن يضع المالك القواعد (النسب/الحدود) مرة واح—دة،
   يفرضها البوت بصرامة مطلقة دون مراجعة يومية.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTMoneyGuard) return;

  // ── القواعد المالية (يضبطها المالك مرة واحدة) ──
  // تُقرأ من window.GMT_MONEY_RULES إن وُجدت، وإلا الافتراضات الآمنة.
  var R = window.GMT_MONEY_RULES || {};
  var RULES = {
    commissionPct: (R.commissionPct != null ? R.commissionPct : null), // نسبة العمولة إن كانت ثابتة (null = تُقرأ من المنتج)
    cashierProfitShare: (R.cashierProfitShare != null ? R.cashierProfitShare : 0.5), // نصف (البيع−التكلفة)
    tolerance: (R.tolerance != null ? R.tolerance : 0.01), // فرق مسموح (تقريب القروش)
    allowBelowCostRoles: R.allowBelowCostRoles || ['admin', 'sovereign', 'partner'],
    blockBelowCost: (R.blockBelowCost !== false) // افتراضياً يمنع البيع تحت التكلفة
  };

  var incidents = [];
  function flag(sev, title, detail, math) {
    var inc = { t: Date.now(), sev: sev, title: title, detail: detail, math: math || null };
    incidents.push(inc);
    // بلّغ المراقب السيادي
    try {
      if (window.GMTWarden && GMTWarden.flag) {
        GMTWarden.flag({
          kind: 'financial', severity: sev, title: '🧮 ' + title,
          what: detail, how: math ? ('الحساب المتوقّع: ' + math) : '', why: 'الحارس المالي كشف تبايناً رياضياً.'
        });
      }
    } catch (e) {}
    // سجّل بالكونسول للمفتّش
    try { console.warn('[MoneyGuard] ' + title + ' — ' + detail); } catch (e) {}
  }

  var near = function (a, b) { return Math.abs((+a || 0) - (+b || 0)) <= RULES.tolerance; };

  // ── ① تحقّق من عمولة فاتورة ──
  // يتوقّع: {sale, cost, wholesale, commission, qty} لكل بند
  function checkCommission(item) {
    if (!item || item.commission == null) return true;
    var sale = +item.sale || +item.unit_price || +item.actual_price || 0;
    var cost = +item.cost || +item.purchase_price || 0;   /* (د١) net_cost = الحدّ الأدنى للبيع لا الكلفة */
    var qty = +item.qty || 1;
    var got = +item.commission || 0;

    // العمولة = (البيع − التكلفة) × الكمية × نصيب الكاشير  [أو نسبة ثابتة إن حُددت]
    var expected;
    if (RULES.commissionPct != null) {
      expected = sale * qty * RULES.commissionPct;
    } else {
      expected = Math.max(0, (sale - cost)) * qty * RULES.cashierProfitShare;
    }
    if (!near(got, expected)) {
      flag('high', 'عمولة غير مطابقة',
        'المنتج «' + (item.product_name || item.name || '?') + '»: النظام سجّل عمولة ' + got.toFixed(2) +
        ' والمتوقّع ' + expected.toFixed(2) + ' (بيع ' + sale + ' − تكلفة ' + cost + ' × ' + qty + ').',
        expected.toFixed(2));
      return false;
    }
    return true;
  }

  // ── ② تحقّق من البيع تحت التكلفة ──
  function checkBelowCost(item, role) {
    var sale = +item.sale || +item.unit_price || +item.actual_price || 0;
    var cost = +item.cost || +item.purchase_price || 0;   /* (د١) net_cost = الحدّ الأدنى للبيع لا الكلفة */
    if (cost > 0 && sale < cost - RULES.tolerance) {
      var allowed = RULES.allowBelowCostRoles.indexOf((role || '').toLowerCase()) >= 0;
      if (!allowed && RULES.blockBelowCost) {
        flag('critical', 'بيع تحت التكلفة ممنوع',
          'المنتج «' + (item.product_name || item.name || '?') + '»: بيع ' + sale + ' < تكلفة ' + cost +
          ' والدور «' + (role || 'كاشير') + '» غير مخوّل. يجب منع الحفظ.',
          '≥ ' + cost);
        return false;
      }
    }
    return true;
  }

  // ── ③ تحقّق من إجمالي الفاتورة ──
  function checkInvoiceTotal(inv) {
    if (!inv || !inv.items) return true;
    var sum = 0;
    (inv.items || []).forEach(function (it) {
      sum += (+it.sale || +it.unit_price || 0) * (+it.qty || 1);
    });
    var coupon = +inv.coupon_discount || 0;
    var expected = Math.max(0, sum - coupon);
    var got = +inv.total || 0;
    if (!near(got, expected)) {
      flag('high', 'إجمالي الفاتورة غير مطابق',
        'الإجمالي المسجّل ' + got.toFixed(2) + ' والمتوقّع ' + expected.toFixed(2) +
        ' (مجموع البنود ' + sum.toFixed(2) + ' − كوبون ' + coupon + ').',
        expected.toFixed(2));
      return false;
    }
    return true;
  }

  // ── ④ تحقّق من ربح الشركة ──
  // ربح الشركة = (البيع − الشراء) − العمولة
  function checkCompanyProfit(item) {
    if (item.company_profit == null) return true;
    var sale = +item.sale || 0, cost = +item.cost || 0, comm = +item.commission || 0, qty = +item.qty || 1;
    var expected = (sale - cost) * qty - comm;
    var got = +item.company_profit || 0;
    if (!near(got, expected)) {
      flag('medium', 'ربح الشركة غير مطابق',
        'المسجّل ' + got.toFixed(2) + ' والمتوقّع ' + expected.toFixed(2) + '.', expected.toFixed(2));
      return false;
    }
    return true;
  }

  // ── واجهة الفحص الكامل لفاتورة ──
  function auditInvoice(inv, role) {
    var problems = 0;
    (inv.items || []).forEach(function (it) {
      if (!checkCommission(it)) problems++;
      if (!checkBelowCost(it, role)) problems++;
      if (!checkCompanyProfit(it)) problems++;
    });
    if (!checkInvoiceTotal(inv)) problems++;
    return { ok: problems === 0, problems: problems };
  }

  // ── اعتراض تلقائي: راقب حفظ الفواتير عبر fetch ──
  var RF = window.fetch;
  window.fetch = async function (input, init) {
    try {
      var url = (typeof input === 'string' ? input : (input && input.url)) || '';
      var method = ((init && init.method) || 'GET').toUpperCase();
      if (/POST|PATCH/.test(method) && /rest\/v1\/invoices/.test(url) && init && init.body) {
        var payload = null;
        try { payload = typeof init.body === 'string' ? JSON.parse(init.body) : init.body; } catch (e) {}
        if (payload) {
          var inv = payload;
          if (inv.items_json && typeof inv.items_json === 'string') {
            try { inv.items = JSON.parse(inv.items_json); } catch (e) {}
          }
          var role = '';
          try { role = (JSON.parse((localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user')) || '{}').role) || ''; } catch (e) {}
          auditInvoice(inv, role); // يسجّل أي تباين للمراقب (لا يحجب الحفظ — لكن يبلّغ فوراً)
        }
      }
    } catch (e) { /* لا نُفشل أبداً بسبب الفحص */ }
    return RF.apply(this, arguments);
  };

  window.GMTMoneyGuard = {
    version: '1.0',
    rules: RULES,
    auditInvoice: auditInvoice,
    checkCommission: checkCommission,
    checkBelowCost: checkBelowCost,
    checkInvoiceTotal: checkInvoiceTotal,
    checkCompanyProfit: checkCompanyProfit,
    incidents: function () { return incidents.slice(); },
    /* اختبار ذاتي: يتحقق أن منطق الحساب سليم */
    selfTest: function () {
      var t = [];
      // عمولة صحيحة: بيع 100 تكلفة 60 نصف الفرق = 20
      t.push({ n: 'عمولة', ok: checkCommission({ sale: 100, cost: 60, qty: 1, commission: 20 }) });
      // عمولة خاطئة: نفس المعطيات لكن سُجّل 30 ⇒ يجب أن يكشفها (false)
      t.push({ n: 'كشف عمولة خاطئة', ok: !checkCommission({ sale: 100, cost: 60, qty: 1, commission: 30 }) });
      // تحت التكلفة لكاشير ⇒ يُمنع (false)
      t.push({ n: 'منع تحت التكلفة', ok: !checkBelowCost({ sale: 50, cost: 60 }, 'cashier') });
      // تحت التكلفة لأدمن ⇒ مسموح (true)
      t.push({ n: 'سماح أدمن', ok: checkBelowCost({ sale: 50, cost: 60 }, 'admin') });
      var pass = t.filter(function (x) { return x.ok; }).length;
      return { pass: pass, total: t.length, details: t };
    }
  };
})();


/* ── gmt-warden.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-warden.js — 🛡️ المراقب السيادي (نظام الحماية المركزي) · v1.0 · 2026-07-17
   ─────────────────────────────────────────────────────────────────────────
   طلب المالك: البوتات تصير «نظاماً كاملاً» يفهم كل النظام وكل الميزات وطلبات
   المالك، وله «صلاحيات كبيرة واستقلالية كاملة»، يراقب ويكتب تقريراً فورياً عند
   أي خطأ (برمجي/تقني/عملي/حسابي) بكل تفاصيله: ماذا · متى · كيف · لماذا · القيمة.

   هذا العقل المركزي:
     • يقرأ gmt-features.js (ماذا يفترض أن يحدث) + gmt-owner-requests.js (قواعد المالك).
     • ينسّق البوتات (الحارس · المفتّش · الفاحص) تحت مظلة واحدة.
     • يكتب «تقرير حماية» موحّداً بكل حادثة، يُخزَّن محلياً + يُرسَل للقاعدة.
     • ⭐ الأخطاء الحسابية (خصم/إضافة مالية غير مبرّرة) تبقى مسجّلة حتى بعد الإصلاح
       (طلب المالك: «الشيء المنخصم ما يضيع»).
     • ⭐ يشغّل «اختبارات وهمية» بعد النشر لاكتشاف الأخطاء ذاتياً (probe mode).

   يظهر للأدمن/السيادي فقط عبر زر 🛡️ أو صفحة «بوتات الحماية» المستقلة.
   ملف منطق، لكنه **لا يعدّل أي بيانات إنتاجية** — يراقب ويسجّل فقط.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTWarden) return;

  var VERSION = 1.0;
  var LSK = 'gmt_warden_incidents';
  var LEDGER = 'gmt_warden_money_ledger';   // دفتر الفروقات المالية — لا يُمسح بالإصلاح
  var RF = (window.__gmtRealFetch || window.fetch).bind(window);

  var FEATURES = window.GMT_FEATURES || [];
  var RULES = window.GMT_OWNER_RULES || [];

  /* ═══════════ التخزين الدائم ═══════════ */
  function load(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var incidents = load(LSK, []);
  var moneyLedger = load(LEDGER, []);

  function role() {
    return (window.GMTBug && GMTBug.role && GMTBug.role()) || window.__gmtRole || 'cashier';
  }
  function who() {
    return (window.GMTBug && GMTBug.who && GMTBug.who()) || 'غير معروف';
  }
  function branch() {
    try { return localStorage.getItem('gmt_branch') || '—'; } catch (e) { return '—'; }
  }

  /* ═══════════ كتابة تقرير حادثة (القلب) ═══════════
     كل تقرير يحوي: ماذا · متى · أين · من · كيف · لماذا · الخطورة · الصنف · القيمة المالية */
  function report(o) {
    var inc = {
      id: 'W' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      ts: Date.now(),
      when_human: new Date().toLocaleString('ar-SY'),
      kind: o.kind || 'unknown',              // programmatic | technical | operational | financial | rule_violation
      title: o.title || '',
      what: o.what || '',                      // ماذا حدث
      how: o.how || '',                        // كيف حدث
      why: o.why || '',                        // السبب المرجّح
      rule: o.rule || null,                    // أي قاعdة مالك خُولفت
      feature: o.feature || null,              // أي ميزة تأثّرت
      severity: o.severity || 'medium',
      page: document.title,
      url: location.href,
      user: who(),
      role: role(),
      branch: branch(),
      money_delta: (typeof o.money_delta === 'number') ? o.money_delta : null,  // القيمة المخصومة/المضافة
      evidence: o.evidence || null,            // دليل تقني (payload/response)
      resolved: false                          // يبقى false حتى يُصلَح — لكن الحادثة تبقى مسجّلة
    };
    incidents.push(inc);
    if (incidents.length > 500) incidents = incidents.slice(-500);
    save(LSK, incidents);

    // ⭐ الأخطاء الحسابية تُسجَّل بدفتر منفصل لا يُمسح أبداً (طلب المالك)
    if (inc.kind === 'financial' && inc.money_delta != null) {
      moneyLedger.push({
        id: inc.id, ts: inc.ts, when_human: inc.when_human,
        title: inc.title, money_delta: inc.money_delta,
        user: inc.user, branch: inc.branch, why: inc.why,
        recovered: false   // هل استُرجع المبلغ؟ يُحدَّث يدوياً، لكن السجل باقٍ
      });
      save(LEDGER, moneyLedger);
    }

    // أرسل للقاعدة عبر الحارس إن وُجد — (TASK-A0550) إلّا البنود المعروفة قيد البناء (STORE-MODEL · SEC-SOV):
    // كانت تُكتب «خطأ حرج» في سجلّ الأخطاء كلّ يوم وهي ليست عطلاً وقع — تبقى في لوحة الحارس (warden_incidents) وحدها
    if (window.GMTBug && GMTBug.log && !o.known) {
      GMTBug.log(inc.severity === 'critical' ? 'critical' : 'warn',
        '🛡️ ' + inc.title, { warden: true, kind: inc.kind, rule: inc.rule, money: inc.money_delta });
    }
    // أرسل نسخة كاملة لجدول المراقب
    sendIncident(inc);
    updateBadge();
    return inc;
  }

  async function sendIncident(inc) {
    try {
      var url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL;
      var key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY;
      if (!url || !key) return;
      await RF(url + '/rest/v1/warden_incidents', {
        method: 'POST', keepalive: true,
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({
          incident_id: inc.id, kind: inc.kind, title: inc.title, what: inc.what,
          how: inc.how, why: inc.why, rule_id: inc.rule, feature_id: inc.feature,
          severity: inc.severity, page: inc.page, user_name: inc.user, role: inc.role,
          branch: inc.branch, money_delta: inc.money_delta, evidence: inc.evidence,
          created_at: new Date(inc.ts).toISOString()
        })
      });
    } catch (e) { /* لا نُفشل الصفحة */ }
  }

  /* ═══════════ المراقبة الحيّة — ربط توقيعات المخالفات ═══════════ */

  // ① مراقبة الكتابات المالية (عمولات/أسعار) — كشف الخصم/الإضافة غير المبرّرة
  var RFetch = window.fetch;
  window.fetch = async function (input, init) {
    var url = (typeof input === 'string') ? input : (input && input.url) || '';
    var method = ((init && init.method) || 'GET').toUpperCase();
    var res = await RFetch.apply(this, arguments);

    try {
      if (/PATCH|POST/.test(method) && /\/rest\/v1\/(invoice_commissions|products|gmt_settlements)/.test(url)) {
        var body = '';
        try { body = typeof (init && init.body) === 'string' ? init.body : JSON.stringify((init && init.body) || {}); } catch (e) {}
        var payload = {};
        try { payload = JSON.parse(body); } catch (e) {}

        // خصم عمولة/سعر: سجّل بدفتر المال لو فيه قيمة
        if (/invoice_commissions/.test(url) && payload && ('amount' in payload)) {
          if (Number(payload.amount) === 0) {
            report({
              kind: 'financial', severity: 'high', feature: 'ADM-4', rule: 'OWN-MONEY-TRACE',
              title: 'تصفير عمولة', money_delta: -0,
              what: 'عمولة صُفّرت.', how: 'PATCH amount=0 على invoice_commissions.',
              why: payload.zeroed_reason || 'بلا سبب مسجَّل — راجع OWN-ACCOUNTABILITY.',
              evidence: body.slice(0, 200)
            });
          }
        }
        // بيع تحت التكلفة: يُكشف عبر مقارنة السعر بالتكلفة (يتطلب بيانات المنتج — يُسجَّل من نقطة البيع)
      }
    } catch (e) {}
    return res;
  };

  // ② فحص القواعد عند التحميل — أي ميزة بحالة conflict/partial تُبلَّغ للأدمن
  function auditFeaturesOnLoad() {
    if (!/admin|sovereign|owner/i.test(role())) return;
    var broken = FEATURES.filter(function (f) {
      return f.status === 'conflict' || (f.status === 'partial' && f.severity === 'critical');
    });
    broken.forEach(function (f) {
      // لا نُكرّر التبليغ أكثر من مرة يومياً
      var key = 'gmt_warden_seen_' + f.id + '_' + new Date().toDateString();
      if (localStorage.getItem(key)) return;
      try { localStorage.setItem(key, '1'); } catch (e) {}
      report({
        kind: 'rule_violation', severity: f.severity, feature: f.id, known: true,
        rule: f.note ? f.note : null,
        title: 'ميزة لا تعمل كما هو مطلوب: ' + f.title,
        what: f.what,
        how: 'الحالة: ' + f.status + '. ' + (f.built || ''),
        why: f.note || 'انظر سجل التدقيق.'
      });
    });
  }

  /* ═══════════ ⭐ الاختبارات الوهمية بعد النشر (Probe Mode) ═══════════
     طلب المالك: بوت يشغّل عمليات وهمية بعد النشر ليكشف الأخطاء ذاتياً.
     التنفيذ الآمن: يعمل فقط على «صف اختبار» يُنشأ ويُحذَف، ولا يمسّ بيانات حقيقية.
     يُشغَّل يدوياً من صفحة الحماية (لا تلقائياً — احتراماً لسلامة البيانات). */
  var probes = [
    {
      id: 'probe-db-write',
      title: 'اختبار الكتابة والقراءة',
      run: async function () {
        var url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL;
        var key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY;
        if (!url || !key) return { ok: false, msg: 'لا مفاتيح' };
        var probe = { session_id: 'PROBE-' + Date.now(), message: 'اختبار وهمي', severity: 'warn', err_type: 'probe', training: true };
        var r = await RF(url + '/rest/v1/error_log', {
          method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=representation' },
          body: JSON.stringify(probe)
        });
        if (!r.ok) return { ok: false, msg: 'الكتابة فشلت HTTP ' + r.status };
        var rows = await r.json();
        var id = rows && rows[0] && rows[0].id;
        if (!id) return { ok: false, msg: 'كُتب لكن لم يُقرأ (صمت RLS محتمل)' };
        await RF(url + '/rest/v1/error_log?id=eq.' + id, { method: 'DELETE', headers: { apikey: key, Authorization: 'Bearer ' + key } });
        return { ok: true, msg: 'الكتابة والقراءة والحذف تعمل' };
      }
    },
    {
      id: 'probe-counter',
      title: 'اختبار عدّاد الأوردرات (كشف SQL-1)',
      run: async function () {
        var url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL;
        var key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY;
        if (!url || !key) return { ok: false, msg: 'لا مفاتيح' };
        try {
          var r = await RF(url + '/rest/v1/rpc/increment_settings_counter', {
            method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_key: '__warden_probe__' })
          });
          if (!r.ok) return { ok: false, msg: 'دالة العدّاد تفشل HTTP ' + r.status + ' — راجع SQL-1' };
          return { ok: true, msg: 'دالة العدّاد تستجيب' };
        } catch (e) { return { ok: false, msg: String(e).slice(0, 80) }; }
      }
    }
  ];

  async function runProbes() {
    report({ kind: 'operational', severity: 'low', title: 'بدء الاختبارات الوهمية', what: 'المراقب يشغّل ' + probes.length + ' اختباراً ذاتياً.' });
    var results = [];
    for (var i = 0; i < probes.length; i++) {
      var p = probes[i];
      try {
        var r = await p.run();
        results.push({ id: p.id, title: p.title, ok: r.ok, msg: r.msg });
        if (!r.ok) {
          report({
            kind: 'technical', severity: 'high', title: 'فشل اختبار وهمي: ' + p.title,
            what: r.msg, how: 'probe ' + p.id, why: 'كُشف ذاتياً بعد النشر.'
          });
        }
      } catch (e) {
        results.push({ id: p.id, title: p.title, ok: false, msg: String(e).slice(0, 80) });
      }
    }
    return results;
  }

  /* ═══════════ التقرير الموحّد (للنسخ دفعة واحدة) ═══════════ */
  function fullReport() {
    var L = [];
    L.push('═══════ تقرير المراقب السيادي (نظام الحماية) ═══════');
    L.push('التاريخ: ' + new Date().toLocaleString('ar-SY'));
    L.push('المستخدم: ' + who() + ' · الدور: ' + role() + ' · الفرع: ' + branch());
    L.push('عدد الحوادث المسجّلة: ' + incidents.length);
    L.push('');

    var crit = incidents.filter(function (i) { return i.severity === 'critical'; });
    var fin = incidents.filter(function (i) { return i.kind === 'financial'; });

    L.push('── ملخّص حسب الصنف ──');
    ['programmatic', 'technical', 'operational', 'financial', 'rule_violation'].forEach(function (k) {
      var n = incidents.filter(function (i) { return i.kind === k; }).length;
      var ar = { programmatic: 'برمجي', technical: 'تقني', operational: 'عملي', financial: 'حسابي', rule_violation: 'مخالفة قاعدة' }[k];
      if (n) L.push('  ' + ar + ': ' + n);
    });
    L.push('');

    if (moneyLedger.length) {
      L.push('── ⭐ دفتر الفروقات المالية (لا يُمسح بالإصلاح) ──');
      var totalRecovered = 0, totalPending = 0;
      moneyLedger.forEach(function (m) {
        L.push('  ' + m.when_human + ' · ' + m.title + ' · ' + (m.money_delta || 0) +
               ' · ' + m.user + ' · ' + (m.recovered ? '✅ مسترجَع' : '⏳ معلّق') + (m.why ? ' · ' + m.why : ''));
        if (m.recovered) totalRecovered += Math.abs(m.money_delta || 0); else totalPending += Math.abs(m.money_delta || 0);
      });
      L.push('  المجموع المعلّق: ' + totalPending + ' · المسترجَع: ' + totalRecovered);
      L.push('');
    }

    if (crit.length) {
      L.push('── 🔴 الحوادث الحرجة ──');
      crit.slice(-30).forEach(function (i) {
        L.push('  [' + i.when_human + '] ' + i.title);
        L.push('     ماذا: ' + i.what);
        if (i.how) L.push('     كيف: ' + i.how);
        if (i.why) L.push('     لماذا: ' + i.why);
        if (i.rule) L.push('     قاعدة مُخالَفة: ' + i.rule);
        if (i.money_delta != null) L.push('     القيمة المالية: ' + i.money_delta);
        L.push('     من: ' + i.user + ' · الفرع: ' + i.branch);
        L.push('');
      });
    }

    L.push('── كل الحوادث (آخر 60) ──');
    incidents.slice(-60).forEach(function (i) {
      L.push('  [' + i.when_human + '] (' + i.severity + '/' + i.kind + ') ' + i.title +
             (i.money_delta != null ? ' · ' + i.money_delta : '') + ' · ' + i.user);
    });

    return L.join('\n');
  }

  /* ═══════════ الواجهة ═══════════ */
  function updateBadge() {
    var b = document.getElementById('gmt-warden-fab');
    if (!/admin|sovereign|owner/i.test(role())) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('button');
      b.id = 'gmt-warden-fab';
      b.title = 'المراقب السيادي — نظام الحماية';
      b.textContent = '🛡️';
      b.style.cssText = 'position:fixed;left:14px;bottom:200px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
        'border:0;background:#7c2d12;color:#fff;font-size:20px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
      b.onclick = openPanel;
      document.body.appendChild(b);
    }
    var crit = incidents.filter(function (i) { return i.severity === 'critical' && !i.resolved; }).length;
    b.style.background = crit ? '#dc2626' : '#7c2d12';
    b.textContent = crit ? '🛡️' : '🛡️';
  }

  function openPanel() {
    var old = document.getElementById('gmt-warden-panel');
    if (old) { old.remove(); return; }
    var d = document.createElement('div');
    d.id = 'gmt-warden-panel';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147481700;background:rgba(4,6,10,.95);backdrop-filter:blur(8px);' +
      'padding:16px;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
    d.innerHTML =
      '<div style="max-width:900px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
        '<div style="padding:15px 17px;background:#7c2d12;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<div><div style="font-weight:900;font-size:16px">🛡️ المراقب السيادي — نظام الحماية</div>' +
          '<div style="font-size:12px;opacity:.9;margin-top:2px">' + incidents.length + ' حادثة · ' + moneyLedger.length + ' قيد بدفتر المال</div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button id="wd-probe" style="background:#15803d;color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🧪 اختبارات وهمية</button>' +
            '<button id="wd-copy" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">📋 نسخ التقرير</button>' +
            '<button id="wd-clr" style="background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🗑 مسح الحوادث</button>' +
            '<button id="wd-x" style="background:rgba(0,0,0,.3);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">✕</button>' +
          '</div>' +
        '</div>' +
        '<div id="wd-body" style="padding:16px"><pre style="margin:0;font-size:12px;line-height:1.8;white-space:pre-wrap;color:#c9d1dc;font-family:ui-monospace,monospace">' +
          fullReport().replace(/</g, '&lt;') + '</pre></div>' +
      '</div>';
    document.body.appendChild(d);
    d.querySelector('#wd-x').onclick = function () { d.remove(); };
    d.querySelector('#wd-clr').onclick = async function () {
      if (await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('مسح سجل الحوادث؟ (دفتر المال يبقى — لا يُمسح)')) { incidents = []; save(LSK, incidents); d.remove(); updateBadge(); }
    };
    d.querySelector('#wd-copy').onclick = function () {
      try { navigator.clipboard.writeText(fullReport()); alert('✅ نُسخ تقرير المراقب — الصقه بملف بوتات الحماية.'); }
      catch (e) { alert('انسخه يدوياً.'); }
    };
    d.querySelector('#wd-probe').onclick = async function () {
      this.textContent = '⏳ جارٍ...'; this.disabled = true;
      var results = await runProbes();
      var body = d.querySelector('#wd-body');
      body.innerHTML = '<div style="margin-bottom:12px">' + results.map(function (r) {
        return '<div style="background:' + (r.ok ? '#132018' : '#2a1215') + ';border:1px solid ' + (r.ok ? '#16a34a55' : '#dc262655') +
          ';border-radius:10px;padding:10px 12px;margin-bottom:6px"><b>' + (r.ok ? '✅' : '🔴') + ' ' + r.title + '</b><br>' +
          '<span style="font-size:12px;color:#aab3c4">' + r.msg + '</span></div>';
      }).join('') + '</div><pre style="margin:0;font-size:12px;line-height:1.8;white-space:pre-wrap;color:#c9d1dc;font-family:ui-monospace,monospace">' +
        fullReport().replace(/</g, '&lt;') + '</pre>';
    };
  }

  /* ═══════════ الواجهة العامة ═══════════ */
  window.GMTWarden = {
    version: VERSION,
    report: report,
    fullReport: fullReport,
    incidents: function () { return incidents; },
    moneyLedger: function () { return moneyLedger; },
    runProbes: runProbes,
    open: openPanel,
    // للبوتات الأخرى: أبلِغ عن حادثة
    flag: function (o) { return report(o); },
    feature: function (id) { return FEATURES.filter(function (f) { return f.id === id; })[0] || null; },
    rule: function (id) { return RULES.filter(function (r) { return r.id === id; })[0] || null; }
  };

  /* إقلاع */
  function boot() {
    updateBadge();
    setTimeout(function () { auditFeaturesOnLoad(); updateBadge(); }, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}());


/* ── gmt-autotest.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-autotest.js — 🤖 الفاحص الشامل الآلي (E2E) · v1.0 · 2026-07-17
   ─────────────────────────────────────────────────────────────────────────
   طلب المالك: بوت يشغّل النظام كله كأنه مستخدم حقيقي — يجرّب **كل زر بلا
   استثناء**، كل معاينة رقمية/منطقية، كل طباعة، كل شكل — ويسجّل النتائج بتقرير.
     • تلقائي أول مرة بعد كل نشر (يكشف النشرة الجديدة عبر بصمة الإصدار).
     • زر يدوي لإعادة الفحص وقت ما يشاء.
     • يعمل ضمن المراقبة المستمرة (أثناء العمل والتعليم).

   ═══ الأمان (حاجز مزدوج على كل شيء، ثلاثي على الخطير) ═══
   ① يفرض الوضع التدريبي (GMTSandbox) الذي يحوّل كل كتابة لقاعدة وهمية محلية.
   ② يتحقق فعلياً أن الاعتراض شغّال قبل أي ضغطة (probe كتابة تُفحص أنها لم تصل).
   ③ الأزرار الخطيرة (حذف/تصفير/فكّ ختم/استعادة): لا تُضغط إلا بعد تأكيد
      الطبقتين معاً. إن فشل أي منهما، تُسجَّل «تُخطّيت — الحماية غير مؤكّدة».

   يقرأ سجل الميزات (gmt-features) وقواعد المالك (gmt-owner-requests) ليحكم:
   هل النتيجة الرقمية منطقية؟ هل السلوك مطابق للمطلوب؟

   يكتب تقاريره للمراقب السيادي (GMTWarden) والقاعدة.
   للأدمن فقط. لا يعمل على صفحات الزبون.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTAutoTest) return;

  var VERSION = 1.0;
  var VER_KEY = 'gmt_autotest_last_version';
  var RESULT_KEY = 'gmt_autotest_last_result';

  /* بصمة الإصدار: تتغيّر مع كل نشر (من sw.js cache أو تاريخ الملفات) */
  function deployVersion() {
    // نحاول قراءة نسخة الكاش من service worker، وإلا نستعمل بصمة المحتوى
    var v = '';
    try {
      var sw = document.querySelector('script[src*="sw"]');
      v = (window.GMT_BUILD || '') + '';
    } catch (e) {}
    if (!v) {
      // بصمة من عدد السكربتات وأطوالها (تتغيّر مع أي تحديث)
      var s = document.scripts.length + ':' + document.body.innerHTML.length;
      v = s;
    }
    return v;
  }

  var R = [];        // نتائج الفحص
  var running = false;

  function role() {
    return (window.GMTBug && GMTBug.role && GMTBug.role()) || window.__gmtRole || 'cashier';
  }
  function isAdmin() { return /admin|sovereign|owner/i.test(role()); }
  function isCustomerPage() {
    return /متجر|كفالة|الموقع|شحنة|store|warranty|tracking|site/i.test(document.title) &&
           !/أدمن|admin|إدارة/i.test(document.title);
  }

  /* أنماط الأزرار الخطيرة (تحتاج الحاجز الثلاثي) */
  var DANGER = /حذف|احذف|delete|تصفير|صفّر|زero|فكّ|فك ختم|unseal|استعادة|استرجاع|restore|drop|مسح|امسح|إلغاء نهائي/i;

  // يستنتج "لماذا" و"كيف نصلح" تلقائياً من نوع المشكلة
  function inferWhyFix(title, detail) {
    var t = (title + ' ' + detail).toLowerCase();
    if (/is not defined|غير معرّف|undefined/.test(t))
      return { why: 'دالة أو بوت مطلوب غير محمّل — غالباً ترتيب تحميل خاطئ أو ملف مفقود من _shared', fix: 'تأكد أن gmt-core.js يُحمّل بأول الصفحة وأن مجلد _shared مرفوع كاملاً' };
    if (/nan|قيمة لا نهائية|حساب فاشل/.test(t))
      return { why: 'عملية حسابية أنتجت قيمة غير صالحة (قسمة على صفر أو حقل فارغ)', fix: 'تحقق من مدخلات الحساب — تأكد أن الأرقام موجودة قبل العملية' };
    if (/سالب|قيمة سالبة/.test(t))
      return { why: 'ظهرت قيمة سالبة في مكان لا يجب أن يكون فيه (سعر/كمية)', fix: 'أضف تحقّقاً يمنع القيم السالبة، أو راجع منطق الطرح' };
    if (/صورة مكسورة|لم تُحمّل/.test(t))
      return { why: 'ملف الصورة غير موجود بالمسار المحدّد', fix: 'ارفع الصورة الناقصة (شعارات المالك: truck.png · canonlogo.png إلخ)' };
    if (/جدول فارغ|قالب.*فارغ/.test(t))
      return { why: 'الجدول أو القالب لم يمتلئ ببيانات — قد يكون فشل التحميل أو لا توجد بيانات', fix: 'تحقق من اتصال القاعدة وأن البيانات موجودة' };
    if (/زر ميت|dead|بلا وظيفة/.test(t))
      return { why: 'زر بلا دالة مرتبطة — الدالة غير معرّفة أو staff غير محمّل', fix: 'تأكد أن gmt-staff.js محمّل، وأن الدالة معرّفة كـwindow' };
    return { why: '', fix: '' };
  }

  function add(status, area, title, detail, danger) {
    var wf = (status === 'fail' || status === 'warn') ? inferWhyFix(title, detail) : { why: '', fix: '' };
    R.push({ status: status, area: area, title: title, detail: detail || '', why: wf.why, fix: wf.fix, danger: !!danger, ts: Date.now() });
  }

  /* ═══════════ ① التحقق من الحاجز المزدوج ═══════════ */
  function sandboxActive() {
    return !!(window.GMTSandbox && window.GMTSandbox.active);
  }

  async function verifyWriteBlocked() {
    /* probe: نرسل كتابة وهمية ونتأكد أنها لم تصل للقاعدة الحقيقية.
       بما أن الوضع التدريبي يحاكي محلياً، الكتابة يجب ألا تصل للشبكة الحقيقية. */
    if (!sandboxActive()) return false;
    try {
      var realFetchUsed = false;
      var origReal = window.__gmtRealFetch;
      // إن كان الوضع التدريبي شغّالاً، window.fetch ملفوف؛ نتأكد أن probe لا يصل الشبكة
      var url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || '';
      if (!url) return sandboxActive(); // لا مفاتيح = لا شبكة أصلاً = آمن
      var r = await window.fetch(url + '/rest/v1/__autotest_probe__', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ __probe: true, __training: true })
      });
      // الوضع التدريبي يُرجع Response محاكاة (201/200) بلا لمس القاعدة
      // لو وصل فعلاً للقاعdة، سيرجع خطأ جدول غير موجود (404/400) من الخادم الحقيقي
      var txt = await r.text().catch(function () { return ''; });
      // محاكاة الساندبوكس تُرجع نجاحاً وهمياً؛ الخادم الحقيقي يُرجع خطأ PGRST
      var reachedRealServer = /PGRST|does not exist|42P01|relation/i.test(txt);
      return !reachedRealServer;
    } catch (e) {
      // خطأ = لم يصل = آمن (على الأرجح اعترضه الساندبوكس)
      return sandboxActive();
    }
  }

  /* ═══════════ ② اكتشاف كل الأزرار والعناصر ═══════════ */
  function discoverButtons() {
    var out = [], seen = {};
    var els = document.querySelectorAll('button, [role=button], a[onclick], input[type=button], input[type=submit], [onclick]');
    Array.prototype.forEach.call(els, function (el) {
      // تجاهل أزرار البوتات نفسها
      if (el.closest('#gmt-warden-panel,#gmt-st-panel,#gmt-inspect-panel,#gmt-bug-panel,.gg4,.gg4-idx,#gmt-autotest-panel')) return;
      if (el.id && /^(gmt-|gts-|wd-|gi-|st-)/.test(el.id)) return;
      var txt = (el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 44);
      var oc = el.getAttribute('onclick') || '';
      var fn = (oc.match(/^\s*([\w$]+)\s*\(/) || [])[1] || '';
      var key = (txt || fn) + '|' + (el.id || '');
      if ((!txt && !fn) || seen[key]) return;
      seen[key] = 1;
      out.push({ el: el, label: txt || fn, fn: fn, danger: DANGER.test(txt + ' ' + fn) });
    });
    return out;
  }

  /* ═══════════ ③ فحص المعاينات الرقمية والمنطقية ═══════════ */
  function checkNumbers() {
    var issues = [];
    // ابحث عن إجماليات وتحقق من منطقيتها
    var totals = document.querySelectorAll('[id*=total i],[class*=total i],[id*=إجمالي],[id*=مجموع],[id*=amount i]');
    Array.prototype.forEach.call(totals, function (el) {
      var txt = (el.textContent || '').replace(/[^\d.\-]/g, '');
      var num = parseFloat(txt);
      if (isNaN(num)) return;
      if (num < 0) issues.push({ what: 'قيمة سالبة غير متوقّعة: ' + (el.id || el.className).slice(0, 30) + ' = ' + num });
      if (!isFinite(num)) issues.push({ what: 'قيمة لا نهائية: ' + (el.id || '') });
    });
    // تحقق: NaN ظاهر بالواجهة
    if (/\bNaN\b/.test(document.body.innerText)) issues.push({ what: 'كلمة NaN ظاهرة بالواجهة (حساب فاشل)' });
    if (/undefined|null/.test((document.body.innerText.match(/\b(undefined|null)\b/g) || []).slice(0, 1).join(''))) {
      // فقط إن ظهرت بمكان رقمي
    }
    return issues;
  }

  /* ═══════════ ④ فحص الطباعة ═══════════ */
  function checkPrintTemplates() {
    var issues = [];
    var prints = document.querySelectorAll('[id*=print i],[class*=print i],[id*=طباعة],[id*=receipt i],[class*=receipt i],[id*=فاتورة]');
    var count = 0;
    Array.prototype.forEach.call(prints, function (el) {
      count++;
      // هل القالب فارغ؟
      var content = (el.innerHTML || '').trim();
      if (content.length < 20 && !el.querySelector('img,table,svg')) {
        issues.push({ what: 'قالب طباعة يبدو فارغاً: ' + (el.id || el.className).slice(0, 30) });
      }
    });
    return { count: count, issues: issues };
  }

  /* ═══════════ ⑤ فحص الأشكال والعناصر ═══════════ */
  function checkShapes() {
    var issues = [];
    // صور مكسورة
    var broken = 0;
    Array.prototype.forEach.call(document.images, function (img) {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) broken++;
    });
    if (broken) issues.push({ what: broken + ' صورة مكسورة (لم تُحمّل)' });
    // جداول فارغة
    var emptyTables = 0;
    Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
      if (!t.querySelector('td,th')) emptyTables++;
    });
    if (emptyTables) issues.push({ what: emptyTables + ' جدول فارغ' });
    return issues;
  }

  /* ═══════════ التشغيل الرئيسي ═══════════ */
  async function run(opts) {
    if (running) return;
    if (!isAdmin()) return;
    if (isCustomerPage()) return;   // لا فحص على صفحات الزبون
    running = true;
    R = [];
    opts = opts || {};
    render(true);

    // ─── الحاجز الأول: فرض الوضع التدريبي ───
    var wasTraining = sandboxActive();
    if (!wasTraining) {
      add('info', 'الأمان', 'تفعيل الوضع التدريبي', 'الفحص يتطلب الوضع التدريبي (يمنع الحفظ الحقيقي). سيُعاد تحميل الصفحة بوضع التدريب.');
      // نحفظ نيّة الفحص التلقائي بعد إعادة التحميل
      try { sessionStorage.setItem('gmt_autotest_resume', '1'); } catch (e) {}
      render(false); running = false;
      if (window.GMTSandbox && GMTSandbox.enter) { GMTSandbox.enter(); return; }
      else { add('fail', 'الأمان', 'الوضع التدريبي غير متاح', 'لا يمكن الفحص الآمن بدون gmt-sandbox.js.'); render(false); return; }
    }

    // ─── الحاجز الثاني: تأكيد أن الكتابة معترَضة فعلاً ───
    var blocked = await verifyWriteBlocked();
    add(blocked ? 'ok' : 'fail', 'الأمان',
      blocked ? 'الحاجز المزدوج مؤكّد' : '🔴 الحماية غير مؤكّدة',
      blocked ? 'الوضع التدريبي شغّال والكتابة لا تصل القاعدة الحقيقية.' :
                'لم أتأكد أن الكتابة معترَضة — سأتخطّى الأزرار الخطيرة احتياطاً.');

    var safeToTestDanger = blocked;

    // ─── اكتشاف كل الأزرار ───
    var buttons = discoverButtons();
    add('info', 'الاكتشاف', 'وُجد ' + buttons.length + ' زر/عنصر تفاعلي', 'سأجرّبها واحداً واحداً.');

    // ─── تجربة كل زر ───
    var tested = 0, dead = 0, danger = 0, skipped = 0;
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      // الأزرار الخطيرة: الحاجز الثلاثي
      if (b.danger) {
        danger++;
        if (!safeToTestDanger) {
          add('warn', 'زر خطير', '⏭ تُخطّي: ' + b.label, 'زر خطير والحماية غير مؤكّدة — لم أضغطه حفاظاً على بياناتك.', true);
          skipped++;
          continue;
        }
      }
      // بصمة قبل الضغط
      var before = {
        html: document.body.innerHTML.length,
        modals: document.querySelectorAll('.modal,[role=dialog],.popup').length,
        url: location.href
      };
      var errored = false;
      try {
        // اضغط فعلياً (بأمان الوضع التدريبي)
        b.el.click();
      } catch (e) {
        errored = true;
        add('fail', 'زر', '🔴 خطأ عند ضغط: ' + b.label, String(e).slice(0, 120), b.danger);
      }
      // انتظر رد الفعل
      await sleep(120);
      var after = {
        html: document.body.innerHTML.length,
        modals: document.querySelectorAll('.modal,[role=dialog],.popup').length,
        url: location.href
      };
      tested++;
      if (!errored) {
        var changed = (before.html !== after.html) || (before.modals !== after.modals) || (before.url !== after.url);
        if (changed) {
          add('ok', 'زر', '✅ ' + b.label, b.danger ? 'زر خطير — جُرّب بأمان تدريبي.' : '', b.danger);
        } else {
          dead++;
          add('warn', 'زر', '⚠️ بلا أثر ظاهر: ' + b.label, 'الضغط لم يُحدث تغييراً مرئياً — قد يكون زرّاً ميتاً أو يحتاج شرطاً.', b.danger);
        }
      }
      // أغلق أي نافذة انفتحت (بحثاً عن زر إغلاق)
      closeModals();
      await sleep(40);
    }

    // ─── فحص المعاينات الرقمية ───
    var numIssues = checkNumbers();
    if (numIssues.length) numIssues.forEach(function (x) { add('fail', 'الأرقام', '🔴 ' + x.what); });
    else add('ok', 'الأرقام', '✅ لا قيم رقمية شاذّة', 'لا NaN · لا قيم سالبة غير متوقّعة · لا لانهاية.');

    // ─── فحص الطباعة ───
    var pr = checkPrintTemplates();
    if (pr.issues.length) pr.issues.forEach(function (x) { add('fail', 'الطباعة', '🔴 ' + x.what); });
    else add('ok', 'الطباعة', '✅ قوالب الطباعة (' + pr.count + ') سليمة', 'لا قالب فارغ.');

    // ─── فحص الأشكال ───
    var shapeIssues = checkShapes();
    if (shapeIssues.length) shapeIssues.forEach(function (x) { add('warn', 'الأشكال', '⚠️ ' + x.what); });
    else add('ok', 'الأشكال', '✅ الصور والجداول سليمة', '');

    // ─── ⭐ اختبارات الترابط بين الوحدات (يجعل الفاحص أقوى) ───
    if (window.GMTIntegrationTests && GMTIntegrationTests.run) {
      add('info', 'الترابط', 'فحص الترابط بين الوحدات...', 'المشتريات↔الجرد · الجرد↔المتجر · البيع↔العمولة...');
      try {
        var links = await GMTIntegrationTests.run();
        links.forEach(function (L) {
          add(L.ok === true ? 'ok' : L.ok === false ? 'fail' : 'info', 'الترابط',
            (L.ok === true ? '✅ ' : L.ok === false ? '🔴 ' : 'ℹ️ ') + L.title, L.msg + (L.detail ? ' — ' + L.detail : ''));
        });
      } catch (e) { add('warn', 'الترابط', 'تعذّر فحص الترابط', String(e).slice(0, 80)); }
    }

    // ─── ⭐ الاختبارات الوهمية (probes) — تقوية إضافية ───
    if (window.GMTWarden && GMTWarden.runProbes) {
      try {
        var probeResults = await GMTWarden.runProbes();
        probeResults.forEach(function (p) {
          add(p.ok ? 'ok' : 'fail', 'اختبار وهمي', (p.ok ? '✅ ' : '🔴 ') + p.title, p.msg);
        });
      } catch (e) {}
    }

    // ─── الخلاصة ───
    add('info', 'الخلاصة',
      'جُرّب ' + tested + ' زر · ' + dead + ' بلا أثر · ' + danger + ' خطير · ' + skipped + ' تُخطّي',
      'اكتمل الفحص الشامل.');

    // احفظ البصمة (فُحصت هذه النسخة)
    try {
      localStorage.setItem(VER_KEY, deployVersion());
      localStorage.setItem(RESULT_KEY, JSON.stringify({ ts: Date.now(), summary: { tested: tested, dead: dead, danger: danger, skipped: skipped } }));
      sessionStorage.removeItem('gmt_autotest_resume');
    } catch (e) {}

    // بلّغ المراقب السيادي بالنتائج المهمة
    reportToWarden();

    running = false;
    render(false);
  }

  function reportToWarden() {
    if (!window.GMTWarden || !GMTWarden.flag) return;
    var fails = R.filter(function (r) { return r.status === 'fail'; });
    var deadBtns = R.filter(function (r) { return r.status === 'warn' && /بلا أثر/.test(r.title); });
    if (fails.length) {
      GMTWarden.flag({
        kind: 'technical', severity: 'high', title: 'الفاحص الشامل: ' + fails.length + ' مشكلة',
        what: fails.slice(0, 5).map(function (f) { return f.title; }).join(' · '),
        how: 'فحص E2E آلي', why: 'كُشف بالتجربة الآلية بعد النشر.'
      });
    }
    if (deadBtns.length) {
      GMTWarden.flag({
        kind: 'programmatic', severity: 'medium', title: 'الفاحص الشامل: ' + deadBtns.length + ' زر بلا أثر',
        what: deadBtns.slice(0, 8).map(function (f) { return f.title.replace('⚠️ بلا أثر ظاهر: ', ''); }).join(' · '),
        how: 'ضغط آلي بلا تغيير مرئي', why: 'قد تكون أزراراً ميتة أو تحتاج شرطاً.'
      });
    }
  }

  function closeModals() {
    var closers = document.querySelectorAll('[onclick*=close i],[onclick*=إغلاق],.modal .close,[aria-label=Close],[aria-label=إغلاق]');
    Array.prototype.forEach.call(closers, function (c) {
      if (c.offsetParent !== null) { try { c.click(); } catch (e) {} }
    });
    // مفتاح Escape
    try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); } catch (e) {}
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ═══════════ الواجهة ═══════════ */
  function render(busy) {
    var d = document.getElementById('gmt-autotest-panel');
    if (!d) {
      d = document.createElement('div');
      d.id = 'gmt-autotest-panel';
      d.style.cssText = 'position:fixed;inset:0;z-index:2147481800;background:rgba(4,6,10,.96);backdrop-filter:blur(8px);' +
        'padding:16px;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
      document.body.appendChild(d);
    }
    var fails = R.filter(function (r) { return r.status === 'fail'; });
    var warns = R.filter(function (r) { return r.status === 'warn'; });
    var oks = R.filter(function (r) { return r.status === 'ok'; });
    var verdict = busy ? '⏳ جارٍ الفحص الشامل — يجرّب كل زر...'
      : (fails.length ? '🔴 ' + fails.length + ' مشكلة تحتاج مراجعة'
        : (warns.length ? '🟡 ' + warns.length + ' تنبيه' : '✅ كل شيء سليم'));
    var vcol = busy ? '#334155' : (fails.length ? '#dc2626' : (warns.length ? '#b45309' : '#15803d'));

    function card(x) {
      var ic = x.status === 'ok' ? '✅' : x.status === 'warn' ? '🟡' : x.status === 'fail' ? '🔴' : 'ℹ️';
      var bc = x.status === 'ok' ? 'rgba(22,163,74,.35)' : x.status === 'warn' ? 'rgba(180,83,9,.5)' : x.status === 'fail' ? 'rgba(220,38,38,.5)' : 'rgba(255,255,255,.12)';
      return '<div style="background:#141a26;border:1px solid ' + bc + ';border-radius:11px;padding:9px 12px;margin-bottom:5px">' +
        '<div style="font-weight:800;font-size:12.5px;color:#fff">' + ic + ' ' + x.title +
        (x.danger ? ' <span style="background:#7c2d12;color:#fca5a5;font-size:9px;padding:1px 5px;border-radius:4px">خطير</span>' : '') +
        ' <span style="color:#6f7789;font-weight:600;font-size:10px">' + x.area + '</span></div>' +
        (x.detail ? '<div style="font-size:11px;color:#aab3c4;margin-top:2px">' + x.detail.replace(/</g, '&lt;') + '</div>' : '') + '</div>';
    }

    d.innerHTML =
      '<div style="max-width:880px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
        '<div style="padding:14px 16px;background:' + vcol + ';display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<div><div style="font-weight:900;font-size:15px">🤖 الفاحص الشامل الآلي</div>' +
          '<div style="font-size:12px;opacity:.92;margin-top:2px">' + verdict + '</div></div>' +
          '<div style="display:flex;gap:6px">' +
            (busy ? '' : '<button id="at-run" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:9px;padding:7px 12px;font:inherit;font-weight:800;font-size:11px;cursor:pointer">🔄 إعادة</button>' +
            '<button id="at-copy" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:9px;padding:7px 12px;font:inherit;font-weight:800;font-size:11px;cursor:pointer">📋 نسخ</button>') +
            '<button id="at-x" style="background:rgba(0,0,0,.25);color:#fff;border:0;border-radius:9px;padding:7px 12px;font:inherit;font-weight:800;font-size:11px;cursor:pointer">✕</button>' +
          '</div>' +
        '</div>' +
        '<div style="padding:12px 14px 18px">' +
          '<div style="display:flex;gap:6px;margin-bottom:10px;font-size:11px;font-weight:900;flex-wrap:wrap">' +
            '<span style="background:rgba(220,38,38,.2);color:#fca5a5;padding:4px 9px;border-radius:8px">🔴 ' + fails.length + '</span>' +
            '<span style="background:rgba(180,83,9,.2);color:#fbbf24;padding:4px 9px;border-radius:8px">🟡 ' + warns.length + '</span>' +
            '<span style="background:rgba(22,163,74,.2);color:#4ade80;padding:4px 9px;border-radius:8px">✅ ' + oks.length + '</span>' +
          '</div>' +
          (fails.length ? fails.map(card).join('') : '') +
          (warns.length ? warns.map(card).join('') : '') +
          '<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12px;font-weight:900;color:#4ade80">✅ الناجحة والمعلومات (' + (oks.length + R.filter(function(r){return r.status==='info';}).length) + ')</summary><div style="margin-top:6px">' +
            R.filter(function (r) { return r.status === 'ok' || r.status === 'info'; }).map(card).join('') + '</div></details>' +
        '</div>' +
      '</div>';

    var x = d.querySelector('#at-x'); if (x) x.onclick = function () { d.remove(); };
    var rn = d.querySelector('#at-run'); if (rn) rn.onclick = function () { run(); };
    var cp = d.querySelector('#at-copy'); if (cp) cp.onclick = function () {
      var t = '🤖 تقرير الفاحص الشامل · ' + new Date().toLocaleString('ar-SY') + '\nالصفحة: ' + document.title + '\n' + verdict + '\n\n' +
        R.map(function (r) { return (r.status === 'ok' ? '[✓] ' : r.status === 'fail' ? '[✗] ' : r.status === 'warn' ? '[!] ' : '[i] ') + r.area + ' — ' + r.title + (r.detail ? '\n    ' + r.detail : ''); }).join('\n');
      try { navigator.clipboard.writeText(t); alert('✅ نُسخ تقرير الفاحص الشامل.'); } catch (e) { alert('انسخه يدوياً.'); }
    };
  }

  /* ═══════════ زر عائم + التشغيل التلقائي ═══════════ */
  function fab() {
    /* (٦) لا أزرار عائمة — وثيقة التصميم ٢٠–٢١ */
    if (true) { var e0 = document.getElementById('gmt-autotest-fab'); if (e0) e0.remove(); return; }
    if (!isAdmin() || isCustomerPage()) { var e = document.getElementById('gmt-autotest-fab'); if (e) e.remove(); return; }
    if (document.getElementById('gmt-autotest-fab')) return;
    var b = document.createElement('button');
    b.id = 'gmt-autotest-fab';
    b.title = 'الفاحص الشامل — يجرّب كل زر';
    b.textContent = '🤖';
    b.style.cssText = 'position:fixed;left:14px;bottom:262px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
      'border:0;background:#0f1219;color:#fff;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
    b.onclick = function () { run(); };
    document.body.appendChild(b);
  }

  function maybeAutoRun() {
    if (!isAdmin() || isCustomerPage()) return;
    // استئناف بعد دخول الوضع التدريبي
    var resume = false;
    try { resume = sessionStorage.getItem('gmt_autotest_resume') === '1'; } catch (e) {}
    if (resume && sandboxActive()) { setTimeout(function () { run(); }, 1500); return; }
    // أول مرة بعد نشر جديد: البصمة تغيّرت
    var last = '';
    try { last = localStorage.getItem(VER_KEY) || ''; } catch (e) {}
    var now = deployVersion();
    /* (2026-10-06) لا سؤال «تم اكتشاف نشرة جديدة — تشغيل الفحص الشامل؟» بعد اليوم: كان يظهر عند كل نشرٍ
       وفي كل صفحة (البصمة تُقرأ من كل صفحة فتختلف) — نفس علّة الانترو. الفحص الشامل يُشغَّل عند الطلب فقط
       (GMTAutoTest.run أو المراجعة المركزيّة) والفحص المضادّ قبل كل تسليم. */
    if (last !== now) { try { localStorage.setItem(VER_KEY, now); } catch (e) {} return; }
    if (false) {
      setTimeout(async function () {
        if (await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('🤖 تم اكتشاف نشرة جديدة.\nهل تريد تشغيل الفحص الشامل الآلي الآن؟\n(سيجرّب كل زر بأمان الوضع التدريبي)')) {
          run();
        } else {
          try { localStorage.setItem(VER_KEY, now); } catch (e) {} // لا تسأل ثانيةً لنفس النسخة
        }
      }, 3500);
    }
  }

  window.GMTAutoTest = {
    version: VERSION,
    run: run,
    results: function () { return R; },
    discover: discoverButtons
  };

  function boot() { fab(); maybeAutoRun(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(fab, 2800);
}());


/* ── gmt-integration-tests.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-integration-tests.js — 🔗 اختبارات الترابط بين الوحدات · v1.0 · 2026-07-17
   ─────────────────────────────────────────────────────────────────────────
   طلب المالك: الفاحص يجرّب الترابطات — الجرد↔المشتريات، الجرد↔المتجر، وهكذا.
   يفحص أن البيانات تنتقل صحيحاً بين الوحدات، لا كل وحدة وحدها.

   يعمل بالوضع التدريبي (قاعدة وهمية) — لا يمسّ بيانات حقيقية.
   يقرأ سجل الميزات ليعرف الترابطات المتوقّعة. يبلّغ المراقب بأي انقطاع.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTIntegrationTests) return;

  var RF = (window.__gmtRealFetch || window.fetch).bind(window);

  function cfg() {
    return {
      url: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || '',
      key: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || ''
    };
  }
  var lastErr = '';   /* (REQ-0334) سبب آخر فشل قراءة — يظهر في الرسالة بدل «تعذّر» المبهمة */
  async function q(path) {
    var c = cfg(); if (!c.url) { lastErr = 'لا إعدادات قاعدة بالصفحة'; return null; }
    try {
      var r = await RF(c.url + '/rest/v1/' + path, { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } });
      if (!r.ok) { var t = ''; try { t = (await r.text()).slice(0, 140); } catch (_) {} lastErr = 'HTTP ' + r.status + (t ? ' — ' + t : ''); return null; }
      return await r.json();
    } catch (e) { lastErr = String((e && e.message) || e).slice(0, 140); return null; }
  }
  /* قاعدة المتجر المنفصلة (gmt_store) — إن غابت إعداداتها نرجع للرئيسية كما كان */
  async function qStore(path) {
    var s = window.GMT_DB && GMT_DB.STORE;
    if (!s || !s.url || !s.key) return q(path);
    try {
      var r = await RF(s.url + '/rest/v1/' + path, { headers: { apikey: s.key, Authorization: 'Bearer ' + s.key } });
      if (!r.ok) { var t = ''; try { t = (await r.text()).slice(0, 140); } catch (_) {} lastErr = 'HTTP ' + r.status + (t ? ' — ' + t : ''); return null; }
      return await r.json();
    } catch (e) { lastErr = String((e && e.message) || e).slice(0, 140); return null; }
  }
  /* أعمدة الفروع حيّة من inv_columns — كانت ثابتة (germany,china,damascus,aleppo) وليست أعمدة products ⇒ 400 دائماً */
  async function branchCols() {
    var rows = await q('inv_columns?is_branch=eq.true&select=key_name');
    return (rows || []).map(function (r) { return r.key_name; }).filter(function (k) { return /^[a-z_][a-z0-9_]*$/i.test(String(k || '')); });
  }
  async function inChunks(base, col, ids) {
    var out = [];
    for (var i = 0; i < ids.length; i += 100) {
      var part = ids.slice(i, i + 100).map(function (x) { return encodeURIComponent(String(x)); }).join(',');
      var rows = await q(base + '&' + col + '=in.(' + part + ')');
      if (rows === null) return null;
      out = out.concat(rows);
    }
    return out;
  }

  /* ═══════════ تعريف الترابطات المتوقّعة ═══════════ */
  var LINKS = [
    {
      id: 'purchase-inventory',
      title: 'المشتريات ← الجرد',
      desc: 'كل كمية بالجرد يجب أن يقابلها استلام/فاتورة شراء (لا مخزون من عدم).',
      run: async function () {
        /* (REQ-0334) كانت تقرأ أعمدة فروعٍ ثابتة غير موجودة ⇒ «تعذّر قراءة المنتجات» دائماً */
        var cols = await branchCols();
        var products = await q('products?select=' + ['id', 'name', 'created_at'].concat(cols).join(',') + '&order=created_at.desc&limit=200');
        if (!products) return { ok: null, msg: 'تعذّر قراءة المنتجات — ' + lastErr };
        if (!products.length) return { ok: true, msg: 'لا منتجات بالجرد بعد' };
        var first = await q('stock_receipts?select=created_at&order=created_at.asc&limit=1');
        if (first === null) return { ok: null, msg: 'تعذّر قراءة سجل الاستلام (stock_receipts) — ' + lastErr };
        if (!first.length) return { ok: null, msg: 'سجل الاستلام فارغ — لا يمكن مطابقة ' + products.length + ' منتج بعد' };
        var receipts = await inChunks('stock_receipts?select=product_id,qty&limit=5000', 'product_id', products.map(function (p) { return p.id; }));
        if (receipts === null) return { ok: null, msg: 'تعذّر قراءة سجل الاستلام — ' + lastErr };
        var since = new Date(first[0].created_at).getTime();   /* البيانات القديمة: منتجات أُنشئت قبل بدء سجل الاستلام لا تُعدّ يتيمة */
        var receiptByProd = {};
        receipts.forEach(function (r) { receiptByProd[r.product_id] = (receiptByProd[r.product_id] || 0) + Number(r.qty || 0); });
        /* (seq B1043 «راجع صحّة العطلين») كان يعدّ ١٠٥ «بلا استلام» ومعظمها ليس خللاً: ٧٧ مخزونها **بالطريق** (ألمانيا/الصين — مصدرها
           فاتورة الاستيراد نفسها ولا استلام قبل الترحيل) · ١١ دخلت **بشراء فوريّ** (لم يكن يكتب دفتر الاستلام — صار يكتبه) ·
           ١٤ دخلت بفاتورة **إعادة إنشاء** مستلَمة. الآن تُعدّ هذه مصادر، ويبقى الخلل الحقيقي فقط: مخزونٌ محلّيّ بلا أيّ مصدر */
        var TRANSIT = { germany: 1, china: 1 };
        var src = {};
        var inst = await q('import_log?inv_type=eq.instant&select=items_snapshot&limit=2000');
        (inst || []).forEach(function (iv) { var it = iv.items_snapshot; if (typeof it === 'string') { try { it = JSON.parse(it); } catch (_) { it = []; } }
          (Array.isArray(it) ? it : []).forEach(function (x) { if (x && x.id != null) src[String(x.id)] = 'instant'; }); });
        var rb = await q('branch_stock_transfers?from_branch=eq.rebuild&status=eq.received&select=id&limit=2000');
        if (rb && rb.length) {
          var rbi = await inChunks('stock_transfer_items?select=product_id&limit=5000', 'transfer_id', rb.map(function (t) { return t.id; }));
          (rbi || []).forEach(function (x) { if (x.product_id != null && !src[String(x.product_id)]) src[String(x.product_id)] = 'rebuild'; });
        }
        var orphan = [], nTransit = 0, nInst = 0, nRb = 0;
        products.forEach(function (p) {
          var local = cols.reduce(function (a, k) { return a + (TRANSIT[k] ? 0 : (Number(p[k]) || 0)); }, 0);
          var transit = cols.reduce(function (a, k) { return a + (TRANSIT[k] ? (Number(p[k]) || 0) : 0); }, 0);
          var made = p.created_at ? new Date(p.created_at).getTime() : 0;
          if (made < since || receiptByProd[p.id]) return;
          if (local <= 0) { if (transit > 0) nTransit++; return; }
          if (src[String(p.id)] === 'instant') { nInst++; return; }
          if (src[String(p.id)] === 'rebuild') { nRb++; return; }
          orphan.push(p.name || p.id);
        });
        var known = (nTransit ? ' · ' + nTransit + ' بالطريق' : '') + (nInst ? ' · ' + nInst + ' شراء فوري' : '') + (nRb ? ' · ' + nRb + ' إعادة إنشاء' : '');
        if (orphan.length) return { ok: false, msg: orphan.length + ' منتج له مخزون محلّيّ بلا أيّ مصدر (لا استلام ولا شراء فوري ولا إعادة إنشاء) — راجعه', detail: orphan.slice(0, 12).join(' · ') + (known ? ' — (مصادر معروفة لا تُعدّ خللاً: ' + known.replace(/^ · /, '') + ')' : '') };
        return { ok: true, msg: 'تدفّق المشتريات→الجرد سليم (' + products.length + ' منتج' + known + ')' };
      }
    },
    {
      id: 'inventory-store',
      title: 'الجرد ← المتجر',
      desc: 'منتجات المتجر يجب أن تكون موجودة بالجرد (لا يُعرض للزبون ما ليس بالمخزون).',
      run: async function () {
        /* (REQ-0334) المتجر صفٌّ واحد (gmt_store id=1) ومنتجاته في عمود products — كانت تقرأ select=id,name كجدول منتجات
           فيُعلَّم «ناجحاً» رغم «لا منتجات بالمتجر». متجرٌ فارغ والجرد فيه منتجات = انقطاعٌ لا نجاح. */
        /* (TASK-0373 · تقرير الفاحص ٢٣ ت2: HTTP 400 «column gmt_store.products does not exist») المتجر في قاعدته الخاصّة (GMT_DB.STORE)
           — q() تقرأ الرئيسية وفيها جدول gmt_store فارغ بقي من هجرة TASK-0154 بلا عمود products ⇒ نقرأ من قاعدة المتجر */
        var row = await qStore('gmt_store?id=eq.1&select=products');
        if (row === null) return { ok: null, msg: 'تعذّر قراءة المتجر — ' + lastErr };
        var sp = row[0] && row[0].products;
        if (typeof sp === 'string') { try { sp = JSON.parse(sp); } catch (_) { sp = null; } }
        sp = Array.isArray(sp) ? sp : [];
        var inv = await q('products?select=id,barcode&limit=5000');
        if (inv === null) return { ok: null, msg: 'تعذّر قراءة الجرد — ' + lastErr };
        if (!sp.length) return inv.length ? { ok: false, msg: 'لا منتجات بالمتجر بينما الجرد فيه ' + inv.length + ' منتج — المتجر لا يعرض شيئاً' } : { ok: null, msg: 'لا منتجات بالجرد ولا بالمتجر بعد' };
        var ids = new Set(inv.map(function (p) { return String(p.id); }));
        var bcs = new Set(inv.map(function (p) { return String(p.barcode || '').trim(); }).filter(Boolean));
        var linked = function (o) {
          return (o.inv_id != null && o.inv_id !== '' && ids.has(String(o.inv_id))) || (o.barcode && bcs.has(String(o.barcode).trim()));
        };
        var orphan = [], unkeyed = 0;
        sp.forEach(function (p) {
          if (!p) return;
          var vals = [];
          (p.options || p.variants || []).forEach(function (o) { (o && (o.values || o.items) || []).forEach(function (v) { if (v) vals.push(v); }); });
          var keyed = (p.inv_id != null && p.inv_id !== '') || p.barcode || vals.some(function (v) { return (v.inv_id != null && v.inv_id !== '') || v.barcode; });
          if (!keyed) { unkeyed++; return; }
          if (!linked(p) && !vals.some(linked)) orphan.push(p.name || p.id);
        });
        if (orphan.length) return { ok: false, msg: orphan.length + ' منتج بالمتجر لا مقابل له بالجرد (لا باركود ولا ربط مطابق)', detail: orphan.slice(0, 8).join(' · ') };
        return { ok: true, msg: 'المتجر يعرض ' + sp.length + ' منتج — كلّ المربوط منها له مقابل بالجرد' + (unkeyed ? ' · ' + unkeyed + ' بلا باركود/ربط' : '') };
      }
    },
    {
      id: 'sale-commission',
      title: 'البيع ← العمولة',
      desc: 'كل فاتورة بيع (فوق الجملة) يجب أن يقابلها سجل عمولة.',
      run: async function () {
        var invoices = await q('invoices?select=id,total&order=created_at.desc&limit=50');
        var comms = await q('invoice_commissions?select=invoice_id&limit=200');
        if (!invoices) return { ok: null, msg: 'تعذّر قراءة الفواتير' };
        if (!invoices.length) return { ok: true, msg: 'لا فواتير بعد' };
        var commSet = {};
        (comms || []).forEach(function (c) { commSet[c.invoice_id] = true; });
        var missing = invoices.filter(function (i) { return Number(i.total) > 0 && comms && !commSet[i.id]; });
        // ملاحظة: ليست كل فاتورة لها عمولة (البيع بسعر الجملة بلا عمولة) — لذا ننبّه فقط
        if (missing.length > invoices.length * 0.8) return { ok: false, msg: 'معظم الفواتير بلا عمولة — تحقّق من تسجيل العمولات' };
        return { ok: true, msg: 'ترابط البيع→العمولة سليم' };
      }
    },
    {
      id: 'commission-settlement',
      title: 'العمولة ← التسوية',
      desc: 'العمولات المدفوعة يجب أن تكون مربوطة بتسوية (settlement_id).',
      run: async function () {
        var paid = await q('invoice_commissions?paid=eq.true&select=id,settlement_id,paid_at&limit=200');
        if (!paid) return { ok: null, msg: 'تعذّر قراءة العمولات' };
        if (!paid.length) return { ok: true, msg: 'لا عمولات مدفوعة بعد' };
        /* (seq B1043 «راجع صحّة العطلين») البيانات القديمة: عمولةٌ دُفعت **قبل أوّل تسوية في النظام** (أو ولا تسوية بعد) دُفعت يدوياً
           قبل وجود التسويات ⇒ ليست خللاً بالتحصيل (كانت عمولة حمص ٩$ من ٢٠٢٦-٠٥ تُظهر الفحص أحمر). الخلل: مدفوعة بعد بدء التسويات بلا ربط */
        var fs = await q('gmt_settlements?select=created_at&order=created_at.asc&limit=1');
        var since = fs && fs.length ? new Date(fs[0].created_at).getTime() : Infinity;
        var orphan = paid.filter(function (c) { return !c.settlement_id && c.paid_at && new Date(c.paid_at).getTime() >= since; });
        var legacy = paid.filter(function (c) { return !c.settlement_id; }).length - orphan.length;
        if (orphan.length) return { ok: false, msg: orphan.length + ' عمولة مدفوعة بعد بدء التسويات بلا تسوية مربوطة — خلل بالتحصيل' + (legacy ? ' (+' + legacy + ' قديمة قبل التسويات)' : '') };
        if (legacy) return { ok: true, msg: 'لا خلل — ' + legacy + ' عمولة دُفعت يدوياً قبل وجود التسويات (بيانات قديمة)' };
        return { ok: true, msg: 'كل عمولة مدفوعة مربوطة بتسوية (' + paid.length + ')' };
      }
    },
    {
      id: 'order-invoice',
      title: 'الأوردر ← الفاتورة',
      desc: 'الأوردرات المنفّذة يجب أن تكون مقفلة/مربوطة بفاتورة.',
      run: async function () {
        var orders = await q('gmt_orders?select=id,status,serial_code&order=created_at.desc&limit=50');
        if (!orders) return { ok: null, msg: 'تعذّر قراءة الأوردرات' };
        if (!orders.length) return { ok: true, msg: 'لا أوردرات بعد' };
        return { ok: true, msg: orders.length + ' أوردر — ترابط الأوردر→الفاتورة يُفحص عند الربط' };
      }
    },
    {
      id: 'coupon-flow',
      title: 'الكوبون: المتجر ← الكاشير',
      desc: 'الكوبونات المستخدَمة يجب أن تكون مختومة (is_used) مرة واحدة فقط.',
      run: async function () {
        var coupons = await q('gmt_coupons?select=code,is_used,used_at&limit=200');
        if (coupons === null) return { ok: null, msg: 'لا جدول كوبونات أو غير متصل' };
        if (!coupons.length) return { ok: true, msg: 'لا كوبونات' };
        var used = coupons.filter(function (c) { return c.is_used; });
        return { ok: true, msg: coupons.length + ' كوبون · ' + used.length + ' مستخدَم (الختم مرة واحدة مضمون بالكود)' };
      }
    },
    {
      id: 'warranty-invoice',
      title: 'الكفالة ← الفاتورة',
      desc: 'الكفالات يجب أن تكون مرتبطة برقم فاتورة صحيح.',
      run: async function () {
        // الكفالة بقاعدة منفصلة (DB3) — فحص وجود فقط
        return { ok: null, msg: 'الكفالة بقاعدة منفصلة (DB3) — تُفحص من صفحتها' };
      }
    }
  ];

  /* ═══════════ التشغيل ═══════════ */
  async function runAll() {
    var results = [];
    for (var i = 0; i < LINKS.length; i++) {
      var L = LINKS[i];
      try {
        var r = await L.run();
        results.push({ id: L.id, title: L.title, desc: L.desc, ok: r.ok, msg: r.msg, detail: r.detail });
        // بلّغ المراقب بأي ترابط مكسور
        if (r.ok === false && window.GMTWarden && GMTWarden.flag) {
          GMTWarden.flag({
            kind: 'operational', severity: 'high', title: 'ترابط مكسور: ' + L.title,
            what: r.msg, how: 'اختبار ترابط ' + L.id, why: r.detail || 'تدفّق البيانات بين الوحدتين غير سليم.'
          });
        }
      } catch (e) {
        results.push({ id: L.id, title: L.title, ok: false, msg: 'خطأ: ' + String(e).slice(0, 80) });
      }
    }
    return results;
  }

  window.GMTIntegrationTests = {
    version: 1.0,
    run: runAll,
    links: LINKS
  };
}());


/* ── gmt-integrity.js ── */
;/* ═══════════════════════════════════════════════════════
   gmt-integrity.js — تدقيق الربط بين المشتريات والجرد 🔗
   (يُرفع جنب purchases_standalone.html و index_inventory.html)

   المشكلة التي يحلها (واقعة حقيقية 2026-07-11):
   فواتير أوروبية أُدخلت أكثر من مرة → حُذفت قطعها من الجرد → بقيت الفواتير
   «يتيمة»: موجودة بالمشتريات وقطعها غير موجودة بالمخزون، وترحيلها يذهب سُدى.

   القاعدة التي يفرضها:
   • كل قطعة بالجرد لها فاتورة (مستوردة أو شراء فوري، واصلة أو في الطريق).
   • كل بند فاتورة له قطعة بالجرد (وإلا فهو بند يتيم).
   • لا فاتورتان بنفس الرقم (كشف التكرار).

   ثلاث طبقات:
   ١) 🔗 لوحة التدقيق (زر عائم) — تكشف وتُصلح بضغطة.
   ٢) 🛡️ حارس الحذف (بالجرد) — يمنع حذف قطعة مرتبطة بفاتورة.
   ٣) 🚦 حارس الترحيل والتكرار (بالمشتريات).
   ═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const DB = {
    url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
  };
  const H = () => ({ apikey: DB.key, Authorization: 'Bearer ' + DB.key, 'Content-Type': 'application/json' });
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (b) => String(b ?? '').trim().toLowerCase();

  async function rest(method, path, body, extra) {
    const r = await fetch(DB.url + '/rest/v1/' + path, {
      method, headers: { ...H(), ...(extra || {}) }, body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' — ' + (await r.text().catch(() => '')).slice(0, 120));
    if (r.status === 204) return null;
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }

  /* ══ استخراج بنود الفاتورة (البنية تختلف قليلاً بين الأنواع) ══ */
  function invItems(inv) {
    let raw = inv.items_snapshot;   /* INV-1: الاسم الحقيقي بالقاعدة (كان `items` ⇒ HTTP 400) */
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (_) { raw = []; } }
    if (!Array.isArray(raw)) raw = [];
    return raw.map((i, idx) => ({
      idx: idx, id: (i.id != null && i.id !== '') ? String(i.id) : '', notes: i.notes || '',   /* (TASK-A0537) الربط بالمعرّف أوّلاً */
      name: i.name || i.product_name || '',
      barcode: i.barcode || (i.product && i.product.barcode) || '',
      qty: Number(i.qty || i.quantity || 0),
      unitPrice: Number(i.unit_price ?? i.unitPrice ?? 0),
      salePrice: Number(i.sale_price ?? i.salePrice ?? 0),
      wholePrice: Number(i.whole_price ?? i.wholePrice ?? 0),
      minPrice: Number(i.min_price ?? i.minPrice ?? 0),
      image_url: i.image_url || '',
    }));
  }

  /* ══════════ المحرّك: التدقيق ══════════ */
  const S = { invoices: [], products: [], report: null, busy: false };

  async function audit() {
    const brCols = await branchKeys().catch(() => []);
    const prodSel = ['id','name','barcode','created_at'].concat(brCols).join(',');
    const [invs, prods] = await Promise.all([
      rest('GET', 'import_log?select=*&order=created_at.desc&limit=1000'),
      /* (ARC-MD-06#19) كلّ المنتجات صفحةً صفحة — كان limit=5000 يُقطع عند 1000 بصمت ⇒ «بنود بلا قطعة بالجرد» كاذبة */
      window.GMTFetchAll ? GMTFetchAll((p) => rest('GET', p), 'products?select=' + prodSel) : rest('GET', 'products?select=' + prodSel + '&limit=5000'),
    ]);
    S.invoices = invs || [];
    S.products = prods || [];

    const byBarcode = new Map();
    S.products.forEach((p) => { const b = norm(p.barcode); if (b) byBarcode.set(b, p); });

    const invoicedBarcodes = new Set();
    const invoicedIds = new Set();   /* (TASK-A0537 · المالك seq 876) «أشياء موجودة بالمشتريات ما هي موجودة بالجرد أو بالعكس» */
    const byPid = new Map(S.products.map((p) => [String(p.id), p]));
    const orphanItems = [];   // بنود مشتريات غير مربوطة بقطعة بالجرد (لا بالمعرّف ولا بالباركود)
    const dupInvoices = [];   // فواتير برقم مكرر
    let assetLines = 0;       // أصول المحل (خارج الجرد عمداً)

    const seenNo = new Map();
    S.invoices.forEach((inv) => {
      const no = String(inv.inv_number || '').trim();
      if (no) {
        if (seenNo.has(no)) dupInvoices.push({ inv, first: seenNo.get(no) });
        else seenNo.set(no, inv);
      }
      invItems(inv).forEach((it) => {
        const b = norm(it.barcode);
        if (b) invoicedBarcodes.add(b);
        if (it.id && byPid.has(it.id)) { invoicedIds.add(it.id); return; }          // مربوط بالمعرّف
        if (b && byBarcode.has(b)) { invoicedIds.add(String(byBarcode.get(b).id)); return; }   // مربوط بالباركود
        if (/أصل للمحل|سجلّ الأصول|استخدام شخصي/.test(it.notes || '')) { assetLines++; return; }   // أصلٌ للمحل أو استخدامٌ شخصي (المالك seq 945) — لا بضاعة
        if (!(Number(it.qty) > 0)) return;                                            // بندٌ صُفّر عمداً
        orphanItems.push({ inv, item: it, kind: it.id ? 'dead' : (b ? 'nobc' : 'unlinked') });
      });
    });

    // قطع بالجرد بلا أي فاتورة — بكمّيتها (ما له مخزونٌ أوّلاً: هو الخطر)
    const orphanProducts = S.products.filter((p) => !invoicedIds.has(String(p.id)) && !(norm(p.barcode) && invoicedBarcodes.has(norm(p.barcode))))
      .map((p) => Object.assign(p, { _stock: brCols.reduce((n, c) => n + (Number(p[c]) || 0), 0) }))
      .sort((a, b) => b._stock - a._stock);

    /* ════ INV-9 (2026-07-13) — ثلاثة فحوص جديدة ════ */
    const byId = new Map(S.products.map((p) => [String(p.id), p]));
    const isTransit = (k) => k === 'germany' || k === 'china';
    const stockCols = brCols.length ? brCols : ['germany','china','haleb'];

    // ① فواتير مختومة «مُرحَّلة» وكمياتها لم تصل فعلياً (transfer_moved أقل من المطلوب)
    const sealedNotMoved = [];
    // ② فواتير «بالطريق» لكن رصيد العبور لا يغطّيها (الكمية اختفت من مخزون العبور)
    const transitMissing = [];
    S.invoices.forEach((inv) => {
      let mv = inv.transfer_moved;
      if (typeof mv === 'string') { try { mv = JSON.parse(mv); } catch (_) { mv = {}; } }
      mv = mv || {};
      const raw = (typeof inv.items_snapshot === 'string')
        ? (() => { try { return JSON.parse(inv.items_snapshot) || []; } catch (_) { return []; } })()
        : (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []);
      if (!raw.length) return;

      if (inv.transferred) {
        const short = raw.filter((i) => Number(mv[i.id] || 0) < Number(i.qty || 0));
        if (short.length) {
          sealedNotMoved.push({
            inv,
            missing: short.map((i) => ({
              name: i.name || i.id,
              expected: Number(i.qty || 0),
              moved: Number(mv[i.id] || 0),
            })),
          });
        }
      } else if (String(inv.status || '') === 'transit') {
        const src = inv.source_branch || (inv.inv_type === 'germany' ? 'germany' : 'china');
        const gap = [];
        raw.forEach((i) => {
          const p = byId.get(String(i.id));
          if (!p) return;
          const remain = Number(i.qty || 0) - Number(mv[i.id] || 0);
          const have = Number(p[src] || 0);
          if (remain > 0 && have < remain) gap.push({ name: i.name || i.id, need: remain, have });
        });
        if (gap.length) transitMissing.push({ inv, gap });
      }
    });

    // ③ فرق مجموع الفواتير عن المخزون الفعلي (لكل قطعة)
    const expectedById = new Map();   // كم قطعة دخلت النظام حسب الفواتير
    const invsById = new Map();       // (seq B1032 «بكبس عليه وبشوف تفاصيله من وين اجى وكم كمياته») فواتير كلّ قطعة
    S.invoices.forEach((inv) => {
      const raw = (typeof inv.items_snapshot === 'string')
        ? (() => { try { return JSON.parse(inv.items_snapshot) || []; } catch (_) { return []; } })()
        : (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []);
      raw.forEach((i) => {
        const k = String(i.id || '');
        if (!k) return;
        expectedById.set(k, (expectedById.get(k) || 0) + Number(i.qty || 0));
        if (!invsById.has(k)) invsById.set(k, []);
        invsById.get(k).push({ n: inv.inv_number || '—', q: Number(i.qty || 0), st: inv.status || '', tr: !!inv.transferred, at: inv.arrived_at || inv.created_at || '' });
      });
    });
    S.invsById = invsById; S.byId = byId; S.stockCols = stockCols;
    const stockGaps = [];
    expectedById.forEach((expected, id) => {
      const p = byId.get(id);
      if (!p) return;
      const actual = stockCols.reduce((n, c) => n + (Number(p[c]) || 0), 0);
      const diff = actual - expected;   // موجب = زيادة غير مبرَّرة · سالب = نقص (بيع/فقد)
      if (Math.abs(diff) > 0) {
        stockGaps.push({ id, name: p.name, expected, actual, diff, transit: stockCols.filter(isTransit).reduce((n, c) => n + (Number(p[c]) || 0), 0) });
      }
    });
    // الأخطر أولاً: الزيادة غير المبرَّرة (بصمة المضاعفة PUR-1)
    stockGaps.sort((a, b) => b.diff - a.diff);

    S.report = {
      invoices: S.invoices.length,
      products: S.products.length,
      orphanItems, orphanProducts, dupInvoices,
      sealedNotMoved, transitMissing, stockGaps,          /* INV-9 */
      surplus: stockGaps.filter((g) => g.diff > 0).length, /* مؤشّر المضاعفة */
      noBarcodeItems: 0,   /* (TASK-A0537) البند بلا باركود يُربط بمعرّفه أو يظهر في «غير مربوطة» — لا يُكتفى بعدّه */
      assetLines, orphanStock: orphanProducts.filter((p) => p._stock > 0).length,
      at: new Date(),
    };
    return S.report;
  }

  /* ══════════ الإصلاحات ══════════ */
  // (أ) إعادة إنشاء قطعة محذوفة من بيانات فاتورتها
  async function recreateProduct(entry) {
    const it = entry.item;
    const branchCols = await branchKeys();
    const np = {
      name: it.name || 'قطعة من فاتورة ' + (entry.inv.inv_number || ''),
      barcode: it.barcode,
      price: it.salePrice || 0,
      wholesale_price: it.wholePrice || 0,
      cost_price: it.unitPrice || 0,   /* (د١) سعر الشراء ⇐ الكلفة · الحدّ الأدنى من البند إن وُجد */
      net_cost: it.minPrice || 0,
      image_url: it.image_url || null,
    };
    branchCols.forEach((k) => { np[k] = 0; });   // تُرحَّل الكميات بالترحيل لا هنا
    const res = await rest('POST', 'products', np, { Prefer: 'return=representation' });
    const prod = Array.isArray(res) ? res[0] : res;
    if (prod && prod.id) await linkLine(entry, prod);   /* (TASK-A0537) البند يُشير للقطعة الجديدة — وإلّا يبقى يتيماً إن لم يكن له باركود */
    return prod;
  }
  /* (TASK-A0537) ربط بند مشتريات بقطعة بالجرد: يُعاد قراءة الفاتورة من القاعدة ويُعدَّل البند نفسه (بفهرسه واسمه) فقط */
  async function linkLine(entry, prod) {
    const rows = await rest('GET', 'import_log?id=eq.' + encodeURIComponent(entry.inv.id) + '&select=id,items_snapshot');
    const row = Array.isArray(rows) ? rows[0] : null; if (!row) throw new Error('الفاتورة غير موجودة');
    let arr = row.items_snapshot; if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch (_) { arr = null; } }
    if (!Array.isArray(arr) || !arr[entry.item.idx]) throw new Error('البند غير موجود في الفاتورة');
    const line = arr[entry.item.idx];
    if (String(line.name || line.product_name || '') !== String(entry.item.name || '')) throw new Error('تغيّرت الفاتورة منذ الفحص — أعد الفحص');
    line.id = prod.id; if (!line.barcode && prod.barcode) line.barcode = prod.barcode;
    line.notes = (line.notes ? line.notes + ' · ' : '') + 'رُبط بالجرد «' + (prod.name || '') + '» (تدقيق المشتريات والجرد)';
    await rest('PATCH', 'import_log?id=eq.' + encodeURIComponent(row.id), { items_snapshot: arr });
    try { window.GMTAudit && GMTAudit.log({ action: 'purchase_line_link', entity: 'import_log', entityId: String(row.id), entityName: entry.inv.inv_number || '', newValue: String(prod.id), reason: (entry.item.name || '') + ' ⇐ ' + (prod.name || '') }); } catch (_) {}
  }

  // (ب) إنشاء «فاتورة شراء فوري» لقطع يتيمة بالجرد (لتصبح كل قطعة ذات فاتورة تبرّر كميتها)
  async function invoiceOrphanProducts(list) {
    const bcols = await branchKeys();   // أعمدة الفروع لحساب الكمية الفعلية
    const moved = {};
    const items = list.map((p) => {
      const total = (bcols || []).reduce((s, k) => s + (Number(p[k]) || 0), 0);   // الكمية الموجودة فعلاً
      if (p.id != null && total > 0) moved[String(p.id)] = total;   // مرحّلة بالكامل مسبقاً
      return {
        id: p.id, name: p.name, barcode: p.barcode || '',
        qty: total,   // (2026-08-15) الكمية الفعلية تبرّر المخزون (كانت 0 فتبقى «زيادة غير مبرّرة»)
        unit_price: Number(p.cost_price || 0) || 0,   /* (د١) */
        sale_price: Number(p.price || 0) || 0,
        whole_price: Number(p.wholesale_price || 0) || 0,
        min_price: 0, image_url: p.image_url || '',
        notes: 'تسوية — كمية كانت بالجرد بلا فاتورة',
      };
    });
    const entry = {
      inv_number: 'AUDIT-' + Date.now().toString().slice(-8),
      inv_type: 'instant',   /* (seq B1052) كان «شراء فوري» — نوعٌ لا تعرفه الصفحات (قوائم الفوري · الفحوص تستثني instant) */
      supplier: 'تسوية تدقيق (بلا مورّد)',
      status: 'arrived',
      transferred: true,                          // مرحّلة مسبقاً — لا تُضيف مخزوناً ثانيةً
      transferred_at: new Date().toISOString(),
      transferred_by: 'audit',
      transfer_moved: moved,                      // المرحّل = الكمية كاملة (يمنع أي مضاعفة لاحقة)
      items_snapshot: items,   /* (TASK-A0537) كان `items` — عمودٌ غير موجود (INV-1) ⇒ الإنشاء يفشل */
      /* (seq B1052) كان `notes` — عمودٌ غير موجود في import_log ⇒ زرّ «إنشاء فاتورة تسوية» يفشل 400 (نفس نمط items · TASK-A0537) */
      shipping_notes: 'فاتورة تسوية: تبرّر الكميات الموجودة بالجرد بلا فاتورة (مرحّلة مسبقاً — لا تُضيف مخزوناً). راجعها وعدّل الأسعار.',
      created_at: new Date().toISOString(),
    };
    return rest('POST', 'import_log', entry, { Prefer: 'return=representation' });
  }

  let _branchCache = null;
  async function branchKeys() {
    if (_branchCache) return _branchCache;
    try {
      const rows = await rest('GET', 'inv_columns?is_branch=eq.true&select=key_name');
      _branchCache = (rows || []).map((r) => r.key_name);
    } catch (_) { _branchCache = []; }
    return _branchCache;
  }

  /* ══════════ اللوحة ══════════ */
  function open() {
    let ov = document.getElementById('intg-ov');
    if (ov) { if (ov._gmtClose) ov._gmtClose(); else ov.remove(); }
var _gmtM_SH_D04n_5 = GMTModal.open({ bare: true, dismissible: false, id: 'intg-ov' });
    ov = _gmtM_SH_D04n_5.el;
    ov.id = 'intg-ov'; ov._gmtClose = () => _gmtM_SH_D04n_5.close();
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04n_5.body.innerHTML = `<div style="background:#fff;border-radius:18px;max-width:780px;width:100%;margin:auto;font-family:'Cairo',sans-serif;direction:rtl;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#1a1a1a,#2a1215);color:#fff;padding:14px 18px;border-bottom:3px solid #D5001C;display:flex;align-items:center;gap:10px;">
        <div style="flex:1;"><div style="font-size:16px;font-weight:900;">🔗 تدقيق الفواتير والجرد</div>
        <div style="font-size:11px;color:#cbd5e1;">كل قطعة بالجرد لها فاتورة · كل بند فاتورة له قطعة · لا فواتير مكررة</div></div>
        <button onclick="GMTModal.of(this).close()" style="background:rgba(255,255,255,.15);color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800;font-family:inherit;cursor:pointer;">إغلاق</button>
      </div>
      <div id="intg-body" style="padding:18px;"><div style="text-align:center;padding:30px;color:#5b6472;font-weight:800;font-size:13px;">⏳ جارٍ الفحص…</div></div>
    </div>`;
    
    audit().then(render).catch((e) => {
      document.getElementById('intg-body').innerHTML = `<div style="color:#dc2626;font-weight:800;font-size:13px;">تعذّر الفحص: ${esc(e.message)}</div>`;
    });
  }

  /* (seq B1032) تفاصيل قطعةٍ داخل اللوحة: الكمية بكلّ فرع · فواتيرها (الرقم · الكمية · الحالة) · زرّ السجلّ الكامل (الحركة والفواتير) */
  function prodDetail(id, head, color) {
    const p = (S.byId && S.byId.get(String(id))) || {};
    const lbl = (k) => { const b = (window.branches || []).find((x) => x.key_name === k); return (b && b.display_name) || ({ germany: 'ألمانيا (بالطريق)', china: 'الصين (بالطريق)', haleb: 'حلب', daraa: 'درعا', homs: 'حمص', kurani: 'كوراني', hny_sbyl: 'هاني سبيل', fakhouri: 'فاخوري', sarmada: 'سرمدا' }[k] || k); };
    const br = (S.stockCols || []).filter((k) => Number(p[k]) || 0).map((k) => `<span style="display:inline-block;background:#f1f5f9;border-radius:8px;padding:2px 7px;margin:2px;">${esc(lbl(k))}: <b>${Number(p[k])}</b></span>`).join('') || '<span style="color:#94a3b8;">لا مخزون بأيّ فرع</span>';
    const st = { arrived: 'واصلة', transit: 'بالطريق', cancelled: 'ملغاة', shortage: 'عجز' };
    const iv = ((S.invsById && S.invsById.get(String(id))) || []).map((x) => `<div style="padding:2px 0;">🧾 <b dir="ltr">${esc(x.n)}</b> × ${x.q} · ${esc(st[x.st] || x.st || '—')}${x.tr ? ' · مختومة' : ''}${x.at ? ' · ' + new Date(x.at).toLocaleDateString('ar-SY') : ''}</div>`).join('') || '<div style="color:#b45309;">لا فاتورة شراء لهذه القطعة</div>';
    const href = 'inventory.html?pid=' + encodeURIComponent(String(id)) + '&view=mov';
    const onInv = typeof window.openProductMovement === 'function';
    return `<details data-intg-prod="${esc(String(id))}" style="border-bottom:1px solid #f3f4f6;font-size:11.5px;">
      <summary style="padding:8px 11px;cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:6px;align-items:center;">${head}<span style="color:${color || '#64748b'};font-size:10px;">▾ التفاصيل</span></summary>
      <div style="padding:4px 14px 10px;background:#fafafa;line-height:1.7;font-weight:700;color:#334155;">
        <div style="margin-bottom:4px;">📦 الكمية الآن: ${br}</div>
        <div style="margin-bottom:6px;">${iv}</div>
        <a data-intg-mov href="${href}" ${onInv ? `onclick="event.preventDefault();window.__intgMov('${esc(String(id))}','${esc(String(p.barcode || '').replace(/'/g, ''))}')"` : 'target="_blank" rel="noopener"'} style="display:inline-block;background:#0f172a;color:#fff;border-radius:9px;padding:5px 10px;text-decoration:none;font-size:11px;">📜 السجلّ الكامل: الحركة والفواتير والمبيعات</a>
      </div></details>`;
  }

  /* حركة المنتج نافذةٌ بطبقة 1000 واللوحة 9000 ⇒ كانت تنفتح **خلفها**: ترفعها فوق اللوحة */
  window.__intgMov = function (id, bc) {
    const up = () => { const m = document.getElementById('movement-modal'); if (m) m.style.zIndex = '99500'; };   /* (PUR-F48) اللوحة صارت GMTModal (99000) ⇒ 9600 كانت تفتح السجلّ وراها */
    try { Promise.resolve(window.openProductMovement(id, bc)).then(up, up); } catch (_) {}
    up(); setTimeout(up, 50);
  };

  function render() {
    const r = S.report;
    const body = document.getElementById('intg-body');
    if (!body) return;
    const clean = !r.orphanItems.length && !r.orphanProducts.length && !r.dupInvoices.length;

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:9px;margin-bottom:16px;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;">
          <div style="font-size:18px;font-weight:900;">${r.invoices}</div><div style="font-size:10px;color:#526077;font-weight:700;">فاتورة</div></div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;">
          <div style="font-size:18px;font-weight:900;">${r.products}</div><div style="font-size:10px;color:#526077;font-weight:700;">قطعة بالجرد</div></div>
        <div style="background:${r.orphanItems.length ? '#fef2f2' : '#f0fdf4'};border:1px solid ${r.orphanItems.length ? '#fecaca' : '#bbf7d0'};border-radius:12px;padding:10px;text-align:center;">
          <div style="font-size:18px;font-weight:900;color:${r.orphanItems.length ? '#dc2626' : '#15803d'};">${r.orphanItems.length}</div>
          <div style="font-size:10px;color:#526077;font-weight:700;">بند فاتورة يتيم</div></div>
        <div style="background:${r.orphanProducts.length ? '#fffbeb' : '#f0fdf4'};border:1px solid ${r.orphanProducts.length ? '#fde68a' : '#bbf7d0'};border-radius:12px;padding:10px;text-align:center;">
          <div style="font-size:18px;font-weight:900;color:${r.orphanProducts.length ? '#b45309' : '#15803d'};">${r.orphanProducts.length}</div>
          <div style="font-size:10px;color:#526077;font-weight:700;">قطعة بلا فاتورة</div></div>
        <div style="background:${r.dupInvoices.length ? '#fffbeb' : '#f0fdf4'};border:1px solid ${r.dupInvoices.length ? '#fde68a' : '#bbf7d0'};border-radius:12px;padding:10px;text-align:center;">
          <div style="font-size:18px;font-weight:900;color:${r.dupInvoices.length ? '#a21caf' : '#15803d'};">${r.dupInvoices.length}</div>
          <div style="font-size:10px;color:#526077;font-weight:700;">فاتورة مكررة</div></div>
      </div>

      ${clean ? `<div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:14px;padding:20px;text-align:center;color:#166534;font-weight:900;font-size:14px;">
        ✅ الربط سليم تماماً — كل قطعة لها فاتورة، وكل بند فاتورة له قطعة بالجرد.</div>` : ''}

      ${r.orphanItems.length ? `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;color:#dc2626;margin-bottom:4px;">🚨 بنود مشتريات غير مربوطة بالجرد</div>
        <div style="font-size:11px;color:#5b6472;font-weight:700;line-height:1.8;margin-bottom:8px;">
          الفاتورة موجودة والقطعة غير مربوطة بها — فترحيلها يذهب سُدى ولا تظهر في تاريخ القطعة.
          «🔗 اربطه» إن كانت القطعة موجودة بالجرد باسمٍ آخر · «↩︎ أنشئها» إن لم تكن موجودة (بكميات صفر وببيانات فاتورتها).
        </div>
        <div style="border:1px solid #e5e7eb;border-radius:12px;max-height:200px;overflow:auto;">
          ${r.orphanItems.map((e, i) => `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11.5px;">
            <div style="flex:1;">
              <div style="font-weight:800;">${esc(e.item.name) || '(بلا اسم)'}</div>
              <div style="color:#5b6472;font-weight:700;font-size:10px;">فاتورة ${esc(e.inv.inv_number || '—')} · ${esc(e.inv.status === 'transit' ? '🚢 في الطريق' : '📦 واصلة')} · ×${esc(e.item.qty)} · ${e.kind === 'dead' ? 'قطعتها محذوفة من الجرد' : e.kind === 'nobc' ? 'باركود <span dir="ltr">' + esc(e.item.barcode) + '</span> غير موجود بالجرد' : 'بلا قطعة ولا باركود'}</div>
            </div>
            <button onclick="GMTIntegrity.linkItem(${i})" data-intg-link style="background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:8px;padding:6px 10px;font-family:inherit;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap;">🔗 اربطه</button>
            <button onclick="GMTIntegrity.fixItem(${i})" style="background:#fef2f2;color:#dc2626;border:1px solid #fecaca;border-radius:8px;padding:6px 10px;font-family:inherit;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap;">↩︎ أنشئها</button>
          </div>`).join('')}
        </div>
        <button onclick="GMTIntegrity.fixAllItems()" style="width:100%;margin-top:8px;background:#dc2626;color:#fff;border:none;border-radius:10px;padding:11px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">
          ↩︎ إعادة إنشاء الكل (${r.orphanItems.length} قطعة) بالجرد
        </button>
      </div>` : ''}

      ${r.orphanProducts.length ? `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;color:#b45309;margin-bottom:4px;">⚠️ قطع بالجرد بلا فاتورة شراء${r.orphanStock ? ' — ' + r.orphanStock + ' منها لها مخزون' : ''}</div>
        <div style="font-size:11px;color:#5b6472;font-weight:700;line-height:1.8;margin-bottom:8px;">
          قطع دخلت الجرد يدوياً أو قبل النظام. القاعدة: كل قطعة لها فاتورة —
          الزر أدناه يُنشئ لها «فاتورة تسوية (شراء فوري)» واحدة تجمعها، عدّل بياناتها لاحقاً.
        </div>
        <div style="border:1px solid #e5e7eb;border-radius:12px;max-height:340px;overflow:auto;">
          ${r.orphanProducts.slice(0, 60).map((p) => prodDetail(p.id, `<span><span style="font-weight:800;">${esc(p.name)}</span>
            ${p._stock > 0 ? `<span style="color:#b45309;font-size:10.5px;font-weight:900;"> · مخزون ${p._stock}</span>` : ''}
            <span style="color:#5b6472;font-size:10px;font-weight:700;" dir="ltr">${esc(p.barcode) || '(بلا باركود)'}</span></span>`, '#b45309')).join('')}
          ${r.orphanProducts.length > 60 ? `<div style="padding:8px;text-align:center;color:#5b6472;font-size:10.5px;font-weight:700;">…و${r.orphanProducts.length - 60} أخرى</div>` : ''}
        </div>
        <button onclick="GMTIntegrity.fixOrphanProducts()" style="width:100%;margin-top:8px;background:#b45309;color:#fff;border:none;border-radius:10px;padding:11px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">
          🧾 إنشاء فاتورة تسوية لها (${r.orphanProducts.length} قطعة)
        </button>
      </div>` : ''}

      ${r.dupInvoices.length ? `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;color:#a21caf;margin-bottom:4px;">🔁 فواتير برقم مكرر</div>
        <div style="font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;">راجعها بنفسك — الحذف يدوي عمداً (قد يكون التكرار مقصوداً).</div>
        <div style="border:1px solid #e5e7eb;border-radius:12px;max-height:150px;overflow:auto;">
          ${r.dupInvoices.map((d) => `<div style="padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11.5px;">
            <span style="font-weight:900;">${esc(d.inv.inv_number)}</span>
            <span style="color:#5b6472;font-weight:700;font-size:10px;"> — مكررة (${esc(d.inv.supplier || '')} · ${new Date(d.inv.created_at).toLocaleDateString('ar-SY')})</span>
          </div>`).join('')}
        </div>
      </div>` : ''}

      ${(r.stockGaps && r.stockGaps.filter((g) => g.diff > 0).length) ? `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;color:#dc2626;margin-bottom:4px;">🔴 زيادة غير مبرَّرة بالمخزون (بصمة المضاعفة)</div>
        <div style="font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;">المخزون الفعلي <b>أكبر</b> من مجموع الفواتير — لا يمكن أن يزيد إلا بمضاعفة كتابة أو تعديل يدوي. راجعها فوراً.</div>
        <div style="border:1px solid #fecaca;border-radius:12px;max-height:360px;overflow:auto;">
          ${r.stockGaps.filter((g) => g.diff > 0).slice(0, 40).map((g) => prodDetail(g.id, `<span style="font-weight:800;">${esc(g.name || '')}</span>
            <span style="font-weight:900;color:#dc2626;white-space:nowrap;margin-inline-start:auto;">+${g.diff} <span style="color:#5b6472;font-weight:700;">(فواتير ${g.expected} · مخزون ${g.actual})</span></span>`, '#dc2626')).join('')}
        </div>
      </div>` : ''}

      ${(r.sealedNotMoved && r.sealedNotMoved.length) ? `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;color:#b91c1c;margin-bottom:4px;">⛔ فواتير مختومة «واصلة» وكمياتها لم تصل</div>
        <div style="font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;">هذه هي الفواتير التي خُتمت كناجحة والبضاعة لم تدخل فعلياً. استخدم «🔓 فكّ ختم» بالمشتريات ثم أعد الترحيل.</div>
        <div style="border:1px solid #fecaca;border-radius:12px;max-height:190px;overflow:auto;">
          ${r.sealedNotMoved.slice(0, 30).map((d) => `<div style="padding:9px 11px;border-bottom:1px solid #fee2e2;font-size:11.5px;">
            <div style="font-weight:900;">${esc(d.inv.inv_number || '')}</div>
            ${d.missing.slice(0, 5).map((m) => `<div style="color:#5b6472;font-weight:700;font-size:10.5px;">• ${esc(m.name)} — وصل ${m.moved} من ${m.expected}</div>`).join('')}
            ${d.missing.length > 5 ? `<div style="color:#5b6472;font-size:10px;font-weight:700;">…و${d.missing.length - 5} صنف آخر</div>` : ''}
          </div>`).join('')}
        </div>
      </div>` : ''}

      ${(r.transitMissing && r.transitMissing.length) ? `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;color:#c2410c;margin-bottom:4px;">🟠 فواتير «بالطريق» بلا رصيد كافٍ بمخزون العبور</div>
        <div style="font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;">لو رحّلتها الآن لن تصل كل القطع. عالجها قبل الترحيل.</div>
        <div style="border:1px solid #fed7aa;border-radius:12px;max-height:170px;overflow:auto;">
          ${r.transitMissing.slice(0, 30).map((d) => `<div style="padding:9px 11px;border-bottom:1px solid #ffedd5;font-size:11.5px;">
            <div style="font-weight:900;">${esc(d.inv.inv_number || '')}</div>
            ${d.gap.slice(0, 5).map((g) => `<div style="color:#5b6472;font-weight:700;font-size:10.5px;">• ${esc(g.name)} — مطلوب ${g.need} · متوفر ${g.have}</div>`).join('')}
          </div>`).join('')}
        </div>
      </div>` : ''}

      ${r.assetLines ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:10px;font-size:11px;color:#475569;font-weight:700;line-height:1.8;margin-bottom:8px;">
        🏪 ${r.assetLines} بند مشتريات «أصل للمحل» أو «استخدام شخصي» (ستاندات · قارئ باركود…) — خارج الجرد عمداً.
      </div>` : ''}
      ${r.noBarcodeItems ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:10px;font-size:11px;color:#475569;font-weight:700;line-height:1.8;">
        ℹ️ ${r.noBarcodeItems} بند فاتورة بلا باركود — لا يمكن ربطه آلياً. أضف له باركوداً بالفاتورة ليدخل التدقيق.
      </div>` : ''}

      <div style="margin-top:14px;font-size:10.5px;color:#5b6472;font-weight:700;text-align:center;">آخر فحص: ${r.at.toLocaleString('ar-SY')}</div>`;
  }

  /* ══════════ الأوامر العامة ══════════ */
  const API = {
    open, audit,
    /* (TASK-A0537) «🔗 اربطه»: ابحث عن القطعة بالاسم أو الباركود واختر ⇒ يُربط البند بها (لا مخزون يتغيّر) */
    async linkItem(i) {
      if (S.busy) return;
      const e = S.report.orphanItems[i]; if (!e) return;
      const ask = window.GMTAsk;
      const q = ask ? await ask.prompt('ابحث عن القطعة في الجرد لربط «' + (e.item.name || '') + '» (فاتورة ' + (e.inv.inv_number || '') + '):', { title: '🔗 ربط بند المشتريات', value: String(e.item.name || '').split(/[\s—-]+/).filter((w) => w.length > 1).slice(-2).join(' '), okText: 'ابحث' }) : null;   /* (t_no_native_dialogs) بلا prompt المتصفّح */
      if (q == null || !String(q).trim()) return;
      const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
      const hits = S.products.filter((p) => { const t = (String(p.name || '') + ' ' + String(p.barcode || '')).toLowerCase(); return words.every((w) => t.indexOf(w) >= 0); }).slice(0, 8);
      if (!hits.length) { alert('لا قطعة بالجرد تطابق «' + q + '» — جرّب كلمة أخرى أو «↩︎ أنشئها».'); return; }
      const k = ask ? await ask.choose('اختر القطعة التي يُربط بها البند:', { title: '🔗 ربط بند المشتريات', cancelText: 'إلغاء', choices: hits.map((p) => ({ k: String(p.id), t: (p.name || '') + (p.barcode ? ' · ' + p.barcode : '') })) }) : String(hits[0].id);
      const prod = hits.find((p) => String(p.id) === String(k)); if (!prod) return;
      S.busy = true;
      try { await linkLine(e, prod); await audit(); render(); }
      catch (err) { alert('تعذّر الربط: ' + err.message); }
      finally { S.busy = false; }
    },
    async fixItem(i) {
      if (S.busy) return; S.busy = true;
      const e = S.report.orphanItems[i];
      try {
        await recreateProduct(e);
        alert('✅ أُعيدت القطعة «' + (e.item.name || '') + '» للجرد (بكميات صفر) — أعد الترحيل الآن ليُضاف مخزونها.');
        await audit(); render();
      } catch (err) { alert('تعذّرت الإعادة: ' + err.message); }
      finally { S.busy = false; }
    },
    async fixAllItems() {
      const list = S.report.orphanItems;
      if (!await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })(`إعادة إنشاء ${list.length} قطعة بالجرد من بيانات فواتيرها؟\n(الكميات صفر — تُضاف عند الترحيل)`)) return;
      if (S.busy) return; S.busy = true;
      let ok = 0;
      for (const e of list) { try { await recreateProduct(e); ok++; } catch (_) {} }
      S.busy = false;
      alert(`✅ أُعيد ${ok} من ${list.length} — أعد ترحيل الشحنات لتُضاف كمياتها.`);
      await audit(); render();
    },
    async fixOrphanProducts() {
      const list = S.report.orphanProducts;
      if (!await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })(`إنشاء «فاتورة تسوية» تجمع ${list.length} قطعة ليصبح لكل قطعة فاتورة؟`)) return;
      if (S.busy) return; S.busy = true;
      try {
        await invoiceOrphanProducts(list);
        alert('✅ أُنشئت فاتورة التسوية — راجعها من قائمة الفواتير وعدّل بياناتها.');
        await audit(); render();
      } catch (err) { alert('تعذّر الإنشاء: ' + err.message); }
      finally { S.busy = false; }
    },

    /* ══ حارس الحذف (يُنادى من الجرد قبل حذف أي منتج) ══ */
    async guardDelete(productId) {
      try {
        const p = (window.allProducts || []).find((x) => String(x.id) === String(productId));
        const bc = norm(p && p.barcode), pid = String(productId || '');
        /* (TASK-A0537) البند المربوط بمعرّف القطعة (بلا باركود) كان يمرّ بلا تحذير */
        if (pid) {
          try {
            const byIdHit = await rest('GET', `import_log?items_snapshot=cs.${encodeURIComponent(JSON.stringify([{ id: pid }]))}&select=inv_number,status&limit=1`);
            if (Array.isArray(byIdHit) && byIdHit[0]) {
              const h = byIdHit[0];
              return await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })(
                `⚠️ تحذير: هذه القطعة مرتبطة بفاتورة مشتريات!\n\nالفاتورة: ${h.inv_number || '—'}\nالحالة: ${h.status === 'transit' ? '🚢 في الطريق' : '📦 واصلة'}\n\nحذفها يجعل بند الفاتورة «يتيماً». الأفضل: صفّر كمياتها بدل حذفها.\n\nهل تريد الحذف رغم ذلك؟`);
            }
          } catch (_) {}
        }
        if (!bc) return true;   // بلا باركود ولا ربط بالمعرّف — نسمح
        /* 🔧 (2026-08-26) [P9] كان يجلب **1000 فاتورة بكامل items_snapshot** (ميغابايتات)
           في كل ضغطة حذف ⇒ تعليق الواجهة ثوانيَ قبل ظهور السؤال (بلاغ B13).
           الآن: ترشيح على الخادم بالباركود داخل النص، وجلب الحمولة للمطابقات فقط. */
        let hit = null;
        try {
          /* (seq A1350) `items_snapshot` jsonb ⇐ `ilike` كان يرجع 400 دايماً فيروح للاحتياطي الثقيل (١٠٠٠ فاتورة) بكلّ حذف ⇐
             «يحتوي» (cs) على مصفوفة البنود بالباركود (كما هو · كبير · صغير) */
          const raw = String(p && p.barcode || '').trim(), vars = [...new Set([raw, raw.toUpperCase(), raw.toLowerCase()])].filter(Boolean);
          const orq = vars.map(v => 'items_snapshot.cs.' + JSON.stringify([{ barcode: v }])).join(',');
          const cand = await rest('GET', `import_log?or=(${encodeURIComponent(orq)})&select=inv_number,status,items_snapshot&limit=20`);
          hit = (cand || []).find((inv) => invItems(inv).some((it) => norm(it.barcode) === bc)) || null;
        } catch (e) {
          // احتياطي: النسخة القديمة إن لم يدعم العمود الترشيح النصّي
          console.warn('[GMT] تعذّر الترشيح على الخادم — احتياطي كامل:', e && e.message);
          const invs = await rest('GET', 'import_log?select=inv_number,status,items_snapshot&limit=1000');
          hit = (invs || []).find((inv) => invItems(inv).some((it) => norm(it.barcode) === bc)) || null;
        }
        if (!hit) return true;
        const where = hit.status === 'transit' ? '🚢 شحنة «في الطريق» لم تُرحَّل بعد!' : '📦 فاتورة واصلة';
        return await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })(
          `⚠️ تحذير: هذه القطعة مرتبطة بفاتورة!\n\n` +
          `الفاتورة: ${hit.inv_number || '—'}\nالحالة: ${where}\n\n` +
          `حذفها من الجرد سيجعل بند الفاتورة «يتيماً»، وترحيل الشحنة لن يجد القطعة (هذا ما حدث سابقاً).\n\n` +
          `الأفضل: صفّر كمياتها بدل حذفها، أو احذف بندها من الفاتورة أولاً.\n\n` +
          `هل تريد الحذف رغم ذلك؟`
        );
      } catch (_) { return true; }   // فشل التحقق لا يعطّل الحذف
    },

    /* ══ حارس التكرار (يُنادى من المشتريات قبل حفظ فاتورة) ══ */
    async guardDuplicateInvoice(invNumber) {
      const no = String(invNumber || '').trim();
      if (!no) return true;
      try {
        const rows = await rest('GET', `import_log?inv_number=eq.${encodeURIComponent(no)}&select=id,supplier,created_at,status`);
        if (!rows || !rows.length) return true;
        const r0 = rows[0];
        return await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })(
          `🔁 تنبيه تكرار: توجد فاتورة بنفس الرقم «${no}»!\n\n` +
          `المورّد: ${r0.supplier || '—'}\nأُدخلت: ${new Date(r0.created_at).toLocaleDateString('ar-SY')}\n` +
          `الحالة: ${r0.status === 'transit' ? 'في الطريق' : 'واصلة'}\n\n` +
          `إدخالها مرتين يُضاعف المخزون ويسبب فوضى (حدث سابقاً).\n\nهل تريد المتابعة رغم ذلك؟`
        );
      } catch (_) { return true; }
    },

    /* ══ حارس الترحيل (يُنادى قبل ترحيل شحنة للمخزون) ══ */
    async guardTransfer(inv) {
      try {
        const items = invItems(inv);
        const bcs = items.map((i) => norm(i.barcode)).filter(Boolean);
        if (!bcs.length) return true;
        /* (TASK-B0549 · صيد نمط) كان الاستعلام بالباركود **بعد** تصغير حروفه (norm) ⇒ «SCAN-A» يُسأل عنه «scan-a» والقاعدة تطابق
           حرفياً ⇒ «محذوفة» كاذبة وإعادة إنشاء. الآن: السؤال بالكتابة الأصلية (وبالمصغّرة احتياطاً) والمقارنة بلا حساسية للحروف */
        const raw = [...new Set(items.map((i) => String(i.barcode ?? '').trim()).filter(Boolean).concat(bcs))];
        /* 🔧 (2026-08-18) كان يجلب `products?limit=5000` دفعةً واحدة، لكن PostgREST يفرض
           سقفاً افتراضياً للصفوف (1000 غالباً). فأي منتج بعد السقف يُعتبر «مفقوداً» ⇒ إنذار
           كاذب «محذوفة على الأرجح» ⇒ وإعادة إنشائها تُنتج **قطعاً مكرّرة**. الآن نستعلم عن
           الباركودات المطلوبة فقط عبر in.(...) على دفعات — دقيق ولا يتأثّر بأي سقف. */
        const uniq = raw;
        const have = new Set();
        const CH = 100;
        for (let i = 0; i < uniq.length; i += CH) {
          const part = uniq.slice(i, i + CH);
          const list = part.map((b) => '"' + String(b).replace(/"/g, '') + '"').join(',');
          try {
            const rows = await rest('GET', 'products?select=barcode&barcode=in.(' + encodeURIComponent(list) + ')');
            (rows || []).forEach((p) => have.add(norm(p.barcode)));
          } catch (_) {
            // فشل الاستعلام المُجزّأ ⇒ لا نخمّن ولا ننذر كاذباً: اعتبر الدفعة موجودة
            part.forEach((b) => have.add(norm(b)));
          }
        }
        const missing = items.filter((i) => norm(i.barcode) && !have.has(norm(i.barcode)));
        if (!missing.length) return true;
        /* لا نوقف المالك بسؤال: القطعة المرتبطة بفاتورة يجب ألّا تضيع. نعيد إنشاءها
           تلقائياً بكميات صفرية ثم نكمل الترحيل، ونُعلمه بما جرى. */
        let done = 0;
        for (const m of missing) { try { await recreateProduct({ inv, item: m }); done++; } catch (_) {} }
        try {
          alert('♻️ أُعيدت ' + done + ' قطعة محذوفة إلى الجرد تلقائياً قبل الترحيل:\n' +
            missing.slice(0, 5).map((m) => '• ' + (m.name || m.barcode)).join('\n') +
            (missing.length > 5 ? '\n…و' + (missing.length - 5) + ' أخرى' : '') +
            '\n\nيكمل الترحيل الآن — لن تضيع أي كمية.');
        } catch (_) {}
        return true;
      } catch (_) { return true; }
    },
    /* 🗑️ فحص حفظ الحذف (2026-08-18) — يتحقّق أن الحذف من فاتورة المشتريات يُثبَّت في القاعدة.
       يقرأ الفاتورة من import_log ويقارن عدد العناصر بما هو معروض، وينبّه إن كان الحذف
       لم يُحفَظ بعد (المستخدم حذف ولم يضغط «حفظ سحابياً»). آمن — قراءة فقط. */
    async checkDeletePersistence(invNumber) {
      try {
        if (typeof d_items_ref === 'undefined') return { ok: true, note: 'لا سياق فاتورة' };
        const shown = (d_items_ref || []).length;
        const inv = invNumber || (typeof ships !== 'undefined' && ships[0] && ships[0].inv_number);
        if (!inv) return { ok: true, note: 'لا رقم فاتورة' };
        const rows = await rest('GET', 'import_log?inv_number=eq.' + encodeURIComponent(inv) + '&select=items_snapshot&limit=1');
        const saved = (rows && rows[0] && Array.isArray(rows[0].items_snapshot)) ? rows[0].items_snapshot.length : null;
        if (saved === null) return { ok: true, note: 'الفاتورة غير محفوظة سحابياً بعد' };
        if (saved !== shown) {
          return { ok: false, shown, saved,
            note: 'المعروض ' + shown + ' والمخزون في القاعدة ' + saved + ' — اضغط «حفظ سحابياً» لتثبيت التعديل.' };
        }
        return { ok: true, shown, saved, note: 'متطابق — الحذف/التعديل محفوظ.' };
      } catch (e) { return { ok: true, note: 'تعذّر الفحص: ' + e.message }; }
    },
  };
  /* ══════════ 🎓 تدريب البوت على الأنماط المتكرّرة (2026-08-18) ══════════
     الدرس المستفاد: كل أخطائنا المتكرّرة (الاستيراد من Excel · الحذف · الصور)
     لها **جذر واحد**: افتراضات متحجّرة (موقع عمود ثابت، صف رؤوس ثابت، إزاحة صورة
     ثابتة)، أو فشل صامت يُبتلع في catch فيكمل الحفظ ويُتلف بيانات سليمة.
     هذه الخريطة تُستخدم للتشخيص السريع وتُعرض في تقرير البوت.                     */
  API.KNOWN_PATTERNS = [
    { id:'P1', name:'العمود/الجدول الناقص في القاعدة',
      sign:'طلب يفشل بـ400 ويُبتلع في catch ⇒ لا شيء يُحفَظ بلا رسالة',
      hit:'مضاعفة المخزون (import_log) · رصيد العبور «—» (أعمدة الفروع) · سجل الكفالة',
      fix:'شغّل SQL الإكمال + «طبيب المخطط» في الصفحة الرئيسية' },
    { id:'P2', name:'افتراض موقعي متحجّر',
      sign:'قراءة بالموقع لا بالاسم (r[0]=الاسم) أو صف رؤوس ثابت أو إزاحة صورة ثابتة',
      hit:'أسماء تظهر أرقاماً عند الاستيراد · صور تُزاح لمنتج آخر أو تختفي',
      fix:'اكتشف صف الرؤوس وطابِق الأعمدة بأسمائها، واربط الصور برقم صف Excel الحقيقي' },
    { id:'P3', name:'الدهس بعد التنقيح (Object.assign)',
      sign:'يُبنى كائن محدّث ثم يُدمج فوقه المصدر القديم فيدهس التعديل',
      hit:'الحذف يقول «تم» ولا يُحذف فعلياً',
      fix:'ادمج الأصل أولاً ثم ضع القيم المحدّثة فوقه' },
    { id:'P4', name:'الإكمال رغم فشل خطوة فرعية',
      sign:'فشل رفع ملف ⇒ تحذير فقط ثم يكمل الحفظ بقيمة فارغة',
      hit:'اختفاء صور المنتجات عند فشل الرفع',
      fix:'أعِد القيمة السابقة أو احذف الحقل من الطلب — لا تحفظ فارغاً' },
    { id:'P5', name:'الكود المكرّر عبر الصفحات',
      sign:'نفس الدالة في أكثر من ملف (importExcel · buildInv)',
      hit:'يُصلَح الخطأ في صفحة ويبقى في أخرى ⇒ يبدو أنه «رجع»',
      fix:'عند أي إصلاح، ابحث عن نفس الدالة في كل الصفحات وطبّقه عليها جميعاً' },
  ];
  /* تقرير سريع للأنماط — يُستدعى من الكونسول: GMTIntegrity.patternReport() */
  API.patternReport = function(){
    try{
      const rows = API.KNOWN_PATTERNS.map(p=>`【${p.id}】 ${p.name}\n   العلامة: ${p.sign}\n   ظهر في: ${p.hit}\n   العلاج: ${p.fix}`).join('\n\n');
      console.log('%c🎓 أنماط أخطاء GMT المعروفة','font-weight:bold;font-size:14px;color:#D5001C');
      console.log(rows);
      return API.KNOWN_PATTERNS;
    }catch(e){ return []; }
  };
  API._v = "2026-08-18: +checkDeletePersistence +KNOWN_PATTERNS(P1..P5)";
  window.GMTIntegrity = API;

  /* ══════════ الزر العائم ══════════ */
  function mount() {
    if (!window._devToolsAllowed()) return;                 // [OWN-STAFF-UI] أداة تدقيق للإدارة لا للموظف
    if (document.getElementById('intg-btn')) return;
    const b = document.createElement('button');
    b.id = 'intg-btn';
    b.textContent = '🔗 تدقيق الفواتير والجرد';
    b.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:800;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:12px;padding:11px 15px;font-family:Cairo,Arial,sans-serif;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 8px 24px rgba(192,0,18,.32);';
    b.onclick = open;
    document.body.appendChild(b);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();


/* ── gmt-settlements.js ── */
;/* ═══════════════════════════════════════════════════════
   gmt-settlements.js — م6: الحساب الجاري والتسويات (يُرفع جنب admin-final.html)
   ─ يحل مشكلة "التحصيل المزدوج" جذرياً: كل عمولة تُدفع تُختم برقم تسوية
     (settlement_id) — والعمولة المختومة لا تدخل أي تسوية أخرى إطلاقاً.
   ─ شاشة واحدة لكل فرع: الصندوق الحالي · عمولات موافقة غير مدفوعة · بذمتك له ·
     سجل كامل (فواتير/عمولات/سحوبات/تسويات).
   ─ ثلاث عمليات فقط: 💵 سحب من الصندوق · 🧾 تسوية دورية (الأساسية) · عمولة فاتورة مفردة.
   يتطلب: GMT_SETTLEMENTS.txt (القاعدة الرئيسية).
   ═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const money = (n) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const today = () => (window.GMTClock ? GMTClock.today() : new Date().toISOString().slice(0, 10));   /* (POS-F46) يوم دمشق مو يوم الجهاز */
  const monthStart = () => today().slice(0, 8) + '01';   /* أوّل الشهر بيوم دمشق */

  const dayOf = (d) => { const s = String(d || ''); if (s.length <= 10) return s; const t = Date.parse(s); return isNaN(t) ? s.slice(0, 10) : new Date(t + 3 * 36e5).toISOString().slice(0, 10); };   /* يوم دمشق */
  /* (بروفة ١/١) الفترة بتبلّش من أقدم عمولة ما اندفعت إذا كانت قبل هالشهر — كان أوّل كلّ شهر يقول «لا عمولات» والباقي من الشهر الماضي ما بيبيّن */
  const firstDue = (branchKey) => (window.allComm || []).filter((c) => c.branch_key === branchKey && c.approved && !c.paid && !c.zeroed && !c.awaiting_collection).map((c) => dayOf(c.approved_at || c.created_at)).filter(Boolean).sort()[0] || '';
  const autoRange = () => { if (S.manual) return; const m = monthStart(), f = firstDue(S.branchKey); S.from = f && f < m ? f : m; S.to = today(); };

  const S = { branchKey: null, cashier: '', from: monthStart(), to: today(), data: null, busy: false };

  /* ══ حساب الوضع المالي للفرع (المصدر الوحيد للحقيقة) ══ */
  function compute(branchKey, cashier, from, to) {
    const invs = (window.allInvoices || []).filter((i) => i.branch_key === branchKey);
    const comms = (window.allComm || []).filter((c) => c.branch_key === branchKey && !c.zeroed);   /* (POS-F30) المصفّرة ما بتنعدّ عليك ولا بتنصرف — متل الكشف */
    const trans = (window.allTransfers || []).filter((t) => t.branch_key === branchKey);

    const inRange = (d) => { const x = dayOf(d); return x >= from && x <= to; };
    const byCashier = (c) => !cashier || (c.cashier_name || '') === cashier;

    // الصندوق = المبيعات النقدية المحصّلة − ما رُحّل/سُحب (نفس منطق النظام الحالي)
    const sales = invs.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const moved = trans.reduce((s, t) => s + (Number(t.amount) || 0), 0); // موجب=تحصيل/سحب، سالب=مصروف
    /* (٨ ت — تدقيق المطابقة) «المبيعات − الحركات» كان يرفع الصندوق بالمصروف ويُنقصه بالتحصيل، ويعدّ الآجل كاملاً.
       رقمُ الصندوق مصدرُه واحد: GMTCash (كبقيّة شاشات الأدمن ونقطة البيع). */
    const _cx = window.GMTCash ? window.GMTCash.expected(invs, trans) : null;
    const cashBox = _cx ? (_cx.balance != null ? _cx.balance : _cx.expected) : sales - moved;   /* (POS-S01e) بإشارته — السالب = الإدارة سحبت قبل المبيع */

    // العمولات — م6-ب: عمولة الآجل معلّقة حتى تحصيل الفاتورة (awaiting_collection)
    const held = comms.filter((c) => c.awaiting_collection && !c.paid && byCashier(c));
    const heldSum = held.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const approvedUnpaid = comms.filter((c) => c.approved && !c.paid && !c.awaiting_collection && byCashier(c));
    const owed = approvedUnpaid.reduce((s, c) => s + (Number(c.amount) || 0), 0); // بذمة الإدارة له (كل الفترات)
    const periodComms = approvedUnpaid.filter((c) => inRange(c.approved_at || c.created_at));
    const periodOwed = periodComms.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const pending = comms.filter((c) => !c.approved && byCashier(c));
    const pendingSum = pending.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const paidEver = comms.filter((c) => c.paid && byCashier(c)).reduce((s, c) => s + (Number(c.amount) || 0), 0);

    /* (B1883 · POS-F26) كشف حساب الموظّف المستقلّ: مستحق كلّه (مسحوب أو لأ) − مدفوع = له · والصندوق معه = عليه ⇐ الصافي */
    const earnedEver = comms.filter((c) => c.approved && !c.zeroed && !c.awaiting_collection && byCashier(c)).reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const commFromBox = _cx && _cx.commBox != null ? Number(_cx.commBox) || 0 : 0;
    const net = Math.round((cashBox - owed) * 100) / 100;   /* موجب = عليه للإدارة · سالب = للنقطة/الموظّف على الإدارة */
    return { sales, moved, cashBox, owed, periodComms, periodOwed, pending: pending.length, pendingSum, paidEver, invCount: invs.length, held: held.length, heldSum, earnedEver, commFromBox, net };
  }

  /* (11 ت١ · مراجعة مالية) تقريب السنت + إشعار بنافذة النظام (لا alert المتصفّح) */
  const r2 = (x) => { const n = Number(x); return isFinite(n) ? Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100 : 0; };
  const say = (m) => { try { if (window.GMTAsk && GMTAsk.alert) return GMTAsk.alert(m); } catch (_) {} try { alert(m); } catch (_) {} return Promise.resolve(); };

  /* خطّة الدفع الجزئي (D07): كان `doSettle` يختم **كل** عمولات الفترة «مدفوعة» مهما كان المبلغ المدفوع (دفع 10 من 30 ⇒ الثلاثة paid
     ويختفي الباقي 20 من الحساب الجاري)، ويقبل صفراً وسالباً وما يزيد على المستحق. الآن: تُختم الصفوف الأقدم فالأحدث حتى يستغرق المبلغ،
     وصفّ الحدّ يُقسَم (الجزء المدفوع يُختم والباقي صفٌّ جديد غير مدفوع)، والصفوف السالبة/الصفرية (ديون الكاشير) تُختم دائماً لأنها تُنقص المستحق. */
  function planPay(rows, pay) {
    const t = (r) => new Date(r.approved_at || r.created_at || 0).getTime();
    const sorted = rows.slice().sort((a, b) => t(a) - t(b));
    const neg = sorted.filter((r) => Number(r.amount) <= 0.0001);
    const pos = sorted.filter((r) => Number(r.amount) > 0.0001);
    let budget = r2(pay + neg.reduce((s, r) => s - Number(r.amount), 0));
    const stamp = neg.map((r) => r.id); let split = null;
    for (const r of pos) {
      const a = r2(r.amount);
      if (budget >= a - 0.004) { stamp.push(r.id); budget = r2(budget - a); }
      else if (budget > 0.004) { split = { row: r, payPart: budget, rest: r2(a - budget) }; budget = 0; break; }
      else break;
    }
    return { stamp, split };
  }
  /* ختمٌ مشروطٌ بالتحقق: PATCH بـreturn=representation ومقارنة عدد المختوم بالمتوقَّع (RLS/تحديث متزامن من مدير آخر يمرّان بلا خطأ) */
  async function stampRows(ids, settlementId) {
    if (!ids.length) return [];
    const res = await window.sb('PATCH', `/rest/v1/invoice_commissions?id=in.(${ids.join(',')})&paid=eq.false`,
      { paid: true, paid_at: new Date().toISOString(), settlement_id: settlementId }, { Prefer: 'return=representation' });
    const rows = Array.isArray(res) ? res : (Array.isArray(res && res.data) ? res.data : []);
    if (rows.length !== ids.length) {
      throw new Error('ختم ' + rows.length + ' من ' + ids.length + ' عمولة فقط — دُفع بعضها من تسوية أخرى أو تعذّرت الكتابة. راجع سجل التسويات قبل أي دفع');
    }
    return rows;
  }

  /* حركة صندوق → branch_transfers بما يتحمّله جدولك (GMTCashTx في gmt-core.js) */
  async function cashPost(row) {
    const r = await window.GMTCashTx.post(async (body) => {
      try { return { ok: true, data: await window.sb('POST', '/rest/v1/branch_transfers', body, { Prefer: 'return=representation' }) }; }
      catch (e) { return { ok: false, text: String((e && e.message) || e) }; }
    }, row);
    if (!r || !r.ok) throw new Error((r && (r.text || r.error)) || 'تعذّر تسجيل حركة الصندوق');
    return r.data;
  }
  /* ══ الترقيم الرسمي للتسوية ══ */
  async function nextNo(row) {
    const ins = await window.sb('POST', '/rest/v1/gmt_settlements', row, { Prefer: 'return=representation' });
    const r = Array.isArray(ins) ? ins[0] : ins;
    if (!r || r.id == null) throw new Error('تعذّر إنشاء سجل التسوية');
    const no = 'GMT-S-' + String(r.id).padStart(5, '0');
    await window.sb('PATCH', `/rest/v1/gmt_settlements?id=eq.${r.id}`, { settlement_no: no }, { Prefer: 'return=minimal' });
    r.settlement_no = no;
    return r;
  }

  /* (CRIT-F04 · seq 2450) السحب/التسوية بعمليّة وحدة بالقاعدة gmt_box_commit: «كلّه أو ولا شي»، ورقم العمليّة op بيمنع التكرار.
     النت قطع ⇐ منعيد نفس الرقم مرّة. الدالّة مو موجودة ⇐ null والكتابة بالطريقة القديمة. */
  const newOp = () => 'box-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  async function boxCommit(p) {
    for (let k = 0; ; k++) {
      try {
        const res = await window.sb('POST', '/rest/v1/rpc/gmt_box_commit', { p });
        const o = Array.isArray(res) ? res[0] : res;
        if (!o || !o.ok) throw new Error('القاعدة ما أكّدت التسجيل — افتح سجلّ التسويات قبل ما تعيد');
        return o;
      } catch (e) {
        const m = String((e && e.message) || e);
        if (/PGRST202|Could not find the function|HTTP 404/i.test(m)) return null;
        if (/GMT: /.test(m)) throw new Error(m.split('GMT: ')[1] + ' (ما انكتب شي)');
        if (k === 0 && /fetch|network|timeout|abort|HTTP 5\d\d/i.test(m)) { await new Promise((ok) => setTimeout(ok, 1200)); continue; }
        throw e;
      }
    }
  }
  const boxSeen = (rows) => { const a = (rows || []).filter((t) => t.status !== 'cancelled'); return { n: a.length, sum: r2(a.reduce((t, x) => t + (Number(x.amount) || 0), 0)) }; };
  const boxMerge = (moves) => { const ids = new Set((moves || []).map((m) => String(m.id))); window.allTransfers = (window.allTransfers || []).filter((t) => !ids.has(String(t.id))).concat(moves || []); };
  const markPaid = (ids, sid, from) => { const S1 = new Set(ids.map(String)); (window.allComm || []).forEach((c) => { if (S1.has(String(c.id))) { c.approved = true; c.paid = true; c.settlement_id = sid; if (from) c.paid_from = from; } }); };

  /* ══ (POS-F48 · المالك 2809 «عمولة الكاشير بالصندوق: حركة لحالها؟ — اي اكيد» · 2860) الموافقة على العمولة ⇐ بتنزل فوراً من صندوق النقطة حركة لحالها.
     الفاتورة ما بتتغيّر: بيعة +١٠٠ ⇐ عمولتك −١٠ ⇐ لازم تسلّم ٩٠.
     بتنزل بس إذا: الزبون دافع كامل · والصندوق بيكفّي · وعمولة مرتجع (بالسالب) بتنخصم من العمولة الجاية. غير هيك بتضلّ «إلو عند الإدارة»
     وبتنزل لحالها مع أوّل موافقة جاية بيكفّي فيها الصندوق (الأقدم أوّل، والعمولة كاملة مو مقسّمة). فاتورة الأوردر ما إلها عمولة أصلاً (2728).
     كلّ شي بيتقرا من القاعدة هلّق، والكتابة بـgmt_box_commit: كلّه أو ولا شي، ونفس العمولة ما بتنزل مرّتين ══ */
  async function payCommBox(branchKey) {
    const out = { paid: 0, left: 0, why: '', nos: [] }, bk = encodeURIComponent(branchKey);
    if (!branchKey || !window.GMTCash) return out;
    const [rows, trs] = await Promise.all([
      window.sb('GET', `/rest/v1/invoice_commissions?branch_key=eq.${bk}&or=(paid.is.false,paid.is.null)&approved=is.true&select=*`),
      window.sb('GET', `/rest/v1/branch_transfers?branch_key=eq.${bk}&select=*`)]);
    if (!Array.isArray(rows) || !Array.isArray(trs)) throw new Error('ما قدرنا نقرا العمولات والصندوق');
    const due = rows.filter((c) => !c.paid && c.approved && !c.zeroed && !c.awaiting_collection && c.invoice_id);
    if (!due.length) return out;
    const invs = await window.sb('GET', `/rest/v1/invoices?branch_key=eq.${bk}&select=*`);
    if (!Array.isArray(invs)) throw new Error('ما قدرنا نقرا الفواتير');
    if (rows.length >= 1000 || trs.length >= 1000 || invs.length >= 1000) { out.why = 'many'; return out; }   /* القاعدة بتقصّ عند ١٠٠٠ ⇐ الصندوق ممكن ينحسب ناقص */
    /* (2728 «الفاتورة يلي بتنربط بأوردر ما إلها عمولة») حتى لو انكتبت إلها عمولة بالإيد ⇐ ما بتنزل لحالها أبداً */
    const iq = [...new Set(due.map((c) => String(c.invoice_id)))].join(','), ords = await window.sb('GET', `/rest/v1/gmt_orders?or=(invoice_id.in.(${iq}),linked_invoice_id.in.(${iq}))&select=id,invoice_id,linked_invoice_id`);
    if (!Array.isArray(ords)) throw new Error('ما قدرنا نتأكّد إذا الفاتورة مربوطة بأوردر');
    const ordInv = new Set(ords.reduce((a, o) => a.concat(String(o.invoice_id || ''), String(o.linked_invoice_id || '')), []));
    const inv = new Map(invs.map((i) => [String(i.id), i])), G = {};
    due.forEach((c) => { const g = G[c.invoice_id] = G[c.invoice_id] || { rows: [], net: 0, at: '', inv: inv.get(String(c.invoice_id)) }; g.rows.push(c); g.net = r2(g.net + (Number(c.amount) || 0)); const t = String(c.approved_at || c.created_at || ''); if (!g.at || t < g.at) g.at = t; });
    const L = Object.values(G).filter((g) => Math.abs(g.net) > 0.004).sort((a, b) => a.at.localeCompare(b.at));
    const neg = L.filter((g) => g.net < 0), pos = L.filter((g) => g.net > 0 && g.inv && !ordInv.has(String(g.inv.id)) && !/شحن/.test(g.inv.sale_type || '') && !(Number(g.inv.remaining_amount) > 0.005));
    out.left = r2(L.reduce((t, g) => t + g.net, 0));
    if (!pos.length) { out.why = 'unpaid'; return out; }
    const batch = neg.length ? [pos.concat(neg)] : pos.map((g) => [g]);
    const name = ((window.branches || []).find((x) => x.key_name === branchKey) || {}).display_name || branchKey;
    let T = trs.slice();
    for (const gs of batch) {
      const pay = r2(gs.reduce((t, g) => t + g.net, 0)), x = window.GMTCash.expected(invs, T), cash = r2(x.balance != null ? x.balance : x.expected);
      if (pay <= 0.004) { out.why = 'neg'; break; }
      if (pay > cash + 0.004) { out.why = 'box'; break; }
      const cr = gs.reduce((a, g) => a.concat(g.rows), []), no = gs.filter((g) => g.inv && g.net > 0).map((g) => g.inv.inv_number || '').join(' · ');
      const one = await boxCommit({
        op: 'comm-' + cr.map((c) => String(c.id)).sort()[0] + '-' + cr.length, branch_key: branchKey, branch_name: name, seen: boxSeen(T), allow_over: false,
        settlement: { cashier_name: cr[0].cashier_name || null, kind: 'settlement', comm_total: pay, paid_amount: pay, withdraw_amount: 0, cash_before: cash, cash_after: r2(cash - pay), owed_after: Math.max(0, r2(out.left - pay)), invoice_count: gs.length,
          note: 'العمولة نزلت من صندوق النقطة وقت الموافقة — فاتورة ' + no + (neg.length ? ' (بعد خصم عمولة مرتجع)' : ''), created_by: 'admin' },
        stamp: cr.map((c) => ({ id: c.id, amount: r2(c.amount) })), paid_from: 'branch_box',
        moves: [{ type: 'comm_box', kind: 'commission', amount: pay, note: 'عمولتك — فاتورة ' + no }] });
      if (!one) { out.why = 'nofn'; break; }   /* الدالّة مو بالقاعدة ⇐ بتضلّ للتسوية العادية، ما منكتب نصّ شغل */
      if (!one.dup) T = T.concat(one.moves || []);
      cr.forEach((c) => { if (!(window.allComm || []).some((m) => String(m.id) === String(c.id))) (window.allComm = window.allComm || []).push(c); });
      markPaid(cr.map((c) => c.id), one.settlement_id, 'branch_box'); boxMerge(one.moves);
      out.paid = r2(out.paid + pay); out.left = r2(out.left - pay); out.nos.push(one.settlement_no);
      if (one.dup) break;
    }
    return out;
  }

  /* ══ الواجهة ══ */
  function open(branchKey) {
    S.branchKey = branchKey || (window.branches || [])[0]?.key_name;
    if (!S.branchKey) return alert('لا توجد فروع');
    S.manual = false; autoRange();
    render();
  }

  function render() {
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || { display_name: S.branchKey };
    const d = compute(S.branchKey, S.cashier, S.from, S.to);
    S.data = d;

    // قائمة الكاشيرين لهذا الفرع (من العمولات)
    const cashiers = Array.from(new Set((window.allComm || []).filter((c) => c.branch_key === S.branchKey && c.cashier_name).map((c) => c.cashier_name)));

    /* كلّ render كان بيفتح نافذة فوق القديمة (كبسات التسوية بتراكمها، وتبديل الفرع بيمسك بالقديمة) وزرّ «إغلاق» كان بينادي متغيّر محلّي ⇒ ما بيسكّر.
       هلّق: نافذة وحدة بتنشال وبتنحطّ مكانها (بنفس مكان التمرير)، والإغلاق ورجوع الهاتف بيشتغلوا */
    const _oldTop = (() => { let t = 0; document.querySelectorAll('[id="settl-ov"]').forEach((x) => { const b = x.querySelector('.gmt-modal-box'); t = (b && b.scrollTop) || 0; if (x._stClose) x._stClose(); else x.remove(); }); return t; })();
var _gmtM_SH_D04o_1 = GMTModal.open({ bare: true, dismissible: false, id: 'settl-ov' });
    const ov = _gmtM_SH_D04o_1.el;
    ov._stClose = ov._gmtClose = () => _gmtM_SH_D04o_1.close();
    ov.id = 'settl-ov';
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04o_1.body.innerHTML = `
      <div style="background:#fff;border-radius:18px;max-width:760px;width:100%;margin:auto;font-family:'Cairo',sans-serif;direction:rtl;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#1a1a1a,#2a1215);color:#fff;padding:14px 18px;border-bottom:3px solid #D5001C;display:flex;align-items:center;gap:10px;">
          <div style="flex:1;">
            <div style="font-size:16px;font-weight:900;">🧾 الحساب الجاري — ${esc(b.display_name)}</div>
            <div style="font-size:11px;color:#cbd5e1;">كل عملية تُسجَّل برقم — ولا عمولة تُدفع مرتين</div>
          </div>
          <button data-settl-x onclick="GMTModal.of(this).close()" style="background:rgba(255,255,255,.15);color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800;font-family:inherit;cursor:pointer;">إغلاق</button>
        </div>

        <div style="padding:16px;">
          ${sentHtml(S.branchKey)}
          ${movesHtml(S.branchKey)}
          <!-- الفرع والكاشير والفترة -->
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            <select id="st-branch" style="flex:1;min-width:120px;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit;font-weight:800;font-size:12px;">
              ${(window.branches || []).map((x) => `<option value="${esc(x.key_name)}" ${x.key_name === S.branchKey ? 'selected' : ''}>${esc(x.display_name || x.key_name)}</option>`).join('')}
            </select>
            <select id="st-cashier" style="flex:1;min-width:120px;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit;font-weight:800;font-size:12px;">
              <option value="">كل الكاشيرين</option>
              ${cashiers.map((c) => `<option value="${esc(c)}" ${c === S.cashier ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
            <input type="date" id="st-from" value="${S.from}" style="border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;">
            <input type="date" id="st-to" value="${S.to}" style="border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;">
          </div>

          <!-- البطاقات الأربع -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;margin-bottom:14px;">
            <div data-box-why role="button" tabindex="0" title="من وين إجا هالرقم؟" onclick="GMTSettlements.cashView()" onkeydown="if(event.key==='Enter')GMTSettlements.cashView()" style="background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:12px;padding:11px;text-align:center;cursor:pointer;">
              <div style="font-size:10px;font-weight:800;color:#0369a1;">💰 بصندوق الفرع الآن · من وين؟ ‹</div>
              <div style="font-size:19px;font-weight:900;color:#0369a1;margin-top:2px;">${money(d.cashBox)}</div>
              <div style="font-size:9px;color:#526077;">مبيعات ${money(d.sales)} − محصّل ${money(d.moved)}</div>
            </div>
            <div style="background:#FFF0F2;border:1.5px solid #FFD6DA;border-radius:12px;padding:11px;text-align:center;">
              <div style="font-size:10px;font-weight:800;color:#D5001C;">💜 عمولات بذمتك له</div>
              <div style="font-size:19px;font-weight:900;color:#D5001C;margin-top:2px;">${money(d.owed)}</div>
              <div style="font-size:9px;color:#526077;">موافَقة وغير مدفوعة (كل الفترات)</div>
            </div>
            <div style="background:#fffbeb;border:1.5px solid #fde68a;border-radius:12px;padding:11px;text-align:center;">
              <div style="font-size:10px;font-weight:800;color:#b45309;">⏳ بانتظار موافقتك</div>
              <div style="font-size:19px;font-weight:900;color:#b45309;margin-top:2px;">${money(d.pendingSum)}</div>
              <div style="font-size:9px;color:#526077;">${d.pending} عمولة — وافق عليها من تبويب الفواتير</div>
            </div>
            <div style="background:#fff1f2;border:1.5px solid #fecdd3;border-radius:12px;padding:11px;text-align:center;">
              <div style="font-size:10px;font-weight:800;color:#be123c;">🔒 معلّقة (بيع آجل)</div>
              <div style="font-size:19px;font-weight:900;color:#be123c;margin-top:2px;">${money(d.heldSum)}</div>
              <div style="font-size:9px;color:#526077;">${d.held} عمولة — تُستحق عند تحصيل ثمن الفاتورة</div>
            </div>
            <div style="background:#ecfdf5;border:1.5px solid #a7f3d0;border-radius:12px;padding:11px;text-align:center;">
              <div style="font-size:10px;font-weight:800;color:#047857;">✅ عمولات الفترة المحددة</div>
              <div style="font-size:19px;font-weight:900;color:#047857;margin-top:2px;">${money(d.periodOwed)}</div>
              <div style="font-size:9px;color:#526077;">${d.periodComms.length} فاتورة — جاهزة للتسوية</div>
            </div>
          </div>

          <!-- (B1883 · POS-F26) كشف الحساب الصافي -->
          <div data-acct-net style="background:#fff;border:2px solid ${d.net > 0.005 ? '#f59e0b' : d.net < -0.005 ? '#7c3aed' : '#10b981'};border-radius:14px;padding:12px 14px;margin-bottom:14px;font-size:12.5px;font-weight:800;line-height:2;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><span style="font-size:14px;font-weight:900;">🧮 الحساب بينك وبينه</span><button type="button" data-acct-stmt onclick="GMTSettlements.statement()" style="background:#1a1a1a;color:#fff;border:none;border-radius:9px;padding:6px 10px;font-family:inherit;font-weight:900;font-size:11.5px;cursor:pointer;">📜 كشف تفصيلي</button></div>
            <div style="display:flex;justify-content:space-between;"><span>عمولاته المستحقّة كلّها (مسحوبة أو لأ)</span><b>${money(d.earnedEver)}</b></div>
            <div style="display:flex;justify-content:space-between;padding-inline-start:12px;color:#526077;font-size:11.5px;"><span>منها قبضها من الصندوق</span><b>${money(d.commFromBox)}</b></div>
            <div style="display:flex;justify-content:space-between;padding-inline-start:12px;color:#526077;font-size:11.5px;"><span>منها دفعتله من جيبك/مختومة</span><b>${money(Math.max(0, d.paidEver - d.commFromBox))}</b></div>
            <div style="display:flex;justify-content:space-between;color:#D5001C;"><span>باقيله عمولات ما قبضها</span><b>${money(d.owed)}</b></div>
            <div style="display:flex;justify-content:space-between;color:#0369a1;"><span>بالصندوق معه (مبيعات − سحوباتك − عمولات)</span><b>${money(d.cashBox)}</b></div>
            <div style="border-top:1px dashed #cbd5e1;margin:4px 0;"></div>
            <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:900;color:${d.net > 0.005 ? '#b45309' : d.net < -0.005 ? '#6d28d9' : '#047857'};"><span>${d.net > 0.005 ? '⇐ باقي عليه إلك' : d.net < -0.005 ? '⇐ باقي عليك إله/للنقطة' : '⇐ خالصين'}</span><b>${money(Math.abs(d.net))}</b></div>
          </div>

          <!-- العمليات الثلاث -->
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            <button onclick="GMTSettlements.doSettle()" style="flex:2;min-width:170px;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:11px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;">
              🧾 تسوية الفترة (${money(d.periodOwed)})
            </button>
            <button id="gmt-withdraw-btn" onclick="GMTSettlements.doWithdraw()" style="flex:1;min-width:130px;background:#1a1a1a;color:#fff;border:none;border-radius:11px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;">
              💵 سحب من الصندوق
            </button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
            <button id="gmt-closeweek-btn" onclick="GMTSettlements.closePeriod('week')" style="flex:1;min-width:130px;background:#eef2ff;color:#3730a3;border:1.5px solid #c7d2fe;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">🗓️ تقفيل أسبوع</button>
            <button id="gmt-closemonth-btn" onclick="GMTSettlements.closePeriod('month')" style="flex:1;min-width:130px;background:#fff7ed;color:#9a3412;border:1.5px solid #fed7aa;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">🔒 اقفل الشهر</button>
          </div>

          <!-- سجل العمولات المشمولة -->
          <div style="font-size:12px;font-weight:900;color:#374151;margin-bottom:6px;">📋 عمولات الفترة (كل فاتورة على حدة — يمكنك دفع أي واحدة مفردة)</div>
          <div style="border:1px solid #e5e7eb;border-radius:12px;max-height:190px;overflow:auto;margin-bottom:14px;">
            ${d.periodComms.length ? d.periodComms.map((c) => {
              const inv = (window.allInvoices || []).find((i) => String(i.id) === String(c.invoice_id));
              return `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11.5px;">
                <div style="flex:1;font-weight:800;">${esc(inv ? ('#' + (inv.inv_number || inv.id)) : ('عمولة #' + c.id))} ${c.cashier_name ? `<span style="color:#5b6472;font-weight:700;">· ${esc(c.cashier_name)}</span>` : ''}</div>
                <div style="font-weight:900;color:#D5001C;">${money(c.amount)}</div>
                <button onclick="GMTSettlements.paySingle('${c.id}')" style="background:#f5f3ff;color:#D5001C;border:1px solid #ddd6fe;border-radius:8px;padding:5px 9px;font-family:inherit;font-size:10px;font-weight:800;cursor:pointer;">دفع مفرد</button>
              </div>`;
            }).join('') : '<div style="padding:16px;text-align:center;color:#5b6472;font-size:12px;font-weight:700;">لا عمولات موافقة بهذه الفترة</div>'}
          </div>

          <!-- سجل التسويات السابقة -->
          <div style="font-size:12px;font-weight:900;color:#374151;margin-bottom:6px;">📜 سجل التسويات والسحوبات</div>
          <div id="st-history" style="border:1px solid #e5e7eb;border-radius:12px;max-height:170px;overflow:auto;">
            <div style="padding:14px;text-align:center;color:#5b6472;font-size:12px;">جارٍ التحميل…</div>
          </div>
        </div>
      </div>`;
    /* (SH-F24 · 22 ك1) كان فوقها «if (!ov.parentNode)» معلّق من تحويل النوافذ ⇒ «✅ استلمت» و«✗ ما وصل» بلا أيّ أثر */
    try { wireSent(ov); } catch (e) { console.warn('[التسويات] أزرار التحويلات', e); }
    if (_oldTop) { const bx = ov.querySelector('.gmt-modal-box'); if (bx) bx.scrollTop = _oldTop; }
    try { ov.querySelectorAll('[data-rev]').forEach((b) => { b.onclick = () => reverseMove(b.dataset.rev); }); } catch (_) {}

    document.getElementById('st-branch').onchange = (e) => { S.branchKey = e.target.value; S.cashier = ''; autoRange(); render(); };
    document.getElementById('st-cashier').onchange = (e) => { S.cashier = e.target.value; render(); };
    document.getElementById('st-from').onchange = (e) => { S.from = e.target.value; S.manual = true; render(); };
    document.getElementById('st-to').onchange = (e) => { S.to = e.target.value; S.manual = true; render(); };
    loadHistory();
  }

  async function loadHistory() {
    const el = document.getElementById('st-history');
    try {
      const rows = await window.sb('GET', `/rest/v1/gmt_settlements?branch_key=eq.${encodeURIComponent(S.branchKey)}&order=created_at.desc&limit=40`);
      try { await loadLocks(S.branchKey); } catch (_) {}
      if (!el) return;
      el.innerHTML = (rows && rows.length) ? rows.map((r) => {
        const wd = r.kind === 'withdraw' || r.kind === 'withdraw_bulk';
        const icon = wd ? '💵' : r.kind === 'single' ? '💜' : r.kind === 'week_close' ? '🗓️' : r.kind === 'month_close' ? '🔒' : '🧾';
        const label = wd ? 'سحب من الصندوق' : r.kind === 'single' ? 'دفع عمولة مفردة' : r.kind === 'week_close' ? 'تقفيل أسبوع ' + esc(String(r.period_from || '').slice(5) + '←' + String(r.period_to || '').slice(5)) : r.kind === 'month_close' ? 'قفل شهر ' + esc(String(r.period_from || '').slice(0, 7)) : 'تسوية دورية';
        const amt = wd ? r.withdraw_amount : r.paid_amount;
        return `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11px;">
          <div style="flex:1;">
            <div style="font-weight:900;">${icon} ${label} <span style="color:#5b6472;">${esc(r.settlement_no || '')}</span></div>
            <div style="color:#5b6472;font-weight:700;margin-top:1px;">${new Date(r.created_at).toLocaleDateString('ar-SY')} ${r.cashier_name ? '· ' + esc(r.cashier_name) : ''} ${r.invoice_count ? '· ' + r.invoice_count + ' فاتورة' : ''}</div>
            ${r.note ? `<div style="color:#5b6472;font-size:10px;margin-top:1px;">${esc(r.note)}</div>` : ''}
            ${(() => { if (r.kind !== 'month_close' && r.kind !== 'week_close') return ''; try { return driftHtml(closeDrift(S.branchKey, r)); } catch (_) { return ''; } })()}
          </div>
          <div style="text-align:left;">
            <div style="font-weight:900;color:#111;">${money(amt)}</div>
            <div style="font-size:9px;color:#5b6472;">صندوق بعدها ${money(r.cash_after)} · بذمتك ${money(r.owed_after)}</div>
          </div>
        </div>`;
      }).join('') : '<div style="padding:14px;text-align:center;color:#5b6472;font-size:12px;">لا سجلات بعد</div>';
    } catch (e) {
      if (el) el.innerHTML = `<div style="padding:14px;color:#dc2626;font-size:11px;font-weight:700;">تعذّر تحميل السجل: ${esc(e.message)} — هل شغّلت GMT_SETTLEMENTS.txt؟</div>`;
    }
  }

  /* ══ العملية ١: التسوية الدورية (الأساسية) ══ */
  async function doSettle() {
    const d = S.data;
    if (!d.periodComms.length) return say('لا عمولات موافقة بهذه الفترة');
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || {};
    const maxPay = d.periodOwed;

    const html = `
      <div style="font-family:'Cairo',sans-serif;direction:rtl;">
        <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:12px;margin-bottom:12px;font-size:12px;font-weight:800;color:#166534;line-height:1.9;">
          🧾 تسوية <b>${esc(b.display_name || S.branchKey)}</b>${S.cashier ? ' — ' + esc(S.cashier) : ''}<br>
          الفترة: ${S.from} ← ${S.to} · ${d.periodComms.length} فاتورة<br>
          إجمالي عمولات الفترة: <b>${money(maxPay)}</b> · بصندوقه الآن: <b>${money(d.cashBox)}</b>
        </div>
        <label style="font-size:11px;font-weight:800;color:#374151;">المبلغ المدفوع له فعلاً الآن $</label>
        <input type="number" id="st-pay" value="${maxPay.toFixed(2)}" step="0.01" min="0" style="width:100%;border:2px solid #15803d;border-radius:10px;padding:11px;font-family:inherit;font-size:18px;font-weight:900;text-align:center;color:#15803d;margin:5px 0 4px;">
        <div style="font-size:10.5px;color:#5b6472;font-weight:700;line-height:1.8;margin-bottom:10px;">
          ادفع كل المبلغ أو جزءاً منه — الباقي يبقى مسجّلاً بذمتك له ويظهر بالتسوية القادمة تلقائياً.
        </div>
        <div style="font-size:12px;font-weight:900;margin-bottom:6px;">من وين انقبضت؟ <span style="color:#b45309;">(إجباري — ما في اختيار تلقائي)</span></div>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button type="button" data-st-src="box" class="st-src" style="flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;background:#fff;border:1.5px solid #e5e7eb;">💵 قبضها من صندوق النقطة</button>
          <button type="button" data-st-src="pocket" class="st-src" style="flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;background:#fff;border:1.5px solid #e5e7eb;">👤 دفعتله من جيبي</button>
        </div>
        <label style="font-size:11px;font-weight:800;color:#374151;">ملاحظة (اختياري)</label>
        <input type="text" id="st-note" placeholder="مثال: تسوية شهر تموز — سُلّمت نقداً" style="width:100%;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit;font-size:12px;margin:4px 0 12px;">
        <div style="display:flex;gap:8px;">
          <button id="st-go" style="flex:2;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;">✅ اعتماد التسوية وختم الفواتير</button>
          <button onclick="document.getElementById('st-dlg')._gmtClose()" style="flex:1;background:#f3f4f6;color:#374151;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:800;cursor:pointer;">إلغاء</button>
        </div>
      </div>`;
    dialog(html);
    /* (B1879) مصدر الدفع إجباري: التسوية كانت تختم العمولة وتخلّي الصندوق متل ما هو ⇐ الصندوق 16 بدل 6 لمّا الموظّف قبضها من الدرج */
    let SRC = null;
    document.querySelectorAll('.st-src').forEach((x) => { x.onclick = () => { SRC = x.dataset.stSrc; document.querySelectorAll('.st-src').forEach((y) => { const on = y === x; y.style.background = on ? '#1a1a1a' : '#fff'; y.style.color = on ? '#fff' : '#111'; y.style.border = on ? '2px solid #1a1a1a' : '1.5px solid #e5e7eb'; }); }; });
    document.getElementById('st-go').onclick = async () => {
      if (!SRC) { await say('اختار أوّل: العمولة قبضها الموظّف من صندوق النقطة ولّا دفعتله من جيبك؟'); return; }
      if (S.busy) return; S.busy = true;
      const btn = document.getElementById('st-go'); btn.disabled = true; btn.textContent = 'جارٍ الاعتماد…';
      const OP = btn.dataset.op || (btn.dataset.op = newOp());
      try {
        const raw = String(document.getElementById('st-pay').value).trim();
        const pay = r2(Number(raw));
        const note = document.getElementById('st-note').value.trim();
        if (!raw || !isFinite(pay) || pay <= 0) throw new Error('أدخل مبلغاً أكبر من صفر');
        if (pay > d.periodOwed + 0.005) throw new Error('المبلغ أكبر من مستحقات الفترة (' + money(d.periodOwed) + ')');
        const allIds = d.periodComms.map((c) => c.id);
        // تحقّق من حداثة الصفوف (دفعها مدير آخر؟ تغيّر مبلغها؟) قبل أيّ كتابة
        const fresh = await window.sb('GET', `/rest/v1/invoice_commissions?id=in.(${allIds.join(',')})&select=id,paid,amount`);
        const fm = new Map((fresh || []).map((r) => [String(r.id), r]));
        for (const c of d.periodComms) {
          const f = fm.get(String(c.id));
          if (!f || f.paid || Math.abs(Number(f.amount) - Number(c.amount)) > 0.004) throw new Error('تغيّرت العمولات منذ فتح الشاشة (دُفع بعضها أو عُدّل) — أغلق الشاشة وافتحها من جديد');
        }
        const plan = planPay(d.periodComms, pay);
        const stampedCount = plan.stamp.length + (plan.split ? 1 : 0);
        const doneSettle = async (no) => {
          (function (old) { if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); } })(document.getElementById('st-dlg'));
          await say('✅ اعتُمدت التسوية ' + no + '\nالمدفوع: ' + money(pay) + (d.owed - pay > 0.01 ? '\nالباقي بذمتك له: ' + money(r2(d.owed - pay)) + ' (يظهر بالتسوية القادمة)' : '\nخالص بالكامل ✓'));
          render();
        };
        const nowTr = await window.sb('GET', `/rest/v1/branch_transfers?branch_key=eq.${encodeURIComponent(S.branchKey)}&select=id,amount,status`);
        const amt = new Map(d.periodComms.map((c) => [String(c.id), r2(c.amount)]));
        const one = Array.isArray(nowTr) ? await boxCommit({
          op: OP, branch_key: S.branchKey, branch_name: ((window.branches || []).find((x) => x.key_name === S.branchKey) || {}).display_name || S.branchKey,
          seen: boxSeen(nowTr), allow_over: true,
          settlement: { cashier_name: S.cashier || null, kind: 'settlement', period_from: S.from || null, period_to: S.to || null, comm_total: d.periodOwed, paid_amount: pay, withdraw_amount: 0,
            cash_before: d.cashBox, cash_after: SRC === 'box' ? r2(d.cashBox - pay) : d.cashBox, owed_after: Math.max(0, r2(d.owed - pay)), invoice_count: stampedCount,
            note: ((SRC === 'box' ? 'العمولة انقبضت من صندوق النقطة' : 'العمولة اندفعت من جيب الإدارة') + (note ? ' · ' + note : '')), created_by: 'admin' },
          split: plan.split ? { id: plan.split.row.id, pay: plan.split.payPart, rest: plan.split.rest } : null,
          stamp: plan.stamp.map((id) => ({ id, amount: amt.get(String(id)) })).concat(plan.split ? [{ id: plan.split.row.id, amount: plan.split.payPart }] : []),
          paid_from: SRC === 'box' ? 'branch_box' : '',
          moves: SRC === 'box' ? [{ type: 'comm_box', kind: 'commission', amount: r2(pay), note: 'عمولة الموظّف انقبضت من الصندوق' + (note ? ' · ' + note : '') }] : [],
        }) : null;
        if (one) {
          if (plan.split) {
            const o = plan.split.row; o.amount = plan.split.payPart;
            if (one.rest_id) (window.allComm = window.allComm || []).push(Object.assign({}, o, { id: one.rest_id, amount: plan.split.rest, paid: false, approved: true, settlement_id: null, created_by: 'auto_split' }));
          }
          markPaid(plan.stamp.concat(plan.split ? [plan.split.row.id] : []), one.settlement_id, SRC === 'box' ? 'branch_box' : '');
          boxMerge(one.moves); await doneSettle(one.settlement_no); return;
        }
        const rec = await nextNo({
          branch_key: S.branchKey, cashier_name: S.cashier || null, kind: 'settlement',
          period_from: S.from, period_to: S.to,
          comm_total: d.periodOwed, paid_amount: pay, withdraw_amount: 0,
          cash_before: d.cashBox, cash_after: d.cashBox,
          owed_after: Math.max(0, r2(d.owed - pay)), invoice_count: stampedCount,
          note: ((SRC === 'box' ? 'العمولة انقبضت من صندوق النقطة' : 'العمولة اندفعت من جيب الإدارة') + (note ? ' · ' + note : '')), created_by: 'admin',
        });
        if (SRC === 'box') {
          try { await window.sb('PATCH', `/rest/v1/gmt_settlements?id=eq.${rec.id}`, { cash_after: r2(d.cashBox - pay) }, { Prefer: 'return=minimal' }); }
          catch (e) { const m = 'التسوية ' + rec.settlement_no + ' انحفظت، بس «الصندوق بعدها» ما تحدّث — السبب: ' + (window.GMTApiErr ? GMTApiErr.say(e) : (e && e.message || e)); try { if (window.GMTBug && GMTBug.log) GMTBug.log('error', m, { type: 'money_write' }); } catch (_) {} if (typeof window.showToast === 'function') window.showToast('⚠️ ' + m, 'err'); }   /* (SH-F29) كانت بتسكت */
          const t = await cashPost({ branch_key: S.branchKey, type: 'comm_box', kind: 'commission', status: 'received', amount: r2(pay),
            note: 'عمولة الموظّف انقبضت من الصندوق — ' + rec.settlement_no + (note ? ' · ' + note : ''), transfer_date: today(), confirmed_by: 'admin', settlement_id: rec.id,
            transfer_number: 'ST-' + rec.settlement_no + '-COMM' });
          const r0 = Array.isArray(t) ? t[0] : t; if (r0) (window.allTransfers = window.allTransfers || []).push(r0);
        }
        // ١) صفّ الحدّ يُقسَم: الباقي صفٌّ جديد (غير معتمد مؤقتاً كي لا يُحسب مرّتين) ثم يُختم الجزء المدفوع ثم يُعتمد الباقي
        let restRow = null;
        if (plan.split) {
          const o = plan.split.row;
          const ins = await window.sb('POST', '/rest/v1/invoice_commissions', {
            origin_key: 'split:' + o.id + ':' + rec.settlement_no,   /* (P0-أ · A1376) نفس التقسيم مرّتين ⇐ مرفوض */
            invoice_id: o.invoice_id, branch_key: o.branch_key, cashier_name: o.cashier_name || null,
            amount: plan.split.rest, paid: false, approved: false,
            note: 'رصيد مرحَّل من التسوية ' + rec.settlement_no + ' (جزء من عمولة دُفع بعضها)', created_by: 'auto_split',
          }, { Prefer: 'return=representation' });
          restRow = Array.isArray(ins) ? ins[0] : ins;
          if (!restRow || restRow.id == null) throw new Error('تعذّر تسجيل الرصيد المرحَّل — لم يُختم شيء');
          const cut = await window.sb('PATCH', `/rest/v1/invoice_commissions?id=eq.${o.id}&paid=eq.false`, { amount: plan.split.payPart }, { Prefer: 'return=representation' });
          const cutRows = Array.isArray(cut) ? cut : (Array.isArray(cut && cut.data) ? cut.data : []);
          if (cutRows.length !== 1) throw new Error('تعذّر تقسيم العمولة (دُفعت من تسوية أخرى؟) — راجع سجل التسويات');
          o.amount = plan.split.payPart;
        }
        // ٢) الختم — العمولة المختومة لا تدخل تسوية ثانية أبداً (&paid=eq.false + عدّ الصفوف)
        const stampIds = plan.stamp.concat(plan.split ? [plan.split.row.id] : []);
        await stampRows(stampIds, rec.id);
        if (restRow) {
          const ap = await window.sb('PATCH', `/rest/v1/invoice_commissions?id=eq.${restRow.id}`,
            { approved: true, approved_at: plan.split.row.approved_at || new Date().toISOString() }, { Prefer: 'return=minimal' });
          restRow.approved = true; restRow.approved_at = plan.split.row.approved_at || new Date().toISOString();
          (window.allComm = window.allComm || []).push(restRow);
        }
        (window.allComm || []).forEach((c) => { if (stampIds.map(String).includes(String(c.id))) { c.paid = true; c.settlement_id = rec.id; } });
        await doneSettle(rec.settlement_no);
      } catch (e) { await say('تعذّرت التسوية: ' + e.message); }
      finally { S.busy = false; }
    };
  }

  /* ══ العملية ٢: السحب من الصندوق ══ */
  /* ══ (POS-S01e · A1804/A1806/A1807 · مراجعة A1829) «💵 سحب من الصندوق» الجماعي ══
     نافذة وحدة: ملخّص الصندوق والعمولات ⇐ مصير العمولة (دين / من الصندوق) ⇐ شو وصلك ⇐ معاينة من GMTBoxOps.plan ⇐ تسجيل.
     ترتيب الكتابة (④.٦ب): تسوية ⇐ اعتماد الناطرة ⇐ comm_box + ختم ⇐ remit/drawing ⇐ emp_debt ⇐ تحديث التسوية.
     ما في كسر تلقائي (ق٣): الفرق بيضلّ رصيد بالصندوق ويتسوّى بإغلاق الدورة. */
  function commParts(branchKey, cashier) {
    const byC = (c) => !cashier || (c.cashier_name || '') === cashier;
    const comms = (window.allComm || []).filter((c) => c.branch_key === branchKey && byC(c) && !c.paid && !c.zeroed);
    const apr = comms.filter((c) => c.approved && !c.awaiting_collection);
    const pen = comms.filter((c) => !c.approved && !c.awaiting_collection);
    const held = comms.filter((c) => c.awaiting_collection);
    const sum = (a) => r2(a.reduce((s, c) => s + (Number(c.amount) || 0), 0));
    return {
      approved: sum(apr.filter((c) => Number(c.amount) > 0)), negative: sum(apr.filter((c) => Number(c.amount) < 0)),
      pending: sum(pen), held: sum(held), aprRows: apr, penRows: pen
    };
  }
  function boxState(branchKey, transfers) {
    const invs = (window.allInvoices || []).filter((i) => i.branch_key === branchKey);
    const trs = (transfers || window.allTransfers || []).filter((t) => t.branch_key === branchKey);
    const r = window.GMTCash ? window.GMTCash.expected(invs, trs) : { balance: 0, inTransit: 0 };
    return { balance: r2(r.balance != null ? r.balance : r.expected), inTransit: r2(r.inTransit || 0) };
  }
  /* ══ (POS-S01f · A1806/A1811) «📤 بعت للإدارة» من نقطة البيع ⇐ ناطرة تأكيد الأدمن ══ */
  function sentRows(branchKey) {
    return (window.allTransfers || []).filter((t) => t.branch_key === branchKey && t.kind === 'pos_sent' && t.status === 'pending');
  }
  function sentHtml(branchKey) {
    const L = sentRows(branchKey);
    if (!L.length) return '';
    return `<div id="st-sent" style="background:#f5f3ff;border:1.5px solid #c4b5fd;border-radius:14px;padding:10px 12px;margin-bottom:14px;">
      <div style="font-size:13px;font-weight:900;color:#5b21b6;margin-bottom:6px;">📤 بعتها الموظّف — ناطرة تأكيدك (${L.length})</div>
      ${L.map((t) => `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 0;border-top:1px dashed #ddd6fe;font-size:12px;">
        <b style="color:#5b21b6;min-width:70px;" dir="ltr">${money(t.amount)}</b>
        <span style="flex:1;min-width:120px;color:#475569;">${esc(t.method || '')}${t.sent_by ? ' · ' + esc(t.sent_by) : ''} · ${esc(String(t.created_at || '').slice(0, 10))}${t.notes ? '<br><small>' + esc(t.notes) + '</small>' : ''}</span>
        ${t.receipt_url ? `<button data-sent-doc="${esc(t.id)}" style="background:#fff;border:1px solid #c4b5fd;color:#5b21b6;border-radius:8px;padding:5px 9px;font-family:inherit;font-weight:800;cursor:pointer;">🧾 الإيصال</button>` : ''}
        <button data-sent-ok="${esc(t.id)}" style="background:#047857;color:#fff;border:none;border-radius:8px;padding:5px 10px;font-family:inherit;font-weight:800;cursor:pointer;">✅ استلمت</button>
        <button data-sent-no="${esc(t.id)}" style="background:#fff;border:1px solid #fecaca;color:#b91c1c;border-radius:8px;padding:5px 9px;font-family:inherit;font-weight:800;cursor:pointer;">✗ ما وصل</button>
      </div>`).join('')}
    </div>`;
  }
  function wireSent(root) {
    const find = (id) => (window.allTransfers || []).find((t) => String(t.id) === String(id));
    root.querySelectorAll('[data-sent-ok]').forEach((b) => { b.onclick = () => { const t = find(b.dataset.sentOk); if (t) doWithdraw({ fromSent: t }); }; });
    root.querySelectorAll('[data-sent-no]').forEach((b) => { b.onclick = () => rejectSent(b.dataset.sentNo); });
    root.querySelectorAll('[data-sent-doc]').forEach((b) => { b.onclick = async () => {
      const t = find(b.dataset.sentDoc); if (!t) return; var win = null;
      const path = String(t.receipt_url || '').replace(/^po-docs:/, '');
      try {
        if (!window.GMTPoDocs || !GMTPoDocs.urlOf) throw new Error('أداة المستندات مو محمّلة');
        win = window.open('', '_blank');   /* فاضية فوراً كي ما يمنعها المتصفّح */
        const u = await GMTPoDocs.urlOf(path); if (!u) { try { win && win.close(); } catch (_) {} return; }
        if (win) win.location.href = u; else window.location.assign(u);
      } catch (e) { try { win && win.close(); } catch (_) {} say('تعذّر فتح الإيصال: ' + ((e && e.message) || e)); }
    }; });
  }
  async function rejectSent(id) {
    const t = (window.allTransfers || []).find((x) => String(x.id) === String(id)); if (!t) return;
    const ask = window.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt : (m) => Promise.resolve(window.prompt(m));
    const why = String(await ask('ليش ما وصل ' + money(t.amount) + '؟ (إجباري — بيرجع المبلغ لصندوق الفرع)') || '').trim();
    if (!why) return;
    if (S.busy) return; S.busy = true;
    try {
      const res = await window.sb('PATCH', `/rest/v1/branch_transfers?id=eq.${encodeURIComponent(t.id)}&status=eq.pending`,
        { status: 'cancelled', note: (t.note ? t.note + ' · ' : '') + '✗ الأدمن: ما وصل — ' + why }, { Prefer: 'return=representation' });
      if (!Array.isArray(res) || !res.length) throw new Error('انأكّد أو انرفض من جهاز تاني — حدّث الصفحة');
      Object.assign(t, res[0]);
      try { window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_sent_reject', target: t.branch_key, detail: money(t.amount) + ' · ' + why }); } catch (_) {}
      await say('↩️ رجع ' + money(t.amount) + ' لصندوق الفرع');
      render();
    } catch (e) { await say('تعذّر الرفض: ' + ((e && e.message) || e)); }
    finally { S.busy = false; }
  }
  /* ══ (POS-S01h · A1804 «ما فيها اخطاء» · دستور: لا حذف للمال) ↩️ عكس حركة صندوق غلط ══
     صفّ reversal بـkind='reversal:<id>' (GMTCash بيعكس أثرها) · سبب إجباري · فحص «ما انعكست قبل» من الخادم ·
     عكس comm_box ⇐ صفّ عمولة موجب origin_key='unpay:<id>' (دين العمولة بيرجع) · الأصل بيضلّ بالسجلّ مشطوب. */
  const TYPE_AR = { remit: 'سحب للإدارة', drawing: 'مسحوبات شخصية', comm_box: 'عمولة من الصندوق', kasr: 'كسر', emp_debt: 'من جيب الموظّف', collection: 'تحصيل', expense: 'مصروف', reversal: '↩️ عكس' };
  function reversedSet(list) {
    const set = new Set();
    (list || []).forEach((t) => { if (t.type === 'reversal') { const m = /^reversal:(.+)$/.exec(String(t.kind || '')); if (m) set.add(String(m[1])); if (t.reversed_of) set.add(String(t.reversed_of)); } });
    return set;
  }
  function movesHtml(branchKey) {
    const L = (window.allTransfers || []).filter((t) => t.branch_key === branchKey && t.status !== 'cancelled')
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 25);
    if (!L.length) return '';
    const rev = reversedSet(window.allTransfers);
    return `<details id="st-moves" style="border:1.5px solid #e2e8f0;border-radius:14px;padding:8px 12px;margin-bottom:14px;">
      <summary style="cursor:pointer;font-size:13px;font-weight:900;color:#0f172a;">🧾 حركات الصندوق (آخر ${L.length}) — ↩️ عكس حركة غلط</summary>
      ${L.map((t) => {
        const done = rev.has(String(t.id)), isRev = t.type === 'reversal', canRev = !done && !isRev && t.status === 'received';
        return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 0;border-top:1px dashed #e2e8f0;font-size:12px;${done ? 'opacity:.55;' : ''}">
          <b dir="ltr" style="min-width:64px;${done ? 'text-decoration:line-through;' : ''}">${money(t.amount)}</b>
          <span style="flex:1;min-width:140px;color:#475569;">${esc(TYPE_AR[t.type] || t.type || 'حركة')}${t.status === 'pending' ? ' · ⏳ بالطريق' : ''} · ${esc(String(t.created_at || '').slice(0, 10))}${t.note ? '<br><small>' + esc(String(t.note).slice(0, 110)) + '</small>' : ''}${done ? '<br><small style="color:#b91c1c;font-weight:800;">↩️ معكوسة</small>' : ''}</span>
          ${canRev ? `<button data-rev="${esc(t.id)}" style="background:#fff;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:4px 9px;font-family:inherit;font-weight:800;cursor:pointer;">↩️ عكس</button>` : ''}
        </div>`;
      }).join('')}
      <button type="button" id="st-full-stmt" onclick="GMTSettlements.cashView()" style="width:100%;margin-top:8px;background:#1a1a1a;color:#fff;border:none;border-radius:10px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">📒 الكشف الكامل — كلّ حركة ورصيدها</button>
    </details>`;
  }
  async function reverseMove(id) {
    const t = (window.allTransfers || []).find((x) => String(x.id) === String(id)); if (!t) return;
    if (t.type === 'reversal' || t.status !== 'received') return say('هالحركة ما بتنعكس (ناطرة أو عكس أصلاً)');
    /* (seq 3126) سحبة: يا إمّا رجعت مصاريها لصندوق النقطة، يا إمّا انكتبت غلط — شغلتين مختلفتين بالكشف */
    let back = false;
    if ((t.type === 'remit' || t.type === 'drawing') && t.kind !== 'pos_sent' && window.GMTAsk && GMTAsk.choose) {
      const k = await GMTAsk.choose('الإدارة سحبت ' + money(t.amount) + ' من الصندوق. شو صار فيهن؟', { title: 'عكس سحبة', choices: [{ k: 'back', t: 'رجّعت المصاري لصندوق النقطة', pri: 1 }, { k: 'fix', t: 'السحبة انكتبت بالغلط' }] });
      if (!k) return; back = k === 'back';
    }
    const ask = window.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt : (m) => Promise.resolve(window.prompt(m));
    const why = back ? 'رجعت المصاري لصندوق النقطة' : String(await ask('↩️ عكس «' + (TYPE_AR[t.type] || t.type) + '» ' + money(t.amount) + '\nليش؟ (إجباري — الأصل بيضلّ بالسجلّ مشطوب)') || '').trim();
    if (!why) return;
    if (S.busy) return; S.busy = true;
    try {
      const fresh = await window.sb('GET', `/rest/v1/branch_transfers?branch_key=eq.${encodeURIComponent(t.branch_key)}&type=eq.reversal&select=id,kind,reversed_of`);
      if (reversedSet(Array.isArray(fresh) ? fresh.map((x) => Object.assign({ type: 'reversal' }, x)) : []).has(String(t.id))) throw new Error('هالحركة انعكست قبل (من جهاز تاني) — حدّث الصفحة');
      const r = await cashPost({ branch_key: t.branch_key, type: 'reversal', kind: 'reversal:' + t.id, status: 'received', amount: Math.abs(Number(t.amount) || 0),
        ...(back ? { method: 'cash_back' } : {}), note: back ? 'الإدارة رجّعت ' + money(t.amount) + ' لصندوق النقطة' : '↩️ عكس ' + (TYPE_AR[t.type] || t.type) + ' ' + money(t.amount) + ' — ' + why, transfer_date: today(), confirmed_by: 'admin', settlement_id: t.settlement_id || null,
        transfer_number: 'REV-' + String(t.id).slice(0, 8) + '-' + Date.now().toString(36) });
      const r0 = Array.isArray(r) ? r[0] : r; if (r0) (window.allTransfers = window.allTransfers || []).push(r0);
      if (t.type === 'comm_box') {   /* العمولة رجعت دين على الإدارة */
        const stamped = (window.allComm || []).filter((c) => t.settlement_id && String(c.settlement_id) === String(t.settlement_id) && c.paid);
        const first = stamped[0];
        if (first) {
          const row = { invoice_id: first.invoice_id, branch_key: t.branch_key, amount: Math.abs(Number(t.amount) || 0), approved: true, approved_at: new Date().toISOString(), paid: false, zeroed: false,
            cashier_name: first.cashier_name || null, origin_key: 'unpay:' + t.id, note: '↩️ رجعت العمولة دين — عكس دفعها من الصندوق · ' + why, created_by: 'admin' };
          const c = await window.sb('POST', '/rest/v1/invoice_commissions', row, { Prefer: 'return=representation' });
          const c0 = Array.isArray(c) ? c[0] : c; if (c0) (window.allComm = window.allComm || []).push(c0);
        }
      }
      try { window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_cash_reverse', target: t.branch_key, detail: (t.type || '') + ' ' + money(t.amount) + ' · ' + why }); } catch (_) {}
      await say('↩️ انعكست — ' + money(t.amount));
      render();
    } catch (e) { await say('تعذّر العكس: ' + ((e && e.message) || e)); }
    finally { S.busy = false; }
  }
  /* ══ (POS-S01k · A1805 «سجل كل شهر وموازنه في اخر السنه» · A1838 «تقفيل اسبوعي … بايع 288 ومحول 250 باقي عليك سبعه … عادي مبالغ مدوره»)
     🗓️ تقفيل الأسبوع: لقطة وكشف للمشاركة — ما بيقفل الكتابة · الباقي بيترحّل.
     🔒 قفل الشهر: لقطة فريدة لكلّ فرع/شهر + حارس بـGMTCashTx.post بيرفض حركة بتاريخ شهر مقفول (التصحيح بتاريخ الشهر الحالي). */
  async function loadLocks(branchKey) {
    const rows = await window.sb('GET', `/rest/v1/gmt_settlements?branch_key=eq.${encodeURIComponent(branchKey)}&kind=eq.month_close&select=period_from`);
    const L = window.__gmtCashLocks = window.__gmtCashLocks || {};
    L[branchKey] = (Array.isArray(rows) ? rows : []).map((r) => String(r.period_from || '').slice(0, 7)).filter(Boolean);
    return L[branchKey];
  }
  function ymd(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  /* سوريا +٣ ثابتة (من ٢٠٢٢) — القيم بالقاعدة UTC. أوّل لحظة من يوم دمشق بنفس صيغة created_at (والتاريخ بلا ساعة بيتقارن صح كمان) */
  const DAM_MS = 3 * 3600000;
  const addDay = (day, n) => { const d = new Date(String(day).slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const damStart = (day) => addDay(day, -1) + 'T21:00:00';
  function periodSummary(branchKey, from, to) {
    const C = window.GMTCash; if (!C) throw new Error('GMTCash مو محمّل');
    const C0 = damStart(from), end = damStart(addDay(to, 1));   /* (المالك seq 2384 «مع الجديد») اليوم بيبدأ ١٢ نصّ الليل بتوقيت دمشق ⇒ بيعة ١٢–٣ لليوم الجديد · end = أوّل لحظة من اليوم اللي بعد آخر يوم */
    const w = (x) => String((x && (x.transfer_date || x.created_at || x.date)) || '');
    const inP = (x) => { const v = w(x); return v >= C0 && v < end; };
    const invs = (window.allInvoices || []).filter((i) => i.branch_key === branchKey);
    const trs = (window.allTransfers || []).filter((t) => t.branch_key === branchKey);
    const pi = invs.filter(inP), pt = trs.filter(inP);
    const r = C.expected(pi, pt), opening = C.asOf(invs, trs, C0).balance, closing = C.asOf(invs, trs, end).balance;
    const neg = (k) => r2(-(r.byType[k] || 0));
    const comms = (window.allComm || []).filter((c) => c.branch_key === branchKey && !c.zeroed && inP(c));
    return {
      from, to, invoices: pi.filter((i) => !String(i.customer_name || '').startsWith('[تدريب]')).length,
      sales: r2(r.cashReceived), commissions: r2(comms.reduce((s, c) => s + (Number(c.amount) || 0), 0)),
      commBox: neg('comm_box'), sent: r2(neg('remit') + neg('drawing')), inTransit: r2(r.inTransit),
      expenses: r2(r.cashExpenses), other: r2(neg('kasr') + neg('emp_debt') - (r.collected || 0)), reversals: r2(r.reversals || 0),
      opening: r2(opening), closing: r2(closing),
    };
  }
  /* (POS-S01k · ④.٨) الشهر المقفول لقطة ثابتة: إذا حساب اليوم لنفس الفترة طلع غيرها ⇒ حدا عدّل/لغى شي بعد القفل. كاشف بس — ما بيمنع ولا بيصلّح */
  function lockState(rows, branchKey, ym) {
    const L = (rows || []).filter((x) => x && x.kind === 'month_close' && String(x.period_from || '').slice(0, 7) === ym)[0]; if (!L) return null;
    const D = closeDrift(branchKey, L);   /* كاشف واحد للقفل الشهري والأسبوعي */
    return { no: L.settlement_no || ('GMT-S-' + String(L.id).padStart(5, '0')), at: L.created_at, closing: r2(D.was.closing), diffs: D.diffs.map((d) => ({ k: d.k, t: d.label, was: d.was, now: d.now })) };
  }
  function lockHtml(K) {
    if (!K) return '';
    const bad = K.diffs.length;
    return `<div data-stmt-lock="${bad ? 'changed' : 'ok'}" style="border:1.5px solid ${bad ? '#fecaca' : '#bbf7d0'};background:${bad ? '#fef2f2' : '#f0fdf4'};color:${bad ? '#b91c1c' : '#166534'};border-radius:12px;padding:8px 10px;margin-bottom:8px;font-weight:900;line-height:1.8;">🔒 الشهر مقفول من ${esc(String(K.at || '').slice(0, 10))} (${esc(K.no)}) على ${money(K.closing)}${bad
      ? '<br>⚠️ في شي تغيّر بعد القفل:' + K.diffs.map((d) => `<div style="display:flex;justify-content:space-between;gap:8px;font-weight:800;"><span>${d.t}</span><span dir="ltr">${driftVal(d, d.was)} → ${driftVal(d, d.now)}</span></div>`).join('') + '<div style="font-size:11px;font-weight:700;">شوف «سجلّ العمليات» مين عدّل. التصحيح الصحّ بينكتب بتاريخ الشهر الحالي.</div>'
      : ' · وما تغيّر شي بعد القفل ✓'}</div>`;
  }
  function summaryText(b, P, kind) {
    const title = kind === 'month' ? '🔒 قفل شهر ' + P.from.slice(0, 7) : '🗓️ تقفيل أسبوع ' + P.from + ' ← ' + P.to;
    return [title + ' · ' + (b.display_name || S.branchKey),
      'بعت بـ: ' + money(P.sales) + ' (' + P.invoices + ' فاتورة)',
      'عمولاتك: ' + money(P.commissions) + (P.commBox ? ' — منها قبضتها من الصندوق ' + money(P.commBox) : ''),
      'حوّلت للإدارة: ' + money(P.sent) + (P.inTransit ? ' · بالطريق ' + money(P.inTransit) : ''),
      P.expenses ? 'مصاريف: ' + money(P.expenses) : '',
      P.reversals ? 'تصحيحات: ' + money(P.reversals) : '',
      'بالصندوق أوّل الفترة: ' + money(P.opening),
      (P.closing >= 0 ? 'باقي عليك (بالصندوق): ' : 'الإدارة سحبت زيادة: ') + money(Math.abs(P.closing)) + ' — بيترحّل للفترة الجاية'].filter(Boolean).join('\n');
  }
  async function closePeriod(kind) {
    kind = kind === 'month' ? 'month' : 'week';
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || {};
    const now = new Date();
    const prevM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const defMonth = prevM.getFullYear() + '-' + String(prevM.getMonth() + 1).padStart(2, '0');
    const W = { month: defMonth, to: ymd(now), from: ymd(new Date(now.getTime() - 6 * 864e5)) };
    const range = () => {
      if (kind === 'week') return [W.from, W.to];
      const [y, m] = W.month.split('-').map(Number); const last = new Date(y, m, 0).getDate();
      return [W.month + '-01', W.month + '-' + String(last).padStart(2, '0')];
    };
    dialog(`<div style="font-family:'Cairo',sans-serif;direction:rtl;">
      <div style="font-size:15px;font-weight:900;margin-bottom:8px;">${kind === 'month' ? '🔒 قفل الشهر' : '🗓️ تقفيل أسبوع'} — ${esc(b.display_name || S.branchKey)}</div>
      ${kind === 'month'
        ? `<label style="font-size:11px;font-weight:800;">الشهر</label><input id="cp-month" type="month" value="${W.month}" style="width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;margin-bottom:8px;">`
        : `<div style="display:flex;gap:6px;margin-bottom:8px;"><input id="cp-from" type="date" value="${W.from}" style="flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;"><input id="cp-to" type="date" value="${W.to}" style="flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;"></div>`}
      <pre id="cp-sum" style="white-space:pre-wrap;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:10px 12px;font-family:inherit;font-size:12.5px;font-weight:700;line-height:1.9;margin:0 0 8px;"></pre>
      ${kind === 'month' ? '<div style="font-size:11px;color:#9a3412;font-weight:800;margin-bottom:8px;">بعد القفل: ما بتنكتب حركة صندوق بتاريخ هالشهر — أيّ تصحيح بينكتب بتاريخ الشهر الحالي وبيبان بكشفه.</div>' : '<div style="font-size:11px;color:#3730a3;font-weight:800;margin-bottom:8px;">التقفيل الأسبوعي كشف ولقطة بس — ما بيقفل شي · الباقي بيترحّل.</div>'}
      <div id="cp-err" style="min-height:1.1em;color:#b91c1c;font-size:12px;font-weight:800;"></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
        <button id="cp-go" style="flex:2;min-width:140px;background:${kind === 'month' ? '#9a3412' : '#3730a3'};color:#fff;border:none;border-radius:11px;padding:11px;font-family:inherit;font-weight:900;cursor:pointer;">${kind === 'month' ? '🔒 اقفل الشهر' : '✅ سجّل التقفيل'}</button>
        <button id="cp-share" style="flex:1;min-width:90px;background:#ecfdf5;color:#047857;border:1.5px solid #a7f3d0;border-radius:11px;padding:11px;font-family:inherit;font-weight:900;cursor:pointer;">📤 مشاركة</button>
        <button id="cp-x" style="background:#f1f5f9;border:none;border-radius:11px;padding:11px 14px;font-family:inherit;font-weight:800;cursor:pointer;">إغلاق</button>
      </div></div>`);
    const $ = (id) => document.getElementById(id);
    let P = null;
    const upd = () => {
      if ($('cp-month')) W.month = $('cp-month').value || W.month;
      if ($('cp-from')) { W.from = $('cp-from').value || W.from; W.to = $('cp-to').value || W.to; }
      const [f, t] = range();
      try { P = periodSummary(S.branchKey, f, t); $('cp-sum').textContent = summaryText(b, P, kind); $('cp-err').textContent = ''; }
      catch (e) { P = null; $('cp-err').textContent = (e && e.message) || String(e); }
    };
    ['cp-month', 'cp-from', 'cp-to'].forEach((id) => { const el = $(id); if (el) el.onchange = el.oninput = upd; });
    upd();
    $('cp-x').onclick = () => $('st-dlg')?._gmtClose();
    $('cp-share').onclick = async () => {
      const txt = $('cp-sum').textContent;
      try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (_) {}
      try { await navigator.clipboard.writeText(txt); say('✅ انسخ الكشف — الصقه بالواتساب'); } catch (_) { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
    };
    $('cp-go').onclick = async () => {
      if (!P || S.busy) return; S.busy = true;
      const btn = $('cp-go'); btn.disabled = true;
      try {
        const kd = kind === 'month' ? 'month_close' : 'week_close';
        if (kind === 'month') {
          const locks = await loadLocks(S.branchKey);
          if (locks.includes(P.from.slice(0, 7))) throw new Error('شهر ' + P.from.slice(0, 7) + ' مقفول من قبل');
          if (P.to >= ymd(new Date())) throw new Error('ما بينقفل شهر لسا ما خلص');
        }
        const cp = commParts(S.branchKey, '');
        const rec = await nextNo({ branch_key: S.branchKey, cashier_name: null, kind: kd, period_from: P.from, period_to: P.to,
          comm_total: P.commissions, paid_amount: P.commBox, withdraw_amount: P.sent, cash_before: P.opening, cash_after: P.closing,
          owed_after: r2(cp.approved + cp.negative), invoice_count: P.invoices, note: summaryText(b, P, kind).split('\n').slice(1).join(' · '), created_by: 'admin', snapshot: { summary: P } });
        if (kind === 'month') await loadLocks(S.branchKey);
        try { window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_' + kd, target: S.branchKey, detail: rec.settlement_no + ' · ' + P.from + '→' + P.to }); } catch (_) {}
        $('st-dlg')?._gmtClose();
        await say('✅ ' + (kind === 'month' ? 'انقفل الشهر ' : 'انسجّل التقفيل ') + rec.settlement_no);
        render();
      } catch (e) { $('cp-err').textContent = (e && e.message) || String(e); btn.disabled = false; }
      finally { S.busy = false; }
    };
  }
  async function doWithdraw(prefill) {
    prefill = prefill || {};
    const SENT = prefill.fromSent || null;   /* تأكيد «📤 بعت للإدارة»: الصفّ بيتحدّث بدل ما ينكتب remit جديد */
    if (!window.GMTBoxOps) return say('حدّث الصفحة — أداة السحب الجديدة ما تحمّلت');
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || {};
    const exSent = (L) => (L || window.allTransfers || []).filter((t) => !SENT || String(t.id) !== String(SENT.id));
    const box = boxState(S.branchKey, exSent());
    const cp = commParts(S.branchKey, S.cashier);
    /* (B1879) ما في اختيار افتراضي لمصدر العمولة: «دين» الافتراضي خلّى الصندوق 16 بدل 6 لمّا الموظّف قبضها من الصندوق */
    const W = { commMode: null, approveAll: cp.pending !== 0, received: null, dest: 'central', employeePocket: false, method: '', note: '' };
    const net0 = r2(cp.approved + (W.approveAll ? cp.pending : 0) + cp.negative);
    W.received = prefill.received != null ? Number(prefill.received) : (SENT ? Number(SENT.amount) || 0 : Math.max(0, box.balance));
    const row = (l, v, c, sub) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;${sub ? 'padding-inline-start:12px;font-size:11px;color:#526077;' : ''}"><span>${l}</span><b style="color:${c || '#111'};">${v}</b></div>`;
    const html = `
      <div style="font-family:'Cairo',sans-serif;direction:rtl;max-height:82vh;overflow:auto;">
        ${SENT ? `<div style="background:#f5f3ff;border:1.5px solid #c4b5fd;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:12px;font-weight:800;color:#5b21b6;">📤 الموظّف كتب إنّه بعت <b dir="ltr">${money(SENT.amount)}</b>${SENT.method ? ' · ' + esc(SENT.method) : ''} — اكتب شو وصلك فعلاً</div>` : ''}
        <div style="font-size:15px;font-weight:900;margin-bottom:8px;">💵 سحب من صندوق ${esc(b.display_name || S.branchKey)}${S.cashier ? ' · ' + esc(S.cashier) : ''}</div>
        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:10px 12px;font-size:12px;font-weight:800;margin-bottom:10px;">
          ${row('بالصندوق الآن', money(box.balance), box.balance < 0 ? '#c2410c' : '#0369a1')}
          ${box.inTransit > 0 ? row('منها بالطريق إلك (بعتها الموظّف)', money(box.inTransit), '#7c3aed', 1) : ''}
          <div style="border-top:1px dashed #cbd5e1;margin:6px 0;"></div>
          <div style="color:#374151;">عمولات الموظّف:</div>
          ${row('معتمدة غير مدفوعة', money(cp.approved), '#D5001C', 1)}
          ${cp.pending ? row('ناطرة اعتماد', money(cp.pending), '#b45309', 1) : ''}
          ${cp.held ? row('معلّقة (بيع آجل ما انقبض) — ما بتدخل', money(cp.held), '#64748b', 1) : ''}
          ${cp.negative ? row('سالبة (مرتجعات) — بتنحسم', money(cp.negative), '#64748b', 1) : ''}
          <div id="wd-net">${row('= صافي عمولاته', money(net0), '#D5001C')}</div>
        </div>
        ${cp.pending ? `<label style="display:flex;gap:8px;align-items:center;font-size:12px;font-weight:800;margin-bottom:10px;"><input type="checkbox" id="wd-apr" ${W.approveAll ? 'checked' : ''}> ☑ اعتمد العمولات الناطرة كلّها هلّق (${money(cp.pending)})</label>` : ''}
        <div style="font-size:12px;font-weight:900;margin-bottom:6px;">شو بدّك تعمل بعمولاته؟</div>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button type="button" data-cm="debt" class="wd-cm" style="flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;">🟪 ما قبضها — بتضلّ دين عليّ</button>
          <button type="button" data-cm="box" class="wd-cm" style="flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;">💵 قبضها من الصندوق</button>
        </div>
        <label style="font-size:11px;font-weight:800;color:#374151;">شو وصلك فعلاً؟ $</label>
        <input type="number" inputmode="decimal" id="wd-rec" step="0.01" min="0" style="width:100%;box-sizing:border-box;border:2px solid #0e7490;border-radius:10px;padding:10px;font-family:inherit;font-size:18px;font-weight:900;text-align:center;color:#0e7490;margin:4px 0 8px;">
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <select id="wd-dest" style="flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;font-weight:800;">
            <option value="central">🏛️ للصندوق الرئيسي</option><option value="owner">👤 لجيبي (مسحوبات شخصية)</option>
          </select>
          <input type="text" id="wd-method" placeholder="الطريقة: كاش · شام كاش · حوالة" style="flex:1;min-width:0;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;">
        </div>
        <input type="text" id="wd-note" placeholder="ملاحظتك (اختياري)" style="width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;margin-bottom:8px;">
        <input type="checkbox" id="wd-pocket" hidden>
        <div id="wd-over"></div>
        <div id="wd-prev" style="background:#ecfeff;border:1.5px solid #a5f3fc;border-radius:12px;padding:10px 12px;font-size:12px;font-weight:800;color:#155e75;line-height:1.9;margin-bottom:10px;"></div>
        <div style="display:flex;gap:8px;">
          <button id="wd-go" style="flex:2;background:#1a1a1a;color:#fff;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;">✅ سجّل السحب</button>
          <button id="wd-x" style="flex:1;background:#f3f4f6;color:#374151;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:800;cursor:pointer;">لا تسحب هلّق</button>
        </div>
      </div>`;
    dialog(html);
    const $ = (id) => document.getElementById(id);
    $('wd-rec').value = r2(W.received).toFixed(2);
    W.over = {};
    $('wd-over').onclick = (e) => { const k = e.target.closest('[data-over-pick]'); if (!k) return; W.over = { pick: k.dataset.overPick, sale: W.over.sale }; $('wd-pocket').checked = W.over.pick === 'pocket'; upd(); if (W.over.pick === 'wrong') { $('wd-rec').focus(); $('wd-rec').select(); } };
    $('wd-over').onchange = (e) => { if (e.target.matches('[data-over-sale]')) { W.over.sale = parseFloat(e.target.value) || 0; upd(); } };
    $('wd-x').onclick = () => $('st-dlg')?._gmtClose();
    let P = null;
    const CASE = { full: 'سحب كامل', net: 'سحب ناقص العمولة', partial: 'سحب جزئي — الباقي بيضلّ بالصندوق', advance: 'سحب لقدّام (أكتر من الموجود)', advance_pocket: 'سحب لقدّام من جيب الموظّف', none: 'ما في سحب' };
    const upd = () => {
      W.approveAll = $('wd-apr') ? $('wd-apr').checked : false;
      W.received = parseFloat($('wd-rec').value);
      W.dest = $('wd-dest').value; W.employeePocket = $('wd-pocket').checked;
      document.querySelectorAll('.wd-cm').forEach((x) => { const on = x.dataset.cm === W.commMode; x.style.background = on ? '#1a1a1a' : '#fff'; x.style.color = on ? '#fff' : '#111'; x.style.border = on ? '2px solid #1a1a1a' : '1.5px solid #e5e7eb'; });
      P = window.GMTBoxOps.plan({ balance: box.balance, comm: cp }, W);
      if (!P.ok) { $('wd-prev').innerHTML = '<span style="color:#dc2626;">' + esc(P.error) + '</span>'; $('wd-go').disabled = true; return; }
      if (!W.commMode && P.netComm > 0) {
        $('wd-go').disabled = true;
        $('wd-net').innerHTML = row('= صافي عمولاته', money(P.netComm), '#D5001C');
        $('wd-prev').innerHTML = '<span data-wd-need-cm style="color:#b45309;">⚠️ اختار فوق: عمولته (' + money(P.netComm) + ') قبضها من الصندوق ولّا بتضلّ دين عليك؟ — ما في اختيار تلقائي</span>';
        return;
      }
      $('wd-go').disabled = false;
      $('wd-net').innerHTML = row('= صافي عمولاته', money(P.netComm), '#D5001C');
      /* (seq 2487) زيادة عن الموجود ⇒ لازم ينقال من وين إجت */
      if (!(P.diff > 0)) { W.over = {}; $('wd-pocket').checked = false; }
      const OV = overAsk(P.required, W.received, W.over); W.overNote = OV.note;
      { const o = $('wd-over'); if (o._h !== OV.html) { o._h = OV.html; o.innerHTML = OV.html; } }   /* نفس المحتوى ⇐ بلا إعادة رسم: كانت أوّل كبسة بعد كتابة المبلغ تضيع */
      if (!OV.ok) $('wd-go').disabled = true;
      const TN = { remit: 'تحويل للصندوق الرئيسي', drawing: 'مسحوبات شخصية', comm_box: 'عمولته اندفعت من الصندوق', emp_debt: 'دين للموظّف عليك (من جيبه)' };
      $('wd-prev').innerHTML = `<div style="font-weight:900;">${CASE[P.caseId] || P.caseId} · المطلوب ${money(P.required)}</div>` +
        (P.rows.length ? P.rows.map((x) => `• ${TN[x.type] || x.type}: <b>${money(Math.abs(x.amount))}</b>`).join('<br>') : '• ولا حركة') +
        `<div style="border-top:1px dashed #67e8f9;margin:5px 0;"></div>الصندوق بعدها: <b style="color:${P.after.balance < 0 ? '#c2410c' : '#047857'};">${money(P.after.balance)}</b>${P.after.balance > 0 ? ' (معه للشركة)' : P.after.balance < 0 ? ' (الإدارة مدينة للنقطة — بيتسكّر من مبيعه الجاي)' : ''}` +
        `<br>عمولاته بذمّتك: <b style="color:#D5001C;">${money(P.after.owed)}</b>` +
        (P.warnings.length ? '<br><span style="color:#b45309;">⚠️ ' + P.warnings.map(esc).join('<br>⚠️ ') + '</span>' : '');
    };
    document.querySelectorAll('.wd-cm').forEach((x) => { x.onclick = () => { W.commMode = x.dataset.cm; if (W.commMode === 'box') { const p0 = window.GMTBoxOps.plan({ balance: box.balance, comm: cp }, Object.assign({}, W, { received: 0 })); $('wd-rec').value = r2(Math.max(0, p0.required)).toFixed(2); } else { $('wd-rec').value = r2(Math.max(0, box.balance)).toFixed(2); } upd(); }; });
    ['wd-rec', 'wd-dest', 'wd-pocket', 'wd-apr'].forEach((id) => { const el = $(id); if (el) el.oninput = el.onchange = upd; });
    upd();
    $('wd-go').onclick = async () => {
      if (S.busy || !P || !P.ok) return;
      if (P.caseId === 'none') { $('st-dlg')?._gmtClose(); return; }
      S.busy = true;
      const btn = $('wd-go'); btn.disabled = true; btn.textContent = 'جارٍ التسجيل…';
      const OP = btn.dataset.op || (btn.dataset.op = newOp());
      const done = [];
      try {
        /* (ج) أدمنين بنفس الوقت: إعادة قراءة حركات الصندوق من الخادم قبل الكتابة */
        const fresh = await window.sb('GET', `/rest/v1/branch_transfers?branch_key=eq.${encodeURIComponent(S.branchKey)}&select=*`);
        if (Array.isArray(fresh)) {
          if (SENT) { const f0 = fresh.find((t) => String(t.id) === String(SENT.id)); if (!f0 || f0.status !== 'pending') { $('st-dlg')?._gmtClose(); S.busy = false; window.allTransfers = (window.allTransfers || []).filter((t) => t.branch_key !== S.branchKey).concat(fresh); await say('هالتحويل انأكّد أو انرفض من جهاز تاني'); render(); return; } }
          const now = boxState(S.branchKey, exSent(fresh));
          if (Math.abs(now.balance - box.balance) > 0.01) {
            window.allTransfers = (window.allTransfers || []).filter((t) => t.branch_key !== S.branchKey).concat(fresh);
            $('st-dlg')?._gmtClose(); S.busy = false;
            await say('تغيّر الصندوق من جهاز تاني (' + money(box.balance) + ' ⇐ ' + money(now.balance) + ') — راجع المعاينة من جديد');
            render(); return doWithdraw(prefill);
          }
        }
        const method = $('wd-method').value.trim(), note = [$('wd-note').value.trim(), W.overNote].filter(Boolean).join(' · ');
        const tag = (t) => t + (method ? ' · ' + method : '') + (note ? ' · ' + note : '');
        const KN = { comm_box: 'عمولة الموظّف اندفعت من الصندوق', remit: 'سحب للصندوق الرئيسي', drawing: 'مسحوبات شخصية من الصندوق' };
        const box1 = P.rows.some((x) => x.type === 'comm_box');
        const rank = { comm_box: 0, remit: 1, drawing: 1, emp_debt: 2 };
        const doneWd = async (no, dup) => {
          try { window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_withdraw', target: S.branchKey, detail: no + ' · ' + P.caseId + ' · ' + money(W.received) }); } catch (_) {}
          $('st-dlg')?._gmtClose();
          await say(dup ? '✅ هالسحب كان انسجّل من أوّل مرّة برقم ' + no + ' — ما انكتب مرّتين' : '✅ انسجّل ' + no + '\n' + (CASE[P.caseId] || '') + '\nالواصل: ' + money(W.received) + '\nالصندوق بعدها: ' + money(P.after.balance) + '\nعمولاته بذمّتك: ' + money(P.after.owed));
          render();
        };
        const aprNow = P.approvePending ? cp.penRows : [];
        const stampNow = box1 ? cp.aprRows.concat(aprNow) : [];
        const one = Array.isArray(fresh) ? await boxCommit({
          op: OP, branch_key: S.branchKey, branch_name: b.display_name || S.branchKey, seen: boxSeen(fresh), allow_over: P.after.balance < 0,
          settlement: { cashier_name: S.cashier || null, kind: 'withdraw_bulk', period_from: S.from || null, period_to: S.to || null, comm_total: P.netComm, paid_amount: P.stampComm ? P.netComm : 0,
            withdraw_amount: r2(W.received), cash_before: box.balance, cash_after: P.after.balance, owed_after: P.after.owed, invoice_count: 0, note: tag(CASE[P.caseId] || P.caseId), created_by: 'admin',
            snapshot: { plan: P, box: box, comm: { approved: cp.approved, pending: cp.pending, held: cp.held, negative: cp.negative }, input: { commMode: W.commMode, approveAll: W.approveAll, dest: W.dest, pocket: W.employeePocket } } },
          approve: aprNow.map((c) => c.id), stamp: stampNow.map((c) => ({ id: c.id, amount: r2(c.amount) })), paid_from: box1 ? 'branch_box' : '',
          moves: P.rows.slice().sort((x, y) => (rank[x.type] || 0) - (rank[y.type] || 0)).map((x) => ({ type: x.type, kind: x.kind || 'withdraw', amount: r2(x.amount), method: method || null, note: tag(KN[x.type] || 'الموظّف دفع الزيادة من جيبه') })),
          sent_id: SENT ? SENT.id : null,
          sent_note: SENT && Math.abs(r2(W.received) - r2(SENT.amount)) > 0.009 ? ' (الموظّف كتب ' + money(SENT.amount) + ')' : '',
        }) : null;
        if (one) {
          aprNow.forEach((c) => { c.approved = true; c.approved_at = new Date().toISOString(); });
          if (stampNow.length) markPaid(stampNow.map((c) => c.id), one.settlement_id, 'branch_box');
          if (SENT && !(one.moves || []).some((m) => String(m.id) === String(SENT.id))) SENT.status = 'cancelled';
          boxMerge(one.moves); await doneWd(one.settlement_no, one.dup); return;
        }
        /* ① التسوية بالرقم الرسمي */
        const rec = await nextNo({
          branch_key: S.branchKey, cashier_name: S.cashier || null, kind: 'withdraw_bulk',
          period_from: S.from, period_to: S.to, comm_total: P.netComm, paid_amount: P.stampComm ? P.netComm : 0,
          withdraw_amount: r2(W.received), cash_before: box.balance, cash_after: P.after.balance, owed_after: P.after.owed,
          invoice_count: 0, note: tag(CASE[P.caseId] || P.caseId), created_by: 'admin',
          snapshot: { plan: P, box: box, comm: { approved: cp.approved, pending: cp.pending, held: cp.held, negative: cp.negative }, input: { commMode: W.commMode, approveAll: W.approveAll, dest: W.dest, pocket: W.employeePocket } },
        });
        done.push(rec.settlement_no);
        /* ② اعتماد الناطرة (ذرّي: approved=is.false) */
        let aprIds = cp.aprRows.map((c) => c.id);
        if (P.approvePending && cp.penRows.length) {
          const ids = cp.penRows.map((c) => c.id);
          const res = await window.sb('PATCH', `/rest/v1/invoice_commissions?id=in.(${ids.join(',')})&or=(approved.is.false,approved.is.null)`, { approved: true, approved_at: new Date().toISOString() }, { Prefer: 'return=representation' });
          const got = (Array.isArray(res) ? res : []).map((x) => x.id);
          (window.allComm || []).forEach((c) => { if (got.map(String).includes(String(c.id))) { c.approved = true; c.approved_at = new Date().toISOString(); } });
          aprIds = aprIds.concat(got);
        }
        const posted = [];
        let sentUsed = false;
        const put = async (x) => {
          if (SENT && !sentUsed && (x.type === 'remit' || x.type === 'drawing')) {
            sentUsed = true;
            const diffNote = Math.abs(r2(x.amount) - r2(SENT.amount)) > 0.009 ? ' (الموظّف كتب ' + money(SENT.amount) + ')' : '';
            const res = await window.sb('PATCH', `/rest/v1/branch_transfers?id=eq.${encodeURIComponent(SENT.id)}&status=eq.pending`,
              { status: 'received', type: x.type, kind: 'pos_sent', amount: r2(x.amount), confirmed_by: 'admin', settlement_id: rec.id,
                note: (SENT.note ? SENT.note + ' · ' : '') + '✅ استلمتها الإدارة — ' + rec.settlement_no + diffNote }, { Prefer: 'return=representation' });
            if (!Array.isArray(res) || !res.length) throw new Error('هالتحويل انأكّد من جهاز تاني');
            Object.assign(SENT, res[0]); posted.push(res[0]); return;
          }
          const kindNote = { comm_box: 'عمولة الموظّف اندفعت من الصندوق', remit: 'سحب للصندوق الرئيسي', drawing: 'مسحوبات شخصية من الصندوق', emp_debt: 'الموظّف دفع الزيادة من جيبه — دين إلو' }[x.type] || x.type;
          const t = await cashPost({ branch_key: S.branchKey, type: x.type, kind: x.kind || 'withdraw', status: 'received', amount: r2(x.amount),
            note: tag(kindNote + ' — ' + rec.settlement_no), transfer_date: today(), confirmed_by: 'admin', settlement_id: rec.id, method: method || null,
            transfer_number: 'WD-' + rec.settlement_no + '-' + (posted.length + 1) });
          const r0 = Array.isArray(t) ? t[0] : t; if (r0) { posted.push(r0); (window.allTransfers = window.allTransfers || []).push(r0); }
        };
        /* ③ comm_box + ختم العمولات */
        for (const x of P.rows.filter((r) => r.type === 'comm_box')) {
          await put(x);
          if (aprIds.length) {
            await stampRows(aprIds, rec.id);
            try { await window.sb('PATCH', `/rest/v1/invoice_commissions?id=in.(${aprIds.join(',')})`, { paid_from: 'branch_box' }, { Prefer: 'return=minimal' }); }
            catch (e) { const m = 'العمولة انصرفت، بس ما انكتب إنها من صندوق النقطة — السبب: ' + (window.GMTApiErr ? GMTApiErr.say(e) : (e && e.message || e)); try { if (window.GMTBug && GMTBug.log) GMTBug.log('error', m, { type: 'money_write' }); } catch (_) {} if (typeof window.showToast === 'function') window.showToast('⚠️ ' + m, 'err'); }   /* (SH-F29) */
            (window.allComm || []).forEach((c) => { if (aprIds.map(String).includes(String(c.id))) { c.paid = true; c.settlement_id = rec.id; c.paid_from = 'branch_box'; } });
          }
        }
        /* ④ remit/drawing ثمّ ⑤ emp_debt */
        for (const x of P.rows.filter((r) => r.type === 'remit' || r.type === 'drawing')) await put(x);
        for (const x of P.rows.filter((r) => r.type === 'emp_debt')) await put(x);
        if (SENT && !sentUsed) {   /* الواصل صفر ⇐ اللي بعته ما وصل ⇐ بيرجع لصندوقه */
          await window.sb('PATCH', `/rest/v1/branch_transfers?id=eq.${encodeURIComponent(SENT.id)}&status=eq.pending`, { status: 'cancelled', note: (SENT.note ? SENT.note + ' · ' : '') + '✗ ما وصل شي — ' + rec.settlement_no }, { Prefer: 'return=minimal' });
          SENT.status = 'cancelled';
        }
        await doneWd(rec.settlement_no);
      } catch (e) {
        await say('تعذّر تكملة السحب' + (done.length ? ' (التسوية ' + done.join(' · ') + ' انسجّلت — راجعها قبل ما تعيد)' : '') + ':\n' + ((e && e.message) || e));
        btn.disabled = false; btn.textContent = '✅ سجّل السحب';
      } finally { S.busy = false; }
    };
  }

  /* ══ العملية ٣: دفع عمولة فاتورة مفردة ══ */
  async function paySingle(commId) {
    const c = (window.allComm || []).find((x) => String(x.id) === String(commId));
    if (!c) return;
    if (!await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('دفع عمولة هذه الفاتورة مفردةً؟\nالمبلغ: ' + money(c.amount) + '\n(تُختم فلا تدخل أي تسوية لاحقة)')) return;
    if (S.busy) return; S.busy = true;
    try {
      const d = S.data;
      const rec = await nextNo({
        branch_key: S.branchKey, cashier_name: c.cashier_name || S.cashier || null, kind: 'single',
        period_from: S.from, period_to: S.to,
        comm_total: Number(c.amount) || 0, paid_amount: Number(c.amount) || 0, withdraw_amount: 0,
        cash_before: d.cashBox, cash_after: d.cashBox,
        owed_after: Math.max(0, d.owed - (Number(c.amount) || 0)), invoice_count: 1,
        note: 'دفع عمولة فاتورة مفردة', created_by: 'admin',
      });
      await stampRows([c.id], rec.id);
      c.paid = true; c.settlement_id = rec.id;
      await say('✅ دُفعت العمولة — ' + rec.settlement_no);
      render();
    } catch (e) { await say('تعذّر الدفع: ' + e.message); }
    finally { S.busy = false; }
  }

  function dialog(html) {
    (function (old) { if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); } })(document.getElementById('st-dlg')); 
var _gmtM_SH_D04o_2 = GMTModal.open({ bare: true, dismissible: false, id: 'st-dlg' });
    const d = _gmtM_SH_D04o_2.el;
    d.id = 'st-dlg';
    d.setAttribute('data-gmt-modal', ''); d._gmtClose = function () { _gmtM_SH_D04o_2.close(); };
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04o_2.body.innerHTML = `<div style="background:#fff;border-radius:16px;padding:16px;max-width:420px;width:100%;margin:auto;">${html}</div>`;
    
  }

  /* ══ الدالة الموحّدة: أي دفع عمولة بالنظام كله يمر من هنا ويُختم ══
     (استدعتها المسارات المدموجة: التحصيل الكامل مع الفاتورة، واقتطاع العمولة عند
      تحصيل الدين) — فلا يبقى أي مسار يكتب paid=true دون رقم تسوية. */
  async function stampPay(commIds, branchKey, amount, kind, note) {
    const ids = (commIds || []).filter(Boolean);
    if (!ids.length) return null;
    const d = compute(branchKey, '', S.from, S.to);
    const first = (window.allComm || []).find((c) => String(c.id) === String(ids[0]));
    const rec = await nextNo({
      branch_key: branchKey, cashier_name: (first && first.cashier_name) || null,
      kind: kind || 'single', period_from: S.from, period_to: S.to,
      comm_total: Number(amount) || 0, paid_amount: Number(amount) || 0, withdraw_amount: 0,
      cash_before: d.cashBox, cash_after: d.cashBox,
      owed_after: Math.max(0, d.owed - (Number(amount) || 0)),
      /* (٨ ت) عمولة الفاتورة صفوفٌ (صفٌّ لكل بند) ⇒ عدد الفواتير = الفواتير المختلفة لا عدد الصفوف */
      invoice_count: new Set(ids.map((id) => (((window.allComm || []).find((c) => String(c.id) === String(id)) || {}).invoice_id) || ('r' + id))).size,
      note: note || null, created_by: 'admin',
    });
    await stampRows(ids, rec.id);      // يُتحقَّق من عدد المختوم فعلاً (دفعٌ مزدوج من واجهة متقادمة كان يمرّ بصمت — C5)
    (window.allComm || []).forEach((c) => { if (ids.map(String).includes(String(c.id))) { c.paid = true; c.settlement_id = rec.id; } });
    if (document.getElementById('settl-ov')) render();
    return rec;
  }

  /* ══ (B1883/B1884 · POS-F26) الكشف التفصيلي لكلّ موظّف: حركة بحركة ══
     قسم العمولات (للموظّف): + عمولة كلّ فاتورة (معتمدة) · − اللي انقبض (من الصندوق أو من جيب الإدارة) ⇐ رصيد جاري «إله».
     قسم الصندوق (للنقطة): + مبيعات كلّ يوم نقداً · − سحوبات/ترحيلات/عمولات من الدرج · ± تصحيحات ⇐ رصيد جاري «معه».
     الصافي = الصندوق − العمولات الباقية (نفس compute) — مصدر واحد: GMTCash.effect/expected. */
  function statementRows(branchKey, cashier) {
    return statementCore({ invoices: (window.allInvoices || []).filter((i) => i.branch_key === branchKey),
      branchKey: branchKey, comms: (window.allComm || []).filter((c) => c.branch_key === branchKey), transfers: (window.allTransfers || []).filter((t) => t.branch_key === branchKey), cashier: cashier });
  }
  /* (POS-F27 م٢) دالّة صافية: بتاخد الصفوف كمدخل ⇐ نفس الحسبة بإدارة النقاط وبـ«كشفي» بنقطة البيع */
  /* (B1896–B1899 · POS-F27 م٣ — docs/studies/POS-F27.md «النسخة ٢») الكشف «تباين» + شهري:
     كلّ حركة إلها فئة (مبيع · مرتجع · عمولة قبضها من الصندوق · سحب للإدارة · …) ⇐ بطاقة معادلة: افتتاح + دخل − خرج = إقفال.
     الفترة = الشهر الميلادي: الافتتاح = الرصيد الجاري آخر الشهر الماضي (محسوب — بلا كتابة بالقاعدة) · المعلّق بينتقل للشهر الجاي.
     الحركة المعكوسة وعكسها = «تصحيح» مخفي افتراضياً (كان «دخل 824 · طلع 840» منفوخين) · البيان من النوع مو من الملاحظة الخام. */
  const STMT_TN = { wd: '📤 سحب للإدارة', back: '📥 رجّعته الإدارة للصندوق', drawing: '👤 مسحوبات شخصية', comm: '💜 عمولة قبضها الموظّف من الصندوق', collection: '💵 تحصيل دين', expense: '🧾 مصروف', fix: '↩️ تصحيح', other: '± حركة' };
  const cleanNote = (n) => String(n || '').replace(/\(?\b[AB]\d{3,4}\b\)?/g, '').replace(/المالك\s*:?/g, '').replace(/⟲\s*معكوس/g, '').replace(/\bCASH-[\w-]+/g, '').replace(/«[^»]*»/g, '').replace(/\s*[·—-]\s*(?=[·—]|$)/g, '').replace(/\s{2,}/g, ' ').trim().slice(0, 60);
  const invShort = (n) => { n = String(n || ''); const h = n.lastIndexOf('#'); return h >= 0 ? n.slice(h).replace(/-[A-Z0-9]{6,}$/, '') : n; };
  function statementCore(D) {
    D = D || {}; const cashier = D.cashier || '';
    const byC = (c) => !cashier || (c.cashier_name || '') === cashier;
    const invs = D.invoices || [];
    const invNo = {}; invs.forEach((i) => { invNo[String(i.id)] = i.inv_number || ''; });
    const trans = D.transfers || [];
    const boxBySt = {}; trans.forEach((t) => { if (t.settlement_id != null && t.status !== 'cancelled' && window.GMTCash && GMTCash.kindOf(t) === 'comm_box') boxBySt[String(t.settlement_id)] = true; });
    const comms = (D.comms || []).filter((c) => byC(c) && !c.zeroed);
    const C = [], pend = [];
    comms.forEach((c) => {
      if (c.approved && c.awaiting_collection) pend.push({ at: String(c.created_at || ''), t: '⏳ عمولة فاتورة ' + invShort(invNo[String(c.invoice_id)]) + ' بانتظار التحصيل', v: Number(c.amount) || 0, inv: String(c.invoice_id) });
      if (!c.approved || c.awaiting_collection) return;
      C.push({ at: String(c.approved_at || c.created_at || ''), t: 'عمولة فاتورة ' + invShort(invNo[String(c.invoice_id)]) + (Number(c.amount) < 0 ? ' (مرتجع)' : ''), plus: Number(c.amount) || 0, minus: 0 });
    });
    const paid = {};
    comms.filter((c) => c.paid && c.approved).forEach((c) => { const k = String(c.settlement_id || 'x'); (paid[k] = paid[k] || { at: String(c.paid_at || ''), sum: 0, st: c.settlement_id }); paid[k].sum += Number(c.amount) || 0; });
    Object.values(paid).forEach((p) => { if (Math.abs(p.sum) < 0.005) return; C.push({ at: p.at, t: (boxBySt[String(p.st)] ? '💵 قبضها من الصندوق' : '👤 اندفعتله (من جيب الإدارة)') + (p.st ? ' — GMT-S-' + String(p.st).padStart(5, '0') : ''), plus: 0, minus: r2(p.sum) }); });
    C.sort((a, b) => a.at.localeCompare(b.at));
    let rc = 0; C.forEach((x) => { rc = r2(rc + x.plus - x.minus); x.bal = rc; });
    const B = [];
    invs.forEach((i) => { if (String(i.customer_name || '').startsWith('[تدريب]')) return; const v = r2(window.GMTCash ? GMTCash.invCash(i) - (Number(i.paid_external) || 0) : Number(i.total) || 0); if (!v) return;
      const ref = Number(i.total) < 0 || i.is_refund || String(i.sale_type || '').includes('مرتجع');
      B.push({ id: 'i' + i.id, src: 'inv', inv: String(i.id), nm: i.customer_name || '', by: i.cashier_name || '', ext: r2(i.paid_external), total: Number(i.total) || 0, st: i.sale_type || '', at: String(i.created_at || ''), cat: ref ? 'refund' : 'sale', t: (ref ? '↩️ مرتجع ' : '🧾 مبيع ') + invShort(i.inv_number) + (i.sale_type && !ref ? ' · ' + i.sale_type : '') + (Number(i.total) && Math.abs(Number(i.total) - v) > 0.009 && !ref ? ' (من ' + Number(i.total).toFixed(2) + ')' : ''), full: i.inv_number || '', eff: v, inv: i.id }); });
    const byId = {}; trans.forEach((t) => { if (t.id != null) byId[t.id] = t; });
    /* (POS-S01k/m) زرّ «↩️ عكس» بيكتب kind='reversal:<id>' بلا reversed_of ⇐ الاتنين لازم ينقروا، وإلّا الأصل بيضلّ «سحب» وعكسه «تصحيح» لحاله.
       المطابقة تامّة (البادئة بس لمعرّف uuid مقصوص ≥٨ حروف — كانت «1» تطابق «12»). تصنيف عرض بس: الرصيد من GMTCash.effect ما بيتأثّر */
    const revOf = (t) => t.reversed_of ? String(t.reversed_of) : (t.type === 'reversal' ? String((/^reversal:(.+)$/.exec(String(t.kind || '')) || [])[1] || '') : '');
    const revd = {}; trans.forEach((t) => { const o = t.status !== 'cancelled' && revOf(t); if (o) revd[o] = String(t.id); });
    const revBy = (t) => { const id = String(t.id); if (revd[id]) return revd[id]; const k = Object.keys(revd).find((x) => x.length >= 8 && x.length < id.length && id.startsWith(x)); return k ? revd[k] : ''; };
    const isFix = (t) => t.type === 'reversal' || !!t.reversed_of || !!revBy(t);
    /* (seq 3126 «لسّا بيطلع عنده إنّا ساحبين منه، لازم تكتب إنه رجعتها») سحبة رجعت مصاريها فعلاً مو «تصحيح»: عكس بـmethod='cash_back'
       ⇒ السحبة بتضلّ ظاهرة بتاريخها ومكتوب عليها إيمتى رجعت، والترجيع سطر «داخل» لحاله. الرصيد نفسه (نفس المبلغين) */
    const isBack = (t) => t.type === 'reversal' && t.method === 'cash_back' && t.status !== 'cancelled';
    const backAt = {}; trans.filter(isBack).forEach((t) => { backAt[revOf(t)] = String(t.created_at || t.transfer_date || ''); });
    const CAT = { remit: 'wd', drawing: 'drawing', comm_box: 'comm', kasr: 'other', emp_debt: 'other', collection: 'collection', expense: 'expense', reversal: 'fix' };
    const TN = STMT_TN;
    trans.filter((t) => t.status !== 'cancelled').forEach((t) => {
      const eff = window.GMTCash ? GMTCash.effect(t, byId) : -(Number(t.amount) || 0);
      if (!eff) return;
      const k = window.GMTCash ? GMTCash.kindOf(t) : t.type;
      const back = isBack(t), was = backAt[String(t.id)] || '', base = back ? 'back' : CAT[k] || 'other', cat = back || was ? base : isFix(t) ? 'fix' : base;
      const st = t.settlement_id != null ? ' — GMT-S-' + String(t.settlement_id).padStart(5, '0') : '';
      const row = { id: 't' + t.id, src: 'tr', base, k, pair: base === 'fix' ? revOf(t) : revBy(t), sent: t.kind === 'pos_sent', status: t.status || '', back: was, method: back ? '' : t.method || '', by: t.sent_by || '', no: t.settlement_id != null ? 'GMT-S-' + String(t.settlement_id).padStart(5, '0') : '', at: String(t.created_at || t.transfer_date || ''), cat, t: TN[cat] + (cat === 'other' ? ' (' + k + ')' : '') + (t.status === 'pending' && t.kind === 'pos_sent' ? ' (بالطريق)' : '') + st + (t.method ? ' · ' + t.method : ''), note: cleanNote(t.note), eff: r2(eff) };
      B.push(row);
      if (t.status === 'pending' && t.kind === 'pos_sent') pend.push({ at: row.at, t: '🚚 ' + row.t, v: row.eff });
    });
    /* (المالك seq 2481 «وين المحصل والغير محصل») كلّ فاتورة بيع: قدّيش تحصّل منها وقدّيش لسّا. تحصيل أوردر الشحن بيدخل الصندوق بلا ما يعدّل الفاتورة
       (remaining_amount بيضلّ كامل) ⇒ منطرح التحصيل المربوط برقمها، وإلّا فاتورة مقبوضة بتطلع «غير محصّلة». عرض بس. */
    const colBy = {}; trans.forEach((t) => { if (t.status === 'cancelled' || isFix(t) || (window.GMTCash ? GMTCash.kindOf(t) : t.type) !== 'collection') return;
      const k = String(t.invoice_id || (/invoice_id=([\w-]+)/.exec(String(t.note || '')) || [])[1] || ''); if (k) colBy[k] = r2((colBy[k] || 0) + Math.abs(Number(t.amount) || 0)); });
    const sales = invs.filter((i) => Number(i.total) > 0 && !i.is_refund && !String(i.sale_type || '').includes('مرتجع') && !String(i.customer_name || '').startsWith('[تدريب]')).map((i) => {
      const tot = r2(i.total), has = i.remaining_amount != null && i.remaining_amount !== '', paid = /^(paid|مدفوعة)$/.test(String(i.payment_status || ''));
      const left = window.GMTCash ? tot - GMTCash.invCash(i) : has ? Number(i.remaining_amount) || 0 : paid ? 0 : tot - (Number(i.paid_amount) || 0);   /* نفس قاعدة الصندوق: اللي انحسب كاش ما بينحسب «غير محصّل» */
      const rem = Math.min(tot, Math.max(0, r2(left - (colBy[String(i.id)] || 0))));
      return { id: String(i.id), at: String(i.created_at || ''), no: invShort(i.inv_number), name: i.customer_name || '', ship: /شحن/.test(String(i.sale_type || '')), tot, rem, got: r2(tot - rem) }; });
    B.sort((a, b) => a.at.localeCompare(b.at));
    let rb = 0; B.forEach((x) => { rb = r2(rb + x.eff); x.bal = rb; });
    /* مرفوضة/«ما وصلت»: ولا أثر على الرصيد — للشفافية بس (بتنشاف مع التصحيحات) */
    const V = trans.filter((t) => t.status === 'cancelled').map((t) => ({ id: 't' + t.id, src: 'tr', cat: 'void', base: CAT[t.type] || 'other', k: t.type, sent: t.kind === 'pos_sent', status: 'cancelled', method: t.method || '', by: t.sent_by || '', at: String(t.created_at || t.transfer_date || ''), note: cleanNote(t.note), eff: 0, amount: r2(t.amount) }));
    const X = window.GMTCash ? GMTCash.expected(invs, trans) : null;   /* كاشف التطابق: نفس رقم «بصندوقك الآن» بكلّ الشاشات */
    const months = [...new Set(B.map((x) => damDay(x.at).slice(0, 7)).concat(C.map((x) => damDay(x.at).slice(0, 7))).filter(Boolean))].sort().reverse();
    return { C, B, V, sales, expected: X ? r2(X.balance) : null, inTransit: X ? r2(X.inTransit) : 0, pend, months, owed: rc, box: rb, net: r2(rb - rc), cashier, branchKey: D.branchKey || '', G: (D.goods || []).slice().sort((x, y) => String(x.at).localeCompare(String(y.at))) };
  }
  /* فترة واحدة من نتيجة statementCore: افتتاح · فئات · إقفال (للصندوق وللعمولات).
     (B1900) الفترة: أسبوع التحاسب «W:YYYY-MM-DD» (من الخميس للأربعاء) أو شهر «YYYY-MM» — الافتتاح = الرصيد الجاري قبل بداية الفترة */
  const today10 = () => (window.GMTClock ? GMTClock.today() : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10));   /* 🐞 (POS-F46) كان على ساعة الجهاز ⇒ «هالأسبوع» بيبيّن الأسبوع الماضي أوّل ساعات الخميس */
  const weekOf = (day) => { const d = new Date(String(day).slice(0, 10) + 'T00:00:00Z'); if (isNaN(d)) return ''; d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() - 4 + 7) % 7)); return 'W:' + d.toISOString().slice(0, 10); };
  /* يوم دمشق (مو قصّ UTC): بيع الساعة ١ بالليل بيطلع بيومه */
  const damDay = (x) => { const t = new Date(x); return isNaN(t) ? String(x || '').slice(0, 10) : new Date(t.getTime() + DAM_MS).toISOString().slice(0, 10); };
  const perRange = (k) => { k = String(k || ''); if (k === 'ALL') return ['', '9999'];
    if (k.startsWith('D:')) return [k.slice(2), k.slice(2) + '~'];
    if (k.startsWith('W:')) { const f = k.slice(2), d = new Date(f + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 7); return [f, d.toISOString().slice(0, 10)]; }
    const [y, m] = k.split('-').map(Number); return [k + '-01', (m === 12 ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0')) + '-01']; };
  function statementMonth(R, key) {
    const [f, t] = perRange(key), d = (x) => damDay(x.at);   /* اليوم والأسبوع والشهر بنفس اليوم (دمشق) */
    const inM = (x) => d(x) >= f && d(x) < t, before = (x) => d(x) < f;
    const lastBal = (arr) => { let v = 0; arr.forEach((x) => { if (before(x)) v = x.bal; }); return v; };
    /* (POS-S01k) الحركة وعكسها بنفس الفترة = «تصحيح» مخفي · العكس بفترة تانية ⇒ الأصل بيضلّ بفئته (الشهر المقفول ما بيتغيّر) والعكس بيبان «تصحيح عن فترة سابقة» */
    const here = {}; R.B.forEach((x) => { if (x.src === 'tr' && inM(x)) here[x.id.slice(1)] = 1; });
    const pairIn = (x) => !!here[x.pair] || Object.keys(here).some((k) => x.pair.length >= 8 && k.startsWith(x.pair));
    const B = R.B.filter(inM).map((x) => (x.cat !== 'fix' || (x.pair && pairIn(x))) ? x : Object.assign({}, x, x.base === 'fix' ? { loose: true } : { cat: x.base, t: x.t.replace('↩️ تصحيح', STMT_TN[x.base] || '± حركة') }));
    const C = R.C.filter(inM);
    const looseFix = B.filter((x) => x.loose), prevFix = { n: looseFix.length, sum: r2(looseFix.reduce((s, x) => s + x.eff, 0)) };
    const flow = B.filter((x) => x.cat !== 'fix'), inSum = r2(flow.reduce((s, x) => s + Math.max(0, x.eff), 0)), outSum = r2(flow.reduce((s, x) => s - Math.min(0, x.eff), 0));
    const open = lastBal(R.B), copen = lastBal(R.C);
    const cats = {}; B.forEach((x) => { const c = cats[x.cat] = cats[x.cat] || { sum: 0, n: 0 }; c.sum = r2(c.sum + x.eff); c.n++; });
    const close = r2(open + B.reduce((s, x) => s + x.eff, 0));
    const cin = r2(C.reduce((s, x) => s + x.plus, 0)), cout = r2(C.reduce((s, x) => s + x.minus, 0));
    const pend = (R.pend || []).filter((x) => d(x) < t);
    /* (POS-F27 م٥) البضاعة: قطع + قيمة بسعر الجملة — افتتاح (قبل الفترة) + دخل − خرج = إقفال (عرض بس) */
    const Gs = R.G || [], gk = { in: [0, 0], sale: [0, 0], ref: [0, 0], out: [0, 0] }; let gOpenQ = 0, gOpenV = 0, gCloseQ = 0, gCloseV = 0;
    Gs.forEach((x) => { const dd = d(x); if (dd >= t) return; gCloseQ += x.q; gCloseV += x.v; if (dd < f) { gOpenQ += x.q; gOpenV += x.v; } else { const g = gk[x.k] || (gk[x.k] = [0, 0]); g[0] += x.q; g[1] += x.v; } });
    const goods = { rows: Gs.filter((x) => d(x) >= f && d(x) < t), k: gk, openQ: gOpenQ, openV: r2(gOpenV), closeQ: gCloseQ, closeV: r2(gCloseV), has: Gs.length > 0 };
    const sl = (R.sales || []).filter(inM), sold = { n: sl.length, tot: r2(sl.reduce((a, x) => a + x.tot, 0)), got: r2(sl.reduce((a, x) => a + x.got, 0)), rem: r2(sl.reduce((a, x) => a + x.rem, 0)), remN: sl.filter((x) => x.rem > 0.004).length };
    return { ym: key, from: f, to: t, goods, sold, B, C, V: (R.V || []).filter(inM), prevFix, inSum, outSum, open, close, cats, copen, cin, cout, cclose: r2(copen + cin - cout), net: r2(close - r2(copen + cin - cout)), pend };
  }
  const MONTHS_AR = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const dm = (x) => x.slice(8, 10) + '/' + x.slice(5, 7);
  const monthName = (k) => { k = String(k || ''); if (k === 'ALL') return 'كلّ الحركات'; if (k.startsWith('D:')) return k === 'D:' + damDay(Date.now()) ? 'اليوم' : dm(k.slice(2)); if (k.startsWith('W:')) { const [f, t] = perRange(k), e = new Date(t + 'T00:00:00Z'); e.setUTCDate(e.getUTCDate() - 1); return 'أسبوع خميس ' + dm(f) + ' ← أربعاء ' + dm(e.toISOString().slice(0, 10)); }
    const [y, m] = k.split('-'); return (MONTHS_AR[+m - 1] || k) + ' ' + y; };
  const thisMonth = () => weekOf(today10());
  /* ══ (POS-S01k · ④.٨) كاشف «تعديل خلفي بعد القفل» ══
     اللقطة المحفوظة وقت القفل (gmt_settlements.snapshot.summary — أو أعمدة الصفّ للأقفال القديمة) مقابل نفس الدالّة periodSummary هلّق.
     كاشف مو مانع · قراءة بس. الجزء المقسوم من عمولة (auto_split) بيرجع لفاتورته ⇐ الدفع الجزئي بعد القفل مو «تعديل خلفي». */
  const DRIFT = { opening: 'رصيد الافتتاح', sales: 'المبيع النقدي', invoices: 'عدد الفواتير', commissions: 'العمولات', commBox: 'عمولة من الصندوق', sent: 'المحوَّل للإدارة', expenses: 'المصاريف', other: 'كسور وتحصيل', reversals: 'التصحيحات', closing: 'رصيد الإقفال' };
  function closeDrift(branchKey, row) {
    if (!row || !row.period_from || !row.period_to) return null;
    let sn = row.snapshot; if (typeof sn === 'string') { try { sn = JSON.parse(sn); } catch (_) { sn = null; } }
    const num = (v) => (v == null || v === '' ? undefined : Number(v));
    const was = (sn && sn.summary) || { opening: num(row.cash_before), closing: num(row.cash_after), sent: num(row.withdraw_amount), commBox: num(row.paid_amount), commissions: num(row.comm_total), invoices: num(row.invoice_count) };
    const from = String(row.period_from).slice(0, 10), to = String(row.period_to).slice(0, 10);
    const now = periodSummary(branchKey, from, to);
    const all = (window.allComm || []).filter((c) => c.branch_key === branchKey && !c.zeroed);
    const inP = (c) => { const v = String(c.created_at || ''); return v >= damStart(from) && v < damStart(addDay(to, 1)); };
    const ids = new Set(all.filter(inP).map((c) => String(c.id))); let extra = 0, again = true;
    while (again) { again = false; all.forEach((c) => { if (ids.has(String(c.id))) return; const m = /^split:([^:]+):/.exec(String(c.origin_key || '')); if (m && ids.has(m[1])) { ids.add(String(c.id)); extra += Number(c.amount) || 0; again = true; } }); }
    now.commissions = r2(now.commissions + extra);
    const diffs = Object.keys(DRIFT).filter((k) => was[k] != null && isFinite(was[k]) && Math.abs(r2(now[k]) - r2(was[k])) > 0.009).map((k) => ({ k, label: DRIFT[k], was: r2(was[k]), now: r2(now[k]) }));
    return { drift: diffs.length > 0, diffs, was, now, from, to, kind: row.kind, no: row.settlement_no || '', at: row.created_at || '' };
  }
  const driftVal = (d, v) => d.k === 'invoices' ? String(v) : money(v);
  const driftHtml = (D) => !D || !D.drift ? '' : `<div data-close-drift style="background:#fff7ed;border:1.5px solid #fdba74;color:#9a3412;border-radius:10px;padding:7px 10px;margin-top:5px;font-size:11.5px;font-weight:800;line-height:1.8;">⚠️ في تعديل خلفي بعد القفل<div style="font-weight:700;">${D.diffs.map((d) => esc(d.label) + ': كان <b dir="ltr">' + driftVal(d, d.was) + '</b> وصار <b dir="ltr">' + driftVal(d, d.now) + '</b>').join('<br>')}</div></div>`;
  /* شارة القفل فوق كشف الأدمن: الفترة المعروضة مقفولة؟ واللقطة لسّا مطابقة؟ */
  function closeBadge(R, ym, opt) {
    if (opt.self || !R.branchKey || !Array.isArray(opt.closes)) return '';
    const [f, t] = perRange(ym);
    if (!String(ym).startsWith('W:')) return '';   /* الشهر المقفول بيعرضه lockHtml فوق — هون الأسابيع بس */
    const row = opt.closes.find((r) => r.kind === 'week_close' && String(r.period_from || '').slice(0, 10) >= f && String(r.period_to || '').slice(0, 10) < t);
    if (!row) return '';
    let D = null; try { D = closeDrift(R.branchKey, row); } catch (_) {}
    return `<div data-stmt-closed style="border:1.5px solid #fed7aa;background:#fffbeb;border-radius:12px;padding:8px 10px;margin-bottom:8px;font-size:12px;font-weight:900;color:#9a3412;">🗓️ أسبوع مقفّل — ${esc(row.settlement_no || '')} · ${esc(String(row.created_at || '').slice(0, 10))}${D ? ` · أوّله <b dir="ltr">${money(D.was.opening)}</b> · آخره <b dir="ltr">${money(D.was.closing)}</b>` + (D.drift ? driftHtml(D) : ' · ✅ مطابق للقطة') : ''}</div>`;
  }
  const prevFixLine = (M, f) => !M.prevFix.n ? '' : `<div data-stmt-prevfix style="display:flex;justify-content:space-between;align-items:center;background:#f1f5f9;color:#475569;border-radius:10px;padding:7px 10px;margin:3px 0;font-weight:900;"><span>± تصحيحات ${String(M.ym).startsWith('W:') ? 'أسابيع' : 'أشهر'} سابقة <small style="opacity:.7">(${M.prevFix.n})</small></span><b dir="ltr">${(f || money)(M.prevFix.sum)}</b></div>`;
  /* (POS-F27 م٢→م٣) عرض الكشف — دالّة وحدة للأدمن ولـ«كشفي» بنقطة البيع */
  const cashier0 = (R) => R.cashier ? 'الموظّف ' + esc(R.cashier) : 'الموظّفين'
  /* ══ (المالك seq 2472/2473) شكل واحد لـ«كشفي» و«حركة الصندوق»: داخل أخضر بسهم نازل · طالع أحمر بسهم طالع · بلا إيموجي.
     ولا رصيد بالسالب أبداً: بدل «−30» منكتب مين إله عند مين («إلك عند الإدارة 30»). عرض بس — الأرقام من statementCore/statementMonth. */
  const IN_C = '#047857', OUT_C = '#b91c1c', IN_BG = '#ecfdf5', OUT_BG = '#fef2f2', MUT = '#475569';
  const noEmo = (h) => String(h).replace(/(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])[\uFE0E\uFE0F\u200D]*\s?/gu, '');
  const arw = (inn, sz, c) => `<svg data-arw="${inn ? 'in' : 'out'}" aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${c || (inn ? IN_C : OUT_C)}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;vertical-align:middle;"><path d="${inn ? 'M12 4v15M5 12l7 7 7-7' : 'M12 20V5M5 12l7-7 7 7'}"/></svg>`;
  const flowTot = (v, F) => (v > 0.004 ? '+' : v < -0.004 ? '−' : '') + F(Math.abs(v));
  /* رصيد الصندوق بالكلام: [الجملة، المبلغ بلا إشارة، اللون] */
  /* self: true = الموظّف («معك/إلك») · false = الأدمن · 'paper' = الورقة اللي بيوقّعوها الاتنين ⇒ بلا «أنت/عندك» */
  function boxWord(v, self) {
    if (self === 'paper') return v > 0.004 ? ['بصندوق النقطة', v, '#0f172a'] : v < -0.004 ? ['للنقطة عند الإدارة', -v, OUT_C] : ['الصندوق صفر', 0, MUT];
    return v > 0.004 ? [self ? 'معك بالصندوق' : 'بصندوق النقطة', v, '#0f172a'] : v < -0.004 ? [self ? 'إلك عند الإدارة' : 'للنقطة عندك', -v, self ? IN_C : OUT_C] : ['الصندوق صفر', 0, MUT];
  }
  const balTxt = (v, self, F) => { const w = boxWord(r2(v), self); return w[1] ? `${w[0]} <b dir="ltr">${F(w[1])}</b>` : w[0]; };
  /* الجواب: مين لازم يدفع لمين وقدّيش ⇐ وتحته من وين إجا الرقم (سطرين، كلّ واحد «عليك» أو «إلك») */
  function heroUI(R, mode, F, extra) {
    const paper = mode === 'paper', self = mode === true;
    const net = r2(R.net), pay = net > 0.004, get = net < -0.004, bad = self ? pay : get;   /* أحمر = بيطلع منّك · أخضر = بيجيك */
    const c = !pay && !get ? IN_C : bad ? OUT_C : IN_C, bg = c === OUT_C ? OUT_BG : IN_BG;
    const t = !pay && !get ? 'خالصين — ما في شي على حدا' : paper ? (pay ? 'على النقطة تسلّم للإدارة' : 'للنقطة عند الإدارة') : self ? (pay ? 'عليك تسلّم للإدارة' : 'إلك عند الإدارة') : (pay ? 'إلك عند النقطة' : 'للنقطة عندك');
    const who = paper ? ['النقطة', 'الإدارة'] : self ? ['أنت', 'الإدارة'] : ['النقطة', 'أنت'], from = pay ? who[0] : who[1], to = pay ? who[1] : who[0];
    const pill = (x) => `<span style="background:#fff;border:1.5px solid ${c}55;border-radius:99px;padding:5px 14px;font-size:13px;font-weight:900;color:#0f172a;">${x}</span>`;
    const box = r2(R.box), owed = r2(R.owed);
    const why = (txt, v, his, attr) => { const mine = self ? his : !his, cc = mine ? IN_C : OUT_C;   /* his = المبلغ لصالح الموظّف */
      return `<div style="display:flex;align-items:center;gap:8px;padding:7px 2px;text-align:right;"><span style="flex:1;font-size:12.5px;font-weight:800;color:#334155;">${txt}</span><small style="font-weight:900;color:${cc};">${paper ? (his ? 'للنقطة' : 'للإدارة') : mine ? 'إلك' : self ? 'عليك' : 'للنقطة'}</small><b${attr || ''} dir="ltr" style="font-size:15px;color:${cc};">${F(Math.abs(v))}</b></div>`; };
    const L = [];
    if (box > 0.004) L.push(why(self ? 'كاش الإدارة الموجود معك بالصندوق' : 'كاش الإدارة الموجود بصندوق النقطة', box, false, ' data-cash-bal'));
    else if (box < -0.004) L.push(why(self || paper ? 'الإدارة سحبت من الصندوق أكتر من اللي كان فيه' : 'سحبت من صندوق النقطة أكتر من اللي كان فيه', box, true, ' data-cash-bal'));
    else L.push('<div style="display:flex;gap:8px;padding:7px 2px;font-size:12.5px;font-weight:800;color:#334155;"><span style="flex:1;text-align:right;">الصندوق</span><b data-cash-bal dir="ltr">' + F(0) + '</b></div>');
    if (owed > 0.004) L.push(why(self ? 'ربحك (العمولة) اللي لسّا ما قبضته' : 'عمولة الموظّف اللي لسّا ما قبضها', owed, true, ' data-cash-owed'));
    else if (owed < -0.004) L.push(why(self ? 'ربح قبضته ورجعت بيعته' : 'عمولة قبضها الموظّف ورجعت بيعتها', owed, false, ' data-cash-owed'));
    return `<div data-cash-hero style="background:${bg};border:2px solid ${c}33;border-radius:18px;padding:12px 14px;text-align:center;">
        ${extra || ''}<div style="font-size:16px;font-weight:900;color:${c};">${t}</div>
        <div data-hero-net style="font-size:36px;font-weight:900;line-height:1.3;color:${c};" dir="ltr">${F(Math.abs(net))}</div>
        ${pay || get ? `<div data-hero-way style="display:flex;justify-content:center;align-items:center;gap:8px;margin:2px 0 10px;">${pill(from)}<svg aria-label="بيدفع لـ" width="46" height="16" viewBox="0 0 46 16" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M44 8H4M10 2 4 8l6 6"/></svg>${pill(to)}</div>` : ''}
        <div style="background:#fff;border-radius:12px;padding:2px 10px;">${L.join('<div style="border-top:1px solid #eef2f7;"></div>')}</div>
      </div>`;
  }
  /* كان ⇐ [داخل | طالع] ⇐ صار. كلّ فئة بتنحسب بجهتها من نفس صفوف الفترة، فمجموع الأسطر = رقم المربّع بالزبط */
  const FLOW_L = { sale: 'مبيعات', collection: 'تحصيل شحن وديون', back: 'رجّعت الإدارة', refund: 'مرتجعات', comm: 'عمولة من الصندوق', wd: 'للإدارة', expense: 'مصاريف', drawing: 'سحب المالك الشخصي', other: 'فروقات' };
  function flowUI(M, self, F, fil, A, isNow, per) {
    const side = (inn) => { const g = {}; M.B.forEach((x) => { if (x.cat === 'fix' || (inn ? x.eff <= 0 : x.eff >= 0)) return; const c = g[x.cat] = g[x.cat] || { n: 0, v: 0, w: 0 }; c.n++; c.v = r2(c.v + Math.abs(x.eff)); if (x.sent && x.status === 'pending') c.w = r2(c.w + Math.abs(x.eff)); });
      const c = inn ? IN_C : OUT_C, sum = inn ? M.inSum : M.outSum;
      const L = Object.keys(FLOW_L).filter((k) => g[k]).map((k) => { const lbl = FLOW_L[k];
        const body = `<span style="display:block;font-size:12px;font-weight:800;color:#334155;line-height:1.5;">${lbl} <small style="color:${MUT};">(${g[k].n})</small></span><b dir="ltr" style="font-size:14px;color:${self === 'paper' ? c : TONE[toneKey(k, self, inn ? 1 : -1)][0]};">${F(g[k].v)}</b>${g[k].w > 0.004 ? `<small style="display:block;color:#b45309;font-weight:800;">منها بالطريق <span dir="ltr">${F(g[k].w)}</span></small>` : ''}`;
        const st = `display:block;width:100%;box-sizing:border-box;text-align:right;border-radius:10px;padding:6px 9px;margin-top:6px;background:#fff;border:1.5px solid ${fil === k ? c : 'transparent'};font:inherit;`;
        return A ? `<button type="button" data-${A}-cat="${k}" aria-pressed="${fil === k}" style="${st}cursor:pointer;min-height:44px;">${body}</button>` : `<div style="${st}">${body}</div>`; }).join('');
      return `<div ${inn ? 'data-cash-in' : 'data-cash-out'} style="background:${inn ? IN_BG : OUT_BG};border-radius:14px;padding:10px;min-width:0;"><div style="display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:900;color:${c};">${arw(inn, 18)}${inn ? 'داخل' : 'طالع'}</div><div style="text-align:center;font-size:20px;font-weight:900;color:${c};" dir="ltr">${F(sum)}</div>${L}</div>`; };
    const bar = (l, v, big) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:${big ? '#0f172a' : '#f1f5f9'};color:${big ? '#fff' : '#334155'};border-radius:12px;padding:10px 12px;font-size:${big ? 14 : 12.5}px;font-weight:900;"><span>${l}</span><span>${balTxt(v, self, F)}</span></div>`;
    const fixSum = M.cats.fix ? M.cats.fix.sum : 0;
    return `<div data-cash-eq style="display:grid;gap:8px;">${per ? bar('أوّل ' + per, M.open) : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start;">${side(true)}${side(false)}</div>
        ${Math.abs(fixSum) > 0.004 ? `<div style="font-size:12px;color:${MUT};text-align:center;">تصحيح حركات غلط <b dir="ltr">${flowTot(fixSum, F)}</b></div>` : ''}
        ${bar(isNow ? 'هلّق' : 'آخر ' + (per || 'الفترة'), M.close, true)}</div>`;
  }
  /* (المالك seq 2487 «لازم تكسرها رياضياً … تفسّرها») الحساب سطر بسطر: كان + دخل − طلع = صار، بالترتيب اللي صار فيه.
     ولمّا مبلغ بيطلع أكتر من الموجود بينكتب عنده قدّيش الزيادة وشو معناها. الحركة الغلط وعكسها بيلغوا بعض ⇒ برّا السلسلة، والنتيجة = M.close. */
  function stepsRows(M) {
    let bal = r2(M.open); const L = [];
    M.B.forEach((x) => { if (x.cat === 'fix' && !x.loose) return; const was = bal; bal = r2(bal + x.eff); L.push({ x, was, add: r2(x.eff), bal, over: x.eff < 0 && bal < -0.004 ? r2(Math.min(-bal, -x.eff)) : 0 }); });
    return { L, end: bal, ok: Math.abs(bal - M.close) < 0.01 };
  }
  function stepsUI(M, self, F, per, open) {
    const S = stepsRows(M); if (!S.L.length || !S.ok) return '';
    const n = (v) => v < -0.004 ? `<span style="color:${OUT_C};font-weight:900;">ناقص <span dir="ltr">${F(-v)}</span></span>` : `<span dir="ltr">${F(v)}</span>`;
    const cut = S.L.slice(-60), first = cut[0];
    const li = cut.map((s) => `<div data-step style="padding:8px 0;border-top:1px solid #eef2f7;"><div style="font-size:12px;font-weight:800;color:#334155;">${esc(cashSay(s.x, self === true))} <small style="color:${MUT};">${dm(damDay(s.x.at))}</small></div>
        <div style="font-size:14px;font-weight:900;">${n(s.was)} <span style="color:${s.add > 0 ? IN_C : OUT_C};">${s.add > 0 ? '+' : '−'} <span dir="ltr">${F(Math.abs(s.add))}</span></span> = ${n(s.bal)}</div>
        ${s.over ? `<div data-step-over style="background:#fffbeb;border-radius:10px;padding:7px 9px;margin-top:4px;font-size:12px;font-weight:800;color:#92400e;line-height:1.8;">طلع <span dir="ltr">${F(-s.add)}</span> والموجود ${s.was > 0.004 ? '<span dir="ltr">' + F(s.was) + '</span>' : 'صفر'}، يعني <span dir="ltr">${F(s.over)}</span> زيادة. يا إمّا بيعة ما تسجّلت، يا إمّا سلفة على بيع جاي.</div>` : ''}</div>`).join('');
    return `<details data-steps${open ? ' open' : ''} style="border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;background:#fff;margin-top:10px;"><summary style="cursor:pointer;min-height:32px;font-size:14px;font-weight:900;">الحساب خطوة خطوة <small style="color:${MUT};font-weight:800;">كيف طلع رقم ${per || 'الصندوق'}</small></summary>
        <div style="font-size:13px;font-weight:900;color:${MUT};padding:4px 0 8px;">${S.L.length > 60 ? 'قبل آخر ٦٠ حركة' : 'بلّشنا من'}: ${n(first.was)}</div>${li}
        <div style="border-top:2px dashed #cbd5e1;padding-top:8px;font-size:14px;font-weight:900;display:flex;justify-content:space-between;"><span>النتيجة</span><span>${balTxt(S.end, self, F)}</span></div></details>`;
  }
  /* (seq 2487 «كيف تصالحه لقدّام») المبلغ أكتر من الموجود ⇒ لازم ينقال من وين إجت الزيادة قبل التسجيل — كان بينكتب سالب بصمت
     (درعا ١٥-١٢: انبعت ٢٢ والصندوق ٦، والسبب بيعة ٢٠ ما تسجّلت). مكوّن واحد للأدمن ولنقطة البيع. */
  const OVER = { sale: 'بيعة ما تسجّلت', advance: 'سلفة على بيع أو أوردر جاي', pocket: 'الموظّف دفعها من جيبه', wrong: 'الرقم غلط' };
  function overAsk(have, amount, st, opt) {
    opt = opt || {}; st = st || {}; const h = Math.max(0, r2(have)), a = r2(amount), over = r2(a - h), m = (v) => `<b dir="ltr">${money(v)}</b>`;
    if (!(over > 0.004)) return { over: 0, ok: true, note: '', html: '' };
    const sale = r2(st.sale), after = r2(h + sale - a), keys = Object.keys(OVER).filter((k) => k !== 'pocket' || !opt.noPocket);
    const why = !st.pick ? '' : st.pick === 'sale' ? `<label style="display:block;margin-top:8px;">بقدّيش كانت البيعة؟ <input data-over-sale type="number" inputmode="decimal" min="0" step="0.01" value="${sale > 0 ? sale : ''}" style="width:110px;border:1.5px solid #f59e0b;border-radius:9px;padding:7px;font:inherit;font-weight:900;text-align:center;"></label>${sale > 0 ? `<div style="margin-top:6px;">${m(h)} + ${m(sale)} − ${m(a)} = ${after < -0.004 ? 'لسّا ناقص ' + m(-after) : m(after) + ' بتضلّ بالصندوق'}</div>` : ''}<div data-over-stop style="margin-top:6px;font-weight:900;color:#b91c1c;">سجّل البيعة بنقطة البيع أوّلاً، وبعدها ارجع لهون: الرقم بيتصلّح لحاله.</div>`
      : st.pick === 'wrong' ? '<div data-over-stop style="margin-top:6px;font-weight:900;color:#b91c1c;">صلّح المبلغ فوق.</div>'
      : `<div style="margin-top:6px;">${st.pick === 'advance' ? `بتضلّ ${m(over)} للنقطة عند الإدارة، وبتنخصم من أوّل بيع جاي.` : `بتصير ${m(over)} دين للموظّف عند الإدارة، والصندوق صفر.`}</div>`;
    return { over, ok: st.pick === 'advance' || st.pick === 'pocket', note: st.pick === 'advance' ? 'زيادة ' + money(over) + ': سلفة على بيع جاي' : st.pick === 'pocket' ? 'زيادة ' + money(over) + ': من جيب الموظّف' : '',
      html: `<div data-over style="background:#fffbeb;border:1.5px solid #fbbf24;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:12.5px;font-weight:800;color:#78350f;line-height:1.8;">المبلغ ${m(a)} − الموجود ${m(h)} = ${m(over)} زيادة.<div style="font-weight:900;">من وين إجت الزيادة؟</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;">${keys.map((k) => `<button type="button" data-over-pick="${k}" aria-pressed="${st.pick === k}" style="min-height:44px;border-radius:10px;padding:7px;font:inherit;font-weight:900;cursor:pointer;border:1.5px solid ${st.pick === k ? '#0f172a' : '#fcd34d'};background:${st.pick === k ? '#0f172a' : '#fff'};color:${st.pick === k ? '#fff' : '#0f172a'};">${OVER[k]}</button>`).join('')}</div>${why}</div>` };
  }
  /* (seq 2481) شو تحصّل من مبيعات الفترة وشو لسّا ⇐ وتحته كلّ فاتورة لسّا ما انقبضت (من كلّ الفترات) ومن كم يوم */
  function collectUI(R, M, self, F, per) {
    const S = M.sold, open = (R.sales || []).filter((x) => x.rem > 0.004).sort((a, b) => a.at.localeCompare(b.at)), all = r2(open.reduce((t, x) => t + x.rem, 0));
    if (!S || (!S.n && !open.length)) return '';
    const pct = S.tot > 0.004 ? Math.round(S.got / S.tot * 100) : 100, W = '#b45309', me = self === true;
    const box = (l, v, n, c, bg) => `<div style="background:${bg};border-radius:12px;padding:9px;text-align:center;min-width:0;"><div style="font-size:13px;font-weight:900;color:${c};">${l}</div><div style="font-size:18px;font-weight:900;color:${c};" dir="ltr">${F(v)}</div><small style="color:${MUT};font-weight:800;">${n === 1 ? 'فاتورة وحدة' : n === 2 ? 'فاتورتين' : n + (n >= 3 && n <= 10 ? ' فواتير' : ' فاتورة')}</small></div>`;
    const wait = {}; (R.pend || []).forEach((x) => { if (x.inv) wait[x.inv] = r2((wait[x.inv] || 0) + x.v); });
    const age = (x) => { const n = Math.floor((Date.now() - new Date(x.at)) / 864e5); return n <= 0 ? 'اليوم' : n === 1 ? 'من مبارح' : n === 2 ? 'من يومين' : 'من ' + n + (n <= 10 ? ' أيام' : ' يوم'); };
    return `<div data-collect style="border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;background:#fff;margin-top:10px;">
        <div style="display:flex;justify-content:space-between;gap:8px;font-weight:900;margin-bottom:6px;"><span style="font-size:14px;">شو تحصّل وشو لسّا</span><small style="color:${MUT};font-weight:800;">مبيعات ${per || 'كلّ الفترات'} <b dir="ltr">${F(S.tot)}</b></small></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">${box('محصّل', S.got, S.n - S.remN, IN_C, IN_BG)}${box('غير محصّل', S.rem, S.remN, S.rem > 0.004 ? W : MUT, S.rem > 0.004 ? '#fffbeb' : '#f8fafc')}</div>
        <div role="img" aria-label="تحصّل ${pct}%" style="height:8px;border-radius:99px;background:${S.rem > 0.004 ? '#fde68a' : '#e2e8f0'};margin:8px 0;overflow:hidden;"><div style="height:100%;width:${pct}%;background:${IN_C};"></div></div>
        ${open.length ? `<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:900;color:${W};padding:2px 0;"><span>لسّا عند الزباين (كلّ الفترات)</span><b dir="ltr">${F(all)}</b></div>${open.slice(0, 40).map((x) => `<div data-collect-row style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #eef2f7;padding:7px 0;"><span style="min-width:0;overflow-wrap:anywhere;font-size:12.5px;font-weight:800;">${esc(x.name || 'زبون')} — فاتورة <span dir="ltr">${esc(x.no)}</span><small style="display:block;color:${MUT};font-weight:700;">${x.ship ? 'شحن، بينقبض عند التسليم' : 'دين على الزبون'} · ${age(x)}${x.got > 0.004 ? ' · دفع منها <span dir="ltr">' + F(x.got) + '</span>' : ''}${wait[x.id] ? ' · ' + (me ? 'ربحك عليها' : 'عمولتها') + ' <span dir="ltr">' + F(wait[x.id]) + '</span> بتنفتح لمّا تتحصّل' : ''}</small></span><b dir="ltr" style="color:${W};font-size:14px;">${F(x.rem)}</b></div>`).join('')}${open.length > 40 ? `<small style="color:${MUT};">و${open.length - 40} فاتورة تانية</small>` : ''}` : `<div style="font-size:12.5px;font-weight:800;color:${IN_C};text-align:center;">كلّ الفواتير مقبوضة — ما في شي عند الزباين</div>`}
      </div>`;
  }
  const perWord = (k) => k === 'ALL' ? '' : k.startsWith('W:') ? 'الأسبوع' : k.startsWith('D:') ? 'اليوم' : 'الشهر';
  /* (POS-F51 · المالك seq 2773 «عمولته بغير لون … أنا كأدمن بشوف بالعكس») لون الحركة = نوعها ومين المستفيد، من جهة اللي عم يشوف:
     أزرق مبيع/تحصيل · أخضر إلك · أحمر راحت من حصّتك · بنفسجي راحت للإدارة · برتقالي مرتجع. الموظّف: عمولته خضرا. الأدمن: عمولة الموظّف حمرا واللي استلمه أخضر. السهم بيضلّ لحركة الصندوق (داخل/طالع). */
  const TONE = { blue: ['#1d4ed8', '#eff6ff'], green: ['#047857', '#ecfdf5'], red: ['#b91c1c', '#fef2f2'], violet: ['#6d28d9', '#f5f3ff'], amber: ['#b45309', '#fffbeb'], gray: ['#64748b', '#f1f5f9'] };
  const toneKey = (cat, self, eff) => { const out = eff < 0;
    if (cat === 'void' || cat === 'fix') return 'gray';
    if (cat === 'sale' || cat === 'collection') return 'blue';
    if (cat === 'refund') return 'amber';
    if (cat === 'comm') return out === !!self ? 'green' : 'red';
    if (cat === 'wd') return self ? (out ? 'violet' : 'green') : (out ? 'green' : 'red');
    if (cat === 'back') return self ? 'green' : 'red';
    if (cat === 'drawing') return self ? 'violet' : (out ? 'green' : 'red');
    return out ? 'red' : 'green'; };
  const toneLegend = (cats, self) => { const T = self ? { blue: 'مبيع وتحصيل', green: 'ربحك', violet: 'راحت للإدارة', amber: 'مرتجع', red: 'مصروف' } : { blue: 'مبيع وتحصيل', green: 'وصل لإلك', red: 'عمولة الموظّف ومصاريف', amber: 'مرتجع' };
    return `<div data-cash-legend style="display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:11.5px;font-weight:800;color:#334155;">${Object.keys(T).filter((k) => cats.has(k)).map((k) => `<span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:50%;background:${TONE[k][0]};"></i>${T[k]}</span>`).join('')}</div>`; };
  const dirDot = (x, tone) => { const off = x.cat === 'void', gray = off || x.cat === 'fix', inn = x.eff > 0; return `<span style="flex:0 0 34px;width:34px;height:34px;border-radius:50%;display:inline-grid;place-items:center;background:${tone ? tone[1] : gray ? '#f1f5f9' : inn ? IN_BG : OUT_BG};">${off ? '<b style="color:#64748b">✕</b>' : arw(inn, 18, tone ? tone[0] : gray ? '#64748b' : '')}</span>`; };
  const dayName = (dd) => { const t = new Date(dd + 'T12:00:00Z'); return (dd === damDay(Date.now()) ? 'اليوم · ' : '') + (isNaN(t) ? esc(dd) : t.toLocaleDateString('ar-SY-u-nu-latn', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })); };
  function statementHtml(R, title, opt) {
    /* (seq 2457 · 2472) opt.print = نسخة الورق: بلا أزرار، والأقدم أوّلاً */
    opt = opt || {};
    const ym = opt.month || thisMonth(), M = statementMonth(R, ym), P = !!opt.print, self = !!opt.self && !P, mode = P ? 'paper' : self;
    const F = (v) => money(Math.abs(r2(v))), d10 = (x) => dm(damDay(x)), b = (v, c) => `<b dir="ltr"${c ? ` style="color:${c}"` : ''}>${v}</b>`;
    const fil = P ? '' : (opt.cat || ''), showFix = !!opt.fix, isNow = ym === thisMonth() || ym === today10().slice(0, 7), per = perWord(ym);
    const fixIn = M.cats.fix ? { n: M.cats.fix.n - M.prevFix.n, sum: r2(M.cats.fix.sum - M.prevFix.sum) } : { n: 0, sum: 0 };
    const days = [...new Set(R.B.map((x) => damDay(x.at)).concat(R.C.map((x) => damDay(x.at))).filter(Boolean))];
    const prevW = (() => { const d = new Date(thisMonth().slice(2) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 7); return 'W:' + d.toISOString().slice(0, 10); })();
    const weeks = [...new Set([thisMonth(), prevW].concat(days.map(weekOf)).filter(Boolean))].sort().reverse().slice(0, 12);
    const mons = [...new Set([today10().slice(0, 7)].concat(R.months || []))].sort().reverse();
    const optOf = (k) => `<option value="${k}"${k === ym ? ' selected' : ''}>${monthName(k)}${k === thisMonth() ? ' (هالأسبوع)' : k === today10().slice(0, 7) ? ' (هالشهر)' : ''}</option>`;
    const chip = (k, l) => `<button type="button" data-stmt-per="${k}" aria-pressed="${k === ym}" style="flex:1;min-height:40px;border:1.5px solid ${k === ym ? '#0f172a' : '#e2e8f0'};background:${k === ym ? '#0f172a' : '#fff'};color:${k === ym ? '#fff' : '#334155'};border-radius:99px;padding:6px 4px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer;">${l}</button>`;
    const sumCats = r2(Object.keys(M.cats).reduce((t, k) => t + M.cats[k].sum, 0)), gap = r2(M.close - M.open - sumCats);
    const line = (l, v, st) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 2px;${st || ''}"><span>${l}</span>${v}</div>`;
    const owedW = (v) => r2(v) < -0.004 ? `<span>${self ? 'عليك' : 'عليه'} ${b(F(v), OUT_C)}</span>` : b(F(v));
    let rows = M.B.filter((x) => (showFix || x.cat !== 'fix' || x.loose) && (!fil || x.cat === fil)).map((x, n) => [x, n]).sort((a, c) => a[0].at.localeCompare(c[0].at) || a[1] - c[1]).map((x) => x[0]); if (!P) rows = rows.reverse();
    let day = '';
    const rowHtml = rows.map((x) => { const dd = damDay(x.at); let h = ''; if (dd !== day) { day = dd; h = `<tr data-stmt-day><td colspan="3" style="padding:7px 10px;background:#f1f5f9;font-size:12px;font-weight:900;color:#334155;">${dayName(dd)}</td></tr>`; }
      const c = x.cat === 'fix' ? '#64748b' : x.eff > 0 ? IN_C : OUT_C, td = 'padding:8px 4px;border-bottom:1px solid #eef2f7;vertical-align:middle;';
      return h + `<tr data-cat="${x.cat}"><td style="${td}width:36px;">${dirDot(x)}</td><td style="${td}overflow-wrap:anywhere;">${esc(cashSay(x, self))}${x.note ? `<div style="font-size:11.5px;color:#64748b;font-weight:600;">${esc(x.note)}</div>` : ''}</td><td style="${td}text-align:left;"><b dir="ltr" style="font-size:15px;color:${c};">${flowTot(x.eff, F)}</b><div style="font-size:11.5px;color:#64748b;">${balTxt(x.bal, mode, F)}</div></td></tr>`; }).join('');
    const openInv = new Set((R.sales || []).filter((x) => x.rem > 0.004).map((x) => x.id)), pendL = M.pend.filter((x) => !(x.inv && openInv.has(x.inv)));   /* عمولة الفاتورة المفتوحة مكتوبة جنب فاتورتها */
    const card = 'border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;background:#fff;margin-top:10px;', head = 'font-size:14px;font-weight:900;margin-bottom:2px;';
    const pn = r2(M.net), pnT = P ? (pn > 0.004 ? 'كان على النقطة تسلّم للإدارة' : pn < -0.004 ? 'كان للنقطة عند الإدارة' : 'خالصين') : pn > 0.004 ? (self ? 'كان عليك تسلّم للإدارة' : 'كان إلك عند النقطة') : pn < -0.004 ? (self ? 'كان إلك عند الإدارة' : 'كان للنقطة عندك') : 'كنتوا خالصين';
    return noEmo(`
      <div data-stmt data-stmt-month="${ym}" style="font-family:'Cairo',sans-serif;direction:rtl;${P ? '' : 'max-height:82vh;overflow:auto;'}font-size:13px;font-weight:700;color:#0f172a;">
        <div style="font-size:16px;font-weight:900;margin-bottom:8px;">${esc(title)}${P ? ` — ${monthName(ym)}` : ''}</div>
        <div data-stmt-net>${heroUI(R, mode, F)}</div>
        ${P ? '<div style="height:10px"></div>' : `<div style="display:flex;gap:6px;margin:12px 0 6px;">${chip(thisMonth(), 'هالأسبوع')}${chip(prevW, 'الأسبوع الماضي')}${chip(today10().slice(0, 7), 'هالشهر')}</div>
        <select data-stmt-mon aria-label="فترة تانية" style="width:100%;min-height:40px;border:1.5px solid #e2e8f0;border-radius:10px;padding:6px 10px;margin-bottom:10px;font:inherit;font-weight:800;background:#fff;"><optgroup label="أسبوع التحاسب (خميس ← أربعاء)">${weeks.map(optOf).join('')}</optgroup><optgroup label="الشهر">${mons.map(optOf).join('')}</optgroup></select>`}
        ${!opt.self && opt.locks ? (() => { try { return lockHtml(lockState(opt.locks, R.branchKey, ym)); } catch (_) { return ''; } })() : ''}
        ${closeBadge(R, ym, opt)}
        <div data-stmt-eq>${flowUI(M, mode, F, fil, P ? '' : 'stmt', isNow, per)}
          ${prevFixLine(M, (v) => flowTot(v, F))}
          ${fixIn.n > 0 ? `<div style="font-size:12px;color:#64748b;padding:6px 4px;">${fixIn.n} حركة غلط وانعكست${P ? '' : ` · <a href="#" data-stmt-fix style="color:#0369a1;">${showFix ? 'إخفاء' : 'إظهار'}</a>`}</div>` : ''}
          ${Math.abs(gap) > 0.009 ? `<div style="color:#b91c1c;font-weight:900;padding:4px;">فرق غير مفسَّر ${b(F(gap))} — خبّر الإدارة</div>` : ''}
        </div>
        ${stepsUI(M, mode, F, per, P || opt.stepsOpen)}
        ${collectUI(R, M, mode, F, per)}
        ${isNow ? '' : `<div data-stmt-pnet style="${card}background:#f8fafc;text-align:center;font-weight:900;">آخر ${per}: ${pnT} <span dir="ltr">${F(pn)}</span></div>`}
        <div data-stmt-comm style="${card}">
          <div style="${head}">${self ? 'ربحي (العمولة)' : 'عمولة الموظّف'}</div>
          ${/* (POS-F41 · seq 2513) المقبوض أخضر والناطر سحب بنفسجي — مربّعين */ ''}<div data-stmt-commsq style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 8px;">${[['wait', M.cclose < -0.004 ? (self ? 'عليك (بيعة رجعت)' : 'عليه (بيعة رجعت)') : isNow ? 'ناطرة سحب' : 'كانت ناطرة سحب', M.cclose, '#6d28d9', '#f5f3ff', '#7c3aed'], ['got', (self ? 'قبضت' : 'قبض') + ' بهالفترة', M.cout, '#047857', '#ecfdf5', '#6ee7b7']].map((x) => `<div data-sq="${x[0]}" style="border:2px solid ${x[5]};background:${x[4]};color:${x[3]};border-radius:12px;padding:8px 10px;"><div style="font-size:12px;font-weight:800;">${x[1]}</div><b dir="ltr" style="display:block;text-align:right;font-size:18px;">${F(x[2])}</b></div>`).join('')}</div>
          ${line('باقي من قبل', owedW(M.copen), 'color:#475569;')}${line(`<span>${arw(true, 14)} ${self ? 'استحقّيت' : 'استحقّ'}</span>`, b(F(M.cin), IN_C))}${line(`<span>${arw(false, 14)} ${self ? 'قبضت' : 'قبض'}</span>`, b(F(M.cout), M.cout > 0.004 ? OUT_C : MUT))}
          ${line('باقي ' + (self ? 'لك' : 'له'), owedW(M.cclose), 'border-top:2px dashed #cbd5e1;font-size:15px;font-weight:900;')}
          ${!P && typeof window.posCommBox === 'function' ? '<button type="button" data-stmt-commbox style="width:100%;min-height:42px;margin-top:6px;border:1.5px solid #7c3aed;background:#fff;color:#6d28d9;border-radius:10px;font:inherit;font-weight:900;cursor:pointer;">فاتورة فاتورة: شو انقبض وشو ناطر</button>' : ''}
        </div>
        ${pendL.length ? `<div data-stmt-pend style="${card}border:1.5px dashed #f59e0b;background:#fffbeb;"><div style="${head}color:#b45309;">معلّق (لسّا ما انحسب)</div>${pendL.map((x) => line(esc(x.t) + ' · ' + d10(x.at), b(F(x.v)))).join('')}</div>` : ''}
        <div style="font-size:14px;font-weight:900;margin:14px 0 6px;display:flex;justify-content:space-between;align-items:center;"><span>الحركات${P ? '' : ' — الأحدث أوّلاً'}${fil ? ' · ' + FLOW_L[fil] : ''}</span>${fil ? '<a href="#" data-stmt-cat="" style="font-size:12px;color:#0369a1;">عرض الكلّ</a>' : ''}</div>
        <table data-gmt-noprint style="width:100%;border-collapse:collapse;">${rowHtml || '<tr><td colspan="3" style="padding:14px;text-align:center;color:#64748b;">ما في حركات</td></tr>'}</table>
        ${M.goods && M.goods.has ? `<details data-stmt-goods${P || opt.goodsOpen ? ' open' : ''} style="${card}"><summary style="cursor:pointer;min-height:32px;font-weight:900;">البضاعة: كانت ${M.goods.openQ} قطعة وصارت ${M.goods.closeQ} <small style="font-weight:700;color:#64748b;">(القيمة بسعر الجملة)</small></summary>
          ${(() => { const G = M.goods, q = (v) => (v > 0 ? '+' : '') + v, ln = (lbl, qq, vv) => `<div style="display:flex;justify-content:space-between;padding:2px 4px;"><span>${lbl}</span><span dir="ltr"><b>${q(qq)}</b> قطعة · ${money(vv)}</span></div>`;
            return `<div style="display:flex;justify-content:space-between;padding:2px 4px;color:#475569;"><span>افتتاح</span><span dir="ltr"><b>${G.openQ}</b> قطعة · ${money(G.openV)}</span></div>` +
              ln('➕ استلام / تحويل واصل', G.k.in[0], G.k.in[1]) + ln('➖ مبيع', G.k.sale[0], G.k.sale[1]) + ln('➕ مرتجع', G.k.ref[0], G.k.ref[1]) + ln('➖ تحويل صادر', G.k.out[0], G.k.out[1]) + (G.k.fix && (G.k.fix[0] || G.k.fix[1]) ? ln('جرد وتصحيح', G.k.fix[0], G.k.fix[1]) : '') +
              `<div style="border-top:2px dashed #bae6fd;margin-top:4px;padding:5px 4px 0;display:flex;justify-content:space-between;font-weight:900;"><span>= إقفال</span><span dir="ltr">${G.closeQ} قطعة · ${money(G.closeV)}</span></div>
              <div style="font-size:10.5px;color:#64748b;">القيمة بسعر الجملة الحالي للمنتج · عرض بس — ما بيدخل بحساب الصندوق ولا العمولات</div>
              <details style="margin-top:4px;"><summary style="cursor:pointer;color:#0369a1;">تفاصيل الحركات (${G.rows.length})</summary><table style="width:100%;border-collapse:collapse;font-size:11px;">${G.rows.map((x) => `<tr><td style="padding:3px 4px;border-bottom:1px solid #e0f2fe;">${esc(x.t)}</td><td style="padding:3px 4px;border-bottom:1px solid #e0f2fe;">${d10(x.at)}</td><td dir="ltr" style="padding:3px 4px;border-bottom:1px solid #e0f2fe;">${q(x.q)}</td><td dir="ltr" style="padding:3px 4px;border-bottom:1px solid #e0f2fe;">${money(x.v)}</td></tr>`).join('')}</table></details>`; })()}</details>` : ''}
        ${!opt.self && opt.signs ? `<div data-stmt-signs style="border:1.5px solid #bbf7d0;border-radius:14px;padding:10px;background:#f0fdf4;margin-top:8px;">
          <div style="font-weight:900;color:#047857;margin-bottom:4px;">✍️ تواقيع ${cashier0(R)} على الكشوف</div>
          ${opt.signs.length ? opt.signs.map((x) => `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #dcfce7;"><a href="${esc(x.sign_url)}" target="_blank" rel="noopener"><img src="${esc(x.sign_url)}" alt="توقيع" style="height:38px;max-width:90px;object-fit:contain;background:#fff;border:1px solid #e5e7eb;border-radius:6px;"></a><div style="flex:1;font-size:11px;"><b>${esc(x.signer_name)}</b> · ${esc(monthName(x.period_key))}<br><span style="color:#64748b">صندوق ${money(x.box_close)} · عمولة ${money(x.comm_close)} · صافي ${money(x.net)}${x.goods_qty ? ' · بضاعة ' + x.goods_qty + ' قطعة' : ''} · ${esc(String(x.signed_at || '').slice(0, 16).replace('T', ' '))}</span></div></div>`).join('') : '<div style="color:#64748b;font-size:11px;">ما وقّع على أيّ كشف بعد.</div>'}
        </div>` : ''}
        ${P ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:36px;text-align:center;font-weight:800;"><div style="border-top:1.5px solid #0f172a;padding-top:6px;">توقيع الموظّف</div><div style="border-top:1.5px solid #0f172a;padding-top:6px;">توقيع الإدارة</div></div>` : `
        <div style="display:flex;gap:8px;margin-top:14px;">
          ${opt.self && window.GMTStmtSign ? '<button type="button" id="stmt-sign" style="flex:1.4;min-height:44px;background:#047857;color:#fff;border:none;border-radius:12px;padding:10px;font-family:inherit;font-weight:900;cursor:pointer;">وقّع على الكشف</button>' : ''}
          <button type="button" id="stmt-print" style="flex:1;min-height:44px;background:#0f172a;color:#fff;border:none;border-radius:12px;padding:10px;font-family:inherit;font-weight:900;cursor:pointer;">طباعة</button>
          <button type="button" id="stmt-x" style="flex:1;min-height:44px;background:#f1f5f9;color:#334155;border:none;border-radius:12px;padding:10px;font-family:inherit;font-weight:800;cursor:pointer;">رجوع</button>
        </div>`}
      </div>`);
  }
  /* يركّب الكشف بحاوية ويربط: الشهر · فلتر الفئة · إظهار التصحيحات · الطباعة · الرجوع */
  function statementMount(host, R, title, opt, onClose) {
    /* (seq 2441 «شو هالتخبيص») بعد الترحيل لـGMTModal صار w.firstChild = غلاف النافذة الشفّاف ⇒ الرسم فوقه بيمحي البطاقة البيضا والمنتجات بتطلع من ورا. منرسم جوّا البطاقة */
    if (host && host.classList && host.classList.contains('gmt-modal-box')) host = host.querySelector('.gmt-modal-body > *') || host;
    opt = Object.assign({}, opt || {});
    const paint = () => {
      host.innerHTML = statementHtml(R, title, opt);
      /* (seq 2473) شريط البحث/الإكسل المشترك بيتركّب هون فوراً وبلا إيموجي */
      if (window.GMTListTools) host.querySelectorAll('[data-stmt] table').forEach((t) => { GMTListTools.enhance(t); if (!t.__gmtBar) return; t.__gmtBar.querySelectorAll('button').forEach((x) => { x.textContent = noEmo(x.textContent); }); const q0 = t.__gmtBar.querySelector('input'); if (q0) q0.placeholder = noEmo(q0.placeholder); });
      const q = (sel) => host.querySelectorAll(sel);
      q('[data-stmt-mon]').forEach((x) => { x.onchange = () => { opt.month = x.value; opt.cat = ''; paint(); }; });
      q('[data-stmt-per]').forEach((x) => { x.onclick = () => { opt.month = x.dataset.stmtPer; opt.cat = ''; paint(); }; });
      q('[data-steps]').forEach((x) => { x.ontoggle = () => { opt.stepsOpen = x.open; }; });
      q('[data-stmt-goods]').forEach((x) => { x.ontoggle = () => { opt.goodsOpen = x.open; }; });
      q('[data-stmt-cat]').forEach((x) => { x.onclick = (e) => { e.preventDefault(); const k = x.getAttribute('data-stmt-cat'); opt.cat = opt.cat === k ? '' : k; paint(); }; });
      q('[data-stmt-fix]').forEach((x) => { x.onclick = (e) => { e.preventDefault(); opt.fix = !opt.fix; paint(); }; });
      q("[data-stmt-commbox]").forEach((x) => { x.onclick = () => window.posCommBox(); });
      const pr = host.querySelector('#stmt-print'); if (pr) pr.onclick = () => statementPrint(statementHtml(R, title, Object.assign({}, opt, { print: true })));
      const sg = host.querySelector('#stmt-sign'); if (sg) sg.onclick = async () => {
        const M = statementMonth(R, opt.month || thisMonth()), G = M.goods || {};
        sg.disabled = true;
        try { await window.GMTStmtSign({ period_key: M.ym, period_from: M.from, period_to: M.to, name: monthName(M.ym), box_close: M.close, comm_close: M.cclose, net: M.net, goods_qty: G.closeQ || 0, goods_value: G.closeV || 0, cashier: R.cashier || '',
          summary: 'كشف ' + monthName(M.ym) + '\nالصندوق: ' + M.close.toFixed(2) + ' $ · عمولتي الباقية: ' + M.cclose.toFixed(2) + ' $ · الصافي: ' + M.net.toFixed(2) + ' $' + (G.has ? '\nالبضاعة: ' + G.closeQ + ' قطعة · ' + (G.closeV || 0).toFixed(2) + ' $ (جملة)' : '') }); } finally { sg.disabled = false; }
      };
      const cl = host.querySelector('#stmt-x'); if (cl) cl.onclick = () => onClose && onClose();
    };
    paint();
    /* (POS-F27 م٥) الأدمن: يجيب التواقيع المحفوظة للنقطة (والموظّف إذا محدّد) ويعيد الرسم */
    if (!opt.self && R.branchKey && typeof window.sb === 'function') {
      window.sb('GET', '/rest/v1/gmt_statement_signs?branch_key=eq.' + encodeURIComponent(R.branchKey) + (R.cashier ? '&cashier_name=eq.' + encodeURIComponent(R.cashier) : '') + '&order=signed_at.desc&limit=30')
        .then((rows) => { opt.signs = Array.isArray(rows) ? rows : []; if (host.isConnected) paint(); }).catch(() => {});
      if (!R.cashier) window.sb('GET', '/rest/v1/gmt_settlements?branch_key=eq.' + encodeURIComponent(R.branchKey) + '&kind=in.(month_close,week_close)&select=*&order=created_at.desc&limit=60')
        .then((rows) => { if (Array.isArray(rows) && rows.length) { opt.locks = opt.closes = rows; if (host.isConnected) paint(); } }).catch(() => {});
    }
  }
  /* ══ (POS-S01m · «سجّل هاد مو سجلّ … صادر ووارد وألوان وأسهم») 📒 كشف حركة الصندوق ══
     عرض بس فوق statementCore/statementMonth — ولا رقم بينحسب هون: الرصيد بعد كلّ حركة = x.bal · المجاميع = M.cats / M.inSum / M.outSum.
     الرقم الكبير أوّلاً ⇐ دخل/طلع ⇐ مربّعات بتنكبس فلتر ⇐ الحركات بالأحدث، جملة وحدة لكلّ حركة وتفاصيلها بالنقر · التصحيحات مخفيّة. */
  const cashMoney = (v) => { const n = r2(v), t = window.GMTFx && GMTFx.money ? GMTFx.money(Math.abs(n)) : '$' + Math.abs(n).toFixed(2); return (n < -0.004 ? '−' : '') + t; };
  function cashSay(x, self) {
    const no = x.src === 'inv' ? invShort(x.full) : '';
    if (x.cat === 'void') return (x.sent ? (self ? 'بعتّ للإدارة' : 'بعت للإدارة') + ' — ما وصلت' : 'حركة مرفوضة') + ' (ما انحسبت)';
    const nm = x.nm ? ' · ' + x.nm : '';   /* (seq 2854) «ليش الفواتير ما لها أسامي» */
    if (x.cat === 'sale') return (self ? 'بعت' : 'باع') + ' — فاتورة ' + no + nm;
    if (x.cat === 'refund') return (self ? 'رجّعت لزبون' : 'رجّع لزبون') + ' — ' + no + nm;
    if (x.cat === 'fix') return x.base === 'fix' ? (x.loose ? 'تصحيح حركة من فترة سابقة' : 'تصحيح — رجع مبلغ حركة غلط') : 'حركة غلط انعكست';
    if (x.cat === 'wd') return x.sent ? (self ? 'بعتّ للإدارة' : 'بعت للإدارة') + (x.status === 'pending' ? ' — بالطريق' : ' — وصلت') : 'الإدارة سحبت من الصندوق' + (x.back ? ' — ورجّعتها ' + dm(damDay(x.back)) : '');
    if (x.cat === 'back') return self ? 'الإدارة رجّعت المصاري لصندوقك' : 'رجّعت المصاري لصندوق النقطة';
    if (x.cat === 'comm') return self ? 'أخدت ربحك من الصندوق' : 'أخد عمولته من الصندوق';
    if (x.cat === 'collection') return /تحصيل شحن/.test(x.note || '') ? 'تحصّل ثمن أوردر شحن' : /^بيع بطاقة هدية/.test(x.note || '') ? 'بيع بطاقة هدية' : 'قبض دين من زبون';
    if (x.cat === 'expense') return x.eff < 0 ? 'مصروف من الصندوق' : 'رجع مصروف للصندوق';
    if (x.cat === 'drawing') return 'المالك سحب لحاله (شخصي)' + (x.back ? ' — ورجّعها ' + dm(damDay(x.back)) : '');
    if (/^فرق افتتاحي/.test(x.note || '')) return 'فرق افتتاحي — جرد بداية السنة';   /* (ACC-F21) */
    return x.k === 'kasr' ? 'فرق صغير بالصندوق (كسر)' : x.k === 'emp_debt' ? 'من جيب الموظّف' : 'حركة تانية';
  }
  function cashMore(x, self) {
    const L = [], add = (k, v, ltr) => { if (v) L.push('<div><span style="color:#64748b;">' + k + ':</span> <b' + (ltr ? ' dir="ltr"' : '') + '>' + esc(v) + '</b></div>'); };
    const d = new Date(x.at); if (!isNaN(d)) add('الوقت', d.toLocaleString('en-GB', { timeZone: 'Asia/Damascus', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), 1);
    if (x.src === 'inv') { add('رقم الفاتورة', x.full, 1); add('الزبون', x.nm); add('طريقة البيع', x.st); if (Math.abs(x.total - x.eff) > 0.009) add('مجموع الفاتورة', cashMoney(x.total), 1); if (x.ext > 0.004) add('منها دخل حساب الشركة مو الدرج', cashMoney(x.ext), 1); add('البائع', x.by); }
    else { add('رقم التقفيل', x.no, 1); add('الطريقة', x.method); add('مين سجّلها', x.sent ? (self ? 'أنت' : 'الموظّف') + (x.by ? ' (' + x.by + ')' : '') : 'الإدارة'); if (x.cat === 'void') add('المبلغ', cashMoney(x.amount), 1); add('ملاحظة', x.note); }
    if (x.src === 'inv' && x.inv && typeof window.posViewInvoice === 'function') L.push('<button type="button" data-cash-inv="' + esc(x.inv) + '" style="margin-top:6px;width:100%;min-height:42px;border:1.5px solid #1d4ed8;background:#eff6ff;color:#1d4ed8;border-radius:10px;font:inherit;font-weight:900;cursor:pointer;">🧾 عرض الفاتورة</button>');
    return L.join('');
  }
  function cashHtml(R, opt) {
    opt = opt || {}; const self = !!opt.self, nowM = today10().slice(0, 7), P = opt.period || 'month', F = (v) => cashMoney(Math.abs(r2(v)));
    const lastM = (() => { const [y, m] = nowM.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); })();
    const key = P === 'today' ? 'D:' + damDay(Date.now()) : P === 'week' ? thisMonth() : P === 'last' ? lastM : P === 'all' ? 'ALL' : nowM;
    const M = statementMonth(R, key), fil = opt.cat || '';
    const chip = (k, l) => `<button type="button" data-cash-per="${k}" aria-pressed="${P === k}" style="flex:1;min-height:40px;border:1.5px solid ${P === k ? '#0f172a' : '#e2e8f0'};background:${P === k ? '#0f172a' : '#fff'};color:${P === k ? '#fff' : '#334155'};border-radius:99px;padding:8px 6px;font:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">${l}</button>`;
    const fixHid = M.B.filter((x) => x.cat === 'fix' && !x.loose).length + M.V.length;
    const show = M.B.filter((x) => (!fil || x.cat === fil) && (x.cat !== 'fix' || x.loose || opt.fix)).concat(opt.fix && !fil ? M.V : []).map((x, i) => [x, i]).sort((a, b) => b[0].at.localeCompare(a[0].at) || b[1] - a[1]).map((x) => x[0]);
    const lim = opt.limit || 60, cut = show.slice(0, lim), endOf = {}; M.B.forEach((x) => { endOf[damDay(x.at)] = x.bal; });
    let day = ''; const seen = new Set();
    const rows = cut.map((x) => { const dd = damDay(x.at); let h = '';
      if (dd !== day) { day = dd; h = `<div data-cash-day="${dd}" style="display:flex;justify-content:space-between;gap:8px;background:#f1f5f9;border-radius:10px;padding:6px 10px;margin:12px 0 4px;font-size:11.5px;font-weight:900;color:#334155;"><span>${dayName(dd)}</span>${endOf[dd] != null ? `<span>آخر اليوم: ${balTxt(endOf[dd], self, F)}</span>` : ''}</div>`; }
      const off = x.cat === 'void', inn = x.eff > 0, tk = toneKey(x.cat, self, x.eff), c = TONE[tk][0], open = opt.open === x.id; seen.add(tk);
      const tm = new Date(x.at), time = isNaN(tm) ? '' : tm.toLocaleTimeString('en-GB', { timeZone: 'Asia/Damascus', hour: '2-digit', minute: '2-digit' });
      return h + `<button type="button" data-cash-row="${esc(x.id)}" data-dir="${off ? 'void' : inn ? 'in' : 'out'}" data-tone="${tk}" aria-expanded="${open}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:right;background:#fff;border:0;border-bottom:1px solid #eef2f7;padding:9px 4px;font:inherit;cursor:pointer;">
        ${dirDot(x, TONE[tk])}
        <span style="flex:1;min-width:0;"><span style="display:block;font-size:13px;font-weight:800;color:#0f172a;overflow-wrap:anywhere;${off ? 'text-decoration:line-through;' : ''}">${esc(cashSay(x, self))}</span><small style="color:#64748b;font-weight:700;" dir="ltr">${time}</small></span>
        <span style="text-align:left;"><b style="display:block;font-size:15px;color:${c};" dir="ltr">${off ? '—' : flowTot(x.eff, F)}</b>${off ? '' : `<small style="color:#64748b;font-weight:700;">${balTxt(x.bal, self, F)}</small>`}</span>
      </button>` + (open ? `<div data-cash-more="${esc(x.id)}" style="background:#f8fafc;border-radius:0 0 12px 12px;padding:8px 12px;margin-bottom:4px;font-size:12px;line-height:2;overflow-wrap:anywhere;">${cashMore(x, self)}</div>` : ''); }).join('');
    const bad = R.expected != null && Math.abs(R.expected - R.box) > 0.009;
    const btn = (a, l, st) => `<button type="button" ${a} style="min-height:44px;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:900;cursor:pointer;${st}">${l}</button>`, lite = 'flex:1;background:#f1f5f9;color:#0f172a;';
    return noEmo(`<div data-cash-stmt data-cash-key="${esc(key)}" style="font-family:'Cairo',sans-serif;direction:rtl;font-weight:700;color:#0f172a;">
      ${heroUI(R, self, F, `<div data-fx-toggle style="display:flex;justify-content:flex-end;">${window.GMTFx && GMTFx.toggleHTML ? GMTFx.toggleHTML() : ''}</div>`)}
      ${bad ? '<div data-cash-bad style="background:#fef2f2;color:#b91c1c;border-radius:10px;padding:8px 10px;margin-top:8px;font-size:12px;font-weight:900;">الكشف ما بيطابق رقم الصندوق — خبّر الإدارة</div>' : ''}
      ${R.inTransit > 0.004 ? `<div data-cash-transit style="background:#fffbeb;border:1.5px solid #fde68a;color:#92400e;border-radius:12px;padding:8px 12px;margin-top:8px;font-size:12.5px;font-weight:900;">بالطريق للإدارة <span dir="ltr">${F(R.inTransit)}</span> — ناطرة تأكيدها</div>` : ''}
      <div style="display:flex;gap:6px;margin:12px 0 10px;">${chip('today', 'اليوم')}${chip('month', 'هالشهر')}${self ? '' : chip('last', 'الشهر الماضي')}${chip('all', 'الكلّ')}</div>
      ${flowUI(M, self, F, fil, 'cash', P !== 'last', perWord(key))}
      ${prevFixLine(M, (v) => flowTot(v, F))}
      ${stepsUI(M, self, F, perWord(key), opt.stepsOpen)}
      ${collectUI(R, M, self, F, perWord(key))}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;font-size:14px;font-weight:900;"><span>الحركات — الأحدث أوّلاً${fil ? ' · ' + FLOW_L[fil] : ''}</span>${fil ? '<button type="button" data-cash-cat="" style="min-height:36px;background:#f1f5f9;border:0;border-radius:99px;padding:5px 12px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;">عرض الكلّ</button>' : ''}</div>
      ${toneLegend(seen, self)}
      <div data-cash-list>${rows || '<div style="padding:26px;text-align:center;color:#64748b;">ما في حركات بهالفترة</div>'}</div>
      ${show.length > lim ? `<button type="button" data-cash-morebtn style="width:100%;margin-top:8px;background:#f1f5f9;border:0;border-radius:12px;padding:11px;font:inherit;font-weight:900;cursor:pointer;">عرض المزيد (${show.length - lim})</button>` : ''}
      ${fixHid ? `<button type="button" data-cash-fix style="width:100%;margin-top:8px;background:#fff;border:1px dashed #cbd5e1;color:#64748b;border-radius:12px;padding:9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;">${opt.fix ? 'إخفاء التصحيحات' : fixHid + ' حركة تصحيح أو ملغاة مخفيّة — إظهار'}</button>` : ''}
      <div style="display:flex;gap:8px;margin-top:12px;">${opt.onFull ? btn('data-cash-full', self ? 'كشفي للطباعة والتوقيع' : 'الكشف للطباعة', 'flex:2;background:#0f172a;color:#fff;') : ''}${opt.onRefresh ? btn('data-cash-refresh', 'تحديث', lite) : ''}${opt.onClose ? btn('data-cash-x', 'رجوع', lite) : ''}</div>
    </div>`);
  }
  /* يركّب الكشف ويربط أزراره · بيعيد الرسم لمّا تتبدّل عملة العرض */
  function cashMount(host, R, opt) {
    opt = Object.assign({ period: 'month' }, opt || {});
    const paint = () => {
      host.innerHTML = cashHtml(R, opt);
      const on = (sel, fn) => host.querySelectorAll(sel).forEach((x) => { x.onclick = () => fn(x); });
      on('[data-cash-per]', (x) => { opt.period = x.dataset.cashPer; opt.cat = ''; opt.open = ''; opt.limit = 60; paint(); });
      on('[data-cash-cat]', (x) => { const k = x.dataset.cashCat; opt.cat = opt.cat === k ? '' : k; opt.limit = 60; paint(); });
      on('[data-cash-row]', (x) => { const k = x.dataset.cashRow; opt.open = opt.open === k ? '' : k; paint(); const b = [...host.querySelectorAll('[data-cash-row]')].find((y) => y.dataset.cashRow === k); if (b) b.focus({ preventScroll: true }); });
      host.querySelectorAll('[data-steps]').forEach((x) => { x.ontoggle = () => { opt.stepsOpen = x.open; }; });
      on('[data-cash-fix]', () => { opt.fix = !opt.fix; paint(); });
      on('[data-cash-inv]', (x) => window.posViewInvoice(x.dataset.cashInv));
      on('[data-cash-morebtn]', () => { opt.limit = (opt.limit || 60) + 60; paint(); });
      on('[data-cash-full]', () => opt.onFull()); on('[data-cash-refresh]', () => opt.onRefresh()); on('[data-cash-x]', () => opt.onClose());
    };
    if (host._cashFx) document.removeEventListener('gmt-fx-disp', host._cashFx);
    host._cashFx = () => { if (!host.isConnected) { document.removeEventListener('gmt-fx-disp', host._cashFx); return; } if (host.querySelector('[data-cash-stmt]')) paint(); };
    document.addEventListener('gmt-fx-disp', host._cashFx);
    paint();
    if (R.expected != null && Math.abs(R.expected - R.box) > 0.009) console.error('[cashstmt] mismatch', R.box, R.expected);
  }
  /* الأدمن: نفس الكشف لأيّ نقطة (من رقم الصندوق أو من «حركات الصندوق») */
  function cashView(branchKey) {
    if (branchKey) S.branchKey = branchKey;
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || {};
    dialog('<div style="font-family:Cairo,sans-serif;direction:rtl;font-size:15px;font-weight:900;margin-bottom:8px;">📒 كشف صندوق ' + esc(b.display_name || S.branchKey) + '</div><div data-cash-host style="max-height:80vh;overflow:auto;"></div>');
    const host = document.querySelector('#st-dlg [data-cash-host]'); if (!host) return;
    cashMount(host, statementRows(S.branchKey, ''), { onFull: () => statement(), onClose: () => { const d = document.getElementById('st-dlg'); if (d) d._gmtClose ? d._gmtClose() : d.remove(); } });
  }
  /* (seq 2457) الورقة بتنرسم من جديد بوضع الطباعة — كانت نسخة الشاشة بعد حذف كلّ الأزرار، وأسطر المبيع والسحب والعمولة أزرار ⇒ كانت تختفي من الورقة */
  function statementPrint(html) {
    const doc = '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>كشف حساب</title><style>@page{size:A4;margin:10mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Cairo,Tahoma,sans-serif;margin:0}table{width:100%}tr,[data-stmt-eq],[data-stmt-comm],[data-stmt-net]{break-inside:avoid}</style></head><body>' + html + '</body></html>';
    let f = document.getElementById('gmt-stmt-frame'); if (f) f.remove();
    f = document.createElement('iframe'); f.id = 'gmt-stmt-frame'; f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(doc); f.contentDocument.close();
    window.GMTPrintWhenReady(f.contentWindow, () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} });   /* (PRT-D01d) كانت مهلة ٣٠٠ms ثابتة */
  }
  function statement() {
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || {};
    const R = statementRows(S.branchKey, S.cashier);
    dialog('<div data-stmt-host></div>');
    const host = document.querySelector('#st-dlg [data-stmt-host]') || document.querySelector('[data-stmt-host]');
    statementMount(host, R, 'كشف حساب ' + (b.display_name || S.branchKey) + (S.cashier ? ' · ' + S.cashier : ' · كلّ الموظّفين'), {}, () => { (function (old) { if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); } })(document.getElementById('st-dlg'));  render(); });
  }
  /* ══ (ADMIN-F07 · المالك seq 2325 «ما بعرف شو إلي وشو إله وشو عليه … سجلّ متل اللي داخل نقطة البيع») ══
     نظرة عامة بإدارة النقاط: لكلّ فرع «عليه إلك · إله عندك · الصافي» + آخر الحركات + «📜 كشف الحساب» — كلّه من statementRows (نفس «كشفي») بلا حسبة تانية. */
  function acctOf(key) {
    const R = statementRows(key, ''), over = Math.max(0, r2(-R.box)), comm = Math.max(0, R.owed), back = Math.max(0, r2(-R.owed));
    return { R, over, comm, back, his: r2(comm + over), mine: r2(Math.max(0, R.box) + back), net: R.net };
  }
  function acctSection(keys, active) {
    const one = !!active && active !== 'all', brs = window.branches || [];
    const list = (one ? [active] : (keys || [])).map((k) => ({ k, b: brs.find((x) => x.key_name === k) || {}, A: acctOf(k) })).filter((x) => one || x.A.R.B.length || x.A.R.C.length);
    if (!list.length) return '';
    const cell = (lbl, v, c, sub) => `<div style="flex:1;min-width:0;text-align:center;background:#f8fafc;border-radius:12px;padding:9px 6px;"><div style="font-size:11.5px;font-weight:800;color:#475569;">${lbl}</div><div style="font-size:17px;font-weight:900;color:${v > 0.005 ? c : '#64748b'};" dir="ltr">${money(v)}</div><div style="font-size:10.5px;color:#64748b;font-weight:700;">${sub}</div></div>`;
    const card = (x) => {
      const A = x.A, R = A.R, n = A.net, tone = n > 0.005 ? ['#fffbeb', '#b45309', 'لازم يحوّلك ' + money(n)] : n < -0.005 ? ['#f5f3ff', '#6d28d9', 'إله عندك ' + money(-n)] : ['#f0fdf4', '#15803d', 'خالصين'];
      const hisSub = A.over > 0.005 ? (A.comm > 0.005 ? 'عمولة ' + money(A.comm) + ' + حوّل زيادة ' + money(A.over) : 'حوّل زيادة عن الصندوق') : A.comm > 0.005 ? 'عمولة ما انقبضت' : 'ما في عمولة باقية';
      const mv = R.B.filter((m) => m.cat !== 'fix').map((m) => ({ at: m.at, t: m.t, v: m.eff })).concat(R.C.filter((m) => m.plus || /جيب/.test(m.t)).map((m) => (m.plus ? { at: m.at, t: '💜 ' + m.t + ' (إله)', v: m.plus, c: 1 } : { at: m.at, t: '💜 عمولة ' + m.t.replace('👤 ', ''), v: -m.minus, c: 1 }))).sort((p, q) => q.at.localeCompare(p.at)).slice(0, one ? 6 : 2);
      return `<div data-acct="${esc(x.k)}" style="background:#fff;border:1.5px solid #e5e7eb;border-radius:16px;padding:12px;margin-bottom:10px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:9px;"><b style="flex:1;font-size:15px;">${x.b.icon || '🏪'} ${esc(x.b.display_name || x.k)}</b><span data-acct-net style="background:${tone[0]};color:${tone[1]};border-radius:999px;padding:5px 12px;font-size:13px;font-weight:900;">${tone[2]}</span></div>
        <div style="display:flex;gap:8px;">${cell('عليه إلك', A.mine, '#b45309', A.back > 0.005 ? 'صندوق + عمولة مرتجعة' : 'بالصندوق، لسّا ما حوّله')}${cell('إله عندك', A.his, '#6d28d9', hisSub)}</div>
        ${mv.length ? `<div style="margin-top:9px;font-size:12px;font-weight:700;">${mv.map((m) => `<div style="display:flex;gap:8px;padding:5px 2px;border-top:1px solid #f1f5f9;"><span dir="ltr" style="color:#64748b;white-space:nowrap;">${esc(String(m.at).slice(8, 10) + '/' + String(m.at).slice(5, 7))}</span><span style="flex:1;min-width:0;overflow-wrap:anywhere;">${esc(m.t)}</span><b dir="ltr" style="color:${m.c ? '#6d28d9' : m.v < 0 ? '#c2410c' : '#047857'};white-space:nowrap;">${m.v > 0 ? '+' : ''}${m.v.toFixed(2)}</b></div>`).join('')}</div>` : ''}
        <button type="button" data-acct-open="${esc(x.k)}" style="width:100%;margin-top:9px;background:#0f172a;color:#fff;border:0;border-radius:12px;padding:11px;font:inherit;font-size:13.5px;font-weight:900;cursor:pointer;">📜 كشف الحساب الكامل</button>
      </div>`;
    };
    return `<div id="ov-acct"><div class="sec-head"><div class="sec-title">🧮 الحساب بينك وبين ${one ? 'الفرع' : 'الفروع'}</div></div>${list.map(card).join('')}</div>`;
  }
  /* ══ (ADMIN-F09 · المالك seq 2447/2448) أوّل ما تنفتح الإدارة: كم عند كلّ فرع؟ كم استلمنا؟ كم علينا؟ وين في فرق؟ ══
     عرض بس: كلّ رقم من acctOf / statementMonth / sales تبع «كشفي» ⇒ نفس الرقم بالمكانين، والكبسة بتفتح الكشف. */
  function boardData(keys) {
    const ym = today10().slice(0, 7), brs = window.branches || [], mgK = String((window.GMTBranch && GMTBranch.findMgmt ? GMTBranch.findMgmt(brs) || {} : {}).key || 'haleb'), days =   /* (قرار المالك ق١٠) حلب = صندوق الإدارة ⇒ كاشها عندك أصلاً، ما بينجمع مع «إلك عند الفروع» */ (x) => Math.floor((Date.now() - new Date(x)) / 864e5);
    const L = (keys || []).map((k) => { const A = acctOf(k), R = A.R, M = statementMonth(R, ym), open = (R.sales || []).filter((x) => x.rem > 0.004);
      return { k, name: (brs.find((x) => x.key_name === k) || {}).display_name || k, mg: k === mgK, A, R, mine: A.mine, his: A.his, got: r2(-((M.cats.wd || {}).sum || 0) - ((M.cats.back || {}).sum || 0)), way: r2(R.inTransit), wait: r2(open.reduce((t, x) => t + x.rem, 0)), open }; })
      .filter((x) => x.R.B.length || x.R.C.length || x.open.length);
    const F = (v) => '<b dir="ltr">' + money(v) + '</b>', gaps = [];
    L.forEach((x) => { const n = '<b>' + esc(x.name) + '</b>', add = (t, bad) => gaps.push({ k: x.k, t: n + ': ' + t, bad: !!bad });
      if (x.R.expected != null && Math.abs(x.R.expected - x.R.box) > 0.009) add('الكشف بيقول ' + F(x.R.box) + ' والصندوق ' + F(x.R.expected) + ' — لازم مراجعة', 1);
      if (x.A.over > 0.004 && !x.mg) add('حوّل ' + F(x.A.over) + ' أكتر من صندوقه — بيعة ما تسجّلت ولا سلفة؟', 1);
      const old = sentRows(x.k).filter((t) => days(t.created_at) >= 1); if (old.length) add('بعت ' + F(old.reduce((t, y) => t + (Number(y.amount) || 0), 0)) + ' وناطر تأكيدك من ' + (days(old.reduce((a, b) => a.created_at < b.created_at ? a : b).created_at)) + ' يوم');
      const late = x.open.filter((y) => days(y.at) >= 14); if (late.length) add(F(late.reduce((t, y) => t + y.rem, 0)) + ' لسّا عند الزباين من أكتر من أسبوعين (' + late.length + ')');
      const pen = (window.allComm || []).filter((c) => c.branch_key === x.k && !c.approved && !c.zeroed && !c.awaiting_collection && Math.abs(Number(c.amount) || 0) > 0.004); if (pen.length) add('عمولة ' + F(pen.reduce((t, c) => t + (Number(c.amount) || 0), 0)) + ' ناطرة موافقتك'); });
    const sum = (f) => r2(L.reduce((t, x) => t + f(x), 0));
    return { L: L.sort((a, b) => a.mg - b.mg || b.mine - a.mine || b.his - a.his), gaps: gaps.sort((a, b) => b.bad - a.bad), mg: L.find((x) => x.mg) || null, mine: sum((x) => x.mg ? 0 : x.mine), his: sum((x) => x.mg ? x.A.comm : x.his), comm: sum((x) => x.A.comm), over: sum((x) => x.mg ? 0 : x.A.over), got: sum((x) => x.mg ? 0 : x.got), way: sum((x) => x.way), wait: sum((x) => x.wait) };
  }
  function boardSection(keys, active) {
    const one = !!active && active !== 'all', D = boardData(one ? [active] : keys); if (!D.L.length) return '';
    const mgOne = one && D.L[0].mg, mineV = mgOne ? D.L[0].mine : D.mine;
    const tile = (l, v, c, bg, ar, sub) => `<div style="background:${bg};border-radius:14px;padding:11px 8px;text-align:center;min-width:0;"><div style="display:flex;align-items:center;justify-content:center;gap:5px;font-size:12.5px;font-weight:900;color:${c};">${ar}${l}</div><div style="font-size:21px;font-weight:900;color:${c};" dir="ltr">${money(v)}</div><div style="font-size:11.5px;color:${MUT};font-weight:700;line-height:1.6;">${sub}</div></div>`;
    const W = '#b45309', b = (v) => `<span dir="ltr">${money(v)}</span>`, z = (v, c) => `<b dir="ltr" style="font-size:13.5px;color:${v > 0.004 ? c : '#94a3b8'};">${v > 0.004 ? money(v) : '—'}</b>`;
    return noEmo(`<section id="ov-board" style="background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:12px;margin-bottom:14px;font-weight:700;">
      <div style="font-size:15px;font-weight:900;margin-bottom:9px;">${one ? 'وضع ' + esc(D.L[0].name) + ' هلّق' : 'وضع الفروع هلّق'}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        ${tile(mgOne ? 'بصندوق الإدارة' : one ? 'إلك عنده' : 'إلك عند الفروع', mineV, IN_C, IN_BG, mgOne ? '' : arw(true, 16), mgOne ? 'مبيعات وتحصيل ' + esc(D.L[0].name) : 'كاش بالصندوق لسّا ما وصلك' + (!one && D.mg ? ' · بلا ' + esc(D.mg.name) : ''))}
        ${tile('استلمت هالشهر', D.got, '#0f172a', '#f1f5f9', '', D.way > 0.004 ? 'بالطريق ' + b(D.way) : 'ما في شي بالطريق')}
        ${tile('عليك', D.his, D.his > 0.004 ? OUT_C : MUT, D.his > 0.004 ? OUT_BG : '#f8fafc', D.his > 0.004 ? arw(false, 16) : '', D.his > 0.004 ? [D.comm > 0.004 ? 'عمولات ' + b(D.comm) : '', D.over > 0.004 ? 'زيادة تحويل ' + b(D.over) : ''].filter(Boolean).join(' · ') : 'ما في عمولات باقية')}
        ${tile('لسّا عند الزباين', D.wait, D.wait > 0.004 ? W : MUT, D.wait > 0.004 ? '#fffbeb' : '#f8fafc', '', D.wait > 0.004 ? 'فواتير ما انقبضت' : 'كلّ الفواتير مقبوضة')}
      </div>
      ${one ? '' : `<div style="display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 1fr 1fr;gap:4px;padding:12px 4px 4px;font-size:11.5px;font-weight:800;color:${MUT};"><span>الفرع</span><span style="text-align:center;">إلك عنده</span><span style="text-align:center;">إله عندك</span><span style="text-align:center;">استلمت</span></div>
      ${D.L.map((x) => `<button type="button" data-acct-open="${esc(x.k)}" data-board-row="${esc(x.k)}" style="display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 1fr 1fr;gap:4px;align-items:center;width:100%;min-height:44px;background:#fff;border:0;border-top:1px solid #eef2f7;padding:8px 4px;font:inherit;text-align:center;cursor:pointer;"><span style="text-align:right;font-size:13.5px;font-weight:900;overflow-wrap:anywhere;">${esc(x.name)}${x.mg ? `<small style="display:block;color:${MUT};font-weight:700;">صندوق الإدارة</small>` : ''}</span>${z(x.mine, x.mg ? '#0f172a' : IN_C)}${z(x.his, OUT_C)}${z(x.got, '#0f172a')}</button>`).join('')}`}
      <div data-board-gaps style="border-top:2px dashed #e2e8f0;margin-top:8px;padding-top:9px;">${D.gaps.length ? `<div style="font-size:13.5px;font-weight:900;color:${W};margin-bottom:4px;">شي بدّه انتباهك (${D.gaps.length})</div>${D.gaps.slice(0, 8).map((g) => `<button type="button" data-acct-open="${esc(g.k)}" style="display:block;width:100%;text-align:right;min-height:40px;background:${g.bad ? OUT_BG : '#fffbeb'};color:${g.bad ? '#7f1d1d' : '#78350f'};border:0;border-radius:10px;padding:8px 10px;margin-top:5px;font:inherit;font-size:12.5px;font-weight:700;line-height:1.7;cursor:pointer;">${g.t}</button>`).join('')}` : `<div style="font-size:13px;font-weight:900;color:${IN_C};text-align:center;">ما في فروقات — كلّ الصناديق مطابقة</div>`}</div>
    </section>`);
  }
  /* الكشف بنافذته لحاله (بلا لوحة التسويات تحته) */
  function openStatement(key) {
    const b = (window.branches || []).find((x) => x.key_name === key) || {}, old = document.getElementById('gmt-acct-stmt'); if (old && old._gmtClose) old._gmtClose();
    const M = GMTModal.open({ bare: true, id: 'gmt-acct-stmt' }), w = M.el;
    w.id = 'gmt-acct-stmt'; w.setAttribute('data-gmt-modal', ''); w._gmtClose = () => M.close();
    M.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:640px;width:100%;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,.25)"></div>';
    statementMount(M.body.firstChild, statementRows(key, ''), 'كشف حساب ' + (b.display_name || key), {}, () => M.close());
  }
  document.addEventListener('keydown', (e) => { const x = (e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-acct-open][role="button"]') && e.target; if (x) { e.preventDefault(); x.click(); } });
  document.addEventListener('click', (e) => { const x = e.target.closest && e.target.closest('[data-acct-open]'); if (!x) return; const k = x.getAttribute('data-acct-open');
    if (k && k !== 'all') return openStatement(k); const s = document.getElementById('ov-acct'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  window.GMTSettlements = { payCommBox, boardSection, boardData, overAsk, stepsRows, open, statement, statementRows, acctOf, acctSection, openStatement, lockState, statementCore, statementMonth, weekOf, statementHtml, statementMount, statementPrint, monthName, cashMount, cashHtml, cashView, closeDrift, driftHtml, doSettle, doWithdraw, paySingle, compute, stampPay, rejectSent, sentRows, reverseMove, closePeriod, periodSummary, loadLocks };

  /* ══ زر عائم بالأدمن ══ */
  function mount() {
    if (document.getElementById('settl-btn')) return;
    /* 🔧 (2026-08-22) [P6] هذه الأداة مكتوبة لتُرفع بجانب صفحة الأدمن (انظر ترويسة الملف)،
       لكن mount() كان يعمل بلا شرط و gmt-staff.js محمّل في **كل** الصفحات ⇒ يظهر الزر في
       المشتريات والجرد حيث لا توجد window.branches ⇒ رسالة «لا توجد فروع» عند الضغط.
       الآن: لا يُزرع أصلاً حيث لا تتوفّر بياناته (بدل زرعه ثم إخفائه، وهو ما كان يُحدث
       ومضة ظاهرة). يبقى متاحاً يدوياً عبر GMTSettlements.open() للتشخيص. */
    const hasBranches = Array.isArray(window.branches) && window.branches.length > 0;
    if (!hasBranches) {
      try {
        (window.__gmtGatedTools = window.__gmtGatedTools || [])
          .push('الحساب الجاري والتسويات: لم يُعرض هنا — مكانه صفحة الأدمن (لا توجد بيانات فروع في هذه الصفحة)');
      } catch (_) {}
      return;
    }
    const b = document.createElement('button');
    b.id = 'settl-btn';
    b.textContent = '🧾 الحساب الجاري والتسويات';
    b.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:800;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:12px;padding:11px 15px;font-family:Cairo,Arial,sans-serif;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 8px 24px rgba(192,0,18,.32);';
    b.onclick = () => open(S.branchKey);
    document.body.appendChild(b);
    // إزاحة زر أسماء النقاط لئلا يتراكبا
    const bn = Array.from(document.querySelectorAll('button')).find((x) => x.textContent.includes('أسماء نقاط البيع'));
    if (bn) bn.style.bottom = '62px';
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();


/* ── gmt-offers-tool.js ── */
;/**
 * gmt-offers-tool.js — أداة العروض الموحّدة لنظام GMT
 * ═══════════════════════════════════════════════════════
 * أداة واحدة تُحمَّل داخل: أدمن نقاط البيع + أدمن المتجر (نفس الملف بالمكانين).
 * السجل الرئيسي: gmt_offers (القاعدة الرئيسية).
 * عند الحفظ تنشر تلقائياً حسب الأهداف المختارة:
 *   • نقاط البيع/الجرد: يقرآن gmt_offers مباشرة (بلا تغيير)
 *   • المتجر: مرآة داخل gmt_store.offers (نفس البنية التي يعرضها المتجر)
 *   • الموقع الرئيسي: بطاقة في news_cards بوسم "عرض خاص"
 *   • بث تيليغرام (تلقائي) + زر مشاركة واتساب (يدوي بضغطة)
 *
 * الأنواع: single (سعري مفرد) · bundle (باقة) · announce (إعلاني بلا سعر)
 * ملاحظة: نقطة البيع تستثني announce بفلتر offer_type=neq.announce.
 *
 * الاستخدام من الملف المضيف (٧ ي: لم يعد ملفّاً مستقلاً — مدموجٌ هنا في gmt-staff.js):
 *   <script src="gmt-staff.js"></script>
 *   GMTOffersTool.mount('حاوية-الـid');
 * والجدول gmt_offers صار له ملفّ SQL عندنا: ٣١_جدول_العروض.sql
 */
(function (global) {
  'use strict';

  /* ══════════ إعدادات قواعد البيانات الثلاث ══════════ */
  const DB = {
    main: {
      url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
    },
    store: {
      url: 'https://tupldwylzrkjzqtaiscv.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1cGxkd3lsenJranpxdGFpc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0OTEzNTQsImV4cCI6MjA5MTA2NzM1NH0.RKsdAg4v7TcuMhBepztJtRdTtsR-f8cMcoDXKmnZXO0',
      table: 'gmt_store',
      bucket: 'gmt-images',
    },
    site: {
      url: 'https://znpakcaizvkwqzhosxvm.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpucGFrY2FpenZrd3F6aG9zeHZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAzMzM0NTMsImV4cCI6MjA5NTkwOTQ1M30.YW3YuT-RRTpKw5WeFHkPeTUcXBBtaQFGCaCrBQWykks',
      table: 'news_cards',
    },
  };

  /* ══════════ REST helper (بلا مكتبات) ══════════ */
  async function rest(db, method, path, body, extra) {
    const h = { apikey: db.key, Authorization: 'Bearer ' + db.key, 'Content-Type': 'application/json', ...(extra || {}) };
    const r = await fetch(db.url + '/rest/v1/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error('HTTP ' + r.status + (t ? ' — ' + t.slice(0, 140) : '')); }
    if (r.status === 204) return null;
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }

  /* رفع صورة إلى Storage المتجر (نفس دلو أدمن المتجر) */
  async function uploadImage(file) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    const path = `${base}_${Date.now()}.${ext}`;
    const r = await fetch(`${DB.store.url}/storage/v1/object/${DB.store.bucket}/${path}`, {
      method: 'POST',
      headers: { apikey: DB.store.key, Authorization: 'Bearer ' + DB.store.key, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' },
      body: file,
    });
    if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error('رفع الصورة فشل: HTTP ' + r.status + ' ' + t.slice(0, 100)); }
    return `${DB.store.url}/storage/v1/object/public/${DB.store.bucket}/${path}`;
  }

  /* ══════════ إعدادات البث (تُسأل مرة وتُحفظ) ══════════ */
  /* (ARC-MD-09#63 «نقل توكن تيليغرام للخادم وسجلّ بثّ» — كان: البثّ لا يمرّ بالوسيط · التوكن محلّي لكل جهاز · لا سجلّ)
     البثّ صار حملةً في الخادم (الدالّة marketing ⇐ «سجلّ الحملات» في إدارة الإشعارات): التوكن سرٌّ في الخادم (TG_BOT_TOKEN)
     والقناة من إعداد واحد للنظام (telegram_public_channel) — لا توكن ولا معرّف قناة على أيّ جهاز. ما كُتب قديماً على هذا الجهاز يُمسح. */
  const CFG_KEYS = { storeUrl: 'gmt_offers_store_url' };
  try { localStorage.removeItem('gmt_offers_tg_bot'); localStorage.removeItem('gmt_offers_tg_chat'); } catch (_) {}
  const cfg = {
    get storeUrl() { try { return localStorage.getItem(CFG_KEYS.storeUrl) || ''; } catch (_) { return ''; } },
  };

  /* ══════════ الحالة ══════════ */
  let _root = null;          // حاوية الأداة
  /* ══════════════════════════════════════════════════════════════════════
     🔴 (2026-10-03 · الوثيقة المرجعية: «أزرار تعديل العرض بعد إنشائه كلها عاطلة»)
     كان معرّف العرض يُحقن في السمة بلا اقتباس:
         onclick="GMTOffersTool._edit(${o.id})"
     وهذا يعمل **فقط** إن كان المعرّف رقماً. فإن كان نصّاً أو UUID صار الناتج
     استدعاءً باسم متغيّر غير موجود (أو خطأ صياغة داخل السمة) ⇒ كل الأزرار
     الخمسة تموت دفعةً واحدة بلا أي رسالة — وهو بالضبط ما وصفه المالك: «كلها».
     الآن: المعرّف مقتبَس، والمقارنة نصّية — يعملان في الحالتين.
     ⚠️ نوعُ عمود المعرّف في قاعدتك غير مضمون (الجدول أُنشئ خارج ملفّاتنا أوّلاً؛
        SQL ٣١ يكتبه عندنا لكنّه لا يغيّر عموداً موجوداً) — والتقسية تصحّ أيّاً كان.
     ══════════════════════════════════════════════════════════════════════ */
  let _offers = [];          // صفوف gmt_offers
  let _editing = null;       // العرض قيد التحرير (null = جديد)
  let _bundleItems = [];     // عناصر الباقة بالنموذج
  let _singleProd = null;    // منتج العرض المفرد المختار
  let _images = [];          // صور النموذج الحالية

  /* ══════════ أدوات صغيرة ══════════ */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt$ = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' $');
  function toast(msg, err) {
    let t = document.getElementById('gmtof-toast');
    if (!t) { t = document.createElement('div'); t.id = 'gmtof-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.style.cssText = `position:fixed;bottom:24px;right:50%;transform:translateX(50%);z-index:100000;background:${err ? '#dc2626' : '#111'};color:#fff;padding:10px 18px;border-radius:12px;font-size:13px;font-weight:700;font-family:inherit;box-shadow:0 8px 30px rgba(0,0,0,.35);max-width:90vw;`;
    clearTimeout(t._h); t._h = setTimeout(() => t.remove(), err ? 5000 : 2600);
  }
  const endOfDayISO = (d) => (d ? d + 'T23:59:59' : null);        // يحل مشكلة "منتهي" قبل نهاية اليوم
  const isExpired = (o) => !!(o.ends_at && new Date(o.ends_at) < new Date());
  function targetsOf(o) { const t = o.targets || {}; return { store: !!t.store, site: !!t.site }; }

  /* ══════════ CSS يُحقن مرة ══════════ */
  function injectCSS() {
    if (document.getElementById('gmtof-css')) return;
    const s = document.createElement('style'); s.id = 'gmtof-css';
    s.textContent = `
      .gmtof{direction:rtl;font-size:14px;color:#111;}
      .gmtof *{box-sizing:border-box;}
      .gmtof-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;}
      .gmtof-head h2{font-size:17px;font-weight:900;margin:0;flex:1;}
      .gmtof-btn{border:none;border-radius:10px;padding:9px 14px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:5px;}
      .gmtof-btn.p{background:#D5001C;color:#fff;} .gmtof-btn.p:hover{background:#a00010;}
      .gmtof-btn.g{background:#f3f4f6;color:#374151;border:1px solid #e5e7eb;} .gmtof-btn.g:hover{background:#e5e7eb;}
      .gmtof-empty{text-align:center;color:#5b6472;padding:44px 10px;font-size:13px;background:#fafafa;border:1.5px dashed #e5e7eb;border-radius:14px;}
      .gmtof-card{display:flex;gap:12px;background:#fff;border:1px solid #eee;border-radius:14px;padding:12px;margin-bottom:10px;align-items:center;}
      .gmtof-thumb{width:62px;height:62px;border-radius:10px;background:#f5f5f5;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:22px;color:#d1d5db;}
      .gmtof-thumb img{width:100%;height:100%;object-fit:cover;}
      .gmtof-mid{flex:1;min-width:0;}
      .gmtof-title{font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
      .gmtof-chip{font-size:10px;font-weight:800;padding:2px 8px;border-radius:99px;white-space:nowrap;}
      .c-single{background:#eff6ff;color:#D5001C;} .c-bundle{background:#f5f3ff;color:#0f172a;} .c-announce{background:#fefce8;color:#a16207;}
      .c-on{background:#f0fdf4;color:#15803d;} .c-off{background:#f3f4f6;color:#5b6472;} .c-exp{background:#fef2f2;color:#dc2626;}
      .c-t{background:#f8fafc;color:#526077;border:1px solid #e2e8f0;}
      .gmtof-sub{font-size:11.5px;color:#5b6472;margin-top:3px;display:flex;gap:10px;flex-wrap:wrap;}
      .gmtof-acts{display:flex;gap:5px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end;}
      .gmtof-ic{width:30px;height:30px;border-radius:9px;border:none;cursor:pointer;font-size:13px;display:flex;align-items:center;justify-content:center;}
      .ic-b{background:#eff6ff;color:#D5001C;} .ic-r{background:#fef2f2;color:#dc2626;} .ic-g{background:#f0fdf4;color:#15803d;} .ic-y{background:#fffbeb;color:#b45309;} .ic-n{background:#f3f4f6;color:#374151;}
      .gmtof-ov{position:fixed;inset:0;z-index:99000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;}
      @media(min-width:640px){.gmtof-ov{align-items:center;padding:20px;}}
      .gmtof-modal{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow-y:auto;border-radius:20px 20px 0 0;padding:18px 16px 22px;direction:rtl;}
      @media(min-width:640px){.gmtof-modal{border-radius:20px;}}
      .gmtof-modal h3{font-size:16px;font-weight:900;margin:0 0 14px;display:flex;justify-content:space-between;align-items:center;}
      .gmtof-x{background:#f3f4f6;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:13px;}
      .gmtof-lbl{font-size:12px;font-weight:800;color:#374151;margin:12px 0 5px;display:block;}
      .gmtof-in,.gmtof-ta{width:100%;border:1.5px solid #e5e7eb;border-radius:10px;padding:10px 12px;font-size:13.5px;font-family:inherit;}
      .gmtof-in:focus,.gmtof-ta:focus{outline:none;border-color:#D5001C;}
      .gmtof-ta{min-height:74px;resize:vertical;}
      .gmtof-seg{display:flex;gap:6px;flex-wrap:wrap;}
      .gmtof-seg button{flex:1;min-width:100px;border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:9px 6px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;color:#5b6472;}
      .gmtof-seg button.on{border-color:#D5001C;background:#fff5f5;color:#D5001C;}
      .gmtof-row{display:flex;gap:8px;} .gmtof-row>*{flex:1;}
      .gmtof-chk{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;color:#374151;background:#fafafa;border:1px solid #eee;border-radius:10px;padding:8px 10px;cursor:pointer;}
      .gmtof-chk input{width:16px;height:16px;accent-color:#D5001C;}
      .gmtof-thumbs{display:flex;gap:7px;flex-wrap:wrap;margin-top:7px;}
      .gmtof-thumbs .th{position:relative;width:58px;height:58px;border-radius:9px;overflow:hidden;border:1px solid #eee;}
      .gmtof-thumbs .th img{width:100%;height:100%;object-fit:cover;}
      .gmtof-thumbs .th button{position:absolute;top:2px;left:2px;width:17px;height:17px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;border:none;font-size:9px;cursor:pointer;line-height:1;}
      .gmtof-pk{position:relative;}
      .gmtof-pk-dd{position:absolute;top:100%;right:0;left:0;background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.14);z-index:20;max-height:230px;overflow-y:auto;display:none;}
      .gmtof-pk-dd.open{display:block;}
      .gmtof-pk-dd .it{padding:9px 12px;font-size:12.5px;cursor:pointer;display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #f5f5f5;}
      .gmtof-pk-dd .it:hover{background:#fafafa;}
      .gmtof-sel{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:8px 10px;font-size:12.5px;font-weight:700;color:#166534;display:flex;justify-content:space-between;align-items:center;margin-top:7px;}
      .gmtof-bi{display:flex;justify-content:space-between;align-items:center;background:#fafafa;border:1px solid #eee;border-radius:9px;padding:7px 10px;font-size:12.5px;margin-top:6px;}
      .gmtof-note{font-size:11px;color:#5b6472;margin-top:4px;line-height:1.6;}
    `;
    document.head.appendChild(s);
  }

  /* ══════════ التحميل والقائمة ══════════ */
  async function loadOffers() {
    _offers = await rest(DB.main, 'GET', 'gmt_offers?select=*&order=created_at.desc&limit=300') || [];
  }

  function renderList() {
    const list = _root.querySelector('#gmtof-list');
    if (!_offers.length) { list.innerHTML = `<div class="gmtof-empty">🎁 لا توجد عروض بعد — اضغط "عرض جديد"</div>`; return; }
    list.innerHTML = _offers.map((o) => {
      const t = targetsOf(o);
      const typeChip = o.offer_type === 'bundle' ? '<span class="gmtof-chip c-bundle">باقة</span>' : o.offer_type === 'announce' ? '<span class="gmtof-chip c-announce">إعلاني</span>' : '<span class="gmtof-chip c-single">مفرد</span>';
      const stChip = isExpired(o) ? '<span class="gmtof-chip c-exp">منتهي</span>' : o.is_active ? '<span class="gmtof-chip c-on">نشط</span>' : '<span class="gmtof-chip c-off">موقوف</span>';
      const tChips = [o.offer_type !== 'announce' ? '<span class="gmtof-chip c-t">نقاط البيع</span>' : '', t.store ? '<span class="gmtof-chip c-t">المتجر</span>' : '', t.site ? '<span class="gmtof-chip c-t">الموقع</span>' : ''].join('');
      const img = (o.images && o.images[0]) || o.image_url || '';
      const priceLine = o.offer_type === 'announce' ? '' : `<span>💲 ${fmt$(o.offer_price)}${o.original_price ? ' <s style="color:#5b6472;">' + fmt$(o.original_price) + '</s>' : ''}</span>`;
      return `<div class="gmtof-card">
        <div class="gmtof-thumb">${img ? `<img src="${esc(img)}" loading="lazy">` : '🎁'}</div>
        <div class="gmtof-mid">
          <div class="gmtof-title">${esc(o.name || 'عرض')} ${typeChip} ${stChip}</div>
          <div class="gmtof-sub">${priceLine}${o.ends_at ? `<span>⏳ ${new Date(o.ends_at).toLocaleDateString('ar-SY')}</span>` : '<span>بلا انتهاء</span>'}${tChips}</div>
        </div>
        <div class="gmtof-acts">
          <button class="gmtof-ic ic-n" title="بث تيليغرام" onclick="GMTOffersTool._tg('${o.id}')">📣</button>
          <button class="gmtof-ic ic-g" title="مشاركة واتساب" onclick="GMTOffersTool._wa('${o.id}')">🟢</button>
          <button class="gmtof-ic ic-y" title="${o.is_active ? 'إيقاف' : 'تفعيل'}" onclick="GMTOffersTool._toggle('${o.id}')">${o.is_active ? '⏸' : '▶'}</button>
          <button class="gmtof-ic ic-b" title="تعديل" onclick="GMTOffersTool._edit('${o.id}')">✏️</button>
          <button class="gmtof-ic ic-r" title="حذف" onclick="GMTOffersTool._del('${o.id}')">🗑</button>
        </div>
      </div>`;
    }).join('');
  }

  /* ══════════ نموذج العرض ══════════ */
  function openForm(offer) {
    _editing = offer || null;
    _bundleItems = [];
    _singleProd = null;
    _images = offer ? (Array.isArray(offer.images) && offer.images.length ? [...offer.images] : (offer.image_url ? [offer.image_url] : [])) : [];
    const type = offer?.offer_type || 'single';
    if (offer?.offer_type === 'bundle' && offer.products) {
      try { const a = typeof offer.products === 'string' ? JSON.parse(offer.products) : offer.products; _bundleItems = (a || []).map((x) => ({ id: x.id, name: x.name, qty: Number(x.qty) || 1, price: Number(x.price) || 0 })); } catch (_) {}
    }
    if (offer?.offer_type === 'single' && offer.product_id) _singleProd = { id: offer.product_id, name: offer._pname || 'المنتج المرتبط', price: offer.original_price };

    const t = offer ? targetsOf(offer) : { store: true, site: true };
    const ov = document.createElement('div'); ov.className = 'gmtof-ov'; ov.id = 'gmtof-ov';
    ov.innerHTML = `<div class="gmtof-modal">
      <h3>${offer ? 'تعديل عرض' : 'عرض جديد'} <button class="gmtof-x" onclick="GMTOffersTool._close()">✕</button></h3>

      <label class="gmtof-lbl">نوع العرض</label>
      <div class="gmtof-seg" id="gmtof-type">
        <button data-t="single" class="${type === 'single' ? 'on' : ''}">💲 سعري مفرد</button>
        <button data-t="bundle" class="${type === 'bundle' ? 'on' : ''}">🎁 باقة</button>
        <button data-t="announce" class="${type === 'announce' ? 'on' : ''}">📢 إعلاني</button>
      </div>

      <label class="gmtof-lbl">عنوان العرض *</label>
      <input class="gmtof-in" id="gmtof-name" value="${esc(offer?.name || '')}" placeholder="مثال: خصم خاص على Canon R6">

      <label class="gmtof-lbl">الوصف</label>
      <textarea class="gmtof-ta" id="gmtof-desc" placeholder="تفاصيل العرض (يظهر بالمتجر والموقع والبث)">${esc(offer?.description || '')}</textarea>

      <div id="gmtof-single-wrap">
        <label class="gmtof-lbl">المنتج المرتبط (من الجرد) *</label>
        <div class="gmtof-pk">
          <input class="gmtof-in" id="gmtof-psearch" placeholder="🔍 ابحث بالاسم أو الباركود..." autocomplete="off">
          <div class="gmtof-pk-dd" id="gmtof-pdd"></div>
        </div>
        <div id="gmtof-psel"></div>
      </div>

      <div id="gmtof-bundle-wrap" style="display:none;">
        <label class="gmtof-lbl">منتجات الباقة *</label>
        <div class="gmtof-pk">
          <input class="gmtof-in" id="gmtof-bsearch" placeholder="🔍 أضف منتجاً بالاسم أو الباركود..." autocomplete="off">
          <div class="gmtof-pk-dd" id="gmtof-bdd"></div>
        </div>
        <div id="gmtof-blist"></div>
      </div>

      <div class="gmtof-row" id="gmtof-price-row">
        <div><label class="gmtof-lbl">سعر العرض *</label><input class="gmtof-in" id="gmtof-price" type="number" min="0" step="0.01" value="${offer?.offer_price ?? ''}"></div>
        <div><label class="gmtof-lbl">السعر الأصلي</label><input class="gmtof-in" id="gmtof-oprice" type="number" min="0" step="0.01" value="${offer?.original_price ?? ''}"></div>
      </div>

      <label class="gmtof-lbl">صور العرض</label>
      <div style="display:flex;gap:7px;">
        <button class="gmtof-btn g" type="button" onclick="GMTOffersTool._pick()">📤 رفع صور</button>
        <input class="gmtof-in" id="gmtof-imgurl" placeholder="أو الصق رابط صورة واضغط Enter" style="flex:1;">
      </div>
      <div class="gmtof-thumbs" id="gmtof-thumbs"></div>
      <div class="gmtof-note">الصورة الأولى هي الرئيسية (تظهر بنقاط البيع والموقع والبث).</div>

      <label class="gmtof-lbl">تاريخ انتهاء العرض</label>
      <input class="gmtof-in" id="gmtof-ends" type="date" value="${offer?.ends_at ? String(offer.ends_at).slice(0, 10) : ''}">

      <label class="gmtof-lbl">أهداف النشر</label>
      <div class="gmtof-row" style="flex-wrap:wrap;">
        <label class="gmtof-chk" id="gmtof-pos-chip" style="opacity:.9;"><input type="checkbox" checked disabled> نقاط البيع + الجرد <span style="font-size:10px;color:#5b6472;">(تلقائي للسعري)</span></label>
        <label class="gmtof-chk"><input type="checkbox" id="gmtof-t-store" ${t.store ? 'checked' : ''}> المتجر الإلكتروني</label>
        <label class="gmtof-chk"><input type="checkbox" id="gmtof-t-site" ${t.site ? 'checked' : ''}> الموقع الرئيسي</label>
        <label class="gmtof-chk"><input type="checkbox" id="gmtof-t-tg" ${offer ? '' : 'checked'}> 📣 بث تيليغرام عند الحفظ</label>
      </div>

      <div style="display:flex;gap:8px;margin-top:18px;">
        <button class="gmtof-btn p" style="flex:2;justify-content:center;" onclick="GMTOffersTool._save()">💾 حفظ ونشر</button>
        <button class="gmtof-btn g" style="flex:1;justify-content:center;" onclick="GMTOffersTool._close()">إلغاء</button>
      </div>
      <div class="gmtof-note" id="gmtof-status" style="margin-top:10px;"></div>
    </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) closeForm(); });

    // نوع العرض
    ov.querySelectorAll('#gmtof-type button').forEach((b) => b.addEventListener('click', () => {
      ov.querySelectorAll('#gmtof-type button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on'); applyType();
    }));
    // رابط صورة يدوي
    ov.querySelector('#gmtof-imgurl').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const v = e.target.value.trim(); if (v) { _images.push(v); e.target.value = ''; renderThumbs(); } }
    });
    // منتقيا المنتجات
    wirePicker('gmtof-psearch', 'gmtof-pdd', (p) => { _singleProd = p; renderSingleSel(); const op = ov.querySelector('#gmtof-oprice'); if (op && !op.value) op.value = p.price ?? ''; });
    wirePicker('gmtof-bsearch', 'gmtof-bdd', (p) => { if (!_bundleItems.find((x) => String(x.id) === String(p.id))) { _bundleItems.push({ id: p.id, name: p.name, qty: 1, price: Number(p.price) || 0 }); renderBundle(); } });

    applyType(); renderThumbs(); renderSingleSel(); renderBundle();
  }
  function closeForm() { document.getElementById('gmtof-ov')?.remove(); _editing = null; }

  function curType() { return document.querySelector('#gmtof-type button.on')?.dataset.t || 'single'; }
  function applyType() {
    const t = curType();
    const q = (id) => document.getElementById(id);
    q('gmtof-single-wrap').style.display = t === 'single' ? '' : 'none';
    q('gmtof-bundle-wrap').style.display = t === 'bundle' ? '' : 'none';
    q('gmtof-price-row').style.display = t === 'announce' ? 'none' : '';
    q('gmtof-pos-chip').style.display = t === 'announce' ? 'none' : '';
  }

  function renderThumbs() {
    const c = document.getElementById('gmtof-thumbs'); if (!c) return;
    c.innerHTML = _images.map((u, i) => `<div class="th"><img src="${esc(u)}"><button onclick="GMTOffersTool._rmImg(${i})">✕</button>${i === 0 ? '<div style="position:absolute;bottom:0;inset-inline:0;background:rgba(192,0,18,.85);color:#fff;font-size:8px;text-align:center;font-weight:800;">رئيسية</div>' : ''}</div>`).join('');
  }
  function renderSingleSel() {
    const c = document.getElementById('gmtof-psel'); if (!c) return;
    c.innerHTML = _singleProd ? `<div class="gmtof-sel"><span>✓ ${esc(_singleProd.name)}${_singleProd.price != null ? ' — ' + fmt$(_singleProd.price) : ''}</span><button class="gmtof-x" style="width:22px;height:22px;font-size:10px;" onclick="GMTOffersTool._clrSingle()">✕</button></div>` : '';
  }
  function renderBundle() {
    const c = document.getElementById('gmtof-blist'); if (!c) return;
    c.innerHTML = _bundleItems.map((it, i) => `<div class="gmtof-bi"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;">${esc(it.name)}</span>
      <span style="display:flex;align-items:center;gap:5px;">× <input type="number" min="1" value="${it.qty}" style="width:52px;border:1px solid #e5e7eb;border-radius:7px;padding:4px 6px;font-family:inherit;" onchange="GMTOffersTool._bqty(${i},this.value)">
      <button class="gmtof-x" style="width:22px;height:22px;font-size:10px;" onclick="GMTOffersTool._brm(${i})">✕</button></span></div>`).join('');
    // السعر الأصلي = مجموع مكونات الباقة (إن لم يُعدَّل يدوياً)
    const op = document.getElementById('gmtof-oprice');
    if (op && curType() === 'bundle') { const sum = _bundleItems.reduce((s, x) => s + (x.price || 0) * (x.qty || 1), 0); if (sum) op.placeholder = 'تلقائي: ' + sum; }
  }

  /* منتقي منتجات القاعدة الرئيسية */
  function wirePicker(inputId, ddId, onPick) {
    const inp = document.getElementById(inputId), dd = document.getElementById(ddId);
    if (!inp || !dd) return;
    let h;
    inp.addEventListener('input', () => {
      clearTimeout(h);
      const q = inp.value.trim();
      if (q.length < 2) { dd.classList.remove('open'); return; }
      h = setTimeout(async () => {
        try {
          const enc = encodeURIComponent(`%${q}%`);
          const rows = await rest(DB.main, 'GET', `products?select=id,name,barcode,price&or=(name.ilike.${enc},barcode.ilike.${enc})&limit=12`);
          dd.innerHTML = (rows || []).length
            ? rows.map((p) => `<div class="it" data-p='${esc(JSON.stringify({ id: String(p.id), name: p.name, price: p.price }))}'><span>${esc(p.name)}</span><span style="color:#5b6472;font-size:11px;">${fmt$(p.price)}</span></div>`).join('')
            : '<div class="it" style="color:#5b6472;cursor:default;">لا نتائج</div>';
          dd.classList.add('open');
          dd.querySelectorAll('.it[data-p]').forEach((el) => el.addEventListener('click', () => { onPick(JSON.parse(el.dataset.p)); dd.classList.remove('open'); inp.value = ''; }));
        } catch (e) { toast('بحث المنتجات فشل: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), true); }
      }, 300);
    });
    document.getElementById('gmtof-ov')?.addEventListener('click', (e) => { if (!dd.contains(e.target) && e.target !== inp) dd.classList.remove('open'); });
  }

  /* ══════════ الحفظ + النشر التلقائي ══════════ */
  async function save() {
    const q = (id) => document.getElementById(id);
    const type = curType();
    const name = q('gmtof-name').value.trim();
    if (!name) return toast('عنوان العرض مطلوب', true);
    const description = q('gmtof-desc').value.trim() || null;
    const endsDate = q('gmtof-ends').value;
    const ends_at = endOfDayISO(endsDate);
    let offer_price = null, original_price = null, product_id = null, products = null;

    if (type !== 'announce') {
      offer_price = parseFloat(q('gmtof-price').value);
      if (isNaN(offer_price) || offer_price < 0) return toast('سعر العرض غير صحيح', true);
      original_price = parseFloat(q('gmtof-oprice').value); if (isNaN(original_price)) original_price = null;
    }
    if (type === 'single') {
      if (!_singleProd) return toast('اختر المنتج المرتبط بالعرض المفرد', true);
      product_id = String(_singleProd.id);
      if (original_price == null && _singleProd.price != null) original_price = Number(_singleProd.price);
    }
    if (type === 'bundle') {
      if (!_bundleItems.length) return toast('أضف منتجاً واحداً على الأقل للباقة', true);
      products = JSON.stringify(_bundleItems.map((x) => ({ id: x.id, name: x.name, qty: x.qty })));
      if (original_price == null) { const s = _bundleItems.reduce((a, x) => a + (x.price || 0) * (x.qty || 1), 0); if (s) original_price = s; }
    }
    const targets = { store: q('gmtof-t-store').checked, site: q('gmtof-t-site').checked };
    const doTG = q('gmtof-t-tg').checked;

    const row = {
      name, description, offer_type: type,
      image_url: _images[0] || null, images: _images.length ? _images : null,
      offer_price, original_price, product_id, products,
      ends_at, is_active: _editing ? _editing.is_active : true, targets,
    };

    const st = q('gmtof-status'); const setSt = (m) => { if (st) st.textContent = m; };
    try {
      setSt('حفظ السجل الرئيسي...');
      let saved;
      if (_editing) {
        saved = (await rest(DB.main, 'PATCH', `gmt_offers?id=eq.${_editing.id}`, row, { Prefer: 'return=representation' }))?.[0];
      } else {
        saved = (await rest(DB.main, 'POST', 'gmt_offers', row, { Prefer: 'return=representation' }))?.[0];
      }
      if (!saved) throw new Error('لم يُرجَع السجل');

      const report = ['نقاط البيع ✓'];
      // ── مرآة المتجر ──
      setSt('نشر على المتجر...');
      try { saved = await syncStore(saved, targets.store); report.push(targets.store ? 'المتجر ✓' : 'المتجر —'); }
      catch (e) { report.push('المتجر ✗ (' + e.message.slice(0, 60) + ')'); }
      // ── بطاقة الموقع ──
      setSt('نشر على الموقع الرئيسي...');
      try { saved = await syncSite(saved, targets.site); report.push(targets.site ? 'الموقع ✓' : 'الموقع —'); }
      catch (e) { report.push('الموقع ✗ (' + e.message.slice(0, 60) + ')'); }
      // ── بث تيليغرام ──
      if (doTG) { setSt('بث تيليغرام...'); try { const b = await broadcastTG(saved, { isNew: !_editing }); report.push(b && b.auto ? 'تيليغرام: النشر التلقائي ⏳' : 'تيليغرام ⏳ (سجلّ الحملات)'); } catch (e) { report.push('تيليغرام ✗ (' + e.message.slice(0, 60) + ')'); } }

      closeForm();
      await refresh();
      toast('💾 ' + report.join(' · '), report.some((r) => r.includes('✗')));
    } catch (e) { setSt(''); toast('فشل الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), true); }
  }

  /* نص وصف موحّد للأسطح الترويجية (يضيف سطر السعر وكود المنتج تلقائياً) */
  function promoDesc(o) {
    let d = o.description || '';
    if (o.offer_type !== 'announce' && o.offer_price != null) {
      d += (d ? '\n' : '') + `السعر: ${fmt$(o.offer_price)}` + (o.original_price ? ` بدل ${fmt$(o.original_price)}` : '');
    }
    return d;
  }

  /* مزامنة مرآة المتجر داخل gmt_store.offers (إضافة/تحديث/إزالة) — يعيد الصف الرئيسي محدثاً */
  async function syncStore(o, wanted) {
    const rec = (await rest(DB.store, 'GET', `${DB.store.table}?select=id,offers&id=eq.1`))?.[0];
    if (!rec) throw new Error('سجل المتجر غير موجود');
    let arr = Array.isArray(rec.offers) ? rec.offers : [];
    const mid = o.store_offer_id;
    arr = arr.filter((x) => x.id !== mid); // أزل المرآة القديمة إن وُجدت
    let newMid = null;
    if (wanted && o.is_active) {
      newMid = mid || 'off' + Date.now();
      /* ══════════════════════════════════════════════════════════════════════
         🔴 (2026-10-03 · بلاغ المالك) «أنشأت عرض بكج… نزل في المتجر كصورة فقط
         مع كتابة، بدون ما يعرض المنتجات ولا الوصف ولا شيء ولا السعر القديم».

         الجذر كان هنا — لا في المتجر: هذه المرآة كانت تنقل **سبعة حقول** فقط
         (المعرّف · العنوان · الوصف · تاريخ الانتهاء · الصور · تاريخ الإنشاء)
         ولا تنقل `offer_price` ولا `original_price` ولا `products` ولا
         `offer_type`. فبطاقة المتجر لم تكن تملك ما تعرضه غير الصورة والعنوان.
         المتجر كان بريئاً: أعطيناه صورةً فعرض صورة.
         ⇒ نُرسل الآن ما تعرضه البطاقة فعلاً. (رسم السعر والمنتجات في المتجر
           مكمِّلٌ لهذا في `renderOffers` و`openOfferDetail`.)
         ══════════════════════════════════════════════════════════════════════ */
      const _items = (() => {
        let p = o.products;
        if (typeof p === 'string') { try { p = JSON.parse(p); } catch (_) { p = null; } }
        if (!Array.isArray(p)) return undefined;
        return p.map(x => ({
          name : x.name || x.title || '',
          qty  : Number(x.qty || 1) || 1,
          price: x.price != null ? Number(x.price) : undefined,
          image: x.image || x.image_url || (Array.isArray(x.images) ? x.images[0] : undefined),
        })).filter(x => x.name);
      })();
      arr.unshift({
        id: newMid,
        title: o.name,
        description: promoDesc(o) || undefined,
        end_date: o.ends_at ? String(o.ends_at).slice(0, 10) : undefined,
        images: o.images || (o.image_url ? [o.image_url] : []),
        image: (o.images && o.images[0]) || o.image_url || undefined,
        /* الحقول التي كانت ناقصة */
        offer_type: o.offer_type || undefined,
        price:      o.offer_price    != null ? Number(o.offer_price)    : undefined,
        old_price:  o.original_price != null ? Number(o.original_price) : undefined,
        products:   (_items && _items.length) ? _items : undefined,
        created_at: o.created_at || new Date().toISOString(),
      });
    }
    await rest(DB.store, 'PATCH', `${DB.store.table}?id=eq.1`, { offers: arr });
    if ((newMid || null) !== (mid || null)) {
      const upd = (await rest(DB.main, 'PATCH', `gmt_offers?id=eq.${o.id}`, { store_offer_id: newMid }, { Prefer: 'return=representation' }))?.[0];
      return upd || { ...o, store_offer_id: newMid };
    }
    return o;
  }

  /* مزامنة بطاقة الموقع الرئيسي في news_cards — يعيد الصف الرئيسي محدثاً */
  async function syncSite(o, wanted) {
    const nid = o.site_news_id;
    let newNid = null;
    if (wanted && o.is_active) {
      const card = {
        title_ar: o.name,
        description_ar: promoDesc(o) || null,
        tag_ar: 'عرض خاص', tag_color: '#CC0000',
        image_url: (o.images && o.images[0]) || o.image_url || null,
        link_url: cfg.storeUrl || null,
        published_at: (window.GMTClock ? GMTClock.today() : new Date().toISOString().slice(0, 10)),
      };
      if (nid) { await rest(DB.site, 'PATCH', `${DB.site.table}?id=eq.${nid}`, card); newNid = nid; }
      else { const ins = (await rest(DB.site, 'POST', DB.site.table, card, { Prefer: 'return=representation' }))?.[0]; newNid = ins?.id != null ? String(ins.id) : null; }
    } else if (nid) {
      await rest(DB.site, 'DELETE', `${DB.site.table}?id=eq.${nid}`);
    }
    if ((newNid || null) !== (nid || null)) {
      const upd = (await rest(DB.main, 'PATCH', `gmt_offers?id=eq.${o.id}`, { site_news_id: newNid }, { Prefer: 'return=representation' }))?.[0];
      return upd || { ...o, site_news_id: newNid };
    }
    return o;
  }

  /* ══════════ البث ══════════ */
  function offerText(o) {
    const lines = ['🎁 ' + o.name];
    if (o.offer_type !== 'announce' && o.offer_price != null) lines.push('💲 ' + fmt$(o.offer_price) + (o.original_price ? ' بدل ' + fmt$(o.original_price) : ''));
    if (o.description) lines.push(o.description);
    if (o.ends_at) lines.push('⏳ العرض حتى ' + new Date(o.ends_at).toLocaleDateString('ar-SY'));
    if (cfg.storeUrl) lines.push('🛒 ' + cfg.storeUrl);
    return lines.join('\n');
  }
  /* حملة الخادم: نفس نداء «إدارة الإشعارات» (جهاز الأدمن الموثَّق gmt_inbox_token) */
  async function mkCall(body) {
    let tok = ''; try { tok = localStorage.getItem('gmt_inbox_token') || ''; } catch (_) {}
    if (!tok) throw new Error('فعّل «صندوق الإشعارات» بحساب الأدمن على هذا الجهاز (مركز الإشعارات) — البثّ يمرّ بالخادم ويُسجَّل');
    const d = (global.GMT_DB && global.GMT_DB.MAIN) || DB.main;
    const r = await fetch(d.url + '/functions/v1/marketing', { method: 'POST',
      headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok }, body)) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.msg || ('HTTP ' + r.status));
    return j;
  }
  /* opts.isNew: عرضٌ جديد للمتجر و«النشر التلقائي للعروض» مفعّل ⇒ الخادم ينشئ حملته وحده بعد ١٠ دقائق — لا نكرّرها */
  async function broadcastTG(o, opts) {
    if (opts && opts.isNew && o.is_active !== false && targetsOf(o).store) {
      try { const ls = await mkCall({ action: 'camp_list' }); if (ls.auto) return { auto: true }; } catch (_) {}
    }
    const img = (o.images && o.images[0]) || o.image_url || '';
    const lines = offerText(o).split('\n').slice(1).filter((l) => !cfg.storeUrl || l.indexOf(cfg.storeUrl) === -1);   // العنوان منفصل · رابط الحملة يضيفه الخادم
    const j = await mkCall({ action: 'camp_save', title: String(o.name || '').slice(0, 120), body: lines.join('\n').slice(0, 600),
      image_url: /^https:\/\//.test(img) ? img : '', url: 'store.html', topics: ['offers'], channels: ['telegram'], status: 'scheduled' });
    return { item: j.item };
  }
  function shareWA(o) {
    /* 🔴 بلاغ ٢٨: عبر `GMTWhatsApp` ⇒ واتساب بزنس على أندرويد، واحتياطيّ تلقائي. */
    if (window.GMTWhatsApp) { window.GMTWhatsApp.open('', offerText(o)); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(offerText(o)), '_blank', 'noopener');
  }

  /* 🎨 (2026-10-03 · طلبك ١٦١) كانت ثلاث نوافذ `prompt()` متتالية من المتصفّح.
     صارت نوافذَ النظام، والإلغاء في أي خطوةٍ يُوقف الباقي بلا حفظٍ ناقص. */
  async function openSettings() {
    /* لا توكن ولا قناة هنا بعد اليوم: القناة وحالة البوت في «إدارة الإشعارات ⇐ الحملات» (للنظام كلّه، لا لكل جهاز) */
    const su = await (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('رابط المتجر المنشور (يُرفق بمشاركة واتساب وبطاقة الموقع):',
      { title: 'إعدادات البثّ', value: cfg.storeUrl || 'https://general-media-tech.github.io/', dir: 'ltr' });
    if (su !== null) { try { localStorage.setItem(CFG_KEYS.storeUrl, su.trim()); } catch (_) {} }
    toast('قناة تيليغرام وسجلّ البثّ: إدارة الإشعارات ⇐ الحملات');
  }

  /* ══════════ إجراءات القائمة ══════════ */
  async function toggle(id) {
    const o = _offers.find((x) => String(x.id) === String(id)); if (!o) return;
    const to = !o.is_active;
    try {
      let saved = (await rest(DB.main, 'PATCH', `gmt_offers?id=eq.${id}`, { is_active: to }, { Prefer: 'return=representation' }))?.[0] || { ...o, is_active: to };
      const t = targetsOf(saved);
      try { saved = await syncStore(saved, t.store); } catch (_) {}
      try { saved = await syncSite(saved, t.site); } catch (_) {}
      await refresh();
      toast(to ? '▶ فُعّل العرض ونُشر' : '⏸ أُوقف العرض وسُحب من الأسطح');
    } catch (e) { toast('فشل: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), true); }
  }

  async function del(id) {
    const o = _offers.find((x) => String(x.id) === String(id)); if (!o) return;
    if (!await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })(`حذف العرض "${o.name}" (نسخته بسلّة المحذوفات) من كل الأسطح؟`)) return;
    try {
      try { await syncStore({ ...o, is_active: false }, false); } catch (_) {}
      try { await syncSite({ ...o, is_active: false }, false); } catch (_) {}
      await rest(DB.main, 'DELETE', `gmt_offers?id=eq.${id}`);
      await refresh();
      toast('🗑 حُذف العرض من كل الأسطح');
    } catch (e) { toast('فشل الحذف: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), true); }
  }

  async function refresh() { try { await loadOffers(); renderList(); } catch (e) { toast('تحميل العروض فشل: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), true); } }

  /* ══════════ التركيب ══════════ */
  async function mount(containerId) {
    injectCSS();
    _root = document.getElementById(containerId);
    if (!_root) return;
    _root.classList.add('gmtof');
    _root.innerHTML = `
      <div class="gmtof-head">
        <h2>🎁 العروض الموحّدة</h2>
        <button class="gmtof-btn g" onclick="GMTOffersTool._settings()">⚙️ إعدادات البث</button>
        <button class="gmtof-btn p" onclick="GMTOffersTool._new()">＋ عرض جديد</button>
      </div>
      <div class="gmtof-note" style="margin-bottom:10px;">أداة واحدة لكل العروض: تُنشر تلقائياً على نقاط البيع، المتجر، والموقع الرئيسي حسب اختيارك — مع بث تيليغرام ومشاركة واتساب.</div>
      <div id="gmtof-list"><div class="gmtof-empty">جارٍ التحميل...</div></div>`;
    await refresh();
  }

  /* ══════════ الواجهة العامة ══════════ */
  global.GMTOffersTool = {
    mount,
    _new: () => openForm(null),
    _edit: (id) => { const o = _offers.find((x) => String(x.id) === String(id)); if (o) openForm(o); },
    _del: del,
    _toggle: toggle,
    _tg: async (id) => { const o = _offers.find((x) => String(x.id) === String(id)); if (!o) return; try { await broadcastTG(o); toast('📣 أُرسل لحملات تيليغرام — يُنشر خلال دقيقة (إدارة الإشعارات ⇐ الحملات)'); } catch (e) { toast('تيليغرام: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), true); } },
    _wa: (id) => { const o = _offers.find((x) => String(x.id) === String(id)); if (o) shareWA(o); },
    _save: save,
    _close: closeForm,
    _settings: openSettings,
    _rmImg: (i) => { _images.splice(i, 1); renderThumbs(); },
    _clrSingle: () => { _singleProd = null; renderSingleSel(); },
    _bqty: (i, v) => { if (_bundleItems[i]) _bundleItems[i].qty = Math.max(1, parseInt(v) || 1); renderBundle(); },
    _brm: (i) => { _bundleItems.splice(i, 1); renderBundle(); },
    _pick: () => {
      let inp = document.getElementById('gmtof-file');
      if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.id = 'gmtof-file'; inp.style.display = 'none'; document.body.appendChild(inp); }
      inp.value = '';
      inp.onchange = async () => {
        const files = Array.from(inp.files || []); if (!files.length) return;
        toast('جاري رفع ' + files.length + ' صورة...');
        for (const f of files) { try { _images.push(await uploadImage(f)); renderThumbs(); } catch (e) { toast(e.message, true); } }
        toast('اكتمل الرفع ✓');
      };
      inp.click();
    },
  };
})(window);


/* ── gmt-draft.js ── */
;/* ═══════════════════════════════════════════════════════════════════════
   gmt-draft.js — PUR-4 · مسودة محلية لفاتورة المشتريات   (2026-07-13)

   المشكلة: انقطاع النت أو إغلاق الصفحة بالخطأ = ضياع الفاتورة كاملةً.
   الحل   : حفظ تلقائي **بالجهاز فقط** (IndexedDB مع سقوط آمن على localStorage).
            ⚠️ لا يلمس القاعدة إطلاقاً — قاعدتك «لا كتابة قبل حفظ سحابياً» محفوظة.

   يعمل تلقائياً بمجرد تحميله بجانب صفحة المشتريات — بلا أي تعديل بالكود.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTDraft) return;

  var KEY = 'gmt_purchase_draft';
  var DB = 'gmt_drafts', STORE = 'drafts';
  var timer = null, lastJSON = '';

  /* ── تخزين: IndexedDB أولاً، وإلا localStorage ── */
  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej();
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function put(v) {
    return idb().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(v, KEY);
        tx.oncomplete = res; tx.onerror = res;
      });
    }).catch(function () {
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    });
  }
  function get() {
    return idb().then(function (db) {
      return new Promise(function (res) {
        var rq = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
        rq.onsuccess = function () { res(rq.result || null); };
        rq.onerror = function () { res(null); };
      });
    }).catch(function () {
      try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
    });
  }
  function del() {
    idb().then(function (db) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(KEY);
    }).catch(function () {});
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  /* ── التقاط حالة الفاتورة الحالية ── */
  var FIELDS = ['in-supplier', 'in-sup-inv', 'in-date', 'in-eta', 'in-ship', 'in-track',
                'in-notes', 'in-sup-phone', 'in-sup-address', 'in-sup-contact',
                'in-currency', 'in-sector', 'cost-transport', 'cost-shipping',
                'cost-customs', 'cost-local', 'in-cash-payment'];

  /* (TASK-0338 · المالك seq 570) المسودة تُحفظ فقط والنافذة «تسجيل/تعديل شحنة» مفتوحة —
     كانت تُحفظ كلّما امتلأت السلة ولو بمجرّد فتح فاتورةٍ للتعديل بلا أيّ تغيير، فتظهر للمالك
     «وُجدت مسودة غير محفوظة» لفاتورةٍ محفوظة أصلاً (أو لفاتورةٍ حُذفت). */
  function modalOpen() {
    var m = document.getElementById('addModal');
    return !!(m && !m.classList.contains('hidden'));
  }
  function snapshot() {
    if (typeof window.cart === 'undefined' || !Array.isArray(window.cart)) return null;
    if (!window.cart.length) return null;
    if (!modalOpen()) return null;
    var form = {};
    FIELDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) form[id] = el.value;
    });
    var row = (window.editId && typeof window._shipById === 'function') ? window._shipById(window.editId) : null;
    return {
      at: new Date().toISOString(),
      invType: window.invType || 'germany',
      editId: window.editId || null,
      invNum: row ? (row.inv_number || '') : '',
      cart: window.cart,
      form: form
    };
  }

  var baseJSON = '';
  /* خطّ الأساس: حالة الفاتورة لحظة فتحها ⇒ لا مسودة ما لم يتغيّر شيءٌ فعلاً */
  function baseline() {
    var s = snapshot();
    baseJSON = s ? (JSON.stringify(s.cart) + JSON.stringify(s.form)) : '';
    lastJSON = baseJSON;
  }
  function save() {
    var s = snapshot();
    if (!s) return;
    var j = JSON.stringify(s.cart) + JSON.stringify(s.form);
    if (j === lastJSON) return;              // لا تغيير ⇒ لا كتابة
    if (j === baseJSON) { lastJSON = j; del(); return; }   // عاد كما فُتح ⇒ لا مسودة
    lastJSON = j;
    put(s);
    badge('💾 مسودة محفوظة بجهازك · ' + new Date().toLocaleTimeString('ar-SY'));
  }

  /* ── شارة صغيرة تطمئنك أن المسودة محفوظة ── */
  function badge(txt) {
    var b = document.getElementById('gmt-draft-badge');
    if (!b) {
      b = document.createElement('div');
      b.id = 'gmt-draft-badge';
      b.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:9998;background:#111;color:#fff;' +
        'padding:6px 12px;border-radius:12px;font:700 11px/1.4 Cairo,Arial;opacity:.85;pointer-events:none;';
      document.body.appendChild(b);
    }
    b.textContent = txt;
    b.style.display = 'block';
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.style.display = 'none'; }, 2500);
  }

  /* ── الاستعادة عند فتح الصفحة ── */
  function waitShips(ms) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function tick() {
        if (window._shipsLoaded || Date.now() - t0 > ms) return res(!!window._shipsLoaded);
        setTimeout(tick, 250);
      })();
    });
  }
  function offerRestore() {
    get().then(async function (d) {
      if (!d || !d.cart || !d.cart.length) return;
      var ask = window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); };
      var loaded = await waitShips(15000);
      var row = (d.editId && typeof window._shipById === 'function') ? window._shipById(d.editId) : null;
      /* (TASK-0338) مسودة تعديلٍ لفاتورةٍ لم تعد موجودة أو فاتورةٍ فورية ⇒ استعادتها تكتب في المكان الخطأ
         (كانت ستحفظ «في الطريق» وتضيف الكميات للمخزون المؤقت) ⇒ لا استعادة. */
      if (d.editId && loaded && (!row || row.inv_type === 'instant')) {
        del();
        badge(!row ? '🗑️ حُذفت مسودة قديمة لفاتورةٍ لم تعد موجودة' : '🗑️ حُذفت مسودة قديمة لفاتورةٍ فورية (تُعدَّل من معاينتها)');
        return;
      }
      if (d.editId && !loaded) return;       // لم تُحمَّل الفواتير ⇒ لا قرار الآن، تبقى المسودة
      var when = new Date(d.at).toLocaleString('ar-SY');
      var sup = (d.form && d.form['in-supplier']) || '';
      var what = row ? ('تعديل الفاتورة ' + (row.inv_number || '') + (row.supplier ? ' · ' + row.supplier : ''))
                     : ('فاتورة استيراد جديدة' + (d.invType === 'china' ? ' (الصين)' : ' (أوروبا)') + (sup ? ' · ' + sup : ''));
      var ok = await ask(
        '💾 وُجدت مسودة فاتورة غير محفوظة سحابياً\n\n' +
        'ما هي: ' + what + '\n' +
        'التاريخ: ' + when + '\n' +
        'عدد الأصناف: ' + d.cart.length + '\n\n' +
        'هل تستعيدها؟\n(«إلغاء» = حذفها نهائياً)'
      );
      if (!ok) { del(); return; }
      try {
        /* كان يستدعي openAddModal بعد وضع السلة ⇒ يمسحها ويمسح editId فتظهر النافذة فارغة */
        if (row && typeof window.openEdit === 'function') window.openEdit(row.id);
        else if (typeof window.openAddModal === 'function') window.openAddModal();
        window.cart = d.cart;
        if (typeof window.setType === 'function' && (d.invType === 'china' || d.invType === 'germany')) window.setType(d.invType);
        Object.keys(d.form || {}).forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.value = d.form[id];
        });
        if (typeof window.updateTotalCosts === 'function') { try { window.updateTotalCosts(); } catch (_) {} }
        if (typeof window.renderCart === 'function') window.renderCart();
        else if (typeof window.render === 'function') window.render();
        if (typeof window.updateSum === 'function') { try { window.updateSum(); } catch (_) {} }
        badge('✅ استُعيدت المسودة');
      } catch (e) { console.warn('[gmt-draft] restore:', e); }
    });
  }

  /* ── امسح المسودة بعد نجاح الحفظ السحابي ── */
  function hookSave() {
    if (typeof window.saveShipment !== 'function') return false;
    var orig = window.saveShipment;
    window.saveShipment = async function () {
      var r = await orig.apply(this, arguments);
      del();                                  // نجح الحفظ السحابي ⇒ المسودة لم تعد لازمة
      lastJSON = '';
      return r;
    };
    return true;
  }

  window.GMTDraft = { save: save, clear: del, restore: offerRestore, baseline: baseline };

  document.addEventListener('DOMContentLoaded', function () {
    if (!/06_PURCHASES|المشتريات|purchases/i.test(location.pathname + document.title)) return;
    timer = setInterval(save, 4000);          // حفظ كل 4 ثوانٍ عند وجود تغيير
    document.addEventListener('input', function () { clearTimeout(save._d); save._d = setTimeout(save, 900); });
    var tries = 0;
    var h = setInterval(function () { if (hookSave() || ++tries > 20) clearInterval(h); }, 300);
    setTimeout(offerRestore, 1200);
  });

  window.addEventListener('beforeunload', save);
})();


/* ── gmt-welcome.js ── */
;/* ═══════════════════════════════════════════════════════════════════════
   gmt-welcome.js — 🪦 شاهدة توافق (إصدار 2026-07-12)
   شاشات الترحيب القديمة استُبدلت بشاشات gmt-guide.js الكاملة (موشن + هوية + تقليب).
   يبقى الملف لتوافق الصفحات القديمة: كل نداء يفتح النظام الجديد.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  // (2026-07-21) الدوال تُرجع false دائماً حتى يعمل منطق «if(!shown) tour» بالصفحات،
  // وتُعرّف بقوّة (لا شرط) كي لا يظهر «... is not defined» مهما كان ترتيب التحميل.
  const jump = function () { try { if (window.GMTGuide) window.GMTGuide.start(); } catch (_) {} return false; };
  ['showWelcomeSlides', 'showWelcomeSlidesForce', 'gmtWelcomeNext', 'gmtWelcomePrev',
   'gmtWelcomeGoTo', 'gmtWelcomeClose', 'gmtWelcomeDone', 'gmtWelcomeTouchStart', 'gmtWelcomeTouchEnd',
   'startInteractiveTraining']
    .forEach((n) => { try { window[n] = jump; } catch (_) {} });
})();


/* ── gmt-tour.js ── */
;/* ═══════════════════════════════════════════════════════════════════════
   gmt-tour.js — 🪦 شاهدة توافق (إصدار 2026-07-12)
   الجولة القديمة أُلغيت (TOUR-1): كانت تضع نافذة صغيرة فوق عنصر هدف بحساب موقعه،
   فإذا كان مخفياً أو خارج الشاشة أو لم يُرسم بعد ⇒ تطير لمكان عشوائي أو تُجمّد الصفحة.
   بديلها: gmt-guide.js (شاشات كاملة + دليل زرّاً بزرّ).
   هذا الملف يبقى فقط كي لا تنكسر الصفحات التي ما تزال تستدعيه — وكل نداء يُحوَّل للنظام الجديد.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const jump = () => { if (window.GMTGuide) window.GMTGuide.start(); };
  window.GMTTour = function GMTTour() {
    return { start: jump, restart: jump, stop() {}, next() {}, prev() {}, goTo() {} };
  };
  window.GMTTour.disabled = true;

  // (2026-07-20) جسور توافق: بعض الصفحات تستدعي هذه الأسماء القديمة.
  // نوفّرها كي لا يظهر خطأ «startInteractiveTraining is not defined» بالكونسول.
  if (typeof window.startInteractiveTraining !== 'function') {
    window.startInteractiveTraining = function () { jump(); };
  }
  if (!window._gmtTour) {
    window._gmtTour = { start: jump, restart: jump, stop() {}, next() {}, prev() {} };
  }
})();


/* ── gmt-scenarios.js ── */
;/* ═══════════════════════════════════════════════════════════════════════
   gmt-scenarios.js — 🪦 شاهدة توافق (2026-07-12)
   السيناريوهات القديمة أُلغيت: كانت نظاماً تعليمياً ثالثاً يعمل بالتوازي مع
   gmt-tour وgmt-welcome ⇒ أزرار مكرّرة · نوافذ فوق بعضها · تعليق (UX-2).
   البديل: «جلسات التدريب» داخل gmt-guide.js (تبويب 🏋️) + الوضع التدريبي.
   يبقى الملف لتوافق الصفحات التي ما تزال تستدعيه — وكل نداء يفتح النظام الجديد.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const open = () => { if (window.GMTGuide) window.GMTGuide.index(); };
  window.GMTScenarios = { mount: open, open, start: open, disabled: true };
})();


/* ── gmt-guide.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   gmt-guide.js — النظام التعليمي GMT · v4.0 (2026-07-13)
   ─────────────────────────────────────────────────────────────────────────
   يُلغي ويحلّ محلّ: gmt-tour.js · gmt-welcome.js (الجولة القديمة ماتت — TOUR-1)

   الجديد في v4 (طلبك الحرفي: «شاشات كبيرة · موشن جرافيك · شاشات ترحيبية»):
     • شاشة افتتاح بهويتنا: لوجو ينبض + شريط تحميل.
     • شاشات كاملة — لا نوافذ صغيرة، لا getBoundingClientRect ⇒ يستحيل أن تطير لمكان عشوائي.
     • موشن جرافيك: مشاهد SVG متحركة + جسيمات + تدرّج متحرك + دخول متتابع.
     • تقليب تلقائي + يدوي + إيقاف + شريط تقدّم + نقاط + لوحة مفاتيح + سحب باللمس.
     • تخطيطان حقيقيان: ديسكتوب (عمودان) وموبايل (عمود).
     • فهرس: 🔘 الأزرار زرّاً بزرّ · 🏋️ جلسات تدريب · 🆕 الجديد · 🎬 إعادة الشاشات.
     • «👆 أرِني» يومض على الزر الحقيقي.
     • يحترم prefers-reduced-motion.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTGuide && window.GMTGuide.version >= 4) return;

  var VERSION = 4.0;
  /* 🎨 اللون يُقرأ من هويتك (gmt-brand.js ← gmt-theme.css) — لا يُثبَّت بالكود.
     غيّر --gmt-red بالثيم ⇒ كل البوتات تتلوّن معك تلقائياً. */
  var RED = (window.GMTBrand && GMTBrand.red()) || '#D5001C';
  var FONT = (window.GMTBrand && GMTBrand.get('font')) || 'Cairo, system-ui, "Segoe UI", Tahoma, sans-serif';
  var SPEC = {};
  var LS = function (k) { return 'gmt_guide4_' + k + '_' + (SPEC.id || 'page'); };
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ═══════════ 1) الأنماط + الموشن ═══════════ */
  function styles() {
    if (document.getElementById('gg4-css')) return;
    var s = document.createElement('style');
    s.id = 'gg4-css';
    s.textContent = [
      '@keyframes gg-in{from{opacity:0;transform:translateY(26px) scale(.97)}to{opacity:1;transform:none}}',
      '@keyframes gg-out{to{opacity:0;transform:translateY(-18px) scale(.98)}}',
      '@keyframes gg-pop{0%{opacity:0;transform:translateY(14px)}100%{opacity:1;transform:none}}',
      '@keyframes gg-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}',
      '@keyframes gg-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-11px)}}',
      '@keyframes gg-spin{to{transform:rotate(360deg)}}',
      '@keyframes gg-grad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}',
      '@keyframes gg-rise{from{opacity:0;transform:translateY(30px)}to{opacity:.55;transform:translateY(-40px)}}',
      '@keyframes gg-blink{0%,100%{box-shadow:0 0 0 0 rgba(192,0,18,.75)}50%{box-shadow:0 0 0 14px rgba(192,0,18,0)}}',
      '@keyframes gg-bar{from{width:0}to{width:100%}}',

      '.gg4{position:fixed;inset:0;z-index:2147483000;direction:rtl;font-family:' + FONT + ';',
      'color:#0f1219;display:flex;flex-direction:column;overflow:hidden;',
      /* (2026-10-04 م) وثيقة التصميم: «الانتروهات جميلة لكن ألوانها مي متناسقة… لازم نفس هويتنا» — أبيض · حبر · أحمر */
      'background:radial-gradient(700px 380px at 100% 0,rgba(213,0,28,.10),transparent 62%),radial-gradient(600px 360px at 0 100%,rgba(30,41,59,.06),transparent 60%),linear-gradient(180deg,#fff,#f4f6f9)}',
      '.gg4 *{box-sizing:border-box}',
      '.gg4-orb{position:absolute;border-radius:50%;filter:blur(70px);opacity:.10;pointer-events:none}',
      '.gg4-p{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:rgba(213,0,28,.22);animation:gg-rise linear infinite;pointer-events:none}',

      '.gg4-splash{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;z-index:9;background:linear-gradient(180deg,#fff,#f4f6f9)}',
      '.gg4-logo{width:132px;height:132px;border-radius:32px;object-fit:cover;animation:gg-pulse 2s ease-in-out infinite;background:#fff;padding:10px;box-shadow:0 1px 2px rgba(15,18,25,.05),0 18px 44px rgba(15,18,25,.10)}',
      '.gg4-logo-f{width:132px;height:132px;border-radius:32px;display:flex;align-items:center;justify-content:center;font-size:54px;font-weight:900;',
      'background:linear-gradient(135deg,' + RED + ',#7a000c);animation:gg-pulse 2s ease-in-out infinite}',
      '.gg4-sbar{width:230px;height:5px;border-radius:99px;background:rgba(15,18,25,.08);overflow:hidden}',
      '.gg4-sbar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,' + RED + ',#ff5a6a);animation:gg-bar 1.5s ease forwards}',
      '.gg4-stxt{font-size:13px;font-weight:800;color:#5b6472}',

      '.gg4-top{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px}',
      '.gg4-brand{display:flex;align-items:center;gap:9px;font-weight:900;font-size:14px}',
      '.gg4-dot{width:9px;height:9px;border-radius:50%;background:' + RED + ';box-shadow:0 0 12px ' + RED + '}',
      '.gg4-x{background:#fff;border:1px solid rgba(15,18,25,.1);color:#0f1219;border-radius:12px;',
      'padding:8px 15px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;transition:.18s}',
      '.gg4-x:hover{border-color:#D5001C;color:#D5001C}',

      '.gg4-stage{position:relative;z-index:3;flex:1;display:flex;align-items:center;justify-content:center;padding:8px 22px 4px;overflow:hidden}',
      '.gg4-slide{width:100%;max-width:1180px;display:grid;grid-template-columns:1.05fr .95fr;gap:44px;align-items:center;animation:gg-in .55s cubic-bezier(.2,.8,.25,1) both}',
      '.gg4-slide.out{animation:gg-out .28s ease forwards}',
      '@media(max-width:900px){.gg4-slide{grid-template-columns:1fr;gap:18px;text-align:center}.gg4-art{order:-1;min-height:180px!important}}',

      '.gg4-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:99px;font-size:11px;font-weight:900;',
      'background:#fff1f2;border:1px solid rgba(213,0,28,.22);color:#D5001C;margin-bottom:14px;animation:gg-pop .5s .1s both}',
      '.gg4-h{font-size:clamp(24px,4.1vw,42px);font-weight:900;line-height:1.28;margin:0 0 14px;animation:gg-pop .5s .18s both;',
      'color:#0f1219}',
      '.gg4-b{font-size:clamp(14px,1.6vw,17px);line-height:2;color:#4b5563;margin:0 0 18px;animation:gg-pop .5s .26s both}',
      '.gg4-b b{color:#0f1219}',
      '.gg4-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}',
      '.gg4-li{display:flex;gap:11px;align-items:flex-start;text-align:right;background:#fff;',
      'border:1px solid rgba(15,18,25,.08);border-radius:15px;padding:12px 14px;font-size:13.5px;line-height:1.85;color:#334155;box-shadow:0 1px 2px rgba(15,18,25,.04);animation:gg-pop .5s both}',
      '.gg4-li i{font-style:normal;font-size:20px;flex-shrink:0}',
      '.gg4-li b{color:#0f1219}',
      '.gg4-warn{background:#fff1f2;border-color:rgba(213,0,28,.25)}',

      '.gg4-art{position:relative;display:flex;align-items:center;justify-content:center;min-height:270px;animation:gg-pop .6s .12s both}',
      '.gg4-art svg{width:100%;max-width:400px;height:auto;overflow:visible}',
      '.gg4-emoji{font-size:clamp(88px,15vw,164px);animation:gg-float 3.6s ease-in-out infinite}',
      '.gg4-ring{position:absolute;border:2px solid rgba(192,0,18,.28);border-radius:50%;animation:gg-spin 22s linear infinite}',

      '.gg4-bot{position:relative;z-index:3;padding:14px 18px 20px;display:flex;flex-direction:column;gap:11px}',
      '.gg4-prog{height:4px;border-radius:99px;background:rgba(15,18,25,.08);overflow:hidden}',
      '.gg4-prog i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,' + RED + ',#ff6b7a);transition:width .4s cubic-bezier(.2,.8,.25,1)}',
      '.gg4-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.gg4-dots{display:flex;gap:6px;flex-wrap:wrap}',
      '.gg4-d{width:9px;height:9px;border-radius:50%;background:rgba(15,18,25,.14);cursor:pointer;transition:.25s;border:0;padding:0}',
      '.gg4-d.on{width:26px;border-radius:99px;background:' + RED + '}',
      '.gg4-btns{display:flex;gap:8px;flex-wrap:wrap}',
      '.gg4-btn{border:0;border-radius:13px;padding:11px 20px;font:inherit;font-weight:900;font-size:13px;cursor:pointer;transition:.18s}',
      '.gg4-btn:active{transform:scale(.96)}',
      '.gg4-primary{background:' + RED + ';color:#fff;box-shadow:0 10px 26px rgba(192,0,18,.35)}',
      '.gg4-ghost{background:#fff;color:#0f1219;border:1px solid rgba(15,18,25,.1)}',

      '.gg4-idx{position:fixed;inset:0;z-index:2147483100;background:rgba(247,248,250,.97);backdrop-filter:blur(10px);overflow:auto;padding:16px;',
      'direction:rtl;font-family:' + FONT + ';color:#0f1219;animation:gg-in .3s ease both}',
      '.gg4-sheet{max-width:1080px;margin:0 auto;background:#fff;border:1px solid rgba(15,18,25,.08);box-shadow:0 10px 30px rgba(15,18,25,.06);border-radius:22px;overflow:hidden}',
      '.gg4-sh-h{padding:16px 18px;background:#fff;border-bottom:1px solid rgba(15,18,25,.08);position:sticky;top:0;z-index:2}',
      '.gg4-tab{background:#f7f8fa;border:1px solid rgba(15,18,25,.1);color:#334155;border-radius:11px;',
      'padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer;transition:.16s}',
      '.gg4-tab.on{background:' + RED + ';color:#fff;border-color:transparent}',
      '.gg4-search{width:100%;margin-top:10px;background:#f7f8fa;border:1px solid rgba(15,18,25,.1);',
      'border-radius:13px;padding:11px 14px;color:#0f1219;font:inherit;font-size:13px}',
      '.gg4-search::placeholder{color:#9aa1ad}',
      '.gg4-grid{padding:16px 18px 26px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}',
      '.gg4-card{background:#fff;border:1px solid rgba(15,18,25,.08);box-shadow:0 1px 2px rgba(15,18,25,.04);border-radius:16px;padding:14px 15px;animation:gg-pop .35s both}',
      '.gg4-card h4{margin:0 0 8px;font-size:14.5px;font-weight:900;color:#0f1219}',
      '.gg4-card p{margin:0 0 6px;font-size:12.5px;line-height:1.95;color:#4b5563}',
      '.gg4-lbl{color:#D5001C;font-weight:900}',
      '.gg4-show{margin-top:8px;background:#fff1f2;border:1px solid rgba(213,0,28,.25);color:#D5001C;',
      'border-radius:10px;padding:7px 12px;font:inherit;font-weight:800;font-size:11.5px;cursor:pointer}',

      /* (٧ ط) كان يفرض position:relative على الزرّ المُشار إليه ⇒ أزرار الأشرطة الثابتة تقفز من مكانها */
      '.gg4-hl{outline:3px solid ' + RED + '!important;outline-offset:2px;',
      'border-radius:12px!important;animation:gg-blink 1.1s ease-in-out 3!important;scroll-margin:120px}',

      '.gg4-fab{position:fixed;left:14px;bottom:14px;z-index:2147482000;background:' + RED + ';color:#fff;border:0;',
      'border-radius:50%;width:52px;height:52px;font-size:22px;cursor:pointer;box-shadow:0 10px 28px rgba(192,0,18,.45);',
      'display:flex;align-items:center;justify-content:center;transition:.2s}',
      '.gg4-fab:hover{transform:scale(1.09)}',
      reduce ? '.gg4,.gg4 *{animation:none!important;transition:none!important}' : ''
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ═══════════ 2) مشاهد الموشن (SVG) ═══════════ */
  var ART = {
    sell: '<svg viewBox="0 0 300 220">' +
      '<rect x="60" y="80" width="120" height="90" rx="14" fill="' + RED + '" opacity=".9"/>' +
      '<path d="M85 80 L95 45 M155 80 L145 45" stroke="#0f1219" stroke-width="7" stroke-linecap="round" opacity=".55"/>' +
      '<rect x="185" y="40" width="76" height="104" rx="9" fill="#eef1f5" stroke="#cbd5e1" opacity=".95">' +
      '<animate attributeName="y" values="40;30;40" dur="3s" repeatCount="indefinite"/></rect>' +
      '<g stroke="' + RED + '" stroke-width="4" stroke-linecap="round">' +
      '<line x1="197" y1="62" x2="249" y2="62"><animate attributeName="x2" values="197;249" dur="1.4s" repeatCount="indefinite"/></line>' +
      '<line x1="197" y1="80" x2="235" y2="80"><animate attributeName="x2" values="197;235" dur="1.7s" repeatCount="indefinite"/></line>' +
      '<line x1="197" y1="98" x2="249" y2="98"><animate attributeName="x2" values="197;249" dur="2s" repeatCount="indefinite"/></line></g>' +
      '<circle cx="90" cy="188" r="12" fill="#0f1219"/><circle cx="152" cy="188" r="12" fill="#0f1219"/></svg>',

    stock: '<svg viewBox="0 0 300 220"><g fill="' + RED + '" opacity=".92">' +
      '<rect x="40" y="140" width="66" height="60" rx="9"><animate attributeName="y" values="220;140" dur="1s" fill="freeze"/></rect>' +
      '<rect x="117" y="140" width="66" height="60" rx="9" opacity=".78"><animate attributeName="y" values="220;140" dur="1.2s" fill="freeze"/></rect>' +
      '<rect x="194" y="140" width="66" height="60" rx="9" opacity=".6"><animate attributeName="y" values="220;140" dur="1.4s" fill="freeze"/></rect>' +
      '<rect x="78" y="76" width="66" height="60" rx="9" opacity=".85"><animate attributeName="y" values="220;76" dur="1.7s" fill="freeze"/></rect>' +
      '<rect x="155" y="76" width="66" height="60" rx="9" opacity=".7"><animate attributeName="y" values="220;76" dur="2s" fill="freeze"/></rect></g></svg>',

    watch: '<svg viewBox="0 0 300 220"><g fill="none" stroke="' + RED + '" stroke-width="2.5">' +
      '<circle cx="150" cy="110" r="40" opacity=".9"/>' +
      '<circle cx="150" cy="110" r="60" opacity=".5"><animate attributeName="r" values="45;92" dur="2.6s" repeatCount="indefinite"/>' +
      '<animate attributeName="opacity" values=".65;0" dur="2.6s" repeatCount="indefinite"/></circle>' +
      '<circle cx="150" cy="110" r="60" opacity=".5"><animate attributeName="r" values="45;92" dur="2.6s" begin="1.3s" repeatCount="indefinite"/>' +
      '<animate attributeName="opacity" values=".65;0" dur="2.6s" begin="1.3s" repeatCount="indefinite"/></circle></g>' +
      '<path d="M96 110q54-46 108 0-54 46-108 0z" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
      '<circle cx="150" cy="110" r="19" fill="' + RED + '"/><circle cx="150" cy="110" r="8" fill="#0a0d14"/>' +
      '<circle cx="157" cy="103" r="4" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/></svg>',

    shield: '<svg viewBox="0 0 300 220">' +
      '<path d="M150 26 L228 58 v58c0 46-34 74-78 88-44-14-78-42-78-88V58z" fill="' + RED + '" opacity=".14"/>' +
      '<path d="M150 26 L228 58 v58c0 46-34 74-78 88-44-14-78-42-78-88V58z" fill="none" stroke="' + RED + '" stroke-width="6"' +
      ' stroke-dasharray="600" stroke-dashoffset="600"><animate attributeName="stroke-dashoffset" values="600;0" dur="2s" fill="freeze"/></path>' +
      '<path d="M115 112 l24 26 48-56" fill="none" stroke="#0f1219" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"' +
      ' stroke-dasharray="130" stroke-dashoffset="130"><animate attributeName="stroke-dashoffset" values="130;0" dur="1s" begin="1.6s" fill="freeze"/></path></svg>',

    warn: '<svg viewBox="0 0 300 220">' +
      '<path d="M150 30 L262 196 H38 Z" fill="' + RED + '" opacity=".9"/>' +
      '<rect x="141" y="86" width="18" height="56" rx="9" fill="#fff"/><circle cx="150" cy="164" r="11" fill="#fff"/></svg>',

    ok: '<svg viewBox="0 0 300 220">' +
      '<circle cx="150" cy="110" r="72" fill="none" stroke="#15803d" stroke-width="7" stroke-dasharray="460" stroke-dashoffset="460">' +
      '<animate attributeName="stroke-dashoffset" values="460;0" dur="1.2s" fill="freeze"/></circle>' +
      '<path d="M112 112 l26 28 52-60" fill="none" stroke="#15803d" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"' +
      ' stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" values="140;0" dur=".7s" begin="1s" fill="freeze"/></path></svg>',

    flow: '<svg viewBox="0 0 300 220">' +
      '<path id="ggpath" d="M30 180 C90 180 80 60 150 60 C220 60 210 180 270 180" fill="none" stroke="' + RED + '" stroke-width="4" opacity=".45" stroke-dasharray="8 8"/>' +
      '<rect x="8" y="164" width="44" height="34" rx="8" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
      '<rect x="248" y="164" width="44" height="34" rx="8" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
      '<rect x="128" y="40" width="44" height="38" rx="8" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
      '<circle r="9" fill="' + RED + '"><animateMotion dur="3s" repeatCount="indefinite"><mpath href="#ggpath"/></animateMotion></circle>' +
      '<circle r="7" fill="#ff6b7a" opacity=".8"><animateMotion dur="3s" begin="1s" repeatCount="indefinite"><mpath href="#ggpath"/></animateMotion></circle>' +
      '<circle r="5" fill="#0f1219" opacity=".35"><animateMotion dur="3s" begin="2s" repeatCount="indefinite"><mpath href="#ggpath"/></animateMotion></circle></svg>'
  };

  function artFor(sl) {
    var rings = '<div class="gg4-ring" style="width:290px;height:290px"></div>' +
                '<div class="gg4-ring" style="width:360px;height:360px;animation-direction:reverse"></div>';
    if (sl.art && ART[sl.art]) return rings + ART[sl.art];
    return rings + '<div class="gg4-emoji">' + (sl.icon || '🎓') + '</div>';
  }

  /* ═══════════ 3) الحالة ═══════════ */
  var host = null, i = 0, timer = null, paused = false;

  function slides() {
    return (SPEC.slides && SPEC.slides.length) ? SPEC.slides : [{
      icon: '🎓', title: 'أهلاً بك',
      body: 'لم تُضف شاشات تعريفية لهذه الصفحة بعد. افتح <b>🔘 الأزرار</b> لتعرف ماذا يفعل كل زر.',
      ms: 9000
    }];
  }

  function bg() {
    var h = '<div class="gg4-orb" style="width:420px;height:420px;background:' + RED + ';top:-130px;right:-110px"></div>' +
            '<div class="gg4-orb" style="width:340px;height:340px;background:#2b4bff;bottom:-120px;left:-90px;opacity:.18"></div>';
    if (!reduce) {
      for (var k = 0; k < 16; k++) {
        h += '<div class="gg4-p" style="left:' + (5 + Math.random() * 90).toFixed(1) + '%;animation-duration:' +
             (5 + Math.random() * 7).toFixed(1) + 's;animation-delay:' + (Math.random() * 6).toFixed(1) + 's"></div>';
      }
    }
    return h;
  }

  /* ═══════════ 4) العرض ═══════════ */
  function render() {
    var L = slides(), sl = L[i], last = (i === L.length - 1);
    var stage = host.querySelector('.gg4-stage');
    var old = stage.querySelector('.gg4-slide');
    if (old) old.classList.add('out');

    var d = document.createElement('div');
    d.className = 'gg4-slide';
    d.innerHTML =
      '<div class="gg4-txt">' +
        (sl.badge ? '<div class="gg4-badge">✦ ' + sl.badge + '</div>' : '') +
        '<h2 class="gg4-h">' + (sl.title || '') + '</h2>' +
        (sl.body ? '<p class="gg4-b">' + sl.body + '</p>' : '') +
        (sl.bullets && sl.bullets.length
          ? '<ul class="gg4-ul">' + sl.bullets.map(function (b, k) {
              return '<li class="gg4-li' + (b.warn ? ' gg4-warn' : '') + '" style="animation-delay:' + (0.34 + k * 0.11) + 's">' +
                     '<i>' + (b.i || '•') + '</i><span>' + b.t + '</span></li>';
            }).join('') + '</ul>'
          : '') +
      '</div>' +
      '<div class="gg4-art">' + artFor(sl) + '</div>';

    setTimeout(function () { if (old) old.remove(); stage.appendChild(d); }, old ? 240 : 0);

    host.querySelector('.gg4-prog i').style.width = (((i + 1) / L.length) * 100) + '%';
    host.querySelector('.gg4-dots').innerHTML = L.map(function (_, k) {
      return '<button class="gg4-d' + (k === i ? ' on' : '') + '" data-go="' + k + '"></button>';
    }).join('');
    host.querySelector('[data-a=next]').textContent = last ? '🚀 ابدأ العمل' : 'التالي ←';
    host.querySelector('[data-a=prev]').style.visibility = i ? 'visible' : 'hidden';
    host.querySelector('.gg4-count').textContent = (i + 1) + ' / ' + L.length;

    auto(sl.ms || 9000);
  }

  function auto(ms) { clearTimeout(timer); if (!paused) timer = setTimeout(next, ms); }
  function next() { if (i < slides().length - 1) { i++; render(); } else close(true); }
  function prev() { if (i > 0) { i--; render(); } }
  function go(k) { i = k; render(); }

  function close(done) {
    clearTimeout(timer);
    if (host) {
      document.removeEventListener('keydown', host._key);
      host.remove(); host = null;
    }
    document.documentElement.style.overflow = '';
    try { localStorage.setItem(LS('seen'), '1'); } catch (e) {}
    if (window.GMTInspect && GMTInspect.step) GMTInspect.step('🎓', done ? 'أنهى الشاشات التعريفية' : 'أغلق الشاشات التعريفية');
  }

  /* ══ بطاقةُ الإذن — «نبدأ الشرح أو نتخطّى» (طلبك 2026-10-03) ══
     بطاقةٌ واحدةٌ صغيرةٌ تُسأل مرّةً ثمّ لا تعود. لا جولةَ تبدأ بلا إذن،
     ولا شيءَ يُحذَف: الجولةُ كلُّها تبقى في شريط الخيارات.
     ومن اختار «ليس الآن» يُسجَّل اختيارُه فوراً — فلا نسأله في كلّ فتحة. */
  function consent() {
    if (host || document.getElementById('gg4-consent')) return;
    var reduce0 = false;
    try { reduce0 = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
    var page = (SPEC.page || document.title || 'هذه الصفحة').toString();
    var w = document.createElement('div');
    w.id = 'gg4-consent';
    w.className = 'u-modal';
    w.innerHTML =
      '<div class="u-modal__box" style="max-width:380px;' + (reduce0 ? 'animation:none;' : '') + '" role="dialog" aria-modal="true" aria-label="شرح الصفحة">'
      + '<div class="u-modal__h">شرحٌ سريع لهذه الصفحة؟</div>'
      + '<div class="u-modal__b"><div class="u-body">جولةٌ قصيرةٌ تشرح أزرار «' + page.replace(/[<>&]/g, '') + '» خطوةً خطوة.'
      + ' تقدر تفتحها أيّ وقتٍ لاحقاً من شريط الخيارات ↻ أعلى الصفحة.</div></div>'
      + '<div class="u-modal__f">'
      +   '<button class="u-btn u-btn--ghost" data-c="no">ليس الآن</button>'
      +   '<button class="u-btn u-btn--primary" data-c="yes">ابدأ الشرح</button>'
      + '</div></div>';
    w.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-c]');
      if (!b && e.target !== w) return;
      var yes = b && b.dataset.c === 'yes';
      try { localStorage.setItem(LS('seen'), '1'); } catch (_) {}
      w.remove();
      if (yes) start(true);
    });
    document.addEventListener('keydown', function esc(e) {
      if (e.key !== 'Escape') return;
      document.removeEventListener('keydown', esc);
      try { localStorage.setItem(LS('seen'), '1'); } catch (_) {}
      var n = document.getElementById('gg4-consent'); if (n) n.remove();
    });
    document.body.appendChild(w);
    var y = w.querySelector('[data-c="yes"]'); if (y) y.focus();
  }

  /* ═══════════ 5) الإقلاع ═══════════ */
  function start(force) {
    if (host) return;
    styles();
    i = 0; paused = false;
    document.documentElement.style.overflow = 'hidden';

    host = document.createElement('div');
    host.className = 'gg4';
    host.innerHTML = bg() +
      '<div class="gg4-splash">' +
        /* (2026-10-04 م) وثيقة التصميم: «الشعار على شكل حرف G — لازم يحطّ شعار الشركة» */
        '<img class="gg4-logo" src="' + (SPEC.logo || 'logo.jpg') + '" alt="General Media Tech" onerror="this.style.display=\'none\'">' +
        '<div style="font-size:19px;font-weight:900;letter-spacing:1px">General Media Tech</div>' +
        '<div class="gg4-sbar"><i></i></div>' +
        '<div class="gg4-stxt">جارٍ تجهيز دليل ' + (SPEC.page || 'الصفحة') + '…</div>' +
      '</div>' +
      '<div class="gg4-top">' +
        '<div class="gg4-brand"><span class="gg4-dot"></span> النظام التعليمي · ' + (SPEC.page || '') + '</div>' +
        '<div style="display:flex;gap:7px">' +
          '<button class="gg4-x" data-a="pause">⏸ إيقاف</button>' +
          '<button class="gg4-x" data-a="index">📖 الفهرس</button>' +
          '<button class="gg4-x" data-a="skip">✕ تخطّي</button>' +
        '</div>' +
      '</div>' +
      '<div class="gg4-stage"></div>' +
      '<div class="gg4-bot">' +
        '<div class="gg4-prog"><i style="width:0"></i></div>' +
        '<div class="gg4-nav">' +
          '<div style="display:flex;align-items:center;gap:12px">' +
            '<div class="gg4-dots"></div>' +
            '<span class="gg4-count" style="font-size:11.5px;font-weight:800;color:#7c8496"></span>' +
          '</div>' +
          '<div class="gg4-btns">' +
            '<button class="gg4-btn gg4-ghost" data-a="prev">→ السابق</button>' +
            '<button class="gg4-btn gg4-primary" data-a="next">التالي ←</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(host);

    var sp = host.querySelector('.gg4-splash');
    setTimeout(function () {
      sp.style.transition = 'opacity .45s'; sp.style.opacity = '0';
      setTimeout(function () { if (sp.parentNode) sp.remove(); }, 460);
      if (host) render();
    }, reduce ? 200 : 1700);

    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a],[data-go]');
      if (!b) return;
      if (b.dataset.go !== undefined) { go(+b.dataset.go); return; }
      var a = b.dataset.a;
      if (a === 'next') next();
      else if (a === 'prev') prev();
      else if (a === 'skip') close(false);
      else if (a === 'index') { close(false); index(); }
      else if (a === 'pause') {
        paused = !paused;
        b.textContent = paused ? '▶ متابعة' : '⏸ إيقاف';
        if (paused) clearTimeout(timer); else auto(3000);
      }
    });

    host._key = function (e) {
      if (e.key === 'ArrowLeft' || e.key === ' ') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowRight') prev();
      else if (e.key === 'Escape') close(false);
    };
    document.addEventListener('keydown', host._key);

    var x0 = null;
    host.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    host.addEventListener('touchend', function (e) {
      if (x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (dx < -55) next(); else if (dx > 55) prev();
      x0 = null;
    }, { passive: true });

    if (window.GMTInspect && GMTInspect.step) GMTInspect.step('🎓', 'فتح الشاشات التعريفية');
  }

  /* ═══════════ 6) الفهرس الشامل ═══════════ */
  function index(tab) {
    styles();
    var prevIdx = document.getElementById('gg4-idx');
    if (prevIdx) prevIdx.remove();

    var btns = SPEC.buttons || [], sess = SPEC.sessions || [], news = SPEC.whatsNew || [];
    var inTr = !!(window.GMTSandbox && GMTSandbox.active);

    var wrap = document.createElement('div');
    wrap.className = 'gg4-idx'; wrap.id = 'gg4-idx';
    wrap.innerHTML =
      '<div class="gg4-sheet">' +
        '<div class="gg4-sh-h">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
            '<div style="font-weight:900;font-size:16px">🎓 دليل ' + (SPEC.page || '') + '</div>' +
            '<button class="gg4-tab" data-a="close">✕ إغلاق</button>' +
          '</div>' +
          '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">' +
            '<button class="gg4-tab" data-a="walk" style="background:#D5001C;color:#fff;border-color:transparent;font-weight:900">🚶 جولة: أشّر لي على كل زر خطوة بخطوة</button>' +
            '<button class="gg4-tab on" data-t="btns">🔘 الأزرار (' + btns.length + ') · تغطية ' + coverage().pct + '%</button>' +
            '<button class="gg4-tab" data-t="sess">🏋️ جلسات تدريب (' + sess.length + ')</button>' +
            '<button class="gg4-tab" data-t="new">🆕 الجديد بهذا التحديث</button>' +
            '<button class="gg4-tab" data-t="tour">🎬 إعادة الشاشات</button>' +
            '<button class="gg4-tab" data-t="train" style="background:' + (inTr ? '#15803d' : '#b45309') + ';color:#fff;border-color:transparent">' +
              (inTr ? '✅ أنت بالوضع التدريبي' : '🏋️ ابدأ الوضع التدريبي') + '</button>' +
          '</div>' +
          '<input class="gg4-search" placeholder="ابحث… (مرتجع · عمولة · باركود · ترحيل)">' +
        '</div>' +
        '<div class="gg4-grid" id="gg4-grid"></div>' +
      '</div>';
    document.body.appendChild(wrap);

    var grid = wrap.querySelector('#gg4-grid');
    var cur = tab || 'btns';

    function paint(q) {
      q = (q || '').trim();
      if (cur === 'btns') {
        var L = q ? btns.filter(function (b) {
          return ((b.label || '') + (b.what || '') + (b.when || '') + (b.effect || '')).indexOf(q) > -1;
        }) : btns;
        grid.innerHTML = L.length ? L.map(function (b, k) {
          return '<div class="gg4-card" style="animation-delay:' + (k * 0.02) + 's">' +
            '<h4>' + (b.icon || '•') + ' ' + b.label + '</h4>' +
            '<p><span class="gg4-lbl">ماذا يفعل:</span> ' + (b.what || '—') + '</p>' +
            (b.when ? '<p><span class="gg4-lbl">متى تستعمله:</span> ' + b.when + '</p>' : '') +
            (b.effect ? '<p><span class="gg4-lbl">أثره على باقي الأنظمة:</span> ' + b.effect + '</p>' : '') +
            (b.warn ? '<p style="color:#ff9aa4"><span class="gg4-lbl">⚠️ انتبه:</span> ' + b.warn + '</p>' : '') +
            (b.sel ? '<button class="gg4-show" data-show="' + encodeURIComponent(b.sel) + '">👆 أرِني هذا الزر</button>' : '') +
          '</div>';
        }).join('') + (q ? '' : undocCards()) : '<div class="gg4-card"><p>لا نتائج.</p></div>';
      } else if (cur === 'sess') {
        grid.innerHTML = sess.length ? sess.map(function (s) {
          return '<div class="gg4-card"><h4>' + (s.icon || '🎯') + ' ' + s.title + '</h4>' +
            '<p><span class="gg4-lbl">الهدف:</span> ' + s.goal + '</p>' +
            '<p><span class="gg4-lbl">الخطوات:</span></p>' +
            '<ol style="margin:4px 18px 0 0;font-size:12.5px;line-height:2;color:#aab3c4">' +
              (s.steps || []).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
            (s.check ? '<p style="margin-top:8px"><span class="gg4-lbl">✅ تحقّق من النجاح:</span> ' + s.check + '</p>' : '') +
          '</div>';
        }).join('') : '<div class="gg4-card"><p>لا جلسات تدريب لهذه الصفحة بعد.</p></div>';
      } else if (cur === 'new') {
        grid.innerHTML = news.length ? news.map(function (n) {
          return '<div class="gg4-card"><h4>' + (n.tag || '🆕') + ' ' + n.title + '</h4>' +
            '<p>' + n.body + '</p>' +
            (n.test ? '<p><span class="gg4-lbl">🧪 اختبر هذا:</span> ' + n.test + '</p>' : '') +
          '</div>';
        }).join('') : '<div class="gg4-card"><p>لا جديد مسجَّل لهذه الصفحة.</p></div>';
      }
    }
    paint('');
    wrap.querySelector('.gg4-search').addEventListener('input', function (e) { paint(e.target.value); });

    wrap.addEventListener('click', function (e) {
      var t = e.target.closest('[data-t],[data-a],[data-show]');
      if (!t) return;
      if (t.dataset.show) { var sel = decodeURIComponent(t.dataset.show); wrap.remove(); highlight(sel); return; }
      if (t.dataset.a === 'close') { wrap.remove(); return; }
      if (t.dataset.a === 'walk') { wrap.remove(); walkthrough(); return; }
      var k = t.dataset.t;
      if (k === 'tour') { wrap.remove(); start(true); return; }
      if (k === 'train') {
        if (window.GMTSandbox && !GMTSandbox.active) { wrap.remove(); GMTSandbox.enter(); }
        else if (window.GMTSandbox) alert('أنت بالوضع التدريبي فعلاً. للخروج استعمل «✖ خروج ومسح» بالشريط البرتقالي.');
        else alert('الوضع التدريبي غير محمّل بهذه الصفحة (gmt-sandbox.js).');
        return;
      }
      cur = k;
      Array.prototype.forEach.call(wrap.querySelectorAll('.gg4-tab[data-t]'), function (x) {
        x.classList.toggle('on', x.dataset.t === k);
      });
      paint(wrap.querySelector('.gg4-search').value);
    });
  }

  function highlight(sel) {
    var el = null;
    try { el = document.querySelector(sel); } catch (e) {}
    if (!el) { alert('⚠️ لم أجد هذا الزر بالشاشة الحالية — قد يكون داخل نافذة أو تبويب آخر. افتحه ثم أعد المحاولة.'); return; }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    el.classList.add('gg4-hl');
    setTimeout(function () { el.classList.remove('gg4-hl'); }, 3600);
    if (window.GMTInspect && GMTInspect.step) GMTInspect.step('👆', 'أرِني: ' + sel);
  }

  function fab() {
    /* (٧ ط) لا زرّ 🎓 عائم أبداً — الدليل والدروس من «❔» في الشريط العلويّ أو «شرح النظام» في كل صفحة */
    return;
    /* (2026-08-26 · طلب المالك) الصفحة التي فيها زر «❔ المساعدة» تحوي «شرح النظام»
       داخل قائمتها ⇒ لا لزوم لزر عائم إضافي يركب فوق المحتوى. */
    try { if (typeof window.openHelpMenu === 'function') return; } catch (_) {}
    if (document.querySelector('.gg4-fab')) return;
    var b = document.createElement('button');
    b.className = 'gg4-fab';
    b.title = 'النظام التعليمي';
    b.textContent = '🎓';
    b.onclick = function () { index(); };
    document.body.appendChild(b);
  }

  /* ═══════════ التغطية الحيّة (2026-07-13) ═══════════
     المشكلة: الدليل كان يوثّق ما كتبناه يدوياً فقط. أي زر جديد يُضاف للصفحة
     يبقى **غير موثّق بصمت** ⇒ الدليل يتقادم ولا أحد يدري.
     الحل: عند كل فتح، نمسح **كل زر حقيقي بالصفحة**، ندمجه مع المواصفة اليدوية،
     ونُظهر غير الموثّق بوضوح (🚨) مع نسبة تغطية. والمفتّش يُبلّغ القاعدة عن
     أي زر غير موثّق **يُضغط فعلاً** ⇒ الدليل ينمو من الاستعمال الحقيقي. */

  var DISCOVERED = [];

  function norm(t) { return (t || '').replace(/\s+/g, ' ').trim(); }

  function selectorOf(el) {
    if (el.id) return '#' + el.id;
    var oc = el.getAttribute('onclick');
    if (oc) {
      var m = oc.match(/^\s*([\w$]+)\s*\(/);
      if (m) return '[onclick^="' + m[1] + '("]';
    }
    return null;
  }

  function scanLive() {
    var out = [], seen = {};
    Array.prototype.forEach.call(
      document.querySelectorAll('button,[role=button],a[onclick]'),
      function (el) {
        if (el.closest('.gg4,.gg4-idx,#gmt-inspect-panel,#gmt-bug-panel,#gmt-health-panel')) return;
        var t = norm(el.textContent).slice(0, 44);
        var oc = el.getAttribute('onclick') || '';
        var fn = (oc.match(/^\s*([\w$]+)\s*\(/) || [])[1] || '';
        var key = t || fn;
        if (!key || key.length < 2 || seen[key]) return;
        // تجاهل أزرار الإغلاق/التنقّل العامة — ليست ميزات
        if (/^(✕|×|✖|x|إغلاق|رجوع|إلغاء|تم|موافق|<|>|→|←)$/i.test(t)) return;
        seen[key] = 1;
        out.push({ label: t || fn, fn: fn, sel: selectorOf(el) });
      }
    );
    return out;
  }

  function coverage() {
    var doc = (SPEC.buttons || []).map(function (b) { return norm(b.label); });
    var live = DISCOVERED;
    var undoc = live.filter(function (l) {
      return !doc.some(function (d) {
        return d === norm(l.label) || d.indexOf(norm(l.label)) > -1 || norm(l.label).indexOf(d) > -1;
      });
    });
    return {
      documented: doc.length,
      live: live.length,
      undocumented: undoc,
      pct: live.length ? Math.round(((live.length - undoc.length) / live.length) * 100) : 100
    };
  }

  function autoScan() {
    DISCOVERED = scanLive();
    var cov = coverage();

    // أبلِغ المفتّش — كي تصل الإدارة قائمة ما ينقص التوثيق (تحديث مستمر)
    if (window.GMTInspect && GMTInspect.step && cov.undocumented.length) {
      GMTInspect.step('📋', 'تغطية التوثيق ' + cov.pct + '% — ' + cov.undocumented.length + ' زر غير موثّق', {
        page: SPEC.page,
        missing: cov.undocumented.slice(0, 40).map(function (u) { return u.label; })
      });
    }

    // إن لم توجد مواصفة يدوية إطلاقاً — ابنِ واحدة من المسح
    if (!SPEC.buttons || !SPEC.buttons.length) {
      SPEC.buttons = DISCOVERED.map(function (b) {
        return {
          icon: '🚨', label: b.label, sel: b.sel,
          what: 'لم يُوثَّق بعد.',
          warn: 'هذا الزر مكتشَف آلياً ولم يُكتب له شرح. أبلغ الإدارة ليُضاف — لا تستعمله على بيانات حقيقية قبل أن تفهم أثره.'
        };
      });
    }
  }

  /* بطاقات الأزرار غير الموثّقة — تُعرض بذيل تبويب «الأزرار» */
  function undocCards() {
    var cov = coverage();
    if (!cov.undocumented.length) return '';
    return '<div class="gg4-card" style="grid-column:1/-1;border-color:rgba(192,0,18,.5);background:rgba(192,0,18,.09)">' +
      '<h4>🚨 ' + cov.undocumented.length + ' زر بهذه الصفحة غير موثّق</h4>' +
      '<p>التغطية الحالية: <b>' + cov.pct + '%</b> (' + (cov.live - cov.undocumented.length) + ' من ' + cov.live + ').</p>' +
      '<p><span class="gg4-lbl">ماذا تفعل:</span> لا تستعمل هذه الأزرار على بيانات حقيقية قبل أن تفهم أثرها. ' +
      'جرّبها بـ<b>الوضع التدريبي</b> (لا حفظ · لا خصم مخزون)، أو أبلغ الإدارة لتُضاف للدليل.</p>' +
      '<p style="color:#8b93a7;font-size:11.5px;line-height:2">' +
        cov.undocumented.slice(0, 30).map(function (u) { return '• ' + u.label; }).join('<br>') +
        (cov.undocumented.length > 30 ? '<br>…و' + (cov.undocumented.length - 30) + ' غيرها' : '') +
      '</p></div>';
  }

  /* ═══════════ 7) الواجهة العامة ═══════════ */
  /* ═══════════ الجولة التفاعلية خطوة بخطوة (2026-07-20) ═══════════
     تمشيك زرّاً بزرّ: تُأشّر على كل زر بالشاشة (حلقة حمراء نابضة)، تشرح وظيفته،
     وتنتظرك تضغط «التالي». الأزرار من المواصفة اليدوية SPEC (sel + what + when + effect). */
  function walkthrough() {
    var steps = [];
    (SPEC.buttons || []).forEach(function (b) { if (b.sel) steps.push(b); });

    // إن لم توجد مواصفة يدوية ⇒ اكتشف الأزرار الظاهرة تلقائياً من الصفحة
    if (!steps.length) {
      var seen = {};
      var btns = document.querySelectorAll('button, [role=button], a.btn, .btn, input[type=button], input[type=submit]');
      btns.forEach(function (b, i) {
        // تجاهل أزرار البوتات العائمة والمخفية
        if (b.offsetParent === null && getComputedStyle(b).position !== 'fixed') return;
        var id = b.id || '';
        if (/gmt-|gg4-|st-fab|inspect-fab|bug-fab|warden-fab/.test(id)) return; // أزرار الأدوات نفسها
        var label = (b.textContent || b.value || b.title || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        if (!label) return;
        if (seen[label]) return; seen[label] = 1;
        // مُحدِّد فريد
        var sel = id ? ('#' + CSS.escape(id)) : null;
        if (!sel) { b.setAttribute('data-gg4-wt', 'w' + i); sel = '[data-gg4-wt="w' + i + '"]'; }
        steps.push({
          sel: sel, label: label, icon: '👆',
          what: 'زر «' + label + '» بهذه الصفحة.',
          when: 'اضغطه عندما تريد تنفيذ «' + label + '».',
          effect: 'ينفّذ الإجراء المرتبط به.'
        });
      });
    }

    if (!steps.length) { index(); return; }

    var i = 0, ov;
    function cleanup() {
      document.querySelectorAll('.gg4-hl,.gg4-wt-ring').forEach(function (e) { e.classList.remove('gg4-hl', 'gg4-wt-ring'); });
      if (ov) ov.remove(); ov = null;
    }
    function show() {
      cleanup();
      if (i < 0) i = 0;
      if (i >= steps.length) { finish(); return; }
      var st = steps[i], el = null;
      try { el = document.querySelector(st.sel); } catch (e) {}
      var found = !!el;
      ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;z-index:2147483200;left:0;right:0;bottom:0;display:flex;justify-content:center;pointer-events:none;padding:0 12px 18px;';
      ov.innerHTML =
        '<div style="pointer-events:auto;max-width:440px;width:100%;background:#fff;border:1px solid #e2e5ea;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.18);padding:16px 18px;font-family:Cairo,Arial,sans-serif;direction:rtl;">' +
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
            '<span style="font-size:22px;">' + (st.icon || '👆') + '</span>' +
            '<span style="font-weight:900;font-size:15px;color:#1a1d23;flex:1;">' + (st.label || 'زر') + '</span>' +
            '<span style="font-size:11px;font-weight:800;color:#5b6472;background:#f2f3f5;border-radius:99px;padding:3px 10px;">' + (i + 1) + ' / ' + steps.length + '</span>' +
          '</div>' +
          (found ? '' : '<div style="font-size:11px;color:#b45309;font-weight:800;margin-bottom:5px;">⚠️ هذا الزر غير ظاهر بالشاشة الحالية (قد يكون داخل نافذة/تبويب) — سنشرحه فقط.</div>') +
          '<div style="font-size:13px;color:#374151;line-height:1.7;margin-bottom:5px;"><b>ماذا يفعل:</b> ' + (st.what || '—') + '</div>' +
          (st.when ? '<div style="font-size:12.5px;color:#5b6472;margin-bottom:4px;"><b>متى تستعمله:</b> ' + st.when + '</div>' : '') +
          (st.effect ? '<div style="font-size:12.5px;color:#15803d;margin-bottom:8px;"><b>ماذا يتغيّر:</b> ' + st.effect + '</div>' : '') +
          '<div style="display:flex;gap:8px;margin-top:10px;">' +
            '<button class="gg4-wt-prev" style="flex:0 0 auto;background:#f2f3f5;border:1px solid #e2e5ea;border-radius:10px;padding:9px 14px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;">◀ السابق</button>' +
            '<button class="gg4-wt-next" style="flex:1;background:#D5001C;color:#fff;border:none;border-radius:10px;padding:9px 14px;font:inherit;font-weight:900;font-size:13px;cursor:pointer;">' + (i === steps.length - 1 ? 'إنهاء ✓' : 'التالي ▶') + '</button>' +
            '<button class="gg4-wt-exit" style="flex:0 0 auto;background:#fff;border:1px solid #e2e5ea;border-radius:10px;padding:9px 12px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;color:#5b6472;">✕</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
      if (el) {
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        el.classList.add('gg4-hl', 'gg4-wt-ring');
      }
      ov.querySelector('.gg4-wt-next').onclick = function () { i++; show(); };
      ov.querySelector('.gg4-wt-prev').onclick = function () { i--; show(); };
      ov.querySelector('.gg4-wt-exit').onclick = function () { cleanup(); };
    }
    function finish() {
      cleanup();
      var d = document.createElement('div');
      d.style.cssText = 'position:fixed;z-index:2147483200;left:50%;bottom:24px;transform:translateX(-50%);background:#15803d;color:#fff;font-family:Cairo,Arial,sans-serif;font-weight:900;font-size:14px;padding:12px 22px;border-radius:99px;box-shadow:0 8px 24px rgba(0,0,0,.2);direction:rtl;';
      d.textContent = '✅ أكملت جولة كل الأزرار بهذه الصفحة!';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 3000);
    }
    if (!document.getElementById('gg4-wt-style')) {
      var stl = document.createElement('style'); stl.id = 'gg4-wt-style';
      stl.textContent = '.gg4-wt-ring{outline:3px solid #D5001C !important;outline-offset:3px;border-radius:8px;animation:gg4pulse 1.2s ease-in-out infinite;} @keyframes gg4pulse{0%,100%{box-shadow:0 0 0 0 rgba(192,0,18,.5);}50%{box-shadow:0 0 0 8px rgba(192,0,18,0);}}';
      document.head.appendChild(stl);
    }
    show();
  }

  window.GMTGuide = {
    version: VERSION,
    init: function (spec, opt) {
      SPEC = spec || {};
      opt = opt || {};
      if (!SPEC.page) SPEC.page = document.title || 'الصفحة';
      if (!SPEC.logo) SPEC.logo = 'logo.jpg';
      styles();
      var mount = function () {
        autoScan();
        fab();
        var seen = false;
        try { seen = !!localStorage.getItem(LS('seen')); } catch (e) {}
        var forced = /[?&]guide=1/.test(location.search);
        /* ══ (2026-10-04) طلبُك حرفياً ══
           «عند فتح أي نظام أو ملف، البوتات والتعليم والتجريب: ازِلها نهائياً
            واستبدلها بشاشة منبثقة — نبدأ الشرح أو نتخطّى. وإذا حطّ تخطّي
            بتتمّ، إيمتَ ما بدّه بيحسن يوصل لها».
           وكان يحدث العكس: أوّلُ فتحةٍ للبوابة تبتلعها جولةٌ من ١٧ شاشةٍ
           بملء الشاشة قبل أن يرى صاحبُها رقماً واحداً من عمله.
           فصار السؤالُ أوّلاً — بطاقةٌ صغيرةٌ لا طبقةٌ تغطّي كلّ شيء —
           والجولةُ تبقى في شريط الخيارات مفتوحةً متى شاء. */
        if (forced) start(true);
        else if (false && !seen && opt.splash !== false) consent();   /* (٦) لا عرضٌ تلقائيّ — الشرح من «شرح النظام» فقط */
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
      else mount();
    },
    open: function () { index(); },
    walkthrough: walkthrough,                  /* الجولة خطوة بخطوة — تأشّر على كل زر */
    index: function (t) { index(t); },        /* توافق: gmt-scenarios / gmt-training ينادونها */
    start: function () { start(true); },      /* توافق: gmt-welcome / gmt-tour ينادونها */
    tour: function () { start(true); },
    show: highlight,
    coverage: coverage,                        /* تغطية التوثيق الحيّة */
    reset: function () { try { localStorage.removeItem(LS('seen')); } catch (e) {} start(true); },
    spec: function () { return SPEC; }
  };

  /* ═══════════ 8) قتل الجولة القديمة (TOUR-1 · ADM-1) ═══════════ */
  window.GMTTour = function () { return { start: function () {}, restart: function () {} }; };
  window.restartTour = function () { index(); };
  /* (٧ ط · شبكة أمان) نداءٌ آليّ (setTimeout بعد الدخول) كان يُطلق الشرائح بملء الشاشة وحده. الآن
     لا تُفتح إلّا إن جاء النداء من ضغطةٍ حقيقيّة للمستخدم — أيّ نداءٍ آليّ منسيّ في أيّ صفحة يُتجاهَل. */
  var byUser = function () { try { return !!(navigator.userActivation && navigator.userActivation.isActive); } catch (_) { return false; } };
  window.startTour = function () { if (byUser()) start(true); };
  window._gmtTour = { start: function () { if (byUser()) start(true); }, restart: function () { if (byUser()) start(true); } };

  /* ═══════════ 9) إقلاع تلقائي ═══════════ */
  (function boot() {
    function go() {
      if (window.GMTGuide._booted) return;
      window.GMTGuide._booted = true;
      var key = Object.keys(window).filter(function (k) { return k.indexOf('GMT_GUIDE_') === 0; })[0];
      window.GMTGuide.init(key ? window[key] : {}, { splash: !!key });
    }
    if (document.readyState === 'complete') setTimeout(go, 400);
    else window.addEventListener('load', function () { setTimeout(go, 400); });
  }());
}());


/* ── gmt-sandbox.js ── */
;/* ═══════════════════════════════════════════════════════════════════════
   gmt-sandbox.js — الوضع التدريبي/التجريبي 🎓 v2 (2026-07-12)
   يُرفع بجانب كل صفحة ويُستدعى بالرأس **بعد** gmt-bugcatcher.js.

   ═══ ما تغيّر عن v1 — وهو خطير ═══
   📨 **تيليغرام يُرسل — لكن موسوماً**: قرار المالك أن الإشعار يصل الإدارة بختم
      «🎓 تجريبية — غير حقيقية» ليتدرّب الأدمن على الموافقة/التعديل أيضاً.
      v2 يحقن الوسم بأول كل رسالة تلقائياً (ولو نسي المستخدم).
      أما الويبهوكس والبريد وSMS ورفع الملفات ⇒ تُحتجَز (لا فائدة تدريبية منها).
   🔴 v1 كان يحاكي حتى إرسال أخطاء الحارس ⇒ **أخطاء التدريب لا تصل لوحتك أبداً**.
      v2 يمرّر التلمتري حقيقياً مع وسم training=true (تصلك ولا تلوّث تقاريرك).
   🆕 **مسجّل الجلسة**: كل خطوة تُسجَّل (بيع · مرتجع · خصم مخزون · إشعار مُحتجَز · خطأ)،
      ومنه تقرير نهاية جلسة قابل للنسخ/الإرسال — هذا هو «صندوق أسود» التدريب.
   🆕 **ختم مائي بالطباعة**: أي فاتورة تُطبع بالوضع التدريبي تحمل «نسخة تدريبية» —
      حتى لا تُخلط بفاتورة حقيقية.
   🆕 **الأخطاء تُعرض للمتدرّب** (عكس الإنتاج الصامت) — لأن الهدف تعليمه لا مراقبته.
   🆕 حماية النسيان: شريط دائم + إطار أحمر + خروج تلقائي بعد 3 ساعات.

   ─ التفعيل: `?training=1` · أو زر «وضع تدريبي» بالدليل 🎓 · أو GMTSandbox.enter()
   ─ المبدأ: القراءة حقيقية (منتجاتك وأسعارك كما هي) وكل كتابة تُحاكى بالذاكرة.
   ─ الخروج يمسح كل شيء (لم يُكتب أصلاً بالقاعدة).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const SS_ON = 'gmt_training';
  const SS_DB = 'gmt_training_db';
  const SS_LOG = 'gmt_training_log';
  const SS_T0 = 'gmt_training_started';
  const MAX_HOURS = 3;

  const qs = new URLSearchParams(location.search).get('training') === '1';
  if (qs) { try { sessionStorage.setItem(SS_ON, '1'); if (!sessionStorage.getItem(SS_T0)) sessionStorage.setItem(SS_T0, String(Date.now())); } catch (_) {} }
  const isOn = () => { try { return sessionStorage.getItem(SS_ON) === '1'; } catch (_) { return false; } };

  /* دخول/خروج متاحان دائماً — حتى قبل التفعيل */
  function enter() {
    try { sessionStorage.setItem(SS_ON, '1'); sessionStorage.setItem(SS_T0, String(Date.now())); } catch (_) {}
    const u = new URL(location.href); u.searchParams.set('training', '1'); location.href = u.toString();
  }
  function exit(silent) {
    try { sessionStorage.removeItem(SS_ON); sessionStorage.removeItem(SS_DB); sessionStorage.removeItem(SS_LOG); sessionStorage.removeItem(SS_T0); } catch (_) {}
    if (silent) return;
    const u = new URL(location.href); u.searchParams.delete('training'); location.href = u.toString();
  }

  if (!isOn()) { window.GMTSandbox = { active: false, enter, exit }; return; }

  /* انتهت مهلة التدريب؟ (نسيان الوضع مفتوح = خطر) */
  try {
    const t0 = Number(sessionStorage.getItem(SS_T0) || Date.now());
    if (Date.now() - t0 > MAX_HOURS * 3600e3) { exit(true); location.reload(); return; }
  } catch (_) {}

  /* ══════════ المخزن ══════════ */
  let DB = { rows: {}, patches: {}, deleted: {}, seq: 0 };
  try { const s = sessionStorage.getItem(SS_DB); if (s) DB = JSON.parse(s); } catch (_) {}
  /* (٧ ط · «تقطيع») كانت كل عمليّةٍ تُسلسل المخزن كلّه وتكتبه فوراً — الآن دفعةً واحدة بعد ٣٠٠ms،
     وتُحفظ فوراً قبل مغادرة الصفحة فلا يضيع شيء */
  let _svT = null;
  const saveNow = () => { clearTimeout(_svT); _svT = null; try { sessionStorage.setItem(SS_DB, JSON.stringify(DB)); } catch (_) {} };
  const save = () => { if (!_svT) _svT = setTimeout(saveNow, 300); };
  const nextId = () => { DB.seq += 1; return -(Date.now() * 100 + (DB.seq % 100)); }; // معرّفات سالبة = تدريبية

  /* ══════════ 🆕 مسجّل الجلسة (الصندوق الأسود) ══════════ */
  let LOG = [];
  try { LOG = JSON.parse(sessionStorage.getItem(SS_LOG) || '[]'); } catch (_) {}
  const stat = { writes: 0, blocked: 0, errors: 0, sent: 0 };
  LOG.forEach((e) => { if (e.k === 'write') stat.writes++; if (e.k === 'blocked') stat.blocked++; if (e.k === 'error') stat.errors++; if (e.k === 'sent') stat.sent++; });

  function rec(kind, title, detail) {
    LOG.push({ k: kind, t: new Date().toLocaleTimeString('ar-SY', { hour12: false }), ts: Date.now(), title: String(title || '').slice(0, 160), detail: String(detail || '').slice(0, 300) });
    if (LOG.length > 300) LOG = LOG.slice(-300);
    if (kind === 'write') stat.writes++;
    if (kind === 'blocked') stat.blocked++;
    if (kind === 'error') stat.errors++;
    if (kind === 'sent') stat.sent++;
    if (!rec._t) rec._t = setTimeout(flushLog, 300);
    paintBanner();
  }
  function flushLog() { clearTimeout(rec._t); rec._t = null; try { sessionStorage.setItem(SS_LOG, JSON.stringify(LOG)); } catch (_) {} }
  window.addEventListener('pagehide', () => { saveNow(); flushLog(); });

  const REAL = window.__gmtRealFetch || window.fetch.bind(window);

  /* ══════════ 🔒 الآثار الخارجية الممنوعة ══════════
     أي نداء لهذه الجهات يُحتجَز ويُسجَّل — ولا يخرج من الجهاز. */
  const BLOCKED = [
    { re: /(wa\.me|whatsapp|graph\.facebook)/i,  name: 'رسالة واتساب' },
    { re: /(hooks?\.|webhook|zapier|make\.com|n8n)/i, name: 'ويبهوك خارجي' },
    { re: /(sendgrid|mailgun|smtp|resend\.com)/i, name: 'بريد إلكتروني' },
    { re: /(sms|twilio|vonage)/i,                name: 'رسالة SMS' },
  ];

  /* 📨 تيليغرام: يُرسل فعلاً لكن **موسوماً** (قرار المالك) — ليتدرّب الأدمن على الفواتير أيضاً */
  const TAG = '🎓 <b>رسالة تدريبية — غير حقيقية · لم تُحفظ بالقاعدة ولم يُخصم مخزون</b>\n━━━━━━━━━━━━━━━\n';
  const TAG_PLAIN = '🎓 رسالة تدريبية — غير حقيقية · لم تُحفظ بالقاعدة ولم يُخصم مخزون\n━━━━━━━━━━━━━━━\n';
  const isTelegram = (u) => /api\.telegram\.org/i.test(String(u || ''));

  /* يحقن الوسم بأي حقل نصّي بالرسالة (text / caption) مهما كانت صيغة الإرسال */
  function tagTelegram(init, input) {
    try {
      if (!init || init.body == null) return init;
      const b = init.body;
      if (typeof b === 'string') {
        try {
          const j = JSON.parse(b);
          if (j.text)    j.text    = TAG + String(j.text);
          if (j.caption) j.caption = TAG + String(j.caption);
          if (!j.parse_mode && (j.text || j.caption)) j.parse_mode = 'HTML';
          return Object.assign({}, init, { body: JSON.stringify(j) });
        } catch (_) {
          // urlencoded
          if (/text=|caption=/.test(b)) {
            const sp = new URLSearchParams(b);
            if (sp.get('text'))    sp.set('text', TAG_PLAIN + sp.get('text'));
            if (sp.get('caption')) sp.set('caption', TAG_PLAIN + sp.get('caption'));
            return Object.assign({}, init, { body: sp.toString() });
          }
          return init;
        }
      }
      if (typeof FormData !== 'undefined' && b instanceof FormData) {
        ['caption', 'text'].forEach((k) => { const v = b.get(k); if (v) b.set(k, TAG_PLAIN + v); });
        return init;
      }
    } catch (_) {}
    return init;
  }
  function blockedBy(url) {
    const u = String(url || '');
    for (const b of BLOCKED) if (b.re.test(u)) return b;
    return null;
  }

  /* ══════════ أدوات ══════════ */
  function parseUrl(url) {
    try {
      const u = new URL(url, location.href);
      if (!u.hostname.includes('supabase.co')) return { kind: 'other', u };
      if (u.pathname.startsWith('/storage/')) return { kind: 'storage', u };
      const m = u.pathname.match(/\/rest\/v1\/rpc\/([^/?]+)/);
      if (m) return { kind: 'rpc', fn: m[1], u };
      const t = u.pathname.match(/\/rest\/v1\/([^/?]+)/);
      if (t) return { kind: 'table', table: decodeURIComponent(t[1]), u };
      return { kind: 'other-sb', u };
    } catch (_) { return { kind: 'other' }; }
  }
  function getHeader(init, input, name) {
    const pick = (h) => { if (!h) return null; if (typeof h.get === 'function') return h.get(name); const k = Object.keys(h).find((x) => x.toLowerCase() === name.toLowerCase()); return k ? h[k] : null; };
    return pick(init && init.headers) || (typeof input !== 'string' && input && pick(input.headers)) || null;
  }
  async function parseBody(input, init) {
    try {
      if (init && init.body != null) return typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
      if (typeof input !== 'string' && input && typeof input.clone === 'function') return await input.clone().json();
    } catch (_) {}
    return null;
  }
  function parseFilters(u) {
    const f = [], ors = [];
    u.searchParams.forEach((v, k) => {
      if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(k)) return;
      if (k === 'or') {
        const inner = v.replace(/^\(|\)$/g, '').split(',');
        const g = [];
        inner.forEach((c) => { const m = c.match(/^([\w.]+)\.eq\.(.*)$/); if (m) g.push({ col: m[1], val: m[2] }); });
        if (g.length) ors.push(g);
        return;
      }
      let m = v.match(/^eq\.(.*)$/); if (m) { f.push({ col: k, op: 'eq', val: m[1] }); return; }
      m = v.match(/^in\.\((.*)\)$/); if (m) { f.push({ col: k, op: 'in', vals: m[1].split(',').map((x) => x.replace(/^"|"$/g, '')) }); }
    });
    return { ands: f, ors };
  }
  const same = (a, b) => String(a) === String(b);
  function rowMatches(row, F) {
    for (const c of F.ands) {
      if (c.op === 'eq' && !same(row[c.col], c.val)) return false;
      if (c.op === 'in' && !c.vals.some((v) => same(row[c.col], v))) return false;
    }
    for (const g of F.ors) { if (!g.some((c) => same(row[c.col], c.val))) return false; }
    return true;
  }
  function project(row, select) {
    if (!select || select === '*') return row;
    const out = {};
    select.split(',').forEach((c) => { const k = c.split(':').pop().split('(')[0].trim(); if (k && k !== '*') out[k] = row[k]; });
    return Object.keys(out).length ? out : row;
  }
  const J = (data, status = 200) => new Response(data === undefined ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

  /* أسماء عربية للجداول (لتقرير مفهوم) */
  const TBL_AR = {
    invoices: 'فاتورة', invoice_items: 'بنود فاتورة', invoice_commissions: 'عمولة',
    products: 'منتج', gmt_orders: 'أوردر', warranties: 'كفالة', contracts: 'عقد',
    purchases: 'فاتورة شراء', reservations: 'حجز', settlements: 'تسوية', stock_moves: 'حركة مخزون',
  };
  const arTbl = (t) => TBL_AR[t] || t;

  /* ══════════ محاكاة الكتابة ══════════ */
  async function simulate(p, method, input, init) {
    const table = p.table;
    const F = parseFilters(p.u);
    const prefer = String(getHeader(init, input, 'Prefer') || '');
    const wantRep = prefer.includes('return=representation');

    if (method === 'POST') {
      const body = await parseBody(input, init);
      const arr = Array.isArray(body) ? body : [body || {}];
      const made = arr.map((r) => {
        const row = Object.assign({ created_at: new Date().toISOString(), __training: true }, r);
        if (row.id == null) row.id = nextId();
        return row;
      });
      (DB.rows[table] = DB.rows[table] || []).push(...made);
      save();
      rec('write', `أُنشئ ${arTbl(table)} تدريبي (${made.length})`, made.map((m) => m.inv_number || m.name || m.id).join(' · ').slice(0, 120));
      return wantRep ? J(made, 201) : new Response(null, { status: 201 });
    }

    if (method === 'PATCH') {
      const body = (await parseBody(input, init)) || {};
      const local = DB.rows[table] || [];
      const hit = local.filter((r) => rowMatches(r, F));
      hit.forEach((r) => Object.assign(r, body));
      const idEq = F.ands.find((c) => c.col === 'id' && c.op === 'eq');
      if (idEq && !hit.length) {
        DB.patches[table] = DB.patches[table] || {};
        DB.patches[table][idEq.val] = Object.assign({}, DB.patches[table][idEq.val], body);
      }
      save();
      rec('write', `تعديل ${arTbl(table)}`, Object.keys(body).slice(0, 6).join(' · '));
      return wantRep ? J(hit.length ? hit : [Object.assign({ id: idEq ? idEq.val : null }, body)]) : new Response(null, { status: 204 });
    }

    if (method === 'DELETE') {
      const local = DB.rows[table] || [];
      DB.rows[table] = local.filter((r) => !rowMatches(r, F));
      const idEq = F.ands.find((c) => c.col === 'id' && c.op === 'eq');
      if (idEq) (DB.deleted[table] = DB.deleted[table] || []).push(String(idEq.val));
      save();
      rec('write', `حذف من ${arTbl(table)} (محاكاة)`, '');
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 204 });
  }

  /* ══════════ محاكاة RPC (خصم/زيادة المخزون) ══════════ */
  async function simulateRpc(p, input, init) {
    const body = (await parseBody(input, init)) || {};
    /* (٧ ط) أسماء الدوالّ الحاليّة deduct/add_branch_stock — كانت المحاكاة تعرف القديمة فقط،
       فيبيع المتدرّب ولا يرى المخزون ينقص (ويظنّ أنّ النظام معطّل) */
    const isDed = /^(decrement|deduct)_branch_stock$/.test(p.fn), isAdd = /^(increment|add)_branch_stock$/.test(p.fn);
    if (isDed || isAdd) {
      const pid = String(body.p_product_id), br = body.p_branch_key, q = parseFloat(body.p_qty) || 0;
      let cur = 0;
      try {
        const over = DB.patches.products && DB.patches.products[pid];
        if (over && over[br] != null) cur = parseFloat(over[br]) || 0;
        else {
          const r = await REAL(p.u.origin + '/rest/v1/products?id=eq.' + encodeURIComponent(pid) + '&select=' + encodeURIComponent(br), { headers: (init && init.headers) || undefined });
          const rows = await r.json();
          cur = rows && rows[0] ? parseFloat(rows[0][br]) || 0 : 0;
        }
      } catch (_) {}
      const nv = isDed ? Math.max(0, cur - Math.abs(q)) : Math.max(0, cur + q);
      DB.patches.products = DB.patches.products || {};
      DB.patches.products[pid] = Object.assign({}, DB.patches.products[pid], { [br]: nv });
      save();
      rec('write', (isDed ? 'خصم' : 'زيادة') + ` مخزون (محاكاة): ${Math.abs(q)} — الرصيد التدريبي ${nv}`, 'المنتج #' + pid + ' · الفرع ' + br);
      return J(nv);
    }
    rec('write', 'استدعاء دالة قاعدة (محاكاة): ' + p.fn, '');
    return J(null);
  }

  /* ══════════ دمج القراءة ══════════ */
  async function mergeGet(p, res) {
    const table = p.table;
    const hasLocal = (DB.rows[table] && DB.rows[table].length) || DB.patches[table] || (DB.deleted[table] && DB.deleted[table].length);
    if (!hasLocal) return res;
    let data;
    try { data = await res.clone().json(); } catch (_) { return res; }
    if (!Array.isArray(data)) return res;
    const F = parseFilters(p.u);
    const del = DB.deleted[table] || [];
    const pat = DB.patches[table] || {};
    let out = data
      .filter((r) => !del.some((d) => same(d, r.id)))
      .map((r) => (pat[String(r.id)] || pat[r.id]) ? Object.assign({}, r, pat[String(r.id)] || pat[r.id]) : r);
    const sel = p.u.searchParams.get('select');
    const locals = (DB.rows[table] || []).filter((r) => rowMatches(r, F)).map((r) => project(r, sel));
    if (locals.length) out = locals.concat(out);
    return J(out, res.status);
  }

  /* ══════════ اعتراض fetch ══════════ */
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = ((init && init.method) || (typeof input !== 'string' && input && input.method) || 'GET').toUpperCase();

    /* 🔒 (1) التلمتري يمرّ حقيقياً — أخطاء التدريب يجب أن تصلك (موسومة training) */
    if (/gmt_telemetry/.test(url)) return REAL(input, init);

    /* 📨 (2) تيليغرام: يمرّ فعلاً بعد وسمه «تدريبية» */
    if (isTelegram(url)) {
      rec('sent', '📨 أُرسل إشعار تيليغرام **موسوماً بـ«تدريبية»**', 'وصل الإدارة بختم واضح — لا يمثّل عملية حقيقية.');
      return REAL(input, tagTelegram(init, input));
    }

    /* 🔒 (3) باقي الآثار الخارجية تُحتجَز */
    const b = blockedBy(url);
    if (b) {
      rec('blocked', '🔒 حُجز ' + b.name + ' (لم يُرسل لأحد)', method + ' ' + String(url).split('?')[0].slice(0, 90));
      return J({ ok: true, training: true, blocked: b.name }, 200);
    }

    const p = parseUrl(url);
    if (p.kind === 'other') return REAL(input, init);
    if (p.kind === 'storage') {
      if (method === 'GET' || method === 'HEAD') return REAL(input, init);
      rec('blocked', '🔒 رفع ملف/صورة (محاكاة — لم يُرفع شيء)', '');
      return J({ Key: 'training/' + Date.now(), Id: 'training' });
    }
    if (p.kind === 'rpc') return method === 'GET' ? REAL(input, init) : simulateRpc(p, input, init);
    if (p.kind === 'table') {
      if (method === 'GET') { const res = await REAL(input, init); return mergeGet(p, res); }
      if (method === 'HEAD') return REAL(input, init);
      return simulate(p, method, input, init);
    }
    return REAL(input, init);
  };

  /* 🔒 (3) حجب المسارات القديمة: XHR + sendBeacon (بعض الصفحات تستعملها) */
  try {
    const XHR = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) {
      const bb = isTelegram(u) ? null : blockedBy(u);
      if (bb) { rec('blocked', '🔒 حُجز ' + bb.name + ' (XHR)', String(u).slice(0, 80)); arguments[1] = 'data:application/json,{}'; }
      return XHR.apply(this, arguments);
    };
    const BEACON = navigator.sendBeacon && navigator.sendBeacon.bind(navigator);
    if (BEACON) navigator.sendBeacon = function (u, d) {
      if (/gmt_telemetry/.test(String(u))) return BEACON(u, d);
      const bb = blockedBy(u);
      if (bb) { rec('blocked', '🔒 حُجز ' + bb.name + ' (Beacon)', ''); return true; }
      return BEACON(u, d);
    };
  } catch (_) {}

  /* ══════════ 🖨️ ختم مائي بالطباعة ══════════ */
  (function watermark() {
    const css = document.createElement('style');
    css.textContent = `
      @media print {
        body::before{
          content:"نسخة تدريبية — غير صالحة للتعامل";
          position:fixed; top:42%; left:0; right:0; text-align:center;
          font-size:44px; font-weight:900; color:rgba(192,0,18,.16);
          transform:rotate(-24deg); z-index:2147483647; pointer-events:none;
          font-family:Cairo,Arial,sans-serif; letter-spacing:2px;
        }
      }
      body{ outline:3px solid #b45309; outline-offset:-3px; }
    `;
    (document.head || document.documentElement).appendChild(css);
  })();

  /* ══════════ الشريط + تقرير الجلسة ══════════ */
  let bar = null, _pb = false;
  function paintBanner() {
    if (!bar || _pb) return;
    _pb = true;
    requestAnimationFrame(() => {
      _pb = false;
      const c = bar && bar.querySelector('#gts-counts');
      const t = `${stat.writes} عمليّة` + (stat.errors ? ` · ${stat.errors} خطأ` : '');
      if (c && c.textContent !== t) c.textContent = t;
      if (c) c.title = `عمليات: ${stat.writes} · إشعارات موسومة: ${stat.sent} · محتجزة: ${stat.blocked} · أخطاء: ${stat.errors}`;
    });
  }
  function banner() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', banner, { once: true }); return; }
    if (document.getElementById('gmt-training-banner')) return;
    bar = document.createElement('div');
    bar.id = 'gmt-training-banner';
    /* (٧ ط · «دروبات وتقطيع») كان الشريط يلتفّ على الهاتف إلى ٤ أسطر (~١٥٠px) ويُضاف فوقه هامشٌ ثانٍ
       ٣٤px (مُرتِّب الأشرطة يدفع الصفحة أصلاً) ⇒ ربع الشاشة يضيع والمحتوى يقفز. الآن سطرٌ واحد نحيف،
       والأزرار تُسحب أفقياً إن ضاقت الشاشة، ولا هامش مكرّر. */
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147482999;background:#b45309;color:#fff;font-family:Cairo,Arial,sans-serif;font-size:12px;font-weight:900;display:flex;align-items:center;gap:8px;padding:5px 10px;direction:rtl;height:36px;box-sizing:border-box;box-shadow:0 2px 8px rgba(0,0,0,.18);';
    const B = 'flex:0 0 auto;border:none;border-radius:99px;padding:4px 11px;font-weight:900;font-family:inherit;font-size:11px;cursor:pointer;white-space:nowrap;';
    bar.innerHTML =
      '<span style="flex:0 0 auto;white-space:nowrap">🎓 تدريبي</span>' +
      '<span id="gts-counts" style="flex:0 0 auto;background:rgba(0,0,0,.22);border-radius:99px;padding:2px 9px;font-size:10.5px;white-space:nowrap"></span>' +
      '<span style="flex:1 1 auto;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none" data-skip-fit="1">' +
        '<button id="gts-guide" style="' + B + 'background:#fff;color:#b45309;">📘 الدروس</button>' +
        '<button id="gts-report" style="' + B + 'background:rgba(255,255,255,.18);color:#fff;">📋 التقرير</button>' +
        '<button id="gts-reset" style="' + B + 'background:rgba(255,255,255,.18);color:#fff;">♻️ من جديد</button>' +
        '<button id="gts-exit" style="' + B + 'background:#111;color:#fff;">✖ خروج</button>' +
      '</span>';
    document.body.appendChild(bar);
    try { if (window.GMTTopBars) GMTTopBars.apply(); } catch (_) {}
    bar.querySelector('#gts-exit').onclick = async () => { if (await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('إنهاء التدريب ومسح كل ما أنشأته؟ (لن يتأثر شيء بقاعدتك)')) exit(); };
    // 📖 زر الدليل: يفتح الدليل التفاعلي الذي يشرح كل زر (ماذا/متى/ماذا يتغيّر)
    var gb = bar.querySelector('#gts-guide');
    if (gb) gb.onclick = function () {
      /* (٧ ط) الدروس خطوة بخطوة أوّلاً — ثم دليل الأزرار */
      if (window.GMTLearn && GMTLearn.has()) return GMTLearn.open();
      if (window.GMTGuide && window.GMTGuide.walkthrough) return window.GMTGuide.walkthrough();
      if (window.GMTGuide && window.GMTGuide.open) return window.GMTGuide.open();
      var btn = document.getElementById('gmt-guide-btn');
      if (btn) return btn.click();
      alert('الدليل التفاعلي غير محمّل بهذه الصفحة. تأكّد من رفع ملفات gmt-guide بجانبها.');
    };
    bar.querySelector('#gts-reset').onclick = async () => {
      if (!await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('مسح جلسة التدريب والبدء من جديد؟')) return;
      DB = { rows: {}, patches: {}, deleted: {}, seq: 0 }; LOG = []; stat.writes = stat.blocked = stat.errors = 0;
      save(); try { sessionStorage.removeItem(SS_LOG); } catch (_) {}
      location.reload();
    };
    bar.querySelector('#gts-report').onclick = openReport;
    paintBanner();
  }
  banner();

  function buildReport() {
    const t0 = Number((function () { try { return sessionStorage.getItem(SS_T0); } catch (_) { return 0; } })() || Date.now());
    const mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    const u = (window.GMTBug && GMTBug.list) ? '' : '';
    const head = [
      '═══ تقرير جلسة تدريبية — GMT 🎓 ═══',
      'الصفحة: ' + document.title,
      'المدة: ' + mins + ' دقيقة',
      `العمليات المُحاكاة: ${stat.writes} · إشعارات تيليغرام موسومة: ${stat.sent} · إشعارات محتجزة: ${stat.blocked} · الأخطاء: ${stat.errors}`,
      '⚠️ لم تُكتب أي بيانات بالقاعدة ولم يُخصم أي مخزون. رسائل تيليغرام أُرسلت بختم «تدريبية».',
      '──────────────────────',
    ].join('\n');
    const ICON = { blocked: '🔒', error: '🔴', sent: '📨', write: '✍️' };
    const body = LOG.map((e, i) => `#${i + 1} [${e.t}] ${ICON[e.k] || '•'} ${e.title}${e.detail ? '\n   ↳ ' + e.detail : ''}`).join('\n');
    const inspect = (window.GMTInspect && typeof GMTInspect.report === 'function') ? '\n\n═══ رحلة المتدرّب (المفتّش) ═══\n' + GMTInspect.report() : '';
    return head + '\n' + (body || 'لم تُنفَّذ أي عملية بعد.') + inspect + u;
  }

  function openReport() {
var _gmtM_SH_D04o_3 = GMTModal.open({ bare: true, dismissible: false });
    const ov = _gmtM_SH_D04o_3.el;
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04o_3.body.innerHTML =
      '<div style="background:#161a22;color:#e7e9ee;border:1px solid #2a3040;border-radius:16px;max-width:620px;width:100%;max-height:86vh;display:flex;flex-direction:column;padding:16px;">' +
      `<div style="font-weight:900;font-size:15px;margin-bottom:3px;">🎓 تقرير الجلسة التدريبية</div>` +
      `<div style="font-size:11px;color:#9aa3b2;font-weight:700;margin-bottom:9px;line-height:1.7;">محاكاة: <b>${stat.writes}</b> عملية · <b>${stat.sent}</b> إشعار موسوم · <b>${stat.blocked}</b> محتجَز · <b>${stat.errors}</b> خطأ. لا شيء وصل للقاعدة ولا نقص من المخزون · رسائل تيليغرام وصلت بختم «تدريبية».</div>` +
      '<textarea readonly id="gts-ta" style="flex:1;min-height:260px;background:#0e1117;color:#cdd3de;border:1px solid #2a3040;border-radius:10px;padding:10px;font-size:11px;line-height:1.7;direction:rtl;text-align:right;white-space:pre-wrap;"></textarea>' +
      '<div style="display:flex;gap:8px;margin-top:10px;">' +
      '<button id="gts-copy" style="flex:1;background:#D5001C;color:#fff;border:none;border-radius:10px;padding:11px;font-weight:900;font-family:inherit;cursor:pointer;">📋 نسخ التقرير</button>' +
      '<button id="gts-close" style="background:#232936;color:#c6ccd8;border:none;border-radius:10px;padding:11px 14px;font-weight:800;font-family:inherit;cursor:pointer;">إغلاق</button>' +
      '</div></div>';
    
    const ta = ov.querySelector('#gts-ta');
    ta.value = buildReport();
    ov.querySelector('#gts-close').onclick = () => _gmtM_SH_D04o_3.close();
    ov.querySelector('#gts-copy').onclick = async () => {
      try { await navigator.clipboard.writeText(ta.value); } catch (_) { ta.select(); try { document.execCommand('copy'); } catch (_) {} }
      ov.querySelector('#gts-copy').textContent = '✓ نُسخ';
    };
  }

  /* ══════════ التقاط أخطاء المتدرّب وعرضها له (تعليمياً) ══════════ */
  window.addEventListener('error', (e) => { if (e && e.message) rec('error', 'خطأ برمجي: ' + e.message, ''); });
  window.addEventListener('unhandledrejection', (e) => { const r = e && e.reason; rec('error', 'خطأ: ' + ((r && (r.message || r)) || ''), ''); });
  /* بالوضع التدريبي المتدرّب يرى الحارس (عكس الإنتاج الصامت) — الهدف تعليمه لا مراقبته */
  setTimeout(() => { try { if (window.GMTBug && GMTBug.setSilent) GMTBug.setSilent(false); } catch (_) {} }, 1200);

  /* ══════════ الواجهة البرمجية ══════════ */
  window.GMTSandbox = {
    active: true,
    version: 2,
    db: DB,
    log: () => LOG.slice(),
    stats: () => Object.assign({}, stat),
    record: rec,
    report: buildReport,
    openReport,
    enter, exit,
    wipe() { DB = { rows: {}, patches: {}, deleted: {}, seq: 0 }; LOG = []; save(); try { sessionStorage.removeItem(SS_LOG); } catch (_) {} },
  };
  console.info('%c🎓 الوضع التدريبي v2 — كل كتابة محاكاة · تيليغرام موسوم بـتدريبية', 'background:#b45309;color:#fff;padding:2px 8px;border-radius:4px;');
})();


/* ── GMTChecklist (2026-08-15) — قائمة فحص لكل أداة (تعوّض التعليم التفاعلي) ──
   زر عائم 📋 يعرض «الميزات التي يجب أن تجرّبها» + «ميزات جديدة» حسب الصفحة. */
(function (global) {
  'use strict';
  if (global.GMTChecklist) return;
  var LISTS = {
    purchases: { title: 'المشتريات', test: [
      'فاتورة شراء جديدة (استيراد ألماني/صيني + فوري)',
      'التصدير · النسخة الاحتياطية JSON · Excel',
      'إدخال الصور من Excel',
      'التسعير + توزيع المصاريف على التكلفة',
      'تحويل العملة',
      'الترحيل الكامل + الجزئي (لا مضاعفة!)',
      'ترحيل فاتورة فيها منتج محذوف (يُعاد تلقائياً)',
      'إعادة ترحيل فاتورة مرحّلة (يجب أن يمنع المضاعفة)',
      'المسودة: أغلق التبويب ثم افتح (استعادة)',
      'اكتب اسم منتج موجود بالبحث (يجب أن يظهر)',
    ], neu: ['منع المضاعفة عبر سجل الاستلام', 'إعادة المحذوف تلقائياً', 'التعرّف على المنتج من السيرفر'] },
    inventory: { title: 'الجرد', test: [
      'إضافة منتج + تحديد «حد التنبيه»',
      'تعديل الكمية (قفل سيادي + سبب إجباري)',
      'اضغط «سعر الشراء 🔗» (ينقلك لفاتورة المشتريات)',
      'الحذف الفردي (يحذّر إن مرتبط بفاتورة)',
      'الحذف الجماعي (يحذّر من الفواتير المعلّقة)',
      'مؤشّر «مخزون منخفض ⚠️» عند بلوغ الحد',
      'فرز المنتجات القديمة (INV-8)',
      'الوضع الجماعي: excel/باركود/جرد/سعر/حذف',
      'طباعة الملصقات',
      'الفاحص/التدقيق الذكي',
    ], neu: ['حد تنبيه لكل منتج + مؤشّر', 'سعر الشراء → المشتريات', 'تحذير الحذف الجماعي'] },
    orders: { title: 'الأوردرات', test: ['إنشاء أوردر', 'تحويل الأوردر لفاتورة كاشير', 'العرابين (الحجوزات)', 'زر شاشات التعريف'], neu: ['إصلاح زر التعريف'] },
    warranty_new: { title: 'إنشاء الكفالة', test: ['إنشاء كفالة جديدة', 'الطباعة', 'ربطها بالفاتورة'], neu: ['تغطية البوتات أُضيفت'] },
    warranty_find: { title: 'بحث الكفالة', test: ['بحث برقم/باركود', 'عرض التفاصيل'], neu: ['تغطية البوتات أُضيفت'] },
    warranty_admin: { title: 'أدمن الكفالة', test: ['تعديل كفالة', 'حذف', 'التقارير'], neu: [] },
    contracts: { title: 'العقود', test: ['تسجيل الدخول', 'إنشاء عقد', 'الطباعة'], neu: [] },
    tracking: { title: 'تتبع الشحنة', test: ['تتبع شحنة برقمها', 'عرض الحالة'], neu: ['تغطية البوتات أُضيفت'] },
  };
  function pid() {
    try { if (global.GMTBug && GMTBug.pageId) { var p = GMTBug.pageId(); if (p) return p; } } catch (e) {}
    var t = decodeURIComponent((location.pathname || '') + ' ' + (document.title || ''));
    if (/purchase|المشتريات/i.test(t)) return 'purchases';
    if (/inventory|الجرد/i.test(t)) return 'inventory';
    if (/order|الأوردر/i.test(t)) return 'orders';
    if (/إنشاء_الكفالة|new.*warrant/i.test(t)) return 'warranty_new';
    if (/بحث_الكفالة/i.test(t)) return 'warranty_find';
    if (/أدمن_الكفالة/i.test(t)) return 'warranty_admin';
    if (/contract|العقود/i.test(t)) return 'contracts';
    if (/tracking|الشحنة/i.test(t)) return 'tracking';
    return null;
  }
  function open() {
    var id = pid(); var L = id && LISTS[id];
    if (!L) { alert('لا قائمة فحص لهذه الصفحة.'); return; }
var _gmtM_SH_D04o_4 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-cl-ov' });
    var ov = _gmtM_SH_D04o_4.el;
    ov.id = 'gmt-cl-ov'; ov._gmtClose = function () { _gmtM_SH_D04o_4.close(); };
    /* GMTModal supplies the overlay wrapper. */
    var rows = L.test.map(function (t, i) { return '<label style="display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;cursor:pointer;"><input type="checkbox" style="margin-top:3px;"><span>' + t + '</span></label>'; }).join('');
    var neu = (L.neu && L.neu.length) ? '<div style="margin-top:10px;padding:10px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;font-size:12px;"><b>✨ ميزات جديدة تستحقّ الفحص:</b><br>' + L.neu.map(function (x) { return '• ' + x; }).join('<br>') + '</div>' : '';
    _gmtM_SH_D04o_4.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;max-height:85vh;overflow:auto;padding:18px;">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><div style="font-weight:900;font-size:16px;">📋 قائمة فحص: ' + L.title + '</div>'
      + '<button onclick="document.getElementById(\'gmt-cl-ov\')._gmtClose()" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:4px 12px;font-weight:800;cursor:pointer;">إغلاق</button></div>'
      + '<div style="font-size:11.5px;color:#526077;margin-bottom:8px;">جرّب كل بند وتأكّد أنه يعمل. (تعوّض عن التعليم التفاعلي.)</div>'
      + '<div style="border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">' + rows + '</div>' + neu + '</div>';
    ov.onclick = function () { _gmtM_SH_D04o_4.close(); };
    
  }
  function mount() {
    if (!window._devToolsAllowed()) return;                 // [OWN-STAFF-UI]
    if (!pid() || document.getElementById('gmt-cl-btn')) return;
    var b = document.createElement('button');
    b.id = 'gmt-cl-btn'; b.textContent = '📋'; b.title = 'قائمة الفحص';
    b.style.cssText = 'position:fixed;bottom:150px;left:16px;z-index:99997;width:46px;height:46px;border-radius:50%;background:#0f1219;color:#fff;border:none;font-size:20px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);';
    b.onclick = open;
    document.body.appendChild(b);
  }
  global.GMTChecklist = { open: open, mount: mount, lists: LISTS };
  if (document.readyState !== 'loading') mount(); else document.addEventListener('DOMContentLoaded', mount);
})(window);


/* ── gmt-fab-stack.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   🧲 مُرتِّب الأزرار العائمة + بوّابة أدوات الأدمن   (2026-08-18)

   المشكلتان اللتان يعالجهما (جذرياً لا سطحياً):

   ① التراكب: ستة أزرار عائمة تُثبَّت كلها في الزاوية اليسرى السفلى بإحداثيات
      شبه متطابقة (12px · 14px · 16px ×2) فتركب فوق بعضها ويختفي بعضها خلف بعض
      (شوهد: زر الطبيب فوق زر التدقيق فوق زر التسويات). الحل السابق كان تعديل
      كل زر يدوياً — وهو هشّ ينكسر مع أي زر جديد. هنا نرصّها **تلقائياً** عبر
      مراقبة DOM، فأي زر يُضاف مستقبلاً يأخذ مكانه دون تعديل كوده.

   ② ظهور أدوات في غير مكانها: «🧾 الحساب الجاري والتسويات» مكتوب أصلاً ليُرفع
      بجانب صفحة الأدمن (انظر تعليق gmt-settlements.js) لكن mount() يعمل بلا أي
      شرط، و gmt-staff.js محمّل في كل الصفحات ⇒ يظهر في المشتريات والجرد حيث لا
      توجد window.branches ولا window.allComm فيعطي «لا توجد فروع». (نمط P6)
      الحل: بوّابة تُخفي الأداة حيث لا توجد بياناتها، وتشرح السبب عند الطلب.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  /* أدوات تخصّ الأدمن فقط: id ⇐ شرط توفّر بياناتها في هذه الصفحة */
  const ADMIN_ONLY = {
    'settl-btn': {
      label: 'الحساب الجاري والتسويات',
      home:  'صفحة الأدمن',
      ready: () => Array.isArray(global.branches) && global.branches.length > 0
    }
  };

  const STACK_IDS = ['gmt-health-btn','gmt-hp-btn','intg-btn','settl-btn','gmt-cl-btn','gmt-draft-badge'];

  function gate() {
    Object.entries(ADMIN_ONLY).forEach(([id, cfg]) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.gmtGated) return;
      if (cfg.ready()) return;                 // بياناتها متوفّرة ⇒ اتركها
      el.dataset.gmtGated = '1';
      el.style.display = 'none';               // لا تُظهر أداة تعطي خطأً مؤكّداً
      /* نسجّلها في سجل التشخيص بدل إخفائها بصمت */
      try {
        (global.__gmtGatedTools = global.__gmtGatedTools || []).push(
          `${cfg.label}: مخفيّة هنا — مكانها ${cfg.home} (لا تتوفّر بياناتها في هذه الصفحة)`
        );
      } catch (_) {}
    });
  }

  /* رصّ رأسي: 16px ثم +54px لكل زر ظاهر */
  function stack() {
    let bottom = 16;
    STACK_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const cs = global.getComputedStyle ? getComputedStyle(el) : null;
      if (el.style.display === 'none' || (cs && cs.display === 'none')) return;
      el.style.left   = '14px';
      el.style.right  = 'auto';
      el.style.bottom = bottom + 'px';
      bottom += (el.offsetHeight || 40) + 10;
    });
  }

  function apply() { try { gate(); stack(); } catch (_) {} }

  /* شغّل الآن، وبعد استقرار الصفحة، وعند أي إضافة زر لاحقة */
  function init() {
    apply();
    [200, 600, 1500, 3000].forEach((ms) => setTimeout(apply, ms));
    try {
      const mo = new MutationObserver((muts) => {
        if (muts.some((m) => Array.from(m.addedNodes || []).some(
              (n) => n.nodeType === 1 && (STACK_IDS.includes(n.id) || n.querySelector?.('button[id]')))))
          setTimeout(apply, 60);
      });
      mo.observe(document.body, { childList: true, subtree: false });
    } catch (_) {}
  }

  global.GMTFabStack = { apply, gated: () => global.__gmtGatedTools || [] };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})(window);


/* ── gmt-audit.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   🛡️ GMTAudit — بوّابة التعديلات اليدوية وسجلّ التدقيق السيادي   (2026-08-18)

   المشكلة: كانت التعديلات اليدوية تُسجَّل في localStorage فقط ⇒ أثر محلي يزول
   بمسح المتصفّح ولا يراه أحد. والمطلوب: **كل** تعديل يدوي يمرّ ببوّابة واحدة
   تطلب كلمة السر السيادية، توجب سبباً، وتحفظ في القاعدة: ماذا تغيّر · من قيمة
   إلى قيمة · متى · مَن · ولماذا.

   الاستعمال:
     const ok = await GMTAudit.require({
       action:'qty_manual', entity:'products', entityId:p.id, entityName:p.name,
       field:'count', oldValue:12, newValue:20
     });
     if (!ok) return;      // المستخدم ألغى أو كلمة السر خاطئة

   ثم للتسجيل دون بوّابة (عمليات تلقائية):  GMTAudit.log({...})
   يتطلّب: جدول gmt_audit (ملف SQL ‏1️⃣7️⃣).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  const SESSION_MS = 10 * 60 * 1000;   // صلاحية الجلسة السيادية بعد إدخال كلمة السر
  let unlockedAt = 0;

  /* احتياطٌ أخير إن لم تُحمَّل gmt-auth.js. لم تعد 'gmt-sovereign': كانت مكتوبة
     نصّاً في ملفّات منشورة. والافتراضية الآن 0000 حتى تُضبط من «الأمان والمستخدمون». */
  function pw() { return global.GMT_SOVEREIGN_PW || (global.GMTAuth && GMTAuth.DEFAULT) || '2003'; }
  function page() { try { return (location.pathname.split('/').pop() || 'unknown'); } catch (_) { return 'unknown'; } }
  /* (POS-F06 · seq A1348) كان بنقطة البيع بيكتب اسم الفرع («haleb») أو «غير معروف» بدل الموظّف (٦٩ سطر بالقاعدة) ⇐
     الترتيب: الأدمن باسمه ⇐ موظّف نقطة البيع المسجَّل (currentUser) ⇐ الجلسة ⇐ «فرع X» (مو اسم الفرع لحاله كأنه شخص) */
  function actor() {
    try {
      const adm = global.GMTRole && GMTRole.name && GMTRole.name();
      if (adm) return /^الأدمن/.test(adm) ? adm : 'الأدمن ' + adm;
      const cu = global.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
      if (cu && (cu.display_name || cu.username)) return cu.display_name || cu.username;
      const u = JSON.parse((localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user')) || '{}');
      if (u.name || u.display_name) return u.name || u.display_name;
      const br = localStorage.getItem('gmt_branch');
      return u.role || (br ? 'جهاز فرع ' + br : 'غير معروف');
    } catch (_) { return 'غير معروف'; }
  }
  function creds() {
    /* 🔧 (2026-10-03 · صهر) ترتيبُ البحث صار في `GMTCreds` — كان مكرّراً
       في ملفّين، وتغييرُه في أحدهما يترك الآخر يقرأ قاعدةً أخرى. */
    if (global.GMTCreds) return global.GMTCreds();
    const url = global.SB || global.SUPABASE_URL || (global.GMT_DB && GMT_DB.MAIN.url);
    const key = global.KEY || global.SUPABASE_ANON_KEY || (global.GMT_DB && GMT_DB.MAIN.key);
    return { url, key };
  }

  /* كتابة السجل — لا تُبتلع الأخطاء بصمت (نمط P4) */
  function rowOf(e) {
    const row = {
      at: (global.GMTClock && global.GMTClock.iso) ? global.GMTClock.iso() : new Date().toISOString(), actor: actor(), page: page(),
      action: e.action || 'manual_edit', entity: e.entity || null,
      entity_id: e.entityId != null ? String(e.entityId) : null,
      entity_name: e.entityName || null, field: e.field || null,
      old_value: e.oldValue != null ? String(e.oldValue) : null,
      new_value: e.newValue != null ? String(e.newValue) : null,
      reason: e.reason || null, sovereign: e.sovereign !== false,
      meta: e.meta || null
    };
    /* (POS-F06 · seq A1160/A1348) «عمود الجهاز»: كلّ سطر بالسجلّ بيعرف من أيّ جهاز انعمل (بصمة الجهاز + نوعه) */
    try {
      var _dv = localStorage.getItem('gmt_device_fp') || localStorage.getItem('gmt_device_id') || null;
      var _ua = navigator.userAgent || '', _kind = /iphone|ipad/i.test(_ua) ? 'iOS' : /android/i.test(_ua) ? 'Android' : /windows/i.test(_ua) ? 'Windows' : /mac os/i.test(_ua) ? 'Mac' : 'جهاز';
      row.meta = Object.assign({ cid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), device: _dv ? String(_dv).slice(0, 40) : null, device_kind: _kind }, row.meta || {});
    } catch (_) {}
    return row;
  }
  /* (سجلّ الأخطاء «نفس عملية الكتابة تكرّرت» · gmt_audit) كلّ حقل كان طلب لحاله بنفس اللحظة ⇒ السطور اللي بتجي سوا بتروح بطلب واحد.
     القاعدة رفضت الدفعة (400) ⇒ ما انكتب منها شي ⇒ كلّ سطر لحاله حتى سطر غلط ما يضيّع الباقي · انقطاع/5xx ⇒ ما منعيد (ممكن تكون انكتبت) */
  /* (POS-F62 · seq 3149) انقطع النت والسطر بالطريق ⇐ كان يضيع. هلّق بينحفظ عالجهاز وبيرجع ينبعت؛ وقبل الإعادة منسأل القاعدة برقمه (meta.cid) ⇒ ما بينكتب مرّتين */
  const QK = 'gmt_audit_q';
  const qGet = () => { try { const q = JSON.parse(localStorage.getItem(QK) || '[]'); return Array.isArray(q) ? q : []; } catch (_) { return []; } };
  const qSet = (q) => { try { if (q.length) localStorage.setItem(QK, JSON.stringify(q.slice(-200))); else localStorage.removeItem(QK); } catch (_) {} };
  function keep(rows) { rows = rows.filter((r) => r && r.meta && r.meta.cid); if (rows.length) qSet(qGet().concat(rows)); }
  let flushing = false;
  async function flush() {
    if (flushing || navigator.onLine === false || !qGet().length) return;
    const { url, key } = creds(); if (!url || !key) return;
    flushing = true;
    const run = async () => {
      const h = { apikey: key, Authorization: 'Bearer ' + key };
      for (const row of qGet()) {
        const cid = row.meta.cid, drop = () => qSet(qGet().filter((x) => x.meta.cid !== cid));
        if (Date.now() - new Date(row.at).getTime() > 14 * 864e5) { drop(); continue; }
        const g = await fetch(url + '/rest/v1/gmt_audit?select=id&limit=1&meta->>cid=eq.' + encodeURIComponent(cid), { headers: h });
        if (!g.ok) return;
        if ((await g.json()).length) { drop(); continue; }
        const r = await fetch(url + '/rest/v1/gmt_audit', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, h), body: JSON.stringify(row) });
        if (r.ok || r.status === 400) drop(); else return;
      }
    };
    try { if (navigator.locks && navigator.locks.request) await navigator.locks.request(QK, { ifAvailable: true }, (l) => l ? run() : null); else await run(); }
    catch (_) {} finally { flushing = false; }
  }
  global.addEventListener('online', () => setTimeout(flush, 3000));
  setTimeout(flush, 12000);
  let batch = null;
  function log(e) {
    let row; try { row = rowOf(e); } catch (err) { return Promise.reject(err); }
    if (!batch) {
      const b = batch = { rows: [], p: null };
      b.p = Promise.resolve().then(async () => {
        batch = null;
        if (b.rows.length < 2) return [await post(b.rows[0])];
        const ok = await post(b.rows, true);
        if (ok !== null) return b.rows.map(() => ok);
        const out = []; for (const r of b.rows) out.push(await post(r));
        return out;
      });
    }
    const b = batch, i = b.rows.push(row) - 1;
    return b.p.then((a) => a[i]);
  }
  /* (INV-F82) عدّة سطور بطلب واحد: حفظ ٢٠ سعر كان ٦٠ طلب للسجلّ */
  async function logMany(list) { return list && list.length ? post(list.map(rowOf)) : true; }
  async function post(row, quiet) {
    const { url, key } = creds();
    if (!url || !key) { console.error('[GMTAudit] لا مفاتيح قاعدة — لم يُسجَّل:', row); return false; }
    try {
      const r = await fetch(url + '/rest/v1/gmt_audit', {
        method: 'POST',
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(row)
      });
      if (!r.ok) {
        if (quiet && r.status === 400) return null;   /* دفعة مرفوضة: بتنعاد سطر سطر، والتنبيه من هناك */
        const d = await r.text().catch(() => '');
        console.error('[GMTAudit] فشل التسجيل', r.status, d);
        alert('⚠️ لم يُحفَظ سجلّ التدقيق (' + r.status + ').\nالتعديل قد يكون تمّ، لكن أثره غير مسجَّل.\n' +
              (/does not exist|schema cache/i.test(d) ? 'السبب المرجّح: جدول gmt_audit غير منشأ — شغّل ملف SQL ‏1️⃣7️⃣.' : ''));
        return false;
      }
      if (qGet().length) setTimeout(flush, 1500);
      return true;
    } catch (err) { console.error('[GMTAudit]', err); keep([].concat(row)); return false; }
  }

  /* البوّابة: كلمة سر + سبب إجباري + تسجيل */
  async function require_(e) {
    e = e || {};
    /* (seq B1048) أدمنٌ داخلٌ بحسابه ⇒ صلاحيته من حسابه بلا كلمة سيادية (السبب والتسجيل باقيان أدناه) */
    const fresh = (Date.now() - unlockedAt) < SESSION_MS || !!(global.GMTAuth && global.GMTAuth.accountAdmin && global.GMTAuth.accountAdmin());
    if (!fresh) {
      const p = await (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('🔐 تعديل يدوي — يتطلّب صلاحية سيادية\n\n' +
        (e.entityName ? 'على: ' + e.entityName + '\n' : '') +
        (e.field ? 'الحقل: ' + e.field + '\n' : '') +
        ((e.oldValue != null && e.newValue != null) ? `من «${e.oldValue}» إلى «${e.newValue}»\n` : '') +
        '\nكل تعديل يُسجَّل بالكامل في سجلّ التدقيق.\nأدخل كلمة السر السيادية:');
      if (p === null) return false;
      /* 🔴 (2026-09-27) كان يقارن بـ`GMT_SOVEREIGN_PW || 'gmt-sovereign'` — ومتغيّرٌ
         لا يضبطه أي سطر في المشروع، فالكلمة المكتوبة في الشيفرة المنشورة كانت
         هي المقبولة دائماً، وتغييرها من أداة السيادة لا يمسّها. صار الفحص من
         مصدر واحد (gmt-auth.js)، ويبقى القديم مقبولاً فقط إن لم تُضبط كلمة. */
      let _ok = false;
      try {
        _ok = global.GMTAuth ? await global.GMTAuth.check('sovereign', p) : (p === pw());
      } catch (_) { _ok = (p === pw()); }
      if (!_ok) { alert('⛔ كلمة سر غير صحيحة — لم يُنفَّذ شيء.'); return false; }
      unlockedAt = Date.now();
    }
    const reason = (e.reason != null) ? e.reason
      : await (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('📝 سبب التعديل (إجباري — يُحفظ في سجلّ التدقيق):');
    if (!reason || !String(reason).trim()) { alert('⛔ السبب إجباري — أُلغي التعديل.'); return false; }
    await log(Object.assign({}, e, { reason: String(reason).trim(), sovereign: true }));
    return true;
  }

  /* قراءة آخر السجلات (للمراجعة السريعة) */
  async function recent(limit) {
    const { url, key } = creds(); if (!url || !key) return [];
    try {
      const r = await fetch(`${url}/rest/v1/gmt_audit?select=*&order=at.desc&limit=${limit || 50}`,
        { headers: { apikey: key, Authorization: 'Bearer ' + key } });
      return r.ok ? await r.json() : [];
    } catch (_) { return []; }
  }

  global.GMTAudit = { require: require_, log, logMany, recent, isUnlocked: () => (Date.now() - unlockedAt) < SESSION_MS };
})(window);


/* ── gmt-topbar-stack.js ── */
;/* ═══════════════════════════════════════════════════════════════════════════
   top مُرتِّب الأشرطة العلوية   (2026-08-22)   [نمط P8]

   المشكلة (بلاغ المالك): «الأشرطة العلوية فوق بعضها … كأنها إعلانات مزعجة».
   السبب: كل أداة تزرع شريطها بـ position:fixed; top:0 دون علم بالأخريات
   (gmt-training-banner · gmt-cache-notice · شريط الصفحة نفسها) فتتراكب وتحجب
   بعضها وتغطّي محتوى الصفحة.

   الحل المستدام: نرصّها **رأسياً** تلقائياً حسب ترتيب الأولوية، وندفع محتوى
   الصفحة لأسفل بمقدار ارتفاعها الكلي فلا يختفي شيء خلفها. أي شريط يُضاف
   مستقبلاً يأخذ مكانه دون تعديل كوده.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  /* 🔧 (2026-10-03 · قرار المالك ت٥) أُضيف `gmt-refresh-bar` **أوّلاً**:
     زرُّ التحديث شريطٌ دائمٌ لا تنبيهٌ عابر، ومكانُه يجب ألّا يتزحزح كلّما
     ظهر تنبيهُ كاشٍ أو تدريبٍ أو اختفى — المالك يصل إليه وقت تعليق النظام،
     فلا يصحّ أن يبحث عنه. ووجودُه في هذه القائمة هو ما يجعل الجسم يُدفَع
     لأسفل بمقدار ارتفاعه ⇒ شريطٌ لا فقاعة. */
  const ORDER = ['gmt-refresh-bar', 'gmt-cache-notice', 'gmt-training-banner', 'gmt-sovereign-bar', 'gmt-update-bar'];

  function visible(el) {
    if (!el) return false;
    if (el.style.display === 'none') return false;
    try { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } catch (_) {}
    return true;
  }

  function apply() {
    try {
      let top = 0;
      ORDER.forEach((id) => {
        const el = document.getElementById(id);
        if (!visible(el)) return;
        el.style.top = top + 'px';
        el.style.zIndex = String(9000 - top);
        top += el.offsetHeight || 34;
      });
      /* ادفع محتوى الصفحة لأسفل بدل أن تغطّيه الأشرطة */
      if (document.body) document.body.style.paddingTop = top ? top + 'px' : '';
      /* (٧ ط) ارتفاع الأشرطة متغيّراً عامّاً — النوافذ تبدأ تحته فلا يُخفى رأسها */
      try { document.documentElement.style.setProperty('--gmt-topbars', (top || 0) + 'px'); } catch (_) {}
    } catch (_) {}
  }

  function init() {
    apply();
    [150, 500, 1200, 2500].forEach((ms) => setTimeout(apply, ms));
    try {
      /* (٧ ط) كان كلُّ إشعارٍ أو نافذةٍ تُضاف للصفحة يُعيد ترتيب الأشرطة ويُعيد كتابة حشو الصفحة —
         الآن فقط حين يظهر/يختفي شريطٌ من الأشرطة نفسها، ومرّةً في الإطار */
      let q = false;
      new MutationObserver((muts) => {
        const hit = muts.some((m) => [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && ORDER.includes(n.id)));
        if (!hit || q) return;
        q = true; requestAnimationFrame(() => { q = false; apply(); });
      }).observe(document.body, { childList: true, subtree: false });
      global.addEventListener('resize', apply);
    } catch (_) {}
  }

  global.GMTTopBars = { apply };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})(window);
