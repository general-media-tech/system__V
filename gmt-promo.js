/* ═══ gmt-promo.js — حفظ الكوبونات والعروض عبر دوالّ القاعدة (seq 2829) ═══
   الجهاز اللي معه «جلسة» (دخول بكلمة سرّ) ⇒ الإضافة/التعديل/الحذف بيمرقوا من gmt_promo_save / gmt_promo_delete.
   بلا جلسة، أو إذا الدالّة ردّت بخطأ ⇒ الطريق القديم متل ما هو، فما بيوقف شغل حدا.
   الصفحات ما بتتغيّر: نفس طلب REST ونفس شكل الردّ. */
(function (g) {
  'use strict';
  var of = g.fetch;
  if (!of || g.GMTPromo) return;
  var RE = /^(https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\/)(gmt_coupons|gmt_offers)(?:\?(.*))?$/i;
  var UUID = /^id=eq\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

  function token() {
    try {
      var a = g.sessionStorage.getItem('gmt_adm_sess');
      if (a) return a;
      var s = JSON.parse(g.localStorage.getItem('gmt_session') || 'null');
      var m = JSON.parse(g.localStorage.getItem('gmt_sess_tok_v1') || '{}') || {};
      return (s && s.id && m[s.id]) || '';
    } catch (_) { return ''; }
  }

  /* الطلب المفهوم بس: سطر واحد. أيّ شي تاني ⇒ null (الطريق القديم) */
  function plan(url, init) {
    var m = RE.exec(url);
    var method = String((init && init.method) || 'GET').toUpperCase();
    if (!m || (method !== 'POST' && method !== 'PATCH' && method !== 'DELETE')) return null;
    var query = m[3] || '', id = null, data = null;
    if (method === 'POST') {
      if (query && !/^select=[^&]*$/.test(query)) return null;
    } else {
      var q = UUID.exec(query);
      if (!q) return null;
      id = q[1];
    }
    if (method !== 'DELETE') {
      try { data = JSON.parse(init.body); } catch (_) { return null; }
      if (Array.isArray(data)) data = data.length === 1 ? data[0] : null;
      if (!data || typeof data !== 'object') return null;
    }
    return { base: m[1], table: m[2], method: method, id: id, data: data };
  }

  function reply(p, prefer, out) {
    var rows = p.method === 'DELETE' ? (out === true ? 1 : 0) : (out ? 1 : 0);
    var rep = /return=representation/.test(prefer) && p.method !== 'DELETE';
    var headers = {};
    if (/count=/.test(prefer)) headers['Content-Range'] = '*/' + rows;
    if (rep) headers['Content-Type'] = 'application/json';
    var status = p.method === 'POST' ? 201 : (rep ? 200 : 204);
    return new g.Response(rep ? JSON.stringify(out ? [out] : []) : null, { status: status, headers: headers });
  }

  var f = function (input, init) {
    var self = this, args = arguments, p = null, t = '', h = null;
    try {
      if (typeof input === 'string' && init) {
        p = plan(input, init);
        if (p) { t = token(); h = new g.Headers(init.headers || {}); }
      }
    } catch (_) { p = null; }
    if (!p || !t) return of.apply(self, args);
    var prefer = h.get('prefer') || '';
    /* الحذف اللي بدّه السطر المحذوف راجع: الدالّة ما بترجّعه */
    if (p.method === 'DELETE' && /return=representation/.test(prefer)) return of.apply(self, args);
    var del = p.method === 'DELETE';
    var rh = new g.Headers(h);
    rh.delete('prefer');
    rh.set('content-type', 'application/json');
    rh.set('x-gmt-session', t);
    var body = del ? { p_tbl: p.table, p_id: p.id } : { p_tbl: p.table, p_id: p.id, p_data: p.data };
    /* خطأ الشبكة بيطلع للصفحة كما هو: ما منعيد الإرسال لأنه يمكن انحفظ */
    return of.call(self, p.base + 'rpc/' + (del ? 'gmt_promo_delete' : 'gmt_promo_save'),
      { method: 'POST', headers: rh, body: JSON.stringify(body), signal: init.signal })
      .then(function (r) {
        if (!r.ok) return of.apply(self, args);   /* ردّ خطأ = ما انحفظ شي */
        return r.json().then(function (out) { return reply(p, prefer, out); });
      });
  };
  Object.keys(of).forEach(function (k) { f[k] = of[k]; });   /* علامات الأغلفة التانية */
  g.fetch = f;
  g.GMTPromo = { plan: plan };
})(window);
