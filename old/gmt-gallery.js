(function (global) {
'use strict';
if (global.GMTGallery)
return;
var doc = global.document, cat = null;
function storeDb() { return global.GMT_DB && global.GMT_DB.STORE && global.GMT_DB.STORE.url ? global.GMT_DB.STORE : null; }
function catalog() {
if (cat && Date.now() - cat.at < 60000)
return cat.p;
var D = storeDb();
if (!D)
return Promise.resolve([]);
var p = fetch(D.url + '/rest/v1/gmt_store?id=eq.1&select=products', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })
.then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { return (a && a[0] && Array.isArray(a[0].products)) ? a[0].products : []; })
.catch(function () { return []; });
cat = { at: Date.now(), p: p };
return p;
}
function findStore(prods, p) {
if (global.GMTSpecs && GMTSpecs._findStore)
return GMTSpecs._findStore(prods, p);
var m = /#product=([^&]+)/.exec(String(p.store_url || '')), sid = m ? decodeURIComponent(m[1]) : '', bc = String(p.barcode || '').trim();
var byBc = bc ? prods.filter(function (x) { return x && String(x.barcode || '').trim() === bc; }) : [];
return (sid && prods.filter(function (x) { return x && String(x.id) === sid; })[0]) ||
prods.filter(function (x) { return x && x.inv_id != null && String(x.inv_id) === String(p.id); })[0] || (byBc.length === 1 ? byBc[0] : null);
}
function uniq(a) { var seen = {}; return a.filter(function (u) { u = String(u || '').trim(); if (!u || seen[u])
return false; seen[u] = 1; return true; }); }
function boxImages(p) {
var D = global.GMT_DB && global.GMT_DB.MAIN, loc = global.location || {};
if (!p || !p.id || !D || !/\/inventory(\.html)?$/.test(String(loc.pathname || '')))
return Promise.resolve([]);
var had = p.image_meta && Array.isArray(p.image_meta.__box) ? p.image_meta.__box : [];
return fetch(D.url + '/rest/v1/products?id=eq.' + encodeURIComponent(p.id) + '&select=box:image_meta->__box', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })
.then(function (r) { return r.ok ? r.json() : []; })
.then(function (a) { return a && a[0] && Array.isArray(a[0].box) ? a[0].box : had; }, function () { return had; });
}
function imagesFor(p) {
var own = p && Array.isArray(p.images) && p.images.length ? p.images.concat(p.image_url || []) : (p && p.image_url ? [p.image_url] : []);
if (!p)
return Promise.resolve([]);
return Promise.all([catalog(), boxImages(p)]).then(function (got) {
var prods = got[0], sp = findStore(prods, p), si = sp ? [].concat(sp.image || [], sp.image_url || [], sp.images || []) : [];
var hid = Array.isArray(p.images_hidden) ? p.images_hidden.map(String) : [];
return uniq(own.concat(si.map(function (x) { return typeof x === 'string' ? x : (x && (x.url || x.src)) || ''; }).filter(function (u) { return hid.indexOf(String(u)) === -1; })).concat(got[1].filter(function (u) { return hid.indexOf(String(u)) === -1; })));
}, function () { return own; });
}
function css() {
if (doc.getElementById('gmt-gal-css'))
return;
var s = doc.createElement('style');
s.id = 'gmt-gal-css';
s.textContent =
"#gmt-gal{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483300;background:#0b0d11;display:flex;flex-direction:column;direction:rtl;font-family:Cairo,system-ui,sans-serif;color:#fff}" +
"#gmt-gal .gg-top{display:flex;align-items:center;gap:8px;padding:10px 12px}\n#gmt-gal .gg-top>*+*{margin-right:8px}#gmt-gal .gg-top b{flex:1;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
'#gmt-gal button{font:inherit;font-weight:900;color:#fff;background:rgba(255,255,255,.12);border:0;border-radius:12px;cursor:pointer}' +
'#gmt-gal .gg-x{width:40px;height:40px;font-size:18px}#gmt-gal .gg-n{font-size:12px;font-weight:800;opacity:.85}' +
'#gmt-gal .gg-stage{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;touch-action:pan-y}' +
'#gmt-gal .gg-stage img{max-width:100%;max-height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none;background:#fff;border-radius:6px}' +
'#gmt-gal .gg-nav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;font-size:22px}#gmt-gal .gg-prev{right:8px}#gmt-gal .gg-next{left:8px}' +
"#gmt-gal .gg-thumbs{display:flex;gap:6px;overflow-x:auto;padding:8px 10px calc(10px + env(safe-area-inset-bottom));scrollbar-width:none}\n#gmt-gal .gg-thumbs>*+*{margin-right:6px}" +
'#gmt-gal .gg-thumbs button{flex:0 0 auto;width:54px;height:54px;padding:0;overflow:hidden;border:2px solid transparent;background:#fff}#gmt-gal .gg-thumbs button.on{border-color:#D5001C}' +
'#gmt-gal .gg-thumbs img{width:100%;height:100%;object-fit:cover}' +
'.gmt-gal-in{position:relative;touch-action:pan-y}.gmt-gal-in>img{display:block}' +
".gmt-gal-in .gi-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:38px;height:38px;border-radius:50%;border:0;background:rgba(15,18,25,.62);color:#fff;font:900 20px/1 system-ui,sans-serif;cursor:pointer;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;place-items:center}\n@supports not (display:grid){.gmt-gal-in .gi-nav>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 0px);margin:calc(0px / 2) calc(0px / 2)}}" +
'.gmt-gal-in .gi-prev{right:8px}.gmt-gal-in .gi-next{left:8px}' +
'.gmt-gal-in .gi-n{position:absolute;bottom:8px;left:8px;z-index:3;background:rgba(15,18,25,.72);color:#fff;font:800 11.5px/1 Cairo,system-ui,sans-serif;padding:5px 9px;border-radius:999px;pointer-events:none;direction:rtl;unicode-bidi:isolate}' +
".gmt-gal-in .gi-dots{position:absolute;bottom:9px;right:50%;transform:translateX(50%);z-index:3;display:flex;gap:4px;pointer-events:none}\n.gmt-gal-in .gi-dots>*+*{margin-right:4px}.gmt-gal-in .gi-dots i{width:7px;height:7px;border-radius:50%;background:rgba(15,18,25,.28);box-shadow:0 0 0 1.5px rgba(255,255,255,.9)}.gmt-gal-in .gi-dots i.on{background:#D5001C}" +
'.gmt-gal-badge{position:absolute;bottom:8px;left:8px;background:rgba(15,18,25,.78);color:#fff;font:800 11px/1 Cairo,system-ui,sans-serif;padding:5px 8px;border-radius:999px;pointer-events:none;z-index:2}';
(doc.head || doc.documentElement).appendChild(s);
}
function open(urls, start, title) {
urls = uniq(urls || []);
if (!urls.length)
return null;
css();
var old = doc.getElementById('gmt-gal');
if (old)
old.remove();
var i = Math.max(0, Math.min(urls.length - 1, start || 0));
var root = doc.createElement('div');
root.id = 'gmt-gal';
root.setAttribute('role', 'dialog');
root.setAttribute('aria-modal', 'true');
root.setAttribute('data-keep-fab', '1');
root.innerHTML = '<div class="gg-top"><b></b><span class="gg-n"></span><button type="button" class="gg-x" aria-label="إغلاق">✕</button></div>' +
'<div class="gg-stage"><img alt="" class="gg-img"><button type="button" dir="ltr" class="gg-nav gg-prev" aria-label="السابقة">&#x203A;</button><button type="button" dir="ltr" class="gg-nav gg-next" aria-label="التالية">&#x2039;</button></div>' +
'<div class="gg-thumbs"></div>';
root.setAttribute('data-gmt-modal', '');
doc.body.appendChild(root);
root.querySelector('.gg-top b').textContent = title || '';
var stage = root.querySelector('.gg-stage'), img = stage.querySelector('.gg-img'), n = root.querySelector('.gg-n'), th = root.querySelector('.gg-thumbs');
var prev = root.querySelector('.gg-prev'), next = root.querySelector('.gg-next');
urls.forEach(function (u, k) { var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'صورة ' + (k + 1)); var t = doc.createElement('img'); t.src = u; t.alt = ''; t.loading = 'lazy'; b.appendChild(t); b.onclick = function () { show(k); }; th.appendChild(b); });
if (urls.length < 2) {
prev.style.display = next.style.display = 'none';
th.style.display = 'none';
}
function show(k) {
i = (k + urls.length) % urls.length;
var im2 = doc.createElement('img');
im2.className = 'gg-img';
im2.alt = (title || 'صورة') + ' ' + (i + 1);
im2.src = urls[i];
img.replaceWith(im2);
img = im2;
n.textContent = urls.length > 1 ? (i + 1) + ' من ' + urls.length : '';
[].forEach.call(th.children, function (b, j) { b.className = j === i ? 'on' : ''; if (j === i && b.scrollIntoView)
try {
b.scrollIntoView({ block: 'nearest', inline: 'center' });
}
catch (_) { } });
}
function close() { root.remove(); doc.removeEventListener('keydown', onKey, true); try {
doc.body.style.overflow = ov;
}
catch (_) { } }
function onKey(e) {
if (e.key === 'Escape') {
e.preventDefault();
close();
}
else if (e.key === 'ArrowLeft') {
e.preventDefault();
show(i + 1);
}
else if (e.key === 'ArrowRight') {
e.preventDefault();
show(i - 1);
}
}
var ov = doc.body.style.overflow;
doc.body.style.overflow = 'hidden';
doc.addEventListener('keydown', onKey, true);
root.querySelector('.gg-x').onclick = close;
prev.onclick = function () { show(i - 1); };
next.onclick = function () { show(i + 1); };
stage.addEventListener('click', function (e) { if (e.target === this)
close(); });
swipe(stage, function (d) { show(i + d); });
show(i);
return root;
}
function swipe(el, go) {
var sx = null, sy = 0;
el.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
el.addEventListener('touchend', function (e) {
if (sx == null)
return;
var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
sx = null;
if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
el.__swiped = Date.now();
go(dx < 0 ? 1 : -1);
}
});
}
function inline(el, p, title) {
if (!el || !p)
return Promise.resolve(0);
return imagesFor(p).then(function (u) {
if (!el.isConnected)
return u.length;
css();
var i = 0, old = el.querySelector('img');
var openAt = function () { if (Date.now() - (el.__swiped || 0) < 400)
return; open(u.length ? u : (p.image_url ? [p.image_url] : []), i, title || p.name || ''); };
if (old) {
old.removeAttribute('onclick');
old.onclick = openAt;
old.style.cursor = 'zoom-in';
}
if (u.length < 2)
return u.length;
el.classList.add('gmt-gal-in');
if (getComputedStyle(el).position === 'static')
el.style.position = 'relative';
var b0 = el.querySelector('.gmt-gal-badge');
if (b0)
b0.remove();
var prev = doc.createElement('button'), next = doc.createElement('button'), cnt = doc.createElement('span'), dots = doc.createElement('span');
prev.type = next.type = 'button';
prev.className = 'gi-nav gi-prev';
next.className = 'gi-nav gi-next';
prev.setAttribute('dir', 'ltr');
next.setAttribute('dir', 'ltr');
prev.setAttribute('aria-label', 'الصورة السابقة');
next.setAttribute('aria-label', 'الصورة التالية');
prev.innerHTML = '&#x203A;';
next.innerHTML = '&#x2039;';
cnt.className = 'gi-n';
dots.className = 'gi-dots';
if (u.length <= 10)
dots.innerHTML = u.map(function () { return '<i></i>'; }).join('');
el.appendChild(prev);
el.appendChild(next);
el.appendChild(cnt);
el.appendChild(dots);
var show = function (k) {
i = (k + u.length) % u.length;
var cur = el.querySelector('img'), im2 = doc.createElement('img');
if (cur) {
im2.className = cur.className;
im2.style.cssText = cur.style.cssText;
im2.alt = cur.alt;
}
im2.decoding = 'async';
im2.onclick = openAt;
im2.style.cursor = 'zoom-in';
im2.src = u[i];
if (cur)
cur.replaceWith(im2);
else
el.insertBefore(im2, el.firstChild);
cnt.textContent = (i + 1) + ' من ' + u.length;
[].forEach.call(dots.children, function (d, j) { d.className = j === i ? 'on' : ''; });
};
prev.onclick = function (e) { e.stopPropagation(); show(i - 1); };
next.onclick = function (e) { e.stopPropagation(); show(i + 1); };
swipe(el, function (d) { show(i + d); });
cnt.textContent = '1 من ' + u.length;
[].forEach.call(dots.children, function (d, j) { d.className = j === 0 ? 'on' : ''; });
el.__gal = { show: show, urls: u, at: function () { return i; } };
return u.length;
});
}
function openFor(p, title) { return imagesFor(p).then(function (u) { return open(u.length ? u : (p && p.image_url ? [p.image_url] : []), 0, title || (p && p.name) || ''); }); }
function badge(el, p) {
if (!el || !p)
return Promise.resolve(0);
return imagesFor(p).then(function (u) {
if (u.length < 2 || !el.isConnected)
return u.length;
css();
if (getComputedStyle(el).position === 'static')
el.style.position = 'relative';
var b = el.querySelector('.gmt-gal-badge') || doc.createElement('span');
b.className = 'gmt-gal-badge';
b.textContent = '🖼️ ' + u.length + ' صور';
el.appendChild(b);
return u.length;
});
}
global.GMTGallery = { open: open, openFor: openFor, imagesFor: imagesFor, badge: badge, inline: inline, _reset: function () { cat = null; } };
})(typeof window !== 'undefined' ? window : this);
