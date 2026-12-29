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
    [/علق|بطيء|انقطع/, 'التحديث أخذ وقتاً أطول من المعتاد', 'اضغط «إعادة المحاولة» — بياناتك محفوظة ولم يتغيّر شيء', 'الاتصال بطيء']
  ];
  function updLook(txt) {
    var m = null; for (var i = 0; i < UPD_STAGES.length; i++) if (UPD_STAGES[i][0].test(txt || '')) { m = UPD_STAGES[i]; break; }
    var T = document.getElementById('gmt-upd-title'), S = document.getElementById('gmt-upd-sub'), P = document.getElementById('gmt-upd-pill'), L = document.getElementById('gmt-upd-lbl');
    if (!m) { if (S) S.textContent = txt; return; }
    if (T && T.textContent !== m[1]) {
      T.classList.remove('gu-in'); if (S) S.classList.remove('gu-in'); T.classList.add('gu-out'); if (S) S.classList.add('gu-out');
      setTimeout(function () { T.textContent = m[1]; if (S) S.textContent = m[2]; T.classList.remove('gu-out'); void T.offsetWidth; T.classList.add('gu-in'); if (S) { S.classList.remove('gu-out'); S.classList.add('gu-in'); } }, 170);
    }
    if (S && !(T && T.classList.contains('gu-out'))) S.textContent = m[2]; if (P) { P.textContent = '● ' + m[3]; P.style.color = m[3] === 'الاتصال بطيء' ? '#b45309' : '#D5001C'; P.style.borderColor = m[3] === 'الاتصال بطيء' ? '#fcd34d' : '#fecaca'; }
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
  function probe() {
    if (navigator.onLine === false) return Promise.resolve(false);
    return new Promise(function (ok) { var t = setTimeout(function () { ok(false); }, 8000);
      try { fetch('sw.js?_p=' + Date.now(), { cache: 'no-store' }).then(function (r) { clearTimeout(t); ok(!!r.ok); }, function () { clearTimeout(t); ok(false); }); } catch (_) { clearTimeout(t); ok(true); } });
  }
  function updStuck(why) {
    updLog('stuck:' + why);
    var o = document.getElementById('gmt-upd-ov'); if (!o || o.getAttribute('data-stuck')) return;
    updVideoOff();
    o.setAttribute('data-stuck', why);
    var b = document.getElementById('gmt-upd-bar'); if (b) b.style.background = '#f59e0b';
    setUpdStage('التحديث علق عند ' + Math.floor(updPct) + '% — النت بطيء أو انقطع');
    /* (SH-F72 · seq 2912 «لا يوجد اتصال» وهو متّصل) ما منقول «لا يوجد اتصال» إلّا إذا جرّبنا الموقع فعلاً وما ردّ — وسطر «متصل» تحت بيمشي معه */
    probe().then(function (on) { var P = document.getElementById('gmt-upd-pill'), T = document.getElementById('gmt-upd-title'), S = document.getElementById('gmt-upd-sub'), L = document.getElementById('gmt-upd-lbl'), N = document.getElementById('gmt-upd-net');
      if (N) N.innerHTML = on ? '<span style="color:#16a34a">●</span> متصل' : '<span style="color:#f59e0b">●</span> غير متصل';
      if (on) return; setTimeout(function () { if (T) T.textContent = 'لا يوجد اتصال بالإنترنت'; if (S) S.textContent = 'تحقّق من الإنترنت ثمّ أعد المحاولة — بياناتك محفوظة ولم يتغيّر شيء'; }, 260); if (P) P.textContent = '● لا يوجد اتصال'; if (L) L.textContent = 'لا يوجد اتصال'; });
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
      if (!window.GMT_UPD_CINE) return;   /* (HOME-F17 · seq 2899 «الانترو فقط لمّا تنقفل شاشة الهاتف») التحديث بكرت اللوغو والشريط */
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
        '<div class="gu-top" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 20px;width:100%;max-width:460px">' +
          '<div style="position:relative;width:148px;height:148px;display:flex;align-items:center;justify-content:center"><i class="gu-ring"></i><i class="gu-ring" style="animation-delay:1.2s"></i><i class="gu-ring" style="animation-delay:2.4s"></i><i class="gu-dot" style="left:12%;animation-delay:.2s"></i><i class="gu-dot" style="left:55%;animation-delay:1.3s"></i><i class="gu-dot" style="left:84%;animation-delay:2.2s"></i>' +
          '<div id="gmt-upd-card" style="position:relative;width:148px;height:148px;border-radius:34px;background:#fff;box-shadow:0 18px 50px rgba(15,18,25,.12),0 2px 6px rgba(15,18,25,.06);display:flex;align-items:center;justify-content:center;overflow:hidden">' +
            '<img src="logo.png" alt="GMT" style="width:118px;height:auto" onerror="this.style.display=\'none\'"></div></div>' +
          '<div id="gmt-upd-title" class="gu-in" style="font-weight:900;font-size:19px;color:#0f1219;margin-top:8px;text-align:center">جاري البحث عن تحديثات…</div>' +
          '<div id="gmt-upd-sub" class="gu-in" style="font-weight:600;font-size:13px;color:#64748b;text-align:center;max-width:320px">لحظات ونعرف إن كان هناك جديد</div>' +
          '<span id="gmt-upd-pill" style="font-weight:800;font-size:12px;color:#D5001C;background:#fff;border:1px solid #fecaca;border-radius:99px;padding:4px 12px">● بحث عن تحديثات</span>' +
          '<div id="gmt-upd-vers" style="display:none;direction:rtl;font-size:12px;color:#475569;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 14px;box-shadow:0 4px 14px rgba(15,18,25,.05)"></div>' +
          '<div id="gmt-upd-stage" style="display:none">جاري التحقّق من النسخة…</div>' +
        '</div>' +
        '<div class="gu-foot" style="width:100%;max-width:460px;padding:0 22px 22px">' +
          '<div style="display:flex;align-items:baseline;justify-content:space-between;direction:rtl;margin-bottom:8px">' +
            '<span id="gmt-upd-lbl" style="font-weight:800;font-size:13px;color:#475569">بحث عن تحديثات</span>' +
            '<span id="gmt-upd-pct" style="font-weight:900;font-size:26px;color:#0f1219;font-variant-numeric:tabular-nums;direction:ltr">0%</span></div>' +
          '<div style="height:6px;background:#e5e7eb;border-radius:99px;overflow:hidden;direction:ltr">' +
            '<div id="gmt-upd-bar" class="gmtUpdBar" style="height:100%;width:0%;background:#D5001C;border-radius:99px;transition:width .7s cubic-bezier(.22,.8,.3,1)"></div></div>' +
          '<div style="display:flex;gap:5px;margin-top:8px;direction:ltr">' + segs + '</div>' +
          '<div id="gmt-upd-eta" style="text-align:center;margin-top:10px;font-weight:700;font-size:12px;color:#64748b;min-height:16px">جاري تقدير الوقت المتبقّي…</div>' +
          '<div style="text-align:center;margin-top:16px;font-weight:900;font-size:10.5px;letter-spacing:.14em;color:#94a3b8;direction:ltr">GMT SYSTEM · GENERAL MEDIA TECH</div>' +
          '<div style="text-align:center;margin-top:3px;font-size:11px;color:#94a3b8;direction:ltr"><span id="gmt-upd-net"><span style="color:' + (navigator.onLine === false ? '#f59e0b' : '#16a34a') + '">●</span> ' + (navigator.onLine === false ? 'غير متصل' : 'متصل') + '</span>' + (ver ? ' · Version ' + ver : '') + '</div>' +
        '</div>';
      (document.body || document.documentElement).appendChild(o);
      /* (A1849) شريط الأدوات العلوي كان يطلع فوق الشاشة (نفس z-index) ⇐ كلّ شي غير الشاشة بيختفي لحدّ ما ترجع الصفحة */
      try { var st = document.createElement('style'); st.id = 'gmt-upd-hide'; st.textContent = 'body > *:not(#gmt-upd-ov){visibility:hidden !important}' +
        '#gmt-upd-title,#gmt-upd-sub{border:0 !important;background:none !important;box-shadow:none !important;padding:0 !important}' +
        /* (SH-F72) الشاشة العريضة: على عرض الشاشة، مو عمود موبايل بالنصّ */
        '@media(min-width:900px){#gmt-upd-ov>.gu-top{max-width:min(1100px,92vw) !important;gap:18px !important}#gmt-upd-ov>.gu-foot{max-width:none !important;padding:0 6vw 34px !important}#gmt-upd-title{font-size:30px !important}#gmt-upd-sub{font-size:17px !important;max-width:760px !important}#gmt-upd-pill{font-size:14px !important}#gmt-upd-vers{font-size:14px !important}#gmt-upd-lbl{font-size:16px !important}#gmt-upd-pct{font-size:38px !important}#gmt-upd-eta{font-size:14px !important}}' +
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
            if (seenVid) sessionStorage.removeItem('gmt_upd_vid'); if (I.markSeen) I.markSeen();   /* (HOME-F17 · seq 2899) بلا إنترو بعد التحديث */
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
    return (window.__gmtRealFetch || fetch)('sw.js?vc=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; })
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

/* (HOME-F14) الانترو السينمائي GMTCine صار بملفّه gmt-cine.js: الرئيسية بتحمّله أوّل شي حتى يبلّش لحظة الفتح، وباقي الصفحات من هون */
if (!window.GMTCine && !document.querySelector('script[src^="gmt-cine.js"]')) (function () { var s = document.createElement('script'); s.src = 'gmt-cine.js?v=20261215b1594'; (document.head || document.documentElement).appendChild(s); })();

/* (PRT-F95 · المالك ٢٦ ك١ «كلّ الأدوات طباعة … لازم تشتغل بدون انترنت») محرّك الطابعة بيتحمّل كسول عند أوّل ضغطة ⇒ بعد كلّ تحديث وبلا نت ما كان يتحمّل.
   ⇒ بعد ما الصفحة تهدا منجيب ملفّاته لمخزن الجهاز، واحد ورا التاني، ومرّة وحدة لكلّ نسخة. */
(function () {
  var L = ['gmt-modal.js?v=20261215b1565', 'gmt-print.js?v=20261215b2114', 'gmt-print-ui.js?v=20261215b2114', 'gmt-phomemo.js?v=20261215b2114', 'gmt-print-queue.js?v=20261215b2114', 'gmt-print-tpl.js?v=20261215b2114', 'gmt-print-groups.js?v=20261215b2114', 'lib/JsBarcode.all.min.js?v=20261003'], K = 'gmt_print_warm', sig = L.join();
  if (!/\/(labels|inventory|pos|purchase|orders)(\.html)?$/.test(location.pathname) || /\/old\//.test(location.pathname)) return;
  async function warm() {
    try {
      if (!navigator.onLine || !navigator.serviceWorker || !navigator.serviceWorker.controller || localStorage.getItem(K) === sig) return;
      for (var i = 0; i < L.length; i++) { var r = await fetch(L[i], { priority: 'low' }); if (!r.ok) return; await r.arrayBuffer(); }
      localStorage.setItem(K, sig);
    } catch (_) {}
  }
  function later() { setTimeout(warm, 12000); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  window.addEventListener('online', later);
})();
