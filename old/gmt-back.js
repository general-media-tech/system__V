(function (g) {
'use strict';
if (g.GMTBack || !g.document)
return;
var doc = g.document, stack = [], silent = 0;
var CLOSE = '[data-gmt-close],[data-sp-x],[data-pr-x],[data-ship-x],[data-pd-x],[data-bk-x],[data-popay-x],[data-pi-x],[data-x],[data-pe-x],[data-wc-x],[data-close]';
function isModal(n) { return n && n.nodeType === 1 && n.hasAttribute && n.hasAttribute('data-gmt-modal'); }
function isStatic(el) { return el.getAttribute && el.getAttribute('data-gmt-modal') === 'static'; }
function shown(el) { try {
return el.isConnected && getComputedStyle(el).display !== 'none';
}
catch (_) {
return false;
} }
function alive(el) { if (el === PG)
return PG.on; return doc.body.contains(el) && (!isStatic(el) || shown(el)); }
var owe = 0, owT = null, moving = false, queued = 0;
function emb() { try {
return g.parent !== g && !!g.parent.GMTLayers && !!g.frameElement && !!g.frameElement.closest('#gmt-lb');
}
catch (_) {
return false;
} }
var PG = { on: false, busy: false, _gmtBack: function () { PG.busy = true; try {
if (typeof g.gmtPageBack === 'function')
g.gmtPageBack();
else
PG.on = false;
}
catch (_) {
PG.on = false;
} PG.busy = false; return PG.on; } };
function page(on) { on = !!on; if (on === PG.on && (on === (stack.indexOf(PG) >= 0)))
return; PG.on = on; if (PG.busy)
return; if (on)
push(PG);
else
gone(PG); }
function pushState() { if (emb())
return; try {
history.pushState({ gmtModal: stack.length }, '');
}
catch (_) { } }
function push(el) {
if (stack.indexOf(el) >= 0)
return;
el.__gmtBackClosing = false;
stack.push(el);
if (owe > 0) {
owe--;
return;
}
if (moving) {
queued++;
return;
}
pushState();
}
function flush() { owT = null; var n = owe; owe = 0; if (!n || emb())
return; moving = true; silent++; try {
history.go(-n);
}
catch (_) {
silent--;
moving = false;
} }
function owed() { owe++; if (!owT)
owT = setTimeout(flush, 150); }
function gone(el) { var i = stack.indexOf(el); if (i < 0)
return; stack.splice(i, 1); owed(); }
function closeEl(el) {
if (el === PG)
return;
el.__gmtBackClosing = true;
try {
if (typeof el._gmtClose === 'function') {
el._gmtClose('back');
if (!alive(el))
return;
}
}
catch (_) { }
var x = el.querySelector(CLOSE);
if (x) {
try {
x.click();
}
catch (_) { }
if (!alive(el))
return;
}
try {
doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}
catch (_) { }
if (doc.body.contains(el) && el.__gmtM) {
el.__gmtM.close('back');
return;
}
if (doc.body.contains(el) && !isStatic(el))
el.remove();
}
function back() {
while (stack.length && !alive(stack[stack.length - 1]))
stack.pop();
var el = stack[stack.length - 1];
if (!el)
return false;
if (typeof el._gmtBack === 'function' && el._gmtBack() === true)
return true;
var i = stack.indexOf(el);
if (i >= 0)
stack.splice(i, 1);
closeEl(el);
return true;
}
g.addEventListener('popstate', function (e) {
if (emb())
return;
if (silent > 0) {
silent--;
moving = false;
while (queued > 0) {
queued--;
pushState();
}
e.stopImmediatePropagation();
return;
}
while (stack.length && !alive(stack[stack.length - 1])) {
stack.pop();
owe++;
}
var el = stack[stack.length - 1];
if (!el) {
if (owe > 0) {
owe--;
e.stopImmediatePropagation();
if (owe > 0 && !owT)
owT = setTimeout(flush, 150);
}
return;
}
if (owe > 0 && !owT)
owT = setTimeout(flush, 150);
e.stopImmediatePropagation();
if (typeof el._gmtBack === 'function' && el._gmtBack() === true) {
try {
history.pushState({ gmtModal: stack.length }, '');
}
catch (_) { }
return;
}
stack.pop();
closeEl(el);
}, true);
function batch(ms) {
var rem = [], add = [];
ms.forEach(function (m) {
[].forEach.call(m.removedNodes || [], function (n) { if (isModal(n) && !n.__gmtBackClosing && stack.indexOf(n) >= 0 && !n.isConnected)
rem.push(n); });
[].forEach.call(m.addedNodes || [], function (n) { if (isModal(n) && n.isConnected && stack.indexOf(n) < 0 && (!isStatic(n) || shown(n)))
add.push(n); });
});
while (rem.length && add.length) {
var o = rem.shift(), nw = add.shift(), i = stack.indexOf(o);
if (i >= 0) {
nw.__gmtBackClosing = false;
stack[i] = nw;
}
else
push(nw);
}
rem.forEach(gone);
add.forEach(push);
}
new MutationObserver(batch).observe(doc.documentElement, { childList: true, subtree: false });
function watchBody() { if (!doc.body)
return setTimeout(watchBody, 50); new MutationObserver(batch).observe(doc.body, { childList: true }); }
watchBody();
function watchStatic() {
if (!doc.body)
return setTimeout(watchStatic, 50);
new MutationObserver(function (ms) {
var seen = [], hide = [], show = [];
ms.forEach(function (m) { var t = m.target; if (t && t.nodeType === 1 && isStatic(t) && seen.indexOf(t) < 0)
seen.push(t); });
seen.forEach(function (el) {
var v = shown(el), was = stack.indexOf(el) >= 0;
if (v && !was)
show.push(el);
else if (!v && was && !el.__gmtBackClosing)
hide.push(el);
});
while (hide.length && show.length) {
var o = hide.shift(), nw = show.shift(), i = stack.indexOf(o);
nw.__gmtBackClosing = false;
if (i >= 0)
stack[i] = nw;
else
push(nw);
}
hide.forEach(gone);
show.forEach(push);
}).observe(doc.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'hidden'] });
}
watchStatic();
g.GMTBack = { back: back, page: page, _stack: stack, CLOSE: CLOSE, isStatic: isStatic, _state: function () { return { owe: owe, moving: moving, queued: queued, silent: silent }; } };
})(typeof window !== 'undefined' ? window : globalThis);
