/* ═══════════════════════════════════════════════════════════════════════════
   gmt-fx.js — سعر الصرف المركزي (ACC-D14 · طلب المالك seq 2056–2064: «سعر مركزي واحد تديره الإدارة»)
   • المصدر الوحيد: جدول gmt_fx_rates (آخر سعر «معتمد») عبر gmt_fx_current() — بدل الرقم الثابت 140 بالكود.
   • يضبط window.GMT_DEFAULT_RATE = السعر المعتمد (من الكاش فوراً، ثمّ من القاعدة) ⇒ كلّ الأماكن اللي كانت تقرأ 140
     صارت تقرأ السعر المركزي بلا تعديل عليها. البذرة = 140 ⇒ ما تغيّر ولا رقم لحدّ ما الأدمن يعتمد سعراً جديداً.
   • لوحة «💵 الليرة الآن» (أدمن): السعر المعتمد · الاقتراح المعلّق (خام ⇒ مقترح = تقريب لأعلى لأقرب ٥) ·
     اعتمد / اعتمد رقماً آخر / أبقِ الحالي · إدخال سعر السوق يدوياً · سجلّ الاعتماد. الكتابة فقط عبر دوالّ الخادم.
   • ما بيغيّر أيّ فاتورة أو قيد قديم: العمليات بتحفظ سعرها لحظة التأكيد (exchange_rate) متل قبل.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTFx) return;
  var doc = g.document, K = 'gmt_fx_rate_v1', MIN = 50, MAX = 1000, state = { rate: null, at: null, by: null, pending: null };
  function ok(n) { n = Number(n); return n >= MIN && n <= MAX ? n : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function apply(r, src) {
    r = ok(r); if (!r) return;
    var old = state.rate; state.rate = r; g.GMT_DEFAULT_RATE = r;
    if (old !== r) { try { doc.dispatchEvent(new CustomEvent('gmt-fx-change', { detail: { rate: r, old: old, src: src } })); } catch (_) {} }
  }
  /* ١) فوراً من الكاش (قبل سكربتات الصفحة) */
  try { var c = JSON.parse(localStorage.getItem(K) || 'null'); if (c && ok(c.rate)) { apply(c.rate, 'cache'); state.at = c.at; state.by = c.by; } } catch (_) {}

  function db() { var D = g.GMT_DB && g.GMT_DB.MAIN; return (D && D.url) ? D : null; }
  async function call(path, body) {
    var D = db(); if (!D) throw new Error('لا اتصال بالقاعدة');
    var r = await fetch(D.url + '/rest/v1/' + path, { method: body ? 'POST' : 'GET', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  /* ٢) من القاعدة */
  async function load() {
    var rows = await call('gmt_fx_rates?select=id,status,raw,raw_buy,raw_sell,proposed,approved,source,market,fetched_at,decided_by,decided_at&status=in.(approved,proposed)&order=id.desc&limit=20');
    var a = (rows || []).filter(function (x) { return x.status === 'approved'; }).sort(function (x, y) { return String(y.decided_at).localeCompare(String(x.decided_at)) || y.id - x.id; })[0];
    state.pending = (rows || []).filter(function (x) { return x.status === 'proposed'; })[0] || null;
    if (a && ok(a.approved)) {
      apply(Number(a.approved), 'db'); state.at = a.decided_at; state.by = a.decided_by;
      try { localStorage.setItem(K, JSON.stringify({ rate: Number(a.approved), at: a.decided_at, by: a.decided_by })); } catch (_) {}
    }
    paintChip(); return state;
  }
  var ready = (function () { return new Promise(function (res) { function go() { load().then(res, function () { res(state); }); } if (db()) go(); else setTimeout(go, 400); }); })();

  function who() { try { return (g.GMTRole && g.GMTRole.name && g.GMTRole.name()) || ''; } catch (_) { return ''; } }
  function isAdmin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function when(t) { try { return t ? new Date(t).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; } catch (_) { return String(t || '—'); } }
  function ask() { return g.GMTAsk || { prompt: function (m) { return Promise.resolve(g.prompt(m)); }, confirm: function (m) { return Promise.resolve(g.confirm(m)); } }; }
  function toast(m, k) { try { if (typeof g.showToast === 'function') g.showToast(m, k || 'ok'); } catch (_) {} }
  function parseNum(s) { s = String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[٫,]/g, '.').replace(/[^\d.]/g, ''); return Number(s); }

  /* ── لوحة «💵 الليرة الآن» ── */
  var M = null;
  async function panelHTML() {
    await load().catch(function () {});
    var log = []; try { log = await call('gmt_fx_log?select=at,actor,action,old_rate,new_rate,detail&order=id.desc&limit=15') || []; } catch (_) {}
    var p = state.pending, A = { approve: '✅ اعتماد', keep: '⏸️ إبقاء', propose: '📥 اقتراح', seed: '🌱 بداية' };
    return '<div data-fx-panel style="direction:rtl">' +
      '<div style="text-align:center;padding:12px;background:#0f1219;color:#fff;border-radius:14px;border-bottom:3px solid #D5001C">' +
        '<div style="font-size:12px;opacity:.8;font-weight:700">السعر المعتمد بالنظام (ليرة جديدة)</div>' +
        '<div data-fx-rate style="font-size:30px;font-weight:900">1$ = ' + esc(state.rate || '—') + ' ل.س</div>' +
        '<div style="font-size:11px;opacity:.8">اعتمده ' + esc(state.by || '—') + ' · ' + esc(when(state.at)) + '</div></div>' +
      (p ? '<div data-fx-pending style="margin-top:10px;padding:10px;border:2px solid #f59e0b;background:#fffbeb;border-radius:12px">' +
          '<div style="font-weight:900">🔔 سعر جديد بانتظار قرارك</div>' +
          '<div style="font-size:13px;margin-top:4px">سعر السوق: <b>' + esc(p.raw) + '</b>' + (p.raw_buy || p.raw_sell ? ' (شراء ' + esc(p.raw_buy || '—') + ' · مبيع ' + esc(p.raw_sell || '—') + ')' : '') +
          ' ⇐ المقترح (لأعلى لأقرب ٥): <b style="font-size:16px">' + esc(p.proposed) + '</b></div>' +
          '<div style="font-size:11px;color:#64748b">المصدر: ' + esc(p.source === 'sp-today' ? 'SP-Today' : 'إدخال يدوي') + ' · ' + esc(when(p.fetched_at)) + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
            '<button type="button" data-fx-approve="' + p.id + '" style="flex:1;min-height:38px;border:0;border-radius:10px;background:#16a34a;color:#fff;font-weight:900;font-family:inherit;cursor:pointer">✅ اعتمد ' + esc(p.proposed) + '</button>' +
            '<button type="button" data-fx-other="' + p.id + '" style="min-height:38px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-weight:800;font-family:inherit;cursor:pointer;padding:0 10px">✏️ رقم آخر</button>' +
            '<button type="button" data-fx-keep="' + p.id + '" style="min-height:38px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-weight:800;font-family:inherit;cursor:pointer;padding:0 10px">⏸️ أبقِ ' + esc(state.rate) + '</button></div>' +
          '<div style="font-size:11px;color:#92400e;margin-top:6px">الاعتماد بيغيّر سعر العرض والحساب للعمليات الجديدة فقط — الفواتير والقيود القديمة محفوظة بسعرها.</div></div>'
        : '<div style="margin-top:10px;font-size:12px;color:#64748b;font-weight:700">ما في سعر جديد بانتظار القرار.</div>') +
      '<button type="button" data-fx-manual style="margin-top:10px;width:100%;min-height:38px;border:1px dashed #94a3b8;border-radius:10px;background:#f8fafc;font-weight:800;font-family:inherit;cursor:pointer">➕ أدخل سعر السوق يدوياً</button>' +
      '<div style="margin-top:6px;font-size:11px;color:#64748b">الجلب التلقائي من SP-Today (مرّتين بيوم الدوام): بانتظار مفتاح الـAPI — بينحفظ بأسرار الخادم فقط.</div>' +
      '<div style="margin-top:12px;font-weight:900;font-size:13px">🧾 سجلّ سعر الصرف</div>' +
      '<div data-fx-log style="font-size:12px">' + (log.length ? log.map(function (l) {
        return '<div style="display:flex;gap:6px;border-top:1px solid #f1f5f9;padding:5px 0"><span style="min-width:70px;font-weight:800">' + (A[l.action] || esc(l.action)) + '</span><span style="flex:1">' +
          (l.old_rate != null && l.new_rate != null && l.old_rate !== l.new_rate ? esc(l.old_rate) + ' ⇐ <b>' + esc(l.new_rate) + '</b>' : '<b>' + esc(l.new_rate != null ? l.new_rate : '—') + '</b>') +
          (l.actor ? ' · ' + esc(l.actor) : '') + '</span><span style="color:#64748b">' + esc(when(l.at)) + '</span></div>';
      }).join('') : '<div style="color:#64748b">لا حركات بعد.</div>') + '</div></div>';
  }
  async function refresh() { if (M) M.setBody(await panelHTML()); paintChip(); }
  async function decide(id, action, rate) {
    var actor = who(); if (!actor) { actor = String((await ask().prompt('اسمك (للسجلّ):', { title: '💵 الليرة الآن' })) || '').trim(); if (!actor) return; }
    try { var r = await call('rpc/gmt_fx_decide', { p_id: Number(id), p_action: action, p_actor: actor, p_rate: rate == null ? null : rate }); toast(action === 'approve' ? '✅ صار السعر المعتمد ' + r : '⏸️ بقي السعر ' + r); }
    catch (e) { toast('تعذّر: ' + e.message, 'error'); }
    await refresh();
  }
  async function openPanel() {
    if (!isAdmin()) { toast('للإدارة فقط', 'warn'); return; }
    if (!g.GMTModal) { toast('مكوّن النوافذ ما تحمّل', 'error'); return; }
    M = g.GMTModal.open({ title: '💵 الليرة الآن', body: '<div style="padding:16px;color:#64748b">جارٍ التحميل…</div>', size: 'md', id: 'gmt-fx-panel', onClose: function () { M = null; }, footer: [{ text: 'إغلاق', kind: 'ghost' }] });
    M.el.setAttribute('data-gmt-modal', 'static');
    M.body.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-fx-approve')) {
        var p = state.pending; if (!p) return;
        if (await ask().confirm('اعتماد السعر ' + p.proposed + ' ل.س بدل ' + state.rate + '؟\nبيطبَّق على العمليات الجديدة فقط.', { title: '✅ اعتماد سعر الصرف' })) decide(p.id, 'approve');
      } else if (t.hasAttribute('data-fx-keep')) { decide(t.getAttribute('data-fx-keep'), 'keep'); }
      else if (t.hasAttribute('data-fx-other')) {
        var v = ok(parseNum(await ask().prompt('السعر اللي بدّك تعتمده (ليرة جديدة لكلّ دولار، بين ' + MIN + ' و' + MAX + '):', { title: '✏️ اعتماد رقم آخر' })));
        if (!v) { toast('رقم غير منطقي — بالليرة الجديدة (مثلاً 145)', 'warn'); return; }
        decide(t.getAttribute('data-fx-other'), 'approve', v);
      } else if (t.hasAttribute('data-fx-manual')) {
        var raw = ok(parseNum(await ask().prompt('سعر السوق الحالي (ليرة جديدة لكلّ دولار — مثلاً 147):', { title: '➕ سعر السوق' })));
        if (!raw) { toast('رقم غير منطقي — بالليرة الجديدة بين ' + MIN + ' و' + MAX, 'warn'); return; }
        try { await call('rpc/gmt_fx_propose', { p_raw: raw, p_source: 'manual', p_actor: who() || null }); } catch (e2) { toast('تعذّر: ' + e2.message, 'error'); }
        await refresh();
      }
    });
    await refresh();
  }

  /* ── شارة الرئيسية (أدمن): «💵 140 ل.س» + نقطة لما في سعر معلّق ── */
  var chip = null;
  function paintChip() {
    if (!chip) return;
    chip.innerHTML = '💵 ' + esc(state.rate || '—') + ' ل.س' + (state.pending ? ' <span data-fx-dot style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#f59e0b;margin-inline-start:4px"></span>' : '');
    chip.title = state.pending ? 'سعر جديد بانتظار قرارك: ' + state.pending.proposed : 'سعر الصرف المعتمد — اكبس للتفاصيل';
  }
  function mountChip() {
    if (chip || !doc.body || !isAdmin() || !/(^|\/)(home\.html)?$/.test(location.pathname.replace(/index\.html$/, 'home.html'))) return;
    chip = doc.createElement('button'); chip.type = 'button'; chip.id = 'gmt-fx-chip'; chip.setAttribute('data-keep-fab', '1');
    chip.style.cssText = 'position:fixed;bottom:60px;left:14px;z-index:9000;display:inline-flex;align-items:center;border:0;border-radius:999px;background:#fff;color:#0f1219;padding:7px 12px;font-weight:900;font-size:12.5px;box-shadow:0 4px 14px rgba(0,0,0,.22);cursor:pointer;font-family:inherit;border:1px solid #e2e8f0';
    chip.addEventListener('click', openPanel); doc.body.appendChild(chip); paintChip();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { setTimeout(mountChip, 700); }); else setTimeout(mountChip, 700);

  g.GMTFx = { rate: function () { return state.rate || g.GMT_DEFAULT_RATE || 140; }, state: function () { return state; }, ready: ready, load: load, openPanel: openPanel, MIN: MIN, MAX: MAX, _parse: parseNum };
})(window);
