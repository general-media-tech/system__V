/* ═════════════════════════════════════════════════════════════════════
   gmt-lens-review.js — «📜 سجلّ بحوث العدسة» (LNS-F01 · المالك seq A1008 «خلي عنده سجل في عمليات البحث لحتى يتدرب منها
   ولحتى انت تراجعها وتصلحها وتعطيها اخطاء» · B1289)
   ① البحوث (gmt_lens_log — الأحدث فوق): الصورة · أفضل ٥ · شو انختار ومن أيّ ترتيب · المقروء عن العلبة ⇒ ✅ صحّ · ❌ غلط ⇐ «شو الصحّ؟»
      ⇐ العدسة بتتعلّم من نفس الصورة عالمنتج الصحّ (gmt_lens_samples معتمدة) · ② تعلّمات الموظّفين بانتظار الاعتماد (اعتمد/ارفض)
   ③ فوق: الدقّة — من أوّل اقتراح · من أوّل ٣ · احتاجت الذكاء · الوقت · بحث واحد · سجلّ (gmt_audit lens_review)
   GMTLensReview.open()
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTLensReview) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.GMT_CONFIG) return { url: g.GMT_CONFIG.SUPABASE_URL, key: g.GMT_CONFIG.SUPABASE_ANON_KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=representation' };
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status); var t = await r.text(); return t ? JSON.parse(t) : null;
  }
  function toast(m, k) { try { if (typeof g.showToast === 'function') return g.showToast(m, k); if (typeof g.toast === 'function') return g.toast(m, k); } catch (_) {} }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || 'الأدمن'; } catch (_) { return 'الأدمن'; } }
  function needLocal() {
    if (g.GMTLensLocal) return Promise.resolve(true);
    return new Promise(function (res) { var s = doc.createElement('script'); s.src = 'gmt-lens-local.js?v=20261215b1232'; s.onload = function () { res(!!g.GMTLensLocal); }; s.onerror = function () { res(false); }; doc.head.appendChild(s); });
  }
  function arr(x) { if (typeof x === 'string') { try { x = JSON.parse(x); } catch (_) { x = []; } } return Array.isArray(x) ? x : []; }
  function revOf(r) { var v = r && r.review; if (!v) return null; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = v === 'ok' ? { ok: true } : null; } } return v; }
  /* الدقّة: «انختار» = الموظّف ضغط «هذا هو» · مراجَع = أدمن قال صحّ/غلط */
  function stats(L) {
    var n = L.length, picked = L.filter(function (r) { return r.picked_id; }), r1 = picked.filter(function (r) { return Number(r.picked_rank) === 1; }).length, r3 = picked.filter(function (r) { return Number(r.picked_rank) >= 1 && Number(r.picked_rank) <= 3; }).length;
    var ai = L.filter(function (r) { return r.used_ai; }).length, ms = L.filter(function (r) { return Number(r.ms) > 0; }), rv = L.map(revOf).filter(Boolean);
    var pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
    return { n: n, picked: picked.length, r1: pct(r1, picked.length), r3: pct(r3, picked.length), ai: pct(ai, n), ms: ms.length ? Math.round(ms.reduce(function (s, r) { return s + Number(r.ms); }, 0) / ms.length / 100) / 10 : 0,
      reviewed: rv.length, ok: rv.filter(function (v) { return v.ok; }).length };
  }
  /* كلّ أسبوع (LNS-F03): تجميع حسب يوم الاثنين (تاريخ محلّي) · الأحدث فوق · آخر ٨ أسابيع · نفس تعريفات stats */
  function weekStart(v) {
    var d = new Date(v); if (isNaN(d.getTime())) return null;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var z = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function weekly(L) {
    var m = {};
    (L || []).forEach(function (r) { var k = weekStart(r.created_at); if (k) (m[k] = m[k] || []).push(r); });
    return Object.keys(m).sort().reverse().slice(0, 8).map(function (k) { var o = stats(m[k]); o.week = k; return o; });
  }
  async function pickProduct(title) {
    if (!g.GMTAsk || !GMTAsk.prompt) return null;
    var q = await GMTAsk.prompt(title + '\nاكتب اسم المنتج الصحّ (أو جزء منه / الموديل):', { title: '🎯 شو المنتج الصحّ؟' });
    if (!q || !String(q).trim()) return null;
    var w = String(q).trim().replace(/[%*,()]/g, ' ').trim();
    var rows = await req('GET', 'products?select=id,name&or=(name.ilike.*' + encodeURIComponent(w) + '*,alt_names.ilike.*' + encodeURIComponent(w) + '*)&limit=8').catch(function () { return []; });
    if (!rows || !rows.length) { toast('ما لقيت منتج بـ«' + w + '»', 'err'); return null; }
    if (rows.length === 1) return rows[0];
    var k = await GMTAsk.choose('أيّ واحد؟', { title: '🎯 المنتج الصحّ', choices: rows.map(function (p) { return { k: String(p.id), t: p.name }; }) });
    return k ? rows.find(function (p) { return String(p.id) === k; }) : null;
  }
  /* «علّمها»: نفس صورة البحث ⇐ عيّنة معتمدة للمنتج الصحّ (العدسة بتتعلّم) */
  async function teach(row, p) {
    if (!row.thumb || !(await needLocal()) || !GMTLensLocal.embed || !GMTLensLocal.addSample) return false;
    try {
      var im = new Image(); im.src = row.thumb; await new Promise(function (r, j) { im.onload = r; im.onerror = j; });
      var v = await GMTLensLocal.embed(im); if (!v) return false;
      var c = doc.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
      return await GMTLensLocal.addSample({ id: p.id, name: p.name }, v, { admin: true, by: who(), source: 'review:' + row.id, canvas: c, words: String(row.ocr || '').split(/\s+/).slice(0, 20) });
    } catch (_) { return false; }
  }
  function audit(action, id, val) { try { g.GMTAudit && GMTAudit.log({ action: action, entity: 'gmt_lens_log', entityId: String(id), newValue: val, sovereign: false }); } catch (_) {} }
  var CSS = '#gmt-lrev{position:fixed;inset:0;z-index:9700;background:rgba(15,18,25,.55);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;direction:rtl;font-family:inherit}' +
    '#gmt-lrev .bx{background:#f8fafc;border-radius:18px;width:100%;max-width:880px;padding:14px}#gmt-lrev .k{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px;margin:8px 0}' +
    '#gmt-lrev .k div{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:7px 9px}#gmt-lrev .k b{display:block;font-size:17px}#gmt-lrev .k span{font-size:11px;color:#64748b;font-weight:800}' +
    '#gmt-lrev .row{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:9px;margin-top:8px;display:flex;gap:10px}#gmt-lrev .row img{width:84px;height:84px;object-fit:cover;border-radius:10px;background:#e5e7eb;flex-shrink:0}' +
    '#gmt-lrev button{border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}#gmt-lrev .on{background:#0f1219;color:#fff;border-color:#0f1219}' +
    '#gmt-lrev .tp{font-size:11.5px;color:#475569;margin-top:3px}#gmt-lrev .tp i{font-style:normal;font-weight:900;color:#15803d}';
  function open() {
    var old = doc.getElementById('gmt-lrev'); if (old) old.remove();
    if (!doc.getElementById('gmt-lrev-css')) { var st = doc.createElement('style'); st.id = 'gmt-lrev-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var w = doc.createElement('div'); w.id = 'gmt-lrev'; w.setAttribute('data-gmt-modal', ''); w.setAttribute('data-keep-fab', '1');
    w.innerHTML = '<div class="bx"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:16px">📜 سجلّ بحوث العدسة</b><button type="button" data-lr-x>✕</button></div><div data-lr-body style="padding:20px;text-align:center;color:#64748b">⏳ عم يحمّل…</div></div>';
    doc.body.appendChild(w); w._gmtClose = function () { w.remove(); };
    var S = { tab: 'log', f: 'all', q: '', L: [], P: [] };
    function paint() {
      var b = w.querySelector('[data-lr-body]'), T = stats(S.L), q = S.q.toLowerCase();
      var match = function (r) { return !q || [r.picked_name, r.by_name, r.ocr, r.page, r.ai_read, r.product_name, r.names].concat(arr(r.top).map(function (t) { return t.name; })).join(' ').toLowerCase().indexOf(q) >= 0; };
      var rows = (S.tab === 'log' ? S.L : S.P).filter(match).filter(function (r) {
        if (S.tab !== 'log' || S.f === 'all') return true; var rv = revOf(r);
        return S.f === 'none' ? !r.picked_id : S.f === 'late' ? Number(r.picked_rank) > 3 : S.f === 'todo' ? !rv : S.f === 'wrong' ? rv && !rv.ok : true; });
      var chip = function (k, t, on, attr) { return '<button type="button" ' + attr + '="' + k + '" class="' + (on ? 'on' : '') + '">' + t + '</button>'; };
      b.style.cssText = ''; b.innerHTML =
        '<div class="k" data-lr-stats><div><span>بحوث</span><b>' + T.n + '</b></div><div><span>انختار منها</span><b>' + T.picked + '</b></div><div><span>من أوّل اقتراح</span><b>' + T.r1 + '%</b></div>' +
          '<div><span>من أوّل ٣</span><b>' + T.r3 + '%</b></div><div><span>احتاجت الذكاء</span><b>' + T.ai + '%</b></div><div><span>الوقت الوسطي</span><b>' + T.ms + ' ث</b></div><div><span>راجعتها</span><b>' + T.reviewed + (T.reviewed ? ' (' + T.ok + ' صحّ)' : '') + '</b></div></div>' +
        (function () {
          var W = weekly(S.L); if (!W.length) return '';
          return '<div data-lr-weekly style="margin-top:8px;font-size:12px;font-weight:800;background:#fff;border:1.5px solid #e5e7eb;border-radius:10px;padding:6px 8px"><div style="color:#64748b;margin-bottom:4px">📅 كلّ أسبوع</div>' +
            W.map(function (w) { return '<div data-lr-week="' + w.week + '" style="display:flex;gap:8px;flex-wrap:wrap;padding:3px 0;border-top:1px solid #f1f5f9"><span>' + w.week + '</span><span>' + w.n + ' بحوث</span><span>من أوّل اقتراح ' + w.r1 + '%</span><span>من أوّل ٣ ' + w.r3 + '%</span><span>الذكاء ' + w.ai + '%</span><span>راجعتها ' + w.reviewed + '</span></div>'; }).join('') + '</div>';
        })() +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + chip('log', '🔎 البحوث (' + S.L.length + ')', S.tab === 'log', 'data-lr-tab') + chip('pend', '🧪 بانتظار الاعتماد (' + S.P.length + ')', S.tab === 'pend', 'data-lr-tab') + '</div>' +
        (S.tab === 'log' ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">' + [['all', 'الكلّ'], ['todo', 'ما راجعتها'], ['none', 'ما انختار شي'], ['late', 'انختار متأخّر (بعد ٣)'], ['wrong', '❌ غلط']].map(function (x) { return chip(x[0], x[1], S.f === x[0], 'data-lr-f'); }).join('') + '</div>' : '') +
        '<input type="search" data-lr-q value="' + esc(S.q) + '" placeholder="🔎 بحث: منتج · موظّف · المقروء…" style="width:100%;box-sizing:border-box;margin-top:8px;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px 10px;font:inherit">' +
        (rows.length ? rows.map(S.tab === 'log' ? logRow : pendRow).join('') : '<div style="text-align:center;color:#64748b;padding:18px">ما في شي هون.</div>');
    }
    function logRow(r) {
      var rv = revOf(r), top = arr(r.top).slice(0, 5);
      return '<div class="row" data-lr-row="' + esc(r.id) + '">' + (r.thumb ? '<img src="' + esc(r.thumb) + '" alt="">' : '<img alt="">') + '<div style="flex:1;min-width:0">' +
        '<div style="font-size:12px;color:#64748b;font-weight:800">' + esc(String(r.created_at || '').slice(0, 16).replace('T', ' ')) + ' · ' + esc(r.by_name || '—') + ' · ' + esc(r.page || '') + (r.ms ? ' · ' + (Math.round(r.ms / 100) / 10) + 'ث' : '') + (r.used_ai ? ' · 🤖' : '') + '</div>' +
        (r.picked_id ? '<div style="font-weight:900;font-size:13.5px;margin-top:2px">انختار: ' + esc(r.picked_name || '') + ' <span style="color:' + (Number(r.picked_rank) <= 1 ? '#15803d' : Number(r.picked_rank) <= 3 ? '#b45309' : '#b91c1c') + '">(الترتيب ' + esc(r.picked_rank) + ')</span></div>' : '<div style="font-weight:900;font-size:13px;margin-top:2px;color:#b91c1c">ما انختار ولا شي</div>') +
        '<div class="tp">الاقتراحات: ' + top.map(function (t, i) { var on = r.picked_id && String(t.id) === String(r.picked_id); return (on ? '<i>' : '') + (i + 1) + '. ' + esc(t.name) + (on ? '</i>' : ''); }).join(' · ') + '</div>' +
        ((r.ocr || r.ai_read || r.barcode) ? '<div class="tp">المقروء: ' + esc([r.barcode, r.ai_read, r.ocr].filter(Boolean).join(' · ').slice(0, 140)) + '</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">' +
          (rv ? '<span style="font-size:12px;font-weight:900;color:' + (rv.ok ? '#15803d' : '#b91c1c') + '">' + (rv.ok ? '✅ صحّ' : '❌ غلط ⇐ الصحّ: ' + esc(rv.name || '')) + (rv.taught ? ' · 🧠 تعلّمت' : '') + (r.reviewed_by ? ' · ' + esc(r.reviewed_by) : '') + '</span>' : '') +
          (r.picked_id ? '<button type="button" data-lr-ok="' + esc(r.id) + '">✅ صحّ</button>' : '') + '<button type="button" data-lr-bad="' + esc(r.id) + '">' + (r.picked_id ? '❌ غلط — شو الصحّ؟' : '🎯 شو الصحّ؟') + '</button></div></div></div>';
    }
    function pendRow(r) {
      return '<div class="row" data-lr-p="' + esc(r.id) + '">' + (r.thumb ? '<img src="' + esc(r.thumb) + '" alt="">' : '<img alt="">') + '<div style="flex:1"><div style="font-weight:900">' + esc(r.product_name || '') + '</div>' +
        '<div class="tp">' + esc(r.by_name || '—') + ' · ' + esc(String(r.created_at || '').slice(0, 10)) + (r.names ? ' · المقروء: ' + esc(r.names) : '') + '</div>' +
        '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" data-lr-pok="' + esc(r.id) + '">✅ اعتمد</button><button type="button" data-lr-pno="' + esc(r.id) + '">❌ ارفض</button></div></div></div>';
    }
    async function load() {
      try { S.L = (await req('GET', 'gmt_lens_log?select=*&order=id.desc&limit=200')) || []; } catch (e) { S.L = []; toast('⚠️ ما قدرت اقرا سجلّ البحوث: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err'); }
      try { S.P = (await needLocal()) && GMTLensLocal.pending ? await GMTLensLocal.pending() : []; } catch (_) { S.P = []; }
      paint();
    }
    w.addEventListener('input', function (e) { if (e.target.matches('[data-lr-q]')) { S.q = e.target.value; var pos = e.target.selectionStart; paint(); var i = w.querySelector('[data-lr-q]'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (_) {} } });
    w.addEventListener('click', async function (e) {
      var t = e.target, b;
      if (t === w || t.closest('[data-lr-x]')) { w.remove(); return; }
      if ((b = t.closest('[data-lr-tab]'))) { S.tab = b.getAttribute('data-lr-tab'); paint(); return; }
      if ((b = t.closest('[data-lr-f]'))) { S.f = b.getAttribute('data-lr-f'); paint(); return; }
      var row = function (id) { return S.L.find(function (r) { return String(r.id) === String(id); }); };
      if ((b = t.closest('[data-lr-ok]'))) { var r = row(b.getAttribute('data-lr-ok')); if (!r) return;
        var v = { ok: true, id: r.picked_id, name: r.picked_name };
        try { await req('PATCH', 'gmt_lens_log?id=eq.' + encodeURIComponent(r.id), { review: JSON.stringify(v), reviewed_by: who(), reviewed_at: new Date().toISOString() }); r.review = JSON.stringify(v); r.reviewed_by = who(); audit('lens_review', r.id, 'صحّ: ' + (r.picked_name || '')); paint(); } catch (er) { toast('⚠️ ' + er.message, 'err'); } return; }
      if ((b = t.closest('[data-lr-bad]'))) { var r2 = row(b.getAttribute('data-lr-bad')); if (!r2) return;
        var p = await pickProduct(r2.picked_id ? 'العدسة اقترحت/انختار «' + (r2.picked_name || '') + '» وهو غلط.' : 'ما انختار شي بهالبحث.'); if (!p) return;
        var taught = await teach(r2, p), v2 = { ok: false, id: p.id, name: p.name, taught: !!taught };
        try { await req('PATCH', 'gmt_lens_log?id=eq.' + encodeURIComponent(r2.id), { review: JSON.stringify(v2), reviewed_by: who(), reviewed_at: new Date().toISOString() }); r2.review = JSON.stringify(v2); r2.reviewed_by = who();
          audit('lens_review', r2.id, 'غلط ⇐ الصحّ: ' + p.name + (taught ? ' · تعلّمت من الصورة' : '')); toast(taught ? '🧠 انسجّل الصحّ والعدسة تعلّمت «' + p.name + '» من نفس الصورة' : '✅ انسجّل الصحّ: ' + p.name, 'ok'); paint(); } catch (er) { toast('⚠️ ' + er.message, 'err'); } return; }
      if ((b = t.closest('[data-lr-pok],[data-lr-pno]'))) { var ok = b.hasAttribute('data-lr-pok'), id = b.getAttribute(ok ? 'data-lr-pok' : 'data-lr-pno');
        try { if (await GMTLensLocal.review(id, ok, who())) { S.P = S.P.filter(function (x) { return String(x.id) !== String(id); }); try { g.GMTAudit && GMTAudit.log({ action: 'lens_sample_review', entity: 'gmt_lens_samples', entityId: String(id), newValue: ok ? 'اعتماد' : 'رفض', sovereign: false }); } catch (_) {} paint(); toast(ok ? '✅ اعتمدت' : '❌ انرفضت', 'ok'); } } catch (er) { toast('⚠️ ' + er.message, 'err'); } }
    });
    load();
    return w;
  }
  g.GMTLensReview = { open: open, stats: stats, weekly: weekly, revOf: revOf };
})(typeof window !== 'undefined' ? window : globalThis);
