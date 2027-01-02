




(function (g) {
  'use strict';
  if (g.__gmtAppGuard) return; g.__gmtAppGuard = 1;
  try {
    var L = g.location, pth = decodeURIComponent(L.pathname || '');
    if (!/^https?:$/.test(L.protocol)) return;
    var CUST = /(^|\/)(store|site|search|track_order|guarantee|أماكن_الوصول|ابق_على_اطلاع)\.html$/i;
    var appQ = /[?&]app=store\b/.test(L.search);
    if (appQ) g.sessionStorage.setItem('gmt_store_app', '1');
    if (g.sessionStorage.getItem('gmt_store_app') === '1' && !CUST.test(pth)) { L.replace('store.html' + (appQ ? '?app=store' : '')); return; }

    g.setTimeout(function () {
      try {
        var at = +g.localStorage.getItem('gmt_public_site_base_at') || 0, D = g.GMT_DB && g.GMT_DB.MAIN;
        if (Date.now() - at < 30 * 60 * 1000 || !D || !D.url || !g.fetch) return;
        g.localStorage.setItem('gmt_public_site_base_at', String(Date.now()));
        g.fetch(D.url + '/rest/v1/gmt_settings?key=eq.public_site_base&select=value', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })
          .then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
            if (!Array.isArray(rows)) return;
            var v = String((rows[0] && rows[0].value) || '').trim(); if (v && !/\/$/.test(v)) v += '/';
            g.localStorage.setItem('gmt_public_site_base', /^https:\/\//.test(v) ? v : '');
          }).catch(function () {});
      } catch (_) {}
    }, 2500);
    var site = g.localStorage.getItem('gmt_public_site_base') || '';
    if (CUST.test(pth) && /^https:\/\/[^\s]+\/$/.test(site) && site.indexOf(L.origin + '/') !== 0)
      L.replace(site + pth.replace(/^.*\//, '') + L.search + L.hash);
  } catch (_) {}
})(typeof window !== 'undefined' ? window : this);











(function (g) {
  var of = g.fetch; if (!of || of.__gmtSess) return;
  function tok() {
    try {
      var s = JSON.parse(localStorage.getItem('gmt_session') || 'null'), m = JSON.parse(localStorage.getItem('gmt_sess_tok_v1') || '{}') || {};
      var a = ''; try { a = sessionStorage.getItem('gmt_adm_sess') || ''; } catch (_) {}
      return a || (s && s.id && m[s.id]) || '';
    } catch (e) { return ''; }
  }
  var f = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (/\.supabase\.co\/rest\/v1\//.test(url)) {
        var t = tok();
        if (t) {
          init = Object.assign({}, init || {});
          var h = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
          if (!h.has('x-gmt-session')) h.set('x-gmt-session', t);
          init.headers = h;
        }
      }
    } catch (e) {}
    return of.call(this, input, init);
  };
  f.__gmtSess = 1; g.fetch = f;
})(window);

(function (g) {
  if (!g || g.__gmtTgRelay || typeof g.fetch !== 'function') return;
  g.__gmtTgRelay = true;
  var nativeFetch = g.fetch, MARK = 'gmt-relay', warned = false;
  var RE = /^https:\/\/api\.telegram\.org\/bot([^/]+)\/([A-Za-z]+)(\?[^#]*)?$/;
  function fail(desc) {
    return new Response(JSON.stringify({ ok: false, relay: 'unreachable', description: desc }),
      { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  function warn(r) {
    if (r && r.status === 503 && !warned) {
      warned = true;
      try { console.warn('[GMT] بوت تيليغرام غير مضبوط بعد في الوسيط — ضع TG_BOT_TOKEN في أسرار Supabase (Edge Functions ← Secrets). التبليغ لم يُرسَل.'); } catch (_) {}
    }
    return r;
  }




  var TG_OK = /^(b|strong|i|em|u|ins|s|strike|del|a|code|pre|span|tg-spoiler|tg-emoji|blockquote)$/i;
  function tgClean(t) {
    return String(t).replace(/<br\s*\/?>/gi, '\n').replace(/<\/?p(\s[^>]*)?>/gi, '\n')
      .replace(/<\/?([a-zA-Z][\w-]*)(\s[^>]*)?>/g, function (m, tag) { return TG_OK.test(tag) ? m : ''; });
  }
  function tgCleanBody(opts) {
    try {
      var b = opts.body;
      if (typeof b === 'string' && /"parse_mode"\s*:\s*"HTML"/i.test(b)) {
        var o = JSON.parse(b); ['text', 'caption'].forEach(function (k) { if (typeof o[k] === 'string') o[k] = tgClean(o[k]); }); opts.body = JSON.stringify(o);
      } else if (b && typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams && /^html$/i.test(b.get('parse_mode') || '')) {
        ['text', 'caption'].forEach(function (k) { if (b.has(k)) b.set(k, tgClean(b.get(k))); });
      } else if (b && typeof FormData !== 'undefined' && b instanceof FormData && /^html$/i.test(String(b.get('parse_mode') || ''))) {
        ['text', 'caption'].forEach(function (k) { var v = b.get(k); if (typeof v === 'string') b.set(k, tgClean(v)); });
      }
    } catch (_) {}
  }
  function relay(path, opts) {
    var db = g.GMT_DB && g.GMT_DB.MAIN;
    if (!db || !db.url || !db.key) return Promise.resolve(fail('لا قاعدة للوسيط في هذه الصفحة'));
    opts = Object.assign({}, opts || {});
    tgCleanBody(opts);
    var headers = new Headers(opts.headers || {});
    headers.set('Authorization', 'Bearer ' + db.key); headers.set('apikey', db.key);
    var ac = (typeof AbortController === 'function' && !opts.signal) ? new AbortController() : null, tm = null;
    if (ac) { opts.signal = ac.signal; tm = setTimeout(function () { try { ac.abort(); } catch (_) {} }, opts.timeoutMs || 20000); }
    delete opts.timeoutMs;
    return nativeFetch.call(g, db.url + '/functions/v1/gmt-tg/' + path, Object.assign(opts, { method: 'POST', headers: headers }))
      .then(function (r) { if (tm) clearTimeout(tm); return warn(r); }, function (e) { if (tm) clearTimeout(tm); throw e; });
  }

  var ORDER_KEYS = ['id', 'name', 'phone', 'address', 'product', 'price', 'subtotal', 'delivery', 'branch', 'notes', 'status', 'payment', 'coupon', 'discount', 'created_at', 'source'];
  g.GMTRelay = {
    call: relay,

    jsonbinOrder: function (order) {
      var o = {}; ORDER_KEYS.forEach(function (k) { if (order && order[k] != null && typeof order[k] !== 'object') o[k] = order[k]; });
      return relay('jsonbin-order', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order: o }), timeoutMs: 8000 })
        .then(function (r) { return !!(r && r.ok); }, function () { return false; });
    }
  };
  g.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var m = RE.exec(url);
    if (!m || m[1] !== MARK) return nativeFetch.apply(g, arguments);
    var opts = Object.assign({}, init || {}), body = opts.body;
    var headers = new Headers(opts.headers || {});
    if (m[3] && (body == null || body === '')) {
      var o = {}; new URLSearchParams(m[3].slice(1)).forEach(function (v, k) { o[k] = v; });
      body = JSON.stringify(o); headers.set('Content-Type', 'application/json');
    }
    return relay(m[2], Object.assign(opts, { headers: headers, body: body }));
  };
})(typeof window !== 'undefined' ? window : this);





(function (g) {
  if (g.GMTUtil) return;
  var MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return (s == null ? '' : String(s)).replace(/[&<>"']/g, function (c) { return MAP[c]; }); }

  async function tg(text, o) {
    o = o || {};
    if (!o.token || !o.chat) return false;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, o.timeout || 6000) : 0;
    try {
      var body = { chat_id: o.chat, text: String(text == null ? '' : text) };
      if (o.html !== false) body.parse_mode = 'HTML';
      var r = await fetch('https://api.telegram.org/bot' + o.token + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined });
      if (!r.ok) console.warn('[تبليغ] تيليغرام ردّ ' + r.status);
      return r.ok;
    } catch (e) {
      console.warn('[تبليغ] لم يصل (' + (e && e.name === 'AbortError' ? 'انتهت المهلة' : (e && e.message)) + ') — العمليّة تمّت.');
      return false;
    } finally { if (t) clearTimeout(t); }
  }



  function storeLink(u, customer) {
    u = String(u || '').trim(); if (!u) return '';
    var out;
    if (/^https?:\/\//i.test(u)) out = u;
    else {
      var m = /#(product|package)=([^&\s]+)/.exec(u);
      try { out = m ? new URL('store.html#' + m[1] + '=' + m[2], g.location.href).href : (/\.html?(?:[?#]|$)/i.test(u) ? new URL('store.html', g.location.href).href : ''); } catch (_) { return ''; }
    }


    try {
      var x = new URL(out, g.location.href);
      if (customer) { if (x.searchParams.has('direct')) { x.searchParams.delete('direct'); out = x.href; } }
      else if (x.origin === g.location.origin && /\/store\.html$/i.test(x.pathname) && /^#product=/.test(x.hash)) { x.searchParams.set('direct', '1'); out = x.href; }
    } catch (_) {}
    return out;
  }





  var _shareIds = null;
  function shareIdsLoad() {
    if (_shareIds) return; _shareIds = {};
    try { g.fetch(new URL('p/index.json', g.location.href).href, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { ((j && j.ids) || []).forEach(function (i) { _shareIds[String(i)] = 1; }); }).catch(function () {}); } catch (_) {}
  }
  try { if (g.fetch && g.setTimeout) g.setTimeout(shareIdsLoad, 4000); } catch (_) {}
  function sharePageUrl(url) {
    try {

      var x = new URL(url, g.location.href), m = /^#(product|package)=([^&]+)/.exec(x.hash), id = m ? (m[1] === 'package' ? 'k_' : '') + decodeURIComponent(m[2]) : '';
      if (!id || !/\/store\.html$/i.test(x.pathname) || !_shareIds || !_shareIds[id]) return url;
      return new URL('p/' + id.replace(/[^A-Za-z0-9_-]/g, '_') + '.html?s=1', x.href).href;
    } catch (_) { return url; }
  }
  function shareStore(u, name) {
    var url = sharePageUrl(storeLink(u, true));
    var say = function (m, t) { try { if (g.showToast) g.showToast(m, t); } catch (_) {} };
    if (!url) { say('لا يوجد رابط متجر لهذا المنتج حالياً', 'inf'); return Promise.resolve(false); }
    var copy = function () {
      var done = function () { say('🔗 نُسخ رابط المنتج في المتجر — الصقه للزبون', 'ok'); return true; };
      try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(url).then(done, function () { return fallback(); }); } catch (_) {}
      return Promise.resolve(fallback());
      function fallback() {
        try { var t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:-1000px;opacity:0'; document.body.appendChild(t); t.select(); var r = document.execCommand('copy'); t.remove(); if (r) return done(); } catch (_) {}
        say('الرابط: ' + url, 'inf'); return false;
      }
    };
    if (navigator.share) {
      var title = String(name || '').trim();
      return navigator.share({ title: title || 'General Media Tech', text: title, url: url }).then(function () { return true; }, function (e) {
        return /abort|cancel/i.test(String((e && (e.name + ' ' + e.message)) || e)) ? false : copy();
      });
    }
    return copy();
  }


  function imgUrl(u) {
    u = String(u || '').trim().replace(/^["'<\s]+|["'>\s]+$/g, '');
    for (var i = 0; i < 3; i++) {
      var x; try { x = new URL(u); } catch (_) { return u; }
      var h = x.hostname.replace(/^www\./, ''), q = x.searchParams, n = '';
      if (/(^|\.)google\./.test(h) && /^\/imgres/.test(x.pathname)) n = q.get('imgurl');
      else if (/(^|\.)google\./.test(h) && /^\/url/.test(x.pathname)) n = q.get('url') || q.get('q');
      else if (/(^|\.)bing\.com$/.test(h)) n = q.get('mediaurl') || q.get('imgurl');
      else if (/(^|\.)duckduckgo\.com$/.test(h) && /^\/iu/.test(x.pathname)) n = q.get('u');
      else if (/(^|\.)yandex\./.test(h)) n = q.get('img_url');
      if (!n || !/^https?:\/\//i.test(n)) return u;
      u = n;
    }
    return u;
  }


  function returnLossRow(o) {
    o = o || {};
    return { title: 'خسارة مرتجع ' + (o.condition || 'تالف') + ' — ' + (o.ref || ''), amount: Math.round((Number(o.amount) || 0) * 100) / 100, currency: 'usd',
      note: (o.note || '') + ' · الكمّية التالفة/الناقصة بتنصلح بالجرد/التسوية', is_general: true, branch_key: null,
      approved: !!o.approved, approved_at: o.approved ? new Date().toISOString() : null, kind: 'خسائر', category: 'مرتجع ' + (o.condition || 'تالف'),
      requested_by: o.by || 'النظام', created_by: o.by || null };
  }
  g.GMTUtil = { esc: esc, tg: tg, storeLink: storeLink, shareStore: shareStore, sharePageUrl: sharePageUrl, imgUrl: imgUrl, returnLossRow: returnLossRow };
})(typeof window !== 'undefined' ? window : this);


;























(function () {
  try {
    var C = navigator.clipboard;
    if (!C || !C.writeText || C.__gmtSafe) return;
    var orig = C.writeText.bind(C);
    var legacy = function (t) {
      var ta = document.createElement('textarea');
      ta.value = String(t == null ? '' : t); ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove();
      return ok;
    };
    C.writeText = function (t) {
      return orig(t).catch(function (e) { if (legacy(t)) return; throw e; });
    };
    C.__gmtSafe = true;
  } catch (_) {}
})();




window.GMTImgShrink = window.GMTImgShrink || function (file, opt) {
  opt = opt || {};
  var MAX = opt.max || 2000, Q = opt.q || 0.88;
  return new Promise(function (resolve) {
    try {
      var t = String((file && file.type) || '').toLowerCase();
      if (!/^image\/(jpe?g|png|webp)$/.test(t)) return resolve(file);
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        try {
          var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, MAX / Math.max(w, h));
          if (k >= 1 && (file.size || 0) < 900 * 1024) { URL.revokeObjectURL(url); return resolve(file); }
          var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
          var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
          var type = /png/.test(t) ? 'image/png' : (/webp/.test(t) ? 'image/webp' : 'image/jpeg');
          c.toBlob(function (b) {
            URL.revokeObjectURL(url);
            if (!b || b.type !== type || b.size >= (file.size || Infinity)) return resolve(file);
            try { resolve(new File([b], file.name || ('img.' + type.split('/')[1]), { type: type, lastModified: Date.now() })); } catch (_) { resolve(b); }
          }, type, /png/.test(type) ? undefined : Q);
        } catch (_) { URL.revokeObjectURL(url); resolve(file); }
      };
      im.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      im.src = url;
    } catch (_) { resolve(file); }
  });
};











window.GMTPrintFont = (function () {
  var SELF = '';
  try { var cs = document.currentScript; if (cs && cs.src) SELF = cs.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, ''); } catch (e) {}
  function base() { return SELF || (location.origin + location.pathname.replace(/[^\/]*$/, '')); }
  function abs(rel, b) {
    try { return new URL(rel, b || base()).href; }
    catch (e) { try { return new URL(rel, location.href).href; } catch (e2) { return rel; } }
  }
  function css(b) {
    return "@font-face{font-family:'Cairo';font-style:normal;font-weight:200 1000;font-display:block;" +
             "src:url('" + abs('lib/fonts/Cairo-var-arabic.woff2', b) + "') format('woff2');" +
             "unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200F,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFF}" +
           "@font-face{font-family:'Cairo';font-style:normal;font-weight:200 1000;font-display:block;" +
             "src:url('" + abs('lib/fonts/Cairo-var-latin.woff2', b) + "') format('woff2');" +
             "unicode-range:U+0020-007E,U+00A0-00FF,U+0102,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+2044,U+20AC,U+2122,U+2212,U+2215}";
  }
  return { css: css, base: base };
})();
window.GMTPrintWhenReady = function (win, cb, opts) {
  opts = opts || {};
  var done = false, started = false, bar = null, T = opts.timeout || 15000, RX = /\/img\/p\/([^?#]+)\.(jpe?g|png|webp|gif)(?=$|[?#])/i;
  function fire() { if (done) return; done = true; try { if (bar) bar.remove(); } catch (_) {} setTimeout(function () { try { cb(); } catch (_) {} }, 250); }
  function docs(w) { var out = []; try { out.push(w.document); Array.prototype.forEach.call(w.document.querySelectorAll('iframe'), function (f) { try { if (f.contentWindow && f.contentDocument) out = out.concat(docs(f.contentWindow)); } catch (_) {} }); } catch (_) {} return out; }
  function prep(d) {
    Array.prototype.forEach.call(d.images || [], function (im) {
      try { if (im.getAttribute('loading') === 'lazy') im.setAttribute('loading', 'eager'); } catch (_) {}
      var s0 = im.getAttribute('src') || '';
      if (opts.thumbs !== false && RX.test(s0) && !im.getAttribute('data-gmt-orig')) {
        im.setAttribute('data-gmt-orig', s0);
        im.addEventListener('error', function () { var o = im.getAttribute('data-gmt-orig'); if (o && /\/img\/t\//.test(im.src)) { im.setAttribute('data-gmt-orig', ''); im.src = o; } });
        im.src = s0.replace(RX, '/img/t/$1.webp');
      }
    });
  }
  function pending() { var n = 0, all = 0; docs(win).forEach(function (d) { Array.prototype.forEach.call(d.images || [], function (im) { all++; if (!im.complete) n++; }); }); return { n: n, all: all }; }
  function check() {
    if (done) return; var p = pending(); if (!p.n) return fire();
    try {
      var d = win.document;
      if (!bar) { var st = d.createElement('style'); st.textContent = '@media print{.gmt-pw-bar{display:none!important}}'; (d.head || d.body).appendChild(st);
        bar = d.createElement('div'); bar.className = 'gmt-pw-bar'; bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#111;color:#fff;font:700 13px Tahoma,sans-serif;text-align:center;padding:6px;direction:rtl'; d.body.appendChild(bar); }
      bar.textContent = '⏳ تحميل الصور قبل الطباعة… ' + (p.all - p.n) + ' / ' + p.all;
    } catch (_) {}
    setTimeout(check, 250);
  }
  function start() { if (started) return; started = true; docs(win).forEach(prep); var fr = null; try { fr = win.document.fonts && win.document.fonts.ready; } catch (_) {} (fr || Promise.resolve()).then(check, check); }
  try { if (win.document.readyState !== 'loading') setTimeout(start, 30); else win.addEventListener('DOMContentLoaded', start); win.addEventListener('load', start); } catch (_) { setTimeout(fire, 1200); return; }
  setTimeout(fire, T);
};
window.GMTOpenExt = window.GMTOpenExt || function (url) {
  var w = null;
  window.__gmtExtOpen = 1;
  try { w = window.open(url, '_blank'); } catch (_) {} finally { window.__gmtExtOpen = 0; }
  if (!w) { try { location.href = url; } catch (_) {} }
  return w;
};






(function () {
  try {
    if (window.__gmtPurGuard || typeof window.fetch !== 'function') return;
    window.__gmtPurGuard = true;
    var orig = window.fetch.bind(window);
    var PUR_RE = /\/rest\/v1\/import_log(\?|$)/;

    var LOCK_RE = /\/rest\/v1\/(invoices|invoice_items|gmt_expenses|gmt_receipts|gmt_manual_debts|gmt_po_payments|rpc\/\w+)(\?|$)/, asking = null;
    var actor = function () {
      try { if (sessionStorage.getItem('gmt_admin_mode') === '1') { var n = sessionStorage.getItem('gmt_admin_name') || ''; return n ? 'الأدمن ' + n : 'الأدمن'; } } catch (_) {}
      try { var u = JSON.parse(localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user') || 'null'); if (u && (u.display_name || u.username || u.name)) return u.display_name || u.username || u.name; } catch (_) {}
      try { var op = localStorage.getItem('gmt_operator_name'); if (op) return op; } catch (_) {}
      return 'غير معروف';
    };
    var reasonNow = function () { var r = window.__gmtPurReason; return (r && r.text && Date.now() - r.at < 120000) ? r.text : ''; };
    var withHdr = function (init, reason) {
      var o = Object.assign({}, init || {}), h = {};
      try { h = (typeof Headers !== 'undefined' && o.headers instanceof Headers) ? Object.fromEntries(o.headers.entries()) : Object.assign({}, o.headers || {}); } catch (_) { h = Object.assign({}, o.headers || {}); }
      h['x-gmt-actor'] = encodeURIComponent(String(actor()).slice(0, 80));
      try { h['x-gmt-page'] = encodeURIComponent((location.pathname.split('/').pop() || '').slice(0, 60)); } catch (_) {}
      var why = reason || h['x-gmt-reason'] || reasonNow();
      if (why && !h['x-gmt-reason']) h['x-gmt-reason'] = encodeURIComponent(String(why).slice(0, 300));
      o.headers = h; return o;
    };
    var ask = function (body, year) {
      var msg = '';
      try { msg = (JSON.parse(body) || {}).message || ''; } catch (_) { msg = body || ''; }
      msg = String(msg).replace(/^GMT_[A-Z_]+:\s*/, '');
      var p = (window.GMTAsk && GMTAsk.prompt) ? GMTAsk.prompt : function (m) { return Promise.resolve(window.prompt(m)); };
      return Promise.resolve(p((year ? '' : '📝 ') + (msg || 'هذا التعديل على فاتورة الشراء يحتاج سبباً') + (year ? '' : '\n\nاكتب سبب التعديل (إجباري — يُحفظ في سجلّ الفاتورة مع اسمك):'), year ? { title: 'السنة مقفولة', icon: 'lock', must: true, suggest: ['تصحيح غلط بالإدخال', 'فاتورة قديمة انسجّلت متأخّر', 'مرتجع من زبون'] } : undefined)).then(function (r) {
        var t = r == null ? '' : String(r).trim();
        if (t) window.__gmtPurReason = { text: t, at: Date.now() };
        return t;
      });
    };
    window.fetch = function (input, init) {
      var url = '', method = 'GET';
      try { url = typeof input === 'string' ? input : (input && input.url) || ''; method = String((init && init.method) || (input && typeof input !== 'string' && input.method) || 'GET').toUpperCase(); } catch (_) {}
      if (method === 'GET' || method === 'HEAD') return orig.apply(window, arguments);
      if (!PUR_RE.test(url)) {
        if (!LOCK_RE.test(url) || typeof input !== 'string') return orig.apply(window, arguments);
        return orig(input, init).then(function (res) {
          if (res.status !== 400 || actor() === 'غير معروف') return res;
          return res.clone().text().then(function (rb) {
            if (!/GMT_REASON_REQUIRED/.test(rb)) return res;

            var got = reasonNow(); if (!got && !asking) { asking = ask(rb, 1); var done = function () { asking = null; }; asking.then(done, done); }
            return Promise.resolve(got || asking).then(function (why) { return why ? orig(input, withHdr(init, why)) : res; });
          }, function () { return res; });
        });
      }
      var i1 = withHdr(init);
      return orig(input, i1).then(function (res) {
        if (res.status < 400 || res.status >= 500 || (i1.headers && i1.headers['x-gmt-reason'])) return res;
        return res.clone().text().then(function (rb) {
          if (!/GMT_REASON_REQUIRED/.test(rb)) return res;
          return ask(rb).then(function (why) { return why ? orig(input, withHdr(init, why)) : res; });
        }, function () { return res; });
      });
    };
  } catch (_) {}
})();





(function () {
  try {
    if (window.__gmtStockHdr || typeof window.fetch !== 'function') return;
    window.__gmtStockHdr = true;
    var orig = window.fetch.bind(window);
    var RE = /\/rest\/v1\/(products(\?|$)|rpc\/(add_branch_stock|deduct_branch_stock|[a-z_]*(?:stock|transfer|receive)[a-z_]*))/;
    var DEF = {
      'pos.html': { add: 'return', deduct: 'sale' }, 'purchase.html': { add: 'purchase', deduct: 'purchase' },
      'admin_pos.html': { add: 'transfer_in', deduct: 'admin_invoice' }, 'inventory.html': { add: 'transfer_in', deduct: 'transfer_out', patch: 'correction' },
      'orders.html': { add: 'return', deduct: 'store_order' }, 'أداة_التسويات.html': { add: 'count', deduct: 'count', patch: 'count' },
      'مستودع.html': { add: 'purchase', deduct: 'purchase' }, 'المنتجات.html': { patch: 'correction' }
    };
    window.GMTStockCtx = function (src, ref) { window.__gmtStockCtx = { src: src || '', ref: ref == null ? '' : String(ref), t: Date.now() }; };
    var actor = function () {
      try { if (sessionStorage.getItem('gmt_admin_mode') === '1') { var n = sessionStorage.getItem('gmt_admin_name') || ''; return n ? 'الأدمن ' + n : 'الأدمن'; } } catch (_) {}
      try { var u = JSON.parse(localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user') || 'null'); if (u && (u.display_name || u.username || u.name)) return u.display_name || u.username || u.name; } catch (_) {}
      try { var op = localStorage.getItem('gmt_operator_name'); if (op) return op; } catch (_) {}
      return '';
    };
    window.fetch = function (input, init) {
      var url = '', method = 'GET';
      try { url = typeof input === 'string' ? input : (input && input.url) || ''; method = String((init && init.method) || (input && typeof input !== 'string' && input.method) || 'GET').toUpperCase(); } catch (_) {}
      if (method === 'GET' || method === 'HEAD' || !RE.test(url)) return orig.apply(window, arguments);
      try {
        var o = Object.assign({}, init || {}), h = {};
        try { h = (typeof Headers !== 'undefined' && o.headers instanceof Headers) ? Object.fromEntries(o.headers.entries()) : Object.assign({}, o.headers || {}); } catch (_) { h = Object.assign({}, o.headers || {}); }
        var page = ''; try { page = decodeURIComponent((location.pathname.split('/').pop() || 'index.html')); } catch (_) {}
        var op = /rpc\/add_branch_stock/.test(url) ? 'add' : /rpc\/deduct_branch_stock/.test(url) ? 'deduct' : /\/products(\?|$)/.test(url) ? 'patch' : '';
        var c = window.__gmtStockCtx; if (c && Date.now() - c.t > 60000) c = null;
        var src = (c && c.src) || ((DEF[page] || {})[op]) || '';
        if (!h['x-gmt-page']) h['x-gmt-page'] = encodeURIComponent(page.slice(0, 60));
        var a = actor(); if (a && !h['x-gmt-actor']) h['x-gmt-actor'] = encodeURIComponent(String(a).slice(0, 80));
        if (src && !h['x-gmt-src']) h['x-gmt-src'] = src;
        if (c && c.ref && !h['x-gmt-ref']) h['x-gmt-ref'] = encodeURIComponent(c.ref.slice(0, 80));
        o.headers = h;
        if (typeof input !== 'string') return orig.apply(window, arguments);
        return orig(input, o);
      } catch (_) { return orig.apply(window, arguments); }
    };
  } catch (_) {}
})();





(function () {
  try {
    if (window.__gmtTgWatch || typeof window.fetch !== 'function') return;
    window.__gmtTgWatch = true;
    var orig = window.fetch.bind(window), last = {};
    var report = function (key, msg, extra) {
      var now = Date.now(); if (last[key] && now - last[key] < 120000) return; last[key] = now;
      try { if (window.GMTBug && GMTBug.log) { extra.type = 'tg_fail'; GMTBug.log('warn', msg, extra); } } catch (_) {}
    };
    window.fetch = function (input) {
      var u = ''; try { u = typeof input === 'string' ? input : (input && input.url) || ''; } catch (_) {}
      if (u.indexOf('api.telegram.org') < 0) return orig.apply(window, arguments);
      var op = (u.split('/').pop() || '').split('?')[0];
      return orig.apply(window, arguments).then(function (r) {
        if (r && !r.ok) report('s' + r.status + op, 'تيليغرام ردّ ' + r.status + ' (' + op + ')', { status: r.status, op: op });
        return r;
      }, function (e) {
        report('x' + op, 'تيليغرام لم يصل (' + op + '): ' + (e && e.name === 'AbortError' ? 'انتهت المهلة' : (e && e.message)), { op: op });
        throw e;
      });
    };
  } catch (_) {}
})();

(function () {
  'use strict';
  if (window.GMTBrand) return;

  var DEFAULTS = {
    red:       '#D5001C',
    redDark:   '#8E000D',
    redLight:  '#FEE2E2',
    ink:       '#111827',
    line:      '#E5E7EB',
    surface:   '#FFFFFF',
    ok:        '#15803d',
    warn:      '#b45309',
    danger:    '#B91C1C',
    font:      'Cairo, system-ui, "Segoe UI", Tahoma, sans-serif',
    radius:    '14px',
    logo:      'logo.jpg',
    name:      'General Media Tech'
  };

  function cssVar(name) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name);
      return (v || '').trim() || null;
    } catch (e) { return null; }
  }


  function fromTheme() {
    return {
      red:      cssVar('--gmt-red'),
      redDark:  cssVar('--gmt-red-dark'),
      redLight: cssVar('--gmt-red-light'),
      ink:      cssVar('--gmt-ink'),
      line:     cssVar('--gmt-line'),
      surface:  cssVar('--gmt-surface'),
      ok:       cssVar('--gmt-ok'),
      warn:     cssVar('--gmt-warn'),
      danger:   cssVar('--gmt-danger'),
      radius:   cssVar('--gmt-radius'),
      font:     cssVar('--gmt-font')
    };
  }


  function fromMeta() {
    var m = document.querySelector('meta[name="theme-color"]');
    return m ? { red: m.getAttribute('content') } : {};
  }


  function fromButtons() {
    try {
      var counts = {};
      var els = document.querySelectorAll('button,.btn,[class*=primary]');
      for (var i = 0; i < Math.min(els.length, 90); i++) {
        var bg = getComputedStyle(els[i]).backgroundColor;
        var m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) continue;
        var r = +m[1], g = +m[2], b = +m[3];
        if (r + g + b > 690 || r + g + b < 40) continue;
        if (r < g || r < b) continue;
        var hex = '#' + [r, g, b].map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase();
        counts[hex] = (counts[hex] || 0) + 1;
      }
      var best = null, n = 0;
      Object.keys(counts).forEach(function (k) { if (counts[k] > n) { n = counts[k]; best = k; } });
      return n >= 2 ? { red: best } : {};
    } catch (e) { return {}; }
  }


  function findLogo() {
    var el = document.querySelector('img[src*="logo" i], link[rel*="icon"]');
    if (!el) return null;
    return el.getAttribute('src') || el.getAttribute('href');
  }

  function build() {
    var b = {};
    var sources = [fromButtons(), fromMeta(), fromTheme()];
    Object.keys(DEFAULTS).forEach(function (k) {
      var v = null;
      sources.forEach(function (s) { if (s && s[k]) v = s[k]; });
      b[k] = v || DEFAULTS[k];
    });
    b.logo = findLogo() || DEFAULTS.logo;
    b.source = cssVar('--gmt-red') ? 'gmt-theme.css' : (fromMeta().red ? 'meta theme-color' : (fromButtons().red ? 'استنباط من الأزرار' : 'افتراضي'));
    return b;
  }

  var B = build();


  function inject() {
    var s = document.getElementById('gmt-brand-vars') || document.createElement('style');
    s.id = 'gmt-brand-vars';
    s.textContent =
      ':root{' +
        '--gg-red:' + B.red + ';' +
        '--gg-red-dark:' + B.redDark + ';' +
        '--gg-red-light:' + B.redLight + ';' +
        '--gg-ink:' + B.ink + ';' +
        '--gg-line:' + B.line + ';' +
        '--gg-surface:' + B.surface + ';' +
        '--gg-ok:' + B.ok + ';' +
        '--gg-warn:' + B.warn + ';' +
        '--gg-danger:' + B.danger + ';' +
        '--gg-radius:' + B.radius + ';' +
        '--gg-font:' + B.font + ';' +
      '}';


    if (!s.parentNode) document.head.appendChild(s);
  }


  var broken = [];
  function guardImages() {
    function handle(img) {
      if (img.dataset.gmtGuarded) return;
      img.dataset.gmtGuarded = '1';
      img.addEventListener('error', function () {
        if (img.dataset.gmtFallen) return;
        img.dataset.gmtFallen = '1';
        var src = img.getAttribute('src') || '';
        var name = src.split('/').pop().split('?')[0];
        if (broken.indexOf(name) === -1) broken.push(name);




        if (window.GMTBug && GMTBug.log) {
          (function (abs) {
            if (navigator.onLine === false || !/^https?:/i.test(abs)) return;
            var F = window.__gmtRealFetch || window.fetch;
            F(abs, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
              if (r && (r.status === 404 || r.status === 410)) GMTBug.log('warn', 'صورة مفقودة (' + r.status + '): ' + name, { type: 'missing_asset', file: name, page: document.title });
            }).catch(function () {});
          })(img.currentSrc || img.src || '');
        }
        if (window.GMTInspect && GMTInspect.step) GMTInspect.step('🖼️', 'صورة مفقودة: ' + name);





        var looksLikeLogo = /logo|mark|brand|icon/i.test(name) ||
                            /logo|mark|brand|icon/i.test(img.className || '') ||
                            /شعار|لوغو|logo/i.test(img.alt || '');

        if (looksLikeLogo && B.logo && name.toLowerCase() !== (B.logo.split('/').pop() || '').toLowerCase()) {

          img.dataset.gmtFallen = '';
          img.dataset.gmtLogoTried = '1';
          img.src = B.logo;
          return;
        }


        img.style.visibility = 'hidden';
      }, { once: false });

      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
        img.dispatchEvent(new Event('error'));
      }
    }
    Array.prototype.forEach.call(document.images, handle);

    try {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes || [], function (n) {
            if (n.tagName === 'IMG') handle(n);
            else if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('img'), handle);
          });
        });
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  }







  var CANON_SRC = [
    'https://upload.wikimedia.org/wikipedia/commons/0/0a/Canon_wordmark.svg',

    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Canon_wordmark.svg/500px-Canon_wordmark.svg.png',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Canon_wordmark.svg?width=640'
  ];
  window.GMTCanonSources = CANON_SRC.slice();
  window.gmtCanonFail = function (img) {
    try {
      var i = Number(img.getAttribute('data-canon-i') || 0);


      if (i < CANON_SRC.length) { img.setAttribute('data-canon-i', String(i + 1)); try { img.dataset.gimgAllow = '1'; } catch (_) {} img.src = CANON_SRC[i]; return; }
      img.onerror = null;
      var sp = document.createElement('span');
      sp.textContent = 'Canon';
      sp.setAttribute('style', 'display:inline-flex;align-items:center;justify-content:center;color:#D5001C;font-weight:900;font-size:0.9em;font-family:Cairo,Arial,sans-serif');
      if (img.parentNode) img.parentNode.replaceChild(sp, img);
    } catch (e) { try { img.style.visibility = 'hidden'; } catch (_) {} }
  };

  window.GMTBrand = {
    version: 1.0,
    get: function (k) { return k ? B[k] : B; },
    red: function () { return B.red; },
    css: function (k) { return 'var(--gg-' + k + ',' + (B[k] || '') + ')'; },
    brokenImages: function () { return broken.slice(); },
    refresh: function () { B = build(); inject(); return B; }
  };

  inject();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', guardImages);
  else guardImages();
}());



;












(function (global) {
  'use strict';

  const GMT_DB = {

    MAIN: {
      url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
    },



    WARRANTY: {
      url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
    },


    STORE: {
      url: 'https://tupldwylzrkjzqtaiscv.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1cGxkd3lsenJranpxdGFpc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0OTEzNTQsImV4cCI6MjA5MTA2NzM1NH0.RKsdAg4v7TcuMhBepztJtRdTtsR-f8cMcoDXKmnZXO0',
    },


    STANDBY: { url: '', key: '' },


    SITE: {
      url: 'https://znpakcaizvkwqzhosxvm.supabase.co',
      key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpucGFrY2FpenZrd3F6aG9zeHZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAzMzM0NTMsImV4cCI6MjA5NTkwOTQ1M30.YW3YuT-RRTpKw5WeFHkPeTUcXBBtaQFGCaCrBQWykks',
    },

  };


  GMT_DB.headers = (db, extra) => Object.assign({
    apikey         : db.key,
    Authorization  : 'Bearer ' + db.key,
    'Content-Type' : 'application/json',
  }, extra || {});


  GMT_DB.client = (db) => (global.supabase && global.supabase.createClient)
    ? global.supabase.createClient(db.url, db.key)
    : null;

  Object.freeze(GMT_DB);
  global.GMT_DB = GMT_DB;


















  const GMT_SURFACE = {

    internal: function () {
      if (global.GMT_PUBLIC === true || global.GMT_PUBLIC === 1) return false;
      if (!(global.GMT_INTERNAL === true || global.GMT_INTERNAL === 1)) return false;



      try {
        if (/[?&]w=/.test(location.search) && /guarantee/i.test(location.pathname)) return false;
        if (!localStorage.getItem('gmt_session') && /(hiring|guarantee)\.html/i.test(decodeURIComponent(location.pathname))) return false;
      } catch (e) {}
      return true;
    },
    public: function () { return !GMT_SURFACE.internal(); },

    guard: function (who) {
      if (GMT_SURFACE.internal()) return true;
      if (!GMT_SURFACE._said) { GMT_SURFACE._said = {}; }
      if (!GMT_SURFACE._said[who]) {
        GMT_SURFACE._said[who] = 1;
        try { console.info('[GMT] صفحة عامّة ⇒ أُوقفت الواجهة الداخلية: ' + who); } catch (e) {}
      }
      return false;
    }
  };
  global.GMT_SURFACE = GMT_SURFACE;








  global.GMT_DEFAULT_RATE = global.GMT_DEFAULT_RATE || 140;








  function _r2(x) { return Math.round(x * 100) / 100; }
  function _isWhole(n) { return n >= 1 && Math.abs(n - Math.round(n)) < 1e-9; }
  function _floorOk(v, opt) {
    var mn = Number(opt && opt.min) || 0, wh = Number(opt && opt.whole) || 0;
    return v >= mn && !(wh > 0 && v < wh);
  }
  global.GMTPrice = global.GMTPrice || {


    STRATEGY: false,
    drop: function (P) {
      if (!this.STRATEGY) return 0.01;
      if (P >= 500) return 2.16;
      var d = Math.round(P) % 10;
      if (P < 10) return d === 5 ? 0.03 : 0.01;
      return d === 0 ? 0.01 : d === 5 ? 0.03 : 0.07;
    },
    charm: function (v, opt) {
      var n = Number(v); if (isNaN(n)) return v; if (!_isWhole(n)) return n;
      n = Math.round(n);
      var c = _r2(n - this.drop(n));
      if (_floorOk(c, opt)) return c;
      var c1 = _r2(n - 0.01);
      return _floorOk(c1, opt) ? c1 : n;
    },

    options: function (v, opt) {
      var n = Number(v); if (!(n >= 1)) return null;
      var base = _isWhole(n) ? Math.round(n) : Math.ceil(n);
      var auto = this.charm(base, opt), out = [{ k: 'auto', v: auto, t: 'القاعدة' }];
      var step = base >= 500 ? 50 : 10;
      var dn = _r2(Math.floor((base - 0.0001) / step) * step - (base >= 500 ? 2.16 : 0.01));
      if (dn > 0 && dn < auto - 0.001 && _floorOk(dn, opt)) out.push({ k: 'down', v: dn, t: '↓ أرخص' });
      var upBase = Math.floor(base / 5) * 5 + 5, up = _r2(upBase - (upBase >= 500 ? 2.16 : 0.03));
      if (up > auto + 0.001) out.push({ k: 'up', v: up, t: '↑ ربح أعلى' });
      return out;
    },
    centOff: function (v, opt) { return this.charm(v, opt); }
  };




  var SALE_SEL = '#f-price, #prod-price, #np-price, [data-f="price"], [data-s="price"], #inv-items-tbl td.col-sale [contenteditable="true"]';
  function _val(el) { return el.isContentEditable ? el.textContent.trim() : el.value; }
  function _set(el, v) {
    var s = Number(v).toFixed(2);
    if (el.isContentEditable) el.textContent = s; else el.value = s;
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
  }
  function _optOf(el) {
    try {
      var tr = el.closest && el.closest('tr');
      if (tr && tr.closest('#inv-items-tbl')) {
        var g = function (cls) { var d = tr.querySelector('td.' + cls + ' [contenteditable], td.' + cls + ' .editable'); return d ? parseFloat(d.textContent) || 0 : 0; };
        return { min: g('col-min'), whole: g('col-whole') };
      }
      var f = el.form || document;
      var q = function (sel) { var x = (el.closest && el.closest('.pe-2, form, .modal, .modal-content, [data-pe]')) || f; var e = x.querySelector ? x.querySelector(sel) : null; return e ? parseFloat(e.value) || 0 : 0; };
      return { min: q('#f-net-cost, [data-f="net_cost"], #np-net, #prod-net'), whole: q('#f-wholesale, [data-f="wholesale_price"], #np-whole, #prod-wholesale') };
    } catch (_) { return {}; }
  }
  var _hint = null, _hintFor = null;
  function _hideHint() { if (_hint) _hint.style.display = 'none'; _hintFor = null; }
  function _showHint(el) {
    var n = parseFloat(String(_val(el)).replace(/[^\d.]/g, ''));
    var opts = global.GMTPrice.options(n, _optOf(el));
    if (!opts || !(n >= 1)) { _hideHint(); return; }
    if (!_hint) {
      _hint = document.createElement('div'); _hint.id = 'gmt-price-hint';
      _hint.style.cssText = 'position:fixed;z-index:100000;background:#111827;color:#fff;border-radius:10px;padding:6px 8px;font:800 12px/1.5 Cairo,Tahoma,Arial;box-shadow:0 6px 20px rgba(0,0,0,.25);display:none;direction:rtl;max-width:92vw';
      _hint.addEventListener('mousedown', function (e) { e.preventDefault(); });
      _hint.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pv]'); if (!b || !_hintFor) return;
        var t = _hintFor; t._gmtCharmDone = true; _set(t, b.getAttribute('data-pv')); _hideHint();
      });
      document.body.appendChild(_hint);
    }
    _hintFor = el;
    _hint.innerHTML = '💡 سعر العرض: ' + opts.map(function (o) {
      return '<button type="button" data-pv="' + o.v + '" style="margin:0 3px;padding:2px 8px;border-radius:8px;border:0;cursor:pointer;font:inherit;background:' + (o.k === 'auto' ? '#16a34a' : '#374151') + ';color:#fff">' + o.v.toFixed(2) + ' <small style="opacity:.8">' + o.t + '</small></button>';
    }).join('');
    var r = el.getBoundingClientRect();
    _hint.style.display = 'block';
    var top = r.bottom + 4; if (top + 40 > innerHeight) top = r.top - 40;
    _hint.style.top = Math.max(4, top) + 'px';
    _hint.style.left = Math.max(4, Math.min(innerWidth - _hint.offsetWidth - 4, r.left + r.width / 2 - _hint.offsetWidth / 2)) + 'px';
  }
  try {
    document.addEventListener('input', function (e) {
      if (!global.GMTPrice.STRATEGY) return;
      var el = e.target && e.target.closest && e.target.closest(SALE_SEL); if (!el || el.disabled) return;
      if (el._gmtCharmDone) { el._gmtCharmDone = false; return; }
      _showHint(el);
    }, true);
    document.addEventListener('focusout', function (e) {
      if (!global.GMTPrice.STRATEGY) return;
      var el = e.target && e.target.closest && e.target.closest(SALE_SEL); if (!el) return;
      setTimeout(function () {
        if (_hintFor === el) _hideHint();
        var raw = String(_val(el)).trim(); if (!raw) return;
        var n = Number(raw); if (!_isWhole(n)) return;
        var c = global.GMTPrice.charm(n, _optOf(el));
        if (c !== n) { el._gmtCharmDone = true; _set(el, c); }
      }, 0);
    }, true);
  } catch (_) {}






  var IMG_MAX_SIDE = 1600, IMG_Q = 0.85, IMG_CACHE = 'max-age=2592000';
  async function _shrinkImage(blob) {
    try {
      if (!blob || !/^image\/(jpe?g|png|webp)$/i.test(blob.type || '')) return blob;
      var bmp = await createImageBitmap(blob);
      var w = bmp.width, h = bmp.height, big = Math.max(w, h);
      if (big <= IMG_MAX_SIDE && blob.size < 250 * 1024) { try { bmp.close(); } catch (_) {} return blob; }
      var k = big > IMG_MAX_SIDE ? IMG_MAX_SIDE / big : 1, cw = Math.round(w * k), ch = Math.round(h * k);
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, 0, 0, cw, ch); try { bmp.close(); } catch (_) {}
      var type = /png/i.test(blob.type) ? 'image/png' : /webp/i.test(blob.type) ? 'image/webp' : 'image/jpeg';
      var out = await new Promise(function (r) { cv.toBlob(r, type, type === 'image/png' ? undefined : IMG_Q); });
      return (out && out.size && out.size < blob.size) ? out : blob;
    } catch (_) { return blob; }
  }
  global.GMTShrinkImage = _shrinkImage;
  try {
    if (global.fetch && !global.__gmtImgUpHook) {
      global.__gmtImgUpHook = true;
      var _f0 = global.fetch.bind(global);
      global.fetch = function (input, init) {
        try {
          var url = typeof input === 'string' ? input : (input && input.url) || '';
          var m = String((init && init.method) || 'GET').toUpperCase();
          if ((m === 'POST' || m === 'PUT') && /\/storage\/v1\/object\/products-images\//.test(url) && !/\.json(\?|$)/i.test(url) && init && init.body) {
            var body = init.body;
            if (typeof Blob !== 'undefined' && body instanceof Blob && /^image\//i.test(body.type || '')) {
              return _shrinkImage(body).then(function (nb) {
                var hd = new Headers(init.headers || {}); hd.set('cache-control', IMG_CACHE); if (nb.type) hd.set('Content-Type', nb.type);
                return _f0(input, Object.assign({}, init, { body: nb, headers: hd }));
              });
            }
            if (typeof FormData !== 'undefined' && body instanceof FormData) {
              var ents = []; body.forEach(function (v, k2) { ents.push([k2, v]); });
              if (ents.some(function (e) { return e[1] instanceof Blob && /^image\//i.test(e[1].type || ''); })) {
                return Promise.all(ents.map(function (e) { return (e[1] instanceof Blob && /^image\//i.test(e[1].type || '')) ? _shrinkImage(e[1]).then(function (nb) { return [e[0], nb, e[1].name]; }) : Promise.resolve([e[0], e[1]]); }))
                  .then(function (list) {
                    var fd = new FormData();
                    list.forEach(function (e) { if (e[0] === 'cacheControl') fd.append('cacheControl', '2592000'); else if (e[1] instanceof Blob) fd.append(e[0], e[1], e[2] || 'image'); else fd.append(e[0], e[1]); });
                    if (!list.some(function (e) { return e[0] === 'cacheControl'; })) fd.append('cacheControl', '2592000');
                    return _f0(input, Object.assign({}, init, { body: fd }));
                  });
              }
            }
          }
        } catch (_) {}
        return _f0(input, init);
      };
    }
  } catch (_) {}




  global.GMTPhone = global.GMTPhone || {};
  (function (P) {
    P.digits = P.digits || function (p) {
      return String(p == null ? '' : p).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; })
        .replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x6F0; }).replace(/\D/g, '');
    };
    P.norm = function (p) { return P.digits(p).replace(/^(00963|963|0)/, ''); };
    P.local = function (p) {
      var d = P.digits(p);
      if (d.indexOf('9639') === 0) return '0' + d.slice(3);
      if (d.indexOf('9630') === 0) return d.slice(3);
      if (d.indexOf('009639') === 0) return '0' + d.slice(5);
      return d;
    };
    P.sy09 = function (p) {
      var d = P.digits(p).replace(/^00963/, '').replace(/^963/, '');
      if (/^9\d{8}$/.test(d)) d = '0' + d;
      return /^09\d{8}$/.test(d) ? d : '';
    };
    P.wa = function (p) {
      var s = String(p == null ? '' : p).trim(), d = P.digits(s);
      if (!d) return '';
      if (s.charAt(0) === '+') return d;
      if (d.indexOf('00') === 0) return d.slice(2);
      if (d.charAt(0) === '0') return '963' + d.slice(1);
      if (/^9\d{8}$/.test(d)) return '963' + d;
      return d;
    };
  })(global.GMTPhone);
})(window);



;



















(function () {
  'use strict';
  if (window.GMTUI) return;

  const RED = '#D5001C';























  const TRANSIT_KEYS = [
    'germany', 'deutschland', 'de', 'المانيا', 'ألمانيا',
    'china', 'zhongguo', 'cn', 'الصين'
  ];
  window.GMTTransit = {
    keys: TRANSIT_KEYS.slice(),

    is: function (keyOrName) {
      const v = String(keyOrName == null ? '' : keyOrName).toLowerCase().trim();
      if (!v) return false;


      const toks = v.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
      return TRANSIT_KEYS.some(function (k) { return k.length <= 2 ? toks.indexOf(k) !== -1 : v.indexOf(k) !== -1; });
    },

    filterOut: function (arr, get) {
      const g = get || function (x) { return x; };
      return (Array.isArray(arr) ? arr : []).filter(function (x) {
        return !window.GMTTransit.is(g(x));
      });
    }
  };


























  window.GMTCancelModal = {
    open: function (shortId, ids) {
      ids = ids || {};
      var f = document.getElementById(ids.field || 'cancelWarrantyId');
      var r = document.getElementById(ids.reason || 'cancelReason');
      var e = document.getElementById(ids.error || 'cancelReasonError');
      var m = document.getElementById(ids.modal || 'cancelModal');
      if (f) f.value = shortId;
      if (r) r.value = '';
      if (e) e.classList.add('hidden');
      if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }

      try { if (r) r.focus(); } catch (_) {}
    },
    close: function (ids) {
      ids = ids || {};
      var m = document.getElementById(ids.modal || 'cancelModal');
      if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
    }
  };




  window.GMTClock = window.GMTClock || (function () {
    var C = { offset: 0, synced: false, warned: false };
    try { var s = JSON.parse(sessionStorage.getItem('gmt_clock') || 'null'); if (s && Date.now() - s.t < 3600e3) { C.offset = s.o; C.synced = true; } } catch (_) {}
    C.now = function () { return new Date(Date.now() + C.offset); };
    C.iso = function () { return C.now().toISOString(); };
    C.today = function () {
      var d = C.now();
      try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
      catch (_) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    };
    C.dayStart = function () { return new Date(C.today() + 'T00:00:00+03:00'); };
    C.sync = function (force) {
      if (C._p && !force) return C._p;
      C._p = (async function () {
        try {
          var db = (window.GMT_DB && window.GMT_DB.MAIN) || {}, url = db.url || (window.GMTCreds && GMTCreds().url), key = db.key || (window.GMTCreds && GMTCreds().key);
          if (!url || !key) return C;
          var t0 = Date.now();
          var r = await fetch(url + '/rest/v1/rpc/gmt_server_now', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: '{}' });
          var t1 = Date.now(); if (!r.ok) return C;
          var srv = Date.parse(String(await r.json()).replace(' ', 'T')); if (!isFinite(srv)) return C;
          C.offset = Math.round(srv - (t0 + t1) / 2); C.synced = true;
          try { sessionStorage.setItem('gmt_clock', JSON.stringify({ o: C.offset, t: Date.now() })); } catch (_) {}
          if (Math.abs(C.offset) > 5 * 60e3 && !C.warned) {
            C.warned = true;
            var m = Math.round(Math.abs(C.offset) / 60e3), txt = m >= 1440 ? Math.round(m / 1440) + ' يوم' : m >= 60 ? Math.round(m / 60) + ' ساعة' : m + ' دقيقة';
            var msg = '⏱️ ساعة هالجهاز ' + (C.offset > 0 ? 'متأخّرة' : 'مقدّمة') + ' ' + txt + ' — النظام عم يعتمد ساعة الخادم، بس صلّح ساعة الجهاز';
            try { (window.showToast || function () {})(msg, 'warn'); } catch (_) {}
            try { window.GMTBug && GMTBug.log && GMTBug.log('warn', msg, { type: 'clock_skew', offset_ms: C.offset }); } catch (_) {}
          }
        } catch (_) {}
        return C;
      })();
      return C._p;
    };
    return C;
  })();

  window.GMTCreds = function () {
    var g = window;
    var url = g.SB || g.SUPABASE_URL || (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.url) || '';
    var key = g.KEY || g.SUPABASE_ANON_KEY || (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.key) || '';
    return { url: url, key: key };
  };

























  var ETA_BASE_MIN = 24, ETA_BASE_MAX = 32;
  var ETA_EXTRA_H  = 9;

  var ETA_DAYS = { 'سات': [3, 5], 'القدموس': [3, 5], 'الرافدين': [4, 7], 'هافال': [4, 7] };
  function etaDays(company) {
    var c = _norm(company), k; if (!c) return null;
    for (k in ETA_DAYS) if (k === 'سات' ? /(^|\s)سات(\s|$)|(^|[^a-z])sat([^a-z]|$)/i.test(c) : c.indexOf(_norm(k)) !== -1) return ETA_DAYS[k];
    return null;
  }


  var ETA_SLOW_COMPANIES = ['القدموس', 'الفاتح', 'الرافدين', 'هافال'];






















  var ETA_SLOW_ROOTS = ['السويداء', 'طرطوس', 'اللاذقية'];


  var _slowCities = null;
  function slowCities() {
    if (_slowCities) return _slowCities;
    var set = {};
    ETA_SLOW_ROOTS.forEach(function (r) { set[_norm(r)] = r; });
    try {
      var data = (window.GMTOffices && window.GMTOffices.data) || null;
      if (data) {
        Object.keys(data).forEach(function (co) {
          Object.keys(data[co] || {}).forEach(function (city) {
            var nc = _norm(city);


            ETA_SLOW_ROOTS.forEach(function (root) {
              if (nc === _norm(root)) set[nc] = city;
            });
          });
        });
      }
    } catch (e) {}


    ['جبلة', 'بانياس'].forEach(function (c) {
      try {
        var found = false, data2 = (window.GMTOffices && window.GMTOffices.data) || {};
        Object.keys(data2).forEach(function (co) {
          if (Object.keys(data2[co] || {}).some(function (x) { return _norm(x) === _norm(c); })) found = true;
        });
        if (found) set[_norm(c)] = c;
      } catch (e) {}
    });
    _slowCities = set;
    return set;
  }

  function _norm(x) {
    return String(x == null ? '' : x)
      .replace(/[ً-ْٰ]/g, '')
      .replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }

  window.GMTEta = {
    BASE_MIN: ETA_BASE_MIN,
    BASE_MAX: ETA_BASE_MAX,
    EXTRA_H:  ETA_EXTRA_H,
    slowCompanies: ETA_SLOW_COMPANIES.slice(),
    slowRoots: ETA_SLOW_ROOTS.slice(),

    slowAreas: function () { return Object.keys(slowCities()).map(function (k) { return slowCities()[k]; }); },


    isSlowCompany: function (company) {
      var c = _norm(company);
      if (!c) return false;
      return ETA_SLOW_COMPANIES.some(function (k) { return c.indexOf(_norm(k)) !== -1; });
    },

    isSlowArea: function (address) {
      var a = _norm(address);
      if (!a) return false;
      var map = slowCities();
      return Object.keys(map).some(function (k) { return a.indexOf(k) !== -1; });
    },

    extraFor: function (o) {
      o = o || {};
      if (etaDays(o.shipping_company)) return 0;
      if (window.GMTEta.isSlowCompany(o.shipping_company)) return ETA_EXTRA_H;
      if (window.GMTEta.isSlowArea(o.address)) return ETA_EXTRA_H;
      return 0;
    },

    windowFor: function (o) {
      o = o || {};
      var dd = etaDays(o.shipping_company);
      if (dd) return { min: dd[0] * 24, max: dd[1] * 24, extra: 0, why: '', days: dd.slice() };
      var byCompany = window.GMTEta.isSlowCompany(o.shipping_company);
      var byArea    = !byCompany && window.GMTEta.isSlowArea(o.address);
      var extra     = (byCompany || byArea) ? ETA_EXTRA_H : 0;
      return {
        min: ETA_BASE_MIN + extra,
        max: ETA_BASE_MAX + extra,
        extra: extra,
        why: byCompany ? 'شركة ' + String(o.shipping_company || '').trim()
           : (byArea   ? 'منطقةٌ بعيدة' : '')
      };
    },

    text: function (o) {
      var w = window.GMTEta.windowFor(o);
      return w.days ? w.days[0] + '–' + w.days[1] + ' أيام' : w.min + '–' + w.max + ' ساعة';
    }
  };

  window.GMTWaitCache = async function (maxMs) {
    maxMs = maxMs || 8000;
    var start = Date.now();
    while (typeof window.GMTCache === 'undefined') {
      if (Date.now() - start > maxMs) {
        console.error('[GMT] GMTCache لم يُحمّل خلال ' + maxMs + 'ms — تحقّق من gmt-core.js');
        throw new Error('GMTCache غير محمّل — تأكّد أنّ ملفّ gmt-core.js موجودٌ بنفس المجلّد');
      }
      await new Promise(function (r) { setTimeout(r, 50); });
    }
    return window.GMTCache;
  };






















  const ADMIN_SESSION_KEY = 'gmt_admin_mode';
  window.GMTRole = {

    isAdmin: function () {
      try { return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1'; } catch (e) { return false; }
    },

    grant: function (name) {
      try { sessionStorage.setItem(ADMIN_SESSION_KEY, '1'); } catch (e) {}
      try { if (name) sessionStorage.setItem('gmt_admin_name', String(name)); } catch (e) {}
      window.GMTRole.repaint();
    },
    name: function () {
      try { return window.GMTRole.isAdmin() ? (sessionStorage.getItem('gmt_admin_name') || '') : ''; } catch (e) { return ''; }
    },
    revoke: function () {
      try { if (window.GMTRole.isAdmin() && window.GMTOpLog) window.GMTOpLog.log({ action: 'admin_logout', entity: 'admin_accounts', entityName: window.GMTRole.name() }); } catch (e) {}
      try { sessionStorage.removeItem(ADMIN_SESSION_KEY); sessionStorage.removeItem('gmt_admin_name'); sessionStorage.removeItem('gmt_sov_ok'); sessionStorage.removeItem('gmt_adm_tok'); sessionStorage.removeItem('gmt_adm_sess'); } catch (e) {}

      try { localStorage.removeItem('gmt_admin_auth'); } catch (e) {}
      window.GMTRole.repaint();
    },

    requireAdmin: async function (whatFor) {
      if (window.GMTRole.isAdmin()) return true;

      if (window.GMTAuth && window.GMTAuth.admin && window.GMTAuth.admin.login) {
        const nm = await window.GMTAuth.admin.login(whatFor || 'هذا الإجراء');
        return !!nm;
      }
      if (!window.GMTAuth || !window.GMTAuth.ask) return true;
      const ok = await window.GMTAuth.ask('sovereign',
        '🔒 ' + (whatFor || 'هذا الإجراء') + ' — للأدمن');
      if (ok) window.GMTRole.grant();
      return !!ok;
    },

    dimStyle: function () {
      return window.GMTRole.isAdmin() ? '' : 'opacity:.42;';
    },
    dimTitle: function (base) {
      return window.GMTRole.isAdmin() ? (base || '') : ((base || '') + ' — للأدمن 🔒');
    },

    guard: async function (whatFor, fn) {
      if (!(await window.GMTRole.requireAdmin(whatFor))) return false;
      try { if (typeof fn === 'function') await fn(); } catch (e) { console.warn('[GMT] إجراءٌ محميّ فشل:', e && e.message); }
      return true;
    },

    _repaint: null,
    onRepaint: function (fn) { window.GMTRole._repaint = fn; },
    repaint: function () {
      try { document.documentElement.classList.toggle('gmt-is-adm', window.GMTRole.isAdmin()); } catch (e) {}
      try { if (window.GMTRole._repaint) window.GMTRole._repaint(); } catch (e) {}
    },



    protect: function (name, whatFor, scope) {
      scope = scope || window;
      var orig = scope[name];
      if (typeof orig !== 'function' || orig.__gmtProtected) return;
      var wrapped = async function () {
        if (!(await window.GMTRole.requireAdmin(whatFor))) return;
        return orig.apply(this, arguments);
      };
      wrapped.__gmtProtected = true;
      scope[name] = wrapped;
    }
  };








  window.GMTProdGroup = {
    extras: function (p) {
      var v = p && p.extra_groups;
      if (!v) return [];
      if (Array.isArray(v)) return v.map(function (x) { return String(x).trim(); }).filter(Boolean);
      return String(v).split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean);
    },
    inGroup: function (p, g) {
      if (!p || !g) return false;
      if ((p.group_name || '') === g) return true;
      return window.GMTProdGroup.extras(p).indexOf(g) >= 0;
    },
    join: function (list) { return (list || []).filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(','); }
  };



  (function () {
    function mark() { try { document.documentElement.classList.toggle('gmt-is-adm', window.GMTRole.isAdmin()); } catch (e) {} }
    mark();
    try {
      var st = document.createElement('style');
      st.id = 'gmt-role-style';
      st.textContent = 'html:not(.gmt-is-adm) [data-admin]{opacity:.42;filter:grayscale(.4)}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest && e.target.closest('[data-admin]');
      if (!el || window.GMTRole.isAdmin()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      window.GMTRole.requireAdmin(el.getAttribute('data-admin') || '').then(function (ok) {
        if (!ok) return;
        mark();
        try { el.click(); } catch (_) {}
      });
    }, true);
  })();






















  const MGMT_BRANCH_KEYS = ['haleb', 'aleppo', 'hlb', 'halb', 'حلب'];




  const BRANCH_AR = {
    haleb: 'حلب', homs: 'حمص', daraa: 'درعا', kurani: 'الكوراني',
    sarmada: 'سرمدا', fakhouri: 'الفاخوري', hny_sbyl: 'هاني سبيل',
    germany: 'ألمانيا', china: 'الصين'
  };

  window.GMTBranch = {
    mgmtKeys: MGMT_BRANCH_KEYS.slice(),


    isMgmt: function (keyOrName) {
      const v = String(keyOrName == null ? '' : keyOrName).toLowerCase().trim();
      if (!v) return false;

      const toks = v.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
      return MGMT_BRANCH_KEYS.some(function (k) { return (/^[a-z]+$/.test(k) && k.length <= 4) ? toks.indexOf(k) !== -1 : v.indexOf(k) !== -1; });
    },


    isTransit: function (keyOrName) {
      return !!(window.GMTTransit && window.GMTTransit.is(keyOrName));
    },


    isSalesBranch: function (keyOrName) {
      const v = String(keyOrName == null ? '' : keyOrName).trim();
      return !!v && !window.GMTBranch.isTransit(v);
    },



    label: function (key, rows) {
      const k = String(key == null ? '' : key).trim();
      if (!k) return '';
      if (Array.isArray(rows)) {
        const hit = rows.find(function (b) {
          return String(b && (b.key_name || b.key) || '').toLowerCase() === k.toLowerCase();
        });
        const nm = hit && (hit.display_name || hit.displayName || hit.label);
        if (nm) return nm;
      }
      return BRANCH_AR[k.toLowerCase()] || k;
    },


    findMgmt: function (rows) {
      const hit = (Array.isArray(rows) ? rows : []).find(function (b) {
        return window.GMTBranch.isMgmt(b && (b.key_name || b.key)) ||
               window.GMTBranch.isMgmt(b && (b.display_name || b.displayName));
      });
      if (hit) {
        return {
          key:  String(hit.key_name || hit.key || 'haleb'),
          name: String(hit.display_name || hit.displayName || 'حلب')
        };
      }
      return { key: 'haleb', name: 'حلب' };
    }
  };













  (function () {
    var LS = 'gmt_branch_registry_v1';

    var DEF = [
      { k: 'homs', ar: 'حمص', b: 0, t: 0, s: 0, o: 0 }, { k: 'daraa', ar: 'درعا', b: 1, t: 1, s: 1, o: 1 },
      { k: 'haleb', ar: 'حلب', b: 1, t: 1, s: 1, o: 2 }, { k: 'kurani', ar: 'الكوراني', b: 0, t: 0, s: 0, o: 3 },
      { k: 'fakhouri', ar: 'الفاخوري', b: 1, t: 1, s: 0, o: 5 }, { k: 'hny_sbyl', ar: 'هاني سبيل', b: 0, t: 0, s: 0, o: 11 },
      { k: 'sarmada', ar: 'هاني اعظمية', b: 0, t: 0, s: 0, o: 12 },
      { k: 'germany', ar: 'ألمانيا', b: 1, t: 1, s: 1, o: 20 }, { k: 'china', ar: 'الصين', b: 1, t: 1, s: 1, o: 21 }
    ];
    var COLORS = { haleb: '#d5001c', homs: '#15803d', daraa: '#1d4ed8', kurani: '#b45309', fakhouri: '#7c3aed', hny_sbyl: '#0e7490', sarmada: '#be185d', germany: '#334155', china: '#b91c1c' };
    var ROWS = null, P = null;
    function fromRows(rs) {
      return (rs || []).map(function (r) {
        return { k: String(r.key_name || r.k || '').trim(), ar: r.display_name || r.ar || '', b: (r.is_branch != null ? r.is_branch : r.b) ? 1 : 0,
          t: (r.include_in_total != null ? r.include_in_total : r.t) ? 1 : 0, s: (r.show_table != null ? r.show_table : r.s) ? 1 : 0, o: +(r.sort_order != null ? r.sort_order : r.o) || 0 };
      }).filter(function (r) { return r.k; });
    }
    function rows() {
      if (ROWS) return ROWS;
      try { var c = JSON.parse(localStorage.getItem(LS) || 'null'); if (c && c.length) { ROWS = c; return ROWS; } } catch (_) {}
      return DEF;
    }
    function isTr(k) { return window.GMTTransit && window.GMTTransit.is ? !!window.GMTTransit.is(k) : (k === 'germany' || k === 'china'); }

    function isQtyCol(r) { return r.b || DEF.some(function (d) { return d.k === r.k; }); }
    function list(kind) {
      kind = kind || 'stock';
      return rows().slice().sort(function (a, b) { return a.o - b.o; }).filter(function (r) {
        if (kind === 'audit') return isQtyCol(r);
        if (!r.b) return false;
        if (kind === 'shown') return !!r.s;
        if (kind === 'transit') return isTr(r.k);
        if (!r.t) return false;
        if (kind === 'local') return !isTr(r.k);
        return true;
      });
    }
    var B = window.GMTBranch;

    B.keys = function (kind) { return list(kind).map(function (r) { return r.k; }); };

    B.list = function (kind) {
      return list(kind).map(function (r) { return { key: r.k, name: r.ar || BRANCH_AR[r.k] || r.k, transit: isTr(r.k), shown: !!(r.b && r.s), stock: !!(r.b && r.t), gone: !r.b, color: COLORS[r.k] || '#475569' }; });
    };

    B.names = function (kind) { var o = {}; B.list(kind || 'audit').forEach(function (x) { o[x.key] = x.name; }); return o; };
    B.color = function (k) { return COLORS[String(k || '').toLowerCase()] || '#475569'; };
    B.isGone = function (k) { var r = rows().filter(function (x) { return x.k === k; })[0]; return !!r && !r.b; };

    B.load = function (force) {
      if (P && !force) return P;
      var d = window.GMT_DB && window.GMT_DB.MAIN;
      if (!d || typeof fetch !== 'function') return (P = Promise.resolve(B.keys()));
      P = fetch(d.url + '/rest/v1/inv_columns?select=key_name,display_name,is_branch,show_table,include_in_total,sort_order&order=sort_order.asc',
        { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key }, cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (a) {
          var R = fromRows(a).filter(isQtyCol);
          if (R.length) { ROWS = R; try { localStorage.setItem(LS, JSON.stringify(R)); } catch (_) {} }
          try { window.dispatchEvent(new CustomEvent('gmt:branches', { detail: B.keys() })); } catch (_) {}
          return B.keys();
        }).catch(function () { return B.keys(); });
      return P;
    };
    B._set = function (r) { ROWS = r ? fromRows(r) : null; };
    try { setTimeout(function () { B.load(); }, 1500); } catch (_) {}
  })();















  const _empty = function (v) {
    return v === null || v === undefined || v === '' ||
           (typeof v === 'string' && v.trim() === '');
  };
  window.GMTFormat = {

    money: function (v, cur) {
      if (_empty(v)) return '—';
      const n = Number(v);
      if (!isFinite(n)) return '—';
      const s = n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return (cur === false) ? s : ('$' + s);
    },

    num: function (v) {
      if (_empty(v)) return '—';
      const n = Number(v);
      if (!isFinite(n)) return '—';
      return Math.round(n).toLocaleString('en-US');
    },

    date: function (v) {
      const d = (v instanceof Date) ? v : new Date(v || Date.now());
      if (isNaN(d.getTime())) return '—';
      try { return d.toLocaleDateString('ar-SY', { day: '2-digit', month: 'long', year: 'numeric' }); }
      catch (e) { return d.toISOString().slice(0, 10); }
    },

    stamp: function (v) {
      const d = (v instanceof Date) ? v : new Date(v || Date.now());
      if (isNaN(d.getTime())) return '—';
      const p = function (x) { return String(x).padStart(2, '0'); };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
             ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    },

    pct: function (v, digits) {
      if (_empty(v)) return '—';
      const n = Number(v);
      if (!isFinite(n)) return '—';
      return n.toFixed(digits == null ? 1 : digits) + '٪';
    }
  };



























  window.GMTWhatsApp = {

    digits: function (phone) {
      var raw = String(phone == null ? '' : phone).trim(), d = raw.replace(/[^0-9]/g, '');
      if (!d) return '';

      if ((/^\+/.test(raw) || /^00/.test(d)) && !/^(00)?963/.test(d)) return d.replace(/^00/, '');
      d = d.replace(/^(00963|963|0)/, '');
      if (!d) return '';
      return '963' + d;
    },

    webURL: function (phone, text) {
      var num = window.GMTWhatsApp.digits(phone);
      var q = text ? '?text=' + encodeURIComponent(text) : '';
      return 'https://wa.me/' + (num || '') + q;
    },

    open: function (phone, text, opts) {
      opts = opts || {};
      var business = opts.business !== false;
      var num = window.GMTWhatsApp.digits(phone);
      var web = window.GMTWhatsApp.webURL(num, text);
      var isAndroid = /Android/i.test(navigator.userAgent || '');
      var url = web;
      if (business && isAndroid) {
        url = 'intent://send?' +
              (num ? 'phone=' + num + '&' : '') +
              'text=' + encodeURIComponent(text || '') +
              '#Intent;scheme=whatsapp;package=com.whatsapp.w4b;' +
              'S.browser_fallback_url=' + encodeURIComponent(web) + ';end';
      }
      try { return window.open(url, '_blank'); }
      catch (e) { try { return window.open(web, '_blank'); } catch (_) { return null; } }
    }
  };















  var CS_PLACEHOLDERS = ['963900000000', '900000000', '0000000000'];
  window.GMTContact = {



    set: function (v) {
      v = String(v || '').trim();
      try { localStorage.setItem('gmt_cs_phone', v); localStorage.setItem('gmt_cs_phone_pub', v); } catch (_) {}
      try { window.GMTContact.apply(); } catch (_) {}
      if (window.GMTEndpoint && window.GMTEndpoint.setSetting) return window.GMTEndpoint.setSetting('gmt_cs_phone', v);
      var d = window.GMT_DB && window.GMT_DB.MAIN; if (!d || !d.url) return Promise.resolve({ system: false, why: 'لا اتصال بالقاعدة' });
      var H = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' };
      return fetch(d.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: H, body: JSON.stringify({ key: 'gmt_cs_phone', value: v }) })
        .then(function (r) { return { system: r.ok, why: r.ok ? '' : 'HTTP ' + r.status }; }).catch(function (e) { return { system: false, why: e && e.message }; });
    },

    refresh: function () {
      var d = window.GMT_DB && window.GMT_DB.MAIN; if (!d || !d.url) return Promise.resolve('');
      try { var at = +localStorage.getItem('gmt_cs_phone_pub_at') || 0; if (Date.now() - at < 30 * 60 * 1000) return Promise.resolve(localStorage.getItem('gmt_cs_phone_pub') || ''); } catch (_) {}
      return fetch(d.url + '/rest/v1/gmt_settings?key=eq.gmt_cs_phone&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })
        .then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
          var v = rows && rows[0] && rows[0].value ? String(rows[0].value).trim() : '';
          try { localStorage.setItem('gmt_cs_phone_pub', v); localStorage.setItem('gmt_cs_phone_pub_at', String(Date.now())); } catch (_) {}
          try { window.GMTContact.apply(); } catch (_) {}
          return v;
        }).catch(function () { return ''; });
    },

    whatsapp: function () {
      var raw = '';
      try { raw = localStorage.getItem('gmt_cs_phone') || localStorage.getItem('gmt_cs_phone_pub') || ''; } catch (_) {}
      if (!raw) {

        try { raw = (window.GMT_STORE_WHATSAPP || ''); } catch (_) { raw = ''; }
      }
      var n = window.GMTWhatsApp ? window.GMTWhatsApp.digits(raw) : String(raw || '').replace(/[^0-9]/g, '');
      if (!n) return '';
      if (CS_PLACEHOLDERS.indexOf(n) !== -1) return '';
      return n;
    },

    isPlaceholder: function (v) {
      var n = window.GMTWhatsApp ? window.GMTWhatsApp.digits(v) : String(v || '').replace(/[^0-9]/g, '');
      return !n || CS_PLACEHOLDERS.indexOf(n) !== -1;
    },

    apply: function (root) {
      var num = window.GMTContact.whatsapp();
      var nodes = (root || document).querySelectorAll('[data-gmt-contact="whatsapp"]');
      Array.prototype.forEach.call(nodes, function (el) {
        if (!num) {
          el.style.display = 'none';
          return;
        }
        el.style.display = '';
        var txt = el.getAttribute('data-gmt-contact-text') || '';
        el.setAttribute('href', 'https://wa.me/' + num + (txt ? '?text=' + encodeURIComponent(txt) : ''));
      });
    }
  };
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { window.GMTContact.apply(); window.GMTContact.refresh(); });
    } else { window.GMTContact.apply(); window.GMTContact.refresh(); }
  } catch (_) {}





















  const WARRANTY_HINTS = [
    /كامي?را/, /كاميرات/, /بودي/, /body/i, /\bdslr\b/i, /mirrorless/i,
    /عدس[ةات]/, /\blens(es)?\b/i, /objectif/i,
    /canon|nikon|sony|fuji|panasonic|lumix|olympus|sigma|tamron/i
  ];
  window.GMTWarrantyScope = {
    hints: WARRANTY_HINTS.slice(),

    textMatches: function (txt) {
      const v = String(txt == null ? '' : txt).trim();
      if (!v) return false;
      return WARRANTY_HINTS.some(function (re) { return re.test(v); });
    },

    typeMatches: function (txt) {
      const v = String(txt == null ? '' : txt).trim();
      if (!v) return false;
      return WARRANTY_HINTS.slice(0, -1).some(function (re) { return re.test(v); });
    },




    check: function (prod) {
      const p = prod || {};
      const cat = String(p.category_name || p.category || p['صنف'] || p.cat_name || '').trim();
      const grp = String(p.group_name || p.group || '').trim();
      if (cat || grp) {
        const catOk = !!cat && this.typeMatches(cat), grpOk = !!grp && this.typeMatches(grp);
        if (grpOk) return { ok: true, basis: 'group', why: 'المجموعة «' + grp + '» من الكاميرات/العدسات' };
        if (catOk) return { ok: true, basis: 'category', why: 'الصنف «' + cat + '» يضمّ الكاميرات والعدسات' };
        return cat
          ? { ok: false, basis: 'category', why: 'الصنف «' + cat + '»' + (grp ? ' والمجموعة «' + grp + '»' : '') + ' ليسا من الكاميرات والعدسات' }
          : { ok: false, basis: 'group', why: 'المجموعة «' + grp + '» ليست من الكاميرات/العدسات' };
      }

      const nm = p.name || p.product_name || p;
      const ok = this.textMatches(nm);
      return { ok: ok, basis: 'name',
               why: ok ? 'اسم المنتج يدلّ على كاميرا أو عدسة'
                       : 'لا صنفَ ولا مجموعةَ للمنتج، واسمُه لا يدلّ على كاميرا أو عدسة' };
    }
  };







  const BASE = '';
  const LINKS = {
    pos:            BASE + 'pos.html',
    inventory:      BASE + 'inventory.html',
    admin_pos:      BASE + 'admin_pos.html',
    orders:         BASE + 'orders.html',
    purchases:      BASE + 'purchase.html',
    bridge:         BASE + 'bridge.html',
    store:          BASE + 'store.html',
    admin_store:    BASE + 'admin_store.html',
    warranty_create:BASE + 'guarantee.html',
    warranty_admin: BASE + 'guarantee_admin.html',





    warranty_view:  BASE + 'guarantee.html',
    warranty_search:BASE + 'search.html',
    contracts:      BASE + 'deal.html',

    site:           (function () { try { var u = (localStorage.getItem('gmt_site_public_url') || '').trim(); if (/^https?:\/\//.test(u)) return u; } catch (e) {} return BASE + 'site.html'; })(),
    tracking:       BASE + 'track_order.html',
    backup:         BASE + 'backup.html',

    instagram:      'https://www.instagram.com/canon_general_media_tech963',
  };

  const SEED = {
    gmt_warranty_create_url: LINKS.warranty_create,
    warranty_view_url:       LINKS.warranty_view,
    gmt_store_preview_url:   LINKS.store,
    br_store_url:            LINKS.store,
    gmt_offers_store_url:    LINKS.store,
    admin_inventory_url:     LINKS.inventory,
    br_inv_url:              LINKS.inventory,
    inv_bridge_url:          LINKS.bridge,
  };
  (function seed() {
    try {
      Object.entries(SEED).forEach(([k, v]) => {
        const cur = localStorage.getItem(k);




        let stale = cur && /github\.io\/System-\//.test(cur);



        if (k === 'warranty_view_url' && cur && /(^|\/)search\.html$/.test(cur.trim())) stale = true;
        if (!cur || stale) localStorage.setItem(k, v);
      });
    } catch (_) {}
  })();


  (function styles() {
    const s = document.createElement('style');
    s.textContent = `
      .gu-ov{position:fixed;inset:0;z-index:2147483100;background:rgba(6,8,12,.72);display:flex;align-items:center;
        justify-content:center;padding:18px;font-family:Cairo,system-ui,Arial,sans-serif;direction:rtl;
        animation:gu-fade .16s ease-out;}
      @keyframes gu-fade{from{opacity:0}to{opacity:1}}
      @keyframes gu-up{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
      .gu-box{background:#fff;border-radius:18px;max-width:420px;width:100%;padding:20px 18px 16px;
        box-shadow:0 24px 60px rgba(0,0,0,.4);animation:gu-up .2s ease-out;}
      .gu-ic{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;
        font-size:24px;margin-bottom:10px;background:#fef2f2;color:${RED};}
      .gu-t{font-size:16px;font-weight:900;color:#111;margin-bottom:5px;}
      .gu-m{font-size:13px;font-weight:700;color:#4b5563;line-height:1.85;white-space:pre-wrap;}
      .gu-in{width:100%;margin-top:10px;padding:11px;border:1.5px solid #e5e7eb;border-radius:11px;
        font-size:13px;font-family:inherit;}
      .gu-in:focus{outline:none;border-color:${RED};}
      .gu-btns{display:flex;gap:8px;margin-top:14px;}
      .gu-b{flex:1;border:none;border-radius:12px;padding:12px;font-weight:900;font-size:13.5px;
        font-family:inherit;cursor:pointer;}
      .gu-b.p{background:${RED};color:#fff;} .gu-b.g{background:#eef0f3;color:#374151;}
      .gu-toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:2147483200;
        background:#111;color:#fff;padding:11px 18px;border-radius:14px;font-size:13px;font-weight:800;
        font-family:Cairo,Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);max-width:92vw;direction:rtl;}
    `;
    (document.head || document.documentElement).appendChild(s);
  })();

  function modal({ icon = 'ℹ️', title = 'تنبيه', message = '', input = null, okText = 'حسناً', cancel = false }) {
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'gu-ov';
      ov.innerHTML = `<div class="gu-box">
        <div class="gu-ic">${icon}</div>
        <div class="gu-t">${title}</div>
        <div class="gu-m">${String(message).replace(/</g, '&lt;')}</div>
        ${input !== null ? `<input class="gu-in" id="gu-input" value="${String(input).replace(/"/g, '&quot;')}">` : ''}
        <div class="gu-btns">
          ${cancel ? '<button class="gu-b g" data-x="0">إلغاء</button>' : ''}
          <button class="gu-b p" data-x="1">${okText}</button>
        </div></div>`;
      document.body.appendChild(ov);
      const inp = ov.querySelector('#gu-input');
      if (inp) setTimeout(() => inp.focus(), 60);
      ov.addEventListener('click', (e) => {
        const b = e.target.closest('[data-x]');
        if (!b && e.target !== ov) return;
        const ok = b && b.dataset.x === '1';
        ov.remove();
        resolve(input !== null ? (ok ? (inp ? inp.value : '') : null) : !!ok);
      });
    });
  }

  function toast(msg, ms) {
    const t = document.createElement('div');
    t.className = 'gu-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2800);
  }


  const nativeAlert = window.alert.bind(window);
  window.alert = function (m) {
    if (!document.body) return nativeAlert(m);
    const s = String(m == null ? '' : m);
    const err = /خطأ|فشل|تعذّر|تعذر|لا يمكن|❌|🚫/.test(s);
    modal({ icon: err ? '⚠️' : 'ℹ️', title: err ? 'تنبيه' : 'رسالة', message: s });
  };
  const nativePrompt = window.prompt.bind(window);
  window.prompt = function (m, def) {

    const s = String(m || '');
    if (/رابط|url|link/i.test(s)) {
      if (window.GMTBug) GMTBug.add('warn', 'إعداد', 'الصفحة طلبت رابطاً أثناء العمل: ' + s.slice(0, 80), 'يجب أن يُضبط مسبقاً بـgmt-ui.js (LINKS).');
      const guess = LINKS.warranty_create;
      return def || guess;
    }
    return nativePrompt(m, def);
  };


  let sharing = false;
  async function share(data) {
    if (sharing) { toast('⏳ هناك مشاركة جارية — انتظر ثانية'); return false; }
    sharing = true;
    try {
      if (navigator.canShare && data.files && !navigator.canShare({ files: data.files })) delete data.files;
      if (navigator.share) { await navigator.share(data); return true; }
      throw new Error('المشاركة غير مدعومة بهذا المتصفح');
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (/abort|cancel/i.test(msg)) return false;

      try {
        if (data.files && data.files[0]) {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(data.files[0]);
          a.download = data.files[0].name || 'gmt.png';
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          toast('📥 تعذّرت المشاركة — نُزّلت الصورة بدلاً منها');
        } else if (data.text || data.url) {
          await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join('\n'));
          toast('📋 تعذّرت المشاركة — نُسخ النص للحافظة');
        }
      } catch (_) { toast('تعذّرت المشاركة: ' + msg.slice(0, 60)); }
      if (window.GMTBug) GMTBug.add('warn', 'مشاركة', 'فشل navigator.share: ' + msg.slice(0, 90), 'فُعّل التراجع التلقائي (نسخ/تنزيل).');
      return false;
    } finally {
      setTimeout(() => { sharing = false; }, 700);
    }
  }

  try {
    if (navigator.share) {
      const real = navigator.share.bind(navigator);
      navigator.share = function (d) {
        if (sharing) return Promise.reject(new Error('AbortError: مشاركة جارية'));
        sharing = true;
        return real(d).finally(() => setTimeout(() => { sharing = false; }, 700));
      };
    }
  } catch (_) {}



  function cover(el, css) {
    el.style.cssText = 'position:fixed;inset:0;' + (css || '');
    if (!el.hasAttribute('data-gmt-modal')) el.setAttribute('data-gmt-modal', '');
    return el;
  }
  window.GMTUI = { modal, toast, share, LINKS, cover, alert: window.alert, confirm: (m) => modal({ icon: '❓', title: 'تأكيد', message: m, cancel: true, okText: 'نعم' }) };





  function applyLinks(root) {
    try {
      (root || document).querySelectorAll('[data-gmt-link]').forEach((el) => {
        const [k, h] = String(el.getAttribute('data-gmt-link')).split('#');
        const base = LINKS[k];
        if (!base) { el.style.display = 'none'; return; }
        el.setAttribute('href', base + (h ? '#' + h : ''));
        if (/^https?:/.test(base) && !base.startsWith(BASE)) el.setAttribute('rel', 'noopener');
      });
    } catch (_) {}
  }
  window.GMTUI.applyLinks = applyLinks;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => applyLinks()); else applyLinks();
})();



;
















(function () {
  'use strict';

  const DB_NAME    = 'gmt_cache_db';
  const DB_VERSION = 3;
  const STORE_DATA = 'gmt_collections';
  const STORE_IMG  = 'gmt_images';
  const STORE_META = 'gmt_meta';





  let _dbConn = null;
  let _dbConnPromise = null;
  function openDB() {
    if (_dbConn) return Promise.resolve(_dbConn);
    if (_dbConnPromise) return _dbConnPromise;
    _dbConnPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        _dbConnPromise = null;
        reject(new Error('IndexedDB not supported'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_DATA)) {
          db.createObjectStore(STORE_DATA, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_IMG)) {
          db.createObjectStore(STORE_IMG, { keyPath: 'url' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };

      req.onsuccess  = (e) => {
        _dbConn = e.target.result;

        _dbConn.onclose = () => { _dbConn = null; _dbConnPromise = null; };
        _dbConn.onversionchange = () => { try { _dbConn.close(); } catch(e){} _dbConn = null; _dbConnPromise = null; };
        resolve(_dbConn);
      };
      req.onerror    = (e) => { _dbConnPromise = null; reject(e.target.error); };
      req.onblocked  = ()  => { _dbConnPromise = null; reject(new Error('IndexedDB blocked')); };
    });
    return _dbConnPromise;
  }


  async function dbGet(store, key) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx  = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror   = () => resolve(null);
      });
    } catch (e) { return null; }
  }


  async function dbPut(store, value) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx  = db.transaction(store, 'readwrite');
        const req = tx.objectStore(store).put(value);
        req.onsuccess = () => resolve(true);
        req.onerror   = () => resolve(false);
      });
    } catch (e) { return false; }
  }


  async function dbDelete(store, key) {
    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx  = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror    = () => resolve(false);
      });
    } catch (e) { return false; }
  }


  async function sbRequest(sbConfig, path) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(sbConfig.url + path, {
        headers: {
          'apikey': sbConfig.key,
          'Authorization': 'Bearer ' + sbConfig.key,
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      clearTimeout(timeout);
      throw e;
    }
  }
















  const SH_DB = 'gmt_pos_db', SH_IMG = 'product_images';
  let _shConn = null, _shP = null;
  const _objUrl = new Map();
  function openShared() {
    if (_shConn) return Promise.resolve(_shConn);
    if (_shP) return _shP;
    _shP = new Promise((resolve) => {
      let req;
      try { req = indexedDB.open(SH_DB); } catch (e) { _shP = null; resolve(null); return; }
      req.onupgradeneeded = (e) => {



        const db = e.target.result;
        const mk = (n, o) => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, o); };
        mk('products', { keyPath: 'id' });
        mk('pending_invoices', { autoIncrement: true, keyPath: '_localId' });
        mk('branches', { keyPath: 'key' });
        mk(SH_IMG, { keyPath: 'url' });
        mk('meta', { keyPath: 'key' });
      };
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SH_IMG)) { try { db.close(); } catch (_) {} _shP = null; resolve(null); return; }

        db.onversionchange = () => { try { db.close(); } catch (_) {} _shConn = null; _shP = null; };
        db.onclose = () => { _shConn = null; _shP = null; };
        _shConn = db; resolve(db);
      };
      req.onerror = () => { _shP = null; resolve(null); };
      req.onblocked = () => { _shP = null; resolve(null); };
    });
    return _shP;
  }
  function shReq(mode, fn) {
    return openShared().then((db) => {
      if (!db) return null;
      return new Promise((res) => {
        try {
          const tx = db.transaction(SH_IMG, mode);
          const rq = fn(tx.objectStore(SH_IMG));
          if (mode === 'readwrite') {
            tx.oncomplete = () => res(true);

            tx.onerror = tx.onabort = () => { const n = (tx.error && tx.error.name) || ''; res(/Quota/i.test(n) ? 'quota' : false); };
          }
          else { rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); }
        } catch (_) { res(mode === 'readwrite' ? false : null); }
      });
    }).catch(() => null);
  }
  const shGet  = (url) => shReq('readonly', (o) => o.get(url)).then((r) => (r && r.blob) || null);
  const shPut  = (url, blob) => shReq('readwrite', (o) => o.put({ url, blob, cached_at: Date.now() }));
  const shKeys = () => shReq('readonly', (o) => o.getAllKeys()).then((r) => r || []);
  function asSrc(url, blob) {
    let u = _objUrl.get(url);
    if (!u) { u = URL.createObjectURL(blob); _objUrl.set(url, u); }
    return u;
  }

  async function fetchBlob(url) {
    const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const t = setTimeout(() => { try { ctl && ctl.abort(); } catch (_) {} }, 20000);
    try {
      const res = await fetch(url, { mode: 'cors', signal: ctl ? ctl.signal : undefined });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      if (!blob || !blob.size || /^(text\/|application\/json)/i.test(blob.type || '')) throw new Error('الردّ ليس صورة');
      return blob;
    } finally { clearTimeout(t); }
  }
  async function legacyKeys() {
    try {
      const db = await openDB();
      return await new Promise((res) => {
        try { const rq = db.transaction(STORE_IMG, 'readonly').objectStore(STORE_IMG).getAllKeys();
              rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); } catch (_) { res([]); }
      });
    } catch (_) { return []; }
  }



  async function deltaProducts(sbConfig, cacheKey) {
    const DAY = 24 * 3600 * 1000, c = await dbGet(STORE_DATA, cacheKey);
    if (!c || !c.fullAt || Date.now() - c.fullAt > DAY || Date.now() < c.fullAt || !Array.isArray(c.rows) || !c.rows.length) return null;
    const get = p => window.GMTFetchAll ? window.GMTFetchAll(q => sbRequest(sbConfig, q), p) : sbRequest(sbConfig, p);
    const idx = await get('/rest/v1/products?select=id,updated_at&order=id.asc&limit=10000');
    if (!Array.isArray(idx) || !idx.length) return null;
    const have = new Map(); c.rows.forEach(r => { if (r && r.id != null) have.set(String(r.id), r); });
    const dirty = new Set(c.dirty || []);
    const need = idx.filter(x => { const r = have.get(String(x.id)); return !r || dirty.has(String(x.id)) || !x.updated_at || r.updated_at !== x.updated_at; }).map(x => String(x.id));
    if (need.length > 250 || (!window.GMTFetchAll && idx.length >= 1000)) return null;
    const seen = new Set(idx.map(x => String(x.id))); let gone = 0; have.forEach((_, k) => { if (!seen.has(k)) gone++; });
    if (gone > 20 || seen.size !== idx.length) return null;
    const cols = r => Object.keys(r).filter(k => k[0] !== '_').sort().join(), got = new Map();
    const probe = need.length ? need : [String(idx[0].id)];
    for (let i = 0; i < probe.length; i += 60) {
      const part = await sbRequest(sbConfig, '/rest/v1/products?id=in.(' + probe.slice(i, i + 60).map(encodeURIComponent).join(',') + ')');
      if (!Array.isArray(part)) return null;
      part.forEach(r => got.set(String(r.id), r));
    }
    const s1 = got.values().next().value; if (!s1) return null;
    const sig = cols(s1); if (c.rows.some(r => cols(r) !== sig)) return null;
    const rows = [];
    for (const x of idx) { const r = got.get(String(x.id)) || have.get(String(x.id)); if (!r) return null; rows.push(r); }
    await dbPut(STORE_DATA, { key: cacheKey, rows, savedAt: Date.now(), fullAt: c.fullAt });
    return rows;
  }

  const GMTCache = {












    async syncCollection({ name, table, sbConfig, liveFields = [], imageField = 'image_url', idField = 'id' }) {
      const cacheKey  = 'col_' + name;
      const metaKey   = 'meta_' + name;
      const CACHE_TTL = 5 * 60 * 1000;


      let rows = null;
      let offline = false;

      try {

        if (table === 'products' && idField === 'id') {
          const d = await deltaProducts(sbConfig, cacheKey).catch(e => { console.warn('[GMTCache] delta → full:', e && e.message); return null; });
          if (d) { await dbPut(STORE_META, { key: metaKey, count: d.length, updatedAt: Date.now() }); return { rows: d, fromCache: false, offline: false }; }
        }

        const path = `/rest/v1/${table}?order=${idField}.asc&limit=10000`;

        const fresh = window.GMTFetchAll ? await window.GMTFetchAll(p => sbRequest(sbConfig, p), path) : await sbRequest(sbConfig, path);

        if (Array.isArray(fresh)) {
          rows = fresh;


          await dbPut(STORE_DATA, { key: cacheKey, rows, savedAt: Date.now(), fullAt: Date.now() });
          await dbPut(STORE_META, { key: metaKey, count: rows.length, updatedAt: Date.now() });

          return { rows, fromCache: false, offline: false };
        }
      } catch (e) {

        offline = true;
        console.warn('[GMTCache] Supabase unreachable, using cache:', e.message);
      }


      const cached = await dbGet(STORE_DATA, cacheKey);
      if (cached && Array.isArray(cached.rows) && cached.rows.length > 0) {
        return { rows: cached.rows, fromCache: true, offline: true };
      }


      return { rows: [], fromCache: false, offline: true };
    },






    async cacheImage(url) {
      if (!url || url.startsWith('blob:') || url.startsWith('data:')) return url;
      if (_objUrl.has(url)) return _objUrl.get(url);


      const b = await shGet(url);
      if (b) return asSrc(url, b);


      const cached = await dbGet(STORE_IMG, url);
      if (cached && cached.dataUrl) return cached.dataUrl;


      try {
        const blob = await fetchBlob(url);
        const ok = await shPut(url, blob);
        if (ok === 'quota') return asSrc(url, blob);
        if (ok !== true) {

          const dataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
          if (dataUrl.length < 2 * 1024 * 1024) await dbPut(STORE_IMG, { url, dataUrl, cachedAt: Date.now() });
          return dataUrl;
        }
        return asSrc(url, blob);
      } catch (e) {
        return url;
      }
    },


    async cachedImage(url) {
      if (!url || url.startsWith('blob:') || url.startsWith('data:')) return url;
      if (_objUrl.has(url)) return _objUrl.get(url);
      const b = await shGet(url);
      if (b) return asSrc(url, b);
      const c = await dbGet(STORE_IMG, url);
      return (c && c.dataUrl) || null;
    },





    async storeImage(url) {
      if (!url || !/^https?:/i.test(url)) return 'skip';
      if (await shGet(url)) return 'have';
      const blob = await fetchBlob(url);
      const put = await shPut(url, blob);
      if (put === 'quota') { const e = new Error('مساحة الجهاز امتلأت'); e.code = 'quota'; throw e; }
      if (put !== true) throw new Error('تعذّر الحفظ على الجهاز');
      return 'new';
    },


    async imageKeys() {
      const a = await shKeys(), b = await legacyKeys();
      return new Set([].concat(a || [], b || []));
    },







    async posPrefill(rows, syncAt) {
      if (!Array.isArray(rows) || !rows.length) return false;
      const db = await openShared();
      if (!db || !db.objectStoreNames.contains('products') || !db.objectStoreNames.contains('meta')) return false;
      const had = await new Promise((res) => {
        try { const rq = db.transaction('meta', 'readonly').objectStore('meta').get('last_products_sync');
              rq.onsuccess = () => res(!!(rq.result && rq.result.value)); rq.onerror = () => res(true); } catch (_) { res(true); }
      });
      if (had) return false;
      return await new Promise((res) => {
        try {
          const tx = db.transaction(['products', 'meta'], 'readwrite');
          const ps = tx.objectStore('products'); ps.clear();
          const now = Date.now();
          rows.forEach((p) => { if (p && p.id != null) ps.put(Object.assign({}, p, { _cached_at: now })); });
          tx.objectStore('meta').put({ key: 'last_products_sync', value: syncAt || new Date(now).toISOString() });
          tx.objectStore('meta').put({ key: 'prefilled_by', value: 'home-intro' });
          tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false);
        } catch (_) { res(false); }
      });
    },


    async replaceCollection(name, rows) {
      if (!Array.isArray(rows)) return false;
      await dbPut(STORE_DATA, { key: 'col_' + name, rows, savedAt: Date.now(), fullAt: Date.now() });
      await dbPut(STORE_META, { key: 'meta_' + name, count: rows.length, updatedAt: Date.now() });
      return true;
    },






    async bulkPut(name, items) {
      if (!items || !items.length) return;
      const cacheKey = 'col_' + name;

      const cached = await dbGet(STORE_DATA, cacheKey);
      let rows = (cached && Array.isArray(cached.rows)) ? [...cached.rows] : [];


      const at = new Map();
      rows.forEach((r, k) => { if (r && r.id != null) at.set(String(r.id), k); });
      items.forEach(item => {
        const k = item && item.id != null ? at.get(String(item.id)) : undefined;
        if (k !== undefined) {
          rows[k] = { ...rows[k], ...item };
        } else {
          at.set(String(item && item.id), rows.length);
          rows.push(item);
        }
      });

      await dbPut(STORE_DATA, { key: cacheKey, rows, savedAt: Date.now(), fullAt: (cached && cached.fullAt) || 0,
        dirty: [...new Set([].concat((cached && cached.dirty) || [], items.map(x => String(x && x.id))))] });
    },





    async invalidate(name) {
      await dbDelete(STORE_DATA, 'col_' + name);
      await dbDelete(STORE_META, 'meta_' + name);
    },




    async clearAll() {
      try {
        const db = await openDB();
        [STORE_DATA, STORE_IMG, STORE_META].forEach(store => {
          const tx = db.transaction(store, 'readwrite');
          tx.objectStore(store).clear();
        });
        try { await shReq('readwrite', (o) => o.clear()); } catch (_) {}
        _objUrl.clear();
        return true;
      } catch (e) {
        return false;
      }
    },




    async getStats() {
      try {
        const db = await openDB();
        const counts = {};
        for (const store of [STORE_DATA, STORE_IMG, STORE_META]) {
          counts[store] = await new Promise(resolve => {
            const tx  = db.transaction(store, 'readonly');
            const req = tx.objectStore(store).count();
            req.onsuccess = () => resolve(req.result);
            req.onerror   = () => resolve(0);
          });
        }
        try { counts.shared_images = (await shKeys()).length; } catch (_) {}
        return counts;
      } catch (e) {
        return {};
      }
    }
  };


  window.GMTCache = GMTCache;


  (async function () {
    try {
      await openDB();
      console.log('[GMTCache] ✅ IndexedDB جاهز');
    } catch (e) {
      console.warn('[GMTCache] ⚠️ IndexedDB غير متاح — سيعمل النظام بدون تخزين محلي:', e.message);

      const _memCache = {};
      window.GMTCache = {
        async syncCollection({ name, table, sbConfig }) {
          const cacheKey = 'col_' + name;
          try {
            const path = `/rest/v1/${table}?order=id.asc&limit=10000`;
            const rows = window.GMTFetchAll ? await window.GMTFetchAll(p => sbRequest(sbConfig, p), path) : await sbRequest(sbConfig, path);
            if (Array.isArray(rows)) {
              _memCache[cacheKey] = rows;
              return { rows, fromCache: false, offline: false };
            }
          } catch (err) {
            if (_memCache[cacheKey]) {
              return { rows: _memCache[cacheKey], fromCache: true, offline: true };
            }
          }
          return { rows: [], fromCache: false, offline: true };
        },
        async cacheImage(url) { return url; },
        async storeImage() { throw new Error('التخزين المحلي غير متاح في هذا المتصفّح'); },
        async cachedImage() { return null; },
        async imageKeys() { return new Set(); },
        async posPrefill() { return false; },
        async replaceCollection(name, rows) { _memCache['col_' + name] = rows; return true; },
        async bulkPut(name, items) {
          const key = 'col_' + name;
          if (!_memCache[key]) _memCache[key] = [];
          items.forEach(item => {
            const idx = _memCache[key].findIndex(r => String(r.id) === String(item.id));
            if (idx >= 0) _memCache[key][idx] = { ..._memCache[key][idx], ...item };
            else _memCache[key].push(item);
          });
        },
        async invalidate(name) { delete _memCache['col_' + name]; },
        async clearAll() { Object.keys(_memCache).forEach(k => delete _memCache[k]); },
        async getStats() { return { memory: Object.keys(_memCache).length }; }
      };
    }
  })();

})();



;






















(function () {
  'use strict';

  window.GMT_FEATURES = [

    {
      id: 'PUR-1', title: 'منع مضاعفة الكميات', status: 'done', severity: 'critical', page: 'المشتريات',
      what: 'كل فاتورة شراء تُدخل الكمية مرة واحدة، لا مرتين.',
      how: 'مصدر واحد لكتابة الكميات هو syncTransitToInv الذي يعيد قراءة القيمة للتحقق. حُذفت الحلقة المكررة القديمة.',
      built: '06_المشتريات.html — syncTransitToInv (~2684). حُذفت حلقتا التعديل عند 2582–2603.',
      watch: 'المفتّش يكشف «كتابة مزدوجة» (نفس PATCH على نفس الصف خلال 3ث). لوحة التدقيق تكشف «زيادة غير مبرَّرة».'
    },
    {
      id: 'PUR-2', title: 'الترحيل الآمن + فكّ الختم', status: 'done', severity: 'critical', page: 'المشتريات',
      what: 'لا تُختم الفاتورة «واصلة» إلا بوصول كل القطع فعلياً. ويمكن فكّ ختم فاتورة خُتمت خطأً.',
      how: 'transfer_moved يتتبّع المُرحَّل فعلياً؛ الختم مشروط بمطابقة المُرحَّل للمطلوب. فكّ الختم يعيد الحالة لـtransit.',
      built: '06_المشتريات.html — markArrived/openArrivalModal/executeArrival. عمود transfer_moved بالقاعدة.',
      watch: 'الفاحص الذاتي: «فواتير مختومة لم تصل كمياتها». لوحة التدقيق: sealedNotMoved.'
    },
    {
      id: 'PUR-6', title: 'اختيار فرع الوجهة + ترحيل جزئي', status: 'done', severity: 'high', page: 'المشتريات',
      what: 'عند الوصول، تختار الفرع والكمية لكل صنف، ويمكن ترحيل جزء وإكمال الباقي لاحقاً.',
      how: 'نافذة openArrivalModal تعرض فروع الوجهة والكميات؛ الترحيل الجزئي يُسجَّل بـtransfer_moved بلا تكرار.',
      built: '06_المشتريات.html — openArrivalModal.',
      watch: 'المفتّش يسجّل خطوات الترحيل؛ عدم اتساق يظهر بلوحة التدقيق.'
    },
    {
      id: 'PUR-7', title: 'توزيع المصاريف على التكلفة', status: 'done', severity: 'high', page: 'المشتريات',
      what: 'الشحن والجمارك تُوزَّع على القطع بالتناسب مع قيمتها ⇒ تكلفة واصلة حقيقية.',
      how: 'computeLandedCosts يوزّع المصاريف نسبةً لقيمة كل سطر ويكتب cost_price = التكلفة الواصلة.',
      built: '06_المشتريات.html — computeLandedCosts + landed_cost بالـsnapshot.',
      watch: 'لا مراقبة آلية مباشرة — يُدقَّق يدوياً عبر تقرير العمولات.'
    },
    {
      id: 'PUR-4', title: 'مسودة الفاتورة المحلية', status: 'done', severity: 'medium', page: 'المشتريات',
      what: 'الفاتورة تُحفظ بالجهاز أثناء الكتابة؛ انقطاع النت لا يُضيّعها.',
      how: 'بوت GMTDraft (gmt-staff) يحفظ بـIndexedDB كل 4ث ويعرض الاستعادة عند العودة. يقرأ window.cart/invType/editId.',
      built: '✅ اكتمل فعلياً (2026-08-03): البوت كان موجوداً لكنه معطّل — الصفحة تصرّح cart بـlet (لا تُعلَّق على window) فكان snapshot يرجع null دائماً. صُحّح: cart/invType/editId على window (var).', watch: 'ما قد يفشل: لو أُعيد cart إلى let تنكسر المسودة. جرّب: اكتب فاتورة، أغلق التبويب، أعد الفتح ⇒ يجب أن تُعرض الاستعادة.'
    },


    {
      id: 'INV-5', title: 'حماية تعديل الكمية اليدوي', status: 'done', severity: 'critical', page: 'الجرد',
      what: 'تعديل الكمية يدوياً يتطلب صلاحية سيادية + سبب إجباري + تسجيل.',
      how: 'المودال: حقول الكمية readonly إلا للسيادي. الجدول (startInlineEdit): بوّابة gmt_qty_unlock نفسها + تسجيل السبب بالمراقب.',
      built: '✅ اكتمل (2026-08-03): كان مسار الجدول (دابل-كليك) يتخطّى الحماية — أُغلق. الآن المساران محميّان + كل تعديل يُسجَّل بالسبب (rule OWN-QTY-MANUAL).',
      watch: 'ما قد يفشل: أي PATCH على عمود فرع في products بلا فكّ قفل سيادي = انتهاك INV-5 — يجب أن يرصده المفتّش. تحقّق أن التعديل بلا سبب مسجَّل لا يمرّ.'
    },
    {
      id: 'INV-6', title: 'قفل سعر الشراء بالجرد', status: 'done', severity: 'medium', page: 'الجرد',
      what: 'سعر الشراء لا يُعدَّل من الجرد — من فاتورة الاستيراد فقط (يحمي العمولات).',
      how: 'حقل cost_price مقفل بواجهة تعديل المنتج.',
      built: '03_الجرد.html — تعديل المنتج.', watch: 'المفتّش يكشف أي PATCH على cost_price من الجرد.'
    },
    {
      id: 'INV-9', title: 'لوحة التدقيق الذكية', status: 'done', severity: 'high', page: 'الجرد',
      what: 'تكشف 3 تناقضات: زيادة غير مبرَّرة · فواتير مختومة لم تصل · «بالطريق» بلا رصيد.',
      how: 'gmt-integrity.js يقارن مجموع الفواتير بالمخزون الفعلي ويُخرج الفروق.',
      built: 'gmt-integrity.js — stockGaps/sealedNotMoved/transitMissing.',
      watch: 'هذه الميزة نفسها أداة مراقبة — الفاحص الذاتي يستدعي منطقها.'
    },
    {
      id: 'INV-2', title: 'استيراد Excel', status: 'done', severity: 'medium', page: 'الجرد',
      what: 'قراءة ملف Excel ومطابقة المنتجات بالباركود.',
      how: 'مكتبة SheetJS (كانت غير محمّلة — أُصلح).',
      built: '03_الجرد.html + xlsx.', watch: 'الفاحص الذاتي يتحقق من تحميل المكتبة.'
    },
    {
      id: 'INV-3', title: 'طابعة الملصقات', status: 'done', severity: 'low', page: 'الجرد',
      what: 'بطاقات باركود + QR للمنتجات.',
      how: 'صفحة مستقلة طابعة_الملصقات.html.',
      built: '✅ الصفحة موجودة. أُصلح رابط الزر (2026-08-03): كان يشير لاسم قديم 18_طابعة_الملصقات.html.', watch: 'الفاحص يتحقق من وجود الملف.'
    },
    {
      id: 'INV-8', title: 'فرز المنتجات القديمة', status: 'done', severity: 'medium', page: 'الجرد',
      what: 'منتجات موجودة بلا فاتورة شراء ⇒ فاتورة أثرية تُرضي التدقيق دون لمس الكميات.',
      how: 'أداة بقائمة «المزيد» تُنشئ import_log بحالة arrived + transferred=true + transfer_moved يغطّي الكمية. التكلفة من cost_price المسجّل.',
      built: '✅ بُنيت (2026-08-03) في الجرد.html — مودال ath-modal + منطق مكتفٍ بذاته. لا تعدّل جدول products إطلاقاً.', watch: 'المراقب: يجب ألّا تتغيّر أي كمية بعد الفرز. التدقيق (inv_no_items) يجب أن ينقص.'
    },


    {
      id: 'POS-1', title: 'المرتجع', status: 'done', severity: 'high', page: 'نقطة البيع',
      what: 'إرجاع صنف يعيده للمخزون ويعكس العمولة.',
      how: 'أعمدة original_invoice_id/is_refund/refund_reason (معرّفة في _SQL/1️⃣) + إعادة المخزون عبر increment_branch_stock (_SQL/🔟).',
      built: '✅ العمود موجود بالمخطط الأساسي، والكود يفشل فشلاً ناعماً بلا تجميد إن غاب. لا يحتاج الملف الوهمي GMT_POS_FIXES.', watch: 'الفاحص يتحقق من فحص الإرجاعات السابقة.'
    },
    {
      id: 'POS-4', title: 'صلاحية البيع تحت التكلفة', status: 'done', severity: 'high', page: 'نقطة البيع',
      what: 'ممنوع البيع تحت «الحدّ الأدنى للبيع» (net_cost) على الكل، إلا: جهاز حلب (الشريك) · دور أدمن/سيادي · العروض المُسعّرة مسبقاً · الكوبونات على الإجمالي.',
      how: 'حارس موحّد gmtPriceGuard يُستدعى من كل مسارات تغيير السعر. gmtCanSellBelowCost = أدمن أو حلب.',
      built: '✅ أُصلح (2026-07-17): وُحّدت المسارات على gmtPriceGuard. updPriceCart يمنع ويُرجع السعر ويبلّغ المراقب. changePreviewPrice يمنع أصلاً.',
      watch: 'المراقب يسجّل كل محاولة بيع تحت التكلفة محظورة (OWN-BELOW-COST).'
    },
    {
      id: 'POS-ATOMIC', title: 'الخصم الذرّي للمخزون', status: 'done', severity: 'critical', page: 'نقطة البيع',
      what: 'خصم المخزون بأمان يمنع ضياع كمية عند بيعين متزامنين.',
      how: 'RPC ذرّية decrement_branch_stock/increment_branch_stock (قفل صف FOR UPDATE) — تُرجعان الكمية الجديدة. عند تعذّر الاتصال فقط ترجع لـread-then-write.',
      built: '✅ مطبَّق حيّاً (TASK-0149 · 4 ت2): نسخةٌ واحدة لكلٍّ من add_branch_stock/deduct_branch_stock فوق الدالّتين الذرّيتين — تحقّق حيّ بخصمٍ وإضافةٍ ورفض الخصم فوق الرصيد.',
      watch: 'المراقب يسجّل استخدام fallback فقط عند انقطاع الشبكة (بعد تشغيل 🔟 يجب أن يختفي atomic_fallback).'
    },


    {
      id: 'ADM-4', title: 'لا حذف نهائي للسجلّات المالية (إبطال بأثر)', status: 'done', severity: 'high', page: 'أدمن نقاط البيع',
      what: 'السجلّات المالية لا تُحذف نهائياً — تُبطَل/تُصفَّر مع من ومتى ولماذا، وتبقى للتدقيق.',
      how: 'العمولات: zeroComm (سبب إجباري + zeroed_by/at/reason). الديون والمصاريف: إبطال voided+void_reason/by/at (سبب إجباري) وتُخفى من القائمة — _SQL/1️⃣2️⃣.',
      built: '✅ العمولات + الديون + المصاريف (2026-08-03). ⏳ متبقٍّ: فاتورة الشراء import_log بالمشتريات ما زالت حذفاً نهائياً (مع نسخة احتياطية JSON) — يُحوَّل لإبطال بمتابعة.',
      watch: 'ما قد يفشل: أي DELETE مباشر على gmt_manual_debts/gmt_expenses/invoice_commissions = انتهاك ADM-4. يجب أن يرصده المفتّش. تحقّق أن الإبطال يكتب سبباً.'
    },
    {
      id: 'POS-PROFIT', title: 'رقم ربح الكاشير بالسجل', status: 'done', severity: 'low', page: 'نقطة البيع',
      what: 'كل فاتورة بسجل الكاشير تعرض ربحه برقم كبير معزول. شفافيته تعكس المراجعة: واضح=معتمدة · شبه شفاف=قيد المراجعة.',
      how: 'inv._comm_amount + gmtCommState. opacity حسب الحالة.',
      built: '✅ أُضيف (2026-07-17) بـrenderInvoiceHistory. الكاشير يرى ربحه، الأدمن يرى ربح الشركة.',
      watch: 'لا مراقبة — عرض للكاشير.'
    },
    {
      id: 'ADM-PROFIT', title: 'تصنيف ربح الفاتورة (لون)', status: 'done', severity: 'medium', page: 'أدمن نقاط البيع',
      what: 'لون الفاتورة عند الأدمن يعكس ربح الشركة الحقيقي = (سعر البيع − سعر الشراء) − العمولة، لكل قطعة.',
      how: 'estimateProfitClass تحسب من inv.items بدقة (لا من فرضية العمولة×2). أحمر=لا ربح · أخضر=ربح جيد.',
      built: '✅ أُصلح M-1 (2026-07-17): استبدال الفرضية بالحساب الحقيقي. الكاشير يرى ربحه (نصف فرق الجملة)، الأدمن يرى ربح الشركة.',
      watch: 'المراقب يمكنه رصد تصنيف ربح شاذّ.'
    },
    {
      id: 'ADM-1', title: 'زر الجولة التعليمية', status: 'done', severity: 'medium', page: 'أدمن نقاط البيع',
      what: 'زر يفتح النظام التعليمي (كان ميتاً).',
      how: 'restartTour يفتح gmt-guide.', built: '04_أدمن — restartTour.', watch: 'الفاحص يتحقق من تعريف الدالة.'
    },
    {
      id: 'SETTLE', title: 'التسويات ومنع التحصيل المزدوج', status: 'done', severity: 'high', page: 'التسويات',
      what: 'كل عمولة تُدفع تُختم برقم تسوية لمنع دفعها مرتين. وحساب صندوق كل فرع.',
      how: 'gmt-settlements.js: compute يفصل المُعلّق/المستحق/المدفوع؛ stampPay يختم بـpaid=true.',
      built: '✅ الصندوق صحيح (cashBox = sales − moved = الموجود حالياً، تحقّق 2026-07-17). يبقى H-1: الختم يعتمد فلترة بالذاكرة لا WHERE paid=false بالقاعdة.',
      watch: 'المفتّش يرصد ختم عمولة مدفوعة مسبقاً.',
      note: 'C-3 كان إنذاراً كاذباً — الصندوق يعرض الموجود فعلاً. يبقى H-1 (idempotency).'
    },


    {
      id: 'ORD-1', title: 'رسائل تيليغرام للأوردرات', status: 'done', severity: 'medium', page: 'الأوردرات',
      what: 'تحديث الطلب يعدّل رسالة تيليغرام بدل إرسال جديدة.',
      how: 'عمود tg_msg_id يخزّن معرّف الرسالة.',
      built: 'gmt_orders.tg_msg_id (SQL) + منطق الأوردرات.', watch: 'المفتّش يرصد فشل تحديث تيليغرام.'
    },
    {
      id: 'ORD-2', title: 'عدّاد أرقام الأوردرات', status: 'done', severity: 'critical', page: 'الأوردرات',
      what: 'كل أوردر يأخذ رقماً تسلسلياً فريداً.',
      how: 'RPC increment_settings_counter بقفل for update (نسخة ORDERS_FIXES).',
      built: '✅ أُصلح (2026-07-17): نسخة واحدة بعمود value + قفل for update + DROP تلقائي. نسخة MASTER الخاطئة أُزيلت.',
      watch: 'الفاحص الذاتي يتحقق من استجابة الدالة (probe-counter).'
    },
    {
      id: 'ORD-5', title: 'مساءلة الأوردرات', status: 'done', severity: 'high', page: 'الأوردرات',
      what: 'من أنشأ/عدّل/حذف كل طلب + حذف ناعم + سجل تدقيق.',
      how: 'created_by/deleted_at + audit_log.',
      built: 'gmt_orders (SQL) + منطق الأوردرات.', watch: 'المفتّش يتحقق أن كل حذف يكتب deleted_by.'
    },
    {
      id: 'ORD-6', title: 'متابعة الطلبات المتأخرة', status: 'done', severity: 'medium', page: 'الأوردرات',
      what: 'أي طلب غير مكتمل تجاوز 5 أيام يظهر بقائمة المتابعة.',
      how: 'فلترة بالحالة والتاريخ.', built: '05_الأوردرات.html.', watch: 'ميزة عرض — لا مراقبة.'
    },


    {
      id: 'STORE-COUPON', title: 'الكوبونات بالمتجر', status: 'done', severity: 'medium', page: 'المتجر · نقطة البيع',
      what: 'الزبون يطبّق كوبونه بالمتجر فوراً؛ عند تحويل الأوردر لفاتورة كاشير ينتقل الكوبون مع الاسم والرقم ويُختم هناك.',
      how: 'validateStoreCoupon بالمتجر يحفظ coupon بالأوردر. selectExistingOrder بنقطة البيع ينقله لحقل الكوبون. markCouponUsedInPOS يختمه عند الحفظ.',
      built: '✅ أُضيف (2026-07-17). الكوبون يُختم مرة واحدة فقط (عند فاتورة الكاشير، لا المتجر). ختم **ذرّي مشروط** (2026-08-04): يُمنع الاستهلاك المزدوج عند بيعين متزامنين.',
      watch: 'ما قد يفشل: سباق استهلاك. المراقب يرصد «كوبون استُعمل مرّتين» (OWN-COUPON-ONCE) إن فشل الختم الذرّي.'
    },
    {
      id: 'BRIDGE-LINK', title: 'ربط الجرد بالمتجر (الجسر)', status: 'done', severity: 'medium', page: 'الجسر',
      what: 'أداة موحّدة تربط منتجات الجرد بمنتجات المتجر عبر الباركود، مع مزامنة سعر وفروقات.',
      how: 'الجسر (3 تبويبات) هو المصدر الوحيد للربط اليدوي؛ الجرد يفوّض إليه عبر openBridgeTool. الربط يكتب barcode+price بالمتجر و store_url+price بالجرد.',
      built: '✅ موحّد. متبقٍّ dedup: مزامنة السعر (syncPriceToStore بالجرد ↔ msSyncPrice بالجسر) توحَّد لاحقاً (R5).',
      watch: 'ما قد يفشل: تحديث المتجر يعيد كتابة الكتالوج كله (نموذج بيانات المتجر — انظر STORE-MODEL).'
    },
    {
      id: 'STORE-MODEL', title: '⚠️ نموذج بيانات المتجر (توسّع)', status: 'conflict', severity: 'critical', page: 'المتجر · الجسر',
      what: 'المتجر يجب أن يتوسّع لآلاف المنتجات دون فقدان بيانات.',
      how: 'المطلوب: جدول منتجات (صفّ لكل منتج) مع كتابة ذرّية للصف المتغيّر فقط.',
      built: 'الكتالوج في صفٍّ واحد JSON (gmt_store id=1). (19 ت2 · TASK-B0525) ضياع البيانات المتزامنة أُغلق: كلّ الكاتبين (أدمن المتجر · الجسر · المزامنة · المواصفات · الدمج) يكتبون بشرط نسخة الكتالوج (updated_at) ويعيدون الدمج إن تغيّر — ولا يُعاد منتجٌ حذفه جهازٌ آخر (t_store_concurrent). باقٍ: التوسّع (كلّ كتابة تعيد كتابة الكلّ) ⇒ جدول منتجاتٍ بصفّ لكلّ منتج.',
      watch: 'بند كبير R-STORE-MODEL — يُناقش عند مراجعة المتجر. يفرضه الدستور (التوسّع).'
    },
    {
      id: 'BACKUP-FULL', title: 'الاستعادة الكاملة', status: 'done', severity: 'high', page: 'النسخ الاحتياطي',
      what: 'من نسخة احتياطية إلى نظام شغّال فوراً: ملفات بنية كاملة لكل قاعدة + استعادة البيانات.',
      how: 'مجلد 07_SQL_استعادة_كاملة فيه بنية كل قاعدة موحّدة بالترتيب الصحيح. النسخة تحوي البيانات + دليل.',
      built: '✅ أُضيف (2026-07-17). البنية (SQL) + البيانات (النسخة) = نظام فوري. البديل الأضمن: Supabase Backups.',
      watch: 'بعد كل استعادة جدول: إعادة قراءة مفاتيح الصفوف من القاعدة ومقارنتها بالنسخة (المتوقّع/الموجود/الناقص) ثم الفاحص الذاتي (checkDatabase) للجداول الحرجة — backup.html verifyRestore.'
    },
    {
      id: 'WAR-1', title: 'الكفالة الجديدة', status: 'done', severity: 'high', page: 'إنشاء الكفالة',
      what: 'نظام كفالة كامل: 3 باقات · تفعيل بتوقيع بيومتري · PDF · تيليغرام.',
      how: 'نُسخ حرفياً من ملف المالك القديم + أُضيف الحارس والهوية فقط (صفحة زبون).',
      built: '10_إنشاء_الكفالة.html (2170 سطر). brand + bugcatcher فقط.',
      watch: 'الحارس يرصد أخطاء الزبون. ⚠️ توكن تيليغرام مكشوف بالكود (H-4).'
    },
    {
      id: 'WAR-2', title: 'البحث بالرقم التسلسلي', status: 'done', severity: 'medium', page: 'بحث الكفالة',
      what: 'الزبون يبحث بالرقم أو الفاتورة أو التسلسلي.',
      how: 'استعلام بثلاثة مفاتيح.', built: '12_بحث_الكفالة.html.', watch: 'الحارس يرصد أخطاء البحث.'
    },
    {
      id: 'TRK-1', title: 'تتبّع الشحنة', status: 'done', severity: 'medium', page: 'تتبع الشحنة',
      what: 'الزبون يتتبّع شحنته برقمها.',
      how: 'ربط برقم الشحنة من الأوردر.', built: '16_تتبع_الشحنة.html.', watch: 'الحارس فقط.'
    },


    {
      id: 'SEC-1', title: 'حماية RLS على القاعدة', status: 'done', severity: 'critical', page: 'كل النظام',
      what: 'قاعدة البيانات تمنع الحذف وتضبط القراءة/الكتابة بمفتاح anon.',
      how: 'حلقة تفعّل RLS على الجداول الأساسية بسياسات read/write/edit بلا delete.',
      built: '⚠️ GMT_MASTER_SCHEMA — لكن يفعّل RLS على audit_log الذي يُنشأ بملف آخر (ACCOUNTING_GUARDS). لو شُغّل بترتيب خاطئ، audit_log بلا حماية.',
      watch: 'الفاحص الذاتي: اختبار كتابة حقيقي يكشف صمت RLS.',
      note: 'SQL-2 مُصلح: الترتيب موثّق بخطة تشغيل SQL.'
    },
    {
      id: 'SEC-SOV', title: 'حراسة الأدمن السيادي', status: 'conflict', severity: 'critical', page: 'الأدمن السيادي',
      what: 'أعلى صلاحية بالنظام يجب أن تكون محميّة بحاجز حقيقي.',
      how: 'المفترض: تحقق على القاعدة (RLS/دور).',
      built: 'الدخول بحساب الأدمن (11 ت1) · (19 ت2 · TASK-B0522) كلمات سرّ الإدارة وتذكّر الأجهزة تُفحص على الخادم (gmt-admin) ولا تُقرأ ولا تُكتب بالمفتاح العامّ · (TASK-B0523) جلسات خادم للموظّفين والأدمن تُرسَل مع كلّ طلب. باقٍ: اشتراط الجلسة على جداول البيانات نفسها (يبدأ ببيانات الزبائن حين يأخذ الموظّفون جلساتهم).',
      watch: 'يُغلق هذا البند حين تشترط الجداولُ الحسّاسة جلسةَ الخادم (TASK-B0523 الخطوة ب ثمّ بقيّة الجداول).',
      note: 'C-1 — قيد التنفيذ على مراحل (B0522 ✔ · B0523-أ ✔ · B0523-ب بانتظار جلسات الموظّفين).'
    },


    {
      id: 'BOT-2', title: 'الحارس (جامع الأخطاء)', status: 'done', severity: 'high', page: 'كل النظام',
      what: 'كل خطأ يحدث لأي مستخدم يصل الإدارة تلقائياً، صامت للكاشير.',
      how: 'يعترض onerror/unhandledrejection/fetch ويرسل لـerror_log.',
      built: 'gmt-bugcatcher.js.', watch: 'هو أداة المراقبة نفسها.'
    },
    {
      id: 'BOT-3', title: 'المفتّش (الأخطاء الصامتة)', status: 'done', severity: 'high', page: 'كل النظام',
      what: 'يكشف: زر بلا أثر · كتابة لم تُطبَّق · كتابة مزدوجة · بطء · ميزات لم تُجرَّب.',
      how: 'يبصم الصفحة قبل/بعد الضغط، ويعيد قراءة الكتابات للتحقق. يقرأ GMT_FEATURES للتغطية.',
      built: 'gmt-inspector.js.', watch: 'هو أداة المراقبة نفسها.'
    },
    {
      id: 'BOT-SELFTEST', title: 'الفاحص الذاتي', status: 'done', severity: 'high', page: 'كل النظام',
      what: 'يشغّل 30+ فحصاً على القاعدة والصلاحيات والمخزون ويقول ماذا تفعل.',
      how: 'يفحص وجود الأعمدة/الجداول + اختبار كتابة + سلامة المخزون.',
      built: 'gmt-selftest.js.', watch: 'يقرأ هذا السجل ليعرف ما يفحص.'
    },
    {
      id: 'SEC-XSS', title: 'تنظيف مدخلات المستخدم (XSS)', status: 'done', severity: 'medium', page: 'المتجر · نقطة البيع',
      what: 'كل ما يُدخله المستخدم (اسم منتج، بحث الزبون، ملاحظات، سبب) يُنظَّف قبل عرضه.',
      how: 'دوال escHtml/escH/eh تُطبَّق على كل innerHTML يدمج مدخلات.',
      built: 'أُصلح M-2 (2026-07-17): نُظّف بحث الزبون واسم المنتج بالمتجر + سبب التصفير.',
      watch: 'الحارس يرصد أخطاء runtime.'
    },
    {
      id: 'BOT-AUTOTEST', title: 'الفاحص الشامل الآلي', status: 'done', severity: 'high', page: 'كل النظام',
      what: 'يشغّل النظام كله كأنه مستخدم: يجرّب كل زر · كل معاينة رقمية · كل طباعة · كل شكل، ويسجّل النتائج.',
      how: 'يفرض الوضع التدريبي (حاجز مزدوج) ثم يضغط كل زر ويقارن الحالة قبل/بعد. الأزرار الخطيرة بحاجز ثلاثي.',
      built: 'gmt-autotest.js. تلقائي بعد كل نشر + زر يدوي 🤖. يقرأ سجل الميزات ليحكم على منطقية النتائج.',
      watch: 'يبلّغ المراقب السيادي بكل زر ميت أو نتيجة شاذّة.'
    },
    {
      id: 'INSPECTOR-CENTER', title: 'مركز الفحص الشامل', status: 'done', severity: 'high', page: 'مركز الفحص',
      what: 'زر واحد يفتح كل صفحة داخل إطار ويفحصها آلياً: كل زر · رابط · صورة · حقل · التنسيق (تراكب/طفح/خارج الشاشة) · أخطاء الكونسول · تنسيق العقود.',
      how: 'صفحة 21_مركز_الفحص_الشامل.html — تفتح 18 صفحة تباعاً بـiframe (نفس الموقع = وصول كامل) وتجمع تقريراً موحّداً قابلاً للنسخ.',
      built: '✅ أُضيف (2026-07-20) بطلب المالك: أداة مركزية تراجع الملفات صفحة صفحة زرّاً زرّاً.',
      watch: 'تكشف الأزرار الميتة والتنسيق المكسور والصور المفقودة عبر كل الصفحات.'
    },
    {
      id: 'KNOWLEDGE-CENTER', title: 'مركز المعرفة الموحّد', status: 'done', severity: 'high', page: 'مركز المعرفة',
      what: 'ملف واحد ينتشر مع النظام يحوي كل شيء: البوتات · التعليم · التجريب · تقارير الأخطاء · التوثيق · سجل التعديلات · دليل المستخدم · السجلات.',
      how: 'يقرأ سجل الميزات وقواعد المالك حيّاً، ويجمع كل التوثيق بتبويبات. يشغّل الاختبارات والتقارير مباشرة.',
      built: '✅ أُضيف ومُقوّى (2026-07-17): 20_مركز_المعرفة.html — يقرأ كل التقارير والدليل والسجلات فعلياً (fetch) + التوثيق منشور بجانبه. 9 تبويبات.',
      watch: 'يعرض حالة كل ميزة وكل تقرير حيّاً، ويقرأ الملفات مباشرة.'
    },
    {
      id: 'BOT-INTEGRATION', title: 'اختبارات الترابط', status: 'done', severity: 'high', page: 'كل النظام',
      what: 'يفحص تدفّق البيانات بين الوحدات: المشتريات→الجرد · الجرد→المتجر · البيع→العمولة · العمولة→التسوية · الأوردر→الفاتورة · الكوبون(المتجر→الكاشير) · الكفالة→الفاتورة.',
      how: 'كل ترابط له فحص يقرأ القاعدتين المعنيّتين ويتأكد أن البيانات متّسقة. الترابط المكسور يُبلَّغ للمراقب.',
      built: 'gmt-integration-tests.js. يُشغَّل من صفحة الحماية أو ضمن الفاحص الشامل.',
      watch: 'يبلّغ المراقب بأي ترابط مكسور (kind=operational).'
    },
    {
      id: 'VISIBILITY', title: 'التحكّم بالظهور', status: 'done', severity: 'high', page: 'كل الصفحات',
      what: 'يخفي كل أزرار البوتات عن المستخدم العادي. يبقى الوضع التدريبي فقط. زر تقارير واحد بالصفحة الرئيسية للمالك.',
      how: 'gmt-visibility.js — يخفي الأزرار العائمة بصرياً. التسجيل يستمر بالخلفية (كل نقرة/خطأ/استعمال يُخزّن). بوابة التقارير للمالك فقط (دور admin أو reports=1).',
      built: '✅ أُضيف (2026-07-24) بطلب المالك: البوتات مستقلة تماماً، غير مرئية، وصول واحد، تشرح وتسجّل كل شيء.',
      watch: 'الإخفاء بصري فقط — البوتات تعمل وتسجّل كالمعتاد بالخلفية.'
    },
    {
      id: 'MASTER-REPORT', title: 'المصبّ الموحّد', status: 'done', severity: 'critical', page: 'كل الصفحات',
      what: 'كل الأخطاء من كل البوتات تصبّ في تقرير واحد قابل للنسخ ويُخزَّن ويتراكم. فحص تلقائي فور فتح الصفحة + زر إعادة فحص يعمل فعلياً.',
      how: 'gmt-master-report.js — زر 🎯. التقرير يوثّق: ماذا فُحص · كيف فُحص · النتيجة · وما لم يُفحص ولماذا وكيف يُفحص.',
      built: '✅ أُضيف (2026-07-23) بطلب المالك: مصبّ واحد لكل شيء. يشمل عمق الفحص (كامل/متوسط/سطحي) ليعرف المطوّر ما بقي.',
      watch: 'نقطة واحدة تجمع كل شيء — لا حاجة لجمع تقارير متفرقة.'
    },
    {
      id: 'CODE-SENTINEL', title: 'حارس الكود الاستباقي', status: 'done', severity: 'high', page: 'صفحات الموظف',
      what: 'يفحص الكود فور تحميل الصفحة ويكشف المخاطر قبل أن يلمسها المستخدم: أزرار بدوال مفقودة · صور مكسورة · معالجات تشير لدوال غير معرّفة.',
      how: 'gmt-code-sentinel.js — يفحص كل onclick ويتأكد أن دالته معرّفة (بفحصين: فوري + بعد اكتمال السكربتات). يبلّغ المراقب فوراً.',
      built: '✅ أُضيف (2026-07-21): يكمّل الحارس (bugcatcher) — ذاك ينتظر الخطأ، وهذا يكتشفه استباقياً. لا حاجة لمبرمج يراجع الكود يدوياً.',
      watch: 'يمسك الأزرار الميتة والدوال المفقودة قبل أن يضغطها موظف.'
    },
    {
      id: 'MONEY-GUARD', title: 'الحارس المالي الرياضي', status: 'done', severity: 'critical', page: 'صفحات الموظف',
      what: 'يعيد حساب كل عملية مالية بنفسه (عمولة · ربح · إجمالي · تحت التكلفة) ويقارن بما سجّله النظام. أي فرق ⇒ يبلّغ المراقب فوراً.',
      how: 'gmt-money-guard.js — يعترض حفظ الفواتير، يحسب من المبادئ الأولى، يقارن ضمن حد تقريب القروش. القواعد (النسب/الحدود) يضبطها المالك مرة عبر GMT_MONEY_RULES.',
      built: '✅ أُضيف (2026-07-21): أقصى حد عملي — يفرض قواعد المالك المالية بصرامة دون مراجعة يومية. اختبار ذاتي 4/4.',
      watch: 'يكشف أي رقم مالي خاطئ رياضياً — العين البشرية تحتاج فقط لوضع القواعد مرة، لا لمراجعة كل فاتورة.'
    },
    {
      id: 'BOT-WARDEN', title: 'المراقب السيادي', status: 'done', severity: 'critical', page: 'كل صفحات الموظف',
      what: 'العقل المركزي للحماية: يقرأ الميزات وقواعد المالك، يراقب حيّاً، يكتب تقارير حوادث (ماذا/متى/أين/من/كيف/لماذا/الخطورة/فرق المال).',
      how: 'gmt-warden.js (378 سطر). دفتر المال لا يُمسح أبداً. زر 🛡️ للأدمن. اختبارات وهمية ذاتية.',
      built: 'يستقبل البلاغات من كل البوتات ويوحّدها بتقرير واحد. window.GMTWarden.',
      watch: 'هو المراقب نفسه — يسجّل كل مخالفة لقواعد المالك.'
    },
    {
      id: 'BOT-SANDBOX', title: 'الوضع التدريبي', status: 'done', severity: 'high', page: 'كل صفحات الموظف',
      what: 'يحاكي القاعدة محلياً بالكامل — كل كتابة تذهب لقاعdة وهمية بالمتصفح، لا تمسّ الحقيقية. أساس أمان الفاحص الشامل.',
      how: 'gmt-sandbox.js (454 سطر) يعترض fetch. window.GMTSandbox.active. يمنع الرسائل الخارجية (واتساب/بريد).',
      built: 'للتدريب الآمن + حاجز أمان الفاحص الشامل. يدخل/يخرج بأمر.',
      watch: 'يضمن ألا يمسّ أي اختبار البيانات الحقيقية.'
    },
    {
      id: 'BOT-HEALTH', title: 'مراقب الصحة', status: 'done', severity: 'medium', page: 'كل صفحات الموظف',
      what: 'يرسل كل خطأ يحدث إلى جدول gmt_telemetry ليراه الأدمن بلوحة مركزية. صحة النظام الحيّة.',
      how: 'gmt-health.js (324 سطر) + gmt-health-panel.js للعرض. يلتقط أخطاء runtime ويصنّفها.',
      built: 'مراقبة صحة مستمرة. التقارير بجدول gmt_telemetry.',
      watch: 'يكمّل المراقب السيادي بمراقبة الأخطاء التقنية.'
    },
    {
      id: 'BOT-CACHE', title: 'مدير التخزين المؤقت', status: 'done', severity: 'low', page: 'كل النظام',
      what: 'يسرّع تحميل البيانات المتكررة ويقلّل طلبات القاعدة.',
      how: 'gmt-cache.js (340 سطر). window.GMTCache.',
      built: 'تحسين أداء — يخزّن البيانات الثابتة مؤقتاً.',
      watch: 'لا يخزّن بيانات مالية حسّاسة.'
    },
    {
      id: 'BOT-INTEGRITY', title: 'حارس السلامة', status: 'done', severity: 'medium', page: 'كل صفحات الموظف',
      what: 'يتحقق من سلامة البيانات وتماسكها (لا قيم متناقضة، لا حسابات مكسورة).',
      how: 'gmt-integrity.js.',
      built: 'فحص تماسك مستمر يكمّل المفتّش.',
      watch: 'يبلّغ المراقب عن أي تناقض بيانات.'
    },
    {
      id: 'BOT-GUIDE', title: 'الدليل التعليمي التفاعلي', status: 'done', severity: 'low', page: 'كل صفحة',
      what: 'جولة تعليمية سينمائية لكل صفحة تشرح كل زر ووظيفة. لكل صفحة دليلها (gmt-guide-*.js).',
      how: 'gmt-guide.js + 9 ملفات guide لكل صفحة + gmt-scenarios + gmt-training + gmt-welcome + gmt-tour.',
      built: 'تعليم المستخدم خطوة بخطوة. زر الجولة بكل صفحة.',
      watch: 'لا يراقب — تعليمي.'
    },
    {
      id: 'BOT-OFFERS', title: 'أداة العروض', status: 'done', severity: 'medium', page: 'أدمن المتجر · نقطة البيع',
      what: 'إنشاء وإدارة العروض (منتجات بسعر خاص) التي تظهر بالمتجر ونقطة البيع، مع أهداف النشر.',
      how: 'GMTOffersTool (مدموجة في gmt-staff.js) + جدول gmt_offers (SQL ٣١). العرض مُسعّر مسبقاً (معفى من حظر البيع تحت التكلفة).',
      built: 'أداة كاملة لإدارة العروض. window يفتح واجهتها.',
      watch: 'العروض تُطبّق أسعارها كما حدّدها الأدمن.'
    },
    {
      id: 'BOT-BRAND', title: 'محرّك الهوية', status: 'done', severity: 'medium', page: 'كل النظام',
      what: 'يوحّد لون البوتات من هويتك ويعالج الصور المكسورة بشعارك الحقيقي.',
      how: 'يقرأ --gmt-red من الثيم؛ لا يلمس التصميم.',
      built: 'gmt-brand.js.', watch: 'لا يراقب — يخدم البوتات.'
    }
  ];


  window.GMT_FEATURES.byStatus = function (st) {
    return window.GMT_FEATURES.filter(function (f) { return f.status === st; });
  };
  window.GMT_FEATURES.get = function (id) {
    return window.GMT_FEATURES.filter(function (f) { return f.id === id; })[0] || null;
  };
}());



;
















(function () {
  'use strict';

  window.GMT_OWNER_RULES = [
    {
      id: 'OWN-STOCK-TRUTH',
      rule: 'المخزون حقيقة مقدّسة: كل كمية مصدرها فاتورة. لا زيادة بلا فاتورة، لا نقص بلا بيع/نقل.',
      why: 'فوضى المخزون (المضاعفة) كانت المشكلة الأصلية التي بُني النظام لحلّها.',
      check: 'أي تغيّر بالمخزون لا يقابله فاتورة/بيع/نقل/تعديل سيادي مسجَّل = مخالفة حرجة.',
      severity: 'critical'
    },
    {
      id: 'OWN-MONEY-TRACE',
      rule: 'كل قرش له أثر: أي خصم أو إضافة مالية يجب أن يُسجَّل — ولا يضيع حتى لو أُصلح الخطأ لاحقاً.',
      why: 'المالك: «لو صار شيء منخصم أو منضاف، ما يضيع — نسجّله ونصلحه بعد التحديث».',
      check: 'أي فرق مالي (عمولة/سعر/رصيد) بين المتوقّع والفعلي يُسجَّل بتقرير مستقل يبقى حتى بعد الإصلاح.',
      severity: 'critical'
    },
    {
      id: 'OWN-NO-SILENT',
      rule: 'لا خطأ صامت: أي فشل — حتى لو لم يُظهر رسالة — يجب أن يُلتقط ويُبلَّغ.',
      why: 'الأخطاء الصامتة (زر بلا أثر، كتابة لم تُطبَّق) دمّرت المخزون شهوراً بلا أن يدري أحد.',
      check: 'المفتّش يرصد dead_click/silent_write/double_write ويكتبها فوراً.',
      severity: 'high'
    },
    {
      id: 'OWN-ACCOUNTABILITY',
      rule: 'المساءلة قبل الحذف: لا حذف نهائي. كل عملية حسّاسة تُسجَّل باسم من نفّذها ووقتها وسببها.',
      why: 'حماية من التلاعب والتستّر على العجز.',
      check: 'أي حذف/تصفير/تعديل حسّاس بلا (من+متى+سبب) = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-SOVEREIGN-REAL',
      rule: 'الصلاحية السيادية حقيقية: تعديل الكميات والعمليات الخطيرة تتطلب صلاحية فعلية + سبب.',
      why: 'المالك وثّق INV-5 صراحةً؛ يجب أن يكون منفَّذاً لا مدّعىً.',
      check: 'أي تعديل كمية/عملية سيادية بلا بوابة صلاحية + سبب = مخالفة (INV-5 حالياً مكسور).',
      severity: 'critical'
    },
    {
      id: 'OWN-BELOW-COST',
      rule: 'لا بيع تحت التكلفة إلا بصلاحية: يُمنع فعلياً لا يُحذَّر منه فقط.',
      why: 'المالك يريد منعاً حقيقياً؛ POS-4 موثّق كمنع.',
      check: 'أي بيع بسعر < cost_price بلا صلاحية = مخالفة تُسجَّل بقيمة الخسارة.',
      severity: 'high'
    },
    {
      id: 'OWN-DESIGN-UNTOUCHED',
      rule: 'البوتات لا تلمس التصميم: الهوية والألوان والشعار للمالك — البوتات تراقب فقط.',
      why: 'المالك: «البوت للبوتات فقط، ما يغيّر شي مصمّم».',
      check: 'أي كتابة على ألوان/خطوط/شعار عناصر التصميم من بوت = مخالفة (حالياً محترمة).',
      severity: 'medium'
    },
    {
      id: 'OWN-CUSTOMER-PAGES',
      rule: 'صفحات الزبون خفيفة: حارس + هوية فقط. لا تعليمي/مفتّش/فاحص للزبون.',
      why: 'الزبون لا يرى أدوات الموظفين.',
      check: 'أي صفحة زبون (متجر/كفالة/موقع/تتبّع) تحمّل بوتات الموظف = مخالفة.',
      severity: 'low'
    },
    {
      id: 'OWN-SQL-ORDER',
      rule: 'ترتيب SQL صحيح: audit_log قبل RLS، والدالة الصحيحة للعدّاد.',
      why: 'خطأ الترتيب يترك المساءلة بلا حماية ويكسر ترقيم الأوردرات (SQL-1/SQL-2).',
      check: 'الفاحص الذاتي يتحقق من نوع دالة العدّاد ووجود audit_log مع RLS.',
      severity: 'critical'
    },
    {
      id: 'OWN-CASHBOX-ONE',
      rule: 'رقم الصندوق مصدره واحد: GMTCash.expected = المقبوض فعلياً − المُرحّل − مصاريف الصندوق. لا شاشتان برقمين.',
      why: 'نقطة البيع والأدمن كانا يحسبان «غير مرحّل» مختلفاً (١٠٠٠ مقابل ١٠٥٠ والحقيقة ٩٥٠) — 2026-08-26.',
      check: 'أي حساب لرصيد الصندوق لا يمرّ عبر GMTCash.expected، أو يجمع total بدل المقبوض، أو يتجاهل المصاريف = مخالفة.',
      severity: 'critical'
    },
    {
      id: 'OWN-ATOMIC-WRITE',
      rule: 'كل عملية مالية أو منشئة لسجل: قفل ذرّي بشرط حالتها + مفتاح تفرّد (أو طبقة حاجبة). لا تنفيذ مزدوج.',
      why: 'الطلب المزدوج في المتجر (ضغطتان = طلبان) كشف الحاجة — 2026-08-26.',
      check: 'زر يكتب سجلاً بلا قفل إعادة دخول ولا مفتاح تفرّد ولا طبقة حاجبة = مخالفة (double_write).',
      severity: 'high'
    },
    {
      id: 'OWN-UPSERT-CONFLICT',
      rule: 'كل upsert (merge-duplicates) يحمل on_conflict على مفتاحه، وإلا يفشل تعديل الموجود بـ409.',
      why: 'setVal في كلمات السر كان بلا on_conflict=key فيفشل أي تعديل — 2026-08-26.',
      check: 'POST فيه resolution=merge-duplicates بلا on_conflict في المسار = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-NO-FALSE-SUCCESS',
      rule: 'لا رسالة نجاح إلا بعد وصول الكتابة للنظام الأساسي — لا اعتماد على مخزن ثانوي.',
      why: 'المتجر كان يعرض «تم» من jsonbin ويهمل فشل gmt_orders — 2026-08-26.',
      check: 'إظهار نجاح بلا فحص نتيجة النظام الأساسي (r.ok/dup) = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-STOCK-DELTA',
      rule: 'كل تعديل كمية يمرّ بـRPC ذرّي يحسب الفرق على القاعدة (add_branch_stock). لا قراءة من الذاكرة ثم كتابة قيمة مطلقة — إلا في «تعيين» المقصود.',
      why: 'التعديل الجماعي بالجرد كان يقرأ الكمية من نسخة الصفحة ثم يكتب مطلقاً ⇒ أي بيع متزامن يُمحى (10 بالصفحة · 8 بالقاعدة · +5 ⇒ كُتب 15 والصحيح 13) — 2026-08-26.',
      check: 'PATCH يكتب عمود كمية بقيمة محسوبة من متغيّر محلي = مخالفة حرجة (OWN-STOCK-TRUTH).',
      severity: 'critical'
    },
    {
      id: 'OWN-CASH-SIGN',
      rule: 'إشارة كل حركة مالية مُعرَّفة صراحةً: التحصيل (collection) يدخل الصندوق، المصروف يخرج، الترحيل يخرج. لا نوع بلا تصنيف.',
      why: 'تحصيل أوردر الشحن كان يُصنَّف ضمن «المُرحّل» فيَنقص الصندوق بدل أن يزيده (مبيعات 1000 + تحصيل 200 ⇒ عُرض 800 والصحيح 1200) — 2026-08-26.',
      check: 'أي type جديد في branch_transfers لا يُصنَّف صراحةً داخل GMTCash = مخالفة مالية.',
      severity: 'critical'
    },
    {
      id: 'OWN-STATE-FINALITY',
      rule: 'أي عملية تغيّر بيانات ثم تُحدّث حالة: فشل تحديث الحالة يُبلَّغ صراحةً مع معرّف السجل وتحذير من إعادة المحاولة.',
      why: 'استلام النقل كان يضيف المخزون ثم يفشل صامتاً بتحديث الحالة ⇒ الفاتورة تعلق على receiving مع رسالة نجاح، وإعادة المحاولة تُضاعف الكمية — 2026-08-26.',
      check: 'PATCH لحالة نهائية داخل catch فارغ أو بلا فحص r.ok = مخالفة (P14).',
      severity: 'high'
    },
    {
      id: 'OWN-BRAND-COLORS',
      rule: 'أحمر GMT #D5001C لصفحات الموظفين والإدارة. المتجر #D5001C والكفالات #D5001C لواجهات الزبون. **استثناء بقرار المالك: فاتورة الشراء زرقاء #1f348f** (تمييزها عن البيع) — ليست مخالفة.',
      why: 'ترويسات Excel المُصدَّرة كانت زرقاء #1F348F، والجرد يطبع بلون المتجر — مستندات تصل الموردين بهوية غريبة (2026-08-26).',
      check: 'أي لون أساسي خارج المعتمد في صفحة موظفين/إدارة = مخالفة — **عدا أزرق فاتورة الشراء** (قرار المالك 2026-08-26: «عيفها»).',
      severity: 'medium'
    },
    {
      id: 'OWN-NO-CDN',
      rule: 'لا اعتماد على CDN خارجي: كل المكتبات والخطوط والأنماط مستضافة ذاتياً في lib/.',
      why: 'Tailwind بقي من CDN في 8 صفحات بعد استضافة باقي المكتبات ⇒ تلك الصفحات تظهر **بلا تنسيق** بلا إنترنت، وعامل الخدمة لا يخزّنه (2026-08-26).',
      check: 'أي src/href يشير إلى cdnjs · jsdelivr · cdn.tailwindcss.com = مخالفة تكسر العمل بلا إنترنت.',
      severity: 'high'
    },
    {
      id: 'OWN-TEMP-DATA',
      rule: 'أي بيانات ثقيلة تُحفظ للتسهيل (صور، مرفقات) مؤقّتة: تُضغط، ولها حدّ حجم، وتُمسح تلقائياً عند انتهاء الحاجة.',
      why: 'صورة إيصال الشحن تُحفظ لتسهيل الوصول ثم تُمسح عند التحصيل — تخفيفاً على القاعدة (قرار المالك 2026-08-26).',
      check: 'حفظ صورة أو مرفق في القاعدة بلا ضغط أو بلا حدّ حجم أو بلا مسار مسح تلقائي = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-ORPHAN-REF',
      rule: 'عند إزالة مكتبة أو سكربت، احذف **كل** ما يستعمله معه. مرجع يتيم واحد يوقف كل السكربتات بعده.',
      why: 'أُزيل سكربت Tailwind من CDN وبقيت `tailwind.config = {...}` في 3 صفحات ⇒ ReferenceError عطّل المتجر وأدمنه والكفالة بالكامل (2026-08-26). الكود كان **صحيحاً نحوياً** فلم تلتقطه مسحة المختفيات.',
      check: 'شغّل `كاشف_المراجع_اليتيمة.py`: أي معرّف مكتبة يُستعمل في صفحة لا تُحمّله = مخالفة حرجة.',
      severity: 'critical'
    },
    {
      id: 'OWN-LIVE-TEST',
      rule: 'لا تُسلّم تعديلاً في الواجهة بلا اختبار على **خادم HTTP حقيقي** بمتصفّح فعلي — الفحص النحوي لا يكفي.',
      why: 'أعطال وقت التشغيل (مرجع يتيم · CSS غير مبنيّ · أصناف مفقودة) تمرّ من `node --check` بسلام. و`file://` يمنع قراءة cssRules فيوهم أن التنسيق معطّل (2026-08-26).',
      check: 'تعديل واجهة سُلّم بلا لقطة/فحص من خادم HTTP = مخالفة منهجية.',
      severity: 'high'
    },
    {
      id: 'OWN-BUILD-FRESH',
      rule: 'أي ملف مبنيّ (CSS مولّد · حزمة) يُعاد بناؤه **بعد آخر تعديل** على مصادره، ويمسح HTML و JS معاً.',
      why: 'بُني `lib/tailwind.css` الساعة 12:40 وعُدّلت الصفحات حتى 18:13 ⇒ أصناف الميزات الجديدة كلها مفقودة من التنسيق (2026-08-26).',
      check: 'تاريخ الملف المبنيّ أقدم من أحدث مصدر = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-VERSION-SYNC',
      rule: 'ترقيم الإصدار `?v=` موحَّد في كل الصفحات ويُحدَّث مع كل نشر. لا يُترك ملف واحد بإصدار قديم.',
      why: 'وُجد 361 مرجعاً بإصدارات متضاربة (20260822 · 23 · 24) — نفس الملف بثلاثة إصدارات ⇒ المتصفّح يخدم نسخاً قديمة فتبدو الإصلاحات غير شغّالة، وظهرت رسالة «الفاحص غير محمّل» رغم وجود الملف (2026-08-26). وتكرّر في 2026-09-26: إضافة gmt-brand.js بإصدار 20260926 بين مراجع 20260826 خلطت إصدارين في 35 صفحة ⇒ وُحِّد 395 مرجعاً. **يتكرّر مع كل ملف مشترك جديد** — وحِّد الإصدار بعد أي إضافة.',
      check: 'أي `?v=` يخالف الإصدار الحالي، أو أصل بلا ترقيم = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-GUARDED-FEATURE',
      rule: 'رسالة «الأداة غير محمّلة» تعني **الملف لم يُرفع أو الكاش قديم** — لا خلل في الكود. تحقّق من الرفع والإصدار أولاً.',
      why: 'ظهرت «الفاحص غير محمّل — تأكّد من رفع gmt-deep-inspector.js» بينما الوسم موجود والملف سليم؛ السبب إصدار قديم/ملف غير مرفوع (2026-08-26).',
      check: 'قبل تعديل أي كود بسبب هذه الرسالة: افحص وجود الملف على الخادم وتطابق `?v=`.',
      severity: 'medium'
    },
    {
      id: 'OWN-SAFE-RATIO',
      rule: 'أي نسبة أو هامش أو نسبة مئوية تُحسب **فقط حين يكون المقام موجباً**. وإلا تُعرض «—» لا رقماً.',
      why: 'صفّ مرتجعات أظهر ربحاً −240$ وهامشاً **+53%** (سالب ÷ سالب = موجب) في سجل المبيعات. ونفس النمط في نسبة العمولة والربح بأدمن نقاط البيع: فاتورة مرتجع (إجمالي −200) تُظهر ربح −50 كنسبة **+25%**. حساب صحيح رياضياً ومضلّل عملياً (2026-08-26).',
      check: 'قسمة لنسبة/هامش حارسها `b ?` أو `b != 0` فقط = مخالفة (يمنع الصفر لا السالب). الصحيح `b > 0`.',
      severity: 'high'
    },
    {
      id: 'OWN-VISUAL-CHECK',
      rule: 'كل شاشة أرقام جديدة تُراجَع **بصرياً** ببيانات تشمل الحالات الحدّية (مرتجع · صفر · خسارة) قبل التسليم.',
      why: 'الاختبار الرقمي نجح 3/3 لكن **المعاينة البصرية** هي التي كشفت الهامش المضلّل: رقم أخضر موجب بجانب ربح أحمر سالب (2026-08-26).',
      check: 'شاشة أرقام سُلّمت بلا لقطة تشمل مرتجعاً وخسارة وصفراً = مخالفة منهجية.',
      severity: 'medium'
    },
    {
      id: 'OWN-TEMP-CLEANUP',
      rule: 'الملفات المؤقتة (معاينات · اختبارات) تُنشأ خارج مجلد المشروع، أو تُحذف بأمر مستقلّ يُتحقَّق من نجاحه.',
      why: 'ملف معاينة `_demo_sales.html` بقي داخل المشروع لأن أمر حذفه جاء بعد أمر فشل في سلسلة `;` — وكاد يُنشر. كشفه فحص تغطية البوابة (2026-08-26).',
      check: 'أي ملف `_demo*` أو `_test*` أو `_tmp*` داخل المشروع = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-ROW-CAP',
      rule: 'Supabase يُرجع 1000 صفّ كحدّ أقصى افتراضياً **مهما طُلب** — وبلا خطأ. ارفع Max Rows أو قسّم الطلب بـRange.',
      why: '23 موضعاً تطلب 2000–5000 صفّ (المحاسبة · العمولات · الديون · المصاريف · الأوردرات). عند تجاوز 1000 فاتورة تُحسب الإجماليات من أول 1000 فقط **بصمت** — والمحلّ يتجاوزها خلال أشهر (2026-08-26).',
      check: 'الفاحص الذاتي يطلب 1500 صفّ: إن عاد 1000 والإجمالي أكبر ⇒ الحدّ مفعّل ويقطع البيانات.',
      severity: 'critical'
    },
    {
      id: 'OWN-LOCAL-DATE',
      rule: 'تاريخ «اليوم» يُحسب بالتوقيت المحلي لا بـUTC: `new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)`.',
      why: 'سوريا UTC+3 ⇒ `toISOString()` يعطي **تاريخ أمس** بين 00:00 و03:00. تقفيل بعد منتصف الليل حُفظ بتاريخ الأمس، والفهرس الفريد (فرع، تاريخ) + upsert جعله **يكتب فوق تقفيل الأمس** فيضيع سجلّ يوم كامل. 18 موضعاً (2026-08-26).',
      check: '`new Date().toISOString().slice(0,10)` كتاريخ لليوم = مخالفة.',
      severity: 'critical'
    },
    {
      id: 'OWN-ESCAPE-USER',
      rule: 'أي نصّ يدخله زبون أو زائر يُهرَّب قبل إدراجه في `innerHTML` — خصوصاً في الواجهات العامة.',
      why: 'تعليقات الزبائن في المتجر العام كانت تُدرج اسماً ونصّاً **بلا تهريب** ⇒ XSS مخزّن: أي زائر يكتب تعليقاً فيه كود فيُنفَّذ عند **كل** الزوّار. والمفارقة: `escHtml` كانت موجودة في الملف نفسه ولم تُستعمل (2026-08-26).',
      check: '`${x.name}` أو `${x.text}` من مصدر عام داخل innerHTML بلا esc = مخالفة حرجة.',
      severity: 'critical'
    },
    {
      id: 'OWN-MONEY-ROUND',
      rule: 'كل مبلغ ناتج عن طرح أو جمع عشري يُقرَّب للسنت **قبل** المقارنة وقبل الحفظ: `Math.round(x*100)/100`.',
      why: '19.99 + 34.10 + 8.70 = 62.790000000000006 ⇒ فاتورة مدفوعة كاملاً حُفظت بمتبقٍّ 0.000000000000007 ⇒ الإيصال طبع «0.00$ متبقي» والزبون ظهر **مديناً** في قائمة الديون. وُجد عبر 1728 تركيبة أسعار حقيقية (2026-08-26).',
      check: 'مبلغ محسوب يُقارَن بـ`> 0` أو `=== 0` أو يُحفظ بلا تقريب = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-ENFORCE-AT-SAVE',
      rule: 'أي قيد عمل (حظر · حدّ · صلاحية) يُفرض **عند الحفظ** لا عند الاختيار من القائمة فقط.',
      why: 'حظر الزبون كان يُطبَّق عند اختياره من القائمة فقط ⇒ كتابة الرقم يدوياً أو «إضافة عميل جديد» تتجاوزه. والدالة التي تفحصه عند الحفظ كانت **ميتة**. والمطابقة حرفية فـ0999… ≠ +963999… (2026-08-26).',
      check: 'قيد يُفحص في واجهة الاختيار فقط ولا يُفحص في دالة الحفظ = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-VERIFY-TOOL',
      rule: 'أي أداة فحص آلية تُختبر أولاً على **حالات مثبتة يدوياً** قبل اعتماد نتائجها.',
      why: 'محلّل الكود الميت أبلغ عن 130 «تكراراً» (الحقيقي 0) واعتبر الكاميرا والتوقيع ميتة (وهي حيّة) — لأنه طرح التعريفات مرّتين. لو اعتُمد لحُذفت ميزة التوقيع كاملة (2026-08-26).',
      check: 'نتيجة أداة آلية نُفِّذ بناءً عليها حذف أو تعديل بلا تحقّق يدوي = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-SANITY-VALUE',
      rule: 'أي قيمة عمل (سعر · نسبة · مدّة) تُتحقَّق منطقياً قبل اعتمادها، حتى لو جاءت من المالك نفسه — واسأل إن لم تتّسق.',
      why: 'سعر الصرف: القديم 14,000، والعملة الجديدة **حذفت صفرين** ⇒ 140. اعتمدتُ 1,400 بلا حساب، فصحّحني المالك مرّتين. قسمة واحدة كانت تكشفه (2026-08-26).',
      check: 'قيمة عمل جديدة لم تُقارَن بالقديمة أو بالقاعدة المنطقية التي تحكمها = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-SINGLE-SOURCE',
      rule: 'كل ثابت عمل أو منطق مشترك يُعرَّف **مرّة واحدة** في مصدر مشترك (gmt-core) وتقرأ منه كل الصفحات.',
      why: 'سعر الصرف كان في 13 موضعاً ⇒ تغييره احتاج 13 تعديلاً، **وفات موضع** (newInvoice — الأهمّ). وكتبتُ توحيد الهاتف مرّتين في ملفين. وُحِّدا في GMT_DEFAULT_RATE و GMTPhone (2026-08-26).',
      check: 'نفس الثابت أو نفس المنطق في أكثر من ملف = مخالفة. عدّل المصدر لا النسخ.',
      severity: 'high'
    },
    {
      id: 'OWN-ABSENCE-PROOF',
      rule: 'لا تُعلن «هذه الميزة غير موجودة» من بحث بكلمات. ابحث بأسماء بديلة واسأل المالك قبل الحكم.',
      why: 'أعلنتُ غياب «حساب المورّد» (موجود في الديون) و«تصدير الأوردرات» (exportCSV) و«في الطريق» (باسم آخر) — كلها من بحث بكلمات محدّدة (2026-08-26).',
      check: 'حكم بغياب ميزة مبنيّ على كلمة واحدة لم تُطابق = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-CHAIN-SAFE',
      rule: 'في أوامر الطرفية: لا تربط خطوة حرجة بعد أمر قد يفشل بـ`;`. وأمر `pkill -f X` يقتل نفسه إن احتوى نصّه على X.',
      why: 'ملف معاينة بقي داخل المشروع لأن حذفه جاء بعد أمر فاشل. و`pkill -f "http.server"` قتل أمر البناء كاملاً لأن نصّه يحوي الكلمة — فلم تُبنَ الحزمة (2026-08-26).',
      check: 'بناء أو حذف مربوط بـ`;` بعد أمر غير مضمون = مخالفة منهجية.',
      severity: 'medium'
    },
    {
      id: 'OWN-COLUMN-MATCH',
      rule: 'اسم العمود في القراءة والبحث يطابق حرفياً اسمه عند الكتابة. عمود غير موجود داخل `or=(…)` يُسقط الاستعلام **كله**.',
      why: 'بحث الكفالة يبحث بـ`serial_number` والكفالة تُحفظ بـ`serial_no` ⇒ PostgREST يرفض الاستعلام كله بخطأ 400 ⇒ **البحث برقم الكفالة والفاتورة أيضاً كان يفشل**. ميزة أُضيفت لاحقاً (WAR-2) كسرت البحث بالكامل (2026-08-26).',
      check: 'عمود يُرشَّح به ولا يُكتب في أي مكان بنفس الاسم = مخالفة حرجة.',
      severity: 'critical'
    },
    {
      id: 'OWN-TWO-SIDED-FEATURE',
      rule: 'الميزة ذات الطرفين (مُرسِل ومستقبِل) تُختبر من الطرفين. مولّد رابط بلا قارئ له = ميزة معطّلة.',
      why: 'زر «مشاركة المنتج» في المتجر يولّد رابط `#product=…` (حيّ)، لكن `_applyDeepLink` التي تقرأه عند الفتح كانت **ميتة** ⇒ الزبون يفتح الرابط فيصل الصفحة الرئيسية لا المنتج (2026-08-26).',
      check: 'مُنتج بيانات (رابط · رسالة · حدث) لا يوجد له مستهلك حيّ = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-KNOWLEDGE-SYNC',
      rule: 'كل ميزة جديدة تُضاف إلى `gmt-guide-updates.js` مع بنائها — وإلا لا يعرفها الموظف ولا عقل النظام.',
      why: 'مركز المعرفة لم يواكب: 6 من 9 ميزات رئيسية غير موثّقة. وعقل النظام يستقي من أدلة الصفحات فلا يعرف «الطباعة الجماعية» ولا «التقفيل» — **تآكل صامت مع الزمن** (2026-08-26).',
      check: 'ميزة بواجهة جديدة بلا شريحة في gmt-guide-updates.js = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-TEST-TIMING',
      rule: 'اختبار الواجهة ينتظر **كل** التأخيرات المقصودة (أنيميشن · setTimeout) قبل الحكم. «لم يظهر» ≠ «معطّل».',
      why: 'صفحة التتبّع فيها أنيميشن شاحنة 4.5 ثانية قبل النتيجة؛ اختباري انتظر 3 ثوانٍ فكدتُ أعلنها **معطّلة بالكامل** وهي تعمل. التحقّق من الشبكة كشف أن الطلب يُرسل فعلاً (2026-08-26).',
      check: 'حكم بتعطّل واجهة دون فحص طلبات الشبكة ومدد التأخير = مخالفة منهجية.',
      severity: 'medium'
    },
    {
      id: 'OWN-DESTRUCTURE-NAME',
      rule: 'قبل استعمال متغيّر داخل دالة، تحقّق من **شكل معاملاتها**: `function f({a,b})` تعني `a` مباشرة لا `d.a`.',
      why: 'زر «تابع طلبك» بالمتجر: كتبتُ `d.orderId` بينما المعامل مفكَّك `{orderId,…}` ⇒ `d` غير موجود ⇒ ReferenceError كان سيكسر فاتورة الطلب كلها. وكتبتُ `trackInput/trackOrder` والفعليّان `searchInput/searchOrder` (2026-08-26).',
      check: 'مرجع لمتغيّر أو دالة أو عنصر لم يُتحقَّق من وجوده بالاسم نفسه في الكود الفعلي = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-THEME-MERGE',
      rule: 'عند توحيد إعدادات أدوات البناء، تُدمج **كل** امتدادات الصفحات (ألوان · أنيميشن · ظلال). وتوسيع لون بقيمة واحدة يمحو درجاته الافتراضية.',
      why: '`red: "#D5001C"` محا درجات الأحمر كلها (red-50…900) فتعطّلت أنماط الأوردرات ظاهرياً. وحذف كتل tailwind.config اليتيمة أسقط أنيميشن الكفالة وظلال المتجر وألوان الباقات. والخط الافتراضي تغيّر لصفحة لا تحدّد خطّها (2026-08-26).',
      check: 'لون يُعرَّف كنصّ واحد باسم من لوحة افتراضية (red · blue …) = مخالفة. الصحيح: {...colors.red, DEFAULT: "…"}.',
      severity: 'critical'
    },
    {
      id: 'OWN-NO-BLOCKING-PROMPT',
      rule: 'لا `prompt`/`alert` أثناء عمل الصفحة. الإعدادات (روابط · مفاتيح) تُضبط في gmt-config.js لا بسؤال المستخدم.',
      why: 'رابط التتبّع كان يُسأل بـprompt عند كل تحميل لا يُحفظ فيه (الملف المفتوح محلياً) ⇒ **تجمّدت الواجهة 7.7 و11.9 و13 ثانية** في تقرير صحة حقيقي — لأن الحوار يوقف الخيط الرئيسي حتى يُجاب (2026-08-26).',
      check: 'prompt/alert يُنفَّذ تلقائياً (لا بضغطة مستخدم) = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-SCOPE-EXPORT',
      rule: 'الدالة المشتركة داخل ملف متعدّد الوحدات (IIFE) تُعرَّف على `window` — التعريف داخل وحدة لا تراه الأخرى.',
      why: 'حارس أدوات الفحص `_devToolsAllowed` عُرِّف داخل وحدة فرمى «is not defined» أربع مرّات في صفحات الموظفين (2026-08-26).',
      check: 'استدعاء دالة معرَّفة في وحدة أخرى من الملف نفسه بلا window = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-WHATSAPP-BIZ',
      rule: 'رسائل الزبائن تُفتح في **واتساب بزنس** مباشرة (intent مع package=com.whatsapp.w4b) مع احتياطي wa.me. ولا يمكن الإرسال بلا ضغطة المستخدم.',
      why: 'كان المتصفّح يسأل «أي واتساب؟» في كل مرّة. والإرسال التلقائي الكامل يحتاج WhatsApp Business API (حساب موثّق + قوالب معتمدة + رسوم) — فالمتاح: فتح المحادثة والرسالة جاهزة (2026-08-26).',
      check: 'رابط واتساب بلا استهداف بزنس على أندرويد، أو ادّعاء إرسال تلقائي كامل = مخالفة.',
      severity: 'medium'
    },


    {
      id: 'OWN-MIME-MATCH',
      rule: 'نوع الـFile/Blob المعلَن يجب أن يطابق محتواه الحقيقي، والامتداد يتبع النوع — لا تكتب image/png لملف JPEG.',
      why: 'كليشة «تم استلام طلبكم» كانت تُبنى JPEG (sheetToBlob يُخرج image/jpeg) وتُغلَّف في File بنوع image/png واسم .png. واتساب **يرفض الملف بصمت**: يصل النص وتضيع الصورة — بلاغ المالك: «الصورة مع الكتابة ما عم تنرسل أما الباقي عم ينرسل» (2026-09-26).',
      check: 'أي new File/Blob بنوع مكتوب يدوياً لا يأتي من blob.type = مشبوه.',
      severity: 'high'
    },
    {
      id: 'OWN-SHARE-TEXT-DROP',
      rule: 'أهداف المشاركة (واتساب خاصة) تقبل **إمّا** ملفاً **وإمّا** نصّاً — لا تفترض أن navigator.share({files,text}) يوصل الاثنين. انسخ النص للحافظة قبل المشاركة.',
      why: 'الـtext المرفق مع files يُهمَل عند أكثر الأهداف. كان التبليغ يُرسَل صورةً بلا كلمة واحدة من الكليشة (2026-09-26).',
      check: 'navigator.share بـfiles و text معاً بلا نسخ احتياطي للنص = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-NOTIFY-DISTINCT',
      rule: 'كل نوع تبليغ له عموده ووسمه وقناته وشرط ظهوره — لا يُدمج نوعان في عمود واحد ولا في زرّ واحد.',
      why: 'صار عندنا ثلاثة تبليغات: استلام الطلب (تلقائي · مع صورة) · اعتماد الشحن (تلقائي · بلا صورة) · وصول الشحنة (يدوي · بلا صورة). دمجها يعني تبليغ الزبون مرّتين أو عدم تبليغه إطلاقاً. تحذير المالك الحرفي: «لا تخربط بينهم» (2026-09-26).',
      check: 'زرّ تبليغ واحد يخدم أكثر من نوع، أو عمود وسم واحد لنوعين = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-RECHECK-PRIOR-CONSTRAINT',
      rule: 'قبل إضافة ميزة قرب مكان فيه قيد سابق صريح، أعد قراءة القيد وتأكّد أن الميزة لا تكسره — قبل التسليم لا بعده.',
      why: 'كان القيد: «زر التبليغ ممنوع يظهر للطلبات غير المشحونة». وعند إضافة «تبليغ استلام الطلب» أُظهر الزرّ لتلك الطلبات نفسها، والمالك هو من اضطرّ للتنبيه. الصواب: التوفيق بين الجديد والقديم (صار التبليغ تلقائياً عند الإنشاء، والزرّ للوصول فقط ولا يظهر إلا للمشحون) (2026-09-26).',
      check: 'ميزة جديدة تُظهر عنصراً في حالة مُنع فيها سابقاً = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-NO-INTERNAL-LEAK',
      rule: 'الملاحظات الداخلية (مُدخِل الأوردر · أجور الشحن المضافة · الهوامش) لا تُطبع على ورقة تذهب بيد الزبون — تُفلتر عند العرض وتبقى في القاعدة.',
      why: 'أجور الشحن تُكتب في الملاحظات كأثر محاسبي، وكانت تُطبع على ملصق الشحن ⇒ الزبون يقرأ الهامش المضاف عليه (2026-09-26).',
      check: 'طباعة o.notes خاماً على مستند يصل الزبون = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-MONEY-FIELD-SCOPE',
      rule: 'الزيادات على ما يدفعه الزبون (أجور شحن · رسوم) تُضاف على حقل **التحصيل** لا على قيمة الفاتورة، ما لم تكن جزءاً من الفاتورة فعلاً.',
      why: 'price هو ما ترتبط به فاتورة نقطة البيع وعدّاد الشهر والمحاسبة. زيادته بأجور الشحن تجعل الأوردر ≠ الفاتورة المرتبطة ⇒ تضارب صامت. قاعدة المالك: «ما بصير نضيف ميزة بتأثّر عغير شي وانت ما تعرف» (2026-09-26).',
      check: 'كتابة رسوم غير فاتورية في price = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-CLASS-BUILT',
      rule: 'لا تعتمد على صنف Tailwind دون التأكّد أنه **مبنيّ فعلاً** في lib/tailwind.css — البناء مُقلَّم ولا يحوي كل الأصناف.',
      why: 'نافذة «أماكن الوصول» بُنيت بـsm:grid-cols-2 وهو غير موجود في البناء المرفق ⇒ عمود واحد بدل عمودين، بلا أي خطأ في الكونسول. صنف غير مبنيّ يفشل بصمت تماماً كعمود ناقص في القاعدة (2026-09-26).',
      check: 'صنف استجابي أو نادر غير موجود بـgrep في lib/tailwind.css = مخالفة؛ عرّف النمط بجانب مكوّنه.',
      severity: 'medium'
    },
    {
      id: 'OWN-DEGRADE-NOT-BREAK',
      rule: 'ميزة تعتمد على عمود/جدول لم يُنشأ بعد يجب أن **تتراجع بلطف**: الوظيفة الأساسية تعمل، والإضافة تغيب مع تنبيه مرّة واحدة — لا فشل صامت ولا تعطيل كامل.',
      why: 'المالك لم يشغّل أي SQL هذه الجلسة. وسم التبليغ يكتب في أعمدة ملف SQL الأساس (SQL/أرشيف_SQL.html)؛ لو أوقفنا التبليغ عند فشل الوسم لضاعت الرسالة، ولو ابتلعنا الفشل لما عرف أحد لماذا لا تظهر العلامات (2026-09-26).',
      check: 'كتابة في عمود جديد بلا try/catch مع تنبيه لمرّة واحدة = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-FAB-SWEEP',
      rule: 'صفحة مُنع فيها الزرّ العائم تحتاج حارساً دائماً (MutationObserver + مسحات مجدولة) لا فحصاً لحظياً — السكربتات المشتركة تزرع أزرارها بعد التحميل.',
      why: 'المالك أبلغ مرّتين عن زرّ عائم باقٍ («لسّى في زر عائم، هو على شكل قبعة»). الأزرار تُزرع بعد ثوانٍ من سكربتات مشتركة، ففحص وقت التحميل لا يراها (2026-09-26).',
      check: 'اعتماد على شرط تحميل واحد لمنع عناصر تُزرع لاحقاً = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-PASTE-ASSIST',
      rule: 'حقول الإدخال التي يُلصق فيها نصّ الزبون تستخرج نصيبها منه وتترك الباقي — تُساعد ولا تُصادر: الموظّف يبقى قادراً على التعديل والمسح.',
      why: 'الموظّف ينسخ رسالة الزبون كاملة ويلصقها، فيضطر لمسح الكثير داخل خانة صغيرة. الآن: الاسم = ما قبل أوّل رقم · المنطقة تُستخرج من شبكة المكاتب · المنتجات = ما بعد رقم الهاتف. ولا نخترع اسماً غير موجود (2026-09-26).',
      check: 'حقل يرفض اللصق كلّياً، أو يخترع قيمة ليست في النص = مخالفة.',
      severity: 'medium'
    },


    {
      id: 'OWN-BRAND-EMBED',
      rule: 'شعار الشركة في أي مستند يُطبع أو يُصوَّر أو يُنزَّل يكون **مضمَّناً (data URI)** من gmt-brand.js — لا مسار نسبي ولا بديل نصّي.',
      why: 'المطبوعات تُبنى داخل iframe srcdoc أو نافذة document.write، والمسار النسبي logo.jpg **لا يُحلّ هناك**. فكان كل إيصال مبيع حراري يُطبع بلا شعار بصمت (onerror يُخفيه)، وملصق الشحن يعرض بديلاً نصّياً «GMT» في مربّع أحمر. بلاغ المالك: «أزل الشعارات التي تضعها أنت GMT لأنها عم تخرب أشكال» (2026-09-26).',
      check: 'أي <img src="logo.jpg"> داخل قالب مطبوع، أو onerror يكتب نصّاً بدل الصورة = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-NO-TEXT-LOGO',
      rule: 'لا بديل نصّي للشعار إطلاقاً. فشل تحميل الصورة يسقط على الشعار المضمَّن، لا على حرفَي «GMT» في مربّع ملوّن.',
      why: 'البدائل النصّية صُمّمت لخلفية حمراء مستديرة، فلمّا صار الشعار الحقيقي مربّعاً بخلفية بيضاء بدا مقصوصاً وغريباً في الترويسات والتذييلات (2026-09-26).',
      check: 'onerror يحتوي outerHTML أو textContent بنصّ = مخالفة؛ استعمل GMT_BRAND.logo.',
      severity: 'medium'
    },
    {
      id: 'OWN-DIRECT-CHAT',
      rule: 'تبليغ زبون بعينه يفتح **محادثته مباشرة** برقمه، لا مُنتقي مشاركة على مستوى النظام.',
      why: 'navigator.share منتقي تطبيقات: لا يعرف رقم الزبون فيضطر الموظّف لاختيار التطبيق ثم الزبون في كل تبليغ. طلب المالك: «بدي تلقائياً يدخل ع محادثة العميل مو اختار مشاركة». الترتيب الصحيح: احفظ الصورة على الجهاز ← انسخ النص ← افتح محادثة الزبون (2026-09-26).',
      check: 'استدعاء navigator.share كمسار أساسي لتبليغ زبون معروف الرقم = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-ARTIFACT-FIRST',
      rule: 'قبل فتح أي نافذة قد يُلغيها المستخدم، احفظ ما أنتجته (صورة/ملف) على جهازه أوّلاً — فلا يضيع العمل إن أُلغيت النافذة.',
      why: 'لو فُتحت المحادثة أوّلاً وألغى الموظّف المشاركة، ضاعت صورة الطلب وتوجّب إعادة التبليغ كلّه. الآن الصورة بيده قبل أي نافذة (2026-09-26).',
      check: 'مشاركة/فتح نافذة قبل حفظ الناتج محلياً = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-FEATURE-NOT-BUTTON',
      rule: 'إخفاء زرّ لا يعني حذف وظيفته: كل زرّ يُزال يجب أن يكون له مدخل بديل في قائمة أو شريط.',
      why: 'عند تطبيق مِكنسة الأزرار العائمة على نقطة البيع كانت ستُخفى التلميحات والجولة والعقل بلا بديل ⇒ ميزات تُفقد بصمت. نُقلت الثلاث إلى قائمة «المزيد» قبل تفعيل المكنسة (2026-09-26).',
      check: 'إخفاء عنصر تفاعلي بلا مدخل بديل موثّق = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-API-EXISTS',
      rule: 'قبل نداء دالة من وحدة أخرى، تأكّد أنها **مُصدَّرة فعلاً** بذلك الاسم — لا تفترضه من التسمية.',
      why: 'زرّ «شو هالزر؟» كان ينادي GMTHints.start في الأوردرات ونقطة البيع، والوحدة تُصدّر tour وend وshow وcount وmount — **ولا تُصدّر start إطلاقاً**. فالزرّ لم يعمل يوماً ولم يُصدِر أي خطأ (نمط P13: زرّ يفتح فراغاً) (2026-09-26).',
      check: 'نداء Obj.method بلا تحقّق من وجوده في مصدر الوحدة = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-FLEX-SHRINK',
      rule: 'الصورة داخل حاوية مرنة تحتاج flex-shrink:0 وعرضاً صريحاً — w-auto لا يحميها من الانسحاق.',
      why: 'شعار ترويسة الأوردرات كان يُسحق إلى **8px عرضاً** داخل الحاوية المرنة فيبدو غائباً تماماً، رغم أن الصورة محمّلة بنجاح (naturalWidth=640). لا خطأ ولا تحذير (2026-09-26).',
      check: 'img داخل flex بلا shrink-0 أو عرض صريح = مشبوه.',
      severity: 'medium'
    },
    {
      id: 'OWN-CSS-CHILD',
      rule: 'محدِّد مثل `.box div` يطابق **كل** الأبناء والأحفاد — استعمل `>` عندما تقصد المباشر فقط.',
      why: 'شريط ملخّص كتالوج PDF استعمل `.sum div{border...}` فرُسم إطار حول الصندوق وحول كل سطر داخله ⇒ إطار داخل إطار. لا خطأ، فقط شكل مشوّه (2026-09-26).',
      check: 'محدِّد نسل عام يحمل حدوداً أو خلفية داخل مكوّن مركّب = مشبوه.',
      severity: 'low'
    },
    {
      id: 'OWN-PRINT-NOT-RASTER',
      rule: 'المستندات متعدّدة الصفحات (الكتالوجات والتقارير) تُصدَّر عبر نافذة الطباعة «حفظ كـPDF»، لا عبر html2canvas.',
      why: 'html2canvas يحوّل كل صفحة إلى صورة نقطية: كتالوج بمئات المنتجات يصير عشرات الميغابايت، نصّه غير قابل للبحث ولا النسخ ويطبع ضبابياً. الطباعة تُخرج PDF نصّياً حقيقياً خفيفاً (2026-09-26).',
      check: 'html2canvas على مستند أطول من صفحة واحدة = مخالفة.',
      severity: 'medium'
    },


    {
      id: 'OWN-DEFAULT-PICK',
      rule: 'حين يحتمل النص أكثر من خيار (مدينة فيها عدّة مكاتب)، يُحسم بجدول افتراضات **معلَن وقابل للتعديل في مكان واحد** — لا بأوّل عنصر في المصفوفة.',
      why: 'اللصق الذكي كان يأخذ أوّل مكتب في المدينة، فـ«دمشق» تعطي «القدم» بينما المالك يريد «فكتوريا». الاعتماد على ترتيب المصفوفة قرارٌ خفيّ لا يعرفه أحد ولا يستطيع المالك تغييره. صار MAIN_OFFICE جدولاً معلَناً موسوماً أيّ قيمة من المالك وأيّها اجتهاد (2026-09-26).',
      check: 'اختيار «الأوّل» من قائمة متعدّدة بلا جدول افتراضات = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-SPECIFIC-WINS',
      rule: 'الأدقّ يفوز على الأعمّ: اسم مكتب صريح في النص يتقدّم على اسم المدينة — لكن **بعد** التحقّق من أن الاسم ليس اسم مدينة أيضاً.',
      why: 'بعض الشركات تسمّي مكتبها باسم المدينة («درعا» عند مسارات). فمطابقة الأسماء أوّلاً سرقت اختيار «درعا» إلى مسارات بدل المكتب الافتراضي للمفتي. الترتيب الصحيح: مدينة ⇐ افتراضي، وإلا ⇐ اسم مكتب (2026-09-26).',
      check: 'مطابقة اسم قبل التحقّق من كونه مدينة = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-ARABIC-AL',
      rule: 'مقارنة أسماء عربية تتسامح مع «ال» التعريف: «برامكة» يجب أن تطابق «البرامكة».',
      why: 'الموظّف يكتب الاسم بلا «ال» في أغلب الأحيان، فكان اللصق الذكي لا يلتقط المكتب إطلاقاً ويسقط للاحتياطي بلا سبب ظاهر (2026-09-26).',
      check: 'مقارنة أسماء عربية بـ=== على النص المطبَّع وحده = ناقصة.',
      severity: 'low'
    },
    {
      id: 'OWN-NO-PARALLEL-PATH',
      rule: 'ميزة جديدة تحرّك المخزون أو المال تمرّ عبر المسار المبنيّ أصلاً — تُجهّز مدخلاته ولا تُنشئ مساراً موازياً.',
      why: 'زرّ «تفريغ نقطة البيع» كان يمكن أن يخصم المخزون بنفسه، فيفقد كل حمايات مسار النقل: التحقّق النهائي من الكمية، الخصم الذرّي، وسم deduction_failed، شاشة التسوية، والمسوّدة التي تتيح الاستئناف بعد انقطاع الاتصال. بدلاً من ذلك يملأ فاتورة نقل عادية ويسلّمها للمسار نفسه (2026-09-26).',
      check: 'كتابة مباشرة في المخزون/الصندوق خارج المسار المعتمد = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-STATE-AFTER-OPEN',
      rule: 'إن كانت دالة الفتح تُصفّر الحالة، جهّز الحالة في متغيّر مستقلّ واحقنها **بعد** الفتح — لا قبله.',
      why: 'تفريغ نقطة البيع كان يبني stState ثم يفتح نافذة النقل، وopenNewStockTransferModal يُصفّر stState عند فتحه ⇒ تظهر الفاتورة **فارغة** رغم نجاح كل الخطوات. لا خطأ ولا تحذير — كشفه اختبار حيّ يعدّ البنود (2026-09-26).',
      check: 'ضبط حالة مشتركة قبل نداء دالة فتح/تهيئة = مشبوه.',
      severity: 'high'
    },
    {
      id: 'OWN-SRCDOC-NO-REL',
      rule: 'لا مسار نسبي إطلاقاً داخل srcdoc: لا صورة ولا سكربت ولا نمط. ما يلزم يُضمَّن، وما يُرسَم يُرسَم في الصفحة الأم ويُدرَج ناتجه.',
      why: 'تكرّر العطل نفسه مرّتين في يوم واحد: الشعار اختفى من كل مطبوعة، ثم ورقة الباركود الجديدة وضعت وسم سكربت للمكتبة بمسار نسبي فخرجت **كل الباركودات فارغة** بلا رسالة. الحلّ: رسم الباركود في الصفحة الأم (حيث المكتبة محمّلة) وإدراج SVG جاهز (2026-09-26).',
      check: 'أي src نسبي داخل نصّ srcdoc أو document.write = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-UI-MATCHES-SAVE',
      rule: 'ما تعرضه الواجهة يجب أن يطابق ما يُحفظ فعلاً — بشرط واحد مشترك لا شرطين متوازيين.',
      why: 'حفظ العمولات كان يستثني فواتير الأوردرات المرتبطة استثناءً صحيحاً، لكن الواجهة تحسب وتعرض «💜 عمولتك: $X» أثناء بناء السلة وفي سجلّ الفواتير ⇒ الكاشير يرى عمولة لن تُسجَّل له أبداً، ومراجعة لن تحدث. وُحِّد الشرط في دالة واحدة (2026-09-26).',
      check: 'شرط عرض يكرّر منطق شرط الحفظ بدل أن يناديه = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-WRITE-HAS-READER',
      rule: 'كل ما يُكتب يجب أن تكون له جهة تقرؤه — وإلا فهو ضائع بالتعريف.',
      why: 'أداة التوظيف كانت تحفظ الطلبات في localStorage على متصفّح **المتقدّم نفسه**، والمفتاح cgmt_admin_applications لا تقرؤه أي صفحة في النظام: سجلّ يُكتب ولا يُقرأ أبداً، فلا تصل الشركة أي طلب إلا عبر تيليجرام — وإن فشل ضاع الطلب نهائياً (2026-09-26).',
      check: 'مفتاح تخزين يُكتب ولا يُقرأ في أي ملف = مخالفة (مسحة المختفيات تكشفه).',
      severity: 'high'
    },
    {
      id: 'OWN-NO-BLOB-IN-ROW',
      rule: 'الملفات (سير ذاتية · صور · مرفقات) لا تُخزَّن base64 داخل صفّ الجدول — يُخزَّن وصفها ويبقى الأصل في مخزن الملفات.',
      why: 'صفّ يحمل ملفاً بـbase64 يُضخّم الجدول ويُبطئ **كل** استعلام عليه حتى لو لم يطلب الملف — نفس درس صور المنتجات وحصّة الـegress. جدول طلبات التوظيف يحفظ اسم الملف ونوعه وحجمه فقط (2026-09-26).',
      check: 'عمود نصّي يستقبل base64 لملف = مخالفة.',
      severity: 'medium'
    },


    {
      id: 'OWN-TRANSFORM-NOT-PAGINATE',
      rule: 'transform:scale **لا يؤثّر في تقسيم الصفحات** — لتقليص مستند ليبقى في صفحة واحدة استعمل أحجاماً حقيقية (أصناف ضغط) أو zoom، لا transform.',
      why: 'ملصق الشحن كان يُقلَّص بـtransform ويبدو صحيحاً على الشاشة، لكنه يُطبع على **صفحتين** لأن العنصر يحتفظ بارتفاعه في التخطيط. اختبار الشاشة أظهر «مقياس 0.923 ⇒ ورقة واحدة» بينما الطباعة الحقيقية أعطت ١/٢ (2026-09-26).',
      check: 'transform:scale على حاوية مستند مطبوع بنيّة ضبط الصفحات = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-PRINT-NO-BG',
      rule: 'المعلومة الحرجة في مستند مطبوع لا تعتمد على **خلفية ملوّنة** — تُحمل بنصّ ملوّن وحدّ سميك، فتُقرأ ولو أُسقطت الخلفيات.',
      why: 'صندوق «قيمة الطلب» كان أبيض على خلفية حمراء. طابعة الأندرويد أسقطت الخلفية رغم print-color-adjust:exact ⇒ خرج **أبيض على أبيض**، والمبلغ غير مقروء على ورقة تذهب مع الشحنة (2026-09-26).',
      check: 'نصّ فاتح على خلفية ملوّنة في مستند مطبوع = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-CLEAN-ANY-POSITION',
      rule: 'تنظيف نصّ مستخرَج يعالج **كل المواضع** لا الذيل فقط — الناس لا يكتبون بترتيب ثابت.',
      why: 'سطر العنوان كان يُحذف من نهاية كتلة المنتجات فقط، والناس يكتبون العنوان **بعد رقم الهاتف مباشرة** ⇒ «الحسكة» صارت عنواناً **وبنداً وهمياً في المنتجات معاً**. بلاغ المالك حرفياً: «أخذ الحسكة وحطّها عنوان ورجع حطّها كمنتج» (2026-09-26).',
      check: 'تنظيف يعتمد على موضع ثابت (بداية/نهاية) في نصّ حرّ = مخالفة.',
      severity: 'medium'
    },
    {
      id: 'OWN-TRIM-FLOOR',
      rule: 'أي قصّ متكرّر للنصّ يحتاج **أرضية أمان**: لا يُسمح له بابتلاع النصّ كلّه.',
      why: 'قصّ عبارات العنوان من ذيل كتلة المنتجات كان بلا حدّ أدنى، فمرّر ثلاث مرّات على رسالة قصيرة حتى **أفرغ حقل المنتجات تماماً** — بلا خطأ ولا تحذير. الآن لا يُقصّ إن نزل الباقي تحت ثلث الطول (2026-09-26).',
      check: 'حلقة قصّ/استبدال بلا فحص طول الناتج = مخالفة.',
      severity: 'high'
    },
    {
      id: 'OWN-FILL-WHAT-YOU-KNOW',
      rule: 'إن عرف النظام قيمة حقل يقيناً من التحليل، يملؤه — لا يتركه فارغاً لأن «الموظّف سيملؤه».',
      why: 'حسم العنوان كان يعرف الشركة (هافال للحسكة) ولا يكتبها في حقل شركة الشحن إلا إن ذُكرت نصّاً ⇒ بلاغ المالك: «اختار المنطقة والعنوان، بس ما حدّد لهم شركة شحن ولا مكتب» (2026-09-26).',
      check: 'حقل معروفة قيمته يُترك فارغاً = مخالفة؛ املأه واتركه قابلاً للتعديل.',
      severity: 'medium'
    },
    {
      id: 'OWN-NO-INTERNAL-UI-ON-PUBLIC',
      rule: 'لا واجهة داخلية على صفحة زبون: لا أزرار تصليح ولا مفتّش ولا شرائط فحص ولا شاشات تجهيز. المنع افتراضياً، والصفحة الداخلية هي التي تُعلن نفسها.',
      why: 'كانت track_order و store و site و search تحمّل gmt-hints و gmt-staff و gmt-selfcheck و gmt-warmup، فظهر للزبون زر «شو هالزر؟» وزر المفتّش 🔍 وشريط «الفحص الذاتي وجد N مشكلة» وشاشة «تجهيز النظام للعمل بلا إنترنت». بلاغ المالك: «أنا دخلت على رابط التتبع فيه كثير أشياء باينة — هذا شيء كثير خطير جداً جداً» (2026-09-26).',
      check: 'كل سكربت يرسم واجهة داخلية يبدأ بـ gmtInternalUI(); وكل صفحة تحمل window.GMT_INTERNAL=1 أو window.GMT_PUBLIC=1. الغياب ⇒ تُعامل صفحةَ زبون.',
      severity: 'critical'
    },
    {
      id: 'OWN-CONSUME-DONT-GUESS',
      rule: 'في اللصق الذكي: لا تُخمّن «هل يشبه هذا عنواناً؟». احذف بالحرف ما استُهلك فعلاً في حقل العنوان، وما بقي فهو منتج.',
      why: 'التخمين فشل مرّتين على نفس البلاغ: «أي سطر فيه اسم منطقة هو عنوان» ابتلع «عدسة دمشق» كلّها فضاع المنتج؛ و«اقصص المنطقة من ذيل السطر» لم يلتقط «الحسكة عدسة 24-70» لأنّ المنطقة في أوّله. بلاغ المالك: «أخذ الحسكة وحطّها عنوان، ورجع حطّها كمنتج» (2026-09-26).',
      check: 'أي مِصفاة تعتمد «يشبه» بدل «استُهلك» = مخالفة. والمطابقة مطبَّعة مع حفظ إملاء الأصل.',
      severity: 'high'
    },
    {
      id: 'OWN-EAST-DIGITS',
      rule: 'الأرقام الشرقية (٠-٩ و۰-۹) تُحوَّل إلى لاتينية في **كل** مسار يقرأ نصّ الزبون — بدالّة واحدة لا بنسخة في كل مكان.',
      why: 'قارئة الكميّة كانت تحوّلها («عدد ٤» تعمل) ومفتاحُ المنتج لا يحوّلها، فكان «عدسه ٢٤-٧٠» يخرج مفتاحاً فيه أرقام عربية ولا يطابق «Canon RF 24-70mm» إطلاقاً: العدسة الصحيحة تغيب والنتيجة الوحيدة هودٌ بدرجة 0.30. ولوحة المفاتيح العربية تكتب هذه الأرقام افتراضياً — أي أنّ العطل كان يصيب أكثر الزبائن لا أقلّهم. (2026-09-27)',
      check: 'أي مسار يبني مفتاحاً أو يقارن نصّاً بلا تحويل الأرقام الشرقية = مخالفة. والتحويل من مصدر واحد (eastDigits) يستدعيه الباقي.',
      severity: 'high'
    },
    {
      id: 'OWN-TIE-NO-DECIDE',
      rule: 'تساوي الدرجات ليس قراراً: حين يتساوى مرشّحان (فرق ≤ 0.02) بلا تطابق تامّ ولا باركود، لا يُعتمد أحدهما — يُسأل الموظّف.',
      why: 'بلاغ المالك: «كتبت واي ام 600 اس اس فاختار YM600SS كومبو بلس». الاسمان يحتويان ما كُتب فتساوت درجتهما، وكان الفرق يُحسَم بـ«أقرب طول» — وهو حظّ لا دليل: «كومبو بلس» أقصر من «Studio Flash» فكسب، والمنتج الأساس هو الثاني. الطول لا يعرف أيّهما الأصل. (2026-09-27)',
      check: 'المحرّك يضع tie، والواجهة تُنزل المرشَّح المتقارب إلى «بدّه تحديد» ولو كانت درجته ≥ 0.80.',
      severity: 'high'
    },
    {
      id: 'OWN-CONTAIN-NOT-IDENTITY',
      rule: 'الاحتواء دليل صلة لا دليل هويّة: إن بقي في ما كتبه الزبون مميِّزُ موديل لا يفسّره اسم المنتج (رقم، أو حرفان لاتينيّان أو ثلاثة) فالمرشَّح يُعرَض ولا يُعتمد.',
      why: 'بلاغ المالك: «كتبت له كانون ار بي فاختار كانون ار». «canon r p» تحتوي «canon r» فأُعطيت 0.86 — فوق حدّ الاعتماد التلقائي — والحرف الباقي «p» هو بالضبط ما يفرّق RP عن R. (2026-09-27)',
      check: 'قاعدة «ما كُتب يحتوي الاسم» تفحص الباقي؛ الباقي المميِّز يُنزل الدرجة إلى نطاق «بدّه تحديد».',
      severity: 'high'
    },
    {
      id: 'OWN-RULE-NEEDS-TOOL',
      rule: 'كل قاعدة تخصّ تطابق شيئين مكتوبين مرّتين تحتاج أداةً تفحصها آلياً، وتُشغَّل قبل النشر. قاعدةٌ بلا أداة = نيّة.',
      why: 'قاعدة «أي تعديل في gmt-suggest.js يقابله تعديل في نسخة الجافا» كانت مكتوبة في أربعة ملفّات، وكنّا نتحقّق منها بأدوات مؤقّتة تضيع بانتهاء الجلسة. فبقيت بلا وسيلة تحقّق دائمة: نُصلح عطلاً في الجافاسكربت وننسى الجافا، فيرى الموظّف نتيجةً في النظام وأخرى في الفقاعة لنفس ما كتبه — عطل صامت متقطّع يُلام عليه الموظّف. (2026-09-27)',
      check: 'فحص_تطابق_المحركين.py (المحرّكان) و GMTBubble/فحص_الفقاعة.py (اختبارات core) يُشغَّلان قبل أي نشر ويخرجان بخطأ عند أوّل اختلاف.',
      severity: 'high'
    },
    {
      id: 'OWN-VENDOR-PATHS',
      rule: 'أي مكتبة تُنزَل من CDN إلى lib/ تُفحَص بعدها في متصفّح حقيقي: مساراتها الداخلية (خطوط · صور · خرائط) لا تصحّ بمجرّد نسخ الملفّات.',
      why: 'lib/fa/all.min.css كانت تطلب ../webfonts/ — وهو صحيح في توزيع CDN حيث يجاور css مجلّدَ webfonts، أمّا عندنا فالملفّ في lib/fa/ والخطوط في lib/fa/webfonts/، فكان الطلب يذهب إلى lib/webfonts/ ويفشل. فظهرت كل أيقونات FontAwesome (fa-check · fa-shield-alt · fa-spinner) مربّعاتٍ فارغة في صفحتَي الكفالة والبحث — بلا أي خطأ جافاسكربت وبلا أن يشتكي أحد. (2026-09-27)',
      check: 'بعد إنزال أي مكتبة: افتح صفحةً تستعملها وراقب الطلبات الفاشلة (requestfailed) لا وحدها أخطاء الجافاسكربت. وأي تعديل على ملفّ مورَّد يُكتَب سببه في رأسه كي يُعاد بعد أي تحديث للمكتبة.',
      severity: 'high'
    },
    {
      id: 'OWN-PRUNED-CSS',
      rule: 'نسخة Tailwind عندنا **مقصوصة**: أي صنف تكتبه ولم تكن الصفحة تستعمله وقت البناء غير موجود فيها. عرّفه في gmt-theme.css أو استعمل صنفاً موجوداً.',
      why: 'بلاغ المالك بالصورة: «القائمة المنسدلة عم تنزل ولكن عم يبقى المنتج اللي بالأسفل فوقها». الصنف z-30 مكتوب في HTML وغير معرَّف في lib/tailwind.css، والمتصفّح يتجاهل الصنف المجهول بصمت — فبقيت القائمة z-index:auto واندفنت تحت الصفوف. وكشف الفحص 21 صنفاً آخر في نفس الصفحة (ألوان وأحجام خطّ) كانت تُتجاهَل كلّها، بعضها من قبل هذه الجلسة. (2026-09-27)',
      check: 'فحص_أصناف_ناقصة.py قبل أي نشر: يقارن أدوات Tailwind المستعملة في class="…" بما هو معرَّف في كل CSS ويخرج بخطأ عند أوّل ناقص.',
      severity: 'high'
    },
    {
      id: 'OWN-NO-BLIND-NAME-MATCH',
      rule: 'لا تُطابِق منتجاً باحتواء الاسم (`includes`) ثمّ تتصرّف بالنتيجة. المطابقة بمحرّك واحد وبعتبة يقين، وما دونها يُعرَض على الإنسان.',
      why: 'كانت تعبئة سلّة الفاتورة من الأوردر تفعل: allProducts.find(x => x.name.toLowerCase().includes(nm)) — فـ«كروما» تُطابق أوّل منتج يحتوي الكلمة («كروما مجموعة كاملة») فتدخل الفاتورة **ويُخصم مخزون منتج آخر**. خطأٌ صامت في المخزون — وهو ما بُني هذا النظام كلّه لمنعه. (2026-09-27)',
      check: 'أي مطابقة منتج خارج gmt-suggest، أو أي اعتماد تلقائي تحت 97%، = مخالفة.',
      severity: 'critical'
    },
    {
      id: 'OWN-RESET-ON-OPEN',
      rule: 'نموذج الإدخال يُصفَّر **عند فتحه**، لا بعد الحفظ فقط. والتصفير يمرّ على عناصر DOM لا على قائمة أسماء مكتوبة بيد.',
      why: 'بلاغ المالك: «لمّا بضيف طلب وبخرج، عم برجع بعطي إضافة طلب عم يضلّ مع البيانات القديمة». التصفير كان في onsubmit وحده، ومن يخرج بالـ✕ لا يمرّ منه. واسم زبون قديم مع رقم قديم في أوردر جديد ليس إزعاجاً — هو شحنةٌ تذهب لشخص آخر. وقائمة الأسماء المكتوبة بيد تتقادم بصمت لحظة إضافة أي حقل. (2026-09-27)',
      check: 'فتح النموذج بعد خروجٍ بلا حفظ يجب أن يُعطي حقولاً فارغة بقيم HTML الافتراضية.',
      severity: 'high'
    },
    {
      id: 'OWN-ONE-AUTH-SOURCE',
      rule: 'كلمة السرّ تُفحَص من مصدر واحد (gmt-auth.js). ممنوع أن تقارن صفحةٌ بنصٍّ مكتوب في الشيفرة أو بمتغيّر خاصّ بها.',
      why: 'كان في النظام مساران للسيادية: admin_sovereign يحفظ localStorage[gmt_pw_sovereign]، بينما inventory و purchase و gmt-staff تقارن بـ window.GMT_SOVEREIGN_PW || "gmt-sovereign" — ومتغيّرٌ **لا يضبطه أي سطر في المشروع**. فمن يغيّر الكلمة يظنّ أنّها تغيّرت، وفكّ ختم الجرد وفكّ ختم المشتريات يقبلان الكلمة المكتوبة نصّاً في ملفّات منشورة على الإنترنت. أخطر الأزرار كان محروساً بكلمة يعرفها كل من فتح الشيفرة، وتغييرها لا يفعل شيئاً. (2026-09-27)',
      check: 'أي مقارنة كلمة سرّ خارج GMTAuth.check = مخالفة. والبحث عن نصوص كلمات سرّ في الشيفرة يجب أن يعود فارغاً.',
      severity: 'critical'
    },
    {
      id: 'OWN-JSONB-NOT-ILIKE',
      rule: 'لا تُرشِّح عمود JSON بـ`ilike` على الخادم. رشِّح في المتصفّح، أو اجعل للخادم مساراً احتياطياً.',
      why: 'زرّ «عرض فاتورة المنتج» في الجرد كان يستعلم items_snapshot=ilike.*باركود* — و`ilike` لا تعمل على jsonb في PostgREST فيعود 400 وتظهر «تعذّر البحث في الفواتير». والمفارقة أنّ نفس الصفحة تقرأ هذه الفواتير بنجاح في مكان آخر لأنّها تجلب الأحدث وتُرشّح في المتصفّح — أي أنّ الطريق الصحيح كان مُجرَّباً في نفس الملفّ. (2026-09-27)',
      check: 'أي فلتر نصّي على عمود JSON يحتاج مساراً احتياطياً يُجرَّب فعلياً.',
      severity: 'high'
    },
    {
      id: 'OWN-UI-OFFERS-WHAT-SERVER-ALLOWS',
      rule: 'إن قبل الخادم إجراءً على حالة ما، فالواجهة يجب أن تعرضه في تلك الحالة. الفجوة بينهما تدفن السجلّات بلا طريق خروج.',
      why: 'فواتير النقل الموسومة needs_settlement كان الخادم يقبل استلامها (status=in.(pending,needs_settlement)) بينما الواجهة تعرض زرّ الاستلام لحالة pending وحدها. فبقيت الفواتير «معلّقة في الطريق» بلا أي زرّ — بلاغ المالك. (2026-09-27)',
      check: 'كل حالة يقبلها الخادم في فلتر PATCH يجب أن يقابلها عرضٌ في الواجهة، أو سببٌ مكتوب لعدم عرضها.',
      severity: 'high'
    },
    {
      id: 'OWN-FORMAT-IS-A-CONTRACT',
      rule: 'صيغة أي قيمة مخزَّنة عقدٌ بين كاتبها وقارئها. من يغيّر الصيغة يمرّ على **كل** من يقرأها قبل أن يحفظ أوّل قيمة بالصيغة الجديدة.',
      why: 'أداة «الأمان والمستخدمون» صارت تحفظ كلمات السرّ **كبصمة** لا كنصّ. ودخول admin_pos كان يقارن نصّاً صريحاً (pwd === value) — فأوّل كلمة تُحفَظ من الأداة الجديدة كانت ستقفل باب الأدمن في وجه صاحبه. أي أنّ الميزة الجديدة كانت ستكسر ما يعمل، ولولا قراءة ذلك السطر لَما ظهر العطل إلّا عنده. وللسطر نفسه عطلٌ ثانٍ: لو لم يكن للمفتاح صفّ في القاعدة فالقيمة undefined ولا أحد يدخل إطلاقاً. (2026-09-27)',
      check: 'قبل تغيير صيغة قيمة مخزَّنة: ابحث عن كل قارئ لها في المشروع وحدّثه، أو اجعل القارئ يفهم الصيغتين.',
      severity: 'critical'
    },
    {
      id: 'OWN-INK-NOT-BACKGROUND',
      rule: 'كل لون يحمل معنى في مستند مطبوع يُرسَم بـ`<img>` لا بـ`background`. خيار «بلا خلفيات» في الطابعة يُسقط ألوان وصور الخلفية ولا يمسّ عناصر الصور.',
      why: 'تكرّر ثلاث مرّات: ① المبلغ خرج أبيض على أبيض حين أسقطت طابعة الأندرويد خلفية البطاقة الحمراء. ② ثمّ بلاغ المالك: «الشفوفية وراء السطور في الجدول عم تروّحها طابعة الأندرويد». ③ وتظليل ترويسة الجدول معهما. كلّها ألوانٌ صحيحة في الشيفرة وغائبة على الورق — ولا خطأ في أي مكان. (2026-09-27)',
      check: 'أي لون في مطبوعة يعتمد `background` وحده = مخالفة. والتحقّق بتوليد PDF بـprintBackground:false ومقارنة البكسلات، لا بالنظر إلى الشاشة.',
      severity: 'high'
    },
    {
      id: 'OWN-COPY-CARRIES-THE-CALL-NOT-THE-DEF',
      rule: 'نسخُ سطرٍ بين صفحتين ينقل الاستدعاء ولا ينقل التعريف: كل صفحة هنا عالَمٌ مستقلّ بلا bundler ولا import. من ينسخ سطراً ينسخ معه ما يحتاجه أو يتركه خلفه.',
      why: 'الجسر كان يستدعي _waitForGMTCache وهي معرَّفة في inventory.html و purchase.html فقط ⇒ «waitForGMTCache is not defined» على شاشة المالك. وبالفحص وُجد النمط نفسه في أربع صفحات: sbFetch و showLoading و hideLoading في نقطة البيع (فمات مسار تأكيد فواتير النقل كلّه بصمت)، hideLoading في المشتريات، updateCartTotals في المتجر.',
      check: 'شغّل فحص_التعريفات.py: لا اسم يُستدعى في صفحة دون أن يكون معرَّفاً فيها أو في ملفّ تستدعيه.',
      severity: 'critical'
    },
    {
      id: 'OWN-AND-GUARD-IS-NOT-A-GUARD',
      rule: '«fn && fn()» ليس احتياطاً لاسمٍ غير معلَن — قراءته وحدها ترمي ReferenceError قبل أن يُقيَّم &&. الاحتياط الوحيد هو typeof fn === "function".',
      why: 'المتجر: «updateCartTotals && updateCartTotals()» كان يُسقط كل تطبيق كوبون في catch ويعرض «تعذّر التحقق» حتى للكوبون الصحيح. ونقطة البيع: «showLoading && showLoading(...)» كان يقتل تأكيد الاستلام من أوّل سطر. كاتبُهما ظنّ نفسه محتاطاً.',
      check: 'ابحث عن «X && X(» حيث X غير معلَن في الصفحة — إمّا تُعرَّف أو يُستبدل الحارس بـ typeof.',
      severity: 'critical'
    },
    {
      id: 'OWN-INDEX-NEEDS-ROWS',
      rule: 'لا فهرس ولا قيد على ما ليس صفوفاً: ما يُخزَّن مصفوفةَ JSON داخل عمودٍ واحد يُحرَس بـ trigger يفحص المصفوفة، لا بـ unique index.',
      why: 'ملفّ SQL ١٢ وعد بتفرّد inv_id بفهرس على public.products، ومنتجات المتجر مصفوفة JSON داخل صفٍّ واحد من gmt_store ⇒ «ERROR: 42703: column inv_id does not exist» عند أوّل تشغيل حقيقي. لم يكن اسم جدولٍ خاطئاً بل ضماناً مستحيل الشكل.',
      check: 'قبل كتابة أي قيد أو فهرس، افتح الكود الذي يكتب هذه البيانات واقرأ شكلها الفعلي — لا شكلها المتوقَّع.',
      severity: 'critical'
    },
    {
      id: 'OWN-TOOL-MUST-BE-BROKEN-ON-PURPOSE',
      rule: 'أي أداة فحص تُختبَر بكسرٍ متعمَّد قبل الوثوق بها: تُكسَر فتُنذر، ويُرجَع الكسر فتسكت. وإلّا فهي طمأنينة لا فحص.',
      why: 'فحص_ملفات_SQL.py لم يلتقط ملفّ ١٢ — العطل الذي كُتب من أجله — بسبب نسبة الجدول لأقرب رابط. وفحص_التعريفات.py في أوّل نسخه أنذر عن initAdmin وهي معرَّفة، لأنّ accept="image/*" فتح تعليقاً لم يُغلق فابتلع نصف الملفّ. أداةٌ تطمئن خطأً أسوأ من لا أداة، وأداةٌ تُنذر كذباً تُهمَل.',
      check: 'لكل أداة: اكسر ما تفحصه عمداً وأثبت أنّها تلتقطه، ثم أرجعه وأثبت أنّها تصمت.',
      severity: 'high'
    },
    {
      id: 'OWN-SKIM-IS-NOT-READ',
      rule: 'المرور على نصٍّ بالبحث عن كلماتٍ مفتاحية ليس قراءةً له. من حكم على ألف سطرٍ من عناوينها فقد قرأ العناوين — ولا يصحّ أن يقول «قرأتُ الملفّ كاملاً». إن بقي جزءٌ لم يُقرأ سطراً سطراً، قُل مقداره بالضبط قبل أي استنتاج.',
      why: 'في وثيقة 2026-10-03 حكمتُ على 1752 سطراً (40% من الملفّ) من عناوينها فاعتبرتُها منهجيّةً عامّة. وكان في آخرها ثمانية طلبات عمل حقيقية: أنّ ألمانيا والصين مخزونٌ بالشحن لا فرعان (وهو جوابُ سؤالٍ كنتُ سألتُه للمالك)، وميزتان في إنشاء الأوردر يقول المالك إنّهما اختفتا، وشجرة أنواع المصاريف، وتغييرُ اتّجاه ملفّ الفقاعة كلّه.',
      check: 'بعد قراءة أي وثيقة: احسب الأسطر المقروءة سطراً سطراً مقابل إجمالي الأسطر، وأعلن الفارق. لا تَصِف قراءةً جزئية بأنّها كاملة.',
      severity: 'critical'
    },
    {
      id: 'OWN-UNCLEAR-IN-IMAGE-IS-A-GUESS',
      rule: 'ما لا يظهر بوضوحٍ في صورةٍ مرجعية يُقال عنه «استنتاجٌ محتمل» لا «حقيقة»، ويُطلب من المالك ما تعذّرت قراءته ومكانُه بالتحديد.',
      why: 'نصّ المالك: «إذا كان شيء غير واضح من الصورة، لا تخترعه على أنه حقيقة — قل إنه استنتاج محتمل»، و«إذا تعذّر عليك الوصول إلى صورة أو نصّ: أخبرني تحديداً أنّ هذا الجزء لم تتمكّن من قراءته وحدّد مكانه».',
      check: 'كل استنتاجٍ من صورة: إمّا مقروءٌ بوضوح، أو موسومٌ «محتمل»، أو مذكورٌ في قائمة «ما تعذّر عليّ».',
      severity: 'high'
    },
    {
      id: 'OWN-CHECK-RES-OK-BEFORE-JSON',
      rule: 'لا تُقرأ `res.json()` قبل فحص `res.ok`. ردُّ الخطأ كائنٌ لا مصفوفة، فيُقرأ «لا نتائج» ويُقال للمستخدم إنّ سجلّه غير موجود.',
      why: 'وُجد في صفحتين **للزبون**: بحث الكفالة (search.html) وتتبّع الطلب (track_order.html). في كلتيهما رفضُ القاعدة 400 كان يُعرَض «لم يتم العثور على كفالة» و«الرقم المدخل غير صحيح» — والسجلّ موجود، والقاعدة لم تُسأل عنه أصلاً.',
      check: 'كل `await res.json()` يسبقه `if (!res.ok) throw`. ولا رسالة «غير موجود» تُعرَض إلّا بعد ردٍّ ناجح فعلاً.',
      severity: 'critical'
    },
    {
      id: 'OWN-EMPTY-IS-NOT-AN-ANSWER',
      rule: 'الفراغ المعروض يجب أن يُفسَّر: «فشل الطلب» و«نجح وردّ لا شيء» و«لا تطابق للبحث» ثلاث حالاتٍ لها ثلاث رسائل، لا رسالةٌ واحدة ولا صمت.',
      why: 'بلاغ المالك «لوحة الكفالات فارغة». واللوحة كانت تصمت في الثلاث: 200 بقائمةٍ فارغة (سياسة RLS تحجب بلا خطأ) تُقرأ «لا توجد كفالات» فيظنّ أنّ كفالاته ضاعت.',
      check: 'كل عرضٍ فارغ: هل يقول أيُّ الحالات الثلاث هي، وما الذي يفعله المالك الآن؟',
      severity: 'critical'
    },
    {
      id: 'OWN-ORDER-IS-DROPPED-BEFORE-DATA',
      rule: 'في القراءة المتدرّجة، الترتيب أوّل ما نتخلّى عنه والبيانات آخر ما نخسره. عمودُ ترتيبٍ لا تعرفه القاعدة يُسقِط الطلب كلّه.',
      why: 'لوحة الكفالات كانت `order=id.desc` في طلبٍ واحد. وقاعدة الكفالة أقدم من النظام ولم يُشغَّل عليها SQL، فغيابُ `id` وحده يُفرِغ اللوحة بـ400.',
      check: 'كل `order=` له بديلٌ ثمّ لا ترتيب. وكل `select=` فيه عمودٌ غير أساسيّ له محاولةٌ أبسط.',
      severity: 'high'
    },
    {
      id: 'OWN-SEARCH-FIELD-BY-FIELD',
      rule: 'البحث في عدّة حقول يُسأل حقلاً حقلاً، لا بـ`or=(…)` واحدة. وما أمكن البحث فيه محلّياً يُبحَث محلّياً.',
      why: 'نمط P1: حقلٌ رقميٌّ واحد يرفض نصّاً ⇒ يسقط البحث كلّه. حدث بـ`serial_number` قبلاً وبـ`internal_no` قبلها، وفي كل مرّة صُحِّح الاسمُ ولم تُحصَّن البنية. وقوسٌ في كلمة البحث يكسر `or=(…)` لأنّ encodeURIComponent لا يُرمِّز الأقواس.',
      check: 'لا `or=(` فيه أكثر من حقلٍ على قاعدةٍ لا نملك مخطّطها. وفشلُ حقلٍ لا يُسقِط البقيّة.',
      severity: 'critical'
    },
    {
      id: 'OWN-UNEARNABLE-METRIC-IS-A-LIE',
      rule: 'رقمٌ لا يمكن كسبه لا يُعرَض رقماً. إن كان القياس غير موصول فقُل «غير مقيس» لا «صفر».',
      why: 'تقرير المفتّش قال «تغطية الميزات: 0/52». والصفر كان يعني «لا علامة قياسٍ في النظام كلّه» لا «٥٢ ميزةً مكسورة» — فقرأه المالك فشلاً وقال «لا تعتمدها كثير».',
      check: 'كل مقياس في تقرير: ما الفعل الذي يرفعه؟ إن لم يوجد، فالتقرير يقول ذلك صريحاً.',
      severity: 'high'
    },
    {
      id: 'OWN-FIX-THE-CLASS-NOT-THE-SPOT',
      rule: 'بعد إصلاح موضعٍ، يُفتَّش عن أشقّائه في المشروع كلّه ويُصلَحون في النشرة نفسها. إصلاحُ موضعٍ وتركُ مثله ليس إصلاحاً.',
      why: 'رابط المستودع القديم `Tracking_system` صُحِّح في زرّ فاتورة المتجر (2026-08-26) وبقي في قائمة المتجر الجانبية. و`ADM-1` (2026-07-13) كشفت أنّ `buildAdminTourSteps` غير معرَّفة فأصلحت **الزرّ** وتركت الكتلة الميّتة ورسالتَها الكاذبة فوقه.',
      check: 'كل إصلاح: هل بحثتُ عن النمط نفسه (بـgrep) في كل الملفّات؟ وهل أُدرِج عدد المواضع في وصف الإصلاح؟',
      severity: 'critical'
    },
    {
      id: 'OWN-ONE-NAME-FOR-ONE-PAGE',
      rule: 'لصفحةٍ واحدة اسمٌ واحد في مصدرٍ واحد. كل سجلٍّ يسمّي صفحةً يُراجَع عند تغيير اسمها، ويُهاجَر ما زُرع على أجهزة المستخدمين.',
      why: 'شهادةُ الكفالة اسمها `guarantee.html`، وكانت تُنادى بثلاثة أسماءٍ خاطئة: `search.html` (زرعناه في localStorage) و`index.html` (صفحة العميل تُحوّله إليها) — فزرّ العين ميّتٌ منذ أوّل يوم، والعميل يُرمى على بوّابة النظام الداخلية. وأنماطُ التعرّف على الصفحات كانت تلاحق أسماءً ملغاة (`10_إنشاء_الكفالة`) فسقطت صفحات الكفالة والعقود إلى «كاشير صامت».',
      check: 'عند تغيير اسم ملفّ: LINKS · SEED · أنماط PAGES · كل تحويلٍ في صفحات الزبون · ومُهاجرةُ القيمة المزروعة قديماً.',
      severity: 'critical'
    },
    {
      id: 'OWN-GUARD-THE-FACT-NOT-THE-PATH',
      rule: 'الشرط الماليّ يُبنى على **حقيقة** السجلّ لا على المسار الذي أنشأه. ما يصير صحيحاً بعد سطورٍ يجب أن يُحسَب قبل الكتابة.',
      why: 'قرار المالك ت٩ «فواتير الأوردرات بلا عمولة» كان مشروطاً بـ`_orderMode === \'existing\'` — أي بالمسار. وفي الوضع `\'new\'` تُكتَب العمولة في الخطوة ٥ ثمّ تُربَط الفاتورة بالأوردر في الخطوة ٦٫٧ ⇒ فاتورةٌ مرتبطةٌ بأوردر ولها عمولة. والإرجاع يفحص `order_id` فلا يعكسها.',
      check: 'كل شرطٍ ماليّ: هل يصحّ لو أُنشئ السجلّ من مسارٍ آخر؟ وهل تتغيّر حقيقتُه بعد تنفيذ الشرط؟',
      severity: 'critical'
    },
    {
      id: 'OWN-ONE-CONCEPT-ONE-DEFINITION',
      rule: 'المفهوم الواحد يُعرَّف مرّةً واحدة في النواة. تعريفُه في كل ملفّ يُنتج قوائمَ متفاوتة، ويبقى موضعٌ بلا تطبيق.',
      why: 'قرار ق١١ (ألمانيا والصين مخازن لا نقاط بيع) كان مُعرَّفاً ثلاث مرّات: `EXCLUDED_BRANCHES` في الأدمن (فيها «ألمانيا») و`EXCLUDED_BRANCH_KEYS` في نقطة البيع (فيها «zhongguo») و`isTransit` في الجرد. فبقيت الصفحة الرئيسية وحدها بلا استثناء ⇒ ألمانيا بمبيعات ٣٠٠$ وعمولة ٣٠$ (الصورة ٣٧). و`filteredComm` لم تستثنِ إطلاقاً.',
      check: 'كل مفهومٍ يتكرّر في ملفّين: هل له مصدرٌ واحد في gmt-core.js تقرؤه البقيّة؟',
      severity: 'critical'
    },
    {
      id: 'OWN-ZERO-PRIVILEGE-BY-ONE-GATE',
      rule: '«صلاحيةٌ صفر» تُنفَّذ ببوّابةٍ واحدة تُحوّل كل كتابةٍ إلى قاعدةٍ وهمية، لا بشروطٍ متفرّقة عند كل كتابة.',
      why: 'قرار ت٣ (مستخدم التجربة مخفيٌّ وبصلاحيةٍ صفر). مواضعُ الكتابة عشرات، ونسيانُ واحدٍ يُبطل الحماية كلّها. والوضع التدريبي `GMTSandbox` موجودٌ أصلاً ويفعل هذا تماماً. ومع ذلك وُجد **مسارُ دخولٍ ثانٍ** في تطبيق العقود بلا فرعٍ ولا بوّابة.',
      check: 'كل حسابٍ محدود الصلاحية: هل يمرّ من بوّابةٍ واحدة؟ وهل أُغلقت **كل** مسارات الدخول لا واحدٌ منها؟',
      severity: 'critical'
    },
    {
      id: 'OWN-NO-PROMISE-IN-A-DISABLED-BUTTON',
      rule: 'الزرّ المعطَّل يقول الحقيقة لا الوعد. و«غير متوفّر بعد» وعدٌ — فإن كان الشيء غير موجودٍ أصلاً فقُلها واعرض البديل.',
      why: 'زرّ تتبّع الرافدين كان يقول «التتبع غير متوفر لهاي الشركة **بعد**»، وجواب المالك على ق٢: «مافي الها». فالوعدُ يُبقيه يسأل عن شيءٍ لا وجود له، وأرقامُ مكاتب الرافدين (٣٢ مكتباً) موجودةٌ عندنا كبديلٍ حقيقيّ.',
      check: 'كل زرٍّ معطَّل: هل سببُه مؤقّتٌ فعلاً؟ وهل هناك بديلٌ نملكه الآن نعرضه بدله؟',
      severity: 'high'
    },
    {
      id: 'OWN-A-WAITING-SCREEN-NEEDS-A-HARD-CAP',
      rule: 'كل شاشةٍ تنتظر شيئاً (انترو · تحميل · تحقّق) لها **سقفٌ زمنيٌّ صارم** تنصرف بعده مهما كان حال ما تنتظره.',
      why: 'قرار المالك ت٢ جعل الانترو يُغطّي زمن تحميل الصور والبيانات. وشاشةٌ تنتظر «الجهوز» تصير **قفلاً** إن تعطّلت القاعدة أو عُلّقت مهمّة — فتتحوّل ميزةٌ إلى طريقٍ جديدٍ للتجمّد. وأثبت الفحص ذلك: بإزالة السقف بقيت الشاشة ١٦ ثانيةً ولم تنصرف.',
      check: 'كل انتظارٍ في الواجهة: ما سقفُه؟ وهل جُرِّب بمهمّةٍ لا تنتهي أبداً؟',
      severity: 'critical'
    },
    {
      id: 'OWN-LATE-REGISTRATION-MUST-BE-HEARD',
      rule: 'ما يُسجَّل بعد بدء الانتظار يجب أن يُسمَع. التقاطُ القائمة مرّةً واحدة يُهمل كلّ متأخّر — بصمت.',
      why: 'أوّل بناءٍ لجهوز الانترو قرأ `tasks` مرّةً عند الإقلاع، والصفحات تُسجّل ما تنتظره **بعد** ذلك بأجزاء من الثانية. فكانت القائمة فارغةً دائماً والانترو ينصرف بلا انتظار البيانات — أي نقيض غايته. كشفه الفحص لا القراءة.',
      check: 'كل قائمةٍ تُقرأ مرّةً: هل يمكن أن تُملأ بعد القراءة؟ أضِف مهلة استقرارٍ وأعِد الفحص.',
      severity: 'high'
    },
    {
      id: 'OWN-TEST-SERVER-MUST-NOT-CACHE',
      rule: 'خادمُ الفحص يُرسل `no-store`. وإلّا فحصتَ نسخةً قديمة وصادقتَ على إصلاحٍ لم يُحمَّل.',
      why: 'فحصُ الانترو كان يُبدّل الملفّ على القرص بين السيناريوهات، فيُقدّم المتصفّح النسخة المخزَّنة. فقال «النسخة المكسورة غادرت» — والمكسورة لم تُحمَّل أصلاً. أداةُ فحصٍ تُصادِق على ما لم تَفحصه أسوأ من غياب الأداة.',
      check: 'كل أداة فحصٍ تُبدّل ملفّاً: هل خادمُها يمنع التخزين؟',
      severity: 'high'
    },
    {
      id: 'OWN-NEW-LAYER-BREAKS-OLD-MEASURES',
      rule: 'كل طبقةٍ تُغطّي الشاشة (انترو · نافذة · شريط) تُفسد كل قياسٍ هندسيٍّ سابق. تُراجَع الفحوص القائمة مع إضافتها لا بعدها.',
      why: 'بإضافة الانترو سقط فحصُ زرّ التحديث: كان يسأل المتصفّح «من العنصر عند هذه النقطة؟» فصار الجواب طبقةَ الانترو. والفحصُ لم يكن خاطئاً ولا الزرُّ مكسوراً — الطبقةُ الجديدة غيّرت ما يُقاس.',
      check: 'بعد أي طبقةٍ جديدة: أعِد كل الفحوص الهندسيّة، واكتم الطبقة فيها عمداً لا عرضاً.',
      severity: 'high'
    }
  ];
}());



;





















(function () {
  'use strict';
  if (window.GMTBug && window.GMTBug.version >= 3) return;


  const MAX_LOCAL = 400;
  const LS_KEY = 'gmt_bugs_v3';
  const SS_KEY = 'gmt_session_v3';
  const FLUSH_MS = 12000;
  const SEV_AR = { crit: '🔴 حرج', warn: '🟠 تحذير', info: '🔵 ملاحظة' };

  const t0 = Date.now();
  let queue = [];
  let errors = [];
  let ident = { user: '', branch: '', role: '', page: document.title || '', pageId: '' };
  let silent = true;


  const sid = (function () {
    try {
      let s = sessionStorage.getItem(SS_KEY);
      if (!s) { s = 'S' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); sessionStorage.setItem(SS_KEY, s); }
      return s;
    } catch (_) { return 'S' + Date.now().toString(36); }
  })();


  function load() { try { errors = JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (_) { errors = []; } }
  function persist() {
    try {
      if (errors.length > MAX_LOCAL) errors = errors.slice(-MAX_LOCAL);
      localStorage.setItem(LS_KEY, JSON.stringify(errors));
    } catch (_) {   try { errors = errors.slice(-100); localStorage.setItem(LS_KEY, JSON.stringify(errors)); } catch (__) {} }
  }
  load();


  let sniffed = null;
  function sb() {
    const url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SUPA_URL ||
                (window.CONFIG && (CONFIG.SUPABASE_URL || CONFIG.supabaseUrl)) || (sniffed && sniffed.url);
    const key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.SUPA_KEY ||
                (window.CONFIG && (CONFIG.SUPABASE_ANON_KEY || CONFIG.supabaseKey)) || (sniffed && sniffed.key);
    return (url && key) ? { url: String(url).replace(/\/$/, ''), key } : null;
  }



  function sniff(url, init) {
    if (sniffed) return;
    try {
      const u = new URL(url, location.href);
      if (!/supabase\.co$/i.test(u.hostname) || !/\/rest\/v1\//.test(u.pathname)) return;
      let key = u.searchParams.get('apikey');
      const h = init && init.headers;
      if (!key && h) {
        if (typeof h.get === 'function') key = h.get('apikey');
        else key = h.apikey || h.Apikey || h.APIKEY;
      }
      if (key) { sniffed = { url: u.origin, key }; window.GMT_SB = sniffed; }
    } catch (_) {}
  }

  const redact = (u) => String(u || '').replace(/([?&](apikey|token|key|authorization)=)[^&]+/gi, '$1***');
  const now = () => new Date().toLocaleTimeString('ar-SY', { hour12: false });

  const training = () => !!(window.GMTSandbox && window.GMTSandbox.active) || (function () { try { return !!navigator.webdriver && /github\.io$/i.test(location.hostname); } catch (_) { return false; } })();


  var NOISE = { productImgs: 0, htmlAsImg: 0 };


  function add(sev, type, msg, detail, url) {

    const key = type + '|' + String(msg).replace(/https?:\/\/[^\/\s]+/, '').slice(0, 60);
    const dup = errors.find((e) => e._k === key && Date.now() - e.ts < 60000);
    if (dup) {
      dup.count = (dup.count || 1) + 1; persist(); paint();

      if (sev === 'crit' && dup.type === 'شبكة' && dup.count === 3) alertOwner(dup);
      return;
    }

    const rec = {
      _k: key, ts: Date.now(), t: now(), sev, type,
      msg: String(msg || '').slice(0, 400),
      detail: String(detail || '').slice(0, 600),
      url: redact(url || ''), count: 1,
      page: ident.page, pageId: ident.pageId,
      user: ident.user, branch: ident.branch, role: ident.role,
      training: training(),
    };
    errors.push(rec);
    queue.push(rec);
    persist();
    paint();
    if (sev === 'crit') { flush(); alertOwner(rec); }
  }







  const AL_KEY = 'gmt_crit_alerts_v1';
  let alertOff = null;
  async function alertSwitchOff(cfg) {
    if (alertOff !== null) return alertOff;
    alertOff = false;
    try {
      const r = await (window.__gmtRealFetch || fetch)(cfg.url + '/rest/v1/gmt_settings?key=eq.gmt_crit_alert_off&select=value',
        { headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key } });
      if (r.ok) { const j = await r.json(); alertOff = !!(j && j[0] && String(j[0].value) === '1'); }
    } catch (_) {}
    return alertOff;
  }
  async function alertOwner(rec) {
    try {
      if (!window.GMT_INTERNAL || rec.training || (rec.type === 'شبكة' && !(rec.count >= 3))) return;


      try { if (navigator.webdriver && /github\.io$/i.test(location.hostname)) return; } catch (_) {}
      const cfg = sb(); if (!cfg) return;
      const H = 3600e3, t = Date.now();
      let log = {}; try { log = JSON.parse(localStorage.getItem(AL_KEY) || '{}') || {}; } catch (_) { log = {}; }
      Object.keys(log).forEach((k) => { if (t - log[k] > H) delete log[k]; });
      if (log[rec._k] || Object.keys(log).length >= 5) return;
      log[rec._k] = t;
      try { localStorage.setItem(AL_KEY, JSON.stringify(log)); } catch (_) {}
      if (await alertSwitchOff(cfg)) return;
      const G = window.GMT_TELEGRAM || {}, C = window.GMT_CONFIG || {};
      const chat = window.TELEGRAM_CHAT_ID || C.TELEGRAM_CHAT_ID || G.chat || '-1003870992994';
      const e = (s) => String(s || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      const text = '🚨 <b>خطأ حرج أثناء العمل</b>' + (rec.type === 'شبكة' ? ' <i>(شبكة · تكرّر ' + rec.count + '×)</i>' : '') + '\n' +
        e(rec.page || document.title) + (rec.user ? ' · ' + e(rec.user) : '') + (rec.branch ? ' · ' + e(rec.branch) : '') + '\n' +
        '──────────\n' + e(rec.type) + ': ' + e(String(rec.msg).slice(0, 300)) +
        (rec.detail ? '\n<code>' + e(String(rec.detail).slice(0, 300)) + '</code>' : '') +
        '\n\nالتفاصيل الكاملة: التقرير الأسبوعي (weekly_report.html) · أو اسأل عقل النظام.';

      let sent = false;
      try {
        const resp = await (window.__gmtRealFetch || fetch)('https://api.telegram.org/botgmt-relay/sendMessage', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true }),
        });
        sent = !!(resp && resp.ok);
      } catch (_) { sent = false; }

      if (!sent && !rec._alRetried) {
        rec._alRetried = true;
        try { const lg = JSON.parse(localStorage.getItem(AL_KEY) || '{}') || {}; delete lg[rec._k]; localStorage.setItem(AL_KEY, JSON.stringify(lg)); } catch (_) {}
        setTimeout(() => { alertOwner(rec); }, 5000);
      }
    } catch (_) {   }
  }


  let flushing = false;
  async function flush(useBeacon) {
    if (!queue.length || flushing) return;
    const cfg = sb();
    if (!cfg) return;
    const batch = queue.splice(0, 25);
    const rows = batch.map((e) => ({
      kind: 'error', severity: e.sev, page: e.page, page_id: e.pageId,
      user_name: e.user || null, branch: e.branch || null, role: e.role || null,
      session_id: sid, err_type: e.type, message: e.msg, detail: e.detail,
      url: e.url, device: navigator.userAgent.slice(0, 120),
      count: e.count, training: e.training,
      source: (window.__GMT_SOURCE || 'usage'),
    }));
    const body = JSON.stringify(rows);
    const endpoint = cfg.url + '/rest/v1/gmt_telemetry';

    if (useBeacon && navigator.sendBeacon) {
      try { navigator.sendBeacon(endpoint + '?apikey=' + cfg.key, new Blob([body], { type: 'application/json' })); } catch (_) {}
      return;
    }
    flushing = true;
    try {
      await (window.__gmtRealFetch || fetch)(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, Prefer: 'return=minimal' },
        body,
      });
    } catch (_) { queue = batch.concat(queue); }
    finally { flushing = false; }
  }
  setInterval(() => flush(), FLUSH_MS);
  window.addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });


  window.addEventListener('error', (e) => {
    if (e && e.message) {
      add('crit', 'JS', e.message, (e.filename ? redact(e.filename) + ':' + e.lineno : '') + (e.error && e.error.stack ? '\n' + String(e.error.stack).slice(0, 300) : ''));
    } else if (e && e.target && (e.target.src || e.target.href)) {
      var _u = String(e.target.src || e.target.href);
      var _n = _u.split('/').pop();



      var isProductImg = /supabase\.co\/storage|products-images|\/products\//.test(_u);
      var isHtmlAsImg  = /\.html(\?|$)/i.test(_u) && e.target.tagName === 'IMG';
      if (isProductImg) {
        NOISE.productImgs++;
        if (NOISE.productImgs === 1) {
          add('info', 'صور المنتجات', 'صور منتجات محذوفة من التخزين (تُجمَّع — ليست خطأ برمجياً)', 'ستُحدَّث العدّة تلقائياً');
        } else {
          var last = errors.find(function (x) { return x.type === 'صور المنتجات'; });
          if (last) last.msg = NOISE.productImgs + ' صورة منتج محذوفة من التخزين (ليست خطأ برمجياً — ارفعها أو أزل روابطها)';
        }
      } else if (isHtmlAsImg) {
        NOISE.htmlAsImg++;
        if (NOISE.htmlAsImg === 1) add('info', 'تنسيق', 'عنصر <img> يشير لصفحة HTML بدل صورة (تجميلي — لا يؤثر على العمل)', _n);
      } else if (e.target.tagName === 'IMG' || e.target.tagName === 'SCRIPT' || e.target.tagName === 'LINK') {


        var _tag = e.target.tagName;
        if (navigator.onLine !== false && /^https?:/i.test(_u)) {
          try {
            (window.__gmtRealFetch || fetch)(_u, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
              if (r && r.status >= 400) add('warn', 'مورد', 'فشل تحميل ' + _tag + ' (' + r.status + '): ' + _n, redact(_u));
            }).catch(function () {});
          } catch (_) {}
        }
      } else {
        add('warn', 'مورد', 'فشل تحميل ' + (e.target.tagName || '') + ': ' + _n, redact(_u));
      }
    }
  }, true);

  window.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    add('crit', 'Promise', (r && (r.message || r)) || 'رفض غير معالج', r && r.stack ? String(r.stack).slice(0, 300) : '');
  });

  const _cerr = console.error.bind(console);
  console.error = function () {

    try { if (Array.from(arguments).some((a) => /__probe__/.test(typeof a === 'string' ? a : (() => { try { return JSON.stringify(a); } catch (_) { return ''; } })()))) return _cerr.apply(console, arguments); } catch (_) {}
    try { add('warn', 'console', Array.from(arguments).map((a) => { try { return typeof a === 'string' ? a : JSON.stringify(a); } catch (_) { return String(a); } }).join(' ').slice(0, 300)); } catch (_) {}
    return _cerr.apply(console, arguments);
  };


  const REAL_FETCH = window.fetch.bind(window);
  window.__gmtRealFetch = REAL_FETCH;

  const net = { last: 0, stockOps: 0 };
  const recentWrites = new Map();
  const recentRows   = new Map();


  function explainDb(body) {
    try {
      const j = JSON.parse(body);
      if (j.code === 'PGRST204') {
        const col = (j.message.match(/'([^']+)' column/) || [])[1];
        return `عمود «${col || '؟'}» غير موجود بالقاعدة — الكود يخاطب عموداً لا وجود له. (خطأ مخطّط، لا خطأ إدخال.)`;
      }
      if (j.code === '42703') return 'دالة/عمود غير موجود بالقاعدة (42703) — تعريف خاطئ بالقاعدة.';
      if (j.code === '23505') return 'قيمة مكرّرة — السجل موجود مسبقاً.';
      if (j.code === '23503') return 'ارتباط مفقود — السجل المرتبط غير موجود.';
      return j.message || body;
    } catch (_) { return body; }
  }


  function rowKey(url) {
    try {
      const u = new URL(url, location.href);
      const table = (u.pathname.match(/\/rest\/v1\/([^/?]+)/) || [])[1];
      if (!table) return null;
      const idp = Array.from(u.searchParams.entries()).find(([k, v]) => /^(id|barcode|inv_number)$/.test(k) && /^eq\./.test(v));
      return idp ? table + '#' + idp[1] : null;
    } catch (_) { return null; }
  }





  const REQ_TIMEOUT = 20000;

  const isAsset = u => /\.(jpe?g|png|webp|gif|svg|mp3|mp4|webm|pdf)(\?|$)/i.test(u) || /\/storage\/v1\/object\//.test(u);

  let _lastHidden = 0;
  try { document.addEventListener('visibilitychange', () => { if (document.hidden) _lastHidden = Date.now(); }, true); document.addEventListener('freeze', () => { _lastHidden = Date.now(); }, true); } catch (_) {}
  const slept = t0 => Date.now() - t0 > 90000 || (_lastHidden >= t0 && Date.now() - t0 > REQ_TIMEOUT + 5000);
  function withTimeout(init, url) {
    if (init && init.signal) return { init, done: () => {} };
    let ctrl;
    try { ctrl = new AbortController(); } catch (_) { return { init, done: () => {} }; }
    const t = setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, url && isAsset(url) ? 60000 : REQ_TIMEOUT);
    return { init: Object.assign({}, init || {}, { signal: ctrl.signal }), done: () => clearTimeout(t) };
  }

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = ((init && init.method) || (typeof input !== 'string' && input && input.method) || 'GET').toUpperCase();
    const isWrite = method !== 'GET' && method !== 'HEAD';
    const isPur = isWrite && /\/rest\/v1\/import_log(\?|$)/.test(url);
    const started = Date.now();
    net.last = started;
    if (!/gmt_telemetry/.test(url)) sniff(url, init);

    if (isWrite && !/gmt_telemetry/.test(url)) {

      const sig = method + ' ' + url.replace(/([?&])updated_at=[^&]*/g, '$1') + ' ' + (init && typeof init.body === 'string' ? init.body : '').replace(/\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:?\d\d)?/g, '');
      const prev = recentWrites.get(sig);



      if (prev && started - prev < 2000 && !/"action":"(count|list)"|__probe__/.test(String((init && init.body) || '')) && !/\/rpc\/(\w+_(list|status|usage|info|health)|gmt_customer_coupons|gmt_track_order)(\?|$)|[?&]on_conflict=/.test(url)  ) add('warn', 'تكرار', 'نفس عملية الكتابة تكرّرت خلال ثانيتين — خطر ازدواج', method + ' ' + redact(url));
      recentWrites.set(sig, started);
      setTimeout(() => recentWrites.delete(sig), 4000);





      const rk = rowKey(url);
      if (rk) {
        const p = recentRows.get(rk), body = String((init && init.body) || '');
        if (p && started - p.t < 2000) {
          const keysOf = b => { try { const o = JSON.parse(b); const r = Array.isArray(o) ? o[0] : o; return r && typeof r === 'object' ? Object.keys(r) : null; } catch (_) { return null; } };
          const kA = keysOf(p.body), kB = keysOf(body), overlap = kA && kB ? kA.filter(k => kB.indexOf(k) > -1 && !/^(updated_at|modified_at|last_edit\w*)$/.test(k)) : null;
          const table = rk.split('#')[0], money = /^(products|inventory|stock_|branch_stock|invoices|invoice_items|gmt_cash|gmt_ledger|gmt_settlements|gmt_expenses|import_log)/.test(table);
          if (method !== 'PATCH' || p.method !== 'PATCH') add('crit', 'كتابة مزدوجة', `كُتب على نفس السجل (${rk}) مرتين خلال ثانيتين (${p.method} ثمّ ${method}) — هذا نمط المضاعفة: قد تُطبَّق الكمية أو المبلغ مرّتين.`, method + ' ' + redact(url));
          else if (overlap && !overlap.length) {   }
          else if (p.body === body) add('warn', 'تكرار كتابة', `نفس التعديل أُرسل مرّتين على (${rk}) — بلا أثر (قيمة مطلقة) لكنّه طلبٌ زائد.`, method + ' ' + redact(url));
          else if (money) add('crit', 'كتابة مزدوجة', `كُتب على نفس السجل (${rk}) مرتين خلال ثانيتين بقيمتين مختلفتين للحقل نفسه (${(overlap || []).slice(0, 4).join('، ') || '—'}) — قد يكون حساباً من قراءةٍ قديمة.`, method + ' ' + redact(url));
          else add('warn', 'تعديلان متتاليان', `تعديلان متتاليان على (${rk}) للحقل نفسه — الأخير هو المعتمد.`, method + ' ' + redact(url));
        }
        recentRows.set(rk, { t: started, body, method });
        setTimeout(() => { const q = recentRows.get(rk); if (q && q.t === started) recentRows.delete(rk); }, 4000);
      }




      if ((/(decrement|increment|deduct|add)_branch_stock/i.test(url) || (/\/products\b/i.test(url) && method !== 'GET')) && !/__probe__/.test(String((init && init.body) || ''))) net.stockOps++;
      if (/\/invoices\b/i.test(url) && method === 'POST') checkStockAfterSale();
    }

    const T = withTimeout(init, url);
    try {
      let res = await REAL_FETCH(input, T.init);


      for (let k = 0; k < 2 && method === 'GET' && res.status >= 500 && /\/rest\/v1\/(?!rpc\/)/.test(url); k++) {
        let b = ''; try { b = await res.clone().text(); } catch (_) {}
        if (b.indexOf('57014') < 0) break;
        await new Promise(r => setTimeout(r, 2000));
        res = await REAL_FETCH(input, T.init);
      }
      T.done();
      const took = Date.now() - started;
      if (took > 8000 && !slept(started)) add('warn', 'بطء', `الطلب استغرق ${(took / 1000).toFixed(1)} ثانية`, method + ' ' + redact(url));



      const _probe = /__probe__/.test(String((init && init.body) || ''));

      if (isPur && res.status >= 400 && res.status < 500) {
        let rb = '';
        try { rb = await res.clone().text(); } catch (_) {}
        if (/GMT_(REASON_REQUIRED|DUP_INV_NUMBER|DELETE_TRANSFERRED)/.test(rb)) { add('warn', 'قاعدة فواتير الشراء', explainDb(rb), method + ' ' + redact(url)); return res; }
      }


      if (res.status === 404 && init && init.gmtMaybeMissing) return res;
      if (!res.ok && res.status !== 406 && !_probe) {
        let body = '';
        try { body = (await res.clone().text()).slice(0, 300); } catch (_) {}

        const _aiBusy = res.status >= 500 && /\/functions\/v1\/gmt-(vision|brain|ai)/.test(url) && /busy|high demand|UNAVAILABLE|overloaded|مزدحمة/i.test(body);


        if (res.status === 401 && /\/functions\/v1\/gmt-admin/.test(url) && /"error"\s*:\s*"auth"/.test(body)) { add('warn', 'جلسة الإدارة انتهت', 'ادخل الإدارة من جديد (الجلسة ١٢ ساعة)', method + ' ' + redact(url)); return res; }
        add(_aiBusy ? 'warn' : 'crit', _aiBusy ? 'خدمة الذكاء مزدحمة' : 'HTTP ' + res.status, _aiBusy ? 'خدمة الذكاء الخارجيّة مزدحمة مؤقّتاً — تُعاد المحاولة بعد دقيقة' : explainDb(body), method + ' ' + redact(url) + '\n' + body);
        return res;
      }
      if (isWrite && res.status === 200) {
        try {
          const txt = await res.clone().text();


          const _cond = (url.split('?')[1] || '').split('&').some(kv => { const k = kv.split('=')[0]; return k && !/^(id|select|order|limit|offset|on_conflict|columns)$/.test(k) && /=(is|eq|neq|gt|gte|lt|lte|in|like|ilike|cs|not)\./.test(kv); });

          const _rpc = /\/rest\/v1\/rpc\//.test(url);
          if (txt && txt.trim() === '[]' && !_cond && !_rpc) add('crit', 'كتابة بلا أثر', `${method} نجح لكنه لم يُعدّل أي صف — العملية لم تحدث فعلياً!`, redact(url));
        } catch (_) {}
      }
      return res;
    } catch (err) {
      T.done();
      const aborted = err && (err.name === 'AbortError' || /abort/i.test(err.message || ''));


      const _bg = /sw\.js\?vc=/.test(url) || (/\/functions\/v1\/notify-inbox/.test(url) && /"action":"(count|list)"/.test(String((init && init.body) || '')));
      if (_bg || navigator.onLine === false) throw err;


      const _why = aborted ? `انقطع الطلب بعد ${(isAsset(url) ? 60000 : REQ_TIMEOUT) / 1000} ثانية (مهلة) — السيرفر لم يردّ. الصفحة لم تتجمّد.` : ((err && err.message) || 'فشل الاتصال');




      const _readRpc = /\/rest\/v1\/rpc\/(?:gmt_welcome_info|gmt_pin_mine|gmt_usage|gmt_tracking_health|gmt_track_order|gmt_server_now|gmt_stock_balance|gmt_stock_moves_list|gmt_stock_pending_transfers|gmt_customer_coupons|gmt_notify_stats|gmt_cc_deliveries_status|gmt_cc_links_status|gmt_warranty_signature)(?:\?|$)/.test(url);
      if (!isWrite || _readRpc) {
        if (window.__gmtLeaving || document.hidden) throw err;
        const B = window.__gmtNetBurst || (window.__gmtNetBurst = { list: [], t: 0 });
        B.list.push(method + ' ' + redact(url));
        if (!B.t) B.t = setTimeout(() => { const L = B.list.splice(0); B.t = 0; if (window.__gmtLeaving) return;
          if (L.length === 1) add('warn', 'شبكة', L[0], _why);
          else add('warn', 'شبكة', 'تعذّر ' + L.length + ' طلب قراءة دفعة وحدة (ضعف أو انقطاع إنترنت)', _why + ' · ' + L.slice(0, 3).join(' · ')); }, 4000);
        throw err;
      }


      if (aborted && slept(started)) add('warn', 'شبكة', method + ' ' + redact(url), 'الجوال وقّف الصفحة بالخلفية والطلب ما خلص — تأكّد إنّ آخر عملية انحفظت.');
      else add('crit', 'شبكة', method + ' ' + redact(url), _why);
      throw err;
    }
  };

  function checkStockAfterSale() {
    const before = net.stockOps;
    setTimeout(() => {
      if (navigator.onLine === false) return;
      if (net.stockOps === before) add('crit', 'مخزون', 'حُفظت فاتورة بيع ولم يُرصد أي خصم من المخزون خلال 5 ثوانٍ!', 'راجع الفاتورة الأخيرة يدوياً.');
    }, 5000);
  }


  let domDirty = false;
  let __gmtAway = 0;
  try { const _wo = window.open; window.open = function () { __gmtAway++; return _wo.apply(window, arguments); }; if (_wo && _wo.__gmtWrapped) window.open.__gmtWrapped = true; } catch (_) {}

  const __gmtSys = (o, k) => { try { const f = o && o[k]; if (typeof f !== 'function') return; const w = function () { __gmtAway++; window.__gmtSysUi = (window.__gmtSysUi || 0) + 1; return f.apply(this === undefined ? o : this, arguments); }; o[k] = w; if (o[k] !== w) Object.defineProperty(o, k, { value: w, configurable: true, writable: true }); } catch (_) {} };
  __gmtSys(navigator, 'share'); __gmtSys(navigator.credentials, 'get'); __gmtSys(navigator.credentials, 'create');
  document.addEventListener('visibilitychange', () => { if (document.hidden) __gmtAway++; });


  let __gmtScrolls = 0;
  try { document.addEventListener('scroll', () => { __gmtScrolls++; }, { capture: true, passive: true }); } catch (_) {}
  window.addEventListener('beforeunload', () => { __gmtAway++; window.__gmtLeaving = true; setTimeout(() => { if (!document.hidden) window.__gmtLeaving = false; }, 3000); });
  window.addEventListener('pagehide', () => { window.__gmtLeaving = true; });
  window.addEventListener('pageshow', () => { window.__gmtLeaving = false; });
  try { new MutationObserver(() => { domDirty = true; }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true }); } catch (_) {}

  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest && e.target.closest('button, [onclick], .btn, a[role="button"]');
    if (!el || el.disabled) return;
    const label = (el.textContent || el.title || el.id || 'زر').trim().slice(0, 40);



    if (/🐞|🔍|🎓|🎯|📋|🔄|🖨|تقرير|إغلاق|نسخ|مسح|تحديث|إعادة|طباعة|طباعه|A4|حرارية|التالي|تخطّ|رجوع|السابق|تنزيل|تحميل|⬇|download|CSV|Excel|HTML|PDF/i.test(label)) return;

    const _a = e.target.closest('a[href]');
    if (_a && (_a.target === '_blank' || /^(https?:|tel:|mailto:|whatsapp:|sms:)/i.test(_a.getAttribute('href') || ''))) return;


    if (_a && !/^(#|javascript:)/i.test(_a.getAttribute('href') || '#')) return;
    if (el.hasAttribute('data-snd') || el.hasAttribute('data-snd-fx') || el.hasAttribute('data-snd-all')) return;

    if (/(^|[\s-])(active|selected|on)([\s-]|$)|active-tab|tab-active/.test(String(el.className || '')) || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true') return;
    const before = net.last, hid0 = __gmtAway, sc0 = __gmtScrolls;
    domDirty = false;
    setTimeout(() => {
      if (net.last === before && !domDirty && __gmtAway === hid0 && __gmtScrolls === sc0) {
        add('warn', 'زر بلا أثر', `ضغطت «${label}» ولم يحدث شيء (لا طلب شبكة ولا تغيّر بالواجهة)`, 'قد يكون الزر معطّلاً أو دالته مفقودة.');
      }
    }, 2000);
  }, true);


  let hiddenSince = false;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hiddenSince = true; });




  const _lt = [];
  let _ltOn = false;
  try {
    if (window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).indexOf('longtask') >= 0) {
      new PerformanceObserver(list => {
        list.getEntries().forEach(e => { _lt.push({ s: e.startTime, d: e.duration, o: e.name === 'self' }); });
        if (_lt.length > 200) _lt.splice(0, _lt.length - 200);
      }).observe({ type: 'longtask', buffered: true });
      _ltOn = true;
    }
  } catch (_) {}

  const _laf = [];
  try {
    if (window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).indexOf('long-animation-frame') >= 0) {
      new PerformanceObserver(list => {
        list.getEntries().forEach(e => { if (e.duration < 500) return;
          const k = (e.scripts || []).slice().sort((a, b) => b.duration - a.duration)[0];
          _laf.push({ s: e.startTime, d: e.duration, w: k ? String(k.sourceURL || '').split('/').pop().split('?')[0] + (k.sourceFunctionName ? ' · ' + k.sourceFunctionName : '') + ' ' + Math.round(k.duration) + 'م.ث' : '' }); });
        if (_laf.length > 40) _laf.splice(0, _laf.length - 40);
      }).observe({ type: 'long-animation-frame', buffered: true });
    }
  } catch (_) {}
  function freezeWho(from, to) { let b = null; for (const x of _laf) if (x.w && x.s < to && x.s + x.d > from && (!b || x.d > b.d)) b = x; return b ? ' · السبب: ' + b.w : ''; }

  function freezeOwn(from, to) { return _lt.some(x => x.o && x.d > 500 && x.s < to && x.s + x.d > from); }
  window.__gmtFreezeWho = freezeWho;
  const _hb = []; if (!_ltOn) setInterval(() => { _hb.push(performance.now()); if (_hb.length > 160) _hb.shift(); }, 500);

  function freezeBusy(from, to) {
    if (!_ltOn) {
      if (_hb.length < 2 || _hb[0] > from) return null;
      let w = 0; for (let i = 1; i <= _hb.length; i++) { const e = i < _hb.length ? _hb[i] : performance.now(), g = Math.min(to, e) - Math.max(from, _hb[i - 1]); if (g > 1500) w += g; }
      return w;
    }
    let busy = 0;
    for (const x of _lt) { const a = Math.max(from, x.s), b = Math.min(to, x.s + x.d); if (b > a) busy += b - a; }
    return busy;
  }
  window.__gmtFreezeCheck = (from, to) => { const b = freezeBusy(from, to); return b == null ? true : b >= (to - from) * 0.5; };
  window.__gmtLongTasks = _lt;
  (function heartbeat() {
    let last = performance.now();
    function tick(t) {
      const gap = t - last;



      if (gap > 3000 && gap < 60000 && document.visibilityState === 'visible' && !hiddenSince) {
        const from = last;



        const endAt = Math.round(performance.timeOrigin + t);
        setTimeout(() => {
          if (!window.__gmtFreezeCheck(from, t)) return;
          try {
            const k = 'gmt_freeze_last', p = JSON.parse(localStorage.getItem(k) || 'null');
            if (p && Math.abs(p.at - endAt) < 4000 && Math.abs(p.gap - gap) < 1500) return;
            localStorage.setItem(k, JSON.stringify({ at: endAt, gap: Math.round(gap) }));
          } catch (_) {}
          const b = freezeBusy(from, t);
          add('warn', 'تجميد', `تجمّدت الواجهة ${(gap / 1000).toFixed(1)} ثانية`, b == null ? 'عملية ثقيلة أو حلقة لا تنتهي.' : `عملية ثقيلة في هذه الصفحة (${(b / 1000).toFixed(1)}ث من مهامّ طويلة)${freezeWho(from, t)}.`);
        }, freezeOwn(from, t) ? 250 : 1500);
      }
      hiddenSince = false;
      last = t;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();


  function check(name, ok, details) {
    if (ok) return true;
    add('crit', 'حساب', 'فحص فشل: ' + name, details || '');
    return false;
  }
  const invariants = {
    invoiceTotal(total, items) {
      const sum = (items || []).reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
      return check('إجمالي الفاتورة = مجموع البنود', Math.abs(sum - Number(total)) < 0.02, `الإجمالي: ${total} · مجموع البنود: ${sum.toFixed(2)}`);
    },
    stockNonNegative(name, qty) { return check('المخزون لا يكون سالباً', Number(qty) >= 0, `${name}: ${qty}`); },
    notBelowCost(price, cost, who) {
      return check('لا بيع تحت سعر التكلفة', Number(price) >= Number(cost), `السعر ${price} · التكلفة ${cost} · المستخدم ${who || '؟'}`);
    },
    commission(comm, price, wholesale) {
      const expect = (Number(price) - Number(wholesale)) / 2;
      return check('العمولة = نصف (البيع − الجملة)', Math.abs(expect - Number(comm)) < 0.02, `المتوقع ${expect.toFixed(2)} · المسجَّل ${comm}`);
    },
  };


  let btn = null, panel = null;

  function customerView() {
    try {
      const f = decodeURIComponent((location.pathname.split('/').pop() || '').toLowerCase());
      if (/^(track_order|store|search|site)\.html$/.test(f)) return true;
      if (/^guarantee\.html$/.test(f) && new URLSearchParams(location.search).get('w')) return true;
    } catch (_) {}
    return false;
  }
  window.GMT_isCustomerView = customerView;




  const NO_FAB = true;
  function paint() {
    if (NO_FAB) { if (btn) { btn.remove(); btn = null; } return; }
    if (silent) { if (btn) btn.style.display = 'none'; return; }
    if (!document.body) { document.addEventListener('DOMContentLoaded', paint, { once: true }); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'gmt-bug-btn';
      btn.setAttribute('aria-label', 'تقرير الأخطاء');
      btn.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:2147483000;width:52px;height:52px;border-radius:50%;color:#fff;border:2px solid rgba(255,255,255,.2);font-size:22px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-family:Cairo,Arial,sans-serif;';
      btn.onclick = openPanel;
      document.body.appendChild(btn);
    }
    const crit = errors.filter((e) => e.sev === 'crit').length;
    btn.style.background = crit ? '#D5001C' : '#b45309';
    btn.innerHTML = '🐞<span style="position:absolute;top:-4px;left:-4px;background:#111;color:#fff;font-size:10px;font-weight:900;border-radius:99px;padding:2px 6px;">' + errors.length + '</span>';
    btn.style.display = errors.length ? 'flex' : 'none';
  }

  function buildReport() {
    const crit = errors.filter((e) => e.sev === 'crit');
    const head = [
      '═══ تقرير الحارس — GMT 🐞 v3 ═══',
      'الصفحة: ' + (ident.page || document.title),
      'المستخدم: ' + (ident.user || '—') + ' · الفرع: ' + (ident.branch || '—') + ' · الدور: ' + (ident.role || '—'),
      'الجلسة: ' + sid,
      'الرابط: ' + redact(location.href),
      'الوقت: ' + new Date().toLocaleString('ar-SY') + ' (بعد ' + Math.round((Date.now() - t0) / 1000) + 'ث من الفتح)',
      'الجهاز: ' + navigator.userAgent.slice(0, 110),
      'وضع تدريبي: ' + (training() ? 'نعم' : 'لا'),
      `الإجمالي: ${errors.length} (حرج: ${crit.length})`,
      '──────────────────────',
    ];
    const body = errors.map((e, i) =>
      `#${i + 1} [${e.t}] ${SEV_AR[e.sev]} — ${e.type}${e.count > 1 ? ` (تكرّر ${e.count}×)` : ''}\n${e.msg}${e.detail ? '\n↳ ' + e.detail : ''}`
    ).join('\n─────\n');
    return head.join('\n') + '\n' + body;
  }

  function openPanel() {
    if (customerView()) return;
    if (panel) panel.remove();
    panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Cairo,Arial,sans-serif;direction:rtl;';
    const crit = errors.filter((e) => e.sev === 'crit').length;
    panel.innerHTML =
      '<div style="background:#161a22;color:#e7e9ee;border:1px solid #2a3040;border-radius:16px;max-width:600px;width:100%;max-height:86vh;display:flex;flex-direction:column;padding:16px;">' +
      `<div style="font-weight:900;font-size:15px;margin-bottom:3px;">🐞 الحارس — ${errors.length} ملاحظة${crit ? ` (<span style="color:#f87171;">${crit} حرجة</span>)` : ''}</div>` +
      '<div style="font-size:11px;color:#9aa3b2;font-weight:700;margin-bottom:9px;line-height:1.7;">محفوظ على الجهاز ومُرسَل للوحة الأدمن. يراقب: البرمجة · الشبكة · <b>الصامت</b> (زر بلا أثر · كتابة مزدوجة · كتابة بلا نتيجة · مخزون لم يُخصم · تجميد · عمود مفقود).</div>' +
      '<textarea readonly id="gmt-bug-ta" style="flex:1;min-height:250px;background:#0e1117;color:#cdd3de;border:1px solid #2a3040;border-radius:10px;padding:10px;font-size:11px;line-height:1.7;direction:ltr;text-align:left;white-space:pre;"></textarea>' +
      '<div style="display:flex;gap:8px;margin-top:10px;">' +
      '<button id="gmt-bug-copy" style="flex:1;background:#D5001C;color:#fff;border:none;border-radius:10px;padding:11px;font-weight:900;font-family:inherit;cursor:pointer;">📋 نسخ التقرير</button>' +
      '<button id="gmt-bug-clear" style="background:#232936;color:#c6ccd8;border:none;border-radius:10px;padding:11px 14px;font-weight:800;font-family:inherit;cursor:pointer;">مسح</button>' +
      '<button id="gmt-bug-close" style="background:#232936;color:#c6ccd8;border:none;border-radius:10px;padding:11px 14px;font-weight:800;font-family:inherit;cursor:pointer;">إغلاق</button>' +
      '</div></div>';
    document.body.appendChild(panel);
    const ta = panel.querySelector('#gmt-bug-ta');
    ta.value = buildReport();
    panel.querySelector('#gmt-bug-close').onclick = () => { panel.remove(); panel = null; };
    panel.querySelector('#gmt-bug-clear').onclick = () => { errors = []; persist(); paint(); panel.remove(); panel = null; };
    panel.querySelector('#gmt-bug-copy').onclick = async () => {
      try { await navigator.clipboard.writeText(ta.value); } catch (_) { ta.select(); try { document.execCommand('copy'); } catch (_) {} }
      panel.querySelector('#gmt-bug-copy').textContent = '✓ نُسخ — ألصقه بالرسالة';
    };
  }


  document.addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && (e.key === 'B' || e.key === 'b')) openPanel(); });

















  const PAGES = [
    [/admin_pos|أدمن_نقاط|04_/i,            { page: 'أدمن نقاط البيع', pageId: 'admin_pos', admin: true }],
    [/admin_store|أدمن_المتجر|09_/i,        { page: 'أدمن المتجر', pageId: 'admin_store', admin: true }],
    [/admin_site|أدمن_الموقع|15b/i,         { page: 'أدمن الموقع', pageId: 'admin_site', admin: true }],
    [/admin_sovereign|sovereign|السيادي|13_/i, { page: 'الأدمن السيادي', pageId: 'sovereign', admin: true }],
    [/guarantee_admin|أدمن_الكفالة|11_/i,   { page: 'أدمن الكفالة', pageId: 'warranty_admin', admin: true }],
    [/guarantee|إنشاء_الكفالة|10_/i,        { page: 'إنشاء الكفالة', pageId: 'warranty_new', admin: true }],
    [/(^|\/)search\.html|بحث_الكفالة|12_/i, { page: 'بحث الكفالة', pageId: 'warranty_find', admin: false }],
    [/02_|pos|نقطة/i,                       { page: 'نقطة البيع', pageId: 'pos', admin: false }],
    [/03_|inventory|الجرد/i,                { page: 'الجرد', pageId: 'inventory', admin: true }],
    [/05_|orders|الأوردرات/i,               { page: 'الأوردرات', pageId: 'orders', admin: false }],
    [/06_|purchase|المشتريات/i,             { page: 'المشتريات', pageId: 'purchases', admin: true }],
    [/07_|bridge|الجسر/i,                   { page: 'الجسر', pageId: 'bridge', admin: true }],
    [/08_|store|المتجر\.|المتجر(?![\w؀-ۿ])/i,        { page: 'المتجر', pageId: 'store', admin: false }],
    [/deal|contract|العقود|14_/i,           { page: 'العقود', pageId: 'contracts', admin: true }],
    [/15_|site|الموقع_الرئيسي/i,            { page: 'الموقع', pageId: 'site', admin: false }],
    [/track_order|16_|tracking|التتبع|الشحنة/i, { page: 'تتبع الشحنة', pageId: 'tracking', admin: false }],
    [/17_|backup|النسخ/i,                   { page: 'النسخ الاحتياطي', pageId: 'backup', admin: true }],
    [/مركز_القيادة/i,                       { page: 'مركز قيادة المشروع', pageId: 'command_center', admin: true }],
    [/labels|الملصقات/i,                    { page: 'الملصقات', pageId: 'labels', admin: true }],
    [/passwords|الأمان_والمستخدمون/i,       { page: 'الأمان والمستخدمون', pageId: 'security', admin: true }],
    [/(^|\/)home\.html|(^|\/)index\.html|(^|\/)$/i, { page: 'الرئيسية', pageId: 'home', admin: false }],
  ];
  function autoIdentify() {
    const path = decodeURIComponent(location.pathname + location.search);
    const hit = (PAGES.find(([re]) => re.test(path)) || [])[1];
    const sov = (function () { try { return sessionStorage.getItem('gmt_sov_ok') === '1' || sessionStorage.getItem('gmt_admin_mode') === '1'; } catch (_) { return false; } })();
    const u = window.currentUser || null;
    const b = window.branch || null;
    const o = {
      page: (hit && hit.page) || document.title || '',
      pageId: (hit && hit.pageId) || '',
      user: (u && (u.display_name || u.username || u.name)) || ident.user || '',
      branch: (b && (b.name || b.key || b.branch_key)) || (u && u.branch_key) || ident.branch || '',
      role: sov ? 'sovereign' : (hit && hit.admin ? 'admin' : 'cashier'),
    };
    if (o.page !== ident.page || o.user !== ident.user || o.role !== ident.role || o.branch !== ident.branch) {
      window.GMTBug.identify(o);
    }
  }
























  window.gmtSwallow = function (where, e, crit) {
    try { add(crit ? 'crit' : 'warn', crit ? 'تراجع تعذّر' : 'فشل صامت', String(where || '') + ' — ' + String((e && e.message) || e || '').slice(0, 200), (e && e.stack) ? String(e.stack).slice(0, 300) : ''); } catch (_) {}
  };

  window.GMTBug = {
    version: 3.2,
    customerView: customerView,
    role: () => ident.role,
    who: () => ident.user || '',
    branch: () => ident.branch || '',
    pageId: () => ident.pageId || '',

    log(kind, msg, extra) {
      var x = extra || {};
      var sev = (kind === 'crit' || kind === 'silent') ? 'crit'
              : (kind === 'warn' ? 'warn' : (kind === 'info' ? 'info' : 'warn'));
      var type = x.type || kind || 'log';
      var detail = '';
      try { detail = JSON.stringify(x); } catch (_) { detail = String(x); }
      add(sev, type, msg, detail, x.url || '');
    },
    config: sb,
    list: () => errors.slice(),
    report: buildReport,
    add, check, invariants,
    open: openPanel,
    flush,
    session: sid,
    identify(o) {
      ident = Object.assign(ident, o || {});

      silent = !/admin|sovereign|owner/i.test(ident.role || '');
      if (o && typeof o.silent === 'boolean') silent = o.silent;
      paint();
    },
    setSilent(v) { silent = !!v; paint(); },
    clear() { errors = []; persist(); paint(); },
  };

  autoIdentify();
  setInterval(autoIdentify, 2000);
  paint();
})();



;





(function () {
  'use strict';
  if (window.GMTMaster) return;

  var LS = 'gmt_master_report_v1';
  var S = { runs: [], lastRun: null, version: '1.0' };
  try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o) S = o; } catch (e) {}
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  var page = document.title || location.pathname.split('/').pop();


  function mkRun() {
    return {
      at: Date.now(), page: page, url: location.href,
      checks: [],
      notChecked: [],
      collected: {}
    };
  }

  function add(run, area, how, status, detail, depth) {
    run.checks.push({ area: area, how: how, status: status, detail: detail, depth: depth || 'سطحي' });
  }
  function skip(run, area, why, needs) {
    run.notChecked.push({ area: area, why: why, needs: needs });
  }


  function runCheck() {
    var run = mkRun();


    var bots = [
      ['gmt-core.js', 'GMTBug', 'الحارس — يلتقط الأخطاء لحظة وقوعها'],
      ['gmt-staff.js', 'GMTInspect', 'المفتّش — الأخطاء الصامتة'],
      ['gmt-staff.js', 'GMTWarden', 'المراقب السيادي'],
      ['gmt-staff.js', 'GMTSelfTest', 'الفاحص الذاتي'],
      ['gmt-staff.js', 'GMTGuide', 'الدليل التعليمي'],
      ['gmt-staff.js', 'GMTSandbox', 'الوضع التدريبي'],
      ['gmt-core.js', 'GMTBrand', 'الهوية'],
      ['gmt-staff.js', 'GMTMoneyGuard', 'الحارس المالي'],
      ['gmt-staff.js', 'GMTCodeSentinel', 'حارس الكود']
    ];
    var loaded = 0, missing = [];
    bots.forEach(function (b) {
      if (window[b[1]]) { loaded++; }
      else missing.push(b[1] + ' (' + b[0] + ')');
    });
    add(run, 'البوتات', 'فحص وجود كائن كل بوت بـwindow',
      missing.length ? 'warn' : 'ok',
      loaded + '/' + bots.length + ' محمّل' + (missing.length ? ' · ناقص: ' + missing.join('، ') : ''),
      'كامل');


    var btns = document.querySelectorAll('[onclick]');
    var dead = [];
    btns.forEach(function (el) {
      var expr = el.getAttribute('onclick') || '';
      var m = expr.trim().match(/^([\w$]+)\s*\(/);
      if (m && m[1].indexOf('.') < 0 && typeof window[m[1]] !== 'function') {
        if (!/^(if|for|while|return|this|event)$/.test(m[1])) dead.push(m[1]);
      }
    });
    add(run, 'الأزرار', 'قراءة كل onclick والتأكد أن دالته معرّفة بـwindow',
      dead.length ? 'fail' : 'ok',
      btns.length + ' زر' + (dead.length ? ' · 🔴 دوال مفقودة: ' + dead.slice(0, 5).join('، ') : ' · كل الدوال معرّفة'),
      'كامل');


    var imgs = document.querySelectorAll('img'), broken = [];
    imgs.forEach(function (im) {
      if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) {
        broken.push((im.getAttribute('src') || '').split('/').pop());
      }
    });
    add(run, 'الصور', 'فحص naturalWidth لكل صورة بعد اكتمال التحميل',
      broken.length ? 'warn' : 'ok',
      imgs.length + ' صورة' + (broken.length ? ' · مكسورة: ' + broken.slice(0, 4).join('، ') : ' · كلها تُحمّل'),
      'كامل');


    var hasCfg = !!(window.SUPABASE_URL || window.GMT_CONFIG || window.URL_SB ||
                    (window.GMTConfig && GMTConfig.url));
    add(run, 'الإعداد', 'البحث عن مفاتيح Supabase بالنطاق العام',
      hasCfg ? 'ok' : 'fail',
      hasCfg ? 'المفاتيح موجودة' : '🔴 مفاتيح القاعدة غير موجودة — تأكّد من رفع gmt-config.js قبل باقي السكربتات',
      'سطحي');


    var vw = document.documentElement.clientWidth, overflow = 0, offscreen = 0;


    var _NOT = ':not(#prodsGrid *):not(#cards-grid *):not(#table-body *):not([data-skip-fit] *)';
    var _t0 = performance.now();
    [].some.call(document.querySelectorAll(['div', 'section', 'table', 'form'].map(function (t) { return t + _NOT; }).join(',')), function (el) {
      if (performance.now() - _t0 > 60) return true;
      var r = el.getBoundingClientRect();
      if (r.width > vw + 60) overflow++;
      if (r.left < -120 || r.right > vw + 160) offscreen++;
    });
    add(run, 'التنسيق', 'قياس getBoundingClientRect لكل كتلة ومقارنتها بعرض الشاشة',
      (overflow > 3 || offscreen > 5) ? 'warn' : 'ok',
      overflow ? (overflow + ' عنصر أوسع من الشاشة') : 'لا طفح أفقي',
      'متوسط');


    try { if (window.GMTBug && GMTBug.report) run.collected.bugcatcher = String(GMTBug.report()).slice(0, 4000); } catch (e) {}
    try { if (window.GMTInspect && GMTInspect.report) run.collected.inspector = String(GMTInspect.report()).slice(0, 4000); } catch (e) {}
    try { if (window.GMTWarden && GMTWarden.report) run.collected.warden = String(GMTWarden.report()).slice(0, 4000); } catch (e) {}
    try { if (window.GMTCodeSentinel && GMTCodeSentinel.findings) {
      var f = GMTCodeSentinel.findings();
      run.collected.sentinel = f.length ? f.map(function (x) { return x.kind + ': ' + x.detail; }).join('\n') : 'لا اكتشافات';
    } } catch (e) {}
    try { if (window.GMTMoneyGuard && GMTMoneyGuard.incidents) {
      var mi = GMTMoneyGuard.incidents();
      run.collected.money = mi.length ? mi.map(function (x) { return x.title + ': ' + x.detail; }).join('\n') : 'لا تباينات مالية';
    } } catch (e) {}


    skip(run, 'قاعدة البيانات (الجداول/الأعمدة)',
      'يحتاج اتصالاً حياً بالقاعدة واستعلامات فعلية',
      'اضغط 🧪 الفاحص الذاتي — هو يفحصها فعلياً');
    skip(run, 'صحة الأرقام المالية (عمولة/ربح)',
      'تُفحص فقط عند حفظ فاتورة حقيقية',
      'الحارس المالي 🧮 يفحصها تلقائياً عند كل بيع');
    skip(run, 'الطباعة والفوترة الفعلية',
      'تحتاج ضغطاً بشرياً على طباعة مع طابعة متصلة',
      'جرّبها يدوياً مرة بعد النشر');
    skip(run, 'صفحات النظام الأخرى',
      'كل صفحة تفحص نفسها فقط (عزل المتصفح)',
      'افتح 🔬 الفاحص المركزي (21_INSPECTOR) — يفحص كل الصفحات');
    skip(run, 'التزامن (بيعان في نفس اللحظة)',
      'يحتاج جهازين يبيعان معاً',
      'يُغطّى بـPOS-ATOMIC بعد تشغيل _SQL/🔟_دوال_المخزون_الموحّدة.sql');

    run.summary = {
      ok: run.checks.filter(function (c) { return c.status === 'ok'; }).length,
      warn: run.checks.filter(function (c) { return c.status === 'warn'; }).length,
      fail: run.checks.filter(function (c) { return c.status === 'fail'; }).length,
      skipped: run.notChecked.length
    };

    S.lastRun = run;
    S.runs.unshift({ at: run.at, page: run.page, summary: run.summary });
    if (S.runs.length > 50) S.runs.length = 50;
    save();
    return run;
  }


  function buildText(run) {
    run = run || S.lastRun; if (!run) return 'لم يُجرَ فحص بعد.';
    var L = [];
    L.push('╔══════════════════════════════════════════╗');
    L.push('║   🎯 التقرير الموحّد الشامل — GMT          ║');
    L.push('╚══════════════════════════════════════════╝');
    L.push('التاريخ: ' + new Date(run.at).toLocaleString('ar-SY'));
    L.push('الصفحة: ' + run.page);
    L.push('الرابط: ' + run.url);
    L.push('إصدار المصبّ: ' + S.version);
    L.push('');
    L.push('── الخلاصة ──');
    L.push('  ✅ نجح: ' + run.summary.ok + '  ⚠️ تنبيه: ' + run.summary.warn +
           '  🔴 فشل: ' + run.summary.fail + '  ⚪ لم يُفحص: ' + run.summary.skipped);
    L.push('');
    L.push('═══════ ① ما الذي فُحص وكيف ═══════');
    run.checks.forEach(function (c) {
      var ic = c.status === 'ok' ? '✅' : (c.status === 'warn' ? '⚠️' : '🔴');
      L.push('');
      L.push(ic + ' [' + c.area + ']  (عمق الفحص: ' + c.depth + ')');
      L.push('   كيف فُحص: ' + c.how);
      L.push('   النتيجة: ' + c.detail);
    });
    L.push('');
    L.push('═══════ ② ما لم يُفحص (ولماذا) ═══════');
    run.notChecked.forEach(function (n) {
      L.push('');
      L.push('⚪ ' + n.area);
      L.push('   السبب: ' + n.why);
      L.push('   كيف يُفحص: ' + n.needs);
    });
    L.push('');
    L.push('═══════ ③ تقارير البوتات (المصبّ الموحّد) ═══════');
    var names = { bugcatcher: '🐞 الحارس', inspector: '🔍 المفتّش', warden: '🛡️ المراقب',
                  sentinel: '🛰️ حارس الكود', money: '🧮 الحارس المالي' };
    var any = false;
    Object.keys(run.collected).forEach(function (k) {
      any = true;
      L.push('');
      L.push('───── ' + (names[k] || k) + ' ─────');
      L.push(run.collected[k] || '(فارغ)');
    });
    if (!any) L.push('  (لا بوتات أخرى محمّلة بهذه الصفحة)');
    L.push('');
    L.push('═══════ ④ سجل الفحوص السابقة ═══════');
    S.runs.slice(0, 10).forEach(function (r) {
      L.push('  ' + new Date(r.at).toLocaleString('ar-SY') + ' · ' + r.page +
             ' · ✅' + r.summary.ok + ' ⚠️' + r.summary.warn + ' 🔴' + r.summary.fail);
    });
    L.push('');
    L.push('═══════ ⑤ ملاحظة للمطوّر / كلود ═══════');
    L.push('هذا التقرير يوثّق: ماذا فُحص · كيف · النتيجة · وما لم يُفحص ولماذا.');
    L.push('العناصر تحت «لم يُفحص» ليست أخطاء — هي فحوص تحتاج أدوات أخرى (مذكورة).');
    L.push('عمق الفحص: «كامل» = فُحص كل عنصر · «متوسط» = عيّنة · «سطحي» = وجود فقط.');
    return L.join('\n');
  }


  function panel() {
    var run = S.lastRun || runCheck();
    var d = document.getElementById('gmt-master-panel');
    if (d) d.remove();
    d = document.createElement('div');
    d.id = 'gmt-master-panel';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147482000;background:rgba(15,18,25,.72);' +
      'display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
    var s = run.summary;
    var verdict = s.fail ? '🔴 ' + s.fail + ' مشكلة تحتاج إصلاحاً' :
                  (s.warn ? '⚠️ ' + s.warn + ' تنبيه' : '✅ لا مشاكل بهذه الصفحة');
    d.innerHTML =
      '<div style="background:#fff;border-radius:16px;max-width:720px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">' +
        '<div style="background:linear-gradient(135deg,#D5001C,#8E000D);color:#fff;padding:16px 20px;border-radius:16px 16px 0 0">' +
          '<div style="font-size:18px;font-weight:900">🎯 التقرير الموحّد الشامل</div>' +
          '<div style="font-size:12.5px;opacity:.9;margin-top:3px">' + verdict + ' · ' + run.page + '</div>' +
        '</div>' +
        '<div style="padding:16px 20px">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
            '<button id="gm-recheck" style="background:#D5001C;color:#fff;border:0;border-radius:10px;padding:10px 18px;font:inherit;font-weight:900;font-size:13px;cursor:pointer">🔄 إعادة الفحص</button>' +
            '<button id="gm-copy" style="background:#111827;color:#fff;border:0;border-radius:10px;padding:10px 18px;font:inherit;font-weight:900;font-size:13px;cursor:pointer">📋 نسخ التقرير الكامل</button>' +
            '<button id="gm-clear" style="background:#fff;color:#b91c1c;border:1px solid #fecaca;border-radius:10px;padding:10px 16px;font:inherit;font-weight:800;font-size:13px;cursor:pointer">🗑️ مسح السجل</button>' +
            '<button id="gm-close" style="background:#f3f4f6;color:#374151;border:0;border-radius:10px;padding:10px 16px;font:inherit;font-weight:800;font-size:13px;cursor:pointer">✕ إغلاق</button>' +
          '</div>' +
          '<pre id="gm-text" style="white-space:pre-wrap;font-size:11.5px;line-height:1.75;background:#f8f9fb;border:1px solid #e5e7eb;border-radius:10px;padding:12px;max-height:60vh;overflow:auto;color:#1f2937;margin:0">' +
            buildText(run).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }) +
          '</pre>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);

    d.querySelector('#gm-close').onclick = function () { d.remove(); };
    d.querySelector('#gm-recheck').onclick = function () {
      this.textContent = '⏳ يفحص…';
      var self = this;
      setTimeout(function () {
        var r = runCheck();
        d.querySelector('#gm-text').textContent = buildText(r);
        self.textContent = '🔄 إعادة الفحص';
        try { if (window.GMTUI && GMTUI.toast) GMTUI.toast('✅ اكتمل الفحص'); } catch (e) {}
      }, 120);
    };
    d.querySelector('#gm-copy').onclick = function () {
      var t = buildText(S.lastRun), self = this;
      function done() { self.textContent = '✅ نُسخ!'; setTimeout(function () { self.textContent = '📋 نسخ التقرير الكامل'; }, 1600); }
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done).catch(fallback);
      else fallback();
      function fallback() {
        var ta = document.createElement('textarea'); ta.value = t;
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        ta.remove(); done();
      }
    };
    d.querySelector('#gm-clear').onclick = async function () {
      if (!await (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('مسح كل سجلات الفحص المخزّنة؟')) return;
      S = { runs: [], lastRun: null, version: '1.0' }; save();

      try {
        var ks = []; for (var i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
        ks.forEach(function (k) {
          if (k && /gmt.*(inspect|bug|warden|autotest|selftest|report|journey|incident|silent)/i.test(k)
              && !/money|ledger|دفتر|config|user|token/i.test(k)) localStorage.removeItem(k);
        });
        sessionStorage.clear();
      } catch (e) {}
      alert('✅ مُسح السجل. سيبدأ فحص نظيف.');
      location.reload();
    };
  }


  function fab() {
    if (document.getElementById('gmt-master-fab') || !document.body) return;
    var b = document.createElement('button');
    b.id = 'gmt-master-fab';
    b.textContent = '🎯';
    b.title = 'التقرير الموحّد الشامل';
    b.style.cssText = 'position:fixed;left:14px;bottom:132px;z-index:2147481500;width:46px;height:46px;' +
      'border-radius:50%;border:0;background:#D5001C;color:#fff;font-size:20px;cursor:pointer;' +
      'box-shadow:0 8px 22px rgba(192,0,18,.35)';
    b.onclick = panel;
    document.body.appendChild(b);
  }


  function boot() {
    fab();


    if (window.GMT_PUBLIC === true || window.GMT_PUBLIC === 1) return;
    setTimeout(function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 1); })(function () {
      var r = runCheck();

      if (r.summary.fail > 0) {
        var b = document.getElementById('gmt-master-fab');
        if (b) { b.style.background = '#dc2626'; b.textContent = '🎯' ; b.title = r.summary.fail + ' مشكلة — اضغط للتقرير'; }
      }
    }, { timeout: 8000 }); }, 2600);
  }

  window.GMTMaster = {
    version: '1.0',
    check: runCheck,
    report: function () { return buildText(); },
    open: panel,
    last: function () { return S.lastRun; },
    history: function () { return S.runs.slice(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();



;








(function () {
  'use strict';
  if (window.GMTVisibility) return;


  var HIDE_IDS = [
    'gmt-master-fab',
    'gmt-inspect-fab',
    'gmt-warden-fab',
    'gmt-st-fab',
    'gmt-autotest-fab',
    'gmt-bug-fab', 'bug-btn', 'gmt-bug-btn'
  ];


  function isHomePage() {
    var loc=(window.location||{});var p = decodeURIComponent((loc.pathname || '')).toLowerCase();

    return /13_sovereign|سيادي|19_protection|بوتات_الحماية|بوتات الحماية/.test(p);
  }


  function isOwner() {
    if (/[?&]reports=1/.test((window.location||{}).search||'')) return true;
    try { if (window.GMTRole && GMTRole.isAdmin()) return true; } catch (e) {}
    try {
      var u = JSON.parse((localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user')) || '{}');
      return /admin|sovereign|owner/i.test(u.role || '');
    } catch (e) { return false; }
  }

  function hideBotButtons() {
    HIDE_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.setProperty('display', 'none', 'important');
    });

    document.querySelectorAll('button[id*="fab"],button[id*="-btn"]').forEach(function (b) {
      var id = (b.id || '').toLowerCase();
      var keep = /sandbox|train|تدريب|gmt-reports-gate|guide/.test(id);
      if (!keep && HIDE_IDS.indexOf(b.id) < 0 &&
          /bug|inspect|warden|autotest|selftest|master|money|sentinel|st-fab/.test(id)) {
        b.style.setProperty('display', 'none', 'important');
      }
    });
  }


  function reportsGate() {
    if (!isHomePage() || !isOwner()) return;
    if (document.getElementById('gmt-reports-gate') || !document.body) return;
    var b = document.createElement('button');
    b.id = 'gmt-reports-gate';
    b.textContent = '📊 تقارير النظام';
    b.title = 'تقارير البوتات — كل الأخطاء والاستعمال (للمالك)';
    b.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147481900;' +
      'background:linear-gradient(135deg,#D5001C,#8E000D);color:#fff;border:0;border-radius:12px;' +
      'padding:12px 18px;font-family:Cairo,system-ui,sans-serif;font-weight:900;font-size:14px;' +
      'cursor:pointer;box-shadow:0 6px 20px rgba(192,0,18,.35)';
    b.onclick = function () {

      if (window.GMTMaster && GMTMaster.open) return GMTMaster.open();

      if (window.GMTWarden && GMTWarden.panel) return GMTWarden.panel();
      alert('تقارير النظام غير محمّلة بهذه الصفحة.');
    };
    document.body.appendChild(b);
  }

  function apply() {
    hideBotButtons();
    reportsGate();
  }


  function boot() {
    apply();
    setTimeout(apply, 1000);
    setTimeout(apply, 3000);
    setTimeout(apply, 6000);

    try {
      var mo = new MutationObserver(function () { hideBotButtons(); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  window.GMTVisibility = {
    version: '1.0',
    hide: hideBotButtons,
    showReportsGate: reportsGate,
    isOwner: isOwner,

    showAll: function () {
      HIDE_IDS.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.style.removeProperty('display');
      });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();



;




(function () {
  'use strict';
  if (window.GMTCacheNotice) return;
  var VERSION = 'v20260724';
  var KEY = 'gmt_cache_notice_seen';

  function seen() { try { return localStorage.getItem(KEY) === VERSION; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(KEY, VERSION); } catch (e) {} }

  function show() {
















    if (true) { markSeen(); return; }
    if (seen() || !document.body) return;
    var bar = document.createElement('div');
    bar.id = 'gmt-cache-notice';
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147482500;' +
      'background:linear-gradient(135deg,#D5001C,#8E000D);color:#fff;padding:11px 16px;' +
      'font-family:Cairo,system-ui,sans-serif;font-size:13px;font-weight:700;' +
      'display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;' +
      'box-shadow:0 3px 12px rgba(0,0,0,.2);direction:rtl';
    bar.innerHTML =
      '<span>💡 نسخة محدّثة! للحصول على أفضل أداء، امسح بيانات المتصفح القديمة.</span>' +
      '<button id="gmt-cn-how" style="background:#fff;color:#D5001C;border:0;border-radius:8px;padding:6px 14px;font:inherit;font-weight:800;cursor:pointer">كيف؟</button>' +
      '<button id="gmt-cn-ok" style="background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:6px 14px;font:inherit;font-weight:800;cursor:pointer">فهمت ✓</button>';
    document.body.appendChild(bar);

    document.getElementById('gmt-cn-ok').onclick = function () { markSeen(); bar.remove(); };
    document.getElementById('gmt-cn-how').onclick = function () { showHow(); };
  }

  function showHow() {
    var m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;z-index:2147482600;background:rgba(15,18,25,.75);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:Cairo,system-ui,sans-serif';
    m.innerHTML =
      '<div style="background:#fff;border-radius:16px;max-width:520px;width:100%;max-height:85vh;overflow:auto;padding:22px">' +
        '<div style="font-size:18px;font-weight:900;color:#D5001C;margin-bottom:14px">💡 كيف تمسح البيانات القديمة</div>' +
        '<div style="font-size:13.5px;line-height:1.9;color:#374151">' +
          '<b>📱 على الهاتف (كروم):</b><br>' +
          '1. اضغط القفل 🔒 جنب الرابط.<br>' +
          '2. «معلومات الموقع» ← «مسح البيانات».<br>' +
          '3. أعد فتح الصفحة.<br><br>' +
          '<b>📱 لو مثبّت كتطبيق:</b><br>' +
          '1. اضغط مطوّلاً على أيقونة التطبيق.<br>' +
          '2. «معلومات التطبيق» ← «التخزين» ← «مسح التخزين».<br>' +
          '3. أو احذف التطبيق وأعد تثبيته.<br><br>' +
          '<b>💻 على الكمبيوتر:</b><br>' +
          'اضغط <b>Ctrl + Shift + R</b> (تحديث قوي).<br><br>' +
          '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px;color:#15803d;font-size:12.5px">' +
          '✅ ملاحظة: هذه النسخة تتحدّث تلقائياً غالباً. هذا التذكير احتياطي فقط.</div>' +
        '</div>' +
        '<button id="gmt-cn-close" style="margin-top:16px;background:#D5001C;color:#fff;border:0;border-radius:10px;padding:11px 22px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;width:100%">فهمت، شكراً</button>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById('gmt-cn-close').onclick = function () {
      markSeen(); m.remove();
      var bar = document.getElementById('gmt-cache-notice'); if (bar) bar.remove();
    };
  }

  window.GMTCacheNotice = { show: show, version: VERSION };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(show, 800); });
  else setTimeout(show, 800);
})();












(function () {
  'use strict';
  if (window.GMTCash) return;







  function invCash(i) {
    if (!i) return 0;
    var total = Number(i.total); if (isNaN(total)) total = 0;
    var paid = (i.paid_amount != null && i.paid_amount !== '') ? Number(i.paid_amount) : null;
    if (paid !== null && isNaN(paid)) paid = null;
    var rem = (i.remaining_amount != null && i.remaining_amount !== '') ? Number(i.remaining_amount) : null;
    if (rem !== null && isNaN(rem)) rem = null;
    if (total <= -0.004) {


      if (paid !== null && Math.abs(paid) > 0.004) return paid;

      var dm, noCash = 0, re = /(?:أُلغي من الدين|قسيمة شراء):\s*\$?\s*([0-9]+(?:\.[0-9]+)?)/g;
      while ((dm = re.exec(String(i.notes || '')))) noCash += Number(dm[1]);
      if (noCash) return Math.min(0, total + noCash);
      return total;
    }
    if (total <= 0.004) return paid !== null ? paid : total;
    if (paid !== null && Math.abs(paid) > 0.004) return paid;
    var credit = String(i.sale_type || '').indexOf('آجل') >= 0;
    if (credit) return paid !== null ? paid : (rem !== null ? total - rem : 0);
    if (rem !== null) return total - rem;
    var st = String(i.payment_status || '');
    if (paid !== null && !/^(paid|مدفوع)/i.test(st)) return paid;
    return total;
  }



  var TYPES = { remit: -1, drawing: -1, comm_box: -1, kasr: -1, emp_debt: -1, collection: 1, expense: 'signed', reversal: 'mirror' };
  function kindOf(t) {
    if (!t) return '';
    if (t.type === 'expense' && String(t.kind || '') === 'commission') return 'comm_box';
    return t.type || 'remit';
  }
  function txEffect(t, byId) {
    if (!t || t.status === 'cancelled') return 0;
    var k = kindOf(t), a = Number(t.amount) || 0, r = TYPES[k];
    if (t.type === 'expense') return a;
    if (r === 1) return Math.abs(a);
    if (r === 'mirror') {
      var oid = t.reversed_of || (/^reversal:(.+)$/.exec(String(t.kind || '')) || [])[1];
      var o = oid && byId && byId[oid];
      return o ? -txEffect(Object.assign({}, o, { status: o.status === 'cancelled' ? 'x' : o.status }), byId) : a;
    }
    return -a;
  }
  function expected(invoices, transfers) {
    invoices  = Array.isArray(invoices)  ? invoices  : [];
    transfers = Array.isArray(transfers) ? transfers : [];
    var real = invoices.filter(function (i) {
      return !String((i && i.customer_name) || '').startsWith('[تدريب]');
    });




    var cashReceived = real.reduce(function (s, i) {
      var v = invCash(i);
      var ext = Number(i && i.paid_external) || 0;
      if (ext > 0) v -= ext;
      return s + v;
    }, 0);
    var byId = {};
    transfers.forEach(function (t) { if (t && t.id != null) byId[t.id] = t; });
    var live = transfers.filter(function (t) { return t && t.status !== 'cancelled'; });
    var byType = {}, unknownTypes = [];
    var collected = 0, transferred = 0, cashExpenses = 0, reversals = 0, inTransit = 0;
    live.forEach(function (t) {
      var k = kindOf(t), e = txEffect(t, byId);
      if (!(k in TYPES) && unknownTypes.indexOf(k) < 0) unknownTypes.push(k);
      byType[k] = (byType[k] || 0) + e;
      if (k === 'collection') collected += e;
      else if (t.type === 'expense' && k === 'expense') cashExpenses -= e;
      else if (k === 'reversal') reversals += e;
      else transferred -= e;
      if (t.type === 'remit' && t.status === 'pending' && t.kind === 'pos_sent') inTransit += Math.abs(Number(t.amount) || 0);
    });
    var external = real.reduce(function (s, i) {
      return s + (Number(i && i.paid_external) || 0);
    }, 0);
    var balance = Math.round((cashReceived + collected - transferred - cashExpenses + reversals) * 100) / 100;
    return {
      cashReceived: cashReceived,
      external: external,
      collected: collected,
      transferred: transferred,
      cashExpenses: cashExpenses,
      reversals: reversals,
      commBox: -(byType.comm_box || 0),
      byType: byType,
      unknownTypes: unknownTypes,
      inTransit: inTransit,
      balance: balance,
      owedByAdmin: Math.max(0, -balance),
      expected: Math.max(0, balance)
    };
  }
  function _when(x) { return String((x && (x.transfer_date || x.created_at || x.date)) || ''); }

  function asOf(invoices, transfers, iso) {
    iso = String(iso || '');
    var f = function (x) { var w = _when(x); return !iso || (w && w < iso); };
    return expected((invoices || []).filter(f), (transfers || []).filter(f));
  }

  function log(invoices, transfers) {
    var byId = {};
    (transfers || []).forEach(function (t) { if (t && t.id != null) byId[t.id] = t; });
    var rows = [];
    (invoices || []).forEach(function (i) {
      if (!i || String(i.customer_name || '').startsWith('[تدريب]')) return;
      var v = invCash(i) - (Math.max(0, Number(i.paid_external) || 0));
      if (Math.abs(v) < 0.005) return;
      rows.push({ at: _when(i), kind: v < 0 ? 'refund' : 'sale', ref: i.inv_number || i.id, amount: v, src: i });
    });
    (transfers || []).forEach(function (t) {
      if (!t) return;
      rows.push({ at: _when(t), kind: kindOf(t), ref: t.transfer_number || t.id, status: t.status || '',
        amount: t.status === 'cancelled' ? 0 : txEffect(t, byId), cancelled: t.status === 'cancelled', src: t });
    });
    rows.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    var run = 0;
    rows.forEach(function (r) { run = Math.round((run + r.amount) * 100) / 100; r.balance = run; });
    return rows;
  }

  function outSum(transfers) { var r = expected([], transfers || []); return Math.round((r.transferred - r.reversals) * 100) / 100; }
  window.GMTCash = { expected: expected, invCash: invCash, asOf: asOf, log: log, TYPES: TYPES, kindOf: kindOf, effect: txEffect, outSum: outSum };
})();










(function () {
  'use strict';
  if (window.GMTCashTx) return;
  function uniq() { return 'CASH-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }
  function fill(row) {
    var r = Object.assign({}, row || {});
    var bk = r.branch_key || '';
    if (r.transfer_number == null) r.transfer_number = uniq();
    if (r.from_branch == null) r.from_branch = bk || 'central';
    if (r.from_branch_name == null) r.from_branch_name = r.branch_name || bk || 'الإدارة';
    if (r.to_branch == null) r.to_branch = 'central';
    if (r.to_branch_name == null) r.to_branch_name = 'الإدارة';
    return r;
  }


  function lockedMonth(row) {
    try {
      var L = window.__gmtCashLocks && row && window.__gmtCashLocks[row.branch_key];
      if (!L || !L.length) return null;
      var v = String(row.transfer_date || row.created_at || ''), t = /T\d/.test(v) ? new Date(v) : null;
      if (t && !isNaN(t)) v = new Date(t.getTime() + 10800000).toISOString();
      var m = v.slice(0, 7);
      return m && L.indexOf(m) >= 0 ? m : null;
    } catch (_) { return null; }
  }
  async function post(send, row, opts) {
    opts = opts || {};
    var lk = lockedMonth(row);
    if (lk) return { ok: false, locked: lk, text: '🔒 شهر ' + lk + ' مقفول — سجّل التصحيح بتاريخ الشهر الحالي' };
    var body = opts.raw ? Object.assign({}, row) : fill(row);
    var res, moved = {};
    for (var n = 0; n < 8; n++) {
      res = await send(body);
      if (res && res.ok) return Object.assign({ moved: moved }, res);
      var t = String((res && (res.text || res.error)) || '');
      var m = /Could not find the '([^']+)' column|column "?([a-z_]+)"? (?:of relation "[a-z_]+" )?does not exist/i.exec(t);
      var col = m && (m[1] || m[2]);
      if (col && col in body) {

        if (/^(order_id|order_serial|invoice_id)$/.test(col) && body[col] != null) {
          moved[col] = body[col];
          body.note = ((body.note || '') + ' · [' + col + '=' + body[col] + ']').replace(/^ · /, '');
        }
        delete body[col]; continue;
      }
      if (/22P02|invalid input syntax for type (bigint|uuid)/i.test(t) && body.invoice_id != null) {
        moved.invoice_id = body.invoice_id;
        body.note = ((body.note || '') + ' · [invoice_id=' + body.invoice_id + ']').replace(/^ · /, '');
        delete body.invoice_id; continue;
      }
      var nn = /null value in column "([a-z_]+)"/i.exec(t);
      if (nn && body[nn[1]] == null) { body[nn[1]] = nn[1] === 'transfer_number' ? uniq() : (nn[1].indexOf('name') >= 0 ? 'الإدارة' : 'central'); continue; }
      break;
    }
    return res;
  }
  window.GMTCashTx = { fill: fill, post: post, uniq: uniq, lockedMonth: lockedMonth };
})();






(function (G) {
  if (G.GMTBoxOps) return;
  function r2(x) { return Math.round((Number(x) || 0) * 100) / 100; }
  function plan(state, input) {
    state = state || {}; input = input || {};
    var c = state.comm || {};
    var warnings = [];
    var balance = r2(state.balance);
    var received = Number(input.received);
    if (!isFinite(received) || received < 0) return { ok: false, error: 'المبلغ الواصل لازم يكون رقم موجب أو صفر' };
    received = r2(received);
    var approved = r2(c.approved), pending = r2(c.pending), negative = r2(c.negative);

    var netComm = r2(approved + (input.approveAll ? pending : 0) + negative);
    var mode = input.commMode === 'box' ? 'box' : 'debt';
    if (mode === 'box' && netComm <= 0) { mode = 'debt'; warnings.push('صافي العمولات ' + netComm + '$ — ما في شي يندفع من الصندوق، بتضلّ الحسبة «دين»'); }
    var rows = [];
    var afterBal = balance;
    var owed = netComm;
    if (mode === 'box') {
      rows.push({ type: 'comm_box', amount: netComm, kind: 'commission' });
      afterBal = r2(afterBal - netComm); owed = 0;
    }
    var required = r2(Math.max(0, afterBal));
    var d = r2(received - required);
    var dest = input.dest === 'owner' ? 'drawing' : 'remit';
    var caseId;
    if (received > 0) rows.push({ type: dest, amount: received, kind: d > 0 ? 'advance' : 'withdraw' });
    afterBal = r2(afterBal - received);
    var debtToEmployee = 0;
    if (d > 0) {
      if (input.employeePocket) {
        caseId = 'advance_pocket';

        debtToEmployee = r2(Math.min(d, Math.max(0, -afterBal)));
        rows.push({ type: 'emp_debt', amount: -debtToEmployee, kind: 'pocket_advance' });
        afterBal = r2(afterBal + debtToEmployee);
      } else {
        caseId = 'advance';
        warnings.push('سحبت ' + d + '$ أكتر من الموجود — الصندوق بيصير بالسالب وبيتسكّر من مبيعه الجاي');
      }
    } else if (d < 0) {
      caseId = 'partial';
    } else {
      caseId = mode === 'box' ? 'net' : 'full';
    }
    if (received === 0 && mode === 'debt') caseId = 'none';
    return {
      ok: true, caseId: caseId, commMode: mode, required: required, diff: d, netComm: netComm,
      rows: rows, approvePending: !!input.approveAll && pending !== 0, stampComm: mode === 'box',
      debtToEmployee: debtToEmployee,
      after: { balance: afterBal, owed: owed }, warnings: warnings
    };
  }
  G.GMTBoxOps = { plan: plan, r2: r2 };
})(typeof window !== 'undefined' ? window : globalThis);











(function () {
  'use strict';
  if (window.GMTFetchAll) return;
  function strip(p) {
    return String(p).replace(/([?&])(limit|offset)=[^&]*/g, '$1').replace(/&{2,}/g, '&').replace(/\?&/, '?').replace(/[?&]$/, '');
  }
  function paged(p, lim, off) { return p + (p.indexOf('?') >= 0 ? '&' : '?') + 'limit=' + lim + '&offset=' + off; }
  function strictOrder(p) {
    var m = /([?&])order=([^&]+)/.exec(p);
    if (!m) return p + (p.indexOf('?') >= 0 ? '&' : '?') + 'order=id.asc';
    if (/(^|,)id(\.|$)/.test(m[2])) return p;
    var dir = /\.desc(\.|$)/.test(m[2].split(',').pop()) ? 'desc' : 'asc';
    return p.replace(m[0], m[1] + 'order=' + m[2] + ',id.' + dir);
  }

  function srv(e) { return !!e && (e.name === 'AbortError' || /HTTP 5\d\d|statement timeout|57014|Failed to fetch|Load failed|NetworkError/i.test(String(e.message || e))); }
  async function raw(get, p, page, max) {
    var out = [], off = 0, rows, t0, small = 0;
    while (off < max) {
      t0 = Date.now();
      try { rows = await get(paged(p, page, off)); } catch (e) {


        if (small || page < 500 || Date.now() - t0 < 2800 || !srv(e)) throw e;
        small = 1; page = Math.floor(page / 4); continue;
      }
      if (!Array.isArray(rows)) break;
      for (var i = 0; i < rows.length; i++) out.push(rows[i]);
      off += page;
      if (rows.length < page) break;
    }
    return out;
  }
  async function fetchAll(get, path, opts) {
    opts = opts || {};
    var page = opts.page || 1000, max = opts.max || 60000;
    var p = strip(path);
    var s = opts.noIdOrder ? p : strictOrder(p);
    if (s === p) return raw(get, p, page, max);
    try { return await raw(get, s, page, max); } catch (e) { if (srv(e)) throw e; return raw(get, p, page, max); }
  }
  fetchAll.srv = srv;
  fetchAll.rest = function (base, headers) {
    return async function (p) {
      var r = await fetch(base + p, { headers: headers });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    };
  };
  window.GMTFetchAll = fetchAll;
})();



(function () {
  try {
    if (typeof document === 'undefined' || window.GMTBack || document.querySelector('script[src*="gmt-back.js"]')) return;
    var s = document.createElement('script'); s.src = 'gmt-back.js?v=20261205a46';
    (document.head || document.documentElement).appendChild(s);

    if (!window.GMTListTools && !document.querySelector('script[src*="gmt-listtools.js"]')) { var s2 = document.createElement('script'); s2.src = 'gmt-listtools.js?v=20261127b47'; (document.head || document.documentElement).appendChild(s2); }
  } catch (_) {}
})();



(function () {
  try {
    if (typeof document === 'undefined') return;
    var load = function () {
      if (window.GMTModal || document.querySelector('script[src*="gmt-modal.js"]')) return;
      var m = document.createElement('script'); m.src = 'gmt-modal.js?v=20261217b212';
      (document.head || document.documentElement).appendChild(m);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
  } catch (_) {}
})();


(function () {
  try {
    if (typeof document === 'undefined' || /(^|\/)(store|quote|home|index|site|track_order|w)(\.html)?$/i.test(location.pathname)) return;
    if (window.GMTCustFile || document.querySelector('script[src*="gmt-custfile.js"]')) return;
    var m = document.createElement('script'); m.src = 'gmt-custfile.js?v=20261215b2229'; m.async = false;
    (document.head || document.documentElement).appendChild(m);
  } catch (_) {}
})();







(function () {
  if (window.GMTCamera) return;
  var live = [], state = 'idle';
  function set(st, why) {
    state = st;
    try { document.documentElement.setAttribute('data-gmt-cam', st); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('gmt-camera', { detail: { state: st, why: why || '' } })); } catch (_) {}
  }
  function supported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  function why(e) {
    var n = (e && e.name) || '';
    if (!window.isSecureContext && location.protocol !== 'http:') return 'insecure';
    if (/NotAllowed|Permission|Security/i.test(n)) return 'denied';
    if (/NotFound|Overconstrained|DevicesNotFound/i.test(n)) return 'nodevice';
    if (/NotReadable|TrackStart/i.test(n)) return 'busy';
    return 'error';
  }
  var MSG = { insecure: 'الكاميرا بتشتغل بس عبر https', denied: 'ما في إذن للكاميرا — اسمح فيها من إعدادات المتصفّح', nodevice: 'ما في كاميرا على هالجهاز', busy: 'الكاميرا مشغولة بتطبيق تاني', unsupported: 'هالمتصفّح ما بيدعم الكاميرا', error: 'تعذّر فتح الكاميرا' };

  function open(opts) {
    opts = opts || {};
    if (!supported()) { set('failed', 'unsupported'); var e0 = new Error(MSG.unsupported); e0.gmtWhy = 'unsupported'; return Promise.reject(e0); }
    var md = navigator.mediaDevices, v = {};
    if (opts.deviceId) v.deviceId = { exact: opts.deviceId }; else v.facingMode = { ideal: 'environment' };
    if (opts.hi) { v.width = { ideal: 1920 }; v.height = { ideal: 1080 }; }
    else if (opts.width) { v.width = { ideal: opts.width }; v.height = { ideal: opts.height || Math.round(opts.width * 0.75) }; }
    var basic = opts.deviceId ? { video: { deviceId: { exact: opts.deviceId } } } : { video: { facingMode: { ideal: 'environment' } } };
    set('opening', opts.owner);
    return md.getUserMedia({ video: v, audio: false })
      .catch(function () { return md.getUserMedia(basic); })
      .catch(function () { return md.getUserMedia({ video: true }); })
      .then(function (s) { live.push({ s: s, lost: opts.onLost, owner: opts.owner || '' }); set('ready', opts.owner); return s; },
        function (e) { var w = why(e); set('failed', w); var er = new Error(MSG[w] || MSG.error); er.gmtWhy = w; er.cause = e; throw er; });
  }
  function stop(s) {
    if (!s) return;
    try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (_) {}
    live = live.filter(function (x) { return x.s !== s; });
    if (!live.length && state !== 'failed') set('idle');
  }
  function stopAll(reason) {
    var was = live.slice(); live = [];
    was.forEach(function (x) { try { x.s.getTracks().forEach(function (t) { t.stop(); }); } catch (_) {} });
    was.forEach(function (x) { if (x.lost) try { x.lost(reason || 'stop'); } catch (_) {} });
    if (was.length) set('idle', reason);
    return was.length;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopAll('hidden'); });
  window.addEventListener('pagehide', function () { stopAll('hidden'); });
  window.GMTCamera = {
    open: open, stop: stop, stopAll: stopAll, supported: supported, set: set, msg: function (w) { return MSG[w] || MSG.error; },
    get state() { return state; },
    live: function () { return live.filter(function (x) { return x.s.getTracks().some(function (t) { return t.readyState === 'live'; }); }).length; }
  };
})();






(function (g) {
  'use strict';
  if (g.__gmtStandby || typeof g.fetch !== 'function') return; g.__gmtStandby = 1;
  function sb() { try { var d = g.GMT_DB && g.GMT_DB.STANDBY; if (d && d.url && d.key) return d; } catch (_) {} return null; }
  var DOWN_MS = 60 * 1000, downAt = 0, shown = false, inner = g.fetch;
  function mainUrl() { try { return (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.url) || ''; } catch (_) { return ''; } }
  function isRead(init, input) { var m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase(); return m === 'GET' || m === 'HEAD'; }
  function bad(st) { return st === 402 || st === 502 || st === 503 || st === 504 || st === 520 || st === 521 || st === 522 || st === 523 || st === 544; }
  function banner() {
    if (shown || !g.document) return; shown = true;
    var put = function () {
      try {
        if (g.document.getElementById('gmt-standby-bar')) return;
        var d = g.document.createElement('div'); d.id = 'gmt-standby-bar'; d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#92400e;color:#fff;font:700 12.5px/1.6 Cairo,Tahoma,sans-serif;padding:6px 12px;text-align:center;direction:rtl';
        d.textContent = '⚠️ القاعدة الرئيسية متوقّفة مؤقّتاً — عم تشوف النسخة الاحتياطية (قراءة بس · ممكن تكون متأخّرة لساعات). التعديل والبيع بيرجعوا أوّل ما ترجع.';
        (g.document.body || g.document.documentElement).appendChild(d);
      } catch (_) {}
    };
    if (g.document.body) put(); else g.addEventListener('DOMContentLoaded', put);
  }
  function viaStandby(path, init) {
    var o = Object.assign({}, init || {}), h = new Headers(o.headers || {});
    var S = sb(); h.set('apikey', S.key); h.set('Authorization', 'Bearer ' + S.key);
    o.headers = h; delete o.signal;
    return inner.call(g, S.url + path, o).then(function (r) { if (r.ok) { banner(); try { g.dispatchEvent(new CustomEvent('gmt-standby', { detail: { on: true } })); } catch (_) {} } return r; });
  }
  g.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '', base = mainUrl();
    if (!sb() || !base || url.indexOf(base + '/rest/v1/') !== 0 || !isRead(init, input)) return inner.apply(g, arguments);
    var path = url.slice(base.length);
    if (downAt && Date.now() - downAt < DOWN_MS) return viaStandby(path, init);
    return inner.apply(g, arguments).then(function (r) {
      if (!bad(r.status)) { downAt = 0; return r; }
      downAt = Date.now();
      return viaStandby(path, init).catch(function () { return r; });
    }, function (e) {
      if (e && e.name === 'AbortError') throw e;
      downAt = Date.now();
      return viaStandby(path, init).catch(function () { throw e; });
    });
  };
  g.GMTStandby = { configured: function () { return !!sb(); }, active: function () { return !!downAt && Date.now() - downAt < DOWN_MS; }, url: function () { var S = sb(); return S ? S.url : ''; } };
})(typeof window !== 'undefined' ? window : this);
