/* ═══════════════════════════════════════════════════════════════════════════
   gmt-undo.js — GMTUndoCore: تراجع/إعادة موحّد + Ctrl/⌘+Z/Y + لوحة (SH-D05a · الدراسة docs/studies/SH-D05.md)
   مكوّن فقط — الاسم العامّ `GMTUndo` مستعمل حالياً بـorders/inventory ⇒ هون `GMTUndoCore` لحدّ المرحلة ب (ترحيل orders).
     GMTUndoCore.register(scope, { label, undo():Promise, redo():Promise, risky, summary() })  ⇐ يسجّل عمليّة (يبقى آخر ١٥ بكلّ scope)
     GMTUndoCore.undo(scope?) · .redo(scope?) · .list(scope) · .panel(scope?) · .clear(scope) · .bindKeys(scopeFn)
   • risky ⇒ GMTAsk.confirm بـsummary() قبل التنفيذ · فشل undo()/redo() ⇒ رسالة «ما قدرت أرجّع: …» والسطر يبقى بالكومة
   • الاختصارات ما بتشتغل داخل input/textarea/select/contenteditable (تراجع النصّ الأصلي)
   • الكومة بالذاكرة + نسخة وصفيّة (label/at) بـlocalStorage gmt_undo_<scope>_v1 (بلا دوالّ) لعرض آخر العمليّات
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTUndoCore) return;
  var MAX = 15, S = {};   /* scope → { undo:[…], redo:[…] } */
  function st(sc) { sc = sc || 'default'; return S[sc] || (S[sc] = { undo: [], redo: [] }); }
  function persist(sc) { try { localStorage.setItem('gmt_undo_' + sc + '_v1', JSON.stringify(st(sc).undo.map(function (e) { return { label: e.label, at: e.at }; }))); } catch (_) {} }
  function say(m) { try { if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(m); else if (g.GMTAsk && g.GMTAsk.alert) g.GMTAsk.alert(m); } catch (_) {} }
  function register(scope, e) {
    var s = st(scope); e = e || {};
    s.undo.push({ label: e.label || 'عملية', undo: e.undo, redo: e.redo, risky: !!e.risky, summary: e.summary, at: Date.now() });
    if (s.undo.length > MAX) s.undo.shift(); s.redo.length = 0; persist(scope);
    return s.undo.length;
  }
  async function confirmRisky(e) { if (!e.risky) return true; try { return !!(g.GMTAsk && await g.GMTAsk.confirm(typeof e.summary === 'function' ? e.summary() : (e.summary || e.label), { title: 'تراجع عن عملية حسّاسة', danger: true })); } catch (_) { return false; } }
  async function run(scope, dir) {
    var s = st(scope), from = dir === 'undo' ? s.undo : s.redo, to = dir === 'undo' ? s.redo : s.undo, e = from[from.length - 1];
    if (!e) return { ok: false, reason: 'empty' };
    if (typeof e[dir] !== 'function') return { ok: false, reason: 'no_fn' };
    if (!(await confirmRisky(e))) return { ok: false, reason: 'cancel' };
    try { await e[dir](); } catch (er) { say('ما قدرت أرجّع: ' + (er && er.message || er)); return { ok: false, reason: 'fail', error: String(er && er.message || er) }; }
    from.pop(); to.push(e); persist(scope);
    return { ok: true, label: e.label };
  }
  function list(scope) { var s = st(scope); return { undo: s.undo.map(function (e) { return { label: e.label, at: e.at, risky: e.risky }; }), redo: s.redo.map(function (e) { return { label: e.label, at: e.at }; }) }; }
  function clear(scope) { S[scope || 'default'] = { undo: [], redo: [] }; persist(scope || 'default'); }
  function panel(scope) {
    var L = list(scope), w = document.createElement('div'); w.setAttribute('data-gmt-modal', ''); w.id = 'gmt-undo-panel';
    w.style.cssText = 'position:fixed;inset:0;z-index:2147483200;background:rgba(15,18,25,.5);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:inherit';
    w.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:420px;width:100%;padding:14px"><div style="display:flex;align-items:center"><b style="flex:1">↶ آخر العمليات</b><button type="button" data-x style="border:0;background:#f1f5f9;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer">✕ إغلاق</button></div>' +
      (L.undo.length ? L.undo.slice().reverse().map(function (e, i) { return '<div style="padding:8px 0;border-top:1px solid #eef0f3;display:flex;gap:8px;align-items:center"><span style="flex:1">' + String(e.label).replace(/</g, '&lt;') + (e.risky ? ' ⚠️' : '') + '</span>' + (i === 0 ? '<button type="button" data-undo style="border:0;background:#D5001C;color:#fff;border-radius:9px;padding:5px 10px;font:inherit;cursor:pointer">↶ تراجع</button>' : '') + '</div>'; }).join('') : '<div style="padding:14px;text-align:center;color:#64748b">ما في عمليات للتراجع</div>') + '</div>';
    w._gmtClose = function () { w.remove(); };
    w.addEventListener('click', function (ev) { if (ev.target === w || ev.target.closest('[data-x]')) { w.remove(); return; } if (ev.target.closest('[data-undo]')) { run(scope, 'undo').then(function () { w.remove(); }); } });
    document.body.appendChild(w); return w;
  }
  var keysBound = false;
  function bindKeys(scopeFn) {
    if (keysBound) return; keysBound = true;
    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return; var k = (e.key || '').toLowerCase(), t = e.target || {};
      if (/^(input|textarea|select)$/i.test(t.tagName || '') || t.isContentEditable) return;
      var sc = typeof scopeFn === 'function' ? scopeFn() : undefined;
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); run(sc, 'undo'); }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); run(sc, 'redo'); }
    });
  }
  g.GMTUndoCore = { register: register, undo: function (sc) { return run(sc, 'undo'); }, redo: function (sc) { return run(sc, 'redo'); }, list: list, clear: clear, panel: panel, bindKeys: bindKeys, MAX: MAX };
})(window);
