(function (g) {
'use strict';
if (g.GMTBasketBar)
return;
var doc = g.document, ready = false, prodsP = null, camOn = null;
var PURPOSES = { count: 'جرد', transfer: 'نقل', sale: 'بيع', maintenance: 'صيانة', deposit: 'وديعة عند حدا', 'return': 'مرتجعات', shortage: 'نواقص' };
var LIBS = { GMTUndoCore: ["old/gmt-undo.js", '20261220a2'], GMTBlind: ["old/gmt-blind.js", '20261215b1262'], GMTBasketStore: ["old/gmt-basketstore.js", '20261219a1'], GMTBasketFile: ["old/gmt-basketfile.js", '20261219a1'], GMTLazyLib: ["old/gmt-lazylib.js", '20261212a97b'], GMTScan: ["old/gmt-scan.js", '20261212a91'], GMTProdMoves: ["old/gmt-prodmoves.js", '20261212a99'], GMTCustody: ["old/gmt-custody.js", '20261215b369'] };
function isAdmin() { try {
return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin());
}
catch (_) {
return false;
} }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function sound(k) { try {
if (g.GMTSound)
g.GMTSound.play(k);
}
catch (_) { } try {
if (k === 'scan' && navigator.vibrate)
navigator.vibrate(40);
}
catch (_) { } }
function toast(m, k) { try {
if (typeof g.showToast === 'function')
g.showToast(m, k || 'ok');
}
catch (_) { } }
function db() { var D = g.GMT_DB && g.GMT_DB.MAIN; return (D && D.url) ? D : null; }
function get(path) {
return __awaiter(this, void 0, void 0, function () { var D, r; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = db();
if (!D)
throw new Error('لا اتصال');
return [4, fetch(D.url + '/rest/v1/' + path, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [2, r.json()];
}
}); });
}
var loading = {};
function need(name) {
if (g[name])
return Promise.resolve(true);
if (loading[name])
return loading[name];
var L = LIBS[name], tag = doc.querySelector('script[src^="' + L[0] + '?v="]');
loading[name] = new Promise(function (res, rej) {
var sc = doc.createElement('script');
sc.src = tag ? tag.getAttribute('src') : (L[0] + '?v=' + L[1]);
sc.onload = function () { res(true); };
sc.onerror = function () { loading[name] = null; rej(new Error('تعذّر تحميل ' + L[0])); };
doc.head.appendChild(sc);
});
return loading[name];
}
function loadProducts() {
if (prodsP)
return prodsP;
prodsP = (function () {
return __awaiter(this, void 0, void 0, function () {
var out, off, n, rows;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!db())
return [2, []];
out = [], off = 0;
n = 0;
_a.label = 1;
case 1:
if (!(n < 8)) return [3, 4];
return [4, get('products?select=id,name,barcode,image_url&order=id&limit=1000&offset=' + off)];
case 2:
rows = _a.sent();
if (!Array.isArray(rows))
throw new Error('ردّ غير مفهوم');
out = out.concat(rows);
if (rows.length < 1000)
return [3, 4];
off += 1000;
_a.label = 3;
case 3:
n++;
return [3, 1];
case 4: return [2, out];
}
});
});
})().catch(function () { prodsP = null; return []; });
return prodsP;
}
var known = false;
function catalog() { return known ? loadProducts() : loadProducts().then(function (L) { if (L.length && !known) {
g.GMTBasket.setProducts(L);
known = true;
} return L; }); }
function later(fn) { say('⏳ أسماء المنتجات عم توصل — كمّل مسح، ما بيضيع شي', 'warn'); catalog().then(function () { say(''); fn(); }); return null; }
var btn = null, ov = null, view = 'list';
var CB = 'border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;min-width:30px;height:30px;font-weight:900;cursor:pointer;font-family:inherit';
var WB = CB + ';padding:0 10px';
function paintBtn() {
if (!btn || g.GMT_BASKETBAR_QUIET)
return;
var n = g.GMTBasket ? g.GMTBasket.count() : 0;
btn.textContent = '🧺' + (n ? ' ' + n : '');
btn.setAttribute('data-count', String(n));
btn.style.display = (n || ready) ? 'inline-flex' : 'none';
}
function listText() {
var m = g.GMTBasket.meta();
return (m.name ? '«' + m.name + '»' + (m.purpose ? ' · ' + PURPOSES[m.purpose] : '') + '\n' : '') +
g.GMTBasket.items().map(function (i) { return '• ' + (i.name || i.barcode || i.pid) + ' × ' + i.qty + (i.note ? ' — ' + i.note : ''); }).join('\n');
}
function say(msg, kind) { if (!ov)
return; var s = ov.querySelector('[data-bb-msg]'); s.textContent = msg || ''; s.style.color = kind === 'bad' ? '#b91c1c' : kind === 'warn' ? '#b45309' : '#166534'; }
function paintList() {
if (!ov || view !== 'list')
return;
var B = g.GMTBasket, its = B.items(), box = ov.querySelector('[data-bb-list]');
box.innerHTML = its.length ? its.map(function (i) {
var nm = i.unknown ? '❓ باركود غير معروف' : (i.name || i.barcode || i.pid);
return '<div data-bb-row="' + esc(i.pid) + '" style="border-top:1px solid #f1f5f9;padding:7px 0">' +
'<div style="display:flex;align-items:center;gap:6px">' +
'<button type="button" data-bb-card="' + esc(i.pid) + '" title="بطاقة المنتج" style="flex:1;min-width:0;text-align:right;border:0;background:transparent;padding:0;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;color:' + (i.unknown ? '#b45309' : '#0f1219') + '">' + esc(nm) + '<br><span dir="ltr" style="font-size:11px;color:#64748b;font-weight:600">' + esc(i.barcode || '') + '</span></button>' +
'<button type="button" data-bb-dec="' + esc(i.pid) + '" aria-label="أنقص" style="' + CB + '">−</button>' +
'<b data-bb-qty style="min-width:26px;text-align:center">' + esc(i.qty) + '</b>' +
'<button type="button" data-bb-inc="' + esc(i.pid) + '" aria-label="زِد" style="' + CB + '">+</button>' +
'<button type="button" data-bb-del="' + esc(i.pid) + '" aria-label="احذف" style="' + CB + ';color:#b91c1c">✕</button></div>' +
'<input data-bb-note="' + esc(i.pid) + '" value="' + esc(i.note || '') + '" placeholder="ملاحظة (اختياري)" style="margin-top:5px;width:100%;box-sizing:border-box;border:1px solid #e2e8f0;border-radius:8px;padding:5px 8px;font:inherit;font-size:12px"></div>';
}).join('') : '<div style="padding:14px 4px;color:#64748b;font-size:13px;font-weight:700">السلّة فاضية — امسح باركود بالسكانر، أو اكبس 📷 كاميرا، أو اكتب الباركود فوق.</div>';
ov.querySelector('[data-bb-total]').textContent = its.length + ' صنف · ' + B.count() + ' قطعة';
}
function syncMeta() { if (!ov)
return; var m = g.GMTBasket.meta(); ov.querySelector('[data-bb-name]').value = m.name || ''; ov.querySelector('[data-bb-purpose]').value = m.purpose || ''; if (typeof paintPick === 'function')
paintPick(); }
function askQty() { try {
return localStorage.getItem('gmt_bb_askqty') === '1';
}
catch (_) {
return false;
} }
function custodyCode(code) { if (!/^CUS-\d{1,8}$/i.test(String(code || '').trim()))
return false; need('GMTCustody').then(function () { return g.GMTCustody.openDoc(String(code)); }).catch(function (e) { toast('تعذّر: ' + e.message, 'warn'); }); return true; }
function addCode(code, src, late) {
code = String(code || '').trim();
if (!code)
return null;
if (custodyCode(code))
return null;
var B = g.GMTBasket, r = B.add(code, 1, src);
if (!(r && r.ok) && !known && !late)
return later(function () { addCode(code, src, true); });
if (r && r.ok) {
sound('scan');
toast('🧺 ' + (r.name || code) + ' × ' + r.qty);
}
else {
r = B.addUnknown(code, 1);
sound('warn');
toast('🧺 باركود غير معروف — انحفظ للمراجعة: ' + code, 'warn');
}
paintBtn();
paintLast(r);
paintList();
if (r && r.pid && askQty())
showQty(r.pid, src);
return r;
}
function paintLast(r) {
var el = ov && ov.querySelector('[data-bb-last]');
if (!el || !r || !r.pid)
return;
var it = g.GMTBasket.items().filter(function (i) { return String(i.pid) === String(r.pid); })[0];
if (!it)
return;
loadProducts().then(function (L) {
var p = L.filter(function (x) { return String(x.id) === String(it.pid); })[0];
if (!ov)
return;
el.style.display = 'flex';
el.innerHTML = (p && p.image_url ? '<img src="' + esc(p.image_url) + '" alt="" style="width:84px;height:84px;object-fit:contain;flex:none;border-radius:10px" onerror="this.remove()">' : '') + '<div style="min-width:0"><div style="font-weight:900;font-size:15px;overflow-wrap:anywhere">' + esc(it.unknown ? 'باركود مو معروف ' + it.barcode : it.name || it.barcode) + '</div><div style="font-weight:900;color:' + (it.unknown ? '#92400e' : '#166534') + '">✓ العدد ' + it.qty + '</div></div>';
});
}
var qtyFor = null, qtySrc = '';
function showQty(pid, src) {
if (!ov)
open();
var it = g.GMTBasket.items().filter(function (i) { return String(i.pid) === String(pid); })[0];
if (!it)
return;
qtyFor = String(pid);
qtySrc = src || '';
var box = ov.querySelector('[data-bb-qtybox]');
box.style.display = 'block';
box.querySelector('[data-bb-qty-name]').textContent = it.unknown ? '❓ ' + it.barcode : (it.name || it.barcode);
var inp = box.querySelector('[data-bb-qty-in]');
inp.value = it.qty;
setTimeout(function () { try {
inp.focus();
inp.select();
}
catch (_) { } }, 60);
}
function hideQty() { qtyFor = null; if (ov)
ov.querySelector('[data-bb-qtybox]').style.display = 'none'; }
function confirmQty() {
if (!ov || !qtyFor)
return;
var inp = ov.querySelector('[data-bb-qty-in]'), v = String(inp.value || '').trim(), src = qtySrc;
if (v.length > 5 || (g.GMTBasket.items().length && !/^\d+$/.test(v) && v)) {
hideQty();
addCode(v, 'scanner');
return;
}
var n = Math.floor(Number(v));
if (n > 0)
g.GMTBasket.set(qtyFor, n);
else if (v === '0')
g.GMTBasket.remove(qtyFor);
hideQty();
paintList();
paintBtn();
if (src === 'camera')
setTimeout(camera, 150);
}
function camera() {
return __awaiter(this, void 0, void 0, function () {
var e_1, list, one;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, need('GMTScan')];
case 1:
_a.sent();
return [3, 3];
case 2:
e_1 = _a.sent();
toast(e_1.message, 'error');
return [2];
case 3: return [4, catalog()];
case 4:
list = _a.sent();
one = askQty();
camOn = g.GMTScan.camera(function (code) { addCode(code, 'camera'); }, { continuous: !one, multi: true, title: one ? '📷 امسح القطعة — بعدها اكتب العدد' : '📷 سلّة المسح — امسح قطعة قطعة', known: list });
return [2];
}
});
});
}
function openMoves(pid, bc, nm) {
return __awaiter(this, void 0, void 0, function () {
var e_2, st;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, need('GMTProdMoves')];
case 1:
_a.sent();
return [3, 3];
case 2:
e_2 = _a.sent();
say(e_2.message, 'bad');
return [2];
case 3:
g.GMTProdMoves.open(String(pid), { barcode: bc || '', name: nm || '' });
if (!doc.getElementById('gmt-mm-z')) {
st = doc.createElement('style');
st.id = 'gmt-mm-z';
st.textContent = '#movement-modal{z-index:100000 !important}';
doc.head.appendChild(st);
}
return [2];
}
});
});
}
function card(pid) {
return __awaiter(this, void 0, void 0, function () {
var it, box, back, cols, sel, p, tr, tot, totT, rows, extra, base, L, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!isAdmin())
return [2];
it = g.GMTBasket.items().filter(function (i) { return String(i.pid) === String(pid); })[0];
if (!it)
return [2];
view = 'card';
box = ov.querySelector('[data-bb-list]');
back = '<button type="button" data-bb-back style="' + WB + '">→ رجوع للسلّة</button>';
if (it.unknown) {
box.innerHTML = back + '<div style="padding:12px 2px;font-size:13px;font-weight:700">باركود <b dir="ltr">' + esc(it.barcode) + '</b> مو مربوط بأيّ منتج. انحفظ بالسلّة × ' + it.qty + ' ليتراجع بالإدارة (ربط بمنتج أو منتج جديد بسعر 0).</div>';
return [2];
}
box.innerHTML = back + '<div style="padding:12px 2px;color:#64748b;font-weight:700">جارٍ تحميل البطاقة…</div>';
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, get('inv_columns?select=key_name,display_name,is_branch&order=sort_order.asc')];
case 2:
cols = (_a.sent()).filter(function (c) { return c.is_branch; });
sel = ['id', 'name', 'barcode', 'in_transit'].concat(cols.map(function (c) { return c.key_name; })).map(encodeURIComponent).join(',');
return [4, get('products?id=eq.' + encodeURIComponent(pid) + '&select=' + sel)];
case 3:
p = (_a.sent())[0];
if (view !== 'card' || !ov)
return [2];
if (!p)
throw new Error('المنتج مو موجود');
tr = (p.in_transit && typeof p.in_transit === 'object') ? p.in_transit : {}, tot = 0, totT = 0;
rows = cols.map(function (c) {
var q = Number(p[c.key_name]) || 0, t = Number(tr[c.key_name]) || 0;
tot += q;
totT += t;
return '<tr><td style="padding:5px 8px">' + esc(c.display_name || c.key_name) + '</td><td style="padding:5px 8px;text-align:center;font-weight:900">' + q + '</td><td style="padding:5px 8px;text-align:center;color:' + (t ? '#b45309' : '#9aa1ad') + '">' + (t || '—') + '</td></tr>';
}).join('');
extra = Object.keys(tr).filter(function (k) { return !cols.some(function (c) { return c.key_name === k; }) && Number(tr[k]); });
extra.forEach(function (k) { totT += Number(tr[k]) || 0; });
base = 'inventory.html?pid=' + encodeURIComponent(p.id) + '&view=';
L = function (v, t) { return '<a href="' + base + v + '" target="_blank" rel="noopener" data-bb-link="' + v + '" style="' + WB + ';display:inline-flex;align-items:center;text-decoration:none;color:#0f1219;font-size:12px">' + t + '</a>'; };
box.innerHTML = back + '<div style="padding:8px 2px"><div style="font-weight:900;font-size:15px">' + esc(p.name) + '</div><div dir="ltr" style="text-align:right;color:#64748b;font-size:12px">' + esc(p.barcode || '') + '</div>' +
'<div style="margin:8px 0;padding:7px 9px;background:#f6f7f9;border-radius:9px;font-size:13px">بالسلّة: <b>' + it.qty + '</b>' + (it.note ? ' — ' + esc(it.note) : '') + '</div>' +
'<table data-bb-stock style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:#f0f1f4"><th style="padding:5px 8px;text-align:right">المكان</th><th>المخزون</th><th>في الطريق</th></tr></thead><tbody>' + rows +
'<tr style="border-top:2px solid #e2e8f0;font-weight:900"><td style="padding:5px 8px">المجموع</td><td style="text-align:center">' + tot + '</td><td style="text-align:center;color:#b45309">' + (totT || '—') + '</td></tr></tbody></table>' +
(extra.length ? '<div style="margin-top:6px;font-size:12px;color:#b45309">في الطريق (شحن/مستودعات خارجية): ' + extra.map(function (k) { return esc(k) + ' ' + Number(tr[k]); }).join(' · ') + '</div>' : '') +
'<div data-bb-cust></div>' +
'<button type="button" data-bb-moves="' + esc(p.id) + '" data-bc="' + esc(p.barcode || '') + '" data-nm="' + esc(p.name || '') + '" style="' + WB + ';width:100%;margin-top:10px;background:#0f1219;color:#fff;font-size:13px">📜 شو انباع منه · شو انشرى وكيف · النقل والمرتجع (هون بلا ما تطلع)</button>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' + L('det', '📄 التفاصيل') + L('mov', '🧾 الحركة والفواتير (مبيع/شراء)') + L('edit', '⚙️ الإعدادات والتعديل') + '</div>' +
'<div style="margin-top:6px;font-size:11px;color:#64748b">بتنفتح بتبويب جديد — السلّة محفوظة وما بتضيع.</div></div>';
need('GMTCustody').then(function () { return g.GMTCustody.summary(p.id); }).then(function (cs) { var el = ov && ov.querySelector('[data-bb-cust]'); if (el)
el.innerHTML = g.GMTCustody.summaryHTML(cs); }).catch(function () { });
return [3, 5];
case 4:
e_3 = _a.sent();
if (view === 'card' && ov)
box.innerHTML = back + '<div style="padding:12px 2px;color:#b91c1c;font-weight:700">تعذّر تحميل البطاقة: ' + esc(e_3.message) + '</div>';
return [3, 5];
case 5: return [2];
}
});
});
}
function save() {
return __awaiter(this, void 0, void 0, function () {
var B, e_4, nm, _a, r;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
B = g.GMTBasket;
if (!B.count()) {
say('السلّة فاضية', 'warn');
return [2];
}
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, need('GMTBasketStore')];
case 2:
_b.sent();
return [3, 4];
case 3:
e_4 = _b.sent();
say(e_4.message, 'bad');
return [2];
case 4:
nm = ov.querySelector('[data-bb-name]').value.trim();
if (!(!nm && g.GMTAsk && g.GMTAsk.prompt)) return [3, 6];
_a = String;
return [4, g.GMTAsk.prompt('اسم السلّة (مثلاً: جرد رفّ الكاميرات):', { title: '💾 حفظ السلّة' })];
case 5:
nm = _a.apply(void 0, [(_b.sent()) || '']).trim();
_b.label = 6;
case 6:
if (!nm) {
say('اكتب اسم للسلّة أوّلاً', 'warn');
ov && ov.querySelector('[data-bb-name]').focus();
return [2];
}
r = g.GMTBasketStore.save(nm);
syncMeta();
say(r.ok ? '💾 انحفظت «' + nm + '» — بتلاقيها بـ📂 سلالي وبتكمّل عليها بعدين' + (r.dropped ? ' (انحذفت أقدم ' + r.dropped + ')' : '') : 'تعذّر الحفظ (' + r.why + ')', r.ok ? '' : 'bad');
return [2];
}
});
});
}
function savedView() {
return __awaiter(this, void 0, void 0, function () {
var e_5, S, ls, box;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, need('GMTBasketStore')];
case 1:
_a.sent();
return [3, 3];
case 2:
e_5 = _a.sent();
say(e_5.message, 'bad');
return [2];
case 3:
view = 'saved';
S = g.GMTBasketStore, ls = S.list(), box = ov.querySelector('[data-bb-list]');
box.innerHTML = '<button type="button" data-bb-back style="' + WB + '">→ رجوع للسلّة</button>' + (ls.length ? ls.map(function (x) {
var n = (x.basket && x.basket.items) ? x.basket.items.length : 0;
return '<div data-bb-srow="' + esc(x.id) + '" style="display:flex;align-items:center;gap:6px;border-top:1px solid #f1f5f9;padding:7px 0"><span style="flex:1;min-width:0;font-size:13px;font-weight:700">' + esc(x.name) +
'<br><span style="font-size:11px;color:#64748b">' + (PURPOSES[x.purpose] || 'عامّة') + ' · ' + n + ' صنف · ' + new Date(x.saved_at || 0).toLocaleString('ar') + '</span></span>' +
'<button type="button" data-bb-sopen="' + esc(x.id) + '" style="' + WB + '">📂 كمّل</button><button type="button" data-bb-sdel="' + esc(x.id) + '" aria-label="احذف المحفوظة" style="' + CB + ';color:#b91c1c">✕</button></div>';
}).join('') : '<div style="padding:12px 2px;color:#64748b;font-weight:700">ما في سلال محفوظة بعد.</div>');
return [2];
}
});
});
}
function redraw() { if (ov) {
view = 'list';
syncMeta();
paintList();
} paintBtn(); }
function openSaved(id) {
return __awaiter(this, void 0, void 0, function () {
var S, r, ok, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
S = g.GMTBasketStore, r = S.open(id);
return [4, need('GMTUndoCore').catch(function () { })];
case 1:
_b.sent();
if (!(!r.ok && r.why === 'dirty')) return [3, 5];
if (g.GMTBasket.withUndo(function () { return 'انفتحت «' + (g.GMTBasket.meta().name || 'المحفوظة') + '» بدل اللي كانت بالسلّة'; }, function () { r = S.open(id, { force: true }); }, redraw)) {
if (r.ok) {
redraw();
return [2];
}
}
if (!(g.GMTAsk && g.GMTAsk.confirm)) return [3, 3];
return [4, g.GMTAsk.confirm('السلّة الحاليّة فيها بنود مو محفوظة. بدّك تستبدلها بالمحفوظة؟ (احفظ الحاليّة أوّلاً إذا بدّك ياها)', { title: '📂 سلالي' })];
case 2:
_a = _b.sent();
return [3, 4];
case 3:
_a = true;
_b.label = 4;
case 4:
ok = _a;
if (!ok)
return [2];
r = S.open(id, { force: true });
_b.label = 5;
case 5:
if (!r.ok) {
say('تعذّر الفتح (' + r.why + ')', 'bad');
return [2];
}
view = 'list';
syncMeta();
paintList();
paintBtn();
say('📂 انفتحت — كمّل المسح');
return [2];
}
});
});
}
function doExport() {
return __awaiter(this, void 0, void 0, function () {
var B, e_6, m, nm, e_7;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
B = g.GMTBasket;
if (!B.count()) {
say('السلّة فاضية', 'warn');
return [2];
}
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, need('GMTLazyLib')];
case 2:
_a.sent();
return [4, need('GMTBasketFile')];
case 3:
_a.sent();
return [3, 5];
case 4:
e_6 = _a.sent();
say(e_6.message, 'bad');
return [2];
case 5:
m = B.meta();
_a.label = 6;
case 6:
_a.trys.push([6, 8, , 9]);
return [4, g.GMTBasketFile.download(B.snapshot(), { id: m.id, name: m.name, purpose: m.purpose, branch: m.branch, by: m.by || (g.GMTRole && g.GMTRole.name ? g.GMTRole.name() : ''), created_at: m.at || Date.now() })];
case 7:
nm = _a.sent();
say('⬇️ نزل الملف: ' + nm);
return [3, 9];
case 8:
e_7 = _a.sent();
say('تعذّر التصدير: ' + e_7.message, 'bad');
return [3, 9];
case 9: return [2];
}
});
});
}
function doImport(file) {
return __awaiter(this, void 0, void 0, function () {
var e_8, B, P, _a, _b, had, U, _c, unk, fill;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
_d.trys.push([0, 5, , 6]);
return [4, need('GMTLazyLib')];
case 1:
_d.sent();
return [4, need('GMTBasketFile')];
case 2:
_d.sent();
if (!g.GMTLazyLib.need) return [3, 4];
return [4, g.GMTLazyLib.need('xlsx')];
case 3:
_d.sent();
_d.label = 4;
case 4: return [3, 6];
case 5:
e_8 = _d.sent();
say(e_8.message, 'bad');
return [2];
case 6: return [4, catalog()];
case 7:
_d.sent();
B = g.GMTBasket;
_b = (_a = g.GMTBasketFile).parse;
return [4, file.arrayBuffer()];
case 8:
P = _b.apply(_a, [_d.sent()]);
if (!P.ok) {
say('الملف مرفوض: ' + ((P.errors[0] || {}).why || ''), 'bad');
return [2];
}
return [4, need('GMTUndoCore').catch(function () { })];
case 9:
_d.sent();
had = B.count(), U = had && B.canUndo();
_c = had && !U && g.GMTAsk && g.GMTAsk.confirm;
if (!_c) return [3, 11];
return [4, g.GMTAsk.confirm('الاستيراد بيضيف بنود الملف فوق السلّة الحاليّة. متابعة؟', { title: '⬆️ استيراد' })];
case 10:
_c = !(_d.sent());
_d.label = 11;
case 11:
if (_c)
return [2];
unk = 0, fill = function () {
P.items.forEach(function (i) {
var r = B.add(i.barcode, i.qty, 'file');
if (!(r && r.ok)) {
r = B.addUnknown(i.barcode, i.qty);
unk++;
}
if (i.note && r && r.pid) {
var cur = (B.items().filter(function (x) { return x.pid === r.pid; })[0] || {}).note || '';
if (cur.split(' · ').indexOf(i.note) < 0)
B.setNote(r.pid, cur ? cur + ' · ' + i.note : i.note);
}
});
if (P.meta.name && !B.meta().name)
B.setMeta({ name: P.meta.name });
if (P.meta.purpose && PURPOSES[P.meta.purpose] && !B.meta().purpose)
B.setMeta({ purpose: P.meta.purpose });
};
if (!U || !B.withUndo('انضاف الملف فوق السلّة: ' + P.items.length + ' صنف', fill, redraw))
fill();
syncMeta();
paintList();
paintBtn();
say('⬆️ انستورد ' + P.items.length + ' صنف' + (unk ? ' (' + unk + ' غير معروف)' : '') + (P.errors.length ? ' · ' + P.errors.length + ' سطر مرفوض' : ''), unk || P.errors.length ? 'warn' : '');
return [2];
}
});
});
}
function labels() {
var its = g.GMTBasket.items().filter(function (i) { return i.barcode && !i.unknown; });
if (!its.length) {
toast('ما في باركودات بالسلّة للطباعة');
return;
}
var rows = its.map(function (i) { return { name: i.name || i.barcode, barcode: i.barcode, qty: Number(i.qty) || 1 }; });
function go() { try {
(g.GMTLabels.print || g.GMTLabels.openSheet)(rows, { title: 'سلّة المسح' });
}
catch (e) {
toast('تعذّر فتح ورقة الملصقات');
} }
if (g.GMTLabels && g.GMTLabels.openSheet)
return go();
var sc = doc.createElement('script');
sc.src = "old/gmt-labels.js?v=" + (g.GMT_VER || '20261215b206');
sc.onload = go;
sc.onerror = function () { toast('تعذّر تحميل أداة الملصقات'); };
doc.head.appendChild(sc);
}
var DEST = { count: ['inventory.html?basket=1', '📊 جرد/مقارنة مع المخزون'], transfer: ['inventory.html?transfer=1&basket=1', '🚚 فاتورة نقل'], sale: ['pos.html?go=basket', '🛒 سلّة البيع'], ret: ['pos.html?go=basket&as=return', '↩️ مرتجع'], device: ['مستودع.html#quick', '⚡ جهاز الجرد (إرسال جرد للإدارة)'] };
var ACT = {
export: ['⬇️ تصدير إكسل', 'ملف بالباركود والعدد والملاحظات'],
count: ['⚖️ إنشاء تسوية (جرد)', 'مقارنة مع المخزون ⇐ الفروقات ⇐ اعتماد التسوية'],
device: ['📤 إرسال جرد للإدارة', 'جهاز الجرد: بينبعت للمراجعة'],
blind: ['📋 جرد أعمى', 'كمّلهم جرد كامل: النقص والغريب وأرقام القطع'],
transfer: ['🚚 إنشاء نقل', 'فاتورة نقل بين الفروع معبّاية بالسلّة'],
sale: ['🛒 مبيع', 'سلّة البيع بنقطة البيع'],
ret: ['↩️ مرتجع على فاتورته', 'نقطة البيع: بتختار فاتورة المبيع ⇐ المرتجع معبّى بالسلّة'],
cust_m: ['🔧 سلّم للصيانة', 'القطع بتطلع من مخزون الفرع لحدّ ما ترجع (مع كلفة الصيانة)'],
cust_c: ['🤝 فاتورة وديعة عند حدا', 'بتطلع من المخزون لحدّ ما ترجع أو تنباع · مع عقد أو بلا عقد'],
cust_list: ['📋 سجلّ الودائع', 'شو برّا ومع مين — رجوع · بيع · طباعة'],
save: ['💾 حفظ لكمّل بعدين', 'بتلاقيها بـ📂 سلالي'],
wa: ['💬 واتساب', 'القائمة كنصّ'], labels: ['🏷️ ملصقات', 'طباعة باركود بالكمّيات']
};
var ORDER = { count: ['count', 'blind', 'device', 'export', 'save'], transfer: ['transfer', 'export', 'save'], sale: ['sale', 'export', 'save'], 'return': ['ret', 'export', 'save', 'wa'], shortage: ['export', 'wa', 'save'], maintenance: ['cust_m', 'export', 'wa', 'save'], deposit: ['cust_c', 'export', 'save', 'wa'] };
function actionsView() {
var B = g.GMTBasket;
if (!B.count()) {
say('السلّة فاضية — امسح أوّلاً', 'warn');
return;
}
hideQty();
view = 'actions';
var m = B.meta(), first = ORDER[m.purpose] || ['export', 'count', 'transfer', 'sale'];
var all = first.concat(Object.keys(ACT).filter(function (k) { return first.indexOf(k) < 0 && (k !== 'ret' || m.purpose === 'return') && (k !== 'cust_m' || m.purpose === 'maintenance') && (k !== 'cust_c' || m.purpose === 'deposit'); }));
var href = { count: DEST.count[0], device: DEST.device[0], transfer: DEST.transfer[0], sale: DEST.sale[0], ret: DEST.ret[0] };
ov.querySelector('[data-bb-list]').innerHTML = '<button type="button" data-bb-back style="' + WB + '">→ رجوع للسلّة</button>' +
'<div style="margin:8px 0 4px;font-weight:900">' + (m.purpose ? 'الغرض: ' + PURPOSES[m.purpose] + ' · ' : '') + B.items().length + ' صنف · ' + B.count() + ' قطعة</div>' +
all.map(function (k, n) {
var st = 'display:flex;flex-direction:column;align-items:flex-start;width:100%;box-sizing:border-box;margin-top:6px;padding:9px 12px;border-radius:11px;text-decoration:none;font-family:inherit;cursor:pointer;text-align:right;' + (n === 0 ? 'background:#D5001C;color:#fff;border:0' : 'background:#fff;color:#0f1219;border:1px solid #cbd5e1');
var inner = '<b style="font-size:14px">' + ACT[k][0] + '</b><span style="font-size:11px;opacity:.8">' + ACT[k][1] + '</span>';
return href[k] ? '<a href="' + href[k] + '" data-bb-dest="' + k + '" style="' + st + '">' + inner + '</a>' : '<button type="button" data-bb-act="' + k + '" style="' + st + '">' + inner + '</button>';
}).join('');
}
function paintPick() {
if (!ov)
return;
var m = g.GMTBasket.meta(), box = ov.querySelector('[data-bb-pick]');
box.innerHTML = m.purpose ? '' : '<div style="font-size:12px;font-weight:900;margin-bottom:4px">شو بدّك تعمل؟ اختار أوّلاً:</div><div style="display:flex;gap:5px;flex-wrap:wrap">' +
Object.keys(PURPOSES).map(function (k) { return '<button type="button" data-bb-ppick="' + k + '" style="' + WB + ';background:#fff">' + PURPOSES[k] + '</button>'; }).join('') + '</div>';
}
function close() { if (ov) {
ov.remove();
ov = null;
view = 'list';
qtyFor = null;
} }
function open() {
if (ov)
return;
var B = g.GMTBasket;
view = 'list';
ov = doc.createElement('div');
ov.id = 'gmt-basket-ov';
ov.setAttribute('data-gmt-modal', 'static');
ov._gmtClose = close;
ov.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:99990;background:rgba(15,18,25,.6);display:flex;align-items:center;justify-content:center;padding:10px;direction:rtl";
var opts = '<option value="">الغرض…</option>' + Object.keys(PURPOSES).map(function (k) { return '<option value="' + k + '">' + PURPOSES[k] + '</option>'; }).join('');
ov.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:520px;width:100%;max-height:92vh;display:flex;flex-direction:column;font-family:inherit;overflow:hidden">' +
'<div style="background:#0f1219;color:#fff;padding:11px 14px;border-bottom:3px solid #D5001C;display:flex;align-items:center;gap:8px"><b style="flex:1">🧺 سلّة المسح</b><span data-bb-total style="font-size:12px;font-weight:700"></span><button type="button" data-bb-close aria-label="إغلاق" style="border:0;background:transparent;color:#fff;font-size:18px;cursor:pointer">✕</button></div>' +
'<div style="padding:8px 14px 0;display:flex;gap:6px"><input data-bb-name maxlength="80" placeholder="اسم السلّة (للحفظ والإكمال بعدين)" style="flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px"><select data-bb-purpose style="border:1px solid #cbd5e1;border-radius:8px;padding:6px;font:inherit;font-size:13px">' + opts + '</select></div>' +
'<div style="padding:8px 14px;display:flex;gap:6px;border-bottom:1px solid #e2e8f0"><button type="button" data-bb-cam style="' + WB + ';background:#0f1219;color:#fff;border-color:#0f1219">📷 كاميرا</button><input data-bb-code dir="ltr" inputmode="text" placeholder="باركود يدوي…" style="flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px"><button type="button" data-bb-add style="' + WB + '">＋</button></div>' +
'<div data-bb-pick style="padding:6px 14px 0"></div>' +
'<div data-bb-qtybox style="display:none;margin:8px 14px 0;padding:9px 10px;border:2px solid #D5001C;border-radius:12px;background:#fff5f5"><div style="font-size:12px;color:#64748b;font-weight:800">العدد لـ <b data-bb-qty-name style="color:#0f1219"></b></div>' +
'<div style="display:flex;gap:6px;margin-top:5px"><input data-bb-qty-in inputmode="numeric" style="flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:9px;padding:8px;font:inherit;font-size:20px;font-weight:900;text-align:center"><button type="button" data-bb-qty-ok style="border:0;border-radius:9px;background:#D5001C;color:#fff;font-weight:900;font-family:inherit;padding:0 16px;cursor:pointer">✓ تمام</button></div>' +
'<div style="font-size:11px;color:#64748b;margin-top:4px">اكتب العدد واكبس Enter — من الكاميرا بترجع لحالها للقطعة الجاية.</div></div>' +
'<div data-bb-last role="status" style="display:none;align-items:center;gap:12px;margin:8px 14px 0;padding:10px;border:1px solid #86efac;background:#f0fdf4;border-radius:12px"></div>' +
'<div data-bb-list style="padding:6px 14px;overflow:auto;flex:1"></div>' +
'<div data-bb-msg style="padding:0 14px;font-size:12px;font-weight:700;min-height:2px"></div>' +
'<div style="padding:8px 14px 0;display:flex;gap:8px;align-items:center"><button type="button" data-bb-done style="flex:1;min-height:42px;border:0;border-radius:11px;background:#0f1219;color:#fff;font-weight:900;font-family:inherit;cursor:pointer;font-size:14px">✅ خلصت — شو بدّك تعمل فيها؟</button>' +
'<label style="font-size:11px;font-weight:800;color:#475569;display:flex;align-items:center;gap:3px;white-space:nowrap"><input type="checkbox" data-bb-askqty' + (askQty() ? ' checked' : '') + '>اسأل العدد</label></div>' +
'<div style="padding:8px 14px;border-top:1px solid #e2e8f0;display:flex;gap:6px;flex-wrap:wrap">' +
'<button type="button" data-bb-save style="' + WB + '">💾 حفظ</button>' +
'<button type="button" data-bb-saved style="' + WB + '">📂 سلالي</button>' +
'<button type="button" data-bb-export style="' + WB + '">⬇️ إكسل</button>' +
'<button type="button" data-bb-import style="' + WB + '">⬆️ استيراد</button><input type="file" data-bb-file accept=".xlsx,.xls,.csv" style="display:none">' +
'<button type="button" data-bb-undo style="' + WB + '">↩︎ تراجع</button>' +
'<button type="button" data-bb-copy style="' + WB + '">📋 انسخ القائمة</button>' +
'<button type="button" data-bb-labels style="' + WB + '">🏷️ ملصقات</button>' +
'<button type="button" data-bb-wa style="' + WB + '">💬 واتساب</button>' +
'<button type="button" data-bb-clear style="' + WB + ';color:#b91c1c">🗑️ فرّغ</button></div>' +
'<div style="height:10px"></div></div>';
doc.body.appendChild(ov);
syncMeta();
paintList();
catalog();
var inp = ov.querySelector('[data-bb-code]');
inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') {
e.preventDefault();
e.stopPropagation();
addCode(inp.value, 'manual');
inp.value = '';
} });
ov.querySelector('[data-bb-name]').addEventListener('change', function (e) { B.setMeta({ name: e.target.value }); });
ov.querySelector('[data-bb-purpose]').addEventListener('change', function (e) { B.setMeta({ purpose: e.target.value }); paintPick(); });
var qin = ov.querySelector('[data-bb-qty-in]');
qin.addEventListener('keydown', function (e) { if (e.key === 'Enter') {
e.preventDefault();
e.stopPropagation();
confirmQty();
} });
ov.querySelector('[data-bb-askqty]').addEventListener('change', function (e) { try {
localStorage.setItem('gmt_bb_askqty', e.target.checked ? '1' : '0');
}
catch (_) { } if (!e.target.checked)
hideQty(); });
ov.querySelector('[data-bb-file]').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f)
doImport(f).catch(function (er) { say('تعذّر الاستيراد: ' + er.message, 'bad'); }); });
ov.addEventListener('change', function (e) { var n = e.target.closest && e.target.closest('[data-bb-note]'); if (n)
B.setNote(n.getAttribute('data-bb-note'), n.value); });
ov.addEventListener('click', function (e) {
var t = e.target;
if (t === ov || t.closest('[data-bb-close]'))
return close();
var d;
if (t.closest('[data-bb-note]') || t.closest('[data-bb-code]') || t.closest('[data-bb-name]') || t.closest('[data-bb-purpose]') || t.closest('[data-bb-link]') || t.closest('[data-bb-qty-in]') || t.closest('[data-bb-askqty]'))
return;
if ((d = t.closest('[data-bb-moves]'))) {
openMoves(d.getAttribute('data-bb-moves'), d.getAttribute('data-bc'), d.getAttribute('data-nm'));
return;
}
if (t.closest('[data-bb-qty-ok]')) {
confirmQty();
return;
}
if ((d = t.closest('[data-bb-ppick]'))) {
B.setMeta({ purpose: d.getAttribute('data-bb-ppick') });
syncMeta();
say('الغرض: ' + PURPOSES[d.getAttribute('data-bb-ppick')] + ' — امسح هلّق (📷 أو السكانر أو يدوي)');
return;
}
if (t.closest('[data-bb-done]')) {
actionsView();
return;
}
if ((d = t.closest('[data-bb-act]')) && /^cust_/.test(d.getAttribute('data-bb-act'))) {
var ck = d.getAttribute('data-bb-act');
need('GMTCustody').then(function () { if (ck === 'cust_list') {
close();
return g.GMTCustody.openPanel();
} return g.GMTCustody.fromBasket(ck === 'cust_m' ? 'maintenance' : 'consign').then(function (r) { if (r) {
close();
} }); }).catch(function (er) { say('تعذّر: ' + er.message, 'bad'); });
return;
}
if ((d = t.closest('[data-bb-act]'))) {
var k = d.getAttribute('data-bb-act');
if (k === 'export')
doExport();
else if (k === 'blind') {
need('GMTBlind').then(function () { return g.GMTBlind.open({ list: B.items().map(function (i) { return { pid: i.unknown ? '' : String(i.pid), barcode: i.barcode, qty: i.qty, note: i.note }; }) }); }).then(function (r) { if (r) {
B.clear();
close();
} }).catch(function (er) { say('تعذّر: ' + er.message, 'bad'); });
}
else if (k === 'save')
save();
else if (k === 'labels')
labels();
else if (k === 'wa') {
var w0 = listText();
if (w0) {
try {
g.open('https://wa.me/?text=' + encodeURIComponent('🧺 قائمة مسح:\n' + w0), '_blank');
}
catch (_) { }
}
}
return;
}
if ((d = t.closest('[data-bb-dest]'))) {
B.setMeta({ name: ov.querySelector('[data-bb-name]').value });
if (!B.count()) {
e.preventDefault();
say('السلّة فاضية — امسح أوّلاً', 'warn');
}
return;
}
if ((d = t.closest('[data-bb-card]'))) {
card(d.getAttribute('data-bb-card'));
return;
}
if (t.closest('[data-bb-back]')) {
view = 'list';
paintList();
return;
}
if ((d = t.closest('[data-bb-sopen]'))) {
openSaved(d.getAttribute('data-bb-sopen'));
return;
}
if ((d = t.closest('[data-bb-sdel]'))) {
var sid = d.getAttribute('data-bb-sdel'), sr = g.GMTBasketStore.list().filter(function (x) { return x.id === sid; })[0];
if (sr && g.GMTUndoCore && g.GMTUndoCore.offer) {
g.GMTBasketStore.remove(sid);
savedView();
g.GMTUndoCore.offer('basket', { label: 'انحذفت السلّة «' + sr.name + '»', undo: function () { g.GMTBasketStore.put(sr); if (ov && view === 'saved')
savedView(); } });
return;
}
(g.GMTAsk && g.GMTAsk.confirm ? g.GMTAsk.confirm('حذف هالسلّة المحفوظة؟', { title: '📂 سلالي' }) : Promise.resolve(true)).then(function (ok) { if (ok) {
g.GMTBasketStore.remove(sid);
savedView();
} });
return;
}
if (t.closest('[data-bb-cam]')) {
camera();
return;
}
if (t.closest('[data-bb-add]')) {
addCode(inp.value, 'manual');
inp.value = '';
return;
}
if (t.closest('[data-bb-save]')) {
save();
return;
}
if (t.closest('[data-bb-saved]')) {
savedView();
return;
}
if (t.closest('[data-bb-export]')) {
doExport();
return;
}
if (t.closest('[data-bb-import]')) {
ov.querySelector('[data-bb-file]').click();
return;
}
if ((d = t.closest('[data-bb-inc]'))) {
var it = B.items().filter(function (i) { return String(i.pid) === d.dataset.bbInc; })[0];
if (it)
B.set(it.pid, (Number(it.qty) || 0) + 1);
}
else if ((d = t.closest('[data-bb-dec]'))) {
var it2 = B.items().filter(function (i) { return String(i.pid) === d.dataset.bbDec; })[0];
if (it2) {
if ((Number(it2.qty) || 0) > 1)
B.set(it2.pid, it2.qty - 1);
else
B.remove(it2.pid);
}
}
else if ((d = t.closest('[data-bb-del]')))
B.remove(d.dataset.bbDel);
else if (t.closest('[data-bb-undo]')) {
if (!B.undoLast())
toast('ما في شي للتراجع');
}
else if (t.closest('[data-bb-clear]')) {
if (!B.count())
return;
if (B.withUndo('فضيت السلّة (' + B.count() + ' قطعة)', B.clear, redraw)) {
redraw();
return;
}
if (g.GMTAsk && g.GMTAsk.confirm) {
g.GMTAsk.confirm('تفريغ السلّة كلّها؟', { title: '🗑️ سلّة المسح' }).then(function (ok) { if (ok) {
B.clear();
syncMeta();
paintList();
paintBtn();
} });
return;
}
B.clear();
syncMeta();
}
else if (t.closest('[data-bb-labels]')) {
labels();
return;
}
else if (t.closest('[data-bb-wa]')) {
var w = listText();
if (w) {
try {
g.open('https://wa.me/?text=' + encodeURIComponent('🧺 قائمة مسح:\n' + w), '_blank');
}
catch (_) { }
}
return;
}
else if (t.closest('[data-bb-copy]')) {
var tx = listText();
try {
navigator.clipboard.writeText(tx).then(function () { toast('📋 اننسخت القائمة'); }, function () { });
}
catch (_) { }
}
else
return;
view = 'list';
paintList();
paintBtn();
});
}
function init() {
if (!g.GMTBasket || !isAdmin())
return;
btn = doc.createElement('button');
btn.type = 'button';
btn.id = 'gmt-basket-btn';
btn.setAttribute('data-gmt-basket', '1');
btn.title = 'سلّة المسح — افتحها وامسح: كلّ مسحة بتنضاف هون · 📷 كاميرا من جوّا';
btn.setAttribute('data-keep-fab', '1');
btn.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:9000;display:none;align-items:center;gap:4px;border:0;border-radius:999px;background:#0f1219;color:#fff;padding:9px 14px;font-weight:900;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;font-family:inherit';
btn.addEventListener('click', open);
doc.body.appendChild(btn);
ready = true;
g.GMTBasket.listen({ when: function () { return !!ov; }, onScan: function heard(r, code, late) {
if (custodyCode(code))
return;
if (!(r && r.ok) && !known && late !== true) {
later(function () { heard(g.GMTBasket.add(code, 1, 'scan'), code, true); });
return;
}
if (r && r.ok) {
sound('scan');
toast('🧺 ' + (r.name || code) + ' × ' + r.qty);
}
else {
sound('warn');
toast('🧺 باركود مجهول: ' + code + ' — ضيفه من الخانة اليدوية إذا بدّك تحفظه');
}
paintBtn();
paintLast(r);
paintList();
if (r && r.ok && r.pid && askQty() && ov)
showQty(r.pid, 'scanner');
} });
doc.addEventListener('gmt-basket-change', function () { paintBtn(); paintList(); });
paintBtn();
}
g.GMTBasketBar = { init: init, open: open, close: close, refresh: redraw, _actions: actionsView, _labels: labels, _loadProducts: loadProducts, _addCode: addCode, _card: card, _camera: camera, _need: need };
if (doc.readyState === 'loading')
doc.addEventListener('DOMContentLoaded', function () { setTimeout(init, 600); });
else
setTimeout(init, 600);
})(window);
