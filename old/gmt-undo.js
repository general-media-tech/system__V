(function (g) {
'use strict';
if (g.GMTUndoCore)
return;
var MAX = 15, S = {}, EXT = {};
function st(sc) { sc = sc || 'default'; return S[sc] || (S[sc] = { undo: [], redo: [] }); }
function persist(sc) { try {
localStorage.setItem('gmt_undo_' + sc + '_v1', JSON.stringify(st(sc).undo.map(function (e) { return { label: e.label, at: e.at }; })));
}
catch (_) { } }
function say(m) { try {
if (g.GMTUI && g.GMTUI.toast)
g.GMTUI.toast(m);
else if (typeof g.showToast === 'function')
g.showToast(m, 'ok');
else if (g.GMTAsk && g.GMTAsk.alert)
g.GMTAsk.alert(m);
}
catch (_) { } }
function register(scope, e) {
var s = st(scope);
e = e || {};
s.undo.push({ label: e.label || 'عملية', undo: e.undo, redo: e.redo, risky: !!e.risky, summary: e.summary, at: Date.now() });
if (s.undo.length > MAX)
s.undo.shift();
s.redo.length = 0;
persist(scope);
return s.undo.length;
}
function confirmRisky(e) {
return __awaiter(this, void 0, void 0, function () { var _a, _1; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!e.risky)
return [2, true];
_b.label = 1;
case 1:
_b.trys.push([1, 4, , 5]);
_a = g.GMTAsk;
if (!_a) return [3, 3];
return [4, g.GMTAsk.confirm(typeof e.summary === 'function' ? e.summary() : (e.summary || e.label), { title: 'تراجع عن عملية حسّاسة', danger: true })];
case 2:
_a = (_b.sent());
_b.label = 3;
case 3: return [2, !!(_a)];
case 4:
_1 = _b.sent();
return [2, false];
case 5: return [2];
}
}); });
}
function run(scope, dir) {
return __awaiter(this, void 0, void 0, function () {
var rr, er_1, s, from, to, e, er_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!EXT[scope || 'default']) return [3, 4];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, EXT[scope || 'default'][dir]()];
case 2:
rr = _a.sent();
return [2, rr && rr.ok === false ? { ok: false, reason: 'cancel', msg: rr.msg } : { ok: true, label: rr && rr.msg, msg: rr && rr.msg }];
case 3:
er_1 = _a.sent();
say('ما قدرت أرجّع: ' + (er_1 && er_1.message || er_1));
return [2, { ok: false, reason: 'fail', error: String(er_1 && er_1.message || er_1) }];
case 4:
s = st(scope), from = dir === 'undo' ? s.undo : s.redo, to = dir === 'undo' ? s.redo : s.undo, e = from[from.length - 1];
if (!e)
return [2, { ok: false, reason: 'empty' }];
if (typeof e[dir] !== 'function')
return [2, { ok: false, reason: 'no_fn' }];
return [4, confirmRisky(e)];
case 5:
if (!(_a.sent()))
return [2, { ok: false, reason: 'cancel' }];
_a.label = 6;
case 6:
_a.trys.push([6, 8, , 9]);
return [4, e[dir]()];
case 7:
_a.sent();
return [3, 9];
case 8:
er_2 = _a.sent();
if (typeof e.onFail === 'function') {
try {
e.onFail(er_2);
}
catch (_) { }
}
else
say('ما قدرت أرجّع: ' + (er_2 && er_2.message || er_2));
return [2, { ok: false, reason: 'fail', error: String(er_2 && er_2.message || er_2) }];
case 9:
from.pop();
to.push(e);
persist(scope);
return [2, { ok: true, label: e.label }];
}
});
});
}
function attach(scope, adapter) { if (adapter && typeof adapter.undo === 'function' && typeof adapter.redo === 'function' && typeof adapter.list === 'function')
EXT[scope || 'default'] = adapter; return !!EXT[scope || 'default']; }
function list(scope) { if (EXT[scope || 'default']) {
try {
var x = EXT[scope || 'default'].list() || {};
return { undo: x.undo || [], redo: x.redo || [] };
}
catch (_) {
return { undo: [], redo: [] };
}
} var s = st(scope); return { undo: s.undo.map(function (e) { return { label: e.label, at: e.at, risky: e.risky }; }), redo: s.redo.map(function (e) { return { label: e.label, at: e.at }; }) }; }
function clear(scope) { if (EXT[scope || 'default'])
return; S[scope || 'default'] = { undo: [], redo: [] }; persist(scope || 'default'); }
function panel(scope) {
var _gmtM_SH_D04j_15 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-undo-panel' });
var L = list(scope), w = _gmtM_SH_D04j_15.el;
w.setAttribute('data-gmt-modal', '');
w.id = 'gmt-undo-panel';
_gmtM_SH_D04j_15.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:420px;width:100%;padding:14px"><div style="display:flex;align-items:center"><b style="flex:1">↶ آخر العمليات</b><button type="button" data-x style="border:0;background:#f1f5f9;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer">✕ إغلاق</button></div>' +
(L.undo.length ? L.undo.slice().reverse().map(function (e, i) { return '<div style="padding:8px 0;border-top:1px solid #eef0f3;display:flex;gap:8px;align-items:center"><span style="flex:1">' + String(e.label).replace(/</g, '&lt;') + (e.risky ? ' ⚠️' : '') + '</span>' + (i === 0 ? '<button type="button" data-undo style="border:0;background:#D5001C;color:#fff;border-radius:9px;padding:5px 10px;font:inherit;cursor:pointer">↶ تراجع</button>' : '') + '</div>'; }).join('') : '<div style="padding:14px;text-align:center;color:#64748b">ما في عمليات للتراجع</div>') + '</div>';
w._gmtClose = function () { _gmtM_SH_D04j_15.close(); };
w.addEventListener('click', function (ev) { if (ev.target === w || ev.target.closest('[data-x]')) {
_gmtM_SH_D04j_15.close();
return;
} if (ev.target.closest('[data-undo]')) {
run(scope, 'undo').then(function () { _gmtM_SH_D04j_15.close(); });
} });
return w;
}
var keysBound = false;
function bindKeys(scopeFn) {
if (keysBound)
return;
keysBound = true;
document.addEventListener('keydown', function (e) {
if (!(e.ctrlKey || e.metaKey))
return;
var k = (e.key || '').toLowerCase(), t = e.target || {};
if (/^(input|textarea|select)$/i.test(t.tagName || '') || t.isContentEditable)
return;
var sc = typeof scopeFn === 'function' ? scopeFn() : undefined;
if (k === 'z' && !e.shiftKey) {
e.preventDefault();
run(sc, 'undo');
}
else if ((k === 'z' && e.shiftKey) || k === 'y') {
e.preventDefault();
run(sc, 'redo');
}
});
}
var _bar = null, _barT = null;
function hideBar() { if (_barT) {
clearInterval(_barT);
_barT = null;
} if (_bar && _bar.parentNode)
_bar.parentNode.removeChild(_bar); _bar = null; }
function showBar(label, sec, onUndo) {
if (typeof document === 'undefined' || !document.body)
return;
hideBar();
var d = document.createElement('div');
d.setAttribute('role', 'status');
d.setAttribute('data-gmt-undo-bar', '1');
d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147483600;max-width:520px;margin:0 auto;display:flex;align-items:center;gap:10px;background:#111827;color:#fff;border-radius:14px;padding:11px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:700 13.5px/1.4 Tahoma,sans-serif;direction:rtl';
var t = document.createElement('span');
t.style.cssText = 'flex:1;min-width:0;overflow-wrap:anywhere';
t.textContent = '✅ ' + label;
var b = document.createElement('button');
b.type = 'button';
b.setAttribute('data-u', '1');
b.style.cssText = 'border:0;background:#fff;color:#111827;border-radius:10px;padding:7px 12px;font:800 13px Tahoma,sans-serif;cursor:pointer;white-space:nowrap';
var left = sec;
b.textContent = '↶ تراجع (' + left + ')';
b.onclick = function () { hideBar(); Promise.resolve(onUndo()).then(function (r) { if (r && r.ok)
say('↶ تراجعتَ عن: ' + label); }); };
d.appendChild(t);
d.appendChild(b);
document.body.appendChild(d);
_bar = d;
_barT = setInterval(function () { left--; if (left <= 0)
hideBar();
else
b.textContent = '↶ تراجع (' + left + ')'; }, 1000);
}
function undoEntry(scope, entry) {
return __awaiter(this, void 0, void 0, function () {
var s, i, er_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = st(scope), i = s.undo.indexOf(entry);
if (i < 0)
return [2, { ok: false, reason: 'gone' }];
if (i === s.undo.length - 1)
return [2, run(scope, 'undo')];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, entry.undo()];
case 2:
_a.sent();
return [3, 4];
case 3:
er_3 = _a.sent();
if (typeof entry.onFail === 'function') {
try {
entry.onFail(er_3);
}
catch (_) { }
}
else
say('ما قدرت أرجّع: ' + (er_3 && er_3.message || er_3));
return [2, { ok: false, reason: 'fail' }];
case 4:
s.undo.splice(i, 1);
persist(scope);
return [2, { ok: true, label: entry.label }];
}
});
});
}
function offer(scope, e, o) {
o = o || {};
var sec = o.seconds || 10;
var s = st(scope), entry = { label: e.label || 'عملية', undo: e.undo, redo: e.redo, onFail: e.onFail, risky: false, at: Date.now() };
s.undo.push(entry);
if (s.undo.length > MAX)
s.undo.shift();
s.redo.length = 0;
persist(scope);
if (o.bar !== false)
showBar(entry.label, sec, function () { return undoEntry(scope, entry); });
return entry;
}
function act(scope, e, o) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, e.run()];
case 1:
_a.sent();
return [2, offer(scope, e, o)];
}
});
});
}
g.GMTUndoCore = { register: register, attach: attach, act: act, offer: offer, undoEntry: undoEntry, hideBar: hideBar, undo: function (sc) { return run(sc, 'undo'); }, redo: function (sc) { return run(sc, 'redo'); }, list: list, clear: clear, panel: panel, bindKeys: bindKeys, MAX: MAX };
})(window);
