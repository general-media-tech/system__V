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
  function inApp() { return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|TikTok|musical_ly|Snapchat|Line\/|Twitter/i.test(UA); }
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
  function pending() {
    var n = notifState(), i = installState();
    return !((n === 'on' || n === 'unsupported') && i === 'done');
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
      ls('gmt_store_push_on', '1');
      try { var d = db(); (r.active || {}).postMessage && r.active.postMessage({ type: 'store-push-cfg', cfg: { fn: d.url + '/functions/v1/marketing', anon: d.key, vapid: k.key, topics: TOPICS } }); } catch (_) {}
      return { ok: true };
    } catch (e) { return { ok: false, why: 'net', msg: e && e.message }; }
  }
  function deniedHelp() {
    if (isIOS()) return ['افتح <b>الإعدادات</b> بالآيفون', 'انزل لـ<b>الإشعارات</b> ⇐ اختار <b>GMT Shop</b>', 'شغّل <b>السماح بالإشعارات</b> وارجع لهون'];
    if (isAndroid()) return ['اضغط <b>🔒</b> جنب عنوان الموقع فوق (أو ⋮ ⇐ <b>معلومات الموقع</b>)', 'اختار <b>الأذونات</b> ⇐ <b>الإشعارات</b>', 'اختار <b>سماح</b> وارجع اضغط «فعّل» مرّة ثانية'];
    return ['اضغط <b>🔒</b> جنب عنوان الموقع', 'الإشعارات ⇐ <b>سماح</b>', 'حدّث الصفحة واضغط «فعّل» مرّة ثانية'];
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
  function openInBrowser() {
    var u = location.href.replace(/[?&]onboard=1/, '');
    if (isAndroid()) { location.href = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u) + ';end'; return; }
    if (isIOS()) { location.href = 'x-safari-' + u; }
  }
  function copyLink(btn) {
    var u = location.origin + location.pathname;
    var done = function () { if (btn) { btn.textContent = '✅ انسخ الرابط — الصقه بسفاري'; } };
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
  function offerText(w) {
    if (!w || !w.on) return '';
    var v = w.discount_type === 'fixed' ? num(w.discount_value) + '$' : num(w.discount_value) + '%';
    return 'خصم ' + v + ' على أوّل طلب إلك' + (Number(w.min_purchase) > 0 ? ' فوق ' + num(w.min_purchase) + '$' : '') + (Number(w.max_discount) > 0 && w.discount_type !== 'fixed' ? ' (لحدّ ' + num(w.max_discount) + '$)' : '');
  }
  function claim(phone, ref, subtotal) {
    var d = db(); if (!d) return Promise.resolve({ ok: false, why: 'net' });
    return fetch(d.url + '/rest/v1/rpc/gmt_welcome_claim', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key },
      body: JSON.stringify({ p_phone: String(phone || ''), p_ref: String(ref || ''), p_subtotal: Number(subtotal) || 0 }) })
      .then(function (r) { return r.ok ? r.json() : { ok: false, why: 'net' }; }).catch(function () { return { ok: false, why: 'net' }; });
  }

  /* ── الواجهة ── */
  var CSS = '#gmt-ob{position:fixed;inset:0;z-index:2147482000;background:rgba(17,17,17,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Cairo,Tajawal,sans-serif;direction:rtl}' +
    '#gmt-ob .ob-s{background:#fff;width:100%;max-width:480px;border-radius:24px 24px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto;animation:obUp .28s ease-out}' +
    '@media(min-width:700px){#gmt-ob{align-items:center}#gmt-ob .ob-s{border-radius:24px}}' +
    '@keyframes obUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}' +
    '#gmt-ob h3{margin:0;font-size:19px;font-weight:900;color:#111}#gmt-ob .ob-sub{color:#5b6472;font-size:13px;margin:2px 0 12px}' +
    '#gmt-ob .ob-gift{background:linear-gradient(135deg,#D5001C,#ff4d5e);color:#fff;border-radius:16px;padding:12px 14px;margin-bottom:12px}' +
    '#gmt-ob .ob-gift b{font-size:15px;display:block}#gmt-ob .ob-gift small{opacity:.9;font-size:12px}' +
    '#gmt-ob .ob-step{display:flex;gap:12px;align-items:center;border:1.5px solid #eee;border-radius:16px;padding:12px;margin-bottom:10px}' +
    '#gmt-ob .ob-step.ok{border-color:#86efac;background:#f0fdf4}' +
    '#gmt-ob .ob-ic{width:44px;height:44px;border-radius:12px;background:#fff1f2;display:flex;align-items:center;justify-content:center;font-size:22px;flex:none}' +
    '#gmt-ob .ob-t{flex:1;min-width:0}#gmt-ob .ob-t b{font-size:14.5px;display:block;color:#111}#gmt-ob .ob-t small{color:#5b6472;font-size:12px;line-height:1.5;display:block}' +
    '#gmt-ob .ob-btn{border:0;border-radius:12px;padding:10px 14px;font:800 13.5px Cairo,sans-serif;cursor:pointer;background:#D5001C;color:#fff;white-space:nowrap}' +
    '#gmt-ob .ob-btn.g{background:#f3f4f6;color:#111}#gmt-ob .ob-done{color:#15803d;font-weight:900;font-size:13px;white-space:nowrap}' +
    '#gmt-ob .ob-help{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;font-size:12.5px;color:#713f12;margin:-4px 0 10px}' +
    '#gmt-ob .ob-help ol{margin:4px 18px 0 0;padding:0}#gmt-ob .ob-help li{margin:3px 0}' +
    '#gmt-ob .ob-foot{display:flex;gap:8px;margin-top:6px}#gmt-ob .ob-foot button{flex:1}' +
    '#gmt-ob-arrow{position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482001;font-size:44px;animation:obB 1s infinite;pointer-events:none}' +
    '@keyframes obB{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,10px)}}';
  function css() { if (doc.getElementById('gmt-ob-css')) return; var s = doc.createElement('style'); s.id = 'gmt-ob-css'; s.textContent = CSS; doc.head.appendChild(s); }

  var SHARE_SVG = '<svg width="16" height="18" viewBox="0 0 16 20" style="vertical-align:-3px"><path d="M8 1v12M4 5l4-4 4 4M2 9v9h12V9" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function notifRow() {
    var s = notifState();
    var t = '<div class="ob-step' + (s === 'on' ? ' ok' : '') + '" data-ob-notif><div class="ob-ic">🔔</div><div class="ob-t"><b>فعّل الإشعارات</b><small>';
    if (s === 'on') t += 'مفعّلة ✓ — بيوصلك كلّ عرض وجديد ووصول بضاعة';
    else if (s === 'ios_install_first') t += 'على الآيفون: ثبّت التطبيق أوّل (الخطوة الجاية) وافتحه من الشاشة الرئيسية — بعدها بتفعّل من جوّاه';
    else if (s === 'unsupported') t += 'جهازك/متصفّحك ما بيدعم الإشعارات — تابعنا على تيليغرام أو ارجع من كروم/سفاري';
    else if (s === 'denied') t += 'الإشعارات مسكّرة من إعدادات الجهاز — شوف الخطوات تحت';
    else t += 'العروض · الجديد · تغيير الأسعار · وصول البضاعة — أوّل بأوّل';
    t += '</small></div>';
    if (s === 'on') t += '<span class="ob-done">✓</span>';
    else if (s === 'off' || s === 'denied') t += '<button type="button" class="ob-btn" data-ob-act="notif">' + (s === 'denied' ? 'جرّب ثاني' : 'فعّل') + '</button>';
    t += '</div>';
    if (s === 'denied') t += '<div class="ob-help"><b>⚙️ كيف تفتحها:</b><ol>' + deniedHelp().map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>';
    return t;
  }
  function installRow() {
    var s = installState();
    var t = '<div class="ob-step' + (s === 'done' ? ' ok' : '') + '" data-ob-install><div class="ob-ic">📲</div><div class="ob-t"><b>ثبّت التطبيق على شاشتك</b><small>';
    if (s === 'done') t += 'مثبّت ✓ — افتح المتجر من أيقونته متل أيّ تطبيق';
    else if (s === 'inapp') t += 'إنت فاتح من جوّا تطبيق (إنستغرام/فيسبوك) — افتح المتجر بالمتصفّح لتقدر تثبّته';
    else t += 'أيقونة على شاشتك متل أيّ تطبيق — بلا متجر تطبيقات وبلا مساحة';
    t += '</small></div>';
    if (s === 'done') t += '<span class="ob-done">✓</span>';
    else if (s === 'inapp') t += '<button type="button" class="ob-btn" data-ob-act="browser">افتح بالمتصفّح</button>';
    else t += '<button type="button" class="ob-btn" data-ob-act="install">ثبّت</button>';
    t += '</div>';
    if (s === 'inapp' && isIOS()) t += '<div class="ob-help">إذا ما انفتح: اضغط <b>⋯</b> فوق ⇐ <b>افتح في Safari</b> — أو <button type="button" class="ob-btn g" data-ob-act="copy" style="padding:4px 10px;font-size:12px">انسخ الرابط</button></div>';
    if (s === 'ios' && st().iosHelp) t += '<div class="ob-help" data-ob-ioshelp><b>٣ خطوات بسفاري:</b><ol><li>اضغط زرّ المشاركة ' + SHARE_SVG + ' (تحت بالآيفون · فوق بالآيباد)</li><li>انزل واختار <b>«إضافة إلى الشاشة الرئيسية»</b> ➕</li><li>اضغط <b>«إضافة»</b> — وافتح المتجر من الأيقونة وفعّل الإشعارات</li></ol></div>';
    if (s === 'manual' && st().manHelp) t += '<div class="ob-help"><b>من قائمة المتصفّح:</b><ol><li>اضغط <b>⋮</b> فوق</li><li>اختار <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b></li></ol></div>';
    return t;
  }
  function render(box, w) {
    var gift = (w && w.on) ? '<div class="ob-gift" data-ob-gift><b>🎁 ' + esc(w.title || 'هديّة الترحيب') + '</b><small>' + esc(w.text || offerText(w)) + (w.text ? ' — على أوّل طلب إلك' : '') + ' · بتنطبق تلقائياً لمّا تطلب</small></div>' : '';
    var all = !pending();
    box.innerHTML = '<div class="ob-s" role="dialog" aria-modal="true" aria-label="أهلاً فيك"><h3>' + (all ? 'كلّو جاهز 🎉' : 'أهلاً فيك 👋') + '</h3>' +
      '<div class="ob-sub">' + (all ? 'رح يوصلك كلّ جديد أوّل بأوّل — تسوّق مبسوط' : 'خطوتين بكبسة زرّ — وبتصير أوّل واحد بيعرف بالعروض') + '</div>' + gift +
      (isIOS() && !standalone() ? installRow() + notifRow() : notifRow() + installRow()) +
      '<div class="ob-foot">' + (all ? '<button type="button" class="ob-btn" data-ob-act="close">يلّا نتسوّق</button>' : '<button type="button" class="ob-btn g" data-ob-act="later">لاحقاً</button>') + '</div></div>';
  }
  var _box = null;
  function refresh() { if (_box && _box.isConnected) welcome().then(function (w) { render(_box, w); }); try { if (global._notifPlace) global._notifPlace(doc.getElementById('notif-slot')); } catch (_) {} }
  function close(later) {
    var a = doc.getElementById('gmt-ob-arrow'); if (a) a.remove();
    if (_box) { _box.remove(); _box = null; }
    if (later) { var o = st(); st({ later: (o.later || 0) + 1, nextAt: Date.now() + 3 * 864e5 }); }
    doc.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(true); }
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
      if (act === 'browser') return openInBrowser();
      if (act === 'notif') {
        b.disabled = true; b.textContent = '⏳';
        var r = await enableNotif();
        if (!r.ok && r.why === 'net') { try { global.showToast && global.showToast('تعذّر التفعيل — ' + (r.msg || 'جرّب بعد شوي'), 'error'); } catch (_) {} }
        if (r.ok) { try { global.showToast && global.showToast('🔔 تمام — رح يوصلك كلّ جديد', 'success'); } catch (_) {} }
        return refresh();
      }
      if (act === 'install') {
        var s = installState();
        if (s === 'prompt') { await install(); return refresh(); }
        if (s === 'ios') {
          st({ iosHelp: 1 }); refresh();
          if (!doc.getElementById('gmt-ob-arrow')) { var a = doc.createElement('div'); a.id = 'gmt-ob-arrow'; a.textContent = '⬇️'; doc.body.appendChild(a); setTimeout(function () { a.remove(); }, 9000); }
          return;
        }
        st({ manHelp: 1 }); return refresh();
      }
    });
    doc.addEventListener('keydown', onKey);
    doc.body.appendChild(_box);
    st({ seen: (st().seen || 0) + 1, lastAt: Date.now(), nextAt: Math.max(st().nextAt || 0, Date.now() + 864e5), appAsked: standalone() ? 1 : (st().appAsked || 0) });
    refresh();
    return _box;
  }
  function shouldAuto() {
    if (/[?&]onboard=1/.test(location.search)) return true;
    if (nav.webdriver && !ls('gmt_ob_force')) return false;            // الاختبارات الآلية: ما بتطلع لحالها
    if (!pending()) return false;
    var o = st();
    /* أوّل فتحة من التطبيق المثبَّت (خصوصاً الآيفون) ⇐ هلّق صار يقدر يفعّل الإشعارات ⇐ تطلع مرّة حتى لو قال «لاحقاً» قبل */
    if (standalone() && notifState() === 'off' && !o.appAsked) return true;
    if ((o.later || 0) >= 3) return false;
    if (o.nextAt && Date.now() < o.nextAt) return false;
    return true;
  }
  function auto() {
    if (!shouldAuto()) return;
    var t0 = Date.now();
    (function wait() {
      if (doc.getElementById('intro-screen') && Date.now() - t0 < 8000) return setTimeout(wait, 300);
      setTimeout(function () { if (!doc.querySelector('[data-gmt-modal]:not(#gmt-ob)') || Date.now() - t0 > 20000) open(); else setTimeout(wait, 1500); }, 1500);
    })();
  }
  /* البطاقة الصغيرة بالقائمة (مكان «هل تريد إشعارات العروض؟» القديمة — كانت إذناً محلّياً بلا اشتراك) */
  function miniHTML() {
    return '<div style="display:flex;gap:12px;align-items:center"><div style="width:40px;height:40px;background:#D5001C;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:18px">🔔</div>' +
      '<div style="flex:1"><div style="font-size:14px;font-weight:800;color:#111">خلّيك أوّل واحد بيعرف بالعروض</div><div style="font-size:12px;color:#666;line-height:1.5">إشعارات + تطبيق على شاشتك — بكبسة زرّ</div></div>' +
      '<button type="button" onclick="GMTStoreOnboard.open()" style="background:#D5001C;color:#fff;border:0;border-radius:9px;padding:9px 12px;font-weight:800;font-size:12.5px;cursor:pointer;font-family:inherit">يلّا</button></div>';
  }

  global.GMTStoreOnboard = { open: open, close: close, auto: auto, pending: pending, notifState: notifState, installState: installState,
    enableNotif: enableNotif, welcome: welcome, offerText: offerText, claim: claim, miniHTML: miniHTML, TOPICS: TOPICS };
})(window);
