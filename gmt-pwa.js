/* ═══════════════════════════════════════════════════════════════════════════
   gmt-pwa.js — تسجيل عامل الخدمة + إشعار التحديث  ·  2026-08-26
   ─────────────────────────────────────────────────────────────────────────
   شرط المالك الإلزامي: «تحديث فوري مربوط بالإصدار + زر تحديث الآن» —
   تفادياً لتكرار شكوى «الإصلاحات لا تعمل» (نمط P12: المتصفّح يخدم نسخة قديمة).

   كيف يعمل: عند نشر نسخة جديدة (بتغيير VERSION في sw.js) يكتشف المتصفّح
   عاملاً منتظراً ⇒ يظهر شريط «تتوفّر نسخة جديدة» مع زر يطبّقها فوراً.
   لا تحديث صامت: المستخدم يقرّر، فلا يفقد عملاً غير محفوظ.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return;            // لا يعمل محلياً بلا خادم

  /* (TASK-0336 · المالك seq 564 «الأشخاص اللي عم تفتح صفحة الزبون ما في داعي يكون عنده تحديث النظام … سواء المتجر الإلكتروني
     أو الكفالة أو التراكينج») صفحة زبون ⇒ لا شريط «تتوفّر نسخة جديدة» ولا صوت ولا إعادة تحميل: النسخة الجديدة تُفعَّل بصمت
     فيأخذها الزائر في فتحته التالية تلقائياً. */
  var PUBLIC = !!window.GMT_PUBLIC || /(^|\/)(store|site|search|track_order|guarantee|%D8%A3%D9%85%D8%A7%D9%83%D9%86_%D8%A7%D9%84%D9%88%D8%B5%D9%88%D9%84|أماكن_الوصول)\.html$/i.test(location.pathname || '');
  /* (TASK-0358 · المالك seq 626 «صور المتجر صارت خارج قاعدة البيانات ⇒ ما في داعي يتحمّل المتجر عند الزبون وعلى جهازه»)
     التخزين على الجهاز وُضع لتخفيف سحب القاعدة؛ وصور المتجر اليوم ملفّات موقع لا تمرّ بالقاعدة. فصفحة الزبون على جهازٍ
     ليس جهاز موظّف: لا يُسجَّل عامل الخدمة (لا قشرة تطبيق ولا صور تُحفظ)، وما خُزّن سابقاً يُحرَّر مرّةً واحدة.
     جهاز الموظّف (جلسة · تطبيق مثبَّت · تجهيز سابق) لا يُمسّ — عمله بلا إنترنت يبقى كما هو. الشكّ ⇒ يُعامل كموظّف (لا حذف). */
  /* (seq B1298 · TASK-B0613) تطبيق المتجر المثبَّت (store.webmanifest ⇐ ?app=store) ليس جهاز موظّف — كان «مثبَّت ⇒ موظّف» يسجّل sw.js بكاشه */
  try { if (/[?&]app=store\b/.test(location.search)) sessionStorage.setItem('gmt_store_app', '1'); } catch (_) {}
  function storeApp() { try { return sessionStorage.getItem('gmt_store_app') === '1'; } catch (_) { return false; } }
  function staffDevice() {
    try {
      if (!storeApp() && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (!storeApp() && navigator.standalone) return true;
      var ks = ['gmt_session', 'gmt_admin_last', 'gmt_data_warm_v1', 'gmt_images_done_v2', 'gmt_warmup_done_v1', 'gmt_app_installed'];
      for (var i = 0; i < ks.length; i++) if (localStorage.getItem(ks[i])) return true;
      return false;
    } catch (_) { return true; }
  }
  if (PUBLIC && !staffDevice()) {
    try {
      /* (seq B1298) عامل إشعارات الزبون store-sw.js يبقى — كان يُلغى مع غيره فتضيع اشتراكات «ابقَ على اطلاع» وإشعارات الطلب بأوّل زيارة للمتجر */
      navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { var w = r.active || r.waiting || r.installing; if (w && /store-sw\.js/.test(w.scriptURL || '')) return; r.unregister().catch(function () {}); }); }).catch(function () {});
      if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { if (/^gmt-/.test(k)) caches.delete(k).catch(function () {}); }); }).catch(function () {});
    } catch (_) {}
    window.__gmtCheckVer = function () {};      // لا عامل خدمة ⇒ لا فحص نسخة ولا شريط
    return;
  }
  function silentActivate() {
    try {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg) return;
        return reg.update().catch(function () {}).then(function () { if (reg.waiting) reg.waiting.postMessage('skipWaiting'); });
      }).catch(function () {});
    } catch (_) {}
  }
  function banner(onUpdate) {
    if (PUBLIC) { silentActivate(); return; }
    if (document.getElementById('gmt-pwa-bar')) return;
    /* (A1821 · لقطة المالك: شريطين «تتوفّر نسخة جديدة» فوق بعض بالأوردرات) — حارس تاني بالنصّ مش بس بالـid:
       أيّ شريط سابق بنفس النصّ (نسخة سكربت تانية/قديمة بنفس الصفحة) ⇐ ما منعمل واحد جديد */
    try { if ([].some.call(document.querySelectorAll('body > div'), function (e) { return /تتوفّر نسخة جديدة من النظام/.test(e.textContent || '') && e.querySelector('button'); })) return; } catch (_) {}
    if (inCycle()) {
      /* (SH-F22) فتحنا الصفحة بالقوّة بهالدورة ⇒ الباقي بصمت: إشارة تشغيل بلا شاشة ولا إعادة تحميل تانية (حماية من حلقة) */
      try { if (Date.now() - (+sessionStorage.getItem('gmt_upd_forced') || 0) < 120000) { navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.waiting) r.waiting.postMessage('skipWaiting'); }).catch(function () {}); return; } } catch (_) {}
      onUpdate(); return;
    }   /* (A1769) نفس دورة التحديث ⇐ بلا ضغطة تانية */
    try { window.dispatchEvent(new CustomEvent('gmt-update-available')); } catch (_) {}   /* (TASK-0032) صوت «نسخة جديدة» في gmt-sound.js */
    var b = document.createElement('div');
    b.id = 'gmt-pwa-bar';
    /* (٨ ث — تدقيق المطابقة) كان شريطاً عائماً أسفل الشاشة يغطّي أزرار الصفحة (زرّ الدفع في نقطة البيع مثلاً).
       قاعدتك: لا شيء عائم — صار سطراً ثابتاً أعلى الصفحة، في مكانه، كشريط الفحص الذاتي. */
    /* (١ ت2 · المالك seq 329 «ما عم يجيني انه لازم احدث السيستم») السطر كان في مكانه أعلى الصفحة فقط ⇒ لم يُرَ:
       الرئيسية تكون منزلقةً فيبقى فوق الشاشة، وشريط بحث المتجر (والانترو) يغطّيه. الآن: يلتصق بأعلى الشاشة فوق كلّ شيء
       (sticky لا fixed: يبقى سطراً في مكانه، ولا يغطّي شيئاً حين تكون الصفحة في أعلاها) حتى «تحديث الآن» أو «لاحقاً». */
    b.style.cssText = 'position:sticky;position:-webkit-sticky;top:0;z-index:2147483000;background:#0f172a;' +
      'color:#fff;padding:10px 16px;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;' +
      'font-family:Cairo,Tahoma,sans-serif;font-size:13px;font-weight:700;direction:rtl';
    b.innerHTML =
      '<span>تتوفّر نسخة جديدة من النظام</span>' +
      '<button id="gmt-pwa-go" style="background:#D5001C;border:0;color:#fff;border-radius:9px;' +
      'padding:7px 16px;font-weight:900;font-size:12.5px;cursor:pointer;font-family:inherit">تحديث الآن</button>' +
      '<button id="gmt-pwa-no" style="background:transparent;border:0;color:#fff;opacity:.6;' +
      'font-size:12px;cursor:pointer;font-family:inherit">لاحقاً</button>';
    document.body.insertBefore(b, document.body.firstChild);
    b.querySelector('#gmt-pwa-go').onclick = onUpdate;
    b.querySelector('#gmt-pwa-no').onclick = function () { b.remove(); };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     🔴 (٧ ي · كشفه فحص «الدخول أوّلاً») الصفحة كانت **تُعيد تحميل نفسها وحدها**:
       · أوّل زيارةٍ على جهازٍ جديد: عامل الخدمة يُثبَّت ويستلم الصفحة (clients.claim)
         ⇒ حدث controllerchange ⇒ location.reload() — بعد ثانيةٍ أو اثنتين من الفتح.
         فاسمُ المستخدم وكلمةُ السرّ التي بدأ يكتبها تُمحى، أو يُقطع الانترو.
       · وعند كل نشر: sw.js يستدعي skipWaiting عند التثبيت، فلا يمرّ بشريط «تحديث الآن»
         أبداً، ويُعاد تحميل أيّ صفحةٍ مفتوحة — كاشيرٌ في منتصف فاتورة مثلاً.
     الآن: لا إعادة تحميلٍ إلا بضغطتك. أوّل تثبيتٍ لا يُغيّر شيئاً في الصفحة، والنسخة الجديدة
     تُعلَن بالشريط وتُطبَّق حين تضغط «تحديث الآن» (أو تلقائياً عند التنقّل التالي). */
  var hadCtl = !!navigator.serviceWorker.controller, userAsked = false;
  /* (seq A1759 «عم يفكر انه الجهاز عنده علق … انترو تنزيل جاري تثبيت التحديث ويسكر كل الشاشه») من لحظة ما تضغط «تحديث الآن»
     لحتى ترجع الصفحة: شاشة كاملة فوق كلّ شي «جاري تثبيت التحديث…» بشريط متحرّك ⇐ ما حدا بيظنّ الجهاز علق.
     وبعد إعادة التحميل: إشعار صغير «✅ تمّ تثبيت التحديث» (علامة بـsessionStorage). */
  /* (seq A1768 «بس انترو تحميل انه جاري تحميل مع اللوجو وتعطيه دائره او خط») شاشة بسيطة: اللوجو + دائرة بتدور + «جاري التحديث…»
     — مو سلايدات الانترو الكاملة. data-gmt-modal="static": ما بتنسكّر بزرّ الرجوع، بتختفي لحالها مع إعادة التحميل. */
  var updPct = 0;
  /* (seq B1894 «ما يكون سريع وصلت 98 ويكون بطيء … على مهله هو يقدر الوقت تقريبيا … ما يبين انه في تعليق») كان: الشريط بيقفز لـ٩٨٪
     بثواني (التنزيل سريع) وبعدين بيوقف طويلاً على فتح الصفحة ⇐ بيبيّن معلّق. هلّق: updPct = آخر حدث حقيقي (أرضية)،
     والمعروض (shown) بيمشي بهدوء نحو سقف المرحلة الجاية حسب «الوقت المقدَّر» (من سرعة التنزيل الفعلية) — ما بيتخطّى السقف
     أبداً (لا ١٠٠٪ وهمي — A1828)، وفتح الصفحة الجديدة صار له حصّة حقيقية من الشريط (٨٢→٩٩) بدل ما يوقف على ٩٨. */
  var shown = 0, updT0 = 0, dlT0 = 0, dlFrac = 0, dlDur = 0, postT0 = 0, postEst = 0, lastTk = 0, updTk = null, updVers = { cur: '', nw: '' };
  function capOf(r) { return r < 5 ? 5 : r < 70 ? Math.min(70, r + Math.max(2, (70 - r) * 0.2)) : r < 75 ? 74.5 : r < 80 ? 79.5 : r < 82 ? 81.5 : 99.2; }
  function etaSec() {
    var now = Date.now();
    if (updPct >= 75) { if (!postT0) { postT0 = now; postEst = Math.max(6, (dlDur || 4) * 0.8 + 4); } return postEst - (now - postT0) / 1000; }
    if (dlT0 && dlFrac > 0.03) { var el = (now - dlT0) / 1000; return el * (1 - dlFrac) / dlFrac + Math.max(6, el * 0.8 + 4); }
    return null;
  }
  function paintUpd(v) {
    var b = document.getElementById('gmt-upd-bar'), t = document.getElementById('gmt-upd-pct');
    if (b) b.style.width = v.toFixed(1) + '%';
    if (t) { var nv = Math.floor(v) + '%'; if (t.textContent !== nv) { t.textContent = nv; t.classList.remove('gu-tick'); void t.offsetWidth; t.classList.add('gu-tick'); } }
    var seg = document.querySelectorAll('#gmt-upd-ov .gu-seg'), on = Math.round(v / 10);
    for (var i = 0; i < seg.length; i++) { seg[i].style.background = i < on ? '#D5001C' : '#e5e7eb'; seg[i].classList.toggle('gu-cur', i === on && v < 100); }
    var e = document.getElementById('gmt-upd-eta'); if (!e) return;
    var s = etaSec(), o = document.getElementById('gmt-upd-ov');
    e.textContent = (o && o.getAttribute('data-stuck')) ? '' : s == null ? 'جاري تقدير الوقت المتبقّي…' : s > 2.5 ? 'الوقت المتبقّي: نحو ' + Math.ceil(s) + ' ثانية'
      : s > -8 ? 'لحظات وينتهي…' : 'يستغرق وقتاً أطول من المعتاد (الإنترنت بطيء) — لا تغلق التطبيق، العمل مستمرّ';
  }
  function tickUpd() {
    var now = Date.now(), dt = lastTk ? (now - lastTk) / 1000 : 0.15; lastTk = now;
    var o = document.getElementById('gmt-upd-ov'); if (!o) return; if (o.getAttribute('data-stuck')) { paintUpd(shown); return; }
    if (shown < updPct) shown += Math.max(0.25, (updPct - shown) * 0.08);
    else { var cap = capOf(updPct), s = etaSec(), tau = s == null ? 12 : s > 0 ? Math.max(2, s) : 25 + (-s); if (shown < cap) shown += (cap - shown) * Math.min(1, dt / tau); }
    shown = Math.min(shown, updPct >= 100 ? 100 : 99.4);
    paintUpd(shown);
  }
  function setUpd(p) {
    updPct = Math.max(updPct, Math.min(100, p));
    if (!updT0) updT0 = Date.now();
    if (!updTk) { updTk = setInterval(tickUpd, 150); }
    tickUpd();
  }
  /* (A1849 «حط الانترو الفيديو» — تصميم GMT_splash_demo.mp4 حرفياً: كرت اللوجو · عنوان المرحلة · شارة حمرا · النسبة + الشريط المقسّم · التذييل) */
  var UPD_STAGES = [
    [/تحقّق|التحقّق/, 'جاري البحث عن تحديثات…', 'لحظات ونعرف إن كان هناك جديد', 'بحث عن تحديثات'],
    [/تنزيل/, 'جاري تحميل التحديث…', 'تنزيل ملفّات النسخة الجديدة', 'تحميل الملفّات'],
    [/سلامة/, 'جاري التحقّق من سلامة البيانات…', 'نتأكّد أنّ كلّ ملفّات النسخة الجديدة وصلت كاملة', 'سلامة الملفّات'],
    [/تثبيت/, 'جاري تثبيت التحديث…', 'لن نمسّ بياناتك أو جلستك', 'التثبيت'],
    [/تشغيل|فتح/, 'جاري تجهيز بيئة العمل…', 'تهيئة خدمات النظام', 'تهيئة الخدمات'],
    [/جاهز/, 'تم تجهيز النظام بنجاح', 'النظام جاهز', 'النظام جاهز'],
    [/علق|بطيء|انقطع/, 'تعذّر الاتصال بالخدمة', 'تحقّق من الإنترنت ثمّ أعد المحاولة — بياناتك محفوظة ولم يتغيّر شيء', 'لا يوجد اتصال']
  ];
  function updLook(txt) {
    var m = null; for (var i = 0; i < UPD_STAGES.length; i++) if (UPD_STAGES[i][0].test(txt || '')) { m = UPD_STAGES[i]; break; }
    var T = document.getElementById('gmt-upd-title'), S = document.getElementById('gmt-upd-sub'), P = document.getElementById('gmt-upd-pill'), L = document.getElementById('gmt-upd-lbl');
    if (!m) { if (S) S.textContent = txt; return; }
    if (T && T.textContent !== m[1]) {
      T.classList.remove('gu-in'); if (S) S.classList.remove('gu-in'); T.classList.add('gu-out'); if (S) S.classList.add('gu-out');
      setTimeout(function () { T.textContent = m[1]; if (S) S.textContent = m[2]; T.classList.remove('gu-out'); void T.offsetWidth; T.classList.add('gu-in'); if (S) { S.classList.remove('gu-out'); S.classList.add('gu-in'); } }, 170);
    }
    if (S && !(T && T.classList.contains('gu-out'))) S.textContent = m[2]; if (P) { P.textContent = '● ' + m[3]; P.style.color = m[3] === 'لا يوجد اتصال' ? '#b45309' : '#D5001C'; P.style.borderColor = m[3] === 'لا يوجد اتصال' ? '#fcd34d' : '#fecaca'; }
    if (L) L.textContent = m[3];
  }
  try { navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e && e.data; if (d && d.type === 'gmt-upd-progress' && d.total) {
      if (!dlT0) dlT0 = Date.now(); dlFrac = d.done / d.total; if (dlFrac >= 1 && !dlDur) dlDur = (Date.now() - dlT0) / 1000;
      setUpdStage('تنزيل ملفّات النسخة الجديدة…'); setUpd(5 + dlFrac * 65);
      var L = document.getElementById('gmt-upd-lbl'); if (L) L.textContent = 'تحميل الملفّات · ' + d.done + ' / ' + d.total;   /* (B1894 · من الفيديو «2.6 / 4.8 MB») */
    }
    else if (d && d.type === 'gmt-upd-verify') { if (!dlDur && dlT0) dlDur = (Date.now() - dlT0) / 1000; if (d.version) showVers('', d.version); setUpdStage(d.failed ? 'تنزيل ناقص — عم كمّل…' : 'التحقّق من سلامة الملفّات وتثبيت النسخة…'); setUpd(75); }
  }); } catch (_) {}
  function setUpdStage(txt) { var e = document.getElementById('gmt-upd-stage'); if (e && txt) e.textContent = txt; if (txt) updLook(txt); }
  /* (seq A1828 «ما يكتمل 100% اذا ما هو خالص … العداد بيمشي اسرع … يهمني انه هو معلق»)
     لا عدّاد وهمي: النسبة بتتحرّك بس مع أحداث حقيقية (تنزيل الملفّات ٥–٨٥ · التثبيت ٩٠ · تفعيل النسخة ٩٧ · ١٠٠ لحظة إعادة التحميل بس).
     وإذا ما صار الحدث الجاي بوقته ⇐ الشاشة بتقول «التحديث علق» مع «إعادة المحاولة» و«متابعة» — ما بتضلّ واقفة على رقم. */
  function updLog(ev) { try { var L = JSON.parse(localStorage.getItem('gmt_upd_log') || '[]'); L.push({ t: Date.now(), ev: ev, pct: Math.floor(updPct) }); localStorage.setItem('gmt_upd_log', JSON.stringify(L.slice(-30))); } catch (_) {} }
  var updWatch = null;
  function watchUpd(ms, why) {
    clearTimeout(updWatch);
    updWatch = setTimeout(function () { updStuck(why); }, ms);
  }
  function stuckCount() {   /* كم مرّة علق التحديث بآخر ٣٠ دقيقة (بما فيها هاي) */
    try { var o = JSON.parse(localStorage.getItem('gmt_upd_stuck') || '{}'); var n = (o.t && Date.now() - o.t < 1800000 ? o.n : 0) + 1; localStorage.setItem('gmt_upd_stuck', JSON.stringify({ n: n, t: Date.now() })); return n; } catch (_) { return 1; }
  }
  function hardRepair() {
    try { setUpdStage('جاري الإصلاح — بنمسح ملفّات التطبيق المخزَّنة وبنحمّلها من جديد…'); } catch (_) {}
    var gone = false, done = function () { if (gone) return; gone = true; try { localStorage.removeItem('gmt_upd_stuck'); } catch (_) {} try { var u = location.href.split('#')[0]; location.replace(u + (u.indexOf('?') < 0 ? '?' : '&') + '_u=' + Date.now()); } catch (_) { try { location.reload(); } catch (__) {} } };
    try {
      var jobs = [];
      if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.filter(function (r) { var w = r.active || r.waiting || r.installing; return w && /\/sw\.js(\?|$)/.test(w.scriptURL || ''); }).map(function (r) { return r.unregister(); })); }));
      if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k === 'gmt-pages'; }).map(function (k) { return caches.delete(k); })); }));   /* كاش القشرة بس — صور المنتجات/OCR/إعدادات الإشعارات تبقى */
      Promise.all(jobs).then(done, done);
    } catch (_) { done(); }
    setTimeout(done, 8000);
  }
  function updStuck(why) {
    updLog('stuck:' + why);
    var o = document.getElementById('gmt-upd-ov'); if (!o || o.getAttribute('data-stuck')) return;
    updVideoOff();
    o.setAttribute('data-stuck', why);
    var b = document.getElementById('gmt-upd-bar'); if (b) b.style.background = '#f59e0b';
    setUpdStage('التحديث علق عند ' + Math.floor(updPct) + '% — النت بطيء أو انقطع');
    var w = document.createElement('div');
    w.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center';
    w.innerHTML = '<button type="button" id="gmt-upd-retry" style="padding:10px 18px;border-radius:10px;border:0;background:#D5001C;color:#fff;font:800 14px Cairo,Tahoma,sans-serif">إعادة المحاولة</button>';
    (o.firstElementChild || o).appendChild(w);
    /* (B1894 · من الفيديو: «إعادة المحاولة» + «تفاصيل») التفاصيل = آخر أحداث التحديث بأوقاتها — بتساعد نعرف وين وقف */
    w.innerHTML += '<button type="button" id="gmt-upd-fix" style="padding:10px 18px;border-radius:10px;border:1px solid #fecaca;background:#fff5f5;color:#b91c1c;font:800 14px Cairo,Tahoma,sans-serif">إصلاح كامل</button>';
    w.innerHTML += '<button type="button" id="gmt-upd-det" style="padding:10px 18px;border-radius:10px;border:1px solid #e5e7eb;background:#fff;color:#334155;font:800 14px Cairo,Tahoma,sans-serif">تفاصيل</button>';
    /* (المالك 21 ك١ «هاي صايره فشلت وقاعد المحاولة هاي صايره دوما» — شاشة «تعذّر الاتصال» عند ٩١٪ والجهاز على b131 والجديدة b307)
       «إعادة المحاولة» كانت إعادة تحميل عادية ⇒ نفس الحلقة. هلّق: أوّل مرّة إعادة تحميل بلا كاش (_u=) · تعلّق مرّتين ورا بعض ⇒ «إصلاح كامل» تلقائياً: بيمسح كاش ملفّات التطبيق (gmt-pages) وبيلغي تسجيل عامل الخدمة
       ويعيد فتح الصفحة من الشبكة — البيانات والجلسة والإعدادات (localStorage) ما بتنمسّ. */
    var sn = stuckCount();
    document.getElementById('gmt-upd-retry').onclick = function () { updLog('retry'); reloaded = true; if (sn >= 2) { hardRepair(); return; } setUpdStage('جاري إعادة المحاولة…'); try { var u = location.href.split('#')[0]; location.replace(u + (u.indexOf('?') < 0 ? '?' : '&') + '_u=' + Date.now()); } catch (_) {} };
    document.getElementById('gmt-upd-fix').onclick = function () { updLog('repair-click'); reloaded = true; hardRepair(); };
    document.getElementById('gmt-upd-det').onclick = function () {
      var pre = document.getElementById('gmt-upd-log'); if (pre) { pre.remove(); return; }
      var L = []; try { L = JSON.parse(localStorage.getItem('gmt_upd_log') || '[]'); } catch (_) {}
      var t0 = L.length ? L[0].t : 0; pre = document.createElement('pre'); pre.id = 'gmt-upd-log';
      pre.style.cssText = 'direction:ltr;text-align:left;font:11px/1.5 monospace;color:#475569;background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:8px 10px;max-width:320px;max-height:150px;overflow:auto;margin:0';
      pre.textContent = L.slice(-10).map(function (x) { return '+' + ((x.t - t0) / 1000).toFixed(1) + 's  ' + x.pct + '%  ' + x.ev; }).join('\n') + (navigator.onLine === false ? '\noffline' : '');
      w.parentNode.insertBefore(pre, w.nextSibling);
    };
  }
  function reloadNow(why) {
    /* (A1844 «التحديث علق عند 100%») كان: ١٠٠٪ قبل ما تفتح الصفحة + «علق» بعد ١٥ ثانية ⇐ على نت بطيء الصفحة لسّا عم تفتح
       فبيطلع «علق» غلط. هلّق: ٩٨٪ «فتح النسخة الجديدة…» (الـ١٠٠ ما بتنشاف إلّا لمّا الصفحة الجديدة تفتح فعلاً) ·
       بعد ١٥ ثانية محاولة فتح تانية لحالها (بلا كاش) · «علق» بس بعد ٤٠ ثانية. */
    if (reloaded) return; reloaded = true; setUpd(82); setUpdStage('فتح النسخة الجديدة…'); updLog('reload:' + why);
    try { location.reload(); } catch (_) {}
    setTimeout(function () {
      updLog('reload-retry'); setUpdStage('النت بطيء — عم نعيد فتح الصفحة…');
      try { var u = location.href.split('#')[0]; location.replace(u + (u.indexOf('?') < 0 ? '?' : '&') + '_u=' + Date.now()); } catch (_) {}
    }, 15000);
    watchUpd(40000, 'reload');
  }
  /* (B1894 · من الفيديو «يتوفّر تحديث جديد — الإصدار الحالي / الإصدار الجديد») */
  function showVers(cur, nw) {
    if (cur) updVers.cur = cur; if (nw) updVers.nw = String(nw).replace(/^gmt-v/, '');
    var e = document.getElementById('gmt-upd-vers'); if (!e || !updVers.nw || updVers.nw === updVers.cur) return;
    e.innerHTML = (updVers.cur ? 'الإصدار الحالي <b style="direction:ltr;display:inline-block">' + updVers.cur + '</b> &nbsp;←&nbsp; ' : '') + 'الإصدار الجديد <b style="color:#D5001C;direction:ltr;display:inline-block">' + updVers.nw + '</b>';
    e.style.display = 'block';
  }
  window.__gmtUpdStuck = updStuck;
  window.__gmtUpdShow = function () { installing(); };
  /* (A1863 «الانترو الجديد لسا ما عم يطلع وقت التحديث» · ٢٢ ك١ «مو فيديو — على كامل الصفحة») الانترو نفسه (GMTCine تحت) بيملا شاشة التحديث كلّها
     والشريط والنسبة فوقه بأسفلها. ما في GMTCine/«علق» ⇒ كرت اللوجو المتحرّك القديم كما هو. */
  var _cine = null;
  function updVideo(o) {
    try {
      sessionStorage.removeItem('gmt_upd_vid');
      var top = o.firstElementChild;
      _cine = window.GMTCine && window.GMTCine.play(o, { cy: .44,
        onLight: function () { o.classList.remove('gu-dark'); },
        onEnd: function () { try { sessionStorage.setItem('gmt_upd_vid', '1'); } catch (_) {} } });
      if (!_cine) return;
      _cine.root.id = 'gmt-upd-vid'; o.classList.add('gu-dark'); top.style.visibility = 'hidden'; o.lastElementChild.style.position = 'relative';
    } catch (_) {}
  }
  function updVideoOff() {
    var v = document.getElementById('gmt-upd-vid'); if (!v) return; var top = v.nextElementSibling, o = v.parentNode;
    try { if (_cine) _cine.stop(); } catch (_) {} _cine = null; v.remove(); if (o) o.classList.remove('gu-dark'); if (top) top.style.visibility = '';
  }
  function installing() {
    try { sessionStorage.setItem('gmt_upd_done', '1'); sessionStorage.setItem('gmt_upd_cycle', String(Date.now())); } catch (_) {}
    function go() {
      if (document.getElementById('gmt-upd-ov')) return;
      var o = document.createElement('div');
      o.id = 'gmt-upd-ov'; o.setAttribute('data-gmt-modal', 'static'); o._gmtClose = function () { return false; };
      o.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;background:#fff;display:flex;flex-direction:column;' +
        'align-items:center;justify-content:center;gap:22px;font-family:Cairo,Tahoma,sans-serif;direction:rtl';
      /* (seq A1812 «هذا يصير شريط تقدم مع نسبة») شريط تقدّم + نسبة بدل الدائرة: بيتقدّم مع تخزين ملفّات النسخة الجديدة
         (رسائل gmt-upd-progress من sw.js) وإلّا بيمشي لحاله لحدّ ٩٠٪ · ١٠٠٪ لحظة ما تجهز النسخة وترجع الصفحة */
      o.style.background = 'radial-gradient(120% 70% at 50% 30%,#fff 0%,#f6f7f9 70%,#eef0f3 100%)'; o.style.justifyContent = 'space-between'; o.style.gap = '0';
      var segs = ''; for (var k = 0; k < 10; k++) segs += '<span class="gu-seg" style="flex:1;height:4px;border-radius:9px;background:#e5e7eb;transition:background .5s ease"></span>';
      var ver = ''; try { var sc = document.querySelector('script[src*="gmt-pwa.js?v="]'); ver = sc ? (sc.getAttribute('src').split('v=')[1] || '') : ''; } catch (_) {}
      o.innerHTML =
        '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 20px;width:100%;max-width:460px">' +
          '<div style="position:relative;width:148px;height:148px;display:flex;align-items:center;justify-content:center"><i class="gu-ring"></i><i class="gu-ring" style="animation-delay:1.2s"></i><i class="gu-ring" style="animation-delay:2.4s"></i><i class="gu-dot" style="left:12%;animation-delay:.2s"></i><i class="gu-dot" style="left:55%;animation-delay:1.3s"></i><i class="gu-dot" style="left:84%;animation-delay:2.2s"></i>' +
          '<div id="gmt-upd-card" style="position:relative;width:148px;height:148px;border-radius:34px;background:#fff;box-shadow:0 18px 50px rgba(15,18,25,.12),0 2px 6px rgba(15,18,25,.06);display:flex;align-items:center;justify-content:center;overflow:hidden">' +
            '<img src="logo.png" alt="GMT" style="width:118px;height:auto" onerror="this.style.display=\'none\'"></div></div>' +
          '<div id="gmt-upd-title" class="gu-in" style="font-weight:900;font-size:19px;color:#0f1219;margin-top:8px;text-align:center">جاري البحث عن تحديثات…</div>' +
          '<div id="gmt-upd-sub" class="gu-in" style="font-weight:600;font-size:13px;color:#64748b;text-align:center;max-width:320px">لحظات ونعرف إن كان هناك جديد</div>' +
          '<span id="gmt-upd-pill" style="font-weight:800;font-size:12px;color:#D5001C;background:#fff;border:1px solid #fecaca;border-radius:99px;padding:4px 12px">● بحث عن تحديثات</span>' +
          '<div id="gmt-upd-vers" style="display:none;direction:rtl;font-size:12px;color:#475569;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 14px;box-shadow:0 4px 14px rgba(15,18,25,.05)"></div>' +
          '<div id="gmt-upd-stage" style="display:none">جاري التحقّق من النسخة…</div>' +
        '</div>' +
        '<div style="width:100%;max-width:460px;padding:0 22px 22px">' +
          '<div style="display:flex;align-items:baseline;justify-content:space-between;direction:rtl;margin-bottom:8px">' +
            '<span id="gmt-upd-lbl" style="font-weight:800;font-size:13px;color:#475569">بحث عن تحديثات</span>' +
            '<span id="gmt-upd-pct" style="font-weight:900;font-size:26px;color:#0f1219;font-variant-numeric:tabular-nums;direction:ltr">0%</span></div>' +
          '<div style="height:6px;background:#e5e7eb;border-radius:99px;overflow:hidden;direction:ltr">' +
            '<div id="gmt-upd-bar" class="gmtUpdBar" style="height:100%;width:0%;background:#D5001C;border-radius:99px;transition:width .7s cubic-bezier(.22,.8,.3,1)"></div></div>' +
          '<div style="display:flex;gap:5px;margin-top:8px;direction:ltr">' + segs + '</div>' +
          '<div id="gmt-upd-eta" style="text-align:center;margin-top:10px;font-weight:700;font-size:12px;color:#64748b;min-height:16px">جاري تقدير الوقت المتبقّي…</div>' +
          '<div style="text-align:center;margin-top:16px;font-weight:900;font-size:10.5px;letter-spacing:.14em;color:#94a3b8;direction:ltr">GMT SYSTEM · GENERAL MEDIA TECH</div>' +
          '<div style="text-align:center;margin-top:3px;font-size:11px;color:#94a3b8;direction:ltr"><span style="color:' + (navigator.onLine === false ? '#f59e0b' : '#16a34a') + '">●</span> ' + (navigator.onLine === false ? 'غير متصل' : 'متصل') + (ver ? ' · Version ' + ver : '') + '</div>' +
        '</div>';
      (document.body || document.documentElement).appendChild(o);
      /* (A1849) شريط الأدوات العلوي كان يطلع فوق الشاشة (نفس z-index) ⇐ كلّ شي غير الشاشة بيختفي لحدّ ما ترجع الصفحة */
      try { var st = document.createElement('style'); st.id = 'gmt-upd-hide'; st.textContent = 'body > *:not(#gmt-upd-ov){visibility:hidden !important}' +
        '#gmt-upd-ov>div:last-child *{transition:color .4s ease}#gmt-upd-ov.gu-dark #gmt-upd-pct{color:#fff !important}#gmt-upd-ov.gu-dark #gmt-upd-lbl,#gmt-upd-ov.gu-dark #gmt-upd-eta{color:#cbd5e1 !important}#gmt-upd-ov.gu-dark .gu-seg{opacity:.28}#gmt-upd-ov.gu-dark div:has(> #gmt-upd-bar){background:rgba(255,255,255,.18) !important}' +
        /* (A1849 · موشن الفيديو) كرت اللوجو بيطفو بهدوء + هالة · لمعة تمشي على الشريط · نبض للشارة · ظهور ناعم لكلّ مرحلة جديدة */
        '@keyframes guFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}' +
        '@keyframes guHalo{0%{box-shadow:0 0 0 0 rgba(213,0,28,.22)}100%{box-shadow:0 0 0 34px rgba(213,0,28,0)}}' +
        '@keyframes guShine{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}' +
        '@keyframes guPulse{0%,100%{opacity:1}50%{opacity:.45}}' +
        '@keyframes guIn{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:none}}' +
        '@keyframes guRing{0%{transform:scale(.9);opacity:.34}100%{transform:scale(3.1);opacity:0}}' +
        '@keyframes guDot{0%{transform:translateY(40px) scale(.6);opacity:0}25%{opacity:.85}100%{transform:translateY(-150px) scale(1.1);opacity:0}}' +
        '@keyframes guTick{0%{transform:scale(1.18);color:#D5001C}100%{transform:none}}' +
        '@keyframes guOut{0%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-8px)}}' +
        '@keyframes guCur{0%,100%{opacity:1}50%{opacity:.35}}' +
        '@keyframes guPop{0%{transform:scale(.88);opacity:0}100%{transform:none;opacity:1}}' +
        '.gu-ring{position:absolute;left:0;top:0;right:0;bottom:0;border-radius:50%;border:1.5px solid rgba(213,0,28,.35);pointer-events:none;animation:guRing 3.6s ease-out infinite}' +
        '.gu-dot{position:absolute;bottom:20%;width:6px;height:6px;border-radius:50%;background:#D5001C;pointer-events:none;animation:guDot 3.4s ease-in infinite}' +
        '#gmt-upd-pct.gu-tick{animation:guTick .35s ease-out}#gmt-upd-title.gu-out,#gmt-upd-sub.gu-out{animation:guOut .17s ease-in both}.gu-seg.gu-cur{animation:guCur .9s ease-in-out infinite}' +
        '#gmt-upd-card{animation:guPop .6s cubic-bezier(.2,.9,.3,1.2) both,guFloat 3.2s ease-in-out .6s infinite,guHalo 2.4s ease-out .6s infinite}' +
        '#gmt-upd-bar{position:relative;overflow:hidden}#gmt-upd-bar::after{content:"";position:absolute;top:0;bottom:0;width:38%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:guShine 1.5s linear infinite}' +
        '#gmt-upd-pill{animation:guPulse 1.6s ease-in-out infinite}#gmt-upd-title.gu-in,#gmt-upd-sub.gu-in{animation:guIn .45s ease both}' +
        '#gmt-upd-ov[data-stuck] #gmt-upd-card,#gmt-upd-ov[data-stuck] #gmt-upd-bar::after,#gmt-upd-ov[data-stuck] #gmt-upd-pill,#gmt-upd-ov[data-stuck] .gu-ring,#gmt-upd-ov[data-stuck] .gu-dot{animation:none}' +
        /* (A1856 «الانترو شاشة ثابتة مانها فيديو … بدي تحافظ على الحركة») «تقليل الحركة» بالجهاز كان يلغي كلّ شي ⇐ هلّق بيلغي الطفو بس والباقي (حلقات · لمعة · نبض · نقاط) يضلّ شغّال */
        '@media (prefers-reduced-motion:reduce){#gmt-upd-card{animation:guPop .6s ease both !important}}'; document.head.appendChild(st); } catch (_) {}
      updVideo(o);
      setUpd(updPct || 2); updLog('start');
      showVers(ver, ''); readVer().then(function (v) { if (v) showVers('', v); });
    }
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    /* شبكة بطيئة: إذا ما خلص خلال ٤٥ ثانية ⇒ «التحديث علق» مع خيارات — مو إعادة تحميل عمياء */
    watchUpd(45000, 'timeout');
  }
  /* (seq A1769 «بينزل عباره عن ثلاث مرات بكبس تحديث … خلاص مره واحده يتحدث كل شيء»)
     السبب: كنّا نعيد التحميل بعد ٠٫٨–١٫٥ ثانية حتى لو العامل الجديد لسّا عم يتثبّت ⇐ الصفحة بترجع على النسخة القديمة
     ⇐ شريط تاني ⇐ ضغطة تانية. هلّق: منستنّى العامل الجديد يصير فعّال (controllerchange) قبل إعادة التحميل،
     وإذا بعد ضغطتك بأقلّ من دقيقتين لقينا نسخة كمان ⇐ بتتطبّق لحالها بلا شريط (نفس الدورة = ضغطة وحدة). */
  function inCycle() { try { var t = +sessionStorage.getItem('gmt_upd_cycle') || 0; return t && (Date.now() - t) < 120000; } catch (_) { return false; } }
  function finish(reg) {
    /* فعّل أيّ عامل جديد (منتظر أو عم يتثبّت) ثمّ أعد التحميل مع controllerchange — والاحتياط ١٢ ثانية */
    function kick(w) { try { w.postMessage('skipWaiting'); } catch (_) {} }
    if (reg) {
      if (reg.waiting) kick(reg.waiting);
      var ins = reg.installing;
      if (ins) ins.addEventListener('statechange', function () {
        if (ins.state === 'installed') { setUpdStage('تثبيت النسخة…'); setUpd(75); kick(ins); }
        else if (ins.state === 'activated') { setUpdStage('تشغيل النسخة الجديدة…'); setUpd(80); }
        else if (ins.state === 'redundant') updStuck('install-failed');
      });
      if (!reg.waiting && !ins) { setTimeout(function () { reloadNow('no-worker'); }, 300); return; }
      /* (SH-F22 · «التحديث علق») المتصفّح ما بيشغّل النسخة الجديدة طول ما في طلب معلّق عند القديمة (صورة/اتصال بطيء) ⇒ كانت الشاشة تستنّى ٤٠ث
         وتقول «علق» والنسخة منزّلة وجاهزة. هلّق: جاهزة وناطرة ~٤ث ⇒ منفتح الصفحة لحالها (بيوقّف الطلبات المعلّقة فتشتغل الجديدة). مرّة وحدة بالدورة. */
      var idle = 0;
      (function force() {
        if (reloaded) return;
        navigator.serviceWorker.getRegistration().then(function (r) {
          if (reloaded) return;
          if (r && r.waiting) { kick(r.waiting); idle++; } else if (r && !r.installing) idle++; else idle = 0;
          if (idle > 4) { try { sessionStorage.setItem('gmt_upd_forced', String(Date.now())); } catch (_) {} reloadNow('waiting-stalled'); return; }
          setTimeout(force, 1000);
        }).catch(function () { setTimeout(force, 1500); });
      })();
    } else { setTimeout(function () { reloadNow('no-reg'); }, 300); }
  }
  try {
    if (sessionStorage.getItem('gmt_upd_done') === '1') {
      sessionStorage.removeItem('gmt_upd_done');
      /* (B1894 · من الفيديو: ✓ «تم تجهيز النظام بنجاح» · «● النظام جاهز» · ١٠٠٪) الـ١٠٠٪ الحقيقية بتنشاف هون بس — لمّا النسخة الجديدة فتحت فعلاً.
         ثانية ونص وبتختفي لحالها (أو بلمسة) — بدل الإشعار الصغير. */
      var _t = function () {
        /* (A1863) هالشاشة الثابتة كانت تغطّي الانترو بعد التحديث. الفيديو ما خلص بشاشة التحديث ⇒ نعرضه هلّق بدلها (الرئيسيّة بتعرضه لحالها) */
        try {
          var I = window.GMTIntro, seenVid = sessionStorage.getItem('gmt_upd_vid') === '1';
          if (I && !PUBLIC && topFrame()) {
            if ((I.running && I.running()) || (I.why && I.why())) return;
            if (!seenVid && !window.GMT_INTRO_MANUAL && I.playVideo) { I.playVideo().then(function () { if (I.markSeen) I.markSeen(); }); return; }
            if (seenVid) { sessionStorage.removeItem('gmt_upd_vid'); if (I.markSeen) I.markSeen(); }
          }
        } catch (_) {}
        var d = document.createElement('div'); d.id = 'gmt-upd-done'; d.setAttribute('data-gmt-modal', 'static'); d._gmtClose = function () { d.remove(); return true; };
        d.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:radial-gradient(120% 70% at 50% 30%,#fff 0%,#f6f7f9 70%,#eef0f3 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:Cairo,Tahoma,sans-serif;direction:rtl;transition:opacity .45s ease';
        d.innerHTML = '<div style="width:120px;height:120px;border-radius:30px;background:#fff;box-shadow:0 18px 50px rgba(15,18,25,.12);display:flex;align-items:center;justify-content:center"><img src="logo.png" alt="GMT" style="width:96px;height:auto" onerror="this.style.display=\'none\'"></div>' +
          '<div style="width:46px;height:46px;border-radius:50%;background:#dcfce7;color:#16a34a;display:flex;align-items:center;justify-content:center;font:900 24px sans-serif">✓</div>' +
          '<div style="font-weight:900;font-size:19px;color:#0f1219">تمّ تجهيز النظام بنجاح</div>' +
          '<span style="font-weight:800;font-size:12px;color:#16a34a;background:#fff;border:1px solid #bbf7d0;border-radius:99px;padding:4px 12px">● النظام جاهز</span>' +
          '<div style="width:min(420px,84vw);margin-top:10px"><div style="display:flex;justify-content:space-between;font-weight:800;font-size:13px;color:#475569;margin-bottom:6px"><span>اكتمل التحديث</span><span style="direction:ltr;font-weight:900;color:#0f1219">100%</span></div>' +
          '<div style="height:6px;background:#D5001C;border-radius:99px"></div></div>';
        d.onclick = function () { d.remove(); };
        document.body.appendChild(d);
        setTimeout(function () { d.style.opacity = '0'; }, 1300); setTimeout(function () { d.remove(); }, 1800); };
      if (document.readyState !== 'loading') _t(); else document.addEventListener('DOMContentLoaded', function () { setTimeout(_t, 0); });
    }
  } catch (_) {}
  function applyNow(worker) {
    userAsked = true; installing();
    navigator.serviceWorker.getRegistration().then(function (reg) { if (!reg && worker) { try { worker.postMessage('skipWaiting'); } catch (_) {} } finish(reg); })
      .catch(function () { finish(null); });
  }

  /* ════════════════════════════════════════════════════════════════════
     (المالك 21 ك١ «كل ما بدنا نحدّث التطبيق عم نستغرق وقت … يتنزّل تلقائياً بالخلفية ويتثبّت لحاله … المستخدم فقط يعمل ريفرش · وحتى بدون رفرش»)
     كان: اكتشاف نسخة جديدة ⇒ شريط فوراً ⇒ ضغطتك ⇒ شاشة «جاري التحديث» وانتظار التنزيل. هلّق:
       ١) اكتشاف نسخة ⇒ تنزيل صامت بالخلفية (reg.update) بلا شريط ولا شاشة — الشريط القديم احتياط لو طوّل التنزيل >٩٠ث.
       ٢) النسخة صارت جاهزة ⇒ شريط خفيف «تحديث الآن» (ضغطة = فورية لأنها منزَّلة) + تطبيق تلقائي لحاله بلحظة آمنة:
          • الصفحة صارت مخفيّة ≥٢٠ث (أو رجعت لها بعد غياب ≥٦٠ث = «فتحت التطبيق») ⇒ إعادة تحميل صامتة وحدة.
          • «لحظة آمنة» = لا نافذة/طبقة مفتوحة · لا حقل نصّ عليه كتابة · لا حارس «شغل غير محفوظ» (beforeunload.preventDefault بصفحة الكاشير/الماسح/المصمّم) · لا إعادة تحميل تلقائية قبلها بأقلّ من ٣ دقايق.
       ٣) صفحات الزبون (PUBLIC) والإطارات الداخلية (iframe) بلا تغيير. ما انلمس sw.js. */
  var UT = function () { var t = window.GMT_UPD_TIMING || {}; return { hidden: t.hidden != null ? t.hidden : 20000, away: t.away != null ? t.away : 60000, bg: t.bg != null ? t.bg : 90000, idle: t.idle != null ? t.idle : 300000, bgMax: t.bgMax != null ? t.bgMax : 600000, cycle: t.cycle != null ? t.cycle : 180000 }; };
  var AUTO = { ready: false, worker: null, bg: false, applied: false, hiddenAt: 0, ctl: false, hTimer: null };
  function topFrame() { try { return window.top === window.self; } catch (_) { return false; } }
  function autoOn() { return !PUBLIC && topFrame(); }
  function visibleBig(el) {
    try { var c = getComputedStyle(el); if (c.display === 'none' || c.visibility === 'hidden') return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (_) { return false; }
  }
  function busyLayer() {
    try {
      var ms = document.querySelectorAll('[data-gmt-modal]'); for (var i = 0; i < ms.length; i++) { if (ms[i].id === 'gmt-pwa-bar') continue; if (visibleBig(ms[i])) return true; }
      var kids = document.body ? document.body.children : [];
      for (var j = 0; j < kids.length; j++) {
        var k = kids[j]; if (k.id === 'gmt-pwa-bar' || k.id === 'gmt-wn-ov' || k.id === 'gmt-refresh-bar' || k.id === 'gmt-upd-ov') continue;
        var c = getComputedStyle(k); if (c.position !== 'fixed' || c.display === 'none' || c.visibility === 'hidden' || c.pointerEvents === 'none') continue;
        var r = k.getBoundingClientRect(); if (r.width > innerWidth * 0.6 && r.height > innerHeight * 0.6) return true;
      }
    } catch (_) { return true; }
    return false;
  }
  function typing() {
    var a = document.activeElement; if (!a) return false;
    if (/^(INPUT|TEXTAREA)$/.test(a.tagName)) return !!String(a.value || '').trim() && !/^(button|submit|checkbox|radio|range|file)$/i.test(a.type || '');
    return !!a.isContentEditable && !!String(a.textContent || '').trim();
  }
  function dirtyGuard() {   /* بروفة beforeunload: أيّ صفحة فيها شغل غير محفوظ بتعمل preventDefault — ونرجّع علامة __gmtLeaving زي ما كانت */
    var was = window.__gmtLeaving;
    try { var e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return !!e.defaultPrevented; }
    catch (_) { return true; }
    finally { try { window.__gmtLeaving = was; } catch (_) {} }
  }
  function recentAuto() { try { var t = +sessionStorage.getItem('gmt_auto_apply_at') || 0; return t && Date.now() - t < UT().cycle; } catch (_) { return false; } }
  function camRecent() { try { var t = +localStorage.getItem('gmt_cam_at') || 0; return t > 0 && Math.abs(Date.now() - t) < 600000; } catch (_) { return false; } }   /* (PUR-F62) عم يمسح/يصوّر هلّق */
  function safeNow() { return autoOn() && !camRecent() && !userAsked && !reloaded && !recentAuto() && !busyLayer() && !typing() && !dirtyGuard(); }
  function waitActive(w, cb) {
    if (!w || w.state === 'activated' || AUTO.ctl) { cb(); return; }
    var done = false, go = function () { if (!done) { done = true; cb(); } };
    try { w.addEventListener('statechange', function () { if (w.state === 'activated') go(); }); } catch (_) {}
    setTimeout(go, 8000);
  }
  function applySilently(why) {
    if (AUTO.applied || !AUTO.ready || !safeNow()) return false;
    AUTO.applied = true;
    try { sessionStorage.setItem('gmt_auto_apply_at', String(Date.now())); sessionStorage.setItem('gmt_upd_auto', '1'); } catch (_) {}
    try { updLog('auto:' + why); } catch (_) {}
    var go = function () { try { location.reload(); } catch (_) {} };
    navigator.serviceWorker.getRegistration().then(function (reg) {
      var w = AUTO.worker || (reg && (reg.waiting || reg.installing)) || null;
      if (reg && reg.waiting) { try { reg.waiting.postMessage('skipWaiting'); } catch (_) {} }
      waitActive(w, go);
    }).catch(go);
    return true;
  }
  function schedHidden() {
    clearTimeout(AUTO.hTimer);
    AUTO.hTimer = setTimeout(function () { if (document.hidden) applySilently('hidden'); }, UT().hidden);
  }
  function onVisible() {   /* «فتحت التطبيق»: رجعت للصفحة بعد غياب ≥ away ⇒ تحديث صامت بلحظة آمنة */
    clearTimeout(AUTO.hTimer);
    var away = AUTO.hiddenAt ? Date.now() - AUTO.hiddenAt : 0; AUTO.hiddenAt = 0;
    if (away >= UT().away) setTimeout(function () { applySilently('open'); }, 250);
  }
  document.addEventListener('visibilitychange', function () {
    if (!AUTO.ready || !autoOn()) return;
    if (document.hidden) { AUTO.hiddenAt = Date.now(); schedHidden(); return; }
    onVisible();
  });
  window.__gmtAuto = { apply: applySilently, state: AUTO, safe: safeNow, repair: function () { hardRepair(); }, visible: function (awayMs) { AUTO.hiddenAt = Date.now() - awayMs; onVisible(); } };   /* خطّاف للاختبار فقط (مثل __gmtCheckVer) */
  /* (seq 2601) شاشة ضلّت مفتوحة وما حدا لمسها ٥ دقايق ⇒ بتتحدّث لحالها (بنفس شروط اللحظة الآمنة) — اللابتوب ما بيتخبّى فكان ينطر ضغطة */
  var lastTouch = Date.now();
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (n) { window.addEventListener(n, function () { lastTouch = Date.now(); }, { capture: true, passive: true }); });
  function idleLoop() { if (AUTO.applied) return; setTimeout(function () { if (!document.hidden && Date.now() - lastTouch >= UT().idle) applySilently('idle'); idleLoop(); }, Math.max(1000, UT().idle / 5)); }
  /* نسخة جاهزة (منزَّلة): شريط خفيف + تطبيق تلقائي بلحظة آمنة. الاحتياط: الشريط القديم كما هو */
  function readyOrBanner(worker) {
    if (!autoOn()) { banner(function () { applyNow(worker); }); return; }
    if (!AUTO.ready) idleLoop();
    AUTO.ready = true; if (worker) AUTO.worker = worker;
    banner(function () { applyNow(AUTO.worker || worker); });
    if (document.hidden) { AUTO.hiddenAt = AUTO.hiddenAt || Date.now(); schedHidden(); }
  }
  /* اكتشاف نسخة جديدة بفحص sw.js: نزّلها بالخلفية بدل ما نسأل المستخدم — الشريط بس لو طوّل التنزيل */
  function bgOrBanner() {
    if (!autoOn()) { banner(hardUpdate); return; }
    if (AUTO.ready || AUTO.bg) return; AUTO.bg = true;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) { banner(hardUpdate); return; }
      reg.update().catch(function () {});
      /* (seq 2601) النت بطيء ولسّا عم تنزل ⇒ منخلّيها تكمّل بالخلفية بصمت (لحدّ ١٠ دقايق) بدل شريط وشاشة انتظار */
      var t0 = Date.now(); (function wait() { setTimeout(function () { if (AUTO.ready) return;
        if (reg.installing && Date.now() - t0 < UT().bgMax) { wait(); return; }
        AUTO.bg = false; banner(hardUpdate); }, UT().bg); })();
    }).catch(function () { banner(hardUpdate); });
  }
  try {
    if (sessionStorage.getItem('gmt_upd_auto') === '1') {
      sessionStorage.removeItem('gmt_upd_auto');
      var _ta = function () { var d = document.createElement('div'); d.id = 'gmt-upd-auto'; d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483000;text-align:center;font:800 12px system-ui,sans-serif;padding:5px 8px;background:#ecfdf5;color:#047857;border-bottom:1px solid #a7f3d0;pointer-events:none;transition:opacity .4s';
        d.textContent = '✅ تحدّث النظام تلقائياً لآخر نسخة'; document.body.appendChild(d); setTimeout(function () { d.style.opacity = '0'; }, 2200); setTimeout(function () { d.remove(); }, 2700); };
      if (document.body) _ta(); else document.addEventListener('DOMContentLoaded', _ta);
    }
  } catch (_) {}

  navigator.serviceWorker.register('sw.js').then(function (reg) {
    // عامل منتظر بالفعل ⇒ نسخة جديدة جاهزة
    if (reg.waiting) readyOrBanner(reg.waiting);

    reg.addEventListener('updatefound', function () {
      var nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', function () {
        // مثبَّت + يوجد عامل مسيطر ⇒ هذا تحديث لا تثبيت أول
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          readyOrBanner(nw);
        }
      });
    });

    // افحص التحديث عند كل عودة للصفحة
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) reg.update().catch(function () {});
    });
    /* (TASK-0257 · المالك seq 175 · 181 «نسخة اللابتوب»): صفحةٌ تبقى مفتوحةً ظاهرةً على اللابتوب لا يمرّ بها visibilitychange
       فلا تعرف بالنشر الجديد أبداً (كانت على نسخةٍ أقدم من الهاتف). الآن: فحصٌ كل ١٠ دقائق وعند العودة إلى النافذة ⇒ شريط «تحديث الآن». */
    setInterval(function () { if (!document.hidden) reg.update().catch(function () {}); }, 10 * 60 * 1000);
    window.addEventListener('focus', function () { reg.update().catch(function () {}); });
  }).catch(function (e) {
    console.warn('[GMT] تعذّر تسجيل عامل الخدمة:', e && e.message);
  });

  /* (١ ت2 · المالك seq 336/340 «التحديث ما عم يوصل على تطبيق الكمبيوتر وليس تطبيق الهاتف»)
     فحصٌ ثانٍ مستقلّ عن أحداث عامل الخدمة: الصفحة تقرأ رقم الإصدار من sw.js مباشرةً من الخادم (بلا كاش) عند فتحها،
     ثمّ كلّ ٥ دقائق وعند العودة إلى النافذة. تغيّر الرقم ⇐ نُشرت نسخةٌ جديدة بعد فتح هذه الصفحة ⇐ شريط «تحديث الآن»
     (يطلب تحديث العامل ثمّ يعيد التحميل) — حتى لو لم يُطلق المتصفّح «updatefound» (نافذة تطبيقٍ مفتوحة أيّاماً على الكمبيوتر). */
  var baseVer = null;
  function readVer() {
    return fetch('sw.js?vc=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { var m = /const VERSION\s*=\s*'([^']+)'/.exec(t || ''); return m ? m[1] : null; }).catch(function () { return null; });
  }
  function hardUpdate() {
    userAsked = true; installing();
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return finish(null);
      return reg.update().catch(function () {}).then(function () { finish(reg); });
    }).catch(function () { finish(null); });
  }
  function checkVer() {
    if (document.hidden) return;
    readVer().then(function (v) {
      if (!v) return;
      if (!baseVer) { baseVer = v; return; }
      if (v !== baseVer) bgOrBanner();
    });
  }
  global_onload(function () { checkVer(); setInterval(checkVer, 5 * 60 * 1000); });
  window.addEventListener('focus', checkVer);
  document.addEventListener('visibilitychange', checkVer);
  window.__gmtCheckVer = checkVer;
  function global_onload(fn) { if (document.readyState === 'complete') fn(); else window.addEventListener('load', fn); }

  // بعد تفعيل العامل الجديد: أعد التحميل مرّة واحدة — **بطلبك فقط**
  var reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloaded) return;
    if (userAsked) { reloadNow('controllerchange'); return; }
    if (!hadCtl) { hadCtl = true; return; }                       // أوّل تثبيت: الصفحة نفسها، لا جديد فيها
    if (PUBLIC) return;                                            // صفحة زبون: النسخة الجديدة للفتحة التالية — بلا شريط ولا إعادة تحميل
    AUTO.ctl = true; if (autoOn()) { if (!AUTO.ready) idleLoop(); AUTO.ready = true; banner(function () { installing(); reloadNow('active'); }); if (document.hidden) { AUTO.hiddenAt = AUTO.hiddenAt || Date.now(); schedHidden(); } return; }
    banner(function () { installing(); reloadNow('active'); });   // نسخةٌ جديدة صارت نشطة — أنت تقرّر متى
  });
})();

/* ═══ (ORD دفعة ٣٣٩ · المالك ٢٢ ك١ «الانترو كأنه فيديو معروض… لازم يكون على كامل الصفحة») الانترو السينمائي مبنيّ من النظام نفسه:
   نفس لقطات فيديو المالك (شرارة ⇐ عدسة ⇐ فتحة ⇐ قزحية ⇐ لمعة + Canon ⇐ اللوجو) رسم وحركة HTML/SVG، بلا <video> وبلا أزرار.
   GMTCine.play(host,{onLight,onEnd,sound,cy}) ⇒ {stop} أو null (متصفّح بلا Element.animate) */
(function () {
  'use strict';
  var L = {"G":["M96 595.2Q89.1 595.2 83.2 593Q77.3 590.8 73.1 586.7Q68.8 582.6 66.4 577.1Q64 571.6 64 565Q64 558.4 66.4 552.9Q68.8 547.4 73.1 543.3Q77.4 539.2 83.3 537Q89.3 534.8 96.3 534.8Q104.5 534.8 111 537.6Q117.4 540.3 121.7 545.4L111.2 554.9Q108.2 551.7 104.8 550Q101.4 548.4 97.1 548.4Q93.4 548.4 90.3 549.6Q87.3 550.7 85.1 552.9Q83 555.1 81.8 558.2Q80.6 561.2 80.6 565Q80.6 568.6 81.8 571.7Q83 574.8 85.1 577Q87.3 579.2 90.3 580.4Q93.3 581.6 97 581.6Q100.6 581.6 104.1 580.4Q107.6 579.2 111.1 576.3L120.3 587.8Q115.4 591.3 108.8 593.3Q102.3 595.2 96 595.2ZM105.8 585.6V563.8H120.3V587.8Z","M145 558.5H171.9V570.7H145ZM146.1 581.3H176.4V594H129.9V536H175.4V548.7H146.1Z","M184.6 594V536H198.2L230.1 574.6H223.8V536H239.8V594H226.3L194.3 555.4H200.7V594Z","M265.6 558.5H292.5V570.7H265.6ZM266.8 581.3H297.1V594H250.5V536H296V548.7H266.8Z","M305.3 594V536H331.8Q339.8 536 345.5 538.6Q351.3 541.1 354.4 546Q357.6 550.8 357.6 557.5Q357.6 564 354.4 568.8Q351.3 573.5 345.5 576.1Q339.8 578.6 331.8 578.6H314.4L321.7 571.7V594ZM341.2 594 326.8 572.9H344.2L358.7 594ZM321.7 573.5 314.4 565.9H330.8Q336 565.9 338.5 563.7Q341 561.4 341 557.5Q341 553.4 338.5 551.2Q336 548.9 330.8 548.9H314.4L321.7 541.4Z","M358.7 594 384.3 536H400.5L426.2 594H409.1L389.1 544H395.5L375.5 594ZM372.7 582.7 377 570.6H405.3L409.5 582.7Z","M429.9 594V536H446.3V581H474V594Z"],"M":"M150 632V613H153.6L161.7 626.4H159.8L167.8 613H171.4L171.4 632H167.3L167.3 619.3H168L161.7 630H159.7L153.2 619.3H154.1V632ZM186.8 620.7H196V624.1H186.8ZM187.2 628.5H197.5V632H182.8V613H197.1V616.5H187.2ZM207.9 632V613H216.5Q219.6 613 221.9 614.2Q224.3 615.4 225.6 617.5Q227 619.6 227 622.5Q227 625.4 225.6 627.5Q224.3 629.6 221.9 630.8Q219.6 632 216.5 632ZM212.3 628.4H216.3Q218.2 628.4 219.6 627.7Q221 627 221.7 625.6Q222.5 624.3 222.5 622.5Q222.5 620.7 221.7 619.4Q221 618 219.6 617.3Q218.2 616.6 216.3 616.6H212.3ZM237.1 632V613H241.5V632ZM250.4 632 258.9 613H263.2L271.7 632H267.1L260.2 615.2H261.9L254.9 632ZM254.6 627.9 255.8 624.6H265.6L266.8 627.9ZM299 632V616.6H293V613H309.5V616.6H303.4V632ZM322.8 620.7H331.9V624.1H322.8ZM323.1 628.5H333.5V632H318.7V613H333.1V616.5H323.1ZM352.9 632.3Q350.7 632.3 348.8 631.6Q346.9 630.9 345.6 629.6Q344.2 628.2 343.4 626.4Q342.6 624.6 342.6 622.5Q342.6 620.4 343.4 618.6Q344.2 616.8 345.6 615.4Q347 614.1 348.8 613.4Q350.7 612.7 352.9 612.7Q355.4 612.7 357.4 613.5Q359.4 614.4 360.8 616L357.9 618.6Q357 617.5 355.8 617Q354.6 616.4 353.2 616.4Q351.8 616.4 350.7 616.9Q349.6 617.3 348.8 618.1Q348 618.9 347.5 620Q347.1 621.1 347.1 622.5Q347.1 623.9 347.5 625Q348 626.1 348.8 626.9Q349.6 627.7 350.7 628.1Q351.8 628.6 353.2 628.6Q354.6 628.6 355.8 628Q357 627.5 357.9 626.3L360.8 628.9Q359.4 630.6 357.4 631.5Q355.4 632.3 352.9 632.3ZM383.6 613H388V632H383.6ZM375 632H370.6V613H375ZM383.9 624.2H374.6V620.5H383.9Z","A":"M116.9 665.2Q115.6 665.2 114.5 664.7Q113.5 664.3 112.7 663.6Q111.9 662.8 111.4 661.8Q111 660.7 111 659.5Q111 658.3 111.4 657.2Q111.9 656.2 112.7 655.4Q113.5 654.7 114.6 654.3Q115.6 653.8 116.9 653.8Q118.2 653.8 119.4 654.3Q120.5 654.8 121.2 655.7L119.9 656.9Q119.3 656.3 118.6 656Q117.9 655.6 117 655.6Q116.1 655.6 115.4 655.9Q114.7 656.2 114.2 656.7Q113.6 657.2 113.3 657.9Q113.1 658.7 113.1 659.5Q113.1 660.3 113.3 661.1Q113.6 661.8 114.2 662.3Q114.7 662.8 115.4 663.1Q116.1 663.4 117 663.4Q117.9 663.4 118.6 663Q119.3 662.7 119.9 662.1L121.2 663.3Q120.5 664.2 119.4 664.7Q118.2 665.2 116.9 665.2ZM124.4 665 129.3 654H131.3L136.3 665H134.2L129.9 655.1H130.7L126.5 665ZM126.7 662.5 127.2 660.9H133.2L133.7 662.5ZM140.4 665V654H142.1L149 662.5H148.2V654H150.2V665H148.5L141.6 656.5H142.5V665ZM161 665.2Q159.8 665.2 158.7 664.7Q157.6 664.3 156.8 663.5Q156 662.8 155.5 661.8Q155.1 660.7 155.1 659.5Q155.1 658.3 155.5 657.2Q156 656.2 156.8 655.5Q157.6 654.7 158.7 654.3Q159.8 653.8 161 653.8Q162.3 653.8 163.4 654.3Q164.5 654.7 165.3 655.5Q166.1 656.2 166.5 657.2Q167 658.3 167 659.5Q167 660.7 166.5 661.8Q166.1 662.8 165.3 663.6Q164.5 664.3 163.4 664.7Q162.3 665.2 161 665.2ZM161 663.4Q161.9 663.4 162.6 663.1Q163.3 662.8 163.8 662.3Q164.3 661.7 164.6 661Q164.9 660.3 164.9 659.5Q164.9 658.7 164.6 658Q164.3 657.3 163.8 656.7Q163.3 656.2 162.6 655.9Q161.9 655.6 161 655.6Q160.2 655.6 159.5 655.9Q158.8 656.2 158.3 656.7Q157.7 657.3 157.5 658Q157.2 658.7 157.2 659.5Q157.2 660.3 157.5 661Q157.7 661.7 158.3 662.3Q158.8 662.8 159.5 663.1Q160.2 663.4 161 663.4ZM171.9 665V654H173.5L180.4 662.5H179.6V654H181.6V665H179.9L173 656.5H173.9V665ZM192.8 665 197.8 654H199.8L204.7 665H202.6L198.4 655.1H199.2L194.9 665ZM195.1 662.5 195.6 660.9H201.6L202.1 662.5ZM213.6 665.2Q211.3 665.2 210.1 663.9Q208.8 662.6 208.8 660.2V654H210.8V660.1Q210.8 661.8 211.6 662.6Q212.3 663.4 213.6 663.4Q215 663.4 215.7 662.6Q216.4 661.8 216.4 660.1V654H218.4V660.2Q218.4 662.6 217.1 663.9Q215.9 665.2 213.6 665.2ZM226.2 665V655.7H222.6V654H231.9V655.7H228.3V665ZM243.9 654H246V665H243.9ZM238.2 665H236.2V654H238.2ZM244.1 660.3H238.1V658.5H244.1ZM256.8 665.2Q255.5 665.2 254.4 664.7Q253.3 664.3 252.5 663.5Q251.7 662.8 251.3 661.8Q250.9 660.7 250.9 659.5Q250.9 658.3 251.3 657.2Q251.7 656.2 252.5 655.5Q253.3 654.7 254.4 654.3Q255.5 653.8 256.8 653.8Q258.1 653.8 259.2 654.3Q260.2 654.7 261 655.5Q261.8 656.2 262.3 657.2Q262.7 658.3 262.7 659.5Q262.7 660.7 262.3 661.8Q261.8 662.8 261 663.6Q260.2 664.3 259.2 664.7Q258.1 665.2 256.8 665.2ZM256.8 663.4Q257.6 663.4 258.3 663.1Q259 662.8 259.6 662.3Q260.1 661.7 260.4 661Q260.7 660.3 260.7 659.5Q260.7 658.7 260.4 658Q260.1 657.3 259.6 656.7Q259 656.2 258.3 655.9Q257.6 655.6 256.8 655.6Q256 655.6 255.3 655.9Q254.6 656.2 254 656.7Q253.5 657.3 253.2 658Q252.9 658.7 252.9 659.5Q252.9 660.3 253.2 661Q253.5 661.7 254 662.3Q254.5 662.8 255.2 663.1Q256 663.4 256.8 663.4ZM267.6 665V654H272.1Q273.6 654 274.6 654.5Q275.7 654.9 276.2 655.8Q276.8 656.7 276.8 657.9Q276.8 659.1 276.2 660Q275.7 660.9 274.6 661.3Q273.6 661.8 272.1 661.8H268.7L269.6 660.9V665ZM274.8 665 272 661H274.2L277 665ZM269.6 661.1 268.7 660.1H272Q273.4 660.1 274.1 659.5Q274.8 659 274.8 657.9Q274.8 656.9 274.1 656.3Q273.4 655.7 272 655.7H268.7L269.6 654.7ZM281.8 665V654H283.9V665ZM288.7 665V663.6L295.8 655L296.1 655.7H288.8V654H297.9V655.4L290.8 664L290.6 663.3H298.1V665ZM304.6 658.6H310.1V660.3H304.6ZM304.8 663.3H311V665H302.7V654H310.7V655.7H304.8ZM316 665V654H320.8Q322.6 654 323.9 654.7Q325.3 655.4 326 656.6Q326.8 657.8 326.8 659.5Q326.8 661.1 326 662.4Q325.3 663.6 323.9 664.3Q322.6 665 320.8 665ZM318 663.3H320.7Q321.9 663.3 322.8 662.8Q323.7 662.3 324.2 661.5Q324.7 660.6 324.7 659.5Q324.7 658.4 324.2 657.5Q323.7 656.7 322.8 656.2Q321.9 655.7 320.7 655.7H318ZM338.7 665V654H343.5Q345.3 654 346.7 654.7Q348 655.4 348.8 656.6Q349.6 657.8 349.6 659.5Q349.6 661.1 348.8 662.4Q348 663.6 346.7 664.3Q345.3 665 343.5 665ZM340.8 663.3H343.5Q344.7 663.3 345.6 662.8Q346.5 662.3 347 661.5Q347.5 660.6 347.5 659.5Q347.5 658.4 347 657.5Q346.5 656.7 345.6 656.2Q344.7 655.7 343.5 655.7H340.8ZM356.3 658.6H361.8V660.3H356.3ZM356.5 663.3H362.7V665H354.4V654H362.5V655.7H356.5ZM366.2 665 371.1 654H373.1L378.1 665H375.9L371.7 655.1H372.5L368.3 665ZM368.4 662.5 369 660.9H374.9L375.5 662.5ZM382.2 665V654H384.2V663.3H390V665ZM396.2 658.6H401.7V660.3H396.2ZM396.4 663.3H402.6V665H394.3V654H402.4V655.7H396.4ZM407.6 665V654H412.1Q413.6 654 414.6 654.5Q415.7 654.9 416.2 655.8Q416.8 656.7 416.8 657.9Q416.8 659.1 416.2 660Q415.7 660.9 414.6 661.3Q413.6 661.8 412.1 661.8H408.7L409.6 660.9V665ZM414.8 665 412 661H414.2L417 665ZM409.6 661.1 408.7 660.1H412Q413.4 660.1 414.1 659.5Q414.8 659 414.8 657.9Q414.8 656.9 414.1 656.3Q413.4 655.7 412 655.7H408.7L409.6 654.7Z","C":"M166.9 692.2Q165.6 692.2 164.5 691.7Q163.5 691.3 162.7 690.6Q161.9 689.8 161.4 688.8Q161 687.7 161 686.5Q161 685.3 161.4 684.2Q161.9 683.2 162.7 682.4Q163.5 681.7 164.6 681.3Q165.6 680.8 166.9 680.8Q168.2 680.8 169.4 681.3Q170.5 681.8 171.2 682.7L169.9 683.9Q169.3 683.3 168.6 683Q167.9 682.6 167 682.6Q166.1 682.6 165.4 682.9Q164.7 683.2 164.2 683.7Q163.6 684.2 163.3 684.9Q163.1 685.7 163.1 686.5Q163.1 687.3 163.3 688.1Q163.6 688.8 164.2 689.3Q164.7 689.8 165.4 690.1Q166.1 690.4 167 690.4Q167.9 690.4 168.6 690Q169.3 689.7 169.9 689.1L171.2 690.3Q170.5 691.2 169.4 691.7Q168.2 692.2 166.9 692.2ZM173.4 692 178.4 681H180.4L185.4 692H183.2L179 682.1H179.8L175.5 692ZM175.7 689.5 176.3 687.9H182.2L182.8 689.5ZM188.5 692V681H190.2L195 689H194.1L198.9 681H200.6L200.6 692H198.6L198.6 684H199L195 690.7H194.1L190 684H190.5V692ZM207.2 685.6H212.7V687.3H207.2ZM207.4 690.3H213.6V692H205.3V681H213.4V682.7H207.4ZM217.6 692V681H222.2Q223.6 681 224.7 681.5Q225.7 681.9 226.3 682.8Q226.8 683.7 226.8 684.9Q226.8 686.1 226.3 687Q225.7 687.9 224.7 688.3Q223.6 688.8 222.2 688.8H218.8L219.7 687.9V692ZM224.8 692 222 688H224.2L227 692ZM219.7 688.1 218.8 687.1H222.1Q223.4 687.1 224.1 686.5Q224.8 686 224.8 684.9Q224.8 683.9 224.1 683.3Q223.4 682.7 222.1 682.7H218.8L219.7 681.7ZM229.3 692 234.3 681H236.3L241.3 692H239.1L234.9 682.1H235.7L231.4 692ZM231.6 689.5 232.2 687.9H238.1L238.7 689.5ZM254 692.2Q252.7 692.2 251.5 691.8Q250.3 691.4 249.6 690.8L250.3 689.2Q251 689.8 252 690.1Q252.9 690.5 254 690.5Q254.8 690.5 255.4 690.3Q255.9 690.1 256.2 689.8Q256.4 689.4 256.4 689Q256.4 688.5 256 688.2Q255.7 687.9 255.1 687.7Q254.5 687.6 253.8 687.4Q253.1 687.2 252.4 687Q251.7 686.8 251.2 686.5Q250.6 686.1 250.2 685.6Q249.9 685 249.9 684.1Q249.9 683.2 250.3 682.5Q250.8 681.7 251.8 681.3Q252.8 680.8 254.3 680.8Q255.3 680.8 256.3 681.1Q257.2 681.3 258 681.8L257.3 683.4Q256.6 683 255.8 682.8Q255 682.5 254.3 682.5Q253.4 682.5 252.9 682.7Q252.4 682.9 252.1 683.3Q251.9 683.6 251.9 684Q251.9 684.5 252.2 684.8Q252.6 685.1 253.2 685.3Q253.7 685.5 254.5 685.7Q255.2 685.8 255.9 686Q256.6 686.2 257.1 686.6Q257.7 686.9 258.1 687.5Q258.4 688 258.4 688.9Q258.4 689.8 257.9 690.5Q257.5 691.3 256.5 691.7Q255.5 692.2 254 692.2ZM267.4 692.2Q266.1 692.2 265 691.7Q263.9 691.3 263.1 690.5Q262.3 689.8 261.9 688.8Q261.4 687.7 261.4 686.5Q261.4 685.3 261.9 684.2Q262.3 683.2 263.1 682.5Q263.9 681.7 265 681.3Q266.1 680.8 267.4 680.8Q268.6 680.8 269.7 681.3Q270.8 681.7 271.6 682.5Q272.4 683.2 272.8 684.2Q273.3 685.3 273.3 686.5Q273.3 687.7 272.8 688.8Q272.4 689.8 271.6 690.6Q270.8 691.3 269.7 691.7Q268.6 692.2 267.4 692.2ZM267.4 690.4Q268.2 690.4 268.9 690.1Q269.6 689.8 270.1 689.3Q270.6 688.7 270.9 688Q271.2 687.3 271.2 686.5Q271.2 685.7 270.9 685Q270.6 684.3 270.1 683.7Q269.6 683.2 268.9 682.9Q268.2 682.6 267.4 682.6Q266.5 682.6 265.8 682.9Q265.1 683.2 264.6 683.7Q264.1 684.3 263.8 685Q263.5 685.7 263.5 686.5Q263.5 687.3 263.8 688Q264.1 688.7 264.6 689.3Q265.1 689.8 265.8 690.1Q266.5 690.4 267.4 690.4ZM277.2 692V681H279.3V690.3H285V692ZM293.2 692.2Q290.9 692.2 289.6 690.9Q288.3 689.6 288.3 687.2V681H290.4V687.1Q290.4 688.8 291.1 689.6Q291.8 690.4 293.2 690.4Q294.5 690.4 295.2 689.6Q295.9 688.8 295.9 687.1V681H298V687.2Q298 689.6 296.7 690.9Q295.4 692.2 293.2 692.2ZM304.8 692V682.7H301.2V681H310.5V682.7H306.9V692ZM313.8 692V681H315.9V692ZM325.8 692.2Q324.5 692.2 323.4 691.7Q322.3 691.3 321.5 690.5Q320.7 689.8 320.3 688.8Q319.8 687.7 319.8 686.5Q319.8 685.3 320.3 684.2Q320.7 683.2 321.5 682.5Q322.3 681.7 323.4 681.3Q324.5 680.8 325.8 680.8Q327.1 680.8 328.1 681.3Q329.2 681.7 330 682.5Q330.8 683.2 331.2 684.2Q331.7 685.3 331.7 686.5Q331.7 687.7 331.2 688.8Q330.8 689.8 330 690.6Q329.2 691.3 328.1 691.7Q327.1 692.2 325.8 692.2ZM325.8 690.4Q326.6 690.4 327.3 690.1Q328 689.8 328.5 689.3Q329 688.7 329.3 688Q329.6 687.3 329.6 686.5Q329.6 685.7 329.3 685Q329 684.3 328.5 683.7Q328 683.2 327.3 682.9Q326.6 682.6 325.8 682.6Q324.9 682.6 324.2 682.9Q323.5 683.2 323 683.7Q322.5 684.3 322.2 685Q321.9 685.7 321.9 686.5Q321.9 687.3 322.2 688Q322.5 688.7 323 689.3Q323.5 689.8 324.2 690.1Q324.9 690.4 325.8 690.4ZM335.6 692V681H337.3L344.2 689.5H343.4V681H345.4V692H343.7L336.8 683.5H337.7V692ZM353.6 692.2Q352.3 692.2 351.1 691.8Q349.9 691.4 349.2 690.8L349.9 689.2Q350.6 689.8 351.6 690.1Q352.5 690.5 353.6 690.5Q354.4 690.5 355 690.3Q355.5 690.1 355.7 689.8Q356 689.4 356 689Q356 688.5 355.6 688.2Q355.3 687.9 354.7 687.7Q354.1 687.6 353.4 687.4Q352.7 687.2 352 687Q351.3 686.8 350.7 686.5Q350.2 686.1 349.8 685.6Q349.5 685 349.5 684.1Q349.5 683.2 349.9 682.5Q350.4 681.7 351.4 681.3Q352.4 680.8 353.9 680.8Q354.9 680.8 355.8 681.1Q356.8 681.3 357.5 681.8L356.9 683.4Q356.2 683 355.4 682.8Q354.6 682.5 353.9 682.5Q353 682.5 352.5 682.7Q352 682.9 351.7 683.3Q351.5 683.6 351.5 684Q351.5 684.5 351.8 684.8Q352.2 685.1 352.8 685.3Q353.3 685.5 354 685.7Q354.7 685.8 355.4 686Q356.1 686.2 356.7 686.6Q357.3 686.9 357.6 687.5Q358 688 358 688.9Q358 689.8 357.5 690.5Q357 691.3 356.1 691.7Q355.1 692.2 353.6 692.2Z","K":["m 130.62,151.03 c -37.195,0 -67.339,-30.16 -67.339,-67.362 0,-37.204 30.144,-67.335 67.339,-67.335 13.11,0 25.35,3.739 35.69,10.22 L 130.62,83.668 197.81,44.872 C 190.51,33.241 180.04,23.219 167.38,15.614 151.27,5.969 128.86,0 104.08,0 68.732,0 37.721,12.845 20.427,32.081 7.623,46.301 0,64.198 0,83.667 c 0,19.483 7.623,37.393 20.427,51.623 17.339,19.26 47.888,32.03 82.653,32.03 34.76,0 65.3,-12.78 82.65,-32.03 0.95,-1.06 1.87,-2.13 2.74,-3.24 l -2.62,-9.82 c -12.19,17.4 -32.38,28.8 -55.23,28.8","m 353.38,163.27 -28.2,-105.2 c -4.53,-17 -20.01,-29.495 -38.44,-29.495 -4.78,0 -9.36,0.854 -13.61,2.4 l -60.71,22.076 62.44,0 10.67,39.848 C 275.18,83.991 261.7,78.571 246.94,78.571 c -29.31,0 -53.04,19.641 -53.04,43.869 0,24.23 23.73,43.9 53.04,43.9 21.1,0 39.76,-10.33 51.27,-26.2 l 6.19,23.13 48.98,0 m -86.02,-16.34 c -13.52,0 -24.48,-10.95 -24.48,-24.49 0,-13.52 10.96,-24.48 24.48,-24.48 13.52,0 24.49,10.96 24.49,24.48 0,13.54 -10.97,24.49 -24.49,24.49 z","m 468.36,28.593 c -3.7,0 -7.2,0.818 -10.32,2.283 l -38.98,18.166 c -1.93,-11.604 -12.01,-20.449 -24.17,-20.449 -3.68,0 -7.19,0.818 -10.35,2.283 l -47.59,22.175 33.46,0 0,110.22 48.98,0 0,-97.958 c 0,-6.759 5.47,-12.261 12.25,-12.261 6.74,0 12.25,5.502 12.25,12.261 l 0,97.958 48.96,0 0,-110.22 c 0,-13.517 -10.97,-24.457 -24.49,-24.457","m 775.52,28.593 c -3.71,0 -7.23,0.818 -10.4,2.283 l -38.94,18.166 c -1.92,-11.604 -12,-20.449 -24.16,-20.449 -3.68,0 -7.19,0.818 -10.36,2.283 l -47.57,22.175 33.45,0 0,110.22 48.97,0 0,-97.958 c 0,-6.759 5.48,-12.261 12.26,-12.261 6.76,0 12.23,5.502 12.23,12.261 l 0,97.958 49,0 0,-110.22 C 800,39.534 789.02,28.594 775.52,28.594","m 652.01,97.959 c 0,38.311 -31.05,69.361 -69.35,69.361 -38.33,0 -69.4,-31.05 -69.4,-69.361 0,-38.301 31.07,-69.366 69.4,-69.366 38.3,0 69.35,31.066 69.35,69.366 M 585.53,49.645 c -2.18,-8.162 -10.57,-13.007 -18.73,-10.813 -8.15,2.185 -13.02,10.58 -10.83,18.741 l 23.79,88.697 c 2.2,8.17 10.57,13.01 18.73,10.85 8.16,-2.21 13.01,-10.6 10.82,-18.76 L 585.53,49.645 Z"]};
  var END = 4300, LIGHT = 2620, uid = 0;
  function play(host, o) {
    o = o || {};
    if (!host || !host.animate) return null;
    var id = 'gc' + (++uid), alive = true, timers = [], snd = null, idle = [];
    function el(css, html, p) { var d = document.createElement('div'); d.style.cssText = 'position:absolute;' + css; if (html) d.innerHTML = html; (p || st).appendChild(d); return d; }
    var root = document.createElement('div'); root.className = 'gmt-cine'; root.setAttribute('role', 'img'); root.setAttribute('aria-label', 'Canon — General Media Tech');
    root.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;overflow:hidden;background:#000;direction:ltr;pointer-events:none';
    host.insertBefore(root, host.firstChild);
    var st = null;
    var white = el('top:0;left:0;right:0;bottom:0;opacity:0;background:radial-gradient(90% 70% at 50% 46%,#fff 0%,#fff 45%,#f3f4f6 100%)', '', root);
    /* المشهد بإحداثيات ٥٤٠×٩٦٠ (متل الفيديو) ومكبَّر ليملا الشاشة مهما كان قياسها */
    st = el('width:540px;height:960px;left:50%;top:' + ((o.cy || .5) * 100) + '%;transform-origin:0 0', '', root);
    function fit() { var w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, k = Math.min(w / 540, h / 960 * (w > h ? 1.45 : 1.08)); st.style.transform = 'scale(' + k + ') translate(-50%,-50%)'; }
    fit(); window.addEventListener('resize', fit);
    var F = 'cubic-bezier(.2,.8,.2,1)';
    function an(n, kf, d, at, e) { var a = n.animate(kf, { duration: d, delay: at, easing: e || F, fill: 'both' }); return a; }

    /* ١) شرارة */
    var sp = el('left:120px;top:330px;width:300px;height:300px;background:radial-gradient(circle,#fff 0,rgba(255,255,255,.75) 1.2%,rgba(190,205,225,.28) 7%,transparent 34%)');
    var ln = el('left:70px;top:479px;width:400px;height:2px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent)');
    an(sp, [{ opacity: 0, transform: 'scale(.15)' }, { opacity: 1, transform: 'scale(1)', offset: .7 }, { opacity: 0, transform: 'scale(2.6)' }], 720, 0);
    an(ln, [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: .9, transform: 'scaleX(1)', offset: .6 }, { opacity: 0, transform: 'scaleX(1.6)' }], 760, 60);

    /* ٢) العدسة الكبيرة */
    var C = 'border-radius:50%;', lens = el('left:-40px;top:170px;width:620px;height:620px;opacity:0');
    function ring(inset, css) { return el('top:' + inset + 'px;left:' + inset + 'px;right:' + inset + 'px;bottom:' + inset + 'px;' + C + css, '', lens); }
    ring(0, 'background:radial-gradient(circle,#0c0d10 78%,#1d1f24 86%,#08090b 100%)');
    var knurl = ring(5, 'background:repeating-conic-gradient(#25272d 0 1.1deg,#0d0e11 1.1deg 2.6deg)');
    ring(27, 'background:radial-gradient(circle,#16181c 88%,#050607 100%)');
    var metal = ring(56, 'background:conic-gradient(from 20deg,#8b8d92,#f1f2f4,#7a7c81,#d9dadd,#5f6166,#c9cace,#f4f5f6,#84868b,#dcdde0,#6a6c71,#8b8d92)');
    ring(68, 'background:radial-gradient(circle,transparent 95%,rgba(0,0,0,.35) 97%,transparent 99%)');
    ring(88, 'background:repeating-radial-gradient(circle,#040506 0 8px,#121317 9px 10px);box-shadow:inset 0 0 34px #000');
    var iris = ring(122, 'background:radial-gradient(circle,#05070a 47%,#0b3557 48.5%,#1766a5 55%,#2b8fd6 74%,#1d6fae 88%,#0a2c48 100%);box-shadow:0 0 60px rgba(32,125,196,.35)');
    var fib = ring(124, 'opacity:.35;background:repeating-conic-gradient(rgba(255,255,255,.16) 0 .8deg,transparent .8deg 3.2deg)');
    ring(218, 'background:radial-gradient(circle,#090c12 0,#030405 62%,#0c0e12 100%);border:1px solid rgba(255,255,255,.12)');
    /* شفرات الفتحة */
    var bl = '<svg viewBox="-190 -190 380 380" width="100%" height="100%" style="overflow:hidden;border-radius:50%"><defs><linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2e35"/><stop offset="1" stop-color="#0d0e11"/></linearGradient></defs>';
    for (var i = 0; i < 8; i++) bl += '<g transform="rotate(' + (i * 45) + ')"><path data-bl d="M0 0L240 -30L240 150L60 145Z" fill="url(#' + id + 'b)" stroke="#3b3f48" stroke-width="1"/></g>';
    var ap = el('top:120px;left:120px;width:380px;height:380px;', bl + '</svg>', lens);
    var hl = el('left:176px;top:170px;width:74px;height:74px;' + C + 'background:radial-gradient(circle at 40% 40%,rgba(255,255,255,.85),rgba(255,255,255,.28) 70%,rgba(255,255,255,.12));', '', lens);
    var sh = el('top:60px;left:60px;right:60px;bottom:60px;' + C + 'background:conic-gradient(from -60deg,transparent 0 6%,rgba(255,255,255,.2) 12%,transparent 20% 52%,rgba(255,255,255,.1) 60%,transparent 68%)', '', lens);
    an(lens, [{ opacity: 0, transform: 'scale(1.75)', filter: 'blur(16px)' }, { opacity: 1, transform: 'scale(1.12)', filter: 'blur(5px)', offset: .5 }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }], 820, 420);
    an(knurl, [{ transform: 'rotate(-38deg)' }, { transform: 'rotate(26deg)' }], 2100, 420, 'cubic-bezier(.3,.1,.2,1)');
    an(metal, [{ transform: 'rotate(0)' }, { transform: 'rotate(70deg)' }], 2100, 420, 'ease-out');
    an(fib, [{ transform: 'rotate(0)' }, { transform: 'rotate(-24deg)' }], 2100, 420, 'ease-out');
    an(sh, [{ transform: 'rotate(-50deg)' }, { transform: 'rotate(40deg)' }], 2100, 420, 'ease-out');
    [].forEach.call(ap.querySelectorAll('[data-bl]'), function (b) { an(b, [{ transform: 'translate(0px,0px) rotate(0deg)' }, { transform: 'translate(205px,165px) rotate(34deg)' }], 760, 820, 'cubic-bezier(.6,0,.2,1)'); });
    an(ap, [{ opacity: 1, transform: 'rotate(-30deg)' }, { opacity: 1, transform: 'rotate(14deg)', offset: .85 }, { opacity: 0, transform: 'rotate(18deg)' }], 820, 800, 'ease-in-out');
    an(iris, [{ filter: 'brightness(.25)' }, { filter: 'brightness(1)' }], 520, 980);
    an(hl, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], 420, 1120);

    /* ٣) لمعة حمراء تمسح الشاشة وتكشف Canon */
    var fl = el('left:-420px;top:380px;width:1380px;height:190px;mix-blend-mode:screen;opacity:0;background:linear-gradient(180deg,transparent,rgba(213,0,28,.5) 34%,rgba(255,235,240,.95) 50%,rgba(213,0,28,.5) 66%,transparent)');
    an(fl, [{ opacity: 0, transform: 'translateX(-420px) rotate(56deg)' }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .7 }, { opacity: 0, transform: 'translateX(460px) rotate(56deg)' }], 720, 1500, 'ease-in-out');
    var cn = el('left:118px;top:281px;width:300px;height:63px', '<svg viewBox="0 0 1000 209" width="100%" height="100%"><g fill="#fb1c1c" transform="matrix(1.25 0 0 1.25 0 0)">' + L.K.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</g></svg>');
    an(cn, [{ clipPath: 'inset(-10% 100% -10% 0)', opacity: 1 }, { clipPath: 'inset(-10% -2% -10% 0)', opacity: 1 }], 620, 1640, 'cubic-bezier(.4,0,.3,1)');
    an(cn, [{ filter: 'drop-shadow(0 0 14px rgba(255,30,30,.85))' }, { filter: 'drop-shadow(0 0 0 rgba(255,30,30,0))' }], 1100, 1640);

    /* ٤) العدسة بتصغر وبتصير عدسة اللوجو */
    an(lens, [{ opacity: 1, transform: 'translate(0px,0px) scale(1)' }, { opacity: 1, transform: 'translate(-2px,-40px) scale(.25)', offset: .86 }, { opacity: 0, transform: 'translate(-2px,-40px) scale(.242)' }], 720, 2060, 'cubic-bezier(.6,0,.25,1)').id = 'z';
    var ic = el('left:193px;top:365px;width:150px;height:150px;opacity:0', '<svg viewBox="-75 -75 150 150" width="100%" height="100%"><circle r="75" fill="#050505"/><circle r="55" fill="#fff"/><circle r="46" fill="#050505"/><g data-ir><circle r="38" fill="#2070ad"/><circle r="19" fill="#050505"/><circle cx="-17" cy="-18" r="10" fill="#fff"/></g></svg>');
    an(ic, [{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'scale(1)' }], 200, 2580);
    var rd = el('left:326px;top:378px;width:35px;height:27px;border-radius:4px;background:#fb1c1c');
    an(rd, [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.25)', offset: .6 }, { opacity: 1, transform: 'none' }], 420, 2480);

    /* ٥) الخلفية بتضوّي والاسم بيطلع حرف حرف */
    an(white, [{ opacity: 0 }, { opacity: 1 }], 340, LIGHT, 'ease-out');
    function svg(h) { return el('left:0;top:0;width:540px;height:960px', '<svg viewBox="0 0 540 960" width="540" height="960" style="overflow:visible">' + h + '</svg>'); }
    var gb = el('left:40px;top:524px;width:460px;height:80px;overflow:hidden');
    L.G.forEach(function (d, k) {
      var x = el('left:-40px;top:-524px;width:540px;height:960px', '<svg viewBox="0 0 540 960" width="540" height="960"><path d="' + d + '" fill="#050505"/></svg>', gb);
      an(x, [{ transform: 'translateY(' + (k % 2 ? 84 : -84) + 'px)' }, { transform: 'none' }], 520, 2700 + k * 62, 'cubic-bezier(.2,1.1,.3,1)');
    });
    function type(n, d, at) { an(n, [{ clipPath: 'inset(0 540px 0 0)' }, { clipPath: 'inset(0 0px 0 0)' }], d, at, 'linear'); }
    type(svg('<path d="' + L.M + '" fill="#0b0f18"/>'), 620, 3080);
    ['left:112px', 'left:398px'].forEach(function (p, k) { an(el(p + ';top:622px;width:30px;height:2px;background:#0b0f18;transform-origin:' + (k ? '0' : '100%') + ' 50%'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 380, 3200); });
    type(svg('<path d="' + L.A + '" fill="#222"/>'), 620, 3340); type(svg('<path d="' + L.C + '" fill="#222"/>'), 560, 3580);

    /* ٦) بعد ما يخلص: نبض هادي للعدسة طول ما في تحميل */
    function later(f, t) { timers.push(setTimeout(function () { if (alive) f(); }, t)); }
    later(function () { try { if (o.onLight) o.onLight(); } catch (_) {} }, LIGHT + 60);
    later(function () {
      var ir = ic.querySelector('[data-ir]');
      idle.push(ir.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 2400, iterations: Infinity, easing: 'ease-in-out' }));
      idle.push(rd.animate([{ opacity: 1 }, { opacity: .25 }, { opacity: 1 }], { duration: 1200, iterations: Infinity, easing: 'ease-in-out' }));
      try { if (o.onEnd) o.onEnd(); } catch (_) {}
    }, END);
    var t0 = Date.now(), TAPS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    /* الصوت: بيشتغل لحاله إذا المتصفّح سمح — وإلّا الانترو صامت بلا أيّ زرّ */
    try { if (o.sound !== false && localStorage.getItem('gmt_sound') !== 'off') { snd = new Audio('sounds/gmt-intro.mp3'); snd.preload = 'auto'; snd.addEventListener('playing', function () { var g = (Date.now() - t0) / 1000; if (g > .25 && g < 5) snd.currentTime = g; }, { once: true }); var pr = snd.play(); if (pr && pr.catch) pr.catch(tapSound); } } catch (_) {}
    /* (seq 2279 «صوت الانترو اختفى») المتصفّح بيمنع الصوت قبل أوّل لمسة بعد فتح الصفحة/التحديث ⇐ كان الصوت بينلغى نهائياً.
       هلّق أوّل لمسة/كبسة والانترو شغّال بتكمّل الصوت من نفس اللحظة (بلا أيّ زرّ) */
    function tapSound() {
      if (!alive || !snd) return;
      TAPS.forEach(function (n) { window.addEventListener(n, onTap, true); });
    }
    function tapOff() { TAPS.forEach(function (n) { window.removeEventListener(n, onTap, true); }); }
    function onTap() {
      var g = (Date.now() - t0) / 1000; if (!alive || !snd || g > 5) { tapOff(); return; }
      try { snd.currentTime = g; } catch (_) {}
      try { var q = snd.play(); if (q && q.then) q.then(tapOff, function () {}); else tapOff(); } catch (_) {}
    }
    return { root: root, stop: function () { alive = false; tapOff(); timers.forEach(clearTimeout); idle.forEach(function (a) { try { a.cancel(); } catch (_) {} }); window.removeEventListener('resize', fit); try { if (snd) snd.pause(); } catch (_) {} } };
  }
  window.GMTCine = { play: play, END: END };
})();
