(function (g) {
'use strict';
if (g.GMTTalk)
return;
var doc = g.document, OUT = 'gmt_talk_out_v1', ov = null, cur = null, timer = 0, flushing = null, pics = {};
var KIND = { invoice: 'فاتورة', product: 'منتج', transfer: 'نقل', count: 'جرد', order: 'أوردر', serial: 'قطعة', general: 'سؤال عامّ' };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function say(t, k) { try {
g.GMTUI.toast(t, k || 'ok');
}
catch (_) { } }
function adm() { try {
return !!g.sessionStorage.getItem('gmt_adm_sess');
}
catch (_) {
return false;
} }
function sess() { try {
return JSON.parse(g.localStorage.getItem('gmt_session') || 'null') || {};
}
catch (_) {
return {};
} }
function me() { return adm() ? 'admin' : 'u:' + (sess().id || ''); }
function uid() { try {
return g.crypto.randomUUID();
}
catch (_) {
return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
} }
function ago(t) { var d = new Date(t), m = Math.round((Date.now() - d) / 60000); return m < 1 ? 'هلّق' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' س' : d.toLocaleDateString('en-GB', { timeZone: 'Asia/Damascus' }); }
function rpc(fn, body) {
return __awaiter(this, void 0, void 0, function () {
var D, r, x, ac, t, _a, _b, _1, e, e2;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
D = g.GMT_DB && g.GMT_DB.MAIN, x = null, ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 20000);
if (!D || !D.url)
throw new Error('ما في اتصال بالقاعدة');
_c.label = 1;
case 1:
_c.trys.push([1, 4, 5, 6]);
return [4, fetch(D.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, signal: ac.signal, body: JSON.stringify(body || {}) })];
case 2:
r = _c.sent();
_b = (_a = JSON).parse;
return [4, r.text()];
case 3:
x = _b.apply(_a, [(_c.sent()) || 'null']);
return [3, 6];
case 4:
_1 = _c.sent();
e = new Error('النت مقطوع أو بطيء');
e.net = 1;
throw e;
case 5:
clearTimeout(t);
return [7];
case 6:
if (!r.ok) {
e2 = new Error((x && x.message) || 'HTTP ' + r.status);
e2.login = /GMT_LOGIN/.test(e2.message);
e2.net = r.status >= 500;
throw e2;
}
return [2, x];
}
});
});
}
function login(then) {
if (adm() || !sess().id) {
say('ادخل من جديد لتشوف الرسائل', 'warn');
return false;
}
if (!g.GMTAccount || !GMTAccount.askSession())
return false;
var n = 0, t = setInterval(function () { if (doc.getElementById('gmt-sess-ask') && n++ < 600)
return; clearInterval(t); if (!GMTAccount.needsServerSession())
then(); }, 500);
return true;
}
function out() { try {
return JSON.parse(g.localStorage.getItem(OUT) || '[]') || [];
}
catch (_) {
return [];
} }
function setOut(L) { try {
if (L.length)
g.localStorage.setItem(OUT, JSON.stringify(L));
else
g.localStorage.removeItem(OUT);
return true;
}
catch (_) {
return false;
} }
function drop(op) { setOut(out().filter(function (x) { return x.p.op !== op; })); }
function flush() {
if (flushing)
return flushing;
return (flushing = (function () {
return __awaiter(this, void 0, void 0, function () {
var L, sent, i, r, e_1, A;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
L = out().filter(function (x) { return x.who === me() && !x.bad; }), sent = 0;
i = 0;
_a.label = 1;
case 1:
if (!(i < L.length)) return [3, 6];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, rpc('gmt_talk_send', { p: L[i].p })];
case 3:
r = _a.sent();
drop(L[i].p.op);
sent++;
if (cur && !cur.id && cur.key === L[i].key)
cur.id = r.talk;
return [3, 5];
case 4:
e_1 = _a.sent();
if (e_1.net || e_1.login) {
if (e_1.login)
throw e_1;
return [3, 6];
}
A = out();
A.forEach(function (x) { if (x.p.op === L[i].p.op)
x.bad = e_1.message; });
setOut(A);
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2, sent];
}
});
});
})().finally(function () { flushing = null; }));
}
function shell(title, back) {
if (!ov || !ov.isConnected) {
ov = doc.createElement('div');
ov.id = 'gmt-talk';
ov.dir = 'rtl';
g.GMTUI.cover(ov, 'z-index:10070;background:rgba(15,23,42,.55);display:flex;justify-content:center;align-items:stretch');
ov._gmtClose = close;
ov._gmtBack = function () { if (cur && cur.fromList) {
list();
return true;
} return false; };
doc.body.appendChild(ov);
}
ov.innerHTML = '<div role="dialog" aria-label="رسائل" style="background:#f4f5f7;width:100%;max-width:560px;display:flex;flex-direction:column;font-family:inherit;color:#0f172a;height:100%;box-sizing:border-box">' +
"<div style=\"background:#fff;border-bottom:1px solid #e2e5ea;display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:10px;padding-top:max(10px,env(safe-area-inset-top))\">" +
(back ? '<button type="button" class="u-btn" data-t-back style="min-height:44px">رجوع</button>' : '') + '<b style="flex:1;font-size:16px;overflow-wrap:anywhere;min-width:0">' + esc(title) + '</b>' +
'<button type="button" class="u-btn" data-gmt-close aria-label="إغلاق" style="min-width:44px;min-height:44px">✕</button></div><div data-t-body style="flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch"></div><div data-t-foot></div></div>';
ov.onclick = click;
return ov.querySelector('[data-t-body]');
}
function close() { clearInterval(timer); keep(); cur = null; if (ov) {
var o = ov;
ov = null;
o.remove();
} }
function keep() { if (!cur || !ov)
return; var t = ov.querySelector('textarea'); if (!t)
return; try {
if (t.value.trim())
g.sessionStorage.setItem('gmt_talk_d_' + cur.key, t.value);
else
g.sessionStorage.removeItem('gmt_talk_d_' + cur.key);
}
catch (_) { } }
function fail(b, e, again) {
if (e.login) {
b.innerHTML = '<div style="text-align:center;padding:30px 10px;font-weight:700">لازم تأكّد حسابك مرّة وحدة لتشوف الرسائل</div>';
login(again);
return;
}
b.innerHTML = '<div style="text-align:center;padding:30px 10px"><div style="font-weight:700;margin-bottom:10px">' + esc(e.message) + '</div><button type="button" class="u-btn" data-t-again style="min-height:44px">جرّب مرّة تانية</button></div>';
b.querySelector('[data-t-again]').onclick = again;
}
var NAMES = {};
function names() {
return __awaiter(this, void 0, void 0, function () { var _2; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, g.GMTAccount.branches()];
case 1:
(_a.sent()).forEach(function (b) { NAMES[b.key] = b.name; });
return [3, 3];
case 2:
_2 = _a.sent();
return [3, 3];
case 3: return [2, NAMES];
}
}); });
}
function list() {
return __awaiter(this, void 0, void 0, function () {
var b, L, e_2, G, pend;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
clearInterval(timer);
keep();
cur = null;
b = shell(adm() ? 'رسائل النقاط' : 'رسائلك مع الإدارة');
b.innerHTML = '<div style="text-align:center;padding:30px;color:#526077">لحظة…</div>';
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, flush()];
case 2:
_a.sent();
if (!adm()) return [3, 4];
return [4, names()];
case 3:
_a.sent();
_a.label = 4;
case 4: return [4, rpc('gmt_talk_list')];
case 5:
L = _a.sent();
return [3, 7];
case 6:
e_2 = _a.sent();
if (ov)
fail(b, e_2, list);
return [2];
case 7:
if (!b.isConnected || cur)
return [2];
G = [['ناطرة جوابك', []], [adm() ? 'ناطرة جواب النقطة' : 'ناطرة جواب الإدارة', []], ['خلصت', []]];
L.forEach(function (t) { G[t.k][1].push(t); });
pend = out().filter(function (x) { return x.who === me(); }).length;
b.innerHTML = '<button type="button" class="u-btn u-btn--primary" data-t-new style="width:100%;min-height:46px;margin-bottom:12px">' + (adm() ? 'رسالة جديدة لنقطة' : 'رسالة جديدة للإدارة') + '</button>' +
(pend ? '<div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:10px;font-size:13px;font-weight:700;margin-bottom:10px">في ' + pend + ' ناطرة النت، بتنبعت لحالها</div>' : '') +
(L.length ? G.map(function (x) { return x[1].length ? '<div style="font-size:13px;font-weight:800;color:#526077;margin:12px 2px 6px">' + x[0] + ' (' + x[1].length + ')</div>' + x[1].map(row).join('') : ''; }).join('') : '<div style="text-align:center;padding:26px 10px;color:#526077;font-size:14px">ما في رسائل بعد</div>');
return [2];
}
});
});
}
function row(t) {
return '<button type="button" data-t-open="' + t.id + '" style="display:block;width:100%;text-align:right;font:inherit;color:inherit;background:#fff;border:1px solid ' + (t.un ? '#1d4ed8' : '#e2e5ea') + ';border-radius:12px;padding:11px 12px;margin-bottom:7px;min-height:56px;cursor:pointer">' +
'<span style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:14px;overflow-wrap:anywhere;min-width:0">' + (adm() ? esc(NAMES[t.branch_key] || t.branch_key) + ' · ' : '') + esc(t.ref_label || KIND[t.ref_type] || 'رسالة') + '</b>' + (t.un ? '<i style="font-style:normal;background:#1d4ed8;color:#fff;border-radius:9px;min-width:18px;padding:0 5px;text-align:center;font-size:12px;font-weight:800">' + t.un + '</i>' : '') + '<small style="font-size:12px;color:#526077;flex-shrink:0">' + ago(t.last_at) + '</small></span>' +
'<span style="display:block;font-size:13px;color:#475569;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(t.last_body) + '</span></button>';
}
function refUrl(t) {
var i = encodeURIComponent(t.ref_id || '');
if (!t.ref_id || t.ref_type === 'general')
return '';
if (t.ref_type === 'invoice')
return adm() ? 'admin_pos.html?tab=invoices&invoice=' + i : 'pos.html?view=' + i;
if (t.ref_type === 'product' && adm())
return 'inventory.html?pid=' + i + '&view=mov';
if (t.ref_type === 'order')
return 'orders.html?order=' + i;
return '';
}
function open(o) {
return __awaiter(this, void 0, void 0, function () {
var ref, id, fresh, from, b, c, L, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
keep();
clearInterval(timer);
ref = Object.assign({}, o.ref || {}), id = o.talk || null, fresh = !id && !ref.id;
if (fresh)
ref.id = 'g-' + uid();
from = !!o.fromList, b = shell(ref.label || 'رسالة', from);
b.innerHTML = '<div style="text-align:center;padding:30px;color:#526077">لحظة…</div>';
c = cur = { id: id, ref: ref, fromList: from, key: id ? 't' + id : (ref.type || 'general') + ':' + (ref.id || '') + ':' + (ref.branch || '') };
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, flush()];
case 2:
_a.sent();
if (!(!id && !fresh)) return [3, 4];
return [4, rpc('gmt_talk_list', { p_ref_type: ref.type, p_ref_id: String(ref.id) })];
case 3:
L = (_a.sent()).filter(function (t) { return !adm() || !ref.branch || t.branch_key === ref.branch; });
if (L[0])
id = c.id = L[0].id;
_a.label = 4;
case 4:
if (!id && c.id)
id = c.id;
return [4, load(c, true)];
case 5:
_a.sent();
return [3, 7];
case 6:
e_3 = _a.sent();
if (cur === c)
fail(b, e_3, function () { open(o); });
return [2];
case 7:
if (cur === c)
timer = setInterval(function () { if (doc.visibilityState === 'visible' && cur === c && c.id)
load(c).catch(function () { }); }, 20000);
return [2];
}
});
});
}
function load(c, first) {
return __awaiter(this, void 0, void 0, function () {
var d, _a, t, b, mine, P, sig, u;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!c.id) return [3, 2];
return [4, rpc('gmt_talk_open', { p_id: c.id })];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = { msgs: [], talk: null };
_b.label = 3;
case 3:
d = _a;
if (cur !== c || !ov)
return [2];
if (!(d.talk && adm() && !NAMES[d.talk.branch_key])) return [3, 5];
return [4, names()];
case 4:
_b.sent();
_b.label = 5;
case 5:
if (cur !== c || !ov)
return [2];
t = d.talk, b = ov.querySelector('[data-t-body]'), mine = adm() ? 'admin' : 'branch', P = out().filter(function (x) { return x.who === me() && (x.key === c.key || (c.id && String(x.p.talk) === String(c.id))); });
sig = JSON.stringify([d.msgs.length, t && t.wait, P.length, P.map(function (x) { return x.bad; })]);
if (!first && sig === c.sig)
return [2];
c.sig = sig;
c.talk = t;
if (t)
ov.querySelector('b').textContent = (adm() ? (NAMES[t.branch_key] || t.branch_key) + ' · ' : '') + (t.ref_label || KIND[t.ref_type] || 'رسالة');
u = t ? refUrl(t) : '';
b.innerHTML = (t ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' + (u ? '<a class="u-btn" href="' + esc(u) + '" style="min-height:44px;display:inline-flex;align-items:center;text-decoration:none;color:#0f172a;background:#fff;border:1px solid #d7dce3">افتح ' + ({ invoice: 'الفاتورة', product: 'المنتج', order: 'الأوردر' })[t.ref_type] + '</a>' : '') + '<button type="button" class="u-btn" data-t-done="' + (t.wait === 'done' ? 0 : 1) + '" style="min-height:44px">' + (t.wait === 'done' ? 'خلصت — ارجع افتحها' : 'خلصت') + '</button></div>' : '') +
(d.msgs.length || P.length ? '' : '<div style="text-align:center;padding:26px 10px;color:#526077;font-size:14px">اكتب رسالتك تحت، وبتوصل ' + (adm() ? 'للنقطة' : 'للإدارة') + '</div>') +
d.msgs.map(function (m) { return bub(m.side === mine, m.who, m.body, m.img ? '<button type="button" data-t-img="' + m.id + '" class="u-btn" style="min-height:44px;margin-top:6px">' + (pics[m.id] ? '' : 'شوف الصورة') + '</button>' : '', ago(m.at)); }).join('') +
P.map(function (x) { return bub(true, 'إنت', x.p.body || 'صورة', x.bad ? '<div style="color:#b91c1c;font-size:13px;font-weight:800;margin-top:4px">ما انبعتت: ' + esc(x.bad) + ' <button type="button" class="u-btn" data-t-drop="' + esc(x.p.op) + '" style="min-height:44px">شيلها</button></div>' : '', x.bad ? '' : 'ناطرة النت'); }).join('');
d.msgs.forEach(function (m) { if (m.img && pics[m.id])
pic(b.querySelector('[data-t-img="' + m.id + '"]'), m.id); });
b.scrollTop = b.scrollHeight;
if (first)
foot(c);
return [2];
}
});
});
}
function bub(own, who, text, extra, at) {
return '<div style="display:flex;justify-content:' + (own ? 'flex-start' : 'flex-end') + ';margin-bottom:8px"><div style="max-width:84%;background:' + (own ? '#dbeafe' : '#fff') + ';border:1px solid ' + (own ? '#bfdbfe' : '#e2e5ea') + ';border-radius:12px;padding:8px 12px"><div style="font-size:14px;line-height:1.7;overflow-wrap:anywhere;white-space:pre-wrap">' + esc(text) + '</div>' + extra + '<div style="font-size:12px;color:#526077;margin-top:3px">' + esc(who) + (at ? ' · ' + esc(at) : '') + '</div></div></div>';
}
function pic(btn, id) {
return __awaiter(this, void 0, void 0, function () {
var _a, _b, i, e_4;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
if (!btn)
return [2];
_c.label = 1;
case 1:
_c.trys.push([1, 4, , 5]);
if (!!pics[id]) return [3, 3];
btn.disabled = true;
_a = pics;
_b = id;
return [4, rpc('gmt_talk_img', { p_msg: +id })];
case 2:
_a[_b] = _c.sent();
_c.label = 3;
case 3:
if (!/^data:image\//.test(pics[id] || ''))
throw new Error('الصورة مو موجودة');
i = new Image();
i.src = pics[id];
i.alt = 'صورة بالرسالة';
i.style.cssText = 'max-width:100%;border-radius:10px;display:block;margin-top:6px';
btn.replaceWith(i);
return [3, 5];
case 4:
e_4 = _c.sent();
btn.disabled = false;
say(e_4.message, 'warn');
return [3, 5];
case 5: return [2];
}
});
});
}
function foot(c) {
var f = ov.querySelector('[data-t-foot]'), dr = '';
try {
dr = g.sessionStorage.getItem('gmt_talk_d_' + c.key) || '';
}
catch (_) { }
var pick = !c.id && adm() && !c.ref.branch;
f.innerHTML = "<div style=\"background:#fff;border-top:1px solid #e2e5ea;padding:10px 12px;padding-bottom:10px;padding-bottom:max(10px,env(safe-area-inset-bottom))\">" +
(pick ? '<select data-t-br class="u-field" aria-label="لأيّ نقطة" style="width:100%;font-size:16px;min-height:44px;margin-bottom:8px"><option value="">لأيّ نقطة؟</option>' + Object.keys(NAMES).map(function (k) { return '<option value="' + esc(k) + '">' + esc(NAMES[k]) + '</option>'; }).join('') + '</select>' : '') +
'<div data-t-prev></div><textarea class="u-field" rows="2" maxlength="2000" placeholder="اكتب أو احكي…" aria-label="الرسالة" style="width:100%;box-sizing:border-box;font-size:16px;min-height:52px;resize:vertical"></textarea>' +
'<div style="display:flex;gap:8px;margin-top:8px"><label class="u-btn" style="border:1px solid #d7dce3;min-height:46px;display:inline-flex;align-items:center;cursor:pointer">صورة<input type="file" accept="image/*" data-t-file hidden></label><button type="button" class="u-btn u-btn--primary" data-t-send style="flex:1;min-height:46px">ابعت</button></div></div>';
f.querySelector('textarea').value = dr;
f.querySelector('[data-t-file]').onchange = function () {
return __awaiter(this, void 0, void 0, function () { var x, _a, e_5; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
x = this.files && this.files[0];
this.value = '';
if (!x)
return [2];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
_a = c;
return [4, shrink(x)];
case 2:
_a.img = _b.sent();
prev(c);
return [3, 4];
case 3:
e_5 = _b.sent();
say(e_5.message, 'warn');
return [3, 4];
case 4: return [2];
}
}); });
};
if (pick && !Object.keys(NAMES).length)
names().then(function () { if (cur === c && Object.keys(NAMES).length) {
keep();
foot(c);
} });
}
function prev(c) { var p = ov && ov.querySelector('[data-t-prev]'); if (!p)
return; p.innerHTML = c.img ? '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><img alt="الصورة المختارة" style="height:64px;border-radius:8px"><button type="button" class="u-btn" data-t-noimg style="min-height:44px">شيلها</button></div>' : ''; if (c.img)
p.querySelector('img').src = c.img; }
function shrink(file) {
return new Promise(function (ok, no) {
var u = URL.createObjectURL(file), im = new Image();
im.onerror = function () { URL.revokeObjectURL(u); no(new Error('ما قدرنا نفتح الصورة')); };
im.onload = function () {
var side = 1280, q = 0.72, s = '';
for (var k = 0; k < 5; k++) {
var r = Math.min(1, side / Math.max(im.width, im.height)), c = doc.createElement('canvas');
c.width = Math.max(1, Math.round(im.width * r));
c.height = Math.max(1, Math.round(im.height * r));
var x = c.getContext('2d');
x.fillStyle = '#fff';
x.fillRect(0, 0, c.width, c.height);
x.drawImage(im, 0, 0, c.width, c.height);
s = c.toDataURL('image/jpeg', q);
if (s.length < 600000)
break;
side *= 0.75;
q -= 0.06;
}
URL.revokeObjectURL(u);
if (s.length > 900000 || s.indexOf('data:image/jpeg') !== 0)
no(new Error('الصورة كبيرة كتير'));
else
ok(s);
};
im.src = u;
});
}
function send(c) {
return __awaiter(this, void 0, void 0, function () {
var ta, t, br, p, L, b, e_6, _3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
ta = ov.querySelector('textarea'), t = ta.value.trim(), br = ov.querySelector('[data-t-br]');
if (!t && !c.img) {
ta.focus();
return [2];
}
if (br && !br.value) {
say('اختار النقطة', 'warn');
return [2];
}
p = { op: uid(), body: t };
if (c.img)
p.img = c.img;
if (c.id)
p.talk = c.id;
else {
p.ref_type = c.ref.type || 'general';
p.ref_id = c.ref.id == null ? '' : String(c.ref.id);
p.ref_label = c.ref.label || '';
if (adm())
p.branch = c.ref.branch || br.value;
}
L = out();
L.push({ who: me(), key: c.key, p: p });
if (!setOut(L)) {
say('الذاكرة مليانة — ابعت بلا صورة', 'err');
return [2];
}
ta.value = '';
c.img = null;
prev(c);
keep();
b = ov.querySelector('[data-t-send]');
b.disabled = true;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, flush()];
case 2:
_a.sent();
return [3, 4];
case 3:
e_6 = _a.sent();
if (e_6.login)
login(function () { if (cur === c)
flush().then(function () { return load(c, true); }).catch(function () { }); });
return [3, 4];
case 4:
if (cur !== c || !ov)
return [2];
b.disabled = false;
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
c.sig = '';
return [4, load(c, !!br && !!c.id)];
case 6:
_a.sent();
return [3, 8];
case 7:
_3 = _a.sent();
offline(c);
return [3, 8];
case 8: return [2];
}
});
});
}
function offline(c) { var b = ov && ov.querySelector('[data-t-body]'); if (!b)
return; [].forEach.call(b.querySelectorAll('[data-t-wait]'), function (x) { x.remove(); }); out().filter(function (x) { return x.who === me() && (x.key === c.key || (c.id && x.p.talk === c.id)); }).forEach(function (x) { var d = doc.createElement('div'); d.setAttribute('data-t-wait', ''); d.innerHTML = bub(true, 'إنت', x.p.body || 'صورة', '', 'ناطرة النت'); b.appendChild(d); }); b.scrollTop = b.scrollHeight; }
function click(e) {
return __awaiter(this, void 0, void 0, function () {
var t, c, A, x_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = e.target.closest('button'), c = cur;
if (!t)
return [2];
A = function (k) { return t.getAttribute(k); };
if (A('data-gmt-close') != null)
return [2, close()];
if (A('data-t-back') != null)
return [2, list()];
if (A('data-t-new') != null)
return [2, open({ fromList: true, ref: { type: 'general', label: 'سؤال عامّ' } })];
if (A('data-t-open'))
return [2, open({ talk: +A('data-t-open'), fromList: true })];
if (A('data-t-img'))
return [2, pic(t, A('data-t-img'))];
if (A('data-t-noimg') != null) {
c.img = null;
return [2, prev(c)];
}
if (A('data-t-drop')) {
drop(A('data-t-drop'));
c.sig = '';
return [2, load(c).catch(function () { })];
}
if (A('data-t-send') != null)
return [2, send(c)];
if (!(A('data-t-done') != null)) return [3, 5];
t.disabled = true;
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, rpc('gmt_talk_done', { p_id: c.id, p_done: A('data-t-done') === '1' })];
case 2:
_a.sent();
if (c.fromList)
return [2, list()];
c.sig = '';
return [4, load(c)];
case 3:
_a.sent();
return [3, 5];
case 4:
x_1 = _a.sent();
t.disabled = false;
say(x_1.message, 'warn');
return [3, 5];
case 5: return [2];
}
});
});
}
g.addEventListener('online', function () { flush().then(function (n) { if (n && cur) {
cur.sig = '';
load(cur).catch(function () { });
} }).catch(function () { }); });
g.GMTTalk = { open: open, list: list, flush: flush, close: close };
})(window);
