/* gmt-labels.js — ورقة ملصقات الباركود الجماعية (TASK-0326 · المالك seq 524)
   «صفحة طباعة باركودات جماعية · ما بدنا السعر مكتوب على الباركود · فقط الاسم والشريط · الملصق كتير رفيع وصغير ·
    طوله أكثر من عرضه بكتير ومافي هوامش أو فراغات · الملصق الحالي ممكن يصير بمساحتو باركودين أو ٣ أو حتى ٤ ·
    عم يصيروا ثلاث قطع في ورقة الـA4 وعم يظل فيها فاضي — هذا غلط»
   ⇒ ورقة A4 كاملة بلا هوامش ولا فراغات: شبكة ملصقات رفيعة (الافتراضي ٤ × ١٦ = ٦٤ ملصقاً) · الاسم سطرٌ واحد + الشريط فقط.
   الاستعمال: GMTLabels.openSheet([{ name, barcode, qty }], { title }) — يفتح نافذة الطباعة. */
(function (global) {
  'use strict';
  const LAYOUTS = {
    4: { cols: 4, rows: 16, label: '٤ بالصف · ٦٤ بالورقة (50×16.5mm)' },
    5: { cols: 5, rows: 20, label: '٥ بالصف · ١٠٠ بالورقة (40×12.8mm)' },
    3: { cols: 3, rows: 13, label: '٣ بالصف · ٣٩ بالورقة (68×20.8mm)' },
    /* (TASK-A0512 · المالك seq 757 «طباعة الباركود كتير مخلي الحجم كبير انا طلبت نصغره») مقاسان أصغر — والافتراضي صار ٦ بالصف */
    6: { cols: 6, rows: 24, label: '٦ بالصف · ١٤٤ بالورقة (33×10.3mm) — صغير' },
    7: { cols: 7, rows: 27, label: '٧ بالصف · ١٨٩ بالورقة (28×9mm)' },
    /* (المالك seq B1067 «الباركودات حط خيار ٨ بالصف الطباعة») */
    8: { cols: 8, rows: 30, label: '٨ بالصف · ٢٤٠ بالورقة (26×9.9mm) — الأصغر' },
  };
  const DEFAULT_LAYOUT = '6', ORDER = ['8', '7', '6', '5', '4', '3'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function expand(items) {
    const out = [];
    (items || []).forEach(it => {
      if (!it) return;
      const n = Math.max(1, Math.min(9999, parseInt(it.qty, 10) || 1));
      for (let i = 0; i < n; i++) out.push({ name: String(it.name || ''), barcode: String(it.barcode || '').trim(), group: it.group ? String(it.group) : '' });
    });
    return out;
  }

  function sheetHtml(labels, opts) {
    const data = JSON.stringify(labels).replace(/</g, '\\u003c');
    const base = (opts && opts.base) || '';
    const title = esc((opts && opts.title) || 'ملصقات الباركود');
    const lay = JSON.stringify(LAYOUTS);
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #e9ecef; font-family: 'Cairo', Tahoma, Arial, sans-serif; }
  .bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center;
         background: #111; color: #fff; padding: 8px 10px; font-size: 13px; font-weight: 700; }
  .bar select, .bar button { font: inherit; border: none; border-radius: 8px; padding: 6px 12px; }
  .bar button { background: #D5001C; color: #fff; cursor: pointer; font-weight: 900; }
  /* (TASK-A0579 · المالك seq 977 «كبّرتهم وصاروا متلاصقين — مجال القصّ ضيّق ⇒ صغّر وعيّش بيناتهم مسافة قصّ · خطوط وهمية للقصّ واضحة وبعيدة عن الباركود»)
     فراغ قصّ 2مم بين الملصقات وخطّ قصٍّ متقطّع في منتصفه (outline بإزاحة 1مم — خطّا الجارين ينطبقان خطّاً واحداً) */
  .page { width: 210mm; height: 297mm; margin: 8px auto; background: #fff; display: grid; gap: 2mm; padding: 1.5mm; overflow: hidden; break-after: page; page-break-after: always; }
  .page:last-child { break-after: auto; page-break-after: auto; }
  /* (TASK-A0578 · المالك seq 976 «خلّي يكون الباركود بعيد عن مجال القصّ قليلاً») كانت الحاشية 1.2مم ⇒ الشريط على خطّ القصّ
     (والقارئ يحتاج فراغاً حوله). الآن حاشية أمان 3مم جانبياً و1مم أعلى/أسفل + الشريط نفسه داخل هامشٍ إضافي. */
  .lb { overflow: hidden; display: flex; flex-direction: column; align-items: stretch; justify-content: center;
        padding: 0.5mm 1.6mm; outline: 0.25mm dashed #8a8f98; outline-offset: 1mm; }
  .nm { font-size: 6.6pt; font-weight: 800; line-height: 1.15; color: #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }
  .sm .lb { padding: 0.4mm 1.4mm; } .sm .nm { font-size: 5.2pt; }
  .xs .lb { padding: 0.3mm 1.1mm; } .xs .nm { font-size: 4.7pt; } .xs .bc svg { width: 86%; }   /* ٨ بالصف */
  .bc { flex: 1; min-height: 0; display: flex; justify-content: center; padding: 0.3mm 0 0.5mm; }
  .bc svg { width: 80%; height: 100%; display: block; }   /* (TASK-A0579) الشريط أصغر ووسط الملصق ⇒ بعيدٌ عن خطّ القصّ */
  .nobc { flex: 1; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #777; }
  /* (TASK-0356 · المالك seq 549) «كلّ كرتونة باركوداتها مجموعةٌ لحالها» — رأس المجموعة صفٌّ كامل */
  /* (TASK-A0579 · seq 977 «كرتونة ١ من ٤٩ عم تاخذ صفّاً كاملاً … تاخذ مكان باركود واحد») رأس الكرتونة = خانة ملصقٍ واحدة */
  .gh { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #eceef1; color: #000; text-align: center; border: 0.2mm solid #b9bec6;
        /* (seq 978 «الخلفية السوداء بتصرف حبر … كتابة سوداء وخلفية فضّية فاتحة») */
        font-size: 7.5pt; font-weight: 900; line-height: 1.15; outline: 0.25mm dashed #8a8f98; outline-offset: 1mm; overflow: hidden; }
  .gh small { font-size: 5.5pt; font-weight: 700; opacity: .85; }
  .gap { }
  .gsp { grid-column: 1 / -1; }
  /* (TASK-A0590 · المالك seq A1131/A1137 «على الهاتف … إطارات خارجة») ورقة A4 ثابتة 210مم أعرض من الهاتف ⇒ تمرير أفقيّ. على الشاشة فقط نصغّر المعاينة بعرض الشاشة (--z من السكربت)؛ الطباعة لا تتأثّر */
  @media screen { html, body { overflow-x: hidden; } #pages { zoom: var(--z, 1); } .bar { max-width: 100vw; } }
  /* (المالك ٢١ ك١ seq 2193 «بدي احدد أيّ باركود وأطبعه») لوحة اختيار: صفّ لكل باركود (تحديد + عدد النسخ) — بكلّ مكان بيستعمل ورقة الملصقات */
  .sel { display: none; background: #1b1b1b; color: #fff; padding: 8px 12px; max-height: 42vh; overflow: auto; font-size: 12px; font-weight: 700; }
  .sel.on { display: block; }
  .sel .tl { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; flex-wrap: wrap; }
  .sel .tl button { background: #374151; color: #fff; border: none; border-radius: 8px; padding: 4px 10px; font: inherit; cursor: pointer; }
  .sel label.r { display: flex; gap: 8px; align-items: center; padding: 3px 0; border-top: 1px solid #2d2d2d; }
  .sel label.r .n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sel label.r .c { font-family: monospace; direction: ltr; color: #9ca3af; font-size: 11px; }
  .sel input[type=number] { width: 58px; border-radius: 6px; border: none; padding: 2px 6px; font: inherit; }
  @media print { .sel { display: none !important; } }
  @media print {
    html, body { background: #fff; }
    .bar { display: none !important; }
    .page { margin: 0; }
  }
</style></head><body>
<div class="bar">
  <span id="cnt"></span>
  <select id="lay"></select>
  <select id="grp" hidden><option value="flow">الكراتين متتالية بفاصل</option><option value="page">كلّ كرتونة بورقة جديدة</option></select>
  <button id="selbtn" title="اختيار أيّ باركود تطبعه وعدد نسخه">☑️ اختيار الباركودات</button>
  <button id="a4btn" onclick="window.print()" title="لطابعة الورق العادي فقط — على رول اللصقات بتطلّع لصقات فاضية">🖨️ ورقة A4</button>
  <button id="rollbtn" title="طابعة لصقات معرّفة على الكمبيوتر: كلّ باركود على لصقة وحدة، بلا لصقات فاضية">🏷️ لصقات (من الكمبيوتر)</button>
  <select id="rsz" title="مقاس اللصقة اللي بالطابعة"></select>
  <button id="pm" title="طباعة مباشرة على طابعة الملصقات الحراريّة (Phomemo M110 · بلوتوث) — الباركود وسط الملصق بلا خطوط قصّ">📶 طابعة الملصقات</button>
</div>
<div class="sel" id="sel"></div>
<div id="pages"></div>
<script src="${base}lib/JsBarcode.all.min.js?v=20261003"><\/script>
<script>
(function () {
  var L = ${data}, LAY = ${lay}, DEF = '${DEFAULT_LAYOUT}', ORDER = ${JSON.stringify(ORDER)};
  var sel = document.getElementById('lay');
  ORDER.filter(function (k) { return LAY[k]; }).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LAY[k].label; sel.appendChild(o); });
  /* آخر مقاس اختاره المستخدم يُحفظ على جهازه — وإلّا الصغير (٦ بالصف) */
  var saved = ''; try { saved = localStorage.getItem('gmt_labels_layout') || ''; } catch (e) {}
  sel.value = LAY[saved] ? saved : DEF;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var grp = document.getElementById('grp'), hasG = L.some(function (x) { return x.group; });
  if (hasG) grp.hidden = false;
  function cell(x) { return '<div class="lb"><div class="nm">' + esc(x.name) + '</div>' +
    (x.barcode ? '<div class="bc"><svg data-c="' + esc(x.barcode) + '"></svg></div>' : '<div class="nobc">بلا باركود</div>') + '</div>'; }
  function draw() {
    var lay = LAY[sel.value] || LAY[DEF], per = lay.cols * lay.rows, box = document.getElementById('pages'), html = '', pages = 0;
    if (!hasG) {
      for (var p = 0; p < Math.max(1, Math.ceil(L.length / per)); p++) {
        html += '<div class="page' + (lay.cols >= 6 ? ' sm' : '') + (lay.cols >= 8 ? ' xs' : '') + '" style="grid-template-columns:repeat(' + lay.cols + ',1fr);grid-template-rows:repeat(' + lay.rows + ',1fr);">';
        for (var i = p * per; i < Math.min(L.length, (p + 1) * per); i++) html += cell(L[i]);
        html += '</div>';
      }
      pages = Math.max(1, Math.ceil(L.length / per));
    } else {
      /* (TASK-A0579) خلايا متتالية: رأس كلّ كرتونة خانةٌ واحدة («📦 3/49 · 25») ثمّ ملصقاتها مباشرةً — بلا صفٍّ كامل ولا صفٍّ فارغ ⇒ ورقٌ أقلّ.
         «كلّ كرتونة بورقة جديدة» ⇒ الرأس أوّل الورقة. */
      var groups = [], cur = null;
      L.forEach(function (x) { if (!cur || cur.g !== x.group) { cur = { g: x.group, l: [] }; groups.push(cur); } cur.l.push(x); });
      var per2 = lay.cols * lay.rows, pg = [], cu = [];
      groups.forEach(function (g, gi) {
        if (grp.value === 'page' && cu.length) { pg.push(cu); cu = []; }
        if (cu.length === per2 - 1) { pg.push(cu); cu = []; }   // لا رأس يتيم آخر الورقة
        cu.push({ h: g.g, n: g.l.length, i: gi + 1, of: groups.length });
        g.l.forEach(function (x) { cu.push({ x: x }); if (cu.length === per2) { pg.push(cu); cu = []; } });
      });
      if (cu.length) pg.push(cu);
      pg.forEach(function (cs) {
        html += '<div class="page' + (lay.cols >= 6 ? ' sm' : '') + (lay.cols >= 8 ? ' xs' : '') + '" style="grid-template-columns:repeat(' + lay.cols + ',1fr);grid-template-rows:repeat(' + lay.rows + ',1fr);">';
        cs.forEach(function (c) {
          if (c.h != null) html += '<div class="gh">📦 ' + esc(c.h || 'بلا مجموعة') + '<small>' + c.n + ' ملصق</small></div>';
          else html += cell(c.x);
        });
        html += '</div>';
      });
      pages = pg.length;
    }
    box.innerHTML = html;
    document.getElementById('cnt').textContent = L.length + ' ملصق · ' + pages + ' ورقة A4' + (hasG ? ' · ' + (function () { var s = {}; L.forEach(function (x) { s[x.group] = 1; }); return Object.keys(s).length; })() + ' مجموعة' : '');
    if (window.JsBarcode) box.querySelectorAll('svg[data-c]').forEach(function (s) {
      try { JsBarcode(s, s.getAttribute('data-c'), { format: 'CODE128', displayValue: false, margin: 0, marginLeft: 16, marginRight: 16, height: 40, width: 1.6 });   /* (TASK-A0589 · المالك seq A1142) هامشٌ أبيض = ١٠ وحدات على الجانبين: بلا هامش يُقصّ الملصق عند الخطوط فلا تقرؤه كاميرا الهاتف */
        s.setAttribute('preserveAspectRatio', 'none'); }
      catch (e) { s.parentNode.innerHTML = '<div class="nobc">باركود غير صالح</div>'; }
    });
  }
  /* ☑️ اختيار الباركودات: ALL = الأصل · L = المحدّد (النسخ حسب خانة العدد) — الطباعة العاديّة والحراريّة بيقرؤوا L */
  var ALL = L.slice(), panel = document.getElementById('sel'), keys = [], info = {};
  ALL.forEach(function (x) { var k = x.barcode + '|' + x.name; if (!info[k]) { info[k] = { name: x.name, barcode: x.barcode, n: 0 }; keys.push(k); } info[k].n++; });
  function applySel() {
    var want = {}, kept = {}, last = {}, out = [];
    keys.forEach(function (k, i) { var cb = panel.querySelector('input[data-i="' + i + '"][type=checkbox]'), q = panel.querySelector('input[data-i="' + i + '"][type=number]');
      want[k] = cb && cb.checked ? Math.max(0, Math.min(9999, parseInt(q && q.value, 10) || 0)) : 0; });
    ALL.forEach(function (x) { var k = x.barcode + '|' + x.name; last[k] = x; kept[k] = kept[k] || 0; if (kept[k] < want[k]) { out.push(x); kept[k]++; } });
    keys.forEach(function (k) { while (kept[k] < want[k]) { out.push(last[k]); kept[k]++; } });
    L = out; draw();
  }
  function buildPanel() {
    var h = '<div class="tl"><b>اختر الباركودات وعدد نسخ كلّ واحد</b><button type="button" data-a="all">تحديد الكلّ</button><button type="button" data-a="none">إلغاء الكلّ</button></div>';
    keys.forEach(function (k, i) { var o = info[k]; h += '<label class="r"><input type="checkbox" data-i="' + i + '" checked><span class="n">' + esc(o.name) + '</span><span class="c">' + esc(o.barcode || 'بلا باركود') + '</span><input type="number" min="0" max="9999" data-i="' + i + '" value="' + o.n + '"></label>'; });
    panel.innerHTML = h;
    panel.onchange = function (e) { if (e.target && e.target.tagName === 'INPUT') applySel(); };
    panel.onclick = function (e) { var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      panel.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = a === 'all'; }); applySel(); };
  }
  buildPanel();
  document.getElementById('selbtn').onclick = function () { panel.classList.toggle('on'); };
  sel.onchange = function () { try { localStorage.setItem('gmt_labels_layout', sel.value); } catch (e) {} draw(); }; grp.onchange = draw;
  /* (PRT-F98 · seq 3285/3305) طابعة لصقات من نافذة طباعة الكمبيوتر: صفحة بمقاس اللصقة لكلّ باركود */
  (function () {
    var b = document.getElementById('rollbtn'), z = document.getElementById('rsz'), run = function (f) { if (window.GMTLabels) return f(); var s = document.createElement('script'); s.src = '${base}gmt-labels.js?v=20261215b3051'; s.onload = f; s.onerror = function () { b.hidden = z.hidden = true; }; document.head.appendChild(s); };
    run(function () { var cur = GMTLabels.rollSize(), me = cur.w + 'x' + cur.h, all = GMTLabels.ROLLS.slice(); if (all.indexOf(me) < 0) all.unshift(me);
      all.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = k.replace('x', '×') + ' مم'; z.appendChild(o); }); z.value = me; z.onchange = function () { GMTLabels.rollSize(z.value); }; });
    b.onclick = function () { b.disabled = true; GMTLabels.roll(L, { base: '${base}', size: z.value }).catch(function (e) { alert(e && e.message || e); }).then(function () { b.disabled = false; }); };
  })();
  /* (TASK-A0586 · المالك seq A1023) الملصقات نفسها مباشرةً على الطابعة الحراريّة (كلّ منتج بعدد نسخه) */
  document.getElementById('pm').onclick = function () {
    /* (PRT-F20 · seq 2209) كرتونة كرتونة: الباركودات بتنحمل مع رقم كرتونتها (grp) ⇒ نافذة Phomemo بتطبع «كلّ كرتونة بفاصل/كرتونة كرتونة/الكلّ» */
    var agg = {}, order = []; L.forEach(function (x) { var g = x.group == null ? '' : String(x.group), k = g + '|' + x.barcode + '|' + x.name; if (!agg[k]) { agg[k] = { name: x.name, barcode: x.barcode, qty: 0 }; if (g) agg[k].grp = g; order.push(k); } agg[k].qty++; });
    var go = function () { window.GMTPhomemo.open(order.map(function (k) { return agg[k]; }), { base: '${base}' }); };
    if (window.GMTPhomemo && window.GMTModal) return go();
    /* (PRT-F07 · عطل قديم) نافذة الورقة منفصلة ⇒ GMTModal غير محمَّل فيها (منذ ترحيل SH-D04j) فكان الزرّ يفشل بصمت */
    var ld = function (src, cb) { var s = document.createElement('script'); s.src = src; s.onload = cb; document.head.appendChild(s); };
    ld('${base}gmt-modal.js?v=20261215b1565', function () { ld('${base}gmt-phomemo.js?v=20261215b3051', go); });
  };
  function fitZ() { var w = document.documentElement.clientWidth || innerWidth, pw = 793.7 + 16; document.documentElement.style.setProperty('--z', w < pw ? (w / pw).toFixed(3) : '1'); }
  fitZ(); window.addEventListener('resize', fitZ);
  if (window.JsBarcode) draw(); else window.addEventListener('load', draw);
})();
<\/script></body></html>`;
  }

  function openSheet(items, opts) {
    const labels = expand(items);
    if (!labels.length) return false;
    const w = global.open('', '_blank');
    if (!w) return null;
    const base = (global.location && global.location.href) ? global.location.href.replace(/[^/]*([?#].*)?$/, '') : '';
    w.document.write(sheetHtml(labels, Object.assign({ base }, opts || {})));
    w.document.close();
    return true;
  }

  /* (PRT-D01a · B1970) رسم الباركود بمكان واحد: GMTBarcodeSvg.draw(el, code, opts) — المنطقة الهادئة (≥١٠ وحدات كلّ جانب) جوّاه، فكلّ موقع بيرسم من هون بياخدها لحاله.
     opts: width (افتراضي 2) · height (افتراضي 40) · quiet (وحدات · افتراضي ١٠ · ما بتنزل عنها) · أيّ خيار JsBarcode تاني بيمرق متل ما هو. بيرجّع true/false (الكود غير صالح ⇒ false بلا رمي).
     ملاحظة: سكربت ورقة الملصقات (sheetHtml) بيشتغل بنافذة منفصلة ما فيها هالدالّة ⇒ سطره الخاص بيضلّ. */
  function barcodeDraw(el, code, o) {
    o = o || {};
    if (!el || code == null || String(code) === '' || !global.JsBarcode) return false;
    var w = o.width || 2, q = Math.max(o.quiet || 10, 10), opt = {};
    Object.keys(o).forEach(function (k) { if (k !== 'quiet') opt[k] = o[k]; });
    opt.format = o.format || 'CODE128'; opt.displayValue = o.displayValue === true; opt.width = w; opt.height = o.height || 40;
    opt.margin = o.margin == null ? 0 : o.margin;
    opt.marginLeft = opt.marginRight = Math.max(o.marginLeft == null ? 0 : o.marginLeft, q * w);
    try { global.JsBarcode(el, String(code), opt); return true; } catch (e) { return false; }
  }
  barcodeDraw.ready = function () {
    if (global.JsBarcode) return Promise.resolve(true);
    if (global.GMTLazyLib && GMTLazyLib.need) return GMTLazyLib.need('jsbarcode').then(function () { return !!global.JsBarcode; });
    return new Promise(function (res) { var n = 0, t = setInterval(function () { if (global.JsBarcode || ++n > 50) { clearInterval(t); res(!!global.JsBarcode); } }, 100); });
  };
  global.GMTBarcodeSvg = { draw: barcodeDraw };

  /* (PRT-F45 · المالك seq 2368) «لما بحدّد أكثر من منتج أو منتج وبدّي منه عدد يتوافق مع الطابعة الصغيرة»: مدخل واحد لكلّ طباعة جماعيّة ⇒ نافذة الطابعة الصغيرة دغري
     (العدد بيتغيّر لكلّ منتج) وفيها زرّ «ورقة A4». جهاز بلا بلوتوث ويب (آيفون) ⇒ الورقة متل قبل. بيرجّع متل openSheet: true/false/null */
  function small() { return !!(global.navigator && navigator.bluetooth && global.GMTModal); }
  function print(items, opts) {
    var L = (items || []).filter(function (x) { return x && String(x.barcode || '').trim(); }), sheet = function (l) { return global.GMTLabels.openSheet(l || items, opts); };
    if (!small()) return sheet(); if (!L.length) return false;
    var go = function () { global.GMTPhomemo.open(L, { onSheet: sheet }); };
    if (global.GMTPhomemo) { go(); return true; }
    var s = document.createElement('script'); s.src = 'gmt-phomemo.js?v=20261215b3051'; s.onload = go; s.onerror = function () { sheet(); }; document.head.appendChild(s); return true;
  }

  /* (PRT-F98 · المالك «طبعت من الكمبيوتر وطلع وراهم لصقات فاضية» seq 3285) نافذة طباعة الكمبيوتر كانت تاخد ورقة A4 (٢٩٧مم) أو هامش ٦مم ⇒ على رول اللصقات
     كلّ باركود بيتوزّع على كم لصقة والباقي فاضي. هون كلّ باركود صفحة وحدة بمقاس اللصقة تماماً (نفس رسم طابعة البلوتوث) وبلا صفحة زايدة بالآخر. */
  const ROLLS = ['40x30', '50x30', '40x20', '30x20', '50x25', '30x15', '50x80'], RLS = 'gmt_roll_win';
  function rollSize(v) {
    const ok = s => { const m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(String(s || '')); return m && +m[1] >= 15 && +m[1] <= 110 && +m[2] >= 10 && +m[2] <= 200 ? { w: +m[1], h: +m[2] } : null; };
    try {
      if (v && ok(v)) { localStorage.setItem(RLS, v); return ok(v); }
      const saved = ok(localStorage.getItem(RLS)); if (saved) return saved;
      const c = JSON.parse(localStorage.getItem('gmt_print_v1') || '{}') || {}, m = (c.media || []).filter(x => c.def && x.id === c.def.media)[0];
      if (m && m.type === 'die-cut' && ok(m.w + 'x' + m.h)) return ok(m.w + 'x' + m.h);
    } catch (_) {}
    return { w: 40, h: 30 };
  }
  const loadJs = (src, has) => has() ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.charset = 'utf-8'; s.src = src; s.onload = res; s.onerror = () => rej(new Error('تعذّر تحميل الطابعة — تأكّد من الإنترنت')); document.head.appendChild(s); });
  async function rollHtml(items, o) {
    o = o || {}; const base = o.base || '', all = expand(items), L = all.filter(x => x.barcode);
    if (!L.length) throw new Error('ما في باركود نطبعه');
    await loadJs(base + 'lib/JsBarcode.all.min.js?v=20261003', () => !!global.JsBarcode); await loadJs(base + 'gmt-phomemo.js?v=20261215b3051', () => !!global.GMTPhomemo);
    const S = o.size && /x/.test(o.size) ? { w: +o.size.split('x')[0], h: +o.size.split('x')[1] } : rollSize(), seen = {};
    const pages = L.map(x => { const k = x.barcode + '|' + x.name; if (!seen[k]) { const r = global.GMTPhomemo.render(x, { w: S.w, h: S.h, name: true, code: true }); if (!r.ok) throw new Error(r.error); seen[k] = r.canvas.toDataURL('image/png'); } return '<div><img alt="" src="' + seen[k] + '"></div>'; });
    /* أقصر من الصفحة بشعرة ⇒ التقريب ما بيفتح صفحة فاضية · والفاصل قبل اللصقة (مو بعدها) ⇒ ما في صفحة زايدة بالآخر */
    return { n: L.length, skipped: all.length - L.length, size: S, html: '<!DOCTYPE html><html><head><meta charset="utf-8"><title>لصقات ' + S.w + '×' + S.h + '</title><style>@page{size:' + S.w + 'mm ' + S.h + 'mm;margin:0}html,body{margin:0;padding:0}div{width:' + S.w + 'mm;height:' + (S.h - 0.3) + 'mm;overflow:hidden;break-inside:avoid}div+div{break-before:page;page-break-before:always}img{display:block;width:100%;height:100%;image-rendering:pixelated}</style></head><body>' + pages.join('') + '</body></html>' };
  }
  async function roll(items, o) {
    const r = await rollHtml(items, o), f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;visibility:hidden'; document.body.appendChild(f);
    const d = f.contentDocument; d.open(); d.write(r.html); d.close();
    await Promise.all([].map.call(d.images, im => im.decode ? im.decode().catch(() => {}) : null));
    await new Promise(ok => { const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(() => f.remove(), 60000); ok(); }; if (global.GMTPrintWhenReady) global.GMTPrintWhenReady(f.contentWindow, go, { thumbs: false }); else go(); });
    try { if (global.GMTPrint && GMTPrint.log) GMTPrint.log({ op: 'print-labels', kind: 'barcode', printer: 'نافذة طباعة الجهاز', media: r.size.w + '×' + r.size.h, count: r.n, link: 'نافذة الطباعة', ok: true }); } catch (_) {}
    return r;
  }

  global.GMTLabels = { roll, rollHtml, rollSize, ROLLS, openSheet, print, small, sheetHtml, expand, LAYOUTS };
})(typeof window !== 'undefined' ? window : globalThis);
