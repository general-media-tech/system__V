(function (g) {
'use strict';
if (g.GMTPrintOpen)
return;
var BLOCKED = 'المتصفّح منع نافذة الطباعة — اسمح بالنوافذ المنبثقة لهالموقع وجرّب مرّة تانية';
function tell(o) {
if (typeof o.say === 'function')
return o.say(BLOCKED);
if (g.GMTAsk && g.GMTAsk.alert)
return g.GMTAsk.alert(BLOCKED, { title: 'الطباعة' });
if (typeof g.showToast === 'function')
return g.showToast(BLOCKED, 'error');
if (typeof g.toast === 'function')
g.toast(BLOCKED, 'err');
}
function put(w, html) { w.document.open && w.document.open(); w.document.write(html); w.document.close(); }
g.GMTPrintOpen = function (html, o) {
o = o || {};
var w = null, f = null;
if (o.frame) {
f = g.document.createElement('iframe');
f.setAttribute('aria-hidden', 'true');
f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
g.document.body.appendChild(f);
w = f.contentWindow;
}
else {
w = o.win;
if (!w) {
try {
w = g.open('', '_blank', o.features || '');
}
catch (_) {
w = null;
}
}
if (!w || w.closed) {
tell(o);
return null;
}
}
put(w, html);
g.GMTPrintWhenReady(w, function () {
try {
w.focus();
}
catch (_) { }
try {
w.print();
}
catch (_) { }
if (f)
setTimeout(function () { f.remove(); }, 60000);
}, { thumbs: o.thumbs, timeout: o.timeout });
return f || w;
};
g.GMTPrintOpen.BLOCKED = BLOCKED;
})(typeof window !== 'undefined' ? window : globalThis);
