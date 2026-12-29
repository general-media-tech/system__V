/* ═════════════════════════════════════════════════════════════════════
   gmt-mic.js — كتابة وبحث بالصوت بكلّ خانة (SH-F50 · المالك seq 2600: «في كل مكان فيه بحث فيه ايضا البحث في الصوت … بكل مكان في كتابه حتى في المتجر»)
     • كلّ خانة كتابة (بحث · اسم · عنوان · ملاحظة · هاتف): أيقونة ميكروفون ظاهرة دايماً بطرفها (SH-F70 · seq 2701 «كل ما كان فيه كتابه حط فيه اشاره الميكروفون»).
     • خانة ضيّقة (أقلّ من ١٥٠px) ⇒ الأيقونة ما بتغطّي الكتابة: الزرّ بيطلع لمّا تكبس عليها.
     • الكلام بينكتب مباشرة بالخانة وإنت عم تحكي · كبسة تانية بتوقّف · بالملاحظات بيكمّل من مكان المؤشّر وما بيمحي المكتوب.
   التعرّف من المتصفّح نفسه (كروم/أندرويد/سفاري) — بلا خادم وبلا كلفة. متصفّح ما بيدعمه ⇒ ما بيطلع شي.
   ما بيطلع على: كلمات السرّ · الأرقام والمبالغ · التواريخ · الباركود والسيريال والروابط · خانة عليها data-no-mic.
   GMTMic.start(el) · GMTMic.stop() · GMTMic.can(el)
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  var doc = g.document, SR = g.SpeechRecognition || g.webkitSpeechRecognition;
  if (!doc || g.GMTMic || !SR) return;
  var path = ''; try { path = decodeURIComponent(location.pathname); } catch (_) {}
  var PUB = /\/(store|site|search|track_order|hiring|guarantee|deal|أماكن_الوصول|ابق_على_اطلاع)\.html$/.test(path);
  var T = PUB
    ? { b: 'الكتابة بالصوت', on: 'نستمع إليكم… تفضّلوا بالتحدّث', deny: 'يُرجى السماح للمتصفّح باستخدام الميكروفون', net: 'تعذّر التعرّف على الصوت، يُرجى التحقّق من الاتصال والمحاولة مجدّداً', none: 'لم يُسمع أيّ صوت، يُرجى المحاولة مجدّداً', no: 'الكتابة بالصوت غير متاحة هنا، ويمكن استخدام ميكروفون لوحة المفاتيح' }
    : { b: 'اكتب بصوتك', on: 'عم اسمعك… احكي', deny: 'اسمح للمتصفّح يستعمل الميكروفون من إعدادات الموقع', net: 'ما قدرت اسمع — تأكّد من النت وجرّب مرّة تانية', none: 'ما سمعت شي — جرّب مرّة تانية', no: 'الكتابة بالصوت مو متاحة هون — استعمل ميكروفون الكيبورد' };
  var SEARCH = /بحث|ابحث|🔍|🔎|search/i, CODE = /barcode|serial|imei|\bpin\b|otp|token|api.?key|password|tracking|باركود|سيريال|تتب[ّ]?ع|كلمة السر|كلمة المرور|مفتاح|رابط|https?:|كوبون|coupon/i;
  var HINT = 'input:not([type]),input[type="text"],input[type="search"],input[type="tel"],textarea';
  var ICON = '<path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15Z"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/>';
  function svg(c, s) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON + '</svg>'; }
  function isSearch(el) { return el.type === 'search' || el.getAttribute('inputmode') === 'search' || SEARCH.test((el.placeholder || '') + ' ' + (el.id || '')); }
  function can(el) {
    if (!el || el.nodeType !== 1 || el.disabled || el.readOnly || el.hasAttribute('data-no-mic') || el.closest('[data-no-mic]')) return false;
    if (el.tagName === 'TEXTAREA') return el.getAttribute('dir') !== 'ltr';
    if (el.tagName !== 'INPUT' || !/^(text|search|tel)$/.test(el.type) || /one-time-code|password/.test(el.autocomplete || '')) return false;
    if (/^(numeric|decimal|none|url|email)$/.test(el.getAttribute('inputmode') || '')) return el.type === 'tel';
    return isSearch(el) || el.type === 'tel' || !CODE.test([el.placeholder, el.id, el.name, el.className, el.getAttribute('aria-label')].join(' '));
  }

  /* ── مكان الزرّ: طرف الخانة من جوّا، وإذا في زرّ تاني هناك (مسح · كاميرا) بيزيح جنبه ── */
  var off = new WeakMap();
  function rtl(el) { return getComputedStyle(el).direction === 'rtl'; }
  function spot(el) {
    var r = el.getBoundingClientRect(), left = rtl(el), ta = el.tagName === 'TEXTAREA', y = ta ? r.bottom - 21 : r.top + r.height / 2, k = off.get(el);
    if (k == null) {
      k = 0;
      if (doc.elementFromPoint(r.left + r.width / 2, y) === el) for (; k < 3; k++) { var h = doc.elementFromPoint(left ? r.left + 19 + k * 32 : r.right - 19 - k * 32, y); if (h === el || (h && h === btn)) break; }
      off.set(el, k);
    }
    return { x: left ? r.left + 19 + k * 32 : r.right - 19 - k * 32, y: y, k: k, left: left, r: r };
  }
  function pad(el, s) { try { el.style.setProperty(s.left ? 'padding-left' : 'padding-right', 38 + s.k * 32 + 'px', 'important'); } catch (_) {} }
  function decorate(el) {   /* أيقونة ثابتة بخانات البحث */
    if (el.__mic || !can(el)) return; var c = getComputedStyle(el), s = spot(el); var ta = el.tagName === 'TEXTAREA'; if (s.r.width < (isSearch(el) ? 100 : 150) || s.r.height < (ta ? 40 : 22)) return;
    el.__mic = 1; if (c.backgroundImage !== 'none') return;
    if (!ta) pad(el, s);
    var set = function (p, v) { el.style.setProperty(p, v, 'important'); };
    set('background-image', 'url("data:image/svg+xml,' + encodeURIComponent(svg('#64748b', 18)) + '")'); set('background-repeat', 'no-repeat'); set('background-size', '18px 18px');
    set('background-position', (s.left ? 'left ' : 'right ') + (10 + s.k * 32) + 'px ' + (ta ? 'bottom 12px' : 'center')); el.__micHint = 1;
  }
  var io = g.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); try { decorate(e.target); } catch (_) {} } }); }) : null;
  function scan(root) { if (!io || !root.querySelectorAll) return; if (root.matches && root.matches(HINT)) io.observe(root); [].forEach.call(root.querySelectorAll(HINT), function (el) { if (!el.__mic) io.observe(el); }); }

  /* ── الزرّ والفقاعة ── */
  var btn = null, tip = null, cur = null, tipT = 0;
  function ui() {
    if (btn) return;
    var st = doc.createElement('style'); st.textContent = '#gmt-mic{position:fixed;z-index:2147483000;width:32px;height:32px;margin:-16px 0 0 -16px;padding:0;border:0;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(15,18,25,.18);display:none;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '#gmt-mic::after{content:"";position:absolute;inset:-6px}#gmt-mic[aria-pressed=true]{background:#D5001C;animation:gmtMic 1.2s ease-in-out infinite}@keyframes gmtMic{50%{box-shadow:0 0 0 8px rgba(213,0,28,.18)}}@media(prefers-reduced-motion:reduce){#gmt-mic{animation:none!important}}' +
      '#gmt-mic-tip{position:fixed;z-index:2147483000;display:none;max-width:min(280px,86vw);background:#0f1219;color:#fff;border-radius:10px;padding:7px 11px;font:700 12.5px Cairo,Tahoma,sans-serif;direction:rtl;pointer-events:none}'; doc.head.appendChild(st);
    btn = doc.createElement('button'); btn.type = 'button'; btn.id = 'gmt-mic'; btn.tabIndex = -1; btn.title = T.b; btn.setAttribute('aria-label', T.b); btn.setAttribute('aria-pressed', 'false'); btn.innerHTML = svg('#475569', 18);
    tip = doc.createElement('div'); tip.id = 'gmt-mic-tip'; tip.setAttribute('role', 'status');
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); });   /* التركيز بيضلّ بالخانة */
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (Date.now() - byHint < 400) return; toggle(cur); });
    doc.body.appendChild(btn); doc.body.appendChild(tip);
  }
  function place() {
    if (!btn || !cur) return; if (!cur.isConnected) { hide(); return; }
    var s = spot(cur); if (s.r.width < 90 || s.y < 0 || s.y > g.innerHeight || !s.r.height) { btn.style.display = 'none'; return; }
    var z = Math.min(32, Math.max(24, s.r.height - 6)); btn.style.width = btn.style.height = z + 'px'; btn.style.margin = '-' + z / 2 + 'px 0 0 -' + z / 2 + 'px';
    btn.style.left = s.x + 'px'; btn.style.top = s.y + 'px'; btn.style.display = 'flex';
    if (tip.style.display !== 'none') { var w = tip.offsetWidth, below = s.r.top < 46; tip.style.left = Math.max(6, Math.min(g.innerWidth - w - 6, s.r.left + s.r.width / 2 - w / 2)) + 'px'; tip.style.top = (below ? s.r.bottom + 6 : s.r.top - tip.offsetHeight - 6) + 'px'; }
  }
  function show(el) { ui(); if (cur !== el) { cur = el; } var s = spot(el); if (el.tagName !== 'TEXTAREA') pad(el, s); place(); }
  function hide() { if (rec) return; cur = null; if (btn) btn.style.display = 'none'; }
  function say(t, ms) { ui(); clearTimeout(tipT); tip.textContent = t; tip.style.display = 'block'; place(); if (ms) tipT = setTimeout(function () { tip.style.display = 'none'; }, ms); }
  function paint(on) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.innerHTML = svg(on ? '#fff' : '#475569', 18); }

  /* ── الاستماع ── */
  var rec = null, lang = 'ar-SY', dead = false, byHint = 0;
  function put(el, v) {
    if (el.maxLength > 0) v = v.slice(0, el.maxLength);
    Object.getOwnPropertyDescriptor(el.tagName === 'TEXTAREA' ? g.HTMLTextAreaElement.prototype : g.HTMLInputElement.prototype, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function clean(el, t) {
    t = String(t || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\s+/g, ' ').trim();
    if (el.type === 'tel') return t.replace(/[^\d+]/g, '');
    return isSearch(el) && el.tagName === 'INPUT' ? t.replace(/[.،؟!?]+$/, '') : t;
  }
  function stop() { if (rec) try { rec.stop(); } catch (_) {} }
  function toggle(el) { if (rec) { stop(); return; } start(el); }
  function start(el) {
    if (!can(el)) return false; if (rec) { stop(); return false; } if (dead) { cur = el; say(T.no, 3500); return false; }
    var r; try { r = new SR(); } catch (_) { dead = true; cur = el; say(T.no, 3500); return false; }
    var whole = el.tagName === 'INPUT' && (isSearch(el) || el.type === 'tel'), old = el.value, a = old.length, b = old.length, heard = '', err = '';
    try { if (!whole && el.selectionStart != null && doc.activeElement === el) { a = el.selectionStart; b = el.selectionEnd; } } catch (_) {}
    r.lang = lang; r.interimResults = true; r.maxAlternatives = 1; r.continuous = el.tagName === 'TEXTAREA';
    r.onresult = function (e) {
      var s = ''; for (var i = 0; i < e.results.length; i++) s += (s ? ' ' : '') + e.results[i][0].transcript;
      s = clean(el, s); if (!s || !el.isConnected) return; heard = s;
      if (whole) { put(el, s); return; }
      var p = old.slice(0, a), n = old.slice(b); p += p && !/\s$/.test(p) ? ' ' : ''; put(el, p + s + (n && !/^\s/.test(n) ? ' ' : '') + n); try { el.setSelectionRange((p + s).length, (p + s).length); } catch (_) {}
    };
    r.onerror = function (e) { err = (e && e.error) || 'x'; };
    r.onend = function () {
      if (rec !== r) return; rec = null; paint(false); clearTimeout(tipT); tip.style.display = 'none';
      if (err === 'language-not-supported' && lang === 'ar-SY') { lang = 'ar-SA'; start(el); return; }
      if (heard) { if (el.isConnected) el.dispatchEvent(new Event('change', { bubbles: true })); }
      else if (err === 'not-allowed') say(T.deny, 4000); else if (err === 'service-not-allowed') { dead = true; say(T.no, 4000); } else if (err === 'no-speech') say(T.none, 2600); else if (err && err !== 'aborted') say(T.net, 3500);
      if (doc.activeElement !== el) setTimeout(function () { if (!rec && doc.activeElement !== cur) hide(); }, err ? 4000 : 0);
    };
    rec = r; show(el); paint(true); say(T.on);
    try { r.start(); } catch (_) { rec = null; paint(false); tip.style.display = 'none'; return false; }
    return true;
  }

  /* ── الأحداث ── */
  doc.addEventListener('focusin', function (e) { if (rec) return; if (can(e.target)) show(e.target); else if (e.target !== btn) hide(); });
  doc.addEventListener('focusout', function () { setTimeout(function () { if (!rec && doc.activeElement !== cur) hide(); }, 120); });
  /* (HOME-F19 · المالك seq 2943 «حكيت بالمايك الخلفي وما انكتب بالأمامي») خانة هي بس باب لنافذة بحث (data-mic-to) ⇒ الكلام بيروح لخانة النافذة، مو للباب */
  function land(t) {
    var to = t.getAttribute('data-mic-to'), x = to && doc.querySelector(to);
    if (!x) { try { t.focus({ preventScroll: true }); } catch (_) {} x = to && doc.querySelector(to); }
    if (!x) return t; try { x.focus({ preventScroll: true }); } catch (_) {} return x;
  }
  var pend = null;
  function inZone(el, x, y) { var s = spot(el); return Math.abs(x - s.x) <= 19 && (el.tagName !== 'TEXTAREA' || Math.abs(y - s.y) <= 19); }
  doc.addEventListener('pointerdown', function (e) { var t = e.target; pend = t && t.__micHint && inZone(t, e.clientX, e.clientY) ? t : null; }, true);
  doc.addEventListener('pointerup', function (e) { var t = pend; pend = null; if (t && !rec && inZone(t, e.clientX, e.clientY)) { byHint = Date.now(); start(land(t)); } }, true);
  g.addEventListener('scroll', place, true); g.addEventListener('resize', function () { off = new WeakMap(); place(); });
  if (g.visualViewport) g.visualViewport.addEventListener('resize', place);
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); });
  function boot() {
    scan(doc);
    new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) scan(ms[i].addedNodes[j]); if (rec && cur && !cur.isConnected) stop(); }).observe(doc.body, { childList: true, subtree: true });
    if (can(doc.activeElement)) show(doc.activeElement);
  }
  if (doc.body && doc.readyState !== 'loading') boot(); else doc.addEventListener('DOMContentLoaded', boot);
  /* (HOME-F05) إذن المايك بس: بيبلّش وبيوقف فوراً، ولا كلمة بتنحفظ */
  function allow() {
    return new Promise(function (ok) {
      if (!SR) return ok(false); var r, done = function (v) { clearTimeout(t); ok(v); try { r.abort(); } catch (_) {} }, t = setTimeout(function () { done(false); }, 60000);
      try { r = new SR(); r.lang = lang; r.onaudiostart = function () { done(true); }; r.onerror = function (e) { done(!/not-allowed|service/.test((e && e.error) || '')); }; r.onend = function () { done(false); }; r.start(); } catch (_) { done(false); }
    });
  }
  g.GMTMic = { start: start, stop: stop, can: can, allow: allow };
})(typeof window !== 'undefined' ? window : this);
