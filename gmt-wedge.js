/* gmt-wedge.js — قارئ الباركود المربوط (USB · بلوتوث · 2.4G): مكان واحد بيفهمه بكلّ الشاشات (LNS-F41 · seq 2457 · 2580 · 2581)
   القارئ بيشتغل متل كيبورد سريع. المشاكل اللي كانت تضيّع الكود:
   ① الحروف الكبيرة: القارئ بيبعت Shift قبلها ⇒ كانت تمسح اللي انقرأ  ② كيبورد الجهاز عربي/ألماني ⇒ بتطلع حروف غلط  ③ البلوتوث أبطأ من السلك
   ④ قارئ بينهي بـTab مو Enter  ⑤ رموز QR فيها / : ؟
   GMTWedge.on(fn, {minLen})  ⇐ fn(code) مع كلّ مسحة   ·  GMTWedge.info()  ⇐ شو تعرّفنا عليه بهالجهاز
   جوّا خانة كتابة: بيصلّح الكود بمكانه وبيترك Enter لصاحب الخانة. ما بيلمس كلمات السرّ ولا النصّ الحرّ.
   (LNS-F46 · seq 2630/2636 «مجرد ما دقينا باركود لحاله ياخذ وين ما كنا») برّا الخانات المسحة ما بتضيع أبداً، بالترتيب:
     ① مين مسجّل بالصفحة: on(fn,{when}) — ترجيع false = «مو إلي»  ② النافذة المفتوحة: حدث gmt-scan (preventDefault = أخدتها) أو خانة الباركود فيها
     ③ خانة عليها data-wedge  ④ شبكة المسح (gmt-scancard.js): منتج · قطعة · أوردر · نقل · شحنة أوروبا · كفالة، حسب الصفحة والصلاحية.
   قارئ بلا Enter بالآخر ⇒ بنعرف إنّه خلّص من السكتة · أوامر إعداد القارئ (%%SpecCode…) ما بتنحسب منتج · آيباد: خانة مخفيّة بتلقط المسحة. */
(function (g) {
  'use strict';
  if (g.GMTWedge || !g.document) return;
  var doc = g.document, GAP = 160, cbs = (g.GMTWedgeQ || []).slice(), KEY = 'gmt_wedge_v1';
  /* المفتاح نفسه (e.code) ⇐ حرفه بالكيبورد الأمريكي — القارئ مضبوط عليه من المصنع */
  var US = { Minus: '-_', Equal: '=+', Slash: '/?', Period: '.>', Comma: ',<', Semicolon: ';:', Quote: '\'"', BracketLeft: '[{', BracketRight: ']}', Backslash: '\\|', Backquote: '`~', NumpadDecimal: '..', NumpadSubtract: '--', NumpadDivide: '//', NumpadAdd: '++', NumpadMultiply: '**' };
  var DG = ')!@#$%^&*(';
  /* أجهزة بلا e.code (بعض أندرويد): الحرف العربي ⇐ مفتاحه */
  var AR = { 'ض': 'q', 'ص': 'w', 'ث': 'e', 'ق': 'r', 'ف': 't', 'غ': 'y', 'ع': 'u', 'ه': 'i', 'خ': 'o', 'ح': 'p', 'ش': 'a', 'س': 's', 'ي': 'd', 'ب': 'f', 'ل': 'g', 'ا': 'h', 'ت': 'j', 'ن': 'k', 'م': 'l', 'ئ': 'z', 'ء': 'x', 'ؤ': 'c', 'ر': 'v', 'لا': 'b', 'ى': 'n', 'ة': 'm', 'لأ': 'G', 'لإ': 'T', 'لآ': 'B' };
  function ascii(s) { return /^[\x21-\x7e]+$/.test(s); }
  function usKey(e) {
    var c = String(e.code || ''), m = /^Key([A-Z])$/.exec(c), sh = !!e.shiftKey;
    if (m) return sh ? m[1] : m[1].toLowerCase();   /* نيّة القارئ: Shift بس — CapsLock شغّال كان يقلب الحروف */
    m = /^(Digit|Numpad)(\d)$/.exec(c); if (m) return sh && m[1] === 'Digit' ? DG[+m[2]] : m[2];
    if (US[c]) return US[c][sh ? 1 : 0];
    var k = e.key, d = '٠١٢٣٤٥٦٧٨٩'.indexOf(k); if (k.length === 1 && d >= 0) return String(d);
    return AR[k] ? (sh ? AR[k].toUpperCase() : AR[k]) : k;
  }
  var B = null, IDLE = 0, idleAt = 0, CAT = null;
  var ALT = '';
  function burst() { return { raw: '', us: '', n: 0, t0: 0, last: 0, el: null, caps: false }; }
  B = burst();
  /* مسحة ولّا إيد؟ برّا الخانات أيّ سلسلة سريعة · جوّا خانة منتشدّد أكتر، لأنّ في ناس بتكتب بسرعة */
  function isScan(b, inField) {
    if (b.n < 4) return false; var avg = (b.last - b.t0) / (b.n - 1); if (!inField) return avg <= 110;
    return avg <= 35 || (b.n >= 8 && (avg <= 60 || (b.us.match(/\d/g) || []).length >= 4));
  }
  function setVal(el, v) { var p = Object.getOwnPropertyDescriptor(g.HTMLInputElement.prototype, 'value'); p.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }
  function info() { try { return JSON.parse(g.localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } }
  function learn(b, end, fixed) {   /* أوّل مسحة أكيدة ⇐ خبر مرّة وحدة بكلّ جهاز */
    var digits = (b.us.match(/\d/g) || []).length; if (b.n < 8 || digits < 4 || (b.last - b.t0) / (b.n - 1) > 60) return;
    var was = info(), now = { at: new Date().toISOString(), first: (was && was.first) || new Date().toISOString(), n: ((was && was.n) || 0) + 1, end: end, arabic: !!(fixed || (was && was.arabic)), ms: Math.round((b.last - b.t0) / (b.n - 1)) };
    try { g.localStorage.setItem(KEY, JSON.stringify(now)); } catch (_) { /* تخزين مقفول: بيشتغل بلا ما يتذكّر */ }
    if (!was) { tell(); var t = 'تعرّف النظام على قارئ الباركود — جاهز، امسح على طول'; try { if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(t, 'ok'); else if (typeof g.showToast === 'function') g.showToast(t, 'success'); } catch (_) {} }
  }
  /* (LNS-F90) قارئ جديد ⇒ بيتسجّل لحاله عند الإدارة (gmt-devices.js) */
  function tell() {
    if (!g.GMT_INTERNAL || guest()) return; if (g.GMTDevices) { g.GMTDevices.found(); return; }
    var s = doc.createElement('script'); s.src = 'gmt-devices.js?v=20261215b3041'; doc.head.appendChild(s);   /* بيفتح ⇒ بيلاقي القارئ معروف ⇒ بيسجّله */
  }
  function mark() { if (info()) return; var n = new Date().toISOString(); try { g.localStorage.setItem(KEY, JSON.stringify({ at: n, first: n, n: 1, end: '', arabic: false, ms: 0 })); } catch (_) {} tell(); }
  /* ── وين بتروح المسحة ── */
  function toast(t, k) { try { if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(t, k || 'ok'); else if (typeof g.showToast === 'function') g.showToast(t, k === 'warn' ? 'err' : 'success'); } catch (_) {} }
  function seen(el) { if (!el || el.disabled || !el.getClientRects().length) return false; var s = g.getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none'; }
  var DLG = '[data-gmt-modal],[role=dialog],[aria-modal=true],.gmt-modal-ov,.gmt-modal-bg,[id$="-overlay"],[id$="-modal"],.modal,dialog';
  /* النافذة اللي قدّام: العنصر بنصّ الشاشة ⇐ أقرب نافذة ثابتة فوقه */
  function topBox() {
    var e = doc.elementFromPoint(g.innerWidth / 2, g.innerHeight / 2), hit = null;
    for (; e && e !== doc.body && e.nodeType === 1; e = e.parentElement) { if (e.matches(DLG)) hit = hit || e; if (hit && (g.getComputedStyle(e).position === 'fixed' || e.tagName === 'DIALOG')) return hit; }
    return null;
  }
  function field(root) {
    var L = [].slice.call(root.querySelectorAll('[data-wedge],input')).filter(function (i) { return i !== CAT && i.tagName === 'INPUT' && !i.readOnly && /^(text|search|tel|number|)$/.test(i.getAttribute('type') || '') && seen(i); });
    var tx = function (i) { return [i.placeholder, i.getAttribute('aria-label'), i.id].join(' '); };
    return L.filter(function (i) { return i.hasAttribute('data-wedge'); })[0] ||
      L.filter(function (i) { var t = tx(i); return /باركود|سيريال|السكانر|القارئ|barcode|imei/i.test(t) && (/ابحث|بحث|امسح|مسح|search|scan/i.test(t) || !i.value); })[0] || null;   /* خانة تعديل فيها باركود محفوظ ما منلمسها */
  }
  function feed(el, code) {
    el.focus(); setVal(el, code); el.dispatchEvent(new Event('change', { bubbles: true }));
    var k = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }); k.__gmtWedge = true; el.dispatchEvent(k);
  }
  function emit(root, code) { var ev = new CustomEvent('gmt-scan', { bubbles: true, cancelable: true, detail: { code: code } }); root.dispatchEvent(ev); return ev.defaultPrevented; }
  function guest() { try { if (g.GMTRole && g.GMTRole.isAdmin()) return false; } catch (_) {} try { var s = JSON.parse(g.localStorage.getItem('gmt_session') || 'null'); return !(s && (s.id != null || s.username)); } catch (_) { return true; } }
  function route(code) {
    if (doc.body.classList.contains('gmt-locked') || [].some.call(doc.querySelectorAll('input[type=password]'), seen)) return;   /* شاشة دخول */
    var box = topBox(), root = box || doc.body, el;
    if (emit(root, code)) return;
    el = box ? field(box) : [].filter.call(doc.querySelectorAll('input[data-wedge]'), seen)[0]; if (el) { feed(el, code); return; }   /* برّا النوافذ: شبكة المسح أشمل من خانة بحث الصفحة */
    if (box) { toast('انقرأ ' + code + ' — سكّر هالنافذة وامسح من جديد', 'warn'); return; }
    if (!guest()) card(code);
  }
  function card(code) {
    if (g.GMTScanCard) return g.GMTScanCard.show(code);
    var s = doc.createElement('script'); s.src = 'gmt-scancard.js?v=20261215b3034'; s.onload = function () { if (g.GMTScanCard) g.GMTScanCard.show(code); }; s.onerror = function () { toast('انقرأ ' + code + '، بس ما قدرت جيب معلوماته. تأكّد من النت.', 'warn'); }; doc.head.appendChild(s);
  }
  function blind(c) {
    var no = function () { toast('افتح الجرد أوّل: امسح «ابدأ الجرد»', 'warn'); }; if (g.GMTBlind) { if (!g.GMTBlind.cmd(c)) no(); return; } if (c !== 'COUNT') { no(); return; }
    var s = doc.createElement('script'); s.src = 'gmt-blind.js?v=20261215b2114'; s.onload = function () { g.GMTBlind.cmd(c); }; s.onerror = function () { toast('ما فتح الجرد. تأكّد من النت.', 'warn'); }; doc.head.appendChild(s);
  }
  var cfgs = [], cmds = (g.GMTWedgeCmdQ || []).slice();
  function deliver(code, el, inField) {   /* ⇒ true: انأخدت */
    var cm = /^GMT-DO-([A-Z0-9]{1,8})$/i.exec(code); if (cm) {   /* (LNS-F49) ورقة أوامر الكاشير */
      if (inField) setVal(el, String(el.value).replace(code, '')); if (/^(COUNT|UNDO|DONE)$/i.test(cm[1]) && !guest()) { blind(cm[1].toUpperCase()); return true; }   /* (LNS-F53) أوامر الجرد: بأيّ صفحة */
      if (cmds.length) cmds.forEach(function (f) { f(cm[1].toUpperCase()); }); else toast('هاد أمر لنقطة البيع. افتحها وامسحه هنيك.', 'warn'); return true;
    }
    if (/^%%(SpecCode[0-9A-F]{2}|[0-9A-F]{2})$/i.test(code)) {   /* أمر إعداد وصلنا كتابة ⇒ القارئ ما نفّذه */
      if (inField) setVal(el, String(el.value).replace(code, ''));
      cfgs.forEach(function (f) { try { f(code); } catch (x) { console.error(x); } }); if (!cfgs.length) toast('هاد أمر إعداد، والقارئ ما عرفه. ما تغيّر شي.', 'warn'); return true;
    }
    if (!guest() && /^https?:\/\/\S*guarantee\.html\?(?:\S*&)?w=[\w-]+/i.test(code)) {   /* (LNS-F50) رمز شهادة الكفالة ⇒ الكفالة نفسها، وين ما كان المؤشّر (كان الرابط ينكتب بخانة السيريال) */
      if (inField) setVal(el, String(el.value).replace(code, '')); card(code); return true;
    }
    var took = false;
    cbs.forEach(function (c) { if (code.length < (c.minLen || 4) || (c.when && !c.when(el, inField))) return; try { if (c.fn(code, 'scanner', inField ? el : null) !== false) took = true; } catch (x) { took = true; console.error(x); } });
    if (!took && !inField) { route(code); took = true; }
    return took;
  }
  function codeOf(b) {
    var fixed = b.raw !== b.us && ascii(b.us) && (b.caps || b.raw.toLowerCase() !== b.us.toLowerCase()), code = fixed ? b.us : b.raw;   /* فرق حالة الحروف لحاله بلا CapsLock ⇒ الجهاز بعتها كبيرة بلا Shift: الأصل صحّ */
    /* (LNS-F50) قارئ بيبعت نوع الباركود قدّام الكود (]C1…) كان يصير جزء من سيريال الكفالة. ونوع GS1 اللي فيه بس (21) ⇒ الباقي هو السيريال */
    return ascii(code) ? { code: code.replace(/^\](?:C1|d2|Q3|e0)21(?=[^()]{6,20}$)/, '').replace(/^\][A-Za-z]\d(?=.{4})/, ''), fixed: fixed } : null;   /* عربي · ألماني (y⇄z) · CapsLock ⇒ المفتاح نفسه مو الحرف */
  }
  /* نفس الباركود بأشكاله: UPC بـ١٢ أو ١٣ رقم · باركود العلب الطويل (GS1: 01 باركود المنتج · 21 السيريال) */
  function alts(c) {
    c = String(c).trim(); var L = [c], sn = '', m = /^\(?01\)?(\d{14})(.+)$/.exec(c), add2 = function (v) { if (L.indexOf(v) < 0) L.push(v); };
    if (m && ck(m[1])) {
      add2(m[1]); var r = m[2].replace(/^(?:\(?1[1357]\)?\d{6})+/, ''), s = /^\(?21\)?(.{4,})$/.exec(r); if (s) sn = s[1];
      if (m[1][0] === '0') { add2(m[1].slice(1)); if (m[1][1] === '0') add2(m[1].slice(2)); }
    }
    if (/^\d{12}$/.test(c)) add2('0' + c); if (/^0\d{12}$/.test(c)) add2(c.slice(1)); if (/^0\d{13}$/.test(c)) { add2(c.slice(1)); if (c[1] === '0') add2(c.slice(2)); }
    return { codes: L, serial: sn };
  }
  /* (LNS-F50) السيريال الصافي من أيّ مسحة: «Sn-…» · «S/N: …» · نوع الباركود ]C1 · (21) لحالها أو بعد باركود المنتج · رابط ⇒ مو سيريال */
  function serial(c) {
    c = String(c == null ? '' : c).replace(/[\u0000-\u001f]/g, '').trim(); if (/^https?:/i.test(c)) return '';
    var gs = /^\](?:C1|d2|Q3|e0)/.test(c), m; c = c.replace(/^\][A-Za-z]\d(?=.{4})/, ''); m = alts(c); if (m.serial) return m.serial;
    if ((m = /^\(21\)(.{4,20})$/.exec(c)) || (gs && (m = /^21(.{6,20})$/.exec(c))) || ((m = /^21(\d{12})$/.exec(c)) && !gtin(c))) return m[1];   /* ١٤ رقم أوّلها 21 وما بتصحّ كباركود منتج ⇒ سيريال كانون (١٢ رقم) */
    return c.replace(/^(?:serial\s*(?:no|number)?\.?|s\s*\/\s*n|sn(?=\s*[:#\-]|\s*\d{8,}$))\s*[:#\-]?\s*/i, '').trim();
  }
  function gtin(s) { return /^(\d{8}|\d{12,14})$/.test(s) && ck(('000000' + s).slice(-14)); }
  /* (LNS-F53 · seq 2681) ذاكرة القارئ بترجّع كود ناقص من أوّله (7921594034760 بدل 67921594034760) ⇒ إذا آخره بيطابق منتج واحد بس هو نفسه. L = [[باركود، معرّف]…] · أقلّ شي ٦ أرقام */
  function tail(c, L) {
    c = String(c == null ? '' : c).replace(/\s+/g, ''); if (!/^\d{6,}$/.test(c)) return ''; var hit = '', i, t;
    for (i = 0; i < L.length; i++) { t = String(L[i][0] || ''); if (t.length > c.length && t.slice(-c.length) === c && hit !== L[i][1]) { if (hit) return ''; hit = L[i][1]; } }
    return hit;
  }
  /* القارئ اللاسلكي وقف لحظة بعد أوّل خانة (نايم · بلوتوث بطيء · الصفحة مضغوطة) ⇒ أوّل الكود كان ينقصّ وبيطلع كود غلط.
     منرجّع القطعة اللي قبل الوقفة: إذا الباركود ما بيصحّ (خانة التحقّق) إلا معها، أو هي خانة-تنتين والوقفة قصيرة والباقي سريع كتير. */
  function whole(b) {
    var h = b.head; if (!h || gtin(b.us)) return b;
    var fast = (b.last - b.t0) / (b.n - 1) <= 60, j = { raw: h.raw + b.raw, us: h.us + b.us, n: h.n + b.n, t0: b.t0 - (b.last - b.t0) / (b.n - 1) * h.n, last: b.last, el: b.el, caps: h.caps || b.caps, v0: h.v0, inField: b.inField };
    return gtin(j.us) || (h.n <= 2 && b.wait <= 400 && fast) ? j : b;
  }
  function next(now, el, gap) {
    if (!B.n || (now - B.last <= gap && B.el === el)) return;
    var p = B; B = burst(); if (p.el === el && now - p.last <= 900) { B.head = p; B.wait = now - p.last; }
  }
  function ck(d) { var t = 0; for (var i = 0; i < 13; i++) t += +d[i] * (i % 2 ? 1 : 3); return (10 - t % 10) % 10 === +d[13]; }
  /* قارئ بلا Enter: سكت بعد دفعة سريعة وفيها أرقام ⇒ خلّص */
  function idle() {
    var b = B; if (b.inField || b.n < 8 || (b.last - b.t0) / (b.n - 1) > 60 || (b.us.match(/\d/g) || []).length < 4) return;
    b = whole(b); var c = codeOf(b); if (!c) return; B = burst(); idleAt = Date.now(); if (CAT) CAT.value = ''; learn(b, 'none', c.fixed); deliver(c.code, b.el, false);
  }
  /* آيباد/آيفون: سفاري القديم ما بيوصّل المسحة إذا ما في خانة مفتوحة ⇒ خانة مخفيّة بتنفتح بعد أيّ لمسة، بس عالأجهزة اللي عليها قارئ */
  function ios() { var n = g.navigator || {}; return /iPhone|iPad|iPod/.test(n.userAgent || '') || (/Macintosh/.test(n.userAgent || '') && n.maxTouchPoints > 1); }
  /* (LNS-F90 · المالك 3293) القارئ جزء من عدّة كلّ نقطة بيع ⇒ الآيباد ناطره من أوّل لمسة، مو بعد ما ينعرف (كانت أوّل مسحة تضيع فما ينعرف أبداً).
     بس iOS 12.2 وطالع: الأقدم ما بيعرف inputmode=none، فكان كيبورد الشاشة رح يطلع مع كلّ كبسة ⇒ هنيك بننطر ينعرف (gmt-devices.js) */
  function pad() { var u = (g.navigator && g.navigator.userAgent) || '', m = /iPad.* OS (\d+)_(\d+)/.exec(u); return (m ? +m[1] > 12 || (+m[1] === 12 && +m[2] >= 2) : /Macintosh/.test(u) && g.navigator.maxTouchPoints > 1) && !!g.GMT_INTERNAL && !guest(); }
  function hold() {
    var a = doc.activeElement; if (!ios() || !(info() || cfgs.length || pad()) || (a && a !== doc.body && a !== CAT && /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(a.tagName)) || (a && a.isContentEditable)) return;
    if (!CAT) { CAT = doc.createElement('input'); CAT.id = 'gmt-wedge-catch'; CAT.setAttribute('inputmode', 'none'); CAT.setAttribute('autocomplete', 'off'); CAT.setAttribute('autocorrect', 'off'); CAT.setAttribute('autocapitalize', 'off'); CAT.setAttribute('aria-hidden', 'true'); CAT.tabIndex = -1; CAT.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px;pointer-events:none'; doc.body.appendChild(CAT); }
    try { CAT.focus({ preventScroll: true }); } catch (_) { CAT.focus(); }
  }
  doc.addEventListener('click', function () { setTimeout(hold, 0); }, true);
  doc.addEventListener('keydown', function (e) {
    if (e.__gmtWedge || e.defaultPrevented || !e.key || e.isComposing) return;
    var el = e.target || {}, tag = el.tagName, field = tag === 'INPUT' && el !== CAT && !/^(checkbox|radio|button|submit|range|file|color)$/i.test(el.type || '');
    if (e.ctrlKey && B.n && e.timeStamp - B.last < GAP * 2 && (e.key === 'Control' || e.code === 'BracketRight')) { e.preventDefault(); return; }   /* فاصل GS1 بنصّ باركود العلبة (بيوصل Ctrl+]) كان يضيّع أوّل الكود */
    if (tag === 'TEXTAREA' || el.isContentEditable || (field && /password/i.test(el.type || '')) || e.ctrlKey || e.metaKey || (e.altKey && !/^Numpad\d$/.test(e.code || '') && e.key !== 'Alt')) { B = burst(); ALT = ''; return; }
    if (e.key === 'Alt') { ALT = ''; return; } if (e.altKey) { ALT += e.code.slice(-1); return; }   /* وضع «كلّ اللغات» بالقارئ: كلّ حرف = Alt + رقمه */
    var now = e.timeStamp || (g.performance ? performance.now() : Date.now());   /* وقت الكبسة نفسها مو وقت ما وصلتنا: صفحة علّقت لحظة كانت تقصّ أوّل الكود ⇒ منتج غلط */
    clearTimeout(IDLE);
    if (e.key === 'Enter' || e.key === 'Tab') {
      var b = B, end = e.key; B = burst(); if (CAT) CAT.value = '';
      if (!b.n && idleAt && Date.now() - idleAt < 700) { idleAt = 0; e.preventDefault(); return; }   /* Enter متأخّر لمسحة انأخدت */
      if (b.el !== el || now - b.last > GAP * 3 || !isScan(b, field)) return; b = whole(b);
      var c0 = codeOf(b); if (!c0) return; var fixed = c0.fixed, code = c0.code;
      if (field && (fixed || code !== b.raw) && String(el.value).slice(-b.raw.length) === b.raw) setVal(el, String(el.value).slice(0, -b.raw.length) + code);
      learn(b, end, fixed);
      if (field && /^\d{8,}$/.test(code) && (el.type === 'number' || (/numeric|decimal/.test(el.inputMode || '') && String(b.v0).length < 6 && !/باركود|سيريال|هاتف|موبايل|رقم|barcode|imei|phone/i.test([el.placeholder, el.getAttribute('aria-label'), el.id, el.name].join(' '))))) { setVal(el, b.v0); e.preventDefault(); e.stopImmediatePropagation(); el.blur(); deliver(code, el, false); return; }   /* مسح والمؤشّر بخانة العدد ⇒ كان الباركود يصير هو العدد */
      if (field && end === 'Tab' && /\d/.test(code)) {   /* الخانة ناطرة Enter — القارئ بعت Tab */
        e.preventDefault(); el.dispatchEvent(new Event('change', { bubbles: true }));
        var k = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }); k.__gmtWedge = true; el.dispatchEvent(k);
      }
      if (deliver(code, el, field)) { e.preventDefault(); if (!field) e.stopImmediatePropagation(); }   /* برّا الخانات: مسحة وحدة ⇒ مين يستقبلها واحد */
      return;
    }
    if (e.key.length > 1 && !AR[e.key] && !/^[\u0600-\u06ff]{2,3}$/.test(e.key)) { if (!/^(Shift|CapsLock|AltGraph|NumLock)$/.test(e.key)) B = burst(); return; }   /* Shift مو نهاية الكود */
    if (e.key === ' ') { B = burst(); return; }
    next(now, el, GAP);
    add(e.key, usKey(e), now, el, field, e.getModifierState && e.getModifierState('CapsLock'));
  }, true);
  doc.addEventListener('keyup', function (e) {
    if (e.key !== 'Alt' || !ALT) return; var c = Number(ALT), el = e.target || {}; ALT = ''; if (!(c > 32 && c < 127)) return;
    c = String.fromCharCode(c); add(c, c, e.timeStamp || Date.now(), el, el.tagName === 'INPUT' && el !== CAT, false);
  }, true);
  function add(ch, us, now, el, field, caps) {
    next(now, el, GAP * 2);
    if (!B.n) { B.t0 = now; B.el = el; B.v0 = field ? el.value : ''; }
    if (caps) B.caps = true; B.raw += ch; B.us += us; B.n++; B.last = now; B.inField = field; if (!field && B.n >= 8) IDLE = setTimeout(idle, 300);
  }
  /* (LNS-F43 · seq 2618) كمبيوتر + قارئ اختاره صاحبه مرّة من «الأجهزة» ⇒ أوّل ما ينشبك السلك أو القطعة بيطلع خبر فوراً، قبل أيّ مسحة */
  var HK = 'gmt_scanner_hid';
  function known(d) { var L = []; try { L = JSON.parse(g.localStorage.getItem(HK) || '[]'); } catch (_) {} return !!d && L.some(function (x) { return x.v === d.vendorId && x.p === d.productId; }); }
  function remember(d) { if (!d || known(d)) return; try { var L = JSON.parse(g.localStorage.getItem(HK) || '[]'); L.push({ v: d.vendorId, p: d.productId, n: d.productName || '' }); g.localStorage.setItem(HK, JSON.stringify(L.slice(-10))); } catch (_) {} }
  try { var nh = g.navigator && g.navigator.hid; if (nh && nh.addEventListener) nh.addEventListener('connect', function (e) { if (!known(e.device)) return; var t = 'انوصل قارئ الباركود — جاهز، امسح على طول'; if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(t, 'ok'); else if (typeof g.showToast === 'function') g.showToast(t, 'success'); }); } catch (_) { /* متصفّح بلا WebHID */ }
  g.GMTWedge = { mark: mark, known: known, remember: remember, on: function (fn, o) { cbs.push({ fn: fn, minLen: (o && o.minLen) || 4, when: o && o.when }); }, onSetup: function (fn) { cfgs.push(fn); }, onCmd: function (fn) { cmds.push(fn); }, topBox: topBox, card: card, alts: alts, serial: serial, gtin: gtin, tail: tail, scan: function (c) { return deliver(String(c), null, false); }, info: info, usKey: usKey };
  g.GMTWedgeQ = { push: function (c) { cbs.push(c); } };
})(typeof window !== 'undefined' ? window : globalThis);
