(function (global) {
'use strict';
if (global.GMTLazyLib)
return;
var V = '?v=20261215b428';
var REG = {
xlsx: { src: 'lib/xlsx.full.min.js', probe: function () { return !!global.XLSX; }, label: 'قارئ/كاتب Excel' },
exceljs: { src: 'lib/exceljs.min.js', probe: function () { return !!global.ExcelJS; }, label: 'مُصدِّر Excel المنسَّق' },
pdfjs: { src: 'lib/pdf.min.js', probe: function () { return !!global.pdfjsLib; }, label: 'قارئ PDF' },
html2canvas: { src: 'lib/html2canvas.min.js', probe: function () { return !!global.html2canvas; }, label: 'محوّل الورقة إلى صورة' },
docscan: { src: "old/gmt-docscan.js", probe: function () { return !!global.GMTDocScan; }, label: 'الماسح الضوئي' },
receipt: { src: "old/gmt-receipt.js", probe: function () { return !!global.GMTReceipt; }, label: 'قارئ رقم الإيصال' },
posscantools: { src: "old/pos-scantools.js", probe: function () { return !!global.GMTPosScanTools; }, label: 'نوافذ المسح والمرتجع بنقطة البيع' },
blind: { src: "old/gmt-blind.js", probe: function () { return !!global.GMTBlind; }, label: 'الجرد الأعمى' },
serialstock: { src: "old/gmt-serial-stock.js", probe: function () { return !!global.GMTSerialStock; }, label: 'أداة أرقام الأجهزة' },
invbulkimg: { src: "old/inv-bulkimg.js", probe: function () { return !!global.GMTInvBulkImg; }, label: 'رفع صور عدّة منتجات' },
invaddcol: { src: "old/inv-addcol.js", probe: function () { return !!global.GMTInvAddCol; }, label: 'إضافة/تعديل عمود' },
invcombinedlabel: { src: "old/inv-combinedlabel.js", probe: function () { return !!global.GMTInvCombinedLabel; }, label: 'الملصق المدمج' }
};
var inflight = {};
function inject(src) {
return new Promise(function (resolve, reject) {
var existing = document.querySelector('script[data-lazylib="' + src + '"]');
if (!existing) {
var scripts = document.getElementsByTagName('script');
for (var i = 0; i < scripts.length; i++) {
var raw = scripts[i].getAttribute('src') || '', clean = raw.split('?')[0];
if (clean === src || clean.slice(-src.length) === src) {
existing = scripts[i];
break;
}
}
}
if (existing) {
if ((existing.dataset && existing.dataset.loaded === '1') || existing.readyState === 'complete' || document.readyState === 'complete')
return resolve();
existing.addEventListener('load', function () { resolve(); }, { once: true });
existing.addEventListener('error', function () { reject(new Error('فشل تحميل ' + src)); }, { once: true });
return;
}
var s = document.createElement('script');
s.src = src + V;
s.async = false;
s.dataset.lazylib = src;
s.addEventListener('load', function () { s.dataset.loaded = '1'; resolve(); });
s.addEventListener('error', function () { s.remove(); reject(new Error('فشل تحميل ' + src)); });
document.head.appendChild(s);
});
}
function say(msg, kind) {
try {
if (typeof global.showToast === 'function') {
global.showToast(msg, kind === 'err' ? 'err' : 'ok');
return;
}
if (typeof global.toast === 'function') {
global.toast(msg);
return;
}
}
catch (_) { }
if (kind === 'err')
console.error('[GMT] ' + msg);
else
console.log('[GMT] ' + msg);
}
global.GMTLazyLib = {
warm: function (name) { try {
var l = REG[name];
if (l && !l.probe() && navigator.onLine !== false)
fetch(l.src + V).catch(function () { });
}
catch (_) { } },
names: Object.keys(REG),
src: function (name) {
var e = REG[name];
return e ? e.src : '';
},
ready: function (name) {
var e = REG[name];
return !!(e && e.probe());
},
need: function (name) {
var e = REG[name];
if (!e)
return Promise.reject(new Error('مكتبةٌ غير مسجَّلة: ' + name));
if (e.probe())
return Promise.resolve();
if (inflight[name])
return inflight[name];
var slow = setTimeout(function () { say('⏳ جارٍ تحضير ' + e.label + '…'); }, 400);
inflight[name] = inject(e.src)
.then(function () {
clearTimeout(slow);
if (!e.probe()) {
throw new Error(e.label + ': حُمِّل الملفّ ولم تظهر الأداة (' + e.src + ')');
}
})
.catch(function (err) {
clearTimeout(slow);
delete inflight[name];
var why = (global.GMTWhy && global.GMTWhy.say)
? global.GMTWhy.say(err, { what: e.label })
: null;
say('⚠️ ' + (why && why.text ? why.text : (e.label + ' لم تُحمَّل: ' + err.message) +
' — إن كنت بلا إنترنت، اتّصل مرّةً واحدة ثمّ أعد المحاولة.'), 'err');
throw err;
});
return inflight[name];
},
needAll: function (list) {
return Promise.all((list || []).map(function (n) { return global.GMTLazyLib.need(n); }));
}
};
})(window);
