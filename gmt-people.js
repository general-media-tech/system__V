/* ═══ gmt-people.js — «الأشخاص» (ACC-F03 · موافقة المالك seq 3193) ═══
   شخص واحد ولو انكتب اسمه بأكتر من شكل: إله · عليه · أمانة · أغراضنا اللي معه.
   الجدول gmt_people هويّة بس (الاسم · رقمه · أسماؤه التانية) وما فيه ولا مبلغ: كلّ رقم من مصدره (gmt-debts · gmt-deposits · gmt-custody).
   الدمج ما بيلمس الديون نفسها ⇐ فيك تفكّه بأيّ وقت وبيرجع كلّ شي متل ما كان. */
(function (g) {
  'use strict';
  if (g.GMTPeople) return;
  var ROWS = [], KEY = {}, HOLD = [], LD = null, state = '';
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function N(s) { return g.GMTDebts.normName(s); }
  function usd(v) { return (Math.round(Number(v) * 100) / 100).toFixed(2) + '$'; }
  async function rpc(op, p) {
    var D = g.GMT_DB.MAIN, r = await g.fetch(D.url + '/rest/v1/rpc/gmt_people_op', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_op: op, p: p || {} }) }), j = null;
    try { j = await r.json(); } catch (_) {}
    if (!r.ok) { var t = String((j && j.message) || 'HTTP ' + r.status); throw new Error(/GMT_LOGIN/.test(t) ? 'ادخل على حسابك من جديد' : t.replace(/^GMT: /, '')); }
    return j;
  }
  function set(rows) { ROWS = Array.isArray(rows) ? rows : []; KEY = {}; ROWS.forEach(function (r) { r.key = Object.keys(r.names || {}).sort()[0]; Object.keys(r.names || {}).forEach(function (k) { KEY[k] = r; }); }); }
  /* مفتاح الاسم الموحَّد ⇐ مفتاح الشخص (نفسه إذا ما انعمله شي) */
  function key(k) { return KEY[k] ? KEY[k].key : k; }
  function row(k) { return KEY[k] || null; }
  function load(force) {
    if (LD && !force) return LD;
    return LD = Promise.all([rpc('list').then(function (r) { set(r); state = 'ok'; }, function (e) { state = e.message; }),
      g.GMTDebts._custody ? g.GMTDebts._custody().then(function (C) { return C.list('&status=eq.open').then(function (L) {
        HOLD = L.map(function (r) { return { rec: r, k: N(r.holder_name), name: String(r.holder_name || '').trim(), phone: r.holder_phone, n: (r.items || []).reduce(function (s, x) { return s + Math.max(0, C._left(x)); }, 0) }; }).filter(function (h) { return h.k && h.n > 0; });
      }); }).catch(function () {}) : null]);
  }
  /* أشخاص الديون + اللي عندن وديعة أو معن أغراض · وكلّ واحد مرّة */
  /* عدد الأغراض = نفس حكم صفحة الشخص (custodyMatch): الأكيد بس. نفس الاسم برقم تاني ⇐ «احتمال» وما بينعدّ */
  function held(m, rows, get) {
    if (!HOLD.length) return;
    var D = g.GMTDebts, ph = {}, cand = {}, raw = HOLD.map(function (h) { return h.rec; }), used = {};
    (rows || []).forEach(function (d) { var k = d && !d.voided && D._phoneKey(d.phone); if (k) (ph[k] = ph[k] || {})[D.pk(d.person_name)] = 1; });
    HOLD.forEach(function (h) { cand[key(h.k)] = 1; Object.keys(ph[D._phoneKey(h.phone)] || {}).forEach(function (k) { cand[k] = 1; }); });
    Object.keys(cand).forEach(function (k) { if (!m[k]) return; D.custodyMatch(m[k], rows, raw).sure.forEach(function (x) { var h = HOLD[raw.indexOf(x.rec)]; used[raw.indexOf(x.rec)] = 1; m[k].pcs = (m[k].pcs || 0) + h.n; }); });
    HOLD.forEach(function (h, i) { if (used[i] || (m[key(h.k)] && !m[key(h.k)].own)) return; var p = get(h.k, h.name); p.own = 1; p.pcs = (p.pcs || 0) + h.n; if (!p.phone) p.phone = h.phone; });
  }
  function extend(P, rows) {
    var m = {}, get = function (k, name) { k = key(k); return m[k] || (m[k] = { key: k, name: name, owedMe: 0, iOwe: 0, net: 0, open: 0, count: 0, last: '' }); };
    P.forEach(function (p) { m[p.key] = Object.assign({}, p); });
    ((g.GMTDeposits && g.GMTDeposits.status() === 'ok') ? g.GMTDeposits.states() : []).forEach(function (S) { if (S.status !== 'open' || !S.dep) return; var p = get(N(S.dep.person_name), S.dep.person_name); p.trust = (p.trust || 0) + Number(S.total); if (!p.phone && !p.count) p.phone = S.dep.phone; });
    held(m, rows, get);
    return Object.keys(m).map(function (k) { var p = m[k], r = KEY[k]; if (r) { p.name = r.name; p.phone = r.phone || p.phone; p.note = r.note; } p.find = [k].concat(r ? Object.keys(r.names) : [], N(p.name), p.phone || '').join(' '); return p; })
      .sort(function (a, b) { var w = function (p) { return (p.open || p.trust || p.pcs) ? 1 : 0; }; return (w(b) - w(a)) || (b.open - a.open) || String(b.last).localeCompare(String(a.last)); });
  }
  function words(s) { return N(String(s).replace(/[()（）\-_.،,]/g, ' ')).split(' ').filter(Boolean); }
  /* «رؤى» و«رؤى (حمص)» ⇐ يمكن نفسه. اقتراح بس: الدمج بكبستك */
  function similar(P) {
    var out = [];
    for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) {
      var a = P[i], b = P[j], x = words(a.name), y = words(b.name), s = x.length <= y.length ? x : y, l = s === x ? y : x;
      if (!s.length || !s.every(function (w, k) { return l[k] === w; })) continue;
      var no = function (p, q) { var r = KEY[p.key], n = KEY[q.key] ? Object.keys(KEY[q.key].names) : [q.key]; return r && (r.apart || []).some(function (k) { return n.indexOf(k) >= 0; }); };
      if (!no(a, b) && !no(b, a)) out.push([a, b]);
    }
    return out;
  }
  function lines(p) { return (p.trust > 0.005 ? '<div style="color:#7c3aed">أمانة إله ' + usd(p.trust) + '</div>' : '') + (p.pcs ? '<div style="color:#b45309">معه أغراض ' + p.pcs + '</div>' : ''); }
  function hints(P) {
    if (state && state !== 'ok') return '<div role="alert" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:800;color:#9a3412;margin-bottom:8px">بيانات الأشخاص ما تحمّلت: ' + esc(state) + '</div>';
    return similar(P).slice(0, 6).map(function (x) {
      return '<div data-pp-sim style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:13px;font-weight:800;overflow-wrap:anywhere">«' + esc(x[0].name) + '» و«' + esc(x[1].name) + '» نفس الشخص؟<div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="gd-btn" style="min-height:44px" data-pp-yes="' + esc(x[0].key) + '" data-o="' + esc(x[1].key) + '">إي، ادمجهم</button><button type="button" class="gd-btn" style="min-height:44px" data-pp-no="' + esc(x[0].key) + '" data-o="' + esc(x[1].key) + '">لأ، شخصين</button></div></div>';
    }).join('');
  }
  function sheet(k) {
    var r = KEY[k], al = r ? Object.keys(r.names) : [];
    return '<div data-pp-sheet style="border:1px solid #e2e8f0;border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:13px;font-weight:700;overflow-wrap:anywhere">' + (r && r.phone ? '<div>رقمه <span dir="ltr">' + esc(r.phone) + '</span></div>' : '') + (r && r.note ? '<div>' + esc(r.note) + '</div>' : '') +
      (al.length > 1 ? '<div>مكتوب كمان: ' + al.map(function (a) { return '<span style="display:inline-flex;gap:4px;align-items:center;margin:2px 4px">' + esc(r.names[a]) + ' <button type="button" class="gd-btn" data-pp-split="' + esc(a) + '" aria-label="فكّ ' + esc(r.names[a]) + '">فكّ</button></span>'; }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="gd-btn" style="min-height:44px" data-pp-edit>بياناته</button><button type="button" class="gd-btn" style="min-height:44px" data-pp-merge>ادمجه مع حدا</button></div></div>';
  }
  function toast(m, k) { try { g.showToast(m, k); } catch (_) {} }
  async function op(o, p) { await rpc(o, p); await load(true); }
  /* كبسات القائمة وصفحة الشخص. بترجع true إذا الكبسة إلنا · all() = كلّ الأشخاص · done(key) بعد التعديل */
  function click(e, k, all, done) {
    var t = e.target.closest('[data-pp-yes],[data-pp-no],[data-pp-split],[data-pp-edit],[data-pp-merge]'); if (!t) return false;
    e.preventDefault(); e.stopPropagation(); if (t.disabled) return true;
    var P = all(), by = function (x) { return P.filter(function (p) { return p.key === x; })[0] || { key: x, name: x }; }, me = k && by(k), A = g.GMTAsk;
    var join = async function (a, b) {
      if (!await A.confirm('«' + a.name + '» و«' + b.name + '» بيصيروا شخص واحد وحسابهم سوا.\nالديون نفسها ما بيتغيّر فيها شي، وفيك تفكّهم بأيّ وقت.', { title: 'ادمج الشخصين', okText: 'ادمجهم', cancelText: 'رجوع' })) return;
      await op('merge', { key: a.key, name: a.name, other: b.key, other_name: b.name }); toast('✅ صاروا شخص واحد', 'ok'); done(key(a.key));
    };
    (async function () {
      t.disabled = true;
      try {
        if (t.dataset.ppYes) await join(by(t.dataset.ppYes), by(t.dataset.o));
        else if (t.dataset.ppNo) { var a = by(t.dataset.ppNo); await op('apart', { key: a.key, name: a.name, other: t.dataset.o }); done(null); }
        else if (t.dataset.ppSplit) { var s = t.dataset.ppSplit, r = KEY[k]; if (!await A.confirm('«' + r.names[s] + '» بيرجع شخص لحاله مع ديونه.', { title: 'فكّ الدمج', okText: 'فكّه', cancelText: 'رجوع' })) return; var rest = Object.keys(r.names).filter(function (x) { return x !== s; })[0]; await op('split', { key: k, other: s }); toast('✅ انفكّ', 'ok'); done(key(rest)); }
        else if (t.hasAttribute('data-pp-merge')) {
          var O = P.filter(function (p) { return p.key !== k; }); if (!O.length) { toast('ما في أشخاص غيره', 'info'); return; }
          var v = await A.form('مين التاني اللي هو نفسه «' + me.name + '»؟', { title: 'ادمجه مع حدا', okText: 'كمّل', fields: [{ k: 'o', label: 'الشخص', options: O.map(function (p) { return { v: p.key, t: p.name }; }), value: O[0].key }], submit: function (x) { return { result: x }; } }); v = v && (v.result || v); if (v && v.o) await join(me, by(v.o));
        } else {
          var f = await A.form('هالبيانات لصفحته بس، وما بتغيّر الاسم المكتوب بالديون القديمة.', { title: 'بيانات ' + me.name, okText: 'احفظ', fields: [{ k: 'name', label: 'الاسم', value: me.name }, { k: 'phone', label: 'رقمه', value: me.phone || '', dir: 'ltr' }, { k: 'note', label: 'ملاحظة', value: me.note || '' }], submit: function (x) { return String(x.name || '').trim() ? { result: x } : { error: 'اكتب الاسم', field: 'name' }; } }); f = f && (f.result || f);
          if (f) { await op('save', { key: k, was: me.name, name: f.name, phone: f.phone, note: f.note }); toast('✅ انحفظت', 'ok'); done(key(k)); }
        }
      } catch (x) { await A.alert('ما انحفظ: ' + x.message, { title: 'الأشخاص' }); } finally { t.disabled = false; }
    })();
    return true;
  }
  g.GMTPeople = { load: load, set: set, key: key, row: row, extend: extend, similar: similar, lines: lines, hints: hints, sheet: sheet, click: click };
})(typeof window !== 'undefined' ? window : globalThis);
