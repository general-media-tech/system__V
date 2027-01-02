(function (g) {
'use strict';
if (g.GMTGuidePhoto)
return;
var doc = g.document, MAX = 720, busy = null;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function local() {
if (g.GMTLensLocal)
return Promise.resolve(g.GMTLensLocal);
return busy = busy || new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = "old/gmt-lens-local.js?v=20261215b2141"; s.onload = function () { ok(g.GMTLensLocal); }; s.onerror = function () { busy = null; bad(new Error('net')); }; doc.head.appendChild(s); });
}
function shrink(src, w, h) { var k = Math.min(1, MAX / Math.max(w, h)), c = doc.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; }
function ofFile(f) { return new Promise(function (ok, bad) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { var c = shrink(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(u); ok(c); }; im.onerror = function () { URL.revokeObjectURL(u); bad(new Error('img')); }; im.src = u; }); }
function pick() {
return new Promise(function (ok) {
var i = doc.createElement('input'), done = false, fin = function (v) { if (done)
return; done = true; i.remove(); ok(v); };
i.type = 'file';
i.accept = 'image/*';
i.setAttribute('capture', 'environment');
i.setAttribute('data-guide-file', '');
i.style.display = 'none';
i.onchange = function () { var f = i.files && i.files[0]; if (!f)
return fin(null); ofFile(f).then(fin, function () { fin(null); }); };
i.addEventListener('cancel', function () { fin(null); });
doc.body.appendChild(i);
i.click();
});
}
function live() {
return new Promise(function (ok) {
var st = null, out = null, m = g.GMTModal.open({ title: 'صوّر المنتج', size: 'md', id: 'gmt-guide-cam', body: '<video playsinline muted style="width:100%;max-height:52vh;border-radius:12px;background:#0f1219"></video><p data-m role="status" style="margin:8px 0 0">حطّ القطعة قدّام الكاميرا.</p>',
footer: [{ text: 'صوّر', kind: 'primary', onClick: function () { if (!v.videoWidth)
return false; out = shrink(v, v.videoWidth, v.videoHeight); } }, { text: 'اختار صورة', kind: 'ghost', keepOpen: true, onClick: function () { pick().then(function (c) { if (c) {
out = c;
m.close();
} }); } }],
onClose: function () { if (st)
g.GMTCamera.stop(st); st = 'x'; ok(out); } }), v = m.body.querySelector('video');
g.GMTCamera.open({ hi: true, owner: 'guide' }).then(function (s) { if (st === 'x')
return g.GMTCamera.stop(s); st = s; v.srcObject = s; return v.play(); }).catch(function (e) { var x = m.body.querySelector('[data-m]'); if (x)
x.textContent = 'ما فتحت الكاميرا. اكبس «اختار صورة».'; console.warn('[guide]', e && e.message); });
});
}
function grab() { var t = false; try {
t = g.matchMedia('(pointer:coarse)').matches;
}
catch (_) { } return !t && g.GMTModal && g.GMTCamera && g.GMTCamera.supported() ? live() : pick(); }
function save(p, c, o) {
return __awaiter(this, void 0, void 0, function () {
var L, v, _1, _2, q, u;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
v = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, local()];
case 2:
L = _a.sent();
return [3, 4];
case 3:
_1 = _a.sent();
return [2, false];
case 4:
_a.trys.push([4, 6, , 7]);
return [4, Promise.race([L.embed(c, 'full'), new Promise(function (r) { setTimeout(function () { r(null); }, 20000); })])];
case 5:
v = _a.sent();
return [3, 7];
case 6:
_2 = _a.sent();
return [3, 7];
case 7:
q = .72, u = c.toDataURL('image/jpeg', q);
while (u.length > 160000 && q > .35) {
q -= .12;
u = c.toDataURL('image/jpeg', q);
}
return [2, L.addSample({ id: p.id, name: p.name }, v, { admin: true, by: o.by || null, source: o.source || 'صورة إرشادية', canvas: c, photo: u })];
}
});
});
}
function take(p, o) {
return __awaiter(this, void 0, void 0, function () {
var c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
return [4, grab()];
case 1:
c = _a.sent();
if (!c)
return [2, ''];
if (o.onBusy)
o.onBusy('عم احفظ الصورة…');
return [4, save(p, c, o)];
case 2: return [2, (_a.sent()) ? 'ok' : 'net'];
}
});
});
}
function list(pid) {
return __awaiter(this, void 0, void 0, function () {
var M, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
M = g.GMT_DB.MAIN;
return [4, fetch(M.url + '/rest/v1/gmt_lens_samples?select=id,photo_url,by_name,source,created_at&photo_url=not.is.null&product_id=eq.' + encodeURIComponent(pid) + '&order=id.desc&limit=8', { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } })];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 2: return [2, (_a.sent()).filter(function (x) { return /^data:image\/(jpeg|png|webp);base64,/.test(x.photo_url || ''); }).map(function (x) { return { id: x.id, photo: x.photo_url, by_name: x.by_name, source: x.source, created_at: x.created_at }; })];
}
});
});
}
function strip(host, pid, name) {
return __awaiter(this, void 0, void 0, function () {
var L, _3, d;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, list(pid)];
case 1:
L = _a.sent();
return [3, 3];
case 2:
_3 = _a.sent();
return [2, 0];
case 3:
if (!L.length || !host.isConnected)
return [2, L.length];
d = doc.createElement('div');
d.setAttribute('data-guide', '');
d.style.cssText = 'margin-top:12px';
d.innerHTML = '<b style="font-size:13px">صور إرشادية للموظّفين</b><div style="display:flex;gap:8px;overflow-x:auto;margin-top:6px">' + L.map(function (x, i) { return '<button type="button" data-g="' + i + '" aria-label="كبّر الصورة ' + (i + 1) + '" style="border:0;background:none;padding:0;cursor:pointer;flex:none"><img alt="" src="' + x.photo + '" style="width:76px;height:76px;object-fit:cover;border-radius:12px;display:block"></button>'; }).join('') + '</div>';
d.onclick = function (e) {
var b = e.target.closest('[data-g]');
if (!b)
return;
var x = L[+b.getAttribute('data-g')];
g.GMTModal.open({ title: name || 'صورة إرشادية', size: 'md', id: 'gmt-guide-view', body: '<img alt="صورة إرشادية" src="' + x.photo + '" style="width:100%;max-height:62vh;object-fit:contain;border-radius:12px;display:block"><p style="margin:8px 0 0;font-size:13px;color:#5b6472">' + esc([x.by_name, String(x.created_at || '').slice(0, 10), x.source].filter(Boolean).join(' · ')) + '</p>',
footer: [{ text: 'نزّل الصورة', kind: 'primary', keepOpen: true, onClick: function () { var a = doc.createElement('a'); a.href = x.photo; a.download = String(name || 'صورة').replace(/[\\/:*?"<>|]/g, ' ').trim() + '.jpg'; doc.body.appendChild(a); a.click(); a.remove(); } }, { text: 'رجوع', kind: 'ghost' }] });
};
host.appendChild(d);
return [2, L.length];
}
});
});
}
g.GMTGuidePhoto = { take: take, save: save, list: list, strip: strip };
})(window);
