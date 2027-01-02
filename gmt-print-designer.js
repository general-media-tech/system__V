/* ═══════════════════════════════════════════════════════════════════════════
   gmt-print-designer.js — محرّر تصميم الملصقات المرئي (PRT-F21 · PROMPT 2 · المالك seq 2211)
   GMTTpl.openDesigner([templateId]) — سحب/تغيير حجم/طبقات/محاذاة/تجميع · مسطرة وشبكة مم · معاينة (ملصق · مجموعة · رول متّصل) · طباعة عيّنة حقيقية
   المنطقة الوسطى = نفس صورة الطباعة (renderTemplate) وفوقها صناديق التحديد — فلا فرق بين ما تراه وما يُطبع.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var T = global.GMTTpl; if (!T || T.openDesigner) return;
  var doc = global.document;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var CSS = '#gmt-dsg,#gmt-dsg *{box-sizing:border-box}#gmt-dsg{font-family:inherit;font-size:12px}' +
    '#gmt-dsg .bt{border:0;border-radius:8px;padding:6px 9px;font:inherit;font-weight:800;font-size:12px;cursor:pointer;background:#e2e8f0;color:#0f172a;white-space:nowrap}#gmt-dsg .bt.p{background:#D5001C;color:#fff}#gmt-dsg .bt.g{background:#16a34a;color:#fff}#gmt-dsg .bt.r{background:#fee2e2;color:#b91c1c}#gmt-dsg .bt.on{background:#0f172a;color:#fff}#gmt-dsg .bt:disabled{opacity:.4}' +
    '#gmt-dsg input,#gmt-dsg select,#gmt-dsg textarea{font:inherit;padding:5px;border:1px solid #cbd5e1;border-radius:7px;min-width:0;max-width:100%}#gmt-dsg label{display:flex;flex-direction:column;gap:2px;font-size:11px;font-weight:700;color:#475569;min-width:0}' +
    '#gmt-dsg .row{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;margin:5px 0}#gmt-dsg .nt{font-size:11px;color:#64748b;line-height:1.5}#gmt-dsg .bad{color:#b91c1c;font-weight:800}#gmt-dsg .warn{color:#b45309;font-weight:700}#gmt-dsg .good{color:#0f766e;font-weight:800}' +
    '#gmt-dsg .ws{background:#e5e7eb;overflow:auto;padding:26px 14px 14px 26px;position:relative;flex:1 1 auto;min-height:220px;-webkit-overflow-scrolling:touch}#gmt-dsg .pg{position:relative;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.25);margin:0 auto;direction:ltr}' +
    '#gmt-dsg .pg canvas{display:block;width:100%;height:100%;image-rendering:pixelated}#gmt-dsg .box{position:absolute;border:1px dashed rgba(2,132,199,.55);cursor:move;touch-action:none}#gmt-dsg .box.sel{border:2px solid #D5001C;background:rgba(213,0,28,.06)}#gmt-dsg .box.hid{opacity:.35}' +
    '#gmt-dsg .hd{position:absolute;width:12px;height:12px;background:#D5001C;border:2px solid #fff;border-radius:3px;right:-7px;bottom:-7px;cursor:nwse-resize;touch-action:none}' +
    '#gmt-dsg .guide{position:absolute;background:#0ea5e9;pointer-events:none}#gmt-dsg .rl{position:absolute;background:#f8fafc;color:#64748b;font-size:9px;direction:ltr}' +
    '#gmt-dsg .lay{display:flex;gap:4px;align-items:center;padding:3px 5px;border:1px solid #e5e7eb;border-radius:7px;margin:2px 0;font-size:11px;cursor:pointer}#gmt-dsg .lay.sel{background:#fee2e2;border-color:#D5001C}';
  var TYPES = { text: 'نصّ', barcode: 'باركود', qr: 'QR', image: 'صورة/شعار', line: 'خطّ', rect: 'مستطيل' };

  function openDesigner(id, back) {   /* back = تصميم رجع من «↶ تراجع» الإغلاق (SH-F08) */
    var old = doc.getElementById('gmt-dsg'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
    var M = global.GMTModal.open({ bare: true, id: 'gmt-dsg', size: 'full' }), root = M.el; root.id = 'gmt-dsg'; root.setAttribute('dir', 'rtl'); root.setAttribute('data-gmt-modal', '');
    var PE = global.GMTPrint && global.GMTPrint.stripsFor ? global.GMTPrint : null;
    if (!(back && back.els)) back = null; var cur = T.clone(back || T.get(id) || T.defaultFor('product')), selIds = [], zoom = 1, ppm = 10, undo = [], redo = [], dirty = false, mode = 'edit', msg = '', rep = { warnings: [], errors: [] }, gridOn = true, rid = 0, dTimer = 0, sample = T.sampleData();
    cur.els = cur.els || [];
    if (cur.sys) { var c0 = T.clone(cur); c0.id = T.uid('t'); c0.sys = false; c0.name = cur.name + ' (نسخة)'; c0.history = []; c0.status = 'draft'; c0.els.forEach(function (e) { e.id = T.uid(); }); cur = c0; dirty = true; }
    var dr = T.getDraft(cur.id); if (back) dirty = true; else if (dr && dr.tpl && (!cur.updatedAt || dr.at > cur.updatedAt) && global.confirm('فيه مسوّدة غير محفوظة لهذا القالب (' + dr.at.slice(0, 16).replace('T', ' ') + '). استعادتها؟')) { cur = dr.tpl; dirty = true; }
    M.body.innerHTML = '<style>' + CSS + '</style><div data-box style="background:#fff;width:100%;height:100%;max-height:100vh;max-height:100dvh;display:flex;flex-direction:column;min-width:0"><div data-top style="padding:8px 10px;border-bottom:1px solid #e5e7eb"></div>' +
      '<div style="display:flex;flex:1 1 auto;min-height:0;flex-wrap:wrap"><div data-tools style="flex:0 0 auto;padding:6px;display:flex;flex-direction:column;gap:5px;border-inline-end:1px solid #e5e7eb;overflow-y:auto;max-height:100%"></div><div data-main style="flex:1 1 320px;min-width:0;display:flex;flex-direction:column"></div><div data-side style="flex:0 0 250px;max-width:100%;padding:8px;overflow-y:auto;border-inline-start:1px solid #e5e7eb;max-height:100%"></div></div>' +
      '<div data-warn style="padding:6px 10px;border-top:1px solid #e5e7eb;max-height:84px;overflow-y:auto;background:#fffbeb"></div></div>';
    var $ = function (s) { return root.querySelector(s); }, selEl = function () { return cur.els.filter(function (e) { return selIds.indexOf(e.id) >= 0; }); };
    function snap() { undo.push(JSON.stringify(cur)); if (undo.length > 60) undo.shift(); redo = []; }
    function changed() { dirty = true; clearTimeout(dTimer); dTimer = setTimeout(function () { T.saveDraft(cur); }, 400); refresh(); }
    function round(v, st) { return Math.round(v / st) * st; }
    function close() { if (dirty) T.saveDraft(cur); if (root.parentNode) M.close(); }
    root._gmtClose = function () {
      var U = global.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null;
      if (dirty && U) { var keep = T.clone(cur); close(); U.offer('print-designer', { label: 'تسكّر المحرّر — تعديلاتك محفوظة مسوّدة', undo: function () { openDesigner(keep.id, keep); } }); return; }
      if (!dirty || global.confirm('عندك تعديلات غير محفوظة (ستبقى كمسوّدة تُستعاد لاحقاً). إغلاق؟')) close(); };

    /* ── الشريط العلوي ── */
    function topBar() {
      var ls = T.list().map(function (t) { return '<option value="' + t.id + '"' + (t.id === cur.id ? ' selected' : '') + '>' + (t.sys ? '⭐ ' : '') + esc(t.name) + '</option>'; }).join('');
      var inList = T.list().some(function (t) { return t.id === cur.id; });
      $('[data-top]').innerHTML = '<div class="row" style="margin:0 0 6px"><b style="font-size:14px">🎨 محرّر الملصقات</b><label>القالب<select data-tp>' + (inList ? '' : '<option selected>' + esc(cur.name) + ' (غير محفوظ)</option>') + ls + '</select></label><label>الاسم<input data-nm value="' + esc(cur.name) + '" style="width:140px"></label>' +
        '<label>النوع<select data-kind>' + Object.keys(T.KINDS).map(function (k) { return '<option value="' + k + '"' + (k === cur.kind ? ' selected' : '') + '>' + T.KINDS[k] + '</option>'; }).join('') + '</select></label>' +
        '<label>العرض مم<input data-w type="number" step="0.5" value="' + cur.w + '" style="width:62px"></label><label>الطول مم<input data-h type="number" step="0.5" value="' + cur.h + '" style="width:62px"></label>' +
        '<label>عند تغيير المقاس<select data-rm><option value="scale">تحجيم العناصر</option><option value="keep">إبقاء مواقعها</option></select></label><span style="flex:1"></span><button class="bt" data-a="x">✕</button></div>' +
        '<div class="row" style="margin:0"><button class="bt p" data-a="save">💾 حفظ</button><button class="bt" data-a="new">➕ جديد</button><button class="bt" data-a="dup">⧉ نسخ</button><button class="bt" data-a="def">⭐ افتراضي لـ«' + (T.KINDS[cur.kind] || '') + '»</button><button class="bt r" data-a="del">🗑</button>' +
        '<button class="bt" data-a="undo"' + (undo.length ? '' : ' disabled') + '>↶</button><button class="bt" data-a="redo"' + (redo.length ? '' : ' disabled') + '>↷</button><button class="bt" data-a="zi">🔍+</button><button class="bt" data-a="zo">🔍−</button><button class="bt' + (gridOn ? ' on' : '') + '" data-a="grid">▦ شبكة</button>' +
        '<button class="bt' + (mode === 'edit' ? ' on' : '') + '" data-m="edit">✏️ تصميم</button><button class="bt' + (mode === 'one' ? ' on' : '') + '" data-m="one">👁 ملصق</button><button class="bt' + (mode === 'set' ? ' on' : '') + '" data-m="set">🗂 مجموعة</button><button class="bt' + (mode === 'roll' ? ' on' : '') + '" data-m="roll">🧵 رول متّصل</button>' +
        '<button class="bt g" data-a="print">🖨️ طباعة عيّنة</button><button class="bt" data-a="exp">⬇ تصدير</button><button class="bt" data-a="imp">⬆ استيراد</button><button class="bt" data-a="hist">🕘 النسخ (' + ((cur.history || []).length) + ')</button><span class="nt" data-ms>' + esc(msg) + '</span></div>';
      var q = function (s) { return $('[data-top] ' + s); };
      q('[data-tp]').onchange = function () { var t = T.get(this.value); if (!t) return; if (dirty && !global.confirm('تجاهل التعديلات غير المحفوظة؟')) { this.value = cur.id; return; } T.clearDraft(cur.id); close(); openDesigner(t.id); };
      q('[data-nm]').onchange = function () { snap(); cur.name = this.value; changed(); }; q('[data-kind]').onchange = function () { snap(); cur.kind = this.value; changed(); };
      var rs = function () { var w = +q('[data-w]').value, h = +q('[data-h]').value; if (!(w > 0 && h > 0)) return; snap(); var r = T.resizeTemplate(cur, w, h, q('[data-rm]').value); cur = r.tpl; msg = r.outside.length ? '⚠ ' + r.outside.length + ' عنصر خرج عن الحدود: ' + r.outside.slice(0, 3).join('، ') : ''; changed(); };
      q('[data-w]').onchange = rs; q('[data-h]').onchange = rs;
      $('[data-top]').onclick = function (e) {
        var m = e.target.closest('[data-m]'); if (m) { mode = m.getAttribute('data-m'); draw(); return; } var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
        if (a === 'x') root._gmtClose(); else if (a === 'save') save(); else if (a === 'new') { if (dirty && !global.confirm('تجاهل التعديلات غير المحفوظة؟')) return; close(); var n = T.newTpl({ name: 'قالب جديد' }); T.save(n); openDesigner(n.id); }
        else if (a === 'dup') { var d = T.duplicate(cur.id) || (function () { var s = T.save(cur); return T.duplicate(s.id); })(); if (d) { dirty = false; T.clearDraft(cur.id); close(); openDesigner(d.id); } }
        else if (a === 'def') { var s2 = save(); if (s2) { T.setDefault(cur.kind, s2.id); msg = '✔ صار الافتراضي لـ«' + T.KINDS[cur.kind] + '»'; topBar(); } }
        else if (a === 'del') { var U = global.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null, dt = T.get(cur.id); if (U && dt && !dt.sys) { dt = T.clone(dt); var ds = T.defsOf(dt.id); T.remove(dt.id); dirty = false; close(); U.offer('print', { label: 'انحذف القالب «' + dt.name + '»', undo: function () { T.putBack(dt, ds); if (!doc.getElementById('gmt-dsg')) openDesigner(dt.id); } }); return; }   /* (SH-F08) */
          if (T.get(cur.id) && !T.get(cur.id).sys && global.confirm('حذف القالب «' + cur.name + '»؟ (التصاميم المطبوعة سابقاً لا تتأثّر)')) { T.remove(cur.id); dirty = false; close(); } }
        else if (a === 'undo' && undo.length) { redo.push(JSON.stringify(cur)); cur = JSON.parse(undo.pop()); changed(); } else if (a === 'redo' && redo.length) { undo.push(JSON.stringify(cur)); cur = JSON.parse(redo.pop()); changed(); }
        else if (a === 'zi') { zoom = Math.min(3, zoom * 1.25); draw(); } else if (a === 'zo') { zoom = Math.max(.35, zoom / 1.25); draw(); } else if (a === 'grid') { gridOn = !gridOn; draw(); }
        else if (a === 'print') printSample(); else if (a === 'exp') { var blob = new Blob([T.exportTpl([cur.id].filter(function (x) { return T.get(x) && !T.get(x).sys; }))], { type: 'application/json' }), u = URL.createObjectURL(blob), l = doc.createElement('a'); l.href = u; l.download = 'gmt-template-' + cur.name.replace(/\s+/g, '_') + '.json'; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }
        else if (a === 'imp') { var f = doc.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = function () { var r = new FileReader(); r.onload = function () { try { var o = T.importTpl(r.result); msg = '✔ استُورد ' + o.length + ' قالب (نسخ جديدة — لم يُستبدل شيء)'; if (o[0]) { close(); openDesigner(o[0].id); } } catch (er) { msg = '❌ ' + er.message; topBar(); } }; r.readAsText(f.files[0]); }; f.click(); }
        else if (a === 'hist') hist();
      };
    }
    function save() {
      var bad = cur.els.filter(function (e) { return e.w <= 0 || e.h <= 0; }); if (bad.length) { msg = '❌ عنصر بأبعاد غير صالحة'; topBar(); return null; }
      try { var s = T.save(cur, 'المصمّم'); cur.v = s.v; cur.history = s.history; cur.updatedAt = s.updatedAt; dirty = false; msg = '✔ حُفظ (نسخة ' + s.v + ')'; topBar(); return s; } catch (e) { msg = '❌ ' + e.message; topBar(); return null; }
    }
    function hist() {
      var h = (cur.history || []).slice().reverse(); if (!h.length) { msg = 'لا نسخ سابقة بعد'; topBar(); return; }
      /* (PRT-F35 · PROMPT 5-7/6-5) النسخ بالصورة: القديمة حدّ الحالية ⇒ بتشوف الفرق قبل ما ترجّع */
      var HM = global.GMTModal.open({ bare: true, id: 'gmt-dsg-h' }), r0 = HM.el; r0.setAttribute('data-gmt-modal', ''); r0.setAttribute('dir', 'rtl');
      HM.body.innerHTML = '<div style="background:#fff;width:100%;max-width:560px;max-height:88dvh;overflow:auto;border-radius:18px;padding:14px;font-size:13px"><div style="display:flex;align-items:center"><b style="flex:1;font-size:15px">🕘 نسخ «' + esc(cur.name) + '»</b><button class="bt" data-hx style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>' +
        [{ v: 'now', w: cur.w, h: cur.h, els: cur.els }].concat(h).map(function (x) { return '<div style="border:1px solid #e5e7eb;border-radius:12px;padding:10px;margin-top:8px"><div style="display:flex;gap:8px;align-items:center;font-weight:800"><span style="flex:1">' + (x.v === 'now' ? 'الحالية' + (dirty ? ' (مو محفوظة)' : '') : 'نسخة ' + x.v + ' · ' + esc(String(x.at || '').slice(0, 16).replace('T', ' ')) + (x.by ? ' · ' + esc(x.by) : '')) + '</span>' + (x.v === 'now' ? '' : '<button data-hv="' + x.v + '" style="border:0;border-radius:10px;background:#0f1219;color:#fff;padding:7px 12px;font:inherit;font-weight:800;cursor:pointer">↩ رجّعها</button>') + '</div><div data-hp="' + x.v + '" style="text-align:center;background:#f1f5f9;border-radius:8px;padding:8px;margin-top:6px"></div></div>'; }).join('') + '</div>';
      var hc = function () { HM.close(); };
      r0.querySelector('[data-hx]').onclick = hc;
      r0.querySelectorAll('[data-hv]').forEach(function (b) { b.onclick = function () { if (dirty && !global.confirm('عندك تعديلات مو محفوظة رح تروح. نرجّع النسخة القديمة؟')) return; var v = +b.getAttribute('data-hv'), r = T.restore(cur.id, v); hc(); if (r) { cur = T.clone(r); dirty = false; msg = '✔ رجعت نسخة ' + v; changed(); } else { msg = '❌ ما في نسخة بهالرقم'; topBar(); } }; });
      (async function () { var S = [{ v: 'now', w: cur.w, h: cur.h, els: cur.els }].concat(h); for (var i = 0; i < S.length; i++) { var p = r0.querySelector('[data-hp="' + S[i].v + '"]'); if (!p || !r0.isConnected) return; try { var q = await T.renderTemplate({ w: S[i].w, h: S[i].h, els: S[i].els }, T.sampleData()); q.canvas.style.cssText = 'max-width:100%;max-height:150px;height:auto;width:auto;background:#fff'; p.appendChild(q.canvas); } catch (_) { p.textContent = 'ما انرسمت'; } } })();
    }

    /* ── الأدوات ── */
    function tools() {
      var add = function (type, o) { snap(); var e = T.E[{ text: 't', barcode: 'b', qr: 'q', image: 'i', line: 'l' }[type]] ? T.E[{ text: 't', barcode: 'b', qr: 'q', image: 'i', line: 'l' }[type]](o || {}) : null; if (type === 'rect') e = { id: T.uid(), type: 'rect', x: 2, y: 2, w: Math.min(20, cur.w - 4), h: Math.min(10, cur.h - 4), stroke: .3, rot: 0 };
        e.x = Math.max(0, Math.min(e.x, cur.w - 4)); e.y = Math.max(0, Math.min(e.y, cur.h - 2)); e.w = Math.min(e.w, cur.w - e.x); e.h = Math.min(e.h, cur.h - e.y); e.name = TYPES[type]; cur.els.push(e); selIds = [e.id]; changed(); };
      $('[data-tools]').innerHTML = [['text', '🔤', 'نصّ'], ['dyn', '🔗', 'نصّ ديناميكي'], ['barcode', '▮▮', 'باركود'], ['qr', '▦', 'QR'], ['image', '🖼', 'شعار/صورة'], ['line', '➖', 'خطّ'], ['rect', '▭', 'مستطيل']].map(function (t) { return '<button class="bt" data-add="' + t[0] + '" title="' + t[2] + '" style="min-width:44px">' + t[1] + '<br><span style="font-size:9px">' + t[2] + '</span></button>'; }).join('');
      $('[data-tools]').onclick = function (e) { var b = e.target.closest('[data-add]'); if (!b) return; var k = b.getAttribute('data-add'); if (k === 'dyn') add('text', { text: '{{name}}', name: 'نصّ ديناميكي' }); else if (k === 'text') add('text', { text: 'نصّ', name: 'نصّ ثابت' }); else add(k); };
    }

    /* ── اللوحة الجانبية: خصائص العنصر + الطبقات ── */
    function fld(k, lab, v, type, extra) { return '<label>' + lab + '<input data-p="' + k + '" type="' + (type || 'number') + '" value="' + esc(v) + '" ' + (extra || 'step="0.1"') + '></label>'; }
    function sel(k, lab, v, opts) { return '<label>' + lab + '<select data-p="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }
    function side() {
      var S = selEl(), e = S[0], h = '';
      if (!e) h += '<div class="nt">اختر عنصراً على اللوحة أو أضف من الأدوات.<br>سحب = تحريك · المقبض الأحمر = تغيير الحجم · الأسهم = تحريك دقيق · Delete = حذف · Ctrl+D = تكرار · Ctrl+Z = تراجع.</div>';
      else {
        h += '<div class="row"><b>' + TYPES[e.type] + (S.length > 1 ? ' (+' + (S.length - 1) + ')' : '') + '</b><button class="bt" data-s="dup">⧉</button><button class="bt" data-s="hide">' + (e.hide ? '👁‍🗨 إظهار' : '🙈 إخفاء') + '</button><button class="bt r" data-s="del">🗑</button></div>';
        h += '<div class="row">' + fld('name', 'الاسم', e.name || '', 'text') + '</div><div class="row">' + fld('x', 'X مم', e.x) + fld('y', 'Y مم', e.y) + fld('w', 'عرض', e.w) + fld('h', 'ارتفاع', e.h) + sel('rot', 'دوران', e.rot || 0, [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']]) + '</div>';
        if (e.type === 'text') h += '<div class="row"><label style="width:100%">النصّ <textarea data-p="text" rows="2">' + esc(e.text) + '</textarea></label></div><div class="row">' + fld('size', 'حجم الخطّ مم', e.size) + sel('weight', 'السماكة', e.weight || 800, [[400, 'عادي'], [600, 'متوسّط'], [800, 'عريض'], [900, 'أسود']]) + sel('font', 'الخطّ', e.font || 'cairo', [['cairo', 'Cairo'], ['tahoma', 'Tahoma'], ['arial', 'Arial'], ['mono', 'Mono (أرقام)']]) + sel('align', 'المحاذاة', e.align || '', [['', 'تلقائي'], ['right', 'يمين'], ['center', 'وسط'], ['left', 'يسار']]) + sel('lines', 'أسطر', e.lines || 1, [[1, '1'], [2, '2'], [3, '3'], [4, '4']]) + sel('fit', 'الملاءمة', e.fit || 'shrink', [['shrink', 'تصغير تلقائي'], ['none', 'بدون']]) + sel('rtl', 'الاتجاه', e.rtl || 'auto', [['auto', 'تلقائي'], ['rtl', 'RTL'], ['ltr', 'LTR']]) + '</div>';
        if (e.type === 'barcode') h += '<div class="row"><label style="width:100%">القيمة<input data-p="value" value="' + esc(e.value) + '"></label></div><div class="row">' + sel('format', 'النوع', e.format || 'CODE128', Object.keys(T.FORMATS).map(function (k) { return [k, T.FORMATS[k]]; })) + sel('showText', 'الرقم تحته', e.showText === false ? 'false' : 'true', [['true', 'نعم'], ['false', 'لا']]) + '</div>';
        if (e.type === 'qr') h += '<div class="row"><label style="width:100%">القيمة<input data-p="value" value="' + esc(e.value) + '"></label></div>';
        if (e.type === 'image') h += '<div class="row">' + sel('src', 'الشعار/الصورة', e.src, T.LOGOS.map(function (l) { return ['{{logo:' + l[0] + '}}', l[1]]; }).concat(T.images().map(function (im) { return [im.src, '🖼 ' + im.name]; })).concat(/^data:|^\{\{/.test(e.src || '') ? [] : [[e.src, e.src]])) + sel('mono', 'أبيض/أسود', e.mono === 'photo' ? 'photo' : e.mono === false ? 'false' : 'true', [['true', 'شعار (حوافّ نضيفة)'], ['photo', 'صورة (بتدرّجاتها)'], ['false', 'كما هي']]) + (e.mono === 'photo' ? fld('light', 'تفتيح', e.light || 0, 'number', 'min="-50" max="50" step="5"') : '') + '</div><div class="row"><button class="bt" data-s="up">⬆ رفع صورة</button></div>';
        if (e.type === 'line' || e.type === 'rect') h += '<div class="row">' + fld('stroke', 'السماكة مم', e.stroke || .3) + (e.type === 'rect' ? sel('fill', 'تعبئة', e.fill ? 'true' : 'false', [['false', 'إطار'], ['true', 'مليء']]) : '') + '</div>';
        if (e.type === 'text' || e.type === 'barcode' || e.type === 'qr') h += '<div class="row"><label>أدرج متغيّراً<select data-var><option value="">— اختر —</option>' + T.VARS.map(function (v) { return '<option value="' + v[0] + '">' + v[1] + '</option>'; }).join('') + '</select></label></div>';
        h += '<div class="row"><button class="bt" data-al="l">⇤</button><button class="bt" data-al="c">↔</button><button class="bt" data-al="r">⇥</button><button class="bt" data-al="t">⤒</button><button class="bt" data-al="m">↕</button><button class="bt" data-al="b">⤓</button></div>' +
          '<div class="row"><button class="bt" data-s="front">⏫ للأمام</button><button class="bt" data-s="back">⏬ للخلف</button><button class="bt" data-s="group"' + (S.length > 1 ? '' : ' disabled') + '>🔗 تجميع</button><button class="bt" data-s="ungroup">⛓ فكّ</button></div>';
      }
      h += '<hr style="margin:8px 0;border:0;border-top:1px solid #e5e7eb"><b>الطبقات</b>' + cur.els.slice().reverse().map(function (x) { return '<div class="lay' + (selIds.indexOf(x.id) >= 0 ? ' sel' : '') + '" data-l="' + x.id + '"><span style="flex:1">' + (x.hide ? '🙈 ' : '') + esc(x.name || TYPES[x.type]) + (x.grp ? ' 🔗' : '') + '</span><span class="nt">' + TYPES[x.type] + '</span></div>'; }).join('');
      h += '<hr style="margin:8px 0;border:0;border-top:1px solid #e5e7eb"><b>إعدادات الطباعة للقالب</b>' + printSettingsHtml();
      $('[data-side]').innerHTML = h; wireSide();
    }
    function printSettingsHtml() {
      if (!PE) return '<div class="nt">محرّك الطباعة غير محمَّل.</div>'; var st = cur.settings || {}, A = PE.active();
      return '<div class="row">' + sel('s_printer', 'الطابعة', st.printerId || (A.printer && A.printer.id) || '', PE.printers().map(function (p) { return [p.id, p.name]; })) + sel('s_media', 'الرول', st.mediaId || (A.media && A.media.id) || '', PE.media().map(function (m) { return [m.id, m.name]; })) + '</div><div class="row">' + fld('s_dens', 'كثافة', st.dens || 12, 'number', 'min="1" max="15"') + fld('s_speed', 'سرعة', st.speed || 5, 'number', 'min="1" max="5"') + sel('s_orient', 'اتجاه', st.orient || 'portrait', [['portrait', 'عمودي'], ['landscape', 'أفقي']]) + '</div><div class="nt">' + (cur.lastOk ? '✔ آخر عيّنة ناجحة: ' + esc(cur.lastOk.at.slice(0, 16).replace('T', ' ')) : 'لم تُطبع عيّنة بعد') + '</div>';
    }
    function wireSide() {
      var sd = $('[data-side]'), E = selEl();
      sd.querySelectorAll('[data-p]').forEach(function (inp) { inp.onchange = function () { snap(); var k = inp.getAttribute('data-p'), v = inp.value; E.forEach(function (e) { if (['x', 'y', 'w', 'h', 'size', 'stroke'].indexOf(k) >= 0) e[k] = +v; else if (['rot', 'weight', 'lines', 'light'].indexOf(k) >= 0) e[k] = +v; else if (k === 'fill' || k === 'showText' || k === 'mono') e[k] = v === 'photo' ? v : v === 'true'; else e[k] = v; }); changed(); }; });
      sd.querySelectorAll('[data-s_x]').forEach(function () {});
      ['s_printer', 's_media', 's_dens', 's_speed', 's_orient'].forEach(function (k) { var i = sd.querySelector('[data-p="' + k + '"]'); if (i) i.onchange = function () { cur.settings = cur.settings || {}; var m = { s_printer: 'printerId', s_media: 'mediaId', s_dens: 'dens', s_speed: 'speed', s_orient: 'orient' }[k]; cur.settings[m] = (m === 'dens' || m === 'speed') ? +i.value : i.value; dirty = true; changed(); }; });
      var vr = sd.querySelector('[data-var]'); if (vr) vr.onchange = function () { if (!vr.value || !E[0]) return; snap(); var e = E[0], tag = '{{' + vr.value + '}}'; if (e.type === 'text') e.text = (e.text || '') + tag; else e.value = (e.value || '') + tag; changed(); };
      sd.onclick = function (ev) {
        var l = ev.target.closest('[data-l]'); if (l) { var id2 = l.getAttribute('data-l'), x = cur.els.filter(function (z) { return z.id === id2; })[0]; selIds = x && x.grp ? cur.els.filter(function (z) { return z.grp === x.grp; }).map(function (z) { return z.id; }) : [id2]; draw(); return; }
        var al = ev.target.closest('[data-al]'); if (al) { snap(); var a = al.getAttribute('data-al'); E.forEach(function (e) { if (a === 'l') e.x = 0; else if (a === 'r') e.x = +(cur.w - e.w).toFixed(2); else if (a === 'c') e.x = +((cur.w - e.w) / 2).toFixed(2); else if (a === 't') e.y = 0; else if (a === 'b') e.y = +(cur.h - e.h).toFixed(2); else if (a === 'm') e.y = +((cur.h - e.h) / 2).toFixed(2); }); changed(); return; }
        var b = ev.target.closest('[data-s]'); if (!b) return; var s = b.getAttribute('data-s'); snap();
        if (s === 'del') { cur.els = cur.els.filter(function (e) { return selIds.indexOf(e.id) < 0; }); selIds = []; } else if (s === 'dup') { var n = []; E.forEach(function (e) { var c = T.clone(e); c.id = T.uid(); c.x = +(e.x + 1).toFixed(2); c.y = +(e.y + 1).toFixed(2); delete c.grp; cur.els.push(c); n.push(c.id); }); selIds = n; }
        else if (s === 'hide') E.forEach(function (e) { e.hide = !e.hide; }); else if (s === 'front') { cur.els = cur.els.filter(function (e) { return selIds.indexOf(e.id) < 0; }).concat(E); } else if (s === 'back') { cur.els = E.concat(cur.els.filter(function (e) { return selIds.indexOf(e.id) < 0; })); }
        else if (s === 'group') { var g = T.uid('g'); E.forEach(function (e) { e.grp = g; }); } else if (s === 'ungroup') E.forEach(function (e) { delete e.grp; });
        else if (s === 'up') { undo.pop(); var f = doc.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = function () { var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { var c = doc.createElement('canvas'), k = Math.min(1, 300 / Math.max(im.width, im.height)); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); try { var lib = T.addImage(f.files[0].name.slice(0, 20), c.toDataURL('image/png')); snap(); E[0].src = lib.src; msg = '✔ أُضيفت للمكتبة'; changed(); } catch (er) { msg = '❌ ' + er.message; topBar(); } }; im.src = fr.result; }; fr.readAsDataURL(f.files[0]); }; f.click(); return; }
        changed();
      };
    }

    /* ── اللوحة الرئيسية ── */
    function warnings() {
      var A = PE && PE.active(), media = A && (PE.getMedia((cur.settings || {}).mediaId) || A.media), w = rep.errors.map(function (x) { return '<div class="bad">⛔ ' + esc(x) + '</div>'; }).concat(rep.warnings.map(function (x) { return '<div class="warn">⚠ ' + esc(x) + '</div>'; })).concat(T.checkAgainstMedia(cur, media).map(function (x) { return '<div class="warn">⚠ ' + esc(x) + '</div>'; }));
      unread.forEach(function (n) { w.push('<div class="bad" data-unread>⛔ «' + esc(n) + '»: الماسح ما قدر يقراه من صورة الطباعة — كبّره أو بعّد عنه العناصر</div>'); });
      if (PE) { var v = PE.validate({ printerId: (cur.settings || {}).printerId, mediaId: (cur.settings || {}).mediaId, labelW: cur.w, labelH: cur.h }); v.errors.forEach(function (x) { w.push('<div class="bad">⛔ الطابعة: ' + esc(x) + '</div>'); }); v.warnings.forEach(function (x) { w.push('<div class="warn">⚠ ' + esc(x) + '</div>'); }); }
      $('[data-warn]').innerHTML = w.join('') || '<div class="good">✔ لا تحذيرات — التصميم صالح للطباعة</div>';
    }
    /* (PRT-F29 · PROMPT 5/6) كلّ باركود/QR بالتصميم بينقصّ من صورة الطباعة نفسها وبينفكّ لحاله — الصغير أو المتراكب بيبيّن قبل ما تطبع */
    var unread = [], rdT = 0;
    async function codesCheck(cv, d) {
      var Q = PE && PE.queue, out = []; if (!Q || !Q.readable) return null;
      for (var i = 0; i < cur.els.length; i++) { var e = cur.els[i]; if (e.hide || (e.type !== 'barcode' && e.type !== 'qr')) continue; var want = T.fill(e.value, Object.assign({ date: '' }, sample)); if (!want) continue;
        var sw = e.rot % 180 ? e.h : e.w, sh = e.rot % 180 ? e.w : e.h, cx = e.x + e.w / 2, cy = e.y + e.h / 2, k = doc.createElement('canvas'); k.width = Math.max(8, Math.round(sw * d)); k.height = Math.max(8, Math.round(sh * d)); var g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height); g.drawImage(cv, -Math.round((cx - sw / 2) * d), -Math.round((cy - sh / 2) * d));
        var r = await Q.readable(k, null); if (!r.ok || (e.type === 'qr' || !e.format || e.format === 'CODE128') && r.text !== want) out.push(e.name || TYPES[e.type]); }
      return out;
    }
    function readLater(cv, my) { clearTimeout(rdT); rdT = setTimeout(function () { codesCheck(cv, 8).then(function (o) { if (my !== rid || !root.isConnected || !o) return; unread = o; warnings(); }).catch(function () {}); }, 500); }
    async function draw() {
      var my = ++rid; topBar(); tools(); var m = $('[data-main]');
      if (mode !== 'edit') return preview(m, my);
      var r = await T.renderTemplate(cur, sample, { dpm: 8 }); if (my !== rid) return; rep = r; readLater(r.canvas, my);
      var W = cur.w * ppm * zoom, Hh = cur.h * ppm * zoom, S = ppm * zoom;
      m.innerHTML = '<div class="ws" data-ws><div class="pg" data-pg style="width:' + W + 'px;height:' + Hh + 'px;' + (gridOn ? 'background-image:linear-gradient(rgba(14,165,233,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(14,165,233,.18) 1px,transparent 1px);background-size:' + S + 'px ' + S + 'px' : '') + '"></div></div>';
      var pg = $('[data-pg]'); r.canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;mix-blend-mode:multiply'; pg.appendChild(r.canvas);
      var rt = doc.createElement('div'); rt.style.cssText = 'position:absolute;left:0;top:-14px;width:' + W + 'px;height:13px;overflow:hidden;font-size:8px;color:#64748b;display:flex'; for (var i = 0; i < cur.w; i += 5) { var sp = doc.createElement('span'); sp.style.cssText = 'position:absolute;left:' + i * S + 'px;border-left:1px solid #94a3b8;padding-left:2px;height:13px'; sp.textContent = i; rt.appendChild(sp); } pg.appendChild(rt);
      cur.els.forEach(function (e) { var b = doc.createElement('div'); b.className = 'box' + (selIds.indexOf(e.id) >= 0 ? ' sel' : '') + (e.hide ? ' hid' : ''); b.setAttribute('data-id', e.id); b.style.cssText = 'left:' + e.x * S + 'px;top:' + e.y * S + 'px;width:' + e.w * S + 'px;height:' + e.h * S + 'px'; b.title = e.name || TYPES[e.type];
        if (selIds.indexOf(e.id) >= 0 && selIds.length === 1) { var hd = doc.createElement('div'); hd.className = 'hd'; hd.setAttribute('data-hd', '1'); b.appendChild(hd); } pg.appendChild(b); });
      bindDrag(pg, S); side(); warnings();
    }
    function bindDrag(pg, S) {
      var st = null, gx = null, gy = null;
      var guides = function (e0, nx, ny) {   /* التقاط لمركز الملصق وحوافّه */
        var sx = nx, sy = ny, cx = nx + e0.w / 2, cy = ny + e0.h / 2, tol = .6; gx = gy = null;
        if (Math.abs(cx - cur.w / 2) < tol) { sx = cur.w / 2 - e0.w / 2; gx = cur.w / 2; } else if (Math.abs(nx) < tol) { sx = 0; gx = 0; } else if (Math.abs(nx + e0.w - cur.w) < tol) { sx = cur.w - e0.w; gx = cur.w; }
        if (Math.abs(cy - cur.h / 2) < tol) { sy = cur.h / 2 - e0.h / 2; gy = cur.h / 2; } else if (Math.abs(ny) < tol) { sy = 0; gy = 0; } else if (Math.abs(ny + e0.h - cur.h) < tol) { sy = cur.h - e0.h; gy = cur.h; }
        return [sx, sy];
      };
      pg.onpointerdown = function (ev) {
        var bx = ev.target.closest('[data-id]'); if (!bx) { selIds = []; draw(); return; } var id2 = bx.getAttribute('data-id'), el = cur.els.filter(function (z) { return z.id === id2; })[0];
        if (selIds.indexOf(id2) < 0) selIds = ev.shiftKey ? selIds.concat([id2]) : (el.grp ? cur.els.filter(function (z) { return z.grp === el.grp; }).map(function (z) { return z.id; }) : [id2]);
        var resize = !!ev.target.closest('[data-hd]'); snap(); st = { x: ev.clientX, y: ev.clientY, rs: resize, o: selEl().map(function (z) { return { e: z, x: z.x, y: z.y, w: z.w, h: z.h }; }) }; try { pg.setPointerCapture(ev.pointerId); } catch (_) {} ev.preventDefault();
      };
      pg.onpointermove = function (ev) {
        if (!st) return; var dx = (ev.clientX - st.x) / S, dy = (ev.clientY - st.y) / S;
        st.o.forEach(function (o, i) {
          if (st.rs) { o.e.w = Math.max(1, round(o.w + dx, .5)); o.e.h = Math.max(.5, round(o.h + dy, .5)); if (o.e.type === 'qr') o.e.h = o.e.w; }
          else { var g = st.o.length === 1 ? guides(o, round(o.x + dx, .5), round(o.y + dy, .5)) : [round(o.x + dx, .5), round(o.y + dy, .5)]; o.e.x = +g[0].toFixed(2); o.e.y = +g[1].toFixed(2); }
          var bx = pg.querySelector('[data-id="' + o.e.id + '"]'); if (bx) { bx.style.left = o.e.x * S + 'px'; bx.style.top = o.e.y * S + 'px'; bx.style.width = o.e.w * S + 'px'; bx.style.height = o.e.h * S + 'px'; }
        });
        pg.querySelectorAll('.guide').forEach(function (g) { g.remove(); });
        if (gx != null) { var v = doc.createElement('div'); v.className = 'guide'; v.style.cssText = 'left:' + gx * S + 'px;top:0;width:1px;height:100%'; pg.appendChild(v); } if (gy != null) { var hh = doc.createElement('div'); hh.className = 'guide'; hh.style.cssText = 'top:' + gy * S + 'px;left:0;height:1px;width:100%'; pg.appendChild(hh); }
      };
      pg.onpointerup = function () { if (!st) return; st = null; changed(); };
    }
    async function preview(m, my) {
      var rows = [sample, Object.assign({}, sample, { name: 'بطارية LP-E17', barcode: '6290000123457', serial: 'GMT-2612-000418', model: 'LP-E17', qty: '10', carton: 'C-0013' }), Object.assign({}, sample, { name: 'فلاش Canon 430EX II أوبن بوكس', barcode: '5481238472330', serial: 'GMT-2612-000419', carton: 'C-0014' })];
      var n = mode === 'one' ? 1 : 3, cvs = [], first = null; for (var i = 0; i < n; i++) { var r = await T.renderTemplate(cur, rows[i], { dpm: 8 }); if (!first) first = r; cvs.push(mode === 'roll' ? T.toPrint(r.canvas, cur, 8) : r.canvas); } if (my !== rid) return; rep = first;
      var html = '', S = ppm * zoom / 8;   /* بكسل شاشة لكلّ نقطة طباعة */
      if (mode === 'one') { html = '<div style="padding:16px;text-align:center"><div class="nt">معاينة بالحجم الحقيقي ×' + zoom.toFixed(2) + ' (' + cur.w + '×' + cur.h + 'مم)</div></div>'; }
      else if (mode === 'set') html = '<div style="padding:16px"><div class="nt">مجموعة ٣ ملصقات (بيانات مختلفة) — الفواصل = حدود القصّ</div></div>';
      else html = '<div style="padding:16px"><div class="nt">الرول المتّصل: ' + n + ' ملصقات بفاصل ٣مم وخطّ قصّ · <span class="good">كلّ ما فوق الخطّ المتقطّع يُقصّ يدوياً</span></div></div>';
      m.innerHTML = '<div class="ws" data-ws style="text-align:center"><div data-pv style="display:inline-block;background:#fff;padding:' + (mode === 'roll' ? '0' : '6px') + ';box-shadow:0 1px 6px rgba(0,0,0,.25)"></div></div>';
      var pv = $('[data-pv]'), put = function (cv, extra) { var c = doc.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.style.cssText = 'display:block;width:' + cv.width * S + 'px;height:' + cv.height * S + 'px;image-rendering:pixelated;' + (extra || ''); pv.appendChild(c); };
      if (mode === 'roll' && PE) { var s = PE.stripCanvas(cvs, { dpm: 8, gapMm: 3, groups: ['', '', ''] }); put(s.canvas); } else cvs.forEach(function (c) { put(c, mode === 'set' ? 'margin:0 0 6px;outline:1px dashed #94a3b8' : ''); });
      m.insertAdjacentHTML('afterbegin', html); side(); warnings();
    }
    async function printSample() {
      if (!PE) { msg = '❌ محرّك الطباعة غير محمَّل'; topBar(); return; }
      var st = cur.settings || {}, pr = PE.getPrinter(st.printerId) || PE.active().printer, me = PE.getMedia(st.mediaId) || PE.active().media; if (!pr || !me) { msg = '❌ اختر طابعة ورولاً'; topBar(); return; }
      var d = (pr.dpi || 203) / 25.4, r = await T.renderTemplate(cur, sample, { dpm: d });
      if (r.errors.length) { msg = '❌ لا يمكن الطباعة: ' + r.errors[0]; topBar(); return; }
      var nr = null; try { nr = await codesCheck(r.canvas, d); } catch (_) {} if (nr && nr.length && !global.confirm('«' + nr.join('، ') + '» ما بينقرأ بالماسح. تطبع العيّنة هيك؟')) { msg = 'ما انطبع شي'; topBar(); return; }
      msg = '⏳ جاري إرسال العيّنة…'; topBar();
      var ps = T.printSize(cur, me), res = await PE.printCanvas(T.toPrint(r.canvas, cur, d, me), { op: 'template-sample', kind: 'template', labelW: ps.w, labelH: ps.h, printerId: pr.id, mediaId: me.id, settings: { dens: st.dens || undefined, speed: st.speed || undefined } });
      if (res.ok) { cur.lastOk = { printerId: pr.id, mediaId: me.id, at: new Date().toISOString(), dens: st.dens, speed: st.speed }; if (T.get(cur.id) && !T.get(cur.id).sys) { var s0 = T.get(cur.id); s0.lastOk = cur.lastOk; } dirty = true; msg = '✔ أُرسلت العيّنة — قارن المطبوع بالشاشة، ثم احفظ (تُحفظ آخر إعدادات ناجحة)'; }
      else msg = '❌ ' + (res.error || (res.errors || []).join(' · ') || (res.duplicate ? 'مكرّر' : 'فشل')); changed();
    }
    function refresh() { draw(); }
    root.addEventListener('keydown', function (ev) {
      var tag = (ev.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return; var E = selEl(); if (!E.length) return;
      var st = ev.shiftKey ? 1 : .5, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[ev.key];
      if (mv) { snap(); E.forEach(function (e) { e.x = +(e.x + mv[0]).toFixed(2); e.y = +(e.y + mv[1]).toFixed(2); }); changed(); ev.preventDefault(); }
      else if (ev.key === 'Delete' || ev.key === 'Backspace') { snap(); cur.els = cur.els.filter(function (e) { return selIds.indexOf(e.id) < 0; }); selIds = []; changed(); }
      else if ((ev.ctrlKey || ev.metaKey) && ev.key === 'd') { snap(); var n = []; E.forEach(function (e) { var c = T.clone(e); c.id = T.uid(); c.x += 1; c.y += 1; cur.els.push(c); n.push(c.id); }); selIds = n; changed(); ev.preventDefault(); }
      else if ((ev.ctrlKey || ev.metaKey) && ev.key === 'z' && undo.length) { redo.push(JSON.stringify(cur)); cur = JSON.parse(undo.pop()); changed(); ev.preventDefault(); }
    });
    root.tabIndex = 0; root.style.outline = 'none';
    var onHide = function () { if (dirty) T.saveDraft(cur); }; global.addEventListener('pagehide', onHide); global.addEventListener('beforeunload', onHide);   /* لا يضيع التصميم عند الإغلاق/الانقطاع */
    if (!PE) { var s = doc.createElement('script'); s.src = 'gmt-print.js?v=20261215b3041'; s.onload = function () { PE = global.GMTPrint; draw(); }; doc.head.appendChild(s); }
    draw(); return root;
  }
  T.openDesigner = openDesigner;
})(window);
