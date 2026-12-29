/* ═══════════════════════════════════════════════════════════════════════════
   gmt-store-onboard.js — «أهلاً فيك» أوّل ما يفتح الزبون المتجر (seq B1298 · TASK-B0613 · STO-F07/F08)
   المالك حرفياً: «اول ما يفتحه الشخص فورا يطلب منه تفعيل اشعارات ويطلب منه تثبيت التطبيق تبعه على الشاشه الرئيسيه
   وتكون خطوات سهله يعني بكبسه زر … لانه راح نعمل حمله ترويجيه كبيره للمتجر»
   ① 🔔 الإشعارات بكبسة: اشتراك حقيقي (عروض · جديد · تخفيضات · وصول بضاعة) عبر الدالّة marketing — مو إذن محلّي بس
      مرفوضة من قبل ⇐ خطوات الإعدادات لجهازه بالضبط · آيفون بلا تثبيت ⇐ «ثبّت أوّل وبعدين فعّل من جوّا التطبيق»
   ② 📲 التثبيت بكبسة: أندرويد/كروم ⇐ نافذة التثبيت الأصلية · آيفون ⇐ ٣ خطوات مصوّرة + سهم لزرّ المشاركة
      متصفّح إنستغرام/فيسبوك/تيك توك ⇐ «افتح بالمتصفّح» (ما بيقدر يثبّت من جوّاه)
   ③ 🎁 هديّة الترحيب (gmt_welcome_info) — بتنطبق تلقائياً على أوّل طلب (gmt_welcome_claim عند الإرسال)
   «لاحقاً» ⇐ ترجع بعد ٣ أيام (٣ مرّات بالكتير) · البطاقة الصغيرة بالقائمة بتفتحها بأيّ وقت.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTStoreOnboard) return;
  var doc = global.document, nav = global.navigator || {};
  var TOPICS = ['offers', 'new_products', 'discounts', 'restock'];
  var LS = 'gmt_store_ob_v1';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { return null; } }
  function st(patch) { var o = {}; try { o = JSON.parse(ls(LS) || '{}') || {}; } catch (_) {} if (patch) { for (var k in patch) o[k] = patch[k]; ls(LS, JSON.stringify(o)); } return o; }
  function db() { return global.GMT_DB && global.GMT_DB.MAIN; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { n = Number(n) || 0; return (Math.round(n * 100) / 100).toString(); }

  /* ── الجهاز ── */
  var UA = nav.userAgent || '';
  function isIOS() { return /iP(hone|ad|od)/.test(UA) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1); }
  function isAndroid() { return /Android/i.test(UA); }
  /* (STO-F30) المتصفّح جوّا تطبيق (واتساب · تيليغرام · جيميل · جوجل · أيّ WebView) ما بيثبّت ⇒ «افتح بكروم/سفاري». كروم وسامسونغ وإيدج وفايرفوكس وسفاري العاديين ما بينمسكوا */
  function inApp(ua) {
    ua = ua || UA;
    if (/Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|TikTok|musical_ly|Snapchat|Line\/|Twitter|WhatsApp|Telegram|GSA\/|GmailApp/i.test(ua)) return true;
    if (/Android/i.test(ua)) return /; wv\)/.test(ua) || (/Version\/\d+\.\d+/.test(ua) && /Chrome\//.test(ua) && !/SamsungBrowser|EdgA|OPR|MiuiBrowser/.test(ua));
    return /iP(hone|ad|od)/.test(ua) && /Mobile\//.test(ua) && !/Safari\//.test(ua) && !(nav.standalone);
  }
  function standalone() { return !!nav.standalone || !!(global.matchMedia && global.matchMedia('(display-mode: standalone)').matches); }
  function pushSupported() { return 'serviceWorker' in nav && 'PushManager' in global && 'Notification' in global; }

  /* نافذة التثبيت الأصلية (أندرويد/كروم) — تُلتقط باكراً (سطر بالـhead) أو هون */
  global.addEventListener('beforeinstallprompt', function (e) { try { e.preventDefault(); } catch (_) {} global.__gmtBIP = e; refresh(); });
  global.addEventListener('appinstalled', function () { ls('gmt_store_installed', '1'); global.__gmtBIP = null; refresh(); });

  /* ── الحالة ── */
  function notifState() {
    if (ls('gmt_store_push_on') === '1' && global.Notification && Notification.permission === 'granted') return 'on';
    if (isIOS() && !standalone()) return 'ios_install_first';
    if (!pushSupported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return 'off';
  }
  function installState() {
    if (standalone() || ls('gmt_store_installed') === '1') return 'done';
    if (inApp()) return 'inapp';
    if (global.__gmtBIP) return 'prompt';
    if (isIOS()) return 'ios';
    return 'manual';
  }
  /* (seq B1301) «الترحيب خلاص لاول مره … لازم يسجل … معلوماته ويفعل الاشعارات · بيتسجل عندنا كزبون … ومعه الكوبون لمدة اسبوع» */
  function regd() { try { return JSON.parse(ls('gmt_store_reg') || 'null'); } catch (_) { return null; } }
  function savedCoupon() { try { var c = JSON.parse(ls('gmt_store_wcoupon') || 'null'); if (c && c.code && (!c.expires_at || Date.parse(c.expires_at) > Date.now())) return c; } catch (_) {} return null; }
  function pending() {
    var n = notifState(), i = installState();
    return !regd() || !((n === 'on' || n === 'unsupported') && i === 'done');
  }

  /* ── الإشعارات: اشتراك حقيقي ── */
  function call(body) {
    var d = db(); if (!d) return Promise.resolve({ ok: false, msg: 'إعداد غير متاح' });
    return fetch(d.url + '/functions/v1/marketing', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, msg: 'ردّ غير مفهوم' }; }); })
      .catch(function () { return { ok: false, msg: 'تعذّر الاتصال — تأكّد من الإنترنت' }; });
  }
  function u8(s) { var pad = '='.repeat((4 - s.length % 4) % 4), raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) o[i] = raw.charCodeAt(i); return o; }
  function reg() {
    return nav.serviceWorker.getRegistration().then(function (r) { return r || nav.serviceWorker.register('store-sw.js'); })
      .then(function () { return nav.serviceWorker.ready; });
  }
  async function enableNotif() {
    var s = notifState();
    if (s === 'ios_install_first') return { ok: false, why: s };
    if (s === 'unsupported') return { ok: false, why: s };
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') return { ok: false, why: perm === 'denied' ? 'denied' : 'later' };
    try {
      var r = await reg();
      var k = await call({ action: 'key' }); if (!k.ok) return { ok: false, why: 'net', msg: k.msg };
      var sub = await r.pushManager.getSubscription(); if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k.key) });
      var res = await call({ action: 'sub_set', sub: sub.toJSON(), topics: TOPICS, source: 'store_onboard' });
      if (!res.ok) return { ok: false, why: 'net', msg: res.msg };
      ls('gmt_store_push_on', '1'); ls('gmt_store_push_ep', sub.toJSON().endpoint || '');
      try { global.gmtStoreTrack && global.gmtStoreTrack('push'); } catch (_) {}   /* (seq B1324 · STO-D08) قياس الحملة */
      try { var d = db(); (r.active || {}).postMessage && r.active.postMessage({ type: 'store-push-cfg', cfg: { fn: d.url + '/functions/v1/marketing', anon: d.key, vapid: k.key, topics: TOPICS } }); } catch (_) {}
      return { ok: true };
    } catch (e) { return { ok: false, why: 'net', msg: e && e.message }; }
  }
  function deniedHelp() {
    if (isIOS()) return ['افتح <b>الإعدادات</b> في جهاز iPhone', 'اختر <b>الإشعارات</b> ثم <b>GMT Shop</b>', 'فعّل <b>السماح بالإشعارات</b> ثم عُد إلى المتجر'];
    if (isAndroid()) return ['اضغط رمز القفل بجانب عنوان الموقع (أو ⋮ ثم <b>معلومات الموقع</b>)', 'اختر <b>الأذونات</b> ثم <b>الإشعارات</b>', 'اختر <b>السماح</b> ثم اضغط «إعادة المحاولة»'];
    return ['اضغط رمز القفل بجانب عنوان الموقع', 'الإشعارات ثم <b>السماح</b>', 'حدّث الصفحة واضغط «إعادة المحاولة»'];
  }

  /* ── التثبيت ── */
  async function install() {
    var s = installState();
    if (s === 'prompt' && global.__gmtBIP) {
      var e = global.__gmtBIP; global.__gmtBIP = null;
      try { e.prompt(); var c = await e.userChoice; if (c && c.outcome === 'accepted') { ls('gmt_store_installed', '1'); return { ok: true }; } } catch (_) {}
      return { ok: false, why: 'later' };
    }
    return { ok: false, why: s };
  }
  function openInBrowser(btn) {
    var u = location.href.replace(/[?&]onboard=1/, '');
    if (isAndroid()) { location.href = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u) + ';end'; }
    if (isIOS()) { location.href = 'x-safari-' + u; }
    /* متصفّح التطبيق (Instagram…) ممكن يتجاهل الفتح بصمت ⇒ ننسخ الرابط ونقول للزبون شو يعمل */
    setTimeout(function () {
      if (doc.hidden || !btn || !btn.isConnected) return;
      var say = function () { btn.textContent = 'تمّ نسخ الرابط — الصقه في المتصفّح'; };
      try { nav.clipboard.writeText(u).then(say, function () { btn.textContent = 'اضغط ⋯ في الأعلى ثم «فتح في المتصفّح»'; }); } catch (_) { btn.textContent = 'اضغط ⋯ في الأعلى ثم «فتح في المتصفّح»'; }
    }, 1500);
  }
  function copyLink(btn) {
    var u = location.origin + location.pathname;
    var done = function () { if (btn) { btn.textContent = 'تمّ نسخ الرابط — الصقه في Safari'; } };
    try { nav.clipboard.writeText(u).then(done, done); } catch (_) { done(); }
  }

  /* ── هديّة الترحيب ── */
  var _welcome = null;
  function welcome() {
    if (_welcome) return _welcome;
    var d = db(); if (!d) return (_welcome = Promise.resolve({ on: false }));
    _welcome = fetch(d.url + '/rest/v1/rpc/gmt_welcome_info', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : { on: false }; }).catch(function () { return { on: false }; })
      .then(function (w) { return (w && w.on) ? w : { on: false }; });
    return _welcome;
  }
  /* (seq 2100) مبلغ بعملة العرض المختارة بالمتجر ($ أو S.P) */
  function mny(v) { if (typeof global.gmtMoney === 'function') { try { var m = global.gmtMoney(Number(v) || 0); if (m) return m; } catch (_) {} } return num(v) + '$'; }
  function offerText(w) {
    if (!w || !w.on) return '';
    var v = w.discount_type === 'fixed' ? mny(w.discount_value) : num(w.discount_value) + '%';
    var t = 'خصم ' + v + ' على الإكسسوارات في أوّل طلب';
    if (w.scope === 'cap') t = 'خصم ' + v + ' على أوّل طلب، وحتى ' + mny(w.main_cap || 25) + ' على الكاميرات والعدسات';
    if (Number(w.max_discount) > 0 && w.discount_type !== 'fixed') t += ' (بحدّ أقصى ' + mny(w.max_discount) + ')';
    if (Number(w.min_purchase) > 0) t += ' — للطلبات من ' + mny(w.min_purchase);
    return t;
  }
  function claim(phone, ref, subtotal) {
    var d = db(); if (!d) return Promise.resolve({ ok: false, why: 'net' });
    return fetch(d.url + '/rest/v1/rpc/gmt_welcome_claim', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key },
      body: JSON.stringify({ p_phone: String(phone || ''), p_ref: String(ref || ''), p_subtotal: Number(subtotal) || 0 }) })
      .then(function (r) { return r.ok ? r.json() : { ok: false, why: 'net' }; }).catch(function () { return { ok: false, why: 'net' }; });
  }

  /* ── التسجيل: زبون جديد ⇐ كوبون شخصي لمدّة أسبوع (gmt_store_register) ── */
  function digits(s) { return String(s || '').replace(/[^0-9٠-٩]/g, '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }); }
  /* (seq B1317 «تسجيل الدخول خليه نظامي اكثر») إنشاء حساب (اسم + رقم + مدينة) أو «لديّ حساب» (الرقم بس) — الخادم بيسجّله بسجلّ الزبائن */
  /* (STO-F31e) «تحقّق من رقمك عبر تيليغرام» قبل التسجيل — اختياري ومطفي: GMT_STORE_VERIFY_ON بـstore.html. الملفّ ما بيتحمّل إلا لمّا يشتغل، وفشله ما بيوقف التسجيل */
  function verifyPhone(d) {
    return new Promise(function (res) {
      function go() { if (global.GMTStoreVerify) global.GMTStoreVerify.run(d).then(res); else res({ ok: true }); }
      if (global.GMTStoreVerify) return go();
      var sc = doc.createElement('script'); sc.src = 'gmt-store-verify.js?v=20261215b2094'; sc.onload = go; sc.onerror = function () { sc.remove(); go(); }; doc.head.appendChild(sc);
    });
  }
  /* (seq 3149 «gmt_store_register تكرّرت خلال ثانيتين») نفس الرقم وطلبه لسّا بالطريق ⇒ نفس الجواب، بلا تسجيل تاني */
  var REG = {};
  function register(name, phone, city, login) {
    var k = digits(phone) + '|' + !!login; if (REG[k]) return REG[k];
    var p = REG[k] = register_(name, phone, city, login), off = function () { delete REG[k]; }; p.then(off, off); return p;
  }
  async function register_(name, phone, city, login) {
    name = String(name || '').trim(); var d = digits(phone);
    if (!login && name.length < 2) return { ok: false, why: 'name' };
    if (d.length < 9) return { ok: false, why: 'phone' };
    var ns = notifState(), n = { ok: ns === 'on' || ns === 'unsupported' };
    if (ns === 'ios_install_first') return { ok: false, why: 'ios_install_first' };
    if (!n.ok) { n = await enableNotif(); if (!n.ok) return { ok: false, why: n.why === 'net' ? 'net' : 'notif', msg: n.msg }; }
    var D = db(); if (!D) return { ok: false, why: 'net' };
    if (global.GMT_STORE_VERIFY_ON === true) { var v = await verifyPhone(d); if (!v.ok) return { ok: false, why: v.why }; }
    var r = await fetch(D.url + '/rest/v1/rpc/gmt_store_register', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: D.key, Authorization: 'Bearer ' + D.key },
      body: JSON.stringify({ p_name: login ? '' : name, p_phone: d, p_endpoint: ls('gmt_store_push_ep') || '', p_city: String(city || ''), p_login: !!login }) }).then(function (x) { return x.ok ? x.json() : null; }).catch(function () { return null; });
    if (!r || !r.ok) return { ok: false, why: (r && r.why) || 'net' };
    ls('gmt_store_reg', JSON.stringify({ name: r.name || name, at: Date.now(), isNew: !!r.new }));
    try { if (!login && global.gmtStoreTrack) global.gmtStoreTrack('signup'); } catch (_) {}
    if (r.coupon && r.coupon.code) ls('gmt_store_wcoupon', JSON.stringify(r.coupon));
    try { global.dispatchEvent(new CustomEvent('gmt-store-coupon', { detail: r.coupon || null })); } catch (_) {}
    return { ok: true, isNew: !!r.new, coupon: r.coupon || null, why: r.why || '' };
  }
  function fmtDate(iso) { try { return new Date(iso).toLocaleDateString('ar-SY-u-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (_) { return ''; } }

  /* ── الواجهة — (seq B1300) «اعملها رسميه اكثر وتتلعب مع هويتنا بصريه … مو كرتونيه»:
        شعار الشركة · خطّ المتجر · أبيض/أسود مع أحمر الهويّة · أيقونات خطّية (Phosphor) بدل الإيموجي · بلا تدرّجات ولا رسوم ── */
  var CSS = '#gmt-ob{position:fixed;inset:0;z-index:2147482000;background:rgba(17,17,17,.5);display:flex;align-items:flex-end;justify-content:center;font-family:Tajawal,Cairo,system-ui,sans-serif;direction:rtl;color:#111}' +
    '#gmt-ob .ob-s{background:#fff;width:100%;max-width:460px;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto;animation:obUp .25s ease-out;box-shadow:0 -8px 30px rgba(0,0,0,.12)}' +
    '@media(min-width:700px){#gmt-ob{align-items:center}#gmt-ob .ob-s{border-radius:18px}}' +
    '@keyframes obUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}' +
    '#gmt-ob .ob-brand{display:flex;align-items:center;gap:10px;padding-bottom:14px;margin-bottom:14px;border-bottom:1px solid #eef0f2}' +
    '#gmt-ob .ob-brand img{width:40px;height:40px;border-radius:10px;object-fit:contain;border:1px solid #eef0f2;background:#fff}' +
    '#gmt-ob .ob-brand b{display:block;font-size:14px;letter-spacing:.3px;font-family:Inter,Tajawal,sans-serif;direction:ltr;text-align:right}#gmt-ob .ob-brand small{color:#6b7280;font-size:11.5px}' +
    '#gmt-ob h3{margin:0;font-size:18px;font-weight:800}#gmt-ob .ob-sub{color:#6b7280;font-size:13px;line-height:1.7;margin:4px 0 14px}' +
    '#gmt-ob .ob-gift{display:flex;gap:10px;align-items:flex-start;border:1px solid #e5e7eb;border-inline-start:3px solid #D5001C;border-radius:10px;padding:10px 12px;margin-bottom:12px}' +
    '#gmt-ob .ob-gift i{color:#D5001C;font-size:20px;margin-top:2px}#gmt-ob .ob-gift b{display:block;font-size:13.5px}#gmt-ob .ob-gift small{color:#374151;font-size:12.5px;line-height:1.6}' +
    '#gmt-ob .ob-step{display:flex;gap:12px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin-bottom:10px}' +
    '#gmt-ob .ob-step.ok{background:#fafafa}' +
    '#gmt-ob .ob-n{width:26px;height:26px;border-radius:50%;border:1.5px solid #111;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:800;flex:none}' +
    '#gmt-ob .ob-step.ok .ob-n{border-color:#15803d;color:#fff;background:#15803d}' +
    '#gmt-ob .ob-ic{font-size:22px;color:#111;flex:none}' +
    '#gmt-ob .ob-t{flex:1;min-width:0}#gmt-ob .ob-t b{font-size:14px;display:block}#gmt-ob .ob-t small{color:#6b7280;font-size:12px;line-height:1.55;display:block;margin-top:1px}' +
    '#gmt-ob .ob-btn{border:0;border-radius:10px;padding:9px 16px;font:700 13px Tajawal,Cairo,sans-serif;cursor:pointer;background:#D5001C;color:#fff;white-space:nowrap}' +
    '#gmt-ob .ob-btn.g{background:#fff;color:#111;border:1px solid #d1d5db}#gmt-ob .ob-done{color:#15803d;font-size:20px}' +
    '#gmt-ob .ob-help{border:1px solid #e5e7eb;background:#f9fafb;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#374151;margin:-4px 0 10px;line-height:1.7}' +
    '#gmt-ob .ob-help ol{margin:4px 18px 0 0;padding:0}#gmt-ob .ob-help li{margin:2px 0}' +
    '#gmt-ob .ob-foot{display:flex;gap:8px;margin-top:4px}#gmt-ob .ob-foot button{flex:1;padding:11px}' +
    '#gmt-ob-arrow{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482001;pointer-events:none;background:#111;color:#fff;border-radius:999px;padding:7px 14px;font:700 12px Tajawal,Cairo,sans-serif;display:flex;align-items:center;gap:6px;direction:rtl;animation:obP 1.6s ease-in-out infinite;box-shadow:0 4px 14px rgba(0,0,0,.25)}' +
    '#gmt-ob .ob-f{display:grid;gap:8px;margin:8px 0 2px}#gmt-ob .ob-f input{width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:10px;padding:10px 12px;font:600 14px Tajawal,Cairo,sans-serif;color:#111;background:#fff}' +
    '#gmt-ob .ob-tabs{display:flex;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin:2px 0 8px}#gmt-ob .ob-tabs button{flex:1;border:0;background:#fff;padding:8px;font:700 13px Tajawal,Cairo,sans-serif;color:#6b7280;cursor:pointer}#gmt-ob .ob-tabs button.on{background:#111;color:#fff}' +
    '#gmt-ob .ob-l{display:grid;gap:4px;font-size:12px;font-weight:700;color:#374151}#gmt-ob .ob-f select{width:100%;border:1px solid #d1d5db;border-radius:10px;padding:10px 12px;font:600 14px Tajawal,Cairo,sans-serif;background:#fff}' +
    '#gmt-ob .ob-ph{display:flex;border:1px solid #d1d5db;border-radius:10px;overflow:hidden}#gmt-ob .ob-ph>span{padding:10px;background:#f3f4f6;font:700 14px Inter,sans-serif;color:#374151}#gmt-ob .ob-ph input{border:0!important;border-radius:0!important}' +
    '#gmt-ob .ob-chk{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#374151;line-height:1.6}#gmt-ob .ob-chk input{width:auto;margin-top:3px}' +
    '#gmt-ob .ob-f input:focus{outline:none;border-color:#111}#gmt-ob .ob-err{color:#b91c1c;font-size:12px;min-height:16px}' +
    '#gmt-ob .ob-cp{border:1.5px dashed #D5001C;border-radius:12px;padding:12px;text-align:center;margin:6px 0 12px}#gmt-ob .ob-cp code{display:block;font:800 22px/1.3 Inter,monospace;letter-spacing:2px;color:#111;direction:ltr}' +
    '#gmt-ob .ob-cp small{color:#374151;font-size:12px;line-height:1.6}' +
    '@keyframes obP{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,4px)}}';
  function css() { if (doc.getElementById('gmt-ob-css')) return; var s = doc.createElement('style'); s.id = 'gmt-ob-css'; s.textContent = CSS; doc.head.appendChild(s); }

  var SHARE_SVG = '<svg width="14" height="17" viewBox="0 0 16 20" style="display:inline-block;vertical-align:-3px"><path d="M8 1v12M4 5l4-4 4 4M2 9v9h12V9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DOWN_SVG = '<svg width="12" height="12" viewBox="0 0 12 12" style="display:inline-block"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function stepHTML(n, done, attr, icon, title, desc, btn) {
    return '<div class="ob-step' + (done ? ' ok' : '') + '" ' + attr + '><span class="ob-n">' + (done ? '<i class="ph-bold ph-check"></i>' : n) + '</span><i class="ph ' + icon + ' ob-ic"></i>' +
      '<div class="ob-t"><b>' + title + '</b><small>' + desc + '</small></div>' + (btn || '') + '</div>';
  }
  function notifRow(n) {
    var s = notifState(), d, b = '';
    if (s === 'on') d = 'مفعّلة — ستصلك المستجدّات فور صدورها';
    else if (s === 'ios_install_first') d = 'على iPhone: ثبّت التطبيق أولاً، ثم افتحه من الشاشة الرئيسية لتفعيل الإشعارات';
    else if (s === 'unsupported') d = 'متصفّحك لا يدعم الإشعارات — استخدم Chrome أو Safari';
    else if (s === 'denied') d = 'الإشعارات موقوفة من إعدادات الجهاز — اتّبع الخطوات أدناه';
    else d = 'العروض الحصرية · المنتجات الجديدة · تغيّر الأسعار · وصول البضائع';
    if (s === 'off' || s === 'denied') b = '<button type="button" class="ob-btn" data-ob-act="notif">' + (s === 'denied' ? 'إعادة المحاولة' : 'تفعيل') + '</button>';
    var t = stepHTML(n, s === 'on', 'data-ob-notif', 'ph-bell-simple', 'تفعيل الإشعارات', d, b);
    if (s === 'denied') t += '<div class="ob-help"><b>طريقة التفعيل:</b><ol>' + deniedHelp().map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>';
    return t;
  }
  function regRow(n, w) {
    var R = regd(), cp = savedCoupon(), ns = notifState();
    if (R) {
      var t = stepHTML(n, true, 'data-ob-reg', 'ph-user-circle', 'التسجيل', 'مسجَّل باسم ' + esc(R.name) + (ns === 'on' ? ' · الإشعارات مفعّلة' : ''), '');
      if (cp) t += '<div class="ob-cp" data-ob-coupon><small>كوبون الترحيب الخاصّ بك</small><code>' + esc(cp.code) + '</code><small>' + esc(offerText(Object.assign({ on: true }, cp))) + '<br>صالح حتى ' + fmtDate(cp.expires_at) + ' — يُطبَّق تلقائياً في سلّتك</small></div>';
      if (ns === 'denied' || ns === 'off') t += notifRow(n);
      return t;
    }
    var blocked = ns === 'ios_install_first';
    var desc = (w && w.on ? 'سجّل وفعّل الإشعارات لتحصل على كوبون الترحيب، صالح لمدّة أسبوع' : 'سجّل وفعّل الإشعارات لتصلك العروض الحصرية') +
      (blocked ? ' — على iPhone: ثبّت التطبيق أولاً ثم سجّل من داخله' : '');
    var login = st().mode === 'login', dis = blocked ? ' disabled' : '';
    var t2 = stepHTML(n, false, 'data-ob-reg', 'ph-user-circle', login ? 'تسجيل الدخول' : 'إنشاء حساب', login ? 'أدخل رقم الموبايل المسجَّل لدينا' : desc, '');
    var CITIES = ['حلب', 'دمشق', 'ريف دمشق', 'حمص', 'حماة', 'اللاذقية', 'طرطوس', 'إدلب', 'درعا', 'السويداء', 'القنيطرة', 'دير الزور', 'الرقة', 'الحسكة', 'خارج سوريا'];
    t2 += '<div class="ob-tabs" data-ob-tabs><button type="button" data-ob-act="mode-new" class="' + (login ? '' : 'on') + '">إنشاء حساب</button><button type="button" data-ob-act="mode-login" class="' + (login ? 'on' : '') + '">لديّ حساب</button></div>' +
      '<div class="ob-f" data-ob-form>' +
      (login ? '' : '<label class="ob-l">الاسم الكامل<input type="text" data-ob-name autocomplete="name" placeholder="الاسم والكنية"' + dis + '></label>') +
      '<label class="ob-l">رقم الموبايل<span class="ob-ph"><span dir="ltr">+963</span><input type="tel" data-ob-phone inputmode="tel" autocomplete="tel" dir="ltr" placeholder="9xx xxx xxx"' + dis + '></span></label>' +
      (login ? '' : '<label class="ob-l">المدينة<select data-ob-city' + dis + '><option value="">— اختر —</option>' + CITIES.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
        '<label class="ob-chk"><input type="checkbox" data-ob-consent checked' + dis + '> أوافق على استلام العروض والإشعارات من General Media Tech</label>') +
      '<div class="ob-err" data-ob-err></div><button type="button" class="ob-btn" data-ob-act="register"' + (blocked ? ' disabled style="opacity:.5"' : '') + '>' + (login ? 'تسجيل الدخول' : (w && w.on ? 'إنشاء الحساب واستلام الكوبون' : 'إنشاء الحساب')) + '</button></div>';
    if (ns === 'denied') t2 += '<div class="ob-help"><b>الإشعارات موقوفة — طريقة التفعيل:</b><ol>' + deniedHelp().map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>';
    return t2;
  }
  function installRow(n) {
    var s = installState(), d, b;
    if (s === 'done') d = 'مثبّت — افتح المتجر من أيقونته على شاشتك';
    else if (s === 'inapp') d = 'أنت داخل تطبيق آخر (Instagram / Facebook) — افتح المتجر في المتصفّح لتتمكّن من التثبيت';
    else d = 'أضِف المتجر إلى شاشتك الرئيسية للوصول السريع — دون متجر تطبيقات';
    b = s === 'done' ? '' : s === 'inapp' ? '<button type="button" class="ob-btn" data-ob-act="browser">فتح في المتصفّح</button>' : '<button type="button" class="ob-btn" data-ob-act="install">تثبيت</button>';
    var t = stepHTML(n, s === 'done', 'data-ob-install', 'ph-device-mobile', 'تثبيت التطبيق', d, b);
    if (s === 'inapp' && isIOS()) t += '<div class="ob-help">إن لم يُفتح: اضغط <b>⋯</b> في الأعلى ثم <b>Open in Safari</b> — أو <button type="button" class="ob-btn g" data-ob-act="copy" style="padding:3px 10px;font-size:12px">نسخ الرابط</button></div>';
    if (s === 'ios' && st().iosHelp) t += '<div class="ob-help" data-ob-ioshelp><b>التثبيت من Safari:</b><ol><li>اضغط زرّ المشاركة ' + SHARE_SVG + ' في الشريط السفلي (أعلى الشاشة في iPad)</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li><li>اضغط <b>«إضافة»</b>، ثم افتح المتجر من الأيقونة وفعّل الإشعارات</li></ol></div>';
    if (s === 'manual' && st().manHelp) t += '<div class="ob-help"><b>من قائمة المتصفّح:</b><ol><li>اضغط <b>⋮</b> في الأعلى</li><li>اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b></li></ol></div>';
    return t;
  }
  function render(box, w) {
    var gift = (w && w.on) ? '<div class="ob-gift" data-ob-gift><i class="ph ph-gift"></i><div><b>' + esc(w.title || 'عرض الترحيب') + '</b><small>' + esc(w.text || offerText(w)) + ' — يُطبَّق تلقائياً عند الطلب</small></div></div>' : '';
    var all = !pending(), iosFirst = isIOS() && !standalone();
    if (regd()) gift = '';
    var keep = {}; try { var q = box.querySelector('[data-ob-name]'), p = box.querySelector('[data-ob-phone]'), c = box.querySelector('[data-ob-city]'); if (q) keep.n = q.value; if (p) keep.p = p.value; if (c) keep.c = c.value; } catch (_) {}
    box.innerHTML = '<div class="ob-s" role="dialog" aria-modal="true" aria-label="مرحباً بك">' +
      '<div class="ob-brand"><img src="logo.jpg" alt="" onerror="this.src=\'gmt-icon-192.png\'"><div><b>General Media Tech</b><small>الموزّع الرسمي لـ Canon</small></div></div>' +
      '<h3>' + (all ? 'تمّ الإعداد بنجاح' : (regd() ? 'مرحباً ' + esc(regd().name) : (w && w.on ? 'سجّل واحصل على كوبون خصم' : 'مرحباً بك'))) + '</h3>' +
      '<div class="ob-sub">' + (all ? 'ستصلك العروض والمستجدّات مباشرةً على جهازك.' : 'سجّل مرّة واحدة لتصلك العروض الحصرية والمنتجات الجديدة أولاً بأول.') + '</div>' + gift +
      (iosFirst ? installRow(1) + regRow(2, w) : regRow(1, w) + installRow(2)) +
      '<div class="ob-foot">' + (all || regd() ? '<button type="button" class="ob-btn" data-ob-act="close">متابعة التسوّق</button>' : '<button type="button" class="ob-btn g" data-ob-act="later">لاحقاً</button>') + '</div></div>';
    if (keep.n) { var q2 = box.querySelector('[data-ob-name]'); if (q2) q2.value = keep.n; }
    if (keep.p) { var p2 = box.querySelector('[data-ob-phone]'); if (p2) p2.value = keep.p; }
    if (keep.c) { var c2 = box.querySelector('[data-ob-city]'); if (c2) c2.value = keep.c; }
  }
  var _box = null;
  function refresh() { if (_box && _box.isConnected) welcome().then(function (w) { if (_box) render(_box, w); });   /* ممكن الزبون يسكّرها قبل ما يوصل الردّ */ try { if (global._notifPlace) global._notifPlace(doc.getElementById('notif-slot')); } catch (_) {} }
  function close(later) {
    var a = doc.getElementById('gmt-ob-arrow'); if (a) a.remove();
    if (_box) { _box.remove(); _box = null; }
    if (later) { var o = st(); st({ later: (o.later || 0) + 1, nextAt: Date.now() + 3 * 864e5 }); }
    doc.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(true); }
  function toast(m, t) { try { global.showToast && global.showToast(m, t); } catch (_) {} }
  function open() {
    css();
    if (_box && _box.isConnected) return _box;
    _box = doc.createElement('div'); _box.id = 'gmt-ob'; _box.setAttribute('data-gmt-modal', 'store-onboard');
    _box.addEventListener('click', async function (e) {
      if (e.target === _box) return close(true);
      var b = e.target.closest && e.target.closest('[data-ob-act]'); if (!b) return;
      var act = b.getAttribute('data-ob-act');
      if (act === 'later') return close(true);
      if (act === 'close') return close(false);
      if (act === 'copy') return copyLink(b);
      if (act === 'browser') return openInBrowser(b);
      if (act === 'mode-new' || act === 'mode-login') { st({ mode: act === 'mode-login' ? 'login' : 'new' }); return refresh(); }
      if (act === 'register') {
        var err = _box.querySelector('[data-ob-err]'), nm = (_box.querySelector('[data-ob-name]') || {}).value, ph = (_box.querySelector('[data-ob-phone]') || {}).value,
          city = (_box.querySelector('[data-ob-city]') || {}).value || '', cons = _box.querySelector('[data-ob-consent]'), isLogin = st().mode === 'login';
        if (cons && !cons.checked) { if (err) err.textContent = 'يلزم الموافقة على استلام العروض والإشعارات لإنشاء الحساب'; return; }
        b.disabled = true; var lbl = b.textContent; b.textContent = '…';
        var rr = await register(nm, ph, city, isLogin);
        var MSG = { cancel: 'لم يكتمل التسجيل. يمكنك تعديل الرقم والمتابعة', name: 'اكتب اسمك الكامل', phone: 'اكتب رقم موبايل صحيح', notif: 'يلزم السماح بالإشعارات لإتمام التسجيل', net: 'تعذّر الاتصال — حاول مجدداً', ios_install_first: 'على iPhone: ثبّت التطبيق أولاً ثم سجّل من داخله', not_found: 'هذا الرقم غير مسجَّل لدينا — أنشئ حساباً جديداً' };
        if (!rr.ok) { b.disabled = false; b.textContent = lbl; if (err) err.textContent = MSG[rr.why] || MSG.net; return; }
        /* (المالك seq 2233 «عند إنشاء الحساب») الإنترو السينمائي ترحيباً بالحساب الجديد — مرّة وحدة، «تخطّي» دائم، وفشله ما بيعطّل التسجيل */
        if (!isLogin) { try { await Promise.race([new Promise(function (res) { var go = function () { try { GMTIntro.playVideo().then(res, res); } catch (_) { res(); } }; if (global.GMTIntro && GMTIntro.playVideo) go(); else { var sc = doc.createElement('script'); sc.src = 'gmt-intro.js?v=20261215b1731'; sc.onload = go; sc.onerror = res; doc.head.appendChild(sc); } }), new Promise(function (res) { setTimeout(res, 12000); })]); } catch (_) {} }
        if (rr.coupon) toast('تمّ تسجيلك — كوبون الترحيب ' + rr.coupon.code + ' جاهز في سلّتك', 'success');
        else if (isLogin) toast('أهلاً بعودتك، ' + (regd() || {}).name, 'success');
        else if (rr.why === 'old_customer' || rr.why === 'had_welcome') toast('أهلاً بعودتك — عرض الترحيب مخصّص للزبائن الجدد، وستصلك عروضنا القادمة', 'success');
        else toast('تمّ تسجيلك بنجاح', 'success');
        return refresh();
      }
      if (act === 'notif') {
        b.disabled = true; b.textContent = '…';
        var r = await enableNotif();
        if (!r.ok && r.why === 'net') toast('تعذّر التفعيل — ' + (r.msg || 'حاول مجدداً بعد قليل'), 'error');
        if (r.ok) toast('تمّ تفعيل الإشعارات', 'success');
        return refresh();
      }
      if (act === 'install') {
        var s = installState();
        if (s === 'prompt') { await install(); return refresh(); }
        if (s === 'ios') {
          st({ iosHelp: 1 }); refresh();
          if (!doc.getElementById('gmt-ob-arrow')) { var a = doc.createElement('div'); a.id = 'gmt-ob-arrow'; a.innerHTML = SHARE_SVG + '<span>زرّ المشاركة في الأسفل</span>' + DOWN_SVG; doc.body.appendChild(a); setTimeout(function () { a.remove(); }, 9000); }
          return;
        }
        st({ manHelp: 1 }); return refresh();
      }
    });
    doc.addEventListener('keydown', onKey);
    doc.body.appendChild(_box);
    st({ seen: (st().seen || 0) + 1, lastAt: Date.now(), appAsked: standalone() ? 1 : (st().appAsked || 0) });
    refresh();
    return _box;
  }
  function shouldAuto() {
    if (/[?&]onboard=1/.test(location.search)) return true;
    if (nav.webdriver && !ls('gmt_ob_force')) return false;            // الاختبارات الآلية: ما بتطلع لحالها
    if (regd()) return false;                  // (seq B1301) «لاول مره»: بعد التسجيل ما بتطلع لحالها أبداً
    var o = st();
    /* أوّل فتحة من التطبيق المثبَّت (خصوصاً الآيفون) ⇐ هلّق صار يقدر يفعّل الإشعارات ⇐ تطلع مرّة حتى لو قال «لاحقاً» قبل */
    if (standalone() && !o.appAsked) return true;
    if ((o.later || 0) >= 3) return false;
    if (o.nextAt && Date.now() < o.nextAt) return false;
    return true;
  }
  function auto() {
    if (!shouldAuto()) return;
    var t0 = Date.now();
    (function wait() {
      if (doc.getElementById('intro-screen') && Date.now() - t0 < 8000) return setTimeout(wait, 300);
      /* (seq B1318 «اول ما يدخل فورا تنبثق») مباشرةً بعد الانترو */
      setTimeout(function () { if (!doc.querySelector('[data-gmt-modal]:not(#gmt-ob)') || Date.now() - t0 > 20000) open(); else setTimeout(wait, 800); }, 250);
    })();
  }
  /* البطاقة الصغيرة بالقائمة (مكان «هل تريد إشعارات العروض؟» القديمة — كانت إذناً محلّياً بلا اشتراك) */
  function miniHTML() {
    if (!regd()) return '<div style="display:flex;gap:12px;align-items:center;font-family:Tajawal,Cairo,sans-serif"><i class="ph ph-gift" style="font-size:22px;color:#D5001C;flex-shrink:0"></i>' +
      '<div style="flex:1"><div style="font-size:14px;font-weight:800;color:#111">سجّل واحصل على كوبون الترحيب</div><div style="font-size:12px;color:#6b7280;line-height:1.5">للزبائن الجدد — صالح لمدّة أسبوع، مع إشعارات العروض</div></div>' +
      '<button type="button" onclick="GMTStoreOnboard.open()" style="background:#D5001C;color:#fff;border:0;border-radius:10px;padding:9px 14px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit">تسجيل</button></div>';
    return '<div style="display:flex;gap:12px;align-items:center;font-family:Tajawal,Cairo,sans-serif"><i class="ph ph-bell-simple" style="font-size:22px;color:#111;flex-shrink:0"></i>' +
      '<div style="flex:1"><div style="font-size:14px;font-weight:800;color:#111">ابقَ على اطلاع بالعروض الحصرية</div><div style="font-size:12px;color:#6b7280;line-height:1.5">إشعارات فورية وتطبيق على شاشتك الرئيسية</div></div>' +
      '<button type="button" onclick="GMTStoreOnboard.open()" style="background:#D5001C;color:#fff;border:0;border-radius:10px;padding:9px 14px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit">تفعيل</button></div>';
  }

  global.GMTStoreOnboard = { open: open, close: close, auto: auto, pending: pending, notifState: notifState, installState: installState,
    enableNotif: enableNotif, welcome: welcome, offerText: offerText, claim: claim, register: register, savedCoupon: savedCoupon, registered: regd, miniHTML: miniHTML, TOPICS: TOPICS };
})(window);
