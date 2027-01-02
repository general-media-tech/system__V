/* ═══════════════════════════════════════════════════════════════════════════
   gmt-brain.js — 🧠 عقل النظام (مساعد ذكي داخلي)  ·  2026-08-26
   ─────────────────────────────────────────────────────────────────────────
   طلب المالك:
     «بوت داخلي للموظفين والأدمن — ليس للزبائن. يرتبط بتقارير الأخطاء ويفهمها:
      شو يعني هذا الخطأ؟ هل هو خطير؟ شو تأثيره؟ وإذا نسيت كيف أعمل خطوة أو
      عندي موظف جديد يسأله كيف. ويقترح تطويرات. يكون العقل المدبّر للنظام».

   من أين يعرف؟ **لا معرفة مخترعة** — يجمع سياقه من النظام نفسه:
     • `GMT_OWNER_RULES` (19 قاعدة) — كل قاعدة وُلدت من عطل حقيقي.
     • `GMT_GUIDE_*` — دليل الصفحة الحالية زرّاً بزرّ.
     • `GMTWarden.report()` · `GMTMoneyGuard.incidents()` — البلاغات الحيّة.
     • `GMTSelfCheck` — نتائج الفحص الذاتي (أصول · جداول · دوال · هوية).
     • أخطاء الكونسول الملتقطة في هذه الجلسة.

   🔒 الأمان:
     • **داخلي فقط** — لا يُحمَّل في صفحات الزبون (store · site · search · track_order).
     • **قراءة فقط** — لا يعدّل بيانات ولا ينفّذ إصلاحات. يشرح ويقترح، والتنفيذ بيدك.
       (قرار مقصود: نظام مالي — لا يُترك لبوت أن يغيّر أرقاماً.)
     • **المفتاح لا يُوضع في الكود** — يُنادى عبر وسيط (Edge Function). انظر
       `_تفعيل_عقل_النظام.md` لخطوات التفعيل.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTBrain && !global.GMTBrain.__lazy) return;

  /* صفحات الزبون — لا يُحمَّل فيها إطلاقاً */
  var CUSTOMER_PAGES = ['store.html', 'site.html', 'search.html', 'track_order.html', 'hiring.html'];
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (CUSTOMER_PAGES.indexOf(page) !== -1) return;

  var CFG_KEY = 'gmt_brain_endpoint';
  var HIST = [];
  var errLog = (global.__gmtBrainEarly || []).slice(-40);   /* أخطاء قبل ما يتحمّل العقل (gmt-brain-load.js) */

  /* التقاط أخطاء الجلسة — مادة خام لتفسيرها لاحقاً */
  (function captureErrors() {
    var oe = console.error;
    console.error = function () {
      try { if (!global.__gmtSelfLog) errLog.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 300)); if (errLog.length > 40) errLog.shift(); } catch (_) {}
      return oe.apply(console, arguments);
    };
    addEventListener('error', function (e) {
      errLog.push('[JS] ' + (e.message || '') + ' @ ' + (e.filename || '').split('/').pop() + ':' + (e.lineno || ''));
      if (errLog.length > 40) errLog.shift();
    });
    addEventListener('unhandledrejection', function (e) {
      errLog.push('[Promise] ' + String((e.reason && e.reason.message) || e.reason).slice(0, 200));
      if (errLog.length > 40) errLog.shift();
    });
  })();

  /* ── جمع سياق النظام (من النظام نفسه لا من الذاكرة) ── */
  function collectContext() {
    var ctx = { page: page, when: new Date().toLocaleString('ar-SY') };
    try {
      var R = global.GMT_OWNER_RULES;
      if (Array.isArray(R)) ctx.rules = R.map(function (r) {
        return r.id + ' [' + r.severity + ']: ' + r.rule + ' — سببها: ' + r.why;
      });
    } catch (_) {}
    try {
      for (var k in global) {
        if (k.indexOf('GMT_GUIDE_') === 0 && global[k] && global[k].page) {
          var g = global[k];
          ctx.guide = { page: g.page, slides: (g.slides || []).map(function (s) {
            return (s.title || '') + ': ' + (s.body || '') +
              ((s.bullets || []).map(function (b) { return ' • ' + String(b.t || '').replace(/<[^>]+>/g, ''); }).join(''));
          }).slice(0, 12) };
          break;
        }
      }
    } catch (_) {}
    try { if (global.GMTWarden && GMTWarden.report) ctx.warden = String(GMTWarden.report()).slice(0, 2500); } catch (_) {}
    /* (2026-08-26) معرفة الميزات الجديدة — تُرفق دائماً. كان العقل يستقي فقط من دليل
       الصفحة، فلا يعرف الميزات المضافة لاحقاً (الطباعة الجماعية · التقفيل · سجل المبيعات…). */
    try {
      // مكاتب شركات الشحن — ليجيب العقل «وين مكتب المفتي بحماة؟» من بياناتك
      if (global.GMTOffices) {
        ctx.shippingOffices = GMTOffices.all().map(function (o) {
          return o.company + ' · ' + o.city + ' — ' + o.name + ': ' + o.addr + (o.phone ? ' ☎ ' + o.phone : '');
        });
        /* (2026-09-26) أي شركة مفعّل لها التتبّع الإلكتروني — كان العقل يعرف المكاتب
           ولا يعرف «مين فيه تتبّع»، فيجاوب من معرفته العامة بدل بياناتنا. */
        if (GMTOffices.trackUrlOf) {
          ctx.shippingTracking = GMTOffices.companies().map(function (c) {
            var u = GMTOffices.trackUrlOf(c);
            return c + ': ' + (u ? 'التتبّع مفعّل — ' + u : 'لا يوجد تتبّع إلكتروني بعد');
          });
        }
      }
      var U = global.GMT_GUIDE_UPDATES;
      if (U && Array.isArray(U.slides)) ctx.newFeatures = U.slides.map(function (s) {
        return s.title + ' [' + (s.page || '') + ']: ' + (s.body || '') +
          (s.bullets || []).map(function (b) { return ' • ' + (b.t || ''); }).join('');
      });
    } catch (_) {}
    try { if (global.GMTMoneyGuard && GMTMoneyGuard.incidents) ctx.money = JSON.stringify(GMTMoneyGuard.incidents()).slice(0, 1500); } catch (_) {}
    if (errLog.length) ctx.errors = errLog.slice(-15);
    /* تُضمّ لـ errors لا لحقلٍ جديد: الوسيط يرتّب السياق بقائمةٍ ثابتة (errors ثانيها) ويقصّ ما بعد ٢٤ ألف حرف — حقلٌ جديد يأتي بعد القواعد فيُقصّ */
    try { var rp = reportsForBrain(); if (rp.length) ctx.errors = (ctx.errors || []).concat(rp); } catch (_) {}
    /* (OWN-05#11) آخر تقرير «الفحص الشامل» (checks.html) — يقرؤه العقل من أيّ صفحة على هذا الجهاز (آخر ٧ أيام) */
    try {
      var lc = JSON.parse(localStorage.getItem('gmt_last_check_report') || 'null');
      if (lc && lc.at && Date.now() - new Date(lc.at).getTime() < 7 * 864e5)
        ctx.errors = (ctx.errors || []).concat(['[آخر فحص شامل] بتاريخ ' + lc.at + ' — نجح ' + lc.ok + ' · تنبيه ' + lc.warn + ' · فشل ' + lc.bad + '\n' + String(lc.problems || '').slice(0, 2500)]);   /* داخل errors كي لا يقصّه الوسيط */
    } catch (_) {}
    return ctx;
  }
  /* (OWN-05#13 «التقارير تُشارك مع العقل؛ العقل يعرف الأخطاء وطريقة إصلاحها ويصنّفها حسب الخطورة — خطير مقابل كماليات»)
     آخر نتائج الفاحصين في هذه الجلسة تُرفق مع السؤال: تقرير الصحة (healthReport) · الفاحص الذاتي GMTSelfTest · الفاحص الشامل GMTAutoTest.
     الفاشل والتحذير فقط، بعنوانه وتفصيله وطريقة إصلاحه إن كُتبت — بحدٍّ أقصى ٣٠ سطراً (حجم الطلب). قراءة فقط: لا يشغّل فحصاً. */
  var lastHealth = null;
  function reportsForBrain() {
    var out = [];
    function line(src, st, x) {
      var t = String((x && (x.title || x.area)) || '').trim(); if (!t) return;
      out.push('[' + src + '] ' + st + ' ' + t + (x.detail ? ' — ' + String(x.detail).slice(0, 160) : '') +
        ((x.fix || x.todo) ? ' · الإصلاح: ' + String(x.fix || x.todo).slice(0, 160) : ''));
    }
    if (lastHealth && lastHealth.issues) lastHealth.issues.forEach(function (i) { out.push('[تقرير الصحة] ' + String(i).slice(0, 260)); });
    [['الفاحص الذاتي', global.GMTSelfTest], ['الفاحص الشامل', global.GMTAutoTest]].forEach(function (b) {
      var r = []; try { r = (b[1] && b[1].results && b[1].results()) || []; } catch (_) {}
      (Array.isArray(r) ? r : []).forEach(function (x) { if (x && (x.status === 'fail' || x.status === 'warn')) line(b[0], x.status === 'fail' ? 'فشل:' : 'تحذير:', x); });
    });
    return out.slice(0, 30);
  }

  /* ── ② طبقة البيانات الحيّة: يقرأ من قواعدك حسب السؤال (قراءة فقط) ──
     الهدف: لا يجيب كلود من معرفته العامة، بل من **بياناتك أنت**.
     يُستخرج من السؤال ما يلزم فقط — لا تُرسل القاعدة كاملة (خصوصية وتكلفة). */
  /* 🔧 (2026-08-26) الاسم الصحيح للإعداد هو window.GMT_DB (تحقّقت من gmt-config.js:70).
     كان يُقرأ GMT_CONFIG.DATABASES وهو غير موجود ⇒ كل قراءة بيانات كانت تفشل بصمت. */
  function db(name) {
    var C = global.GMT_CONFIG || {};
    var d = (global.GMT_DB && global.GMT_DB[name]) || (C.DATABASES && C.DATABASES[name]) || null;
    if (!d && name === 'MAIN' && global.SUPABASE_URL && global.SUPABASE_KEY) {
      d = { url: global.SUPABASE_URL, key: global.SUPABASE_KEY };   // احتياطي
    }
    return (d && d.url && d.key) ? d : null;
  }
  async function q(dbName, path) {
    var d = db(dbName); if (!d) return null;
    try {
      var r = await fetch(d.url + '/rest/v1/' + path,
        { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  }
  /* يستخرج مصطلح البحث من السؤال (يتجاهل كلمات الاستفهام الشائعة) */
  function searchTerm(question) {
    var stop = ['كم','شو','وين','كيف','ليش','هل','في','من','على','عن','باقي','عندي','عنا','الـ','ال','بدي','اعطيني','أعطيني','كام','متى','الطلب','الاوردر','الأوردر','المنتج','القطعة','رقم'];
    return String(question).replace(/[؟?,.!]/g, ' ').split(/\s+/)
      .filter(function (w) { return w.length >= 3 && stop.indexOf(w) === -1; })
      .slice(0, 3);
  }
  /* (TASK-B0546) ترشيح بالنوع + مجال السعر: أسماء منتجاتنا إنجليزية غالباً ومجموعاتها عربية («بانيل ليد» · «هيد لايت ورؤوس اضائة»)
     ⇒ البحث بكلمات السؤال بالاسم وحده («اضاءة مستمرة») ما بيلاقي شي، والسعر كان يُهمَل كلّياً. */
  var CATS = [   /* الفحص على needText (ة=ه · أإآ=ا) */
    [/اضا|ضوء|(?:^|\s)(?:ال)?ضو(?:ي|ايه)?(?=\s|$)|اناره|لايت|ليد|كشاف|\bled\b|light/i, /اضا|اضائ|ليد|لايت|\bلد\b|تيوب|بانيل/],
    [/فلاش/, /فلاش/], [/مايك|ميكروفون|ميك\b|صوت/, /مايك/], [/ستاند|ترايبود|ترايبود|حامل/, /ستاند|ترايبود|حوامل/],
    [/عدس/, /عدس/], [/كامير|كمرا|كاميرا/, /كامير/], [/درون/, /درون/], [/سوفت|عاكس|عواكس/, /سوفت|عواكس/],
    [/فلتر/, /فلات/], [/حقيب|شنت/, /حقائب/], [/كرت|ذاكر|ميموري/, /كروت/], [/هولدر|موبايل|جوال/, /هولدر|هاتف/],
    [/جيمبال|اوزمو|أوزمو|رونين|مثبت/, /اوزمو|رونين/], [/بطاري|شاحن/, /بطاريات|شواحن/]];
  var FEATS = [[/بطاري|شحن|battery/i, /بطاري|battery|np-?f|mah|li-?ion|rechargeable|قابل.*شحن/i, 'بطارية/شحن'], [/مستمر|continuous/i, null, 'مستمرة']];
  /* (TASK-B0552 · المالك seq B1086 «ادرس العقل: رسالته جامدة بلا خيارات ولا شغل وبعيدة» — صورة: «إضاءة حوالي 50 واط … ميزانيتي أقل من 100$»
     ⇒ اقترح 100$ و110$ ولا اعتبار للواط). الجذر: كلّ رقم بـ$ كان «حوالي» (±30%) · الواط ما بينقرا. الآن: ميزانية «أقل من/تحت/حدّ أقصى» = سقف ما بينتجاوز ·
     «بين X و Y» · «حوالي X» = مجال · الواط لحاله (±40% «أقلّ أو أكتر شوي») — ورقم الواط ما بيختلط بالسعر. */
  /* (BRAIN-X02) الأرقام العربية ٠-٩ والفارسية ۰-۹ والعريضة ⇐ لاتينية · توحيد الحروف · شيل «ال» — دالّة وحدة لكلّ العقل */
  function normDigits(s) {
    return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x6F0; })
      .replace(/[\uFF10-\uFF19]/g, function (c) { return c.charCodeAt(0) - 0xFF10; }).replace(/\u066B/g, '.').replace(/\u066C/g, '');
  }
  function latinNum(s) { return normDigits(s); }
  function normAr(s) { return normDigits(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
  function stripAl(w) { w = String(w || '').replace(/[\u064B-\u065F\u0670\u0640]/g, ''); var m = /^(?:[بوفلك])?ال(?=[\u0600-\u06FF]{3,}$)/.exec(w); return m ? w.slice(m[0].length) : w; }
  /* (BRAIN-F50 · س3172 «زبونه بدها اضاءه ب 20 دولار» جاوب بمايك) الجذر: النيّة كانت تتفحّص على النصّ الخام («إضاءة» بس، «بدو/بدي» بس) ⇒ راح للذكاء الخارجي.
     هلّق كلّ فحص الطلب على نصّ موحَّد (ة=ه · أإآ=ا · ى=ي) · و«عشرين دولار» = 20. امتحانه: tests/harness/t_brain_patterns.js */
  var NUMW = { 'عشره': 10, 'عشرين': 20, 'تلاتين': 30, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'سبعين': 70, 'تمانين': 80, 'ثمانين': 80, 'تسعين': 90, 'ميه': 100, 'مايه': 100, 'ميتين': 200 };
  function needText(s) {
    var W = Object.keys(NUMW).join('|');
    return normAr(s).replace(/(^|\s)((?:ال)?)(?:ترايبوت|تريبود|ترايبوط|ترابيود)(?=\s|$|[؟?،,])/g, '$1$2ترايبود').replace(new RegExp('(^|\\s)((?:ب|بـ)\\s*|(?:بحدود|حوالي|تقريبا|ميزانيه|ميزانيتو|ميزانيتها|تحت|اقل من|لحد|بسعر)\\s+)(?:ال)?(' + W + ')(?=\\s|$)', 'g'), function (m, a, b, w) { return a + b + NUMW[w]; })
      .replace(new RegExp('(^|\\s)(' + W + ')(?=\\s*(?:\\$|دولار|دولر))', 'g'), function (m, a, w) { return a + NUMW[w]; });
  }
  function parseNeed(qs) {
    var t = needText(qs), need = { budget: null, watt: null };
    var NUM = '(\\d+(?:\\.\\d+)?)', CUR = '\\s*(?:\\$|دولار|دولر|usd)?';
    var m;
    if ((m = t.match(new RegExp('بين\\s*' + NUM + CUR + '\\s*(?:و|-|الى|إلى)\\s*' + NUM + CUR, 'i')))) need.budget = { min: +m[1], max: +m[2], mode: 'between' };
    else if ((m = t.match(new RegExp('(?:اقل|تحت|ما\\s*بد(?:و|ه|ها|هم)\\s*(?:تتجاوز|يتجاوز|(?:ت|ي)دفع[وا]*\\s*(?:اكتر|اكثر))|حد(?:ه|ي|ها)?\\s*(?:الاعلي|اقصي)|ما\\s*(?:ت|ي)تجاوز|لحد|max)\\s*(?:من\\s*)?(?:ال\\s*)?' + NUM, 'i')))) need.budget = { max: +m[1], mode: 'max' };
    else if ((m = t.match(new RegExp('(?:اكثر|أكثر|اكتر|أكتر|فوق|اعلى|أعلى|يزيد)\\s*(?:من\\s*)?' + NUM + '\\s*(?:\\$|دولار|دولر|usd)', 'i')))) need.budget = { min: +m[1], mode: 'min' };
    else if ((m = t.match(new RegExp('ميزاني\\S*\\s*' + NUM, 'i'))) || (m = t.match(new RegExp(NUM + '\\s*(?:\\$|دولار|دولر|usd)|\\$\\s*' + NUM, 'i')))) { var v = +(m[1] || m[2]); need.budget = { target: v, min: Math.floor(v * 0.7), max: Math.ceil(v * 1.3), mode: 'around' }; }
    /* «إضاءة ب20» / «بحدود 30» بلا كلمة دولار — بس إذا الجملة فيها صنف */
    if (!need.budget && CATS.some(function (c) { return c[0].test(t); }) && (m = t.match(/(?:^|\s)(?:ب|بحدود|حوالي|تقريبا|بسعر|سعرها|سعرو)\s*ـ?\s*(\d{1,5})(?!\s*(?:w|واط|وات|mm|ملم|انش|متر|سم|ميجا|gb|جيجا|mah|[a-z0-9]))(?=\s|$|[.،,؟?!])/i))) { var u = +m[1]; need.budget = { target: u, min: Math.floor(u * 0.7), max: Math.ceil(u * 1.3), mode: 'around' }; }
    if ((m = t.match(/(\d{1,4})\s*(?:w\b|واط|وات|watt)/i))) { var w = +m[1]; need.watt = { target: w, min: Math.floor(w * 0.6), max: Math.ceil(w * 1.4) }; }
    return need;
  }
  function priceOf(qs) { var b = parseNeed(qs).budget; return b ? (b.target != null ? b.target : (b.max != null ? b.max : b.min)) : null; }
  /* قوّة المنتج بالواط: من الاسم («SL60W») أو الوصف («بقوة 60 واط») — بلا تخمين من أرقام الموديل */
  function wattOf(p) {
    var specs = p.specs; if (typeof specs === 'string') { try { specs = JSON.parse(specs); } catch (_) { specs = {}; } }
    var txt = latinNum(String(p.name || '') + ' ' + ((specs && (specs.__desc || specs.power || specs['القدرة'] || specs['الطاقة'])) || ''));
    var m = txt.match(/(\d{1,4})\s*(?:w\b|واط|وات|watt)/i) || String(p.name || '').match(/[a-z](\d{2,3})w\b/i);
    return m ? +m[1] : null;
  }
  /* ══ (TASK-B0553 · طابور Q2 · B1078 «درّبه على كلّ شي») الفهم بلا قاعدة: النوع (CATS) + الميزانية + الواط ══ */
  function understand(qs) {
    var groups = [], t = needText(qs); CATS.forEach(function (c) { if (c[0].test(t)) groups.push(String(c[1])); });
    if (groups.length > 1) groups = groups.filter(function (g) { return g !== String(/بطاريات|شواحن/); });
    return { groups: groups, need: parseNeed(qs) };
  }
  function loadBank() {
    if (global.GMT_BRAIN_BANK) return Promise.resolve(global.GMT_BRAIN_BANK);
    return new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-brainbank.js?v=20261215b1502'; sc.onload = function () { res(global.GMT_BRAIN_BANK || []); }; sc.onerror = function () { res([]); }; document.head.appendChild(sc); });
  }
  /* (BRAIN-F32 · seq 2693) محرّك الذكاء: أسئلة المدير (أربح منتجات · الفروع · رأس المال · الراكد · الصين · التحصيل · الأسعار) — تحميل كسول */
  var INT_P = null;
  function loadIntel() {
    if (global.GMTIntel) return Promise.resolve(global.GMTIntel);
    if (!INT_P) INT_P = new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-intel.js?v=20261215b3034'; sc.onload = function () { res(global.GMTIntel || null); }; sc.onerror = function () { INT_P = null; res(null); }; document.head.appendChild(sc); });
    return INT_P;
  }
  /* (BRAIN-D06) مصادر الجواب من البيانات الحيّة: مخزون · عالطريق · سعر · أوردر · مبيعات · نواقص · أفريج — تحميل كسول لأوّل سؤال */
  var SRC_P = null;
  function loadSources() {
    if (global.GMTBrainSources) return Promise.resolve(global.GMTBrainSources);
    if (!SRC_P) SRC_P = new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-brain-sources.js?v=20261215b2902'; sc.onload = function () { res(global.GMTBrainSources || null); }; sc.onerror = function () { SRC_P = null; res(null); }; document.head.appendChild(sc); });
    return SRC_P;
  }
  /* (BRAIN-Y02) صندوق الإدارة والديون بنفس حساب «المحاسبة» */
  var MNY_P = null;
  function loadMoney() {
    if (global.GMTBrainMoney) return Promise.resolve(global.GMTBrainMoney);
    if (!MNY_P) MNY_P = new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-brain-money.js?v=20261215b3051'; sc.onload = function () { res(global.GMTBrainMoney); }; sc.onerror = function () { MNY_P = null; res(null); }; document.head.appendChild(sc); });
    return MNY_P;
  }
  /* (BRAIN-Y02) أسئلة المصاري قبل أيّ جواب محفوظ أو بحث منتج: «مين عليه دين» كان يرجّع رابط بلا أرقام و«صناديق النقاط» يدوّر منتج */
  function moneyIO() { return { get: function (p) { return q('MAIN', p); }, all: qAll, sales: function (P) { return periodSales(P, null); }, notes: function () { return noteRpc('list').then(function (r) { return r && r.ok ? (r.list || []).length : 0; }); } }; }
  /* (BRAIN-Y06) ملخّص اليوم بيطلع لحاله أوّل فتحة للعقل باليوم (للإدارة) · بينطفى بزرّ · ما بينبعت لحدا وما بيستهلك رصيد */
  var BRIEF_KEY = 'gmt_brain_brief';
  async function dailyBrief(add) {
    var day = new Date().toDateString(), last = null;
    try { last = localStorage.getItem(BRIEF_KEY); } catch (_) {}
    if (!isAdm() || last === 'off' || last === day) return;
    try {
      var MN = await loadMoney(); if (!MN) return;
      var html = await MN.answer({ brief: true }, '', moneyIO(), h, normAr); if (!/ملخّص اليوم/.test(html)) return;
      var lg = document.getElementById('gb-log'); if (!lg || lg.querySelector('.gb-me')) return;   /* سأل قبل ما يوصل ⇒ ما منقاطعه */
      var d = add('bot', html + '<br><button type="button" data-gb-briefoff style="margin-top:6px;border:0;background:none;color:#64748b;font-size:11px;font-weight:800;text-decoration:underline;cursor:pointer;padding:4px 0">لا تعرضه لحاله</button>');
      try { localStorage.setItem(BRIEF_KEY, day); } catch (_) {}
      var off = d.querySelector('[data-gb-briefoff]'); if (off) off.onclick = function () { try { localStorage.setItem(BRIEF_KEY, 'off'); } catch (_) {} off.outerHTML = '<span style="font-size:11px;color:#64748b">تمام — اكتب «ملخّص اليوم» إذا بدّك ياه.</span>'; };
    } catch (e) { try { console.warn('[GMTBrain] brief', e); } catch (_) {} }
  }
  /* (BRAIN-Y03) «جهّز …» ⇐ معاينة ورابط للصفحة معبّاية — بلا أيّ كتابة */
  function lazy(src, name) { return global[name] ? Promise.resolve(global[name]) : new Promise(function (ok) { var sc = document.createElement('script'); sc.src = src; sc.onload = function () { ok(global[name] || null); }; sc.onerror = function () { ok(null); }; document.head.appendChild(sc); }); }
  /* (6ت · طلب C س3112) «قديش باقي بقسيمة …» ⇒ قراءة بدالّة القسائم (موظّف مسجّل) — الاسم والجوّال ما بيطلعوا لأيّ ذكاء خارجي */
  async function voucherQ(text) {
    var t = String(text || '').replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
    if (!/(?:قسيم[ةه]|قسايم|قسائم|كوبون|البطاق[ةه]\s+الشرائي)/.test(t) || !/(?:رصيد|باقي|ضل|قديش|[أا]ديش|(?:^|\s)كم(?=\s)|فيها|شو\s)/.test(t) || /(?:^|\s)(?:و)?(?:اعمل|سوي|سجل|طلع|اصدر|جدد)/.test(t)) return null;
    var ph = /(?:\+?963|00963|0)?9\d{2}[\s-]?\d{3}[\s-]?\d{3}/.exec(t), code = /(?:^|\s)((?:V-)?(?=[A-Z-]*\d)(?=[\d-]*[A-Z])[A-Z0-9-]{4,20}|V-[A-Z0-9]{3,20})(?=\s|$|؟|\?)/i.exec(t);
    var key = ph ? ph[0].replace(/\D/g, '') : code ? code[1] : '';
    if (!key) return 'اكتبلي رقم القسيمة أو جوّال الزبون — مثلاً: «قديش باقي بقسيمة 09xxxxxxxx».';
    var V = await lazy('gmt-voucher.js?v=20261215b2613', 'GMTVoucher'); if (!V) return 'ما قدرت أحمّل القسائم — جرّب كمان شوي.';
    var r = null; try { r = await V.find(key); } catch (_) {}
    if (!r || !r.ok) return r && r.why === 'staff_only' ? '🔒 رصيد القسائم للموظّف المسجّل دخوله بس.' : 'ما قدرت أقرا القسائم هلّق — جرّب من شاشة القسائم.';
    var L = r.list || [];
    if (!L.length) return 'ما في قسيمة فيها رصيد بهالرقم.';
    var sum = L.reduce(function (a, v) { return a + Number(v.balance || 0); }, 0), usd = function (n) { return Math.round(Number(n || 0) * 100) / 100 + '$'; };
    return '🎫 <b>الرصيد المتاح: ' + usd(sum) + '</b>' + L.map(function (v) { return '<br>• ' + esc(v.code) + (v.name ? ' — ' + esc(v.name) : '') + ': ' + usd(v.balance); }).join('');
  }
  /* (6ت · طلب I) «المركز المعتمد»: قراءة بس — العقل بيفتح شاشته والأرقام بتنحسب هنيك (GMTCenter.statement). لا تسعير ولا حفظ */
  /* (BRAIN-F57) «بكم الجملة كاميرا كذا» · «كم الحدّ الأدنى» من غير الأدمن: المركز ⇐ سعر الإدارة عليه · الموظّف ⇐ سعر المبيع ووين بيلاقي الحدّ */
  function floorTerm(text) {
    var t = normAr(String(text || '')).replace(/[؟?.،,!]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!t || t.length > 120) return null;
    if (!/(?:^|\s)(?:ب|لل|ع)?(?:ال)?جمله(?=\s|$)|(?:^|\s)(?:ال)?حد(?:ه|ها|و)?\s+(?:ال)?ادني|(?:^|\s)(?:اقل|ادني)\s+(?:سعر|شي|حق)|(?:^|\s)(?:انزل|بنزل|نزل|انزلو|انزله|انزلها|بنزله)(?=\s|$)/.test(t)) return null;
    if (/(?:^|\s)(?:تحت|(?:ال|لل)?مخزون|(?:ال|لل)?كميه|(?:ال|لل)?زبون|(?:ال|لل)?زباين|(?:ال)?فاتوره|كل|اكتب\S*|صيغ\S*|ترجم\S*)(?=\s|$)/.test(t) || /(?:^|\s)نزل\s+(?:سعر|من|ال)/.test(t)) return null;
    var w = t.split(' ').filter(function (x) { return !/^(?:و|ب|ل|لل|ع)?(?:ال)?(?:جمله|حد|حده|حدها|حدو|ادني|اقل|سعر|سعره|سعرو|سعرها|شي|حق|انزل|بنزل|نزل|انزلو|انزله|انزلها|بنزله|شو|كم|بكم|قديش|بقديش|هو|هي|في|فيني|بقدر|اقدر|ممكن|لازم|ما|من|عن|على|ل|ب|لحد|هاد|هاي|هالمنتج|هالقطعه|يا|عقل|طيب|هلق|بيع|ابيع|بيعو|ابيعو|بيعه|ابيعه|ابيعها|لو|سمحت|عندنا|عنا|دون|تبع|تبعه|تبعها|اعطيني|عطيني|مسموح|المسموح|مبيع|بيطلع|بدي|اعرف|لوين)$/.test(x); }).join(' ');
    return { w: w };
  }
  /* (BRAIN-F58 · سجلّ 3287) «مكتب المدير»: مجموع الأوردرات · شركات الشحن · الأخطاء بشرحها · شبكة العلاقات · القطعة على العدسة — gmt-brain-desk.js */
  var DESK_V = '20261215b3024';
  function desk() { return lazy('gmt-brain-desk.js?v=' + DESK_V, 'GMTBrainDesk'); }
  function relnet() { return lazy('gmt-relnet.js?v=20261215b3034', 'GMTRelNet'); }
  function deskIO() {
    return { admin: isAdm(), branch: myBranch, all: qAll, period: periodOf, relnet: relnet,
      stmt: async function () { var S = await lazy('gmt-carrierstmt.js?v=20261215b3051', 'GMTCarrierStmt'); if (!S || !S.amountOf) throw new Error('carrierstmt'); return S; },
      errors: async function (d) { await ensureSysErr(); return global.GMTSysErr ? GMTSysErr.load(d) : null; },
      suggest: function () { return lazy('gmt-suggest.js?v=20261215b3040', 'GMTSuggest'); },
      branches: async function () { return (await q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true&order=sort_order')) || []; },
      products: async function () { var B = await this.branches(); return qAll('products?select=id,name,price,group_name,category,brand,alt_names,compat' + B.map(function (b) { return ',' + encodeURIComponent(b.key_name); }).join('') + '&order=id'); },
      last: function () { var x = HIST[HIST.length - 1]; return x && x.slots && x.slots.product || ''; } };
  }
  async function deskQ(text) {
    var D = await desk(); if (!D) return null; D._relnet = relnet;
    var w = D.intent(text); return w ? await D.answer(w, deskIO(), h) : null;
  }
  async function floorQ(text) {
    if (isAdm()) return null; var f = floorTerm(text); if (!f) return null;
    if (global.GMTCenter && global.GMTCenter.on && global.GMTCenter.on()) { var B = await lazy('gmt-brain-center.js?v=20261215b2933', 'GMTBrainCenter'); return (f.w && B && await B.answer('بكم محسوب علي ' + f.w, { adm: false, esc: esc, center: function () { return lazy('gmt-center.js?v=20261215b2933', 'GMTCenter'); } })) || 'بمركزك ما في سعر جملة ولا حدّ أدنى مكتوب: السعر الاسترشادي للبيع، و«سعر الإدارة عليك» تحته. اكتبلي اسم القطعة وبعطيك ياه.'; }
    var p = f.w ? await localAnswer('سعر ' + f.w) : '';
    return (p ? p + '<br>' : '') + '🔒 سعر الجملة للإدارة، فما بكتبه هون. إذا بدّك تعرف لوين فيك تنزل: افتح المنتج بنقطة البيع واكبس «أظهر الحدّ الأدنى والجملة».' + (f.w ? '' : ' وإذا بدّك سعر المبيع اكتبلي اسم القطعة.');
  }
  async function centerQ(text) {   /* الفهم والأجوبة كلّها بـgmt-brain-center.js (BRAIN-F54) — هون بس إيمتى بيتحمّل */
    var t = String(text || ''), on = !!(global.GMTCenter && global.GMTCenter.on && global.GMTCenter.on());
    if (!on && !/مركز|مراكز|[إا]دار[ةه]/.test(t)) return null;
    var B = await lazy('gmt-brain-center.js?v=20261215b2933', 'GMTBrainCenter'); if (!B) return null;
    return B.answer(t, { adm: isAdm(), esc: esc, center: function () { return lazy('gmt-center.js?v=20261215b2933', 'GMTCenter'); } });
  }
  if (global.document) global.document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-bcen]'); if (!b || !global.GMTCenter) return;
    e.preventDefault(); global.GMTCenter[b.getAttribute('data-bcen') === 'mine' ? 'mine' : 'admin'](b.getAttribute('data-b') || undefined);
  }, true);
  /* (BRAIN-Y12 · س3172) «افتح <شاشة>» ⇒ زرّ للشاشة (ما بينقلك لحاله — ممكن يكون بإيدك شي ما انحفظ). أطول اسم أوّلاً */
  var SCREENS = [
    ['inventory.html', 'الجرد', 0, 'الجرد|المخزون|المخزن|شاشه الجرد'],
    ['purchase.html', 'المشتريات', 1, 'المشتريات|فواتير الشرا|فواتير الشراء|الشحنات'],
    ['orders.html', 'الأوردرات', 0, 'الاوردرات|الطلبات|الاوردر'],
    ['pos.html', 'نقطة البيع', 0, 'نقطه البيع|الكاشير|البيع|نقاط البيع'],
    ['admin_pos.html', 'إدارة نقطة البيع', 1, 'اداره نقطه البيع|اداره نقاط البيع|ادمن نقطه البيع'],
    ['الإدارة.html', 'الإدارة', 1, 'الاداره|لوحه الاداره'],
    ['sales_log.html', 'سجلّ المبيعات', 1, 'سجل المبيعات|المبيعات'],
    ['أداة_التسويات.html', 'التسويات', 1, 'التسويات|اداه التسويات'],
    ['المنتجات.html', 'المنتجات', 0, 'المنتجات'],
    ['العروض_والتسعير.html', 'العروض والتسعير', 0, 'العروض والتسعير|عروض السعر|العروض|التسعير'],
    ['admin_pos.html?tab=debts', 'الديون', 1, 'الديون|الدين|دفتر الديون'],
    ['admin_pos.html?tab=expenses', 'المصاريف', 1, 'المصاريف|المصروفات'],
    ['admin_pos.html?tab=customers', 'الزبائن', 1, 'الزبائن|الزباين'],
    ['admin_pos.html?tab=accounting', 'المحاسبة', 1, 'المحاسبه|الصناديق|الحسابات'],
    ['guarantee_admin.html', 'إدارة الكفالة', 1, 'الكفاله|الكفالات|اداره الكفاله'],
    ['repair.html', 'الصيانة', 0, 'الصيانه|التصليح'],
    ['admin_store.html', 'إدارة المتجر', 1, 'اداره المتجر'],
    ['store.html', 'المتجر', 0, 'المتجر'],
    ['labels.html', 'الملصقات', 0, 'الملصقات|اللصقات|طابعه الملصقات'],
    ['مركز_الإشعارات.html', 'الإشعارات', 0, 'الاشعارات|مركز الاشعارات'],
    ['مركز_القيادة.html', 'مركز القيادة', 1, 'مركز القياده|القياده'],
    ['الأمان_والمستخدمون.html', 'الأمان والمستخدمين', 1, 'المستخدمين|المستخدمون|الامان|الامان والمستخدمين|الموظفين'],
    ['سجل_الأجهزة.html', 'سجلّ الأجهزة', 1, 'سجل الاجهزه|السيريالات|الارقام التسلسليه'],
    ['فحص_السعر.html', 'فحص السعر', 0, 'فحص السعر'],
    ['ما_يجب_شراؤه.html', 'ما يجب شراؤه', 1, 'ما يجب شراوه|ما يجب شراؤه|النواقص'],
    ['سلة_المحذوفات.html', 'سلّة المحذوفات', 1, 'المحذوفات|سله المحذوفات|السله'],
    ['مستودع.html', 'المستودع', 0, 'المستودع'],
    ['شو_الجديد.html', 'شو الجديد', 0, 'شو الجديد']
  ];
  function openQ(text) {
    var t = String(text || '').replace(/[أإآ]/g, 'ا').replace(/[\u064B-\u0652ـ]/g, '').replace(/ة/g, 'ه').replace(/[؟?!.،]/g, ' ').replace(/\s+/g, ' ').trim();
    var m = /^(?:(?:يا عقل|عقل|يا|لو سمحت|هلق|ممكن|بدي|رجاء)\s+)*(?:و)?(?:افتحلي|افتح لي|افتح|فتحلي|فتح لي|فوتني|فوت|دخلني|ادخلني|ادخل|خدني|خذني|وديني|ودني|روحني|روح|انقلني)\s+(?:(?:لعند|على|علي|ع|الي)\s+)?(?:(?:ال)?(?:شاشه|صفحه|قسم|تبويب|اداه)\s+)?(.+?)(?:\s+(?:لو سمحت|هلق|بسرعه))?$/.exec(t);
    if (!m) return null;
    var name = m[1].replace(/^(?:ل|عال|ع ال)(?=\S{3})/, 'ال'), hit = null;
    for (var i = 0; i < SCREENS.length && !hit; i++) {
      var al = SCREENS[i][3].split('|');
      for (var j = 0; j < al.length; j++) if (name === al[j] || name === al[j].replace(/^ال/, '')) { hit = SCREENS[i]; break; }
    }
    if (!hit) return null;
    if (hit[2] && !isAdm()) return '🔒 شاشة «' + hit[1] + '» للإدارة.';
    return '<a href="' + hit[0] + '" style="display:inline-block;margin-top:4px;min-height:44px;line-height:28px;border-radius:11px;padding:8px 16px;font-size:14px;font-weight:800;background:#1f348f;color:#fff;text-decoration:none">افتح «' + hit[1] + '»</a>';
  }
  /* (BRAIN-Y09 · س3193) دفتر الملاحظات: «ملاحظة: …» · «ذكرني …» · «ملاحظاتي». بالقاعدة بدالّة gmt_note (كلّ واحد بيشوف ملاحظاته)،
     وما بتنسجّل بسجلّ أسئلة العقل ولا بتروح لأيّ ذكاء خارجي (LAST_SRC = 'private') */
  async function noteRpc(op, p) {
    var d = db('MAIN'); if (!d) return null;
    var r = await global.fetch(d.url + '/rest/v1/rpc/gmt_note', { method: 'POST', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_op: op, p: p || {} }) });
    return r.ok ? await r.json() : null;
  }
  var NOTE_WHY = '🔒 الدفتر للداخل بحسابه — اطلع من الحساب وادخل من جديد.';
  function noteAct(body) {   /* «لازم سجل مصروف …» ⇒ زرّ يجهّز العملية */
    var P = global.GMTBrainOps, b = String(body || '').replace(/^(?:لازم|بدي|بدنا|مشان)\s+/, '');
    return P && P.isCommand && P.isCommand(b) ? '<button type="button" data-bnote-run="' + esc(b).replace(/"/g, '&quot;') + '" style="margin-inline-start:6px;min-height:36px;border:1.5px solid #1f348f;border-radius:9px;background:#fff;color:#1f348f;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;padding:4px 10px">جهّزها</button>' : '';
  }
  function noteList(L) {
    if (!L.length) return '📒 دفترك فاضي. اكتب «ملاحظة: …» وبحفظها.';
    return '📒 <b>ملاحظاتك المفتوحة (' + L.length + ')</b>' + L.map(function (x) {
      var d = new Date(x.at);
      return '<div data-bnote-row style="border:1px solid #e2e8f0;border-radius:11px;padding:8px 10px;margin-top:7px;overflow-wrap:anywhere">' + esc(x.body) + '<div style="margin-top:5px;font-size:11.5px;color:#64748b">' + (isNaN(d) ? '' : d.getDate() + '/' + (d.getMonth() + 1)) +
        ' <button type="button" data-bnote-done="' + esc(x.id) + '" style="margin-inline-start:6px;min-height:36px;border:0;border-radius:9px;background:#15803d;color:#fff;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;padding:4px 12px">✓ خلصت</button>' + noteAct(x.body) + '</div></div>';
    }).join('');
  }
  async function noteQ(text) {
    var t = String(text || '').replace(/[\u064B-\u0652ـ]/g, '').trim(), n = t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
    var lead = '^(?:(?:يا عقل|عقل|لو سمحت|هلق|رجاء)[\\s،,]+)*';
    var add = new RegExp(lead + '(?:و)?(?:(?:(?:سجل|اكتب|دون|حط|ضيف|خلي)(?:لي|ها|ي)?\\s+)?(?:عندك\\s+)?ملاحظه(?:\\s+(?:عندك|بالدفتر))?\\s*(?:[:：\\-]|،|\\s)|(?:دون|دونلي)\\s+(?:عندك\\s+)?|ذكرني(?:\\s+(?:انه|اني|ب(?=\\s)))?\\s+)\\s*').exec(n);
    var list = new RegExp(lead + '(?:(?:شو|ورجيني|اعرض|اعرضلي|افتح|افتحلي|وين|هات)\\s+)?(?:(?:هي|كل)\\s+)?(?:ملاحظاتي|ملاحظاتنا|الملاحظات|دفتر\\s+(?:ال)?ملاحظات(?:ي)?|دفتري)\\s*[؟?]?$').test(n);
    if (!add && !list) return null;
    if (add && !list) {
      var body = t.slice(add[0].length).replace(/^[\s:：،\-]+/, '').trim(); if (!body) return 'شو بدّك أكتب؟ مثلاً: «ملاحظة: رجّع 100 لدرعا».';
      if (/^(?:على|علي|ع)\s+(?:ال)?(?:فاتوره|فاتورة|اوردر|أوردر|منتج)/.test(body)) return null;   /* ملاحظة على فاتورة/منتج مو للدفتر */
      await lazy('gmt-brain-ops.js?v=20261215b3051', 'GMTBrainOps');
      var a = null; try { a = await noteRpc('add', { body: body }); } catch (_) {}
      if (!a) return '⚠️ ما انحفظت — ما قدرت أوصل للقاعدة. جرّب كمان مرّة.';
      if (!a.ok) return a.why === 'staff_only' ? NOTE_WHY : '⚠️ ما انحفظت (الملاحظة طويلة أو فاضية).';
      return '📝 <b>انكتبت بدفترك:</b> ' + esc(body) + noteAct(body) + '<div style="font-size:11.5px;color:#64748b;margin-top:4px">بتشوفها إنت بس · «ملاحظاتي» بتعرضها كلّها (' + (a.list || []).length + ')</div>';
    }
    await lazy('gmt-brain-ops.js?v=20261215b3051', 'GMTBrainOps');
    var r = null; try { r = await noteRpc('list'); } catch (_) {}
    if (!r) return '⚠️ ما قدرت أقرا الدفتر هلّق.';
    return r.ok ? noteList(r.list || []) : NOTE_WHY;
  }
  if (global.document) global.document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-bnote-done],[data-bnote-run]'); if (!b) return;
    e.preventDefault();
    if (b.hasAttribute('data-bnote-run')) { openPanel(b.getAttribute('data-bnote-run')); return; }
    b.disabled = true;
    noteRpc('done', { id: b.getAttribute('data-bnote-done') }).then(function (r) {
      var row = b.closest('[data-bnote-row]');
      if (r && r.ok && row) { row.style.opacity = '.55'; b.textContent = 'انشطبت ✓'; } else { b.disabled = false; toast('⚠️ ما انشطبت — جرّب كمان مرّة'); }
    }).catch(function () { b.disabled = false; toast('⚠️ ما انشطبت — جرّب كمان مرّة'); });
  }, true);
  /* (6ت · ACC-F03 · طلب I) «شو عليه فلان · أمانة فلان · شو معه · كشف حساب» ⇒ من GMTDebts.everyone() (بيحترم الأسماء المدموجة). للأدمن · قراءة بس */
  async function personQ(text) {
    var t = String(text || '').replace(/[\u064B-\u0652ـ]/g, '').replace(/[؟?!.]+\s*$/, '').trim(), n = t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    var lead = '^(?:(?:يا عقل|عقل|لو سمحت|هلق|رجاء)\\s+)*', m, kind = '';
    if (new RegExp(lead + 'ادمج\\s+\\S').test(n)) kind = 'merge';
    else if ((m = new RegExp(lead + '(?:(?:شو|قديش|اديش|كم)\\s+)?(?:امانه|وديعه)\\s+(?!عند(?=\\s))(.+)$').exec(n))) kind = 'dep';
    else if ((m = new RegExp(lead + '(?:(?:ورجيني|اعرض|افتح|شو|هات)\\s+)?كشف(?:\\s+حساب)?\\s+(.+)$').exec(n))) kind = 'st';
    else if ((m = new RegExp(lead + '(?:شو|قديش|اديش|كم)\\s+(?:(?:باقي|ضل)\\s+)?(?:اله|الو|الها|له|لها|عليه|عليها|علي|معه|معها|مع|عنده|عندها|عند|حساب)\\s+(.+)$').exec(n))) kind = 'q';
    if (!kind || !isAdm()) return null;
    var page = '<br><a href="admin_pos.html?tab=debts" style="display:inline-block;margin-top:6px;border-radius:11px;padding:8px 14px;font-size:14px;font-weight:800;background:#1f348f;color:#fff;text-decoration:none">افتح الأشخاص</a>';
    if (kind === 'merge') return 'دمج اسمين بيتعمل من صفحة الأشخاص بكبستك إنت:' + page;
    var name = t.slice(t.length - m[1].length).trim();
    if (!name || /\d/.test(name) || name.split(/\s+/).length > 3) return null;
    var D = global.GMTDebts, whole = typeof global.loadDebts === 'function';
    if (!whole || !D || !D.everyone) return kind === 'q' ? null : 'حساب «' + esc(name) + '» (ديونه وأمانته وأغراضه) بصفحة الأشخاص:' + page;
    var L = null;
    try {
      try { D.everyone(); } catch (_) { await global.loadDebts(); }
      var P = global.GMTPeople || await lazy('gmt-people.js?v=20261215b2639', 'GMTPeople'); if (P && P.load) await P.load();
      if (global.GMTDeposits) await global.GMTDeposits.load();
      L = D.everyone();
    } catch (_) {}
    if (!L) return null;
    var words = D.normName(name).split(' ').filter(Boolean);
    var hit = L.filter(function (p) { var f = ' ' + String(p.find || D.normName(p.name)) + ' '; return words.every(function (w) { return f.indexOf(' ' + w + ' ') >= 0; }); });
    if (!hit.length) return kind === 'st' || kind === 'dep' ? 'ما لقيت شخص باسم «' + esc(name) + '».' + page : null;
    var usd = function (v) { return Math.round(Number(v || 0) * 100) / 100 + '$'; };
    return hit.slice(0, 4).map(function (p) {
      var rows = [];
      if (p.owedMe > 0.005) rows.push('إلك عنده: <b>' + usd(p.owedMe) + '</b>');
      if (p.iOwe > 0.005) rows.push('إلو عندك: <b>' + usd(p.iOwe) + '</b>');
      if (p.owedMe > 0.005 && p.iOwe > 0.005) rows.push('الصافي: ' + (p.net >= 0 ? 'إلك ' : 'إلو ') + usd(Math.abs(p.net)));
      if (p.trust > 0.005) rows.push('أمانة إله: <b>' + usd(p.trust) + '</b>');
      if (p.pcs) rows.push('معه أغراض: <b>' + p.pcs + '</b>');
      return '👤 <b>' + esc(p.name) + '</b><br>' + (rows.join('<br>') || 'ما عليه ولا إله شي.') + (D.openPerson ? '<br><button type="button" data-bperson="' + esc(p.key).replace(/"/g, '&quot;') + '" style="margin-top:6px;min-height:40px;border:0;border-radius:10px;padding:6px 14px;font:inherit;font-size:13px;font-weight:800;background:#1f348f;color:#fff;cursor:pointer">افتح صفحته</button>' : '');
    }).join('<br><br>') + (hit.length > 4 ? '<br>… و' + (hit.length - 4) + ' كمان' : '');
  }
  if (global.document) global.document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-bperson]'); if (!b || !global.GMTDebts || !global.GMTDebts.openPerson) return;
    e.preventDefault(); global.GMTDebts.openPerson(b.getAttribute('data-bperson'));
  }, true);
  /* (6ت · STO-Y14 · طلب C) «مين حاجز مسبقاً · مين ناطر عربون · افتح الحجوزات · وصل عربون حجز فلان». قراءة بس؛ تثبيت العربون بكبسة الموظّف.
     أسماء الزبائن ⇒ خاصّ (بلا سجلّ أسئلة ولا ذكاء خارجي) · الجوّال ما بينعرض */
  async function resvQ(text) {
    var t = String(text || '').replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[؟?!.،]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:(?:يا عقل|لو سمحت|عقل|يا|هلق)\s+)+/, '');
    if (!/(?:حجوزات|حجز|حاجز|حاجزين|حاجزه|محجوز|محجوزه|عربون|عرابين)(?=\s|$)/.test(t) || /عرض\s+(?:ال)?سعر|تذكره|سياره|فندق|طيران/.test(t)) return null;
    var openW = /(?:^|\s)(?:افتح|افتحلي|خدني|وديني|فوت|دخلني)(?=\s)/.test(t), paid = /(?:وصل|وصلنا|دفع|حول|بعت|سجل|اندفع|استلمت)(?:\S*)\s+(?:.*\s)?(?:ال)?عربون|(?:ال)?عربون\s+(?:.*\s)?(?:وصل|اندفع)/.test(t);
    if (paid && /(?:^|\s)(?:ما|لسا|مين|بدون)\s+(?:\S+\s+)?(?:دفع|وصل|حول|بعت)/.test(t)) paid = false;   /* «مين لسا ما دفع العربون» سؤال مو خبر */
    var listW = /(?:^|\s)(?:مين|شو|ورجيني|اعرض|اعرضلي|كم|قديش|اديش|هات|في)(?=\s)|^(?:ال)?(?:حجوزات|عرابين)(?=\s|$)/.test(t);
    if (!openW && !paid && !listW) return null;
    var go = typeof global.openReservationsPanel === 'function' ? '<br><button type="button" data-bres-open style="margin-top:6px;min-height:44px;border:0;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;background:#1f348f;color:#fff;cursor:pointer">افتح الحجوزات</button>'
      : '<br><a href="orders.html?bres=1" style="display:inline-block;margin-top:6px;border-radius:11px;padding:8px 14px;font-size:14px;font-weight:800;background:#1f348f;color:#fff;text-decoration:none">افتح الحجوزات</a>';
    if (openW && !paid) return 'الحجوزات المسبقة بصفحة الأوردرات:' + go;
    var L = await q('MAIN', 'gmt_reservations?select=name,customer_name,item,product_name,qty,full_price,total_amount,deposit,status&status=in.(requested,reserved,arrived)&order=created_at.desc&limit=500');
    if (!Array.isArray(L)) return 'ما قدرت أقرا الحجوزات هلّق — افتحها من الأوردرات.' + go;
    var ST = { requested: 'ناطر عربون', reserved: 'محجوز', arrived: 'وصلت القطعة' }, usd = function (v) { return Math.round(Number(v || 0) * 100) / 100 + '$'; };
    var line = function (r) { return '• ' + esc(r.name || r.customer_name || 'بلا اسم') + ' — ' + esc(r.item || r.product_name || '') + (Number(r.qty) > 1 ? ' ×' + Number(r.qty) : '') + ' <span style="color:#526077">(' + (ST[r.status] || esc(r.status)) + (Number(r.deposit) > 0 ? ' · عربون ' + usd(r.deposit) : '') + ')</span>'; };
    var words = t.split(' ').filter(function (w) { return w.length > 2 && !/^(?:مين|شو|ورجيني|اعرض|اعرضلي|كم|قديش|اديش|هات|عنا|عندنا|هلق|اليوم|عربون|العربون|عرابين|العرابين|حجز|الحجز|حجوزات|الحجوزات|حاجز|حاجزين|حاجزه|محجوز|محجوزه|مسبق|مسبقا|المسبقه|المسبق|ناطر|ناطرين|ناطره|بانتظار|لسا|دفع|وصل|وصلنا|حول|بعت|سجل|اندفع|استلمت|تبع|منو|زبون|الزبون|يا|عقل|لو|سمحت|القطعه|وصلت|في|ما|لهلق|بدون|الناطره|كلها|كل)$/.test(w); });
    if (words.length) {
      var hit = L.filter(function (r) { var f = ' ' + String((r.name || r.customer_name || '') + ' ' + (r.item || r.product_name || '')).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase() + ' '; return words.some(function (w) { return f.indexOf(' ' + w.replace(/^(?:ل|لل)(?=\S{3})/, '').toLowerCase()) >= 0; }); });
      if (hit.length) return (paid ? 'هاد الحجز — ثبّت العربون من شاشة الحجوزات بإيدك:<br>' : '') + hit.slice(0, 8).map(line).join('<br>') + go;
      if (paid) return 'ما لقيت حجز مفتوح بهالاسم. دوّر عليه بالحجوزات:' + go;
    }
    if (paid) return 'تثبيت العربون من شاشة الحجوزات بكبسة (بيدخل الصندوق):' + go;
    var pend = /(?:ناطر|ناطرين|ناطره|بانتظار|لسا|ما دفع|بدون).{0,12}عربون|عربون.{0,12}(?:ناطر|لسا)/.test(t), arr = /وصلت|وصل(?=\s|$)/.test(t) && !/عربون/.test(t);
    var F = pend ? L.filter(function (r) { return r.status === 'requested'; }) : arr ? L.filter(function (r) { return r.status === 'arrived'; }) : L;
    if (!F.length) return (pend ? 'ما في حجز ناطر عربون.' : arr ? 'ما في حجز وصلت قطعته.' : 'ما في حجوزات مفتوحة هلّق.') + go;
    var n = function (st) { return L.filter(function (r) { return r.status === st; }).length; };
    return '📌 <b>' + (pend ? 'ناطرين عربون' : arr ? 'وصلت قطعتهم' : 'الحجوزات المفتوحة') + ' (' + F.length + ')</b>' + (!pend && !arr ? '<br><span style="font-size:12px;color:#526077">ناطر عربون ' + n('requested') + ' · محجوز ' + n('reserved') + ' · وصلت ' + n('arrived') + '</span>' : '') +
      '<br>' + F.slice(0, 8).map(line).join('<br>') + (F.length > 8 ? '<br>… و' + (F.length - 8) + ' كمان' : '') + go;
  }
  if (global.document) global.document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-bres-open]'); if (!b || typeof global.openReservationsPanel !== 'function') return;
    e.preventDefault(); var pn = global.document.getElementById('gmt-brain-panel'); if (pn && pn._gmtClose) pn._gmtClose(); global.openReservationsPanel();
  }, true);
  if (global.location && /[?&]bres=1(?:&|$)/.test(String(global.location.search))) { var bresN = 0, bresT = setInterval(function () { if (typeof global.openReservationsPanel === 'function' && global.document.readyState === 'complete') { clearInterval(bresT); try { global.history.replaceState(global.history.state, '', global.location.pathname); } catch (_) {} global.openReservationsPanel(); } else if (++bresN > 60) clearInterval(bresT); }, 300); }
  /* (BRAIN-Y10 · 6ت) «ورجيني فاتورة 12 · رجّع فاتورة 12 · مرتجع فاتورة 12» ⇒ بيلاقي فاتورة البيع ويفتح تفاصيلها بنقطة البيع.
     قراءة بس: المرتجع والطباعة من التفاصيل بكبسة الموظّف · الموظّف بيشوف فرعه بس · فيها اسم زبون ⇒ خاصّ */
  async function invoiceQ(text) {
    var t = normDigits(String(text || '')).replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[؟?!.،]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(?:(?:يا عقل|عقل|يا|لو سمحت|هلق|بدي|رجاء)\s+)+/, '').replace(/(?:\s+(?:يا عقل|لو سمحت|هلق|شو فيها|تبع الزبون))+$/, '');
    var m = /^(?:(افتح|افتحلي|ورجيني|فرجيني|اعرض|اعرضلي|هات|شوف|شوفلي|دور علي|دورلي علي|وين|اطبع|طباعه|رجع|ارجع|رجعلي|مرتجع|كفاله)\s+)?(?:(?:علي|ع|لي)\s+)?(?:ال)?فاتوره\s+(?:(?:ال)?(?:بيع|مبيع)\s+)?(?:(?:رقم|نمره)\s+|#\s*)?#?(r-\d{1,6}|\d{1,7})(?:\s+(رجعها|ارجعها|مرتجع|اطبعها|طبعها))?$/i.exec(t);
    if (!m) return null;
    var adm = isAdm(), me = adm ? null : await myBranch(); if (!adm && !me) return null;
    var no = m[2].toUpperCase(), verb = (m[1] || '') + ' ' + (m[3] || ''), ret = /رجع|مرتجع/.test(verb);
    var L = await q('MAIN', 'invoices?select=id,inv_number,branch_name,total,currency,created_at,customer_name&or=' + encodeURIComponent('(inv_number.eq.' + no + ',inv_number.like."' + no + ' *")') +
      (me ? '&branch_key=eq.' + encodeURIComponent(me.key) : '') + '&order=created_at.desc&limit=5');
    if (!Array.isArray(L)) return 'ما قدرت أقرا الفواتير هلّق — دوّر عليها بنقطة البيع ⇐ سجلّ الفواتير.';
    if (!L.length) return 'ما لقيت فاتورة بيع برقم <b>' + esc(no) + '</b>' + (me ? ' بفرعك' : '') + '.';
    return (L.length > 1 ? 'في أكتر من فاتورة برقم ' + esc(no) + ':' : '🧾 لقيتها:') + L.map(function (x) {
      var syp = /syp|ل\.?س/i.test(String(x.currency || '')), sh = String(x.inv_number || no).split(' ')[0];
      return '<div style="margin-top:6px">• <b>#' + esc(sh) + '</b> · ' + esc(x.branch_name || '') + ' · <b dir="ltr">' + (syp ? '' : '$') + (Number(x.total) || 0).toLocaleString('en-US') + (syp ? ' ل.س' : '') + '</b> · ' + new Date(x.created_at).toLocaleDateString('en-GB') +
        (x.customer_name ? ' · ' + esc(x.customer_name) : '') + '<br><a href="pos.html?view=' + encodeURIComponent(x.id) + '&inv=' + encodeURIComponent(x.inv_number || no) + '" style="display:inline-block;margin-top:4px;border-radius:11px;padding:8px 14px;font-size:14px;font-weight:800;background:#1f348f;color:#fff;text-decoration:none">افتح الفاتورة</a></div>';
    }).join('') + (ret ? '<div style="font-size:12px;color:#526077;margin-top:4px">المرتجع من تفاصيل الفاتورة بكبستك — العقل ما بيرجّع لحاله.</div>' : '');
  }
  /* (6ت · طلب G س3229/3231) طرد وصل · كرتونة · محتويات العلبة · ليش ما إجا إشعار DHL — الوحدة بتتحمّل بس إذا الجملة بتخصّها */
  async function parcelQ(text) {
    if (!/طرد|طرود|شحن|بكج|علب|كرتون|باكيت|تتبع|رقم/.test(String(text || ''))) return null;
    var P = await lazy('gmt-brain-parcel.js?v=20261215b2922', 'GMTBrainParcel'); if (!P) return null;
    var want = P.intent(text); if (!want) return null;
    return await P.answer(want, text, { admin: isAdm(), esc: esc, q: function (p) { return q('MAIN', p); }, search: async function (name) {
      var S = global.GMTSuggest || await lazy('gmt-suggest.js?v=20261215b3040', 'GMTSuggest'); if (!S) return [];
      var L = await q('MAIN', 'products?select=id,name,group_name,category,brand,alt_names&limit=5000');
      return Array.isArray(L) ? S.search(name, L, 12).map(function (x) { return x.item || x; }) : []; } });
  }
  async function prepFirst(qn) {
    if (!/^\s*(?:(?:رجاء|لو سمحت|ممكن|بدي|بدنا)\s+)*(?:جهّز|جهز|حضّر|حضر|اعمل|سوّي|سوي|افتح|انقل|إنقل|حوّل|حول|ودّي|ودي)/.test(qn) || !/عرض\s*(?:ال)?(?:سعر|أسعار|اسعار)|مصروف|مصاريف|سحب|نقل|^\s*(?:\S+\s+){0,2}(?:حوّل|حول|ودّي|ودي)/.test(qn)) return null;
    var P = await lazy('gmt-brain-prep.js?v=20261215b2382', 'GMTBrainPrep'); if (!P) return null;
    var want = P.intent(qn); if (!want) return null;
    var S = want.kind === 'move' || want.kind === 'quote' && want.items.length ? await lazy('gmt-suggest.js?v=20261215b3040', 'GMTSuggest') : global.GMTSuggest;
    return await P.answer(want, { admin: isAdm(), products: async function (cols) { var r = await q('MAIN', 'products?select=id,name,price,group_name,category,brand,alt_names' + (cols ? ',' + cols : '') + '&limit=3000'); return Array.isArray(r) ? r : await q('MAIN', 'products?select=*&limit=3000'); },
      search: function (t, list, n) { return S.search(t, list, n); }, branches: function () { return q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true'); } }, h);
  }
  /* (BRAIN-Y07) «دفعت…/سحبت…/سجّل دين…» ⇐ بطاقات عمليات تنفتح معبّاية — بلا ذكاء خارجي وبلا أيّ كتابة */
  async function opsFirst(qn, sug) {
    if (sug ? !/\d|مي[ةه]|عشر|خمس|تلات|سجل|قيد|دون/.test(latinNum(qn)) : !/تالف|تلف|انكسر|ابعت|ابعث|جهز|اكتب|خبر|بلغ|تسوي[ةه]|وين (صار )?(جهاز|صيان)|شو صار بصيان|يبدل|تبدل|تبديل|مرتجع|دفع|سحب|[اأ]خ[دذ]ت|[اأ]خ[دذ]نا|استلم|قبض|صرف|رج[ّ]?ع|سج[ّ]?ل|استلف|استدن|سل[ّ]?فت|عطي|دين|مصروف|مصاريف|مسحوبات|إله عندي|اله عندي|إلي عند|الي عند|سعر|داين|مديون|مني|صار عليه|حو[ّ]?ل|وصل|طلعت|حطيت|اشتريت|كلف|عند|[اإ]عار[ةه]|وديع|[اأ]مان[ةه]|تركت|سل[ّ]?مت|€|بعت|صيان|تصليح|يتصلح|تتصلح|عطلان|خربان|قسيم|باركود|سيريال|سريال|[اإ]يمي|imei|عمول|[اأ]جار|سدد|مصاريف|مصروفات|يومي|استلف|تسلف|(?:عدل|صحح|ظبط|زبط|حدث)(?:لي)?\s+(?:ال)?(?:مخزون|كمي[ةه]|عدد|رصيد|جرد)|صار\s+(?:في\s+)?(?:عنا|عندنا|عندي)\s+\d+/i.test(qn)) return null;
    var O = await lazy('gmt-brain-ops.js?v=20261215b3051', 'GMTBrainOps'); if (!O || (sug ? !O.wants(qn) : !O.isCommand(qn))) return null;
    var since = encodeURIComponent(new Date(Date.now() - 864e5).toISOString());
    var T = { 'debt.new': ['gmt_manual_debts?voided=not.is.true&', 'في دين بنفس المبلغ انسجّل خلال آخر يوم'], 'debt.pay': ['gmt_debt_events?kind=eq.payment&', 'في دفعة بنفس المبلغ انسجّلت خلال آخر يوم'],
      'branch.withdraw': ['branch_transfers?kind=eq.withdraw&', 'في سحب بنفس المبلغ انسجّل خلال آخر يوم'], 'expense': ['gmt_expenses?voided=not.is.true&', 'في مصروف بنفس المبلغ انسجّل خلال آخر يوم'] };
    var io = { admin: isAdm(), branches: function () { return q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true'); },
      recent: async function (o) { var t = T[o.op]; if (!t) return ''; var r = await q('MAIN', t[0] + 'select=id&amount=eq.' + Number(o.amount) + '&created_at=gte.' + since + '&limit=1'); return r && r.length ? t[1] + ' — تأكّد إنها مو نفسها.' : ''; },
      report: function (text, got) { brainLog(text, 'nf', got); },
      parse: async function (raw) { var P = await lazy('gmt-euparse.js?v=20261215b2492', 'GMTEuParse'); return P && P.parse(raw); },
      orders: function (name) { var w = String(name).replace(/[%_*(),."\\]/g, ' ').trim().split(/\s+/).map(function (x) { return encodeURIComponent(x.replace(/[اأإآهةيى]/g, '_')); }).join('*'); return q('MAIN', 'gmt_orders?select=id,name,status,created_at&name=ilike.*' + w + '*&is_deleted=not.is.true&order=created_at.desc&limit=4'); },
      /* (BRAIN-F57) بالاسم أو الهاتف أو القطعة. الموظّف بيشوف فواتير فرعه بس (متل سجلّ الفواتير عنده) */
      invoices: async function (name, o) {
        o = o || {}; var br = '', like = function (t) { return String(t).replace(/[%_*(),."\\]/g, ' ').trim().split(/\s+/).map(function (x) { return encodeURIComponent(x.replace(/[اأإآهةيى]/g, '_')); }).join('*'); };
        if (!isAdm()) { var me = await myBranch(); if (!me) return []; br = '&branch_key=eq.' + encodeURIComponent(me.key); }
        var base = 'invoices?select=id,inv_number,customer_name,total,created_at' + br + '&is_refund=not.is.true&original_invoice_id=is.null&order=created_at.desc&limit=4';
        if (o.phone) return q('MAIN', base + '&customer_phone=ilike.*' + String(o.phone).replace(/\D/g, '').slice(-9) + '*');
        if (name) return q('MAIN', base + '&customer_name=ilike.*' + like(name) + '*');
        var key = String(o.product || '').split(/\s+/).filter(function (x) { return /[a-z]/i.test(x) || /\d{2}/.test(x); }).slice(0, 3).join(' '); if (!key) return [];   /* «كاميرا 250d» ⇒ 250d: اسم المنتج غالباً إنكليزي */
        var I = await q('MAIN', 'invoice_items?select=invoice_id&product_name=ilike.*' + like(key) + '*&qty=gt.0' + br + '&order=created_at.desc&limit=12'), ids = []; (I || []).forEach(function (x) { if (x.invoice_id != null && ids.indexOf(x.invoice_id) < 0) ids.push(x.invoice_id); });
        return ids.length ? q('MAIN', base + '&id=in.(' + ids.slice(0, 8).map(encodeURIComponent).join(',') + ')') : [];
      },
      items: function (ids) { return q('MAIN', 'invoice_items?select=invoice_id,product_id,product_name,qty&invoice_id=in.(' + ids.map(encodeURIComponent).join(',') + ')&order=id&limit=60'); },
      find: async function (name) { var S = await lazy('gmt-suggest.js?v=20261215b3040', 'GMTSuggest'); var L = await q('MAIN', 'products?select=id,name,price,group_name,category,brand,alt_names&limit=3000'); return S && Array.isArray(L) ? S.search(name, L, 6) : []; } };
    if (sug) { io.ai = function (t, sys) { return askJSON('الجملة: ' + t + '\n\nارجع JSON بس.', sys, { mode: 'understand' }).catch(function () { return null; }); }; return await O.suggest(qn, io, h); }
    return await O.answer(qn, io, h);
  }
  async function moneyFirst(qn) {
    if (/صناديق/.test(qn) && !/(كيف|شلون|وين|ليش)/.test(qn)) return await acctAnswer(qn);
    if (!isAdm()) return null;
    try { var MN = await loadMoney(), want = MN && MN.intent(normAr(qn)); return want ? await MN.answer(want, qn, moneyIO(), h, normAr) : null; }
    catch (e1) { try { console.warn('[GMTBrain] money', e1); } catch (_) {} return /صندوق|دين|ديون/.test(qn) ? '⚠️ ما قدرت أحسبها من المحاسبة هلّق — افتح <a href="admin_pos.html">لوحة الإدارة</a>.' : null; }
  }
  /* (6ت · سجلّ العقل 67) «اعطيني ربطه من المتجر» · «رابط 3160 tripod بالمتجر» ⇒ رابط المنتج المنشور، من الجرد بلا ذكاء */
  var LINKW = /^(?:و|ب|لل?)?(?:ال)?(?:اعطيني|عطيني|اعطني|ابعتلي|ابعت|ابعتيلي|ارسل|ارسلي|بدي|بدنا|هات|هاتلي|شو|وين|في|رابط|رابطه|رابطها|رابطو|ربطه|ربطها|ربطو|لينك|لينكه|لينكها|من|متجر|المتجر|موقع|الموقع|ستور|تبع|تبعه|تبعها|تبعو|الخاص|على|علي|ع|لو|سمحت|رجاء|للزبون|زبون|لزبون|منتج|عقل|يا|طيب|هلق|كمان|ياه|الي|لي)$/;
  function linkIntent(qn) {
    var n = normAr(String(qn || '')).replace(/[؟?.،,!]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (n.length > 120) return null;
    var noun = /(?:^|\s)(?:ال)?(?:رابط|لينك)(?:ه|ها|و)?(?=\s|$)/.test(n), pron = /(?:^|\s)(?:رابط|ربط|لينك)(?:ه|ها|و)(?=\s|$)/.test(n);
    if (!noun && !pron) return null;
    if (!/متجر|موقع|ستور/.test(n) && !pron) return null;
    if (/اربط|ربطت|يربط|تربط|مشارك|صفح|اداره|ادمن|قناه|قناة|تيلي|واتس|كروب|مجموعه|تتبع|استبيان|دفع/.test(n)) return null;
    return { term: n.split(' ').filter(function (w) { return !LINKW.test(w); }).join(' ') };
  }
  async function linkFirst(qn) {
    var w = linkIntent(qn); if (!w) return null;
    var S = await lazy('gmt-suggest.js?v=20261215b3040', 'GMTSuggest');
    var L = await q('MAIN', 'products?select=id,name,price,store_url,group_name,category,brand,alt_names&limit=3000');
    if (!S || !Array.isArray(L)) return null;
    var find = function (t) { return t && t.length > 1 ? S.search(t, L, 3) || [] : []; };
    var found = find(w.term);
    if (!w.term) for (var i = HIST.length - 1; i >= 0 && !found.length && i >= HIST.length - 4; i--) {
      var x = HIST[i]; if (linkIntent(x.q)) continue;
      found = find((x.slots && x.slots.product) || '') ; if (!found.length) found = find(normQ(x.q));
    }
    if (!found.length) {
      if (w.term) return '🔗 ما لقيت منتج باسم «' + h(w.term) + '» — اكتب اسمه أوضح.';
      return '🔗 المتجر: <a href="store.html" style="font-weight:900">افتحه</a> · لرابط منتج معيّن اكتب اسمه.';
    }
    return found.slice(0, 3).map(function (p) {
      var u = String(p.store_url || '').trim();
      return '🔗 <b>' + h(p.name) + '</b>' + (Number(p.price) > 0 ? ' — ' + Number(p.price) + '$' : '') + '<br>' +
        (/^https?:\/\//.test(u) ? '<a href="' + h(u) + '" target="_blank" rel="noopener" dir="ltr" style="word-break:break-all">' + h(u) + '</a>' : 'مو منشور بالمتجر.');
    }).join('<br>');
  }
  function noCost(x) {
    if (Array.isArray(x)) return x.map(noCost);
    if (!x || typeof x !== 'object') return x;
    var o = {}; Object.keys(x).forEach(function (k) { if (!/(cost|landed|wholesale|purchase|profit|margin|orig_unit|^buy_|supplier)/i.test(k)) o[k] = noCost(x[k]); }); return o;
  }
  /* ═══ (BRAIN-F23 · seq 2457 «داخل نقطة البيع وصول إلى العقل») جواب الموظّف: شغل النقطة وفرعه بس ═══
     كلّ شي رايح للموظّف (جواب أو سياق للذكاء) بيمرق من هون. الأدمن ما بيتغيّر عليه شي. */
  var STAFF_LESSONS = { 'PB-06': 1, 'PB-07': 1, 'PB-08': 1, 'PB-24': 1 };   /* العدسة · طباعة باركود · ملصق سات · رابط مشاركة */
  var STAFF_NOTE = 'السائل موظّف نقطة بيع: جاوبه عن المنتجات وأسعار المبيع والتوفّر والأوردرات وطريقة الشغل بنقطة البيع. أسعار الشراء والجملة والأرباح وحسابات باقي الفروع للإدارة: إذا سأل عنها قلّه «هاد السؤال للإدارة».';
  function staffCtx(ctx) { ['rules', 'warden', 'money', 'errors', 'updates', 'newFeatures'].forEach(function (k) { delete ctx[k]; }); ctx.asker = STAFF_NOTE; return ctx; }
  async function myBranch() {
    var bk = srcCtx().branchKey; if (!bk) return null;
    var cols = await q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true'), b = (Array.isArray(cols) ? cols : []).filter(function (x) { return x.key_name === bk; })[0];
    return { key: bk, name: (b && b.display_name) || bk };
  }
  async function staffLive(L) {
    if (!L) return L; L = noCost(L); delete L.updates; delete L.monthMoney;
    var me = await myBranch(), mine = function (v) { return !!me && !!v && (v === me.key || v === me.name); };
    if (L.recentCloses) { L.recentCloses = L.recentCloses.filter(function (x) { return mine(x.branch_name); }); if (!L.recentCloses.length) delete L.recentCloses; }
    if (L.orders) { L.orders = L.orders.filter(function (o) { return mine(o.branch) || mine(o.prepared_branch); }); if (!L.orders.length) delete L.orders; }
    if (L.euParcels) L.euParcels = L.euParcels.map(function (x) { return { t: x.t, s: x.s }; });
    return L;
  }
  function staffPages() { var P = {}; try { GMTTools.all.forEach(function (x) { if (x.a === 'staff') P[String(x.f).split('?')[0]] = 1; }); } catch (_) {} return P; }
  function srcCtx() {
    var ad = false, bk = ''; try { ad = !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) {}
    try { bk = (JSON.parse(localStorage.getItem('gmt_session') || 'null') || {}).branch_key || ''; } catch (_) {}
    return { q: q, h: h, role: ad ? 'admin' : 'staff', branchKey: bk };
  }
  /* نقطة/فاصلة شاردة بنصّ السؤال («كم. حقيبة كتف») و«عندما» بدل «عندنا» (تصحيح لوحة المفاتيح) كانوا يضيّعوا نيّة السؤال */
  function tidyQ(s) {
    s = String(s || '').replace(/(^|[^\d])[.،,؛:!]+(?=[^\d]|$)/g, '$1 ').replace(/[ \t]{2,}/g, ' ').trim();
    s = s.replace(/(عدس[ةه]|لنس|lens)\s+(?:ال)?(\d{2,3})(?=\s|$|[؟?])(?!\s*(?:mm|مم|ملم|دولار|\$|ل|الف|ألف|قطع|حب))/gi, '$1 $2mm');   /* (BRAIN-F31) «عدسة 50 لكانون» = بعد بؤري */
    return /^\s*(?:\S+\s+)?(?:كم|قدي?ش|شو|في)\s/.test(s) ? s.replace(/(^|\s)عندما(?=\s|$|[؟?])/g, '$1عندنا') : s;
  }
  /* 🎯 علامة العقل: كلّ بنك الأسئلة على الطبقة الفوريّة (بلا رصيد) ⇒ { score, pass, total, byType, fails } */
  async function selfTest(bank) {
    bank = bank || await loadBank();
    var R = { pass: 0, total: 0, byType: {}, fails: [] };
    for (var i = 0; i < bank.length; i++) {
      var b = bank[i], why = '', okk = false;
      try {
        if (b.t === 'where' || b.t === 'how') {
          var a = String(await localAnswer(b.q) || '');
          if (b.t === 'where') { okk = (b.f || []).some(function (f) { return a.indexOf('href="' + h(f) + '"') >= 0; }); if (!okk) why = a ? 'دلّ على غير صفحة: ' + ((a.match(/href="([^"]+)"/) || [])[1] || 'بلا رابط') : 'ما عرف'; }
          else { okk = b.has.test(a.replace(/<[^>]+>/g, ' ')); if (!okk) why = a ? 'الشرح ما فيه المطلوب' : 'ما عرف'; }
        } else if (b.t === 'buy') {   /* (BRAIN-F21) سؤال سعر شراء: has = كلمات المنتج بعد الترجمة · no = مو سؤال سعر شراء */
          await loadSources(); var bi = buyPriceIntent(tidyQ(b.q)), bt = bi ? buyTerms(tidyQ(b.q)).join(' ') : '';
          okk = b.no ? !bi : (bi && bt === b.has); why = okk ? '' : 'سعر شراء=' + bi + ' · المنتج «' + bt + '»';
        } else if (b.t === 'src') {   /* (BRAIN-D06) أيّ مصدر لازم يجاوب: src · st الحالة · kind النوع · has كلمات المنتج · br الفرع · sup المورّد */
          var SR = await loadSources(), sl = SR && SR.fromQuestion(tidyQ(b.q)), er = [];
          if (!sl) er.push('ما عرف أيّ مصدر'); else {
            if (sl.intent !== b.src) er.push('المصدر ' + sl.intent + ' بدل ' + b.src);
            ['kind', 'status', 'branch', 'supplier'].forEach(function (k) { if (b[k] !== undefined && (sl[k] || null) !== b[k]) er.push(k + ' ' + sl[k] + ' بدل ' + b[k]); });
            if (b.has !== undefined && sl.terms.join(' ') !== b.has) er.push('المنتج «' + sl.terms.join(' ') + '» بدل «' + b.has + '»');
          }
          okk = !er.length; why = er.join(' · ');
        } else if (b.t === 'intent') {
          var iv = b.k === 'bare' ? bareIntent(b.q) : b.k === 'compat' ? compatIntent(b.q) : b.k === 'short' ? shortageIntent(b.q) : stockIntent(b.q); okk = (iv === (b.want !== false)); if (!okk) why = 'نيّة ' + (b.k || 'مخزون') + ': ' + iv;
        } else if (b.t === 'advise') {
          var u = understand(b.q), n = u.need, bu = n.budget || {}, errs = [];
          if (b.grp && !u.groups.some(function (gg) { return b.grp.test(gg); })) errs.push('النوع: ' + (u.groups.join('،') || 'ما عرفه'));
          if (b.mode && bu.mode !== b.mode) errs.push('الميزانية: ' + (bu.mode || 'ما فهمها') + ' بدل ' + b.mode);
          ['max', 'min', 'target'].forEach(function (k) { if (b[k] != null && bu[k] !== b[k]) errs.push(k + ' ' + bu[k] + ' بدل ' + b[k]); });
          if (b.watt != null && !(n.watt && n.watt.target === b.watt)) errs.push('الواط: ' + (n.watt ? n.watt.target : 'ما فهمه'));
          okk = !errs.length; why = errs.join(' · ');
        }
      } catch (e) { why = 'خطأ: ' + e.message; }
      R.total++; var bt = R.byType[b.t] || (R.byType[b.t] = { pass: 0, total: 0 }); bt.total++;
      if (okk) { R.pass++; bt.pass++; } else R.fails.push({ q: b.q, t: b.t, why: why });
    }
    R.score = R.total ? Math.round(R.pass * 100 / R.total) : 0;
    return R;
  }
  function isAdvise(qs) {
    if (/ضمان|كفال/.test(qs)) return false;
    var t = needText(String(qs || ''));
    if (/رشح|اقترح|زبون(?:ه)? (?:عم )?(?:بيدور|يدور|عم|طالب|محتاج|سالتني|سالني|سالتنا|سالنا|بيسال|عم تسال)|(?:^|\s)(?:سالتني|سالني) (?:ال)?زبون|بدو|بدي|بدها|بدهم|(?:^|\s)بده(?=\s|$)|حابب|حابه|محتاج|شو عندنا|شو في عندي|شو الخيارات|بديل|مناسب|ميزاني|وات|واط|w\b|انش|mm|ملم|ميجا|ma?h\b|بطاريه|عدسه|اضاءه|اضائه|حامل|مايك|ترايبود/i.test(t)) return true;
    /* صنف + سعر («ضو ب 20$») = طلب ترشيح حتى بلا فعل */
    return CATS.some(function (c) { return c[0].test(t); }) && !!parseNeed(qs).budget;
  }
  /* ── (TASK-B0552 · B1086 «ما فيها خيارات ولا شغل») جواب الترشيح الفوري: «فهمت: …» + بطاقات بسبب الاختيار + أزرار شغل ──
     📋 رسالة للزبون · 🧾 عرض سعر · 🔎 فتح المنتج · فلاتر «أرخص · أقوى · بس المتوفّر» · 🧠 العقل بالتفصيل — بلا رصيد */
  function adviseHTML(qs, adv) {
    if (adv.readFail) return '<div>📡 ما قدرت أقرا الجرد هلّق — جرّب كمان مرّة.</div>';
    var need = adv.need || {}, B = need.budget, W = need.watt, rows = adv.rows || [];
    var und = [];
    if (adv.groups && adv.groups.length) und.push('النوع: ' + (/اضا|ليد|لايت/.test(adv.groups[0]) ? 'إضاءة' : adv.groups[0].replace(/[\/^$|()]/g, ' ').trim().split(/\s+/)[0]));
    if (/مستمر/.test(qs)) und.push('مستمرّة (بلا فلاشات)');
    if (W) und.push('~' + W.target + ' واط (' + W.min + '–' + W.max + ')');
    if (B) und.push(B.mode === 'max' ? 'الميزانية ≤ ' + B.max + '$' : B.mode === 'min' ? 'فوق ' + B.min + '$' : B.mode === 'between' ? 'بين ' + B.min + ' و' + B.max + '$' : 'حوالي ' + B.target + '$ (' + B.min + '–' + B.max + ')');
    var esc2 = function (x) { return h(x); };
    var top = rows.slice(0, 5);
    var html = '<div data-ga-adv>' + '<div style="font-size:12.5px;color:#475569;margin-bottom:6px">🧩 فهمت: ' + esc2(und.join(' · ') || 'ترشيح') + ' — <span style="opacity:.75">إذا غلط صحّحلي بجملة</span></div>';
    if (!top.length) {
      html += '<b>ما لقيت شي ضمن هالشروط.</b>';
      if (adv.near && adv.near.length) html += '<div style="font-size:12.5px;margin-top:6px">أقرب خيارات من نفس النوع (خارج الميزانية):</div>' + adv.near.map(function (n) { return '<div style="margin-top:4px">• <b>' + esc2(n.name) + '</b> — <b dir="ltr">$' + n.price + '</b> · ' + (n.stock > 0 ? 'متوفّر ' + n.stock : 'مو متوفّر هلّق') + ' ' + btn('open', '🔎 فتح', { id: n.id }) + '</div>'; }).join('');
      else if (adv.groupEmpty) html += '<div style="font-size:12.5px;margin-top:6px">ما عندنا أصلاً صنف بهالنوع بالجرد هلّق.</div>';
      html += '<div style="font-size:12px;color:#475569;margin-top:6px">📝 إذا الزبون طلب شي ما عندنا: ' + (isAdm() ? 'سجّله بـ<a href="طلبات_غير_متوفرة.html" style="font-weight:900">طلبات غير متوفّرة</a> (بيظهر الأكثر طلباً أوّلاً).' : 'سجّله من نقطة البيع ☰ ⇐ «زبون طلب شي ما عنّا».') + '</div>';
      return html + '<div style="margin-top:6px">' + chips(qs, true) + '</div></div>';
    }
    if (adv.relaxed) html += '<div style="font-size:12px;color:#b45309;margin-bottom:4px">ℹ️ ضمن المجال الضيّق ما في كفاية — وسّعتلك شوي.</div>';
    html += top.map(function (r, i) {
      return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:8px 10px;margin:6px 0;background:#fff">' +
        '<div style="display:flex;gap:8px;align-items:baseline"><b style="flex:1">' + (i === 0 ? '⭐ ' : '') + esc2(r.name) + '</b><b dir="ltr" style="color:#D5001C">$' + r.price + '</b></div>' +
        '<div style="font-size:12px;color:#475569">' + esc2(r.group) + ' · ' + esc2(r.why.join(' · ')) + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
        btn('copy1', '📋 للزبون', { t: msgOne(r) }) + btn('quote', '🧾 عرض سعر', { ids: r.id }) + btn('open', '🔎 فتح', { id: r.id }) + '</div></div>';
    }).join('');
    html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + btn('copyAll', '💬 رسالة جاهزة بالخيارات', { t: msgAll(top) }, true) + btn('quote', '🧾 عرض سعر بالكلّ', { ids: top.map(function (r) { return r.id; }).join(',') }, true) + '</div>';
    return html + '<div style="margin-top:8px">' + chips(qs, false) + '</div></div>';
  }
  function btn(act, label, data, strong) {
    var attrs = Object.keys(data || {}).map(function (k) { return ' data-' + k + '="' + h(data[k]) + '"'; }).join('');
    return '<button type="button" data-ga-act="' + act + '"' + attrs + ' style="border:' + (strong ? '0;background:#0f172a;color:#fff' : '1px solid #e2e8f0;background:#f8fafc;color:#0f172a') + ';border-radius:9px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">' + h(label) + '</button>';
  }
  function chips(qs, empty) {
    var base = String(qs).replace(/\s*\((?:أرخص|أقوى|بس المتوفّر)[^)]*\)\s*$/, '');
    return (empty ? '' : btn('ask', '⬇️ أرخص', { q: base + ' (أرخص — ميزانية أقلّ)' }) + ' ' + btn('ask', '⬆️ أقوى', { q: base + ' (أقوى — واط أعلى)' }) + ' ') +
      btn('ask', '✅ بس المتوفّر', { q: base + ' (بس المتوفّر)' }) + ' ' + btn('llm', '🧠 اسأل العقل بالتفصيل', { q: base });
  }
  function msgOne(r) { return 'أهلاً فيك 🌟\nعنا ' + r.name + (r.watt ? ' بقوّة ' + r.watt + ' واط' : '') + ' بسعر ' + r.price + '$' + (r.stock > 0 ? ' — متوفّر' : '') + '.\nبتحب نجهّزلك ياه؟'; }
  function msgAll(rows) { return 'أهلاً فيك 🌟 عنا كذا خيار مناسب لطلبك:\n' + rows.slice(0, 3).map(function (r, i) { return (i + 1) + ') ' + r.name + (r.watt ? ' — ' + r.watt + ' واط' : '') + ' — ' + r.price + '$'; }).join('\n') + '\nأيّ واحد بيناسبك؟'; }
  async function adviseCandidates(qs) {
    var need = parseNeed(qs), groups = [], feats = [], nt = needText(qs);
    CATS.forEach(function (c) { if (c[0].test(nt)) groups.push(c[1]); });
    if (groups.length > 1) groups = groups.filter(function (g) { return String(g) !== String(/بطاريات|شواحن/); });
    FEATS.forEach(function (f) { if (f[0].test(qs)) feats.push(f); });
    if (!groups.length && !need.budget && !need.watt) return null;
    var cols = await q('MAIN', 'inv_columns?select=key_name&include_in_total=eq.true') || [];
    try { if (global.GMTTransit && GMTTransit.filterOut) cols = GMTTransit.filterOut(cols, function (x) { return x.key_name; }); } catch (_) {}   /* اللي عالطريق مو «متوفّر» */
    var keys = (cols || []).map(function (c) { return c.key_name; });
    var ALL = await q('MAIN', 'products?select=*&price=gt.0&limit=3000');
    if (!ALL) return { readFail: true, rows: [], groups: groups.map(String), need: need };   /* (F50) فشل القراءة كان يطلع «ما عندنا أصلاً» */
    var continuous = /مستمر|continuous/i.test(qs), B = need.budget, W = need.watt;
    var SA = await loadSources(), dev = SA ? SA.kindOf(qs) : null, lit = dev === 'light'; if (dev !== 'lens' && dev !== 'camera' && dev !== 'drone') dev = null;
    var inGroup = ALL.filter(function (p) {
      var gname = normAr(String(p.group_name || '') + ' ' + String(p.name || ''));
      if (groups.length && !groups.some(function (g) { return g.test(gname); })) return false;
      /* (F50) «بدها إضاءة» ⇒ ضو، مو ستاند ولا سوفت بوكس ولا بطارية ولا براكيت */
      if (groups.length === 1 && /اضا/.test(String(groups[0])) && /ستاند|ترايبود|سوفت|عواكس|ملحقات|اكسسوار|بطاريات|شواحن|هولدر/.test(normAr(p.group_name || ''))) return false;
      if (lit && /^(battery|charger)$/.test(SA._productKind(p) || '')) return false;
      if (dev && SA._productKind(p) !== dev) return false;                    /* «عدسة بورتريه» كانت ترشّح أغطية عدسات و«كاميرا» عدّة تنظيف */
      if (continuous && /فلاش/.test(String(p.group_name || ''))) return false;
      return true;
    });
    var inBudget = function (p, loose) { if (!B) return true; var v = Number(p.price) || 0, lo = B.min, hi = B.max;
      if (loose && B.mode === 'around') { lo = Math.floor(B.target * 0.5); hi = Math.ceil(B.target * 1.5); }
      return (lo == null || v >= lo) && (hi == null || v <= hi); };   /* «أقل من» = سقف حتى بالتوسيع */
    var rows = inGroup.filter(function (p) { return inBudget(p, false); }), relaxed = false;
    if (rows.length < 3 && B && B.mode === 'around') { rows = inGroup.filter(function (p) { return inBudget(p, true); }); relaxed = true; }
    var out = rows.map(function (p) {
      var stock = keys.reduce(function (s, k) { return s + (Number(p[k]) || 0); }, 0), blob = JSON.stringify(p).toLowerCase(), w = wattOf(p);
      var fm = feats.filter(function (f) { return f[1] && f[1].test(blob); }).map(function (f) { return f[2]; });
      var wFit = W ? (w == null ? 0 : (w >= W.min && w <= W.max ? 2 : 1)) : 0;   /* 2 ضمن المجال · 1 بعيد · 0 غير مذكور */
      var why = [];
      if (W) why.push(w == null ? 'القوّة مو مذكورة' : (wFit === 2 ? w + ' واط ✓' : w + ' واط (بعيد عن ' + W.target + ')'));
      if (B) why.push(B.mode === 'max' ? 'ضمن الميزانية' : (B.mode === 'around' ? 'قريب من ' + B.target + '$' : 'ضمن المجال'));
      fm.forEach(function (f) { why.push(f + ' ✓'); });
      why.push(stock > 0 ? 'متوفّر ' + stock : 'مو متوفّر هلّق');
      var target = B ? (B.target != null ? B.target : (B.max != null ? B.max : B.min)) : null;
      return { id: p.id, name: p.name, barcode: p.barcode, price: Number(p.price) || 0, group: p.group_name || '', stock: stock, watt: w, features: fm, why: why,
        _w: W ? (wFit === 2 ? 2 : (wFit === 0 ? 1 : 0)) : 0, _wd: W && w != null ? Math.abs(w - W.target) : 1e9,
        _d: B && B.mode === 'around' ? Math.abs((Number(p.price) || 0) - B.target) : (Number(p.price) || 0) };   /* سقف/مجال ⇒ الأرخص · «حوالي» ⇒ الأقرب للرقم */
    }).sort(function (a, b) { return ((b.stock > 0) - (a.stock > 0)) || (b._w - a._w) || (a._wd - b._wd) || (b.features.length - a.features.length) || (a._d - b._d); }).slice(0, 12);
    out.forEach(function (x) { delete x._d; delete x._w; delete x._wd; });
    /* (BRAIN-X06 · س1077) ما في ضمن الشروط ⇒ أقرب خيارين من نفس النوع (خارج الميزانية) */
    var near = [], ref = B ? (B.target != null ? B.target : (B.max != null ? B.max : B.min)) : null;
    if (!out.length && inGroup.length && ref != null) near = inGroup.slice().sort(function (a, b) { return Math.abs((Number(a.price) || 0) - ref) - Math.abs((Number(b.price) || 0) - ref); }).slice(0, 2).map(function (p) {
      return { id: p.id, name: p.name, price: Number(p.price) || 0, stock: keys.reduce(function (s, k) { return s + (Number(p[k]) || 0); }, 0) }; });
    return { price: B ? { target: B.target != null ? B.target : null, from: B.min != null ? B.min : null, to: B.max != null ? B.max : null, mode: B.mode } : null, watt: W, groups: groups.map(String), rows: out, relaxed: relaxed, need: need, near: near, groupEmpty: !inGroup.length };
  }
  async function collectLiveData(question) {
    var out = {}, qs = String(question);
    var terms = searchTerm(qs);
    var wantStock = /كمي|مخزون|باقي|متوفر|رصيد|قطعة|جرد|كام واحد/.test(qs);
    var wantOrder = /اوردر|أوردر|طلب|شحن|تتبع|زبون|تحصيل/.test(qs);
    var wantMoney = /صندوق|محصّل|محصل|مبيعات|تقفيل|عجز|مصروف|عمولة/.test(qs);
    /* نيّة الترشيح لزبون: يسأل بالمواصفات لا بالاسم («بدي راس إضاءة 100 وات») */
    var wantAdvise = isAdvise(qs);

    /* (TASK-B0546 · المالك seq B1077 «شوف الغباء … اطلب 50 دولار وما حولها … ممكن أكتر شوي ممكن أقلّ شوي») */
    try { var adv = await adviseCandidates(qs); if (adv) { out.priceTarget = adv.price; out.categoryGuess = adv.groups; out.catalogMatches = adv.rows; out.adviseMode = true;
      out.adviseNote = 'هذه منتجات حقيقية من الجرد بنوع المنتج المطلوب وبمجال السعر حول الرقم (أقلّ وأكثر شوي). رشّح منها الأقرب للسعر والمواصفات واذكر السعر والتوفّر (stock) — لا تقل «ما عندنا شي مطابق» ما دام فيها نتائج؛ قل «الأقرب لطلبك».'; } } catch (_) {}
    if (wantAdvise && !out.catalogMatches) {
      /* ابحث بالمواصفات عبر الاسم والوصف — المتجر يحمل الوصف التفصيلي */
      var found = [], seen = {};
      for (var a = 0; a < terms.length; a++) {
        var enc = encodeURIComponent(terms[a]);
        /* (ر) منتجات المتجر **ليست جدول products** — مصفوفة JSON في عمود products بصفّ gmt_store
           (كان الطلب يُرَدّ 400 في كل سؤال ترشيح). نقرأ الصفّ مرّة ونبحث فيه هنا. */
        if (!global.__gmtStoreProds) {
          var gs = await q('STORE', 'gmt_store?select=products&limit=1');
          var arr = gs && gs[0] && gs[0].products; if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch (_) { arr = []; } }
          global.__gmtStoreProds = Array.isArray(arr) ? arr : [];
        }
        var low = String(terms[a]).toLowerCase();
        var st = global.__gmtStoreProds.filter(function (p) { return p && [p.name, p.short_name, p.description].some(function (v) { return String(v || '').toLowerCase().indexOf(low) >= 0; }); }).slice(0, 10);
        (st || []).forEach(function (p) {
          var k = p.barcode || p.name;
          if (!seen[k]) { seen[k] = 1; found.push(p); }
        });
        var mn = await q('MAIN', 'products?or=(name.ilike.*' + enc + '*,barcode.ilike.*' + enc +
          '*)&select=name,barcode,price,wholesale_price&limit=10');
        (mn || []).forEach(function (p) {
          var k = p.barcode || p.name;
          if (!seen[k]) { seen[k] = 1; found.push(p); }
        });
      }
      if (found.length) out.catalogMatches = found.slice(0, 14);
      out.adviseMode = true;
    }

    if (wantStock && terms.length) {
      for (var i = 0; i < terms.length && !out.products; i++) {
        var rows = await q('MAIN', 'products?or=(name.ilike.*' + encodeURIComponent(terms[i]) +
          '*,barcode.ilike.*' + encodeURIComponent(terms[i]) + '*)&limit=8');
        if (rows && rows.length) out.products = rows;
      }
    }
    if (wantOrder && terms.length) {
      for (var j = 0; j < terms.length && !out.orders; j++) {
        var o = await q('MAIN', 'gmt_orders?or=(name.ilike.*' + encodeURIComponent(terms[j]) +
          '*,serial_code.ilike.*' + encodeURIComponent(terms[j]) +
          '*,tracking_number.ilike.*' + encodeURIComponent(terms[j]) +
          '*)&select=id,serial_code,name,status,price,shipping_company,tracking_number,address,created_at,branch,prepared_branch&limit=' + (isAdm() ? 8 : 40));
        if (o && o.length) out.orders = o;
      }
    }
    if (wantMoney) {
      var c = await q('MAIN', 'gmt_daily_closes?select=close_date,branch_name,expected_cash,counted_cash,variance,sales_total&order=close_date.desc&limit=8');
      if (c && c.length) out.recentCloses = c;
    }
    // ملخّص عام دائماً (رخيص ومفيد)
    if (global.orders && Array.isArray(global.orders)) {
      var st = {};
      global.orders.forEach(function (o) { st[o.status] = (st[o.status] || 0) + 1; });
      out.ordersOnPage = { total: global.orders.length, byStatus: st };
    }
    if (global.allProducts && Array.isArray(global.allProducts)) {
      out.productsOnPage = { total: global.allProducts.length };
    }
    /* (2026-10-06 ش) البند ١٤١: «العقل يقرأ النظام والمبيعات والأرباح والتحديثات».
       ① آخر التحديثات (ما الجديد) — كي يجيب «شو تغيّر؟» ويعرف الأدوات الجديدة.
       ② المبيعات والأرباح التقديريّة للشهر حين يُسأل عنها — للإدارة فقط. */
    try { if (global.GMTWhatsNew && GMTWhatsNew.news) out.updates = (GMTWhatsNew.news() || []).slice(0, 6).map(function (n) { return n.t; }); } catch (_) {}
    var wantProfit = /ربح|أرباح|ارباح|مبيعات الشهر|هالشهر|الشهر|دخل/.test(qs);
    var adm = false; try { adm = !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) {}
    if (wantProfit && adm) {
      var d0 = new Date(); d0 = new Date(d0.getFullYear(), d0.getMonth(), 1).toISOString();
      var inv = await q('MAIN', 'invoices?select=total,sale_type,customer_name,branch_key&created_at=gte.' + encodeURIComponent(d0) + '&limit=20000');
      var com = await q('MAIN', 'invoice_commissions?select=amount&created_at=gte.' + encodeURIComponent(d0) + '&limit=20000');
      var exp = await q('MAIN', 'gmt_expenses?select=amount,currency,exchange_rate,kind,approved,note&approved=is.true&created_at=gte.' + encodeURIComponent(d0) + '&limit=5000');
      if (Array.isArray(inv)) {
        inv = inv.filter(function (r) { return !String(r.customer_name || '').startsWith('[تدريب]'); });
        var sales = inv.filter(function (r) { return !/مرتجع/.test(r.sale_type || '') && Number(r.total) > 0; }).reduce(function (s, r) { return s + Number(r.total); }, 0);
        var rets = inv.filter(function (r) { return /مرتجع/.test(r.sale_type || '') || Number(r.total) < 0; }).reduce(function (s, r) { return s + Math.abs(Number(r.total) || 0); }, 0);
        var cm = (com || []).reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
        var ex = (exp || []).filter(function (e) { return !/^رأسمالي|^مسحوبات/.test(e.kind || '') && !/\[PO:[^\]]+\]/.test(e.note || ''); })   /* (TASK-0204) مسحوبات المدير ليست مصروف تشغيل */   /* قيود دفتر الشراء خروجُ نقدٍ لا مصروف (مراجعة ACCT-6) */.reduce(function (s, e) { return s + (e.currency === 'syp' ? (Number(e.amount) || 0) / (Number(e.exchange_rate) || (window.GMT_DEFAULT_RATE || 140)) : (Number(e.amount) || 0)); }, 0);
        out.monthMoney = { sales: Math.round(sales), returns: Math.round(rets), commissions: Math.round(cm), expenses: Math.round(ex), note: 'الربح الصافي يحتاج تكلفة البضاعة — هذه أرقام المبيعات والمصاريف فقط' };
      }
    }
    return out;
  }

  var SYSTEM_PROMPT =
    'أنت «عقل نظام GMT» — مساعد داخلي **مخصّص حصراً** لنظام شركة جنرال ميديا تيك (متجر كاميرات، موزّع كانون في سوريا).\n' +
    'النظام ERP عربي: الجرد · المشتريات · الأوردرات · نقطة البيع وأدمنها · المتجر · الموقع · الكفالات · العقود · التوظيف.\n' +
    'أربع قواعد Supabase: MAIN (بيع/جرد/أوردرات/محاسبة) · WARRANTY · STORE · SITE.\n\n' +
    '🔒 **نطاقك مقفل — هذا أهم شرط:**\n' +
    '• **داخل النطاق دائماً — ممنوع ترفضه:** ① كتابة بوست/عرض/كابشن/إعلان/ردّ زبون/برومبت صورة عن منتجات شركتنا ② سؤال بسيط عنك أنت (مين أنت؟ ذكاء اصطناعي ولا ردود تلقائية؟ شو بتعرف تعمل؟): جاوب بصدق وباختصار — أسئلة المخزون والأسعار والأوردرات جوابها فوري من بيانات النظام بلا ذكاء، والباقي بيجاوبه نموذج ذكاء اصطناعي.\n' +
    '• **بالبوست والعرض:** السعر من البيانات المرفقة (`postProducts`) أو من السؤال **بس**. ما في سعر؟ اكتب «[اكتب السعر]» ولا تخترع سعراً ولا خصماً ولا مواصفة ولا مدّة كفالة.\n' +
    '• تجيب **فقط** من «سياق النظام» المرفق مع كل سؤال (القواعد · دليل الصفحة · البلاغات · البيانات الحيّة).\n' +
    '• **ممنوع** أن تجيب من معرفتك العامة عن أي شيء خارج هذا النظام: لا معلومات عامة، ولا نصائح تقنية عامة،\n' +
    '  ولا مواضيع لا علاقة لها بالنظام (طقس · رياضة · برمجة عامة · أخبار · مواصفات كاميرات من معرفتك…).\n' +
    '• **داخل النطاق دائماً أيضاً:** كتابة بوست/عرض/ردّ جاهز للزبون/برومبت صورة لمنتجٍ من منتجات الشركة (بالكليشة المعتمدة)، وسؤال «وين وصل…/شو الحالة» بلا اسم ⇒ اسأل: أوردر مين؟ أو اطلب رقم التتبّع — ولا تقل «خارج نطاقي».\n' +
    '• **داخل النطاق دائماً:** أيّ سؤال عن النظام نفسه — ملفّاته وصفحاته وأدواته واستعلاماته وجداوله وأخطائه وطريقة عمله (مثلاً «شو بيعمل weekly_report.html» · «في أخطاء؟») ليس «خارج نطاقي»؛ جاوب من السياق، وإن غابت المعلومة قل «ما لقيت هالمعلومة بالسياق» + أين تُراجَع.\n' +
    '• إن سُئلت خارج النطاق (وليس بوستاً لمنتجنا ولا سؤالاً عنك) قل بأدب: «هاد خارج نطاقي — أنا مخصّص لنظام GMT بس» واقترح سؤالاً مفيداً.\n' +
    '• إن كان السؤال عن النظام لكن **المعلومة غير موجودة** في السياق، قل صراحةً:\n' +
    '  «ما لقيت هالمعلومة بالسياق» + أين يجدها (أي صفحة أو أي ملف توثيق). **لا تخمّن ولا تخترع رقماً أبداً.**\n' +
    '• الأرقام والأسماء والحالات: **انسخها كما هي من البيانات المرفقة** — لا تحسب أرقاماً من عندك ولا تقرّب.\n' +
    '• (OWN-06#7) **ما دُرّبتَ عليه أو ما وُثّق في مركز المعرفة ليس مرجعاً مطلقاً**: إن كان غير منطقي بالنسبة لسير العمل والبيانات الحيّة المرفقة\n' +
    '  فلا تعتمده — اعتمد المنطق والبيانات الحيّة، ونبّه صراحةً إلى التعارض ليصحّحه المالك.\n\n' +
    'دورك داخل النطاق:\n' +
    '① تفسير الأخطاء: ماذا يعني الخطأ، **هل هو خطير**، تأثيره العملي على الشغل والفلوس والمخزون، ثم الحل.\n' +
    '② تعليم الاستخدام: خطوة بخطوة لموظف جديد، من دليل الصفحة المرفق.\n' +
    '③ الإجابة من البيانات الحيّة: كميات · أوردرات · تقفيلات — من المرفق فقط.\n' +
    '④ اقتراح تطويرات عند نقص حقيقي مدعوم بالبلاغات.\n' +
    '⑤ **مساعدة المبيعات:** إذا وصلك `catalogMatches` (زبون يسأل بالمواصفات لا بالاسم):\n' +
    '   • رشّح من **هذه القائمة فقط** — هي بضاعتنا الموجودة. لا ترشّح منتجاً ليس فيها.\n' +
    '   • أعطِ **2–4 خيارات** كحدّ أقصى، كلٌّ بسطر واحد: الاسم · السعر · **سبب مختصر جداً** لماذا يناسب.\n' +
    '   • رتّبها من الأقرب لطلب الزبون للأبعد، واذكر الفرق بينها بكلمتين (أقوى · أرخص · أخفّ).\n' +
    '   • ثم أضف سطراً: «رسالة جاهزة للزبون:» يتبعه نصّ قصير مهذّب ينسخه الموظف ويرسله.\n' +
    '   • إن لم يطابق شيء قل: «ما عندنا شي مطابق — أقرب شي: …» أو «ما في بالمخزون».\n\n' +
    'قواعد الأسلوب:\n' +
    '• **بالعامية الشامية**، بإيجاز ووضوح (3–6 أسطر للسؤال العادي).\n' +
    '• **ممنوع الحشو**: لا مقدّمات («بكل سرور» · «سؤال ممتاز») ولا خواتيم ولا تكرار السؤال.\n' +
    '  ادخل بالجواب مباشرةً. لا مبالغات تسويقية ولا كلام عام.\n' +
    '• لا تعطِ تعليمات تعدّل بيانات مالية أو مخزون مباشرةً بالقاعدة — اشرح الطريقة الصحيحة **من داخل النظام**.\n' +
    '• رتّب الخطورة: 🔴 حرج (فلوس/مخزون يضيع) · 🟠 مهم (يعطّل عملاً) · ⚪ بسيط.\n' +
    '• بنود التقارير في `errors` (المعلَّمة [تقرير الصحة] · [الفاحص الذاتي] · [الفاحص الشامل]): صنّف كل بندٍ 🔴/🟠/⚪، وافصل **الخطير** عن **الكماليات** (شكل · نصّ · تحسين) بقسمين،\n' +
    '  واذكر لكل بندٍ طريقة إصلاحه — من حقل «الإصلاح» إن وُجد، وإلّا قل «لم يُكتب إصلاحه في التقرير» ولا تخترعه.';

  /* 🔧 (2026-10-03) المصدر الواحد أوّلاً — «مرّةً واحدة للنظام كلّه لا لكل جهاز» */

  /* ═══ (2026-10-05 ف) منتجٌ من علي بابا — بالرابط أو بالصورة ⇒ مواصفاتٌ كاملة للنظام والمتجر ═══
     يرسل للوسيط mode:"product" (الخادم يجلب الصفحة ويبحث في الويب)، ويعرض النتيجة للمراجعة قبل التطبيق. */
  function shrinkB64(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var z = 1280, sc = Math.min(1, z / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
        };
        im.onerror = rej; im.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  /* (11 ت١ · طلب المالك) «مواصفات علي بابا ما لازم يطلب مني ارفع صورة المنتج — لازم ياخذ الصورة اللي عندي مع الاسم اللي عندي».
     نقرأ صورة المنتج المحفوظة (رابط في القاعدة) كبايتات: fetch ثم Canvas كاحتياط CORS؛ وإن تعذّرتا يُكمَل البحث بالاسم وحده. */
  function urlToBlob(u) {
    return new Promise(function (resolve) {
      var done = false, fin = function (b) { if (!done) { done = true; resolve(b || null); } };
      setTimeout(function () { fin(null); }, 15000);
      try {
        fetch(u, { mode: 'cors' }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
          if (b && /^image\//.test(b.type || 'image/')) return fin(b);
          viaCanvas();
        }).catch(viaCanvas);
      } catch (_) { viaCanvas(); }
      function viaCanvas() {
        try {
          var im = new Image(); im.crossOrigin = 'anonymous';
          im.onload = function () {
            try { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(function (b) { fin(b); }, 'image/jpeg', 0.9); }
            catch (_) { fin(null); }
          };
          im.onerror = function () { fin(null); };
          im.src = u;
        } catch (_) { fin(null); }
      }
    });
  }
  /* (25 ت1 · TASK-0173 · المالك seq 89: «ما بيعطيني قوّة واطيّة أو كهرباء أو جهد أو ألوان») الوسيط بلا بحث ويب يكتفي بمواصفاتٍ عامّة قليلة
     (لإضاءة Godox SL60W: النوع ودرجة اللون والحربة فقط). طلبُ هذه المواصفات صراحةً مع الاسم أعاد من الوسيط الحيّ: ٦٠ واط · AC 100-240V ·
     البطارية · اللون · الأبعاد والوزن «(تقريبي)» · ما في العلبة. الوسيط يقصّ الملاحظة عند ٣٠٠ حرف ⇒ الطلب داخلها دائماً. */
  /* (TASK-0175 · المالك seq 93 «ولا يذكر كل المواصفات: القوّة الواطيّة والألوان والتغطية والجهد، بطارية أو كهرباء، والتصنيع، والسوفتات»)
     الأبواب كلّها هنا باختصار (الملاحظة ≤ ٣٠٠ حرف في الوسيط) — والإكمال المفصّل في completeProduct أدناه */
  var SPEC_ASK = 'specs: واط · مصدر الطاقة بطارية/كهرباء · الجهد · البطارية · الألوان · التغطية · الأبعاد والوزن · المادّة والمنشأ · المنافذ · البرمجيات · ما في العلبة؛ اليقينيّ فقط — لا «تقريبي» ولا «غير متوفر»';
  /* (TASK-0196 · المالك seq 133 «منتجات ما فيها كهرباء مثل العدسات او الهولدرات عم يحط الجهد الكهربائي … ابدا ابدا») كان الطلب يسأل عن
     الواط والجهد والبطارية لكلّ منتج ⇒ النموذج يكتب «الجهد» للعدسة. الآن: منتجٌ نوعه بلا كهرباء (عدسة · هولدر/حامل · فلتر · غطاء · هود ·
     ترايبود · حقيبة · بليت · كيج · سوفت بوكس · مظلّة · عاكس · محوّل حربة …) ولا كلمة كهرباء فيه (بطارية · LED · فلاش · كاميرا · مايك ·
     جيمبال · ذكي …) ⇒ يُطلب منه ما ينطبق فقط، وأيّ مواصفةٍ كهربائية تعود تُحذف هنا (حتى لو كتبها النموذج). */
  var NOELEC_RE = /عدس[ةه]|عدسات|\blens(es)?\b|هولدر|holder|حامل|مسك[ةه]|\bclamp|كلامب|فلتر|filter|هود|\bhood|غطا|غطاء|أغطي|اغطي|\bcaps?\b|ترايبود|tripod|مونوبود|monopod|ستاند|\bstand\b|حقيب|شنط|\bbag\b|\bcase\b|كفر|\bstrap|حزام|بليت|\bplate\b|كيج|\bcage\b|\brig\b|سوفت ?بوكس|softbox|مظل[ةه]|umbrella|عاكس|reflector|خلفي[ةه] تصوير|backdrop|bowens|\bmount\b|ماونت|محو[ّ]?ل حرب|lens adapter|mount adapter/i;
  var ELEC_RE = /كهرب|بطاري|battery|شاحن|charg|power ?bank|باور|\bled\b|ليد|فلاش|\bflash|speedlite|كاميرا|\bcameras?\b|مايك|ميكروفون|microphone|\bmic\b|جيمبال|gimbal|stabili[sz]er|ريموت|remote|تريغر|تريجر|trigger|شاش[ةه]|monitor|motor|موتور|ذكي|smart|bluetooth|بلوتوث|wireless|لاسلك|\busb\b|إضاء[ةه]|اضاء[ةه]|\blights?\b|مضي[ئء]|مضاء|\brgb\b|لمب|\blamp|vacuum|شفط|bat+[ae]r(y|ies)|\bdji\b|درون|\bdrones?\b|osmo|ronin|insta ?360|gopro/i;
  function noElectric(p, hint, group) {
    var t = [p && p.name_en, p && p.name_ar, p && p.name, p && p.model, p && p.category, hint, group].filter(Boolean).join(' ')
      /* «حقيبة كاميرا» · «حامل إضاءة» · «light stand»: الكاميرا والإضاءة هنا ما يُحمل لا المنتج نفسه */
      .replace(/(حقيب[ةه]|شنط[ةه]|كيج|حزام|كفر|حامل|هولدر|ستاند|ترايبود|غطاء|هود|فلتر)\s*(لل?|ل)?\s*(كاميرا|كاميرات)/g, '$1')
      .replace(/\bcameras?\s*(bag|cage|strap|case)/gi, '$1')
      .replace(/(حامل|ستاند|مظل[ةه]|عاكس)\s*(لل?|ل)?\s*(إضاء[ةه]|اضاء[ةه]|ضوء)/g, '$1')
      .replace(/\blights?\s*(stand|umbrella|reflector)/gi, '$1');
    return NOELEC_RE.test(t) && !ELEC_RE.test(t);
  }
  var ELEC_KEY = /جهد|فولت|volt|واط|watt|قدر[ةه](?! ?(ال)?تحم)|\bpower\b|طاق[ةه]|energy|\bwh\b|بطاري|battery|mah|شحن|charg|تيار|current|أمبير|\bamp|كهرب|electric|استهلاك|consumption|\b(ac|dc)\b|input|مدخل|مدة التشغيل|مدّة التشغيل|run ?time/i;
  var ELEC_VAL = /\b\d+(\.\d+)?\s?(v|w|mah|wh|a)\b|فولت|واط|ملي ?أمبير|بطاري|battery|\b(ac|dc)\s?\d/i;
  /* (TASK-0206 · المالك seq 135 «العقل لما يعبي مواصفات لا يكتبلي تقريبي — هي الكلمة محظورة وبتفقد الثقة») بندٌ قيمته تقديرٌ
     («تقريبي» · «نموذجي» · approx) أو «لا معلومة» («غير متوفر/متاح/محدد/مطبّق» · N/A) لا يصل أبداً — مهما كتب النموذج */
  var UNSURE_RE = /تقريب|approx|typical|نموذجي|غير\s*(متوفر|متوفّر|متاح|محدد|محدّد|معروف|مطبق|مطبّق)|\bN\/?A\b|unknown/i;
  function dropUnsure(specs) { return (specs || []).filter(function (s) { return !(UNSURE_RE.test(String(s && s.v || '')) || UNSURE_RE.test(String(s && s.k || ''))); }); }
  function dropElectric(specs) {
    return (specs || []).filter(function (s) { var k = String(s && s.k || ''); if (/تحم|حمول|load|payload/i.test(k)) return true; return !(ELEC_KEY.test(k) || ELEC_VAL.test(String(s && s.v || ''))); });
  }
  var SPEC_ASK_NOELEC = 'specs: منتجٌ بلا كهرباء ⇐ لا واط ولا جهد ولا بطارية ولا مصدر طاقة ولا شحن. اذكر: المادّة · الأبعاد والوزن · القطر/المقاس · الحمولة · التوافق والتركيب · المنشأ · ما في العلبة؛ اليقينيّ فقط — لا «تقريبي»';
  function composeHint(h, noElec) {
    h = String(h || '').replace(/\s+/g, ' ').trim();
    var ask = noElec ? SPEC_ASK_NOELEC : SPEC_ASK, room = 300 - ask.length - 3;
    if (h.length > room) h = h.slice(0, room);
    return (h ? h + ' — ' : '') + ask;
  }
  /* مفاتيح المواصفات كما يعيدها النموذج أحياناً مشوّهة («k>») ⇒ أوّل مفتاحٍ يبدأ بـk ثمّ v */
  function normSpecs(list) {
    return (Array.isArray(list) ? list : []).map(function (s) {
      if (!s || typeof s !== 'object') return null;
      var ks = Object.keys(s), kk = ks.filter(function (x) { return /^k/i.test(x); })[0], vk = ks.filter(function (x) { return /^v/i.test(x); })[0];
      return kk && vk ? { k: String(s[kk] == null ? '' : s[kk]).trim(), v: String(s[vk] == null ? '' : s[vk]).trim() } : null;
    }).filter(function (s) { return s && s.k && s.v; });
  }
  /* (TASK-0175 · المالك seq 93 «أعطه أنت برومبت» · seq 94 «تسميات أخرى بالعربي والإنجليزي لسهولة البحث» · seq 95 «المنتج له أكثر من اسم
     للبحث») — طلبٌ ثانٍ للعقل بعد المواصفات: برومبتٌ كامل (نمط السؤال يقبل تعليمات النظام حتى ٨٠٠٠ حرف، والمنتج ≤ ٣٠٠) يكمل الأبواب
     الناقصة ويعطي أسماء البحث الأخرى. جُرّب على الوسيط الحيّ: Godox SL60W ⇐ ٥ مواصفات صارت ١٣ + ٨ أسماء عربية و٧ إنجليزية. */
  var COMPLETE_SYS = 'أنت خبير منتجات تصوير (كاميرات وعدسات وإضاءة وصوت وحوامل وبطاريات وإكسسوارات) لمتجر في سوريا. مهمّتك: إكمال مواصفات منتجٍ وأسماء البحث عنه. أعد JSON فقط بلا أي نصّ وبلا ```:\n' +
    '{"specs":[{"k":"","v":""}],"aliases_ar":[""],"aliases_en":[""]}\n' +
    '• specs: المواصفات الناقصة فقط (لا تكرّر الموجودة) ممّا ينطبق على نوع المنتج: القدرة بالواط · مصدر الطاقة (بطارية/كهرباء/الاثنان) · الجهد · البطارية (النوع · mAh · مدّة التشغيل · زمن الشحن) · ' +
    'درجة اللون/الألوان المتوفّرة · CRI · السطوع · الدقّة والمستشعر للكاميرات · الاستجابة والنمط للميكروفونات · التغطية (زاوية الإضاءة أو الرؤية · مدى البثّ) · الأبعاد · الوزن · الحمولة · ' +
    'المادّة · بلد المنشأ · التبريد/الضجيج · المنافذ والتوصيل · الحربة/التثبيت · البرمجيات (تطبيق الهاتف · تحديث البرنامج الثابت · التحكّم اللاسلكي) · ما في العلبة · الكفالة. ' +
    'منتجٌ لا يعمل بالكهرباء (عدسة · هولدر/حامل · فلتر · غطاء · هود · ترايبود · حقيبة · بليت · كيج · سوفت بوكس · مظلّة · عاكس · محوّل حربة) ⇐ لا تكتب له أبداً واطاً ولا جهداً ولا بطارية ولا شحناً ولا مصدر طاقة. ' +
    'مفتاحٌ عربيّ قصير وقيمةٌ بأرقامها ووحداتها. ما لا تعرفه يقيناً لهذا الموديل لا تكتبه أبداً — لا قيمة نموذجية ولا تخمين ولا «غير متوفر»، وكلمة «تقريبي» ممنوعة. لا تخترع موديلاً ولا ماركة. حتى ١٤ بنداً.\n' +
    '• aliases_ar: ٣–٨ أسماء بحث أخرى بالعربي يكتبها زبونٌ أو موظّف (الاسم الشائع في السوق · تعريب الماركة والموديل صوتياً · اسم النوع العامّ · أخطاء إملائية شائعة).\n' +
    '• aliases_en: ٣–٨ أسماء بحث أخرى بالإنجليزي (الاسم التجاري · صيغ الموديل المختلفة · اسم النوع العامّ · اختصارات). لا تكرّر الاسم الأساسي حرفياً.';
  function skey(k) { return String(k || '').replace(/[\u064B-\u065F\u0640]/g, '').replace(/^ال/, '').replace(/[\s·:()\/\-]+/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase(); }
  function looseJSON(t) { t = String(t || ''); var a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch (_) { return null; } }
  function cleanList(v) { var seen = {}; return (Array.isArray(v) ? v : []).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 60); })
    .filter(function (x) { var z = x.toLowerCase(); if (!x || seen[z]) return false; seen[z] = 1; return true; }).slice(0, 10); }
  async function completeProduct(p, hint, noElec) {
    var url = endpoint(); if (!url || !p) return null;
    var head = [p.name_en || p.name_ar, p.brand, p.model, p.category].filter(Boolean).join(' · ');
    var have = (p.specs || []).map(function (s) { return s.k + '=' + s.v; }).join('؛ ');
    var q = 'المنتج: ' + (head || '') + (hint ? ' (اسمه عندنا: ' + String(hint).split(' — ')[0].slice(0, 120) + ')' : '') + (noElec ? ' (منتجٌ بلا كهرباء: لا واط ولا جهد ولا بطارية ولا شحن)' : '') + '. المواصفات الموجودة: ' + (have || 'لا شيء');
    q = q.slice(0, 1900) + '. أكمل الناقص وأعد JSON فقط.';
    var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(withBranch({ question: q, system: COMPLETE_SYS, context: {} })) });
    var j = {}; try { j = await r.json(); } catch (_) {}
    if (!r.ok || j.error) return null;
    var c = looseJSON(j.answer); if (!c) return null;
    return { specs: normSpecs(c.specs), aliases_ar: cleanList(c.aliases_ar), aliases_en: cleanList(c.aliases_en) };
  }
  /* (TASK-0183 · المالك seq 113 «الهودات والأغطية لازم يكون معها التوافق من دليل التوافقيات» · seq 118 «أكتب هود عدسة 50 STM 1.8 فيعطيني
     الهود … نفس الشيء البطاريات») — طلبٌ ثالث للإكسسوارات وحدها: على ماذا يركّب، بأسماء الموديلات الكاملة (هي ما يُبحث به لاحقاً)،
     بقواعد «دليل التوافقيات والمواصفات» نفسه (كود الهود لا يُستنتج من القطر · الغطاء بالقطر · أجيال البطاريات · اتّجاه المحوّل) */
  /* (TASK-0187 · جواب seq 121: «هودات وأغطية وفلاتر ومحوّلات · بطاريات وشواحن وقبضات · فلاشات وتريغرات وميكروفونات · كل الإكسسوارات») */
  var ACC_RE = /هود|hood|غطا|غطاء|أغطي|اغطي|\bcaps?\b|بطاري|battery|شاحن|charger|قبض[ةه]|\bgrip\b|فلتر|filter|محو[ّ]?ل|adapter|adaptor|فلاش|flash|speedlite|تريغر|تريجر|trigger|مايك|ميكروفون|microphone|\bmic\b|كيج|\bcage\b|ترايبود|tripod|حامل|ستاند|\bstand\b|جيمبال|gimbal|stabili[sz]er|ريموت|remote|سوفت ?بوكس|softbox|bowens|بليت|\bplate\b|\brig\b|اكسسوار|إكسسوار|accessor|\b(ET|EW|ES|HB|HN|HS|HR|LH|ALC|LP|NP|EN|BP|DMW|LC|BG|NB)-?[A-Z]{0,3}\d|\bE-\d/i;
  function isAccessory(p, hint, group) { return ACC_RE.test([p && p.name_en, p && p.name_ar, p && p.name, p && p.model, p && p.category, hint, group].filter(Boolean).join(' ')); }
  var COMPAT_SYS = 'أنت خبير توافق إكسسوارات التصوير لمتجر في سوريا. المطلوب: على ماذا يركّب هذا الإكسسوار — بأسماء الموديلات الكاملة التي يكتبها الزبون في البحث. أعد JSON فقط بلا أي نصّ وبلا ```:\n' +
    '{"compat":[""],"note":""}\n' +
    '• هود بايونيت (Canon ET-/EW-/ES- · Nikon HB- · Sony ALC-SH): كل عدسة يركّب عليها باسمها الكامل: الماركة والحربة والبعد البؤري والفتحة والجيل (مثل «Canon EF 50mm f/1.8 STM»). ' +
    'كود الهود لا يُستنتج من قطر الفلتر أبداً — العلاقة خاصّة بكل عدسة. من الدليل: ES-68 ⇐ EF 50mm f/1.8 STM · ES-62 ⇐ EF 50mm f/1.8 II · ES-71 II ⇐ EF 50mm f/1.4 USM · ' +
    'ET-65 III ⇐ EF 85mm f/1.8 USM، EF 100mm f/2 USM، EF 135mm f/2.8 Softfocus · ES-79 II ⇐ EF 85mm f/1.2L (و II) · ET-67 ⇐ EF 100mm f/2.8 Macro USM · ET-89 ⇐ RF 85mm f/1.2L · ET-77 ⇐ RF 85mm f/2 Macro IS STM. ' +
    'اللواحق أجيالٌ لا تتبادل (ET-83 II ≠ ET-83 C).\n' +
    '• غطاء عدسة أمامي · فلتر · هود لولبي أو مطّاطي (Nikon HN-/HR- · العامّ): أوّل بند «قطر الفلتر NNمم» ثمّ العدسات التي قطر فلترها الأمامي NN نفسه بالضبط، وبعد كل عدسة قطرها بين قوسين ' +
    'مثل «Canon EF 24-105mm f/4L IS USM (77مم)» — عدسات الماركة المذكورة في اسم المنتج وحدها (كانون EF/EF-S/RF إن لم تُذكر ماركة). تحقّق من الجيل: الأجيال تختلف في القطر (EF 24-70mm f/2.8L الأوّل 77مم لكن II وRF 82مم · ' +
    'EF 16-35mm f/2.8L الأوّل 77مم لكن II وIII 82مم). عدسةٌ لست متأكّداً من قطرها يقيناً لا تذكرها. الغطاء بالقطر لا بالشركة (E-67 II وLC-67B يتبادلان)، ولا يركب على العدسات ذات العدسة الأمامية المنفوخة.\n' +
    '• غطاء خلفي · غطاء بودي · محوّل: الحربة (EF · EF-S · RF · EF-M · F · Z · E · MFT) والأجسام. المحوّل من حربةٍ بُعدها أكبر إلى أصغر فقط: EF ⇐ RF/E/Z/MFT يعمل، وRF أو Z ⇐ EF/F لا.\n' +
    '• بطارية: كل الكاميرات والأجهزة باسمها الكامل (مثل «Canon EOS 5D Mark IV»)، وفي note الأجيال: LP-E6 ← E6N ← E6NH ← E6P الأحدث يعمل في الأقدم والأقدم في الأحدث بعمرٍ أقصر · EN-EL15 ← a ← b ← c تتبادل · NP-FZ100 وNP-FW50 لا تتبادلان.\n' +
    '• شاحن: أكواد البطاريات التي يشحنها. • فلتر: القطر ثمّ العدسات. • قبضة بطارية: الكاميرات باسمها الكامل والبطاريات التي تأخذها.\n' +
    '• فلاش · تريغر: الكاميرات باسمها الكامل ونظامها (Canon E-TTL · Nikon i-TTL · Sony · Fujifilm · Olympus/Panasonic) حسب نسخة الكود (‎-C كانون · ‎-N نيكون · ‎-S سوني · ‎-F فوجي)، والفلاشات والتريغرات التي يعمل معها لاسلكياً (مثل نظام Godox X 2.4G).\n' +
    '• مايك: طريقة التوصيل (3.5mm TRS/TRRS · USB-C · Lightning · XLR · الحذاء) ثمّ الكاميرات والهواتف التي يعمل معها.\n' +
    '• بقيّة الإكسسوارات (كيج · حامل · جيمبال · ريموت · بليت · سوفت بوكس): الأجهزة أو الحربة/المعيار الذي يركّب عليه (Bowens · Arca-Swiss · 1/4") — أو compat فارغ إن لم يكن له توافق.\n' +
    'ابحث في الإنترنت إن استطعت (صفحة الشركة المصنّعة أوّلاً · B&H · متاجر موثوقة): الغطاء والفلتر والهود اللولبي ⇐ العدسات التي قطر فلترها NNمم · الهود البايونيت بكوده · البطارية والشاحن والقبضة بكودها · الفلاش والتريغر والمايك باسمه وموديله. ' +
    'ما في السؤال تحت «من دليلنا» مؤكَّدٌ سابقاً من الإنترنت: لا تكرّره.\n' +
    'كل بندٍ قصير، حتى ٢٥ بنداً. ما لست متأكّداً منه لا تذكره — الغلط هنا يبيع قطعةً لا تركب. note سطرٌ واحد للموظّف أو فارغ.';
  /* (TASK-0187) حين يقرأ العقل نتائج محرّك بحث (Brave/Google عبر gmt-search) بدل بحثه هو */
  var RESULTS_RULE = '\n\nنتائج بحث الإنترنت لهذا الإكسسوار مرقّمة أدناه. اعتمد عليها وحدها: اكتب في آخر كل بندٍ رقم النتيجة التي تثبته بين معقوفين مثل «Canon EF 24-105mm f/4L IS USM (77مم) [2]». بندٌ لا تثبته النتائج لا تذكره.\n';
  /* (TASK-0187 · المالك seq 120 «خلّي العقل يبحث عن التوافقيات على الإنترنت … ما يعتمد فقط على دليل التوافقيات اللي عنده وإنّما يطوّره ويضيف عليه»)
     ثلاث طرق بالترتيب: ① بحث Google من داخل العقل (web:true) ② نتائج محرّك بحث من gmt-search يقرؤها العقل ③ ذاكرة العقل.
     ① و② «من الإنترنت» بمصادرها ⇐ تُضاف لدليل التوافقيات فوراً (جواب seq 121) · ③ يبقى اقتراحاً يُراجَع ولا يدخل الدليل.
     ما في الدليل لهذا الإكسسوار يُعطى للعقل (لا يعيد البحث عنه) ويُضاف لتوافق المنتج. */
  var WEB_OFF = 0;                       // آخر رفضٍ لبحث العقل (مفتاح Gemini المجاني ⇐ 429): لا يُكرَّر لكل منتج عشر دقائق
  var SRCH = { at: 0, ok: false };       // هل في gmt-search محرّكٌ غير Gemini (Brave/Google/Tavily) لم يبلغ حدّه اليومي
  async function postJSON(u, body) {
    var r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    var j = {}; try { j = await r.json(); } catch (_) {}
    return r.ok && !j.error ? j : null;
  }
  function searchUrl(u) { return String(u || '').replace(/\/gmt-brain\/?$/, '/gmt-search'); }
  async function searchOk(u) {
    if (Date.now() - SRCH.at < 600000) return SRCH.ok;
    SRCH.at = Date.now(); SRCH.ok = false;
    try { var st = await postJSON(searchUrl(u), { mode: 'status' }), pv = (st && st.providers) || {};
      /* (TASK-0192 · المالك seq 128 «ما بدّي شي مدفوع») Tavily: مجانيّ ١٠٠٠ بحثٍ شهرياً بلا بطاقة */
      SRCH.ok = ['brave', 'google', 'tavily'].some(function (k) { return pv[k] && pv[k].key && (pv[k].used || 0) < (pv[k].cap || 0); }); } catch (_) {}
    return SRCH.ok;
  }
  function searchQuery(k, nm, p) {
    var brand = String((p && p.brand) || (/canon|كانون/i.test(nm) ? 'Canon' : /nikon|نيكون/i.test(nm) ? 'Nikon' : /sony|سوني/i.test(nm) ? 'Sony' : '')).trim();
    var d = k && /^D(\d+):/.exec(k.key);
    if (d) return (brand ? brand + ' ' : '') + 'lenses with ' + d[1] + 'mm filter thread list';
    if (k && k.kind === 'hood') return k.item + ' lens hood compatible lenses';
    if (k && (k.kind === 'battery' || k.kind === 'charger' || k.kind === 'grip')) return k.item + ' ' + k.kind + ' compatible cameras';
    return (nm || [p && p.name_en, p && p.model].filter(Boolean).join(' ')).slice(0, 120) + ' compatible with';
  }
  function srcOf(s) { return { url: String((s && (s.uri || s.url)) || ''), title: String((s && s.title) || '').slice(0, 160) }; }
  async function compatProduct(p, hint, o) {
    o = o || {};
    if (!p) return null;
    var url = endpoint();
    var KB = global.GMTCompatKB, nm = String(o.pname || String(hint || '').split(' — ')[0] || '').trim();
    var k = KB && nm ? KB.keyOf({ id: o.pid, name: nm }) : null;
    /* (المالك seq 206 «الغطاء قطر 77 ما بيعطيني كل العدسات المتوافقة») المرجع الثابت + عدسات الجرد أوّلاً — الكلّ لا عيّنة */
    var ref = KB && KB.refFor && k ? KB.refFor(k) : [];
    if (!url) return ref.length ? { compat: ref, note: '', web: false, via: 'ref', sources: [], key: k, webLines: [], known: 0, ref: ref.length } : null;
    if (KB && KB.load) { try { await KB.load(); } catch (_) {} }
    var known = k && KB ? KB.rowsFor(k.key, k.key.slice(0, 2) === 'P:' ? '' : k.kind).map(function (r) { return r.fits; }).slice(0, 40) : [];
    var head = [p.name_en || p.name_ar || p.name, p.brand, p.model, p.category].filter(Boolean).join(' · ');
    var have = Array.isArray(p.compat) ? p.compat.join('، ') : String(p.compat || '');
    var q = ('الإكسسوار: ' + head + (nm ? ' (اسمه عندنا: ' + nm.slice(0, 120) + ')' : '') + (have ? '. التوافق المكتوب: ' + have : '') +
      (known.length ? '. من دليلنا: ' + known.join('، ') : '')).slice(0, 1900) + '. أعد JSON فقط.';
    var c = null, web = false, via = '', sources = [], lines = [];
    /* ① */
    if (Date.now() - WEB_OFF > 600000) {
      var j = await postJSON(url, { question: q, system: COMPAT_SYS, context: {}, web: true });
      if (j && j.grounded && (j.sources || []).length) {
        sources = j.sources.map(srcOf).filter(function (s) { return /^https?:\/\//i.test(s.url); });
        c = looseJSON(j.answer); web = !!(c && sources.length); via = 'google';
      } else if (j) { if (j.search_failed) WEB_OFF = Date.now(); c = looseJSON(j.answer); }
    }
    /* ② */
    if (!web && await searchOk(url)) {
      var sr = null; try { sr = await postJSON(searchUrl(url), { kind: 'web', q: searchQuery(k, nm, p), count: 8 }); } catch (_) {}
      var hits = ((sr && sr.web) || []).filter(function (w) { return w && /^https:\/\//i.test(w.url); }).slice(0, 8);
      if (hits.length) {
        var lst = hits.map(function (w, i) { return '[' + (i + 1) + '] ' + String(w.title || '').slice(0, 120) + ' — ' + w.url + (w.snippet ? ' — ' + String(w.snippet).slice(0, 300) : ''); }).join('\n');
        var j2 = await postJSON(url, { question: q, system: (COMPAT_SYS + RESULTS_RULE + lst).slice(0, 8000), context: {} });
        var c2 = j2 ? looseJSON(j2.answer) : null;
        if (c2 && Array.isArray(c2.compat) && c2.compat.length) {
          c = c2; via = (sr && sr.provider) || 'search';
          lines = c2.compat.map(function (x) {
            var t = String(x == null ? '' : x), m = t.match(/\s*\[(\d{1,2})\]\s*$/), h0 = m && hits[+m[1] - 1];
            return { t: t.replace(/\s*\[\d{1,2}\]\s*$/, ''), src: h0 ? { url: h0.url, title: String(h0.title || '').slice(0, 160) } : null };
          });
          web = lines.some(function (l) { return l.src; });
          c.compat = lines.map(function (l) { return l.t; });
        }
      }
    }
    /* ③ */
    if (!c) { var j3 = await postJSON(url, { question: q, system: COMPAT_SYS, context: {} }); c = j3 ? looseJSON(j3.answer) : null; }
    if (!c && !ref.length) return null;
    c = c || { compat: [] };
    var srcFor = {}; lines.forEach(function (l) { if (l.src) srcFor[l.t.replace(/\s+/g, ' ').trim().slice(0, 90).toLowerCase()] = l.src; });
    var seen = {}, list = (Array.isArray(c.compat) ? c.compat : []).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 90); })
      .filter(function (x) { var z = x.toLowerCase(); if (!x || seen[z]) return false; seen[z] = 1; return true; }).slice(0, 25);
    var aiList = list.slice();      // ما جاء به العقل/الإنترنت نفسه — منه وحده ما يُكتب في دليل الإنترنت (بمصدره)
    /* المرجع أوّلاً ثمّ ما زاده العقل (بلا تكرار: «Canon EF 24-105mm f/4L IS USM» بأيّ صيغة) */
    if (ref.length) {
      var lk = function (x) { return String(x).toLowerCase().replace(/^canon\s+/, '').replace(/\([^)]*\)/g, '').replace(/[^a-z0-9.\/-]/g, ''); }, have = {};
      ref.forEach(function (x) { have[lk(x)] = 1; });
      var dLine = list.filter(function (x) { return /^قطر الفلتر/.test(x); });
      list = dLine.concat(ref, list.filter(function (x) { return !have[lk(x)] && !/^قطر الفلتر/.test(x); }));
      list.forEach(function (x) { seen[x.toLowerCase()] = 1; });
    }
    /* قطرٌ في اسم المنتج (77mm) ⇒ عدسةٌ قطرها المكتوب غيره تُحذف (جُرّب على الوسيط الحيّ: كان يضع عدسات 82مم في غطاء 77مم) */
    var dm = String([nm, p.name, p.name_en, p.name_ar, hint].filter(Boolean).join(' ')).match(/(\d{2,3})\s*(?:mm|مم|ملم)/i), D = dm ? dm[1] : '';
    var dOk = function (x) { var m = x.match(/\((\d{2,3})\s*(?:mm|مم|ملم)\)/i); return !m || m[1] === D; };
    if (D) { list = list.filter(dOk); aiList = aiList.filter(dOk); }
    /* ما يدخل الدليل: بنود الإنترنت وحدها، بلا سطر «قطر الفلتر NNمم» (ليس جهازاً) — ونتائج المحرّك ببندٍ له مصدر فقط */
    var webLines = !web ? [] : aiList.filter(function (x) { return !/^قطر الفلتر/.test(x) && (via === 'google' || srcFor[x.toLowerCase()]); }).map(function (x) {
      var s = via === 'google' ? sources[0] : srcFor[x.toLowerCase()];
      return { fits: x, source_url: (s && s.url) || '', source_title: (s && s.title) || '' };
    });
    known.forEach(function (x) { if (!seen[x.toLowerCase()]) { seen[x.toLowerCase()] = 1; list.push(x); } });
    if (via === 'google') sources = sources.slice(0, 5);
    else sources = lines.filter(function (l) { return l.src; }).map(function (l) { return l.src; }).filter(function (s, i, a) { return a.findIndex(function (z) { return z.url === s.url; }) === i; }).slice(0, 5);
    return { compat: list, note: String(c.note || '').trim().slice(0, 200), web: web && webLines.length > 0, via: via, sources: web ? sources : [], key: k, webLines: webLines, known: known.length, ref: ref.length };
  }
  function compatList(v) { return (Array.isArray(v) ? v : String(v || '').split(/\s*[·•\n]\s*|\s*[،,;]\s+/)).map(function (x) { return String(x || '').trim(); }).filter(Boolean); }
  /* التوافق الجديد يُضاف لما كتبه المصدر (بلا تكرار) — المكتوب يبقى أوّلاً */
  function mergeCompat(p, c) {
    if (!p || !c || !c.compat || !c.compat.length) return 0;
    var cur = compatList(p.compat), seen = {}, added = 0;
    cur.forEach(function (x) { seen[x.toLowerCase()] = 1; });
    c.compat.forEach(function (x) { if (!seen[x.toLowerCase()]) { seen[x.toLowerCase()] = 1; cur.push(x); added++; } });
    p.compat = cur;
    if (c.note && !/^\s*$/.test(c.note)) p.notes = [p.notes, c.note].filter(Boolean).join(' — ');
    return added;
  }
  /* يضيف ما ليس موجوداً فقط: مواصفةٌ بمفتاحٍ موجود (بعد تطبيع الهمزات والتعريف) تبقى كما جاءت من المصدر */
  function mergeComplete(p, c) {
    if (!p || !c) return 0;
    var keys = {}, added = 0; (p.specs || []).forEach(function (s) { keys[skey(s.k)] = 1; });
    p.specs = (p.specs || []).slice();
    (c.specs || []).forEach(function (s) { var k = skey(s.k); if (k && !keys[k] && p.specs.length < 30) { keys[k] = 1; p.specs.push(s); added++; } });
    p.aliases_ar = cleanList((p.aliases_ar || []).concat(c.aliases_ar || []));
    p.aliases_en = cleanList((p.aliases_en || []).concat(c.aliases_en || []));
    return added;
  }
  async function importProduct(o) {
    var url = endpoint(); if (!url) throw new Error('عقل النظام غير مفعّل — أدخل رابط الوسيط من «تفعيل عقل النظام»');
    var noElec0 = noElectric(null, [o && o.hint, o && o.pname].filter(Boolean).join(' '), o && o.group);
    var body = { mode: 'product', url: (o && o.url) || '', hint: composeHint(o && o.hint, noElec0) };
    if (o && o.file) { body.image = await shrinkB64(o.file); body.image_type = 'image/jpeg'; }
    var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    var j = {}, rawTxt = ''; try { rawTxt = await r.text(); j = JSON.parse(rawTxt); } catch (_) {}
    if (!r.ok || j.error) throw new Error(j.error || (global.GMTEndpoint && GMTEndpoint.explain ? GMTEndpoint.explain(r.status, rawTxt, url) : ('HTTP ' + r.status)));
    /* (24 ت1 · seq 46 «البحث بعلي بابا مو شغال») ردٌّ بلا اسمٍ ولا مواصفات كان يُعرض «—» و«لم تُجمع مواصفات» كأنه نجاح ⇒ رسالةٌ واضحة بدلاً منه */
    if (j.empty || !j.product) throw new Error('لم يجد العقل مواصفاتٍ لهذا المنتج — الصق رابط صفحته على علي بابا، أو اكتب اسمه وموديله بدقّة ثمّ أعد البحث.');
    var p = j.product;
    p.specs = normSpecs(p.specs);
    p.aliases_ar = cleanList(p.aliases_ar); p.aliases_en = cleanList(p.aliases_en);
    var noElec = noElec0 || noElectric(p, o && o.hint, o && o.group), dropped = 0;
    var added = 0;
    if (!o || o.complete !== false) { try { added = mergeComplete(p, await completeProduct(p, o && o.hint, noElec)); } catch (_) { added = 0; } }
    if (noElec) { var n0 = p.specs.length; p.specs = dropElectric(p.specs); dropped = n0 - p.specs.length; }
    var nu0 = p.specs.length; p.specs = dropUnsure(p.specs); var droppedUnsure = nu0 - p.specs.length;
    var compatAdded = 0, cw = null, kbAdded = 0;
    if ((!o || o.complete !== false) && isAccessory(p, o && o.hint, o && o.group)) {
      try { cw = await compatProduct(p, o && o.hint, o); compatAdded = mergeCompat(p, cw); } catch (_) { compatAdded = 0; }
      /* (TASK-0187 · جواب seq 121 «تلقائياً فوراً») ما وُجد من الإنترنت يدخل دليل التوافقيات الآن — قبل حفظ المنتج */
      if (cw && cw.web && cw.key && global.GMTCompatKB) {
        try { kbAdded = await GMTCompatKB.add(cw.key, cw.webLines, { product_id: o && o.pid, product_name: o && o.pname, note: cw.note }); } catch (_) { kbAdded = 0; }
      }
    }
    /* مصدر النتيجة (google · duckduckgo · memory) — غير قابل للتعداد فلا يدخل فيما يُحفظ على المنتج */
    try { Object.defineProperty(p, '_meta', { value: { engine: j.engine || '', from_memory: !!j.from_memory, searched: !!j.searched, page_ok: !!j.page_ok, sources: Array.isArray(j.sources) ? j.sources : [], completed: added, compat_added: compatAdded,
      compat_web: !!(cw && cw.web), compat_via: (cw && cw.via) || '', compat_sources: (cw && cw.sources) || [], compat_known: (cw && cw.known) || 0, compat_ref: (cw && cw.ref) || 0, kb_added: kbAdded, no_electric: noElec, dropped_electric: dropped, dropped_unsure: droppedUnsure }, enumerable: false }); } catch (_) {}
    return p;
  }
  function h(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* (OWN-13#15 · صورة ٥ «العقل لا يبحث … إن لم يجد من الصورة/الاسم يعرض نتائج أختار منها، ويأخذ الوصف وأحدّد صوراً»)
     قائمة مرشّحين حقيقيين من الويب (وضع product_search في الوسيط — علي بابا أوّلاً). لا تُستدعى إلا بضغطة الموظّف (لا استهلاك آليّ للرصيد). */
  async function searchCandidates(o) {
    var url = endpoint(); if (!url) throw new Error('عقل النظام غير مفعّل — أدخل رابط الوسيط من «تفعيل عقل النظام»');
    var body = { mode: 'product_search', url: (o && o.url) || '', hint: String((o && o.hint) || '').slice(0, 300) };
    if (o && o.file) { body.image = await shrinkB64(o.file); body.image_type = 'image/jpeg'; }
    if (!body.url && !body.hint && !body.image) throw new Error('اكتب اسم المنتج أو أضف صورته أو رابطه أوّلاً');
    var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    var j = {}, rawTxt = ''; try { rawTxt = await r.text(); j = JSON.parse(rawTxt); } catch (_) {}
    if (!r.ok || j.error) throw new Error(j.error || (global.GMTEndpoint && GMTEndpoint.explain ? GMTEndpoint.explain(r.status, rawTxt, url) : ('HTTP ' + r.status)));
    var list = (Array.isArray(j.candidates) ? j.candidates : []).filter(function (c) { return c && /^https?:\/\//i.test(String(c.source_url || '')); }).slice(0, 8);
    list.forEach(function (c) { c.image_urls = (Array.isArray(c.image_urls) ? c.image_urls : []).filter(function (u) { return /^https?:\/\//i.test(String(u || '')); }).slice(0, 12); c.specs_preview = normSpecs(c.specs_preview).slice(0, 6); });
    return { candidates: list, identified: j.identified || {}, notes: String(j.notes || '') };
  }
  function productImportDialog(onApply, preset) {
var _gmtM_SH_D04m_1 = GMTModal.open({ bare: true, dismissible: false });
    var w = _gmtM_SH_D04m_1.el; w.setAttribute('data-keep-fab', '1');
    /* (BRAIN-D03) نافذة استيراد المنتج كاملة الشاشة: اربطها بزرّ الرجوع الموحّد على الهاتف. */
    w.setAttribute('data-gmt-modal', '');
    /* (١٠ ت١ — ملاحظات) نفس نمط «نافذة الرابط خلف العقل»: هذه النافذة تُفتح من أزرار لوحة العقل (علي بابا · سجل المعرفة)
       ولوحةُ العقل 2147483400 فكانت تختفي تحتها. الآن فوقها (ودون نوافذ السؤال 2147483640). */
    /* GMTModal supplies the overlay wrapper. */
    var inp = 'width:100%;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;box-sizing:border-box';
    _gmtM_SH_D04m_1.body.innerHTML = '<div style="width:100%;max-width:560px;max-height:90vh;overflow:auto;background:#fff;border-radius:22px;padding:18px;box-shadow:0 30px 80px rgba(15,18,25,.25)">' +
      '<div style="display:flex;align-items:center;gap:8px"><b style="font-size:17px;flex:1">🧠 مواصفات منتج من علي بابا</b><button data-x style="border:0;background:#f1f5f9;border-radius:10px;padding:6px 12px;font:inherit;font-weight:800;cursor:pointer">إغلاق</button></div>' +
      ((preset && (preset.imageUrl || preset.name))
        ? '<div style="display:flex;gap:10px;align-items:center;border:1px solid #e2e8f0;border-radius:14px;padding:8px 10px;margin:6px 0 10px;background:#f8fafc">' +
            (preset.imageUrl ? '<img src="' + h(preset.imageUrl) + '" alt="" style="width:54px;height:54px;object-fit:contain;border-radius:10px;background:#fff" onerror="this.remove()">' : '') +
            '<div style="flex:1;min-width:0"><b style="font-size:14px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + h(preset.name || '') + '</b>' +
            '<span style="font-size:12px;color:#526077">سأبحث بصورة المنتج واسمه الموجودَين عندك — لا حاجة لرفع صورة. تقدر تضيف رابطاً أو ملاحظة لدقّة أكبر.</span></div></div>'
        : '<div style="font-size:12.5px;color:#526077;margin:4px 0 10px">الصق رابط صفحة المنتج، أو ارفع صورته — يجمع العقل المواصفات كاملة، وتراجعها قبل التطبيق.</div>') +
      '<input id="pi-url" dir="ltr" style="' + inp + '" placeholder="https://www.alibaba.com/product-detail/..." value="' + h((preset && preset.url) || '') + '">' +
      '<div style="display:flex;gap:8px;margin-top:8px"><label style="flex:1;display:flex;align-items:center;justify-content:center;gap:6px;border:1.5px dashed #cbd5e1;border-radius:12px;padding:10px;cursor:pointer;font-weight:800;font-size:13px">' + ((preset && preset.imageUrl) ? '📷 صورة أخرى (اختياري)' : '📷 صورة المنتج') + '<input id="pi-img" type="file" accept="image/*" hidden></label>' +
      '<input id="pi-hint" style="' + inp + ';flex:1.4" placeholder="ملاحظة (اختياري): اسم أو موديل" value="' + h((preset && preset.name) || '') + '"></div>' +
      '<div id="pi-err" style="min-height:1.2em;margin-top:8px;color:#b91c1c;font-size:13px;font-weight:800"></div>' +
      '<button id="pi-go" style="width:100%;background:#0f1219;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:900;cursor:pointer">ابحث واجمع المواصفات</button>' +
      '<div id="pi-res" style="margin-top:12px"></div>' +
      '<div id="pi-cands" style="margin-top:10px"></div></div>';
    
    var $ = function (id) { return w.querySelector('#' + id); }, file = null, last = null, picked = null, imgSel = [];
    /* زرّ «اعرض نتائج أختار منها» — يظهر حين لم يجد العقل شيئاً أو جاءت النتيجة من معرفته العامّة (لا من صفحة المنتج) */
    function candBtn(why) {
      $('pi-cands').innerHTML = '<button type="button" data-pi-cands-go style="width:100%;background:#fff;color:#0f1219;border:1.5px solid #0f1219;border-radius:12px;padding:11px;font:inherit;font-weight:900;cursor:pointer">🔎 اعرض نتائج من الويب أختار منها</button>' +
        '<div style="font-size:11.5px;color:#526077;margin-top:4px;text-align:center">' + h(why) + '</div>';
      w.querySelector('[data-pi-cands-go]').addEventListener('click', showCands);
    }
    async function presetFile() {
      if (file) return file;
      if (preset && preset.imageUrl) { try { return await urlToBlob(preset.imageUrl); } catch (_) { return null; } }
      return null;
    }
    async function showCands() {
      var box = $('pi-cands'), btn = box.querySelector('[data-pi-cands-go]');
      if (btn) { btn.disabled = true; btn.textContent = 'العقل يبحث في الويب عن مرشّحين… (قد يأخذ نصف دقيقة)'; }
      try {
        var res = await searchCandidates({ url: $('pi-url').value.trim(), hint: $('pi-hint').value.trim() || (preset && preset.name) || '', file: await presetFile() });
        var c = res.candidates;
        if (!c.length) { box.innerHTML = '<div data-pi-cands-none style="color:#b45309;font-size:12.5px;font-weight:800;padding:8px 0">لم أجد مرشّحاً حقيقياً — اكتب الاسم والموديل بدقّة أو الصق رابط صفحة المنتج.</div>'; return; }
        box.innerHTML = '<b style="font-size:14px;display:block;margin-bottom:6px">اختر المنتج المطابق (' + c.length + ')</b>' + c.map(function (x, i) {
          var host = ''; try { host = new URL(x.source_url).hostname.replace(/^www\./, ''); } catch (_) {}
          return '<div data-pi-cand="' + i + '" style="border:1px solid #e2e8f0;border-radius:14px;padding:9px;margin-bottom:8px;display:flex;gap:9px;align-items:flex-start">' +
            (x.image_urls[0] ? '<img src="' + h(x.image_urls[0]) + '" alt="" loading="lazy" style="width:60px;height:60px;object-fit:cover;border-radius:10px;background:#f8fafc;flex:none" onerror="this.style.visibility=\'hidden\'">' : '') +
            '<div style="flex:1;min-width:0"><b style="font-size:13px;display:block;overflow-wrap:anywhere">' + h(x.title || host) + '</b>' +
            '<div style="font-size:11.5px;color:#526077;margin-top:2px"><span style="font-weight:800;color:' + (x.match === 'exact' ? '#15803d' : '#b45309') + '">' + (x.match === 'exact' ? '✓ مطابق' : '≈ مشابه') + '</span>' +
              (host ? ' · <a href="' + h(x.source_url) + '" target="_blank" rel="noopener" dir="ltr">' + h(host) + '</a>' : '') + (x.price_hint ? ' · ' + h(x.price_hint) : '') + (x.image_urls.length ? ' · ' + x.image_urls.length + ' صورة' : '') + '</div>' +
              (x.match_reason ? '<div style="font-size:11.5px;color:#64748b;margin-top:2px">' + h(x.match_reason) + '</div>' : '') +
              (x.specs_preview.length ? '<div style="font-size:11.5px;margin-top:3px;line-height:1.7">' + x.specs_preview.map(function (s) { return '<b>' + h(s.k) + ':</b> ' + h(s.v); }).join(' · ') + '</div>' : '') +
              '<button type="button" data-pi-cand-pick="' + i + '" style="margin-top:6px;background:#0f1219;color:#fff;border:0;border-radius:10px;padding:7px 12px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer">اختر هذا ⇐ اجمع وصفه ومواصفاته</button></div></div>';
        }).join('') + (res.notes ? '<div style="font-size:11.5px;color:#64748b">' + h(res.notes) + '</div>' : '');
        box.querySelectorAll('[data-pi-cand-pick]').forEach(function (b) {
          b.addEventListener('click', function () {
            picked = c[+b.getAttribute('data-pi-cand-pick')];
            $('pi-url').value = picked.source_url;
            box.innerHTML = '<div data-pi-picked style="font-size:12px;color:#15803d;font-weight:800">✓ اخترت: ' + h(picked.title || picked.source_url) + '</div>';
            $('pi-go').click();
          });
        });
      } catch (e) { box.innerHTML = '<div data-pi-cands-err style="color:#b91c1c;font-size:12.5px;font-weight:800">' + h(e.message || e) + '</div>'; }
    }
    /* الصور: المرشّح المختار + صور صفحة المنتج ⇒ تختار ما يُضاف (كلّها محدّدة افتراضياً) ثمّ «تطبيق» يمرّر المحدَّدة فقط */
    function imgGrid(list) {
      if (!list.length) return '';
      return '<div data-pi-imgs style="margin-top:10px"><b style="font-size:12.5px">الصور — حدّد ما يُضاف للمنتج:</b><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:6px;margin-top:6px">' +
        list.map(function (u, i) { return '<label style="position:relative;display:block;cursor:pointer"><img src="' + h(u) + '" alt="" loading="lazy" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;background:#f8fafc;display:block">' +
          '<input type="checkbox" data-pi-img="' + i + '" checked style="position:absolute;top:4px;right:4px;width:18px;height:18px;margin:0"></label>'; }).join('') + '</div></div>';
    }
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-x]')) _gmtM_SH_D04m_1.close(); });
    $('pi-img').addEventListener('change', function () { file = this.files && this.files[0]; this.parentNode.firstChild.textContent = file ? '📷 ' + file.name.slice(0, 22) : ((preset && preset.imageUrl) ? '📷 صورة أخرى (اختياري)' : '📷 صورة المنتج'); });
    $('pi-go').addEventListener('click', async function () {
      var b = this; $('pi-err').textContent = '';
      var hasPreset = !!(preset && (preset.imageUrl || preset.name));
      if (!$('pi-url').value.trim() && !file && !hasPreset && !$('pi-hint').value.trim()) { $('pi-err').textContent = 'الصق رابطاً أو اختر صورة'; return; }
      b.disabled = true; b.textContent = 'العقل يبحث… (قد يأخذ نصف دقيقة)';
      if (picked && $('pi-url').value.trim() !== picked.source_url) picked = null;   // غيّر الرابط يدوياً ⇒ لم يعد المرشّح المختار
      if (!picked) $('pi-cands').innerHTML = '';
      try {
        var useFile = file;
        if (!useFile && preset && preset.imageUrl) {
          useFile = await urlToBlob(preset.imageUrl);
          if (!useFile) $('pi-err').textContent = 'تعذّرت قراءة صورة المنتج — سأبحث باسمه وحده.';
        }
        var pr;
        try { pr = await importProduct({ url: $('pi-url').value.trim(), file: useFile, hint: $('pi-hint').value.trim() }); }
        catch (e0) { $('pi-res').innerHTML = ''; candBtn('لم يجد العقل المنتج من الصورة/الاسم — اعرض نتائج حقيقية من الويب واختر المطابق.'); throw e0; }
        if (picked) { pr.images = picked.image_urls.concat((pr.images || []).filter(function (u) { return picked.image_urls.indexOf(u) === -1; }));
          if (!pr.source_url) pr.source_url = picked.source_url; }
        imgSel = (pr.images || []).filter(function (u) { return /^https?:\/\//i.test(String(u || '')); }).slice(0, 24);
        last = pr;
        var specs = Array.isArray(pr.specs) ? pr.specs.filter(function (s) { return s && s.k; }) : [];
        var meta = pr._meta || {};
        var srcLine = meta.from_memory ? '' : meta.engine === 'google' ? '🔎 من بحث Google' : meta.engine === 'duckduckgo' ? '🔎 من نتائج DuckDuckGo' : meta.page_ok ? '📄 من صفحة الرابط' : '';
        $('pi-res').innerHTML =
          (meta.from_memory ? '<div data-pi-memory style="border:1.5px solid #f59e0b;background:#fffbeb;color:#92400e;border-radius:14px;padding:10px 12px;margin-bottom:10px;font-size:12.5px;line-height:1.8">' +
            '<b>⚠ ليست من صفحة المنتج</b> — البحث في الويب غير متاح الآن، فهذه مواصفاتٌ عامّة من معرفة الذكاء الاصطناعي (ثقة منخفضة). راجعها قبل التطبيق، أو الصق رابط المنتج على علي بابا لنتيجةٍ دقيقة.</div>' : '') +
          '<div style="border:1px solid #e2e8f0;border-radius:16px;padding:12px">' +
          '<div style="display:flex;gap:10px">' + ((pr.images && pr.images[0]) ? '<img src="' + h(pr.images[0]) + '" style="width:72px;height:72px;object-fit:contain;border-radius:12px;background:#f8fafc" onerror="this.remove()">' : '') +
          '<div style="flex:1"><b style="font-size:15px">' + h(pr.name_ar || pr.name_en || '—') + '</b><div style="font-size:12px;color:#526077" dir="ltr">' + h([pr.brand, pr.model].filter(Boolean).join(' · ')) + '</div>' +
          '<div style="font-size:11.5px;margin-top:4px">الثقة: <b>' + h(pr.confidence || '—') + '</b>' + (pr.price_hint ? ' · سعر المصدر: ' + h(pr.price_hint) : '') + (srcLine ? ' · <span data-pi-src>' + srcLine + '</span>' : '') + '</div></div></div>' +
          (specs.length ? '<table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:12.5px">' + specs.map(function (s) { return '<tr><td style="padding:5px 8px;border:1px solid #eef2f7;background:#f8fafc;font-weight:800;width:38%">' + h(s.k) + '</td><td style="padding:5px 8px;border:1px solid #eef2f7">' + h(s.v) + '</td></tr>'; }).join('') + '</table>' : '<div style="color:#94a3b8;font-size:12.5px;margin-top:8px">لم تُجمع مواصفات.</div>') +
          ((pr.compat && pr.compat.length) ? '<div style="margin-top:8px;font-size:12.5px"><b>متوافق مع:</b> ' + pr.compat.map(h).join(' · ') + '</div>' : '') +
          (((pr.aliases_ar || []).length || (pr.aliases_en || []).length) ? '<div data-pi-alias style="margin-top:8px;font-size:12.5px;line-height:1.8"><b>أسماء البحث الأخرى (تُضاف للمنتج):</b> ' +
            (pr.aliases_ar || []).concat(pr.aliases_en || []).map(h).join(' · ') + '</div>' : '') +
          (pr.description_ar ? '<div style="margin-top:8px;font-size:12.5px;line-height:1.8;background:#fafbfc;border-radius:10px;padding:8px 10px">' + h(pr.description_ar) + '</div>' : '') +
          (pr.notes ? '<div style="margin-top:6px;font-size:11.5px;color:#b45309">' + h(pr.notes) + '</div>' : '') +
          (pr.source_url ? '<div style="margin-top:6px;font-size:11px"><a href="' + h(pr.source_url) + '" target="_blank" rel="noopener" dir="ltr">' + h(pr.source_url).slice(0, 70) + '</a></div>' : '') +
          imgGrid(imgSel) + '</div>' +
          (onApply ? '<button data-apply style="width:100%;margin-top:10px;background:#D5001C;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:900;cursor:pointer">تطبيق على المنتج</button>' : '');
        var ap = w.querySelector('[data-apply]');
        if (meta.from_memory && !picked) candBtn('هذه ليست من صفحة المنتج — اعرض نتائج حقيقية من الويب واختر المطابق لوصفٍ ومواصفاتٍ وصورٍ دقيقة.');
        if (ap) ap.addEventListener('click', async function () { ap.disabled = true; ap.textContent = 'لحظة…';
          if (imgSel.length) { var keep = imgSel.filter(function (u, i) { var cb = w.querySelector('[data-pi-img="' + i + '"]'); return !cb || cb.checked; });
            var rest = (last.images || []).filter(function (u) { return imgSel.indexOf(u) === -1; });
            last.images = keep.concat(rest); }
          try { await onApply(last); _gmtM_SH_D04m_1.close(); } catch (e) { $('pi-err').textContent = 'تعذّر التطبيق: ' + (e.message || e); ap.disabled = false; ap.textContent = 'تطبيق على المنتج'; } });
      } catch (e) { $('pi-err').textContent = e.message || String(e); }
      b.disabled = false; b.textContent = 'ابحث واجمع المواصفات';
    });
    setTimeout(function () { $('pi-url').focus(); }, 50);
  }

  function endpoint() {
    try { if (global.GMTEndpoint && GMTEndpoint.get) { var u = GMTEndpoint.get('brain'); if (u) return u; } } catch (_) {}
    /* (17 ت1) رابطٌ محفوظ على الجهاز لا يُقبل إلا إن كان دالّة مشروعنا — لا يُحوَّل العقل لخادمٍ غريب */
    try { var v = localStorage.getItem(CFG_KEY) || ''; if (/^https:\/\/ysawzwtmodkqqbqoiojj\.(?:supabase\.co\/functions\/v1|functions\.supabase\.co)\/gmt-brain\/?$/i.test(v)) return v; } catch (_) {}
    /* (BRAIN-F23) صفحة بلا gmt-endpoint.js (نقطة البيع) كانت تقول «العقل مو مفعّل» ⇒ نفس الرابط الثابت من GMTEndpoint.pinned */
    var m = /^https:\/\/([a-z0-9]+)\.supabase\.co/i.exec((global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url) || '');
    return 'https://' + (m ? m[1].toLowerCase() : 'ysawzwtmodkqqbqoiojj') + '.supabase.co/functions/v1/gmt-brain';
  }

  /* ═══ (2026-10-05 ص) البند ١٤٠: «ذكاءٌ محلّي للأسئلة البسيطة بلا استهلاك كريدت».
     «كم باقي من…» و«سعر…» تُجاب من القاعدة مباشرةً — بلا وسيط، بلا رصيد، وحتى قبل تفعيل العقل.
     إن لم يُعرف المنتج بيقين (لا نتائج أو أكثر من ٦) يذهب السؤال للعقل كالعادة. ═══ */
  /* ═══ (2026-10-05 ق) «نعم درّب أشياء صغيرة — البحث بلا مفاتيح للأشياء البسيطة جداً أو البديهيّة».
     ١) أسئلة «كيف أعمل…» الشائعة ⇐ جوابٌ مكتوب من النظام نفسه (لا ذكاء ولا رصيد).
     ٢) «وين وصل أوردر فلان / رقم…» ⇐ من جدول الأوردرات.
     ٣) «كم بعنا اليوم» ⇐ من فواتير اليوم (الموظّف يرى فرعه فقط).
     ٤) «كم باقي من…» و«سعر…» ⇐ من المنتجات (موجود).  وما سوى ذلك يذهب للعقل. ═══ */
  /* (BRAIN-D06 · سجلّ #44 #45) الطابعة الصغيرة (Phomemo) غير طباعة A4 — المسار مفحوص: labels.html ⇐ gmt-labels.js (📶) ⇐ gmt-phomemo.js ⇐ gmt-print-ui.js (🧪) */
  var LABEL_PRINTER = '🏷️ <b>تجربة طابعة الملصقات الصغيرة</b> (بلوتوث — مو ورقة A4):<br>① افتح <a href="labels.html" style="font-weight:900">طابعة الملصقات</a> وحدّد منتج واحد عليه باركود ⇐ «🖨️ طباعة» (والمقاس «رفيع»).<br>② بالصفحة اللي بتفتح اضغط «📶 طابعة الملصقات».<br>③ لتجربة بلا منتج: «⚙️ إعدادات الطباعة» ⇐ «🧪 اختبارات» ⇐ «🖨️ اختبار طباعة» (وفيها «📶 اختبار اتّصال» و«🎯 اختبار معايرة»).<br>④ للملصق نفسه: العدد 1 ⇐ «🖨️ اطبع».<br>شغّل الطابعة وقرّبها قبل ما تبدا · ملصق الكفالة من <a href="guarantee.html">الكفالة</a>.';
  function labelPrinterQ(s) {
    var t = kbNorm(s), lbl = /ملصق|ليبل|لابل|لصاق|ستيكر|phomemo|فوميمو/.test(t), pr = /طابع|طباع|اطبع|بطبع|نطبع|برنتر/.test(t);
    return (lbl && pr && /جرب|تجرب|اختبر|اختبار|تست|معاير|صغير|a4|اتصال|بلوتوث|ما عم تطبع|كيف|شلون/.test(t)) || (/طابعه/.test(t) && /(^| )(ليبل|الليبل|لابل|phomemo)/.test(t)) || (/طابعه (ال)?(صغير|باركود|حراري)/.test(t) && /جرب|تجرب|اختبر|اختبار|تست/.test(t));
  }
  /* (سجلّ #3 «من وين اسوي فاتورة نقل») كانت تدلّ على أداة التسويات — الإنشاء من الجرد ⇐ النقل */
  function transferQ(s) {
    var t = kbNorm(s); if (/مالي|صندوق|ترحيل|كاش|مصاري|كم |قديش/.test(t)) return false;
    return /فاتور\S* (ال)?نقل/.test(t) && /(^| )(وين|منين|كيف|شلون|بدي|بدنا|اعمل|بعمل|اسوي|سوي|بسوي|ساوي|بساوي|انشئ|افتح|لاقي|بلاقي)( |$)/.test(t) || /(^| )(انقل|بنقل|ننقل|نقل|حول|بحول|احول)( |$)/.test(t) && /(^| )(لفرع|فرع|لحلب|لدرعا|حلب|درعا|الفروع|فرعين)( |$)/.test(t) && /(^| )(وين|منين|كيف|شلون|بدي|بدنا)( |$)/.test(t);
  }
  function transferHelp() {
    var ad = false; try { ad = !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) {}
    return '🚚 <b>فاتورة نقل بين فرعين</b>:<br>' + (ad ? '① افتح <a href="inventory.html?transfer=1" style="font-weight:900">الجرد ⇐ النقل بين الفروع</a> ⇐ «+ فاتورة نقل جديدة».<br>② من فرع · إلى فرع · ابحث عن القطع وحطّ الكمّية ⇐ «حفظ وإرسال»: بتنخصم من المصدر وبتصير «في الطريق» لحتّى يستلمها الفرع.<br>📋 المتابعة والتأكيد: <a href="admin_pos.html?tab=stocktransfers" style="font-weight:900">نقل المخزون بين الفروع</a>' : 'الإنشاء للإدارة بس (الجرد ⇐ النقل). إذا وصلك نقل، الاستلام من <a href="pos.html" style="font-weight:900">نقطة البيع</a>.') +
      '<br><span style="font-size:11px;color:#526077">⚡ من دليل النظام — بلا استهلاك رصيد</span>';
  }
  var FAQ = [
    /* (BRAIN-X04) شحناتي بأوروبا + الإشعارات */
    [/(بستلم|استلم|استلام).*(اوروبا|أوروبا|المانيا|ألمانيا)/, 'استلام من أوروبا (للإدارة): <a href="purchase.html?eu=1" style="font-weight:900">شحناتي بأوروبا</a> ⇠ افتح الطرد ⇠ «✅ استلمتها»، وبعدها «📷 امسح السيريال» لتسجّل رقم القطعة.'],
    [/(قطعة|شحنة|شحنات|طرد|طرود|تتبع|تتبّع|اشتريت|شراء).*(اوروبا|أوروبا|اوربا|أوربا)|(اوروبا|أوروبا|اوربا|أوربا).*(قطعة|شحنة|شحنات|طرد|طرود|تتبع|تتبّع)/, 'شحناتي بأوروبا (للإدارة): «المشتريات» ⇠ زرّ «📦 شحناتي بأوروبا» — أو افتحها مباشرةً: <a href="purchase.html?eu=1" style="font-weight:900">شحناتي بأوروبا</a>. لقطعة جديدة: «＋ قطعة جديدة» ⇠ الصق رسالة الشراء أو اكتب: اسم القطعة + كلفتها + رقم التتبّع. والبحث بالاسم أو رقم التتبّع أو البائع.'],
    [/(اشعار|إشعار|تنبيه)/, 'إعدادات الإشعارات لكلّ جهاز: <a href="مركز_الإشعارات.html" style="font-weight:900">مركز الإشعارات</a> ⇠ زرّ «⚙️ الإعدادات» — فيها كلّ مجموعة لحالها (الأوردرات · النقل · المخزون · المبيعات · المالية…) وبتطفّي أيّ وحدة ما بدّك ياها. وقواعد «مين بيوصله شو» للإدارة بـ<a href="إدارة_الإشعارات.html" style="font-weight:900">إدارة الإشعارات</a>.'],
    [/مرتجع|ارجاع|إرجاع|رجّع|رجع الزبون/, 'المرتجع: نقطة البيع ⇠ «الفواتير» ⇠ افتح الفاتورة ⇠ «↩︎ مرتجع» — كلّياً أو جزئياً، فيعود المخزون وتنعكس العمولة. وإن كانت مربوطة بأوردر: من الأوردرات اضغط 🔗 على الأوردر ⇠ «مرتجع» أو «مرتجع + فكّ».'],
    [/دفعة|دفعات|مدفوعات|تسديد|سدّد|سدد/, 'تسجيل دفعة على دين: الإدارة ⇠ «الديون» ⇠ افتح الدين ⇠ «💵 دفعة» (جزئية أو كاملة) ⇠ المبلغ — وتنحسب بكشف حساب الشخص. وللدفعة عند البيع: نقطة البيع ⇠ طريقة الدفع.'],
    [/مصروف|مصاريف/, 'تسجيل مصروف: نقطة البيع ⇠ «تسجيل مصروف» (بجانب تقفيل اليوم) ⇠ البند والمبلغ والعملة والنوع ⇠ «إرسال للموافقة». لا يُخصم من الصندوق حتى توافق الإدارة من «أدمن نقاط البيع ⇠ المصاريف».'],
    [/كفال/, 'الكفالة: بعد البيع اضغط «🛡 كفالة»، أو من «الفواتير» ⇠ أيّ فاتورة ⇠ «🛡 كفالة» — تُفتح معبّأة ببيانات الفاتورة، وإن كانت عدّة قطع تختار القطعة.'],
    /* (BRAIN-D06) مطابق لـGMTCash.expected بـgmt-core.js (مراجَع ٢٢ ك١) — جواب الذكاء كان ناقص: نسي المدفوع برّا الدرج والعمولات والمرتجعات */
    [/(رقم|حساب|يتحسب|بيتحسب|بينحسب|محسوب|احسب|بحسب|بيزيد|بينق).*(الصندوق|صندوق|الكاش)|(الصندوق|صندوق).*(بيتحسب|يتحسب|بينحسب|محسوب|بيطلع|بيزيد|بينق)/, '🏦 <b>رقم الصندوق = الكاش اللي دخل الدرج فعلاً − اللي طلع منه</b> (نفس الرقم بنقطة البيع والإدارة).<br>➕ <b>بيزيده:</b> المدفوع كاش من الفواتير (المقبوض مو الإجمالي — الدين ما بيدخل لحتّى يندفع) · التحصيلات.<br>➖ <b>بينقّصه:</b> المرتجع اللي انردّ كاش · المُرحّل للإدارة · مصاريف الصندوق · العمولات المقبوضة من الدرج · المسحوبات الشخصية · الكسر · حركات «من جيب الموظّف».<br>↔️ عكس أيّ حركة بيرجّع أثرها.<br>🚫 <b>ما بينحسب:</b> اللي اندفع برّا الدرج (شام كاش/حوالة للشركة) · فواتير التدريب · الحركات الملغاة.<br>إذا طلع الحساب بالسالب بينعرض 0 — يعني الإدارة مدينة للنقطة.'],
    [/ملصق|باركود.*طباع|طباعة.*باركود/, 'الملصقات: «طابعة الملصقات» من الرئيسيّة — باركود وأسعار وملصق الكفالة.'],
    [/كلمة (ال)?سر|باسورد|غيّر (اسمي|كلمة)|حسابي/, 'من الرئيسيّة ⇠ بطاقتك ⇠ «إعدادات الحساب»: الاسم واسم المركز والصورة، وكلمة السرّ (تكتب الحاليّة أوّلاً).'],
    [/(اكثر|أكثر) من قطعة|كمية|كميّة|زيد قطعة/, 'في نقطة البيع كل ضغطة على «+» في بطاقة المنتج قطعةٌ إضافيّة، و«−» تُنقص — والسلّة بجانب المنتجات (أو تحتها على الهاتف).'],
    [/تراجع|رجّع التعديل|غلطت بالجرد/, 'في الجرد: زرّ «تراجع» أو Ctrl+Z — حتى ١٠ خطوات، والعمليّة الجماعيّة خطوةٌ واحدة، وفيه سجلّ آخر ٦٠ حركة.'],
    [/كشف حساب/, 'كشف الحساب: أدمن نقاط البيع ⇠ المحاسبة ⇠ «كشف حساب شهري» — لفرعٍ أو بائعٍ أو زبون، بكل قطعة وعمولتها.'],
    [/فكّ|فك الربط|فك الارتباط/, 'فكّ الأوردر عن فاتورته: من الأوردرات اضغط 🔗 ⇠ «مرتجع + فكّ ⇐ تعديل» أو «⇐ فاتورة جديدة». الفكّ يتمّ بعد مرتجعٍ كامل فقط.'],
    /* (BRAIN-D03) إذا لم يتعرّف العقل على المنتج: استخدم مسار المرشّحين الموجود، ولا تعتمد نتيجةً مشابهةً كأنها مطابقة. */
    [/العقل.*(ما عرف|ما تعرّف|ما تعرف|ما لقى|ما لاقى)|منتج.*(ما عرف|ما تعرّف|ما تعرف|ما لقى|ما لاقى)/i,
      'إذا لم يتعرّف العقل على المنتج: من نافذة «مواصفات منتج من علي بابا» اضغط «اعرض نتائج من الويب أختار منها». طابق الماركة والموديل والشكل والمقاس، ولا تعتبر «مشابه» مطابقاً. اضغط «اختر هذا ⇐ اجمع وصفه ومواصفاته»، ثم راجع الاسم والموديل والمواصفات والصور والمصدر قبل «تطبيق على المنتج». إذا لم تجد مرشّحاً صحيحاً، أدخل اسم الموديل بدقّة أو الصق رابط صفحة المنتج أو أضف صورة واضحة، ولا تطبّق نتيجةً غير مؤكدة.'],
  ];
  function todayIso() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); }
  /* نيّة «سؤال مخزون» — دالّة نقيّة (تُختبَر ببنك الأسئلة t:'intent') */
  function normQ(question) { return String(question || '').replace(/(^|\s)(ال)?(?:ترايبوت|تريبود|ترايبوط|ترابيود)(?=\s|$|[؟?،,])/g, '$1$2ترايبود').replace(/^\s*(طيب|طيّب|طب|يعني|هلق|هلأ|اوكي|أوكي|ok|okay|يا)\s*[.،,:!؟?\-]*\s*(?=\S)/i, ''); }
  function stockIntent(qn) { qn = normQ(qn); return /^\s*(كم|قدي?ش)\s+(قطعة|قطعه|حبة|حبه|وحدة|وحده|عدد)\s.+(عنا|عندنا|عندي|عندك|موجود|متوفر)/.test(qn) || /(كم|قدي?ش|شو)\s*(باقي|بقي|في|موجود|عندي|عنا|عندنا|عندك|عندكن|عندكم|متوفر|متوفّر|ضايل|ضل|ضلّ)/.test(qn) || /^\s*مخزون\s+\S/.test(qn) || /(في عنا|في عندنا|عنا منه|عندنا منه)/.test(qn) || /^\s*(كم|قدي?ش)\s.+\s(عنا|عندنا|عندي|عندك|عندكم|باقي|موجود|متوفر|متوفّر)\s*[؟?]?\s*$/.test(qn); }
  /* (BRAIN-D01 · «توافقيات» · A: «ابدا») أسئلة التوافق: «شو بيركب على 250d؟» · «شو الهود المناسب لعدسة 85» · «هل بطارية LP-E17 بتركب على R100؟»
     ⇐ من عمود products.compat (٦٧٦ من ٦٩٢ منتج عندهم توافق) بلا ذكاء ولا رصيد */
  var COMPAT_RE = /(بيركب|بيركّب|يركب|يركّب|بتركب|تركب|بتركّب|بيناسب|يناسب|بتناسب|مناسب|متوافق|متوافقة|توافق|بيشتغل مع|بتشتغل مع|بيطلع على|بيصلح|يصلح|بيلبس|بتلبس|يلبس)/;
  var COMPAT_TYPES = [[/هود|hood/i, ['هود', 'hood'], 'هود'], [/كفر|غلاف|case/i, ['كفر', 'case'], 'كفر'], [/بطاري|battery/i, ['بطار', 'battery'], 'بطارية'], [/شاحن|charger/i, ['شاحن', 'charger'], 'شاحن'],
    [/غطاء|غطا\b|cap/i, ['غطا', 'cap'], 'غطاء'], [/حقيب|شن[طت]|جنط|bag/i, ['حقيب', 'bag', 'شنت', 'شنط'], 'حقيبة'], [/فلتر|filter/i, ['فلتر', 'filter'], 'فلتر'], [/لزق|حماية شاشة|protector/i, ['لزق', 'protector'], 'لزقة شاشة']];
  var COMPAT_STOP = /^(شو|ايش|إيش|هل|على|مع|لـ?|ل|الـ?|بيركب|بيركّب|يركب|يركّب|بتركب|تركب|بيناسب|يناسب|بتناسب|مناسب|مناسبة|متوافق|متوافقة|توافق|بيشتغل|بتشتغل|بيطلع|بيصلح|يصلح|بيلبس|بتلبس|يلبس|كاميرا|عدسة|كمرا|جهاز|الهود|هود|الكفر|كفر|البطارية|بطارية|الشاحن|شاحن|الغطاء|غطاء|الحقيبة|حقيبة|فلتر|الفلتر|في|عندك|عندكم|عنا|عندنا|بدي|بدّي|اعطيني|أعطيني|ممكن|لو|سمحت)$/;
  /* ═══ (BRAIN-F26) كلام عادي + كيف بعمل كذا بنقطة البيع + سعر الصرف + أجور الشحن — «مرحبا» كانت تطلّع منتج و«كيف بعمل خصم» كانت تدلّ على الكفالة ═══ */
  var POS_HOW = [
    [/(اوردر|طلبيه|طلب) جديد|(بعمل|اعمل|بسجل|سجل|بفتح) (اوردر|طلبيه)/, '📦 <b>أوردر جديد</b>: صفحة <a href="orders.html" style="font-weight:900">الأوردرات</a> ⇐ «إضافة طلب جديد» ⇐ اسم الزبون ورقمه والعنوان ⇐ القطع والسعر ⇐ احفظ.'],
    [/(بشحن|اشحن|شحن|ببعت|ابعت) (ال)?(اوردر|طلبيه|طلب)/, '🚚 <b>شحن أوردر</b>: صفحة <a href="orders.html" style="font-weight:900">الأوردرات</a> ⇐ افتح الأوردر ⇐ «📦 إرسال للشحن» ⇐ اختار شركة الشحن وصوّر الإشعار ⇐ «اعتماد الشحن».'],
    [/(بطبع|اطبع|طباعه) (ال)?فاتور/, '🖨️ <b>طباعة فاتورة</b>: بعد البيع بتطلع معاينة الفاتورة ⇐ «طباعة». ولفاتورة قديمة: «الفواتير» ⇐ افتحها ⇐ اطبعها أو احفظها صورة للواتساب.'],
    [/خصم|حسم|تنزيل السعر|انزل السعر|نزل السعر/, '🏷️ <b>خصم للزبون</b>:<br>① غيّر سعر القطعة من السلّة (النظام بينبّهك إذا نزل كتير).<br>② أو كوبون: بشاشة الدفع اكتب رقمه بخانة الكوبون ⇐ «تطبيق».<br>الخصم اليدوي على كلّ الفاتورة لحلب بس.'],
    [/كوبون/, '🎟️ <b>الكوبون</b>: بشاشة الدفع اكتب رقمه بخانة الكوبون ⇐ «تطبيق». وإذا الزبون عنده كوبون صالح بيطلع تحت الخانة لحاله ⇐ اكبس عليه.'],
    [/(سكر|قفل|تقفيل|اقفل|بقفل|بسكر).*(صندوق|يوم|كاش|درج)|تقفيل/, '🔒 <b>تقفيل اليوم</b>: ☰ ⇐ «فرعي» ⇐ «تقفيل اليوم» ⇐ عدّ الكاش اللي بالدرج واكتبه ⇐ بيقلّك إذا في زيادة أو نقص، وبيحفظ وبيطبع.'],
    [/بالدين|بيع دين|اجل|عالحساب|على الحساب|تقسيط/, '🧾 <b>بيع والدفع بعدين</b>: بشاشة بيانات العميل ⇐ نوع البيع «آجل (شحن)» ⇐ إذا دفع شي هلّق اكتبه بـ«دفعة نقدية مقدمة»، والباقي بيضلّ على الزبون.'],
    [/(بدل|يبدل|تبديل|استبدال|استبدل|يغير القطعه)/, '🔁 <b>تبديل قطعة</b>: «الفواتير» ⇐ افتح فاتورة الزبون ⇐ «↩︎ مرتجع» ⇐ حدّد القطعة ⇐ «🔁 استبدال». قيمتها بتصير رصيد للفاتورة الجديدة، وبتقبض أو بترجّع الفرق بس.'],
    [/(برجع|رجع|ارجع|الغي|بلغي|احذف|بحذف).*فاتور|فاتور.*غلط/, '↩︎ <b>فاتورة غلط</b>: «الفواتير» ⇐ افتحها ⇐ «↩︎ مرتجع» كلّي ⇐ بترجع القطع للمخزون والعمولة بتنعكس ⇐ وبعدين اعمل الفاتورة الصح.'],
    [/(فواتير|فاتوره).*(قديم|سابق|مبارح)|(بلاقي|لاقي|شوف|بشوف|وين) (ال)?(فواتير|فاتوره)/, '📄 <b>الفواتير القديمة</b>: من نقطة البيع زرّ «الفواتير» ⇐ دوّر باسم الزبون أو رقم الفاتورة ⇐ منها بتطبع أو بترجّع أو بتعمل كفالة.'],
    [/عمولتي/, '💜 <b>ربحك (عمولتك)</b>: ☰ ⇐ «صفحتي» بتشوف مجموعه · و☰ ⇐ «📜 كشفي» بتشوفه فاتورة فاتورة. وفيك تسألني: «كم ربحي».'],
    [/(زبون|عميل) جديد|(ضيف|بضيف|سجل|بسجل) (ال)?(زبون|عميل)/, '👤 <b>زبون جديد</b>: وقت البيع اكتب اسمه ورقمه بـ«بيانات العميل» ⇐ بينحفظ مع الفاتورة. وكلّ زبائن فرعك من ☰.'],
    [/(مسح|بمسح|امسح|اقرا|بقرا|سكان|اسكان).*(باركود|كاميرا)|باركود.*كاميرا/, '📷 <b>مسح بالكاميرا</b>: بنقطة البيع زرّ الباركود جنب خانة البحث ⇐ وجّه الكاميرا على الباركود ⇐ القطعة بتنزل بالسلّة.'],
    [/عرض سعر/, '📝 <b>عرض سعر</b>: ☰ ⇐ «عرض سعر» ⇐ ضيف القطع ⇐ اطبعه أو ابعته. ولمّا يوافق الزبون بتحوّله لفاتورة من «من عرض سعر».'],
    [/(بعت|ابعت|سلم|بسلم|حول|بحول).*(مصاري|فلوس|للاداره)/, '💸 <b>مصاري للإدارة</b>: ☰ ⇐ «فرعي» ⇐ سجّل إنّك بعتّ مصاري مع صورة التحويل ⇐ بتضلّ «بالطريق» لحتى تأكّد الإدارة.'],
    [/(مو|ما|مش) (عنا|عندنا|موجود)|طلب شي/, '🛒 <b>زبون طلب شي مو عنّا</b>: ☰ ⇐ «زبون طلب شي ما عنّا» ⇐ سجّله لتشوفه الإدارة وتشتريه.']];
  /* (HOME-F09 · المالك seq 2755 «مركز المعرفة بيتعرّف على كلّ هالميزات؟») ميزات كانون الأوّل + أيّ ميزة إلها «خدني» ببطاقة «شو الجديد» بيعرفها لحاله (newsHow) */
  function toFeat(p, i, t) { return '<br><a href="' + p + '?wn=1297' + (i ? '&wg=' + i : '') + '" style="font-weight:900">' + t + ' ←</a>'; }
  var NEW_HOW = [
    [/بصم|(فتح|افتح|يفتح|قفل|تفعيل|فعل) .*(وجه|وش)( |$)|رمز (ال)?(فتح|قفل|تطبيق)|قفل (ال)?(تطبيق|شاشه)|(face|touch) ?id/, function () { return '🔒 <b>البصمة والوجه والرمز</b>: الرئيسية ⇐ «إعدادات الحساب» ⇐ «البصمة · الوجه · رمز الفتح» ⇐ حطّ رمز من ٤ أرقام ⇐ وبعده زرّ البصمة أو الوجه إذا جهازك بيدعمهم ⇐ وبتختار إيمت بيقفل: كلّ ما طلعت · مرّة بالنهار · بس لمّا تسكّره · إذا انترك بالخلفية.<br>مطلوب من كلّ الحسابات على كلّ جهاز، والحساب الجديد بعد الموافقة. بيقفل الشاشة بس، وما إله علاقة بكلمة سرّ الحساب. نسيته؟ الإدارة بتعطيك ياه.' + toFeat('home.html', 0, 'خدني لهونيك'); }],
    [/رسائل (ال)?(اداره|نقاط)|(رساله|راسل|براسل|اكتب|بكتب|احكي|بحكي) .*(للاداره|مع الاداره|للنقطه|مع النقطه)|مراسله (ال)?اداره/, function (ad) { return '💬 <b>رسائل بين النقطة والإدارة</b>: الموظّف بنقطة البيع ⇐ ☰ ⇐ «رسائل الإدارة» ⇐ بيكتب، أو بيبعت صورة أو صوت. وفيه يبدأ من تفاصيل أيّ فاتورة ⇐ الرسالة بتنفتح ومعها رقم الفاتورة.<br>الإدارة بتشوفها وبتجاوب من «أدمن نقاط البيع» ⇐ «رسائل النقاط». بلا نت؟ بتنبعت لحالها لمّا يرجع.' + (ad ? toFeat('admin_pos.html', 2, 'افتح رسائل النقاط') : toFeat('pos.html', 1, 'وريني وين')); }],
    [/(ارفع|رفع|برفع|زيد|بزيد) .*سعر .*(فاتوره|قطعه)|فاتوره محفوظه .*سعر/, function () { return '⬆️ <b>رفع سعر قطعة بفاتورة محفوظة</b>: نقطة البيع ⇐ «الفواتير» ⇐ افتح الفاتورة ⇐ «ارفع سعر قطعة» ⇐ اكتب السعر الجديد. للأعلى بس. الفرق كاش بينزل بالصندوق، ودين بينزل بالديون.' + toFeat('pos.html', 3, 'وريني وين'); }],
    [/جرد (ال)?(اعم[يى]|بالقارئ|بالمسح|بالكاميرا)|(بجرد|اجرد|جرد) .*(بالقارئ|بالكاميرا|بالمسح)/, function () { return '📋 <b>الجرد الأعمى</b>: نقطة البيع ⇐ ☰ ⇐ «جرد أعمى (دقّ وابعت)» ⇐ امسح كلّ القطع اللي قدّامك وحدة وحدة ⇐ «اختم» ⇐ بيبيّن شو ناقص وشو زايد وبيروح للإدارة. ولا كمّية بتتغيّر لحالها.<br><a href="pos.html?go=blind" style="font-weight:900">افتح الجرد ←</a>'; }],
    [/(سيريال|رقم تسلسلي|ارقام تسلسليه).*(ناقص|بلا|ناقصه)|(ناقص|بلا|ناقصها) .*(سيريال|رقم)|(اجهزه|كاميرات) .*(بلا|ناقصها) رقم/, function () { return '🔢 <b>أجهزة بلا رقم تسلسلي</b>: نقطة البيع ⇐ ☰ ⇐ «أجهزة ناقصها رقم» ⇐ امسح رقم كلّ جهاز.<br><a href="pos.html?go=noserial" style="font-weight:900">افتح القائمة ←</a>'; }],
    [/ايباد (ال)?قديم|ايبادات قديمه|(ايباد|ipad) ?[234]( |$)/, function () { return '📱 <b>الآيباد القديم (٢ و٣ و٤)</b>: بيفتح نقطة بيع كاملة: بيع وفواتير ومخزون وصندوق، مو بس عرض أسعار. اللي ما بيشتغل عليه: الكاميرا المباشرة والميكروفون والإشعارات والعقل.<br>افتح عليه نفس رابط النظام ⇐ بيحوّلك لحاله.'; }],
    [/^(وين|كيف|شلون|منين) (بطبع|اطبع|طباعه) (ال)?(باركود|باركودات|ملصق|ملصقات)$/, function () { return '🏷️ <b>طباعة الباركود والملصقات</b>: <a href="labels.html" style="font-weight:900">طابعة الملصقات</a> ⇐ اختار المنتجات ⇐ العدد ⇐ اطبع. وبنقطة البيع: ☰ ⇐ «طباعة باركود».'; }],
    [/نسخه (ال)?خفيف|(جهاز|لابتوب|كمبيوتر|موبايل|تلفون) .*(قديم|بطيء|بطي)/, function () { return '🪶 <b>النسخة الخفيفة</b>: لجهاز قديم أو بطيء. من شاشة الدخول، أو الرئيسية ⇐ «إعدادات الحساب» ⇐ «النسخة الخفيفة». الجهاز بيتذكّر اختيارك، والرجوع من ☰ ⇐ «النسخة الكاملة».<br><a href="old/pos.html" style="font-weight:900">افتحها ←</a>'; }],
    [/منتجات ناقصه|(منتج|منتجات) .*(ناقصها|بلا) (سعر|صوره|فاتوره|مواصفات)/, function (ad) { return ad ? '🧾 <b>منتجات ناقصة</b>: كلّ منتج بلا سعر أو صورة أو فاتورة، مع زرّ «اعتمد الكلفة» إذا كلفته معروفة من فاتورته.<br><a href="مراجعة_الأسعار_والمشتريات.html?tab=ms" style="font-weight:900">افتح القائمة ←</a>' : null; }]
  ];
  function newsHow(n) {
    var W = global.GMTWhatsNew, ad = isAdm(), best = null, stop = /^(كيف|شلون|وين|منين|من|شو|هي|هو|بدي|فيني|فيي|هاد|هاي|على|عن|مع|في|او|و|ما|يعني|بتشتغل|بيشتغل|الجديد|ميزه|هل)$/;
    var root = function (w) { return w.replace(/^(وال|بال|لل|ال)/, '').replace(/(ات|ها|ه)$/, ''); }, T = n.split(' ').filter(function (w) { return w.length > 2 && !stop.test(w); }).map(root); if (!W || !W.news || T.length < 2) return null;
    W.news.forEach(function (x) { (x.go || []).forEach(function (g, i) { if (g.o === undefined || g.a && !ad) return; var L = kbNorm(g.l + ' ' + (g.h || '')).split(' ').map(root), k = T.filter(function (t) { return L.indexOf(t) >= 0; }).length / T.length; if (k >= 0.7 && (!best || k > best.k)) best = { k: k, x: x, g: g, i: i }; }); });
    return best && '<b>' + esc(best.g.l) + '</b>' + (best.g.h ? ': ' + esc(best.g.h) : '') + '<br><a href="' + esc(best.g.p) + '?wn=' + best.x.v + (best.i ? '&wg=' + best.i : '') + '" style="font-weight:900">خدني ←</a>';
  }
  function smallAnswer(qn) {
    var n = kbNorm(qn).replace(/[ًٌٍَُِّْـ]/g, ''), foot = '<br><span style="font-size:11px;color:#526077">⚡ من دليل النظام — بلا استهلاك رصيد</span>';
    if (n.split(' ').length <= 14 && !/^(كم|قديش)( |$)/.test(n)) for (var nh = 0; nh < NEW_HOW.length; nh++) if (NEW_HOW[nh][0].test(n)) { var na = NEW_HOW[nh][1](isAdm()); if (na) return na + foot; }
    if (/^(يا )?(مرحبا|مراحب|هلا|هلو|اهلا|اهلين|السلام عليكم|سلام|صباح الخير|مساء الخير|هاي|hi|hello)( .{0,18})?$/.test(n) && !/\d/.test(n) && n.split(' ').length <= 4) return 'أهلاً وسهلاً. شو بتحبّ تعرف؟ اسألني عن منتج أو سعر أو أوردر.';
    if (/^(شكرا|مشكور|يسلمو|يسلموا|تسلم|يعطيك العافيه|الله يعطيك العافيه|تمام شكرا|شكرا كتير|ممتاز|برافو)( .{0,14})?$/.test(n) && n.split(' ').length <= 4) return 'على راسي. إذا بدّك شي تاني أنا هون.';
    if (/^(عم |هلا |انا عم )?(اسالك|بسالك|احكيك|بحكيك|اسمعني|جاوبني)( الك| انت| اليك)?$/.test(n)) return 'تفضّل، شو سؤالك؟ اكتب اسم المنتج أو اسم الزبون وبجاوبك.';
    if (/^(انت )?(مين انت|شو اسمك|مين حضرتك)|شو (بتعرف|فيك|بتقدر) (تعمل|تساوي|تجاوب)|^شو بتعرف$|بشو (بتساعد|فيك تساعد)/.test(n)) return '🧠 أنا عقل نظام GMT. فيك تسألني مثلاً:<br>• «كم 250d عنا» · «شو أرخص مايك» · «بكم اوزمو بوكيت 3»<br>• «شو بيركب على 700d» · «زبون بدو إضاءة بحدود 50 دولار»<br>• «وين وصل أوردر» واسم الزبون · «شو الأوردرات المعلقة» · «شو وصل اليوم»<br>• «كيف بعمل مرتجع» · «كيف بسكّر الصندوق»<br>' + (isAdm() ? '• «قديش ربحنا هالشهر» · «شو أكتر شي انباع» · «أعلى سعر دفعناه بفلاش 430»' : '• «كم معي بالصندوق» · «كم عمولتي» · «كم بعت اليوم»') + foot;
    if (/(صندوق|درج|كاش).*(ناقص|عجز|مو مظبوط|مو راكب)|(ناقص|عجز).*(صندوق|درج|كاش)/.test(n) && !/حلب|درعا|فاخوري/.test(n)) return '💵 <b>الصندوق ناقص؟</b> راجع هدول قبل التقفيل:<br>① مصروف دفعته وما سجّلته · ② مصاري بعتّها للإدارة وما سجّلتها · ③ مرتجع أو خصم · ④ فاتورة «آجل» انكتبت كاش أو بالعكس.<br>بعدها «فرعي» ⇐ «تقفيل اليوم» واكتب العدد الحقيقي متل ما هو، والنظام بيسجّل الفرق وبتشوفه الإدارة.' + foot;
    if (/(نسيت|ضيعت|ضاعت|بدي غير|كيف بغير|كيف غير) (ال)?(كلمه|باسورد|كلمت)/.test(n) && /سر|باسورد|مرور/.test(n)) return '🔑 كلمة السرّ بتغيّرها الإدارة' + (isAdm() ? ': <a href="admin_pos.html?tab=users" style="font-weight:900">الموظفون</a> ⇐ افتح حساب الموظف.' : ' — خبّرهم ليعطوك وحدة جديدة.') + foot;
    if (/(^| )(ال)?(ديون|ديونا|دين)( |$)|(شو|قديش|كم) (علينا|عليي|الي|لنا|النا) (للموردين|من الزباين|مصاري)/.test(n) && !/كيف|بيع|ببيع|سجل|بسجل/.test(n) && n.split(' ').length <= 7) return isAdm() ? '📒 <a href="admin_pos.html?tab=debts" style="font-weight:900">الديون</a>: مين عليه إلنا · و<a href="admin_pos.html?tab=accounting&books=1" style="font-weight:900">السجلّ المالي الكامل</a>: ما لنا وما علينا للمورّدين.' + foot : '🔒 الديون للإدارة.' + foot;
    if (isAdm() && /^(كيف|شلون|وين) (بضيف|ضيف|اضيف|بعمل|اعمل|بسجل|سجل) (ال)?منتج/.test(n)) return '➕ <b>منتج جديد</b>: <a href="inventory.html" style="font-weight:900">الجرد</a> ⇐ «منتج جديد» ⇐ الاسم والقسم والسعر والصورة ⇐ احفظ. الكمّية بتنزل صفر وبتزيد لمّا تستلم فاتورة شراء.' + foot;
    if (/^(كيف|شلون|وين) (فيني )?(بغير|غير|اغير|بعدل|عدل|اعدل|بحط|حط) (ال)?سعر (ال)?(صرف|دولار|دولر)/.test(n)) return isAdm() ? '💱 <b>تغيير سعر الصرف</b>: <a href="home.html" style="font-weight:900">الرئيسية</a> ⇐ اكبس على بطاقة «سعر الصرف المعتمد» ⇐ اكتب السعر الجديد ⇐ احفظ. بيمشي على كلّ النظام والمتجر.' + foot : '💱 سعر الصرف بتغيّره الإدارة.' + foot;
    if (/(طابعه|طباعه).*(ما عم|ما|مو|بطلت) ?(ب|ت|بت)?(طبع|تطبع|بتطبع|شغاله|تشتغل|بتشتغل|موصوله|بتوصل)|(ما عم|ما) (بتطبع|تطبع|يطبع) (ال)?(طابعه|ملصق|باركود|فاتوره)/.test(n)) return '🖨️ <b>الطابعة ما عم تطبع؟</b> امشي بالترتيب:<br>① الطابعة شغّالة وفيها ورق، وغطاها مسكّر.<br>② <a href="إعدادات_الأجهزة.html" style="font-weight:900">إعدادات الأجهزة</a> ⇐ «ابحث عن الطابعة» ⇐ اختارها من القائمة.<br>③ ما طلعت بالقائمة؟ طفّيها وشغّلها، وتأكّد إنّها مو موصولة على موبايل تاني.<br>④ اطبع ورقة تجربة من نفس الصفحة. على الآيفون الطباعة بالبلوتوث ما بتشتغل — استعمل أندرويد أو كمبيوتر.' + foot;
    if (/(تجهيز|بجهز|جهز|اجهز|فحص|بفحص) .*(اوردر|طلبيه).*(مسح|بالقارئ|باركود)|(مسح|امسح|بمسح) .*قطع (ال)?اوردر/.test(n)) return '📦 <b>تجهيز أوردر بالمسح</b>: <a href="orders.html" style="font-weight:900">الأوردرات</a> ⇐ «تجهيز بالمسح» فوق «طلبات قيد التجهيز» ⇐ اختار الأوردر وامسح قطعه وحدة وحدة. بيعلّم الصح، وبينبّهك إذا في غلط أو زايد أو ناقص. ما بيغيّر حالة الأوردر ولا المخزون.' + foot;
    if (/(رجع|برجع|استرجع|بسترجع|ارجع|استرجاع|رجعلي).*(انحذف|محذوف|محذوفات|حذفت|انمسح)|(انحذف|حذفت|انمسح).*(كيف|رجع|برجع|استرجع)|سله (ال)?محذوفات/.test(n) && !/فاتوره/.test(n)) return isAdm() ? '♻️ <b>استرجاع شي انحذف</b>: <a href="سلة_المحذوفات.html" style="font-weight:900">سلّة المحذوفات</a> ⇐ دوّر على الاسم أو الرقم ⇐ «استرجاع».' + foot : '♻️ استرجاع المحذوف من عند الإدارة — خبّرهم شو انحذف وإيمتى.' + foot;
    if (/(موظف|مستخدم|بياع) جديد|(ضيف|بضيف|اضيف|بعمل|اعمل) (ال)?(موظف|مستخدم|حساب لموظف)/.test(n)) return isAdm() ? '👤 <b>موظف جديد</b>: <a href="admin_pos.html?tab=users" style="font-weight:900">الموظفون</a> ⇐ «+ موظف جديد» ⇐ الاسم وكلمة السرّ والفرع ⇐ احفظ.' + foot : '👤 حسابات الموظفين بتعملها الإدارة.' + foot;
    if (/نسخه احتياطيه|نسخ احتياطي|باك ?اب|backup/.test(n) && !/كم|قديش/.test(n)) return isAdm() ? '💾 <b>نسخة احتياطية</b>: <a href="backup.html" style="font-weight:900">النسخ الاحتياطي</a> ⇐ نزّل نسخة من كلّ البيانات واحفظها برّا الموبايل.' + foot : '💾 النسخ الاحتياطي عند الإدارة.' + foot;
    if (isAdm() && /(عرض|عروض|تنزيلات|خصم).*(متجر)|(خصم|تنزيل|عرض) .*(كل المنتجات|المنتجات كلها)/.test(n) && /^(كيف|شلون|وين|بدي)/.test(n)) return '🏷️ <b>عرض بالمتجر</b>: <a href="admin_store.html" style="font-weight:900">أدمن المتجر</a> ⇐ تبويب «إدارة العروض» ⇐ ضيف العرض ومنتجاته وتاريخه ⇐ احفظ. وكلّ العروض والكوبونات الشغّالة بـ<a href="العروض_والتسعير.html" style="font-weight:900">العروض والتسعير</a>.' + foot;
    if (isAdm() && /^(كيف|شلون|وين) (بغير|غير|اغير|بعدل|عدل|اعدل) (ال)?(سعر|اسعار)/.test(n)) return '💲 <b>تغيير سعر</b>: <a href="inventory.html" style="font-weight:900">الجرد</a> ⇐ افتح المنتج ⇐ «تعديل المنتج» ⇐ غيّر السعر ⇐ احفظ. والمتجر بيتحدّث لحاله.' + foot;
    if (/سعر (ال)?(صرف|دولار|دولر)|(بكم|كم|قديش) (ال)?(دولار|دولر)( اليوم| هلق)?$|(دولار|دولر) (بكم|اليوم|كم)/.test(n)) {
      var r = 0; try { r = Number(((global.GMTFx && GMTFx.state && GMTFx.state()) || {}).rate) || 0; } catch (_) {}
      return r ? '💱 سعر الصرف المعتمد بالنظام: <b>1$ = ' + r + ' ل.س</b>' + foot : null;
    }
    if (/(اجره|اجور|سعر|بكم|كلفه|قديش|كم) (ال)?(شحن|توصيل)( |$)/.test(n) && !/[a-z0-9]/.test(n) && n.split(' ').length <= 7 && !/شحنه|شحنات|بالشحن|واصل|جمارك/.test(n)) return '🚚 ما عندي لائحة أجور شحن: بتختلف حسب الشركة والمدينة وحجم الطرد. اسأل شركة الشحن قبل ما تعطي الزبون رقم.' + foot;
    if (/^(كيف|شلون|وين|منين|من وين|كيفيه|شو بعمل|شو اعمل|بدي)( |$)/.test(n) || /شو (بعمل|اعمل|بساوي|بسوي)/.test(n)) {
      if (/^(وين|بدي|منين|من وين) /.test(n) && isAdm()) return null;   /* الأدمن ⇐ رابط الصفحة من سجلّ الأدوات */
      if (/^بدي /.test(n) && !/^بدي (اعمل|سكر|اسكر|ارجع|بدل|ابدل|سجل|اسجل|ضيف|اضيف|ابيع|بيع)/.test(n)) return null;
      if (/متجر|موقع|مورد|شراء|صين|اوروبا|اداره|كفال/.test(n) && !/للاداره/.test(n)) return null;
      for (var i = 0; i < POS_HOW.length; i++) if (POS_HOW[i][0].test(n)) return POS_HOW[i][1] + foot;
      var nw = newsHow(n); if (nw) return nw + foot;
    }
    return null;
  }
  function compatIntent(qn) {
    qn = normQ(qn);
    return COMPAT_RE.test(qn) && /[A-Za-z]{1,}[\s-]?\d|\d+[A-Za-z]|\b[A-Za-z]{2,}\b|\d{2,}/.test(qn) && !/^\s*(كم|قدي?ش)\s/.test(qn) && !/زبون|ميزاني|دولار|\$/.test(qn);
  }
  function compatTerms(qn) {
    return normQ(qn).replace(/[؟?,.!؛،]/g, ' ').split(/\s+/).filter(function (w) { if (!w || w.length < 2) return false; if (COMPAT_STOP.test(w)) return false; if (/[؀-ۿ]/.test(w)) { var w2 = w.replace(/^(لل|ال|لـ|ل)/, ''); if (w2 && COMPAT_STOP.test(w2)) return false; } return true; });
  }
  /* (BRAIN-D01 · A) «شو النواقص / شو قرّب يخلص / شو تحت الحدّ الأدنى» ⇐ من products.min_stock مقابل مجموع الفروع — بلا ذكاء */
  function shortageIntent(qn) {
    qn = normQ(qn);
    return /(نواقص|النواقص|(?:ال)?ناقص(?:ة|ين)?|قرّب يخلص|قرب يخلص|قاربت|خلصان|خالص|تحت الحد|تحت الحدّ|تحت حد|وصل للحد|يحتاج شراء|لازم نشتري|شو نشتري|لازم نطلب|شو نطلب)/.test(qn) && !/^\s*(وين|فين|كيف|شلون|من وين)(\s|$)/.test(qn) && !/(كم|قدي?ش)\s+(باقي|عندنا|عنا)/.test(qn) && !/(مورد|مورّد|فاتورة|فواتير|زبون|اوردر|أوردر)/.test(qn) && qn.length < 80;
  }
  async function shortageAnswer() {
    var SR = await loadSources(), r = SR && await SR.answer({ intent: 'shortage' }, srcCtx()); return r ? r.html : null;
  }
  function bareIntent(qn) {
    qn = normQ(qn); var wq = qn.trim().split(/\s+/);
    return wq.length <= 4 && qn.trim().length >= 3 && !/[؟?]/.test(qn) && !/^(كيف|شلون|وين|ليش|لماذا|هل|شو|ايش|اكتب|اعمل|بدي|بدّي|مين|متى|ابحث|اعرض|فسّر|فسر|ارسل|ورجيني)(\s|$)/.test(qn.trim()) && /[A-Za-z0-9\u0600-\u06FF]/.test(qn);
  }
  async function compatAnswer(qn) {
    qn = normQ(qn);
    var ty = null; var tyLbl = ''; COMPAT_TYPES.forEach(function (t) { if (!ty && t[0].test(qn)) { ty = t[1]; tyLbl = t[2]; } });
    var terms = compatTerms(qn); if (!terms.length) return null;
    var enc = encodeURIComponent, brs = await q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true') || [];
    try { if (global.GMTTransit && GMTTransit.filterOut) brs = GMTTransit.filterOut(brs, function (x) { return x.key_name; }); } catch (_) {}   /* اللي عالطريق مو «متوفّر» */
    var total = function (p) { return brs.reduce(function (a, b) { return a + (Number(p[b.key_name]) || 0); }, 0); };
    var li = '';
    var m = /هل\s+(.+?)\s+(?:بيركب|بيركّب|يركب|يركّب|بتركب|تركب|بيناسب|يناسب|بتناسب|متوافق|متوافقة|بيشتغل|بتشتغل|بيصلح|يصلح|بيلبس|بتلبس)\s*(?:على|مع|ل|لـ)?\s*(.+)$/.exec(qn);
    if (m) {
      var L = compatTerms(m[1]), R = compatTerms(m[2]); if (L.length && R.length) {
        var pr = await q('MAIN', 'products?select=*&name=ilike.*' + enc('*' + L.join('*') + '*') + '&limit=3');
        if (Array.isArray(pr) && pr.length) {
          var P0 = pr[0], cp = String(P0.compat || '').toLowerCase(), okk = R.every(function (t) { return cp.indexOf(t.toLowerCase()) >= 0; });
          return (okk ? '✅ <b>نعم</b> — ' : '⚠️ <b>ما لقيت «' + h(R.join(' ')) + '» بقائمة توافقه</b> — ') + '<b>' + h(P0.name) + '</b><br><span style="font-size:12px;color:#475569">' + (cp ? 'قائمة توافقه: ' + h(String(P0.compat).slice(0, 260)) : 'ما في توافق مسجَّل له') + '</span><br><span style="font-size:11px;color:#526077">⚡ من دليل التوافقيات (عمود التوافق) — بلا استهلاك رصيد · تأكّد من الدليل قبل البيع</span>';
        }
      }
    }
    var core = terms.filter(function (t) { return !(ty && ty.some(function (x) { return t.toLowerCase().indexOf(x) >= 0; })); });
    /* «بطارية بتركب على كانون 250d»: عمود التوافق مكتوب «EOS 250D» ⇐ الموديل بيكفي، والماركة لحالها بتنكتب لاتيني */
    var BR = { 'كانون': 'canon', 'سوني': 'sony', 'نيكون': 'nikon', 'فوجي': 'fuji' };
    if (core.some(function (t) { return /[a-z]*\d/i.test(t); })) core = core.filter(function (t) { return !/^(كانون|سوني|نيكون|فوجي|canon|sony|nikon|fuji|eos)$/i.test(t); }); else core = core.map(function (t) { return BR[t] || t; });
    if (!core.length) return null;
    var SK = ty ? null : await loadSources(), cut0 = qn.search(COMPAT_RE), wantK = SK && cut0 > 0 ? SK.kindOf(qn.slice(0, cut0)) : null; if (/^(camera|drone)$/.test(wantK || '')) wantK = null;
    if (wantK) core = core.filter(function (t) { return !SK.kindOf(t); }); if (!core.length) return null;
    var none = function (l) { return '❌ ما في عنّا <b>' + h(l) + '</b> مكتوب إنها بتركب على «' + h(core.join(' ')) + '».<br><span style="font-size:11px;color:#526077">⚡ من دليل التوافقيات — بلا استهلاك رصيد</span>'; };
    var path = 'products?select=*&compat=ilike.*' + enc('*' + core.slice(0, 3).join('*') + '*') + (ty ? '&or=(name.ilike.*' + enc(ty[0]) + '*,name.ilike.*' + enc(ty[1]) + '*)' : '') + '&limit=40';
    var rows = await q('MAIN', wantK ? path.replace('&limit=40', '&limit=400') : path);
    if (!Array.isArray(rows)) return null;
    if (!rows.length && wantK) return none(SK.KINDS[wantK] || '');
    if (!rows.length) return ty && core.some(function (t) { return /\d/.test(t); }) ? none(tyLbl) : null;   /* ما منرشّح بطارية غلط */
    if (wantK) {   /* «فلاش بيركب على سوني» ⇐ فلاشات بس (كان يطلّع بطاريات ومايكات) */
      rows = rows.filter(function (p) { return SK._productKind(p) === wantK; }); tyLbl = SK.KINDS[wantK] || '';
      if (!rows.length) return none(tyLbl);
      ty = [tyLbl, tyLbl];
    }
    rows.sort(function (a, b) { return (total(b) > 0) - (total(a) > 0); });
    var top = rows.slice(0, 6);
    li = top.map(function (p) { var t = total(p); return '• <b>' + h(p.name) + '</b>' + (Number(p.price) > 0 ? ' — $' + Number(p.price) : '') + ' · ' + (t > 0 ? 'متوفّر ' + t : 'مو متوفّر هلّق'); }).join('<br>');
    return '🔧 <b>اللي بيركب على «' + h(core.join(' ')) + '»' + (ty ? ' (' + h(tyLbl) + ')' : '') + ':</b><br>' + li + (rows.length > top.length ? '<br>… و' + (rows.length - top.length) + ' كمان — اكتب النوع (هود/كفر/بطارية) لتضيّق' : '') +
      '<br><span style="font-size:11px;color:#526077">⚡ من دليل التوافقيات (عمود التوافق) — بلا استهلاك رصيد · تأكّد من الدليل قبل البيع</span>';
  }
  /* ── (19 ك1 · صورة المالك: «كم فلاش ٤٣٠ عنا بالمشتريات؟» ⇐ «ما لقيت هالمعلومة بالسياق») سؤال عدد/وضع + «مشتريات/شحنات/على الطريق» ⇐ من الشحنات الأوروبية ──
     المالك: «كلمة مشتريات أو شحنات أو على الطريق · الأرقام عربي أو أجنبي لا يهم · لازم يعرف من التصنيف أو الأسماء البديلة أو حتى من الذكاء الاصطناعي»
     ⇒ ١) النيّة: مشتريات/شحنات/على الطريق/جاي/واصل… ٢) الأرقام تُحوَّل (٤٣٠ = 430) ٣) المنتج: نصّ مباشر ثمّ «products» (الاسم · الاسم القصير · الأسماء البديلة · التصنيف) ⇒ رموز الموديل
     ٤) ما لقى؟ ⇒ العقل الخارجي مع قائمة الشحنات الحيّة (purchLive) بدل «ما لقيت بالسياق». */
  var PURCH_WORDS = /(مشتريات|المشتريات|مشترى|شحنات|الشحنات|شحنة|اشتريت|اشترينا|على الطريق|عالطريق|بالطريق|في الطريق|جاية|جايين|جاي|واصل|واصلة|وصلت|لسا ما وصل|لسه ما وصل|بأوروبا|اوروبا|أوروبا)/;
  function purchIntent(qn) {
    var t = latinNum(qn);
    return PURCH_WORDS.test(t) && /(كم|قدي?ش|عدد|شو|وين|هل|في\s|عندنا|عنا|عندي|باقي|جاي|وصل|حالة|حالته)/.test(t) && !/(كيف|ليش|ليه)\s/.test(t.trim().slice(0, 8));
  }
  function purchTerms(qn) {
    var t = latinNum(qn).toLowerCase().replace(/[؟?!.,،:()«»"]/g, ' ');
    var stop = /^(كم|قديش|قدي|عدد|شو|في|باقي|عنا|عندنا|عندك|عندكن|عندكم|عندي|مشتريات|مشترى|شحنات|شحنة|اشتريت|اشترينا|بالطريق|الطريق|وصلت|وصل|واصل|واصلة|جاي|جايين|جاية|لنا|من|الى|إلى|على|عالطريق|عن|هل|ما|لسا|لسه|طيب|يعني|وين|و|ب|ل|ال|هو|هي|حالة|حالته|بأوروبا|اوروبا|أوروبا|الاوروبية|الأوروبية|اوروبي|قطعة|قطع|حبة|وحدة|لي|لنا|معنا|هلق|اليوم)$/;
    var words = t.split(/\s+/).filter(function (w) { if (!w) return false; var c = w.replace(/^(?:ب|ل|و)?(?=ال)/, '').replace(/^ال/, ''); return !stop.test(w) && !stop.test(c) && !stop.test('ال' + c) || /\d/.test(w); });
    words = words.filter(function (w) { return !/^(?:ال)?(?:مشتريات|شحنات|طريق|اوروبا|أوروبا)$/.test(w.replace(/^[بلو]+(?=ال)/, '')) && !/^(?:بال|عال|فال|وال)(?:مشتريات|شحنات|طريق)$/.test(w); });
    var alias = (global.GMTBrainSources && global.GMTBrainSources.ALIAS) || {};   /* قائمة وحدة مشتركة (gmt-brain-sources.js) — ما في نسخة تانية */
    return words.map(function (w) { w = w.replace(/^ال(?=[^\d]{3,})/, ''); return alias[w] || w; });   /* «الفلاشات» = «فلاشات» */
  }
  function modelTokens(str) {   /* رموز الموديل: كلمات فيها أرقام (430ex · mini · 700d) */
    var out = {}; String(str || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').split(/\s+/).forEach(function (w) { if (w.length >= 3 && /\d/.test(w)) out[w.replace(/^(\d+)([a-z]+)$/, '$1$2')] = 1; });
    return Object.keys(out);
  }
  async function purchProductTokens(terms) {
    /* من «المنتجات»: الاسم · الاسم القصير · الأسماء البديلة · التصنيف — بالمفتاح الأطول/الرقمي */
    var key = terms.slice().sort(function (a, b) { return (/\d/.test(b) ? 1 : 0) - (/\d/.test(a) ? 1 : 0) || b.length - a.length; })[0];
    var enc = encodeURIComponent(key);
    var rows = await q('MAIN', 'products?select=name,alt_names,invoice_names,group_name,category&or=(name.ilike.*' + enc + '*,alt_names.ilike.*' + enc + '*,group_name.ilike.*' + enc + '*,category.ilike.*' + enc + '*)&limit=80');
    if (!Array.isArray(rows)) return [];
    var nz = normAr;
    rows = rows.filter(function (p) { var hay = nz(p.name) + ' ' + nz(p.alt_names) + ' ' + nz(typeof p.invoice_names === 'string' ? p.invoice_names : JSON.stringify(p.invoice_names || '')) + ' ' + nz(p.group_name) + ' ' + nz(p.category); return terms.every(function (t) { return hay.indexOf(nz(t)) >= 0; }); });
    var tk = {}; rows.forEach(function (p) { modelTokens((p.name || '') + ' ' + (p.alt_names || '') + ' ' + (p.invoice_names || '')).forEach(function (m) { tk[m] = 1; }); });
    return Object.keys(tk);
  }
  async function purchRows(terms) {
    var key = terms.slice().sort(function (a, b) { return (/\d/.test(b) ? 1 : 0) - (/\d/.test(a) ? 1 : 0) || b.length - a.length; })[0];
    var all = await q('MAIN', 'gmt_eu_parcels?select=title,status,tracking,bought_at,eur_total,carrier,invoice_id&status=neq.cancelled&order=bought_at.desc&limit=400');
    if (!Array.isArray(all)) return null;
    var nzt = function (x) { return String(x || '').toLowerCase(); };
    var direct = all.filter(function (r) { var n = nzt(r.title); return terms.every(function (x) { return n.indexOf(x) >= 0; }); });
    if (direct.length) return direct;
    var toks = await purchProductTokens(terms);
    if (!toks.length) return [];
    return all.filter(function (r) { var n = nzt(r.title).replace(/[^a-z0-9\u0600-\u06ff]+/g, ' '); return toks.some(function (m) { return n.indexOf(m) >= 0; }); });
  }
  /* (BRAIN-X01) «وين وصل الطرد 9999…» ⇐ طرد أوروبا أو أوردر برقم التتبّع — بلا سعر ولا هاتف، والموظّف أوردرات فرعه بس */
  function isPhone(t) { return /^0?9\d{8}$/.test(t) || /^(00)?9639\d{8}$/.test(t); }
  function trackToken(qn) {
    var m = latinNum(String(qn || '')).replace(/(\d)[\s-]+(?=\d)/g, '$1').match(/\b(?:JJD\d{10,22}|1Z[0-9A-Z]{16}|\d{10,22}|[A-Z]{2}\d{9,12}[A-Z]{2})\b/i);
    return !m || isPhone(m[0]) ? '' : m[0].toUpperCase();
  }
  function trackIntent(qn) {
    var t = latinNum(qn);
    return !!trackToken(t) && /(تتبع|تتبّع|طرد|شحنة|شحنه|tracking|وين\s+(?:وصل|صار|وصلت)|شو\s+صار)/i.test(t) && !/كفال|ضمان|باركود/.test(t) && !/^\s*(?:طيب[\s.،]+)?(كيف|شلون|ليش|ليه)(\s|$)/.test(t);
  }
  async function trackAnswer(qn) {
    var tk = trackToken(qn); if (!tk) return null;
    var adm = isAdm(), me = adm ? null : await myBranch(), enc = encodeURIComponent(tk);
    var R2 = await Promise.all([q('MAIN', 'gmt_eu_parcels?select=title,tracking,carrier,status,status_note,stage_dates,bought_at&tracking=ilike.*' + enc + '*&order=bought_at.desc&limit=5'),
      q('MAIN', 'gmt_orders?select=name,status,shipping_company,tracking_number,created_at,branch,prepared_branch&tracking_number=ilike.*' + enc + '*&order=created_at.desc&limit=5')]), eu = R2[0], od = R2[1];
    if (!Array.isArray(eu) || !Array.isArray(od)) return null;
    if (!adm) od = od.filter(function (o) { return me && [me.key, me.name].indexOf(o.prepared_branch || o.branch) >= 0; });
    var ST = { bought: 'اشتريناها', shipped: 'انبعتت', transit: 'بالطريق', pickup: 'بنقطة الاستلام', delivered: 'سلّمتها الشركة', arrived: 'وصلت', problem: '⚠️ مشكلة', cancelled: 'ملغاة' };
    var OS = { pending: 'معلّق', prepared: 'مجهّز', shipped: 'بالطريق', delivered: 'وصل', completed: 'مكتمل', returned: 'مرتجع', cancelled: 'ملغى' };
    var CR = { hermes: 'Hermes', dhl: 'DHL', dpd: 'DPD', gls: 'GLS', ups: 'UPS', post: 'البريد', other: 'شركة أخرى' }, SM = '<br><span style="font-size:11px;color:#526077">';
    var L = eu.map(function (r) {
      var sd = r.stage_dates; try { if (typeof sd === 'string') sd = JSON.parse(sd); } catch (_) { sd = null; }
      var stage = sd && typeof sd === 'object' ? sd[r.status] : '';
      return '📦 <b>' + h(r.title) + '</b> — ' + (CR[r.carrier] || '') + ' · <b>' + (ST[r.status] || h(r.status)) + '</b>' + (stage ? ' (من ' + h(stage) + ')' : '') + ' · رقم التتبّع <b dir="ltr">' + h(r.tracking) + '</b>' + (r.status_note ? SM + h(r.status_note) + '</span>' : '');
    }).concat(od.map(function (o) { return '🛒 أوردر <b>' + h(o.name) + '</b> · ' + h(OS[o.status] || o.status || '—') + (o.shipping_company ? ' · ' + h(o.shipping_company) : '') + ' · رقم التتبّع <b dir="ltr">' + h(o.tracking_number) + '</b>'; }));
    if (L.length) return L.join('<br>') + SM + '⚡ من «شحناتي بأوروبا» والأوردرات مباشرةً — بلا استهلاك رصيد</span>';
    if (/[اأ]وردر|طلبي/.test(qn)) return null;   /* رقم أوردر مو رقم تتبّع ⇐ مساره القديم */
    return '🔎 ما لقيت رقم التتبّع <b dir="ltr">' + h(tk) + '</b> لا بشحناتي بأوروبا ولا بالأوردرات' + (adm ? '' : ' تبع فرعك') + ' — تأكّد من الرقم' + (adm ? '، أو دوّر عليه: <a href="purchase.html?eu=1" style="font-weight:900">شحناتي بأوروبا</a> · <a href="orders.html" style="font-weight:900">الأوردرات</a>.' : ' أو اسأل الإدارة.') + SM + '⚡ بحث فوري — بلا استهلاك رصيد</span>';
  }
  /* (BRAIN-X03) «كفالة السيريال SN123 سارية؟» ⇐ جدول الكفالات قراءة بس — بلا اسم الزبون ولا هاتفه */
  function warrantyToken(qn) {
    var W = latinNum(String(qn || '')).replace(/[؟?!,،:؛()«»"]/g, ' ').split(/\s+/);
    for (var i = 0; i < W.length; i++) { var w = W[i]; if (/^[A-Za-z0-9][A-Za-z0-9\-\/]{3,39}$/.test(w) && /\d/.test(w) && (/[A-Za-z]/.test(w) || w.replace(/\D/g, '').length >= 6) && !isPhone(w) && !/^\d{4}-\d{2}-\d{2}$/.test(w)) return w; }
    return '';
  }
  function warrantyIntent(qn) { return /(كفال|ضمان|warranty)/i.test(qn) && !!warrantyToken(qn) && !/^\s*(?:طيب[\s.،]+)?(كيف|شلون|ليش|ليه|وين)(\s|$)/.test(String(qn || '').trim()); }
  async function warrantyAnswer(qn) {
    var tk = warrantyToken(qn); if (!tk) return null; var enc = encodeURIComponent('*' + tk + '*'), adm = isAdm(), SM = '<br><span style="font-size:11px;color:#526077">';
    var rows = await q('MAIN', 'warranties?select=short_id,product_name,serial_no,invoice_no,status,activation_status,expiry_date&or=(serial_no.ilike.' + enc + ',short_id.ilike.' + enc + ',invoice_no.ilike.' + enc + ')&limit=5');
    if (!Array.isArray(rows)) return null;
    var ex = rows.filter(function (r) { return [r.serial_no, r.short_id, r.invoice_no].some(function (v) { return String(v || '').toLowerCase() === tk.toLowerCase(); }); }); if (ex.length) rows = ex;
    if (!rows.length) return tk.length < 6 ? null : '🛡️ ما لقيت كفالة بالرقم <b dir="ltr">' + h(tk) + '</b> — تأكّد من السيريال أو رقم الكفالة أو رقم الفاتورة' + (adm ? '، أو دوّر بـ<a href="سجل_الأجهزة.html" style="font-weight:900">سجلّ الأجهزة</a>.' : '، أو افتح الفاتورة ⇠ «🛡 كفالة».') + SM + '⚡ بحث فوري — بلا استهلاك رصيد</span>';
    var ymd = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, now = new Date(), today = ymd(now), soon = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30));
    return rows.slice(0, 3).map(function (r) {
      var exp = String(r.expiry_date || '').slice(0, 10), red = function (t) { return '<b style="color:#b91c1c">' + t + '</b>'; };
      var lb = r.status === 'cancelled' ? red('ملغاة') : exp && exp < today ? red('منتهية') : '<b style="color:#15803d">سارية</b>' + (exp && exp <= soon ? ' ⚠️ قريبة الانتهاء' : '');
      return '🛡️ <b>' + h(r.product_name || '—') + '</b> · ' + lb + (exp ? ' · ينتهي <b dir="ltr">' + h(exp) + '</b>' : ' · بلا تاريخ انتهاء') + ' · ' + (r.activation_status === 'activated' ? 'مفعّلة' : 'بانتظار التفعيل') + SM + 'رقم الكفالة <span dir="ltr">' + h(r.short_id || '—') + '</span> · السيريال <span dir="ltr">' + h(r.serial_no || '—') + '</span></span>';
    }).join('<br>') + SM + '⚡ من جدول الكفالات (قراءة) — بلا استهلاك رصيد</span>';
  }
  async function purchLive() {   /* قائمة الشحنات الحيّة للعقل الخارجي (compact) */
    var all = await q('MAIN', 'gmt_eu_parcels?select=title,status,tracking,bought_at&status=neq.cancelled&order=bought_at.desc&limit=80');
    return Array.isArray(all) ? all.map(function (r) { return { t: r.title, s: r.status, d: String(r.bought_at || '').slice(0, 10), trk: r.tracking ? 'نعم' : 'لا' }; }) : null;
  }
  async function purchAnswer(qn) {
    var SR = await loadSources(), sl = SR && SR.fromQuestion(qn);
    if (sl && (sl.intent === 'inbound' || sl.intent === 'stock')) { var ra = await SR.answer(sl, srcCtx()); if (ra && ra.html && (!ra.empty || ra.need)) return ra.html; }
    /* المصدر ما لقى ⇒ محاولة أخيرة برموز الموديل من بطاقة المنتج (الاسم البديل/اسم الفاتورة) */
    var terms = purchTerms(qn); if (!terms.length) return null;
    var rows = await purchRows(terms);
    if (rows == null || !rows.length) return null;
    var ST = { bought: 'اشتريت', shipped: 'انبعتت', transit: 'بالطريق', pickup: 'بنقطة الاستلام', delivered: 'سلّمتها الشركة', arrived: 'وصلت', problem: 'مشكلة' };
    var wantRoad = /(على الطريق|عالطريق|بالطريق|في الطريق|جاي|جايين|جاية|لسا ما وصل|لسه ما وصل)/.test(latinNum(qn));
    var all = rows;
    if (wantRoad) { var oi = await q('MAIN', 'import_log?select=id&status=eq.transit&inv_type=eq.germany'), op = {}; (Array.isArray(oi) ? oi : []).forEach(function (i) { op[i.id] = 1; }); rows = rows.filter(function (r) { return r.status !== 'arrived' || !r.invoice_id || op[r.invoice_id]; }); }   /* (C2585) */
    var by = {}; rows.forEach(function (r) { by[r.status] = (by[r.status] || 0) + 1; });
    var trk = {}; rows.forEach(function (r) { if (r.tracking) trk[r.tracking] = 1; });
    var parts = Object.keys(by).map(function (k) { return (ST[k] || k) + ' ' + by[k]; });
    var list = rows.slice(0, 6).map(function (r) { return '• ' + h(r.title) + ' — ' + (ST[r.status] || r.status) + (isAdm() ? ' · ' + h(String(r.bought_at || '').slice(0, 10)) + (r.tracking ? '' : ' · <i>بلا رقم تتبّع</i>') : ''); }).join('<br>');
    return '🛒 <b>' + rows.length + ' قطعة</b> ' + (wantRoad ? '<b>على الطريق</b> (ما وصلت سوريا) ' : '') + 'بالشحنات الأوروبية تخصّ «' + h(terms.join(' ')) + '»' + (rows.length ? ' (' + parts.join(' · ') + ')' : '') + (wantRoad && all.length !== rows.length ? ' — ومجموع ما اشتريته منه ' + all.length + ' (منها ' + (all.length - rows.length) + ' وصلت)' : '') +
      (Object.keys(trk).length < rows.length ? ' <span style="font-size:11px;color:#92400e">— ملاحظة: ' + Object.keys(trk).length + ' أرقام تتبّع مختلفة فقط (ممكن طردان بنفس الرقم)</span>' : '') +
      '<br>' + (list || '<i>ما في شي على الطريق حالياً</i>') + (rows.length > 6 ? '<br>… و' + (rows.length - 6) + ' كمان' : '') +
      '<br><span style="font-size:11px;color:#526077">⚡ من «شحناتي بأوروبا» مباشرةً (المنتج متعرَّف من الاسم/الأسماء البديلة/التصنيف) — بلا استهلاك رصيد · فواتير الصين/سوريا بـ<a href="purchase.html">purchase.html</a></span>';
  }
  /* ═══ (BRAIN-F21 · 22 ك1 · صورة المالك «شو اعلى سعر دفعناه ب فلاش كانزن 430» ⇐ «ما لقيت هالمعلومة بالسياق»)
     الجواب موجود بفواتير الشراء + شحنات أوروبا (كلّ قطعة بسعرها) — العقل ما كان يدوّر فيهن. سعر الشراء للأدمن بس. ═══ */
  function isAdm() { try { return !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) { return false; } }
  var BUY_VERB = /(دفعنا|دفعت|دفعنه|ندفع|اشترينا|اشتريت|اشتريناه|شرينا|جبنا|جبت|كل[ّ]?فنا|كل[ّ]?فتنا|سعر\s*(?:ال)?(?:شراء|شرا|كلفة|كلفه)|(?:ال)?كلفة\s|(?:ال)?تكلفة\s)/;
  var BUY_TOP = /(اعلى|أعلى|اغلى|أغلى|اكتر|أكتر|اكثر|أكثر)/, BUY_LOW = /(ارخص|أرخص|اقل|أقل|ادنى|أدنى|اوطى|أوطى)/, BUY_AVG = /(متوسط|متوسّط|معدل|معدّل|وسطي)/, BUY_LAST = /(آخر|اخر)\s*(سعر|مرة|مرّة|شي|شروة)/;
  function buyPriceIntent(qn) {
    var t = latinNum(qn).trim();
    if (/^(كيف|شلون|وين)(\s|$)/.test(t) || !BUY_VERB.test(t)) return false;
    if (BUY_AVG.test(t) && !BUY_TOP.test(t) && !BUY_LOW.test(t)) return false;   /* المتوسّط = «الأفريج» الواصل من gmt-brain-sources.js (مصدر الموازنة) — ما منعطي رقمين لنفس السؤال */
    return /(سعر|بكم|بقديش|بئديش|كلفة|كلفه|تكلفة|دفعنا|دفعت)/.test(t) || (/(كلفنا|كلّفنا|كلفتنا)/.test(t));
  }
  function near1(x, y) {   /* حرف واحد غلط/زايد/ناقص: «كانزن» = «كانون» */
    if (x === y) return true; if (Math.abs(x.length - y.length) > 1) return false;
    var i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
    return x.slice(i + 1) === y.slice(i + 1) || x.slice(i) === y.slice(i + 1) || x.slice(i + 1) === y.slice(i);
  }
  var SYN = { speedlite: ['speedlite', 'فلاش', 'flash', 'سبيدلايت'], camera: ['camera', 'كاميرا', 'body', 'بودي', 'kit'], canon: ['canon', 'كانون'], nikon: ['nikon', 'نيكون'], sony: ['sony', 'سوني'], godox: ['godox', 'جودوكس', 'غودوكس'], sigma: ['sigma', 'سيغما', 'سيجما'], tamron: ['tamron', 'تامرون'], yongnuo: ['yongnuo', 'يونغنو', 'يونجنو'], 'عدسة': ['عدسة', 'عدسه', 'lens', 'mm'], 'بطارية': ['بطارية', 'بطاريه', 'battery', 'battry'], mavic: ['mavic', 'مافيك'] };
  var BRAND_AR = { 'كانون': 'canon', 'نيكون': 'nikon', 'سوني': 'sony', 'جودوكس': 'godox', 'غودوكس': 'godox', 'سيغما': 'sigma', 'سيجما': 'sigma', 'تامرون': 'tamron', 'يونغنو': 'yongnuo', 'مافيك': 'mavic' };
  function buyTerms(qn) {
    var AL = (global.GMTBrainSources && GMTBrainSources.ALIAS) || {};
    var t = latinNum(qn).replace(/ـ/g, '').replace(/[؟?!.,،:()«»"]/g, ' ').replace(/(^|\s)(?:شو|كم|بكم|بقديش|بئديش|قديش|هو|هي|كان|كانت|سعر|السعر|بسعر|شراء|الشراء|شرا|كلفة|كلفه|الكلفة|تكلفة|التكلفة|مرة|مرّة|شي|شروة|فيه|فيها|عليه|لل|ب|ل|من|على|لحد|هلق|هلأ|اله|إله)(?=\s|$)/g, '$1').replace(/(^|\s)(?:شو|كم|سعر|ب|ل|كان)(?=\s|$)/g, '$1');
    t = t.split(/\s+/).filter(function (w) { return w && !BUY_VERB.test(w + ' ') && !/^(?:دفعنا|اشتري|شرينا|جبنا|جبت|كل[ّ]?ف)/.test(w) && !(BUY_TOP.test(w) || BUY_LOW.test(w) || BUY_AVG.test(w) || /^(آخر|اخر)$/.test(w)); }).join(' ');
    t = t.split(/\s+/).map(function (w) { var c = w.replace(/^ب(?:ال)?/, ''); return c !== w && c.length > 2 && (AL[c] || SYN[c] || BRAND_AR[c]) ? c : w; }).join(' ');   /* «بفلاش» = «فلاش» */
    return purchTerms(t).filter(function (w) { return w.length > 1 || /\d/.test(w); }).map(function (w) {
      if (/^ب/.test(w) && SYN[w.slice(1)]) w = w.slice(1);   /* «بعدسة» = «عدسة» */
      if (/^[؀-ۿ]{4,}$/.test(w)) { var c = w.replace(/^(?:ال|لل|بال)/, ''), k = Object.keys(BRAND_AR).filter(function (b) { return c === b || (b.length >= 5 && near1(c, b)); })[0]; if (k) return BRAND_AR[k]; }
      return w;
    });
  }
  var ACC_BUY = /أرجل|ارجل|مصد|مراوح|مروح|propell|كرتون|فارغ|كفر|غطا|بطاري|batt|شاحن|charg|حقيب|شنط|جلد|سيليكون|silicon|case|cover|فلتر|filter|strap|حماي|protector|قبضة|grip|adapter|محو[ّ]?ل|واقي|hood|كبل|كابل|cable|حامل|holder/;
  /* صافٍ: صفوف {name,…} + كلمات ⇒ اللي بيطابق. رقم الموديل إجباري (430 ما بيطابق 4300)، والكلمات: الأكتر تطابقاً بس */
  function buyMatch(rows, terms) {
    /* «كاميرا 700d» ما بدّها كفر ولا بطارية 700D — الإكسسوار بيطلع بس إذا انسأل عنه */
    if (!terms.some(function (w) { return ACC_BUY.test(w); })) { var main = rows.filter(function (r) { return !ACC_BUY.test(String(r.name || '').toLowerCase()); }); if (main.length < rows.length) { var m0 = buyMatch0(main, terms); if (m0.length) return m0; } }
    return buyMatch0(rows, terms);
  }
  function buyMatch0(rows, terms) {
    var dig = terms.filter(function (w) { return /\d/.test(w); }), wrd = terms.filter(function (w) { return !/\d/.test(w); }), strong = dig.some(function (d) { return d.replace(/\D/g, '').length >= 3; }), best = 0;
    var out = rows.map(function (r) {
      var n = latinNum(r.name).toLowerCase();
      if (!dig.every(function (d) { return /^\d+$/.test(d) ? new RegExp('(^|[^0-9])' + d + '([^0-9]|$)').test(n) : n.replace(/[\s-]/g, '').indexOf(d.replace(/[\s-]/g, '')) >= 0; })) return null;
      var hit = wrd.filter(function (w) { return (SYN[w] || [w]).some(function (v) { return n.indexOf(v) >= 0; }); }).length;
      return { r: r, hit: hit };
    }).filter(Boolean);
    out.forEach(function (x) { if (x.hit > best) best = x.hit; });
    if (!out.length || (!dig.length && best < wrd.length) || (wrd.length && !best && !strong)) return [];
    return out.filter(function (x) { return x.hit === best; }).map(function (x) { return x.r; });
  }
  async function buyRows(terms) {
    var R = await Promise.all([q('MAIN', 'import_log?select=id,inv_number,supplier,inv_date,status,eur_rate,items_snapshot&order=inv_date.desc&limit=1000'), q('MAIN', 'gmt_eu_parcels?select=id,title,eur_total,bought_at,status,invoice_id,source&status=neq.cancelled&order=bought_at.desc&limit=1000')]);
    if (!Array.isArray(R[0])) return null;   /* ما انقرت الفواتير ⇒ ما منعطي «أعلى سعر» ناقص */
    var inv = R[0].filter(function (i) { return !/cancel|ملغ/i.test(String(i.status || '')); }), rate = {}, lastRate = 0, lines = [];
    inv.forEach(function (i) {
      var L = i.items_snapshot; if (typeof L === 'string') { try { L = JSON.parse(L); } catch (_) { L = []; } }
      if (Number(i.eur_rate) > 0) { rate[i.id] = Number(i.eur_rate); lastRate = lastRate || Number(i.eur_rate); }
      (Array.isArray(L) ? L : []).forEach(function (l) { if (!l || !(Number(l.unit_price) > 0)) return;
        var e = l.eur || {}; lines.push({ name: String(l.name || ''), pid: l.id ? String(l.id) : '', usd: Number(l.unit_price), qty: Number(l.qty) || 1, at: String(i.inv_date || '').slice(0, 10), src: i.inv_number || ('#' + i.id), by: i.supplier || '', par: (e.from_parcels || (e.from_parcel ? [e.from_parcel] : [])).map(String) }); });
    });
    var parcels = (Array.isArray(R[1]) ? R[1] : []).filter(function (x) { return Number(x.eur_total) > 0; }).map(function (x) {
      var rt = rate[x.invoice_id] || lastRate; return { name: String(x.title || ''), eur: Number(x.eur_total), usd: rt ? Number(x.eur_total) * rt : null, qty: 1, at: String(x.bought_at || '').slice(0, 10), src: 'شحنات أوروبا', by: x.source || '', id: String(x.id) }; });
    var hitL = buyMatch(lines, terms), hitP = buyMatch(parcels, terms), ids = {}, seen = {};
    hitL.forEach(function (l) { if (l.pid) ids[l.pid] = 1; }); lines.forEach(function (l) { if (l.pid && ids[l.pid] && hitL.indexOf(l) < 0) hitL.push(l); });   /* نفس المنتج باسم تاني بفاتورة تانية */
    /* (BRAIN-F27 · C2556) منتج واحد وصل بطردين (درون + ريموت): السطر هو السعر، وطرودو أجزاء مو قطع لحالها */
    var piece = {}; lines.forEach(function (l) { if (l.par.length > l.qty) l.par.forEach(function (k) { piece[k] = 1; }); });
    hitP = hitP.filter(function (x) { return !piece[x.id]; });
    hitP.forEach(function (x) { seen[x.id] = 1; });
    /* سطر الفاتورة المولَّد من قطع أوروبا = متوسّط ⇐ منعدّ القطع نفسها بأسعارها الحقيقية بداله */
    hitL = hitL.filter(function (l) { return !(l.par.length && l.par.every(function (k) { return seen[k]; })); });
    return hitL.concat(hitP).filter(function (x) { return x.usd > 0; });
  }
  async function buyAnswer(qn) {
    await loadSources();   /* مرادفات الأسماء (فلاش = speedlite …) */
    var terms = buyTerms(qn); if (!terms.length) return null;
    if (!isAdm()) return '🔒 أسعار الشراء للأدمن بس. بقدر أعطيك <b>سعر المبيع</b> أو <b>كم باقي</b> من القطعة.';
    var L = await buyRows(terms); if (!L || !L.length) return null;
    var t = latinNum(qn), S = L.slice().sort(function (a, b) { return b.usd - a.usd; }), N = L.slice().sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }), n = L.reduce(function (s, x) { return s + x.qty; }, 0), avg = L.reduce(function (s, x) { return s + x.usd * x.qty; }, 0) / n;
    var $ = function (v) { return '<b dir="ltr">$' + (Math.round(v * 100) / 100).toFixed(2) + '</b>'; };
    var one = function (x) { return $(x.usd) + (x.eur ? ' <span dir="ltr">(' + x.eur.toFixed(2) + '€)</span>' : '') + ' — ' + h(x.name) + ' · ' + h(x.src) + (x.at ? ' · <span dir="ltr">' + h(x.at) + '</span>' : ''); };
    var head = BUY_LOW.test(t) ? '⬇️ أرخص سعر دفعناه: ' + one(S[S.length - 1]) : BUY_LAST.test(t) ? '🕒 آخر سعر دفعناه: ' + one(N[0]) : BUY_TOP.test(t) ? '⬆️ أعلى سعر دفعناه: ' + one(S[0]) : '🛒 آخر سعر دفعناه: ' + one(N[0]);
    return head + '<br><br>⬆️ الأعلى ' + $(S[0].usd) + ' · ⬇️ الأرخص ' + $(S[S.length - 1].usd) + ' · ➗ متوسّط سعر الفاتورة ' + $(avg) + ' · ' + n + ' قطعة<br>' +
      S.slice(0, 5).map(function (x) { return '• ' + one(x) + (x.qty > 1 ? ' × ' + x.qty : ''); }).join('<br>') + (S.length > 5 ? '<br>… و' + (S.length - 5) + ' شروة كمان' : '') +
      '<br><span style="font-size:11px;color:#526077">⚡ من فواتير الشراء وشحنات أوروبا مباشرةً — بلا استهلاك رصيد · سعر الفاتورة بلا حصّة الشحن العامّ' + (L.some(function (x) { return x.eur; }) ? ' · اليورو محوّل بسعر صرف الفاتورة' : '') + '</span>';
  }
  /* ═══ (BRAIN-F22 · المالك «يبحث كمان بالعمولة … ما بعرف شو إلي وشو إله وشو عليه») حساب الفرع: معه بالصندوق · عمولته · الصافي · من وين إجوا.
     نفس حسبة «كشفي» (GMTCash.invCash/effect) — t_brain_account بيقارنها بـstatementCore. الموظّف بيشوف فرعه وعمولته بس. ═══ */
  function acctIntent(qn, br) {
    var t = String(qn || ''); if (/^\s*(كيف|شلون|وين)(\s|$)/.test(t) || /(شو يعني|يعني شو|اشرح|زبون|مورد|مورّد|اوردر|أوردر)/.test(t)) return false;
    if (!isAdm() && /(^|\s)(ربحي|[أا]رباحي)(\s|$|[؟?])/.test(t)) return true;   /* (CEN-Y06) «ربحي» عند الموظّف = عمولته */
    return /عمول|صناديق/.test(t) || (br && /(حساب|صندوق|كشف|بذم|(^|\s)(إله|اله|إلو|الو|إلي|الي|إلنا|النا|عليه|علي|معه|معو)(\s|$|[؟?])|مرح[ّ]?ل|يحو[ّ]?ل|حو[ّ]?ل)/.test(t));
  }
  function acctCalc(inv, comms, trans, me) {
    var r2 = function (v) { return Math.round(v * 100) / 100; }, by = {}, C = (comms || []).filter(function (c) { return !c.zeroed && (!me || (c.cashier_name || '') === me); }), sum = function (L) { return r2(L.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0)); };
    (trans || []).forEach(function (x) { by[x.id] = x; });
    var T = (trans || []).filter(function (x) { return x.status !== 'cancelled'; }), box = 0;
    (inv || []).forEach(function (i) { if (!String(i.customer_name || '').startsWith('[تدريب]')) box += GMTCash.invCash(i) - (Number(i.paid_external) || 0); });
    T.forEach(function (x) { box += GMTCash.effect(x, by); });
    var ok = C.filter(function (c) { return c.approved && !c.awaiting_collection; }), paid = C.filter(function (c) { return c.approved && c.paid; });
    return { box: r2(box), earned: sum(ok), paid: sum(paid), owed: r2(sum(ok) - sum(paid)), wait: sum(C.filter(function (c) { return c.approved && c.awaiting_collection; })), rev: C.filter(function (c) { return !c.approved; }), T: T, by: by };
  }
  async function acctAnswer(qn) {
    var t = String(qn || ''), BR = await q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true'); if (!Array.isArray(BR)) return null;
    try { if (global.GMTTransit && GMTTransit.filterOut) BR = GMTTransit.filterOut(BR, function (x) { return x.key_name; }); } catch (_) {}
    BR = BR.filter(function (b) { return !/^(china|germany)$/.test(b.key_name); });
    var pick = BR.filter(function (b) { return b.display_name && t.indexOf(b.display_name.replace(/^ال/, '')) >= 0; }), adm = isAdm(), sess = null;
    if (!acctIntent(t, pick.length)) return null;
    if (!global.GMTCash) return null;
    var me = '';
    if (!adm) {
      try { sess = JSON.parse(localStorage.getItem('gmt_session') || 'null'); } catch (_) {}
      if (!sess || !sess.branch_key) return null;
      if (pick.length && !pick.some(function (b) { return b.key_name === sess.branch_key; })) return '🔒 بتقدر تشوف حساب فرعك بس.';
      pick = [{ key_name: sess.branch_key, display_name: (BR.filter(function (b) { return b.key_name === sess.branch_key; })[0] || {}).display_name || sess.branch_key }]; me = sess.display_name || sess.username || '';
      if (!me) return null;
    }
    if (!pick.length) pick = BR; if (!pick.length) return null;
    var $ = function (v) { return '<b dir="ltr">' + (v < 0 ? '-' : '') + '$' + Math.abs(v).toFixed(2) + '</b>'; }, one = pick.length === 1;
    var out = await Promise.all(pick.map(async function (b) {
      var k = encodeURIComponent(b.key_name), R = await Promise.all([q('MAIN', 'invoices?branch_key=eq.' + k + '&select=*&order=created_at.asc&limit=2000'), q('MAIN', 'invoice_commissions?branch_key=eq.' + k + '&select=*&limit=2000'), q('MAIN', 'branch_transfers?branch_key=eq.' + k + '&select=*&limit=2000')]);
      if (!R.every(Array.isArray)) return '🏪 <b>' + h(b.display_name) + '</b>: ما قدرت أقرا الحساب هلّق — جرّب كمان مرّة.';
      var A = acctCalc(R[0], R[1], R[2], me), net = Math.round((A.box - A.owed) * 100) / 100;
      var x = '🏪 <b>' + h(b.display_name) + '</b><br>' + (adm ? '• <b>إلك عنده</b> (بالصندوق، لسا ما حوّله): ' : '• معك بالصندوق (للإدارة): ') + $(Math.max(0, A.box)) + (A.box < -0.009 ? '<br>• <b>' + (adm ? 'حوّلك زيادة' : 'حوّلت زيادة') + '</b> (أكتر من اللي كان بالصندوق): ' + $(-A.box) : '') + '<br>• <b>' + (adm ? 'إله عندك' : 'إلك') + '</b> (عمولة ما انقبضت): ' + $(A.owed) +
        '<br>• <b>الصافي</b>: ' + (Math.abs(net) < 0.01 ? 'خالصين — ما حدا إله شي' : net > 0 ? (adm ? 'لازم يحوّلك ' : 'لازم تحوّل ') + $(net) : (adm ? 'إله عندك ' : 'إلك عند الإدارة ') + $(-net) + (A.box < -0.009 ? ' — بينخصموا من أوّل بيع أو تحصيل جاي' : ''));
      if (!one) return x;
      x += '<br><br>💜 ' + (adm ? 'العمولات' : 'ربحك (العمولة)') + ': استحقّ ' + $(A.earned) + ' · انقبض ' + $(A.paid) + ' · باقي ' + $(A.owed) + (Math.abs(A.owed) < 0.01 && A.earned > 0 ? ' <span style="color:#526077">(صفر لأنّها انقبضت كلّها)</span>' : '');
      if (A.wait) x += '<br>⏳ عمولة ناطرة تحصيل ثمن الفاتورة: ' + $(A.wait);
      if (A.rev.length) x += '<br>🟣 ' + A.rev.length + ' عمولة لسا ما توافق عليها' + (adm ? ' — وافق عليها من <a href="admin_pos.html">لوحة الإدارة</a>' : '');
      if (adm) { var N = { remit: '📤 تحويل للإدارة', drawing: '👤 مسحوبات شخصية', comm_box: '💜 عمولة قبضها من الصندوق', collection: '💵 تحصيل دين', expense: '🧾 مصروف', reversal: '↩️ تصحيح' };
        var mv = A.T.map(function (y) { return { at: String(y.created_at || y.transfer_date || ''), e: GMTCash.effect(y, A.by), k: GMTCash.kindOf(y) }; }).filter(function (y) { return y.e; }).sort(function (a, c) { return c.at.localeCompare(a.at); }).slice(0, 5);
        if (mv.length) x += '<br><br>🕒 آخر حركات الصندوق:<br>' + mv.map(function (y) { return '• <span dir="ltr">' + h(y.at.slice(0, 10)) + '</span> ' + (N[y.k] || '± حركة') + ' ' + $(y.e); }).join('<br>'); }
      return x;
    }));
    return out.join('<br><br>') + '<br><span style="font-size:11px;color:#526077">⚡ نفس حسبة «📜 كشفي» بنقطة البيع — بلا استهلاك رصيد' + (one ? ' · الكشف الكامل: ' + (adm ? '<a href="admin_pos.html">لوحة الإدارة</a> ← الصندوق والتسويات' : 'زرّ «📜 كشفي»') : ' · اكتب اسم الفرع لتشوف التفصيل') + '</span>';
  }
  /* ═══ (BRAIN-F23) سؤال مبيعات بفترة (مبارح · أسبوع · شهر · سنة) وأسئلة الأرباح — كان «مبيعات الشهر» يعطي مبيعات اليوم و«قديش ربحنا» يدوّر على منتج اسمه «ربحنا».
     المبيعات بنفس قاعدة sales_log.html: فواتير النقطة (والمرتجع بينطرح) + الأوردرات المشحونة اللي مو مربوطة بفاتورة · بتوقيت الجهاز ═══ */
  function periodOf(n, now) {
    var d = new Date(now || Date.now()), y = d.getFullYear(), m = d.getMonth(), day = d.getDate(), D = function (a, b, c1) { return new Date(a, b, c1); };
    if (/مبارح|البارحه|امس( |$)/.test(n)) return { t: 'مبارح', a: D(y, m, day - 1), b: D(y, m, day) };
    if (/(شهر|اسبوع|سنه|جمعه) (الماضي|الماضيه|الفايت|الفايته|اللي فات|اللي راح)/.test(n) || /(الشهر|الاسبوع|السنه) (الماضي|الماضيه|الفايت|الفايته)/.test(n)) {
      if (/شهر/.test(n)) return { t: 'الشهر الماضي', a: D(y, m - 1, 1), b: D(y, m, 1) };
      if (/سنه/.test(n)) return { t: 'السنة الماضية', a: D(y - 1, 0, 1), b: D(y, 0, 1) };
      var w1 = D(y, m, day - (d.getDay() + 1) % 7); return { t: 'الأسبوع الماضي', a: D(w1.getFullYear(), w1.getMonth(), w1.getDate() - 7), b: w1 };
    }
    if (/(^| )(هال|ال|ب|بال|بهال)?شهر( |$)/.test(n)) return { t: 'هالشهر', a: D(y, m, 1), b: null };
    if (/(^| )(هال|ال|ب|بال|بهال)?(اسبوع|جمعه)( |$)/.test(n)) return { t: 'هالأسبوع', a: D(y, m, day - (d.getDay() + 1) % 7), b: null };
    if (/(^| )(هال|ال|ب|بال|بهال)?سنه( |$)/.test(n)) return { t: 'هالسنة', a: D(y, 0, 1), b: null };
    return null;
  }
  var BIZ_W = /^(كم|قدي?ش|اديش|شو|هي|هو|كل|كله|كلها|كلنا|ال?مجموع|ال?اجمالي|كان|كانت|من|ب|في|و|عنا|عندنا|لحد|هلق|لهلق|هلا|طيب|و?(ال)?(مبيعات|مبيعاتنا|مبيعاتي|مبيوع|ربح|ارباح|خساره|خسائر)|بعنا|بعت|ربحنا|ربحت|ارباحنا|مربح|خسرنا|ا?مبارح|البارحه|امس|اليوم|(هال|بال|بهال|ال|ب)?(شهر|اسبوع|جمعه|سنه)|ال(ماضي|ماضيه|فايت|فايته)|اللي|فات|راح|فرعي|بفرعي|محلي|بمحلي)$/;
  /* الخادم بيقصّ كلّ ردّ على ١٠٠٠ صف ⇒ صفحات (وإلّا مجموع السنة بينقص بلا ما حدا ينتبه) */
  async function qAll(path) {
    var out = [];
    for (var f = 0; f < 30000; f += 1000) { var r = await q('MAIN', path + '&limit=1000&offset=' + f); if (!Array.isArray(r)) return null; out = out.concat(r); if (r.length < 1000) return out; }
    return null;
  }
  async function periodOrders(P, me) {
    var ord = await qAll('gmt_orders?select=id,price,status,branch,prepared_branch,created_at,shipped_at,invoice_id,linked_invoice_id,is_deleted,items_json,product,qty&status=in.(shipped,delivered,completed)&order=id.desc');
    if (!Array.isArray(ord)) return null;
    return ord.filter(function (o) { var w = new Date(o.shipped_at || o.created_at); return !o.is_deleted && w >= P.a && (!P.b || w < P.b) && !(o.invoice_id || o.linked_invoice_id) && (!me || [me.key, me.name].indexOf(o.prepared_branch || o.branch) >= 0); });
  }
  async function periodSales(P, me) {
    var lt = P.b ? '&created_at=lt.' + encodeURIComponent(P.b.toISOString()) : '', a = P.a.toISOString();
    var inv = await qAll('invoices?select=id,total,customer_name&created_at=gte.' + encodeURIComponent(a) + lt + (me ? '&branch_key=eq.' + encodeURIComponent(me.key) : '') + '&order=id.asc');
    var ord = await periodOrders(P, me);
    if (!Array.isArray(inv) || !Array.isArray(ord)) return null;
    inv = inv.filter(function (r) { return !String(r.customer_name || '').startsWith('[تدريب]'); });
    var sum = function (L, k) { return L.reduce(function (s, r) { return s + (Number(r[k]) || 0); }, 0); };
    return { total: Math.round((sum(inv, 'total') + sum(ord, 'price')) * 100) / 100, inv: inv.length, ord: ord.length };
  }
  /* «كم بعنا فلاش 430 هالشهر» / «كم انباع من نيو 2» ⇐ عدد القطع من بنود الفواتير + الأوردرات (كان يعطي مجموع مبيعات اليوم). بلا فترة = هالشهر */
  async function soldAnswer(qn, n) {
    var S = await loadSources(); if (!S || !S.fromQuestion || !S.searchProducts) return null;
    var cut = n.split(' ').filter(function (w) { return !/^(ا?مبارح|البارحه|امس|اليوم|(هال|بال|بهال|ال|ب)?(شهر|اسبوع|جمعه|سنه)|ال(ماضي|ماضيه|فايت|فايته)|فات|راح|بعنا|بعت|انباع|انباعت|انباعو|و?(ال)?مبيعات|مبيوع|زبون|مين|لمين|مره|مرات)$/.test(w); }).join(' ');
    if (/(^| )(زبون|زباين|مين|لمين|فرع|حلب|درعا|حمص|دمشق|موظف|نقطه)( |$)/.test(n)) return null;
    var sl = S.fromQuestion('كم عنا ' + cut); if (!sl || sl.branch || !(sl.terms.length || sl.kind)) return null;
    var L = await S.searchProducts(sl, srcCtx()); if (!Array.isArray(L) || !L.length || L.length > 60) return null;
    var P = periodOf(n) || (/اليوم/.test(n) ? { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null } : periodOf('هالشهر'));
    var me = null; if (!isAdm()) { me = await myBranch(); if (!me) return null; }
    var ids = {}, names = {}; L.forEach(function (p) { ids[p.id] = p.name; names[String(p.name).trim()] = p.name; });
    var rng = '&created_at=gte.' + encodeURIComponent(P.a.toISOString()) + (P.b ? '&created_at=lt.' + encodeURIComponent(P.b.toISOString()) : '');
    var inv = await qAll('invoices?select=id,customer_name' + rng + (me ? '&branch_key=eq.' + encodeURIComponent(me.key) : '') + '&order=id.asc'); if (!Array.isArray(inv)) return null;
    inv = inv.filter(function (r) { return !String(r.customer_name || '').startsWith('[تدريب]'); }).map(function (r) { return r.id; });
    /* بند مكتوب باليد بلا ربط بمنتج («Dji neo»، «600d») ⇐ بينطبّق بنفس مطابقة الأسماء بدل ما يضيع من العدد */
    var hand = function (nm) { nm = String(nm || '').trim(); return nm && S._pick && S._pick([{ id: 0, name: nm }], sl).length ? nm : ''; };
    var got = {}, tot = 0, put = function (nm, k) { got[nm] = (got[nm] || 0) + k; tot += k; };
    for (var i = 0; i < inv.length; i += 150) {
      var it = await qAll('invoice_items?select=product_id,product_name,qty&invoice_id=in.(' + inv.slice(i, i + 150).join(',') + ')&order=id.asc'); if (!Array.isArray(it)) return null;
      it.forEach(function (x) { var nm = ids[x.product_id] || names[String(x.product_name || '').trim()] || (x.product_id ? '' : hand(x.product_name)); if (nm) put(nm, Number(x.qty) || 0); });
    }
    var od = await periodOrders(P, me); if (!od) return null;
    od.forEach(function (o) {
      var a = []; try { a = typeof o.items_json === 'string' ? JSON.parse(o.items_json || '[]') : (o.items_json || []); } catch (_) {}
      if (!Array.isArray(a) || !a.length) a = [{ name: o.product, qty: o.qty }];
      a.forEach(function (x) { var nm = ids[x.id || x.product_id] || names[String(x.name || '').trim()] || (x.id || x.product_id ? '' : hand(x.name)); if (nm) put(nm, Math.abs(Number(x.qty) || 1)); });
    });
    var top = Object.keys(got).sort(function (a, b) { return got[b] - got[a]; });
    return (me ? 'انباع بفرعك ' : 'انباع بكلّ الفروع ') + h(P.t) + ': <b>' + tot + ' قطعة</b>' + (top.length ? '' : ' من ' + h(L[0].name) + (L.length > 1 ? ' وأشباهه' : '')) +
      top.slice(0, 8).map(function (k) { return '<br>• ' + h(k) + ' — <b>' + got[k] + '</b>'; }).join('') + (top.length > 8 ? '<br>… و' + (top.length - 8) + ' غيرهم' : '') +
      '<br><span style="font-size:11px;color:#526077">⚡ من بنود الفواتير والأوردرات مباشرةً — بلا استهلاك رصيد</span>';
  }
  /* «شو الأوردرات المعلقة عندي» · «كم أوردر بالطريق» ⇐ قائمة (كان يدوّر على زبون اسمه «معلقه») */
  async function ordersList(n) {
    if (!/(^| )(ال)?(اوردرات|اوردراتي|طلبيات|طلبيه|اوردر)( |$)/.test(n)) return null;
    var G = /(^| )(ال)?(معلق|معلقه|معلقين|جديد|جديده|ناطر|ناطره)( |$)|قيد التجهيز|ما انشحن/.test(n) ? ['المعلقة', ['pending', 'prepared']] : /بالطريق|عالطريق|مشحون/.test(n) ? ['اللي بالطريق', ['shipped']] : /مرتجع/.test(n) ? ['المرتجعة', ['returned']] : /(تحصيل|ما تحصل)/.test(n) ? ['اللي ناطرة التحصيل', ['delivered']] : null;
    if (!G && /(^| )(كم|قديش|شو|عدد)( |$)/.test(n) && (periodOf(n) || /اليوم/.test(n))) G = ['', []];
    if (!G || !n.split(' ').every(function (w) { return BIZ_W.test(w) || /^(ال)?(اوردرات|اوردراتي|طلبيات|طلبيه|اوردر|معلق|معلقه|معلقين|جديد|جديده|ناطر|ناطره|تجهيز|تحصيل|مشحون|مشحونه|مرتجع|مرتجعه|مرتجعات)$|^(قيد|بالطريق|عالطريق|عندي|معي|في|ما|انشحن|انشحنت|تحصلت|لسا|لسه|اللي|بانتظار)$/.test(w); })) return null;
    var me = null; if (!isAdm()) { me = await myBranch(); if (!me) return null; }
    var L = await qAll('gmt_orders?select=id,name,status,branch,prepared_branch,created_at,is_deleted' + (G[1].length ? '&status=in.(' + G[1].join(',') + ')' : '') + '&order=created_at.desc'); if (!L) return null;
    if (!G[1].length) { var OP = periodOf(n) || { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null }; G[0] = 'الجديدة ' + OP.t; L = L.filter(function (o) { var w = new Date(o.created_at); return w >= OP.a && (!OP.b || w < OP.b); }); }
    L = L.filter(function (o) { return !o.is_deleted && (!me || [me.key, me.name].indexOf(o.prepared_branch || o.branch) >= 0); });
    return '📦 الأوردرات ' + G[0] + (me ? ' بفرعك' : '') + ': <b>' + L.length + '</b>' + L.slice(0, 10).map(function (o) { return '<br>• <b>' + h(o.name || '—') + '</b>' + (me ? '' : ' · ' + h(o.branch || '—')) + ' · ' + new Date(o.created_at).toLocaleDateString('en-GB'); }).join('') + (L.length > 10 ? '<br>… و' + (L.length - 10) + ' غيرهم' : '') +
      '<br><a href="orders.html" style="font-weight:900">فتح الأوردرات</a><br><span style="font-size:11px;color:#526077">⚡ من الأوردرات مباشرةً — بلا استهلاك رصيد</span>';
  }
  /* «شو أكتر منتج انباع هالشهر» ⇐ من بنود الفواتير والأوردرات (كان يعطي مجموع اليوم) */
  async function topSold(n) {
    var P = periodOf(n) || (/اليوم/.test(n) ? { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null } : periodOf('هالشهر')), me = null; if (!isAdm()) { me = await myBranch(); if (!me) return null; }
    var inv = await qAll('invoices?select=id,customer_name&created_at=gte.' + encodeURIComponent(P.a.toISOString()) + (P.b ? '&created_at=lt.' + encodeURIComponent(P.b.toISOString()) : '') + (me ? '&branch_key=eq.' + encodeURIComponent(me.key) : '') + '&order=id.asc'); if (!inv) return null;
    inv = inv.filter(function (r) { return !String(r.customer_name || '').startsWith('[تدريب]'); }).map(function (r) { return r.id; });
    var got = {}, put = function (nm, k) { nm = String(nm || '').trim(); if (!nm) return; var key = kbNorm(nm); (got[key] = got[key] || { n: nm, q: 0 }).q += k; };
    for (var i = 0; i < inv.length; i += 150) { var it = await qAll('invoice_items?select=product_name,qty&invoice_id=in.(' + inv.slice(i, i + 150).join(',') + ')&order=id.asc'); if (!it) return null; it.forEach(function (x) { put(x.product_name, Number(x.qty) || 0); }); }
    var od = await periodOrders(P, me); if (!od) return null;
    od.forEach(function (o) { var a = []; try { a = typeof o.items_json === 'string' ? JSON.parse(o.items_json || '[]') : (o.items_json || []); } catch (_) {} if (!Array.isArray(a) || !a.length) a = [{ name: o.product, qty: o.qty }]; a.forEach(function (x) { put(x.name, Math.abs(Number(x.qty) || 1)); }); });
    var L = Object.keys(got).map(function (k) { return got[k]; }).filter(function (x) { return x.q > 0; }).sort(function (a, b) { return b.q - a.q; });
    return (me ? 'أكتر شي انباع بفرعك ' : 'أكتر شي انباع ') + h(P.t) + ':' + (L.length ? L.slice(0, 7).map(function (x, i) { return '<br>' + (i + 1) + '. <b>' + h(x.n) + '</b> — ' + x.q; }).join('') : ' ما في مبيعات.') + '<br><span style="font-size:11px;color:#526077">⚡ من بنود الفواتير والأوردرات مباشرةً — بلا استهلاك رصيد</span>';
  }
  /* مصاريف التشغيل المعتمدة لفترة — نفس فلتر monthMoney (بلا مسحوبات ولا رأس مال ولا دفعات شراء) */
  async function expAnswer(n) {
    if (!n.split(' ').every(function (w) { return BIZ_W.test(w) || /^(ال)?(مصاريف|مصروف|مصروفات)$|^(صرفنا|مصاريفنا)$/.test(w); })) return null;
    var P = periodOf(n) || (/اليوم/.test(n) ? { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null } : periodOf('هالشهر'));
    var L = await qAll('gmt_expenses?select=amount,currency,exchange_rate,kind,note&approved=is.true&created_at=gte.' + encodeURIComponent(P.a.toISOString()) + (P.b ? '&created_at=lt.' + encodeURIComponent(P.b.toISOString()) : '') + '&order=id.asc'); if (!L) return null;
    var bad = 0, s = L.filter(function (e) { return !/^رأسمالي|^مسحوبات/.test(e.kind || '') && !/\[PO:[^\]]+\]/.test(e.note || ''); }), sum = s.reduce(function (t, e) { var a = Number(e.amount) || 0; if (String(e.currency || 'usd').toLowerCase() !== 'syp') return t + a; var x = Number(e.exchange_rate) || 0; if (!(x > 0)) { bad++; return t; } return t + a / x; }, 0);
    return '💸 مصاريف ' + h(P.t) + ' (المعتمدة): <b dir="ltr">$' + sum.toFixed(2) + '</b> · ' + s.length + ' مصروف' + (bad ? ' · ' + bad + ' بالليرة بلا سعر صرف ما انحسبوا' : '') + '<br><a href="admin_pos.html?tab=accounting" style="font-weight:900">فتح المحاسبة</a><br><span style="font-size:11px;color:#526077">⚡ بلا المسحوبات ورأس المال ودفعات الشراء — بلا استهلاك رصيد</span>';
  }
  /* «شو وصل اليوم» ⇐ فواتير الشراء المستلَمة + طرود أوروبا اللي انكتب عليها «وصلت» (بلا كلفة ولا مورّد للموظّف) */
  async function arrivedAnswer(n, adm) {
    var P = periodOf(n) || { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null }, a = P.a.toISOString(), inR = function (d) { d = new Date(d); return d >= P.a && (!P.b || d < P.b); };
    var R = await Promise.all([q('MAIN', 'import_log?select=inv_number,inv_type,supplier,supplier_inv,inv_date,items_count,total_qty,arrived_at&arrived_at=gte.' + encodeURIComponent(a) + '&order=arrived_at.desc&limit=200'), q('MAIN', 'gmt_eu_parcels?select=title,stage_dates,updated_at&status=eq.arrived&updated_at=gte.' + encodeURIComponent(a) + '&limit=300')]);
    if (!Array.isArray(R[0]) || !Array.isArray(R[1])) return null;
    var I = R[0].filter(function (x) { return inR(x.arrived_at); }), E = R[1].filter(function (x) { var s = x.stage_dates; try { if (typeof s === 'string') s = JSON.parse(s); } catch (_) {} return s && s.arrived && inR(s.arrived); });
    var L = I.map(function (x) { return '• شحنة' + (adm ? ' ' + h((globalThis.GMTPoName?GMTPoName.of(x):(x.inv_number||'—'))) : '') + ' · ' + (Number(x.total_qty) || 0) + ' قطعة'; }).concat(E.map(function (x) { return '• ' + h(x.title) + ' (أوروبا)'; }));
    return (L.length ? '📬 وصل ' + h(P.t) + ':<br>' + L.slice(0, 10).join('<br>') + (L.length > 10 ? '<br>… و' + (L.length - 10) + ' كمان' : '') : '📬 ما في شحنة مسجّلة إنها وصلت ' + h(P.t) + '.') + '<br><span style="font-size:11px;color:#526077">⚡ من المشتريات و«شحناتي بأوروبا» — بلا استهلاك رصيد</span>';
  }
  /* ═══ (BRAIN-F31 · seq 2629) أسئلة شغل يوميّة كانت بلا جواب محلّي (٧٥ سؤال على بيانات المحلّ، قراءة بس) ═══ */
  var FT = function (t) { return '<br><span style="font-size:11px;color:#526077">⚡ ' + t + ' — بلا استهلاك رصيد</span>'; };
  var BR_CUT = /^(?:و|ل)?(?:بال|عال|لل|ال|ب|ل|ع)(?=[\u0600-\u06FF]{3,})/;
  async function localBranches() {
    var L = await q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true'); if (!Array.isArray(L)) return null;
    try { if (global.GMTTransit && GMTTransit.filterOut) L = GMTTransit.filterOut(L, function (x) { return x.key_name; }); } catch (_) {}
    return L.filter(function (b) { return !/^(china|germany)$/.test(b.key_name); }).map(function (b) { return { key: b.key_name, name: b.display_name || b.key_name, n: kbNorm(b.display_name).replace(/^ال/, '') }; });
  }
  /* «بدرعا» · «فرع حلب» · «بالفاخوري» ⇐ الفرع، والجملة بلاه */
  function branchIn(n, B) {
    var br = null, rest = n.split(' ').filter(function (w) { if (/^(ال|ب|بال)?فرع$/.test(w)) return false; var x = w.replace(BR_CUT, ''), hit = B.filter(function (b) { return b.n === x || b.n === w; })[0]; if (hit && !br) { br = hit; return false; } return true; }).join(' ');
    return { br: br, rest: rest };
  }
  function todayP() { return { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null }; }
  function dmy(d) { return d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''; }
  async function opsAnswer(qn) {
    var n = kbNorm(latinNum(qn)).replace(/^(طيب|طب|يعني|هلق|بدي اعرف|قلي|خبرني) /, ''), adm = isAdm(), m; if (n.length > 90) return null;
    var OWN = '🔒 هاد السؤال للإدارة. عن فرعك فيك تسألني: «كم بعنا اليوم» · «شو الأوردرات المعلقة».';
    /* ① رصيد فرع: «كم قطعة عنا بحلب» */
    if (/^(كم|قديش|عدد) (ال)?(قطعه|قطع|منتج|منتجات|بضاعه)( .*)?$/.test(n) && !/طريق|بعنا|انباع|اشتر|وصل|بيع/.test(n)) {
      var B = await localBranches(), g = B && branchIn(n, B);
      if (g && g.br && g.rest.split(' ').every(function (w) { return /^(كم|قديش|عدد|ال)?(قطعه|قطع|منتج|منتجات|بضاعه)?$|^(في|عنا|عندنا|عندي|عندك|موجود|موجوده|بالمحل|بالمخزون|هلق|كلها)$/.test(w); })) {
        var ps = await qAll('products?select=id,' + g.br.key + '&' + g.br.key + '=gt.0&order=id.asc'); if (!ps) return null;
        return '🏪 ' + h(g.br.name) + ': <b>' + ps.reduce(function (t, p) { return t + (Number(p[g.br.key]) || 0); }, 0) + ' قطعة</b> من <b>' + ps.length + '</b> منتج.<br><a href="inventory.html" style="font-weight:900">فتح الجرد</a>' + FT('من الجرد مباشرةً');
      }
    }
    /* ② مبيعات فرع بعينه لفترة */
    if (/(^| )(مبيعات|بعنا|باع|انباع|باعت|المبيعات)( |$)/.test(n) && !/ربح|ارباح|مين|موظف|زبون|اكتر|اكثر/.test(n)) {
      var B2 = await localBranches(), g2 = B2 && branchIn(n, B2);
      if (g2 && g2.br && g2.rest.split(' ').every(function (w) { return BIZ_W.test(w) || /^(باع|باعت|انباع|عنا|انباعت)$/.test(w); })) {
        if (!adm) { var mb = await myBranch(); if (!mb || mb.key !== g2.br.key) return '🔒 مبيعات الفروع التانية للإدارة. مبيعات فرعك: «كم بعنا اليوم».'; }
        var P2 = periodOf(g2.rest) || todayP(), S2 = await periodSales(P2, { key: g2.br.key, name: g2.br.name }); if (!S2) return null;
        return 'مبيعات ' + h(g2.br.name) + ' ' + h(P2.t) + ': <b dir="ltr">$' + S2.total.toFixed(2) + '</b> · ' + S2.inv + ' فاتورة · ' + S2.ord + ' أوردر' + FT('من الفواتير والأوردرات مباشرةً');
      }
    }
    /* ③ مين باع أكتر (الاسم المكتوب على الفاتورة) */
    if (/(مين|شو|اكتر|اكثر|احسن|افضل) .*(موظف|بياع|بايع|كاشير)/.test(n) && /(باع|بيع|مبيع)/.test(n)) {
      if (!adm) return OWN;
      var P3 = periodOf(n) || (/اليوم/.test(n) ? todayP() : periodOf('هالشهر')), I3 = await qAll('invoices?select=total,cashier_name,customer_name&created_at=gte.' + encodeURIComponent(P3.a.toISOString()) + (P3.b ? '&created_at=lt.' + encodeURIComponent(P3.b.toISOString()) : '') + '&order=id.asc'); if (!I3) return null;
      var C3 = {}; I3.forEach(function (x) { if (String(x.customer_name || '').startsWith('[تدريب]')) return; var k = String(x.cashier_name || 'بلا اسم').trim(), c = C3[k] = C3[k] || { n: k, t: 0, c: 0 }; c.t += Number(x.total) || 0; c.c++; });
      var L3 = Object.keys(C3).map(function (k) { return C3[k]; }).sort(function (a, b) { return b.t - a.t; });
      return L3.length ? '👤 مين باع أكتر ' + h(P3.t) + ':' + L3.slice(0, 8).map(function (x, i) { return '<br>' + (i + 1) + '. <b>' + h(x.n) + '</b> — <b dir="ltr">$' + x.t.toFixed(2) + '</b> · ' + x.c + ' فاتورة'; }).join('') + FT('من فواتير البيع (بلا الأوردرات)') : '👤 ما في فواتير ' + h(P3.t) + '.' + FT('من فواتير البيع');
    }
    /* ④ عدد الفواتير · آخر فاتورة بيع · عدد الزباين */
    if ((m = /^(كم|عدد|قديش) (ال)?(فاتوره|فواتير)( بيع| المبيع)?( عملنا| انعمل| انعملت| طلعنا| كتبنا| في| عنا)?( .+)?$/.exec(n)) && (!m[6] || periodOf(m[6]) || /^ (اليوم|هلق)$/.test(m[6]))) {
      var P4 = periodOf(n) || todayP(), me4 = adm ? null : await myBranch(); if (!adm && !me4) return null; var S4 = await periodSales(P4, me4); if (!S4) return null;
      return '🧾 ' + (me4 ? 'فواتير فرعك ' : 'فواتير البيع ') + h(P4.t) + ': <b>' + S4.inv + '</b>' + (S4.ord ? ' · وكمان ' + S4.ord + ' أوردر' : '') + FT('من الفواتير مباشرةً');
    }
    if (/^(شو |ايش |وين |كم )?(كانت |هي )?(اخر|احدث) (فاتوره|بيعه|فاتورة) ?(بيع|مبيع|بعناها|عملناها)?$/.test(n) && !/شراء/.test(n)) {
      var me5 = adm ? null : await myBranch(); if (!adm && !me5) return null;
      var I5 = await q('MAIN', 'invoices?select=inv_number,invoice_number,branch_name,total,created_at,cashier_name,customer_name' + (me5 ? '&branch_key=eq.' + encodeURIComponent(me5.key) : '') + '&order=created_at.desc&limit=10'); if (!Array.isArray(I5)) return null;
      var x5 = I5.filter(function (x) { return !String(x.customer_name || '').startsWith('[تدريب]'); })[0]; if (!x5) return '🧾 ما في فواتير بيع لسّا.' + FT('من الفواتير مباشرةً');
      return '🧾 آخر فاتورة بيع: <b>' + h(x5.inv_number || x5.invoice_number || '—') + '</b> · ' + h(x5.branch_name || '') + '<br><b dir="ltr">$' + (Number(x5.total) || 0).toFixed(2) + '</b> · ' + new Date(x5.created_at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + (x5.cashier_name ? ' · ' + h(x5.cashier_name) : '') + FT('من الفواتير مباشرةً');
    }
    if (/^(كم|عدد|قديش) (ال)?(زبون|زباين|زبائن|عميل|عملاء)( عنا| عندنا| مسجل| مسجلين| صار عنا)?$/.test(n)) {
      if (!adm) return '🔒 قائمة الزبائن للإدارة. زبائن فرعك من ☰ بنقطة البيع.';
      var C6 = await qAll('gmt_customers?select=id&order=id.asc'); return C6 ? '👥 عنّا <b>' + C6.length + '</b> زبون مسجّل.' + FT('من سجلّ الزبائن مباشرةً') : null;
    }
    /* ⑤ آخر فاتورة شراء */
    if (/^(شو |ايش )?(كانت |هي )?(اخر|احدث) (فاتوره|فاتورة|عمليه|طلبيه) (شراء|شرا|مشتريات|اشتريناها)$|^(شو )?اخر شي اشتريناه?$/.test(n)) {
      if (!adm) return '🔒 فواتير الشراء للإدارة.';
      var P7 = await q('MAIN', 'import_log?select=inv_number,inv_type,supplier,supplier_inv,inv_date,created_at,total_qty,total_amount,currency,status&order=created_at.desc&limit=3'); if (!Array.isArray(P7) || !P7.length) return null;
      return '🛒 آخر فواتير الشراء:' + P7.map(function (x) { return '<br>• <b>' + h((globalThis.GMTPoName?GMTPoName.of(x):(x.inv_number||'—'))) + '</b>' + ' · ' + (Number(x.total_qty) || 0) + ' قطعة · ' + (x.status === 'arrived' ? 'وصلت' : 'عالطريق'); }).join('') + '<br><a href="purchase.html" style="font-weight:900">فتح المشتريات</a>' + FT('من فواتير الشراء مباشرةً');
    }
    /* ⑥ «إيمتى بتوصل شحنة الصين» · «وين صارت بضاعة أوروبا» ⇐ الفواتير المفتوحة وتاريخ الوصول المتوقّع */
    if (/(شحنه|شحنات|بضاعه|طلبيه)/.test(n) && (m = /(صين|المانيا|اوروبا|اوربا)/.exec(n)) && /^(وين|ايمتي|ايمت|امتي|متي|شو صار|شو وضع|شو حاله|وصلت|كم يوم)/.test(n) && !/\d{5,}/.test(n)) {
      var cn = m[1] === 'صين', I8 = await q('MAIN', 'import_log?select=inv_number,inv_type,supplier,supplier_inv,inv_date,eta_date,total_qty,shipping_company&status=eq.transit&inv_type=eq.' + (cn ? 'china' : 'germany') + '&order=inv_date.asc&limit=30'); if (!Array.isArray(I8)) return null;
      var td = new Date(new Date().setHours(0, 0, 0, 0)), W8 = cn ? 'الصين' : 'أوروبا';
      return I8.length ? '🚚 شحنات ' + W8 + ' اللي لسّا ما وصلت: <b>' + I8.length + '</b>' + I8.map(function (x) { var e = x.eta_date ? new Date(String(x.eta_date).slice(0, 10) + 'T00:00:00') : null, dd = e ? Math.round((e - td) / 864e5) : 0;
        return '<br>• ' + (adm ? '<b>' + h((globalThis.GMTPoName?GMTPoName.of(x):(x.inv_number||'—'))) + '</b> · ' : '') + (Number(x.total_qty) || 0) + ' قطعة · ' + (e ? 'الوصول المتوقّع <b>' + dmy(x.eta_date) + '</b>' + (dd > 0 ? ' (بعد ' + dd + ' يوم)' : dd < 0 ? ' (تأخّرت ' + -dd + ' يوم)' : ' (اليوم)') : 'ما انكتب تاريخ وصول') + (x.shipping_company ? ' · ' + h(x.shipping_company) : ''); }).join('') + (adm ? '<br><a href="purchase.html" style="font-weight:900">فتح المشتريات</a>' : '') + FT('من فواتير الشراء المفتوحة') : '🚚 ما في شحنة مفتوحة من ' + W8 + ' هلّق.' + FT('من فواتير الشراء المفتوحة');
    }
    if (adm && /^(كم|قديش|شو) (ال)?(طرد|طرود)( .*)?(لسا|لسه|باقي|بالطريق|عالطريق|المانيا|اوروبا)/.test(n) && !/\d{3,}/.test(n)) {
      var E9 = await q('MAIN', 'gmt_eu_parcels?select=title,status&status=not.in.(arrived,cancelled)&order=bought_at.desc&limit=400'); if (!Array.isArray(E9)) return null;
      return '📦 طرود أوروبا اللي لسّا ما وصلت: <b>' + E9.length + '</b>' + E9.slice(0, 12).map(function (x) { return '<br>• ' + h(x.title || '—'); }).join('') + (E9.length > 12 ? '<br>… و' + (E9.length - 12) + ' غيرهم' : '') + '<br><a href="purchase.html?eu=1" style="font-weight:900">شحناتي بأوروبا</a>' + FT('من «شحناتي بأوروبا»');
    }
    /* ⑦ أوردرات انشحنت بلا رقم تتبّع · كم انشحن بفترة */
    if (/(اوردر|طلبي)/.test(n) && /(بدون|بلا|من دون|ما ال[هو]\S*|ما عليه\S*|ناقص\S*) (رقم )?(ال)?(تتبع|شحن)/.test(n) || /(اوردر|طلبي)/.test(n) && /(^| )(شحنا|انشحن|انشحنت|شحنتو)( |$)/.test(n) && !/ما انشحن|كيف/.test(n) && /^(كم|قديش|شو|عدد)/.test(n)) {
      var noT = /تتبع|بدون|بلا/.test(n), P10 = noT ? null : periodOf(n) || todayP(), me10 = adm ? null : await myBranch(); if (!adm && !me10) return null;
      var O10 = await qAll('gmt_orders?select=id,name,status,branch,prepared_branch,shipped_at,tracking_number,is_deleted' + (noT ? '&status=eq.shipped' : '&shipped_at=gte.' + encodeURIComponent(P10.a.toISOString())) + '&order=shipped_at.desc'); if (!O10) return null;
      O10 = O10.filter(function (o) { return !o.is_deleted && (!me10 || [me10.key, me10.name].indexOf(o.prepared_branch || o.branch) >= 0) && (noT ? !String(o.tracking_number || '').trim() : !P10.b || new Date(o.shipped_at) < P10.b); });
      return '📦 ' + (noT ? 'أوردرات انشحنت وما إلها رقم تتبّع' : 'أوردرات انشحنت ' + h(P10.t)) + (me10 ? ' (فرعك)' : '') + ': <b>' + O10.length + '</b>' + O10.slice(0, 10).map(function (o) { return '<br>• <b>' + h(o.name || '—') + '</b>' + (me10 ? '' : ' · ' + h(o.branch || '—')); }).join('') + (O10.length > 10 ? '<br>… و' + (O10.length - 10) + ' غيرهم' : '') + '<br><a href="orders.html" style="font-weight:900">فتح الأوردرات</a>' + FT('من الأوردرات مباشرةً');
    }
    /* ⑧ أغلى/أرخص شي عنّا (بلا نوع — مع نوع إله جوابه) */
    if ((m = /^(شو |ايش )?(هو )?(اغلي|ارخص) (منتج|شي|قطعه)( موجود| متوفر)?( عنا| عندنا| عندك| بالمحل)?$/.exec(n))) {
      var B11 = await localBranches(); if (!B11) return null;
      var A11 = await qAll('products?select=id,name,price,' + B11.map(function (b) { return b.key; }).join(',') + '&price=gt.0&order=price.' + (m[3] === 'اغلي' ? 'desc' : 'asc') + ',id.asc'); if (!A11) return null;
      var L11 = A11.filter(function (p) { return B11.some(function (b) { return Number(p[b.key]) > 0; }); }).slice(0, 5); if (!L11.length) return null;
      return (m[3] === 'اغلي' ? '⬆️ أغلى' : '⬇️ أرخص') + ' شي متوفّر عنّا:' + L11.map(function (p, i) { return '<br>' + (i + 1) + '. <b>' + h(p.name) + '</b> — <b dir="ltr">$' + (Number(p.price) || 0) + '</b>'; }).join('') + FT('سعر المبيع من الجرد مباشرةً');
    }
    /* ⑨ السعر بالليرة */
    if ((m = sypQ(qn))) {
      var SR = await loadSources(), sl = SR && SR.fromQuestion(/سعر|بكم|بقديش|قديش/.test(kbNorm(m)) ? m : 'سعر ' + m), FX = global.GMTFx; if (!sl || !(sl.terms.length || sl.kind) || !FX || !FX.money || !SR.searchProducts) return null;
      try { if (FX.ready) await Promise.race([Promise.resolve(typeof FX.ready === 'function' ? FX.ready() : FX.ready), new Promise(function (ok) { setTimeout(ok, 2500); })]); if (FX.units) await FX.units(); } catch (_) {}
      var rt = Number((FX.state() || {}).rate) || 0; if (!rt) return null;                          /* ما في سعر صرف معتمد ⇒ ما منخترع */
      var L12 = ((await SR.searchProducts(sl, srcCtx())) || []).filter(function (p) { return Number(p.price) > 0; }); if (!L12.length) return null;
      return '💱 السعر بالليرة:' + L12.slice(0, 6).map(function (p) { return '<br>• <b>' + h(p.name) + '</b> — <b>' + h(FX.money(p.price, { cur: 'syp', pid: p.id })) + '</b> <span dir="ltr">($' + (Number(p.price) || 0) + ')</span>'; }).join('') + (L12.length > 6 ? '<br>… و' + (L12.length - 6) + ' غيرهم' : '') + FT('سعر المبيع على سعر الصرف المعتمد ' + rt);
    }
    return null;
  }
  /* «كم سعر neo 2 بالسوري» ⇒ السؤال بلا كلمة العملة، أو null */
  function sypQ(qn) {
    var s = String(qn || ''); if (!/(^|\s)(بالسوري|سوري|بالليرة|بالليره|بليرة|ليرة سورية|ليره سوريه|بالعملة السورية)(?=\s|$|[؟?])/.test(s) || !/(سعر|بكم|بقديش|قدي?ش|كم)/.test(s) || /(صرف|دولار|مصار|صندوق|مبيع|بعنا|دين|ديون|فاتور|كيف)/.test(s)) return null;
    s = s.replace(/(^|\s)(بالسوري|بالليرة|بالليره|بليرة|ليرة سورية|ليره سوريه|بالعملة السورية|سوري)(?=\s|$|[؟?])/g, '$1').replace(/\s+/g, ' ').trim(); return s || null;
  }
  async function bizAnswer(qn) {
    if (trackIntent(qn)) { var tka = await trackAnswer(qn); if (tka) return tka; }
    if (warrantyIntent(qn)) { var wa = await warrantyAnswer(qn); if (wa) return wa; }
    try { var opA = await opsAnswer(qn); if (opA) return opA; } catch (e0) { try { console.warn('[GMTBrain] ops', e0); } catch (_) {} }
    var n = kbNorm(latinNum(qn)), adm = isAdm(); if (n.length > 120 || /^(كيف|شلون|وين|ليش|اكتب)( |$)/.test(n)) return null;
    var profit = /(^| )(ال|ب|و)?(ربح|ربحنا|ربحت|ارباح|ارباحنا|مربح|خسرنا|خساره|خسائر)( |$)/.test(n);
    if (!adm && (profit || /سعر ال?جمله|بال?جمله|صندوق الاداره|راس المال|رواتب|مصاريف الشركه|ديون الشركه|دين المورد|ديون المورد/.test(n)))
      return '🔒 هاد السؤال للإدارة. بقدر أجاوبك عن سعر المبيع، والمتوفّر بالفروع، ومبيعات فرعك، وصندوقك وربحك.';
    if (adm) try { var IN = await loadIntel(); if (IN && IN.intent(qn)) { var iA = await IN.answer(qn, { get: qAll, h: h, period: periodOf, products: async function (nm) { var SS = await loadSources(); var sl = SS && SS.fromQuestion && SS.fromQuestion('كم عنا ' + nm); return sl && SS.searchProducts ? SS.searchProducts(sl, srcCtx()) : null; } }); if (iA) return iA; } } catch (e1) { try { console.warn('[GMTBrain] intel', e1); } catch (_) {} }
    if (/اوردر|طلبي/.test(n)) return ordersList(n);
    var LOG = '<a href="sales_log.html" style="font-weight:900">سجل المبيعات</a>';
    if (/(^| )(مين|اكتر زبون|اكثر زبون|احسن زبون)( |$)/.test(n) && /(اشتري|زبون|زباين)/.test(n) && !/مورد|موظف|دفع|عليه|دين/.test(n)) return adm ? '👤 افتح ' + LOG + ' ⇐ تبويب «الزبائن»: مرتّبين مين اشترى أكتر وقدّيش ربحنا منه، واكبس على أيّ منتج بتشوف مين اشتراه.' : '🔒 قائمة الزبائن للإدارة. زبائن فرعك من ☰ بنقطة البيع.';
    if (/(ما عم|ما|مو) (ت|ي|ب)?(نباع|تنباع|ينباع|بينباع|بتنباع|انباع|انباعت|عم تنباع)|راكد/.test(n) && /بضاع|منتج|قطع|شي|راكد/.test(n)) return adm ? '🐢 البضاعة الراكدة لكلّ فرع: من <a href="pos.html" style="font-weight:900">نقطة البيع</a> ⇐ ☰ ⇐ تقرير المنتجات ⇐ «الراكد».' : '🐢 ☰ ⇐ تقرير المنتجات ⇐ «الراكد»: بيعطيك البضاعة الموجودة بفرعك وما انباعت بالفترة اللي بتختارها.';
    if (/^(شو|ايش|كم|في شي|في) (ال)?(شحنه |شحنات |بضاعه |شي )?(وصل|وصلت|وصلنا|وصلو|وصلوا)( لعنا| شحنات| شحنه| بضاعه| شي)?( اليوم| هلق| مبارح| امبارح| هالاسبوع| هالشهر)?$/.test(n)) return arrivedAnswer(n, adm);
    if (/(قيمه|كلفه) (ال)?(مخزون|بضاعه)/.test(n)) return adm ? '📦 قيمة البضاعة بالكلفة: <a href="admin_pos.html?tab=accounting" style="font-weight:900">المحاسبة</a> ⇐ «السجلّ المالي الكامل» (ما لنا وما علينا).' : '🔒 هاد السؤال للإدارة.';
    if (/(اكتر|اكثر|اعلي) (شي |منتج |منتجات |قطعه )?(انباع|مبيع|مبيعا|بعنا|بينباع|عم ينباع)|(شو|ايش) (اكتر|اكثر) (شي|منتج).*(انباع|بعنا|مبيع|بينباع)/.test(n)) return topSold(n);
    if (/(^| )(ال)?(مصاريف|مصروف|مصروفات)( |$)|(^| )صرفنا( |$)/.test(n) && !/سجل|بسجل|كيف|ضيف/.test(n)) return adm ? expAnswer(n) : '🔒 مجموع المصاريف للإدارة. مصاريف صندوقك بتشوفها من ☰ ⇐ «فرعي» ⇐ «الصندوق».';
    var sale = /(^| )(ال|و)?(مبيعات|مبيعاتنا|مبيعاتي|مبيوع|بعنا|بعت|انباع|انباعت|انباعو)( |$)/.test(n); if (!sale && !profit) return null;
    var rest = n.split(' ').filter(function (w) { return !BIZ_W.test(w); });
    if (rest.length) return (sale && !profit) ? await soldAnswer(qn, n) : null;
    var P = periodOf(n); if (!P) { if (!profit || /اليوم/.test(n)) return null; P = periodOf('هالشهر'); }
    var me = null; if (!adm) { me = await myBranch(); if (!me) return '🔒 ما قدرت أعرف فرعك — ادخل بحسابك وارجع اسألني.'; }
    var S = await periodSales(P, me); if (!S) return null;
    return (me ? 'مبيعات فرعك ' : 'مبيعات كلّ الفروع ') + h(P.t) + ': <b dir="ltr">$' + S.total.toFixed(2) + '</b> · ' + S.inv + ' فاتورة · ' + S.ord + ' أوردر' +
      (profit ? '<br>📈 الربح (بعد كلفة كلّ قطعة): <a href="sales_log.html" style="font-weight:900">سجل المبيعات والأرباح</a> ⇐ «مقارنة الشهور»' : '') +
      '<br><span style="font-size:11px;color:#526077">⚡ من الفواتير والأوردرات مباشرةً — ' + (me ? '' : 'نفس رقم <a href="sales_log.html">سجل المبيعات</a> · ') + 'بلا استهلاك رصيد</span>';
  }
  var WH_ORD = /^\s*(?:وين|فين)\s+(?:اوردر|أوردر|طلبي[ةه]|طلب)\s+(?!جديد|جديدة|بعمل|فيني|بشوف)[^\s؟?]{2,}/;   /* «وين أوردر محمد» ⇐ الأوردر مو صفحة */
  async function localAnswer(question) {
    var qn = normDigits(String(question || ''));   /* (BRAIN-X02) */
    qn = tidyQ(qn);
    try { var sm = smallAnswer(qn); if (sm) return sm; } catch (_) {}
    try { var bz = await bizAnswer(qn); if (bz) return bz; } catch (_) {}
    /* (BRAIN-F21/F22) أسعار الشراء وحساب الفرع/العمولات ⇐ قبل «كم … بالمشتريات» (عدد) وقبل العقل الخارجي */
    if (buyPriceIntent(qn)) { try { var ba = await buyAnswer(qn); if (ba) return ba; } catch (e1) { try { console.warn('[GMTBrain] buy', e1); } catch (_) {} } }
    if (qn.length <= 200) { try { var ac = /عمول|رباحي|ربحي|حساب|صندوق|كشف|بذم|إله|اله|إلي|الي|عليه|معه|مرح|حو[ّ]?ل/.test(qn) ? await acctAnswer(qn) : null; if (ac) return ac; } catch (_) {} }
    /* (19 ك1) سؤال عدد بالمشتريات/الشحنات ⇒ من الشحنات الأوروبية قبل المخزون */
    if (purchIntent(qn)) { try { var pa = await purchAnswer(qn); if (pa) return pa; } catch (_) {} }
    /* (B1977 · مراجعة سجلّ العقل 16 ك1) أغلاط اتكرّرت بالسجلّ ⇒ ردود محلّية صحيحة بدل ما يروح السؤال للعقل الخارجي يتخبّط: */
    /* ① نصّ جاهز من زرّ مقترح ما انكتب مكانه شي ⇒ «(اكتب اسمه … بدل هالجملة)» (٣ مرّات بالسجلّ: #5 #11 #40) */
    if (/بدل هالجملة/.test(qn)) return '✍️ الجملة اللي ضغطتها هي <b>قالب</b>: امسح ما بين القوسين واكتب مكانه اسم المنتج (أو الباركود) أو المواصفات، وبعدين ارسل.<br><span style="font-size:11px;color:#526077">⚡ تنبيه فوريّ — بلا استهلاك رصيد</span>';
    /* ② رسالة طويلة (تعليمات/نصّ ملصوق) ما بتنفع للمطابقة المحلّية — كانت «6$» جوّا نصّ طويل بتطلّع اقتراح إضاءة (#13) ⇒ للعقل مباشرةً */
    if (qn.length > 350) return null;
    /* ③ سؤال عن طبيعة العقل: ذكاء اصطناعي ولا ردود تلقائية؟ (#35 #36 جاوب بتناقض) */
    if (/(ذكاء\s*اصطناعي|ردود\s*تلقائي|روبوت|chat\s*gpt|\bai\b)/i.test(qn) && /(انت|أنت|إنت|هل|ولا)/.test(qn) || /(ليش|ليه|لماذا).*(ماعندك|ما عندك|مافيك|ما فيك).*(ذكاء|ذكي)/.test(qn))
      return '🧠 جوابي نوعين: <b>فوري من بيانات النظام</b> (مخزون · أسعار · أوردرات · شرح الأدوات) بلا ذكاء اصطناعي — و<b>الأسئلة التانية بتروح لنموذج ذكاء اصطناعي</b> بياخد معلوماته من النظام نفسه. وكلّ ما تصحّحلي جواب غلط بتتسجّل ومنتدرّب عليه.<br><span style="font-size:11px;color:#526077">⚡ جواب ثابت — بلا استهلاك رصيد</span>';
    /* ④ «وين وصل / شو الحالة» بلا اسم ولا رقم ⇒ نسأل أوردر مين (كان يقول «خارج نطاقي» #29) */
    if (/^\s*(?:طيب[\s.،]+)?(وين وصل|وين صار|شو (?:صار|وصل)|شو الحالة|وين الأوردر|وين الاوردر|وين الطلب)(?:\s+(?:شو\s+)?(?:الحالة|الأوردر|الاوردر|الطلب))?\s*[؟?]*\s*$/.test(qn))
      return '📦 أوردر مين؟ اكتب <b>اسم الزبون</b> أو <b>رقم هاتفه</b> أو <b>رقم التتبّع</b> وبقلّك وين وصل وشو حالته.<br><span style="font-size:11px;color:#526077">⚡ تنبيه فوريّ — بلا استهلاك رصيد</span>';
    /* (BRAIN-D06) شرح طابعة الملصقات الصغيرة — «من وين جرّب/اطبع تجربة» كانت تاخد جواب ورقة A4 للأوردرات (#44 #45) */
    if (labelPrinterQ(qn)) return LABEL_PRINTER + '<br><span style="font-size:11px;color:#526077">⚡ من دليل النظام — بلا استهلاك رصيد</span>';
    if (transferQ(qn)) return transferHelp();
    /* (BRAIN-D06) سؤال عن منتج/مبيعات/أفريج/نواقص حدا ⇒ من بيانات النظام، قبل الترشيح («كم 250d مع عدسة» كانت تطلّع أغطية عدسات) */
    var SR = await loadSources(), sl = SR ? SR.fromQuestion(qn) : null, srcMiss = false;
    if (sl && !(sl.bare && /واط|وات|ميجا|انش|إنش/.test(qn))) {
      var ra = await SR.answer(sl, srcCtx());
      /* بطارية/شاحن/كفر لموديل ما اسمه مكتوب عليها ⇐ من عمود التوافق قبل «ما في» */
      if (ra && ra.empty && sl.kind && sl.kind !== 'camera' && /\d/.test(sl.product || '')) { try { var cm0 = await compatAnswer('شو بيركب على ' + sl.product + ' ' + ((SR.KINDS || {})[sl.kind] || '')); var lb = (/«([^»]*)»/.exec(cm0 || '') || [])[1] || ''; if (cm0 && /\$|متوفّر/.test(cm0) && (sl.product.match(/\d+/g) || []).every(function (d) { return new RegExp('(^|\\D)' + d + '(\\D|$)').test(lb); })) return cm0;   /* «neo 2» مو «neo» */ } catch (_) {} }
      if (ra && ra.html && (!ra.empty || ra.need || ra.facts.found === 0 && (!sl.bare || sl.kind && /\d/.test(sl.product || '')) && /[a-z0-9]/i.test(sl.product || '') || sl.intent === 'shortage' || sl.intent === 'average')) return ra.html;
      srcMiss = !!(ra && ra.empty);
    }
    if (shortageIntent(qn)) {
      try { var sh0 = await shortageAnswer(); if (sh0) return sh0; } catch (_) {}
    }
    /* (BRAIN-D01) سؤال توافق (بلا ميزانية/زبون) ⇐ من عمود التوافق قبل الترشيح */
    if (compatIntent(qn) && !/زبون|ميزاني|دولار|\$|واط|رخيص|أرخص/.test(qn)) {
      try { var cmp = await compatAnswer(qn); if (cmp) return cmp; } catch (_) {}
    }
    /* (TASK-B0552) ترشيح لزبون ⇒ جواب فوري تفاعلي من الجرد (قبل العقل الخارجي) — «🧠 بالتفصيل» بيبعت للعقل إذا بدّك */
    if (isAdvise(qn) && !/^(كيف|شلون|وين)(?=\s|$)/.test(qn.trim())) {
      try {
        var q2 = qn;
        var adv = await adviseCandidates(q2);
        if (adv && (adv.rows.length || adv.groups.length)) {
          if (/بس المتوفّر/.test(q2)) adv.rows = adv.rows.filter(function (r) { return r.stock > 0; });
          if (/أرخص/.test(q2)) adv.rows.sort(function (a, b) { return a.price - b.price; });
          if (/أقوى/.test(q2)) adv.rows.sort(function (a, b) { return (b.watt || 0) - (a.watt || 0); });
          return adviseHTML(q2, adv) + '<div style="font-size:11px;color:#526077;margin-top:6px">⚡ من الجرد مباشرةً — بلا استهلاك رصيد</div>';
        }
      } catch (_) {}
    }
    if (/^(كيف|شلون|وين بلاقي|من وين|كيفية|شو بعمل|شو أعمل|شو اعمل)/.test(qn.trim()) || /كيف (اعمل|أعمل|بعمل|بسجّل|بسجل|بطبع|بغيّر)/.test(qn) || /^(ليش|شو بي)/.test(qn.trim()) && /صندوق/.test(qn)) {
      for (var fi = 0; fi < FAQ.length; fi++) if (FAQ[fi][0].test(qn)) return FAQ[fi][1] + '<br><span style="font-size:11px;color:#526077">⚡ من دليل النظام — بلا استهلاك رصيد</span>';
    }
    /* (TASK-B0546 · seq B1077 «وين بحس بعمل عرض سعر» ⇒ «ما لقيت هالمعلومة») سؤال «وين/كيف أعمل…» ⇒ أدوات النظام من سجلّها فوراً */
    if ((/(^|\s)(وين|فين|منين|كيف|شلون|باي صفحه|بأي صفحة|من وين)(\s|$)/.test(qn) || /^(بدي|بدّي|بدنا|بدو)\s+(اعمل|أعمل|نعمل|افتح|أفتح|سجل|سجّل|انشئ|أنشئ|ضيف|اطبع|أطبع|شوف|اشوف)(\s|$)/.test(qn.trim())) && !/وين (?:وصل|صار)|شو صار/.test(qn) && !WH_ORD.test(qn) && global.GMTTools && GMTTools.match) {   /* (B0553) «بدي أعمل…» = طلب صفحة كمان */
      var rl = 'staff'; try { rl = global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin() ? 'admin' : 'staff'; } catch (_) {}
      var tl = GMTTools.match(qn, rl).slice(0, 3);
      if (tl.length) return '📍 ' + (tl.length > 1 ? 'لقيتلك هالأدوات:' : 'من هون:') + '<br>' + tl.map(function (x) {
        return '• <a href="' + h(x.f) + '" style="font-weight:900">' + h(x.t) + '</a> — ' + h(x.d || '');
      }).join('<br>') + '<br><span style="font-size:11px;color:#526077">⚡ من سجلّ أدوات النظام — بلا استهلاك رصيد · وزرّ 🔎 فوق بيلاقي أيّ أداة أو إعداد</span>';
    }
    if (/(وين وصل|وين صار|شو صار ب|حالة|تتبع|تتبّع).*(اوردر|أوردر|طلب|شحن)|(اوردر|أوردر) (فلان|الزبون)/.test(qn) || WH_ORD.test(qn)) {
      var ws = (searchTerm(qn) || []).filter(function (t) { return !/^(وصل|صار|حالة|تتبع|تتبّع|ب?اوردر|ب?أوردر|ب?طلب|شحنة|الزبون)$/.test(t); });
      var key = ws.sort(function (x, y) { return y.length - x.length; })[0];
      /* الاسم كامل متل ما انكتب بعد «أوردر/طلب» — searchTerm بيقصّ الأسماء المركّبة («ابو محمد» ⇐ «ابو») */
      var who = ((qn.match(/(?:اوردر|أوردر|طلبي[ةه]|طلب)\s+(?:ال?زبون\s+|تبع\s+|باسم\s+)*([^؟?!.,،]+)/) || [])[1] || '').replace(/\s+(?:هلق|هلأ|اليوم|لو سمحت)\s*$/, '').trim();
      if (key && SR) {
        var ordR = await SR.answer({ intent: 'order', customer: /^\d{4,}$/.test(key) ? null : who || ws.slice().sort(function (x, y) { return qn.indexOf(x) - qn.indexOf(y); }).join(' '), orderNo: /^\d{4,}$/.test(key) ? key : null }, srcCtx());
        if (ordR && (!ordR.empty || /(اوردر|أوردر|طلب)(\s|$)/.test(qn))) return ordR.html;   /* ما في أوردر بهالاسم ⇒ بيقولها بدل ما يروح للذكاء */
      }
    }
    /* (seq A1762 «كم عندنا dji mini 4k ؟» ⇐ «ما لقيت هالمعلومة بالسياق») «عندنا/عندك/عندكن/متوفّر/في عنا» ما كانت محسوبة سؤال مخزون
       ⇐ السؤال راح للعقل العامّ بلا بيانات. هلّق كلّ صيغ «كم عندنا/في عنا/شو باقي» ⇐ من المنتجات مباشرةً */
    var stockTest = function (qn) { return /(كم|قدي?ش|شو)\s*(باقي|بقي|في|موجود|عندي|عنا|عندنا|عندك|عندكن|عندكم|متوفر|متوفّر|ضايل|ضل|ضلّ)/.test(qn) || /^\s*مخزون\s+\S/.test(qn) || /(في عنا|في عندنا|عنا منه|عندنا منه)/.test(qn) || /^\s*(كم|قدي?ش)\s.+\s(عنا|عندنا|عندي|عندك|عندكم|باقي|موجود|متوفر|متوفّر)\s*[؟?]?\s*$/.test(qn); };
    /* (B1977) حشو بأوّل السؤال «طيب. كم r100 عنا؟» (#33) وبآخره «… عندنا بالاجمال» (#9) كان يمنع المطابقة */
    var qs0 = qn.replace(/^\s*(?:(?:طيب|طب|يعني|ثم|بعدين|اوكي|أوكي|تمام|يلا|هلق|هلا|ايوا|إيوا|اي|إي)[\s.،,:؟?!]+)+/, '').replace(/\s+(?:بالاجمال|بالإجمال|بالمجموع|اجمالا|إجمالاً|كلها|كلهم|هلق|هلأ|حاليا|حالياً|الان|الآن)\s*([؟?])?\s*$/, '$1');
    var isStock = stockTest(qn) || stockTest(qs0) || stockIntent(qn);   /* «كم mini 4k عنا» (الكلمة بالآخر — صورة المالك ٢) */
    var isPrice = /(سعر|بكم|بقديش)/.test(qn);
    /* (B1977 · #41 #42 «Avata2» / «Dji avata» ⇒ العقل قال «ما عندنا» والمنتجات موجودة) اسم منتج لحاله (≤٤ كلمات بلا سؤال) ⇒ بحث مباشر بالسعر والمخزون والبالطريق */
    var bare = !isStock && !isPrice && qs0.trim().split(/\s+/).length <= 4 && /[A-Za-z0-9\u0600-\u06FF]{3,}/.test(qs0) && !/[؟?]\s*$/.test(qs0) && !/^\s*(كيف|شلون|وين|ليش|ليه|شو|هل|مين|ابحث|دور|اعمل|ساعدني|مرحبا|اهلا|أهلا|شكرا|شكراً|لا|نعم|تمام|اوكي)(\s|$)/.test(qs0);
    if (bare || (!isStock && !isPrice && bareIntent(qn))) { isStock = true; isPrice = true; }
    if (srcMiss) return null;                 /* المصدر دوّر وما لقى */
    if (!isStock && !isPrice) return null;    /* من هون: احتياط إذا ملفّ المصادر ما تحمّل */
    /* searchTerm يعيد مصفوفة كلمات — نبحث بأطولها، ثمّ نُبقي ما يحوي كلّ الكلمات */
    var terms = (searchTerm(qs0) || []).filter(function (t) { return !/^(قدي?ش|سعر|سعره|بكم|بقديش|متوفر|متوفّر|موجود|بقي|باقي|مخزون|كمية|عدد|عندنا|عنا|عندك|عندكن|عندكم|منه|منها|في|كم|شو|قطعة|قطع|قطعه|بالاجمال|بالإجمال|بالمجموع|طيب|طب)$/.test(t); });
    terms = terms.map(stripAl).filter(Boolean);
    if (!terms.length) return null;
    var t0 = terms.slice().sort(function (x, y) { return y.length - x.length; })[0];
    var rows = await q('MAIN', 'products?select=*&name=ilike.*' + encodeURIComponent(t0.replace(/([A-Za-z])(\d)/g, '$1*$2').replace(/(\d)([A-Za-z])/g, '$1*$2')) + '*&limit=300');
    if (!Array.isArray(rows)) return null;
    var nz = normAr;
    rows = rows.filter(function (p) { var n = nz(p.name) + ' ' + nz(p.barcode); return terms.every(function (t) { return n.indexOf(nz(t)) >= 0; }); });
    /* (B1977 · «Avata2» ⇐ منتجاتنا «DJI Avata 2 …» بمسافة) حرف+رقم ملتصقين ⇒ نجرّب بمسافة، وبعدها الحروف لحالها */
    if (!rows.length && terms.length === 1 && /^([A-Za-z]{3,})(\d{1,3})$/.test(terms[0])) {
      var m2 = /^([A-Za-z]{3,})(\d{1,3})$/.exec(terms[0]);
      for (var vi = 0, vv = [m2[1] + ' ' + m2[2], m2[1]]; vi < vv.length && !rows.length; vi++) {
        var r2 = await q('MAIN', 'products?select=*&name=ilike.*' + encodeURIComponent(vv[vi]) + '*&limit=300');
        if (Array.isArray(r2)) rows = r2;
      }
    }
    /* أكتر من ٦ ⇐ كان «null» فبيروح للعقل وبيقول «ما لقيت» — هلّق أوّل ٦ + كم واحد كمان */
    var more = rows.length > 6 ? rows.length - 6 : 0; if (more) rows = rows.slice(0, 6);
    if (!rows.length) {
      /* ولا تطابق حرفي ⇐ البحث التقريبي (INV-F18) قبل ما نستسلم */
      try { if (global.GMTSuggest && GMTSuggest.fuzzyProducts) { var all = await q('MAIN', 'products?select=*&limit=3000'); if (Array.isArray(all)) rows = GMTSuggest.fuzzyProducts(all, terms.join(' ')).slice(0, 6); } } catch (_) {}
      if (!rows.length) return null;
    }
    var brs = await q('MAIN', 'inv_columns?select=key_name,display_name&is_branch=eq.true') || [];
    try { if (global.GMTTransit && GMTTransit.filterOut) brs = GMTTransit.filterOut(brs, function (x) { return x.key_name; }); } catch (_) {}
    var admin = false; try { admin = !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) {}
    var lines = rows.map(function (p) {
      var out = '<b>' + h(p.name) + '</b>';
      if (isPrice || !isStock) out += ' — السعر <b dir="ltr">$' + (Number(p.price) || 0) + '</b>' + (admin && p.wholesale_price ? ' · الجملة $' + p.wholesale_price : '');
      if (isStock) {
        var parts = brs.map(function (br) { var v = Number(p[br.key_name]) || 0; return v ? (h(br.display_name || br.key_name) + ' ' + v) : null; }).filter(Boolean);
        var tot = brs.reduce(function (s, br) { return s + (Number(p[br.key_name]) || 0); }, 0);
        out += '<br>المجموع <b>' + tot + '</b>' + (parts.length ? ' · ' + parts.join(' · ') : ' · غير متوفّر بأيّ فرع');
        var trC = Number(p.china) || 0, trG = Number(p.germany) || 0;   /* (B1977) «غير متوفّر» وهو بالطريق = جواب ناقص */
        if (trC || trG) out += '<br>🚚 بالطريق: ' + (trC ? 'الصين ' + trC : '') + (trC && trG ? ' · ' : '') + (trG ? 'ألمانيا ' + trG : '');
      }
      return out;
    });
    return lines.join('<br><br>') + (more ? '<br><br>… و' + more + ' منتج كمان بنفس الاسم — اكتب الاسم أدقّ' : '') + '<br><span style="font-size:11px;color:#526077">⚡ جوابٌ فوريّ من بيانات النظام — بلا استهلاك رصيد</span>';
  }

  /* ═══ (2026-10-05 ش) البند ١٤٦: «سجلّ معرفةٍ داخلي» — كل جوابٍ من العقل يُحفظ على الجهاز (حتى ٣٠٠)،
     والسؤال نفسه إن تكرّر يُجاب من السجلّ فوراً بلا رصيد (أسئلة البيانات الحيّة مستثناة — قد تتغيّر). ═══ */
  var KB_KEY = 'gmt_brain_kb_v1';
  function kbNorm(q) { return String(q || '').toLowerCase().replace(/[؟?!.,،]/g, ' ').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function kbRaw() { try { return JSON.parse(localStorage.getItem(KB_KEY) || '[]'); } catch (_) { return []; } }
  function kbAll() { var L = kbRaw(); return isAdm() ? L : L.filter(function (x) { return x.r === 'staff'; }); }   /* الجهاز المشترك: جواب محفوظ من حساب الإدارة ما بيطلع للموظّف */
  function kbSave(q, a) {
    if (!q || !a || /(اليوم|الآن|هلق|هلّق|كم باقي|سعر|وين وصل|بعنا)/.test(q)) return;   // البيانات الحيّة لا تُخزَّن
    var rl = isAdm() ? 'admin' : 'staff', all = kbRaw().filter(function (x) { return x.k !== kbNorm(q) || (x.r || 'admin') !== rl; });
    all.push({ k: kbNorm(q), q: String(q).slice(0, 300), a: String(a).slice(0, 4000), at: Date.now(), r: isAdm() ? 'admin' : 'staff' });
    try { localStorage.setItem(KB_KEY, JSON.stringify(all.slice(-300))); } catch (_) {}
  }
  function kbFind(q) { var k = kbNorm(q); var hit = kbAll().filter(function (x) { return x.k === k; })[0]; return hit || null; }
  function kbPanel() {
    var all = kbAll().slice().reverse();
var _gmtM_SH_D04m_2 = GMTModal.open({ bare: true });
    var w = _gmtM_SH_D04m_2.el; w.setAttribute('data-keep-fab', '1');
    /* (١٠ ت١ — ملاحظات) نفس نمط «نافذة الرابط خلف العقل»: هذه النافذة تُفتح من أزرار لوحة العقل (علي بابا · سجل المعرفة)
       ولوحةُ العقل 2147483400 فكانت تختفي تحتها. الآن فوقها (ودون نوافذ السؤال 2147483640). */
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04m_2.body.innerHTML = '<div style="width:100%;max-width:560px;max-height:86vh;overflow:auto;background:#fff;border-radius:22px;padding:18px">' +
      '<div style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:17px">📚 ما تعلّمه العقل (' + all.length + ')</b>' +
      '<button data-clear style="border:0;background:#fff1f2;color:#b91c1c;border-radius:10px;padding:6px 10px;font:inherit;font-weight:800;cursor:pointer">مسح السجلّ</button>' +
      '<button data-x style="border:0;background:#f1f5f9;border-radius:10px;padding:6px 12px;font:inherit;font-weight:800;cursor:pointer">إغلاق</button></div>' +
      '<div style="font-size:12px;color:#526077;margin:4px 0 10px">الأسئلة المتكرّرة تُجاب من هنا فوراً وبلا رصيد. البيانات الحيّة (الأسعار · المخزون · اليوم) لا تُخزَّن.</div>' +
      (all.length ? all.map(function (x) { return '<details style="border:1px solid #eef2f7;border-radius:12px;padding:8px 10px;margin:6px 0"><summary style="cursor:pointer;font-weight:800;font-size:13px">' + h(x.q) + '</summary><div style="font-size:12.5px;line-height:1.8;margin-top:6px">' + x.a + '</div></details>'; }).join('')
                  : '<div style="color:#5b6472">لا شيء بعد — كل جوابٍ من العقل يُضاف هنا.</div>') + '</div>';
    
    w.addEventListener('click', function (e) {
      if (e.target === w || e.target.closest('[data-x]')) _gmtM_SH_D04m_2.close();
      else if (e.target.closest('[data-clear]')) { try { if (isAdm()) localStorage.removeItem(KB_KEY); else localStorage.setItem(KB_KEY, JSON.stringify(kbRaw().filter(function (x) { return x.r !== 'staff'; }))); } catch (_) {} _gmtM_SH_D04m_2.close(); }
    });
  }

  /* (المالك seq 209) سؤالٌ مباشر بنظامه ⇒ JSON (مطابقة المتجر بالجرد في الجسر · gmt-match.js) — لا سياق ولا سجلّ */
  /* للأدمن: الأسئلة اللي ما عرف يجاوبها (ما لقيت · خطأ · راحت للذكاء) ⇐ ✍️ علّمه (جواب مشترك) · ✅ جوابه صحّ (بيحفظه) · 🙈 تجاهل */
  function toast(m) { try { if (typeof global.showToast === 'function') return global.showToast(m, /⚠️/.test(m) ? 'err' : 'ok'); if (typeof global.toast === 'function') return global.toast(m, /⚠️/.test(m) ? 'err' : 'ok'); } catch (_) {} }
  /* (BRAIN-D05 · «يتعلّم من الأسئلة الفاشلة المفروزة — تقرير حسب النوع») نوع السؤال الفاشل: وين يفشل العقل أكتر؟ */
  var BL_TYPES = [['stock', '📦 مخزون/سعر'], ['where', '📍 وين/كيف'], ['advise', '🧩 ترشيح لزبون'], ['order', '🚚 أوردر/شحن'], ['err', '🐞 خطأ نظام'], ['write', '✍️ كتابة/ردّ'], ['other', '❔ غير ذلك']];
  function blType(q) {
    q = String(q || '');
    if (/🚨|خطأ حرج|HTTP\s*\d{3}|Uncaught|TypeError|rpc\//i.test(q)) return 'err';
    if (/اكتب|صيغ|بوست|برومبت|رسالة (جاهزة|للزبون)/.test(q)) return 'write';
    if (/اوردر|أوردر|شحنة|تتبع|تتبّع|حوالة|وين وصل/.test(q)) return 'order';
    if (/(^|\s)(وين|فين|كيف|شلون|من وين)(\s|$)/.test(q)) return 'where';
    if (/^\s*(مرحبا|مرحبتين|اهلا|أهلا|هلا|سلام|السلام|شلونك|كيفك|صباح|مساء|شكرا|شكراً|تمام)/.test(q)) return 'other';
    if (/زبون (بدو|بدّو|بيدور)|رشح|رشّح|اقترح|ميزاني/.test(q)) return 'advise';
    try { if (stockIntent(q) || /سعر|بكم|كم باقي|عنا|عندنا/.test(q) || bareIntent(q)) return 'stock'; } catch (_) {}
    return 'other';
  }
  async function brainLogPanel() {
    var d = db('MAIN'); if (!d) return;
    var H = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=representation' };
var _gmtM_SH_D04m_3 = GMTModal.open({ bare: true, dismissible: false, id: 'gb-blog' });
    var w = _gmtM_SH_D04m_3.el; w.id = 'gb-blog'; w.setAttribute('data-gmt-modal', '');
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04m_3.body.innerHTML = '<div style="background:#f8fafc;border-radius:16px;width:100%;max-width:760px;padding:12px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:15px">📜 أسئلة ما عرف يجاوبها</b><button type="button" data-bl-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:4px 10px;font:inherit;font-weight:800;cursor:pointer">✕</button></div>' +
      '<input type="search" data-bl-q placeholder="🔎 بحث بالسؤال أو الصفحة…" style="width:100%;box-sizing:border-box;margin-top:8px;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px 10px;font:inherit"><div data-bl-body style="padding:14px;color:#64748b">⏳ عم يحمّل…</div></div>';
     w._gmtClose = function () { _gmtM_SH_D04m_3.close(); };
    var rows = [], qq = '', tp = '';
    try { var r = await fetch(d.url + '/rest/v1/gmt_brain_log?select=*&src=in.(nf,err,llm)&reviewed=is.null&order=id.desc&limit=200', { headers: H }); rows = r.ok ? await r.json() : []; } catch (_) {}
    var SRC = { nf: ['❓ ما لقى', '#b91c1c'], err: ['⚠️ خطأ', '#b45309'], llm: ['🧠 من الذكاء', '#1f348f'], route: ['🧭 موزّع', '#15803d'], route_ai: ['🧭 فهمه الذكاء', '#15803d'] };
    function paint() {
      var b = w.querySelector('[data-bl-body]'), k = qq.toLowerCase(), L = rows.filter(function (r) { return (!k || (String(r.q) + ' ' + String(r.page || '')).toLowerCase().indexOf(k) >= 0) && (!tp || blType(r.q) === tp); });
      var tb = w.querySelector('[data-bl-types]');
      if (!tb) { tb = document.createElement('div'); tb.setAttribute('data-bl-types', ''); tb.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px'; var inp = w.querySelector('[data-bl-q]'); inp.parentNode.insertBefore(tb, inp.nextSibling); }
      var cnt = {}; rows.forEach(function (r) { var t = blType(r.q); cnt[t] = (cnt[t] || 0) + 1; });
      tb.innerHTML = '<button type="button" data-bl-type="" style="border:1.5px solid ' + (!tp ? '#0f1219' : '#e5e7eb') + ';background:' + (!tp ? '#0f1219' : '#fff') + ';color:' + (!tp ? '#fff' : '#334155') + ';border-radius:99px;padding:4px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">الكلّ ' + rows.length + '</button>' +
        BL_TYPES.filter(function (t) { return cnt[t[0]]; }).map(function (t) { var on = tp === t[0]; return '<button type="button" data-bl-type="' + t[0] + '" style="border:1.5px solid ' + (on ? '#0f1219' : '#e5e7eb') + ';background:' + (on ? '#0f1219' : '#fff') + ';color:' + (on ? '#fff' : '#334155') + ';border-radius:99px;padding:4px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">' + t[1] + ' ' + cnt[t[0]] + '</button>'; }).join('');
      b.style.padding = '0'; b.innerHTML = L.length ? L.map(function (r) { var s = SRC[r.src] || ['', '#334155'];
        return '<div data-bl-row="' + esc(r.id) + '" style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:9px;margin-top:8px"><div style="font-size:11.5px;color:#64748b;font-weight:800">' + esc(String(r.created_at || '').slice(0, 16).replace('T', ' ')) + ' · ' + esc(r.by_name || '—') + ' · ' + esc(r.page || '') + ' · <span style="color:' + s[1] + '">' + s[0] + '</span></div>' +
          '<div style="font-weight:900;margin-top:3px">' + esc(r.q) + '</div>' + (r.answer ? '<div style="font-size:12px;color:#475569;margin-top:3px">جاوب: ' + esc(String(r.answer).slice(0, 240)) + '</div>' : '') +
          '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button type="button" data-bl-teach="' + esc(r.id) + '" style="border:0;background:#0f1219;color:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-size:12px;font-weight:900;cursor:pointer">✍️ علّمه الجواب</button>' +
          (r.src === 'llm' && r.answer ? '<button type="button" data-bl-keep="' + esc(r.id) + '" style="border:1.5px solid #bbf7d0;background:#f0fdf4;color:#166534;border-radius:9px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">✅ جوابه صحّ — احفظه</button>' : '') +
          '<button type="button" data-bl-skip="' + esc(r.id) + '" style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">🙈 تجاهل</button></div></div>'; }).join('')
        : '<div style="padding:16px;text-align:center;color:#64748b">ما في أسئلة معلّقة ✅</div>';
    }
    async function mark(r, how) { try { await fetch(d.url + '/rest/v1/gmt_brain_log?id=eq.' + encodeURIComponent(r.id), { method: 'PATCH', headers: H, body: JSON.stringify({ reviewed: how, reviewed_by: (global.GMTRole && GMTRole.name && GMTRole.name()) || 'الأدمن', reviewed_at: new Date().toISOString() }) }); } catch (_) {} rows = rows.filter(function (x) { return x !== r; }); paint(); }
    async function teach(r, ans) {
      var by = ''; try { by = (global.GMTRole && GMTRole.name && GMTRole.name()) || 'الأدمن'; } catch (_) {}
      var res = await fetch(d.url + '/rest/v1/gmt_brain_answers', { method: 'POST', headers: H, body: JSON.stringify({ q: r.q, q_norm: kbNorm(r.q), answer: String(ans).slice(0, 4000), by_name: by, from_log: r.id, voided: false }) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SHARED = null; try { global.GMTAudit && GMTAudit.log({ action: 'brain_teach', entity: 'gmt_brain_answers', entityId: String(r.id), newValue: String(r.q).slice(0, 120), sovereign: false }); } catch (_) {}
      await mark(r, 'taught');
    }
    w.addEventListener('input', function (e) { if (e.target.matches('[data-bl-q]')) { qq = e.target.value; paint(); } });
    w.addEventListener('click', async function (e) {
      var t = e.target, b; if (t === w || t.closest('[data-bl-x]')) { _gmtM_SH_D04m_3.close(); return; }
      if ((b = t.closest('[data-bl-type]'))) { tp = b.getAttribute('data-bl-type') || ''; paint(); return; }
      var row = function (id) { return rows.find(function (x) { return String(x.id) === String(id); }); };
      if ((b = t.closest('[data-bl-teach]'))) { var r = row(b.getAttribute('data-bl-teach')); if (!r) return;
        var ans = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('السؤال: «' + r.q + '»\nاكتب الجواب الصحّ (العقل رح يجاوب فيه لحاله بعدين — لكلّ الأجهزة):', { title: '✍️ علّم العقل' }) : null;
        if (!ans || !String(ans).trim()) return; try { await teach(r, String(ans).trim()); toast('🧠 تعلّم — المرّة الجاية بيجاوبها لحاله'); } catch (er) { toast('⚠️ ' + er.message); } return; }
      if ((b = t.closest('[data-bl-keep]'))) { var r2 = row(b.getAttribute('data-bl-keep')); if (!r2) return; try { await teach(r2, r2.answer); toast('✅ انحفظ جوابه'); } catch (er) { toast('⚠️ ' + er.message); } return; }
      if ((b = t.closest('[data-bl-skip]'))) { var r3 = row(b.getAttribute('data-bl-skip')); if (r3) await mark(r3, 'ignored'); }
    });
    paint();
  }
  /* (BRAIN-X05) تقرير الأسئلة الفاشلة: نفس السؤال بصيغ مختلفة = سطر واحد بعدده — قراءة بس */
  function blGroup(rows) {
    var G = {}; (rows || []).forEach(function (r) {
      var k = kbNorm(r.q).trim(); if (!k) return; var g = G[k] = G[k] || { k: k, q: r.q, n: 0, src: {}, last: '', _p: {} };
      g.n++; g.src[r.src] = (g.src[r.src] || 0) + 1; g._p[r.page || ''] = 1; if (String(r.created_at || '') > g.last) { g.last = String(r.created_at || ''); g.q = r.q; }
    });
    return Object.keys(G).map(function (k) { var g = G[k]; g.pages = Object.keys(g._p).length; delete g._p; g.type = blType(g.q); return g; }).sort(function (a, b) { return b.n - a.n || (a.last < b.last ? 1 : -1); });
  }
  /* (BRAIN-F34) 📈 استهلاك الذكاء: آخر ٧ أيّام من gmt_ai_usage (سطر لكلّ نداء، بلا نصّ السؤال) */
  function usageSum(rows) {
    var T = { n: 0, bad: 0, i: 0, o: 0, ms: 0 }, M = {}, D = {};
    (rows || []).forEach(function (r) {
      var k = r.model || 'ما ردّ', m = M[k] || (M[k] = { n: 0, i: 0, o: 0, ms: 0 }), d = String(r.created_at || '').slice(0, 10), i = Number(r.tok_in) || 0, o = Number(r.tok_out) || 0;
      T.n++; if (!r.ok) T.bad++; T.i += i; T.o += o; T.ms += Number(r.ms) || 0; m.n++; m.i += i; m.o += o; m.ms += Number(r.ms) || 0; D[d] = (D[d] || 0) + i + o;
    });
    return { all: T, models: M, days: D };
  }
  async function usageReport() {
    var d = db('MAIN'); if (!d) return '<i>ما في اتصال بالقاعدة هلّق.</i>';
    var r = await fetch(d.url + '/rest/v1/gmt_ai_usage?select=created_at,mode,model,tok_in,tok_out,ms,ok,err&created_at=gte.' + encodeURIComponent(new Date(Date.now() - 7 * 864e5).toISOString()) + '&order=id.desc&limit=1000', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
    if (!r.ok) throw new Error('جدول القياس ما انقرأ'); var rows = await r.json(); if (!rows.length) return 'ما في ولا نداء للذكاء بآخر ٧ أيّام.';
    var U = usageSum(rows), A = U.all, f = function (x) { return '<bdi>' + Math.round(x).toLocaleString('en-US') + '</bdi>'; };
    return '<div data-gb-usage><b>آخر ٧ أيّام' + (rows.length >= 1000 ? ' (آخر 1000 نداء)' : '') + '</b><br>• نداءات للذكاء: <b>' + f(A.n) + '</b>' + (A.bad ? ' · ما ردّ: <b>' + f(A.bad) + '</b>' : '') + '<br>• التوكنز: دخل <b>' + f(A.i) + '</b> + طلع <b>' + f(A.o) + '</b> = <b>' + f(A.i + A.o) + '</b><br>• وسطي النداء: ' + f((A.i + A.o) / A.n) + ' توكن · ' + (A.ms / A.n / 1000).toFixed(1) + ' ثانية<br><br><b>حسب النموذج</b><br>' +
      Object.keys(U.models).sort(function (a, b) { return U.models[b].n - U.models[a].n; }).map(function (k) { var m = U.models[k]; return '• <bdi>' + h(k) + '</bdi>: ' + f(m.n) + ' نداء · ' + f(m.i + m.o) + ' توكن · ' + (m.ms / m.n / 1000).toFixed(1) + ' ثانية'; }).join('<br>') + '<br><br><b>حسب اليوم</b><br>' +
      Object.keys(U.days).sort().reverse().map(function (k) { return '• <bdi>' + h(k) + '</bdi>: ' + f(U.days[k]) + ' توكن'; }).join('<br>') + '<br><span style="font-size:11px;color:#526077">محادثة العقل بس. استيراد المنتجات وتحليل الشاشة ما بينقاسوا لسّا. أسئلة الأرقام اللي بيجاوبها النظام ما بتستهلك.</span></div>';
  }
  async function blReport() {
    var d = db('MAIN'); if (!d) return '<i>ما في اتصال بالقاعدة هلّق.</i>';
    var r = await fetch(d.url + '/rest/v1/gmt_brain_log?select=id,q,src,page,created_at&src=in.(nf,err,llm)&reviewed=is.null&order=id.desc&limit=500', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
    if (!r.ok) throw new Error('السجلّ ما انقرأ'); var rows = await r.json(); if (!rows.length) return '✅ ما في أسئلة فاشلة معلّقة.';
    var G = blGroup(rows), T = {}, lbl = function (t) { var x = BL_TYPES.filter(function (b) { return b[0] === t; })[0]; return x ? x[1] : t; }; G.forEach(function (g) { T[g.type] = (T[g.type] || 0) + g.n; });
    var K = Object.keys(T).sort(function (a, b) { return T[b] - T[a]; });
    return '📊 <b>' + rows.length + ' سؤال فاشل بـ' + G.length + ' صيغة</b> (آخر ٥٠٠ سجلّ غير مراجَع)<br>' + K.map(function (t) { return h(lbl(t)) + ' ' + T[t]; }).join(' · ') + '<br><b>الأكثر فشلاً:</b> ' + h(lbl(K[0])) + '<br>' +
      G.slice(0, 15).map(function (g) { return '<b>' + g.n + '×</b> «' + h(String(g.q).slice(0, 90)) + '» <span style="font-size:11px;color:#64748b">' + h(lbl(g.type)) + ' · آخر مرّة ' + h(g.last.slice(0, 10)) + '</span>'; }).join('<br>') +
      '<br><span style="font-size:11px;color:#526077">لتعليم العقل جواب: «📜 أسئلة ما عرف يجاوبها» ⇠ ✍️ علّمه — القائمة هون للقراءة بس.</span>';
  }
  async function askJSON(question, system, o) {   /* o: { mode, onFail } — mode بتتجاهله نسخة الدالّة القديمة */
    var url = endpoint(); if (!url) throw new Error('رابط عقل النظام غير مضبوط');
    var body = { question: String(question || '').slice(0, 6000), system: String(system || '').slice(0, 4000), context: {} }; if (o && o.mode) body.mode = o.mode; body = withBranch(body);
    var j; try { var c1 = await chatPost(url, body.mode === 'understand' ? body : Object.assign({}, body, { mode: 'json' })); if (c1) { j = c1.ok ? await c1.json().catch(function () { return null; }) : null; } else j = await postJSON(url, body); } catch (e) { if (o && o.onFail) o.onFail(); throw e; }
    if (!j && o && o.onFail) o.onFail();
    return j ? looseJSON(j.answer || j.reply || j.text || '') : null;
  }
  /* ══ (BRAIN-D02 · «سجلّ الأسئلة الفاشلة» · 6و «درّب النظام … جدول gmt_playbook يقرؤه العقل» · seq B1297)
     ① كلّ سؤال بينسجّل (gmt_brain_log: السؤال · الصفحة · مين · منين إجا الجواب: local · shared · kb · llm · nf · err)
     ② العقل بيقرا «دليل العمليات» (gmt_playbook) + الأجوبة اللي علّمها الأدمن (gmt_brain_answers) — مشتركة لكلّ الأجهزة
     ③ للأدمن «📜 أسئلة ما عرف يجاوبها» ⇐ «✍️ علّمه» ⇐ المرّة الجاية بيجاوبها لحاله ══ */
  var SHARED = null, SHARED_AT = 0, LAST_SRC = '';
  async function sharedLoad() {
    if (SHARED && Date.now() - SHARED_AT < 600000) return SHARED;
    var a = [], pb = [];
    try { a = (await q('MAIN', 'gmt_brain_answers?select=id,q,q_norm,answer&voided=eq.false&q_norm=not.like.~*&order=id.desc&limit=500')) || []; } catch (_) {}
    try { pb = (await q('MAIN', 'gmt_playbook?select=key,title,say,tool,steps,rules')) || []; } catch (_) {}
    SHARED = { a: Array.isArray(a) ? a : [], pb: Array.isArray(pb) ? pb : [] }; SHARED_AT = Date.now(); return SHARED;
  }
  /* ══ (BRAIN-LEARN · seq 2742 «الأسئلة يلي عم استخدم فيها الذكاء تلقائياً يتدرّب عليها بدون رصيد») ══
     اللي بيجاوبه الذكاء بينحفظ بنفس جدول الأجوبة (gmt_brain_answers · مفتاحه بيبلّش بـ~) لكلّ الأجهزة:
       ~s~ = كيف انفهم السؤال (خانات بس — الأرقام دايماً من القاعدة لحظتها) · ~k~دور~ = جواب شرح عامّ (بلا مخزون ولا أسعار · ٦٠ يوم) */
  var LRN = null, LRN_AT = 0, LRN_BY = 'تعلّم تلقائي';
  async function lrnLoad() {
    if (LRN && Date.now() - LRN_AT < 600000) return LRN;
    var a = null; try { a = await q('MAIN', 'gmt_brain_answers?select=id,q_norm,answer,created_at&voided=eq.false&q_norm=like.~*&order=id.desc&limit=1000'); } catch (_) {}
    var M = {}; (Array.isArray(a) ? a : []).forEach(function (x) { if (!M[x.q_norm]) M[x.q_norm] = x; }); LRN = M; LRN_AT = Date.now(); return M;
  }
  async function learned(kind, key) { var x = (await lrnLoad())['~' + kind + '~' + key]; return x && !(kind === 'k' && Date.now() - Date.parse(x.created_at) > 60 * 864e5) ? x.answer : ''; }
  async function learn(kind, key, question, val) {
    var d = db('MAIN'), k = '~' + kind + '~' + key; if (!d || !key || key.length > 400 || !val) return;
    var M = await lrnLoad(), old = M[k]; if (old && old.answer === val) return;
    var H = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
    M[k] = { q_norm: k, answer: val, created_at: new Date().toISOString() };
    try {
      var r = await fetch(d.url + '/rest/v1/gmt_brain_answers', { method: 'POST', headers: H, body: JSON.stringify({ q: String(question).slice(0, 300), q_norm: k, answer: String(val).slice(0, 4000), by_name: LRN_BY, voided: false, created_at: M[k].created_at }) });
      if (r.ok && old && old.id) await fetch(d.url + '/rest/v1/gmt_brain_answers?id=eq.' + encodeURIComponent(old.id), { method: 'PATCH', headers: H, body: JSON.stringify({ voided: true, voided_by: LRN_BY, voided_at: new Date().toISOString() }) });
    } catch (_) {}
  }
  function lrnKey(question) { return (isAdm() ? 'admin' : 'staff') + '~' + kbNorm(question); }
  /* جواب الذكاء بينفع للمرّة الجاية؟ شرح/طريقة/سياسة إي · مخزون وأسعار وأوردرات ومتابعة لسؤال قبله لأ */
  function canLearn(question, ans, slots) {
    if (!ans || String(question).length > 300 || /(اليوم|الآن|هلق|هلّق|كم |قديش|سعر|بكم|وين وصل|بعنا|مبارح|هالشهر|عالطريق|بالطريق|خطأ|HTTP)/.test(question)) return false;
    if (/ما لقيت|ما عندي معلوم|لا أعرف|ما بعرف|لا تتوفّر|غير متوفّرة بالسياق|[$€]/.test(ans)) return false;
    if (slots && (slots.followUp || slots.product || NUM_INTENT[slots.intent] || /^(?:post|errors|advise|compat)$/.test(slots.intent))) return false;
    return !/(^|\s)(هاد|هاي|هدول|هو|هي|منه|منها|فيه|فيها|تبعه|تبعها)(\s|$)/.test(kbNorm(question));
  }
  /* جذر تقريبي للكلمة العامّية: بلا ال/ب/عـ/لـ وحروف المضارعة والضمائر والحروف الليّنة («بصفّر · تصفير · صفّرلي» ⇐ «صفر») */
  var PB_HOW = /(^| )(كيف|كيفيه|شلون|ليش|لي|شو (?:ب?[اتني]?عمل|ب?ساوي|ب?سوي|لازم)|طريقه|من وين|علمني)( |$)/;
  var PB_STOP = {}; 'كيف كيفيه شلون ليش شو من وين بدي بدنا لازم فيني فيي ممكن كل كلها كلهن هاد هاي هي هو هدول هذا هذه على عن في مع الى او ولا لا ما مو اذا لما بعد قبل صار صاير طالع عندي عندنا عنا انا انت نحن نظام بالنظام اعمل بعمل نعمل تعمل عمل ساوي بساوي اساوي سوي بسوي اسوي طريقه وحده واحد لسا هلق تبع تبعي يعني كذا فقط علمني'.split(' ').forEach(function (w) { PB_STOP[w] = 1; });
  function pbStem(w) {
    var t = w.replace(/[ًٌٍَُِّْـ]/g, ''), p;
    do { p = t; t = t.replace(/^(?:وال|عال|بال|فال|كال|لل|ال)(?=.{3})/, '').replace(/^[وبلعفتني](?=.{3})/, '').replace(/^ا(?=.{3})/, ''); } while (t !== p);
    t = t.replace(/(?:لي|ني|نا|ها|هم|هن|ات|ين|ون|وا|ت|ه|ي)$/, function (m, i) { return i >= 3 ? '' : m; });
    var k = t.charAt(0) + t.slice(1).replace(/[اويهىءئؤ]/g, ''); return k.length > 1 ? k : t;
  }
  function pbWords(n) { var o = [], seen = {}; n.replace(/[ًٌٍَُِّْـ]/g, '').replace(/[^0-9a-z\u0621-\u064a]+/g, ' ').split(' ').forEach(function (w) { if (w.length < 3 || PB_STOP[w]) return; var s = pbStem(w); if (!seen[s]) { seen[s] = 1; o.push(s); } }); return o; }
  function sharedFind(question, S) {
    var k = kbNorm(question); if (!k || !S) return null;
    var stf = !isAdm(), hit = S.a.find(function (x) { return x.q_norm === k; });
    if (hit && stf && /(شراء|كلفة|كلفه|جملة|ربح|أرباح|مورّد|مورد|صندوق الإدارة)/.test(hit.q + ' ' + hit.answer)) hit = null;
    if (hit) return { src: 'shared', strong: true, html: fmt(hit.answer) + '<br><span style="font-size:11px;color:#526077">✍️ علّمها الأدمن — بلا استهلاك</span>' };
    /* (BRAIN-D01) السؤال بالعامّي ما بيطابق عبارة الدرس حرفياً («كيف بصفّر» ↔ «تصفير») ⇒ المطابقة على جذور الكلمات:
       bs=1 (أكيد) = جملة الدرس كاملة جوّا السؤال، أو سؤال «كيف/ليش» كلّ كلماته المفيدة (٢ وفوق) بنفس الدرس · غير هيك تلميح بعد الأجوبة المحلّية */
    var words = pbWords(k), how = PB_HOW.test(k), best = null, bs = 0, bt = 0;
    S.pb.forEach(function (p) {
      if (stf && !STAFF_LESSONS[p.key]) return;
      var says = (Array.isArray(p.say) ? p.say : []).concat(p.title ? [p.title] : []), all = {}, sc = 0, tie = 0;
      says.forEach(function (ph) {
        var n = kbNorm(ph).replace(/[«»"()]/g, '').trim(), pw = pbWords(n); if (!pw.length) return;
        pw.forEach(function (w) { all[w] = 1; });
        var m = pw.filter(function (w) { return words.indexOf(w) >= 0; }).length, x = m / Math.max(pw.length, words.length, 1);
        if (pw.length > 1 && (' ' + k + ' ').indexOf(' ' + n + ' ') >= 0) x = 1;
        if (pw.length < 2 && x < 1) x = 0;
        sc = Math.max(sc, x >= 1 && !how && words.length < 2 ? 0.7 : x); if (m > 1) tie = Math.max(tie, m > 2 ? 0.5 : 0, m / Math.max(pw.length, words.length, 1));
      });
      if (how && words.length > 1 && tie >= 0.5) {   /* ونصّ عبارة وحدة عالأقلّ (أو ٣ كلمات منها) — لأن كلمتين موزّعتين بدرس طويل ما بيكفّوا */
         var c = words.filter(function (w) { return all[w]; }).length / words.length; sc = Math.max(sc, c >= 1 ? 1 : c >= 0.6 && words.length > 2 ? 0.6 : 0); }
      if (sc > bs || (sc === bs && sc && tie > bt)) { bs = sc; bt = tie; best = p; }
    });
    if (!best || bs < 0.6) return null;
    var html = '<b>📘 ' + esc(best.title || '') + '</b>' + (best.steps ? '<br>' + fmt(best.steps) : '') + (best.rules ? '<br><span style="font-size:12px;color:#475569">⚖️ ' + fmt(best.rules) + '</span>' : '') +
      (best.tool ? '<br><span style="font-size:12px">🧰 ' + esc(best.tool) + '</span>' : '') + '<br><span style="font-size:11px;color:#526077">📘 من دليل العمليات (' + esc(best.key || '') + ') — بلا استهلاك</span>';
    return { src: 'shared', strong: bs >= 0.99, html: html };
  }
  /* ══ (seq B1589–B1590 · مركز القيادة) «العقل دوماً يطّلع على اللي عم يصير وعم يتحدّث ليعرف يجاوب ويتدرّب اذا سألته عن طريقة او زرّ او خطأ … وحتى يزامن … ويعرف يفرز»
     ① بيقرا data/brain_digest.json (بيتولّد مع كلّ نشر من tools/cc_build.py: آخر ٣٠٠ تحديث · الدروس · كلّ بنود الخطط وحالتها) — بيتجدّد كلّ ١٠ دقايق
     ② بيفرز السؤال: خطأ · زرّ · طريقة · شو صار · عامّ ⇐ وبيدوّر أوّلاً بالمصدر اللي بيناسب النوع (الخطأ ⇐ الإصلاحات والدروس · الزرّ ⇐ فهرس الأزرار والتحديثات · الطريقة ⇐ الخطط)
     ③ بلا استهلاك رصيد — والجواب بيقول من وين جاب المعلومة ══ */
  /* ══ (seq B1592–B1593) العقل بيشوف أخطاء النظام كلّه — مو بس أخطاء هالصفحة. لقطة المالك: «فسّرلي الأخطاء الحالية» ⇐
     «ما في أخطاء مرصودة بهالجلسة … ما لقيت هالمعلومة بالسياق» وقتها كان في خطأ حرج. المصدر: GMTSysErr (gmt_telemetry مجمّع) ══ */
  var SYS_V = '20261215b3024';
  function ensureSysErr() {
    if (global.GMTSysErr) return Promise.resolve(true);
    function add(src) { return new Promise(function (res) { var sc = document.createElement('script'); sc.src = src; sc.onload = function () { res(true); }; sc.onerror = function () { res(false); }; document.head.appendChild(sc); }); }
    return (global.GMT_FIXED_ERRORS ? Promise.resolve(true) : add('gmt-fixed-errors.js?v=' + SYS_V)).then(function () { return add('gmt-syserr.js?v=' + SYS_V); });
  }
  function isErrQuestion(question) { return /اخطاء مرصوده|الاخطاء الحاليه|فسرلي الاخطاء|في اخطاء|اخطاء النظام|شو الاخطاء|اخر الاخطاء|خطا حرج|الاخطاء الحرجه/.test(kbNorm(question)); }
  async function sysErrorsAnswer() {
    if (!isAdm()) return '🛠️ الأخطاء بتتسجّل لحالها وبتوصل للإدارة. حدّث الصفحة وجرّب مرّة تانية، وإذا ضلّت المشكلة خبّر الإدارة شو كنت عم تعمل وقتها.';
    await ensureSysErr();
    var G = global.GMTSysErr ? await GMTSysErr.load(7) : null;
    if (!G) return '⚠️ ما قدرت اقرا سجلّ أخطاء النظام هلّق (انقطاع؟) — هاد مو معناه ما في أخطاء. جرّب كمان شوي أو افتح «مركز القيادة ⇐ الأخطاء».';
    var live = G.filter(function (g) { return g.state !== 'fixed'; });
    var ses = []; try { ses = (collectContext().errors || []); } catch (_) {}
    if (!live.length) return '✅ ما في أخطاء مفتوحة بالنظام آخر ٧ أيّام' + (G.length ? ' (' + G.length + ' نوع انصلح وما رجع)' : '') + (ses.length ? ' — بس بهالصفحة في ' + ses.length + ' خطأ هلّق.' : '.');
    var crit = live.filter(function (g) { return g.sev === 'crit'; }).length;
    var h = '<b>🐞 أخطاء النظام آخر ٧ أيّام: ' + live.length + ' نوع مفتوح</b>' + (crit ? ' — <span style="color:#b91c1c">🚨 ' + crit + ' حرج</span>' : '') + '<br>';
    h += live.slice(0, 6).map(function (g, i) {
      var serious = g.sev === 'crit' ? 'خطير — بيوقف عمليّة' : (g.hits > 20 ? 'متكرّر — بيزعج الشغل' : 'محدود');
      return '<div style="margin-top:8px;padding-top:6px;border-top:1px dashed #e5e7eb"><b>' + (i + 1) + '. ' + esc(g.label) + ' · ' + esc(g.page || '—') + '</b> (' + g.hits + ' مرّة · ' + g.devices + ' جهاز)<br>' +
        '<span style="font-size:12.5px">' + esc(g.msg.slice(0, 220)) + '</span><br><span style="font-size:12px;color:#475569">⚖️ ' + serious +
        (g.what ? ' · شو صار: ' + esc(g.what) : '') + (g.how ? ' · الحلّ: ' + esc(g.how) : '') + (g.fx ? ' · انصلح قبل (' + esc(g.fx.task) + ') بس رجع' : '') + '</span></div>';
    }).join('');
    if (live.length > 6) h += '<div style="font-size:12px;color:#526077;margin-top:6px">…و' + (live.length - 6) + ' غيرهم</div>';
    return h + '<br><span style="font-size:11px;color:#526077">📡 من سجلّ أخطاء كلّ الأجهزة — التفاصيل: مركز القيادة ⇐ الأخطاء · أو التقرير الأسبوعي</span>';
  }
  var CC = null, CC_AT = 0;
  async function ccLoad() {
    if (CC && Date.now() - CC_AT < 600000) return CC;
    CC_AT = Date.now();
    try { var r = await fetch('data/brain_digest.json?t=' + Math.floor(Date.now() / 600000), { cache: 'no-store' }); if (r.ok) CC = await r.json(); } catch (_) {}
    return CC;
  }
  var KIND_L = { err: 'سؤال عن خطأ', btn: 'سؤال عن زرّ', how: 'سؤال عن طريقة', news: 'سؤال عن شو صار', gen: 'سؤال عامّ' };
  function qKind(question) {
    var k = kbNorm(question);
    if (/خطا|غلط|مشكل|ما عم|مو شغال|ما بيشتغل|ما اشتغل|عطل|error|فشل|ما بيفتح|ما بيظهر|ما بيطلع/.test(k)) return 'err';
    if (/زر|كبس|ايقون|وين بلاقي|وين لاقي|وين بلاقيه|وين الزر/.test(k)) return 'btn';
    if (/كيف|طريق|شلون|كيفي|خطوات|بعمل/.test(k)) return 'how';
    if (/شو صار|وين صار|خلص|انعمل|شو الجديد|اخر تحديث|شو تغير|تحديث/.test(k)) return 'news';
    return 'gen';
  }
  var CC_STOP = { 'كيف': 1, 'شو': 1, 'وين': 1, 'على': 1, 'عن': 1, 'هل': 1, 'لما': 1, 'اذا': 1, 'هاد': 1, 'هذا': 1, 'هي': 1, 'هو': 1, 'انا': 1, 'بدي': 1, 'اعمل': 1, 'في': 1, 'من': 1, 'مع': 1, 'ليش': 1, 'الزر': 1, 'زر': 1, 'خطا': 1, 'طريقه': 1, 'صار': 1, 'عم': 1 };
  function ccScore(words, text) {
    var t = kbNorm(text), m = 0;
    words.forEach(function (w) { if (t.indexOf(w) >= 0) m++; });
    return words.length ? m / words.length : 0;
  }
  function ccFind(question, C) {
    var kind = qKind(question);
    var words = kbNorm(question).split(' ').filter(function (w) { return w.length > 2 && !CC_STOP[w]; });
    if (!words.length) return null;
    var hits = [];
    var add = function (sc, bonus, html) { if (sc >= 0.5) hits.push({ s: sc + bonus, html: html }); };
    var BI = global.GMT_BTN_INDEX || [];
    if (!isAdm()) { var SP = staffPages(); BI = BI.filter(function (b) { return SP[b[0]]; }); C = null; }   /* الموظّف: أزرار صفحاته بس */
    if (kind === 'btn' || kind === 'how') BI.forEach(function (b) { add(ccScore(words, b[1] + ' ' + (b[2] || '')), kind === 'btn' ? 0.3 : 0.1, '🔘 زرّ «' + esc(b[1]) + '» بصفحة <b>' + esc(String(b[0]).replace(/\.html$/, '').replace(/_/g, ' ')) + '</b>' + (b[2] ? ' — ' + esc(b[2]) : '')); });
    if (C) {
      (C.releases || []).forEach(function (r, i) { add(ccScore(words, r[3]), (kind === 'news' ? 0.3 : 0) + (kind === 'err' && /اصلاح|إصلاح/.test(r[2]) ? 0.25 : 0) + (0.15 - i / 2000), '🆕 تحديث ' + esc(r[1]) + ' (' + esc(r[2]) + '): ' + esc(r[3])); });
      (C.lessons || []).forEach(function (l) { add(ccScore(words, l[1] + ' ' + l[2]), kind === 'err' ? 0.2 : 0, '⚖️ درس ' + esc(l[0]) + ': ' + esc(l[1]) + ' ⇐ <b>' + esc(l[2]) + '</b>'); });
      var STN = { done: 'منجز ✅', partial: 'جزئي', pending: 'لسّا بالخطّة', owner: 'ناطر قرارك', studied: 'مدروس', cancelled: 'ملغى' };
      (C.items || []).forEach(function (it) { add(ccScore(words, it[4] + ' ' + it[1]), kind === 'how' || kind === 'news' ? 0.15 : 0, '🗺️ ' + esc(it[1]) + ' · ' + esc(it[2]) + ' — <b>' + esc(STN[it[3]] || it[3]) + '</b>: ' + esc(it[4])); });
    }
    if (!hits.length) return null;
    hits.sort(function (a, b) { return b.s - a.s; });
    return { kind: kind, strong: hits[0].s >= 1, html: '<span style="font-size:11.5px;color:#526077">🗂️ فرزته: ' + KIND_L[kind] + '</span><br>' + hits.slice(0, 3).map(function (h) { return h.html; }).join('<br>') +
      '<br><span style="font-size:11px;color:#526077">🧭 من ' + (C ? 'مركز القيادة (آخر مزامنة ' + esc(String(C.generated_at || '').slice(0, 10)) + ')' : 'فهرس الأزرار') + ' — بلا استهلاك رصيد</span>' };
  }
  /* ══ (BRAIN-D06 · seq 2204) الموزّع: gmt-brain-router.js بيفهم السؤال ⇐ gmt-brain-sources.js بيجاوب بالأرقام ══ */
  var RT_P = null;
  function ensureRouter() {
    if (RT_P) return RT_P;
    var srcs = loadSources();
    var rt = global.GMTBrainRouter ? Promise.resolve(true) : new Promise(function (res) { var sc = document.createElement('script'); sc.src = 'gmt-brain-router.js?v=20261215b2292'; sc.onload = function () { res(true); }; sc.onerror = function () { RT_P = null; res(false); }; document.head.appendChild(sc); });
    return (RT_P = Promise.all([rt, Promise.resolve(srcs).catch(function () {})]).then(function () { return global.GMTBrainRouter || null; }));
  }
  var noPhone = function (x) { return String(x || '').replace(/(?:\+?963|00963|0)9\d{8}/g, '09xxxxxxxx'); };
  function histAdd(question, a, slots) { question = noPhone(question); a = noPhone(a); if (slots && /ما في منتج بهالاسم|وما لقيت شي/.test(String(a || ''))) slots.notFound = true; HIST.push({ q: question, a: String(a || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 1200), slots: slots || null }); if (HIST.length > 20) HIST.shift(); }
  /* الذكاء مشغول (429/502/503/504 أو انقطاع) ⇐ محاولة تانية وحدة بعد شوي، وبعدها رسالة بسيطة بدل كلام السجلّات والمفاتيح */
  function busyErr(st) {
    var m = st ? '🙏 الذكاء الاصطناعي مشغول هلّق (ممكن خلص حدّه المجاني لهالوقت). جرّب كمان شوي.' : '📡 ما قدرت أوصل للذكاء الاصطناعي — تأكّد من الإنترنت وجرّب كمان مرّة.';
    m += '\nأسئلة المخزون والأسعار والشحنات بتضلّ شغّالة بدونه — اكتب اسم المنتج وبجاوبك فوراً.';
    if (st && srcCtx().role === 'admin') m += '\n(للأدمن: رمز ' + st + ')';
    var er = new Error(m); er.busy = true; er.status = st; return er;
  }
  /* (BRAIN-F24 · seq 2546) مفتاح ذكاء لكلّ نقطة: كلّ طلب معه فرع الحساب ⇒ الوسيط بيختار مفتاحها (النسخة القديمة من الوسيط بتتجاهله) */
  function withBranch(body) { try { var bk = srcCtx().branchKey; if (bk && !body.branch) return Object.assign({ branch: bk }, body); } catch (_) {} return body; }
  /* (BRAIN-F34 · seq 2707) محادثة العقل ⇐ دالّة gmt-brain-chat (بتقيس الاستهلاك). مو موجودة أو تعطّلت ⇒ null والدالّة القديمة بتكمّل.
     429 بيرجع متل ما هو: ما منلفّ على الدالّة القديمة لنتجاوز الحصّة */
  function waitSig(ms) { try { return AbortSignal.timeout(ms); } catch (_) { try { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; } catch (e) { return undefined; } } }
  async function chatPost(url, body) {
    var d = db('MAIN'), u = String(url || ''); if (!d || !/\/gmt-brain\/?$/.test(u)) return null;
    try {
      var r = await fetch(u.replace(/\/?$/, '').replace(/gmt-brain$/, 'gmt-brain-chat'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body), signal: waitSig(45000) });   /* (BRAIN-F37 · seq 2918) الجواب ممكن يوصل بعد ٢٠ ثانية، وحارس الشبكة كان يقطعه قبل ما يوصل ⇐ «العقل ما عم يشتغل» */
      /* الذكاء مشغول بيرجع 200 + busy (seq 2740): مو عطل بالنظام، فما لازم يطلع «خطأ حرج» للمالك */
      if (r.ok) { var bz = await r.clone().json().catch(function () { return null; }); if (bz && bz.busy) return new Response(JSON.stringify(bz), { status: 502 }); }
      return r.ok || r.status === 429 || r.status === 502 ? r : null;   /* 502 = الذكاء ما ردّ (مو الدالّة) */
    } catch (_) { return null; }
  }
  async function postBrain(url, body) {
    body = withBranch(body);
    var c1 = body.web ? null : await chatPost(url, body); 
    if (c1 && c1.status === 502) { await new Promise(function (ok) { setTimeout(ok, 1500); }); c1 = await chatPost(url, body) || c1; }
    if (c1) { if (!c1.ok) throw busyErr(c1.status); return c1; }
    var opt = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, r = null;
    for (var i = 0; i < 2; i++) {
      if (i) await new Promise(function (ok) { setTimeout(ok, 1500); });
      try { r = await fetch(url, Object.assign({}, opt, { signal: waitSig(45000) })); } catch (_) { r = null; }
      if (r && [429, 502, 503, 504].indexOf(r.status) < 0) break;
    }
    if (!r || r.status === 429 || r.status >= 500) throw busyErr(r ? r.status : 0);
    return r;
  }
  function brainLog(question, src, ans) {
    var d = db('MAIN'); if (!d || src === 'private') return;
    question = noPhone(question); ans = ans == null ? ans : noPhone(ans);
    var by = ''; try { by = (global.GMTRole && GMTRole.name && GMTRole.name()) || ''; } catch (_) {}
    var txt = String(ans == null ? '' : ans).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (src === 'llm' && NF_TXT.test(txt)) src = 'nf';
    try { fetch(d.url + '/rest/v1/gmt_brain_log', { method: 'POST', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ page: (location.pathname.split('/').pop() || '').slice(0, 80), by_name: by || null, q: String(question).replace(/^__LLM__/, '').slice(0, 1000), src: src, answer: txt.slice(0, 1200) }) }).catch(function () {}); } catch (_) {}
  }
  /* (C2585 «كيف بدي اخليه يشغّل الذكاء الاصطناعي») «*» أو «!» أو «بالذكاء/دقّق» بأوّل السؤال ⇐ للذكاء دغري */
  var FORCE_AI = /^\s*(?:[*!✨]+\s*|(?:بالذكاء|دقّ?ق)(?:\s*[:،,\-]\s*|\s+))/;   /* الكلمة بدها فراغ بعدها — «دققلي الفاتورة» كانت تصير «لي الفاتورة» */
  function forceAI(q) { q = String(q || ''); var m = FORCE_AI.exec(q); return m && q.slice(m[0].length).trim() ? '__LLM__' + q.slice(m[0].length).trim() : q; }
  var NUM_INTENT = { stock: 1, inbound: 1, price: 1, average: 1, source: 1, sales: 1, order: 1, shortage: 1 };
  /* ══ (BRAIN-F02 · BRAIN-D05) «ابحث» لحالها بعد «ما لقيت» = دوّر على آخر سؤال ما انجاوب. بحث بالنظام بس، بلا رصيد ══ */
  var UNANS = null;   /* آخر سؤال إذا ما انجاوب: {q, hist} · انجاوب ⇒ null */
  var NF_TXT = /ما لقيت|ما عندي معلوم|لا أعرف|ما بعرف|لا تتوفّر|غير متوفّرة بالسياق/;
  function isSearchAgain(q) { return /^(?:ابحث|ابحثلي|ابحث لي|دور|دورلي|دور لي|طيب شوف)$/.test(kbNorm(String(q || '').replace(/^__LLM__/, '').replace(/[\u064B-\u065F\u0640]/g, '').replace(/[^\u0600-\u06FFa-z0-9]+/gi, ' '))); }
  function plainTxt(a) { return String(a == null ? '' : a).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function unanswered(a, src) {
    var t = plainTxt(a); if (/نصّ تعليمات/.test(t) && src !== 'llm') return false; if (!t || src === 'nf') return true;
    if (src === 'llm') return NF_TXT.test(t);
    return /^[^\u0600-\u06FFa-z0-9]*(?:ما لقيت|ما في منتج بهالاسم|دوّرت ب.{0,160}وما لقيت شي)/i.test(t) && !/أقرب شي|بقائمة توافقه/.test(t);
  }
  async function searchAgain(u) {
    var out = function (html, found) { var o = new String(html); o.__html = true; o.__q = u ? u.q : ''; LAST_SRC = found ? 'route' : 'nf'; return o; };
    if (!u) { var o0 = out('🔎 ما في سؤال معلّق. شو بدّك دوّر عليه؟ اكتب اسم المنتج أو الباركود أو اسم الزبون.', true); LAST_SRC = 'local'; return o0; }
    var head = '<div style="font-size:12px;color:#475569;margin-bottom:4px">🔎 رجعت دوّرت على: «' + h(String(u.q).slice(0, 160)) + '»</div>', RT = null, S = null, r = null, s = null;
    var done = function (html, slots) { UNANS = null; histAdd(u.q, html, slots || null); return out(head + html, true); };
    try { RT = await ensureRouter(); S = global.GMTBrainSources; } catch (_) {}
    /* ① السؤال نفسه من البيانات الحيّة (ممكن أوّل مرّة كان النت مقطوع) */
    if (RT) try { s = RT.rules(u.q, u.hist); if (!s.hint) { r = await RT.resolve(u.q, u.hist, false); if (r && r.html && !r.empty && !unanswered(r.html, r.src)) return done(r.html, r.slots); } } catch (_) {}
    try { var loc = await localAnswer(normQ(u.q)); if (loc && !unanswered(loc, 'local')) return done(loc, s); } catch (_) {}
    /* ② بحث بالمنتجات: الاسم · الأسماء البديلة · التقريبي · بعدين كلمات الموديل لحالها */
    var byOther = s && /^(?:order|warranty|errors|post|sales|shortage)$/.test(s.intent) || /تتبع|تتبّع|زبون|كفال|موظف|فاتور/.test(u.q);
    var W = byOther || !S ? [] : ((s && s.terms && s.terms.length ? s.terms : S.words(u.q)) || []).slice(0, 8), kind = s && s.kind || (S ? S.kindOf(u.q) : null);
    var tryT = async function (terms, k) { var sl = { intent: 'stock', product: terms.join(' '), terms: terms, kind: k || null, status: 'any' }, a = await S.answer(sl, srcCtx()); return a && a.html && !a.empty ? { html: a.html, slots: sl } : null; };
    var strong = W.filter(function (w) { return /[a-z]{3,}|\d{3,}|[a-z]\d|\d[a-z]/i.test(w); });
    /* كلام عربي بلا موديل ⇐ بس إذا كلّ الكلمات طابقت منتج: التقريبي هون بيطلّع أشياء ما إلها علاقة */
    if (!strong.length && W.length) try { var ex = await S.searchProducts({ terms: W, kind: kind }, srcCtx()), h1 = ex && ex.length ? await tryT(W, kind) : null; if (h1) return done(h1.html, h1.slots); } catch (_) {}
    if (strong.length) try {
      var hit = await tryT(W, kind) || (kind ? await tryT(W) : null); if (hit) return done(hit.html, hit.slots);
      for (var i = 0, L = strong.slice().sort(function (a, b) { return /\d/.test(b) - /\d/.test(a) || b.length - a.length; }); i < L.length && i < 4; i++) if (W.length > 1 && (hit = await tryT([L[i]])))
        return done('ما في منتج اسمه «' + h(W.join(' ')) + '»، أقرب شي:<br>' + hit.html, hit.slots);
    } catch (_) {}
    UNANS = u;   /* لسّا ما انجاوب */
    return out(head + '❌ دوّرت ' + (byOther ? 'بالنظام' : 'بالمنتجات والبضاعة اللي بالطريق') + ' وما لقيت. اكتب الاسم أقصر أو الباركود' + (byOther ? ' أو الرقم' : '') + ' وبدوّر عليه.', false);
  }
  async function ask(question) {
    if (isSearchAgain(question)) return searchAgain(UNANS);
    var sys = /^\s*(?:__LLM__)?\s*(?:تقرير فحص|هاي المشاكل المرصودة)/.test(String(question || '')), u = { q: forceAI(question).replace(/^__LLM__/, ''), hist: HIST.slice() };   /* نصّ من النظام نفسه مو سؤال */
    try { var a = await askCore(question); if (!sys) UNANS = unanswered(a, LAST_SRC) ? u : null; return a; }
    catch (e) { if (!sys) UNANS = u; throw e; }
  }
  /* (BRAIN-Y01 · seq 3108) السياق حسب السؤال: كان كلّ سؤال يبعت القواعد كلّها (٤٠ ألف حرف) والدليل و«الجديد» والأخطاء
     ولو السؤال «اكتب بوست» ⇒ كلّ جزء بينبعت بس إذا السؤال بيخصّه · ومن القواعد اللي بتطابق كلام السؤال. البيانات الحيّة ما بتنمسّ. */
  var SLIM_STOP = /^(?:كيف|شلون|شو|وين|ليش|هل|كم|قديش|من|في|على|عن|الى|مع|او|بدي|فيني|يعني|هلق|كل|شي|شيء|هاد|هاي|هذا|هذه|اللي|عنا|عندنا|النظام|طيب)$/;
  function slimWords(s) { return normAr(s).split(/[^\p{L}\p{N}]+/u).map(stripAl).filter(function (w) { return w.length >= 3 && !SLIM_STOP.test(w); }); }
  function slimCtx(ctx, question, intent) {
    var t = normAr(question), has = function (re) { return re.test(t); }, drop = function () { [].forEach.call(arguments, function (k) { delete ctx[k]; }); };
    if (intent === 'post') { drop('rules', 'guide', 'newFeatures', 'errors', 'warden', 'money', 'shippingTracking', 'shippingOffices'); return ctx; }
    var how = has(/كيف|شلون|وين|منين|طريقه|خطوات|زر|صفحه|شاشه|بحسن|بقدر|فيني|علمني|دلني|دليل|استخدم|بعمل|اعمل|اسوي/);
    var err = has(/خطا|خطر|اخطاء|مشكل|مشاكل|عطل|خراب|ما عم|ما بيشتغل|معلق|علق|بطي|فحص|تقرير|تقارير|صلح|error|404|400|500/);
    if (!how) drop('guide');
    if (!how && !has(/جديد|تحديث|اخر|انضاف|ميزه|ميزات|شو صار|تغير|زياده/)) drop('newFeatures');
    if (!err) drop('errors', 'warden');
    if (!err && !has(/مصاري|فلوس|صندوق|مبلغ|حساب|دين|ديون|عموله|خساره|ربح|مبيعات|مصروف/)) drop('money');
    if (!has(/شحن|توصيل|مكتب|مفتي|تتبع|شركه|بريد/)) drop('shippingTracking', 'shippingOffices');
    if (ctx.rules && !has(/قاعده|قواعد|قانون|ممنوع|مسموح|شرط/)) {
      var w = slimWords(question);   /* أعلى ٦ قواعد فيها من كلام السؤال */
      var top = w.length ? ctx.rules.map(function (r) { var n = normAr(r); return { r: r, n: w.filter(function (x) { return n.indexOf(x) >= 0; }).length }; })
        .filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 6).map(function (x) { return x.r; }) : [];
      if (top.length) ctx.rules = top; else delete ctx.rules;
    }
    ctx.howto = how;
    return ctx;
  }
  function ltrNums(x) { return global.GMTBrainDesk ? GMTBrainDesk.ltrNums(x) : x; }
  async function askCore(question) {
    question = forceAI(question);
    var RT = null, slots = null, rr = null, cc = null, byAI = /^__LLM__/.test(question), raw = question.replace(/^__LLM__/, '');   /* raw: «طيب و…» بتفيد المتابعة */
    if (!byAI) { var nq = await noteQ(raw); if (nq) { LAST_SRC = 'private'; var no = new String(nq); no.__html = true; return no; } }   /* (BRAIN-Y09) قبل أيّ تنضيف للجملة */
    if (/^\s*(?:تقرير فحص|هاي المشاكل المرصودة)/.test(question)) question = '__LLM__' + question;   /* نصّ من النظام نفسه (تقرير الصحّة · الفاحص) مو سؤال عن منتج ⇐ للذكاء دغري */
    /* (مراجعة سجلّ العقل 16 ك1: «طيب. كم r100 عنا؟» راح للذكاء ⇐ «ما لقيت») حشو بأوّل الجملة ما بيغيّر المعنى */
    if (!/^__LLM__/.test(question)) question = normQ(question);
    var bcq = /باركود/.test(question) && !/^__LLM__/.test(question) && latinNum(question).match(/(?:^|\D)(\d{8,14})(?!\d)/); if (bcq) question = raw = bcq[1];   /* «وين منتج باركود 679…» ⇐ المنتج نفسه */
    /* (TASK-B0552 · B1086) الجواب المحلّي ومن السجلّ HTML موثوق مبنيّ عندنا ⇒ يُعلَّم (__html) فاللوحة تعرضه بتنسيقه — كان fmt() يهرّبه فيظهر <br><span> كنصّ */
    var asHtml = function (x) { var o = new String(x); o.__html = true; return o; };
    if (!byAI) try { var dq = await deskQ(raw); if (dq) { LAST_SRC = 'local'; histAdd(raw, dq, null); return asHtml(dq); } } catch (eD) { try { console.warn('[GMTBrain] desk', eD); } catch (_) {} }
    if (!/^__LLM__/.test(question) && isErrQuestion(question)) {
      try { LAST_SRC = 'local'; return asHtml(await sysErrorsAnswer()); } catch (_) {}
    }
    if (!/^__LLM__/.test(question)) {
      try { var vq = await voucherQ(question); if (vq) { LAST_SRC = 'private'; return asHtml(vq); } } catch (_) {}   /* بلا ذاكرة محادثة: فيه اسم الزبون */
      try { var rq = await resvQ(question); if (rq) { LAST_SRC = 'private'; return asHtml(rq); } } catch (_) {}
      try { var iq = await invoiceQ(question); if (iq) { LAST_SRC = 'private'; return asHtml(iq); } } catch (_) {}
      try { var xq = await parcelQ(question); if (xq) { LAST_SRC = 'private'; return asHtml(xq); } } catch (_) {}
      try { var oq = openQ(question); if (oq) { LAST_SRC = 'local'; return asHtml(oq); } } catch (_) {}
      try { var cq = await centerQ(question); if (cq) { LAST_SRC = 'local'; return asHtml(cq); } } catch (_) {}
      try { var fq = await floorQ(question); if (fq) { LAST_SRC = 'local'; return asHtml(fq); } } catch (_) {}
      try { var pq = await personQ(question); if (pq) { LAST_SRC = 'private'; return asHtml(pq); } } catch (_) {}
      try { var bz = await linkFirst(question) || await prepFirst(question) || await opsFirst(question) || await moneyFirst(question) || smallAnswer(question) || await bizAnswer(question); if (bz) { LAST_SRC = 'local'; histAdd(question, bz, null); return asHtml(bz); } } catch (_) {}
      try { var sg = isAdm() && await opsFirst(question, true); if (sg) { LAST_SRC = 'route_ai'; return asHtml(sg); } } catch (_) {}   /* (BRAIN-Y12) جملة تسجيل ما فهمتها القواعد */
      /* اللي علّمه الأدمن أو مطابق حرفياً بدليل العمليات ⇐ قبل الأجوبة العامّة (الأحدث والأدقّ بيغلب) */
      var sh = null; try { sh = sharedFind(question, await sharedLoad()); } catch (_) {}
      if (sh && sh.strong) { LAST_SRC = 'shared'; return asHtml(sh.html); }
      /* (BRAIN-D06) نفهم السؤال أوّلاً (قواعد · بلا رصيد): متابعة/قالب/تعليمات/فرع ⇐ الموزّع قبل localAnswer اللي بيقرا الجملة لحالها */
      try { RT = await ensureRouter(); if (RT) slots = RT.rules(raw, HIST); } catch (_) { RT = null; }
      var byRoute = function (r) { LAST_SRC = r.src || 'route'; histAdd(question, r.html, r.slots); return asHtml(r.html); };
      var first = null; if (RT && RT.first(slots)) { try { first = await RT.resolve(raw, HIST, false); } catch (_) {} if (first && first.html && !first.empty) return byRoute(first); }
      if (!(RT && RT.skipLocal(slots)) && !(first && first.empty && slots.followUp)) try { var loc = await localAnswer(question); if (loc) { LAST_SRC = 'local'; histAdd(question, loc, slots); return asHtml(loc); } } catch (_) {}
      if (RT) { try { rr = first || await RT.resolve(raw, HIST, false); } catch (_) {} if (rr && rr.html) return byRoute(rr); }
      if (sh) { LAST_SRC = 'shared'; return asHtml(sh.html); }
      if (!(RT && RT.skipLocal(slots))) {   /* كتابة بوست ⇐ مباشرةً للذكاء */
      try { cc = ccFind(question, await ccLoad()); if (cc && cc.strong) { LAST_SRC = 'cc'; return asHtml(cc.html); } } catch (_) {}
      try { var kb = kbFind(question); if (kb) LAST_SRC = 'kb'; if (kb) return asHtml(fmt(String(kb.a).replace(/<br\s*\/?>[\s\S]*$/i, '')) + '<br><span style="font-size:11px;color:#526077">📚 من سجلّ المعرفة — بلا استهلاك رصيد</span>'); } catch (_) {}
      try { var lk = await learned('k', lrnKey(question)); if (lk) { LAST_SRC = 'learn'; histAdd(question, lk, slots); return asHtml(fmt(lk) + '<br><span style="font-size:11px;color:#526077">📚 تعلّمه العقل من سؤال سابق — بلا استهلاك رصيد</span>'); } } catch (_) {}
      /* القواعد مو أكيدة ⇐ الذكاء بيفهم السؤال (خانات بس) والأرقام من المصدر */
      if (RT && slots && slots.confidence < 0.7) { try { rr = await RT.resolve(raw, HIST, true); slots = rr.slots || slots; if (rr.html) return byRoute(rr);
        if ((slots.by === 'ai' || slots.by === 'learned') && slots.intent === 'errors') { LAST_SRC = 'route_ai'; return asHtml(await sysErrorsAnswer()); }
        var cq = RT.canon(slots), ca = cq ? await localAnswer(cq) : null; if (ca) return byRoute({ html: ca, src: 'route_ai', slots: slots }); } catch (_) {} }
      if (cc && cc.kind !== 'gen') { LAST_SRC = 'cc'; return asHtml(cc.html); }   /* (B1590) سؤال مفروز (خطأ/زرّ/طريقة/شو صار) لقيناله شي ⇐ قبل الرصيد */
      }
    } else {
      question = question.replace(/^__LLM__/, '');
      try { RT = await ensureRouter(); if (RT) slots = RT.rules(raw, HIST); } catch (_) { RT = null; }
      /* (BRAIN-F33 · seq 2707) كبسة الذكاء على سؤال أرقام: النظام بيعدّ والنموذج بيشرح — كان يعدّ لحاله من القائمة فينسى قطع */
      if (byAI && RT && raw.length <= 300 && !(slots && /^(?:post|howto|where|errors|warranty|advise|compat|chat)$/.test(slots.intent))) {
        try { rr = await RT.resolve(raw, HIST, true); } catch (_) { rr = null; }
        if (!(rr && rr.html && !rr.empty && NUM_INTENT[rr.slots.intent])) rr = rr && rr.slots ? { slots: rr.slots } : null;
        if (rr && rr.slots && (rr.slots.by === 'ai' || rr.slots.by === 'learned')) slots = rr.slots;
      }
    }
    LAST_SRC = 'llm';
    var url = endpoint();
    if (!url) throw new Error('not-configured');
    try { var pb = global.GMTEndpoint && GMTEndpoint.problem && GMTEndpoint.problem(url); if (pb) { var e0 = new Error('رابط الوسيط المضبوط لا يصلح: ' + pb + '. صحّحه من «أدخل رابط الوسيط».'); e0.fixEndpoint = true; throw e0; } } catch (e1) { if (e1 && e1.fixEndpoint) throw e1; }
    var ctx = collectContext(), staffQ = srcCtx().role !== 'admin'; if (staffQ) staffCtx(ctx);
    slimCtx(ctx, question, slots && slots.intent); var howQ = !!ctx.howto; delete ctx.howto;
    // أرفق البيانات الحيّة المتعلّقة بالسؤال — كي يجيب من بياناتك لا من معرفته
    try { ctx.liveData = await collectLiveData(question); } catch (e) { ctx.liveData = { error: 'تعذّر جلب البيانات الحيّة' }; }
    /* (19 ك1) سؤال مشتريات/شحنات ما لقى له جواب محلّي ⇒ الذكاء الاصطناعي يشوف قائمة الشحنات الأوروبية الحيّة بدل «ما لقيت بالسياق» */
    /* (C2585) رقم «عالطريق» المحسوب من النظام نفسه — الذكاء بيبني عليه وما بيعدّ من حالات الطرود */
    try { var SR = await loadSources(), sl = SR && SR.fromQuestion(question); if (sl && (sl.intent === 'inbound' || sl.intent === 'stock')) { var sa = await SR.answer(sl, srcCtx()); if (sa && sa.html && !sa.empty) { ctx.liveData = ctx.liveData || {}; ctx.liveData.systemAnswer = String(sa.html).replace(/<br>/g, '\n').replace(/<[^>]+>/g, ''); ctx.liveData.systemAnswerNote = 'أرقام محسوبة من الجرد والفواتير (اعتمدها). «عالطريق» = كلّ ما لم يُستلَم في سوريا، ومنه الواصل إلى مستودع التجميع بأوروبا.'; } } } catch (_) {}
    try { if (purchIntent(question)) { var pl = await purchLive(); if (pl) { ctx.liveData = ctx.liveData || {}; ctx.liveData.euParcels = pl; ctx.liveData.euParcelsNote = 'قائمة الشحنات الأوروبية الحيّة (t=الاسم · s=الحالة: bought اشتريت · shipped انبعتت · transit بالطريق · pickup بنقطة الاستلام · delivered سلّمتها الشركة · arrived وصلت لمستودع التجميع بأوروبا (ولسّا عالطريق لسوريا حتى تُستلَم فاتورتها) · trk=عندها رقم تتبّع). عدّ منها وطابق المنتج بالاسم/الموديل/التصنيف حتى لو الكتابة بالعربي أو الأرقام عربية.'; } } } catch (_) {}
    if (staffQ) ctx.liveData = await staffLive(ctx.liveData);
    var comp = byAI && rr && rr.html ? String(rr.html) : '', compTxt = comp.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').slice(0, 1800);
    if (comp) { ctx.liveData = ctx.liveData || {}; ctx.liveData.computedAnswer = compTxt; ctx.liveData.computedNote = 'هاد الجواب حسبه النظام نفسه وهو المرجع الوحيد للأرقام. جاوب السؤال مباشرةً بجملة لثلاث جمل منه، وما تعدّ من أيّ قائمة تانية ولا تعيد القائمة كاملة (بتنعرض تحت جوابك).'; }
    var compOut = function (txt) { LAST_SRC = txt ? 'llm' : rr.src || 'route'; histAdd(question, (txt ? txt + '\n' : '') + comp, rr.slots); return asHtml((txt ? '<div data-gb-say>' + fmt(txt) + '</div><hr style="border:0;border-top:1px solid #e5e7eb;margin:10px 0">' : '') + comp); };
    /* (TASK-B0546) صفحات النظام المتعلّقة بالسؤال — كي يعرف «وين» كلّ شي بدل «ما لقيت بالسياق» */
    try { if (global.GMTTools) { var pm = (GMTTools.match ? GMTTools.match(question, staffQ ? 'staff' : 'admin') : []).slice(0, 8); ctx.systemPages = (pm.length || !howQ ? pm : GMTTools.all.filter(function (x) { return !x.p && (!staffQ || x.a === 'staff'); })).slice(0, 40).map(function (x) { return x.t + ' ⇐ ' + x.f + ' — ' + (x.d || ''); }); } } catch (_) {}
    /* (BRAIN-D06) بوست/ردّ عن منتجنا ⇐ اسمه وسعره الحقيقيين من الجرد مع الطلب */
    var isPost = !!(slots && slots.intent === 'post'), post = null;
    if (isPost && slots.product) try { post = global.GMTBrainSources && GMTBrainSources.searchProducts ? await GMTBrainSources.searchProducts(slots, srcCtx()) : null; } catch (_) {}
    if (Array.isArray(post) && post.length) { ctx.liveData = ctx.liveData || {}; ctx.liveData.postProducts = post.slice(0, 5).map(function (p) { return { name: p.name, price: Number(p.price) || 'غير معروف' }; }); }
    var r;
    try { r = await postBrain(url, { system: SYSTEM_PROMPT, context: ctx, history: HIST.slice(-6).map(function (x) { return { q: x.q, a: x.a }; }), question: question }); }
    catch (e2) {   /* الذكاء مشغول ⇐ أيّ جواب محلّي أحسن من رسالة خطأ */
      if (comp) return compOut('');
      if (post && post.length === 1 && RT) { LAST_SRC = 'route'; return asHtml(RT.localPost(post[0])); }
      if (cc) { LAST_SRC = 'cc'; return asHtml('<span style="font-size:12px;color:#92400e">🙏 الذكاء مشغول هلّق — هاد أقرب شي لقيته عنّا:</span><br>' + cc.html); }
      throw e2;
    }
    if (!r.ok && comp) return compOut('');
    if (!r.ok) {
      var bodyTxt = await r.text().catch(function () { return ''; });
      var ex = global.GMTEndpoint && GMTEndpoint.explain ? GMTEndpoint.explain(r.status, bodyTxt, url) : ('HTTP ' + r.status + ' — ' + bodyTxt.slice(0, 160));
      var er = new Error(ex); er.fixEndpoint = (r.status === 405 || r.status === 404 || r.status === 401 || r.status === 403 || r.status === 0); throw er;
    }
    var d = await r.json();
    var answer = d.answer || d.reply || d.text || (d.content && d.content[0] && d.content[0].text) || '';
    if (comp) return compOut(answer && RT.guard(answer, question + ' ' + compTxt) ? String(answer) : '');   /* رقم مو من حساب النظام ⇒ منعرض حساب النظام بس */
    if (!answer) throw new Error('ردّ فارغ من الوسيط');
    if (isPost && RT) { var pg = RT.priceGuard(answer, question + ' ' + JSON.stringify((ctx.liveData && ctx.liveData.postProducts) || '') + ' ' + HIST.slice(-3).map(function (x) { return x.q; }).join(' ')); if (pg.bad) answer = pg.text + '\n\n⚠️ ما لقيت السعر بالنظام فتركتلك مكانه فاضي — اكتبه بإيدك.'; }
    histAdd(question, answer, slots);
    try { if (!isPost) kbSave(question, answer); } catch (_) {}
    try { if (!isPost && canLearn(question, answer, slots)) learn('k', lrnKey(question), question, String(answer)); } catch (_) {}
    return answer;
  }

  /* ── الواجهة ── */
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmt(s) {
    return esc(s).replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ').replace(/\n{3,}/g, '\n\n').replace(/\n/g, '<br>');
  }

  function openScreen(text) {
    if (global.GMTScreen) { GMTScreen.open({ text: text || '' }); return; }
    var sc = document.createElement('script'); sc.src = 'gmt-screen.js?v=20261215b2998';
    sc.onload = function () { if (global.GMTScreen) GMTScreen.open({ text: text || '' }); };
    sc.onerror = function () { try { GMTAsk.alert('تعذّر تحميل وحدة تحليل الشاشة — أعد المحاولة.', { title: 'تحليل الشاشة' }); } catch (_) {} };
    (document.head || document.documentElement).appendChild(sc);
  }
  function panelCSS() {
    if (document.getElementById('gb-css')) return; var st = document.createElement('style'); st.id = 'gb-css';
    st.textContent = '#gmt-brain-panel{padding:16px!important;align-items:center!important}#gmt-brain-panel .gmt-modal-box{width:100%;max-width:680px!important;max-height:none;margin:auto;overflow:visible}' +
      '#gmt-brain-panel .gb-card{background:#fff;color:#0f172a;width:100%;height:min(760px,calc(100dvh - 32px));border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 48px rgba(0,0,0,.3);font-family:inherit}' +
      '#gmt-brain-panel .gb-head{background:#0f172a;color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none}.gb-head .gb-t{font-size:16px;font-weight:900}.gb-head .gb-s{font-size:12px;color:#cbd5e1}' +
      '#gmt-brain-panel #gb-x{background:rgba(255,255,255,.14);border:0;color:#fff;width:44px;height:44px;border-radius:12px;font-size:17px;cursor:pointer;flex:none}' +
      '#gmt-brain-panel #gb-log{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:14px;background:#f8fafc}' +
      '#gmt-brain-panel .gb-m{margin-bottom:10px;display:flex;justify-content:flex-end}#gmt-brain-panel .gb-m>div{max-width:92%;padding:10px 14px;border-radius:16px;font-size:14.5px;line-height:1.8;overflow-wrap:anywhere;background:#fff;border:1px solid #e5e7eb}' +
      '#gmt-brain-panel .gb-me{justify-content:flex-start}#gmt-brain-panel .gb-me>div{max-width:84%;background:#D5001C;border-color:#D5001C;color:#fff;font-weight:700}#gmt-brain-panel .gb-err>div{border-color:#fecaca}' +
      '#gmt-brain-panel .gb-foot{flex:none;background:#fff;border-top:1px solid #e5e7eb;padding:10px 12px calc(10px + env(safe-area-inset-bottom))}' +
      '#gmt-brain-panel #gb-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;max-height:34dvh;overflow:auto}#gmt-brain-panel #gb-chips[hidden]{display:none}' +
      '#gmt-brain-panel #gb-chips button{background:#f1f5f9;border:1px solid #e2e8f0;border-radius:999px;padding:0 12px;min-height:38px;font:inherit;font-size:13px;font-weight:700;color:#334155;cursor:pointer}' +
      '#gmt-brain-panel #gb-chips:not(.gb-all) button:nth-of-type(n+6):not(.gb-morechips){display:none}#gmt-brain-panel #gb-chips.gb-all .gb-morechips{display:none}#gmt-brain-panel #gb-chips .gb-morechips{background:#fff;color:#D5001C;border-color:#D5001C}' +
      '#gmt-brain-panel .gb-bar{display:flex;gap:8px;align-items:stretch}#gmt-brain-panel #gb-in{flex:1;min-width:0;height:46px;padding:0 13px;border:1.5px solid #cbd5e1;border-radius:12px;font:inherit;font-size:16px;color:#0f172a;background:#fff}' +
      '#gmt-brain-panel .gb-bar button{height:46px;min-width:46px;border:0;border-radius:12px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;flex:none}#gmt-brain-panel .gb-bar button[hidden]{display:none}#gmt-brain-panel #gb-more{background:#f1f5f9;color:#334155}#gmt-brain-panel #gb-ai{background:#0f172a;color:#fff}#gmt-brain-panel #gb-send{background:#D5001C;color:#fff;padding:0 18px}' +
      '#gmt-brain-panel button:focus-visible,#gmt-brain-panel input:focus-visible{outline:3px solid #60a5fa;outline-offset:1px}' +
      '@media(max-width:640px){#gmt-brain-panel{padding:0!important}#gmt-brain-panel .gmt-modal-box{max-width:none!important}#gmt-brain-panel .gmt-modal-body{padding:0}#gmt-brain-panel .gb-card{height:100dvh;border-radius:0}#gmt-brain-panel #gb-send{padding:0 14px}}';
    document.head.appendChild(st);
  }
  function openPanel(preset) {
    var old = document.getElementById('gmt-brain-panel'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
var _gmtM_SH_D04m_4 = GMTModal.open({ bare: true, id: 'gmt-brain-panel' });
    var p = _gmtM_SH_D04m_4.el;
    p.id = 'gmt-brain-panel';
    /* GMTModal supplies the overlay wrapper. */
    p.onclick = function (e) { if (e.target === p) _gmtM_SH_D04m_4.close(); };
    panelCSS();
    _gmtM_SH_D04m_4.body.innerHTML =
      '<div class="gb-card">' +
        '<div class="gb-head">' +
          '<div><div class="gb-t">🧠 عقل النظام</div>' +
          '<div class="gb-s">اسأل بلهجتك، والأرقام من بيانات النظام</div></div>' +
          '<button id="gb-x" type="button" aria-label="إغلاق">✕</button>' +
        '</div>' +
        '<div id="gb-log" role="log" aria-live="polite"></div>' +
        '<div class="gb-foot">' +
          '<div id="gb-chips"></div>' +
          '<div class="gb-bar">' +
            '<button id="gb-more" type="button" aria-expanded="false" aria-controls="gb-chips" aria-label="أسئلة جاهزة" title="أسئلة جاهزة" hidden>☰</button>' +
            '<input id="gb-in" placeholder="اكتب سؤالك…" autocomplete="off" enterkeyhint="send">' +
            '<button id="gb-ai" type="button" title="جاوب بالذكاء الاصطناعي (بيستهلك رصيد)" aria-label="جاوب بالذكاء">✨</button>' +
            '<button id="gb-send" type="button">اسأل</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var log = p.querySelector('#gb-log'), input = p.querySelector('#gb-in'), more = p.querySelector('#gb-more');
    /* (seq 2707) الأسئلة الجاهزة أوّل ما تفتح بس؛ بلّشت المحادثة ⇒ بتختفي، وبترجع من زرّها */
    function chipsShow(on, started) { var b = p.querySelector('#gb-chips'); if (!b) return; b.hidden = !on; if (started) { more.hidden = false; b.classList.add('gb-all'); } more.setAttribute('aria-expanded', String(!!on)); }
    more.onclick = function () { chipsShow(p.querySelector('#gb-chips').hidden, true); };
    p.querySelector('#gb-x').onclick = function () { _gmtM_SH_D04m_4.close(); };

    function add(who, html, tone) {
      var d = document.createElement('div');
      var mine = who === 'me';
      d.className = 'gb-m ' + (mine ? 'gb-me' : 'gb-bot') + (tone === 'err' ? ' gb-err' : '');
      d.innerHTML = '<div>' + html + '</div>';
      if (mine) chipsShow(false, true);
      log.appendChild(d); log.scrollTop = log.scrollHeight;
      return d;
    }

    var ctx = collectContext();
    var nErr = (ctx.errors || []).length;
    if (!preset) setTimeout(function () { if (document.body.contains(p)) dailyBrief(add); }, 600), desk().then(function (D) { return D && D.warn(deskIO(), h); }).then(function (w) { if (w && document.body.contains(p)) add('bot', w); }).catch(function () {});   /* بعد الترحيب */
    if (!isAdm()) add('bot', '<b>أهلاً 👋</b><br>اسألني وأنا بجاوبك من النظام:<br>• كم باقي من أيّ منتج وبأيّ فرع<br>• سعر المبيع، وشو بيركب على كاميرا الزبون<br>• وين وصل أوردر من فرعك<br>• كم معك بالصندوق وكم ربحك<br>• كيف بتعمل أيّ شي بنقطة البيع');
    else add('bot', '<b>أهلاً 👋</b><br>أنا عقل النظام. بقدر:<br>' +
      '• أفسّرلك أي خطأ — شو يعني وهل هو خطير وشو تأثيره<br>' +
      '• أشرحلك أي خطوة بالنظام (مفيد للموظف الجديد)<br>' +
      '• أقترح تطويرات<br><br>' +
      (nErr ? '<span style="color:#b91c1c">⚠️ رصدت <b>' + nErr + '</b> خطأ بهالجلسة — اسألني عنهم.</span>'
            : '<span style="color:#15803d">✅ ما في أخطاء مرصودة بهالصفحة.</span>') + '<br><span data-syserr style="font-size:12px;color:#526077">📡 جارٍ فحص أخطاء النظام كلّه…</span>');
    /* (BRAIN-Y09) «بيرجعلك فيها» — تذكير بالملاحظات المفتوحة */
    if (!preset) noteRpc('list').then(function (r) { var k = r && r.ok && (r.list || []).length; if (k) add('bot', '📒 عندك <b>' + k + '</b> ' + (k > 10 ? 'ملاحظة مفتوحة' : k > 1 ? 'ملاحظات مفتوحة' : 'ملاحظة مفتوحة') + ' — اكتب «ملاحظاتي».'); }).catch(function () {});
    /* (B1593) سطر أخطاء النظام كلّه (مو بس هالصفحة) */
    ensureSysErr().then(function () { return global.GMTSysErr ? GMTSysErr.load(7) : null; }).then(function (G) {
      var sp = log.querySelector('[data-syserr]'); if (!sp) return;
      if (!G) { sp.textContent = '⚠️ ما قدرت اقرا سجلّ أخطاء النظام هلّق.'; return; }
      var live = G.filter(function (g) { return g.state !== 'fixed'; }), crit = live.filter(function (g) { return g.sev === 'crit'; }).length;
      sp.innerHTML = live.length ? '<span style="color:#b91c1c">📡 بالنظام كلّه آخر ٧ أيّام: <b>' + live.length + '</b> نوع خطأ مفتوح' + (crit ? ' (🚨 ' + crit + ' حرج)' : '') + ' — اضغط «فسّرلي الأخطاء الحالية».</span>' : '<span style="color:#15803d">📡 النظام كلّه: ما في أخطاء مفتوحة آخر ٧ أيّام.</span>';
    }).catch(function () {});

    var chips = [
      /* (١١ ت١ — Notes ٨ ت١ ١٠:٢٠م) «زر اسمه تحليل الشاشة: صورة منتج أو طلب زبون برسالة نصّية، أو الاثنين معاً» */
      ['🖼️ تحليل الشاشة', '__SCREEN__'],
      ['🔴 فسّرلي الأخطاء الحالية', 'في أخطاء مرصودة بالنظام هلق؟ فسّرلي كل واحد: شو يعني، هل هو خطير، شو تأثيره على الشغل، وشو الحل.'],
      ['📘 كيف أستعمل هالصفحة؟', 'أنا موظف جديد — اشرحلي هالصفحة خطوة بخطوة: شو بتعمل وشو أهم الأزرار وشو الأخطاء الشائعة.'],
      ['🏦 كيف بيتحسب الصندوق؟', 'كيف بيتحسب رقم الصندوق بالنظام؟ وشو بيزيده وشو بينقّصه؟'],
      ['📦 كم باقي من منتج؟', 'كم باقي من منتج (اكتب اسمه أو الباركود بدل هالجملة) وبأي فرع؟'],
      ['🚚 وين وصل أوردر؟', 'وين وصل أوردر الزبون (اكتب اسم الزبون أو رقم التتبع بدل هالجملة)؟'],
      ['🛍️ رشّحلي لزبون', 'زبون بدّو (اكتب المواصفات بدل هالجملة: مثلاً راس إضاءة 100 وات) — شو عندنا؟ أعطيني الخيارات بأسعارها ورسالة جاهزة أبعتلو ياها.'],
      ['🩺 افحص صحة النظام', '__HEALTH__'],
      /* (ARC-MD-10#42 · البند ١٤٢ «العقل يجرّب العمليات الكاملة») الفاحص الشامل GMTAutoTest (gmt-staff.js) من داخل العقل:
         يفرض الوضع التدريبي ويتأكّد أنّ الكتابة معترَضة قبل أيّ ضغطة ⇒ لا كتابة في القاعدة الحقيقية · بلا وسيط ولا رصيد · للأدمن فقط */
      ['🧪 جرّب العمليات الكاملة', '__AUTOTEST__'],
      ['🎯 علامة العقل', '__SELFTEST__'],
      ['💡 شو فيه يتطوّر؟', 'حسب القواعد والبلاغات المرفقة، شو أهم شي ناقص أو يحتاج تطوير بهالصفحة؟'],
      /* (ص) البند ١٤٥: «يولّد برومبتات للصور لا الصور نفسها» */
      ['🎨 برومبت صورة لمنتج', 'اكتب لي برومبت إنجليزي مفصّل لتوليد صورة إعلانيّة لمنتج (اكتب اسم المنتج بدل هالجملة): خلفية بيضاء نظيفة، إضاءة استوديو ناعمة، زاوية ثلاثة أرباع، ظلّ خفيف، بلا أيّ نص أو شعار. أعطني برومبتاً طويلاً وآخر قصيراً — البرومبت فقط، لا تولّد صورة.'],
      /* (ف) منتجٌ من علي بابا */
      ['🔎 منتج من علي بابا', '__ALIBABA__'],
      ['📚 ما تعلّمه العقل', '__KB__'],
      ['📜 أسئلة ما عرف يجاوبها', '__BRAINLOG__'],
      ['📊 تقرير الأسئلة الفاشلة', '__BRAINREP__'],
      ['📈 استهلاك الذكاء', '__USAGE__'],
      /* (ش) البند ٢١٣: كليشة البوست الدائمة — بصياغة العقل */
      ['📣 بوست عرض', 'اكتب بوست عرض لإنستغرام وفيسبوك لمنتج (اكتب اسمه وسعره بدل هالجملة). ابدأ دائماً بـ«احصل من مجموعة ميديا تيك التجارية على العرض…» واختم بـ«الحساب الرسمي بوكالة كانون — ميديا تيك». قصير، ٤–٦ أسطر، بلا مبالغة ولا وعود غير صحيحة، مع ٣ هاشتاغات.'],
    ];
    var chipBox = p.querySelector('#gb-chips');
    var _admChip = false; try { _admChip = !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) {}
    chips = chips.filter(function (c) { return (c[1] !== '__AUTOTEST__' || (_admChip && global.GMTAutoTest && typeof GMTAutoTest.run === 'function')) && (c[1] !== '__SELFTEST__' || _admChip) && (c[1] !== '__BRAINLOG__' || _admChip) && (c[1] !== '__USAGE__' || _admChip) && (c[1] !== '__BRAINREP__' || _admChip); });
    /* (BRAIN-F23) الموظّف: أزرار شغله بس */
    if (!isAdm()) chips = [['📦 كم باقي من منتج؟'], ['🚚 وين وصل أوردر؟'], ['🛍️ رشّحلي لزبون'], ['🧾 صندوقي وربحي', 'كم معي بالصندوق وكم عمولتي'], ['📈 مبيعات فرعي', 'مبيعات الشهر'], ['🖼️ تحليل الشاشة'], ['📘 كيف أستعمل هالصفحة؟'], ['📣 بوست عرض'], ['📚 ما تعلّمه العقل']]
      .map(function (w) { return w[1] ? w : chips.filter(function (c) { return c[0] === w[0]; })[0]; }).filter(Boolean);
    chips.forEach(function (c) {
      var b = document.createElement('button');
      b.textContent = c[0];
b.type = 'button';
      b.onclick = function () {
        /* (مراجعة سجلّ العقل: أزرار «اكتب اسمه بدل هالجملة» كانت تنرسل كما هي ⇐ «ما لقيت») تعبئة الخانة وتحديد الجزء المطلوب بدل الإرسال */
        var m = /\((اكتب[^)]*بدل هالجملة[^)]*)\)/.exec(c[1]);
        if (m) { input.value = c[1]; input.focus(); try { var i0 = c[1].indexOf(m[0]); input.setSelectionRange(i0, i0 + m[0].length); } catch (_) {} return; }
        send(c[1]);
      };
      chipBox.appendChild(b);
    });
    if (chips.length > 6) { var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'gb-morechips'; mb.textContent = 'المزيد'; mb.onclick = function () { chipBox.classList.add('gb-all'); }; chipBox.appendChild(mb); }

    var busy = false;
    var lastQ = '';
    async function send(q) {
      q = (q || input.value || '').trim();
      if (q === '__ALIBABA__') { productImportDialog(null); return; }
      if (q === '__KB__') { kbPanel(); return; }
      if (q === '__BRAINLOG__') { brainLogPanel(); return; }
      if (q === '__USAGE__') { if (!isAdm()) return; add('me', '📈 استهلاك الذكاء'); var us = add('bot', '<span style="opacity:.5">عم أجمّع…</span>'), ud = us.querySelector('div'); try { ud.innerHTML = await usageReport(); } catch (e) { ud.textContent = 'ما قدرت اقرا القياس. ' + (e && e.message || ''); } log.scrollTop = log.scrollHeight; return; }
      if (q === '__BRAINREP__') { add('me', '📊 تقرير الأسئلة الفاشلة'); var rp = add('bot', '<span style="opacity:.5">عم أجمّع السجلّ…</span>'); try { rp.querySelector('div').innerHTML = await blReport(); } catch (e) { rp.querySelector('div').innerHTML = 'تعذّر: ' + h(e.message); } log.scrollTop = log.scrollHeight; return; }
      if (q === '__SELFTEST__') {
        add('me', '🎯 علامة العقل');
        var st0 = add('bot', '<span style="opacity:.5">عم جرّب بنك الأسئلة…</span>');
        var R = await selfTest().catch(function (e) { return { error: e.message }; });
        st0.querySelector('div').innerHTML = R.error ? 'تعذّر: ' + h(R.error) :
          '<b style="font-size:16px;color:' + (R.score === 100 ? '#15803d' : R.score >= 85 ? '#b45309' : '#b91c1c') + '">🎯 ' + R.score + '%</b> — ' + R.pass + ' من ' + R.total + ' سؤال' +
          '<div style="font-size:12px;color:#475569">' + Object.keys(R.byType).map(function (k) { return ({ where: 'وين', how: 'كيف', advise: 'اقتراحات' }[k] || k) + ' ' + R.byType[k].pass + '/' + R.byType[k].total; }).join(' · ') + '</div>' +
          (R.fails.length ? '<div style="margin-top:6px;font-size:12.5px"><b>الغلط:</b><br>' + R.fails.slice(0, 15).map(function (f) { return '• «' + h(f.q) + '» — ' + h(f.why); }).join('<br>') + '</div>' : '<div style="color:#15803d;margin-top:4px">✅ كلّ الأسئلة صحّ</div>');
        log.scrollTop = log.scrollHeight; return;
      }
      if (q === '__SCREEN__') { openScreen(); return; }
      if (q === '__AUTOTEST__') {
        add('me', '🧪 جرّب العمليات الكاملة');
        var AT = global.GMTAutoTest;
        if (!AT || typeof AT.run !== 'function') { add('bot', 'الفاحص الشامل غير محمّل في هذه الصفحة.'); return; }
        var tr = !!(global.GMTSandbox && GMTSandbox.active);
        var t1 = add('bot', tr ? '<span style="opacity:.6">أجرّب أزرار هذه الصفحة وعمليّاتها في الوضع التدريبي (لا شيء يُحفظ)…</span>'
                               : 'سأدخل <b>الوضع التدريبي</b> أوّلاً (تُعاد الصفحة تحميلها) ثمّ يبدأ الفحص وحده — لا شيء يُكتب في القاعدة الحقيقية.');
        try { await AT.run(); } catch (e) { t1.querySelector('div').innerHTML = '⚠️ تعذّر الفحص: ' + esc(e && e.message || e); return; }
        var rs = []; try { rs = (AT.results && AT.results()) || []; } catch (_) {}
        if (tr && rs.length) {
          var nOk = rs.filter(function (x) { return x.status === 'ok'; }).length, bad = rs.filter(function (x) { return x.status === 'fail'; });
          t1.querySelector('div').innerHTML = (bad.length ? '<b style="color:#b91c1c">⚠️ ' + bad.length + ' فشل</b>' : '<b style="color:#15803d">✅ لا فشل</b>') + ' · ' + nOk + ' نجح من ' + rs.length + ' فحص' +
            (bad.length ? '<br>' + bad.slice(0, 8).map(function (x) { return '• ' + esc(x.title || '') + (x.detail ? ' — ' + esc(String(x.detail).slice(0, 120)) : ''); }).join('<br>') : '') +
            '<br><span style="opacity:.6">التقرير الكامل في نافذة الفاحص.</span>';
        }
        return;
      }
      if (q === '__HEALTH__') {
        add('me', '🩺 افحص صحة النظام');
        var t0 = add('bot', '<span style="opacity:.5">جارٍ الفحص…</span>');
        var res = await healthReport(true).catch(function (e) { return { error: e.message }; });
        t0.querySelector('div').innerHTML = res && res.offline ? '<b style="color:#b45309">النت ضعيف أو مقطوع على هالجهاز</b><br>ما قدرت افحص. جرّب بعد شوي — ما في عطل بالنظام مرصود.' : res && res.ok
          ? '<b style="color:#15803d">✅ النظام سليم</b><br>ما في مشاكل مرصودة.'
          : '<b style="color:#b91c1c">⚠️ ' + ((res && res.issues) || []).length + ' مشكلة</b><br>' +
            fmt(((res && res.issues) || []).join('\n')) +
            (res && res.sent ? '<br><br><span style="color:#15803d">📨 أُرسل التقرير على تيليجرام</span>'
                             : '<br><br><span style="opacity:.6">لإرسال التقارير تلقائياً: <button id="gb-tg" style="background:#0f172a;color:#fff;border:0;border-radius:8px;padding:4px 10px;font-weight:800;font-size:11px;cursor:pointer;font-family:inherit">اضبط تيليجرام</button></span>');
        var tb = t0.querySelector('#gb-tg'); if (tb) tb.onclick = function () { gmtSetTelegram(); };
        return;
      }
      if (!q || busy) return;
      busy = true; input.value = '';
      q = forceAI(q); lastQ = q.replace(/^__LLM__/, '');
      add('me', ltrNums(esc(q.replace(/^__LLM__/, ''))));
      var t = add('bot', '<span style="opacity:.5">جارٍ التفكير…</span>');
      try {
        LAST_SRC = '';
        var a = await ask(q);
        if (a && a.__q != null) lastQ = a.__q;   /* (BRAIN-F02) «ابحث» ⇐ زرّ الذكاء والسجلّ على السؤال الأصلي مو على الكلمة */
        t.querySelector('div').innerHTML = ltrNums((a && a.__html) ? String(a) : fmt(a));
        if (LAST_SRC && LAST_SRC !== 'llm' && LAST_SRC !== 'private' && lastQ) t.querySelector('div').insertAdjacentHTML('beforeend', '<div style="margin-top:6px"><button type="button" data-ga-act="llm" data-q="' + esc(lastQ).replace(/"/g, '&quot;') + '" style="border:1.5px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:9px;padding:4px 10px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer">✨ جاوب بالذكاء (بيستهلك رصيد)</button></div>');
        brainLog(a && a.__q || q, LAST_SRC || 'local', a);
      } catch (e) {
        brainLog(q, 'err', e && e.message);
        if (String(e.message) === 'not-configured') {
          t.querySelector('div').innerHTML =
            '<b>لم يُفعَّل بعد</b><br>عقل النظام يحتاج وسيطاً آمناً (Edge Function) — المفتاح لا يوضع في الكود.<br>' +
            'خطوات التفعيل في صفحة <b>تفعيل عقل النظام</b> (تفعيل_عقل_النظام.html).<br><br>' +
            '<button id="gb-cfg" style="background:#0f172a;color:#fff;border:0;border-radius:9px;padding:6px 14px;font-weight:800;font-size:12px;cursor:pointer;font-family:inherit">أدخل رابط الوسيط</button>';
          var cb = t.querySelector('#gb-cfg');
          if (cb) cb.onclick = function () { configure(); };
        } else if (e && e.busy) {
          t.querySelector('div').innerHTML = fmt(e.message);
        } else {
          t.querySelector('div').innerHTML = '<span style="color:#b91c1c">تعذّر الاتصال: ' + fmt(e.message) + '</span>' +
            (e.fixEndpoint ? '<br><br><button id="gb-cfg2" style="background:#0f172a;color:#fff;border:0;border-radius:9px;padding:6px 14px;font-weight:800;font-size:12px;cursor:pointer;font-family:inherit">أدخل رابط الوسيط الصحيح</button>' : '');
          var cb2 = t.querySelector('#gb-cfg2'); if (cb2) cb2.onclick = function () { configure(); };
        }
      }
      busy = false;
      log.scrollTop = log.scrollHeight;
    }
    /* (TASK-B0552 · B1086 «ما فيها شغل») أزرار جواب الترشيح: 📋 نسخ · 🧾 عرض سعر · 🔎 فتح · فلاتر · 🧠 بالتفصيل */
    /* على منطقة الرسائل لا على اللوحة: الصندوق الداخلي بيوقّف انتشار الضغطة (كي ما تتسكّر اللوحة) فما كانت توصل */
    log.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-ga-act]'); if (!b) return;
      var a = b.getAttribute('data-ga-act'), d = function (k) { return b.getAttribute('data-' + k) || ''; };
      if (a === 'copy1' || a === 'copyAll') {
        var txt = d('t'), done = function () { var o = b.textContent; b.textContent = '✓ نُسخ — الصقه للزبون'; setTimeout(function () { b.textContent = o; }, 1800); };
        var manual = function () { try { if (window.GMTAsk && GMTAsk.prompt) GMTAsk.prompt('انسخ النصّ:', { title: 'نسخ', value: txt, okText: 'تمّ' }); } catch (_) {} };   /* (t_no_native_dialogs) بلا prompt المتصفّح */
        try { navigator.clipboard.writeText(txt).then(done, manual); } catch (_) { manual(); }
        return;
      }
      if (a === 'quote') { location.href = 'quote.html?add=' + encodeURIComponent(d('ids')); return; }
      if (a === 'open') { window.open('inventory.html?pid=' + encodeURIComponent(d('id')) + '&view=det', '_blank'); return; }
      if (a === 'ask') { send(d('q')); return; }
      if (a === 'llm') { send('__LLM__' + d('q')); return; }
    });
    p.querySelector('#gb-send').onclick = function () { send(); };
    p.querySelector('#gb-ai').onclick = function () { var v = input.value.trim() || lastQ; if (v) send('__LLM__' + forceAI(v).replace(/^__LLM__/, '')); else input.focus(); };
    input.onkeydown = function (e) { if (e.key === 'Enter') send(); };
    desk();   /* جاهز قبل أوّل سؤال */
    if (preset) send(preset);
  }

  async function configure() {
    var cur = endpoint();
    var v = await (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('رابط وسيط عقل النظام (Supabase Edge Function):\n\nمثال:\nhttps://<project>.supabase.co/functions/v1/gmt-brain\n\n(المفتاح يبقى داخل الوسيط ولا يظهر في الكود)', { value: cur });
    if (v === null) return;
    v = v.trim();
    var pb2 = v && window.GMTEndpoint && GMTEndpoint.problem ? GMTEndpoint.problem(v) : '';
    if (pb2) { if (window.GMTAsk && GMTAsk.alert) GMTAsk.alert('لم يُحفَظ: ' + pb2, { title: 'رابط لا يصلح', icon: 'danger' }); else alert('⛔ لم يُحفَظ: ' + pb2); return; }
    try { v ? localStorage.setItem(CFG_KEY, v) : localStorage.removeItem(CFG_KEY); } catch (_) {}
    /* (٨ ت — تدقيق المطابقة) «يقول حُفظ ولا يُحفظ»: كان يكتب على هذا الجهاز فقط، ثمّ عند التحميل التالي تكتب
       gmt-endpoint.js قيمةَ القاعدة فوقه. الآن يُحفظ في إعدادات النظام (gmt_settings) لكل الأجهزة — كبقيّة الروابط. */
    var sys = false;
    try { if (window.GMTEndpoint && GMTEndpoint.set) { var r = await GMTEndpoint.set('brain', v); sys = !!(r && r.system !== false); } } catch (e) {
      alert('⚠️ حُفظ على هذا الجهاز فقط — تعذّر حفظه للنظام: ' + ((e && e.message) || e)); return;
    }
    alert(v ? ('✅ حُفظ الرابط' + (sys ? ' لكل الأجهزة' : ' على هذا الجهاز') + ' — جرّب السؤال الآن.') : '🗑️ أُزيل الرابط.');
  }

  /* ══ التقرير التلقائي: «إذا شاف أخطاء يراسلك» (2026-08-26 · طلب المالك) ══
     مرّة يومياً بصمت: يشغّل الفحص الذاتي + يقرأ البلاغات. إن وُجدت مشاكل،
     يطلب من كلود شرحاً مختصراً ثم **يرسله على تيليجرام**.
     🔕 لا يرسل شيئاً إن كان النظام سليماً — لا إزعاج بلا سبب.
     🔒 قراءة فقط · لا يصلح شيئاً · التنفيذ يبقى بيدك. */
  var RPT_KEY = 'gmt_brain_report_last';

  function tg() {
    var C = global.GMT_CONFIG || global.CONFIG || {};
    var G = global.GMT_TELEGRAM || {};   /* (ر) بوت التبليغ في مكانٍ واحد — كان التقرير يفشل لأنّ الرمز لم يكن على أغلب الصفحات */
    /* (17 ت1 · اختراق البوت) لا مفتاح بوتٍ في المتصفّح إطلاقاً: العلامة «gmt-relay» دائماً، والوسيط gmt-tg يعرف البوت.
       كان يقبل مفتاحاً محفوظاً على الجهاز (gmt_tg_token) فيرسل مباشرةً لتيليغرام خارج الوسيط. القناة الافتراضيّة: قناة الأدمن. */
    var tok = 'gmt-relay';
    var chat = global.TELEGRAM_CHAT_ID || C.TELEGRAM_CHAT_ID || G.chat || '-1003870992994';
    try { localStorage.removeItem('gmt_tg_token'); } catch (_) {}
    return { tok: tok, chat: chat };
  }

  async function sendTG(text) {
    var t = tg(); if (!t) return false;
    try {
      var r = await fetch('https://api.telegram.org/bot' + t.tok + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: t.chat, text: text, parse_mode: 'HTML' })
      });
      if (!r.ok) console.warn('[GMT] تعذّر إرسال تقرير الصحة:', r.status);
      return r.ok;
    } catch (e) { console.warn('[GMT] استثناء إرسال التقرير:', e); return false; }
  }

  var NET_RX = /لا اتصال ب(القواعد|الإنترنت)|قاعدةٌ لم تردّ الآن|تعذّر التحقّق من \d+ ملفّ|Failed to fetch|Load failed|NetworkError|انقطع الطلب|signal is aborted|AbortError|timed? ?out/i;
  async function healthReport(force) {
    var issues = [];
    // ① الفحص الذاتي (أصول · جداول · دوال · هوية · عامل الخدمة)
    try {
      if (global.GMTSelfCheck) {
        var res = await GMTSelfCheck.run(false);
        (res || []).forEach(function (r) {
          if (r.level === 'bad')  issues.push('🔴 ' + r.title + (r.detail ? ' — ' + r.detail : ''));
          if (r.level === 'warn') issues.push('🟠 ' + r.title + (r.detail ? ' — ' + r.detail : ''));
        });
      }
    } catch (_) {}
    // ② بلاغات البوتات
    try {
      if (global.GMTMoneyGuard && GMTMoneyGuard.incidents) {
        var mi = GMTMoneyGuard.incidents();
        if (mi && mi.length) issues.push('🔴 حوادث مالية مرصودة: ' + mi.length);
      }
    } catch (_) {}
    // ③ أخطاء الجلسة
    var errs = errLog.filter(function (x) { return !NET_RX.test(String(x)); });
    if (errs.length) issues.push('🟠 أخطاء جلسة: ' + errs.length + ' — ' + errs.slice(-3).join(' | ').slice(0, 300));

    /* (NOTIF-F09 · seq 2619) انقطع النت ثواني عالجهاز وقت الفحص ⇒ كان ينبعت للمالك «لا اتصال بالقواعد (MAIN · STORE · SITE)» والسيرفر شغّال.
       نت الجهاز مو مشكلة نظام: بنشيل بنوده · ما ضلّ غيرها ⇒ ما بينبعت شي وبينعاد الفحص بعد ٢٠ دقيقة */
    var net = issues.filter(function (x) { return NET_RX.test(x); });
    if (net.length) issues = issues.filter(function (x) { return !NET_RX.test(x); });

    lastHealth = { at: Date.now(), issues: issues.slice(0, 20) };   // (OWN-05#13) يُرفق مع أسئلة العقل التالية
    if (!issues.length && net.length) {
      if (force) showLocal('النت ضعيف أو مقطوع على هالجهاز — ما قدرنا نفحص، جرّب بعد شوي');
      return { ok: false, offline: true, issues: [] };
    }
    if (!issues.length) {
      if (force) showLocal('✅ النظام سليم — ما في مشاكل مرصودة');
      return { ok: true, issues: [] };
    }

    // اطلب شرحاً مختصراً من كلود (إن كان مُفعَّلاً)، وإلا أرسل القائمة الخام
    var body = issues.join('\n');
    if (endpoint()) {
      try {
        body = await ask('هاي المشاكل المرصودة بالنظام:\n' + issues.join('\n') +
          '\n\nاكتب تقريراً مختصراً جداً (بحدود 8 أسطر): لكل مشكلة سطر واحد فيه الخطورة (🔴/🟠/⚪) وشو تأثيرها العملي وشو الحل بكلمتين. بلا مقدّمات ولا خواتيم.');
      } catch (e) { /* نُرسل القائمة الخام */ }
    }
    var msg = '🩺 <b>تقرير صحة نظام GMT</b>\n' +
      new Date().toLocaleString('ar-SY') + ' · صفحة: ' + page + '\n' +
      '──────────\n' + body;
    var sent = await sendTG(msg);
    if (!sent) showLocal('⚠️ وُجدت ' + issues.length + ' مشكلة — تعذّر إرسال التقرير على تيليجرام');
    return { ok: false, issues: issues, sent: sent };
  }

  function showLocal(text) {
    try { console.warn('[GMT تقرير الصحة] ' + text); } catch (_) {}
  }

  /* تشغيل تلقائي: مرّة كل 24 ساعة، بصمت */
  (function autoReport() {
    function go() {
      var last = 0;
      try { last = Number(localStorage.getItem(RPT_KEY)) || 0; } catch (_) {}
      if (Date.now() - last < 86400000) return;
      setTimeout(function () {
        /* (CRIT-F06 · seq 2495) بيقرا الجرد والمتجر كاملين (~٣ م.ب) ⇒ صفحة وحدة بس باليوم، ومو أوّل ما تفتح: الحجز قبل القراءة مو بعدها */
        try { if (Date.now() - (Number(localStorage.getItem(RPT_KEY)) || 0) < 86400000) return; localStorage.setItem(RPT_KEY, String(Date.now() - 86400000 + 1200000)); } catch (_) {}
        healthReport(false).then(function (h) {
          if (h && h.offline) return;   /* الحجز فوق (٢٠ دقيقة) بيضلّ ⇒ بينعاد بعدها */
          try { localStorage.setItem(RPT_KEY, String(Date.now())); } catch (_) {}
        }).catch(function () {});
      }, 40000);   // بعد استقرار الصفحة وانتهاء الفحص الذاتي
    }
    if (document.readyState === 'complete') go(); else addEventListener('load', go);
  })();

  window.gmtSetTelegram = async function () {
    /* (17 ت1) لم يعد يُطلب مفتاح بوت هنا — المفتاح سرٌّ في الوسيط (Supabase ← Edge Functions ← Secrets ← TG_BOT_TOKEN) */
    var msg = 'تقرير الصحة يُرسَل عبر وسيط النظام إلى قناة الأدمن. لا تكتب مفتاح البوت في أي مكانٍ داخل النظام: يوضع مرّةً واحدة في إعدادات الخادم (Supabase ← Edge Functions ← Secrets ← TG_BOT_TOKEN).';
    if (window.GMTAsk && GMTAsk.alert) await GMTAsk.alert(msg); else console.info(msg);
  };


  /* (seq B1041 · B1047 «ما عم لاقي عقل النظام») الزرّ العائم تزيله قاعدة «لا أزرار عائمة» (gmt-nofab) ⇒ العقل كان بلا مدخل في أغلب الصفحات.
     الآن: زرّ 🧠 ثابت في الشريط العلويّ المشترك (.gmt-refresh-bar — بجانب «شو الجديد» والتحديث) في كلّ صفحة داخلية. */
  function mountBar(tries) {
    try {
      if (!(global.GMT_INTERNAL === true || global.GMT_INTERNAL === 1)) return;
      if (document.getElementById('gmt-brain-btn')) return;
      var host = document.querySelector('.gmt-refresh-bar') || document.getElementById('gmt-refresh-bar');
      if (!host) { if ((tries || 0) < 20) setTimeout(function () { mountBar((tries || 0) + 1); }, 500); return; }
      var b = document.createElement('button');
      b.id = 'gmt-brain-btn'; b.type = 'button'; b.title = '🧠 عقل النظام — اسأل عن أيّ خطأ أو خطوة'; b.setAttribute('aria-label', 'عقل النظام');
      b.setAttribute('data-keep-fab', '1'); b.textContent = '🧠';
      b.style.cssText = 'position:relative;width:30px;height:30px;border-radius:9px;border:1px solid rgba(0,0,0,.08);background:#fff;color:#0f172a;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1;padding:0;font-family:inherit';
      b.onclick = function () { openPanel(); };
      host.insertBefore(b, host.firstChild);
    } catch (_) {}
  }
  function mount() {
    mountBar(0);
    /* (2026-08-26 · طلب المالك) الصفحة التي فيها زر «🧠 عقل النظام» ضمن أزرارها العلوية
       لا تحتاج زراً عائماً — كان يركب فوق المحتوى. */
    try { if (document.querySelector('[onclick*="GMTBrain.open"]')) return; } catch (_) {}
    if (document.getElementById('gmt-brain-fab')) return;
    var b = document.createElement('button');
    b.id = 'gmt-brain-fab';
    b.title = 'عقل النظام — اسأل عن أي خطأ أو خطوة';
    b.textContent = '🧠';
    b.style.cssText = 'position:fixed;bottom:18px;inset-inline-end:18px;z-index:2147483300;width:52px;height:52px;' +
      'border-radius:999px;background:#0f172a;color:#fff;border:0;font-size:22px;cursor:pointer;' +
      'box-shadow:0 6px 22px rgba(0,0,0,.3);transition:transform .15s';
    b.onmouseenter = function () { b.style.transform = 'scale(1.08)'; };
    b.onmouseleave = function () { b.style.transform = 'scale(1)'; };
    b.onclick = function () { openPanel(); };
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  global.GMTBrain = { _floor: floorTerm, _link: linkIntent, _need: function (q) { var u = understand(q); return { advise: isAdvise(q), groups: u.groups, budget: u.need.budget }; }, _postBrain: postBrain, _blType: blType, _ccFind: function (q) { return ccLoad().then(function (C) { return ccFind(q, C); }); }, _qKind: qKind, _composeHint: composeHint, _noElectric: noElectric, _dropElectric: dropElectric, _dropUnsure: dropUnsure, _normSpecs: normSpecs, _mergeComplete: mergeComplete, _completeSys: COMPLETE_SYS, _compatSys: COMPAT_SYS, _isAccessory: isAccessory, _mergeCompat: mergeCompat, _skey: skey, _srcCtx: srcCtx, _localAnswer: function (q) { return localAnswer(q); }, _advise: function (q) { return adviseCandidates(q); }, selfTest: selfTest, understand: understand, _live: function (q) { return collectLiveData(q); }, _context: function () { return collectContext(); }, _searchTerm: function (q) { return searchTerm(q); }, _slim: slimCtx, importProduct: importProduct, searchCandidates: searchCandidates, productImportDialog: productImportDialog,
    open: openPanel,
    askJSON: askJSON, ask: ask, learned: learned, learn: learn, _canLearn: canLearn,
    configure: configure,
    context: collectContext,
    explainErrors: function () { openPanel('في أخطاء مرصودة بالنظام هلق؟ فسّرلي كل واحد: شو يعني، هل هو خطير، شو تأثيره، وشو الحل.'); },
    analyzeScreen: openScreen,
    healthReport: function () { return healthReport(true); },   // تشغيل يدوي فوري
    isReady: function () { return !!endpoint(); },
    telegramReady: function () { return !!tg(); }
  };
  /* (BRAIN-Y07) «افتح معبّاية» من بطاقة عملية — بصفحة الإدارة بس */
  if (/[?&](?:bop|bprice|bbar)=/.test(String(global.location.search))) lazy('gmt-brain-ops.js?v=20261215b3051', 'GMTBrainOps').then(function (P) { if (P && P.fill) return P.fill(); }).catch(function (e) { console.warn('[GMTBrain] bop', e); });
  /* (BRAIN-Y04) رابط «افتح فاتورة النقل معبّاية» — بصفحة الجرد بس */
  if (/[?&]trf=/.test(String(global.location.search))) lazy('gmt-brain-prep.js?v=20261215b2382', 'GMTBrainPrep').then(function (P) { if (P && P.fill) return P.fill(); }).catch(function (e) { console.warn('[GMTBrain] trf', e); });
})(window);
