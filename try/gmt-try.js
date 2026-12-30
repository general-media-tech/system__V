/* try/gmt-try.js — بينزرع أوّل كلّ صفحة بنسخة التجربة (try/sw.js): شريط واضح، وعزل ذاكرة الجهاز.
   ليش العزل: التجربة والنسخة العادية على نفس العنوان ⇒ بلاه مسودّة أو عملية «بلا إنترنت» من التجربة كانت ممكن تنبعت بعدين من النسخة العادية. */
(function (g) {
  'use strict';
  if (g.GMT_TRY) return; g.GMT_TRY = 1;
  /* localStorage: القراءة من الحقيقي (الدخول والإعدادات)، والكتابة بطبقة لحالها بتروح مع التبويب */
  try {
    var L = g.localStorage, P = g.Storage.prototype, raw = { get: P.getItem, set: P.setItem, del: P.removeItem, key: P.key }, S = g.sessionStorage, K = '__gmt_try', O = {}, len = Object.getOwnPropertyDescriptor(P, 'length');
    try { O = JSON.parse(raw.get.call(S, K) || '{}') || {}; } catch (_) {}
    var save = function () { try { raw.set.call(S, K, JSON.stringify(O)); } catch (_) {} }, has = function (k) { return Object.prototype.hasOwnProperty.call(O, k); };
    var keys = function () { var a = [], n = len.get.call(L); for (var i = 0; i < n; i++) { var k = raw.key.call(L, i); if (!has(k)) a.push(k); } Object.keys(O).forEach(function (k) { if (O[k] !== null) a.push(k); }); return a; };
    P.getItem = function (k) { if (this !== L) return raw.get.call(this, k); k = String(k); return has(k) ? O[k] : raw.get.call(L, k); };
    P.setItem = function (k, v) { if (this !== L) return raw.set.call(this, k, v); O[String(k)] = String(v); save(); };
    P.removeItem = function (k) { if (this !== L) return raw.del.call(this, k); O[String(k)] = null; save(); };
    P.key = function (i) { return this !== L ? raw.key.call(this, i) : (keys()[i] === undefined ? null : keys()[i]); };
    var clr = P.clear; P.clear = function () { if (this !== L) return clr.call(this); keys().forEach(function (k) { O[k] = null; }); save(); };
    Object.defineProperty(P, 'length', { configurable: true, enumerable: true, get: function () { return this !== L ? len.get.call(this) : keys().length; } });
  } catch (e) { console.warn('[try] storage', e); }
  /* القواعد المحلّية وقنوات التبويبات: أسماء لحالها */
  try { var I = g.IDBFactory.prototype, op = I.open, dl = I.deleteDatabase; I.open = function (n, v) { return v === undefined ? op.call(this, 'try:' + n) : op.call(this, 'try:' + n, v); }; I.deleteDatabase = function (n) { return dl.call(this, 'try:' + n); }; } catch (_) {}
  try { var BC = g.BroadcastChannel; if (BC) { g.BroadcastChannel = function (n) { return new BC('try:' + n); }; g.BroadcastChannel.prototype = BC.prototype; } } catch (_) {}
  try { var C = g.CacheStorage.prototype, co = C.open, cd = C.delete; C.open = function (n) { return co.call(this, 'gmt-try-' + n); }; C.delete = function (n) { return cd.call(this, 'gmt-try-' + n); }; } catch (_) {}
  /* sendBeacon بيمرق من العامل كمان، بس منسكّره من أصله · وعامل النسخة العادية ما بينركب هون */
  try { g.Navigator.prototype.sendBeacon = function () { return true; }; } catch (_) {}
  try { var SW = g.ServiceWorkerContainer.prototype, never = function () { return new Promise(function () {}); }; SW.register = never; SW.getRegistration = function () { return Promise.resolve(undefined); }; SW.getRegistrations = function () { return Promise.resolve([]); }; Object.defineProperty(SW, 'ready', { configurable: true, get: never }); } catch (_) {}
  var last = 0;
  try { g.navigator.serviceWorker.addEventListener('message', function (e) { if (!e.data || e.data.gmtTry !== 'blocked') return; var b = document.getElementById('gmt-try-bar'), m = b && b.querySelector('span'); if (!m) return; m.textContent = 'هالخطوة ما انحفظت: نسخة تجربة'; b.style.background = '#b91c1c'; clearTimeout(last); last = setTimeout(function () { m.textContent = 'نسخة تجربة: ما بينحفظ منها شي'; b.style.background = '#1e3a8a'; }, 3500); }); } catch (_) {}
  function bar() {
    if (document.getElementById('gmt-try-bar') || !document.body) return; var d = document.createElement('div'); d.id = 'gmt-try-bar'; d.setAttribute('role', 'status'); d.dir = 'rtl';
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;gap:12px;padding:6px 12px;background:#1e3a8a;color:#fff;font:800 13px Cairo,Tahoma,sans-serif;min-height:36px;box-sizing:border-box';
    d.innerHTML = '<span>نسخة تجربة: ما بينحفظ منها شي</span><a href="' + new URL('index.html', TRY).href + '" style="color:#fff;text-decoration:underline;padding:8px 4px">رجوع للتجربة</a>'; document.body.appendChild(d); document.documentElement.style.setProperty('scroll-padding-bottom', '44px');
  }
  var TRY = document.currentScript ? new URL('./', document.currentScript.src).href : './';
  if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
  g.addEventListener('load', function () { setTimeout(bar, 400); });
})(window);
