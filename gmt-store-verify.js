/* gmt-store-verify.js — «تحقّق من رقمك عبر تيليغرام» بتسجيل المتجر (STO-F31e · المالك seq 1352/1354)
   ⛔ مطفي: ما بيتحمّل ولا بينبعت ولا طلب إلا إذا GMT_STORE_VERIFY_ON === true (store.html — المكان الوحيد). بيناديه register بـgmt-store-onboard.js.
   الخادم: دالّة store-verify — start {phone} ⇒ {ok,token,hint} · confirm {phone,token,code} ⇒ {ok}. بلا بوت ⇒ 503 not_configured ⇒ النافذة ما بتبيّن.
   التحقّق اختياري، ومن المتصفّح بس: الخادم لسّا ما بيربطه بحساب الزبون ⇒ ممنوع نصّ يوحي بحماية للحساب.
   run(phone) ⇐ {ok:true, state:'verified'|'later'|'off'} أو {ok:false, why:'cancel'} (رجع ليعدّل رقمه). ES5 لأجل iPad القديم · نصوص الزبون فصحى. */
(function (g) {
  'use strict';
  if (g.GMTStoreVerify) return;
  var doc = g.document, cur = null, memo = null, KEEP = 15 * 60000;
  var WHY = {
    phone: 'يُرجى التأكّد من رقم الموبايل.', wait: 'طلبات كثيرة. يُرجى المحاولة بعد قليل.', net: 'تعذّر الاتصال. يُرجى المحاولة مجدداً.',
    code: 'الرمز غير صحيح.', expired: 'انتهت صلاحية الرمز. يُرجى طلب رابط جديد.', locked: 'تجاوزت عدد المحاولات المسموح. يُرجى طلب رابط جديد.',
    not_configured: 'الخدمة غير متاحة حالياً. يُرجى اختيار «لاحقاً».', other: 'تعذّر التحقّق. يُرجى المحاولة مجدداً أو اختيار «لاحقاً».'
  };
  var CSS = '#gmt-vf{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482500;background:rgba(17,17,17,.5);display:-webkit-flex;display:flex;-webkit-align-items:flex-end;align-items:flex-end;-webkit-justify-content:center;justify-content:center;font-family:Tajawal,Cairo,system-ui,sans-serif;direction:rtl;color:#111}' +
    '#gmt-vf .vf-s{position:relative;background:#fff;width:100%;max-width:460px;box-sizing:border-box;border-radius:18px 18px 0 0;padding:20px 18px 18px;padding-bottom:calc(18px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch}' +
    '@media(min-width:700px){#gmt-vf{-webkit-align-items:center;align-items:center}#gmt-vf .vf-s{border-radius:18px}}' +
    '#gmt-vf h3{margin:0 0 4px;padding-left:44px;font-size:18px;font-weight:800}#gmt-vf p{color:#4b5563;font-size:13px;line-height:1.7;margin:0 0 12px}#gmt-vf p b{color:#111}' +
    '#gmt-vf .vf-x{position:absolute;left:8px;top:8px;width:44px;height:44px;border:0;background:none;font-size:22px;cursor:pointer;color:#6b7280}' +
    '#gmt-vf .vf-b{display:block;width:100%;box-sizing:border-box;min-height:46px;margin:0 0 8px;border:0;border-radius:10px;padding:12px;font:700 14px/22px Tajawal,Cairo,sans-serif;text-align:center;background:#D5001C;color:#fff;cursor:pointer;text-decoration:none}' +
    '#gmt-vf .vf-b.g{background:#fff;color:#111;border:1px solid #d1d5db}#gmt-vf .vf-b[disabled]{opacity:.5}#gmt-vf [hidden]{display:none!important}#gmt-vf .vf-b i{margin-left:6px;font-size:18px;vertical-align:middle}' +
    '#gmt-vf form{margin:0}#gmt-vf label{display:block;font-size:12px;font-weight:700;color:#374151;margin:12px 0 8px}' +
    '#gmt-vf input{display:block;width:100%;box-sizing:border-box;margin-top:4px;border:1px solid #d1d5db;border-radius:10px;padding:11px;font:700 20px Inter,monospace;letter-spacing:6px;text-align:center;direction:ltr;background:#fff;color:#111}' +
    '#gmt-vf .vf-m{min-height:20px;font-size:12.5px;line-height:1.6;color:#374151;margin:4px 0 8px}#gmt-vf .vf-m.e{color:#b91c1c}';

  /* الردّ بينقرا مهما كان رقم الـHTTP (الـ503 إله جواب). ما في AbortController بالأجهزة القديمة ⇒ مهلة بمؤقّت */
  function post(route, body, ms) {
    return new Promise(function (res) {
      var d = g.GMT_DB && g.GMT_DB.MAIN, t; if (!d) return res({ ok: false, why: 'net' });
      t = setTimeout(function () { res({ ok: false, why: 'net' }); }, ms);
      function end(r) { clearTimeout(t); res(r && typeof r === 'object' ? r : { ok: false, why: 'net' }); }
      g.fetch(d.url + '/functions/v1/store-verify/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); }).then(end, function () { end(null); });
    });
  }
  function start(phone) {
    return post('start', { phone: phone }, 8000).then(function (r) {
      if (r.ok !== true) return { ok: false, why: r.why || 'other' };
      var u = String(r.hint || ''); if (/^t\.me\//i.test(u)) u = 'https://' + u;
      return r.token && /^https:\/\/t\.me\//i.test(u) ? { ok: true, token: r.token, url: u } : { ok: false, why: 'other' };
    });
  }
  function code6(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }).replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 1776); }).replace(/[^0-9]/g, '');
  }
  function q(s) { return cur.box.querySelector(s); }
  function msg(t, bad) { var m = q('.vf-m'); m.textContent = t || ''; m.className = 'vf-m' + (bad ? ' e' : ''); }
  function finish(r) {
    var c = cur; if (!c) return; cur = null;
    clearInterval(c.t); doc.removeEventListener('keydown', key, true);
    if (c.box.parentNode) c.box.parentNode.removeChild(c.box);
    if (r.ok) memo = { phone: c.phone, state: r.state, at: Date.now() };
    c.res(r);
  }
  function cancel() { finish({ ok: false, why: 'cancel' }); }
  function key(e) { if (e.key === 'Escape' || e.keyCode === 27) { e.stopImmediatePropagation(); cancel(); } }
  function link(s) {   /* رابط صالح ⇐ الزرّ والخانة · بلا رابط ⇐ «طلب رابط جديد» */
    cur.token = s ? s.token : '';
    if (s) { q('[data-vf=open]').href = s.url; q('input').value = ''; }
    q('[data-vf=open]').hidden = !s; q('form').hidden = !s; q('[data-vf=again]').hidden = !!s;
  }
  function again() {
    var c = cur, b = q('[data-vf=again]'); if (c.busy) return;
    c.busy = true; b.disabled = true; msg('جارٍ تجهيز الرابط…');
    start(c.phone).then(function (r) {
      if (cur !== c) return; c.busy = false; b.disabled = false;
      if (r.ok) { link(r); msg(''); } else msg(WHY[r.why] || WHY.other, true);
    });
  }
  function confirm() {
    var c = cur, b = q('[data-vf=ok]'), v = code6(q('input').value);
    if (c.busy || !c.token) return;
    if (v.length !== 6) return msg('الرمز مكوّن من ستّة أرقام.', true);
    c.busy = true; b.disabled = true; msg('جارٍ التحقّق…');
    post('confirm', { phone: c.phone, token: c.token, code: v }, 15000).then(function (r) {
      if (cur !== c) return; c.busy = false; b.disabled = false;
      if (r.ok === true) return finish({ ok: true, state: 'verified' });
      if (r.why === 'expired' || r.why === 'locked') link(null);
      msg(WHY[r.why] || WHY.other, true);
    });
  }
  function show(phone, s, res) {
    if (cur) cancel();
    if (!doc.getElementById('gmt-vf-css')) { var st = doc.createElement('style'); st.id = 'gmt-vf-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var box = doc.createElement('div'); box.id = 'gmt-vf'; box.setAttribute('data-gmt-modal', 'store-verify'); box._gmtClose = cancel;
    box.innerHTML = '<div class="vf-s" role="dialog" aria-modal="true" aria-label="تحقّق من رقمك عبر تيليغرام"><button type="button" class="vf-x" data-vf="close" data-gmt-close aria-label="رجوع"><i class="ph ph-x"></i></button>' +
      '<h3>تحقّق من رقمك عبر تيليغرام</h3><p>الرقم: <b dir="ltr"></b><br>افتح تيليغرام واتبع التعليمات، ثمّ اكتب هنا الرمز الذي يصلك. هذه الخطوة اختيارية.</p>' +
      '<a class="vf-b" data-vf="open" target="_blank" rel="noopener noreferrer"><i class="ph ph-telegram-logo"></i>تحقّق عبر تيليغرام</a>' +
      '<form novalidate><label>رمز التحقّق<input type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12"></label><button type="submit" class="vf-b" data-vf="ok">تأكيد</button></form>' +
      '<div class="vf-m" role="status" aria-live="polite"></div><button type="button" class="vf-b" data-vf="again" hidden>طلب رابط جديد</button><button type="button" class="vf-b g" data-vf="later">لاحقاً</button></div>';
    box.querySelector('p b').textContent = phone;
    box.addEventListener('click', function (e) {
      var n = e.target, a = null; while (n && n !== box && !(a = n.getAttribute('data-vf'))) n = n.parentNode;
      if (a === 'close') cancel(); else if (a === 'later') finish({ ok: true, state: 'later' }); else if (a === 'again') again();
    });
    box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); confirm(); });
    doc.body.appendChild(box); doc.addEventListener('keydown', key, true);
    /* إذا انشالت النافذة من برّا (رجوع الهاتف) ما منترك زرّ التسجيل معلّق */
    cur = { box: box, res: res, phone: phone, token: '', busy: false, t: setInterval(function () { if (cur && !doc.body.contains(cur.box)) cancel(); }, 500) };
    link(s);
  }
  function run(phone) {
    /* نفس الرقم انحسم قبل شوي (مثلاً «لديّ حساب» طلع مو مسجَّل ⇒ إنشاء حساب) ⇐ ما منسأل مرّتين */
    if (memo && memo.phone === phone && Date.now() - memo.at < KEEP) return Promise.resolve({ ok: true, state: memo.state });
    return new Promise(function (res) {
      /* أيّ فشل قبل ما تبيّن النافذة ⇐ التسجيل بيكمّل متل العادة (التحقّق اختياري) */
      start(phone).then(function (s) { if (s.ok) show(phone, s, res); else res({ ok: true, state: 'off' }); });
    });
  }
  g.GMTStoreVerify = { run: run };
})(window);
