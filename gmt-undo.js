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
  var MAX = 15, S = {}, EXT = {};   /* scope → { undo:[…], redo:[…] } · EXT: محوّلات المخازن الخارجية */
  function st(sc) { sc = sc || 'default'; return S[sc] || (S[sc] = { undo: [], redo: [] }); }
  function persist(sc) { try { localStorage.setItem('gmt_undo_' + sc + '_v1', JSON.stringify(st(sc).undo.map(function (e) { return { label: e.label, at: e.at }; }))); } catch (_) {} }
  function say(m) { try { if (g.GMTUI && g.GMTUI.toast) g.GMTUI.toast(m); else if (typeof g.showToast === 'function') g.showToast(m, 'ok'); else if (g.GMTAsk && g.GMTAsk.alert) g.GMTAsk.alert(m); } catch (_) {} }
  function register(scope, e) {
    var s = st(scope); e = e || {};
    s.undo.push({ label: e.label || 'عملية', undo: e.undo, redo: e.redo, risky: !!e.risky, summary: e.summary, at: Date.now() });
    if (s.undo.length > MAX) s.undo.shift(); s.redo.length = 0; persist(scope);
    return s.undo.length;
  }
  async function confirmRisky(e) { if (!e.risky) return true; try { return !!(g.GMTAsk && await g.GMTAsk.confirm(typeof e.summary === 'function' ? e.summary() : (e.summary || e.label), { title: 'تراجع عن عملية حسّاسة', danger: true })); } catch (_) { return false; } }
  async function run(scope, dir) {
    if (EXT[scope || 'default']) {   /* مخزن خارجي (محوّل attach): هو بيتولّى التخزين والتأكيد والتحذيرات — المكوّن بيوحّد الواجهة/الاختصارات/القائمة بس */
      try { var rr = await EXT[scope || 'default'][dir](); return rr && rr.ok === false ? { ok: false, reason: 'cancel', msg: rr.msg } : { ok: true, label: rr && rr.msg, msg: rr && rr.msg }; }
      catch (er) { say('ما قدرت أرجّع: ' + (er && er.message || er)); return { ok: false, reason: 'fail', error: String(er && er.message || er) }; }
    }
    var s = st(scope), from = dir === 'undo' ? s.undo : s.redo, to = dir === 'undo' ? s.redo : s.undo, e = from[from.length - 1];
    if (!e) return { ok: false, reason: 'empty' };
    if (typeof e[dir] !== 'function') return { ok: false, reason: 'no_fn' };
    if (!(await confirmRisky(e))) return { ok: false, reason: 'cancel' };
    try { await e[dir](); } catch (er) { if (typeof e.onFail === 'function') { try { e.onFail(er); } catch (_) {} } else say('ما قدرت أرجّع: ' + (er && er.message || er)); return { ok: false, reason: 'fail', error: String(er && er.message || er) }; }
    from.pop(); to.push(e); persist(scope);
    return { ok: true, label: e.label };
  }
  /* (SH-D05b) محوّل لمخزن قائم (مثل الأوردرات: كومة محفوظة بـlocalStorage + تأكيد مبالغ/حالة + دمج الكتابات المتتالية):
     attach(scope, { undo():Promise<{ok,msg}>, redo():Promise<{ok,msg}>, list():{undo:[{label,at,risky}],redo:[…]} }) — ما بيخزّن ولا بيأكّد لحاله */
  function attach(scope, adapter) { if (adapter && typeof adapter.undo === 'function' && typeof adapter.redo === 'function' && typeof adapter.list === 'function') EXT[scope || 'default'] = adapter; return !!EXT[scope || 'default']; }
  function list(scope) { if (EXT[scope || 'default']) { try { var x = EXT[scope || 'default'].list() || {}; return { undo: x.undo || [], redo: x.redo || [] }; } catch (_) { return { undo: [], redo: [] }; } } var s = st(scope); return { undo: s.undo.map(function (e) { return { label: e.label, at: e.at, risky: e.risky }; }), redo: s.redo.map(function (e) { return { label: e.label, at: e.at }; }) }; }
  function clear(scope) { if (EXT[scope || 'default']) return; S[scope || 'default'] = { undo: [], redo: [] }; persist(scope || 'default'); }
  function panel(scope) {
var _gmtM_SH_D04j_15 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-undo-panel' });
    var L = list(scope), w = _gmtM_SH_D04j_15.el; w.setAttribute('data-gmt-modal', ''); w.id = 'gmt-undo-panel';
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04j_15.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:420px;width:100%;padding:14px"><div style="display:flex;align-items:center"><b style="flex:1">↶ آخر العمليات</b><button type="button" data-x style="border:0;background:#f1f5f9;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer">✕ إغلاق</button></div>' +
      (L.undo.length ? L.undo.slice().reverse().map(function (e, i) { return '<div style="padding:8px 0;border-top:1px solid #eef0f3;display:flex;gap:8px;align-items:center"><span style="flex:1">' + String(e.label).replace(/</g, '&lt;') + (e.risky ? ' ⚠️' : '') + '</span>' + (i === 0 ? '<button type="button" data-undo style="border:0;background:#D5001C;color:#fff;border-radius:9px;padding:5px 10px;font:inherit;cursor:pointer">↶ تراجع</button>' : '') + '</div>'; }).join('') : '<div style="padding:14px;text-align:center;color:#64748b">ما في عمليات للتراجع</div>') + '</div>';
    w._gmtClose = function () { _gmtM_SH_D04j_15.close(); };
    w.addEventListener('click', function (ev) { if (ev.target === w || ev.target.closest('[data-x]')) { _gmtM_SH_D04j_15.close(); return; } if (ev.target.closest('[data-undo]')) { run(scope, 'undo').then(function () { _gmtM_SH_D04j_15.close(); }); } });
     return w;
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
  /* ── (ADMIN-F03c · SH-F08) «نفّذ فوراً + ↶ تراجع ١٠ث» بدل نافذة التأكيد للعمليات غير الخطرة والقابلة للعكس ──
     act(scope, { label, run():Promise, undo():Promise }, { seconds:10 }): يشغّل run **فوراً** (إن فشل ⇒ يرمي والمستدعي بيعالج وما بيتسجّل شي)،
     بعدها بيسجّل الخطوة بالكومة (Ctrl+Z والقائمة بيشتغلوا بعد انتهاء الشريط) وبيعرض شريط «↶ تراجع (n)» ١٠ث.
     العمليات المالية/الإبطال/اللي ما بتنعكس بتضلّ تأكيداً (قرار a55) — ما تستعملها هون. */
  var _bar = null, _barT = null;
  function hideBar() { if (_barT) { clearInterval(_barT); _barT = null; } if (_bar && _bar.parentNode) _bar.parentNode.removeChild(_bar); _bar = null; }
  function showBar(label, sec, onUndo) {
    if (typeof document === 'undefined' || !document.body) return;
    hideBar();
    var d = document.createElement('div'); d.setAttribute('role', 'status'); d.setAttribute('data-gmt-undo-bar', '1');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147483600;max-width:520px;margin:0 auto;display:flex;align-items:center;gap:10px;background:#111827;color:#fff;border-radius:14px;padding:11px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:700 13.5px/1.4 Tahoma,sans-serif;direction:rtl';
    var t = document.createElement('span'); t.style.cssText = 'flex:1;min-width:0;overflow-wrap:anywhere'; t.textContent = '✅ ' + label;
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-u', '1'); b.style.cssText = 'border:0;background:#fff;color:#111827;border-radius:10px;padding:7px 12px;font:800 13px Tahoma,sans-serif;cursor:pointer;white-space:nowrap';
    var left = sec; b.textContent = '↶ تراجع (' + left + ')';
    b.onclick = function () { hideBar(); Promise.resolve(onUndo()).then(function (r) { if (r && r.ok) say('↶ تراجعتَ عن: ' + label); }); };
    d.appendChild(t); d.appendChild(b); document.body.appendChild(d); _bar = d;
    _barT = setInterval(function () { left--; if (left <= 0) hideBar(); else b.textContent = '↶ تراجع (' + left + ')'; }, 1000);
  }
  async function undoEntry(scope, entry) {
    var s = st(scope), i = s.undo.indexOf(entry);
    if (i < 0) return { ok: false, reason: 'gone' };
    if (i === s.undo.length - 1) return run(scope, 'undo');
    try { await entry.undo(); } catch (er) { if (typeof entry.onFail === 'function') { try { entry.onFail(er); } catch (_) {} } else say('ما قدرت أرجّع: ' + (er && er.message || er)); return { ok: false, reason: 'fail' }; }
    s.undo.splice(i, 1); persist(scope); return { ok: true, label: entry.label };
  }
  /* offer: العملية **انعملت أصلاً** بكود المستدعي — بنسجّل تراجعها بس (+ شريط ١٠ث إلا لو bar:false والمستدعي عنده واجهته).
     e: { label, undo, redo?, onFail?(err) } · o: { seconds, bar, say } — بيرجّع الـentry (لـundoEntry) */
  function offer(scope, e, o) {
    o = o || {}; var sec = o.seconds || 10;
    var s = st(scope), entry = { label: e.label || 'عملية', undo: e.undo, redo: e.redo, onFail: e.onFail, risky: false, at: Date.now() };
    s.undo.push(entry); if (s.undo.length > MAX) s.undo.shift(); s.redo.length = 0; persist(scope);
    if (o.bar !== false) showBar(entry.label, sec, function () { return undoEntry(scope, entry); });
    return entry;
  }
  async function act(scope, e, o) {
    await e.run();   /* يرمي عند الفشل ⇒ ما بيتسجّل */
    return offer(scope, e, o);
  }
  g.GMTUndoCore = { register: register, attach: attach, act: act, offer: offer, undoEntry: undoEntry, hideBar: hideBar, undo: function (sc) { return run(sc, 'undo'); }, redo: function (sc) { return run(sc, 'redo'); }, list: list, clear: clear, panel: panel, bindKeys: bindKeys, MAX: MAX };
})(window);
