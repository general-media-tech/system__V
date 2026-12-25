/* gmt-poscmd.js — «ورقة أوامر الكاشير» (LNS-F49 · المالك seq 2647/2655): ورقة حدّ الجهاز، مسحة وحدة بتعمل الأمر بلا ماوس ولا لمس
   الأوامر بتتنقّل وبتعدّل السلّة بس: ما في أمر بيحفظ بيعة ولا بيغيّر سعر ولا بيأكّد مبلغ — التأكيد بإيد الموظّف دايماً.
   الكود GMT-DO-… بيوصل من gmt-wedge.js (onCmd) · COUNT/UNDO/DONE للجرد الأعمى (gmt-blind.js) وبيشتغلوا بأيّ صفحة. بصفحة تانية بيطلعله «هاد أمر لنقطة البيع». */
(function (g) {
  'use strict';
  if (g.GMTPosCmd) return;
  var CMDS = [
    ['NEW', 'سلّة جديدة', 'بيفضّي السلّة. إذا فيها قطع بيسألك أوّل.'], ['CART', 'افتح السلّة', 'شو انمسح لهلّق ومجموعهم.'], ['PAY', 'ادفع', 'بيفتح صفحة الدفع. الحفظ بيضلّ بإيدك.'], ['ITEMS', 'رجوع للمنتجات', 'بترجع تمسح.'],
    ['LESS', 'نقّص وحدة', 'من آخر قطعة انمسحت.'], ['DROP', 'شيل آخر قطعة', 'بتنشال من السلّة كلّها.'],
    ['Q2', 'العدد ٢', ''], ['Q3', 'العدد ٣', ''], ['Q5', 'العدد ٥', ''], ['Q10', 'العدد ١٠', ''],
    ['IN', 'الوارد', 'فواتير النقل الجاية لفرعك.'],
    ['COUNT', 'ابدأ الجرد', 'بيفتح الجرد الأعمى: دقّ كلّ اللي عندك.'], ['UNDO', 'تراجع عن آخر مسحة', 'جوّا الجرد.'], ['DONE', 'خلّصت الجرد', 'بيختم الجرد وبيطلّعلك النواقص.'],
    /* (HOME-F07 · seq 2683) الخيارات المخفيّة بقائمة ☰: مسحة بتفتحها، ومكتوب وين مكانها بالإيد · الرابع = زرّها الحقيقي بالصفحة (ما في منطق تاني) */
    ['ORD', 'الأوردرات', 'القائمة ☰ ← الأوردرات', '#orders-link'], ['REF', 'مرتجع', 'فوق ← مرتجع', '#pos-refund-entry'], ['WAR', 'كفالة لزبون', 'القائمة ☰ ← إنشاء كفالة', '.hdr-more-item[onclick*="openGuaranteeSystem"]'],
    ['WANT', 'زبون طلب شي ما عنّا', 'القائمة ☰ ← زبون طلب شي ما عنّا', '#pos-wanted-link'], ['QUO', 'عرض سعر', 'القائمة ☰ ← عرض سعر', '#pos-quotes-link'], ['LBL', 'اطبع باركود منتج', 'القائمة ☰ ← طباعة باركود', '.hdr-more-item[onclick*="openBarcodeModal"]'],
    ['CNT', 'جرد المخزون', 'القائمة ☰ ← جرد المخزون', '.hdr-more-item[onclick*="openStockCount()"]'], ['MY', 'كشفي وعمولتي', 'القائمة ☰ ← كشفي', '#gmt-mystmt-menu'], ['CASH', 'حركات صندوقي', 'القائمة ☰ ← سجلّ حركات صندوقي', '#gmt-cashlog-menu'],
    ['REM', 'بعتّ مصاري للإدارة', 'القائمة ☰ ← بعت للإدارة', '#gmt-sendremit-menu'], ['DEP', 'الودائع والصيانة', 'القائمة ☰ ← سجلّ الودائع', '[data-pos-custody]'], ['LEARN', 'كلّ زرّ: شو بيعمل ووينه', 'القائمة ☰ ← كلّ زرّ', '#gmt-btnguide-menu'],
    ['BILLS', 'الفواتير', 'فوق ← الفواتير', '.hdr-btn[onclick="openInvoiceHistory()"]'], ['CLOSE', 'تقفيل اليوم', 'القائمة ☰ ← إحصائيات الفرع ← تقفيل اليوم', '[onclick="openDailyClose()"]']
  ];
  function menu(d) {
    var e = document.querySelector(d[3]); if (!e || e.style.display === 'none' || e.hidden) { say('«' + d[1] + '» مو مفتوح لحسابك. اسأل الإدارة.', 'err'); snd('warn'); return false; }
    snd('scan'); if (e.tagName === 'A') { var w = null; try { w = g.open(e.href, '_blank'); } catch (_) {} if (!w) g.location.href = e.href; } else e.click(); return true;
  }
  function say(t, k) { if (typeof g.showToast === 'function') g.showToast(t, k || 'ok'); }
  function snd(k) { try { g.GMTSound.play(k); } catch (_) {} }
  async function run(c, P) {
    c = String(c || '').toUpperCase();
    var d = CMDS.filter(function (x) { return x[0] === c; })[0]; if (!d) { say('هالأمر مو معروف. اطبع الورقة من جديد من قائمة نقطة البيع.', 'err'); snd('warn'); return false; }
    if (P.busy()) { say('سكّر النافذة المفتوحة أوّل، وبعدها امسح «' + d[1] + '»', 'err'); snd('warn'); return false; }
    if (d[3]) return menu(d);
    var q = /^Q(\d+)$/.exec(c), n = P.count();
    if (q || c === 'LESS' || c === 'DROP') {
      var it = P.last(); if (!it) { say('امسح قطعة أوّل', 'err'); snd('warn'); return false; }
      var got = q ? P.setQty(it.id, +q[1]) : c === 'LESS' && it.qty > 1 ? P.setQty(it.id, it.qty - 1) : P.drop(it.id);
      if (q && got < +q[1]) { say(it.name + ': الموجود ' + got + ' بس', 'err'); snd('warn'); return true; }
      say(got ? it.name + ' ×' + got : 'انشال: ' + it.name); snd('scan'); return true;
    }
    if (c === 'NEW') {
      if (n && !(await g.GMTAsk.confirm('السلّة فيها ' + n + ' قطعة. منفضّيها؟', { title: 'سلّة جديدة', okText: 'فضّيها' }))) return false;
      P.clear(); P.go('v-products'); say('سلّة جديدة، امسح أوّل قطعة'); snd('scan'); return true;
    }
    if (c === 'PAY' && !n) { say('السلّة فاضية. امسح القطع أوّل.', 'err'); snd('warn'); return false; }
    snd('scan'); if (c === 'IN') P.incoming(); else P.go({ CART: 'v-cart', PAY: 'v-checkout', ITEMS: 'v-products' }[c]); return true;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cells(hid) { return CMDS.filter(function (c) { return !!c[3] === !!hid; }).map(function (c) { return '<div class="pc"><b>' + esc(c[1]) + '</b><div class="bc">' + g.GMTCode128.svg('GMT-DO-' + c[0], { h: 34, style: 'width:100%;max-width:52mm;height:13mm;margin:0 auto' }) + '</div>' + (c[2] ? '<small>' + esc(c[2]) + '</small>' : '') + '</div>'; }).join(''); }
  var CSS = '.pcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.pc{border:1px solid #cbd5e1;border-radius:10px;padding:12px;text-align:center;background:#fff;color:#0f1219;break-inside:avoid}.pc b{display:block;font-size:17px;margin-bottom:8px}.pc small{display:block;margin-top:6px;font-size:12px;color:#475569}';
  function sheet() {
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>ورقة أوامر الكاشير</title><style>' + (g.GMTPrintFont ? g.GMTPrintFont.css() : '') + '@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:Cairo,Tahoma,Arial,sans-serif;color:#0f1219}h1{font-size:22px;margin:0 0 2mm}p{margin:0 0 5mm;font-size:13px}' + CSS + '.pcg{grid-template-columns:repeat(3,1fr);gap:4mm}.pc{padding:4mm 3mm}</style></head><body><h1>أوامر نقطة البيع</h1><p>علّقها حدّ الجهاز. افتح نقطة البيع وامسح الأمر بالقارئ.</p><div class="pcg">' + cells() + '</div><h1 style="break-before:page;page-break-before:always">وين بلاقي…؟</h1><p>امسح الباركود وبتفتح لحالها. وإذا القارئ مو معك، المكان مكتوب تحت كلّ وحدة.</p><div class="pcg">' + cells(1) + '</div></body></html>';
  }
  function open(print) {
    var m = g.GMTModal.open({ title: 'ورقة أوامر الكاشير', size: 'lg', id: 'pos-cmd', body: '<style>' + CSS + '</style><p style="margin:0 0 12px">اطبعها وعلّقها حدّ الجهاز: مسحة وحدة بتعمل الأمر. ما في أمر بيحفظ بيعة لحاله.</p><div class="pcg">' + cells() + '</div><h3 style="margin:18px 0 10px;font-size:16px">وين بلاقي…؟ (الخيارات المخفيّة)</h3><div class="pcg">' + cells(1) + '</div><div style="margin-top:14px"><button type="button" class="btn btn-primary" data-pc-print style="min-height:44px">اطبع الورقة</button></div>' });
    m.el.querySelector('[data-pc-print]').onclick = function () { print(sheet()); };
  }
  g.GMTPosCmd = { list: CMDS, run: run, sheet: sheet, open: open };
})(window);
