/* ═══════════════════════════════════════════════════════════════════════════
   gmt-unmet.js — GMTUnmet «زبون طلب شي ما عنا ياه» (CRIT-F05 · المالك seq 2457: «ايضا يسجل طلبات زبائن ما لا نملكه»)
   نافذة صغيرة للموظّف (نقطة البيع أو أيّ صفحة) ⇒ بتنزل بنفس قائمة الإدارة «طلبات_غير_متوفرة.html» — بلا جدول جديد (gmt_audit · unmet_demand).
     GMTUnmet.open({ term, branch, branchName, onSaved })     زرّ بقائمة الأدوات أو عند «لا نتائج» (term = كلمة البحث)
     GMTUnmet.save({ term, qty, kind:'none|out', note, branch, branchName }) ⇒ true/false
   ⛔ بلا اسم زبون ولا رقمه: gmt_audit بيقرأه كلّ مين فاتح النظام ⇒ أيّ رقم هاتف بينكتب بالغلط بينشال قبل الحفظ.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTUnmet) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function latin(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  /* نفس مفتاح «طلبات_غير_متوفرة.html» ⇒ نفس الصنف بيتجمّع ولو انكتب من أكتر من مكان */
  function key(s) {
    return String(s || '').toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^a-z0-9ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function clean(s, n) { return latin(s).replace(/(?:\+|\b00|\b0)[\d\s\-()]{7,}\d/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function save(o) {
    o = o || {}; var term = clean(o.term, 100), k = key(term); if (k.length < 2 || !g.GMTOpLog) return false;
    var kind = o.kind === 'out' ? 'out' : 'none', qty = Math.min(9999, Math.max(1, Math.floor(Number(latin(o.qty)) || 1))), note = clean(o.note, 200);
    var ok = g.GMTOpLog.log({ action: 'unmet_demand', entity: 'demand', entityName: term, entityId: k, field: kind,
      newValue: { k: k, kind: kind, src: 'staff', msg: note, qty: qty, branch: o.branch || '', branch_name: o.branchName || '' }, meta: { kind: kind } });
    try { var p = g.GMTOpLog.flush && g.GMTOpLog.flush(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
    return ok !== false;
  }
  function open(o) {
    o = o || {}; if (!g.GMTModal) return null;
    var css = 'width:100%;box-sizing:border-box;min-height:44px;border:1px solid #d5dae3;border-radius:12px;padding:9px 12px;font:inherit;font-size:16px;background:#fff;color:#0f172a',
        lb = 'display:block;font-weight:800;font-size:13px;margin:12px 0 5px;color:#334155';
    var m = g.GMTModal.open({ id: 'gmt-unmet', size: 'sm', title: 'زبون طلب شي ما عنا ياه',
      body: '<label style="' + lb + ';margin-top:0" for="um-t">شو طلب؟</label><input id="um-t" autocomplete="off" maxlength="100" style="' + css + '" value="' + esc(clean(o.term, 100)) + '" placeholder="مثال: عدسة سيغما 18-35 كانون">' +
        '<div style="display:flex;gap:10px"><div style="flex:1"><label style="' + lb + '" for="um-q">كم قطعة؟</label><input id="um-q" inputmode="numeric" style="' + css + '" value="1"></div>' +
        '<div style="flex:2"><label style="' + lb + '" for="um-k">ليش ما بعناه؟</label><select id="um-k" style="' + css + '"><option value="none">ما منجيبه أصلاً</option><option value="out"' + (o.kind === 'out' ? ' selected' : '') + '>منجيبه بس خلصان</option></select></div></div>' +
        '<label style="' + lb + '" for="um-n">ملاحظة (اختياري)</label><input id="um-n" maxlength="200" style="' + css + '" placeholder="اللون · المقاس · قدّيش بيدفع">' +
        '<div id="um-e" role="status" style="min-height:20px;margin-top:8px;font-size:12.5px;font-weight:700;color:#5b6472">بيوصل للإدارة بقائمة «ما يطلبه الزبائن». لا تكتب رقم الزبون.</div>',
      footer: [{ text: 'سجّل الطلب', kind: 'primary', keepOpen: true, onClick: go }, { text: 'إلغاء', kind: 'ghost' }] });
    var q = function (id) { return m.body.querySelector('#' + id); };
    function go() {
      var rec = { term: q('um-t').value, qty: q('um-q').value, kind: q('um-k').value, note: q('um-n').value, branch: o.branch, branchName: o.branchName };
      function bad(t) { var e = q('um-e'); e.textContent = t; e.style.color = '#b91c1c'; }
      if (key(clean(rec.term, 100)).length < 2) { bad('اكتب اسم المنتج أوّل.'); q('um-t').focus(); return; }
      if (!save(rec)) { bad('ما انحفظ. حدّث الصفحة وجرّب مرّة تانية.'); return; }
      m.close('saved');
      try { if (typeof g.showToast === 'function') g.showToast('انكتب الطلب ووصل للإدارة'); } catch (_) {}
      try { if (typeof o.onSaved === 'function') o.onSaved(rec); } catch (_) {}
    }
    m.body.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); go(); } });
    return m;
  }
  g.GMTUnmet = { open: open, save: save, key: key, clean: clean };
})(window);
