(function (global) {
'use strict';
var LS = 'gmt_compat_kb_v1', TTL = 10 * 60 * 1000;
var S = { rows: [], idx: {}, at: 0, tried: 0, ver: 0 }, loading = null;
var COLS = 'id,uk,item_key,item,kind,fits,note,source_url,source_title,origin,product_id,product_name,created_by,created_at';
function db() {
var m = global.GMT_DB && global.GMT_DB.MAIN;
if (m && m.url && m.key)
return m;
try {
if (typeof CONFIG !== 'undefined' && CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY)
return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY };
}
catch (_) { }
return null;
}
function hdr(extra) { var d = db(), h = d ? { apikey: d.key, Authorization: 'Bearer ' + d.key } : {}; for (var k in (extra || {}))
h[k] = extra[k]; return h; }
function lat(s) {
return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
.replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
}
function once(f) { var M = new Map(); return function (t) { var k = String(t == null ? '' : t), r = M.get(k); if (r === undefined) {
if (M.size > 6000)
M.clear();
r = f(k);
M.set(k, r);
} return r; }; }
var fixCodesM = once(fixCodes_), codesOfM = once(codesOf_);
function fixCodes(t) { return fixCodesM(t); }
function kindOf(t) { return kindOfM(t); }
function codesOf(t) { return codesOfM(t).slice(); }
var kindOfM = once(function (t) {
t = fixCodes(t);
if (/تريغر|تريجر|ترغر|trigger|transmitter/i.test(t))
return 'trigger';
if (/قبض[ةه]|\bgrip\b|\bBG-?[A-Z]?\d/i.test(t))
return 'grip';
if (/شاحن|charger|\bLC-E\d|\bBC-[A-Z]/i.test(t))
return 'charger';
if (/بطاري|battery|\bLP-E\d|\bNP-[A-Z]{0,2}\d|\bEN-EL\d|\bBP-\d|\bNB-\d|\bDMW-BL/i.test(t))
return 'battery';
if (/هود|hood|\b(ET|EW|ES|HB|HS|LH)-\d/i.test(t))
return 'hood';
if (/غطا|اغطي|أغطي|\bcaps?\b/i.test(t))
return 'cap';
if (/فلتر|filter|\bCPL\b|\bUV\b|\bND\d*\b/i.test(t))
return 'filter';
if (/محو[ّ]?ل|adapter|adaptor|speed ?booster/i.test(t))
return 'adapter';
if (/فلاش|flash|speedlite|سبيد ?لايت/i.test(t))
return 'flash';
if (/مايك|ميكروفون|مايكروفون|microphone|\bmic\b|lavalier/i.test(t))
return 'mic';
return 'other';
});
var SUF = /^(II|III|IV|V|VI|PRO|MKII|MKIII|MKIV|C|N|NH)$/;
var UNIT = /^\d+(MM|CM|W|V|MAH|WH|K|G|KG|M|FPS|P|X|IN)$/;
function fixCodes_(t) {
return lat(t).replace(/[－–—‑]/g, '-').replace(/\b(ET|EW|ES|HB|LH|LP|LC|BG|NB|BP)\s*-?\s*(E?\d{1,3}[A-Z]{0,2})(?=lens|\b)/gi, function (m, a, c) { return a.toUpperCase() + '-' + c.toUpperCase() + ' '; })
.replace(/\b(LP|LC)-(\d)/gi, '$1-E$2')
.replace(/(^|\s)E(\d{1,2}(?:NH|N)?)(?=\s|$)/gi, function (m, sp, c) { return /بطاري|battery|شاحن|charger/i.test(t) ? sp + 'LP-E' + c.toUpperCase() : m; });
}
function codesOf_(t) {
t = fixCodes(t);
var tk = lat(t).toUpperCase().replace(/[‐-―]/g, '-').split(/[^A-Z0-9\-]+/).filter(Boolean), out = [];
for (var i = 0; i < tk.length; i++) {
var w = tk[i].replace(/^-+|-+$/g, ''), c = w.replace(/-/g, '');
if (c.length < 2 || c.length > 14 || !/[A-Z]/.test(c) || !/\d/.test(c) || UNIT.test(c))
continue;
var nx = (tk[i + 1] || '').replace(/-/g, '');
if (SUF.test(nx)) {
c += nx;
w += ' ' + tk[i + 1];
i++;
}
if (!out.some(function (o) { return o.k === c; }))
out.push({ k: c, w: w });
}
return out;
}
function diamOf(t) { var m = lat(t).match(/(\d{2,3})\s*(?:mm|مم|ملم|ملي)/i), n = m ? +m[1] : 0; return n >= 25 && n <= 150 ? n : 0; }
function textOf(p) { return p ? [p.name, p.name_en, p.model, p.short_name].filter(Boolean).join(' ') : ''; }
var ITEM = { cap: 'غطاء عدسة', filter: 'فلتر', hood: 'هود لولبي' };
function bayonet(codes) { return codes.some(function (c) { return /^(ET|EW|ES|HB|HS|LH|ALCSH)\d/.test(c.k); }); }
function keyOf(p) {
var t = textOf(p);
if (!t.trim())
return null;
var kind = kindOf(t), codes = codesOf(t), D = diamOf(t);
if (D && (kind === 'cap' || kind === 'filter' || (kind === 'hood' && !bayonet(codes))))
return { key: 'D' + D + ':' + kind, item: ITEM[kind] + ' ' + D + 'مم', kind: kind };
if (kind !== 'other' && codes.length)
return { key: codes[0].k, item: codes[0].w, kind: kind };
if (p.id != null && p.id !== '')
return { key: 'P:' + p.id, item: String(p.name || t).slice(0, 80), kind: kind };
return null;
}
function keysOf(p) {
var t = textOf(p), kind = kindOf(t), out = [], D = diamOf(t);
if (D && ITEM[kind])
out.push('D' + D + ':' + kind);
if (kind !== 'other')
codesOf(t).forEach(function (c) { out.push(c.k); });
if (p && p.id != null && p.id !== '')
out.push('P:' + p.id);
return { kind: kind, keys: out };
}
var LENSES = [
['RF 14-35mm f/4L IS USM', 77, 'EW-83P'], ['RF 15-35mm f/2.8L IS USM', 82, 'EW-88F'], ['RF 15-30mm f/4.5-6.3 IS STM', 67, ''],
['RF 16mm f/2.8 STM', 43, 'EW-65C'], ['RF 24mm f/1.8 Macro IS STM', 52, 'EW-65B'], ['RF 28mm f/2.8 STM', 43, ''],
['RF 35mm f/1.8 Macro IS STM', 52, 'EW-52'], ['RF 50mm f/1.8 STM', 43, 'ES-65B'], ['RF 50mm f/1.2L USM', 77, 'ES-83'],
['RF 85mm f/2 Macro IS STM', 67, 'ET-77'], ['RF 85mm f/1.2L USM', 82, 'ET-89'], ['RF 100mm f/2.8L Macro IS USM', 67, 'ET-73C'],
['RF 135mm f/1.8L IS USM', 82, 'ET-88B'], ['RF 24-50mm f/4.5-6.3 IS STM', 58, ''], ['RF 24-70mm f/2.8L IS USM', 82, 'EW-88E'],
['RF 24-105mm f/4L IS USM', 77, 'EW-83N'], ['RF 24-105mm f/4-7.1 IS STM', 67, 'EW-73D'], ['RF 24-240mm f/4-6.3 IS USM', 72, 'EW-78F'],
['RF 28-70mm f/2L USM', 95, 'EW-103B'], ['RF 70-200mm f/2.8L IS USM', 77, 'ET-83F'], ['RF 70-200mm f/4L IS USM', 77, ''],
['RF 100-400mm f/5.6-8 IS USM', 67, 'ET-74B'], ['RF 100-500mm f/4.5-7.1L IS USM', 77, ''], ['RF 200-800mm f/6.3-9 IS USM', 95, ''],
['RF 600mm f/11 IS STM', 82, ''], ['RF 800mm f/11 IS STM', 95, ''],
['RF-S 18-45mm f/4.5-6.3 IS STM', 49, 'EW-53'], ['RF-S 18-150mm f/3.5-6.3 IS STM', 55, 'EW-60F'], ['RF-S 55-210mm f/5-7.1 IS STM', 55, 'ET-60B'],
['EF 16-35mm f/2.8L USM', 77, 'EW-83E'], ['EF 16-35mm f/2.8L II USM', 82, 'EW-88'], ['EF 16-35mm f/2.8L III USM', 82, 'EW-88D'],
['EF 16-35mm f/4L IS USM', 77, 'EW-82'], ['EF 17-40mm f/4L USM', 77, 'EW-83E'], ['EF 24mm f/1.4L II USM', 77, 'EW-83K'],
['EF 24mm f/2.8 IS USM', 58, 'EW-65 II'], ['EF 28mm f/2.8 IS USM', 58, 'EW-65 II'], ['EF 28mm f/1.8 USM', 58, 'EW-63 II'],
['EF 35mm f/1.4L II USM', 72, 'EW-77'], ['EF 35mm f/2 IS USM', 67, 'EW-72'], ['EF 40mm f/2.8 STM', 52, 'ES-52'],
['EF 50mm f/1.2L USM', 72, 'ES-78'], ['EF 50mm f/1.4 USM', 58, 'ES-71 II'], ['EF 50mm f/1.8 STM', 49, 'ES-68'], ['EF 50mm f/1.8 II', 52, 'ES-62'],
['EF 85mm f/1.2L II USM', 72, 'ES-79 II'], ['EF 85mm f/1.4L IS USM', 77, 'ET-83E'], ['EF 85mm f/1.8 USM', 58, 'ET-65 III'],
['EF 100mm f/2 USM', 58, 'ET-65 III'], ['EF 135mm f/2.8 Soft Focus', 52, 'ET-65 III'], ['EF 100-300mm f/4.5-5.6 USM', 58, 'ET-65 III'],
['EF 75-300mm f/4-5.6 III USM', 58, 'ET-60'], ['EF 75-300mm f/4-5.6 II', 58, 'ET-60'], ['EF-S 55-250mm f/4-5.6 IS', 58, 'ET-60'],
['EF 100mm f/2.8L Macro IS USM', 67, 'ET-73'], ['EF 100mm f/2.8 Macro USM', 58, 'ET-67'], ['EF 135mm f/2L USM', 72, 'ET-78 II'],
['EF 200mm f/2.8L II USM', 72, 'ET-83B II'],
['EF 24-70mm f/2.8L USM', 77, 'EW-83F'], ['EF 24-70mm f/2.8L II USM', 82, 'EW-88C'], ['EF 24-70mm f/4L IS USM', 77, 'EW-83L'],
['EF 24-105mm f/4L IS USM', 77, 'EW-83H'], ['EF 24-105mm f/4L IS II USM', 77, 'EW-83M'], ['EF 24-105mm f/3.5-5.6 IS STM', 77, 'EW-83M'],
['EF 28-300mm f/3.5-5.6L IS USM', 77, 'EW-83G'], ['EF 70-200mm f/2.8L USM', 77, 'ET-83II'], ['EF 70-200mm f/2.8L IS USM', 77, 'ET-86'],
['EF 70-200mm f/2.8L IS II USM', 77, 'ET-87'], ['EF 70-200mm f/2.8L IS III USM', 77, 'ET-87'], ['EF 70-200mm f/4L USM', 67, 'ET-74'],
['EF 70-200mm f/4L IS USM', 67, 'ET-74'], ['EF 70-200mm f/4L IS II USM', 72, 'ET-78B'], ['EF 70-300mm f/4-5.6 IS II USM', 67, 'ET-74B'],
['EF 70-300mm f/4-5.6L IS USM', 67, 'ET-73B'], ['EF 75-300mm f/4-5.6 III', 58, 'ET-60'], ['EF 100-400mm f/4.5-5.6L IS USM', 77, 'ET-83C'],
['EF 100-400mm f/4.5-5.6L IS II USM', 77, 'ET-83D'],
['EF-S 10-18mm f/4.5-5.6 IS STM', 67, 'EW-73C'], ['EF-S 10-22mm f/3.5-4.5 USM', 77, 'EW-83E'], ['EF-S 15-85mm f/3.5-5.6 IS USM', 72, 'EW-78E'],
['EF-S 17-55mm f/2.8 IS USM', 77, 'EW-83J'], ['EF-S 17-85mm f/4-5.6 IS USM', 67, 'EW-73B'], ['EF-S 18-55mm f/3.5-5.6 III', 58, 'EW-60C'],
['EF-S 18-55mm f/3.5-5.6 IS II', 58, 'EW-60C'], ['EF-S 18-55mm f/3.5-5.6 IS STM', 58, 'EW-63C'], ['EF-S 18-55mm f/4-5.6 IS STM', 58, 'EW-63C'],
['EF-S 18-135mm f/3.5-5.6 IS', 67, 'EW-73B'], ['EF-S 18-135mm f/3.5-5.6 IS STM', 67, 'EW-73B'], ['EF-S 18-135mm f/3.5-5.6 IS USM', 67, 'EW-73D'],
['EF-S 18-200mm f/3.5-5.6 IS', 72, 'EW-78D'], ['EF-S 24mm f/2.8 STM', 52, 'ES-52'], ['EF-S 55-250mm f/4-5.6 IS II', 58, 'ET-60'],
['EF-S 55-250mm f/4-5.6 IS STM', 58, 'ET-63'], ['EF-S 60mm f/2.8 Macro USM', 52, 'ET-67B'],
['EF-M 11-22mm f/4-5.6 IS STM', 55, 'EW-60E'], ['EF-M 15-45mm f/3.5-6.3 IS STM', 49, 'EW-53'], ['EF-M 18-55mm f/3.5-5.6 IS STM', 52, 'EW-54'],
['EF-M 18-150mm f/3.5-6.3 IS STM', 55, 'EW-60F'], ['EF-M 22mm f/2 STM', 43, 'EW-43'], ['EF-M 32mm f/1.4 STM', 43, ''], ['EF-M 55-200mm f/4.5-6.3 IS STM', 52, 'ET-54B']
];
var CAM_E6 = ['EOS 5D Mark II', 'EOS 5D Mark III', 'EOS 5D Mark IV', 'EOS 5DS', 'EOS 5DS R', 'EOS 6D', 'EOS 6D Mark II', 'EOS 7D', 'EOS 7D Mark II',
'EOS 60D', 'EOS 70D', 'EOS 80D', 'EOS 90D', 'EOS R', 'EOS Ra', 'EOS R5', 'EOS R6', 'EOS R6 Mark II', 'EOS R7'];
var CAM_E17 = ['EOS 750D', 'EOS 760D', 'EOS 77D', 'EOS 800D', 'EOS 200D', 'EOS 250D', 'EOS 850D', 'EOS M3', 'EOS M5', 'EOS M6', 'EOS M6 Mark II', 'EOS RP', 'EOS R8', 'EOS R10', 'EOS R50', 'EOS R100'];
var BAT = {
LPE6: CAM_E6, LPE6N: CAM_E6, LPE6NH: CAM_E6, LPE17: CAM_E17,
LPE10: ['EOS 1100D', 'EOS 1200D', 'EOS 1300D', 'EOS 2000D', 'EOS 4000D'],
LPE12: ['EOS M', 'EOS M2', 'EOS M10', 'EOS M50', 'EOS M50 Mark II', 'EOS M100', 'EOS M200', 'EOS 100D'],
LPE8: ['EOS 550D', 'EOS 600D', 'EOS 650D', 'EOS 700D'], LPE5: ['EOS 450D', 'EOS 500D', 'EOS 1000D'],
NB13L: ['PowerShot G7 X', 'PowerShot G7 X Mark II', 'PowerShot G7 X Mark III', 'PowerShot G5 X', 'PowerShot G5 X Mark II', 'PowerShot G9 X', 'PowerShot G9 X Mark II',
'PowerShot SX620 HS', 'PowerShot SX720 HS', 'PowerShot SX730 HS', 'PowerShot SX740 HS']
};
var CHARGER = { LCE6: 'LPE6', LCE6E: 'LPE6', LCE17: 'LPE17', LCE17E: 'LPE17', LCE10: 'LPE10', LCE10E: 'LPE10', LCE12: 'LPE12', LCE12E: 'LPE12', LCE8: 'LPE8', LCE8E: 'LPE8' };
var GRIP = { BGE14: ['EOS 70D', 'EOS 80D', 'EOS 90D'], BGE13: ['EOS 6D'], BGE21: ['EOS 6D Mark II'], BGE16: ['EOS 7D Mark II'], BGE11: ['EOS 5D Mark III', 'EOS 5DS', 'EOS 5DS R'],
BGE20: ['EOS 5D Mark IV'], BGE22: ['EOS R'], BGR10: ['EOS R5', 'EOS R6', 'EOS R6 Mark II'] };
function hk(c) { var k = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return HOOD_ALIAS[k] || k; }
var HOOD_ALIAS = { ET60II: 'ET60' };
function batOfCam(key) {
var k = hk(key);
if (!k)
return '';
for (var b in BAT)
if (BAT[b].some(function (c) { return hk(c.replace(/^EOS\s*/, '')) === k; }))
return b;
return '';
}
function lensTxt(l) { return 'Canon ' + l[0] + ' (' + l[1] + 'مم)'; }
function catalogLenses(D) {
var all = (global.allProducts || global.products || global.prods || []), out = [];
if (!Array.isArray(all))
return out;
all.forEach(function (q) {
if (!q || !q.name || kindOf(textOf(q)) !== 'other' || !/عدس|lens|\b(RF|EF|EF-S|EF-M|RF-S)\b/i.test(textOf(q) + ' ' + (q.category || '')))
return;
var sp = q.specs && typeof q.specs === 'object' ? q.specs : {}, hit = false;
Object.keys(sp).forEach(function (k) { if (!hit && /قطر|filter|فلتر/i.test(k) && new RegExp('(^|\\D)' + D + '(\\D|$)').test(lat(String(sp[k]))))
hit = true; });
if (!hit && new RegExp('[Øø⌀]\\s*' + D + '(\\D|$)').test(lat(q.name)))
hit = true;
if (hit)
out.push(String(q.name).replace(/\s+/g, ' ').trim().slice(0, 80) + ' (' + D + 'مم)');
});
return out;
}
function refFor(k) {
if (!k || !k.key)
return [];
var out = [], m = k.key.match(/^D(\d{2,3}):(cap|filter|hood)$/);
if (m) {
var D = +m[1];
LENSES.forEach(function (l) { if (l[1] === D)
out.push(lensTxt(l)); });
catalogLenses(D).forEach(function (x) { out.push(x); });
}
else if (k.kind === 'hood') {
LENSES.forEach(function (l) { if (l[2] && hk(l[2]) === hk(k.key))
out.push(lensTxt(l)); });
}
else if (k.kind === 'battery' && (BAT[hk(k.key)] || batOfCam(k.key))) {
var bk = BAT[hk(k.key)] ? hk(k.key) : batOfCam(k.key);
out = (bk !== hk(k.key) ? ['بطارية ' + bk.replace(/^LPE/, 'LP-E').replace(/^NB/, 'NB-')] : []).concat(BAT[bk].map(function (c) { return 'Canon ' + c; }));
}
else if (k.kind === 'charger' && CHARGER[hk(k.key)]) {
var b = CHARGER[hk(k.key)];
out = ['بطارية ' + b.replace(/^LPE/, 'LP-E')].concat(BAT[b].map(function (c) { return 'Canon ' + c; }));
}
else if (k.kind === 'grip' && GRIP[hk(k.key)]) {
out = GRIP[hk(k.key)].map(function (c) { return 'Canon ' + c; });
}
var seen = {};
return out.filter(function (x) { var z = x.toLowerCase(); if (seen[z])
return false; seen[z] = 1; return true; });
}
function index() { S.idx = {}; S.rows.forEach(function (r) { (S.idx[r.item_key] = S.idx[r.item_key] || []).push(r); }); S.ver++; }
function toCache() { try {
localStorage.setItem(LS, JSON.stringify({ at: S.at, rows: S.rows }));
}
catch (_) { } }
function notify() { try {
global.dispatchEvent(new CustomEvent('gmt-compat-kb', { detail: { n: S.rows.length } }));
}
catch (_) { } }
try {
var c0 = JSON.parse(localStorage.getItem(LS) || 'null');
if (c0 && Array.isArray(c0.rows)) {
S.rows = c0.rows;
S.at = c0.at || 0;
index();
}
}
catch (_) { }
var READY = 'gmt_compat_kb_ready';
function ready() {
try {
if (localStorage.getItem(READY) === '1')
return Promise.resolve(true);
}
catch (_) { }
if (S.rdy)
return S.rdy;
var d = db();
if (!d || typeof fetch !== 'function')
return Promise.resolve(false);
S.rdy = fetch(d.url + '/rest/v1/gmt_settings?key=eq.compat_kb_ready&select=value', { headers: hdr() })
.then(function (r) { return r.ok ? r.json() : []; })
.then(function (j) { var on = Array.isArray(j) && !!j[0] && String(j[0].value) === '1'; if (on) {
try {
localStorage.setItem(READY, '1');
}
catch (_) { }
} return on; })
.catch(function () { return false; });
S.rdy.then(function (on) { if (!on)
setTimeout(function () { S.rdy = null; }, TTL); });
return S.rdy;
}
function load(force) {
if (loading)
return loading;
if (!force && Date.now() - Math.max(S.at, S.tried) < TTL && (S.at || S.tried))
return Promise.resolve(S.rows);
var d = db();
if (!d || typeof fetch !== 'function')
return Promise.resolve(S.rows);
S.tried = Date.now();
loading = ready().then(function (on) { return on ? fetch(d.url + '/rest/v1/gmt_compat_kb?select=' + COLS + '&order=created_at.desc&limit=5000', { headers: hdr() }) : null; })
.then(function (r) { return r && r.ok ? r.json() : null; })
.then(function (j) { if (Array.isArray(j)) {
S.rows = j;
S.at = Date.now();
index();
toCache();
notify();
} return S.rows; })
.catch(function () { return S.rows; })
.then(function (x) { loading = null; return x; });
return loading;
}
var _PK = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
function fitsFor(p) {
if (!p || typeof p !== 'object')
return '';
if (!loading && Date.now() - Math.max(S.at, S.tried) > TTL)
load();
var sig = textOf(p) + '|' + p.id + '|' + S.ver, c = _PK && _PK.get(p);
if (c && c.sig === sig)
return c.v;
var kp = keysOf(p), seen = {}, list = [];
var k0 = keyOf(p);
(k0 && k0.key.slice(0, 2) !== 'P:' ? refFor(k0) : []).forEach(function (x) { if (!seen[x]) {
seen[x] = 1;
list.push(x);
} });
kp.keys.forEach(function (k) {
(S.idx[k] || []).forEach(function (r) { if ((k.slice(0, 2) === 'P:' || r.kind === kp.kind) && !seen[r.fits]) {
seen[r.fits] = 1;
list.push(r.fits);
} });
});
var v = list.join(' · ');
if (_PK)
_PK.set(p, { sig: sig, v: v });
return v;
}
function rowsFor(key, kind) { return (S.idx[key] || []).filter(function (r) { return !kind || r.kind === kind; }); }
function ukOf(key, fits) { return (key + '|' + String(fits).replace(/\s+/g, ' ').trim()).toLowerCase().slice(0, 320); }
function add(k, list, o) {
return __awaiter(this, void 0, void 0, function () {
var d, _a, by, seen, rows, r, j, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
o = o || {};
d = db();
_a = !d || !k || !k.key || !Array.isArray(list) || !list.length;
if (_a) return [3, 2];
return [4, ready()];
case 1:
_a = !(_b.sent());
_b.label = 2;
case 2:
if (_a)
return [2, 0];
by = '';
try {
by = localStorage.getItem('gmt_operator_name') || '';
}
catch (_) { }
seen = {}, rows = list.map(function (x) {
var f = String(typeof x === 'string' ? x : (x && x.fits) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
if (!f)
return null;
var u = ukOf(k.key, f);
if (seen[u] || S.rows.some(function (r) { return r.uk === u; }))
return null;
seen[u] = 1;
var src = (x && typeof x === 'object' && x.source_url) || o.source_url || '', st = (x && typeof x === 'object' && x.source_title) || o.source_title || '';
return { uk: u, item_key: k.key, item: String(k.item || k.key).slice(0, 80), kind: k.kind || 'other', fits: f,
note: String(o.note || '').slice(0, 300) || null, source_url: String(src).slice(0, 700) || null, source_title: String(st).slice(0, 200) || null,
origin: 'web', product_id: o.product_id != null && o.product_id !== '' ? String(o.product_id) : null,
product_name: String(o.product_name || '').slice(0, 200) || null, created_by: by || null };
}).filter(Boolean);
if (!rows.length)
return [2, 0];
return [4, fetch(d.url + '/rest/v1/gmt_compat_kb?on_conflict=uk', { method: 'POST', headers: hdr({ 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }), body: JSON.stringify(rows) })];
case 3:
r = _b.sent();
if (!r.ok)
return [2, 0];
j = [];
_b.label = 4;
case 4:
_b.trys.push([4, 6, , 7]);
return [4, r.json()];
case 5:
j = _b.sent();
return [3, 7];
case 6:
_1 = _b.sent();
return [3, 7];
case 7:
j = Array.isArray(j) ? j : [];
j.forEach(function (x) { if (x && !S.rows.some(function (y) { return y.uk === x.uk; }))
S.rows.unshift(x); });
index();
toCache();
notify();
return [2, j.length];
}
});
});
}
function remove(id) {
return __awaiter(this, void 0, void 0, function () {
var d, r, j, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d || id == null)
return [2, false];
return [4, fetch(d.url + '/rest/v1/gmt_compat_kb?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: hdr({ Prefer: 'return=representation' }) })];
case 1:
r = _a.sent();
if (!r.ok)
return [2, false];
j = [];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, r.json()];
case 3:
j = _a.sent();
return [3, 5];
case 4:
_2 = _a.sent();
return [3, 5];
case 5:
if (Array.isArray(j) && !j.length)
return [2, false];
S.rows = S.rows.filter(function (x) { return String(x.id) !== String(id); });
index();
toCache();
notify();
return [2, true];
}
});
});
}
var INTENT = [['charger', /^(شاحن|شواحن|charger|charge)$/], ['battery', /^(ب[طتجظ]ا?ر[يى][هةا]?|بطاري\S*|batter\S*|battr\S*|باتري)$/], ['hood', /^(هود|هوود|هودات|hood|hoods|حاجب)$/],
['cap', /^(غطا|غطاء|غطاي|غطايه|اغطيه|اغطية|cap|caps|كاب)$/], ['filter', /^(فلتر|فلاتر|filter|filters)$/], ['grip', /^(قبضه|قبضة|grip)$/]];
var INTENT_FILL = /^(عدسه|عدسة|لعدسه|لعدسة|للعدسه|العدسه|عدسات|lens|for|ل|لل|على|مع|تبع|حق|كاميرا|كمرا|كميرا|camera|canon|كانون|eos|ايوس|متوافق|يركب|يناسب|اصلي|كوبي|original|copy)$/;
function intentKind(w) { for (var i = 0; i < INTENT.length; i++)
if (INTENT[i][1].test(w))
return INTENT[i][0]; return ''; }
function camsOf(key) { var k = hk(key), out = []; for (var b in BAT)
BAT[b].forEach(function (c) { if (hk(c.replace(/^EOS\s*/, '')) === k && out.indexOf(c) < 0)
out.push(c); }); return out; }
function lensesOf(words) {
var foc = '', ap = '', mount = '', vars = [];
words.forEach(function (w, i) {
if (/^(stm|usm|is|ii|iii|l|macro|nano)$/.test(w)) {
vars.push(w.toUpperCase());
return;
}
var r = /^(\d{1,3})[-_](\d{2,3})(mm)?$/.exec(w);
if (r) {
foc = r[1] + '-' + r[2];
return;
}
if (/^\d{2,3}(mm)?$/.test(w) && !foc) {
var n = w.replace(/mm$/, ''), nx = words[i + 1] || '';
if (/^\d{2,3}(mm)?$/.test(nx) && +nx.replace(/mm$/, '') > +n)
foc = n + '-' + nx.replace(/mm$/, '');
else
foc = n;
return;
}
var a = /^f?\/?(\d\.\d|\d)$/.exec(w);
if (a && foc) {
ap = a[1];
return;
}
if (/^(rf|ef|efs|ef-s|rfs|rf-s|m|efm|ef-m)$/.test(w))
mount = w.replace(/-/g, '');
});
if (!foc)
return [];
return LENSES.filter(function (l) {
var nm = l[0], m = /^(RF-S|RF|EF-S|EF-M|EF)\s+([\d-]+)mm\s+f\/([\d.]+)/.exec(nm);
if (!m)
return false;
if (m[2] !== foc)
return false;
if (ap && m[3].split('-')[0] !== ap)
return false;
if (vars.length) {
var tk = nm.toUpperCase().replace(/(\d)L\b/g, '$1 L').split(/[\s\/]+/);
if (!vars.every(function (v) { return v === 'NANO' ? tk.indexOf('USM') >= 0 : tk.indexOf(v) >= 0; }))
return false;
}
if (mount) {
var mm = m[1].toLowerCase().replace(/-/g, '');
if (mount === 'm' || mount === 'efm' ? mm !== 'efm' : mount === 'ef' ? mm !== 'ef' : mm !== mount)
return false;
}
return true;
});
}
var ROM = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv', 5: 'v' };
function camWords(ws) {
var t = ' ' + ws.join(' ') + ' ';
t = t.replace(/ (?:ار|r) ?(?:بي|p) /g, ' rp ').replace(/ (?:ار|r) ?(\d{1,3}) ?(سي|c)? /g, function (_, n, c) { return ' r' + n + (c ? 'c' : '') + ' '; }).replace(/ (?:ام|m) ?(\d{1,3}) /g, ' m$1 ')
.replace(/ (\d{1,4}) ?(?:دي|د|d) /g, ' $1d ').replace(/ (?:مارك|مارك|mark|mk) ?([1-5]) /g, function (_, n) { return ' mark ' + ROM[n] + ' '; }).replace(/ مارك /g, ' mark ');
return t.trim().split(' ').filter(Boolean);
}
var _RC = {};
function resolve(q) {
q = String(q == null ? '' : q);
if (_RC[q] !== undefined)
return _RC[q];
var words = lat(q).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ء/g, '').replace(/(?:[\0-,:-@\[-\^`\{-\xA9\xAB-\xB1\xB4\xB6-\xB8\xBB\xBF\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u036F\u0375\u0378\u0379\u037E\u0380-\u0385\u0387\u038B\u038D\u03A2\u03F6\u0482-\u0489\u0530\u0557\u055A-\u055F\u0589\u058A\u058D-\u05CF\u05EB-\u05EE\u05F3-\u061F\u064B-\u065F\u066A-\u066D\u0670\u06D4\u06D6-\u06E4\u06E7-\u06ED\u06FD\u06FE\u0700-\u070F\u0711\u0730-\u074C\u07A6-\u07B0\u07B2-\u07BF\u07EB-\u07F3\u07F6-\u07F9\u07FB-\u07FF\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u083F\u0859-\u085F\u086B-\u086F\u0888\u0890-\u089F\u08CA-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0965\u0970\u0981-\u0984\u098D\u098E\u0991\u0992\u09A9\u09B1\u09B3-\u09B5\u09BA-\u09BC\u09BE-\u09CD\u09CF-\u09DB\u09DE\u09E2-\u09E5\u09F2\u09F3\u09FA\u09FB\u09FD-\u0A04\u0A0B-\u0A0E\u0A11\u0A12\u0A29\u0A31\u0A34\u0A37\u0A3A-\u0A58\u0A5D\u0A5F-\u0A65\u0A70\u0A71\u0A75-\u0A84\u0A8E\u0A92\u0AA9\u0AB1\u0AB4\u0ABA-\u0ABC\u0ABE-\u0ACF\u0AD1-\u0ADF\u0AE2-\u0AE5\u0AF0-\u0AF8\u0AFA-\u0B04\u0B0D\u0B0E\u0B11\u0B12\u0B29\u0B31\u0B34\u0B3A-\u0B3C\u0B3E-\u0B5B\u0B5E\u0B62-\u0B65\u0B70\u0B78-\u0B82\u0B84\u0B8B-\u0B8D\u0B91\u0B96-\u0B98\u0B9B\u0B9D\u0BA0-\u0BA2\u0BA5-\u0BA7\u0BAB-\u0BAD\u0BBA-\u0BCF\u0BD1-\u0BE5\u0BF3-\u0C04\u0C0D\u0C11\u0C29\u0C3A-\u0C3C\u0C3E-\u0C57\u0C5B\u0C5E\u0C5F\u0C62-\u0C65\u0C70-\u0C77\u0C7F\u0C81-\u0C84\u0C8D\u0C91\u0CA9\u0CB4\u0CBA-\u0CBC\u0CBE-\u0CDB\u0CDF\u0CE2-\u0CE5\u0CF0\u0CF3-\u0D03\u0D0D\u0D11\u0D3B\u0D3C\u0D3E-\u0D4D\u0D4F-\u0D53\u0D57\u0D62-\u0D65\u0D79\u0D80-\u0D84\u0D97-\u0D99\u0DB2\u0DBC\u0DBE\u0DBF\u0DC7-\u0DE5\u0DF0-\u0E00\u0E31\u0E34-\u0E3F\u0E47-\u0E4F\u0E5A-\u0E80\u0E83\u0E85\u0E8B\u0EA4\u0EA6\u0EB1\u0EB4-\u0EBC\u0EBE\u0EBF\u0EC5\u0EC7-\u0ECF\u0EDA\u0EDB\u0EE0-\u0EFF\u0F01-\u0F1F\u0F34-\u0F3F\u0F48\u0F6D-\u0F87\u0F8D-\u0FFF\u102B-\u103E\u104A-\u104F\u1056-\u1059\u105E-\u1060\u1062-\u1064\u1067-\u106D\u1071-\u1074\u1082-\u108D\u108F\u109A-\u109F\u10C6\u10C8-\u10CC\u10CE\u10CF\u10FB\u1249\u124E\u124F\u1257\u1259\u125E\u125F\u1289\u128E\u128F\u12B1\u12B6\u12B7\u12BF\u12C1\u12C6\u12C7\u12D7\u1311\u1316\u1317\u135B-\u1368\u137D-\u137F\u1390-\u139F\u13F6\u13F7\u13FE-\u1400\u166D\u166E\u1680\u169B-\u169F\u16EB-\u16ED\u16F9-\u16FF\u1712-\u171E\u1732-\u173F\u1752-\u175F\u176D\u1771-\u177F\u17B4-\u17D6\u17D8-\u17DB\u17DD-\u17DF\u17EA-\u17EF\u17FA-\u180F\u181A-\u181F\u1879-\u187F\u1885\u1886\u18A9\u18AB-\u18AF\u18F6-\u18FF\u191F-\u1945\u196E\u196F\u1975-\u197F\u19AC-\u19AF\u19CA-\u19CF\u19DB-\u19FF\u1A17-\u1A1F\u1A55-\u1A7F\u1A8A-\u1A8F\u1A9A-\u1AA6\u1AA8-\u1B04\u1B34-\u1B44\u1B4D-\u1B4F\u1B5A-\u1B82\u1BA1-\u1BAD\u1BE6-\u1BFF\u1C24-\u1C3F\u1C4A-\u1C4C\u1C7E\u1C7F\u1C8B-\u1C8F\u1CBB\u1CBC\u1CC0-\u1CE8\u1CED\u1CF4\u1CF7-\u1CF9\u1CFB-\u1CFF\u1DC0-\u1DFF\u1F16\u1F17\u1F1E\u1F1F\u1F46\u1F47\u1F4E\u1F4F\u1F58\u1F5A\u1F5C\u1F5E\u1F7E\u1F7F\u1FB5\u1FBD\u1FBF-\u1FC1\u1FC5\u1FCD-\u1FCF\u1FD4\u1FD5\u1FDC-\u1FDF\u1FED-\u1FF1\u1FF5\u1FFD-\u206F\u2072\u2073\u207A-\u207E\u208A-\u208E\u20A0-\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A-\u245F\u249C-\u24E9\u2500-\u2775\u2794-\u2BFF\u2CE5-\u2CEA\u2CEF-\u2CF1\u2CF4-\u2CFC\u2CFE\u2CFF\u2D26\u2D28-\u2D2C\u2D2E\u2D2F\u2D68-\u2D6E\u2D70-\u2D7F\u2D97-\u2D9F\u2DA7\u2DAF\u2DB7\u2DBF\u2DC7\u2DCF\u2DD7\u2DDF-\u2E2E\u2E30-\u3004\u3008-\u3020\u302A-\u3030\u3036\u3037\u303D-\u3040\u3097-\u309C\u30A0\u30FB\u3100-\u3104\u3130\u318F-\u3191\u3196-\u319F\u31C0-\u31EF\u3200-\u321F\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA48D-\uA4CF\uA4FE\uA4FF\uA60D-\uA60F\uA62C-\uA63F\uA66F-\uA67E\uA69E\uA69F\uA6F0-\uA716\uA720\uA721\uA789\uA78A\uA7DE-\uA7E1\uA7E3-\uA7F0\uA802\uA806\uA80B\uA823-\uA82F\uA836-\uA83F\uA874-\uA881\uA8B4-\uA8CF\uA8DA-\uA8F1\uA8F8-\uA8FA\uA8FC\uA8FF\uA926-\uA92F\uA947-\uA95F\uA97D-\uA983\uA9B3-\uA9CE\uA9DA-\uA9DF\uA9E5\uA9FF\uAA29-\uAA3F\uAA43\uAA4C-\uAA4F\uAA5A-\uAA5F\uAA77-\uAA79\uAA7B-\uAA7D\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAC3-\uAADA\uAADE\uAADF\uAAEB-\uAAF1\uAAF5-\uAB00\uAB07\uAB08\uAB0F\uAB10\uAB17-\uAB1F\uAB27\uAB2F\uAB5B\uAB6A\uAB6B\uAB6E\uAB6F\uABE3-\uABEF\uABFA-\uABFF\uD7A4-\uD7AF\uD7C7-\uD7CA\uD7FC-\uD7FF\uE000-\uF8FF\uFA6E\uFA6F\uFADA-\uFAFF\uFB07-\uFB12\uFB18-\uFB1C\uFB1E\uFB29\uFB37\uFB3D\uFB3F\uFB42\uFB45\uFBB2-\uFBD2\uFD3E-\uFD4F\uFD90\uFD91\uFDC8-\uFDEF\uFDFC-\uFE6F\uFE75\uFEFD-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65\uFFBF-\uFFC1\uFFC8\uFFC9\uFFD0\uFFD1\uFFD8\uFFD9\uFFDD-\uFFFF]|\uD800[\uDC0C\uDC27\uDC3B\uDC3E\uDC4E\uDC4F\uDC5E-\uDC7F\uDCFB-\uDD06\uDD34-\uDD3F\uDD79-\uDD89\uDD8C-\uDE7F\uDE9D-\uDE9F\uDED1-\uDEE0\uDEFC-\uDEFF\uDF24-\uDF2C\uDF4B-\uDF4F\uDF76-\uDF7F\uDF9E\uDF9F\uDFC4-\uDFC7\uDFD0\uDFD6-\uDFFF]|\uD801[\uDC9E\uDC9F\uDCAA-\uDCAF\uDCD4-\uDCD7\uDCFC-\uDCFF\uDD28-\uDD2F\uDD64-\uDD6F\uDD7B\uDD8B\uDD93\uDD96\uDDA2\uDDB2\uDDBA\uDDBD-\uDDBF\uDDF4-\uDDFF\uDF37-\uDF3F\uDF56-\uDF5F\uDF68-\uDF7F\uDF86\uDFB1\uDFC0-\uDFFF]|\uD802[\uDC06\uDC07\uDC09\uDC36\uDC39-\uDC3B\uDC3D\uDC3E\uDC56\uDC57\uDC77\uDC78\uDC9F-\uDCA6\uDCB0-\uDCDF\uDCF3\uDCF6-\uDCFA\uDD1C-\uDD1F\uDD3A-\uDD3F\uDD5A-\uDD7F\uDDB8-\uDDBB\uDDD0\uDDD1\uDE01-\uDE0F\uDE14\uDE18\uDE36-\uDE3F\uDE49-\uDE5F\uDE7F\uDEA0-\uDEBF\uDEC8\uDEE5-\uDEEA\uDEF0-\uDEFF\uDF36-\uDF3F\uDF56\uDF57\uDF73-\uDF77\uDF92-\uDFA8\uDFB0-\uDFFF]|\uD803[\uDC49-\uDC7F\uDCB3-\uDCBF\uDCF3-\uDCF9\uDD24-\uDD2F\uDD3A-\uDD3F\uDD66-\uDD6E\uDD86-\uDE5F\uDE7F\uDEAA-\uDEAF\uDEB2-\uDEC1\uDEC8-\uDED8\uDEEF-\uDEFF\uDF28-\uDF2F\uDF46-\uDF50\uDF55-\uDF6F\uDF82-\uDFAF\uDFCC-\uDFDF\uDFF7-\uDFFF]|\uD804[\uDC00-\uDC02\uDC38-\uDC51\uDC70\uDC73\uDC74\uDC76-\uDC82\uDCB0-\uDCCF\uDCE9-\uDCEF\uDCFA-\uDD02\uDD27-\uDD35\uDD40-\uDD43\uDD45\uDD46\uDD48-\uDD4F\uDD73-\uDD75\uDD77-\uDD82\uDDB3-\uDDC0\uDDC5-\uDDCF\uDDDB\uDDDD-\uDDE0\uDDF5-\uDDFF\uDE12\uDE2C-\uDE3E\uDE41-\uDE7F\uDE87\uDE89\uDE8E\uDE9E\uDEA9-\uDEAF\uDEDF-\uDEEF\uDEFA-\uDF04\uDF0D\uDF0E\uDF11\uDF12\uDF29\uDF31\uDF34\uDF3A-\uDF3C\uDF3E-\uDF4F\uDF51-\uDF5C\uDF62-\uDF7F\uDF8A\uDF8C\uDF8D\uDF8F\uDFB6\uDFB8-\uDFD0\uDFD2\uDFD4-\uDFFF]|\uD805[\uDC35-\uDC46\uDC4B-\uDC4F\uDC5A-\uDC5E\uDC62-\uDC7F\uDCB0-\uDCC3\uDCC6\uDCC8-\uDCCF\uDCDA-\uDD7F\uDDAF-\uDDD7\uDDDC-\uDDFF\uDE30-\uDE43\uDE45-\uDE4F\uDE5A-\uDE7F\uDEAB-\uDEB7\uDEB9-\uDEBF\uDECA-\uDECF\uDEE4-\uDEFF\uDF1B-\uDF2F\uDF3C-\uDF3F\uDF47-\uDFFF]|\uD806[\uDC2C-\uDC9F\uDCF3-\uDCFE\uDD07\uDD08\uDD0A\uDD0B\uDD14\uDD17\uDD30-\uDD3E\uDD40\uDD42-\uDD4F\uDD5A-\uDD9F\uDDA8\uDDA9\uDDD1-\uDDE0\uDDE2\uDDE4-\uDDFF\uDE01-\uDE0A\uDE33-\uDE39\uDE3B-\uDE4F\uDE51-\uDE5B\uDE8A-\uDE9C\uDE9E-\uDEAF\uDEF9-\uDF09\uDF0B-\uDFBF\uDFE1-\uDFEF\uDFFA-\uDFFF]|\uD807[\uDC09\uDC2F-\uDC3F\uDC41-\uDC4F\uDC6D-\uDC71\uDC90-\uDCFF\uDD07\uDD0A\uDD31-\uDD45\uDD47-\uDD4F\uDD5A-\uDD5F\uDD66\uDD69\uDD8A-\uDD97\uDD99-\uDD9F\uDDAA-\uDDAF\uDDDC-\uDDDF\uDDEA-\uDDF0\uDDF2-\uDEDF\uDEF3-\uDF01\uDF03\uDF11\uDF34-\uDF4F\uDF5A-\uDFAF\uDFB1-\uDFBF\uDFD5-\uDFFF]|\uD808[\uDF9A-\uDFFF]|\uD809[\uDC70-\uDC74\uDD44-\uDD4F\uDE87-\uDFFF]|[\uD80A\uD812-\uD817\uD819\uD825-\uD82A\uD82D\uD82E\uD830-\uD832\uD836\uD83D\uD83F\uD87C\uD87D\uD87F\uD88E-\uD8B3\uD8C0-\uDBFF][\uDC00-\uDFFF]|\uD80B[\uDC00-\uDF8F\uDFF1-\uDFFF]|\uD80D[\uDC30-\uDC40\uDC47-\uDC5F]|\uD810[\uDFFB-\uDFFF]|\uD811[\uDE47-\uDFFF]|\uD818[\uDC00-\uDCFF\uDD1E-\uDD2F\uDD3A-\uDFFF]|\uD81A[\uDE39-\uDE3F\uDE5F\uDE6A-\uDE6F\uDEBF\uDECA-\uDECF\uDEEE-\uDEFF\uDF30-\uDF3F\uDF44-\uDF4F\uDF5A\uDF62\uDF78-\uDF7C\uDF90-\uDFFF]|\uD81B[\uDC00-\uDD3F\uDD6D-\uDD6F\uDD7A-\uDE3F\uDE97-\uDE9F\uDEB9\uDEBA\uDED4-\uDEFF\uDF4B-\uDF4F\uDF51-\uDF92\uDFA0-\uDFDF\uDFE2\uDFE4-\uDFF1\uDFF7-\uDFFF]|\uD823[\uDCDB-\uDCFE\uDD21-\uDD7F\uDDF3-\uDDFF]|\uD824[\uDD92-\uDD9F\uDDD3-\uDFFF]|\uD82B[\uDC00-\uDFEF\uDFF4\uDFFC\uDFFF]|\uD82C[\uDD29-\uDD31\uDD33-\uDD4F\uDD53\uDD54\uDD56-\uDD63\uDD69-\uDD6F\uDEFC-\uDFFF]|\uD82F[\uDC6B-\uDC6F\uDC7D-\uDC7F\uDC89-\uDC8F\uDC9A-\uDFFF]|\uD833[\uDC00-\uDCEF\uDCFA-\uDFFF]|\uD834[\uDC00-\uDEBF\uDED4-\uDEDF\uDEF4-\uDF5F\uDF79-\uDFFF]|\uD835[\uDC55\uDC9D\uDCA0\uDCA1\uDCA3\uDCA4\uDCA7\uDCA8\uDCAD\uDCBA\uDCBC\uDCC4\uDD06\uDD0B\uDD0C\uDD15\uDD1D\uDD3A\uDD3F\uDD45\uDD47-\uDD49\uDD51\uDEA7\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3\uDFCC\uDFCD]|\uD837[\uDC00-\uDEFF\uDF82-\uDF8F\uDF97-\uDFCC]|\uD838[\uDC00-\uDC2F\uDC6E-\uDCFF\uDD2D-\uDD36\uDD3E\uDD3F\uDD4A-\uDD4D\uDD4F-\uDE8F\uDEAE-\uDEBF\uDEEC-\uDEEF\uDEFA-\uDFFF]|\uD839[\uDC00-\uDCCF\uDCEC-\uDCEF\uDCFA-\uDDCF\uDDEE\uDDEF\uDDFB-\uDEBF\uDEDF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5-\uDEFD\uDF00-\uDFDF\uDFE7\uDFEC\uDFEF\uDFFF]|\uD83A[\uDCC5\uDCC6\uDCD0-\uDCFF\uDD44-\uDD4A\uDD4C-\uDD4F\uDD5A-\uDFFF]|\uD83B[\uDC00-\uDC70\uDCAC\uDCB0\uDCB5-\uDD00\uDD2E\uDD3E-\uDDFF\uDE04\uDE20\uDE23\uDE25\uDE26\uDE28\uDE33\uDE38\uDE3A\uDE3C-\uDE41\uDE43-\uDE46\uDE48\uDE4A\uDE4C\uDE50\uDE53\uDE55\uDE56\uDE58\uDE5A\uDE5C\uDE5E\uDE60\uDE63\uDE65\uDE66\uDE6B\uDE73\uDE78\uDE7D\uDE7F\uDE8A\uDE9C-\uDEA0\uDEA4\uDEAA\uDEBC-\uDFFF]|\uD83C[\uDC00-\uDCFF\uDD0D-\uDFFF]|\uD83E[\uDC00-\uDFEF\uDFFA-\uDFFF]|\uD869[\uDEE0-\uDEFF]|\uD86E\uDC1F|\uD873[\uDEAE\uDEAF]|\uD87A[\uDFE1-\uDFEF]|\uD87B[\uDE5E-\uDFFF]|\uD87E[\uDE1E-\uDFFF]|\uD884[\uDF4B-\uDF4F]|\uD88D[\uDC7A-\uDFFF]|\uD8BF[\uDC40-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF])+/g, ' ').trim().split(' ').filter(Boolean);
words = camWords(words);
var kind = '', rest = [];
words.forEach(function (w) { var k = intentKind(w); if (k && !kind)
kind = k;
else if (!INTENT_FILL.test(w))
rest.push(w); });
var out = null;
if (kind && rest.length) {
if (kind === 'battery' || kind === 'charger' || kind === 'grip') {
var cams = [], tried = rest.concat(rest.slice(1).map(function (w, i) { return rest[i] + w; }), rest.slice(2).map(function (w, i) { return rest[i] + rest[i + 1] + w; }));
tried.forEach(function (w) { camsOf(w).forEach(function (c) { if (cams.indexOf(c) < 0)
cams.push(c); }); });
cams.sort(function (a, b) { return b.length - a.length; });
if (cams.length) {
var bats = Object.keys(BAT).filter(function (b) { return cams.some(function (c) { return BAT[b].indexOf(c) >= 0; }); });
if (kind === 'grip') {
var gs = Object.keys(GRIP).filter(function (g) { return cams.some(function (c) { return GRIP[g].indexOf(c) >= 0; }); });
out = { kind: kind, codes: gs, diams: [], cams: cams, lenses: [], say: 'قبضة Canon ' + cams[0] + (gs.length ? ' ⇐ ' + gs.map(function (g) { return g.replace(/^BG/, 'BG-'); }).join(' / ') : '') };
}
else {
var chg = Object.keys(CHARGER).filter(function (c) { return bats.indexOf(CHARGER[c]) >= 0; });
var nice = function (b) { return b.replace(/^LPE/, 'LP-E').replace(/^LCE/, 'LC-E').replace(/^NB/, 'NB-'); };
out = { kind: kind, codes: kind === 'battery' ? bats : chg.concat(bats), diams: [], cams: cams, lenses: [],
say: (kind === 'battery' ? 'بطارية' : 'شاحن') + ' Canon ' + cams[0] + ' ⇐ ' + (kind === 'battery' ? bats.map(nice).join(' / ') : chg.filter(function (c) { return !/E$/.test(c); }).map(nice).join(' / ') + ' (لبطارية ' + bats.map(nice).join(' / ') + ')') };
}
}
}
else {
var ls = lensesOf(rest), STD = [37, 39, 43, 46, 49, 52, 55, 58, 62, 67, 72, 77, 82, 86, 95, 105];
var dd = rest.map(function (w) { var m = /^(\d{2,3})(mm|مم|ملم)?$/.exec(w); return m ? +m[1] : 0; }).filter(function (n) { return STD.indexOf(n) >= 0; });
if (!ls.length && dd.length && kind !== 'hood')
out = { kind: kind, codes: [], diams: dd, cams: [], lenses: [], say: (kind === 'cap' ? 'غطاء' : 'فلتر') + ' قطر ' + dd.join(' / ') + 'مم' };
else if (ls.length) {
var diams = [], hoods = [];
ls.forEach(function (l) { if (l[1] && diams.indexOf(l[1]) < 0)
diams.push(l[1]); if (l[2] && hoods.indexOf(hk(l[2])) < 0)
hoods.push(hk(l[2])); });
if (kind !== 'hood')
ls = ls.slice().sort(function (a, b) { return a[1] - b[1]; });
var by = ls.map(function (l) { return l[0] + ' ⇐ ' + (kind === 'hood' ? (l[2] || 'هود لولبي ' + l[1] + 'مم') : l[1] + 'مم'); });
out = { kind: kind, codes: kind === 'hood' ? hoods : [], diams: diams, cams: [], lenses: ls.map(function (l) { return l[0]; }),
say: (kind === 'hood' ? 'هود' : kind === 'cap' ? 'غطاء' : 'فلتر') + ' لعدسة ' + rest.join(' ') + ': ' + by.slice(0, 6).join(' · ') + (by.length > 6 ? ' …' : '') };
}
}
}
_RC[q] = out;
return out;
}
function intentHit(p, it) {
if (!p || !it)
return false;
var nm = [p.name, p.short_name, p.short].filter(Boolean).join(' '), k = kindOf(nm + ' ' + (p.group_name || ''));
if (kindOf(nm) !== 'other')
k = kindOf(nm);
if (k !== it.kind)
return false;
var pc = codesOf([nm, p.alt_names, p.model].filter(Boolean).join(' ')).map(function (c) { return hk(c.k); });
if (it.codes.some(function (c) { return pc.indexOf(c) >= 0; }))
return true;
if (it.diams.length && (it.kind === 'cap' || it.kind === 'filter' || it.kind === 'hood' && !bayonet(codesOf(nm)))) {
var d = diamOf(nm) || diamOf(String(p.alt_names || '').split(/[،,]/)[0]);
if (d && it.diams.indexOf(d) >= 0)
return true;
}
if (it.cams.length) {
var c = String(Array.isArray(p.compat) ? p.compat.join(' ') : p.compat || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
if (it.cams.some(function (x) { return new RegExp(x.toUpperCase().replace(/[^A-Z0-9]+/g, '') + '(?![0-9A-Z])').test(c); }))
return true;
}
return false;
}
global.GMTCompatKB = { load: load, ready: ready, rows: function () { return S.rows; }, keyOf: keyOf, keysOf: keysOf, kindOf: kindOf, codesOf: codesOf, diamOf: diamOf,
fitsFor: fitsFor, rowsFor: rowsFor, refFor: refFor, resolve: resolve, intentHit: intentHit, intentKind: intentKind, _lenses: LENSES, add: add, remove: remove,
batFam: function (name) { var cs = codesOf(name), i, k; for (i = 0; i < cs.length; i++) {
k = cs[i].k;
if (CHARGER[k])
return CHARGER[k];
if (/^LPE\d+/.test(k)) {
k = k.replace(/(NH|N)$/, '');
if (BAT[k])
return k;
}
} return ''; },
_cams: function () { var o = []; [BAT, GRIP].forEach(function (m) { for (var k in m)
m[k].forEach(function (c) { if (o.indexOf(c) < 0)
o.push(c); }); }); return o; } };
if (typeof setTimeout === 'function' && !global.GMT_COMPAT_NOLOAD)
setTimeout(function () { load(); }, 1200);
})(typeof window !== 'undefined' ? window : this);
