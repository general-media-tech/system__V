/* tools/old/shim.js — (SH-F67) شو ناقص بسفاري القديم (iOS 9 · 10): كلّ شي هون بيشتغل بس إذا مو موجود أصلاً */
(function (g) {
  'use strict';
  var d = document, E = g.Element.prototype, N = g.Node.prototype, NL = g.NodeList.prototype;
  function def(o, k, f) { if (o && !o[k]) try { Object.defineProperty(o, k, { value: f, configurable: true, writable: true }); } catch (_) { o[k] = f; } }
  function each(a, f) { return Array.prototype.slice.call(a).forEach(f); }
  /* ── الصفحة ── */
  def(NL, 'forEach', Array.prototype.forEach); if (g.HTMLCollection && g.Symbol) def(g.HTMLCollection.prototype, Symbol.iterator, Array.prototype[Symbol.iterator]); if (g.Symbol) def(NL, Symbol.iterator, Array.prototype[Symbol.iterator]);
  def(E, 'matches', E.webkitMatchesSelector); def(E, 'closest', function (s) { var e = this; while (e && e.nodeType === 1) { if (e.matches(s)) return e; e = e.parentNode; } return null; });
  function frag(a) { var f = d.createDocumentFragment(); each(a, function (x) { f.appendChild(x && x.nodeType ? x : d.createTextNode(String(x))); }); return f; }
  [E, g.Document.prototype, g.DocumentFragment.prototype].forEach(function (P) {
    def(P, 'append', function () { this.appendChild(frag(arguments)); }); def(P, 'prepend', function () { this.insertBefore(frag(arguments), this.firstChild); });
    def(P, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.appendChild(frag(arguments)); });
  });
  [E, g.CharacterData.prototype].forEach(function (P) {
    def(P, 'remove', function () { if (this.parentNode) this.parentNode.removeChild(this); });
    def(P, 'before', function () { if (this.parentNode) this.parentNode.insertBefore(frag(arguments), this); }); def(P, 'after', function () { if (this.parentNode) this.parentNode.insertBefore(frag(arguments), this.nextSibling); });
    def(P, 'replaceWith', function () { if (this.parentNode) this.parentNode.replaceChild(frag(arguments), this); });
  });
  def(E, 'toggleAttribute', function (k, f) { var on = f === undefined ? !this.hasAttribute(k) : f; if (on) this.setAttribute(k, ''); else this.removeAttribute(k); return on; }); def(E, 'getAttributeNames', function () { return Array.prototype.map.call(this.attributes, function (a) { return a.name; }); });
  if (!('isConnected' in N)) Object.defineProperty(N, 'isConnected', { get: function () { return d.documentElement.contains(this); }, configurable: true });
  def(E, 'animate', function () { var a = { playState: 'finished', onfinish: null, cancel: function () {}, finish: function () {}, pause: function () {}, play: function () {}, addEventListener: function (n, f) { if (n === 'finish') setTimeout(f, 0); } }; a.finished = Promise.resolve(a); setTimeout(function () { if (a.onfinish) a.onfinish(); }, 0); return a; }); def(E, 'getAnimations', function () { return []; });
  /* scrollTo({top}) · scrollIntoView({…}) بالشكل الجديد */
  def(E, 'scrollTo', function (a, b) { if (a && typeof a === 'object') { if (a.left !== undefined) this.scrollLeft = a.left; if (a.top !== undefined) this.scrollTop = a.top; } else { this.scrollLeft = a; this.scrollTop = b; } }); def(E, 'scrollBy', function (a, b) { var o = a && typeof a === 'object'; this.scrollLeft += (o ? a.left : a) || 0; this.scrollTop += (o ? a.top : b) || 0; });
  if (!('scrollBehavior' in d.documentElement.style)) {
    ['scrollTo', 'scrollBy'].forEach(function (k) { var o = g[k]; g[k] = function (a, b) { if (a && typeof a === 'object') return o.call(g, a.left || 0, a.top !== undefined ? a.top : k === 'scrollTo' ? g.pageYOffset : 0); return o.call(g, a, b); }; });
    var siv = E.scrollIntoView; E.scrollIntoView = function (a) { return siv.call(this, a && typeof a === 'object' ? a.block !== 'end' : a); };
  }
  /* ── الأحداث ── */
  try { new g.CustomEvent('x'); } catch (_) { var CE = function (n, o) { o = o || {}; var e = d.createEvent('CustomEvent'); e.initCustomEvent(n, !!o.bubbles, !!o.cancelable, o.detail); return e; }; CE.prototype = g.Event.prototype; g.CustomEvent = CE; }
  try { new g.Event('x'); } catch (_) { var Ev = function (n, o) { o = o || {}; var e = d.createEvent('Event'); e.initEvent(n, !!o.bubbles, !!o.cancelable); return e; }; Ev.prototype = g.Event.prototype; g.Event = Ev; }
  /* قارئ الباركود (بلوتوث = كيبورد): e.key ما كان موجود قبل iOS 10.3 */
  if (g.KeyboardEvent && !('key' in g.KeyboardEvent.prototype)) {
    var K = { 8: 'Backspace', 9: 'Tab', 13: 'Enter', 27: 'Escape', 32: ' ', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 46: 'Delete', 16: 'Shift', 17: 'Control', 18: 'Alt', 91: 'Meta', 35: 'End', 36: 'Home' }, S = { 48: ')', 49: '!', 50: '@', 51: '#', 52: '$', 53: '%', 54: '^', 55: '&', 56: '*', 57: '(', 186: ':', 187: '+', 188: '<', 189: '_', 190: '>', 191: '?', 192: '~', 219: '{', 220: '|', 221: '}', 222: '"' }, U = { 186: ';', 187: '=', 188: ',', 189: '-', 190: '.', 191: '/', 192: '`', 219: '[', 220: '\\', 221: ']', 222: "'" };
    Object.defineProperty(g.KeyboardEvent.prototype, 'key', { configurable: true, get: function () { var c = this.keyCode || this.which; if (this.type === 'keypress') return c === 13 ? 'Enter' : String.fromCharCode(this.charCode || c); if (K[c]) return K[c]; if (c >= 96 && c <= 105) return String(c - 96); if (c >= 48 && c <= 57) return this.shiftKey ? S[c] : String(c - 48); if (c >= 65 && c <= 90) { var l = String.fromCharCode(c); return this.shiftKey ? l : l.toLowerCase(); } return (this.shiftKey ? S[c] : U[c]) || 'Unidentified'; } });
  }
  if (!('code' in (g.KeyboardEvent || {}).prototype)) try { Object.defineProperty(g.KeyboardEvent.prototype, 'code', { configurable: true, get: function () { var c = this.keyCode; return c >= 48 && c <= 57 ? 'Digit' + (c - 48) : c >= 96 && c <= 105 ? 'Numpad' + (c - 96) : c >= 65 && c <= 90 ? 'Key' + String.fromCharCode(c) : this.key; } }); } catch (_) {}
  /* pointer* ⇐ touch/mouse */
  if (!g.PointerEvent) {
    var P1 = function (type, src, t, cancel) { var e = d.createEvent('MouseEvents'); e.initMouseEvent(type, true, cancel, g, 1, t.screenX, t.screenY, t.clientX, t.clientY, src.ctrlKey, src.altKey, src.shiftKey, src.metaKey, 0, null); try { Object.defineProperty(e, 'pointerId', { value: 1 }); Object.defineProperty(e, 'pointerType', { value: src.type.indexOf('touch') === 0 ? 'touch' : 'mouse' }); Object.defineProperty(e, 'isPrimary', { value: true }); } catch (_) {} if (!src.target.dispatchEvent(e) && src.cancelable) src.preventDefault(); }, last = 0;
    [['touchstart', 'pointerdown'], ['touchmove', 'pointermove'], ['touchend', 'pointerup'], ['touchcancel', 'pointercancel']].forEach(function (x) { d.addEventListener(x[0], function (e) { last = Date.now(); if (e.changedTouches.length) P1(x[1], e, e.changedTouches[0], true); }, true); });
    [['mousedown', 'pointerdown'], ['mousemove', 'pointermove'], ['mouseup', 'pointerup']].forEach(function (x) { d.addEventListener(x[0], function (e) { if (Date.now() - last > 800) P1(x[1], e, e, true); }, true); });
    def(E, 'setPointerCapture', function () {}); def(E, 'releasePointerCapture', function () {}); def(E, 'hasPointerCapture', function () { return false; });
  }
  /* الصفحة بمجلّد old/ وفيها <base href="../"> ⇒ رابط «#…» لازم يضلّ بمكانه */
  d.addEventListener('click', function (e) { var l = e.target && e.target.closest && e.target.closest('a[href^="#"]'); if (!l || e.defaultPrevented) return; e.preventDefault(); var h = l.getAttribute('href').slice(1), x = h && d.getElementById(h); if (x) x.scrollIntoView(); });
  /* addEventListener بخيارات {once, passive} */
  var opt = false; try { g.addEventListener('x', null, Object.defineProperty({}, 'once', { get: function () { opt = true; return false; } })); } catch (_) {}
  if (!opt) { var T = g.EventTarget ? [g.EventTarget.prototype] : [N, g]; T.forEach(function (P) { var a = P.addEventListener; P.addEventListener = function (n, f, o) { var self = this; if (o && typeof o === 'object') { if (o.once && typeof f === 'function') { var h = f; f = function (e) { self.removeEventListener(n, f, !!o.capture); return h.call(this, e); }; } if (o.signal && o.signal.addEventListener) o.signal.addEventListener('abort', function () { self.removeEventListener(n, f, !!o.capture); }); o = !!o.capture; } return a.call(this, n, f, o); }; var r = P.removeEventListener; P.removeEventListener = function (n, f, o) { return r.call(this, n, f, o && typeof o === 'object' ? !!o.capture : o); }; }); }
  /* ── الشبكة ── */
  if (!g.AbortController) {
    g.AbortController = function () { var L = [], s = { aborted: false, reason: undefined, onabort: null, addEventListener: function (n, f) { L.push(f); }, removeEventListener: function (n, f) { L = L.filter(function (x) { return x !== f; }); }, throwIfAborted: function () { if (s.aborted) throw s.reason; } }; this.signal = s; this.abort = function (r) { if (s.aborted) return; s.aborted = true; if (!r) { r = new Error('Aborted'); r.name = 'AbortError'; } s.reason = r; if (s.onabort) s.onabort({ type: 'abort' }); L.slice().forEach(function (f) { f({ type: 'abort' }); }); }; };
    g.AbortSignal = { timeout: function (ms) { var c = new g.AbortController(); setTimeout(function () { var e = new Error('Timeout'); e.name = 'TimeoutError'; c.abort(e); }, ms); return c.signal; } };
  }
  if (g.AbortSignal && !g.AbortSignal.timeout) g.AbortSignal.timeout = function (ms) { var c = new g.AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; };
  if (!g.fetch) {
    var H = function (h) { var m = {}; this._m = m; var self = this; if (h) { if (h instanceof H) h.forEach(function (v, k) { self.set(k, v); }); else if (Array.isArray(h)) h.forEach(function (x) { self.append(x[0], x[1]); }); else Object.keys(h).forEach(function (k) { self.append(k, h[k]); }); } };
    H.prototype = { append: function (k, v) { k = String(k).toLowerCase(); this._m[k] = this._m[k] ? this._m[k] + ', ' + v : String(v); }, set: function (k, v) { this._m[String(k).toLowerCase()] = String(v); }, get: function (k) { k = String(k).toLowerCase(); return k in this._m ? this._m[k] : null; }, has: function (k) { return String(k).toLowerCase() in this._m; }, 'delete': function (k) { delete this._m[String(k).toLowerCase()]; }, forEach: function (f, t) { var m = this._m; Object.keys(m).forEach(function (k) { f.call(t, m[k], k); }); }, entries: function () { var m = this._m; return Object.keys(m).map(function (k) { return [k, m[k]]; })[Symbol.iterator](); }, keys: function () { return Object.keys(this._m)[Symbol.iterator](); } }; H.prototype[Symbol.iterator] = H.prototype.entries;
    var rd = function (b, how) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r[how](b); }); };
    var Rs = function (b, o) { o = o || {}; this._b = b === undefined ? null : b; this.status = o.status === undefined ? 200 : o.status; this.ok = this.status >= 200 && this.status < 300; this.statusText = o.statusText || ''; this.headers = new H(o.headers); this.url = o.url || ''; this.type = 'default'; this.redirected = false; this.bodyUsed = false; };
    Rs.prototype = {
      _use: function () { if (this.bodyUsed) return Promise.reject(new TypeError('Already read')); this.bodyUsed = true; return Promise.resolve(this._b); },
      blob: function () { var ty = this.headers.get('content-type') || ''; return this._use().then(function (b) { return b instanceof Blob ? b : new Blob(b == null ? [] : [b], { type: ty }); }); },
      text: function () { return this._use().then(function (b) { return b == null ? '' : b instanceof Blob ? rd(b, 'readAsText') : b instanceof ArrayBuffer ? rd(new Blob([b]), 'readAsText') : String(b); }); },
      json: function () { return this.text().then(JSON.parse); }, arrayBuffer: function () { return this.blob().then(function (b) { return rd(b, 'readAsArrayBuffer'); }); },
      clone: function () { return new Rs(this._b, { status: this.status, statusText: this.statusText, headers: this.headers, url: this.url }); }
    };
    var Rq = function (u, o) { o = o || {}; var r = u instanceof Rq ? u : null; this.url = r ? r.url : String(u); this.method = (o.method || (r && r.method) || 'GET').toUpperCase(); this.headers = new H(o.headers || (r && r.headers)); this.body = o.body !== undefined ? o.body : r ? r.body : null; this.signal = o.signal || (r && r.signal) || null; this.credentials = o.credentials || (r && r.credentials) || 'same-origin'; this.cache = o.cache; };
    Rq.prototype.clone = function () { return new Rq(this); }; g.Headers = H; g.Response = Rs; g.Request = Rq;
    g.fetch = function (u, o) {
      return new Promise(function (ok, no) {
        var q; try { q = new Rq(u, o); } catch (e) { no(e); return; } var sg = q.signal, x = new XMLHttpRequest(); if (sg && sg.aborted) { no(sg.reason || new Error('Aborted')); return; }
        x.open(q.method, q.url, true); if (q.credentials === 'include') x.withCredentials = true; try { x.responseType = 'blob'; } catch (_) {}
        x.onload = function () { var h = new H(); (x.getAllResponseHeaders() || '').split(/\r?\n/).forEach(function (l) { var i = l.indexOf(':'); if (i > 0) h.append(l.slice(0, i).trim(), l.slice(i + 1).trim()); }); ok(new Rs(x.response, { status: x.status, statusText: x.statusText, headers: h, url: x.responseURL || q.url })); };
        x.onerror = x.ontimeout = function () { no(new TypeError('Failed to fetch')); }; if (sg) sg.addEventListener('abort', function () { x.abort(); no(sg.reason || new Error('Aborted')); });
        q.headers.forEach(function (v, k) { x.setRequestHeader(k, v); }); if (q.cache === 'no-store' && !/^https?:/.test(q.url)) x.setRequestHeader('Cache-Control', 'no-cache');
        var b = q.body; if (b && g.URLSearchParams && b instanceof g.URLSearchParams) { b = b.toString(); if (!q.headers.has('content-type')) x.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded;charset=UTF-8'); } else if (typeof b === 'string' && !q.headers.has('content-type')) x.setRequestHeader('Content-Type', 'text/plain;charset=UTF-8'); x.send(b == null ? null : b);
      });
    };
  }
  if (g.Blob) { def(Blob.prototype, 'text', function () { return new g.Response(this).text(); }); def(Blob.prototype, 'arrayBuffer', function () { return new g.Response(this).arrayBuffer(); }); }
  if (g.HTMLCanvasElement) def(HTMLCanvasElement.prototype, 'toBlob', function (cb, t, q) { var u = this.toDataURL(t, q), b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); setTimeout(function () { cb(new Blob([a], { type: u.slice(5, u.indexOf(';')) })); }, 0); });
  /* ── متفرّقات ── */
  var C = g.crypto || (g.crypto = {}); if (!C.randomUUID) try { C.randomUUID = function () { var b = C.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; var h = []; for (var i = 0; i < 16; i++) h.push((b[i] + 256).toString(16).slice(1)); return h.slice(0, 4).join('') + '-' + h.slice(4, 6).join('') + '-' + h.slice(6, 8).join('') + '-' + h.slice(8, 10).join('') + '-' + h.slice(10).join(''); }; } catch (_) {}
  if (!C.subtle && C.webkitSubtle) try { C.subtle = C.webkitSubtle; } catch (_) {}
  if (!g.requestIdleCallback) { g.requestIdleCallback = function (f) { return setTimeout(function () { f({ didTimeout: false, timeRemaining: function () { return 10; } }); }, 50); }; g.cancelIdleCallback = clearTimeout; }
  if (!g.ResizeObserver) g.ResizeObserver = function (f) { var h = function () { f([], this); }; this.observe = function () { g.addEventListener('resize', h); setTimeout(h, 0); }; this.unobserve = function () {}; this.disconnect = function () { g.removeEventListener('resize', h); }; };
  if (!g.IntersectionObserver) g.IntersectionObserver = function (f) { var s = this; this.observe = function (e) { setTimeout(function () { f([{ target: e, isIntersecting: true, intersectionRatio: 1, boundingClientRect: e.getBoundingClientRect() }], s); }, 30); }; this.unobserve = this.disconnect = function () {}; this.takeRecords = function () { return []; }; };
  if (!g.CSS) g.CSS = {}; if (!g.CSS.escape) g.CSS.escape = function (s) { return String(s).replace(/[^a-zA-Z0-9_\u0080-\uffff-]/g, '\\$&').replace(/^(-?)(\d)/, function (m, a, n) { return a + '\\3' + n + ' '; }); }; if (!g.CSS.supports) g.CSS.supports = function () { return false; };
  if (d.fonts === undefined) try { d.fonts = { ready: Promise.resolve(), load: function () { return Promise.resolve([]); }, check: function () { return true; }, status: 'loaded', addEventListener: function () {} }; } catch (_) {}
  if (g.performance) { ['mark', 'measure', 'clearMarks', 'clearMeasures'].forEach(function (k) { if (!performance[k]) performance[k] = function () {}; }); ['getEntriesByType', 'getEntriesByName', 'getEntries'].forEach(function (k) { if (!performance[k]) performance[k] = function () { return []; }; }); }
  /* iOS 9: ما في Intl ⇒ الأرقام والتواريخ متل en-US، ودمشق +3 ثابتة */
  if (!g.Intl) {
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; }, MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MA = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'], WA = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var num = function (n, o) { n = Number(n); if (isNaN(n)) return 'NaN'; o = o || {}; var mx = o.maximumFractionDigits !== undefined ? o.maximumFractionDigits : Math.max(3, o.minimumFractionDigits || 0), mn = o.minimumFractionDigits || 0, s = Math.abs(n).toFixed(mx), i = s.split('.')[0], f = s.split('.')[1] || ''; while (f.length > mn && f.slice(-1) === '0') f = f.slice(0, -1); if (o.useGrouping !== false) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (n < 0 && Number(s) ? '-' : '') + i + (f ? '.' + f : ''); };
    var dt = function (x, l, o, kind) {
      x = x === undefined ? new Date() : new Date(x); if (isNaN(x)) return 'Invalid Date'; o = o || {}; var z = o.timeZone === 'UTC' ? 0 : 180, q = new Date(x.getTime() + z * 6e4), Y = q.getUTCFullYear(), Mo = q.getUTCMonth(), D = q.getUTCDate(), h = q.getUTCHours(), mi = q.getUTCMinutes(), s = q.getUTCSeconds(), ar = /^ar/.test(l || ''), hasD = o.year || o.month || o.day || o.weekday || o.dateStyle, hasT = o.hour || o.minute || o.second || o.timeStyle; if (!hasD && !hasT) { hasD = kind !== 't'; hasT = kind !== 'd'; if (hasD) o = Object.assign({ year: 'numeric', month: 'numeric', day: 'numeric' }, o); if (hasT) o = Object.assign({ hour: 'numeric', minute: '2-digit', second: '2-digit' }, o); }
      if (o.dateStyle) o = Object.assign({ year: 'numeric', month: 'numeric', day: 'numeric' }, o); if (o.timeStyle) o = Object.assign({ hour: 'numeric', minute: '2-digit' }, o); var A = '', B = '';
      if (hasD) { var dd = o.day === '2-digit' ? p2(D) : D, mm = o.month === '2-digit' ? p2(Mo + 1) : o.month === 'long' || o.month === 'short' ? (ar ? MA[Mo] : MN[Mo]) : Mo + 1, yy = o.year === '2-digit' ? String(Y).slice(2) : Y; if (/en-CA|sv/.test(l || '')) A = [o.year ? Y : '', o.month ? p2(Mo + 1) : '', o.day ? p2(D) : ''].filter(String).join('-'); else { var w = isNaN(Number(mm)), L = /en-US/.test(l || 'en-US') && !ar ? [o.month ? mm : '', o.day ? dd : '', o.year ? yy : ''] : [o.day ? dd : '', o.month ? mm : '', o.year ? yy : '']; A = L.filter(function (v) { return v !== ''; }).join(w ? ' ' : '/'); } if (o.weekday) A = WA[q.getUTCDay()] + (A ? '، ' + A : ''); }
      if (hasT) { var h12 = !(o.hour12 === false || o.hourCycle === 'h23' || /en-GB|en-CA|sv/.test(l || '')), hh = h12 ? h % 12 || 12 : h; B = [o.hour ? (o.hour === '2-digit' || !h12 ? p2(hh) : hh) : '', o.minute ? p2(mi) : '', o.second ? p2(s) : ''].filter(function (v) { return v !== ''; }).join(':') + (h12 && o.hour ? (ar ? (h < 12 ? ' ص' : ' م') : (h < 12 ? ' AM' : ' PM')) : ''); }
      return A + (A && B ? ', ' : '') + B;
    };
    Number.prototype.toLocaleString = function (l, o) { return num(this, o); }; Date.prototype.toLocaleString = function (l, o) { return dt(this, l, o); }; Date.prototype.toLocaleDateString = function (l, o) { return dt(this, l, o, 'd'); }; Date.prototype.toLocaleTimeString = function (l, o) { return dt(this, l, o, 't'); };
    g.Intl = { DateTimeFormat: function (l, o) { if (!(this instanceof g.Intl.DateTimeFormat)) return new g.Intl.DateTimeFormat(l, o); this.format = function (x) { return dt(x, l, o, 'd'); }; this.resolvedOptions = function () { return { timeZone: 'Asia/Damascus', locale: l || 'en-US' }; }; this.formatToParts = function (x) { return [{ type: 'literal', value: dt(x, l, o, 'd') }]; }; }, NumberFormat: function (l, o) { if (!(this instanceof g.Intl.NumberFormat)) return new g.Intl.NumberFormat(l, o); this.format = function (n) { return num(n, o); }; }, Collator: function () { this.compare = function (a, b) { return String(a).toLowerCase() < String(b).toLowerCase() ? -1 : String(a) === String(b) ? 0 : 1; }; } };
  }
  /* ── الشكل: gap المكتوب جوّا style="" (ما بينفهم قبل iOS 14.5) ⇒ مسافات للأولاد · grid قبل 10.3 ⇒ أعمدة بالنسبة ── */
  var t = d.createElement('div'); t.style.cssText = 'display:-webkit-flex;display:flex;flex-direction:column;-webkit-flex-direction:column;row-gap:1px;position:absolute'; t.appendChild(d.createElement('i')); t.appendChild(d.createElement('i')); d.documentElement.appendChild(t); var noGap = t.scrollHeight !== 1; d.documentElement.removeChild(t); t.style.cssText = 'display:grid'; var noGrid = t.style.display !== 'grid';
  g.GMT_OLD_CAP = { gap: !noGap, grid: !noGrid };
  /* (CRIT-F61 · seq 3300) el.style.display = 'grid' على سفاري ٩ بيتجاهله والعنصر بيضلّ مخفي (أزرار الفروع بأوّل فتحة) ⇒ build.js بيحوّل كلّ إسناد لهون: grid، وإذا ما انقبل ⇒ أعمدة flex */
  g.__gmtDisp = function (e, v) {
    var was = e.getAttribute('style') || ''; e.style.display = v; if (!/grid/.test(v) || e.style.display === v) return v;
    e.style.display = '-webkit-flex'; e.style.display = 'flex'; e.style.webkitFlexWrap = e.style.flexWrap = 'wrap';
    var c = e.__gtc || (/grid-template-columns\s*:\s*([^;]+)/.exec(was) || [])[1]; e.__gtc = c; if (!c) return v;   /* أعمدته بالـCSS ⇒ عرض الأولاد من @supports */
    var r = /repeat\(\s*(\d+)/.exec(c), n = r ? +r[1] : /auto-fi/.test(c) ? 2 : c.trim().split(/\s+/).length, gp = parseFloat((/(?:^|;)\s*gap\s*:\s*([\d.]+)px/.exec(was) || [])[1] || 0);
    each(e.children, function (k) { k.style.boxSizing = 'border-box'; k.style.width = 'calc(' + (100 / n) + '% - ' + gp + 'px)'; k.style.margin = gp / 2 + 'px'; }); return v;
  };
  function space(e) {
    var s = e.getAttribute('style') || '', m = /(?:^|;)\s*(?:grid-)?gap\s*:\s*([\d.]+px)(?:\s+([\d.]+px))?/.exec(s), gr = /display\s*:\s*(?:inline-)?grid/.test(s); if ((!m && !gr) || (gr && !noGrid)) return; if (!m) m = [0, '0px'];
    var y = parseFloat(m[1]) / 2, x = parseFloat(m[2] || m[1]) / 2, kids = each(e.children, function () {}) || e.children, c = gr && /grid-template-columns\s*:\s*([^;]+)/.exec(s), r = c && /repeat\(\s*(\d+)/.exec(c[1]), a = c && /minmax\(\s*(?:min\([^)]*?,\s*)?(\d+)px/.exec(c[1]), n = r ? +r[1] : c && !a ? c[1].trim().split(/\s+/).length : 1;
    if (gr) { e.style.display = '-webkit-flex'; e.style.display = 'flex'; e.style.webkitFlexWrap = e.style.flexWrap = 'wrap'; }
    var col = !gr && /flex-direction\s*:\s*column/.test(s), wr = gr || /flex-wrap\s*:\s*wrap/.test(s);
    each(kids, function (k, i) { if (!k.style || k.__gs) return; k.__gs = 1; var ms = k.getAttribute('style') || ''; if (gr) { k.style.boxSizing = 'border-box'; if (a && !r) { k.style.webkitFlex = k.style.flex = '1 1 ' + a[1] + 'px'; } else k.style.width = 'calc(' + (100 / n) + '% - ' + (2 * x) + 'px)'; } if (/margin/.test(ms)) return; if (wr) k.style.margin = y + 'px ' + x + 'px'; else if (i) k.style[col ? 'marginTop' : 'marginRight'] = (col ? 2 * y : 2 * x) + 'px'; });
  }
  if (noGap || noGrid) { var scan = function (n) { if (n.nodeType !== 1) return; if (n.hasAttribute('style')) space(n); if (n.parentNode && n.parentNode.nodeType === 1 && n.parentNode.hasAttribute('style')) space(n.parentNode); each(n.querySelectorAll('[style*="gap"],[style*="grid"]'), space); }; new MutationObserver(function (L) { L.forEach(function (m) { each(m.addedNodes, scan); }); }).observe(d.documentElement, { childList: true, subtree: true }); }
})(window);
