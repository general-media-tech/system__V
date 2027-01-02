/* ═══════════════════════════════════════════════════════════════════════════
   gmt-print-ui.js — واجهة إعدادات الطباعة (PRT-F07 · PROMPT 1 · المالك seq 2208)
   «حط تعرّف على الطابعة وهذول الإعدادات في كلّ مكان فيه طباعة»
   GMTPrint.openSettings([tab])  — نافذة: 📋 المهامّ · 🖨️ الطابعات · 🎞️ الرولات (+ الرول المركّب) · ⚙️ الإعدادات · 🧪 اختبارات · 📒 سجلّ الطباعة · 📜 السجلّ التقني · 🗂️ المجموعات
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
    var TABS = [['tasks', '📋 المهامّ'], ['printers', '🖨️ الطابعات'], ['media', '🎞️ الرولات'], ['set', '⚙️ الإعدادات'], ['tests', '🧪 اختبارات'], ['tpl', '🎨 القوالب'], ['jobs', '📒 سجلّ الطباعة'], ['groups', '🗂️ المجموعات'], ['log', '📜 السجلّ التقني']], jf = { r: '', q: '' };
    function tabs() { $('[data-tb]').innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (cur === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join(''); var on = $('[data-tb] .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); $('[data-tb]').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { cur = b.getAttribute('data-t'); st = ''; draw(); } }; }
    var tk = null; var JF = { st: 'all', q: '', days: 0, kind: 'all' };
    function pOpts(sel) { return P.printers().map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); }
    /* الرولات المناسبة للطابعة المختارة فقط — طابعة الملصقات ما بتطبع A4 فلا نعرضه لها (A4 لطابعة النظام) */
    function okFor(m, pid) { var p = P.getPrinter(pid || selP), M = p && P.MODELS[p.model]; if (!M || !M.paperTypes.length) return true; return M.paperTypes.indexOf(m.type) >= 0 || m.type === 'continuous' || m.type === 'thermal' || m.type === 'blackmark'; }
    function mOpts(sel) { return P.media().filter(function (m) { return okFor(m) || m.id === sel; }).map(function (m) { return '<option value="' + m.id + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(m.name) + ' — ' + m.w + '×' + m.h + '</option>'; }).join(''); }
    function pair() { return '<div class="row"><label>الطابعة<select data-sp>' + pOpts(selP) + '</select></label><label>الرول<select data-sm>' + mOpts(selM) + '</select></label></div>'; }
    function bindPair() { var a = $('[data-sp]'), b = $('[data-sm]'); if (a) a.onchange = function () { selP = a.value; draw(); }; if (b) b.onchange = function () { selM = b.value; draw(); }; }
    function msg(t, bad) { var e = $('[data-msg]'); if (e) { e.textContent = t || ''; e.className = 'nt ' + (bad ? 'bad' : 'good'); } }

    /* (PRT-Y02) بطاقة الطابعة: شو بتطبع · عرضها · كيف بتنوصل · انجرّبت ولّا لأ */
    function card(p) {
      var f = P.profileOf(p); if (!f) return ''; var S = { ok: ['good', '✅ مجرّبة: الورقة طلعت مزبوطة'], bad: ['bad', '⚠️ آخر تجربة طلعت فيها مشكلة'], none: ['warn', 'لسّا ما انجرّبت — جرّبها من 🧪 اختبارات'] }[f.state];
      return '<div class="nt" data-prof="' + f.state + '">🧠 بتطبع: <b>' + (f.docs.map(function (d) { return P.DOCS[d].name; }).join(' · ') || '—') + '</b>' + (f.printW ? ' · عرض الطباعة ' + f.printW + ' مم' : '') + (f.link.via ? ' · ' + f.link.via : '') + ' · <span class="' + S[0] + '">' + S[1] + '</span></div>';
    }
    /* مين بيطبع شو — لحاله، وفيك تثبّت طابعة */
    function routes() {
      var R = P.config().def.route || {};
      return '<div class="card" data-routes><b>🧠 مين بيطبع شو</b>' + Object.keys(P.DOCS).map(function (k) {
        var b = P.pick(k, { idle: true }), L = P.printers().filter(function (p) { return P.profileOf(p).docs.indexOf(k) >= 0; });
        return '<div class="row"><span style="flex:1 1 130px;font-weight:800">' + P.DOCS[k].name + '</span><select data-route="' + k + '" style="flex:1 1 170px;min-width:0"><option value="">النظام بيختار' + (!R[k] && b.ok ? ' (' + esc(b.printer.name) + ')' : '') + '</option>' + L.map(function (p) { return '<option value="' + p.id + '"' + (R[k] === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' + (b.ok ? '' : '<span class="nt" style="flex-basis:100%">' + (k === 'page' ? 'بتنطبع من نافذة طباعة الجهاز' : esc(b.why)) + '</span>') + '</div>';
      }).join('') + '</div>';
    }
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
          '<div class="nt">' + esc(M.note || '') + '</div>' + card(p) +
          (p.lastError ? '<div class="nt bad">آخر خطأ: ' + esc(p.lastError) + '</div>' : '') + (p.lastOk ? '<div class="nt good">آخر إرسال ناجح: ' + esc(p.lastOk.slice(0, 16).replace('T', ' ')) + '</div>' : '') +
          '<div class="row">' + (p.conn === 'usb' && pl.usb ? '<button class="b p" data-a="connect">🔌 ربط طابعة USB</button>' : '') + (p.conn === 'serial' && pl.serial ? '<button class="b p" data-a="connect">🔌 ربط Serial</button>' : '') + '<button class="b p" data-a="identify">🔎 تعرّف على الطابعة</button><button class="b g" data-a="def">⭐ افتراضية</button><button class="b" data-a="toggle">' + (p.enabled ? '⏸ تعطيل' : '▶ تفعيل') + '</button><button class="b r" data-a="del">🗑 حذف</button></div>' + ((p.conn === 'usb' && !pl.usb) ? '<div class="nt warn">زرّ الربط مخفيّ: ' + esc(pl.why.usb) + '</div>' : '') + ((p.conn === 'serial' && !pl.serial) ? '<div class="nt warn">زرّ الربط مخفيّ: ' + esc(pl.why.serial) + '</div>' : '') + '</div>';
      }).join('') || '<div class="nt">ما في طابعات — أضف أوّل طابعة.</div>';
      h += routes();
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
        '<div class="row"><button class="b p" data-test="connect">📶 اختبار اتّصال</button><button class="b" data-test="print">🖨️ اختبار طباعة</button><button class="b" data-test="dims">📏 اختبار أبعاد</button><button class="b" data-test="calib">🎯 اختبار معايرة</button><button class="b" data-test="full">🧾 ورقة شاملة (عربي وصور)</button><button class="b" data-test="batch">🔢 دفعة مرقّمة (٥ ملصقات)</button></div>' +
        '<div class="nt">«المعايرة»: يُطبع خطّ أعلى وأسفل الملصق وصليب بالمركز — إن انزاح، عدّل الإزاحة من تبويب ⚙️ وأعد الاختبار. نجاح الإرسال ≠ تأكيد ظهوره على الورق (الطابعة لا تُرجع تأكيداً).</div>' + (tk && tk.pid === selP ? '<div class="card" data-seen><b>شفت الورقة؟</b><div class="row"><button class="b g" data-ok="1">✅ طلعت مزبوطة</button><button class="b r" data-ok="0">❌ طلعت غلط</button></div></div>' : '') + '<div data-msg class="nt"></div>';
    }
    function vTpl() {
      var T = global.GMTTpl, h = '<div class="nt" style="margin-bottom:6px">قوالب الملصقات: صمّم مرّة وطبعها على أيّ منتج/كرتونة/شحنة/كفالة. القوالب الجاهزة ⭐ للقراءة فقط — التعديل ينشئ نسخة.</div><div class="row"><button class="b p" data-a="dsg">🎨 فتح محرّر القوالب</button></div>';
      if (T) h += T.list().map(function (t) { return '<div class="card"><div class="row"><b style="flex:1">' + (t.sys ? '⭐ ' : '') + esc(t.name) + '</b><span class="tag">' + esc(T.KINDS[t.kind] || t.kind) + '</span><span class="tag">' + t.w + '×' + t.h + '</span><button class="b" data-dsg="' + t.id + '">تعديل</button></div></div>'; }).join(''); else h += '<div class="nt">اضغط «فتح محرّر القوالب» لتحميل الطبقة.</div>';
      return h;
    }
    function openDsg(id) {
      var base = '', ld = function (src, ok) { if (ok()) return Promise.resolve(); return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = base + src; s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل المحرّر')); }; doc.head.appendChild(s); }); };
      ld('gmt-print-tpl.js?v=20261215b2349', function () { return !!global.GMTTpl; }).then(function () { return ld('gmt-print-designer.js?v=20261215b3041', function () { return !!(global.GMTTpl && global.GMTTpl.openDesigner); }); }).then(function () { root._gmtClose(); global.GMTTpl.openDesigner(id); }).catch(function (e) { st = { t: '❌ ' + e.message, bad: 1 }; draw(); });
    }
    function vLog() {
      var L = P.getLog(), pn = function (id) { var p = P.getPrinter(id); return p ? p.name : '—'; };
      return '<div class="row"><b style="flex:1">آخر ' + L.length + ' عملية</b><button class="b r" data-a="clr">مسح السجلّ</button></div>' + (L.slice(0, 80).map(function (e) {
        return '<div class="card"><div class="' + (e.ok ? 'good' : 'bad') + '">' + (e.ok ? '✔' : '✘') + ' ' + esc(e.op || '') + ' · ' + esc(pn(e.printerId)) + '</div><div class="nt">' + esc((e.at || '').slice(0, 19).replace('T', ' ')) + (e.job ? ' · ' + esc(e.job) : '') + '<br>' + esc(e.reason || '') + (e.result ? ' ⇒ ' + esc(e.result) : '') + '</div></div>'; }).join('') || '<div class="nt">السجلّ فاضي.</div>');
    }
    /* (PRT-F28 · PROMPT 4) المهامّ والسجلّ: منتظرة · عم تنبعت · موقوفة · انبعتت · طلعت عالورق · فشلت · انقطعت · ملغاة */
    var STC = { queued: 'warn', printing: 'good', paused: 'warn', sent: 'good', done: 'good', failed: 'bad', interrupted: 'bad', cancelled: 'nt' }, KN = { label: 'باركود', order: 'أوردر', carton: 'كرتونة', product: 'منتج', canvas: 'ملصق' };
    var loc = function (t) { var d = new Date(t); if (isNaN(d)) return ''; var z = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); };   /* وقت الجهاز لا UTC */
    function vTasks() {
      var Q = P.queue; if (!Q) return '<div class="nt">المهامّ عم تتحمّل…</div>'; Q.recover();
      var L = Q.list(JF), T = Q.list({}), op = Q.list({ st: 'open' }).length, today = T.filter(function (j) { return loc(j.end || j.at).slice(0, 10) === loc(new Date().toISOString()).slice(0, 10); }).reduce(function (n, j) { return n + (j.sent || 0); }, 0);
      var opt = function (v, t, c) { return '<option value="' + v + '"' + (String(c) === String(v) ? ' selected' : '') + '>' + t + '</option>'; };
      return '<div class="row"><div class="card" style="flex:1;margin:0;text-align:center"><b style="font-size:20px">' + op + '</b><div class="nt">بدها شغل</div></div><div class="card" style="flex:1;margin:0;text-align:center"><b style="font-size:20px">' + today + '</b><div class="nt">ملصق اليوم</div></div><div class="card" style="flex:1;margin:0;text-align:center"><b style="font-size:20px">' + T.length + '</b><div class="nt">مهمّة بالسجلّ</div></div></div>' +
        '<div class="row"><input data-tq placeholder="🔍 منتج · باركود · أوردر · كرتونة · موظّف" value="' + esc(JF.q) + '" style="flex:1 1 160px"><select data-jst>' + opt('all', 'كلّ الحالات', JF.st) + opt('open', 'بدها شغل', JF.st) + Object.keys(Q.ST).map(function (k) { return opt(k, Q.ST[k], JF.st); }).join('') + '</select><select data-jd>' + opt(0, 'كلّ الأيام', JF.days) + opt(1, 'آخر يوم', JF.days) + opt(7, 'آخر ٧ أيام', JF.days) + opt(30, 'آخر ٣٠ يوم', JF.days) + '</select></div>' +
        '<div class="row"><button class="b p" data-jx="xls">📥 اطبع من ملفّ إكسل</button><button class="b" data-jx="seq">🔢 أرقام متتابعة</button><button class="b" data-jx="csv"' + (L.length ? '' : ' disabled') + '>⬇ تصدير السجلّ</button></div>' + (vf ? vVerify() : '') + (sq ? vSeq() : '') + '<div data-msg class="nt"></div>' +
        (L.slice(0, 80).map(function (j) {
          var can = j.items && j.items.length, B = function (a, t, c) { return '<button class="b ' + (c || '') + '" data-ja="' + a + '">' + t + '</button>'; }, b = '';
          if (j.st === 'printing') b = B('pause', '⏸ إيقاف') + B('cancel', '✖ إلغاء', 'r');
          else if (['queued', 'paused', 'failed', 'interrupted'].indexOf(j.st) >= 0) b = (can ? B('run', j.sent ? '▶ كمّل الباقي (' + (j.total - j.sent) + ')' : '▶ اطبع (' + j.total + ')', 'g') : j.img ? B('re', '🔁 أعد المحاولة', 'g') : '') + B('cancel', '✖ إلغاء') + (j.sent ? '' : B('del', '🗑 حذف', 'r'));
          else { if (j.st === 'sent') b = B('ok', '✔ طلعت عالورق', 'g') + (can ? B('bad', '✘ ما طلعت كلّها') + B('vf', '🔎 تأكّد بالمسح') : ''); if (can || j.img) b += B('re', '🔁 إعادة طباعة'); }
          if (can) b += B('file', '📄 الأرقام (إكسل)') + B('pdf', '🏷️ الملصقات (PDF)');
          return '<div class="card" data-jid="' + esc(j.id) + '"><div class="row"><b style="flex:1;min-width:0;overflow-wrap:anywhere">' + esc(j.title) + '</b><span class="' + (STC[j.st] || '') + '">' + esc(Q.ST[j.st] || j.st) + '</span></div>' +
            '<div class="nt"><span class="tag">' + esc(KN[j.kind] || j.kind) + '</span>' + (j.reprintOf ? '<span class="tag">🔁 إعادة</span>' : '') + '<b>' + j.sent + ' / ' + j.total + '</b> ملصق · ' + esc(loc(j.at)) + (j.by ? ' · ' + esc(j.by) : '') + (j.pn ? ' · ' + esc(j.pn) : '') + (j.mn ? ' · ' + esc(j.mn) + ' مم' : '') + (j.cfg && j.cfg.tplN ? ' · 🎨 ' + esc(j.cfg.tplN) + ' (نسخة ' + j.cfg.tplV + ')' : '') + '</div>' +
            (j.err ? '<div class="nt bad">' + esc(j.err) + '</div>' : '') + (!can && !j.img && (j.priv || j.imgAt) ? '<div class="nt">هالمهمّة بتنطبع بس من الجهاز اللي عملها (فيها صورة أو بيانات زبون).</div>' : '') + '<div class="row">' + b + '</div></div>';
        }).join('') || '<div class="nt" style="padding:14px;text-align:center">ما في مهامّ بهالفلتر. أيّ طباعة بتعملها بتتسجّل هون لحالها.</div>') + (L.length > 80 ? '<div class="nt">ظاهر آخر ٨٠ من ' + L.length + ' — ضيّق بالبحث.</div>' : '') +
        '<div class="nt" data-tsync>' + (Q.cloud && Q.cloud.key() ? (Q.cloud.st === 'off' ? '⚠ ما وصلنا للنت — ظاهر مهامّ هالجهاز بس، وبتتزامن لحالها لمّا يرجع.' : '🔄 نفس المهامّ على كلّ أجهزة حسابك.') : 'سجّل دخولك حتى تطلع المهامّ على كلّ أجهزتك.') + '</div><div class="nt">«انبعتت» يعني وصلت للطابعة. الطابعة ما بترجّع خبر إذا طلعت عالورق، فأنت بتأكّد.</div>';
    }
    /* (PRT-F34) أرقام متتابعة — بتقترح البداية بعد آخر رقم انطبع من هالجهاز */
    var sq = null;
    function vSeq() {
      var L = function (t, k, v, w, x) { return '<label style="flex:1 1 ' + w + 'px;min-width:0">' + t + '<input data-sq="' + k + '" value="' + esc(v) + '" autocomplete="off" style="width:100%"' + (x || '') + '></label>'; };
      return '<div class="card" data-seq><div class="row"><b style="flex:1">🔢 أرقام متتابعة (كراتين · رفوف · صناديق)</b><button class="b" data-jx="sqx">✕</button></div><div class="row">' + L('الكتابة فوق (اختياري)', 'title', sq.title, 160) + L('البادئة', 'prefix', sq.prefix, 80, ' dir="ltr"') + '</div><div class="row">' + L('من', 'from', sq.from, 60, ' inputmode="numeric"') + L('إلى', 'to', sq.to, 60, ' inputmode="numeric"') + L('عدد الخانات', 'pad', sq.pad, 60, ' inputmode="numeric"') + '</div><div class="nt">' + (sq.last ? 'آخر رقم انطبع من هالجهاز بهالبادئة: <b dir="ltr">' + esc(sq.last) + '</b>. ' : '') + 'هدول للترقيم بس، ما بينربطوا بمنتج.</div><div class="row"><button class="b g" data-jx="sqgo">🖨️ كمّل للطباعة</button></div></div>';
    }
    function sqRead() { root.querySelectorAll('[data-sq]').forEach(function (i) { sq[i.getAttribute('data-sq')] = i.value; }); }
    function sqNext() { var u = P.queue.seqUsed(String(sq.prefix || '').replace(/[^A-Za-z0-9-]/g, '').toUpperCase()), p = u.pad || +sq.pad || 3; sq.last = u.last || ''; sq.pad = p; sq.from = String(u.last + 1); sq.to = String(u.last + 10); }
    /* (PRT-F29) التأكّد بالمسح: كاميرا أو سكانر أو كتابة */
    var vf = null;
    function vVerify() {
      var j = P.queue.get(vf.id); if (!j) { vf = null; return ''; } var need = {}; (j.items || []).forEach(function (i) { need[i.barcode] = i.name || i.barcode; }); var ks = Object.keys(need), sn = j.seen || {}, left = ks.filter(function (k) { return !sn[k]; });
      return '<div class="card" data-vf style="border:2px solid #0ea5e9"><div class="row"><b style="flex:1;min-width:0;overflow-wrap:anywhere">🔎 امسح ملصقات «' + esc(j.title) + '»</b><button class="b" data-jx="vfx">✕</button></div><div class="row"><input data-vfi placeholder="امسح الملصق أو اكتب رقمه" autocomplete="off" style="flex:1 1 160px"></div>' +
        (vf.r ? '<div class="' + (vf.r.ok ? 'good' : 'bad') + '">' + (vf.r.ok ? '✔ مطابق: ' + esc(vf.r.name) : '✘ ' + esc(vf.code) + ' مو من هالمهمّة') + '</div>' : '') + '<div class="nt"><b>' + (ks.length - left.length) + ' / ' + ks.length + '</b> صنف انمسح' + (left.length ? ' · ضايل: ' + left.slice(0, 4).map(function (k) { return esc(need[k]); }).join('، ') + (left.length > 4 ? ' +' + (left.length - 4) : '') : '') + '</div>' +
        (left.length ? '' : '<div class="row"><button class="b g" data-jx="vfok">✔ كلّ الأصناف مطابقة — أكّد إنّها طلعت</button></div>') + '</div>';
    }
    function xlsLib() { if (global.XLSX) return Promise.resolve(); if (global.GMTLazyLib) return global.GMTLazyLib.need('xlsx'); return new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'lib/xlsx.full.min.js?v=20261003'; s.onload = ok; s.onerror = function () { bad(new Error('تعذّر تحميل قارئ الإكسل')); }; doc.head.appendChild(s); }); }
    /* (PRT-F90) كلّ ملصق صفحة بمقاسه الحقيقي — نفس الصورة اللي بتروح للطابعة */
    async function pdfOf(j) {
      if (!(global.jspdf && global.jspdf.jsPDF)) await new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'lib/jspdf.umd.min.js?v=20261003'; s.onload = ok; s.onerror = function () { bad(new Error('تعذّر تحميل صانع الـPDF')); }; doc.head.appendChild(s); });
      var c = Object.assign({}, j.cfg || {}, { strip: false }), pdf = null, n = 0, im = {}; if (!j.items.length) throw new Error('المهمّة بلا أصناف');
      for (var i = 0; i < j.items.length; i++) {
        var it = j.items[i], r = await global.GMTPhomemo.renderAny(it, c); if (!r.ok) throw new Error((it.name || it.barcode) + ': ' + r.error);
        var w = r.canvas.width / 8, h = r.canvas.height / 8, u = r.canvas.toDataURL('image/png'), o = w > h ? 'landscape' : 'portrait';
        for (var q = 0; q < it.qty; q++) { if (!pdf) pdf = new global.jspdf.jsPDF({ unit: 'mm', format: [w, h], orientation: o, compress: true }); else pdf.addPage([w, h], o); pdf.addImage(u, 'PNG', 0, 0, w, h, 'i' + i, 'FAST'); n++; }
      }
      pdf.save('ملصقات-' + j.total + '-' + loc(j.at).slice(0, 10) + '.pdf'); return n;
    }
    /* (PRT-F90) المهامّ من باقي أجهزة الحساب: أوّل ما ينفتح التبويب وكلّ ١٥ ثانية طول ما هو مفتوح — بلا ما نمسح شي عم ينكتب */
    var cw = 0;
    function watchCloud() {
      var Q = P.queue; if (cw || !Q.cloud) return; cw = 1;
      (function tick() { if (!root.isConnected || cur !== 'tasks') { cw = 0; return; } if (doc.hidden) return void setTimeout(tick, 15000);
        var s0 = Q.cloud.st; Q.cloud.pull().then(function (ch) { var a = doc.activeElement; if ((ch || s0 !== Q.cloud.st) && root.isConnected && cur === 'tasks' && !(a && root.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) draw(); setTimeout(tick, 15000); }); })();
    }
    function wireTasks(bd) {
      var Q = P.queue; if (!Q) return; watchCloud(); var say = function (r) { st = r.ok ? { t: '✔ انبعتت ' + r.job.sent + ' من ' + r.job.total } : { t: (r.stopped === 'roll' ? '🎞️ بدّل الرول وكمّل' : r.stopped ? '⏸ وقفت' : '❌ ' + (r.error || (r.already ? 'هالمهمّة خالصة' : r.busy ? 'هالمهمّة شغّالة هلّق' : 'توقّفت'))) + (r.job ? ' — انبعت ' + r.job.sent + ' من ' + r.job.total : ''), bad: !r.stopped }; };
      var ask = function (t) { return global.GMTAsk && global.GMTAsk.confirm ? global.GMTAsk.confirm(t, { title: '🖨️ طباعة' }) : Promise.resolve(global.confirm(t)); }, prompt_ = function (t, v) { return global.GMTAsk && global.GMTAsk.prompt ? global.GMTAsk.prompt(t, { value: v }) : Promise.resolve(global.prompt(t, v)); };
      var qi = bd.querySelector('[data-tq]'); if (qi) qi.onchange = function () { JF.q = qi.value; draw(); };
      var a = bd.querySelector('[data-jst]'); if (a) a.onchange = function () { JF.st = a.value; draw(); }; var d = bd.querySelector('[data-jd]'); if (d) d.onchange = function () { JF.days = +d.value; draw(); };
      var pm = function () { return global.GMTPhomemo ? Promise.resolve() : new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'gmt-phomemo.js?v=20261215b3041'; s.onload = ok; s.onerror = function () { bad(new Error('تعذّر تحميل محرّك الطابعة')); }; doc.head.appendChild(s); }); };
      var jsb = function () { return global.JsBarcode ? Promise.resolve() : new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'lib/JsBarcode.all.min.js?v=20261003'; s.onload = ok; s.onerror = function () { bad(new Error('تعذّر تحميل راسم الباركود')); }; doc.head.appendChild(s); }); };
      var go = async function (id) { await pm(); await jsb(); var jc = (Q.get(id) || {}).cfg || {}, pr = Q.run(id, { max: jc.rollN || 0, onProgress: function (i, t) { msg('🖨️ ' + i + ' / ' + t); } }); setTimeout(function () { if (cur === 'tasks' && root.isConnected) draw(); }, 60); say(await pr); };
      var vi = bd.querySelector('[data-vfi]'); if (vi) { var hit = function (code) { code = String(code || '').trim(); if (!code || !vf) return; vf.code = code; vf.r = Q.scan(vf.id, code); draw(); }; vi.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); hit(vi.value); } }; try { if (global.GMTScan && global.GMTScan.camera) { var cb = doc.createElement('button'); cb.className = 'b'; cb.type = 'button'; cb.textContent = '📷 كاميرا'; cb.onclick = function () { global.GMTScan.camera(hit); }; vi.parentNode.appendChild(cb); } } catch (_) {} vi.focus(); }
      var spx = bd.querySelector('[data-sq="prefix"]'); if (spx) spx.onchange = function () { sqRead(); sqNext(); draw(); };
      bd.querySelectorAll('[data-jx]').forEach(function (b) { b.onclick = async function () {
        var k = b.getAttribute('data-jx');
        if (k === 'seq') { sq = { title: 'كرتونة', prefix: 'BOX-', pad: 3 }; sqNext(); draw(); } else if (k === 'sqx') { sq = null; draw(); }
        else if (k === 'sqgo') { sqRead(); var sr = Q.seq(sq); if (sr.error) { st = { t: '❌ ' + sr.error, bad: 1 }; draw(); return; } if (sr.again && !(await ask(sr.again + ' رقم من هدول انطبعوا قبل. تطبعهم مرّة تانية؟'))) return;
          try { await pm(); await jsb(); sq = null; root._gmtClose(); global.GMTPhomemo.open(sr.items); } catch (e) { st = { t: '❌ ' + (e && e.message || e), bad: 1 }; draw(); } }
        else if (k === 'vfx') { vf = null; draw(); } else if (k === 'vfok') { Q.confirm(vf.id, true); vf = null; st = { t: '✔ تأكّدت إنّها طلعت عالورق' }; draw(); }
        else if (k === 'csv') { var u = URL.createObjectURL(new Blob([Q.toCsv(Q.list(JF))], { type: 'text/csv;charset=utf-8' })), l = doc.createElement('a'); l.href = u; l.download = 'gmt-print-log-' + loc(new Date().toISOString()).slice(0, 10) + '.csv'; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1500); msg('✅ نزل الملفّ: ' + l.download); }
        else if (k === 'xls') { var f = doc.createElement('input'); f.type = 'file'; f.accept = '.xlsx,.xls,.csv'; f.setAttribute('data-xf', ''); f.style.display = 'none'; root.appendChild(f); f.onchange = async function () {
          var file = f.files[0]; f.remove(); if (!file) return;
          try {
            msg('⏳ عم أقرا الملفّ…'); await xlsLib(); var wb = global.XLSX.read(await file.arrayBuffer(), { type: 'array', raw: true }), rows = global.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }), r = Q.parseRows(rows);
            if (r.error || !r.items.length) throw new Error(r.error || 'ما في ولا سطر صالح للطباعة' + (r.bad[0] ? ' — السطر ' + r.bad[0].row + ': ' + r.bad[0].why : ''));
            var n = r.items.reduce(function (a, i) { return a + i.qty; }, 0); if (r.bad.length && !(await ask('بالملفّ ' + r.items.length + ' صنف جاهز (' + n + ' ملصق)، و' + r.bad.length + ' سطر فيه مشكلة ما رح ينطبع:\n' + r.bad.slice(0, 6).map(function (x) { return '• سطر ' + x.row + ' ' + x.name + ' — ' + x.why; }).join('\n') + (r.bad.length > 6 ? '\n+' + (r.bad.length - 6) : '') + '\n\nنكمّل بالجاهز؟'))) { msg(''); return; }
            await pm(); await jsb(); root._gmtClose(); global.GMTPhomemo.open(r.items);
          } catch (e) { st = { t: '❌ ' + (e && e.message || e), bad: 1 }; draw(); }
        }; f.click(); }
      }; });
      bd.querySelectorAll('[data-ja]').forEach(function (b) { b.onclick = async function () {
        var id = b.closest('[data-jid]').getAttribute('data-jid'), k = b.getAttribute('data-ja'), j = Q.get(id); b.disabled = true; st = '';
        try {
          if (k === 'run') await go(id);
          else if (k === 'pause') { Q.pause(id); st = { t: '⏸ بتوقف بعد هالملصق' }; } else if (k === 'cancel') { Q.cancel(id); } else if (k === 'del') { var UD = global.GMTUndoCore; if (UD && UD.offer) { var jc = JSON.parse(JSON.stringify(j)); if (Q.remove(id)) UD.offer('print', { label: 'انحذفت المهمّة «' + j.title + '»', undo: function () { Q.putBack(jc); if (root.isConnected) draw(); } }); } else if (await ask('تحذف هالمهمّة؟ ما انطبع منها شي.')) Q.remove(id); }
          else if (k === 'file') { var fu = URL.createObjectURL(new Blob([Q.fileOf(id)], { type: 'text/csv;charset=utf-8' })), fl = doc.createElement('a'); fl.href = fu; fl.download = 'ملصقات-' + j.total + '-' + loc(j.at).slice(0, 10) + '.csv'; fl.click(); setTimeout(function () { URL.revokeObjectURL(fu); }, 1500); st = { t: '✔ نزل ملفّ المهمّة — افتحه من أيّ جهاز بزرّ «اطبع من ملفّ إكسل»' }; }
          else if (k === 'pdf') { msg('⏳ عم أجهّز الملصقات…'); await pm(); await jsb(); var np = await pdfOf(j); st = { t: '✔ نزل PDF فيه ' + np + ' ملصق، كلّ صفحة ملصق ' + (j.cfg.w || '') + '×' + (j.cfg.h || '') + ' مم' }; }
          else if (k === 'vf') vf = { id: id, r: null }; else if (k === 'ok') Q.confirm(id, true);
          else if (k === 'bad') { var f = await prompt_('من أيّ ملصق بلّش ما يطلع؟ (١ إلى ' + j.total + ')', '1'); if (f != null && f !== '') { Q.confirm(id, false, f); st = { t: 'صارت ناقصة — اضغط «كمّل الباقي» لتطبع من الملصق ' + (Q.get(id).sent + 1) }; } }
          else if (k === 're') { if (await ask('إعادة طباعة «' + j.title + '» (' + j.total + ' ملصق)؟ بتتسجّل كإعادة، ما بتنشئ شي جديد.')) {
            var n = Q.reprint(id); if (n && n.id) await go(n.id);
            else if (n && n.img) { await pm(); var im = new Image(); await new Promise(function (ok, bad) { im.onload = ok; im.onerror = bad; im.src = n.img; }); var c = doc.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); var r = await P.printCanvas(c, { op: j.op, kind: j.kind, ref: j.ref, title: j.title, labelW: n.w, labelH: n.h, printerId: j.pid || undefined, mediaId: j.mid || undefined, copies: 1, reprintOf: j.id }); st = r.ok ? { t: '✔ انبعتت للطابعة' } : { t: '❌ ' + (r.error || (r.errors || []).join(' · ')), bad: 1 }; } } }
        } catch (e) { st = { t: '❌ ' + (e && e.message || e), bad: 1 }; }
        if (root.isConnected) draw();
      }; });
    }
    /* (PRT-F26) قصّ رول كبير على قدّ الطابعة */
    function fitsTxt(m, cont) {
      var A = P.active(), f = P.queue.roll.fits && P.queue.roll.fits(A && A.printer && A.printer.model, m); if (!f) return '';
      return '<div class="nt" data-roll-fits style="margin-top:8px"><b>عم تقصّ من رول كبير؟</b> بيوسع حوالي ' + f.meters + ' متر' + (f.labels ? ' = ' + f.labels + ' لصقة' : '') + '. لفّه مشدود على أنبوب نصّ إنش، وما يتعدّى قطره ' + (f.maxD - 2) / 10 + ' سم. <button class="b" type="button" data-roll-max="' + (cont ? f.meters : f.labels) + '">حطّ هالرقم</button></div>';
    }
    /* استهلاك الرول (تقديري) */
    function rollCard(m) {
      var Q = P.queue; if (!Q || !m) return ''; var r = Q.roll.get(m.id), l = Q.roll.left(m.id), cont = (P.MEDIA_TYPES[m.type] || {}).continuous;
      return '<div class="card"><div class="row"><b style="flex:1">🧻 الرول المركّب</b>' + (l ? '<span class="' + (l.pct <= 10 ? 'bad' : l.pct <= 25 ? 'warn' : 'good') + '">باقي ≈ ' + l.left + (l.by === 'labels' ? ' ملصق' : ' م') + ' (' + l.pct + '٪)</span>' : '') + '</div>' +
        '<div class="nt">' + (r ? 'تركّب ' + esc(r.at.slice(0, 10)) + ' · انطبع ' + r.used + ' ملصق · ' + (r.usedMm / 1000).toFixed(2) + ' م' + (r.waste ? ' · هدر/اختبار ' + r.waste : '') + ' — تقدير، الطابعة ما فيها حسّاس كمّية.' : 'سجّل الرول لمّا تركّبه، والنظام بيعدّ شو بقي منه.') + '</div>' +
        '<div class="row"><label>' + (cont ? 'طوله (متر)' : 'كم ملصق فيه') + '<input data-roll-n type="number" min="1" step="' + (cont ? '0.5' : '1') + '" value="' + (r ? (r.labels || r.meters || '') : '') + '" style="width:100px"></label><button class="b p" data-roll-in>🧻 ركّبت رول جديد</button></div>' + fitsTxt(m, cont) + '</div>';
    }
    /* (PRT-F12) 📒 من طبع · ماذا · كم · أيّ طابعة ورول · متى · النتيجة — عمليات هذا الجهاز، الأحدث أوّلاً */
    function jobRows() {
      if (jf.all && !ALLJ.rows) return '<div class="nt">' + (ALLJ.err ? '<span class="bad">❌ ' + esc(ALLJ.err) + '</span>' : '⏳ جارٍ التحميل…') + '</div>';
      var all = jf.all ? ALLJ.rows : P.getLog().filter(P.isJob), q = jf.q.trim().toLowerCase();
      var L = all.filter(function (e) { return (!jf.r || (jf.r === 'ok') === !!e.ok) && (!q || [e.who, P.JOB_KIND[e.op], e.title, e.group, e.ref, e.printer, e.media, e.result, e.reason].join(' ').toLowerCase().indexOf(q) >= 0); });
      return '<div class="nt" data-jn>' + L.length + ' من ' + all.length + (jf.all ? ' عملية على كلّ الأجهزة' + (all.length >= 500 ? ' (آخر ٥٠٠)' : '') : ' عملية على هذا الجهاز') + '</div>' + (L.slice(0, 150).map(function (e) {
        var pr = e.printer || (P.getPrinter(e.printerId) || {}).name || '—';
        return '<div class="card" data-job><div class="row" style="margin:0"><b class="' + (e.ok ? 'good' : 'bad') + '">' + (e.ok ? '✔ أُرسلت' : '✘ فشلت') + '</b><b style="flex:1;min-width:120px;overflow-wrap:anywhere">' + esc(P.JOB_KIND[e.op]) + (e.group || e.title ? ' — ' + esc(e.group || e.title) : '') + '</b><span class="tag">' + (e.count == null ? '—' : esc(e.count) + ' ملصق') + '</span></div>' +
          '<div class="nt" style="color:#334155">👤 ' + esc(e.who || 'غير معروف') + ' · 🖨️ ' + esc(pr) + ' · 🎞️ ' + esc(e.media || '—') + (e.ref ? ' · مرجع ' + esc(e.ref) : '') + '<br>🕒 ' + esc(new Date(e.at).toLocaleString('ar-SY', { dateStyle: 'medium', timeStyle: 'short' })) + (e.ok ? '' : '<br><span class="bad">' + esc(e.reason || '') + (e.result ? ' ⇒ ' + esc(e.result) : '') + '</span>') + '</div></div>'; }).join('') || '<div class="nt">' + (all.length ? 'لا نتائج لهذا الفلتر.' : (jf.all ? 'لا عمليات طباعة بعد.' : 'لا عمليات طباعة على هذا الجهاز بعد.')) + '</div>');
    }
    /* (PRT-F48 · المالك seq 2414) سجلّ طباعة مشترك: كلّ طباعة بتنكتب أصلاً بـgmt_audit (P.log ⇐ GMTOpLog) ⇒ قراءة بس وبنفس البطاقات — للأدمن */
    var ALLJ = { rows: null, err: '' };
    function isAdm() { try { return !!(global.GMTRole && global.GMTRole.isAdmin && global.GMTRole.isAdmin() && global.GMT_DB && global.GMT_DB.MAIN); } catch (_) { return false; } }
    async function loadAll() {
      ALLJ = { rows: null, err: '' }; var D = global.GMT_DB.MAIN, me = ALLJ, show = function () { var el = $('[data-jl]'); if (el && jf.all && me === ALLJ) el.innerHTML = jobRows(); }; show();
      try {
        var r = await fetch(D.url + '/rest/v1/gmt_audit?select=at,actor,entity_id,entity_name,new_value,reason,meta&action=eq.print_job&order=at.desc&limit=500', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        me.rows = (await r.json()).map(function (x) {
          var v = x.new_value, m = x.meta || {}, nm = String(x.entity_name || ''), k = P.JOB_KIND[m.op] || ''; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = {}; } } v = v || {};
          return { at: x.at, op: P.JOB_KIND[m.op] ? m.op : 'print', ok: m.ok !== false, count: m.count, who: x.actor, title: k && nm.indexOf(k) === 0 ? nm.slice(k.length).replace(/^ — /, '') : nm, ref: x.entity_id && x.entity_id !== m.job ? x.entity_id : '', printer: v['الطابعة'], media: v['الرول'], reason: x.reason || '' };
        });
      } catch (e) { me.err = 'ما انحمّل السجلّ المشترك — تأكّد من النت وجرّب مرّة تانية'; }
      show();
    }
    function vJobs() {
      var adm = isAdm(), tb = function (on, a, t) { return '<button class="b' + (on ? ' p' : '') + '" data-a="' + a + '" aria-pressed="' + on + '">' + t + '</button>'; }; if (!adm) jf.all = false;
      return '<div class="row"><input data-jq type="search" placeholder="بحث: موظّف · منتج · طابعة…" aria-label="بحث بسجلّ الطباعة" value="' + esc(jf.q) + '" style="flex:1 1 150px"><select data-jr aria-label="النتيجة">' + [['', 'كلّ النتائج'], ['ok', '✔ أُرسلت'], ['bad', '✘ فشلت']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === jf.r ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        (adm ? '<div class="row">' + tb(!jf.all, 'jme', '📱 هذا الجهاز') + tb(!!jf.all, 'jall', '🌐 كلّ الأجهزة') + '</div>' : '') + '<div class="nt">«أُرسلت» = وصلت للطابعة؛ الطابعة لا تؤكّد خروج الورق.</div><div data-jl>' + jobRows() + '</div>';
    }
    function vGroups() { return '<div class="nt" style="margin-bottom:8px">مجموعات ملصقات محفوظة بالاسم على هذا الجهاز (مثل كراتين فاتورة)، وطابور يطبعها ورا بعض ويتوقّف بين كلّ مجموعتين.</div><div class="row"><button class="b p" data-a="grp">🗂️ فتح المجموعات والطابور</button></div><div data-msg class="nt"></div>'; }
    function draw() {
      tabs(); var h = cur === 'printers' ? vPrinters() : cur === 'media' ? vMedia() : cur === 'set' ? vSet() : cur === 'tests' ? vTests() : cur === 'tpl' ? vTpl() : cur === 'tasks' ? vTasks() : cur === 'jobs' ? vJobs() : cur === 'groups' ? vGroups() : vLog();
      $('[data-bd]').innerHTML = h; bindPair(); wire(); if (cur === 'tasks') wireTasks($('[data-bd]'));
      if (cur === 'media') { var rc = doc.createElement('div'), mm = P.getMedia(selM) || P.media()[0]; rc.innerHTML = rollCard(mm); $('[data-bd]').appendChild(rc); var rm = rc.querySelector('[data-roll-max]'); if (rm) rm.onclick = function () { rc.querySelector('[data-roll-n]').value = rm.getAttribute('data-roll-max'); }; var ri = rc.querySelector('[data-roll-in]'); if (ri) ri.onclick = function () { var n = Number(rc.querySelector('[data-roll-n]').value) || 0; if (n <= 0) { st = { t: 'اكتب الكمّية أوّلاً', bad: 1 }; return draw(); } var ct = (P.MEDIA_TYPES[mm.type] || {}).continuous; P.queue.roll.install(mm.id, ct ? { meters: n } : { labels: n }); st = { t: '✔ تسجّل الرول الجديد' }; draw(); }; }
      msg(st.t, st.bad);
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
      bd.querySelectorAll('[data-a="jall"],[data-a="jme"]').forEach(function (b) { b.onclick = function () { jf.all = b.getAttribute('data-a') === 'jall'; draw(); if (jf.all) loadAll(); }; });
      bd.querySelectorAll('[data-a="grp"]').forEach(function (b) { b.onclick = function () {
        var go = function () { root._gmtClose(); global.GMTPrintGroups.open(); }; if (global.GMTPrintGroups) return go();
        var s = doc.createElement('script'); s.src = BASE + 'gmt-print-groups.js?v=20261215b3041'; s.onload = go; s.onerror = function () { msg('❌ تعذّر تحميل المجموعات — تأكّد من الإنترنت وأعد المحاولة', true); }; doc.head.appendChild(s);
      }; });
      bd.querySelectorAll('[data-a="clr"]').forEach(function (b) { b.onclick = function () { if (global.confirm('مسح السجلّ التقني؟ يُمسح معه «📒 سجلّ الطباعة» على هذا الجهاز.')) { P.clearLog(); draw(); } }; });
      bd.querySelectorAll('[data-ok]').forEach(function (b) { b.onclick = function () { var y = b.getAttribute('data-ok') === '1'; P.setTest(tk.pid, tk.k, y); tk = null; st = { t: y ? '✔ انحفظت: الطابعة مجرّبة' : 'انحفظت. جرّب «معايرة» أو خفّف الغمقان وعيد', bad: !y }; draw(); }; });
      bd.querySelectorAll('[data-route]').forEach(function (s) { s.onchange = function () { P.setRoute(s.getAttribute('data-route'), s.value); draw(); }; });
      bd.querySelectorAll('[data-test]').forEach(function (b) { b.onclick = async function () {
        b.disabled = true; msg('⏳ ' + b.textContent + '…'); var r;
        var tp = selP, tn = b.getAttribute('data-test'); tk = null;
        try { r = await P.runTest(tn, selP, selM); if (r && r.ok && tn !== 'connect') tk = { pid: tp, k: tn }; } catch (e) { r = { ok: false, error: e && e.message || String(e) }; }
        st = r.ok ? { t: r.note ? '✔ ' + r.note : '✔ تمّ ' + (r.info ? '— متّصل: ' + r.info.name : '— أُرسل للطابعة (تأكّد بالنظر للورق)') } : { t: '❌ ' + (r.error || (r.errors || []).join(' · ') || (r.duplicate ? 'مكرّر' : 'فشل')), bad: 1 }; draw();
      }; });
    }
    draw(); return root;
  }

  /* شريط مصغّر داخل أيّ نافذة طباعة: الطابعة · الرول · ⚙️ */
  function bar(el) {
    if (!el) return null;
    function paint() {
      var A = P.active(), v = P.validate({}), PM = global.GMTPhomemo, li = PM && PM.deviceInfo ? PM.deviceInfo() : {}, h = '<span style="font-weight:800">🖨️ ' + esc(li.connected && li.name ? li.name : A.printer ? A.printer.name : 'بلا طابعة') + '</span> · <span>🎞️ ' + esc(A.media ? A.media.name + ' (' + A.media.w + '×' + A.media.h + ')' : 'بلا رول') + '</span>' +
        (li.connected || A.printer && A.printer.detected ? ' <span style="color:#0f766e">✓ مربوطة</span>' : A.printer ? ' <button data-prid title="ربط الطابعة بالبلوتوث والتعرّف على موديلها" style="border:1px solid #fdba74;background:#fff7ed;color:#9a3412;border-radius:8px;padding:2px 8px;font:inherit;font-weight:800;cursor:pointer">🔎 اربط الطابعة</button>' : '') +
        (v.ok ? '' : ' <span style="color:#b91c1c;font-weight:800">⚠ ' + esc(v.errors[0]) + '</span>') + (v.ok && v.warnings.length ? ' <span style="color:#b45309">⚠ ' + esc(v.warnings[0]) + '</span>' : '') +
        ' <button data-prs style="border:0;background:#e2e8f0;border-radius:8px;padding:3px 9px;font:inherit;font-weight:800;cursor:pointer">⚙️ إعدادات الطباعة</button>';
      if (P.queue && A.media) { var lf = P.queue.roll.left(A.media.id); if (lf && lf.pct <= 15) h += ' <span style="color:#b91c1c;font-weight:800">🧻 الرول قرّب يخلص (≈' + lf.left + (lf.by === 'labels' ? ' ملصق' : ' م') + ')</span>'; }
      if (PM && PM.find && ((global.navigator || {}).bluetooth || (global.navigator || {}).serial)) h += ' <button data-prf title="اختار طابعة تانية: اللصقات أو القطّة" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:3px 9px;font:inherit;font-weight:800;cursor:pointer">🔁 غيّر الطابعة</button>';
      if (li.connected) h += ' <span data-prl style="color:#166534;font-weight:800;flex-basis:100%">🟢 موصول: ' + esc(li.name) + (li.cat ? ' — رول حراري متّصل، والقصّ باليد' : '') + '</span>';
      el.innerHTML = h; var f = el.querySelector('[data-prf]'); if (f) f.onclick = function () { swap(f); }; var b = el.querySelector('[data-prs]'); if (b) b.onclick = function () { openSettings('printers'); };
      var q = el.querySelector('[data-prid]'); if (q) q.onclick = function () { q.disabled = true; q.textContent = '📶 جارٍ الربط…'; P.identify(A.printer.id).then(paint, function (e) { paint(); var s = document.createElement('span'); s.style.cssText = 'color:#b91c1c;font-weight:800;flex-basis:100%'; s.textContent = '❌ ' + (e && e.message || e); el.appendChild(s); }); };
    }
    /* (PRT-F96) تبديل الطابعة من أيّ شاشة طباعة: البلوتوث، وإذا القطّة ما طلعت فالبلوتوث العادي */
    async function swap(f) {
      var PM = global.GMTPhomemo, say = function (t, bad) { var s = document.createElement('span'); s.setAttribute('data-prm', ''); s.style.cssText = 'font-weight:800;flex-basis:100%;color:' + (bad ? '#b91c1c' : '#166534'); s.textContent = t; el.appendChild(s); return s; };
      f.disabled = true; f.textContent = '📶 اختار من القائمة…';
      try { await PM.find(false); paint(); } catch (e) { paint(); say('❌ ' + (e && e.message || e), true); var CS = 'border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px 10px;font:inherit;font-weight:800;cursor:pointer', a = document.createElement('button'); a.setAttribute('data-pra', ''); a.style.cssText = CS; a.textContent = '🔎 اعرض كلّ أجهزة البلوتوث'; a.onclick = async function () { try { await PM.find(true); paint(); } catch (e2) { say('❌ ' + (e2 && e2.message || e2), true); } }; el.appendChild(a); PM.altBtn(el, CS, function () { paint(); }, function (t) { say('❌ ' + t, true); }); }
    }
    paint(); var on = function () { if (el.isConnected) paint(); else global.removeEventListener('gmt-print-changed', on); }; global.addEventListener('gmt-print-changed', on); return { paint: paint };
  }
  P.openSettings = openSettings; P.bar = bar;
})(window);
