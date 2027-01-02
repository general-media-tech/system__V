(function (g) {
'use strict';
if (g.GMTSerialStock)
return;
var doc = g.document, TRANSIT = { germany: 1, china: 1 };
var KINDS = ['كرتونة', 'جلدة فيو فايندر', 'مراوح', 'شاحن', 'كيبل', 'بطارية', 'وصلات', 'حقيبة', 'ستاند/قطع'];
var DEPS = [['GMTSerial', "old/gmt-serial.js?v=20261215b2647"], ['GMTSerialEntry', "old/gmt-serial-entry.js?v=20261215b2747"], ['GMTSerialReceive', "old/gmt-serial-receive.js?v=20261215b785"], ['GMTAsk', "old/gmt-ask.js?v=20261215b2469"]];
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function say(t, k) { var f = g.toast || g.showToast; if (f)
return f(t, k || 'ok'); try {
var d = doc.createElement('div');
d.textContent = t;
d.setAttribute('role', 'status');
d.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);max-width:92vw;z-index:2147483000;background:' + (k === 'err' ? '#b91c1c' : '#0f1219') + ';color:#fff;border-radius:12px;padding:10px 16px;font:800 13px/1.6 inherit;font-family:inherit';
doc.body.appendChild(d);
setTimeout(function () { d.remove(); }, 3800);
}
catch (_) { } }
function admin() { try {
return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin());
}
catch (_) {
return false;
} }
function sess() { try {
return JSON.parse(localStorage.getItem('gmt_session') || 'null') || {};
}
catch (_) {
return {};
} }
function who() { try {
return (admin() && g.GMTRole.name && g.GMTRole.name()) || localStorage.getItem('gmt_operator_name') || sess().display_name || sess().username || '';
}
catch (_) {
return '';
} }
function canBranch(b) { return admin() || (!!sess().branch_key && String(sess().branch_key) === String(b)); }
function money(n) { return (Math.round(Number(n) * 100) / 100).toFixed(2) + '$'; }
function day(v) { return v ? String(v).slice(0, 10) : ''; }
function load1(d) { return new Promise(function (res, rej) { if (g[d[0]])
return res(); var s = doc.createElement('script'); s.src = d[1]; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل وحدة الأرقام — تأكّد من النت')); }; doc.head.appendChild(s); }); }
function deps() { return Promise.all(DEPS.map(load1)); }
function api(method, path, body, prefer) {
return __awaiter(this, void 0, void 0, function () {
var M, r, t, _1, e, s;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
M = (g.GMT_DB && g.GMT_DB.MAIN) || { url: g.SB, key: g.KEY };
return [4, fetch(M.url + '/rest/v1/' + path, { method: method, cache: 'no-store', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: prefer || 'return=minimal' }, body: body == null ? undefined : JSON.stringify(body) })];
case 1:
r = _a.sent();
if (!!r.ok) return [3, 6];
t = '';
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, r.text()];
case 3:
t = _a.sent();
return [3, 5];
case 4:
_1 = _a.sent();
return [3, 5];
case 5:
e = new Error(r.status === 409 || /23505/.test(t) ? 'رقم منهم انسجّل قبل لحظة من جهاز تاني — حدّث وجرّب' : 'HTTP ' + r.status);
e.status = r.status;
throw e;
case 6: return [4, r.text()];
case 7:
s = _a.sent();
return [2, s ? JSON.parse(s) : null];
}
});
});
}
function pages(path) {
return __awaiter(this, void 0, void 0, function () { var out, n, k, r; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = [], n = 1000;
k = 0;
_a.label = 1;
case 1:
if (!(k < 20)) return [3, 4];
return [4, api('GET', path + '&limit=' + n + '&offset=' + k * n)];
case 2:
r = (_a.sent()) || [];
out = out.concat(r);
if (r.length < n)
return [3, 4];
_a.label = 3;
case 3:
k++;
return [3, 1];
case 4: return [2, out];
}
}); });
}
function audit(e) {
e = Object.assign({ entity: 'gmt_serials', sovereign: false }, e);
try {
if (e.entity === 'products' && g.GMTOpLog)
return;
if (g.GMTAudit && g.GMTAudit.log)
return g.GMTAudit.log(e);
if (g.GMTOpLog && g.GMTOpLog.log)
return g.GMTOpLog.log(e);
}
catch (_) { }
}
function hist(s) { var h = s && s.history; if (typeof h === 'string') {
try {
h = JSON.parse(h);
}
catch (_) {
h = [];
}
} return Array.isArray(h) ? h : []; }
function parseMissing(v) {
if (v == null || v === '')
return [];
var a = v;
if (typeof v === 'string') {
try {
a = JSON.parse(v);
}
catch (_) {
a = v.split(/[·,،|\n]+/);
}
}
if (!Array.isArray(a))
a = [a];
return a.map(function (x) { return x && typeof x === 'object' ? { k: String(x.k || '').trim(), n: Math.max(1, Number(x.n) || 1) } : { k: String(x == null ? '' : x).trim(), n: 1 }; }).filter(function (x) { return x.k; });
}
function fmtMissing(v) { return parseMissing(v).map(function (x) { return x.k + (x.n > 1 ? ' ×' + x.n : ''); }).join(' · '); }
var SCOLS = 'id,code,kind,product_id,product_name,status,branch_key,missing,notes,purchase_ref';
function branches() {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, api('GET', 'inv_columns?select=key_name,display_name,is_branch,sort_order&order=sort_order.asc').catch(function () { return []; })];
case 1:
r = (_a.sent()) || [];
return [2, r.filter(function (c) { return c.key_name && !TRANSIT[c.key_name]; }).map(function (c) { return { key: c.key_name, name: c.display_name || c.key_name }; })];
}
});
});
}
function data() {
return __awaiter(this, void 0, void 0, function () {
var br, cols, a;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, branches()];
case 1:
br = _a.sent(), cols = 'id,name,barcode,maker_barcode,image_url,category,serial_req' + br.map(function (b) { return ',' + b.key; }).join('');
return [4, Promise.all([pages('products?select=' + cols + '&order=name.asc,id.asc'), pages('gmt_serials?status=in.(in_stock,returned)&select=' + SCOLS + '&order=created_at.asc,id.asc')])];
case 2:
a = _a.sent();
return [2, { branches: br, products: a[0], serials: a[1] }];
}
});
});
}
function isDev(p) { var S = g.GMTSerial; return !!(S && (S.need(p) || (S.isDevice && S.isDevice(p)))); }
function coverage(D) {
var by = {};
(D.serials || []).forEach(function (s) { var k = s.product_id + '|' + (s.branch_key || ''); (by[k] = by[k] || []).push(s); });
var out = [];
(D.products || []).forEach(function (p) {
if (!isDev(p))
return;
var rows = (D.branches || []).map(function (b) { var m = Math.max(0, Number(p[b.key]) || 0), l = by[p.id + '|' + b.key] || []; return { branch: b.key, name: b.name, m: m, n: l.length, left: Math.max(0, m - l.length), list: l }; }).filter(function (r) { return r.m > 0 || r.n > 0; });
if (rows.length)
out.push({ p: p, need: g.GMTSerial.need(p), rows: rows, m: rows.reduce(function (t, r) { return t + r.m; }, 0), n: rows.reduce(function (t, r) { return t + r.n; }, 0), left: rows.reduce(function (t, r) { return t + r.left; }, 0) });
});
return out;
}
function addFor(pid, branch, o) {
return __awaiter(this, void 0, void 0, function () {
var p, reg, bn, e_1, m, left, need;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
return [4, deps()];
case 1:
_a.sent();
if (!canBranch(branch)) {
say('🔒 بتقدر تضيف أرقام أجهزة نقطتك بس', 'err');
return [2, null];
}
bn = branch;
_a.label = 2;
case 2:
_a.trys.push([2, 6, , 7]);
return [4, api('GET', 'products?id=eq.' + encodeURIComponent(pid) + '&select=*')];
case 3:
p = ((_a.sent()) || [])[0];
return [4, api('GET', 'gmt_serials?product_id=eq.' + encodeURIComponent(pid) + '&branch_key=eq.' + encodeURIComponent(branch) + '&status=in.(in_stock,returned)&select=id&limit=2000')];
case 4:
reg = (_a.sent()) || [];
return [4, branches()];
case 5:
bn = ((_a.sent()).filter(function (b) { return b.key === branch; })[0] || {}).name || branch;
return [3, 7];
case 6:
e_1 = _a.sent();
say('تعذّر قراءة المنتج: ' + e_1.message, 'err');
return [2, null];
case 7:
if (!p) {
say('المنتج مو موجود', 'err');
return [2, null];
}
m = Math.max(0, Number(p[branch]) || 0), left = m - reg.length;
if (!(left <= 0)) return [3, 9];
return [4, g.GMTAsk.alert(m ? 'كلّ القطع إلها أرقام: ' + reg.length + ' من ' + m + ' بـ' + bn + '.\nإذا رقم منهم غلط، الغيه من بطاقته أوّل.' : 'رصيد «' + p.name + '» بـ' + bn + ' صفر — ما في قطعة نحطّلها رقم.', { title: '🔢 إضافة رقم' })];
case 8:
_a.sent();
return [2, null];
case 9:
need = g.GMTSerial.need(p);
return [2, g.GMTSerialEntry.open({
name: p.name, qty: left, need: need, z: 99500, first: o.first, title: '➕ إضافة رقم', okText: '💾 سجّل الأرقام', note: '🏪 ' + bn + ' — مسجَّل ' + reg.length + ' من ' + m + ' · الباقي ' + left,
check: function (code) {
return __awaiter(this, void 0, void 0, function () {
var x;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, api('GET', 'gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=neq.void&select=status,product_id,product_name,branch_key,sale_inv_number&limit=1')];
case 1:
x = ((_a.sent()) || [])[0];
if (!x)
return [2, { ok: true }];
if (x.status === 'sold')
return [2, { ok: false, why: 'هالرقم مبيع' + (x.sale_inv_number ? ' بالفاتورة ' + x.sale_inv_number : '') }];
if (String(x.product_id) !== String(pid))
return [2, { ok: false, why: 'مسجَّل لمنتج ثاني: ' + (x.product_name || '') }];
return [2, { ok: false, why: 'مسجَّل من قبل' + (x.branch_key && x.branch_key !== branch ? ' بفرع ثاني — غيّر فرعه من بطاقته' : '') }];
}
});
});
},
onMaker: function (code, msg) {
return __awaiter(this, void 0, void 0, function () {
var cur, oth, U, was, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
cur = String(p.maker_barcode || '').trim();
if (cur && cur === code)
return [2, msg('✅ باركود الشركة مطابق لهالمنتج — هلّق امسح رقم القطعة (S/N أو IMEI)', '#15803d')];
if (cur)
return [2, msg('⚠️ باركود الشركة مختلف عن المسجَّل لهالمنتج — تأكّد إنّها نفس القطعة', '#b45309')];
if (!admin())
return [2];
return [4, api('GET', 'products?maker_barcode=eq.' + encodeURIComponent(code) + '&select=id,name&limit=1')];
case 1:
oth = ((_b.sent()) || [])[0];
if (oth)
return [2, msg('⚠️ هالباركود مسجَّل لمنتج ثاني: ' + oth.name, '#b45309')];
U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null, was = p.maker_barcode;
_a = !U;
if (!_a) return [3, 3];
return [4, g.GMTAsk.confirm('«' + code + '» باركود الشركة (واحد لكلّ علب هالموديل).\nأحفظه لـ«' + p.name + '»؟ بعدها مسحه بيعرف المنتج لحاله.', { title: '🏭 باركود الشركة', okText: 'احفظه' })];
case 2:
_a = !(_b.sent());
_b.label = 3;
case 3:
if (_a)
return [2];
return [4, api('PATCH', 'products?id=eq.' + encodeURIComponent(pid), { maker_barcode: code })];
case 4:
_b.sent();
audit({ action: 'product_edit', entity: 'products', entityId: pid, entityName: p.name, field: 'maker_barcode', oldValue: '', newValue: code });
p.maker_barcode = code;
msg('✅ انحفظ باركود الشركة — هلّق امسح رقم القطعة', '#15803d');
if (U)
U.offer('serial-stock', { label: 'انحفظ ' + code + ' باركود الشركة لـ«' + p.name + '»', undo: function () {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, api('PATCH', 'products?id=eq.' + encodeURIComponent(pid) + '&maker_barcode=eq.' + encodeURIComponent(code), { maker_barcode: was || null }, 'return=representation')];
case 1:
r = _a.sent();
if (!r || !r.length)
throw new Error('باركود الشركة تغيّر بالأثناء — ما غيّرت شي');
audit({ action: 'product_edit', entity: 'products', entityId: pid, entityName: p.name, field: 'maker_barcode', oldValue: code, newValue: was || '' });
p.maker_barcode = was;
return [2];
}
});
});
} });
return [2];
}
});
});
},
onSave: function (list) {
return __awaiter(this, void 0, void 0, function () {
var now, by;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!list.length)
throw new Error('ما في أرقام للحفظ');
now = new Date().toISOString(), by = who();
return [4, api('POST', 'gmt_serials', list.map(function (x) { return { code: x.code, kind: x.kind, product_id: p.id, product_name: p.name, status: 'in_stock', branch_key: branch, created_by: by, history: [{ at: now, ev: 'registered', by: by, ref: bn }] }; }))];
case 1:
_a.sent();
audit({ action: 'serial_add', entityId: p.id, entityName: p.name, newValue: list.length + ' رقم · ' + bn });
say('🔢 تسجّل ' + list.length + ' رقم — ' + (reg.length + list.length) + ' من ' + m);
if (o.onDone)
try {
o.onDone(list);
}
catch (_) { }
if (admin())
setTimeout(function () { linkBatch(p, list.map(function (x) { return x.code; })).then(function (n) { if (n && o.onDone)
o.onDone(list); }).catch(function (e) { say('الأرقام محفوظة، بس ما انربطت بالفاتورة: ' + e.message, 'err'); }); }, 350);
return [2];
}
});
});
}
})];
}
});
});
}
function enable(items) {
return __awaiter(this, void 0, void 0, function () {
var k, i;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!admin() || !items.length)
return [2, false];
return [4, g.GMTAsk.choose((items.length === 1 ? '«' + items[0].name + '»' : items.length + ' منتج') + ': نقطة البيع بتعرض زرّ «🔢 الرقم» لهالجهاز، والرقم بيروح للفاتورة والكفالة. اختياري — البيع بيمشي بلاه.\nشو نوع الرقم؟', { title: '🔔 زرّ الرقم عند البيع', choices: [{ k: 'serial', t: 'رقم تسلسلي S/N (كاميرات · درونات)', pri: 1 }, { k: 'imei', t: 'IMEI (هواتف)' }, { k: 'both', t: 'أيّ واحد منهم' }] })];
case 1:
k = _a.sent();
if (!k)
return [2, false];
i = 0;
_a.label = 2;
case 2:
if (!(i < items.length)) return [3, 5];
return [4, api('PATCH', 'products?id=eq.' + encodeURIComponent(items[i].id), { serial_req: k })];
case 3:
_a.sent();
audit({ action: 'product_edit', entity: 'products', entityId: items[i].id, entityName: items[i].name, field: 'serial_req', oldValue: items[i].serial_req || '', newValue: k });
items[i].serial_req = k;
_a.label = 4;
case 4:
i++;
return [3, 2];
case 5:
say('🔔 طلع زرّ الرقم لـ' + items.length + ' منتج');
return [2, true];
}
});
});
}
function css() {
if (doc.getElementById('gss-css'))
return;
var s = doc.createElement('style');
s.id = 'gss-css';
s.textContent = ".gss{font-family:inherit;color:#0f1219}.gss *{box-sizing:border-box}.gss-b{border:1.5px solid #d5dae2;background:#fff;color:#0f1219;border-radius:10px;padding:7px 11px;font:800 12.5px/1.4 inherit;font-family:inherit;cursor:pointer;min-height:36px;text-decoration:none;display:inline-flex;align-items:center;gap:4px}\n.gss-b>*+*{margin-right:4px}.gss-b.k{background:#D5001C;border-color:#D5001C;color:#fff}.gss-b.on{background:#0f1219;border-color:#0f1219;color:#fff}" +
".gss-c{background:#fff;border:1px solid #e3e7ed;border-radius:14px;padding:10px 12px;margin-bottom:8px}.gss-h{display:flex;gap:10px;align-items:center}\n.gss-h>*+*{margin-right:10px}.gss-h img,.gss-h i{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#f4f6f9;flex:none;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;place-items:center;font-style:normal;font-size:20px}\n@supports not (display:grid){.gss-h img>*,.gss-h i>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 0px);margin:calc(0px / 2) calc(0px / 2)}}.gss-n{flex:1;min-width:0;font-weight:900;font-size:13.5px;line-height:1.5;overflow-wrap:anywhere}" +
".gss-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px dashed #e3e7ed;margin-top:8px;padding-top:8px;font-size:12.5px;font-weight:800}\n.gss-r>*{margin:calc(8px / 2) calc(8px / 2)}.gss-r .g{flex:1;min-width:130px}.gss-r[data-gss-cost] .g{min-width:100%;}.gss-p{display:inline-block;border-radius:99px;padding:2px 10px;font-size:11.5px;font-weight:900}.gss-p.w{background:#fff1f2;color:#9f1239}.gss-p.o{background:#ecfdf5;color:#047857}.gss-p.y{background:#fffbeb;color:#92400e}" +
".gss-bar{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 10px}\n.gss-bar>*{margin:calc(7px / 2) calc(7px / 2)}.gss-bar input,.gss-bar select{border:1.5px solid #d5dae2;border-radius:10px;padding:8px 10px;font:inherit;font-size:13.5px;background:#fff;min-width:0}.gss-bar input{flex:1 1 170px}.gss-sum{background:#0f1219;color:#fff;border-radius:14px;padding:10px 14px;margin-bottom:10px;font-size:13px;font-weight:800;line-height:1.8}.gss-sum b{font-size:18px}.gss-m{color:#64748b;font-size:12px;font-weight:700}.gss-l{width:100%;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;grid-gap:5px;gap:5px}\n@supports not (display:grid){.gss-l>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 5px);margin:calc(5px / 2) calc(5px / 2)}}.gss-l a{border:1px solid #e3e7ed;border-radius:9px;padding:6px 9px;color:#0f1219;text-decoration:none;font-size:12.5px;font-weight:800;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}\n.gss-l a>*{margin:calc(8px / 2) calc(8px / 2)}.gss-l a span{overflow-wrap:anywhere}";
doc.head.appendChild(s);
}
function empty(t) { return '<div class="gss-c" style="text-align:center;color:#64748b;font-weight:800;padding:22px 10px">' + t + '</div>'; }
function devLink(code) { return 'سجل_الأجهزة.html?q=' + encodeURIComponent(code); }
function listHtml(list) { return '<div class="gss-l">' + list.map(function (s) { var ms = fmtMissing(s.missing); return '<a data-gwn-off data-gss-dev="' + esc(s.code) + '" href="' + devLink(s.code) + '"><span dir="ltr">' + esc(s.code) + '</span><span style="font-size:11px">' + (s.status === 'returned' ? '<span class="gss-p y">مرتجع</span> ' : '') + (ms ? '<span class="gss-p y">🧩 ناقصها: ' + esc(ms) + '</span> ' : '') + (admin() ? (s.purchase_ref ? '<span class="gss-p o" data-gss-ref>🧾 ' + esc(s.purchase_ref) + '</span>' : '<span class="gss-p w" data-gss-ref>بلا فاتورة شراء</span>') : '') + '</span></a>'; }).join('') + '</div>'; }
function rowHtml(x, r, openKey) {
var k = x.p.id + '|' + r.branch, st = r.n > r.m ? '<span class="gss-p y">⚠️ أرقام أكتر من الرصيد</span>' : r.left ? '<span class="gss-p w">الباقي ' + r.left + ' بلا رقم</span>' : '<span class="gss-p o">✅ مكتملة</span>';
return '<div class="gss-r" data-gss-row="' + esc(k) + '"><span class="g">🏪 ' + esc(r.name) + ': <b data-gss-n>' + r.n + ' من ' + r.m + '</b> ' + st + '</span>' +
(r.n ? '<button type="button" class="gss-b" data-gss-list="' + esc(k) + '">🔍 الأرقام</button>' : '') + (r.left && canBranch(r.branch) ? '<button type="button" class="gss-b k" data-gss-add="' + esc(k) + '">➕ إضافة رقم</button>' : '') + (openKey === k ? listHtml(r.list) : '') + '</div>';
}
function prodHtml(x, openKey) {
var p = x.p;
return '<div class="gss-c" data-gss-prod="' + esc(p.id) + '"><div class="gss-h">' + (p.image_url ? '<img loading="lazy" alt="" src="' + esc(p.image_url) + '" onerror="this.style.visibility=\'hidden\'">' : '<i>📷</i>') + '<div class="gss-n">' + esc(p.name) + '<div class="gss-m" dir="ltr" style="text-align:right">' + esc(p.barcode || '') + '</div></div></div>' +
x.rows.map(function (r) { return rowHtml(x, r, openKey); }).join('') +
(!x.need ? '<div class="gss-r"><span class="g gss-m">🔕 ما في زرّ رقم لهالجهاز بنقطة البيع — إذا انباع بيضلّ رقمه «بالمخزون»</span>' + (admin() ? '<button type="button" class="gss-b" data-gss-enable="' + esc(p.id) + '">🔔 اعرض الزرّ</button>' : '') + '</div>' : '') + '</div>';
}
function mountNeed(el, o) {
return __awaiter(this, void 0, void 0, function () {
function reload() {
return __awaiter(this, void 0, void 0, function () { var e_2; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, data()];
case 1:
D = _a.sent();
paint();
return [3, 3];
case 2:
e_2 = _a.sent();
root.innerHTML = empty('تعذّر التحميل: ' + esc(e_2.message) + '<br><button type="button" class="gss-b" data-gss-reload style="margin-top:8px">↻ حاول مرّة تانية</button>');
return [3, 3];
case 3: return [2];
}
}); });
}
function view() {
var q = f.q.trim().toLowerCase();
return coverage({ products: D.products, serials: D.serials, branches: D.branches.filter(function (b) { return !f.b || b.key === f.b; }) }).filter(function (x) { return (f.all || x.left > 0) && (!q || [x.p.name, x.p.barcode, x.p.maker_barcode].join(' ').toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return b.left - a.left || String(a.p.name).localeCompare(String(b.p.name), 'ar'); });
}
function paint() {
var A = coverage({ products: D.products, serials: D.serials, branches: D.branches.filter(function (b) { return !f.b || b.key === f.b; }) }), t = A.reduce(function (s, x) { s.m += x.m; s.n += Math.min(x.n, x.m); s.l += x.left; if (x.left)
s.p++; return s; }, { m: 0, n: 0, l: 0, p: 0 });
var off = A.filter(function (x) { return !x.need; });
root.innerHTML = (o.pending ? '<div class="gss-c" style="border-color:#fcd34d;background:#fffbeb;font-size:13px;font-weight:800" data-gss-pending>🔢 الرقم <span dir="ltr">' + esc(o.pending) + '</span> جاهز — اضغط «➕ إضافة رقم» جنب جهازه وفرعه.</div>' : '') +
'<div class="gss-sum" data-gss-sum>🔢 مسجَّل <b>' + t.n + '</b> من <b>' + t.m + '</b> جهاز بالمخزون<br>' + (t.l ? '⏳ الباقي ' + t.l + ' قطعة بلا رقم بـ' + t.p + ' منتج' : t.m ? '✅ كلّ الأجهزة إلها أرقام' : 'ما في أجهزة بالمخزون هون') + '</div>' +
'<div class="gss-bar"><input type="search" data-gss-q placeholder="ابحث باسم المنتج أو باركوده" value="' + esc(f.q) + '">' + (admin() ? '<select data-gss-b aria-label="الفرع"><option value="">كلّ الفروع</option>' + D.branches.map(function (b) { return '<option value="' + esc(b.key) + '"' + (f.b === b.key ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select>' : '') +
'<button type="button" class="gss-b' + (f.all ? '' : ' on') + '" data-gss-all="0">الناقصة بس</button><button type="button" class="gss-b' + (f.all ? ' on' : '') + '" data-gss-all="1">كلّ الأجهزة</button></div>' +
(admin() && off.length > 1 ? '<div class="gss-c gss-m">🔕 ' + off.length + ' جهاز بلا زرّ رقم بنقطة البيع. <button type="button" class="gss-b" data-gss-enable-all>🔔 فعّلهم كلّهم (' + off.length + ')</button></div>' : '') + '<div data-gss-items></div><div class="gss-m" style="text-align:center;padding:6px">البضاعة اللي بالطريق أرقامها بتنكتب بفاتورة الشراء (زرّ «🔢 أرقام» جنب البند) وبتنسجّل لمّا توصل.</div>';
items();
}
function items() { var V = view(); root.querySelector('[data-gss-items]').innerHTML = V.length ? V.map(function (x) { return prodHtml(x, openKey); }).join('') : empty(f.q ? 'ما في جهاز بهالاسم' : f.all ? 'ما في أجهزة بالمخزون' : '✅ ما في أجهزة بلا أرقام هون'); }
var D, f, openKey, root;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
css();
return [4, deps()];
case 1:
_a.sent();
D = null, f = { q: '', b: admin() ? '' : String(sess().branch_key || ''), all: false }, openKey = '';
el.innerHTML = '<div class="gss">' + empty('جارٍ حساب الأجهزة…') + '</div>';
root = el.firstChild;
root.addEventListener('input', function (e) { if (e.target.matches('[data-gss-q]')) {
f.q = e.target.value;
items();
} });
root.addEventListener('change', function (e) { if (e.target.matches('[data-gss-b]')) {
f.b = e.target.value;
paint();
} });
root.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, k, ps, err_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = e.target.closest('button');
if (!t)
return [2];
if (t.hasAttribute('data-gss-reload'))
return [2, reload()];
if (t.dataset.gssAll) {
f.all = t.dataset.gssAll === '1';
return [2, paint()];
}
if (t.dataset.gssList) {
openKey = openKey === t.dataset.gssList ? '' : t.dataset.gssList;
return [2, items()];
}
if (t.dataset.gssAdd) {
k = t.dataset.gssAdd.split('|');
return [2, addFor(k[0], k[1], { first: o.pending, onDone: function () { o.pending = ''; reload(); } })];
}
if (!(t.dataset.gssEnable || t.hasAttribute('data-gss-enable-all'))) return [3, 5];
ps = t.dataset.gssEnable ? D.products.filter(function (p) { return String(p.id) === t.dataset.gssEnable; }) : coverage({ products: D.products, serials: D.serials, branches: D.branches.filter(function (b) { return !f.b || b.key === f.b; }) }).filter(function (x) { return !x.need; }).map(function (x) { return x.p; });
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, enable(ps)];
case 2:
_a.sent();
return [3, 4];
case 3:
err_1 = _a.sent();
say('تعذّر التفعيل: ' + err_1.message, 'err');
return [3, 4];
case 4:
paint();
_a.label = 5;
case 5: return [2];
}
});
});
});
return [4, reload()];
case 2:
_a.sent();
return [2, { reload: reload }];
}
});
});
}
function mountProduct(el, pid) {
return __awaiter(this, void 0, void 0, function () {
function paint() {
return __awaiter(this, void 0, void 0, function () {
var D, p, x;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, data()];
case 1:
D = _a.sent(), p = D.products.filter(function (x) { return String(x.id) === String(pid); })[0];
if (!p)
return [2];
x = coverage({ products: [Object.assign({}, p, { serial_req: p.serial_req || 'both' })], serials: D.serials, branches: admin() ? D.branches : D.branches.filter(function (b) { return canBranch(b.key); }) })[0];
if (!x) {
root.innerHTML = empty('📦 ' + esc(p.name) + '<br>ما في منه قطع بالمخزون.');
return [2];
}
x.p = p;
x.need = g.GMTSerial.need(p);
root.innerHTML = prodHtml(x, '');
x.rows.forEach(function (r) { if (!r.list.length)
return; var h = root.querySelector('[data-gss-row="' + p.id + '|' + r.branch + '"]'); h.insertAdjacentHTML('beforeend', listHtml(r.list)); var b = h.querySelector('[data-gss-list]'); if (b)
b.remove(); });
root.__p = p;
return [2];
}
});
});
}
var root;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
css();
return [4, deps()];
case 1:
_a.sent();
el.innerHTML = '<div class="gss"></div>';
root = el.firstChild;
root.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () { var t, k; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = e.target.closest('button');
if (!t)
return [2];
if (!t.dataset.gssAdd) return [3, 1];
k = t.dataset.gssAdd.split('|');
addFor(k[0], k[1], { onDone: paint });
return [3, 3];
case 1:
if (!t.dataset.gssEnable) return [3, 3];
return [4, enable([root.__p])];
case 2:
if (_a.sent())
paint();
_a.label = 3;
case 3: return [2];
}
}); });
});
return [4, paint()];
case 2:
_a.sent();
return [2];
}
});
});
}
function findProducts(code) {
return __awaiter(this, void 0, void 0, function () {
var c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
code = String(code || '').trim();
if (!/^[\w\-.]{4,40}$/.test(code))
return [2, []];
c = encodeURIComponent('"' + code + '"');
return [4, api('GET', 'products?or=(barcode.eq.' + c + ',maker_barcode.eq.' + c + ')&select=id,name,serial_req,category&limit=6')];
case 1: return [2, (_a.sent()) || []];
}
});
});
}
function editMissing(o) {
var st = parseMissing(o.current), old = doc.getElementById('gss-miss');
if (old)
old.remove();
css();
var w = doc.createElement('div');
w.id = 'gss-miss';
w.setAttribute('data-gmt-modal', '');
w.className = 'gss';
w.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:99500;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px;direction:rtl";
var close = function () { w.remove(); doc.removeEventListener('keydown', kd, true); }, kd = function (e) { if (e.key === 'Escape' && !doc.querySelector('.gmtask-ov')) {
e.stopPropagation();
close();
} };
w._gmtClose = close;
doc.addEventListener('keydown', kd, true);
function paint() {
w.innerHTML = '<div role="dialog" aria-label="نواقص الجهاز" style="background:#fff;border-radius:20px;width:100%;max-width:440px;max-height:88vh;overflow:auto;padding:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:14px;overflow-wrap:anywhere">🧩 شو ناقص هالقطعة؟<div class="gss-m">' + esc(o.name || '') + '</div></b><button type="button" class="gss-b" data-x aria-label="إغلاق">✕</button></div>' +
'<div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0">' + KINDS.filter(function (k) { return !st.some(function (x) { return x.k === k; }); }).map(function (k) { return '<button type="button" class="gss-b" data-add="' + esc(k) + '">+ ' + esc(k) + '</button>'; }).join('') + '<button type="button" class="gss-b" data-other style="border-style:dashed">+ غير ذلك…</button></div>' +
(st.length ? st.map(function (x, i) { return '<div data-miss-row style="display:flex;align-items:center;gap:8px;border:1.5px solid #fed7aa;background:#fff7ed;border-radius:12px;padding:6px 10px;margin-bottom:6px;font-weight:900;font-size:13px;color:#9a3412"><span style="flex:1">' + esc(x.k) + (x.n > 1 ? ' ×' + x.n : '') + '</span><button type="button" class="gss-b" data-del="' + i + '" aria-label="شيل">✕</button></div>'; }).join('') : '<div class="gss-m" style="text-align:center;padding:10px">✅ القطعة كاملة — ما ناقصها شي</div>') +
'<button type="button" class="gss-b k" data-ok style="width:100%;justify-content:center;margin-top:8px;padding:11px">💾 حفظ</button></div>';
}
w.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, v, err_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (e.target === w)
return [2, close()];
t = e.target.closest('button');
if (!t)
return [2];
if (t.hasAttribute('data-x'))
return [2, close()];
if (t.dataset.add) {
st.push({ k: t.dataset.add, n: 1 });
return [2, paint()];
}
if (t.dataset.del != null) {
st.splice(Number(t.dataset.del), 1);
return [2, paint()];
}
if (!t.hasAttribute('data-other')) return [3, 2];
return [4, g.GMTAsk.prompt('شو الناقص؟', { title: '🧩 ناقص آخر' })];
case 1:
v = _a.sent();
v = String(v || '').trim().slice(0, 40);
if (v && !st.some(function (x) { return x.k === v; }))
st.push({ k: v, n: 1 });
return [2, paint()];
case 2:
if (!t.hasAttribute('data-ok')) return [3, 6];
t.disabled = true;
_a.label = 3;
case 3:
_a.trys.push([3, 5, , 6]);
return [4, o.onSave(st)];
case 4:
_a.sent();
close();
return [3, 6];
case 5:
err_2 = _a.sent();
t.disabled = false;
say('ما انحفظ: ' + err_2.message, 'err');
return [3, 6];
case 6: return [2];
}
});
});
});
paint();
doc.body.appendChild(w);
}
function patchDev(s, patch, ev, au, onlyStatus) {
return __awaiter(this, void 0, void 0, function () {
var cur, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, api('GET', 'gmt_serials?id=eq.' + encodeURIComponent(s.id) + '&select=id,status,history')];
case 1:
cur = ((_a.sent()) || [])[0];
if (!cur)
throw new Error('السجلّ مو موجود');
if (onlyStatus && onlyStatus.indexOf(cur.status) < 0)
throw new Error('حالة الجهاز تغيّرت — حدّث الصفحة');
return [4, api('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(s.id) + '&status=eq.' + encodeURIComponent(cur.status), Object.assign({}, patch, { history: hist(cur).concat([Object.assign({ at: new Date().toISOString(), by: who() }, ev)]) }), 'return=representation')];
case 2:
r = _a.sent();
if (!Array.isArray(r) || !r.length)
throw new Error('ما انحفظ — حدّث الصفحة وجرّب');
Object.assign(s, patch, { history: r[0].history });
audit(Object.assign({ entityId: s.id, entityName: (s.product_name || '') + ' · ' + s.code }, au));
return [2, s];
}
});
});
}
function mountMissing(el, o) {
return __awaiter(this, void 0, void 0, function () {
function reload() {
return __awaiter(this, void 0, void 0, function () {
var mine, a, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
mine = admin() ? '' : '&branch_key=eq.' + encodeURIComponent(sess().branch_key || '-');
return [4, Promise.all([branches(), pages('gmt_serials?missing=not.is.null&status=in.(in_stock,returned)' + mine + '&select=' + SCOLS + '&order=product_name.asc,id.asc')])];
case 1:
a = _a.sent();
a[0].forEach(function (b) { br[b.key] = b.name; });
L = a[1].filter(function (s) { return parseMissing(s.missing).length; });
paint();
return [3, 3];
case 2:
e_3 = _a.sent();
root.innerHTML = empty('تعذّر التحميل: ' + esc(e_3.message));
return [3, 3];
case 3: return [2];
}
});
});
}
function paint() {
var c = {};
L.forEach(function (s) { parseMissing(s.missing).forEach(function (x) { c[x.k] = (c[x.k] || 0) + x.n; }); });
if (kind && !c[kind])
kind = '';
var V = L.filter(function (s) { return !kind || parseMissing(s.missing).some(function (x) { return x.k === kind; }); });
root.innerHTML = '<div class="gss-sum">🧩 <b>' + L.length + '</b> جهاز بالمخزون ناقصه شي</div>' + (L.length ? '<div class="gss-bar"><button type="button" class="gss-b' + (kind ? '' : ' on') + '" data-kind="">الكلّ</button>' + Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(function (k) { return '<button type="button" class="gss-b' + (kind === k ? ' on' : '') + '" data-kind="' + esc(k) + '">' + esc(k) + ' (' + c[k] + ')</button>'; }).join('') + '</div>' : '') +
(V.length ? V.map(function (s) { return '<div class="gss-c" data-gss-miss="' + esc(s.code) + '"><div class="gss-n">' + esc(s.product_name || '—') + '</div><div class="gss-m"><span dir="ltr">' + esc(s.code) + '</span>' + (s.branch_key ? ' · 🏪 ' + esc(br[s.branch_key] || s.branch_key) : '') + '</div><div class="gss-r"><span class="g"><span class="gss-p y">🧩 ' + esc(fmtMissing(s.missing)) + '</span></span><button type="button" class="gss-b" data-edit="' + esc(s.id) + '">✏️ عدّل</button><a class="gss-b" data-gss-dev="' + esc(s.code) + '" href="' + devLink(s.code) + '">🔎 بطاقته</a></div></div>'; }).join('') : empty('✅ ما في أجهزة ناقصها شي.<br><span class="gss-m">لتسجّل ناقص: افتح بطاقة الجهاز برقمه ⇐ «🧩 شو ناقصها».</span>'));
}
var L, br, kind, root;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
css();
return [4, deps()];
case 1:
_a.sent();
L = [], br = {}, kind = '';
el.innerHTML = '<div class="gss">' + empty('جارٍ التحميل…') + '</div>';
root = el.firstChild;
root.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t)
return; if (t.dataset.kind != null) {
kind = t.dataset.kind;
return paint();
} if (t.dataset.edit) {
var s = L.filter(function (x) { return String(x.id) === t.dataset.edit; })[0];
if (s)
missFor(s, reload);
} });
return [4, reload()];
case 2:
_a.sent();
return [2, { reload: reload }];
}
});
});
}
function missFor(s, done) { editMissing({ name: (s.product_name || '') + ' · ' + s.code, current: s.missing, onSave: function (l) {
return __awaiter(this, void 0, void 0, function () { var was, v; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
was = fmtMissing(s.missing), v = l.length ? JSON.stringify(l) : null;
return [4, patchDev(s, { missing: v }, { ev: 'missing', ref: l.length ? fmtMissing(l) : 'صارت كاملة' }, { action: 'serial_missing', field: 'missing', oldValue: was, newValue: fmtMissing(l) })];
case 1:
_a.sent();
say(l.length ? '🧩 انحفظت النواقص' : '✅ القطعة كاملة');
done();
return [2];
}
}); });
} }); }
function costInfo(s) {
return __awaiter(this, void 0, void 0, function () {
var a;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, Promise.all([
api('GET', 'gmt_serials?id=eq.' + encodeURIComponent(s.id) + '&select=purchase_cost,purchased_at,purchase_invoice_id,purchase_ref').then(function (r) { return (r || [])[0] || {}; }),
s.product_id ? api('GET', 'products?id=eq.' + encodeURIComponent(s.product_id) + '&select=cost_price').then(function (r) { return (r || [])[0] || {}; }).catch(function () { return {}; }) : {},
s.status === 'sold' && s.sale_invoice_id && s.product_id ? api('GET', 'gmt_serials?sale_invoice_id=eq.' + encodeURIComponent(s.sale_invoice_id) + '&product_id=eq.' + encodeURIComponent(s.product_id) + '&status=eq.sold&select=purchase_cost').catch(function () { return []; }) : []
])];
case 1:
a = _a.sent();
return [2, { cost: a[0].purchase_cost == null ? null : Number(a[0].purchase_cost), at: a[0].purchased_at, inv: a[0].purchase_invoice_id, ref: a[0].purchase_ref, avg: Number(a[1].cost_price) > 0 ? Number(a[1].cost_price) : null, sold: avgOf(a[2]) }];
}
});
});
}
function isAvg(s) { var e = hist(s).filter(function (h) { return h && (h.ev === 'purchase_received' || h.ev === 'purchase_linked' || h.ev === 'cost'); }).pop(); return !!(e && e.avg); }
function avgOf(rows) { var v = (rows || []).map(function (r) { return r.purchase_cost; }).filter(function (c) { return c != null && Number(c) > 0; }).map(Number); return { n: v.length, all: (rows || []).length, avg: v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10000) / 10000 : null }; }
function diffTxt(real, avg) { var d = Math.round((real - avg) * 100) / 100; return Math.abs(d) < 0.01 ? 'متل المتوسط' : d > 0 ? 'أغلى من المتوسط بـ' + money(d) : 'أرخص من المتوسط بـ' + money(-d); }
function mountCard(el, s, o) {
return __awaiter(this, void 0, void 0, function () {
function paint() {
return __awaiter(this, void 0, void 0, function () {
var ms, h, c, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
ms = fmtMissing(s.missing), h = '<div class="gss-r"><span class="g">🧩 النواقص: ' + (ms ? '<span class="gss-p y" data-gss-missing>' + esc(ms) + '</span>' : '<span class="gss-p o" data-gss-missing>كاملة</span>') + '</span>' + (s.status !== 'void' ? '<button type="button" class="gss-b" data-act="label">🏷️ اطبع ملصق</button>' : '') + (live && mine ? '<button type="button" class="gss-b" data-act="miss">🧩 شو ناقصها</button>' : '') + (live && A ? '<button type="button" class="gss-b" data-act="branch">🏪 غيّر الفرع</button><button type="button" class="gss-b" data-act="void" style="color:#b91c1c">🚫 الغِ الرقم</button>' : '') + '</div>';
if (!A) return [3, 5];
c = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, costInfo(s)];
case 2:
c = _a.sent();
return [3, 4];
case 3:
_2 = _a.sent();
return [3, 4];
case 4:
h += '<div class="gss-r" data-gss-cost><span class="g">' + (!c ? 'تعذّر قراءة الكلفة' : '💰 رأس مالها: ' + (c.cost == null ? '<b>مو مسجّل</b>' : '<b dir="ltr">$' + (Math.round(c.cost * 100) / 100).toFixed(2) + '</b>' + (isAvg(s) ? ' (متوسط الفاتورة)' : '')) + ' · 📅 تاريخ الشراء: <b>' + (c.at ? '<span dir="ltr">' + esc(day(c.at)) + '</span>' : 'غير معروف') + '</b>' + (c.ref ? ' · 🧾 ' + (c.inv != null ? '<a href="purchase.html?open=' + encodeURIComponent(c.inv) + '" target="_blank" rel="noopener">' + esc(c.ref) + '</a>' : esc(c.ref)) : '') +
(c.avg != null ? '<div class="gss-m" data-gss-avg>متوسط كلفة المنتج: ' + money(c.avg) + (c.cost != null ? ' — هالقطعة ' + diffTxt(c.cost, c.avg) : '') + '</div>' : '') +
(c.sold.all > 1 && c.sold.avg != null ? '<div class="gss-m" data-gss-sold-avg>متوسط كلفة قطع هالمنتج بنفس فاتورة البيع: ' + money(c.sold.avg) + ' (' + c.sold.n + ' من ' + c.sold.all + ')</div>' : '')) + '</span>' +
(s.status !== 'void' && c ? (c.inv == null && s.product_id ? '<button type="button" class="gss-b" data-act="link">🧾 اربطها بفاتورة شرائها</button>' : '') + '<button type="button" class="gss-b" data-act="cost">✏️ الكلفة والتاريخ</button>' : '') + '</div><div class="gss-m">🔒 الكلفة ظاهرة للأدمن بس — وتعديلها هون ما بيغيّر كلفة المنتج ولا الربح.</div>';
root.__c = c;
_a.label = 5;
case 5:
root.innerHTML = h;
return [2];
}
});
});
}
var live, mine, A, root, done;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
css();
return [4, deps()];
case 1:
_a.sent();
if (!s || !s.id)
return [2];
live = s.status === 'in_stock' || s.status === 'returned', mine = canBranch(s.branch_key), A = admin();
el.innerHTML = '<div class="gss" data-gss-card></div>';
root = el.firstChild;
done = function () {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, paint()];
case 1:
_a.sent();
if (o.onChange)
try {
o.onChange(s);
}
catch (_) { }
return [2];
}
}); });
};
root.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, act, bs, k, nm, was, why, c, v, nc, na, err_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = e.target.closest('[data-act]');
if (!t)
return [2];
act = t.dataset.act;
_a.label = 1;
case 1:
_a.trys.push([1, 16, , 17]);
if (!(act === 'label')) return [3, 3];
return [4, load1(['GMTDeviceLabel', "old/gmt-device-label.js?v=20261215b3051"])];
case 2:
_a.sent();
return [2, g.GMTDeviceLabel.open(s)];
case 3:
if (act === 'miss')
return [2, missFor(s, done)];
if (!(act === 'branch')) return [3, 7];
return [4, branches()];
case 4:
bs = (_a.sent()).filter(function (b) { return b.key !== s.branch_key; });
return [4, g.GMTAsk.choose('وين القطعة هلّق؟ (بيتغيّر مكان الرقم بس — كمّيات المخزون بتتغيّر من فاتورة النقل)', { title: '🏪 فرع الجهاز', choices: bs.map(function (b) { return { k: b.key, t: b.name }; }) })];
case 5:
k = _a.sent();
if (!k)
return [2];
nm = bs.filter(function (b) { return b.key === k; })[0].name, was = s.branch_key;
return [4, patchDev(s, { branch_key: k }, { ev: 'transfer', ref: nm }, { action: 'serial_branch', field: 'branch_key', oldValue: was, newValue: k }, ['in_stock', 'returned'])];
case 6:
_a.sent();
say('🏪 صار بـ' + nm);
return [2, done()];
case 7:
if (!(act === 'void')) return [3, 10];
return [4, g.GMTAsk.prompt('ليش بدّك تلغي هالرقم؟ (بيضلّ محفوظ «ملغى» وفيك تسجّله من جديد)', { title: '🚫 إلغاء رقم', suggest: ['انكتب غلط', 'لمنتج ثاني', 'القطعة مو موجودة'] })];
case 8:
why = _a.sent();
if (!why || !String(why).trim())
return [2];
return [4, patchDev(s, { status: 'void', void_reason: String(why).trim() }, { ev: 'void', ref: String(why).trim() }, { action: 'serial_void', reason: String(why).trim() }, ['in_stock', 'returned'])];
case 9:
_a.sent();
live = false;
say('🚫 انلغى الرقم');
return [2, done()];
case 10:
if (!(act === 'cost')) return [3, 13];
c = root.__c || {};
return [4, g.GMTAsk.form('كلفة هالقطعة بالذات وتاريخ شرائها — ما بتغيّر كلفة المنتج ولا الربح.', { title: '💰 الكلفة الفعلية', okText: 'حفظ', fields: [{ k: 'cost', label: 'كلفة القطعة $', type: 'number', value: c.cost == null ? '' : c.cost, dir: 'ltr', attrs: { step: 'any', min: '0', inputmode: 'decimal' } }, { k: 'at', label: 'تاريخ الشراء', type: 'date', value: day(c.at), dir: 'ltr' }],
submit: function (x) { var n = String(x.cost).trim(); if (n && !(Number(n) > 0))
return { error: 'الكلفة لازم تكون أكبر من صفر — أو اتركها فاضية إذا مو معروفة', field: 'cost' }; return null; } })];
case 11:
v = _a.sent();
if (!v)
return [2];
nc = String(v.cost).trim() ? Math.round(Number(v.cost) * 10000) / 10000 : null, na = v.at ? new Date(v.at).toISOString() : null;
return [4, patchDev(s, { purchase_cost: nc, purchased_at: na }, { ev: 'cost', ref: 'تعديل بيانات الشراء' }, { action: 'serial_cost', field: 'purchase_cost', oldValue: c.cost, newValue: nc })];
case 12:
_a.sent();
delete s.purchase_cost;
say('💰 انحفظت');
return [2, done()];
case 13:
if (!(act === 'link')) return [3, 15];
return [4, linkInvoice(s)];
case 14:
if (_a.sent())
return [2, done()];
_a.label = 15;
case 15: return [3, 17];
case 16:
err_3 = _a.sent();
say('ما انحفظ: ' + err_3.message, 'err');
return [3, 17];
case 17: return [2];
}
});
});
});
return [4, paint()];
case 2:
_a.sent();
return [2];
}
});
});
}
function invoicesFor(pid) {
return __awaiter(this, void 0, void 0, function () {
var R, L, used, a;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
R = g.GMTSerialReceive, L = [], used = {};
return [4, Promise.all([
api('GET', 'import_log?select=*&status=eq.arrived&items_snapshot=cs.' + encodeURIComponent(JSON.stringify([{ id: pid }])) + '&order=inv_date.desc.nullslast,created_at.desc&limit=300'),
api('GET', 'gmt_serials?product_id=eq.' + encodeURIComponent(pid) + '&status=neq.void&purchase_invoice_id=not.is.null&select=purchase_invoice_id')
])];
case 1:
a = _a.sent();
(a[1] || []).forEach(function (x) { used[x.purchase_invoice_id] = (used[x.purchase_invoice_id] || 0) + 1; });
(a[0] || []).forEach(function (inv) {
var ls = (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []).filter(function (l) { return l && String(l.id) === pid && Number(l.qty) > 0; }), q = ls.reduce(function (n, l) { return n + Number(l.qty); }, 0), u = used[inv.id] || 0;
if (u < q)
ls.forEach(function (l) { L.push({ inv: inv, line: l, q: q, u: u, left: q - u, cost: R.unitCost(inv, l) }); });
});
return [2, L];
}
});
});
}
function pickInv(msg, o) {
var p = g.GMTAsk.choose(msg, o), b = [].slice.call(doc.querySelectorAll('.gmtask-ov .gmtask-b')).pop(), r = b && b.parentNode;
if (r) {
r.style.cssText += ';display:flex;flex-direction:column;align-items:stretch';
[].forEach.call(r.children, function (x) { x.style.cssText += ';width:100%;flex:none'; });
}
if (r)
(o.choices || []).forEach(function (c, i) { var e = r.querySelectorAll('.gmtask-b')[i]; if (!c.num || !e)
return; var m = doc.createElement('small'); m.dir = 'ltr'; m.setAttribute('data-inv-num', c.num); m.style.cssText = 'display:block;font-size:11px;font-weight:600;opacity:.8'; m.textContent = c.num; e.appendChild(m); });
return p;
}
function invTxt(x) { return (globalThis.GMTPoName ? GMTPoName.of(x.inv) : (x.inv.inv_number || '#' + x.inv.id)) + ' · ' + (x.cost ? money(x.cost) : 'بلا كلفة') + ' · مربوط ' + x.u + '/' + x.q; }
function invNum(x) { return String(x.inv.inv_number || '#' + x.inv.id); }
function linkTo(s, x) {
return __awaiter(this, void 0, void 0, function () {
var R, line, p, ev;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
R = g.GMTSerialReceive, line = Object.assign({}, x.line);
return [4, R.boughtDates([line])];
case 1:
_a.sent();
p = { purchase_invoice_id: x.inv.id, purchase_ref: x.inv.inv_number || null, purchased_at: R.dayOf(x.inv, line) };
if (x.cost)
p.purchase_cost = x.cost;
ev = { ev: 'purchase_linked', ref: x.inv.inv_number || '' };
if (Number(x.line.qty) > 1)
ev.avg = true;
return [4, patchDev(s, p, ev, { action: 'serial_link', field: 'purchase_invoice_id', newValue: x.inv.inv_number || x.inv.id })];
case 2:
_a.sent();
delete s.purchase_cost;
return [2];
}
});
});
}
function linkInvoice(s) {
return __awaiter(this, void 0, void 0, function () {
var L, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, invoicesFor(String(s.product_id))];
case 1:
L = _a.sent();
if (!!L.length) return [3, 3];
return [4, g.GMTAsk.alert('ما لقينا فاتورة شراء واصلة فيها هالمنتج ولسّا إلها مكان. اكتب الكلفة والتاريخ بـ«✏️ الكلفة والتاريخ».', { title: '🧾 فاتورة الشراء' })];
case 2:
_a.sent();
return [2, false];
case 3: return [4, pickInv('من أيّ فاتورة هالقطعة؟', { title: '🧾 فاتورة الشراء', choices: L.slice(0, 8).map(function (x, i) { return { k: String(i), t: invTxt(x), num: invNum(x), pri: i === 0 ? 1 : 0 }; }) })];
case 4:
k = _a.sent();
if (k == null)
return [2, false];
return [4, linkTo(s, L[Number(k)])];
case 5:
_a.sent();
say('🧾 انربطت بـ' + (L[Number(k)].inv.inv_number || ''));
return [2, true];
}
});
});
}
function linkBatch(p, codes) {
return __awaiter(this, void 0, void 0, function () {
var q, done, pid, S, L, _a, ask, F, k, i, n, c;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
q = codes.map(function (c) { return '"' + String(c).replace(/["\\]/g, '') + '"'; }).join(','), done = 0, pid = String(p.id);
return [4, api('GET', 'gmt_serials?code=in.(' + encodeURIComponent(q) + ')&status=eq.in_stock&purchase_invoice_id=is.null&select=' + SCOLS)];
case 1:
S = (_b.sent()) || [];
if (!S.length) return [3, 3];
return [4, invoicesFor(pid)];
case 2:
_a = _b.sent();
return [3, 4];
case 3:
_a = [];
_b.label = 4;
case 4:
L = _a;
if (!L.length)
return [2, 0];
ask = function (msg, list, extra) { return pickInv(msg, { title: '🧾 فاتورة الشراء', cancelText: 'بعدين', choices: list.slice(0, 8).map(function (x, i) { return { k: String(i), t: invTxt(x), num: invNum(x), pri: i === 0 ? 1 : 0 }; }).concat(extra || []) }); };
if (!(S.length > 1)) return [3, 10];
F = L.filter(function (x) { return x.left >= S.length; });
if (!F.length) return [3, 10];
return [4, ask('«' + p.name + '»: من أيّ فاتورة شراء هالـ' + S.length + ' قطع؟', F, [{ k: 'each', t: '🔢 كلّ قطعة من فاتورة' }])];
case 5:
k = _b.sent();
if (k == null)
return [2, 0];
if (!(k !== 'each')) return [3, 10];
i = 0;
_b.label = 6;
case 6:
if (!(i < S.length)) return [3, 9];
return [4, linkTo(S[i], F[Number(k)])];
case 7:
_b.sent();
done++;
_b.label = 8;
case 8:
i++;
return [3, 6];
case 9:
say('🧾 انربط ' + done + ' رقم بـ' + (F[Number(k)].inv.inv_number || ''));
return [2, done];
case 10:
n = 0;
_b.label = 11;
case 11:
if (!(n < S.length)) return [3, 17];
if (!n) return [3, 13];
return [4, invoicesFor(pid)];
case 12:
L = _b.sent();
_b.label = 13;
case 13:
if (!L.length)
return [3, 17];
return [4, ask('«' + p.name + '»\nالقطعة ' + S[n].code + (S.length > 1 ? ' (' + (n + 1) + ' من ' + S.length + ')' : '') + ': من أيّ فاتورة شراء؟', L)];
case 14:
c = _b.sent();
if (c == null)
return [3, 17];
return [4, linkTo(S[n], L[Number(c)])];
case 15:
_b.sent();
done++;
_b.label = 16;
case 16:
n++;
return [3, 11];
case 17:
if (done)
say('🧾 انربط ' + done + ' من ' + S.length + ' بفواتير الشراء');
return [2, done];
}
});
});
}
function inPurchase(code) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!admin())
return [2, []];
return [4, api('GET', 'import_log?items_snapshot=cs.' + encodeURIComponent(JSON.stringify([{ serials: [{ code: code }] }])) + '&select=id,inv_number,inv_date,status,items_snapshot&limit=5')];
case 1:
r = (_a.sent()) || [];
return [2, r.map(function (v) { var l = (Array.isArray(v.items_snapshot) ? v.items_snapshot : []).filter(function (x) { return x && (x.serials || []).some(function (y) { return String(y && y.code || y) === code; }); })[0] || {}, y = (l.serials || []).filter(function (z) { return String(z && z.code || z) === code; })[0] || {}; return { id: v.id, ref: v.inv_number || '#' + v.id, status: v.status, name: l.name || '', at: day(y.at || l.bought_at || v.inv_date) }; })];
}
});
});
}
function saleCost(el, items) {
return __awaiter(this, void 0, void 0, function () {
var of, codes, by, q, L;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!el || !admin())
return [2];
return [4, deps()];
case 1:
_a.sent();
css();
of = function (it) { return g.GMTSerial.codesOf(it); }, codes = [];
(items || []).forEach(function (it) { codes = codes.concat(of(it)); });
if (!codes.length)
return [2];
by = {}, q = codes.map(function (c) { return '"' + String(c).replace(/["\\]/g, '') + '"'; }).join(',');
return [4, api('GET', 'gmt_serials?code=in.(' + encodeURIComponent(q) + ')&status=neq.void&select=code,purchase_cost,purchased_at')];
case 2:
((_a.sent()) || []).forEach(function (r) { by[r.code] = r; });
L = (items || []).map(function (it) { var c = of(it); if (!c.length)
return ''; var a = avgOf(c.map(function (x) { return by[x] || {}; })), inv = Number(it.cost_price) || 0; return '<div class="gss-r"><span class="g">' + esc(it.product_name || '') + '<div class="gss-m">' + (a.avg == null ? 'الكلفة الفعلية غير معروفة لهالقطع' : 'متوسط الكلفة الفعلية: <b>' + money(a.avg) + '</b> (' + a.n + ' من ' + c.length + ' قطعة)') + (inv > 0 ? ' · كلفة الفاتورة: <b>' + money(inv) + '</b>' : '') + '</div></span>' + c.map(function (x) { return '<a data-gwn-off class="gss-b" style="font-size:11px" href="' + devLink(x) + '" target="_blank" rel="noopener"><span dir="ltr">' + esc(x) + '</span>' + (by[x] && by[x].purchase_cost != null ? ' · ' + money(by[x].purchase_cost) : '') + '</a>'; }).join('') + '</div>'; }).join('');
el.innerHTML = '<div class="gss gss-c no-print" data-gss-sale><b style="font-size:12.5px">🔒 كلفة القطع بأرقامها (للأدمن — عرض فقط)</b>' + L + '</div>';
return [2];
}
});
});
}
g.GMTSerialStock = { addFor: addFor, mountNeed: mountNeed, mountMissing: mountMissing, mountProduct: mountProduct, mountCard: mountCard, saleCost: saleCost, linkBatch: linkBatch, inPurchase: inPurchase, findProducts: findProducts, coverage: coverage, parseMissing: parseMissing, fmtMissing: fmtMissing, avgOf: avgOf, editMissing: editMissing, admin: admin, canBranch: canBranch, ready: deps };
})(typeof window !== 'undefined' ? window : globalThis);
