/* gmt-poimport.js — (PUR-D04) استيراد فاتورة مورّد من PDF نصّي أو Word ‏(.docx)
   بيقرا بس: سطور (اسم · كمية · سعر شراء) من جدول إله عناوين، وبيعبّي شاشة مراجعة الإكسل الموجودة.
   ما بيحفظ شي، وما بيخترع سعر (ما لقيه = فاضي)، وبيرفض الـPDF الممسوح (صورة).
   بينحمّل عند أوّل ملفّ PDF/Word بس (من processExcel بـpurchase.html). */
(function (g) {
  'use strict';
  if (g.GMTPoImport) return;

  var MAX_MB = 15, MAX_PAGES = 30;
  var HEAD = ['اسم المنتج', 'الكمية', 'سعر الشراء'];
  var SCANNED = 'هالملفّ صورة ممسوحة (سكان) وما فيه نصّ بينقرا — اطلب من المورّد ملفّ PDF نصّي أو Excel أو Word، أو دخّل البنود بإيدك.';
  var NO_TABLE = 'ما لقيت بالملفّ جدول إله عناوين واضحة (الاسم ومعه الكمية أو السعر) — ما رح خمّن الأعمدة. اطلب ملفّ Excel أو دخّل البنود بإيدك.';

  var K = {
    name: ['اسم المنتج', 'المنتج', 'اسم الصنف', 'الصنف', 'المادة', 'البيان', 'الوصف', 'الاسم', 'description', 'product name', 'item name', 'product', 'goods', 'name', 'model', 'item', '品名'],
    qty: ['الكمية', 'كمية', 'العدد', 'quantity', 'qty', 'pcs', '数量'],
    price: ['سعر الوحدة', 'سعر الشراء', 'السعر الافرادي', 'الافرادي', 'السعر', 'سعر', 'unit price', 'unit cost', 'u/price', 'price', '单价']
  };
  var NOT_PRICE = /total|amount|المجموع|اجمالي|الاجمالي|القيمة|金额/;
  var TOTAL_ROW = /^\s*(grand\s*total|sub\s*-?\s*total|total\b|المجموع|الاجمالي|اجمالي)/;

  function fail(m) { var e = new Error(m); e.gmtUser = true; return e; }
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFKC').toLowerCase()
      .replace(/[\u064B-\u065F\u0640\u200E\u200F\u202A-\u202E]/g, '').replace(/[أإآ]/g, 'ا')
      .replace(/[$€¥:()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function latinDigits(s) {
    return String(s == null ? '' : s)
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6F0; })
      .replace(/٫/g, '.').replace(/٬/g, ',');
  }
  /* رقم صريح فقط؛ أيّ شكّ ⇒ null (الخانة بتضلّ فاضية) */
  function number(s) {
    var t = latinDigits(s).replace(/(usd|us\$|eur|rmb|cny|syp|pcs|pc|ل\.?\s?س|دولار|يورو|قطعة|قطع|حبة)\.?/gi, '').replace(/[$€¥\u200E\u200F]/g, '').trim();   /* فراغ بين رقمين ⇒ مو رقم واحد («7 3» مو 73) */
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
    else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    return Number(t);
  }

  /* ── سطر = [{t, x, x0, x1}] (x = منتصف الخانة) ─────────────────────────── */
  function headerOf(line) {
    var cells = line.map(function (c) { return norm(c.t); }), taken = {}, col = {};
    ['qty', 'price', 'name'].forEach(function (f) {   /* الكمية والسعر أوّلاً: «سعر الصنف» مو عمود اسم */
      var keys = K[f].map(norm), hit = -1;
      var ok = function (c, i) { return c && !taken[i] && !(f === 'price' && NOT_PRICE.test(c)); };
      keys.some(function (k) { return cells.some(function (c, i) { if (ok(c, i) && c === k) { hit = i; return true; } return false; }); });
      if (hit < 0) keys.some(function (k) { return cells.some(function (c, i) { if (ok(c, i) && c.length <= 40 && c.indexOf(k) !== -1) { hit = i; return true; } return false; }); });
      if (hit >= 0) { taken[hit] = 1; col[f] = hit; }
    });
    return (col.name != null && (col.qty != null || col.price != null)) ? col : null;
  }

  function extract(lines) {
    var hi = -1, col = null;
    for (var i = 0; i < lines.length && !col; i++) { col = headerOf(lines[i]); if (col) hi = i; }
    if (!col) throw fail(NO_TABLE);
    var head = lines[hi], full = [head], out = [], noQty = 0, noPrice = 0, skipped = 0, cur = {};
    /* مرساة كلّ عمود: العنوان + كلّ سطر كامل الخانات (المحاذاة بتختلف بين العنوان والبيانات) */
    for (var f = hi + 1; f < lines.length; f++) if (lines[f].length === head.length && !headerOf(lines[f])) full.push(lines[f]);
    var gap = function (c, s) { return Math.min(Math.abs(c.x - s.x), Math.abs(c.x0 - s.x0), Math.abs(c.x1 - s.x1)); };
    for (var j = hi + 1; j < lines.length; j++) {
      var line = lines[j];
      if (headerOf(line)) continue;                       /* العناوين بتنعاد بكلّ صفحة */
      var by = head.map(function () { return []; });
      /* بالترتيب بس إذا العدد نفسه وكلّ خانة واقعة بين جارَي عنوانها (وبـWord الأعمدة معروفة أصلاً) */
      var inOrder = line.length === head.length && line.every(function (c, i) {
        return (!i || c.x > head[i - 1].x) && (i === head.length - 1 || c.x < head[i + 1].x);
      });
      line.forEach(function (c, ci) {
        var best = 0, d = Infinity;
        if (c.grid) {   /* Word: العمود معروف؛ خانة تحت عمود بلا عنوان (رقم تسلسلي) بتنترك */
          for (var k = 0; k < head.length; k++) if ((c.x >= head[k].x0 && c.x <= head[k].x1) || (head[k].x >= c.x0 && head[k].x <= c.x1)) { by[k].push(c.t); break; }
          return;
        }
        if (inOrder) best = ci;
        else head.forEach(function (h, k) { full.forEach(function (row) { var dd = gap(c, row[k]); if (dd < d) { d = dd; best = k; } }); });
        by[best].push(c.t);
      });
      var at = function (k) { return k == null ? '' : by[k].join(' ').replace(/\s+/g, ' ').trim(); };
      var name = at(col.name), rawQ = at(col.qty), rawP = at(col.price), q = number(rawQ), p = number(rawP);
      var whole = norm(line.map(function (c) { return c.t; }).join(' '));
      if (TOTAL_ROW.test(norm(name)) || TOTAL_ROW.test(whole)) continue;
      if (!name || (q == null && p == null)) { if (whole) skipped++; continue; }
      if (q != null && (q <= 0 || q !== Math.floor(q))) q = null;
      if (q == null) noQty++;
      if (p == null) noPrice++;
      if (/€|eur|يورو/i.test(rawP)) cur['يورو'] = 1;
      if (/¥|rmb|cny/i.test(rawP)) cur['يوان'] = 1;
      if (/ل\.?\s?س|syp/i.test(rawP)) cur['ليرة سورية'] = 1;
      out.push({ name: name, qty: q == null ? '' : q, price: p == null ? '' : p });
    }
    if (!out.length) throw fail(NO_TABLE);
    return { rows: out, noQty: noQty, noPrice: noPrice, skipped: skipped, currencies: Object.keys(cur) };
  }

  /* ── PDF ────────────────────────────────────────────────────────── */
  function pdfLines(items) {
    var its = items.filter(function (i) { return String(i.str || '').trim(); }).map(function (i) {
      return { t: String(i.str).normalize('NFKC'), x0: i.transform[4], x1: i.transform[4] + (i.width || 0), y: i.transform[5], h: Math.abs(i.transform[3]) || i.height || 10 };
    }).sort(function (a, b) { return b.y - a.y || a.x0 - b.x0; });
    var rows = [];
    its.forEach(function (i) {
      var r = rows[rows.length - 1];
      if (r && Math.abs(r.y - i.y) <= Math.max(2, i.h * 0.4)) r.items.push(i); else rows.push({ y: i.y, items: [i] });
    });
    return rows.map(function (r) {
      var cells = [];
      r.items.sort(function (a, b) { return a.x0 - b.x0; }).forEach(function (i) {
        var c = cells[cells.length - 1];
        if (c && i.x0 - c.x1 <= i.h * 0.8) { c.parts.push(i); c.x1 = Math.max(c.x1, i.x1); }
        else cells.push({ x0: i.x0, x1: i.x1, parts: [i] });
      });
      return cells.map(function (c) { return { t: cellText(c.parts), x: (c.x0 + c.x1) / 2, x0: c.x0, x1: c.x1 }; });
    });
  }
  /* بعض الملفّات بتعطي كلمة كاملة بكلّ قطعة، وبعضها حرف حرف بترتيب الرسم ⇐ الفراغ من المسافة بين القطع،
     والعربي من اليمين لليسار مع إبقاء المقاطع اللاتينية والأرقام بترتيبها */
  function cellText(parts) {
    var AR = /[\u0621-\u064A\u0671-\u06D3]/, p = parts;
    if (p.some(function (i) { return AR.test(i.t); })) {
      p = []; var ltr = [];
      parts.slice().reverse().forEach(function (i) {
        if (AR.test(i.t)) { p = p.concat(ltr.reverse(), [i]); ltr = []; } else ltr.push(i);
      });
      p = p.concat(ltr.reverse());
    }
    return p.map(function (i, k) {
      var q = p[k - 1];
      return (q && Math.max(i.x0 - q.x1, q.x0 - i.x1) > i.h * 0.15 ? ' ' : '') + i.t;
    }).join('').replace(/\s+/g, ' ').trim();
  }
  async function readPdf(buf) {
    await g.GMTLazyLib.need('pdfjs');
    g.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js?v=20261003';
    var pdf;
    try { pdf = await g.pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }
    catch (e) { throw fail(e && e.name === 'PasswordException' ? 'الملفّ مقفول بكلمة سرّ — افتحه واحفظه بلا قفل وجرّب.' : 'ما قدرت أفتح ملفّ الـPDF — يمكن تالف.'); }
    if (pdf.numPages > MAX_PAGES) throw fail('الملفّ ' + pdf.numPages + ' صفحة — الحدّ ' + MAX_PAGES + '. قسّمه وجرّب.');
    var lines = [], chars = 0, blank = 0;
    for (var n = 1; n <= pdf.numPages; n++) {
      var c = await (await pdf.getPage(n)).getTextContent();
      var len = c.items.reduce(function (a, i) { return a + String(i.str || '').trim().length; }, 0);
      chars += len; if (len < 5) blank++;
      lines = lines.concat(pdfLines(c.items));
    }
    if (chars < 20) throw fail(SCANNED);
    return { lines: lines, blank: blank };
  }

  /* ── Word (.docx) ───────────────────────────────────────────────── */
  function loadJsZip() {
    if (g.JSZip) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'lib/jszip.min.js?v=20261226a1';
      s.onload = function () { res(); }; s.onerror = function () { s.remove(); rej(fail('ما تحمّل قارئ ملفّات Word — تأكّد من النت وجرّب.')); };
      document.head.appendChild(s);
    });
  }
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  function kids(el, name) { return Array.prototype.filter.call(el.children, function (c) { return c.localName === name && c.namespaceURI === W; }); }
  function textOf(el) {
    var s = '';
    Array.prototype.forEach.call(el.getElementsByTagNameNS(W, '*'), function (n) {
      if (n.localName === 't') s += n.textContent;
      else if (n.localName === 'tab' && n.parentNode.localName === 'r') s += '\t';
      else if (n.localName === 'br') s += ' ';
      else if (n.localName === 'p') s += ' ';
    });
    return s.trim();
  }
  async function readDocx(buf) {
    await loadJsZip();
    var xml;
    try { var z = await g.JSZip.loadAsync(buf); xml = await z.file('word/document.xml').async('string'); }
    catch (e) { throw fail('ما قدرت أفتح ملفّ Word — لازم يكون ‎.docx سليم.'); }
    var body = new DOMParser().parseFromString(xml, 'application/xml').getElementsByTagNameNS(W, 'body')[0];
    if (!body) throw fail('ملفّ Word فاضي أو تالف.');
    var lines = [];
    Array.prototype.forEach.call(body.getElementsByTagNameNS(W, '*'), function (el) {
      if (el.localName === 'tr') {
        var x = 0, cells = [];
        kids(el, 'tc').forEach(function (tc) {
          var gs = tc.getElementsByTagNameNS(W, 'gridSpan')[0], span = gs ? Number(gs.getAttributeNS(W, 'val') || gs.getAttribute('w:val')) || 1 : 1;
          var t = kids(tc, 'p').map(textOf).join(' ').replace(/\s+/g, ' ').trim();
          if (t) cells.push({ t: t, x: x + span / 2, x0: x, x1: x + span, grid: true });
          x += span;
        });
        if (cells.length) lines.push(cells);
      } else if (el.localName === 'p') {
        for (var a = el.parentNode; a && a !== body; a = a.parentNode) if (a.localName === 'tbl') return;
        var parts = textOf(el).split('\t');
        if (parts.length > 1) lines.push(parts.map(function (t, i) { return { t: t.trim(), x: i, x0: i, x1: i, grid: true }; }).filter(function (c) { return c.t; }));
      }
    });
    if (!lines.length) throw fail(body.getElementsByTagNameNS(W, 'drawing').length ? 'ملفّ Word هاد فيه صورة بس، بلا جدول مكتوب — دخّل البنود بإيدك أو اطلب Excel.' : NO_TABLE);
    return { lines: lines, blank: 0 };
  }

  async function read(file) {
    var n = String((file && file.name) || '').toLowerCase();
    if (/\.doc$/.test(n)) throw fail('صيغة ‎.doc القديمة ما بتنقرا — افتحها بـWord واحفظها ‎.docx أو PDF.');
    if (!/\.(pdf|docx)$/.test(n)) throw fail('هالنوع مو مدعوم — PDF أو Word ‏(.docx) بس.');
    if (file.size > MAX_MB * 1024 * 1024) throw fail('الملفّ أكبر من ' + MAX_MB + ' ميغا.');
    var buf = await file.arrayBuffer();
    var src = /\.pdf$/.test(n) ? await readPdf(buf) : await readDocx(buf);
    var out = extract(src.lines);
    out.blankPages = src.blank;
    out.kind = g.GMTXlMap && g.GMTXlMap.docType ? g.GMTXlMap.docType(src.lines.map(function (l) { return l.map(function (c) { return c.t; }); })) : '';
    return out;
  }

  /* شكل جدول الإكسل يلّي بتفهمه شاشة المراجعة الموجودة */
  function table(res) { return [HEAD].concat(res.rows.map(function (r) { return [r.name, r.qty, r.price]; })); }
  function notes(res) {
    var n = ['📄 انقرا ' + res.rows.length + ' بند — راجعهم مع الملفّ الأصلي قبل «+ إضافة للفاتورة».'];
    if (res.noQty) n.push(res.noQty + ' بند بلا كمية واضحة: محطوطة ١ بالجدول، صحّحها.');
    if (res.noPrice) n.push(res.noPrice + ' بند بلا سعر بالملفّ: ضلّ فاضي.');
    if (res.skipped) n.push(res.skipped + ' سطر بلا أرقام ما انضافوا.');
    if (res.blankPages) n.push(res.blankPages + ' صفحة ممسوحة (صورة) ما انقرت.');
    if (res.currencies.length) n.push('السعر بالملفّ مكتوب بـ' + res.currencies.join(' و') + ' — تأكّد من عملة الفاتورة.');
    return n;
  }

  g.GMTPoImport = { read: read, table: table, notes: notes, _extract: extract, _number: number };
})(window);
