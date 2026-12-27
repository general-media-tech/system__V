/* ═══ (seq B1300 · TASK-B0613) تطبيق المتجر مستقلّ + تحويل الدومين — نسخة مطابقة في gmt-config.js وgmt-core.js (تعمل مرّة) ═══
   المالك: «تثبيته ما يفتح رئيسيه النظام وما يدخل طاول على النظام ليكون مستقل … صفحات الزبون · وايضا بدي لما يثبته يدخل على الموقع الالكتروني اللي راح نشتغل عليه»
   ① التطبيق المثبَّت (?app=store) = صفحات الزبون بس: أيّ صفحة نظام ⇐ بترجع للمتجر
   ② gmt_settings.public_site_base لعنوان ثاني (يوم الدومين) ⇐ صفحات الزبون على العنوان القديم بتتحوّل للموقع الجديد */
(function (g) {
  'use strict';
  if (g.__gmtAppGuard) return; g.__gmtAppGuard = 1;
  try {
    var L = g.location, pth = decodeURIComponent(L.pathname || '');
    if (!/^https?:$/.test(L.protocol)) return;
    var CUST = /(^|\/)(store|site|search|track_order|guarantee|أماكن_الوصول|ابق_على_اطلاع)\.html$/i;
    var appQ = /[?&]app=store\b/.test(L.search);
    if (appQ) g.sessionStorage.setItem('gmt_store_app', '1');
    if (g.sessionStorage.getItem('gmt_store_app') === '1' && !CUST.test(pth)) { L.replace('store.html' + (appQ ? '?app=store' : '')); return; }
    /* الإعداد من القاعدة (كلّ ٣٠ دقيقة) — بعد ما تتحمّل GMT_DB */
    g.setTimeout(function () {
      try {
        var at = +g.localStorage.getItem('gmt_public_site_base_at') || 0, D = g.GMT_DB && g.GMT_DB.MAIN;
        if (Date.now() - at < 30 * 60 * 1000 || !D || !D.url || !g.fetch) return;
        g.localStorage.setItem('gmt_public_site_base_at', String(Date.now()));
        g.fetch(D.url + '/rest/v1/gmt_settings?key=eq.public_site_base&select=value', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })
          .then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
            if (!Array.isArray(rows)) return;
            var v = String((rows[0] && rows[0].value) || '').trim(); if (v && !/\/$/.test(v)) v += '/';
            g.localStorage.setItem('gmt_public_site_base', /^https:\/\//.test(v) ? v : '');
          }).catch(function () {});
      } catch (_) {}
    }, 2500);
    var site = g.localStorage.getItem('gmt_public_site_base') || '';
    if (CUST.test(pth) && /^https:\/\/[^\s]+\/$/.test(site) && site.indexOf(L.origin + '/') !== 0)
      L.replace(site + pth.replace(/^.*\//, '') + L.search + L.hash);
  } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
/* ═══════════════════════════════════════════════════════════════════════
   gmt-config.js — مصدر الحقيقة الوحيد لمفاتيح قواعد البيانات
   استُخرج كملف مستقل: 2026-08-18

   سبب الاستخراج: الصفحات تستدعي <script src="gmt-config.js"> وتتوقّع كائن
   GMT_DB، لكن الملف لم يكن موجوداً في المستودع (كان مدموجاً داخل gmt-core.js
   فقط) ⇒ رسالة «مفاتيح Supabase غير موجودة — الصفحة لا تعرف عنوان القاعدة».
   المحتوى منسوخ حرفياً من الكتلة المدموجة — لا تغيير في أي مفتاح.

   ⚠️ يجب أن يُستدعى **قبل** باقي السكربتات:
       <script src="gmt-config.js"></script>
       <script src="gmt-core.js"></script>
   ═══════════════════════════════════════════════════════════════════════ */
/* ══════════════════════════════════════════════════════════════════════
   gmt-config.js — مصدر الحقيقة الوحيد لمفاتيح قواعد البيانات
   أُنشئ 2026-07-12 · توصية المهندس المعتمدة من المالك.

   المشكلة التي يحلّه: رابط القاعدة والمفتاح كانا مكرَّرين يدوياً في 16 ملفاً
   عبر 4 قواعد مختلفة. أي تدوير مفتاح = 16 تعديل يدوي — وأول ملف تنساه يفشل
   بصمت (لا رسالة خطأ، فقط بيانات لا تُحمَّل).

   بعد اليوم: أي مفتاح جديد يُغيَّر هنا فقط، ويُنشر هذا الملف على المجلدات.
   ⚠️ الملفات القديمة ما زالت تحمل مفاتيحها المضمّنة (لم نلمسها كي لا تنكسر)؛
   الهجرة تدريجية: كل ملف يُعدَّل مستقبلاً يقرأ من هنا:
       const { url, key } = GMT_DB.MAIN;
   ══════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  const GMT_DB = {
    /* القاعدة الرئيسية — نقاط البيع · الجرد · الأوردرات · المشتريات · العمولات */
    MAIN: {
      url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
    },

    /* الكفالات — إنشاء الكفالة · إدارتها · البحث عنها. (TASK-A0525 · 16 ت2) نُقلت جداولها إلى القاعدة الرئيسية لأنّ مشروعها
       المستقلّ كان يتوقّف لقلّة الاستعمال ⇒ نفس رابط ومفتاح MAIN. الاسم WARRANTY باقٍ كي لا تتغيّر الصفحات التي تستعمله. */
    WARRANTY: {
      url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
    },

    /* قاعدة المتجر — المنتجات · الطلبات · العروض */
    STORE: {
      url: 'https://tupldwylzrkjzqtaiscv.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1cGxkd3lsenJranpxdGFpc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0OTEzNTQsImV4cCI6MjA5MTA2NzM1NH0.RKsdAg4v7TcuMhBepztJtRdTtsR-f8cMcoDXKmnZXO0',
    },

    /* (seq B1646) القاعدة الاحتياطية للقراءة — بتتعبّى كلّ ٦ ساعات · فاضية ⇐ وضع الاحتياط مطفي */
    STANDBY: { url: '', key: '' },

    /* قاعدة الموقع الرئيسي — الأخبار · الوكلاء · بطاقات العروض */
    SITE: {
      url: 'https://znpakcaizvkwqzhosxvm.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpucGFrY2FpenZrd3F6aG9zeHZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAzMzM0NTMsImV4cCI6MjA5NTkwOTQ1M30.YW3YuT-RRTpKw5WeFHkPeTUcXBBtaQFGCaCrBQWykks',
    },

  };

  /* رؤوس REST جاهزة لأي قاعدة: GMT_DB.headers(GMT_DB.MAIN) */
  GMT_DB.headers = (db, extra) => Object.assign({
    apikey         : db.key,
    Authorization  : 'Bearer ' + db.key,
    'Content-Type' : 'application/json',
  }, extra || {});

  /* عميل supabase-js جاهز (إن كانت المكتبة محمّلة) */
  GMT_DB.client = (db) => (global.supabase && global.supabase.createClient)
    ? global.supabase.createClient(db.url, db.key)
    : null;

  Object.freeze(GMT_DB);
  /* روابط عامّة يستعملها النظام في رسائل الزبائن (2026-08-26)
     كان رابط التتبّع يُسأل عبر prompt في كل مرّة لا يُحفظ فيها (مثلاً عند فتح الملف
     محلياً) ⇒ إزعاج وتبليغ في تقرير الصحة. يُضبط هنا مرّة واحدة. */
  /* (2026-10-06 · البند ١١٦ وصيد نمطه) كانت الروابط ثابتةً على النشر القديم «system_17» بينما النظام
     يُرفع اليوم إلى «rebrand_system» ⇒ رسائل الزبائن تفتح النسخة القديمة. صار الأساس **مكانَ النشر الحاليّ**
     تلقائياً (ويُحفظ آخر عنوانٍ منشور لاستعماله من نسخةٍ محلّية)، والقديم احتياطٌ أخير فقط. */
  var _pub = (function () {
    try {
      var u = location.origin + location.pathname.replace(/[^/]*$/, '');
      if (/^https?:/.test(u) && !/localhost|127\.0\.0\.1/.test(u)) { try { localStorage.setItem('gmt_public_base', u); } catch (_) {} return u; }
      var sv = localStorage.getItem('gmt_public_base'); if (sv) return sv;
    } catch (_) {}
    return 'https://general-media-tech.github.io/system__V/';
  })();
  /* (seq B1298 · TASK-B0613 · STO-D05 «جهز حالك لانه راح نحط دومين للمتجر يمكن نغير الاستضافه»)
     روابط الزبائن (المتجر · التتبّع · الكوبون) من إعداد واحد بالقاعدة: gmt_settings.public_site_base
     (مثلاً https://shop.example.com/) ⇐ يوم ينتقل المتجر لدومين جديد بيتغيّر سطر واحد وكلّ رسائل الزبائن بتمشي عليه،
     حتى لو ضلّ النظام الداخلي على العنوان القديم. فاضي ⇐ مكان النشر الحاليّ كما كان. */
  var _site = (function () {
    try { var v = localStorage.getItem('gmt_public_site_base') || ''; if (/^https:\/\/[^\s]+\/$/.test(v)) return v; } catch (_) {}
    return _pub;
  })();
  global.GMT_LINKS = global.GMT_LINKS || {
    base:  _site,
    sys:   _pub,
    track: _site + 'track_order.html',
    store: _site + 'store.html',
    /* (2026-09-26) رابط «كيف تحصل على كوبون» — يُرسل في كليشة استلام الطلب.
       (2026-12-27) كان يشير إلى site.html#coupons وهو قسم غير موجود ⇒ صار يشير إلى صفحة الستوري الفعلية
       store.html?story=1 (نفسها التي تستعملها orders.html عبر storyLinkFor — مع &o=<رقم الأوردر> هناك).
       إن تغيّر النطاق بعد النشر: عدّله هنا فقط (مصدر واحد)، أو من الأوردرات
       بـ setCouponUrl('...') وتُحفظ محلياً بلا تعديل ملف. */
    coupon: _site + 'store.html?story=1'
  };

  global.GMT_DB = GMT_DB;

  /* ══════════════════════════════════════════════════════════════════════
     🔧 (2026-08-18) أسماء مرادفة للتوافق — لا تُستعمل في الكود الجديد.
     السبب: صفحات قديمة تبحث عن أسماء مختلفة لنفس البيانات:
        • checks.html  ⇐ GMT_CONFIG.SUPABASE_URL / .SUPABASE_ANON_KEY
        • صفحات أخرى   ⇐ window.SUPABASE_URL / window.SUPABASE_ANON_KEY / SB / KEY
     ولأن هذا الملف يعرّف GMT_DB.MAIN.url فقط، كانت تلك الصفحات تُبلّغ
     «رابط/مفتاح القاعدة غير متوفر» رغم أن المفاتيح محمّلة فعلاً (نمط P1 على
     مستوى الأسماء: عدم تطابق صامت). نُوفّر المرادفات هنا **دون أن ندهس** أي
     قيمة عرّفتها الصفحة لنفسها.
     ══════════════════════════════════════════════════════════════════════ */
  if (!global.GMT_CONFIG) {
    global.GMT_CONFIG = Object.freeze({
      SUPABASE_URL      : GMT_DB.MAIN.url,
      SUPABASE_ANON_KEY : GMT_DB.MAIN.key,
      WARRANTY_URL      : GMT_DB.WARRANTY.url,
      WARRANTY_ANON_KEY : GMT_DB.WARRANTY.key,
      STORE_URL         : GMT_DB.STORE.url,
      STORE_ANON_KEY    : GMT_DB.STORE.key,
      SITE_URL          : GMT_DB.SITE.url,
      SITE_ANON_KEY     : GMT_DB.SITE.key,
    });
  }
  if (!global.SUPABASE_URL)      global.SUPABASE_URL      = GMT_DB.MAIN.url;
  if (!global.SUPABASE_ANON_KEY) global.SUPABASE_ANON_KEY = GMT_DB.MAIN.key;
  if (!global.SUPABASE_KEY)      global.SUPABASE_KEY      = GMT_DB.MAIN.key;

  /* ══════════════════════════════════════════════════════════════════════
     ☎️ رقم واتساب المتجر — موجودٌ أصلاً في إعداد `store.html` في مشروعك
     (`CONFIG.WHATSAPP_NUMBER`). نُظهره هنا كي يقرأه `GMTContact` في بقيّة
     الصفحات بدل الرقم المُختلَق `963900000000` الذي كان في ثلاث صفحات.
     ⚠️ لم أخترع هذا الرقم: هو رقمُك الموجود في ملفّك. وإن كان رقم **خدمة
     العملاء** غيره (القرار ق١) فأعطني إيّاه ويُضبط من هنا وحده.
     ══════════════════════════════════════════════════════════════════════ */
  if (!global.GMT_STORE_WHATSAPP) global.GMT_STORE_WHATSAPP = '963939773715';

  /* (VER-4#REQ-0394) سعر الصرف الافتراضي (ليرة سورية جديدة لكل دولار) — المصدر الوحيد: يُغيَّر **هنا فقط**.
     gmt-core.js يحتفظ بـ`|| 140` احتياطاً للصفحات التي لا تحمّل هذا الملف. */
  if (!global.GMT_DEFAULT_RATE) global.GMT_DEFAULT_RATE = 140;

  /* (2026-10-04 ك) بوت التبليغ — هو نفسُه الذي تستعمله نقطة البيع (TG_BOT_TOKEN في pos.html).
     يُقرأ من هنا لإشعار «حساب جديد». (17 ت1) «gmt-relay» علامةٌ لا مفتاح: المفتاح الحقيقي سرّ TG_BOT_TOKEN في الوسيط gmt-tg،
     وتغيير البوت يكون بتغيير السرّ في Supabase فقط — لا تكتب مفتاح بوتٍ في أي ملفّ هنا (المستودع عامّ). */
  global.GMT_TELEGRAM = { token: 'gmt-relay', chat: '-1003870992994' };
})(window);

/* ═══ (17 ت1 2026) الوسيط — مفاتيح البوت وJSONBin لا تُكتب في الصفحات العامّة ═══
   بلاغك (17 ت1): «كان هناك وصول غريب إلى البوت… غيّر اسمه إلى اسمٍ روسي وجعله يعمل لصالحه، فحذفته تيليغرام. السبب المرجّح
   وجود توكن البوت في كل مكان». المستودع عامّ ⇒ أيّ أحدٍ قرأ المفتاح. الآن الصفحات تكتب علامةً لا قيمة لها «gmt-relay» مكان المفتاح،
   وكل طلبٍ إلى api.telegram.org/botgmt-relay/<عملية> يُحوَّل إلى دالّة الخادم gmt-tg (المفتاح سرٌّ فيها وحدها: TG_BOT_TOKEN).
   لا رجوع للطريق المباشر أبداً (لم يعد في الصفحات مفتاحٌ يُرجَع إليه) — إن لم يُضبط السرّ تُرجع الدالّة 503 فتعرف الصفحة أن التبليغ لم يصل.
   بوتٌ آخر أدخله المستخدم بيده على جهازه (بثّ العروض) لا يحمل العلامة ⇒ يمرّ كما هو.
   نسخةٌ مطابقة في gmt-config.js و gmt-core.js — تعمل مرّةً واحدة أيّهما حُمِّل أوّلاً. */
(function (g) {
  if (!g || g.__gmtTgRelay || typeof g.fetch !== 'function') return;
  g.__gmtTgRelay = true;
  var nativeFetch = g.fetch, MARK = 'gmt-relay', warned = false;
  var RE = /^https:\/\/api\.telegram\.org\/bot([^/]+)\/([A-Za-z]+)(\?[^#]*)?$/;
  function fail(desc) {
    return new Response(JSON.stringify({ ok: false, relay: 'unreachable', description: desc }),
      { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  function warn(r) {
    if (r && r.status === 503 && !warned) {
      warned = true;
      try { console.warn('[GMT] بوت تيليغرام غير مضبوط بعد في الوسيط — ضع TG_BOT_TOKEN في أسرار Supabase (Edge Functions ← Secrets). التبليغ لم يُرسَل.'); } catch (_) {}
    }
    return r;
  }
  /* نداءٌ للوسيط بمسارٍ ما (sendMessage · jsonbin-order …) بمفتاح القاعدة العامّ — لا سرّ في المتصفّح.
     مهلةٌ ٢٠ ثانية (كما بقيّة طلبات النظام)، وانقطاع الشبكة **يُرفَض** كما كان مع الطريق المباشر — فلا تظنّ صفحةٌ أنّ التبليغ وصل. */
  /* (seq B1035 · «can't parse entities: Unsupported start tag "br"») رسائل HTML من صفحاتٍ تكتب <br> أو وسوماً لا يقبلها تيليغرام ⇒
     كانت تُرفض كلّها (400) فلا يصل التبليغ. هنا مرّةً واحدة لكلّ الصفحات: <br>/<p> ⇒ سطر جديد · الوسوم غير المدعومة تُحذف ونصّها يبقى. */
  var TG_OK = /^(b|strong|i|em|u|ins|s|strike|del|a|code|pre|span|tg-spoiler|tg-emoji|blockquote)$/i;
  function tgClean(t) {
    return String(t).replace(/<br\s*\/?>/gi, '\n').replace(/<\/?p(\s[^>]*)?>/gi, '\n')
      .replace(/<\/?([a-zA-Z][\w-]*)(\s[^>]*)?>/g, function (m, tag) { return TG_OK.test(tag) ? m : ''; });
  }
  function tgCleanBody(opts) {
    try {
      var b = opts.body;
      if (typeof b === 'string' && /"parse_mode"\s*:\s*"HTML"/i.test(b)) {
        var o = JSON.parse(b); ['text', 'caption'].forEach(function (k) { if (typeof o[k] === 'string') o[k] = tgClean(o[k]); }); opts.body = JSON.stringify(o);
      } else if (b && typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams && /^html$/i.test(b.get('parse_mode') || '')) {
        ['text', 'caption'].forEach(function (k) { if (b.has(k)) b.set(k, tgClean(b.get(k))); });
      } else if (b && typeof FormData !== 'undefined' && b instanceof FormData && /^html$/i.test(String(b.get('parse_mode') || ''))) {
        ['text', 'caption'].forEach(function (k) { var v = b.get(k); if (typeof v === 'string') b.set(k, tgClean(v)); });
      }
    } catch (_) {}
  }
  function relay(path, opts) {
    var db = g.GMT_DB && g.GMT_DB.MAIN;
    if (!db || !db.url || !db.key) return Promise.resolve(fail('لا قاعدة للوسيط في هذه الصفحة'));
    opts = Object.assign({}, opts || {});
    tgCleanBody(opts);
    var headers = new Headers(opts.headers || {});
    headers.set('Authorization', 'Bearer ' + db.key); headers.set('apikey', db.key);
    var ac = (typeof AbortController === 'function' && !opts.signal) ? new AbortController() : null, tm = null;
    if (ac) { opts.signal = ac.signal; tm = setTimeout(function () { try { ac.abort(); } catch (_) {} }, opts.timeoutMs || 20000); }
    delete opts.timeoutMs;
    return nativeFetch.call(g, db.url + '/functions/v1/gmt-tg/' + path, Object.assign(opts, { method: 'POST', headers: headers }))
      .then(function (r) { if (tm) clearTimeout(tm); return warn(r); }, function (e) { if (tm) clearTimeout(tm); throw e; });
  }
  /* نسخة الطلب للصندوق الاحتياطي: الحقول النصّية الأساسيّة فقط (لا كائنات المنتجات الكاملة) */
  var ORDER_KEYS = ['id', 'name', 'phone', 'address', 'product', 'price', 'subtotal', 'delivery', 'branch', 'notes', 'status', 'payment', 'coupon', 'discount', 'created_at', 'source'];
  g.GMTRelay = {
    call: relay,
    /* نسخة الطلب الاحتياطيّة في JSONBin (مفتاحها سرّ JSONBIN_MASTER_KEY في الوسيط) ⇒ true/false — بمهلة ٨ ثوانٍ */
    jsonbinOrder: function (order) {
      var o = {}; ORDER_KEYS.forEach(function (k) { if (order && order[k] != null && typeof order[k] !== 'object') o[k] = order[k]; });
      return relay('jsonbin-order', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order: o }), timeoutMs: 8000 })
        .then(function (r) { return !!(r && r.ok); }, function () { return false; });
    }
  };
  g.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var m = RE.exec(url);
    if (!m || m[1] !== MARK) return nativeFetch.apply(g, arguments);
    var opts = Object.assign({}, init || {}), body = opts.body;
    var headers = new Headers(opts.headers || {});
    if (m[3] && (body == null || body === '')) {            // نداءٌ بمعاملات في الرابط ⇒ جسم JSON
      var o = {}; new URLSearchParams(m[3].slice(1)).forEach(function (v, k) { o[k] = v; });
      body = JSON.stringify(o); headers.set('Content-Type', 'application/json');
    }
    return relay(m[2], Object.assign(opts, { headers: headers, body: body }));
  };
})(typeof window !== 'undefined' ? window : this);

/* ═══ (seq B1640 · B1646 «القاعدة الاحتياطية كتير مهمّ» · SH-DB م٢) وضع الاحتياط للقراءة — نسخة مطابقة في gmt-config.js وgmt-core.js (تعمل مرّة) ═══
   القراءة (GET) من القاعدة الرئيسية بتردّ 402 (تقييد) أو 5xx أو انقطاع ⇐ نفس الطلب بينبعت للقاعدة الاحتياطية
   (بتتعبّى كلّ ٦ ساعات من المستودع الخاصّ) وبيطلع شريط «وضع الاحتياط». الكتابة ما بتروح للاحتياط أبداً
   (منعاً لتضارب المصاري والمخزون) — بتفشل متل ما هي، وطلبات المتجر عندها صندوقها (b103).
   STANDBY فاضي ⇐ ولا شي بيتغيّر. */
(function (g) {
  'use strict';
  if (g.__gmtStandby || typeof g.fetch !== 'function') return; g.__gmtStandby = 1;
  function sb() { try { var d = g.GMT_DB && g.GMT_DB.STANDBY; if (d && d.url && d.key) return d; } catch (_) {} return null; }   /* مصدر واحد: GMT_DB.STANDBY */
  var DOWN_MS = 60 * 1000, downAt = 0, shown = false, inner = g.fetch;
  function mainUrl() { try { return (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.url) || ''; } catch (_) { return ''; } }
  function isRead(init, input) { var m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase(); return m === 'GET' || m === 'HEAD'; }
  function bad(st) { return st === 402 || st === 502 || st === 503 || st === 504 || st === 520 || st === 521 || st === 522 || st === 523 || st === 544; }
  function banner() {
    if (shown || !g.document) return; shown = true;
    var put = function () {
      try {
        if (g.document.getElementById('gmt-standby-bar')) return;
        var d = g.document.createElement('div'); d.id = 'gmt-standby-bar'; d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#92400e;color:#fff;font:700 12.5px/1.6 Cairo,Tahoma,sans-serif;padding:6px 12px;text-align:center;direction:rtl';
        d.textContent = '⚠️ القاعدة الرئيسية متوقّفة مؤقّتاً — عم تشوف النسخة الاحتياطية (قراءة بس · ممكن تكون متأخّرة لساعات). التعديل والبيع بيرجعوا أوّل ما ترجع.';
        (g.document.body || g.document.documentElement).appendChild(d);
      } catch (_) {}
    };
    if (g.document.body) put(); else g.addEventListener('DOMContentLoaded', put);
  }
  function viaStandby(path, init) {
    var o = Object.assign({}, init || {}), h = new Headers(o.headers || {});
    var S = sb(); h.set('apikey', S.key); h.set('Authorization', 'Bearer ' + S.key);
    o.headers = h; delete o.signal;
    return inner.call(g, S.url + path, o).then(function (r) { if (r.ok) { banner(); try { g.dispatchEvent(new CustomEvent('gmt-standby', { detail: { on: true } })); } catch (_) {} } return r; });
  }
  g.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '', base = mainUrl();
    if (!sb() || !base || url.indexOf(base + '/rest/v1/') !== 0 || !isRead(init, input)) return inner.apply(g, arguments);
    var path = url.slice(base.length);
    if (downAt && Date.now() - downAt < DOWN_MS) return viaStandby(path, init);
    return inner.apply(g, arguments).then(function (r) {
      if (!bad(r.status)) { downAt = 0; return r; }
      downAt = Date.now();
      return viaStandby(path, init).catch(function () { return r; });
    }, function (e) {
      if (e && e.name === 'AbortError') throw e;
      downAt = Date.now();
      return viaStandby(path, init).catch(function () { throw e; });
    });
  };
  g.GMTStandby = { configured: function () { return !!sb(); }, active: function () { return !!downAt && Date.now() - downAt < DOWN_MS; }, url: function () { var S = sb(); return S ? S.url : ''; } };
})(typeof window !== 'undefined' ? window : this);
