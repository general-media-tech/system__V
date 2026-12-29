/* ═══ (seq 2729 · CRIT-D11) الانتقال لقاعدة تانية بلا ما حدا يحسّ وبلا ما يضيع سطر ═══
   وقت النقل القاعدة بترفض أيّ كتابة برسالة GMT_MOVED (مشغّل على كلّ الجداول ⇒ السطر ما انكتب أبداً ⇒ الإعادة آمنة وما بتكرّر).
   • details فاضي  ⇐ النقل لسّا ماشي: منستنّى ومنعيد نفس الطلب.
   • details فيه {url,key} ⇐ خلص النقل: نفس الطلب بينبعت للقاعدة الجديدة، وكلّ شي بعده كمان (وبينحفظ عالجهاز).
   • رجعوا فتحوا القديمة (النقل انلغى) ⇐ الإعادة بتنجح لحالها.
   (seq 2769) رايح جاي: القاعدة النايمة بترجّع GMT_MOVED حتى للقراءة ⇒ جهاز لسّا فاتح عالقديمة بيلحق لحاله بأوّل طلب.
   الملفّات (/storage) ما بتنتقل ⇒ روابطها ورفعها بيضلّوا على عنوانهم.
   ما في نقل ⇐ ولا شي بيتغيّر: كلّ طلب بيمرق متل ما هو. الفحص: tests/harness/t_db_move.js */
(function (g) {
  'use strict';
  if (g.GMTDbMove || typeof g.fetch !== 'function') return;
  var LS = 'gmt_db_moved', HOST = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/, STEP = 3000, MAX = 6 * 60 * 1000;
  var inner = g.fetch, map = {}, waiting = 0;
  try { map = JSON.parse(g.localStorage.getItem(LS) || '{}') || {}; } catch (_) { map = {}; }
  function save() { try { g.localStorage.setItem(LS, JSON.stringify(map)); } catch (_) {} }
  function base(u) { var m = /^https:\/\/[a-z0-9]{20}\.supabase\.co(?=\/|$)/.exec(u || ''); return m ? m[0] : ''; }
  function learn(from, d) {
    if (!d || !HOST.test(d.url || '') || !d.key || d.url === from) return false;
    delete map[d.url];                       /* رجعة للقديمة ⇐ ما منعمل حلقة */
    map[from] = { url: d.url, key: d.key }; save(); return true;
  }
  function target(b) { var n = 0; while (map[b] && n++ < 4) b = map[b].url; return b; }
  function keyOf(b) { for (var k in map) if (map[k].url === b) return map[k].key; return ''; }
  /* (seq 2785 · CRIT-D13) جداول إلها قاعدة لحالها (الأوردرات وتتبّعها): GMT_DB.SPLIT = [{ url, key, tables: ['gmt_orders', …], rpc: ['gmt_track_order'] }]
     ⇒ كلّ الصفحات بتضلّ تنادي القاعدة الأساسية، والطلب بيروح لوحده للقاعدة الصحيحة. مو معبّاية ⇒ ولا شي بيتغيّر */
  function split(b, path) {
    var L = (g.GMT_DB && g.GMT_DB.SPLIT) || [], M = (g.GMT_DB && g.GMT_DB.MAIN) || {}, m;
    if (!L.length || (b !== M.url && target(M.url) !== b)) return null;
    m = /^\/rest\/v1\/(rpc\/)?([A-Za-z0-9_]+)(?=[?#]|$)/.exec(path); if (!m) return null;
    for (var i = 0; i < L.length; i++) if (HOST.test(L[i].url || '') && L[i].key && ((m[1] ? L[i].rpc : L[i].tables) || []).indexOf(m[2]) >= 0) return L[i];
    return null;
  }
  function route(input, init) {
    var isReq = typeof input !== 'string' && input && input.url && typeof input.clone === 'function';
    var url = isReq ? input.url : String(input), b = base(url), t = b && target(b), sp = b && split(b, url.slice(b.length));
    if (sp) t = target(sp.url);
    if (!b || t === b || url.indexOf(b + '/storage/') === 0) return [isReq ? input.clone() : input, init];
    var h = new Headers((init && init.headers) || (isReq ? input.headers : {}) || {}), k = keyOf(t) || (sp && sp.key), old = h.get('apikey');
    if (old) h.set('apikey', k);
    if (!old || h.get('Authorization') === 'Bearer ' + old) { if (h.get('Authorization')) h.set('Authorization', 'Bearer ' + k); }
    var o = Object.assign({}, init || {}, { headers: h }), nu = t + url.slice(b.length);
    return isReq ? [new Request(nu, input.clone()), o] : [nu, o];
  }
  function bar(on) {
    try {
      waiting = Math.max(0, waiting + (on ? 1 : -1)); var D = g.document, el = D && D.getElementById('gmt-dbmove-bar');
      if (!waiting) { if (el) el.remove(); return; }
      if (el || !D || !D.body) return;
      el = D.createElement('div'); el.id = 'gmt-dbmove-bar'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#0f172a;color:#fff;font:700 12.5px/1.7 Cairo,Tahoma,sans-serif;padding:6px 12px;text-align:center;direction:rtl';
      el.textContent = 'يجري الحفظ، لحظات من فضلك. لا تغلق الصفحة.';
      D.body.appendChild(el);
    } catch (_) {}
  }
  function moved(r, a) {   /* ⇒ null (مو نقل) أو {to} */
    if (r && !r.ok && r.status >= 400 && a && String((a[1] && a[1].method) || a[0].method || '').toUpperCase() === 'HEAD') {   /* HEAD بلا نصّ ⇐ منسأل بـGET صغير */
      var u = typeof a[0] === 'string' ? a[0] : a[0].url, hd = (a[1] && a[1].headers) || a[0].headers;
      return inner.call(g, base(u) + '/rest/v1/gmt_settings?select=key&limit=1', { headers: hd }).then(function (z) { return moved(z); }, function () { return null; });
    }
    if (!r || r.ok || r.status < 400 || r.status >= 600 || typeof r.clone !== 'function') return Promise.resolve(null);
    return r.clone().text().then(function (t) {
      if (t.indexOf('GMT_MOVED') < 0) return null;
      var j = {}; try { j = JSON.parse(t) || {}; } catch (_) {}
      if (j.message !== 'GMT_MOVED') return null;
      var d = null; try { d = j.details ? JSON.parse(j.details) : null; } catch (_) {}
      return { to: d };
    }).catch(function () { return null; });
  }
  /* (seq 2788 «لما توقف الأساسية عم يسكّر كلّ التطبيق») القاعدة مقيّدة (402) أو موقوفة (540) أو سيرفرها مو موجود (521–523) = نفس انقطاع النت:
     الطلب ما انكتب أكيد ⇒ منرميه كانقطاع، فكلّ الصفحات بتشتغل بطريقة «بلا نت» الموجودة فيها (بيع بينحفظ عالجهاز وبيتسجّل بعدين).
     قبل: نقطة البيع كانت تفتح وما تقبل تحفظ البيعة. الفحص: t_pos_db_down.js */
  /* آخر نسخة ناجحة من كلّ قراءة على هالجهاز ⇒ القاعدة واقفة: الإدارة والمشتريات والسجلّات بتعرض آخر بيانات بدل شاشة فاضية.
     مفصولة لكلّ حساب · نقطة البيع برّا (إلها طريقتها، وما لازم تقرا رقم قديم وهي عم تزامن) · وبس لمّا القاعدة نفسها واقفة، مو بانقطاع النت */
  var CN = 'gmt-db-last', seen = {}, noKeep = /(^|\/)(pos|store|site|track_order)\.html$/i.test((g.location && g.location.pathname) || '') || !!g.GMT_OLD;
  /* الأدمن لحاله: دخوله بالجلسة (sessionStorage)، فقراءاته ما بتنحفظ باسم الموظّف صاحب الجهاز */
  function who() { var v = ''; try { v = (g.sessionStorage.getItem('gmt_admin_mode') === '1' ? 'أدمن:' + (g.sessionStorage.getItem('gmt_admin_name') || '') + '|' : '') + (g.localStorage.getItem('gmt_session') || ''); } catch (_) {} var n = 5381; for (var i = 0; i < v.length; i++) n = ((n * 33) ^ v.charCodeAt(i)) >>> 0; return v ? n.toString(36) : ''; }
  /* التاريخ جزء من السؤال: «الشهر الماضي» ما لازم ينجاب مكانه «هالشهر». مفتاحين لكلّ نسخة:
     d = اليوم نفسه (الساعة بتنشال، لأنّ «من ٣٠ يوم لهلّق» بتتغيّر كلّ ثانية) · r = بُعده عن اليوم (نفس السؤال بكرا).
     r بس للسؤال المتحرّك (فيه ثواني من «هلّق»). بداية شهر أو يوم محدّد ⇐ نفس التاريخ بالزبط أو ولا شي */
  var DT = /(\d{4}-\d\d-\d\d)(?:T(?:[\d:.]|%3A)+(?:Z|(?:%2B|\+)(?:[\d:]|%3A)+)?)?/g;
  function rolling(u) { var a = u.match(DT) || []; return a.length > 0 && a.every(function (x) { x = x.replace(/%3A/gi, ':'); return /T\d\d:\d\d:\d\d/.test(x) && !/:00:00(?:\.0+)?(?:Z|\+|%2B|$)/i.test(x) && !/:59:59/.test(x); }); }
  function keepKey(u, rel) { var t0 = Math.floor(Date.now() / 864e5); return 'https://gmt.local/' + who() + '/' + (rel ? 'r' : 'd') + u.replace(/^https:\/\/[^/]+/, '').replace(DT, function (_, d) { return rel ? 'D' + (Math.floor(Date.parse(d) / 864e5) - t0) : d; }); }
  function isGet(input, init) { return String((init && init.method) || (input && input.method) || 'GET').toUpperCase() === 'GET'; }
  function keep(u, r) {
    if (noKeep || !g.indexedDB || !r || r.status !== 200 || !/\/rest\/v1\/(?!rpc\/)/.test(u) || !who()) return;
    var k = keepKey(u); if (seen[k] && Date.now() - seen[k] < 120000) return; seen[k] = Date.now();
    var c = r.clone(); setTimeout(function () {
      c.text().then(function (t) {
        if (t.length > 1500000) return; var v = { t: t, cr: r.headers.get('content-range') || '', at: Date.now() };
        if (!seen.__n) { seen.__n = 1; prune(); }
        if (rolling(u)) kv('readwrite', function (S) { return S.put(v, keepKey(u, 1)); });
        return kv('readwrite', function (S) { return S.put(v, k); });
      }).catch(function () {});
    }, 400);
  }
  /* IndexedDB مو Cache: sw.js بيمحي كلّ كاش غريب مع كلّ نشرة ⇒ النسخة كانت بتروح بالتحديث، وهي لازمة بالزبط بعده */
  var dbP = null;
  function kv(mode, f) {
    dbP = dbP || new Promise(function (ok, no) { var q = g.indexedDB.open(CN, 1); q.onupgradeneeded = function () { q.result.createObjectStore('k'); }; q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); dbP = null; }; ok(q.result); }; q.onerror = function () { no(q.error); }; });
    return dbP.then(function (D) { return new Promise(function (ok, no) { var T = D.transaction('k', mode), q = f(T.objectStore('k')); T.oncomplete = function () { ok(q && q.result); }; T.onerror = T.onabort = function () { no(T.error); }; }); }).catch(function () { return null; });
  }
  function prune() {   /* أقدم من ١٠ أيّام بتنشال، وما منخلّي أكتر من ٥٠٠ */
    return kv('readwrite', function (S) { var n = 0, old = Date.now() - 864e6; S.openCursor(null, 'prev').onsuccess = function (e) { var c = e.target.result; if (!c) return; if (++n > 500 || !(c.value && c.value.at > old)) c.delete(); c.continue(); }; });
  }
  function back(x) { return x ? new Response(x.t, { headers: { 'content-type': 'application/json', 'content-range': x.cr || '', 'x-gmt-at': String(x.at) } }) : null; }
  function lastGood(u) {
    if (noKeep || !g.indexedDB || !who()) return Promise.resolve(null);
    return kv('readonly', function (S) { return S.get(keepKey(u)); }).then(function (x) { return x || (rolling(u) ? kv('readonly', function (S) { return S.get(keepKey(u, 1)); }) : null); }).then(back).catch(function () { return null; });
  }
  function downBar(at) {
    try {
      var D = g.document, el = D.getElementById('gmt-dbdown-bar'), t = at ? new Date(at) : null; if (!D.body) return;
      if (!el) { el = D.createElement('div'); el.id = 'gmt-dbdown-bar'; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#92400e;color:#fff;font:700 12.5px/1.6 Cairo,Tahoma,sans-serif;padding:6px 12px;text-align:center;direction:rtl'; D.body.appendChild(el); }
      el.textContent = 'القاعدة واقفة مؤقّتاً — عم تشوف آخر نسخة محفوظة عالجهاز' + (t ? ' (' + t.toLocaleString('en-GB', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + ')' : '') + '. التعديل بيرجع أوّل ما ترجع.';
    } catch (_) {}
  }
  function stopped(u, r, input, init) {
    if (!r || [402, 540, 521, 522, 523].indexOf(r.status) < 0 || !/\/rest\/v1\//.test(u)) { if (isGet(input, init)) keep(u, r); return r; }
    if (!isGet(input, init)) return fall(r);
    return lastGood(u).then(function (c) { if (!c) return fall(r); downBar(Number(c.headers.get('x-gmt-at'))); return c; });
  }
  function fall(r) {
    var e = new TypeError('Failed to fetch (القاعدة واقفة مؤقّتاً ' + r.status + ')'); e.status = r.status; e.gmtDown = true;
    try { g.dispatchEvent(new CustomEvent('gmt-db-down', { detail: { status: r.status } })); } catch (_) {}
    throw e;
  }
  function sleep(ms, sig) {
    return new Promise(function (ok, no) {
      var t = setTimeout(ok, ms);
      if (sig) sig.addEventListener('abort', function () { clearTimeout(t); no(new DOMException('Aborted', 'AbortError')); }, { once: true });
    });
  }
  function go(input, init, t0, shown) {
    var a = route(input, init), from = base(typeof a[0] === 'string' ? a[0] : a[0].url);
    return inner.call(g, a[0], a[1]).then(function (r) {
      return moved(r, a).then(function (m) {
        if (!m) return r;
        if (learn(from, m.to)) return go(input, init, t0, shown);
        if (Date.now() - t0 > API.MAX) return r;
        if (!shown.on) { shown.on = true; bar(true); }
        return sleep(API.STEP, init && init.signal).then(function () { return go(input, init, t0, shown); });
      });
    });
  }
  g.fetch = function (input, init) {
    var u = typeof input === 'string' ? input : (input && (input.url || input.href)) || '';
    if (!base(u)) return inner.apply(g, arguments);
    var shown = { on: false }, done = function () { if (shown.on) { shown.on = false; bar(false); } };
    return go(input && input.href ? input.href : input, init, Date.now(), shown).then(function (r) { done(); return stopped(u, r, input, init); }, function (e) { done(); throw e; });
  };
  var API = g.GMTDbMove = { STEP: STEP, MAX: MAX, map: function () { return JSON.parse(JSON.stringify(map)); }, learn: learn, target: target };
})(typeof window !== 'undefined' ? window : this);
