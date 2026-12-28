/* ═══════════════════════════════════════════════════════════════════════════
   gmt-inbox.js — صندوق الإشعارات (مركز الإشعارات · المرحلة ١–٢ · TASK-B0424 · المالك seq 803/808)
   • كلّ إشعار يُحفظ لكلّ مستلم في القاعدة (gmt_notifications) — مقروء/غير مقروء · أرشفة · تأجيل · تمّ الإجراء.
   • الجهاز يُوثَّق مرّةً (عند الدخول بكلمة السرّ — gmt-account.js · أو باشتراك الإشعارات القائم) فيأخذ رمزاً
     يقرأ به صندوق صاحبه وحده عبر الدالّة notify-inbox. لا أحد يرى إشعارات غيره.
   • الجرس: أيّ عنصر [data-gmt-bell] يأخذ عدّاد غير المقروء. المنبثقة الحرجة (تحتاج إجراءً) لا تختفي قبل الإجراء أو التأجيل.
   • لا شيء إطلاقاً في صفحات الزبون · لا زرّ عائم.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTInbox) return;
  var doc = global.document;
  var PUBLIC = !!global.GMT_PUBLIC || /(^|\/)(store|site|search|track_order|guarantee|hiring)\.html$/i.test(location.pathname);
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { return null; } }
  function db() { return global.GMT_DB && global.GMT_DB.MAIN; }
  function token() { return ls('gmt_inbox_token') || ''; }
  /* (TASK-A0544 · المالك seq 929) «نفس عملية الكتابة تكرّرت خلال ثانيتين» (الرئيسية · notify-inbox): طلبان متطابقان أثناء طيرانهما
     (توثيق الجهاز من مكانين عند الفتح) ⇒ طلبٌ واحد يتشاركانه. */
  var inflight = {}, kept = {};
  function call(body) {
    var key = JSON.stringify(body || {});
    if (inflight[key]) return inflight[key];
    var p = call0(body); inflight[key] = p;
    /* (seq 2602 · سجلّ الأخطاء ×11) «تمّ» أو توثيق الجهاز كان ينبعت مرّتين ورا بعض (الأوّل خلص والتاني لحقه) ⇒ نفس الردّ بيتشاركوه ٣ ثواني */
    /* (seq 3057 · ×٣٦) وكمان «لاحقاً» و«مقروء» و«أرشفة»: كبستين ورا بعض = طلب واحد. عملية مختلفة بتلغي الردود المحفوظة ⇒ مقروء ⇐ غير مقروء ⇐ مقروء بيوصلوا كلّهم */
    var write = !!body && body.action !== 'count' && body.action !== 'list';
    if (write) Object.keys(kept).forEach(function (k) { delete kept[k]; delete inflight[k]; });
    var done = function (r) {
      if (inflight[key] !== p) return;
      if (!write || !r || r.offline) { delete inflight[key]; return; }
      kept[key] = 1; setTimeout(function () { if (inflight[key] === p) { delete inflight[key]; delete kept[key]; } }, 3000);
    };
    p.then(done, done);
    return p;
  }
  function call0(body) {
    var d = db(); if (!d) return Promise.resolve({ ok: false, msg: 'إعداد القاعدة غير متاح' });
    return fetch(d.url + '/functions/v1/notify-inbox', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, msg: 'ردّ غير مفهوم' }; }); })
      .then(function (j) { if (j && j.err === 'token') { ls('gmt_inbox_token', null); } return j; })
      .catch(function () { return { ok: false, offline: true, msg: 'تعذّر الاتصال — تحقّق من الإنترنت' }; });
  }
  function withToken(o) { o.token = token(); return o.token ? call(o) : Promise.resolve({ ok: false, err: 'token', msg: 'الجهاز غير موثَّق' }); }

  /* توثيقٌ بلا كلمة سرّ: اشتراك الإشعارات القائم على هذا الجهاز يثبت هويّته (الخادم يطابق endpoint+auth) */
  async function viaPush() {
    try {
      if (!('serviceWorker' in navigator)) return null;
      /* serviceWorker.ready لا يُحلّ أبداً إن لم يُسجَّل عامل خدمة ⇒ مهلةٌ قصيرة كي لا تتعلّق الصفحة */
      var reg = await Promise.race([navigator.serviceWorker.ready, new Promise(function (r) { setTimeout(function () { r(null); }, 2500); })]);
      var sub = reg && reg.pushManager && await reg.pushManager.getSubscription(); if (!sub) return null;
      var js = sub.toJSON(); if (!js || !js.keys || !js.keys.auth) return null;
      var r = await call({ action: 'register', via: 'push', endpoint: js.endpoint, auth: js.keys.auth });
      if (r && r.ok && r.token) { ls('gmt_inbox_token', r.token); ls('gmt_inbox_rcpt', r.recipient || ''); }
      return r;
    } catch (_) { return null; }
  }
  /* توثيقٌ بكلمة السرّ من صفحة المركز (للأجهزة التي دخلت قبل هذه الميزة) */
  async function viaPassword(pw, adminName) {
    var s = null; try { s = JSON.parse(ls('gmt_session') || 'null'); } catch (_) {}
    var adm = false; try { adm = !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) {}
    var body = adm || adminName ? { action: 'register', via: 'admin', name: adminName || (global.GMTRole && GMTRole.name && GMTRole.name()) || '', pw: pw }
      : (s && s.id ? { action: 'register', via: 'user', user_id: String(s.id), pw: pw } : null);
    if (!body) return { ok: false, msg: 'سجّل الدخول بحسابك أوّلاً' };
    var r = await call(body);
    if (r && r.ok && r.token) { ls('gmt_inbox_token', r.token); ls('gmt_inbox_rcpt', r.recipient || ''); paint(); }
    return r;
  }

  var last = { unread: 0, popup: null }, timer = null, shownPopup = Number(ls('gmt_inbox_popup_seen') || 0);
  function badge(n) {
    var els = doc.querySelectorAll('[data-gmt-bell]');
    for (var i = 0; i < els.length; i++) {
      var b = els[i].querySelector('.gmt-bdg');
      if (!b) { b = doc.createElement('i'); b.className = 'gmt-bdg'; els[i].appendChild(b); }
      b.textContent = n > 99 ? '99+' : String(n || ''); b.hidden = !n;
      els[i].setAttribute('aria-label', n ? 'الإشعارات — ' + n + ' غير مقروء' : 'الإشعارات');
    }
  }
  /* (TASK-A0566 · المالك seq 959 «ركّزلي على الإشعارات والأصوات») إشعارٌ جديد بلا اشتراك دفعٍ على الجهاز
     (آيفون دون «أضف للشاشة الرئيسية» · من رفض الإذن) كان يغيّر رقم الجرس **بصمت**. الآن: ازدياد غير المقروء
     والصفحة ظاهرة ⇒ صوت «إشعار» مرّةً واحدة — لا عند أوّل قراءة · لا عند العودة للصفحة (الهاتف نبّه أصلاً)
     · لا إن صدح صوت الدفع للتوّ · لا إن ظهرت المنبثقة (لها صوتها) · ولا مرّتين عبر التبويبات. */
  var prevUnread = null;
  function newSound(n, quiet, willPop) {
    var up = prevUnread != null && n > prevUnread;
    prevUnread = n;
    if (!up || quiet || willPop || doc.visibilityState !== 'visible') return;
    if (global.__gmtPushSndAt && Date.now() - global.__gmtPushSndAt < 15000) return;
    if (global.__gmtLocalSndAt && Date.now() - global.__gmtLocalSndAt < 90000) return;   /* (TASK-A0567) الصفحة نبّهت للحدث نفسه (أوردر جديد) */
    try {
      var v = JSON.parse(ls('gmt_inbox_snd') || '{}'), now = Date.now();
      if (v.n >= n && now - v.t < 120000) return;
      ls('gmt_inbox_snd', JSON.stringify({ n: n, t: now }));
    } catch (_) {}
    try { global.GMTSound && GMTSound.cue && GMTSound.cue('notify'); } catch (_) {}
  }
  async function paint(o) {
    if (PUBLIC) return last;
    if (!token()) { await viaPush(); if (!token()) { badge(0); return last; } }
    var r = await withToken({ action: 'count' });
    if (r && r.ok) {
      last = r; badge(r.unread);
      try { doc.dispatchEvent(new CustomEvent('gmt:inbox', { detail: r })); } catch (_) {}
      var willPop = !!(r.popup && r.popup !== shownPopup && !doc.getElementById('gmt-pop-bg') && !global.GMT_INBOX_PAGE);
      newSound(r.unread || 0, !!(o && o.quiet === true), willPop);
      if (r.popup && r.popup !== shownPopup) popup(r.popup);
    }
    return last;
  }
  function css() {
    if (doc.getElementById('gmt-inbox-css')) return;
    var st = doc.createElement('style'); st.id = 'gmt-inbox-css';
    st.textContent = '[data-gmt-bell]{position:relative;display:inline-flex;align-items:center;justify-content:center}' +
      '.gmt-bdg{position:absolute;top:-4px;inset-inline-end:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#D5001C;color:#fff;font:800 11px/18px Cairo,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}' +
      '.gmt-pop-bg{position:fixed;inset:0;background:rgba(17,17,17,.45);z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;padding:16px;font-family:Cairo,sans-serif;direction:rtl}' +
      '@media(min-width:700px){.gmt-pop-bg{align-items:center}}' +
      '.gmt-pop{background:#fff;color:#111;border-radius:18px;max-width:420px;width:100%;padding:18px;border-top:4px solid #D5001C;box-shadow:0 20px 50px rgba(0,0,0,.3)}' +
      '.gmt-pop b{display:block;font-size:16px;margin-bottom:4px}.gmt-pop p{margin:0 0 14px;color:#4b5563;font-size:13px;line-height:1.7}' +
      '.gmt-pop .row{display:flex;gap:8px}.gmt-pop button{flex:1;border:0;border-radius:12px;padding:11px;font:800 13px Cairo,sans-serif;cursor:pointer}' +
      '.gmt-pop .go{background:#D5001C;color:#fff}.gmt-pop .later{background:#f3f4f6;color:#111}' +
      '@media (prefers-reduced-motion:no-preference){.gmt-pop{animation:gmtPopIn .18s ease-out}}@keyframes gmtPopIn{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}';
    doc.head.appendChild(st);
  }
  /* المنبثقة: لإشعارٍ يحتاج إجراءً (مثل مصروف بانتظار الموافقة) — تبقى حتى «افتح» (يُسجَّل الإجراء) أو «لاحقاً» (تأجيل 30 دقيقة) */
  async function popup(id) {
    if (doc.getElementById('gmt-pop-bg') || global.GMT_INBOX_PAGE) return;   /* في صفحة المركز نفسها يظهر الإشعار في القائمة — لا منبثقة فوقها */
    var r = await withToken({ action: 'list', box: 'inbox', limit: 30 });
    var it = r && r.ok && (r.items || []).filter(function (x) { return x.id === id; })[0]; if (!it) return;
    shownPopup = id; ls('gmt_inbox_popup_seen', String(id)); css();
    var bg = doc.createElement('div'); bg.className = 'gmt-pop-bg'; bg.id = 'gmt-pop-bg'; bg.setAttribute('role', 'alertdialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-labelledby', 'gmt-pop-t');
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    bg.innerHTML = '<div class="gmt-pop"><b id="gmt-pop-t">' + esc(it.t) + '</b><p>' + esc(it.b) + '</p><div class="row"><button class="go" type="button">افتح الآن</button><button class="later" type="button" data-gmt-close>لاحقاً</button></div></div>';
    bg.setAttribute('data-gmt-modal', '');   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١ · seq B1117) */
    doc.body.appendChild(bg);
    /* 🐞 (NOTIF-X07) رجوع الهاتف كان يمسحها بلا تأجيل ⇐ الإشعار الحرج يختفي وما بيرجع. هلّق الرجوع وEsc = «لاحقاً» (٣٠ دقيقة) */
    var onKey = function (e) { if (!bg.isConnected) { doc.removeEventListener('keydown', onKey, true); return; } if (e.key === 'Escape') { e.stopPropagation(); bg.querySelector('.later').click(); } };
    doc.addEventListener('keydown', onKey, true);
    try { bg.querySelector('.go').focus(); } catch (_) {}
    try { global.GMTSound && GMTSound.cue && GMTSound.cue('notify'); } catch (_) {}
    bg.querySelector('.go').onclick = function () { doc.removeEventListener('keydown', onKey, true); withToken({ action: 'act', ids: [id] }).then(function () { bg.remove(); location.href = it.u || 'مركز_الإشعارات.html'; }); };
    bg.querySelector('.later').onclick = function () { if (!bg.isConnected) return; doc.removeEventListener('keydown', onKey, true); bg.remove(); withToken({ action: 'snooze', ids: [id], minutes: 30 }).then(function () { shownPopup = 0; ls('gmt_inbox_popup_seen', null); }); };
  }
  function start() {
    if (PUBLIC || timer) return;
    css(); paint();
    /* الصفحات التي تعيد رسم رأسها (الرئيسية) تُنشئ جرساً جديداً بلا عدّاد ⇒ نعيد وضعه */
    try {
      var mo = new MutationObserver(function () {
        var b = doc.querySelector('[data-gmt-bell]:not([data-gmt-bdg])'); if (!b) return;
        var all = doc.querySelectorAll('[data-gmt-bell]'); for (var i = 0; i < all.length; i++) all[i].setAttribute('data-gmt-bdg', '1');
        badge(last.unread || 0);
      });
      mo.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
    } catch (_) {}
    timer = setInterval(function () { if (doc.visibilityState === 'visible') paint(); }, 60000);
    doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'visible') paint({ quiet: true }); });
    global.addEventListener('gmt-push', function () { setTimeout(paint, 1500); });
    doc.addEventListener('gmt:inbox-ready', paint);
  }

  global.GMTInbox = {
    ready: function () { return !!token(); }, paint: paint, viaPush: viaPush, viaPassword: viaPassword,
    count: function () { return withToken({ action: 'count' }); },
    list: function (o) { return withToken(Object.assign({ action: 'list' }, o || {})); },
    act: function (action, ids, extra) { return withToken(Object.assign({ action: action }, ids === 'all' ? { all: true } : { ids: [].concat(ids) }, extra || {})).then(function (r) { paint(); return r; }); },
    logout: function () { return withToken({ action: 'logout' }).then(function () { ls('gmt_inbox_token', null); badge(0); }); }
  };
  /* ── (LNS-F57 · المالك seq 2682/2727) رسائل النقطة والإدارة: gmt-talk.js بينزل أوّل ما ينطلب بس ──
     GMTTalkGo({ref|talk}) أو GMTTalkGo('list') · ?talk=<رقم> من الإشعار · رسالة ضلّت بلا نت ⇐ بتنبعت أوّل ما تفتح أيّ صفحة */
  var talkP = null;
  function talkLib() {
    return talkP || (talkP = new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = 'gmt-talk.js?v=20261215b1402'; s.onload = function () { ok(global.GMTTalk); }; s.onerror = function () { talkP = null; s.remove(); no(new Error('النت مقطوع')); }; doc.head.appendChild(s); }));
  }
  global.GMTTalkGo = function (o) { return talkLib().then(function (T) { return o === 'list' ? T.list() : T.open(o || {}); }).catch(function (e) { try { GMTUI.toast('ما فتحت الرسائل: ' + e.message, 'err'); } catch (_) {} }); };
  global.GMTTalkBtn = function (box, ref) {
    if (!box || PUBLIC) return; var adm = false; try { adm = !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) {}
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'u-btn'; b.setAttribute('data-talk-btn', ''); b.style.cssText = 'width:100%;min-height:44px;margin-bottom:12px'; b.textContent = adm ? 'احكي مع النقطة عنها' : 'احكي مع الإدارة عنها';
    b.onclick = function () { global.GMTTalkGo({ ref: ref }); }; box.innerHTML = ''; box.appendChild(b);
  };
  function talkBoot() {
    if (PUBLIC || global.top !== global.self && !/[?&]talk=/.test(location.search)) return;
    var m = /[?&]talk=(\d{1,12})(?:&|$)/.exec(location.search), w = false; try { w = !!localStorage.getItem('gmt_talk_out_v1'); } catch (_) {}
    if (m) setTimeout(function () { global.GMTTalkGo({ talk: +m[1], fromList: true }); }, 1200);
    else if (w) setTimeout(function () { talkLib().then(function (T) { return T.flush(); }).catch(function () {}); }, 6000);
  }
  if (doc.readyState === 'complete') talkBoot(); else global.addEventListener('load', talkBoot);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})(window);
