/* gmt-guidephoto.js — «صورة إرشادية» للمنتج (LNS-F47 · المالك seq 2636)
   الموظّف بيصوّر القطعة وقت الاستلام ⇐ العدسة بتتدرّب عليها ⇐ والموظّفين بيشوفوها وبينزّلوها جوّا النظام.
   ⛔ مو صورة منتج: ما بتنكتب بـimage_url ولا images ولا بأيّ رابط عامّ، فما بتوصل للمتجر ولا للموقع. محفوظة بصفّ عيّنة العدسة (gmt_lens_samples.photo_url) وما بيقراها غير هالملفّ.
   GMTGuidePhoto.take({id,name}, {by, source, onBusy}) ⇒ 'ok' | 'net' | '' (ما صوّر)  ·  .save(p, canvas, o)  ·  .list(pid) ⇒ [{photo, by_name, source, created_at}]  ·  .strip(host, pid, name) */
(function (g) {
  'use strict';
  if (g.GMTGuidePhoto) return;
  var doc = g.document, MAX = 720, busy = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function local() {
    if (g.GMTLensLocal) return Promise.resolve(g.GMTLensLocal);
    return busy = busy || new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'gmt-lens-local.js?v=20261215b1232'; s.onload = function () { ok(g.GMTLensLocal); }; s.onerror = function () { busy = null; bad(new Error('net')); }; doc.head.appendChild(s); });
  }
  function shrink(src, w, h) { var k = Math.min(1, MAX / Math.max(w, h)), c = doc.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; }
  function ofFile(f) { return new Promise(function (ok, bad) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { var c = shrink(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(u); ok(c); }; im.onerror = function () { URL.revokeObjectURL(u); bad(new Error('img')); }; im.src = u; }); }
  function pick() {
    return new Promise(function (ok) {
      var i = doc.createElement('input'), done = false, fin = function (v) { if (done) return; done = true; i.remove(); ok(v); };
      i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.setAttribute('data-guide-file', ''); i.style.display = 'none';
      i.onchange = function () { var f = i.files && i.files[0]; if (!f) return fin(null); ofFile(f).then(fin, function () { fin(null); }); }; i.addEventListener('cancel', function () { fin(null); });
      doc.body.appendChild(i); i.click();
    });
  }
  /* لابتوب: كاميرا حيّة، أو ملفّ إذا ما في كاميرا */
  function live() {
    return new Promise(function (ok) {
      var st = null, out = null, m = g.GMTModal.open({ title: 'صوّر المنتج', size: 'md', id: 'gmt-guide-cam', body: '<video playsinline muted style="width:100%;max-height:52vh;border-radius:12px;background:#0f1219"></video><p data-m role="status" style="margin:8px 0 0">حطّ القطعة قدّام الكاميرا.</p>',
        footer: [{ text: 'صوّر', kind: 'primary', onClick: function () { if (!v.videoWidth) return false; out = shrink(v, v.videoWidth, v.videoHeight); } }, { text: 'اختار صورة', kind: 'ghost', keepOpen: true, onClick: function () { pick().then(function (c) { if (c) { out = c; m.close(); } }); } }],
        onClose: function () { if (st) g.GMTCamera.stop(st); st = 'x'; ok(out); } }), v = m.body.querySelector('video');
      g.GMTCamera.open({ hi: true, owner: 'guide' }).then(function (s) { if (st === 'x') return g.GMTCamera.stop(s); st = s; v.srcObject = s; return v.play(); }).catch(function (e) { var x = m.body.querySelector('[data-m]'); if (x) x.textContent = 'ما فتحت الكاميرا. اكبس «اختار صورة».'; console.warn('[guide]', e && e.message); });
    });
  }
  function grab() { var t = false; try { t = g.matchMedia('(pointer:coarse)').matches; } catch (_) {} return !t && g.GMTModal && g.GMTCamera && g.GMTCamera.supported() ? live() : pick(); }
  async function save(p, c, o) {
    o = o || {}; var L, v = null; try { L = await local(); } catch (_) { return false; }
    /* بصمة الشكل ما طلعت (جهاز ضعيف) ⇒ الصورة بتنحفظ، وبصمتها بتنحسب بعدين من الصورة المصغّرة */
    try { v = await Promise.race([L.embed(c, 'full'), new Promise(function (r) { setTimeout(function () { r(null); }, 20000); })]); } catch (_) {}
    var q = .72, u = c.toDataURL('image/jpeg', q); while (u.length > 160000 && q > .35) { q -= .12; u = c.toDataURL('image/jpeg', q); }
    return L.addSample({ id: p.id, name: p.name }, v, { admin: true, by: o.by || null, source: o.source || 'صورة إرشادية', canvas: c, photo: u });
  }
  async function take(p, o) {
    o = o || {}; var c = await grab(); if (!c) return '';
    if (o.onBusy) o.onBusy('عم احفظ الصورة…'); return await save(p, c, o) ? 'ok' : 'net';
  }
  async function list(pid) {
    var M = g.GMT_DB.MAIN, r = await fetch(M.url + '/rest/v1/gmt_lens_samples?select=id,photo_url,by_name,source,created_at&photo_url=not.is.null&product_id=eq.' + encodeURIComponent(pid) + '&order=id.desc&limit=8', { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).filter(function (x) { return /^data:image\/(jpeg|png|webp);base64,/.test(x.photo_url || ''); }).map(function (x) { return { id: x.id, photo: x.photo_url, by_name: x.by_name, source: x.source, created_at: x.created_at }; });
  }
  async function strip(host, pid, name) {
    var L; try { L = await list(pid); } catch (_) { return 0; } if (!L.length || !host.isConnected) return L.length;
    var d = doc.createElement('div'); d.setAttribute('data-guide', ''); d.style.cssText = 'margin-top:12px'; d.innerHTML = '<b style="font-size:13px">صور إرشادية للموظّفين</b><div style="display:flex;gap:8px;overflow-x:auto;margin-top:6px">' + L.map(function (x, i) { return '<button type="button" data-g="' + i + '" aria-label="كبّر الصورة ' + (i + 1) + '" style="border:0;background:none;padding:0;cursor:pointer;flex:none"><img alt="" src="' + x.photo + '" style="width:76px;height:76px;object-fit:cover;border-radius:12px;display:block"></button>'; }).join('') + '</div>';
    d.onclick = function (e) {
      var b = e.target.closest('[data-g]'); if (!b) return; var x = L[+b.getAttribute('data-g')];
      g.GMTModal.open({ title: name || 'صورة إرشادية', size: 'md', id: 'gmt-guide-view', body: '<img alt="صورة إرشادية" src="' + x.photo + '" style="width:100%;max-height:62vh;object-fit:contain;border-radius:12px;display:block"><p style="margin:8px 0 0;font-size:13px;color:#5b6472">' + esc([x.by_name, String(x.created_at || '').slice(0, 10), x.source].filter(Boolean).join(' · ')) + '</p>',
        footer: [{ text: 'نزّل الصورة', kind: 'primary', keepOpen: true, onClick: function () { var a = doc.createElement('a'); a.href = x.photo; a.download = String(name || 'صورة').replace(/[\\/:*?"<>|]/g, ' ').trim() + '.jpg'; doc.body.appendChild(a); a.click(); a.remove(); } }, { text: 'رجوع', kind: 'ghost' }] });
    };
    host.appendChild(d); return L.length;
  }
  g.GMTGuidePhoto = { take: take, save: save, list: list, strip: strip };
})(window);
