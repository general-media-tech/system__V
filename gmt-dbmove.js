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
    return go(input && input.href ? input.href : input, init, Date.now(), shown).then(function (r) { done(); return r; }, function (e) { done(); throw e; });
  };
  var API = g.GMTDbMove = { STEP: STEP, MAX: MAX, map: function () { return JSON.parse(JSON.stringify(map)); }, learn: learn, target: target };
})(typeof window !== 'undefined' ? window : this);
