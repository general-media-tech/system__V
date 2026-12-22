/* ═════════════════════════════════════════════════════════════════
   gmt-basketfile.js — GMTBasketFile «ملف تبادل السلّة» (INV-F36a · الدراسة docs/studies/INV-F36.md · seq 2046)
   المالك: «يصدّر المنتجات كإكسل بصيغة معينة يقبلها الجرد … الجهاز اليدوي يدقّ باركود ويكتب عدد وملاحظة ويبعتها للإدارة».
   وحدة بلا واجهة: بناء ملف إكسل من سلّة + قراءته بتسامح (عناوين عربية/إنكليزية · ترتيب أعمدة مختلف · تعديل يدوي).
     GMTBasketFile.PURPOSES · .toRows(basket, meta) (نقيّة) · .build(basket, meta) ⇒ كتاب XLSX · .download(basket, meta, filename)
     .parse(arrayBuffer | كتاب) ⇒ { ok, meta, items:[{barcode,qty,note,serial,at}], errors:[{row,why}] }
   الصيغة v1: ورقة «السلّة» [الباركود · الاسم · الكمية · ملاحظة · سيريال · وقت المسح] + ورقة «معلومات» (مفتاح/قيمة).
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBasketFile) return;
  var VERSION = 1;
  var PURPOSES = { count: 'جرد', transfer: 'نقل', sale: 'بيع', maintenance: 'صيانة', deposit: 'وديعة عند حدا', 'return': 'مرتجعات', shortage: 'نواقص' };
  var HEAD = ['الباركود', 'الاسم', 'الكمية', 'ملاحظة', 'سيريال', 'وقت المسح'];
  var SHEET_ITEMS = 'السلّة', SHEET_INFO = 'معلومات';

  /* تطبيع العناوين: بلا مسافات/تشكيل/تطويل · همزات وتاء مربوطة موحَّدة · أحرف صغيرة */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s_\-:]+/g, '');
  }
  var COLS = {
    barcode: ['الباركود', 'باركود', 'barcode', 'code', 'bc', 'sku'],
    name: ['الاسم', 'اسم', 'name', 'المنتج', 'product'],
    qty: ['الكميه', 'كميه', 'qty', 'quantity', 'count', 'العدد', 'عدد'],
    note: ['ملاحظه', 'ملاحظات', 'note', 'notes'],
    serial: ['سيريال', 'serial', 'imei', 'السيريال'],
    at: ['وقتالمسح', 'وقت', 'time', 'at', 'scannedat']
  };
  function colMap(headerRow) {
    var map = {};
    (headerRow || []).forEach(function (h, i) {
      var n = norm(h);
      Object.keys(COLS).forEach(function (k) { if (map[k] == null && COLS[k].some(function (a) { return norm(a) === n; })) map[k] = i; });
    });
    return map;
  }
  function iso(t) { try { return new Date(t).toISOString(); } catch (_) { return ''; } }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }

  /* ── بناء (نقيّ، بلا XLSX) ── */
  function toRows(basket, meta) {
    basket = basket || {}; meta = meta || {};
    var items = Array.isArray(basket.items) ? basket.items : [];
    var qty = items.reduce(function (a, i) { return a + (Number(i.qty) || 0); }, 0);
    var purpose = PURPOSES[meta.purpose] ? meta.purpose : (PURPOSES[basket.purpose] ? basket.purpose : '');
    var info = [
      ['gmt_basket_file', '1'], ['version', String(VERSION)],
      ['basket_id', String(basket.id || meta.id || '')], ['name', String(meta.name || basket.name || '')],
      ['branch', String(meta.branch || basket.branch || '')], ['purpose', purpose],
      ['by', String(meta.by || basket.by || '')], ['created_at', iso(meta.created_at || basket.at || Date.now())],
      ['items', String(items.length)], ['qty', String(qty)]
    ];
    var rows = [HEAD.slice()];
    items.forEach(function (i) {
      rows.push([String(i.barcode == null ? '' : i.barcode), String(i.name || ''), Number(i.qty) || 0, String(i.note || ''), String(i.serial || ''), i.at ? iso(i.at) : '']);
    });
    return { info: info, rows: rows };
  }

  function build(basket, meta) {
    var X = g.XLSX; if (!X) throw new Error('xlsx');
    var R = toRows(basket, meta), wb = X.utils.book_new();
    var ws = X.utils.aoa_to_sheet(R.rows);
    /* الباركود نصّاً صريحاً ⇒ لا تضيع الأصفار ولا يتحوّل لصيغة علمية */
    for (var r = 1; r < R.rows.length; r++) { var ref = X.utils.encode_cell({ r: r, c: 0 }); if (ws[ref]) { ws[ref].t = 's'; ws[ref].v = String(R.rows[r][0]); ws[ref].z = '@'; } }
    ws['!cols'] = [{ wch: 18 }, { wch: 36 }, { wch: 9 }, { wch: 26 }, { wch: 16 }, { wch: 22 }];
    X.utils.book_append_sheet(wb, ws, SHEET_ITEMS);
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(R.info), SHEET_INFO);
    return wb;
  }

  async function download(basket, meta, filename) {
    try { if (g.GMTLazyLib && g.GMTLazyLib.need) await g.GMTLazyLib.need('xlsx'); } catch (_) {}
    var wb = build(basket, meta), p = (meta && meta.purpose) || (basket && basket.purpose) || '';
    var nm = filename || ('سلّة_' + (PURPOSES[p] || 'عامّة') + '_' + ymd() + '.xlsx');
    g.XLSX.writeFile(wb, nm);
    return nm;
  }

  /* ── قراءة متسامحة ── */
  function cleanCode(v) {
    var s = String(v == null ? '' : v).trim();
    if (/^\d+\.0+$/.test(s)) s = s.replace(/\.0+$/, '');          // إكسل يضيف «.0» للأرقام
    if (/^\d(?:\.\d+)?e\+\d+$/i.test(s)) { try { s = BigInt(Math.round(Number(s))).toString(); } catch (_) {} }
    return s;
  }
  function parse(input) {
    var X = g.XLSX; if (!X) return { ok: false, meta: {}, items: [], errors: [{ row: 0, why: 'مكتبة إكسل غير محمَّلة' }] };
    var wb;
    try { wb = (input && input.SheetNames) ? input : X.read(input, { type: 'array' }); }
    catch (e) { return { ok: false, meta: {}, items: [], errors: [{ row: 0, why: 'الملف غير صالح (ليس إكسل)' }] }; }
    var meta = {}, errors = [];
    if (wb.Sheets[SHEET_INFO]) {
      (X.utils.sheet_to_json(wb.Sheets[SHEET_INFO], { header: 1, defval: '' }) || []).forEach(function (r) { if (r && r[0] !== '' && r[0] != null) meta[String(r[0]).trim()] = String(r[1] == null ? '' : r[1]).trim(); });
      if (Number(meta.version) > VERSION) return { ok: false, meta: meta, items: [], errors: [{ row: 0, why: 'ملف من إصدار أحدث — حدّث الصفحة' }] };
    }
    var shName = wb.Sheets[SHEET_ITEMS] ? SHEET_ITEMS : wb.SheetNames.filter(function (n) { return n !== SHEET_INFO; })[0];
    var ws = shName && wb.Sheets[shName];
    if (!ws) return { ok: false, meta: meta, items: [], errors: [{ row: 0, why: 'لا توجد ورقة بيانات' }] };
    var aoa = X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, blankrows: true }) || [];
    var map = colMap(aoa[0]);
    if (map.barcode == null) return { ok: false, meta: meta, items: [], errors: [{ row: 1, why: 'عمود «الباركود» مفقود' }] };
    if (map.qty == null) return { ok: false, meta: meta, items: [], errors: [{ row: 1, why: 'عمود «الكمية» مفقود' }] };
    var byCode = {}, order = [];
    for (var i = 1; i < aoa.length; i++) {
      var r = aoa[i] || [], code = cleanCode(r[map.barcode]), q = r[map.qty];
      if (code === '' && (q === '' || q == null)) continue;                    // سطر فارغ
      if (code === '') { errors.push({ row: i + 1, why: 'باركود فارغ' }); continue; }
      var n = Number(String(q).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).trim());
      if (!(isFinite(n) && n > 0 && Math.floor(n) === n)) { errors.push({ row: i + 1, why: 'كمّية غير صالحة' }); continue; }
      var note = map.note != null ? String(r[map.note] == null ? '' : r[map.note]).trim() : '';
      var ser = map.serial != null ? String(r[map.serial] == null ? '' : r[map.serial]).trim() : '';
      var at = map.at != null ? String(r[map.at] == null ? '' : r[map.at]).trim() : '';
      var nm = map.name != null ? String(r[map.name] == null ? '' : r[map.name]).trim() : '';
      var e = byCode[code];
      if (!e) { e = byCode[code] = { barcode: code, name: nm, qty: 0, note: '', serial: '', at: at }; order.push(code); }
      e.qty += n;
      if (note && e.note.split(' · ').indexOf(note) < 0) e.note = e.note ? e.note + ' · ' + note : note;
      if (ser && e.serial.split(' · ').indexOf(ser) < 0) e.serial = e.serial ? e.serial + ' · ' + ser : ser;
      if (!e.name && nm) e.name = nm;
    }
    return { ok: true, meta: meta, items: order.map(function (c) { return byCode[c]; }), errors: errors };
  }

  g.GMTBasketFile = { VERSION: VERSION, PURPOSES: PURPOSES, HEAD: HEAD, toRows: toRows, build: build, download: download, parse: parse };
})(typeof window !== 'undefined' ? window : globalThis);
