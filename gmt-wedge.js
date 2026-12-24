/* gmt-wedge.js — قارئ الباركود المربوط (USB · بلوتوث · 2.4G): مكان واحد بيفهمه بكلّ الشاشات (LNS-F41 · seq 2457 · 2580 · 2581)
   القارئ بيشتغل متل كيبورد سريع. المشاكل اللي كانت تضيّع الكود:
   ① الحروف الكبيرة: القارئ بيبعت Shift قبلها ⇒ كانت تمسح اللي انقرأ  ② كيبورد الجهاز عربي/ألماني ⇒ بتطلع حروف غلط  ③ البلوتوث أبطأ من السلك
   ④ قارئ بينهي بـTab مو Enter  ⑤ رموز QR فيها / : ؟
   GMTWedge.on(fn, {minLen})  ⇐ fn(code) مع كلّ مسحة   ·  GMTWedge.info()  ⇐ شو تعرّفنا عليه بهالجهاز
   جوّا خانة كتابة: بيصلّح الكود بمكانه وبيترك Enter لصاحب الخانة. ما بيلمس كلمات السرّ ولا النصّ الحرّ. */
(function (g) {
  'use strict';
  if (g.GMTWedge || !g.document) return;
  var doc = g.document, GAP = 160, cbs = (g.GMTWedgeQ || []).slice(), KEY = 'gmt_wedge_v1';
  /* المفتاح نفسه (e.code) ⇐ حرفه بالكيبورد الأمريكي — القارئ مضبوط عليه من المصنع */
  var US = { Minus: '-_', Equal: '=+', Slash: '/?', Period: '.>', Comma: ',<', Semicolon: ';:', Quote: '\'"', BracketLeft: '[{', BracketRight: ']}', Backslash: '\\|', Backquote: '`~', NumpadDecimal: '..', NumpadSubtract: '--', NumpadDivide: '//', NumpadAdd: '++', NumpadMultiply: '**' };
  var DG = ')!@#$%^&*(';
  /* أجهزة بلا e.code (بعض أندرويد): الحرف العربي ⇐ مفتاحه */
  var AR = { 'ض': 'q', 'ص': 'w', 'ث': 'e', 'ق': 'r', 'ف': 't', 'غ': 'y', 'ع': 'u', 'ه': 'i', 'خ': 'o', 'ح': 'p', 'ش': 'a', 'س': 's', 'ي': 'd', 'ب': 'f', 'ل': 'g', 'ا': 'h', 'ت': 'j', 'ن': 'k', 'م': 'l', 'ئ': 'z', 'ء': 'x', 'ؤ': 'c', 'ر': 'v', 'لا': 'b', 'ى': 'n', 'ة': 'm' };
  function ascii(s) { return /^[\x21-\x7e]+$/.test(s); }
  function usKey(e) {
    var c = String(e.code || ''), m = /^Key([A-Z])$/.exec(c), sh = !!e.shiftKey;
    if (m) return sh ? m[1] : m[1].toLowerCase();   /* نيّة القارئ: Shift بس — CapsLock شغّال كان يقلب الحروف */
    m = /^(Digit|Numpad)(\d)$/.exec(c); if (m) return sh && m[1] === 'Digit' ? DG[+m[2]] : m[2];
    if (US[c]) return US[c][sh ? 1 : 0];
    var k = e.key, d = '٠١٢٣٤٥٦٧٨٩'.indexOf(k); if (k.length === 1 && d >= 0) return String(d);
    return AR[k] ? (sh ? AR[k].toUpperCase() : AR[k]) : k;
  }
  var B = null;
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
    if (!was) { var t = 'تعرّف النظام على قارئ الباركود — جاهز، امسح على طول'; try { if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(t, 'ok'); else if (typeof g.showToast === 'function') g.showToast(t, 'success'); } catch (_) {} }
  }
  doc.addEventListener('keydown', function (e) {
    if (e.__gmtWedge || !e.key || e.isComposing) return;
    var el = e.target || {}, tag = el.tagName, field = tag === 'INPUT' && !/^(checkbox|radio|button|submit|range|file|color)$/i.test(el.type || '');
    if (tag === 'TEXTAREA' || el.isContentEditable || (field && /password/i.test(el.type || '')) || e.ctrlKey || e.metaKey || e.altKey) { B = burst(); return; }
    var now = e.timeStamp || (g.performance ? performance.now() : Date.now());   /* وقت الكبسة نفسها مو وقت ما وصلتنا: صفحة علّقت لحظة كانت تقصّ أوّل الكود ⇒ منتج غلط */
    if (e.key === 'Enter' || e.key === 'Tab') {
      var b = B, end = e.key; B = burst();
      if (b.el !== el || now - b.last > GAP * 3 || !isScan(b, field)) return;
      var fixed = b.raw !== b.us && ascii(b.us) && (b.caps || b.raw.toLowerCase() !== b.us.toLowerCase()),   /* فرق حالة الحروف لحاله بلا CapsLock ⇒ الجهاز بعتها كبيرة بلا Shift: الأصل صحّ */
          code = fixed ? b.us : b.raw; if (!ascii(code)) return;   /* عربي · ألماني (y⇄z) · CapsLock ⇒ المفتاح نفسه مو الحرف */
      if (field && fixed && String(el.value).slice(-b.raw.length) === b.raw) setVal(el, String(el.value).slice(0, -b.raw.length) + code);
      learn(b, end, fixed);
      if (field && end === 'Tab' && /\d/.test(code)) {   /* الخانة ناطرة Enter — القارئ بعت Tab */
        e.preventDefault(); el.dispatchEvent(new Event('change', { bubbles: true }));
        var k = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }); k.__gmtWedge = true; el.dispatchEvent(k);
      }
      var hit = cbs.filter(function (c) { return code.length >= (c.minLen || 4); });
      if (hit.length) { e.preventDefault(); hit.forEach(function (c) { try { c.fn(code, 'scanner'); } catch (x) { console.error(x); } }); }
      return;
    }
    if (e.key.length > 1 && !AR[e.key]) { if (!/^(Shift|CapsLock|AltGraph|NumLock)$/.test(e.key)) B = burst(); return; }   /* Shift مو نهاية الكود */
    if (e.key === ' ') { B = burst(); return; }
    if (B.n && (now - B.last > GAP || B.el !== el)) B = burst();
    if (!B.n) { B.t0 = now; B.el = el; }
    if (e.getModifierState && e.getModifierState('CapsLock')) B.caps = true; B.raw += e.key; B.us += usKey(e); B.n++; B.last = now;
  }, true);
  /* (LNS-F43 · seq 2618) كمبيوتر + قارئ اختاره صاحبه مرّة من «الأجهزة» ⇒ أوّل ما ينشبك السلك أو القطعة بيطلع خبر فوراً، قبل أيّ مسحة */
  var HK = 'gmt_scanner_hid';
  function known(d) { var L = []; try { L = JSON.parse(g.localStorage.getItem(HK) || '[]'); } catch (_) {} return !!d && L.some(function (x) { return x.v === d.vendorId && x.p === d.productId; }); }
  function remember(d) { if (!d || known(d)) return; try { var L = JSON.parse(g.localStorage.getItem(HK) || '[]'); L.push({ v: d.vendorId, p: d.productId, n: d.productName || '' }); g.localStorage.setItem(HK, JSON.stringify(L.slice(-10))); } catch (_) {} }
  try { var nh = g.navigator && g.navigator.hid; if (nh && nh.addEventListener) nh.addEventListener('connect', function (e) { if (!known(e.device)) return; var t = 'انوصل قارئ الباركود — جاهز، امسح على طول'; if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(t, 'ok'); else if (typeof g.showToast === 'function') g.showToast(t, 'success'); }); } catch (_) { /* متصفّح بلا WebHID */ }
  g.GMTWedge = { known: known, remember: remember, on: function (fn, o) { cbs.push({ fn: fn, minLen: (o && o.minLen) || 4 }); }, info: info, usKey: usKey };
  g.GMTWedgeQ = { push: function (c) { cbs.push(c); } };
})(typeof window !== 'undefined' ? window : globalThis);
