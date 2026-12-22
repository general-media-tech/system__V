/* ═══════════════════════════════════════════════════════════════════════════
   gmt-print-ui.js — واجهة إعدادات الطباعة (PRT-F07 · PROMPT 1 · المالك seq 2208)
   «حط تعرّف على الطابعة وهذول الإعدادات في كلّ مكان فيه طباعة»
   GMTPrint.openSettings([tab])  — نافذة: 🖨️ الطابعات · 🎞️ الرولات · ⚙️ الإعدادات · 🧪 اختبارات · 📒 سجلّ الطباعة · 📜 السجلّ التقني · 🗂️ المجموعات
   GMTPrint.bar(el)              — شريط مصغّر «طابعة · رول · ⚙️» يُحقن بكلّ نافذة طباعة (يتحدّث تلقائياً)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var P = global.GMTPrint; if (!P || P.openSettings) return;
  var doc = global.document, BASE = (function () { try { return doc.currentScript.src.replace(/gmt-print-ui\.js.*$/, ''); } catch (_) { return ''; } })();
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var CSS = '#gmt-prs,#gmt-prs *{box-sizing:border-box}#gmt-prs{font-family:inherit}#gmt-prs .tb{display:flex;gap:4px;overflow-x:auto;padding:0 10px 6px;border-bottom:1px solid #e5e7eb}' +
    '#gmt-prs .tb button{border:0;background:#f1f5f9;border-radius:10px;padding:7px 11px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap}#gmt-prs .tb button.on{background:#D5001C;color:#fff}' +
    '#gmt-prs .bd{padding:10px 12px;overflow-y:auto;max-height:68vh;max-height:68dvh;-webkit-overflow-scrolling:touch}' +
    '#gmt-prs .card{border:1px solid #e5e7eb;border-radius:12px;padding:10px;margin-bottom:8px;background:#fff}#gmt-prs .card.def{border-color:#16a34a;background:#f0fdf4}#gmt-prs .card.off{opacity:.55}' +
    '#gmt-prs .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:5px 0;font-size:12.5px}#gmt-prs label{display:flex;flex-direction:column;gap:2px;font-size:11.5px;font-weight:700;color:#475569;min-width:0}' +
    '#gmt-prs input,#gmt-prs select{font:inherit;padding:6px;border:1px solid #cbd5e1;border-radius:8px;min-width:0;max-width:100%}' +
    '#gmt-prs .b{border:0;border-radius:9px;padding:7px 11px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;background:#e2e8f0;color:#0f172a}#gmt-prs .b.p{background:#D5001C;color:#fff}#gmt-prs .b.g{background:#16a34a;color:#fff}#gmt-prs .b.r{background:#fee2e2;color:#b91c1c}' +
    '#gmt-prs .nt{font-size:11.5px;color:#64748b;line-height:1.5}#gmt-prs .bad{color:#b91c1c;font-weight:800}#gmt-prs .good{color:#0f766e;font-weight:800}#gmt-prs .warn{color:#b45309;font-weight:700}' +
    '#gmt-prs .tag{display:inline-block;background:#f1f5f9;border-radius:6px;padding:1px 6px;font-size:11px;margin-inline-end:4px}';
  var T = function (s) { return s; };

  function openSettings(tab) {
    var old = doc.getElementById('gmt-prs'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
    var M = global.GMTModal.open({ bare: true, id: 'gmt-prs' }), root = M.el; root.id = 'gmt-prs'; root.setAttribute('dir', 'rtl'); root.setAttribute('data-gmt-modal', '');
    var cur = tab || 'printers', selP = (P.active().printer || {}).id || '', selM = (P.active().media || {}).id || '', st = '';
    root._gmtClose = function () { if (root.parentNode) M.close(); };
    M.body.innerHTML = '<style>' + CSS + '</style><div data-box style="background:#fff;width:100%;max-width:560px;border-radius:18px 18px 0 0;overflow:hidden;min-width:0">' +
      '<div style="display:flex;align-items:center;gap:8px;padding:12px 12px 8px"><b style="flex:1;font-size:15px">⚙️ إعدادات الطباعة</b><button data-x style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>' +
      '<div class="tb" data-tb></div><div class="bd" data-bd></div></div>';
    var $ = function (s) { return root.querySelector(s); };
    $('[data-x]').onclick = root._gmtClose; root.addEventListener('click', function (e) { if (e.target === root) root._gmtClose(); });
    var TABS = [['printers', '🖨️ الطابعات'], ['media', '🎞️ الرولات'], ['set', '⚙️ الإعدادات'], ['tests', '🧪 اختبارات'], ['tpl', '🎨 القوالب'], ['jobs', '📒 سجلّ الطباعة'], ['groups', '🗂️ المجموعات'], ['log', '📜 السجلّ التقني']], jf = { r: '', q: '' };
    function tabs() { $('[data-tb]').innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (cur === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join(''); var on = $('[data-tb] .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); $('[data-tb]').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { cur = b.getAttribute('data-t'); st = ''; draw(); } }; }
    function pOpts(sel) { return P.printers().map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); }
    /* الرولات المناسبة للطابعة المختارة فقط — طابعة الملصقات ما بتطبع A4 فلا نعرضه لها (A4 لطابعة النظام) */
    function okFor(m, pid) { var p = P.getPrinter(pid || selP), M = p && P.MODELS[p.model]; if (!M || !M.paperTypes.length) return true; return M.paperTypes.indexOf(m.type) >= 0 || m.type === 'continuous' || m.type === 'thermal' || m.type === 'blackmark'; }
    function mOpts(sel) { return P.media().filter(function (m) { return okFor(m) || m.id === sel; }).map(function (m) { return '<option value="' + m.id + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(m.name) + ' — ' + m.w + '×' + m.h + '</option>'; }).join(''); }
    function pair() { return '<div class="row"><label>الطابعة<select data-sp>' + pOpts(selP) + '</select></label><label>الرول<select data-sm>' + mOpts(selM) + '</select></label></div>'; }
    function bindPair() { var a = $('[data-sp]'), b = $('[data-sm]'); if (a) a.onchange = function () { selP = a.value; draw(); }; if (b) b.onchange = function () { selM = b.value; draw(); }; }
    function msg(t, bad) { var e = $('[data-msg]'); if (e) { e.textContent = t || ''; e.className = 'nt ' + (bad ? 'bad' : 'good'); } }

    function vPrinters() {
      var pl = P.platform(), h = '<div class="nt" style="margin-bottom:8px">اتّصالات متاحة على هذا الجهاز: ' + ['bluetooth:بلوتوث', 'usb:USB', 'serial:Serial', 'wifi:Wi-Fi', 'system:طابعة النظام'].map(function (x) { var k = x.split(':')[0]; return '<span class="tag ' + (pl[k] ? '' : 'warn') + '">' + x.split(':')[1] + (pl[k] ? ' ✓' : ' ✗') + '</span>'; }).join('') + '<br>USB/Wi-Fi: ' + esc(pl.why.usb) + ' · ' + esc(pl.why.serial) + ' · ' + esc(pl.why.wifi) + '</div>';
      h += P.printers().map(function (p) {
        var M = P.MODELS[p.model] || {}, isDef = (P.active().printer || {}).id === p.id, conns = P.connectionsFor(p.model);
        return '<div class="card' + (isDef ? ' def' : '') + (p.enabled ? '' : ' off') + '" data-pid="' + p.id + '">' +
          '<div class="row"><b style="flex:1">' + esc(p.name) + (isDef ? ' <span class="good">· الافتراضية</span>' : '') + '</b></div>' +
          '<div class="row"><label>الاسم<input data-f="name" value="' + esc(p.name) + '"></label><label>الموديل<select data-f="model">' + Object.keys(P.MODELS).map(function (k) { return '<option value="' + k + '"' + (k === p.model ? ' selected' : '') + '>' + esc(P.MODELS[k].name) + '</option>'; }).join('') + '</select></label>' +
          '<label>الاتّصال<select data-f="conn">' + (conns.length ? conns : ['—']).map(function (c) { return '<option value="' + c + '"' + (c === p.conn ? ' selected' : '') + '>' + ({ bluetooth: 'بلوتوث', system: 'طابعة النظام', usb: 'USB', serial: 'Serial', wifi: 'Wi-Fi' }[c] || c) + '</option>'; }).join('') + '</select></label>' + (M.languages ? '<label>لغة الأوامر<select data-f="language">' + M.languages.map(function (l) { return '<option value="' + l + '"' + ((p.language || M.language) === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></label>' : '') + '</div>' +
          '<div class="row"><label>الدقّة (نقطة/إنش)<input data-f="dpi" type="number" value="' + (p.dpi || '') + '" style="width:90px"></label><label>أقصى عرض (مم)<input data-f="maxW" type="number" value="' + (p.maxW || '') + '" style="width:90px"></label>' + (M.protocol === 'transport' && p.conn === 'serial' ? '<label>سرعة Serial (baud)<input data-f="serialBaudRate" type="number" min="1200" max="921600" step="1" value="' + (p.serialBaudRate || 9600) + '" style="width:110px" title="9600 افتراضي غير مؤكّد؛ راجع دليل الطابعة"></label>' : '') + '</div>' +
          '<div class="nt">' + (p.detected ? '🔎 ' + esc(p.detected.note) : 'لم تُعرَّف بعد من الجهاز — اضغط «تعرّف على الطابعة» (شغّلها وقرّبها).') + '</div>' +
          '<div class="nt">' + esc(M.note || '') + '</div>' +
          (p.lastError ? '<div class="nt bad">آخر خطأ: ' + esc(p.lastError) + '</div>' : '') + (p.lastOk ? '<div class="nt good">آخر إرسال ناجح: ' + esc(p.lastOk.slice(0, 16).replace('T', ' ')) + '</div>' : '') +
          '<div class="row">' + (p.conn === 'usb' && pl.usb ? '<button class="b p" data-a="connect">🔌 ربط طابعة USB</button>' : '') + (p.conn === 'serial' && pl.serial ? '<button class="b p" data-a="connect">🔌 ربط Serial</button>' : '') + '<button class="b p" data-a="identify">🔎 تعرّف على الطابعة</button><button class="b g" data-a="def">⭐ افتراضية</button><button class="b" data-a="toggle">' + (p.enabled ? '⏸ تعطيل' : '▶ تفعيل') + '</button><button class="b r" data-a="del">🗑 حذف</button></div>' + ((p.conn === 'usb' && !pl.usb) ? '<div class="nt warn">زرّ الربط مخفيّ: ' + esc(pl.why.usb) + '</div>' : '') + ((p.conn === 'serial' && !pl.serial) ? '<div class="nt warn">زرّ الربط مخفيّ: ' + esc(pl.why.serial) + '</div>' : '') + '</div>';
      }).join('') || '<div class="nt">ما في طابعات — أضف أوّل طابعة.</div>';
      h += '<div class="row"><button class="b p" data-a="add">➕ إضافة طابعة (Phomemo M110)</button><button class="b" data-a="addsys">➕ طابعة النظام (A4)</button></div><div data-msg class="nt"></div>';
      return h;
    }
    function vMedia() {
      var m = P.getMedia(selM) || P.media()[0], h = '<div class="row"><label>الرول<select data-sm>' + mOpts(m && m.id) + '</select></label></div>';
      if (m) {
        var ar = P.printArea(m), T = P.MEDIA_TYPES;
        h += '<div class="card" data-mid="' + m.id + '"><div class="row"><label>الاسم<input data-mf="name" value="' + esc(m.name) + '"></label><label>النوع<select data-mf="type">' + Object.keys(T).map(function (k) { return '<option value="' + k + '"' + (k === m.type ? ' selected' : '') + '>' + esc(T[k].name) + '</option>'; }).join('') + '</select></label></div>' +
          '<div class="row"><label>العرض (مم)<input data-mf="w" type="number" step="0.5" value="' + m.w + '" style="width:80px"></label><label>الطول (مم)<input data-mf="h" type="number" step="0.5" value="' + m.h + '" style="width:80px"' + (T[m.type].fixedH ? '' : ' title="رول متّصل: الطول يحدّده التصميم"') + '></label>' +
          '<label>الفاصل (مم)<input data-mf="gap" type="number" step="0.5" value="' + m.gap + '" style="width:80px"></label></div>' +
          '<div class="row"><label>هامش أعلى<input data-mg="t" type="number" step="0.5" value="' + m.margins.t + '" style="width:64px"></label><label>أسفل<input data-mg="b" type="number" step="0.5" value="' + m.margins.b + '" style="width:64px"></label><label>يمين<input data-mg="r" type="number" step="0.5" value="' + m.margins.r + '" style="width:64px"></label><label>يسار<input data-mg="l" type="number" step="0.5" value="' + m.margins.l + '" style="width:64px"></label></div>' +
          '<div class="row"><label>الاتّجاه<select data-mf="orient"><option value="portrait"' + (m.orient === 'portrait' ? ' selected' : '') + '>عمودي</option><option value="landscape"' + (m.orient === 'landscape' ? ' selected' : '') + '>أفقي</option></select></label>' +
          '<label>الاستشعار<select data-mf="sensor">' + [['gap', 'فواصل'], ['mark', 'علامة سوداء'], ['none', 'بلا (متّصل)']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === m.sensor ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
          '<label>التغذية<select data-mf="feed">' + [['auto', 'تلقائية'], ['manual', 'يدوية']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === m.feed ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>' +
          '<div class="nt">منطقة الطباعة الفعلية: <b>' + ar.w + '×' + ar.h + ' مم</b> · ' + (T[m.type].continuous ? 'رول متّصل — قصّ يدوي، الطول يتحدّد من التصميم ± فاصل القصّ.' : 'الملصقات بطول ثابت.') + '</div>' +
          '<div class="row"><label>ربط بطابعة معيّنة<select data-mf-pr><option value="">كلّ الطابعات</option>' + pOpts((m.printers || [])[0]) + '</select></label></div>' +
          '<div class="row"><button class="b g" data-a="mdef">⭐ افتراضي</button><button class="b" data-a="mcopy">⧉ نسخ</button><button class="b r" data-a="mdel">🗑 حذف</button></div></div>';
      }
      h += '<div class="row"><button class="b p" data-a="madd">➕ رول مخصّص</button><label>مقاس جاهز<select data-preset><option value="">— اختر لإضافته —</option>' + P.PRESETS.map(function (x, i) { return okFor({ type: x[1] }) ? '<option value="' + i + '">' + x[0] + ' (' + P.MEDIA_TYPES[x[1]].name.split(' (')[0] + ')</option>' : ''; }).join('') + '</select></label></div><div data-msg class="nt"></div>';
      return h;
    }
    function vSet() {
      var p = P.getPrinter(selP), m = P.getMedia(selM); if (!p || !m) return '<div class="nt bad">أضف طابعة ورولاً أوّلاً.</div>';
      var s = P.settingsFor(p.id, m.id);
      return pair() + '<div class="card"><div class="nt">إعدادات <b>' + esc(p.name) + '</b> على <b>' + esc(m.name) + '</b> — مستقلّة عن أيّ زوج آخر.</div>' +
        '<div class="row"><label>الكثافة (1–15)<input data-sf="dens" type="range" min="1" max="15" value="' + s.dens + '"><span>' + s.dens + '</span></label><label>السرعة (1–5)<input data-sf="speed" type="range" min="1" max="5" value="' + s.speed + '"><span>' + s.speed + '</span></label>' +
        '<label>عدد النسخ<input data-sf="copies" type="number" min="1" max="500" value="' + s.copies + '" style="width:70px"></label></div>' +
        '<div class="row"><label>إزاحة أفقية (مم)<input data-sf="offX" type="number" step="0.25" value="' + s.offX + '" style="width:80px"></label><label>إزاحة عمودية (مم)<input data-sf="offY" type="number" step="0.25" value="' + s.offY + '" style="width:80px"></label></div>' +
        '<div class="nt">الدقّة: ' + (p.dpi || '—') + ' نقطة/إنش · الاتجاه من إعداد الرول. الإزاحة تُجرَّب بـ«اختبار المعايرة» ثمّ تُثبَّت.</div></div><div data-msg class="nt"></div>';
    }
    function vTests() {
      var p = P.getPrinter(selP), m = P.getMedia(selM), v = P.validate({ printerId: selP, mediaId: selM });
      return pair() + '<div class="card">' + (v.errors.length ? '<div class="bad">' + v.errors.map(esc).join('<br>') + '</div>' : '<div class="good">الإعدادات صالحة للطباعة</div>') + (v.warnings.length ? '<div class="warn">' + v.warnings.map(esc).join('<br>') + '</div>' : '') + '</div>' +
        '<div class="row"><button class="b p" data-test="connect">📶 اختبار اتّصال</button><button class="b" data-test="print">🖨️ اختبار طباعة</button><button class="b" data-test="dims">📏 اختبار أبعاد</button><button class="b" data-test="calib">🎯 اختبار معايرة</button></div>' +
        '<div class="nt">«المعايرة»: يُطبع خطّ أعلى وأسفل الملصق وصليب بالمركز — إن انزاح، عدّل الإزاحة من تبويب ⚙️ وأعد الاختبار. نجاح الإرسال ≠ تأكيد ظهوره على الورق (الطابعة لا تُرجع تأكيداً).</div><div data-msg class="nt"></div>';
    }
    function vTpl() {
      var T = global.GMTTpl, h = '<div class="nt" style="margin-bottom:6px">قوالب الملصقات: صمّم مرّة وطبعها على أيّ منتج/كرتونة/شحنة/كفالة. القوالب الجاهزة ⭐ للقراءة فقط — التعديل ينشئ نسخة.</div><div class="row"><button class="b p" data-a="dsg">🎨 فتح محرّر القوالب</button></div>';
      if (T) h += T.list().map(function (t) { return '<div class="card"><div class="row"><b style="flex:1">' + (t.sys ? '⭐ ' : '') + esc(t.name) + '</b><span class="tag">' + esc(T.KINDS[t.kind] || t.kind) + '</span><span class="tag">' + t.w + '×' + t.h + '</span><button class="b" data-dsg="' + t.id + '">تعديل</button></div></div>'; }).join(''); else h += '<div class="nt">اضغط «فتح محرّر القوالب» لتحميل الطبقة.</div>';
      return h;
    }
    function openDsg(id) {
      var base = '', ld = function (src, ok) { if (ok()) return Promise.resolve(); return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = base + src + '?v=20261215b295'; s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل ' + src)); }; doc.head.appendChild(s); }); };
      ld('gmt-print-tpl.js', function () { return !!global.GMTTpl; }).then(function () { return ld('gmt-print-designer.js', function () { return !!(global.GMTTpl && global.GMTTpl.openDesigner); }); }).then(function () { root._gmtClose(); global.GMTTpl.openDesigner(id); }).catch(function (e) { st = { t: '❌ ' + e.message, bad: 1 }; draw(); });
    }
    function vLog() {
      var L = P.getLog(), pn = function (id) { var p = P.getPrinter(id); return p ? p.name : '—'; };
      return '<div class="row"><b style="flex:1">آخر ' + L.length + ' عملية</b><button class="b r" data-a="clr">مسح السجلّ</button></div>' + (L.slice(0, 80).map(function (e) {
        return '<div class="card"><div class="' + (e.ok ? 'good' : 'bad') + '">' + (e.ok ? '✔' : '✘') + ' ' + esc(e.op || '') + ' · ' + esc(pn(e.printerId)) + '</div><div class="nt">' + esc((e.at || '').slice(0, 19).replace('T', ' ')) + (e.job ? ' · ' + esc(e.job) : '') + '<br>' + esc(e.reason || '') + (e.result ? ' ⇒ ' + esc(e.result) : '') + '</div></div>'; }).join('') || '<div class="nt">السجلّ فاضي.</div>');
    }
    /* (PRT-F12) 📒 من طبع · ماذا · كم · أيّ طابعة ورول · متى · النتيجة — عمليات هذا الجهاز، الأحدث أوّلاً */
    function jobRows() {
      var all = P.getLog().filter(P.isJob), q = jf.q.trim().toLowerCase();
      var L = all.filter(function (e) { return (!jf.r || (jf.r === 'ok') === !!e.ok) && (!q || [e.who, P.JOB_KIND[e.op], e.title, e.group, e.ref, e.printer, e.media, e.result, e.reason].join(' ').toLowerCase().indexOf(q) >= 0); });
      return '<div class="nt" data-jn>' + L.length + ' من ' + all.length + ' عملية على هذا الجهاز</div>' + (L.slice(0, 150).map(function (e) {
        var pr = e.printer || (P.getPrinter(e.printerId) || {}).name || '—';
        return '<div class="card" data-job><div class="row" style="margin:0"><b class="' + (e.ok ? 'good' : 'bad') + '">' + (e.ok ? '✔ أُرسلت' : '✘ فشلت') + '</b><b style="flex:1;min-width:120px;overflow-wrap:anywhere">' + esc(P.JOB_KIND[e.op]) + (e.group || e.title ? ' — ' + esc(e.group || e.title) : '') + '</b><span class="tag">' + (e.count == null ? '—' : esc(e.count) + ' ملصق') + '</span></div>' +
          '<div class="nt" style="color:#334155">👤 ' + esc(e.who || 'غير معروف') + ' · 🖨️ ' + esc(pr) + ' · 🎞️ ' + esc(e.media || '—') + (e.ref ? ' · مرجع ' + esc(e.ref) : '') + '<br>🕒 ' + esc(new Date(e.at).toLocaleString('ar-SY', { dateStyle: 'medium', timeStyle: 'short' })) + (e.ok ? '' : '<br><span class="bad">' + esc(e.reason || '') + (e.result ? ' ⇒ ' + esc(e.result) : '') + '</span>') + '</div></div>'; }).join('') || '<div class="nt">' + (all.length ? 'لا نتائج لهذا الفلتر.' : 'لا عمليات طباعة على هذا الجهاز بعد.') + '</div>');
    }
    function vJobs() {
      var adm = false; try { adm = !!(global.GMTRole && global.GMTRole.isAdmin && global.GMTRole.isAdmin() && global.GMTOpLog && global.GMTOpLog.open); } catch (_) {}
      return '<div class="row"><input data-jq type="search" placeholder="بحث: موظّف · منتج · طابعة…" aria-label="بحث بسجلّ الطباعة" value="' + esc(jf.q) + '" style="flex:1 1 150px"><select data-jr aria-label="النتيجة">' + [['', 'كلّ النتائج'], ['ok', '✔ أُرسلت'], ['bad', '✘ فشلت']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === jf.r ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        (adm ? '<div class="row"><button class="b" data-a="jall">🌐 طباعة باقي الأجهزة (سجلّ العمليات)</button></div>' : '') + '<div class="nt">«أُرسلت» = وصلت للطابعة؛ الطابعة لا تؤكّد خروج الورق.</div><div data-jl>' + jobRows() + '</div>';
    }
    function vGroups() { return '<div class="nt" style="margin-bottom:8px">مجموعات ملصقات محفوظة بالاسم على هذا الجهاز (مثل كراتين فاتورة)، وطابور يطبعها ورا بعض ويتوقّف بين كلّ مجموعتين.</div><div class="row"><button class="b p" data-a="grp">🗂️ فتح المجموعات والطابور</button></div><div data-msg class="nt"></div>'; }
    function draw() {
      tabs(); var h = cur === 'printers' ? vPrinters() : cur === 'media' ? vMedia() : cur === 'set' ? vSet() : cur === 'tests' ? vTests() : cur === 'tpl' ? vTpl() : cur === 'jobs' ? vJobs() : cur === 'groups' ? vGroups() : vLog();
      $('[data-bd]').innerHTML = h; bindPair(); wire(); msg(st.t, st.bad);
      if (!root.contains(doc.activeElement)) { root.tabIndex = -1; root.style.outline = 'none'; root.focus({ preventScroll: true }); }   /* Esc يبقى يعمل بعد إعادة الرسم */
    }
    function wire() {
      var bd = $('[data-bd]');
      bd.querySelectorAll('[data-pid] [data-f]').forEach(function (el) { el.onchange = function () { var id = el.closest('[data-pid]').getAttribute('data-pid'), k = el.getAttribute('data-f'), v = el.value; if (k === 'dpi' || k === 'maxW' || k === 'serialBaudRate') v = +v || null; var patch = {}; patch[k] = v; if (k === 'model') { var M = P.MODELS[v]; patch.serialBaudRate = 9600; patch.dpi = M.dpi; patch.maxW = M.maxW; patch.conn = P.connectionsFor(v)[0] || M.conns[0] || ''; patch.language = M.language || 'TSPL'; } P.updatePrinter(id, patch); draw(); }; });
      bd.querySelectorAll('[data-pid] [data-a]').forEach(function (b) { b.onclick = async function () {
        var id = b.closest('[data-pid]').getAttribute('data-pid'), a = b.getAttribute('data-a');
        if (a === 'def') { P.setDefaultPrinter(id); selP = id; draw(); } else if (a === 'toggle') { P.updatePrinter(id, { enabled: !P.getPrinter(id).enabled }); draw(); }
        else if (a === 'del') { if (global.confirm('حذف الطابعة وإعداداتها؟ (لا يُمسّ غيرها)')) { P.removePrinter(id); selP = (P.active().printer || {}).id || ''; draw(); } }
        else if (a === 'connect' || a === 'identify') { b.disabled = true; msg('📶 جارٍ طلب الإذن والاتّصال…'); try { var result = a === 'connect' ? await P.runTest('connect', id) : await P.identify(id); if (result && result.ok === false) throw new Error(result.error || 'فشل الاتصال'); st = { t: '✔ ' + (result.note || (result.info && result.info.name) || 'تم الاتصال') }; } catch (e) { st = { t: '❌ ' + (e && e.message || e), bad: 1 }; } draw(); }
      }; });
      bd.querySelectorAll('[data-a="add"]').forEach(function (b) { b.onclick = function () { var p = P.addPrinter({ model: 'phomemo-m110', name: 'Phomemo M110' }); selP = p.id; draw(); }; });
      bd.querySelectorAll('[data-a="addsys"]').forEach(function (b) { b.onclick = function () { var p = P.addPrinter({ model: 'system', name: 'طابعة النظام (A4)' }); selP = p.id; draw(); }; });
      bd.querySelectorAll('[data-mid] [data-mf]').forEach(function (el) { el.onchange = function () { var id = el.closest('[data-mid]').getAttribute('data-mid'), k = el.getAttribute('data-mf'), v = el.value, n = ['w', 'h', 'gap'].indexOf(k) >= 0; var patch = {}; patch[k] = n ? +v : v; P.updateMedia(id, patch); draw(); }; });
      bd.querySelectorAll('[data-mid] [data-mg]').forEach(function (el) { el.onchange = function () { var id = el.closest('[data-mid]').getAttribute('data-mid'), mg = {}; mg[el.getAttribute('data-mg')] = +el.value; P.updateMedia(id, { margins: mg }); draw(); }; });
      var bp = bd.querySelector('[data-mf-pr]'); if (bp) bp.onchange = function () { P.updateMedia(selM, { printers: bp.value ? [bp.value] : [] }); draw(); };
      bd.querySelectorAll('[data-mid] [data-a]').forEach(function (b) { b.onclick = function () { var id = b.closest('[data-mid]').getAttribute('data-mid'), a = b.getAttribute('data-a');
        if (a === 'mdef') { P.setDefaultMedia(id); st = { t: '✔ صار الرول الافتراضي' }; } else if (a === 'mcopy') { selM = P.copyMedia(id).id; } else if (a === 'mdel') { if (global.confirm('حذف الرول وإعداداته؟')) { P.removeMedia(id); selM = (P.active().media || {}).id || ''; } } draw(); }; });
      bd.querySelectorAll('[data-a="madd"]').forEach(function (b) { b.onclick = function () { selM = P.addMedia({ name: 'رول مخصّص', type: 'die-cut', w: 40, h: 30 }).id; draw(); }; });
      var ps = bd.querySelector('[data-preset]'); if (ps) ps.onchange = function () { if (ps.value === '') return; var x = P.PRESETS[+ps.value]; selM = P.addMedia({ name: x[0], type: x[1], w: x[2], h: x[3] }).id; draw(); };
      bd.querySelectorAll('[data-sf]').forEach(function (el) { el.onchange = function () { var patch = {}; patch[el.getAttribute('data-sf')] = +el.value; P.setSettings(selP, selM, patch); draw(); }; });
      bd.querySelectorAll('[data-a="dsg"]').forEach(function (b) { b.onclick = function () { openDsg(); }; });
      bd.querySelectorAll('[data-dsg]').forEach(function (b) { b.onclick = function () { openDsg(b.getAttribute('data-dsg')); }; });
      var jq = bd.querySelector('[data-jq]'), jr = bd.querySelector('[data-jr]'), jp = function () { jf.q = jq.value; jf.r = jr.value; bd.querySelector('[data-jl]').innerHTML = jobRows(); };
      if (jq) { jq.oninput = jp; jr.onchange = jp; }
      bd.querySelectorAll('[data-a="jall"]').forEach(function (b) { b.onclick = async function () {
        if (global.GMTOpLog.labels && global.GMTOpLog.labels.actions) global.GMTOpLog.labels.actions.print_job = 'طباعة';
        await global.GMTOpLog.open({ cat: 'system' }); var i = doc.querySelector('#gmt-oplog-ov .ol-q'); if (i) { i.value = 'طباعة'; i.dispatchEvent(new Event('input', { bubbles: true })); }
      }; });
      bd.querySelectorAll('[data-a="grp"]').forEach(function (b) { b.onclick = function () {
        var go = function () { root._gmtClose(); global.GMTPrintGroups.open(); }; if (global.GMTPrintGroups) return go();
        var s = doc.createElement('script'); s.src = BASE + 'gmt-print-groups.js?v=20261215b337'; s.onload = go; s.onerror = function () { msg('❌ تعذّر تحميل المجموعات — تأكّد من الإنترنت وأعد المحاولة', true); }; doc.head.appendChild(s);
      }; });
      bd.querySelectorAll('[data-a="clr"]').forEach(function (b) { b.onclick = function () { if (global.confirm('مسح السجلّ التقني؟ يُمسح معه «📒 سجلّ الطباعة» على هذا الجهاز.')) { P.clearLog(); draw(); } }; });
      bd.querySelectorAll('[data-test]').forEach(function (b) { b.onclick = async function () {
        b.disabled = true; msg('⏳ ' + b.textContent + '…'); var r;
        try { r = await P.runTest(b.getAttribute('data-test'), selP, selM); } catch (e) { r = { ok: false, error: e && e.message || String(e) }; }
        st = r.ok ? { t: '✔ تمّ ' + (r.info ? '— متّصل: ' + r.info.name : '— أُرسل للطابعة (تأكّد بالنظر للورق)') } : { t: '❌ ' + (r.error || (r.errors || []).join(' · ') || (r.duplicate ? 'مكرّر' : 'فشل')), bad: 1 }; draw();
      }; });
    }
    draw(); return root;
  }

  /* شريط مصغّر داخل أيّ نافذة طباعة: الطابعة · الرول · ⚙️ */
  function bar(el) {
    if (!el) return null;
    function paint() {
      var A = P.active(), v = P.validate({}), h = '<span style="font-weight:800">🖨️ ' + esc(A.printer ? A.printer.name : 'بلا طابعة') + '</span> · <span>🎞️ ' + esc(A.media ? A.media.name + ' (' + A.media.w + '×' + A.media.h + ')' : 'بلا رول') + '</span>' +
        (A.printer && A.printer.detected ? ' <span style="color:#0f766e">✓ مربوطة</span>' : A.printer ? ' <button data-prid title="ربط الطابعة بالبلوتوث والتعرّف على موديلها" style="border:1px solid #fdba74;background:#fff7ed;color:#9a3412;border-radius:8px;padding:2px 8px;font:inherit;font-weight:800;cursor:pointer">🔎 اربط الطابعة</button>' : '') +
        (v.ok ? '' : ' <span style="color:#b91c1c;font-weight:800">⚠ ' + esc(v.errors[0]) + '</span>') + (v.ok && v.warnings.length ? ' <span style="color:#b45309">⚠ ' + esc(v.warnings[0]) + '</span>' : '') +
        ' <button data-prs style="border:0;background:#e2e8f0;border-radius:8px;padding:3px 9px;font:inherit;font-weight:800;cursor:pointer">⚙️ إعدادات الطباعة</button>';
      el.innerHTML = h; var b = el.querySelector('[data-prs]'); if (b) b.onclick = function () { openSettings('printers'); };
      var q = el.querySelector('[data-prid]'); if (q) q.onclick = function () { q.disabled = true; q.textContent = '📶 جارٍ الربط…'; P.identify(A.printer.id).then(paint, function (e) { paint(); var s = document.createElement('span'); s.style.cssText = 'color:#b91c1c;font-weight:800;flex-basis:100%'; s.textContent = '❌ ' + (e && e.message || e); el.appendChild(s); }); };
    }
    paint(); var on = function () { if (el.isConnected) paint(); else global.removeEventListener('gmt-print-changed', on); }; global.addEventListener('gmt-print-changed', on); return { paint: paint };
  }
  P.openSettings = openSettings; P.bar = bar;
})(window);
