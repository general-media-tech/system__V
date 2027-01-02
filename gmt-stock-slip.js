/* gmt-stock-slip.js — GMTStockSlip: ورقة المستودع والمشتريات والشحن والصيانة الصغيرة (كشف تسليم وكشف شركة الشحن · نقل · جرد سريع · بضاعة فاتورة الشراء · العجز · قائمة الشراء) على طابعة الفواتير الحرارية (PRT-Y05 · seq 3121)
     GMTStockSlip.transfer(النقل, { fetchItems, a4 }) · GMTStockSlip.open({ title, ref, info: [[اسم, قيمة]], items: [{name, barcode, qty, note, group}], sign: [أسماء التواقيع], a4: دالّة طباعة الجهاز })
   المعاينة والاتّصال والسجلّ واختيار الطابعة كلّهم من GMTReceiptPrint الموجود — ما في محرّك تاني هون.
   ⛔ البضاعة بلا أيّ سعر: الورقة بتمرق بإيد الموظّف والسائق. الشحن: list:true ⇐ أوردرات بدل قطع (بلا خانة عدد)، والمبلغ المطلوب تحصيله بس بـnote، والمجموع بـsum. foot: نصّ بآخر الورقة قبل التواقيع (الصيانة · الأمانة). */
(function (g) {
  'use strict';
  if (g.GMTStockSlip) return;
  var doc = g.document, BASE = (function () { try { return doc.currentScript.src.replace(/gmt-stock-slip\.js.*$/, ''); } catch (_) { return ''; } })();
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var num = function (v) { return Number(v) || 0; };
  function say(m) { if (g.GMTAsk && g.GMTAsk.alert) g.GMTAsk.alert(m, { title: 'الطباعة' }); else if (typeof g.showToast === 'function') g.showToast(m, 'error'); }
  function ld(src, has) { if (has()) return Promise.resolve(); return new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = BASE + src; s.onload = function () { ok(); }; s.onerror = function () { bad(new Error('ما تحمّلت شاشة الطباعة — تأكّد من النت وجرّب')); }; doc.head.appendChild(s); }); }
  function html(o) {
    var it = o.items || [], q = it.reduce(function (s, x) { return s + num(x.qty); }, 0), nm = function (x) { return g.GMTNameEnHTML ? g.GMTNameEnHTML(x.name || '', esc) : esc(x.name); }, f = "'Cairo',Tahoma,Arial,sans-serif";
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(o.title) + '</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font:700 13px/1.45 ' + f + ';color:#000;background:#fff;padding:2px 3px;overflow-wrap:anywhere}h1{font-size:18px;text-align:center;font-weight:900}' +
      '.ref{text-align:center;font-size:15px;font-weight:900;direction:ltr}.in{border-top:2px solid #000;border-bottom:2px solid #000;margin:5px 0;padding:3px 0}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #000;padding:4px 0;vertical-align:middle}td.q{width:44px;text-align:center;font-size:19px;font-weight:900;border-right:1px solid #000}' +
      '.ft{white-space:pre-line;font-size:13px;line-height:1.6;margin:4px 0}.bg{font-size:16px;font-weight:900}.g td{background:#000;color:#fff;font-size:15px;font-weight:900;padding:4px 6px}.bc{direction:ltr;text-align:right;font-size:12px}.nt{font-size:12px}.sum{font-size:16px;font-weight:900;text-align:center;margin:6px 0}.sg{margin-top:14px;border-bottom:1px solid #000;padding-bottom:16px}</style></head><body>' +
      '<h1>' + esc(o.title) + '</h1>' + (o.ref ? '<div class="ref">' + esc(o.ref) + '</div>' : '') + (o.bar && g.GMTCode128 ? '<div style="text-align:center;margin:4px 0">' + bars(o.bar) + '</div>' : '') +
      '<div class="in">' + (o.info || []).filter(function (r) { return r[1]; }).map(function (r) { return '<div>' + esc(r[0]) + ': ' + esc(r[1]) + '</div>'; }).join('') + '</div><table>' +
      it.map(function (x, i) { return (x.group && (!i || it[i - 1].group !== x.group) ? '<tr class="g"><td colspan="2">' + esc(x.group) + (o.list ? '' : ' — ' + it.filter(function (y) { return y.group === x.group; }).reduce(function (s, y) { return s + num(y.qty); }, 0) + ' قطعة') + '</td></tr>' : '') + '<tr><td><div>' + nm(x) + '</div>' + (x.barcode ? '<div class="bc">' + esc(x.barcode) + '</div>' : '') + (x.note ? '<div class="nt">' + esc(x.note) + '</div>' : '') + (x.big ? '<div class="bg">' + esc(x.big) + '</div>' : '') + '</td>' + (o.list ? '' : '<td class="q">' + num(x.qty) + '</td>') + '</tr>'; }).join('') +
      '</table><div class="sum">' + (o.sum ? [].concat(o.sum).map(esc).join('<br>') : it.length + ' صنف · ' + q + ' قطعة') + '</div>' + (o.foot ? '<div class="ft">' + esc(o.foot) + '</div>' : '') + (o.sign || []).map(function (s) { return '<div class="sg">' + esc(s) + ':</div>'; }).join('') + '</body></html>';
  }
  /* عرض كلّ خطّ نقطتين كاملين: كسور النقطة بتخلّي الماسح ما يقرا الورقة الحرارية (انفحص بالقراءة) */
  function bars(c) { var v = g.GMTCode128.svg(c, { h: 34 }), n = +(/viewBox="0 0 (\d+)/.exec(v) || [])[1] || 0, k = n * 2 <= 372 ? 2 : 1; return n ? g.GMTCode128.svg(c, { h: 34, style: 'width:' + n * k + 'px;height:52px;margin:0 auto' }) : ''; }
  async function open(o) {
    if (!(o.items || []).length) { say('ما في بنود لتنطبع'); return null; }
    try { await ld('gmt-modal.js?v=20261215b2114', function () { return !!g.GMTModal; }); await ld('gmt-receipt-print.js?v=20261215b3051', function () { return !!g.GMTReceiptPrint; }); await ld('gmt-print-open.js?v=20261215b3061', function () { return !!g.GMTPrintOpen; }); }
    catch (e) { say(e.message); return null; }
    if (o.bar) try { await ld('gmt-code128.js?v=20261215b2349', function () { return !!g.GMTCode128; }); } catch (_) {}   /* بلا باركود أحسن من بلا ورقة */
    var page = html(o); return g.GMTReceiptPrint.open({ make: function () { return page; }, title: o.title, ref: o.ref, system: o.a4 || function () { g.GMTPrintOpen(page.replace('<body>', '<body data-paper="80" style="width:72mm;margin:0 auto">'), { frame: true, say: say }); }   /* (PRT-F99) رول الفواتير ٨٠ بطول الورقة، مو A4 */ });
  }
  async function transfer(t, o) {
    if (!t || !t.id) return null; o = o || {}; var L;
    try { L = await o.fetchItems(t.id); if (!Array.isArray(L)) throw new Error('ما وصل ردّ'); } catch (e) { say('ما قدرت جيب بنود النقل — تأكّد من النت وجرّب'); return null; }
    var d = new Date(t.created_at), st = { pending: 'بالطريق', received: 'مستلمة', cancelled: 'ملغاة' }[t.status] || t.status;
    return open({ title: 'فاتورة نقل', ref: t.transfer_number || '', a4: o.a4, sign: ['سلّم', 'استلم'], info: [['من', t.from_branch_name || t.from_branch], ['إلى', t.to_branch_name || t.to_branch], ['التاريخ', isNaN(d) ? '' : d.toLocaleString('ar-SY', { dateStyle: 'short', timeStyle: 'short' })], ['الحالة', st], ['العنوان', String(t.title || '').trim()]],
      items: L.map(function (x) { return { name: x.product_name, barcode: x.barcode, qty: x.qty }; }) });
  }
  g.GMTStockSlip = { open: open, transfer: transfer, _html: html };
})(window);
