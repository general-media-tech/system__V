/* (HOME-F06 · المالك seq 2683 «رمز سري … فقط لفتح التطبيق ما الها علاقه بكلمه سر حسابه … ممكن تدعم البصمه او الوجه» · موافقة 2727 · docs/studies/HOME-F06.md)
   قفل شاشة لحساب داخل أصلاً: ما بيفتح حساب، ما بيغيّر صلاحية، وما بينطلب معه أيّ شي سيادي. بيغطّي الشاشة بس ⇐ السلّة والشغل المفتوح بيضلّو.
   الإقلاع والعدّاد بـgmt-account.js (GMTPinCore)، وهالملفّ الشاشات: القفل + الإعدادات. الرمز نفسه بجدول مسكّر، والجهاز معه بصمة مشفّرة منه ⇐ بيفتح بلا نت. */
(function (g) {
  'use strict';
  if (g.GMTPin) return;
  var doc = g.document, C = g.GMTPinCore, ov = null, onKey = null, onVis = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function say(t, k) { try { g.GMTUI.toast(t, k || 'ok'); } catch (_) {} }
  /* SHA-256 صغيرة: الآيباد القديم ما عنده crypto.subtle */
  function sha(s) {
    var K = sha.K, H, i, j, p = 2, w = [], b = [], n = s.length;
    if (!K) { K = sha.K = []; sha.H = []; for (; K.length < 64; p++) { for (i = 2; i * i <= p && p % i; i++) { /* أوّليّ؟ */ } if (i * i > p) { if (sha.H.length < 8) sha.H.push((Math.pow(p, 1 / 2) * 4294967296) | 0); K.push((Math.pow(p, 1 / 3) * 4294967296) | 0); } } }
    H = sha.H.slice(); for (i = 0; i < n; i++) b[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8); b[n >> 2] |= 128 << (24 - (n % 4) * 8); b[(((n + 8) >> 6) << 4) + 15] = n * 8;
    function r(x, k) { return (x >>> k) | (x << (32 - k)); }
    for (i = 0; i < b.length; i += 16) {
      var a = H.slice(); for (j = 0; j < 64; j++) {
        w[j] = j < 16 ? b[i + j] | 0 : ((r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10)) + w[j - 7] + (r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3)) + w[j - 16]) | 0;
        var t = (a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + w[j]) | 0, u = ((r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t + u) | 0, a[0], a[1], a[2], (a[3] + t) | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function b64(u) { return g.btoa(String.fromCharCode.apply(null, new Uint8Array(u))); }
  function un64(s) { return Uint8Array.from(g.atob(s), function (c) { return c.charCodeAt(0); }); }
  function rnd() { return g.crypto.getRandomValues(new Uint8Array(32)); }
  async function bioCan() { try { return !!(g.isSecureContext && g.PublicKeyCredential && await g.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (_) { return false; } }
  /* الاسم حسب الجهاز (seq 2733 «لكل جهاز حسب شو بيدعم»): الجهاز نفسه بيقرّر وش ولا بصمة، ونحن منسمّيها متل ما بيعرفها صاحبه */
  function bioName() { var u = g.navigator.userAgent; return /iPhone|iPad/.test(u) || (/Macintosh/.test(u) && g.navigator.maxTouchPoints > 1) ? 'الوجه أو البصمة (Face ID / Touch ID)' : /Macintosh/.test(u) ? 'البصمة (Touch ID)' : /Windows/.test(u) ? 'الوجه أو البصمة (Windows Hello)' : 'البصمة أو الوجه'; }
  /* (seq 2793 · 2809 «مو موضوع اختياري، موضوع أساسي») الجهاز بيدعم وما تفعّلت ⇐ بتنطلب مرّة كلّ يوم لحدّ ما تتفعّل. ما في «لا» دايمة */
  function bioKey() { var d; try { d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Damascus' }); } catch (_) { d = new Date().toISOString().slice(0, 10); } return C.who() + '|' + d; }
  function bioLater() { try { g.localStorage.setItem('gmt_pin_bio_day', bioKey()); } catch (_) {} }
  async function bioOffer() {
    var e = C.get(), no = false; try { no = g.localStorage.getItem('gmt_pin_bio_day') === bioKey(); } catch (_) {}
    if (!e || e.bio || no || !g.GMTAsk || !await bioCan()) return false;
    if (!await g.GMTAsk.confirm('بدّك تفتح التطبيق ب' + bioName() + ' بدل ما تكتب الرمز؟ الرمز بيضلّ شغّال كمان.', { title: 'أسرع من الرمز', okText: 'فعّلها', cancelText: 'بعدين' })) { bioLater(); return false; }
    try { await bioAdd(C.get()); say('صارت شغّالة على هالجهاز'); return true; } catch (_) { bioLater(); say('ما تفعّلت. فيك تجرّب من «إعدادات الحساب»', 'warn'); return false; }
  }
  async function bioAdd(e) {
    var c = await g.navigator.credentials.create({ publicKey: { challenge: rnd(), rp: { name: 'General Media Tech' }, user: { id: new TextEncoder().encode(C.who()).slice(0, 64), name: C.name() || 'GMT', displayName: C.name() || 'GMT' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'discouraged', requireResidentKey: false, userVerification: 'required' }, timeout: 60000, attestation: 'none' } });
    e.bio = b64(c.rawId); C.put(e);
  }
  async function bioAsk(e) {
    var r = await g.navigator.credentials.get({ publicKey: { challenge: rnd(), allowCredentials: [{ type: 'public-key', id: un64(e.bio), transports: ['internal'] }], userVerification: 'required', hints: ['client-device'], timeout: 60000 } });
    return !!r && b64(r.rawId) === e.bio && (new Uint8Array(r.response.authenticatorData)[32] & 4) === 4;
  }
  /* ── شاشة القفل ── */
  var SVG_DEL = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>';
  var SVG_BIO = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5.5 7.5A8 8 0 0 1 18.500 7.500M4 12a8 8 0 0 1 .4-2.500M20 12v2.500M8 19.500c-.7-1.800-1-4-1-6.500a5 5 0 0 1 10 0v2.500c0 1.200.1 2.200.4 3.200M12 12.500v3c0 2 .3 3.700.9 5.200"/></svg>';
  var LK = '#gmt-pin-lock{border-top:4px solid #D5001C}#gmt-pin-lock .lk{width:100%;max-width:320px;margin:auto;text-align:center;font-family:inherit;color:#111418}' +
    '#gmt-pin-lock .lk-logo{display:block;width:176px;height:176px;object-fit:contain;margin:-14px auto -4px}#gmt-pin-lock .lk-hi{font-size:21px;font-weight:900;line-height:1.4}#gmt-pin-lock .lk-line{display:block;width:44px;height:3px;border-radius:3px;background:#D5001C;margin:8px auto}' +
    '#gmt-pin-lock .lk-sub{font-size:15px;color:#4b5563}#gmt-pin-lock .lk-dots{height:46px;display:flex;align-items:center;justify-content:center}#gmt-pin-lock .lk-dots i{width:16px;height:16px;border-radius:50%;box-sizing:border-box;border:2px solid #9ca3af;margin:0 10px;transition:transform .12s}#gmt-pin-lock .lk-dots i.on{background:#D5001C;border-color:#D5001C;transform:scale(1.15)}' +
    '#gmt-pin-lock .lk-err{min-height:24px;font-size:14px;font-weight:700;color:#b91c1c}#gmt-pin-lock .lk-pad{width:264px;margin:4px auto 0;display:flex;flex-wrap:wrap;justify-content:space-between}#gmt-pin-lock .lk-pad>*{width:72px;height:72px;margin:0 0 12px;flex:none}' +
    '#gmt-pin-lock .lk-k{padding:0;border:0;border-radius:50%;background:#f1f3f5;color:#111418;font:inherit;font-size:28px;font-weight:700;line-height:72px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .12s,color .12s}#gmt-pin-lock .lk-k:active{background:#D5001C;color:#fff}#gmt-pin-lock .lk-del{background:none;color:#4b5563}#gmt-pin-lock .lk-del svg{vertical-align:middle}' +
    '#gmt-pin-lock .lk-b{width:100%;min-height:52px;padding:0 14px;border:0;border-radius:14px;background:#D5001C;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer;margin-top:6px}#gmt-pin-lock .lk-bio{display:flex;align-items:center;justify-content:center}#gmt-pin-lock .lk-bio svg{flex:none;margin-left:10px}' +
    '#gmt-pin-lock .lk-ft{display:flex;justify-content:space-between;margin-top:8px}#gmt-pin-lock .lk-l{min-height:46px;padding:0 8px;background:none;border:0;color:#374151;font:inherit;font-size:15px;font-weight:700;cursor:pointer}#gmt-pin-lock .lk-t{font-size:14px;line-height:1.8;color:#374151}#gmt-pin-lock .lk-in{width:100%;box-sizing:border-box;min-height:48px;font-size:16px;border-radius:12px;border:1px solid #9ca3af;padding:0 12px;margin:6px 0;color:#111418;background:#fff}' +
    '#gmt-pin-lock button:focus-visible,#gmt-pin-lock input:focus-visible{outline:3px solid #111418;outline-offset:2px}' +
    '@media (max-height:780px){#gmt-pin-lock .lk-logo{width:128px;height:128px;margin:-10px auto -4px}#gmt-pin-lock .lk-pad{width:240px}#gmt-pin-lock .lk-pad>*{width:62px;height:62px;margin-bottom:10px}#gmt-pin-lock .lk-k{font-size:25px;line-height:62px}#gmt-pin-lock .lk-dots{height:38px}}' +
    '@media (max-height:660px){#gmt-pin-lock .lk-logo{width:88px;height:88px;margin:-8px auto -4px}#gmt-pin-lock .lk-hi{font-size:18px}#gmt-pin-lock .lk-line{margin:4px auto}#gmt-pin-lock .lk-dots{height:28px}#gmt-pin-lock .lk-err{min-height:20px}#gmt-pin-lock .lk-pad{width:200px}#gmt-pin-lock .lk-pad>*{width:52px;height:52px;margin-bottom:6px}#gmt-pin-lock .lk-k{font-size:22px;line-height:52px}#gmt-pin-lock .lk-b{min-height:46px}#gmt-pin-lock .lk-ft{margin-top:2px}}' +
    '@media (min-width:700px) and (min-height:661px){#gmt-pin-lock .lk{border:1px solid #e5e7eb;border-radius:22px;padding:20px 34px 14px;box-shadow:0 18px 50px rgba(17,20,24,.10)}}';
  function tries() { try { return JSON.parse(g.localStorage.getItem('gmt_pin_try') || '{}') || {}; } catch (_) { return {}; } }
  function setTries(o) { try { g.localStorage.setItem('gmt_pin_try', JSON.stringify(o)); } catch (_) {} }
  function opened() { setTries({}); doc.removeEventListener('visibilitychange', onVis); g.removeEventListener('keydown', onKey, true); g.removeEventListener('keypress', eat, true); g.removeEventListener('keyup', eat, true); doc.documentElement.classList.remove('gmt-pin-on', 'gmt-pin-ask'); doc.removeEventListener('pointerdown', ask, true); if (ov) { ov.remove(); ov = null; } C.opened(); }
  function eat(e) { if (ov && !ov.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }
  /* (HOME-F14 · المالك seq 2856 «يظهر الانترو … وخلّي فوراً تطلع البصمة») الانترو فوق القفل لحدّ ما يفتح بالبصمة. لغاها أو ما عنده بصمة وخلص الانترو أو لمس الشاشة ⇒ شاشة الرمز */
  function intro() { return doc.querySelector('#gmt-lock-cine,#gmt-intro,#gmt-first-splash[data-boot]'); }
  function cineEnd() { var h = doc.getElementById('gmt-lock-cine'); if (h) h._end(); }   /* (HOME-F17) بدّه الرمز أو لمس الشاشة ⇐ الإنترو بيروح فوراً · بصمة صحيحة ⇐ بيكمّل للآخر (اللمس بيسكّره) */
  function ask() { cineEnd(); if (ov) doc.documentElement.classList.add('gmt-pin-ask'); doc.removeEventListener('pointerdown', ask, true); }
  /* (seq 2866 «البصمة كأنّها من داخل الشاشة») نافذة البصمة بيرسمها الجهاز وما فينا نغيّرها ⇐ منجهّزلها مكانها: الأرقام بتختفي، واللوغو والترحيب بالنصّ الفوقاني،
     فما بتغطّي شي. لغاها أو ما زبطت ⇐ الأرقام بترجع */
  var LKB = '#gmt-pin-lock.lk-wait{align-items:flex-start!important;overflow:hidden!important}#gmt-pin-lock.lk-wait .lk-pad,#gmt-pin-lock.lk-wait .lk-dots,#gmt-pin-lock.lk-wait .lk-err,#gmt-pin-lock.lk-wait .lk-ft,#gmt-pin-lock.lk-wait [data-p-bio]{display:none!important}#gmt-pin-lock.lk-wait .lk{margin:0 auto;padding-top:8vh}';
  /* (seq 2881) اللي مجهّز قفله من قبل: مرّة وحدة منطلب إذن «شاشة الجهاز» */
  function scrOffer() {
    var K = 'gmt_pin_scr_ask'; try { if (g.localStorage.getItem(K)) return; } catch (_) { return; }
    if (C.how() !== 'screen' || C.busy() || doc.getElementById('gmt-pin-set')) return;
    if (!(C.get() || {}).done) return;
    Promise.all([C.scr.state(), bioCan()]).then(function (r) { if (r[0] !== 'prompt' || (r[1] && !(C.get() || {}).bio) || ov || C.busy()) return;   /* البصمة أوّل */ g.localStorage.setItem(K, '1'); settings(); });
  }
  function lock() {
    if (ov) return; var e = C.get(); if (!e) { opened(); return; }
    var can = false, pin = '', last = 0, fast = 0, busy = false, tick = 0;
    ov = doc.createElement('div'); ov.id = 'gmt-pin-lock'; ov.dir = 'rtl';
    g.GMTUI.cover(ov, 'z-index:2147483600;visibility:visible;background:#fff;color:#111418;display:flex;align-items:center;justify-content:center;overflow:auto;padding:16px;box-sizing:border-box');
    ov._gmtBack = function () { return true; }; ov._gmtClose = function () {};
    /* (HOME-F13 · المالك seq 2853 «مو حلوة ولأنها ضمن الهوية البصرية») أبيض · أحمر GMT · اللوغو · خطّ أحمر رفيع — الستايل كلّه هون، والمنطق ما تغيّر */
    if (!doc.getElementById('gmt-pin-lk')) { var st = doc.createElement('style'); st.id = 'gmt-pin-lk'; st.textContent = LK + LKB; doc.head.appendChild(st); }
    ov.innerHTML = '<div class="lk" role="dialog" aria-label="رمز فتح التطبيق"><img class="lk-logo" src="logo.jpg" alt="General Media Tech" width="150" height="150"><div class="lk-hi">أهلاً ' + esc(C.name()) + '</div><i class="lk-line"></i><div class="lk-sub">اكتب رمز الفتح</div>' +
      '<div class="lk-dots" data-p-dots aria-live="polite"></div><div class="lk-err" data-p-err role="alert"></div>' +
      '<div class="lk-pad" dir="ltr">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" class="lk-k" data-p-n="' + n + '">' + n + '</button>'; }).join('') +
      '<span></span><button type="button" class="lk-k" data-p-n="0">0</button><button type="button" class="lk-k lk-del" data-p-del aria-label="امسح رقم">' + SVG_DEL + '</button></div>' +
      '<div data-p-bio></div><div class="lk-ft"><button type="button" class="lk-l" data-p-forgot>نسيت الرمز</button><button type="button" class="lk-l" data-p-other>حساب آخر</button></div><div data-p-pw></div></div>';
    var q = function (s) { return ov && ov.querySelector(s); };
    function dots() { var d = q('[data-p-dots]'); if (d) d.innerHTML = [0, 1, 2, 3].map(function (i) { return '<i' + (i < pin.length ? ' class="on"' : '') + '></i>'; }).join(''); }
    function err(t) { var x = q('[data-p-err]'); if (x) x.textContent = t || ''; }
    function wait() { var s = Math.ceil(((tries().until || 0) - Date.now()) / 1000); if (s > 60) { setTries({ n: 0, until: Date.now() + 60000 }); s = 60; } if (s > 0) { err('غلطت ٥ مرّات. استنّى ' + s + ' ثانية'); clearTimeout(tick); tick = setTimeout(wait, 1000); return true; } if (tick) { tick = 0; err(''); } return false; }
    function add(n) { ask(); if (busy || wait() || pin.length >= 4) return; pin += n; err(''); dots(); if (pin.length === 4) go(); }   /* (seq 2776 «حصراً أربع أرقام») الرابع بيفتح لحاله */
    function byPin() { setTimeout(scrOffer, 2500); opened(); setTimeout(function () { if (!C.busy()) bioOffer().catch(function () {}); }, 700); }
    function go() { if (wait() || pin.length < 4) return; if (sha(e.salt + pin) === e.hash) return byPin(); pin = ''; dots(); var t = tries(), n = (t.n || 0) + 1; if (n >= 5) { setTries({ n: 0, until: Date.now() + 60000 }); wait(); } else { setTries({ n: n }); err('الرمز غلط'); } }
    /* (المالك 25 ك1 «البصمة والوجه تلقائيين … اذا شافته لحالها بتفتح») بينطلب لحاله: أوّل ما يطلع القفل، وكلّ ما ترجع للتطبيق.
       إذا المتصفّح بدّه لمسة أوّل (آيفون أحياناً) ⇐ أيّ لمسة على الشاشة برّا الأرقام بتكفي */
    function auto() { if (ov && can && !pin && doc.visibilityState === 'visible') bio(); }
    onVis = function () { setTimeout(auto, 250); };
    function waitUi(on) { if (!ov) return; ov.classList.toggle('lk-wait', !!on); var x = q('.lk-sub'); if (x) x.textContent = on ? 'افتح ببصمتك أو وجهك' : 'اكتب رمز الفتح'; }
    async function bio() { if (busy) return; busy = true; waitUi(true); try { if (await bioAsk(e)) { opened(); setTimeout(scrOffer, 1500); return; } } catch (_) { /* لغى أو ما زبطت ⇐ الرمز موجود */ } busy = false; waitUi(false); ask(); }
    onKey = function (ev) {
      if (!ov) return; if (ov.contains(ev.target) && ev.target.tagName === 'INPUT') { ev.stopImmediatePropagation(); if (ev.key === 'Enter') { ev.preventDefault(); pw(); } return; }
      ev.stopImmediatePropagation(); if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.key === 'Tab') return;
      var now = ev.timeStamp || Date.now(), gap = now - last; last = now;
      if (ov.contains(ev.target) && ev.target.tagName === 'BUTTON' && (ev.key === 'Enter' || ev.key === ' ') && gap > 60) return;
      ev.preventDefault(); if (gap < 40) { if (!fast) { pin = ''; dots(); } fast = now; return; }   /* قارئ الباركود: المسحة وقت القفل بتنهمل */
      if (fast && now - fast < 300) return; fast = 0;
      if (/^[0-9]$/.test(ev.key)) { var at = last; setTimeout(function () { if (last === at && ov) add(ev.key); }, 45); } else if (ev.key === 'Backspace') { pin = pin.slice(0, -1); dots(); } else if (ev.key === 'Enter') { /* الرابع بيفتح لحاله */ }
    };
    async function pw() {
      var i = q('[data-p-in]'); if (!i || busy) return; if (!i.value) { err('اكتب كلمة سرّ حسابك'); return; } busy = true; err('لحظة…');
      try { if (await g.GMTPw.check({ id: C.id() }, i.value)) { busy = false; opened(); say('انفتح. فيك تغيّر رمزك من «إعدادات الحساب»'); return; } err('كلمة السرّ غلط'); } catch (_) { err('النت مقطوع. اكتب الرمز، أو اطلبه من الإدارة'); } busy = false;
    }
    ov.onclick = function (ev) {
      var t = ev.target.closest('button'); if (!t) { if (can && ev.target.tagName !== 'INPUT') bio(); return; } var A = function (k) { return t.hasAttribute(k); };
      if (A('data-p-n')) add(t.getAttribute('data-p-n')); else if (A('data-p-del')) { pin = pin.slice(0, -1); dots(); }
      else if (A('data-p-bio-go')) bio(); else if (A('data-p-pwgo')) pw();
      else if (A('data-p-other')) { C.stop(); try { g.GMTAccount.saved.leave(); } catch (_) {} g.location.href = 'home.html'; }
      else if (A('data-p-forgot')) {
        if (!C.id()) { q('[data-p-pw]').innerHTML = '<div class="lk-t">اكبس «حساب آخر» وادخل بكلمة سرّ الإدارة، وبعدها حطّ رمز جديد.</div>'; return; }
        q('[data-p-pw]').innerHTML = '<div class="lk-t">اطلب رمزك من الإدارة، أو افتح بكلمة سرّ حسابك:</div><input data-p-in type="password" autocomplete="current-password" aria-label="كلمة سرّ الحساب" class="lk-in"><button type="button" class="lk-b" data-p-pwgo>افتح بكلمة السرّ</button>'; q('[data-p-in]').focus();
      }
    };
    g.addEventListener('keydown', onKey, true); g.addEventListener('keypress', eat, true); g.addEventListener('keyup', eat, true); doc.addEventListener('visibilitychange', onVis);
    doc.body.appendChild(ov); try { doc.activeElement && doc.activeElement.blur(); } catch (_) {} dots(); wait();
    if (!intro()) ask(); else { doc.addEventListener('pointerdown', ask, true); if (!e.bio) setTimeout(ask, Math.max(0, ((g.GMTCine && g.GMTCine.END) || 4300) - (intro()._t0 ? Date.now() - intro()._t0 : g.performance.now()))); }
    if (e.bio && doc.visibilityState === 'visible') waitUi(true);   /* من أوّل لحظة، بلا ما ترفّ الأرقام */
    if (e.bio) bioCan().then(function (y) { if (!ov) return; if (!y) { waitUi(false); ask(); return; } q('[data-p-bio]').innerHTML = '<button type="button" class="lk-b lk-bio" data-p-bio-go>' + SVG_BIO + '<span>افتح ب' + bioName() + '</span></button>'; can = true; auto(); });
    /* الأدمن شال الرمز أو تغيّر من جهاز تاني ⇐ بناخد الجديد */
    C.sync(true).then(function () { if (!ov) return; var n = C.get(); if (!n) opened(); else e = n; }).catch(function () {});
  }
  /* ── الإعدادات ── */
  function settings(o) {
    o = o || {}; if (doc.getElementById('gmt-pin-set')) return; var w = doc.createElement('div'); w.id = 'gmt-pin-set'; w.dir = 'rtl';
    g.GMTUI.cover(w, 'z-index:10080;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto;box-sizing:border-box'); if (o.must) { w._gmtBack = function () { return true; }; w._gmtClose = function () {}; }
    var F = 'width:100%;box-sizing:border-box;font-size:20px;min-height:48px;letter-spacing:6px;text-align:center;border:1px solid #94a3b8;border-radius:12px;margin-top:4px', B0 = 'width:100%;min-height:48px;margin-top:8px;border-radius:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer;', B = B0 + 'background:#fff;color:#0f172a;border:1px solid #cbd5e1', BP = B0 + 'background:#b91c1c;color:#fff;border:1px solid #b91c1c', busy = false;
    var HOW = [['screen', 'لمّا تنقفل شاشة الجهاز', 'موبايل أو لابتوب أو آيباد'], ['leave', 'كلّ ما طلعت من التطبيق أو سكّرته', 'كلّ ما رجعت له بيطلب البصمة أو الرمز'], ['day', 'مرّة وحدة بالنهار', 'أوّل ما تفتحه كلّ يوم'], ['idle', 'إذا انترك بالخلفية أو بلا لمس', 'بعد المدّة اللي بتختارها']];
    function hows() { if (C.noLock && C.noLock()) return ''; var h = C.how(); return '<div role="radiogroup" aria-label="إيمت بيقفل؟" style="margin-top:12px"><b style="font-size:14px">إيمت بيقفل؟</b>' + HOW.map(function (x) { return '<label style="display:flex;align-items:center;min-height:52px;padding:6px 10px;margin-top:6px;border:1px solid ' + (h === x[0] ? '#1d4ed8;background:#eff6ff' : '#cbd5e1') + ';border-radius:12px;cursor:pointer"><input type="radio" name="gmt-pin-how" data-s-how="' + x[0] + '"' + (h === x[0] ? ' checked' : '') + ' style="width:20px;height:20px;margin:0;flex:none"><span style="margin-inline-start:10px;line-height:1.5"><b style="display:block;font-size:14px">' + x[1] + '</b><small style="font-size:12px;color:#526077">' + x[2] + '</small></span></label>'; }).join('') +
      (h === 'idle' ? '<select data-s-idle aria-label="المدّة" class="u-field" style="width:100%;font-size:16px;min-height:46px;margin-top:8px;border:1px solid #94a3b8;border-radius:12px;padding:0 10px;box-sizing:border-box">' + [[5, '٥ دقايق'], [15, 'ربع ساعة'], [30, 'نصّ ساعة'], [60, 'ساعة']].map(function (x) { return '<option value="' + x[0] + '"' + (C.idle() === x[0] ? ' selected' : '') + '>بعد ' + x[1] + '</option>'; }).join('') + '</select>' : '') + (h === 'screen' ? '<div data-s-scr></div>' : '') + '<div style="font-size:12px;color:#526077;margin-top:6px">' + (h === 'screen' ? 'القفل بيغطّي الشاشة بس، والشغل المفتوح بيضلّ مكانه.' : 'وإذا في بيعة أو جرد مفتوح بينطر شوي قبل ما يقفل.') + '</div></div>'; }
    /* التجهيز (HOME-F11): رمز ⇐ بصمة/وجه إذا الجهاز بيدعم ⇐ إيمت بيقفل. كلّ مرّة شي واحد */
    var step = C.get() ? 'bio' : 'pin', can = false, miss = false;   /* miss: جرّب البصمة وما زبطت ⇐ بيطلعله «كمّل بالرمز» حتى ما يوقف شغله */
    function go(st) { step = st; if (st === 'bio') { bioCan().then(function (y) { can = y; if (!y || (C.get() || {}).bio) step = 'how'; paint(); }); return; } paint(); }
    function paint(edit) {
      var e = C.get(), ed = o.must ? step === 'pin' || !e : edit || !e, T = 'font-size:14px;line-height:1.8;color:#475569;margin:6px 0 10px';
      var h = '<div role="dialog" aria-label="رمز فتح التطبيق" style="background:#fff;color:#0f172a;border-radius:16px;padding:16px;max-width:400px;width:100%;box-sizing:border-box;font-family:inherit;margin:auto"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">' + (!o.must ? 'البصمة · الوجه · رمز الفتح' : ed ? 'حطّ رمز لفتح التطبيق' : step === 'bio' ? 'أسرع من الرمز' : 'آخر شي') + '</b>' + (o.must ? '' : '<button type="button" class="u-btn" data-gmt-close aria-label="إغلاق" style="min-width:44px;min-height:44px;border:0;background:none;font-size:18px;cursor:pointer">✕</button>') + '</div>', E = '<div data-s-err role="alert" style="color:#b91c1c;font-size:13px;font-weight:700;min-height:24px;padding-top:6px"></div>';
      if (ed) h += '<div style="' + T + '">بتفتح فيه التطبيق على جهازك بس، وما إله علاقة بكلمة سرّ حسابك. إذا نسيته الإدارة بتعطيك ياه.</div><label style="font-size:14px;font-weight:800">الرمز (٤ أرقام)<input data-s-a type="password" inputmode="numeric" maxlength="4" autocomplete="off" class="u-field" style="' + F + '"></label><label style="font-size:14px;font-weight:800;display:block;margin-top:10px">أعده<input data-s-b type="password" inputmode="numeric" maxlength="4" autocomplete="off" class="u-field" style="' + F + '"></label>' + E + '<button type="button" class="u-btn u-btn--primary" data-s-save style="' + BP + '">احفظ الرمز</button><div data-s-net></div>';
      else if (o.must && step === 'bio') h += '<div style="' + T + '">فيك تفتح التطبيق ب' + bioName() + ' بلا ما تكتب الرمز. الرمز بيضلّ شغّال كمان.</div>' + E + '<button type="button" class="u-btn u-btn--primary" data-s-bio-on style="' + BP + '">فعّل ' + bioName() + '</button>' + (miss ? '<button type="button" class="u-btn" data-s-skip style="' + B + '">كمّل بالرمز اليوم</button>' : '');
      else if (o.must) h += '<div style="' + T + '">الرمز شغّال على هالجهاز. فيك تغيّر أيّ شي بعدين من «إعدادات الحساب».</div>' + hows() + '<button type="button" class="u-btn u-btn--primary" data-s-done style="' + BP + '">تمام</button>';
      else h += C.noLock && C.noLock() ? '<div style="background:#fff7ed;color:#7c2d12;border-radius:10px;padding:10px 12px;font-weight:800;font-size:14px;margin-top:8px">القفل موقّف على هالجهاز</div>' : '<div style="' + T + '">بيقفل الشاشة بس، وما إله علاقة بكلمة سرّ حسابك. إذا نسيته الإدارة بتعطيك ياه.</div><div style="background:#dcfce7;color:#14532d;border-radius:10px;padding:10px 12px;font-weight:800;font-size:14px">الرمز شغّال على هالجهاز</div><div data-s-bio></div>' + hows() + '<button type="button" class="u-btn u-btn--primary" data-s-lock style="' + BP + '">اقفل هلّق</button><button type="button" class="u-btn" data-s-edit style="' + B + '">غيّر الرمز</button>' + E;
      if (C.canNoLock && C.canNoLock() && (!ed || o.must)) h += '<button type="button" class="u-btn" data-s-nolock style="' + B + '">' + (C.noLock() ? 'رجّع القفل' : 'بلا قفل على هالجهاز') + '</button><div style="font-size:12px;line-height:1.7;color:#526077;margin-top:4px">' + (C.noLock() ? 'القفل موقّف: مين ما مسك الجهاز بيفتح النقطة.' : 'بيفتح فوراً بلا بصمة ولا رمز. مين ما مسك الجهاز بيفتح النقطة. فيك ترجّعه وقت ما بدّك.') + '</div>';
      w.innerHTML = h + '</div>';
      var s = w.querySelector('[data-s-idle]'); if (s) s.onchange = function () { C.idle(+s.value); say('انحفظ'); };
      [].forEach.call(w.querySelectorAll('[data-s-how]'), function (r) { r.onchange = function () { C.how(r.getAttribute('data-s-how')); if (!o.must) { C.done(); say('انحفظ'); } paint(); var c = w.querySelector('[data-s-how]:checked'); if (c) c.focus(); }; });
      var sc = w.querySelector('[data-s-scr]'); if (sc) C.scr.state().then(function (x) {
        sc.innerHTML = x === 'granted' ? '' : '<div style="font-size:13px;line-height:1.7;color:#334155;margin-top:8px">' + (x === 'prompt' ? 'حتى يعرف إيمت انقفلت شاشتك بالظبط، وافق على السؤال اللي بيطلعلك.' : 'هالجهاز ما بيخبّر التطبيق إيمت انقفلت شاشته، فبيقفل إذا غبت عنه أكتر من دقيقة.') + '</div>' + (x === 'prompt' ? '<button type="button" class="u-btn" data-s-scr-on style="' + B + '">اسمحله</button>' : '');
      });
      if (ed) setTimeout(function () { var a = w.querySelector('[data-s-a]'); if (a) a.focus(); }, 60);
      else if (!o.must) bioCan().then(function (y) { var x = w.querySelector('[data-s-bio]'); if (y && x) x.innerHTML = '<button type="button" class="u-btn" data-s-bio-' + (e.bio ? 'off' : 'on') + ' style="' + B + '">' + (e.bio ? 'وقّف ' : 'فعّل ') + bioName() + '</button>'; });
    }
    function err(t) { var x = w.querySelector('[data-s-err]'); if (x) x.textContent = t; }
    function later() { var x = w.querySelector('[data-s-net]'); if (o.must && x) x.innerHTML = '<button type="button" class="u-btn" data-s-later style="' + B + '">كمّل شغلك، وبينطلب بعدين</button>'; }   /* ما انحفظ ⇐ الشغل ما بيوقف */
    async function save(p) {
      if (busy) return; busy = true; err('لحظة…');
      try { var r = await C.rpc('gmt_pin_set', { p_pin: p }); busy = false; if (C.noLock) C.noLock(false); C.take(r); C.opened(); say('انحفظ الرمز'); if (o.must) go('bio'); else { C.done(); paint(); bioOffer().then(function (y) { if (y && w.isConnected) paint(); }).catch(function () {}); } }
      catch (e) { busy = false; if (/GMT_LOGIN/.test(e.message)) { err('أكّد كلمة سرّ حسابك مرّة وحدة، وبعدها احفظ'); if (!C.login(function () { save(p); })) { err('ادخل على حسابك من جديد وجرّب'); later(); } } else { err(e.net ? 'لازم نت لحفظ الرمز' : e.message); later(); } }
    }
    w.onclick = async function (ev) {
      var t = ev.target.closest('button'); if (!t || busy) return; var A = function (k) { return t.hasAttribute(k); };
      if (A('data-gmt-close')) w.remove(); else if (A('data-s-nolock')) { var nl = !C.noLock(); C.noLock(nl); say(nl ? 'صار يفتح بلا قفل على هالجهاز' : 'رجع القفل'); if (nl && o.must) { w.remove(); return; } if (!nl && !C.get()) { w.remove(); settings({ must: true }); return; } paint(); } else if (A('data-s-edit')) paint(true); else if (A('data-s-lock')) { w.remove(); C.lockNow(); }
      else if (A('data-s-save')) { var a = w.querySelector('[data-s-a]').value.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }), b = w.querySelector('[data-s-b]').value.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }); if (!/^[0-9]{4}$/.test(a)) err('الرمز ٤ أرقام بالتمام'); else if (a !== b) err('الرمزين مو متل بعض'); else if (/^(\d)\1+$/.test(a) || '0123456789'.indexOf(a) >= 0) err('سهل كتير، اختار غيره'); else save(a); }
      else if (A('data-s-scr-on')) { if (await C.scr.allow()) say('تمام. بيقفل لمّا تنقفل شاشة الجهاز'); paint(); } else if (A('data-s-later')) w.remove(); else if (A('data-s-skip')) { bioLater(); go('how'); }
      else if (A('data-s-done')) { if (C.how() === 'screen') { try { g.localStorage.setItem('gmt_pin_scr_ask', '1'); } catch (_) {} C.scr.allow(); } C.done(); w.remove(); say('تمام. قفل التطبيق جاهز على هالجهاز'); }
      else if (A('data-s-bio-on')) { var bb = w.querySelector('[data-s-bio-on]'), bt = bb.textContent; if (bb.disabled) return; bb.disabled = true; bb.textContent = 'عم نستنّى جهازك…'; try { var e = C.get(); await bioAdd(e); say('صارت شغّالة على هالجهاز'); if (o.must) go('how'); else paint(); } catch (_) { if (o.must && !miss) { miss = true; paint(); } else { bb.disabled = false; bb.textContent = bt; } err('ما تفعّلت. جرّب مرّة تانية، والرمز بيضلّ شغّال'); } } else if (A('data-s-bio-off')) { var x = C.get(); delete x.bio; C.put(x); paint(); }
    };
    doc.body.appendChild(w); if (o.must && step === 'bio') go('bio'); else paint();
  }
  g.GMTPin = { cleared: function () { if (ov) opened(); }, lock: lock, settings: settings, _sha: sha };
})(window);
