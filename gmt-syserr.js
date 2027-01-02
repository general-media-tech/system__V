/* ═════════════════════════════════════════════════════════════════
   gmt-syserr.js — أخطاء النظام الحيّة مجمّعة (seq B1592 «هي الاخطاء تنتقل للمركز تلقائيا» · B1593 لقطة العقل
   «ما في أخطاء مرصودة بهالجلسة … ما لقيت هالمعلومة بالسياق»).
   مصدر واحد يقراه «مركز القيادة» و«عقل النظام»: gmt_telemetry (قراءة متاحة أصلاً للتقرير الأسبوعي) ⇐ مجمّع
   بالنوع (الصفحة · النوع · الرسالة بلا أرقام) + حالته من سجلّ الإصلاحات gmt-fixed-errors.js:
   🆕 جديد (٢٤س) · 🔴 مفتوح · ⚠️ رجع بعد الإصلاح · ✅ مُصلَح ولم يعد.
   فشل التحميل ⇒ null (مو [] — «ما قدرت أقرا» غير «ما في أخطاء»).
   ═════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  function db() {
    var C = global.GMT_CONFIG || {};
    var d = (global.GMT_DB && global.GMT_DB.MAIN) || (C.DATABASES && C.DATABASES.MAIN) || null;
    if (!d && global.SUPABASE_URL && global.SUPABASE_KEY) d = { url: global.SUPABASE_URL, key: global.SUPABASE_KEY };
    return d && d.url && d.key ? d : null;
  }
  function fixedList() {
    return (global.GMT_FIXED_ERRORS || []).map(function (x) {
      var rx = null; try { rx = new RegExp(x.re, 'i'); } catch (_) {}
      return { re: x.re, rx: rx, type: x.type, t: Date.parse(x.at) || 0, task: x.task, what: x.what };
    }).filter(function (x) { return x.rx; });
  }
  var LAB = { back: '⚠️ رجع بعد الإصلاح', new: '🆕 جديد (24س)', open: '🔴 مفتوح', fixed: '✅ مُصلَح ولم يعد' };
  function group(rows) {
    var FX = fixedList(), G = {}, day = Date.now() - 864e5;
    (rows || []).forEach(function (r) {
      if (r.training) return;
      var txt = (r.message || '') + ' ' + (typeof r.detail === 'string' ? r.detail : JSON.stringify(r.detail || ''));
      if (/__probe__/.test(txt)) return;                         /* فحص مقصود — مو خطأ */
      var k = (r.page || '') + '|' + (r.err_type || r.kind || '') + '|' + String(r.message || '').replace(/[0-9]+(\.[0-9]+)?/g, '#').slice(0, 200);
      var g = G[k];
      if (!g) {
        var fx = FX.find(function (x) { return x.rx.test(txt) && (!x.type || x.type === r.err_type); }) || null;
        g = G[k] = { page: r.page || '', type: r.err_type || r.kind || '', sev: r.severity || 'error', msg: String(r.message || ''), detail: (typeof r.detail === 'string' ? r.detail : JSON.stringify(r.detail || '')).slice(0, 240), hits: 0, ses: {}, users: {},
          first: r.created_at, last: r.created_at, fx: fx, after: 0, what: r.what || '', why: r.why || '', how: r.how || '' };
      }
      var n = r.count || 1, t = Date.parse(r.created_at) || 0;
      g.hits += n; if (r.session_id) g.ses[r.session_id] = 1; if (r.user_name) g.users[r.user_name] = 1;
      if (r.severity === 'crit' || r.severity === 'critical') g.sev = 'crit';
      if (r.created_at < g.first) g.first = r.created_at;
      if (r.created_at > g.last) g.last = r.created_at;
      if (g.fx && t > g.fx.t) g.after += n;
      if (!g.what && r.what) g.what = r.what; if (!g.why && r.why) g.why = r.why; if (!g.how && r.how) g.how = r.how;
    });
    return Object.keys(G).map(function (k) {
      var g = G[k]; g.devices = Object.keys(g.ses).length; g.nusers = Object.keys(g.users).length; delete g.ses; delete g.users;
      g.state = g.fx ? (g.after ? 'back' : 'fixed') : (Date.parse(g.first) > day ? 'new' : 'open');
      g.label = LAB[g.state]; return g;
    }).sort(function (a, b) {
      var o = { back: 0, new: 1, open: 2, fixed: 3 };
      return (o[a.state] - o[b.state]) || ((b.sev === 'crit') - (a.sev === 'crit')) || (b.hits - a.hits);
    });
  }
  var CACHE = {};
  async function load(days) {
    days = days || 7;
    var c = CACHE[days]; if (c && Date.now() - c.at < 120000) return c.v;
    var d = db(); if (!d) return null;
    var since = new Date(Date.now() - days * 864e5).toISOString();
    try {
      var f = global.__gmtRealFetch || fetch;
      var r = await f(d.url + '/rest/v1/gmt_telemetry?created_at=gte.' + since + '&severity=in.(crit,critical,error)&order=created_at.desc&limit=2000' +
        '&select=page,err_type,kind,severity,message,detail,created_at,session_id,user_name,count,training,what,why,how',
        { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
      if (!r.ok) return null;
      var v = group(await r.json());
      CACHE[days] = { at: Date.now(), v: v };
      return v;
    } catch (_) { return null; }
  }
  global.GMTSysErr = { load: load, group: group, LABELS: LAB };
})(window);
