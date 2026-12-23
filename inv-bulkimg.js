/* ═══════════════════════════════════════════════════════════════
   inv-bulkimg.js — «🖼️ وزّع الصور والروابط على المنتجات»
   (SH-D13b) تُحمَّل عند أوّل فتح للنافذة عبر GMTLazyLib.need('invbulkimg').
   (CAT-D04 · المالك B1556 «لما بحط روابط … اداة لحالها تنزل وترفع») — تلصق الروابط (صور أو صفحات منتجات) ⇐ بتنزل لحالها وبتنرفع لمخزننا عند الحفظ
   (CAT-D05 · المالك B1557 «اعمل لهم اقتصاص اذا بدهم … بحيث يكونوا اول صورة في الجرد واخر صورة في المتجر») — قصّ تلقائي/يدوي + المكان
   (CAT-F05) المنتجات اللي بلا صورة أو اللي معك أساميها بس ⇐ «🔎 صور من النت» ⇐ كبسة على الصورة المناسبة
   القاعدة: ما بينحفظ شي بلا «💾 احفظ»، والصورة القديمة ما بتنمسح (بتصير بعدها)، وكلّ سطر إله «↩️ تراجع».
   تعتمد على عموميّات صفحة الجرد: allProducts · sbFetch · sbUploadImg · imgName · renderAll · showToast · closeModal · invSnd ·
   والمشترك: GMTSuggest (المطابقة) · GMTEnrichQueue._imgBlob/_search (التنزيل والبحث) · GMTBrain.importProduct (صفحة منتج / معرفة المنتج من صورته) · GMTSpecs (المتجر).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const doc = document, ROWS = [];
  let seq = 0, busy = false, saving = false;
  const POS = [['fl', '⭐ أوّل صورة بالجرد وآخر صورة بالمتجر'], ['last', '➡️ آخر صورة بالتنين'], ['inv', '📦 أوّل صورة بالجرد بس']];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = id => allProducts.find(p => String(p.id) === String(id));
  const http = u => /^https?:\/\//i.test(String(u || ''));
  const errTxt = e => window.GMTApiErr ? GMTApiErr.say(e) : ((e && e.message) || String(e));
  const imgsOf = p => { const a = []; [p && p.image_url].concat(Array.isArray(p && p.images) ? p.images : []).forEach(u => { if (http(u) && a.indexOf(u) === -1) a.push(u); }); return a; };
  const hasImg = p => !!(p.image_url || (Array.isArray(p.images) && p.images.filter(Boolean).length));

  /* ── ① الصورة: فكّ · قصّ تلقائي (الهوامش الفاضية) · إخراج ── */
  function load(blob) {
    return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('الملفّ مو صورة سليمة')); }; im.src = u; });
  }
  /* بيقصّ بس لمّا الخلفية سادة (الزوايا الأربعة لون واحد) وفي هامش فاضي واضح — وإلّا الصورة بتبقى كاملة وأنت بتقصّها */
  function autoBox(im) {
    const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 240 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    if (w < 24 || h < 24) return null;
    const c = doc.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, n = 5, cs = [[0, 0], [w - n, 0], [0, h - n], [w - n, h - n]].map(([a, b]) => {
      const s = [0, 0, 0]; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const o = ((b + j) * w + a + i) * 4; s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; } return s.map(v => v / (n * n)); });
    const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    if (cs.some(a => cs.some(b => dist(a, b) > 22))) return null;
    const bg = [0, 1, 2].map(i => cs.reduce((s, a) => s + a[i], 0) / 4), col = new Array(w).fill(0), row = new Array(h).fill(0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4; if (dist([d[o], d[o + 1], d[o + 2]], bg) > 26) { col[i]++; row[j]++; } }
    const f = (a, m) => { let s = 0, e = a.length - 1; while (s < e && a[s] < m) s++; while (e > s && a[e] < m) e--; return [s, e + 1]; };
    const [x0, x1] = f(col, 2), [y0, y1] = f(row, 2), pw = Math.max(2, (x1 - x0) * .05), ph = Math.max(2, (y1 - y0) * .05);
    const X0 = Math.max(0, x0 - pw), Y0 = Math.max(0, y0 - ph), X1 = Math.min(w, x1 + pw), Y1 = Math.min(h, y1 + ph), ar = (X1 - X0) * (Y1 - Y0) / (w * h);
    if (ar > .9 || ar < .02) return null;
    return { x: X0 / w, y: Y0 / h, w: (X1 - X0) / w, h: (Y1 - Y0) / h };
  }
  function render(im, box, square, max) {
    const W = im.naturalWidth, H = im.naturalHeight, b = box || { x: 0, y: 0, w: 1, h: 1 };
    const sw = Math.max(1, Math.round(b.w * W)), sh = Math.max(1, Math.round(b.h * H)), k = Math.min(1, (max || 2000) / Math.max(sw, sh)), dw = Math.max(1, Math.round(sw * k)), dh = Math.max(1, Math.round(sh * k)), S = Math.max(dw, dh);
    const c = doc.createElement('canvas'); c.width = square ? S : dw; c.height = square ? S : dh; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    x.drawImage(im, b.x * W, b.y * H, sw, sh, square ? (S - dw) / 2 : 0, square ? (S - dh) / 2 : 0, dw, dh);
    return c;
  }
  const toBlob = c => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('تعذّر تجهيز الصورة')), 'image/jpeg', .9));
  async function setBlob(r, blob) {
    r.blob = blob; r.im = null; r.err = ''; r.cands = r.cands || [];
    try { r.im = await load(blob); r.auto = autoBox(r.im); r.box = r.auto; r.square = false; } catch (e) { r.err = errTxt(e); }
    r.st = r.err ? 'err' : 'ready'; preview(r);
  }
  function preview(r) { try { r.prev = r.im ? render(r.im, r.box, r.square, 220).toDataURL('image/jpeg', .8) : ''; } catch (_) { r.prev = ''; } }

  /* ── ② المنتج: من اسم الملفّ · النصّ جنب الرابط · الرابط نفسه ── */
  function cleanText(t) {
    try { t = decodeURIComponent(String(t || '')); } catch (_) { t = String(t || ''); }
    t = t.replace(/\.(jpe?g|png|webp|gif|heic|avif)$/i, '').replace(/[_+]+/g, ' ').replace(/-(?=[^\d]|\d{4,})/g, ' ');
    if (/^(img|dsc|image|photo|whatsapp|screenshot|pxl|received|صورة|download|unnamed)[\s\d\-().]*/i.test(t.trim())) t = t.trim().replace(/^(img|dsc|image|photo|whatsapp( image)?|screenshot|pxl|received|صورة|download|unnamed)[\s\d\-().at]*/i, '');
    return t.replace(/\s+/g, ' ').trim();
  }
  function match(text) {
    const q = cleanText(text); if (q.replace(/[^A-Za-z؀-ۿ0-9]/g, '').length < 3 || !window.GMTSuggest) return { sug: [], sure: null };
    const bc = (q.match(/\d{8,14}/g) || []).map(d => allProducts.find(p => String(p.barcode || '') === d || String(p.maker_barcode || '') === d)).filter(Boolean)[0];
    if (bc) return { sug: [bc], sure: bc };
    const s = GMTSuggest.suggest(q, allProducts, 4, .35), more = GMTSuggest.search ? GMTSuggest.search(q, allProducts, 4) : [];
    const sug = s.map(x => x.product).concat(more).filter((p, i, a) => p && a.findIndex(z => z.id === p.id) === i).slice(0, 4);
    const t = s[0], ok = t && !t.tie && (t.score >= .88 || (t.score >= .75 && (!s[1] || t.score - s[1].score >= .1)));
    return { sug, sure: ok ? t.product : null };
  }
  function add(o) { const r = Object.assign({ id: ++seq, st: 'wait', cands: [], sug: [], pos: 'fl', msg: '' }, o); if (r.text && !r.pid) { const m = match(r.text); r.sug = m.sug; if (m.sure) { r.pid = String(m.sure.id); r.guess = true; } } ROWS.push(r); return r; }

  /* ── ③ الروابط: كلّ سطر رابط (أو أكتر)، والاسم قبله أو بالسطر اللي فوقه · سطر اسم لحاله ⇐ منتج بدّه صورة ── */
  function parseLinks(txt) {
    const out = []; let head = '', used = true;
    String(txt || '').replace(/(https?:\/\/)/gi, ' $1').split(/\r?\n/).forEach(line => {
      const us = line.match(/https?:\/\/[^\s<>"'،]+/gi) || [], rest = line.replace(/https?:\/\/[^\s<>"'،]+/gi, ' ').replace(/^[\s\-–—•*:|،]+|[\s\-–—:|،]+$/g, '').replace(/\s+/g, ' ').trim();
      if (!us.length) { if (rest) { if (!used) out.push({ text: head }); head = rest; used = false; } return; }
      if (rest && !used) out.push({ text: head });
      us.forEach(u => out.push({ url: u.replace(/[).,;]+$/, ''), text: rest || head })); used = true; if (rest) head = '';   // الاسم بنفس السطر إله لحاله · والاسم بسطر فوق لكلّ الروابط اللي تحته
    });
    if (!used) out.push({ text: head });
    return out;
  }
  function slug(u) { try { const x = new URL(u), s = x.pathname.split('/').filter(Boolean).pop() || ''; return /[a-z؀-ۿ]{3,}/i.test(s) && !/^[a-f0-9_-]{16,}/i.test(s) ? s : ''; } catch (_) { return ''; } }
  function addLinks(txt) {
    const L = parseLinks(txt); let n = 0;
    L.forEach(l => {
      let u = l.url || ''; if (u && window.GMTUtil && GMTUtil.imgUrl) u = GMTUtil.imgUrl(u) || u;
      if (u && ROWS.some(r => r.src === u && r.st !== 'saved')) return;
      const r = add({ kind: u ? 'link' : 'name', src: u, name: l.text || '', text: l.text || (u ? slug(u) : ''), st: u ? 'wait' : 'pick' }); n++;
      if (!u) r.msg = '🔎 دوّر على صورة إله من النت، أو الصق رابطها تحت';
    });
    paint(); pump(); return n;
  }
  async function fetchRow(r) {
    r.st = 'load'; one(r); let blob = null;
    try { blob = window.GMTEnrichQueue && GMTEnrichQueue._imgBlob ? await GMTEnrichQueue._imgBlob(r.src) : await fetch(r.src).then(x => x.ok ? x.blob() : null); } catch (_) {}
    if (blob && blob.size) { await setBlob(r, blob); if (!r.err) { r.from = r.src; return one(r); } }
    if (/\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(r.src) || !(window.GMTBrain && GMTBrain.importProduct)) { r.st = 'err'; r.err = 'ما قدرت نزّل هالصورة — الموقع مانع التنزيل. احفظها عندك وارفعها من «📁 ملفّات»'; return one(r); }
    /* مو صورة ⇐ صفحة منتج: منطلّع صورها لتختار */
    r.msg = '📄 صفحة منتج — عم طلّع صورها…'; one(r);
    try {
      const pr = await GMTBrain.importProduct({ url: r.src, hint: r.name || '', complete: false }), list = (pr.images || []).concat(pr.image ? [pr.image] : []).filter(http);
      r.cands = list.filter((u, i) => list.indexOf(u) === i).slice(0, 12).map(u => ({ url: u, thumb: u }));
      if (!r.pid) { const m = match([pr.brand, pr.model, pr.name_en || pr.name].filter(Boolean).join(' ')); r.sug = m.sug; if (m.sure) { r.pid = String(m.sure.id); r.guess = true; } }
      r.st = 'pick'; r.msg = r.cands.length ? '📄 اختر الصورة المناسبة من صور الصفحة (' + r.cands.length + ')' : 'الصفحة ما عطت صور — افتح الصورة وانسخ عنوانها';
    } catch (e) { r.st = 'err'; r.err = 'الرابط مو صورة، وما قدرت طلّع صور الصفحة: ' + errTxt(e); }
    one(r);
  }
  async function pump() {
    if (busy) return; busy = true;
    try { for (;;) { const r = ROWS.find(x => x.st === 'wait'); if (!r) break; if (r.file) { r.st = 'load'; one(r); await setBlob(r, r.file); one(r); } else await fetchRow(r); } } finally { busy = false; count(); }
  }

  /* ── ④ صور من النت (منتج بلا صورة / اسم بس) · ومعرفة المنتج من صورته ── */
  async function webPics(r) {
    const p = r.pid && byId(r.pid), q = [p && p.brand && String(p.name || '').toLowerCase().indexOf(String(p.brand).toLowerCase()) < 0 ? p.brand : '', p ? p.name : r.name].filter(Boolean).join(' ').trim();
    if (!q) return note(r, 'اختر المنتج أوّلاً', 1);
    if (!(window.GMTEnrichQueue && GMTEnrichQueue._search)) return note(r, 'بحث الصور مو محمّل بهالصفحة', 1);
    note(r, '⏳ عم دوّر على صور «' + q + '»…');
    try {
      const j = await GMTEnrichQueue._search('images', q.slice(0, 120), 24);
      r.cands = ((j && j.images) || []).filter(x => x && http(x.url)).slice(0, 12).map(x => ({ url: x.url, thumb: http(x.thumb) ? x.thumb : x.url, title: x.title || '' }));
      if (!r.blob) r.st = 'pick'; note(r, r.cands.length ? '👆 اكبس على الصورة المناسبة' : 'ما طلع صور — جرّب «صور غوغل ↗» وانسخ عنوان الصورة', !r.cands.length);
    } catch (e) { note(r, e && e.code === 'no_keys' ? 'بحث الصور بدّه مفتاح Tavily المجاني (صفحة «تفعيل عقل النظام») — لحدّها استعمل «صور غوغل ↗»' : 'تعذّر البحث: ' + errTxt(e), 1); }
  }
  async function whoIs(r) {
    if (!r.blob || !(window.GMTBrain && GMTBrain.importProduct)) return note(r, 'عقل النظام مو مفعّل', 1);
    note(r, '⏳ عم يتعرّف على المنتج من صورته…');
    try {
      const pr = await GMTBrain.importProduct({ url: '', hint: r.name || '', file: r.blob, complete: false }), t = [pr.brand, pr.model, pr.name_en || pr.name].filter(Boolean).join(' '), m = match(t), m2 = pr.model ? match(pr.model) : m;
      r.sug = m2.sug.concat(m.sug).filter((p, i, a) => a.findIndex(z => z.id === p.id) === i).slice(0, 5);
      note(r, '🧠 يمكن يكون «' + t + '» — ' + (r.sug.length ? 'اختر منتجك من تحت' : 'ما لقيت متله عندك'), !r.sug.length);
    } catch (e) { note(r, 'ما عرفه: ' + errTxt(e), 1); }
  }
  function note(r, t, bad) { r.msg = t; r.bad = !!bad; one(r); }

  /* ── ⑤ الحفظ والتراجع ── */
  async function fresh(p) {
    const { data } = await sbFetch('GET', `/rest/v1/products?id=eq.${encodeURIComponent(p.id)}&select=id,image_url,images,image_meta`);
    return (Array.isArray(data) && data[0]) || p;
  }
  async function patchInv(p, patch) {
    const { data, error } = await sbFetch('PATCH', `/rest/v1/products?id=eq.${encodeURIComponent(p.id)}&select=id`, patch, { Prefer: 'return=representation' });
    if (error) throw new Error(error); if (!Array.isArray(data) || !data.length) throw new Error('ما انحفظ (ما في صلاحية أو المنتج انحذف)');
    Object.assign(p, patch);
  }
  function audit(p, action, reason, a, b) { try { if (window.GMTAudit && GMTAudit.log) GMTAudit.log({ action, entity: 'products', entityId: p.id, entityName: p.name || '', reason, oldValue: a || null, newValue: b || null }); } catch (_) {} }
  async function saveRow(r) {
    const p = byId(r.pid); if (!p) throw new Error('المنتج مو موجود');
    r.st = 'save'; one(r);
    const raw = !r.box && !r.square, file = raw ? r.blob : await toBlob(render(r.im, r.box, r.square)), ext = /png/.test(file.type) ? 'png' : /webp/.test(file.type) ? 'webp' : 'jpg';
    const up = await sbUploadImg('products/' + imgName(p.id, ext), new File([file], 'img.' + ext, { type: file.type || 'image/jpeg' })); if (!up || up.error || !up.url) throw new Error((up && up.error) || 'فشل الرفع');
    const url = up.url, cur = await fresh(p), list = imgsOf(cur), first = r.pos !== 'last' || !cur.image_url;
    let M = cur.image_meta; if (typeof M === 'string') { try { M = JSON.parse(M); } catch (_) { M = null; } } M = Object.assign({}, M && typeof M === 'object' && !Array.isArray(M) ? M : {});
    M[url] = r.from ? { k: 'ref', src: 'net', at: new Date().toISOString() } : { src: 'own', at: new Date().toISOString() };   // من النت ⇐ «مرجعية» بلوحة التصوير (بتضلّ بدها صورة فعلية)
    const patch = { images: first ? [url].concat(list) : list.concat([url]) }; if (first) patch.image_url = url; if ('image_meta' in cur) patch.image_meta = M;
    const undo = { image_url: cur.image_url || null, images: Array.isArray(cur.images) ? cur.images : null }; if ('image_meta' in cur) undo.image_meta = cur.image_meta || null;
    await patchInv(p, patch); r.url = url; r.undo = undo; r.stored = false;
    audit(p, 'photo_add', 'توزيع الصور: ' + (first ? 'أوّل صورة بالجرد' : 'آخر صورة'), undo.image_url, url);
    let st = '';
    if (r.pos !== 'inv' && window.GMTSpecs && GMTSpecs.addImageToStore) {
      try { const s = await GMTSpecs.addImageToStore(p, url); if (s && s.added) { r.stored = true; st = ' · 🛒 آخر صورة بالمتجر'; } else st = s ? ' · 🛒 المتجر عنده صورته' : ' · 🛒 مو مربوط بالمتجر — بالجرد بس'; }
      catch (e) { st = ' · ⚠️ المتجر ما تحدّث: ' + errTxt(e); }
    }
    r.st = 'saved'; r.bad = false; r.msg = '✅ ' + (first ? 'أوّل صورة بالجرد' : 'آخر صورة بالجرد') + st; one(r);
  }
  async function undoRow(r) {
    const p = byId(r.pid); if (!p || !r.undo) return;
    note(r, '⏳ عم رجّع اللي كان…');
    try {
      /* منشيل صورتنا بس من القائمة الحاليّة — مو منرجّع القائمة القديمة كلّها (كانت بتطيّر صورة تانية انحفظت لنفس المنتج بعدها) */
      const cur = await fresh(p), left = imgsOf(cur).filter(u => u !== r.url), back = { images: left.length || r.undo.images ? left : null, image_url: cur.image_url === r.url ? (left.indexOf(r.undo.image_url) >= 0 ? r.undo.image_url : left[0] || null) : cur.image_url || null };
      if (cur.image_meta && typeof cur.image_meta === 'object' && !Array.isArray(cur.image_meta)) { back.image_meta = Object.assign({}, cur.image_meta); delete back.image_meta[r.url]; if (!Object.keys(back.image_meta).length && !r.undo.image_meta) back.image_meta = null; }
      await patchInv(p, back); audit(p, 'photo_undo', 'توزيع الصور: تراجع', r.url, r.undo.image_url);
      if (r.stored && window.GMTSpecs && GMTSpecs.pushToStore) await GMTSpecs.pushToStore(p, { only: (sp, op) => op ? (op.v.image === r.url ? { __opt: { image: null } } : 'same') : (Array.isArray(sp.images) && sp.images.indexOf(r.url) !== -1 ? { images: sp.images.filter(u => u !== r.url) } : 'same') });
      r.undo = null; r.st = 'ready'; note(r, '↩️ رجع متل ما كان'); try { renderAll(); } catch (_) {}
    } catch (e) { note(r, 'تعذّر التراجع: ' + errTxt(e), 1); }
  }
  async function saveAll() {
    if (saving) return; const go = ROWS.filter(r => r.st === 'ready' && r.pid && r.im), left = ROWS.filter(r => r.st === 'ready' && !r.pid).length;
    if (!go.length) { showToast(left ? 'اختر المنتج لكلّ صورة أوّلاً' : 'ما في صور جاهزة للحفظ', 'warning'); return; }
    saving = true; count(); let ok = 0, bad = 0;
    for (const r of go) { try { await saveRow(r); ok++; } catch (e) { bad++; r.st = 'ready'; note(r, '❌ ما انحفظت: ' + errTxt(e), 1); } }
    saving = false; count(); try { renderAll(); } catch (_) {}
    if (ok) { try { invSnd('invPhoto'); } catch (_) {} }
    showToast('🖼️ انحفظت ' + ok + ' صورة' + (bad ? ' · تعذّر ' + bad : '') + (left ? ' · ' + left + ' بلا منتج بقيوا هون' : ''), ok ? 'success' : 'error');
  }

  /* ── ⑥ الواجهة (جوّا نافذة bulk-img-modal الموجودة) ── */
  const CSS = '#bulk-img-modal .ib-r{display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px;background:var(--surface2,#f8fafc);border:1px solid var(--border,#e2e8f0);border-radius:12px;padding:10px}' +
    '#bulk-img-modal .ib-pv{width:92px;height:92px;object-fit:contain;background:#fff;border:1px solid var(--border,#e2e8f0);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:26px}' +
    '#bulk-img-modal .ib-b{border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:9px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-block}' +
    '#bulk-img-modal .ib-b.on{background:#0f1219;color:#fff;border-color:#0f1219}#bulk-img-modal .ib-w{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}' +
    '#bulk-img-modal .ib-p{font-weight:900;font-size:13.5px;line-height:1.5;overflow-wrap:anywhere}#bulk-img-modal .ib-m{font-size:12px;color:var(--text2,#475569);margin-top:4px;overflow-wrap:anywhere;line-height:1.6}' +
    '#bulk-img-modal .ib-i{width:100%;box-sizing:border-box;border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:9px;padding:8px 10px;font:inherit;font-size:13px}' +
    '#bulk-img-modal .ib-c{width:74px;height:74px;padding:0;border:2px solid var(--border,#e2e8f0);border-radius:10px;background:#fff;overflow:hidden;cursor:pointer}#bulk-img-modal .ib-c img{width:100%;height:100%;object-fit:contain}' +
    '#bulk-img-modal .ib-cr{grid-column:1/-1;text-align:center}#bulk-img-modal .ib-cr canvas{max-width:100%;touch-action:none;border-radius:10px;border:1px solid var(--border,#cbd5e1);cursor:crosshair}' +
    '@media(max-width:480px){#bulk-img-modal .ib-r{grid-template-columns:72px minmax(0,1fr);padding:8px}#bulk-img-modal .ib-pv{width:72px;height:72px}}';
  const el = id => doc.getElementById(id);
  function shell() {
    const list = el('bulk-img-list'), drop = el('bulk-img-drop'), m = el('bulk-img-modal'); if (!m || m.dataset.ibReady === '1') return; m.dataset.ibReady = '1';
    if (!doc.getElementById('ib-css')) { const s = doc.createElement('style'); s.id = 'ib-css'; s.textContent = CSS; doc.head.appendChild(s); }
    const t = m.querySelector('.modal-title'); if (t) t.textContent = '🖼️ وزّع الصور والروابط على المنتجات';
    drop.style.padding = '16px'; const box = doc.createElement('div'); box.id = 'ib-links'; box.style.marginBottom = '12px';
    box.innerHTML = '<textarea class="ib-i" data-ib-links rows="3" placeholder="🔗 الصق روابط الصور أو صفحات المنتجات — كلّ رابط بسطر، واسم المنتج قبله إذا بتحبّ. بتنزل لحالها. أو اكتب أسامي منتجات بس، كلّ اسم بسطر"></textarea>' +
      '<div class="ib-w"><button type="button" class="ib-b on" data-ib-go>⬇️ نزّلهم</button><button type="button" class="ib-b" data-ib-none></button></div>';
    drop.after(box);
    const ta = box.querySelector('[data-ib-links]'), run = () => { const v = ta.value.trim(); if (!v) return showToast('الصق رابط أو اكتب اسم منتج', 'warning'); ta.value = ''; if (!addLinks(v)) showToast('هالروابط موجودة تحت', 'info'); };
    box.querySelector('[data-ib-go]').onclick = run;
    ta.addEventListener('paste', () => setTimeout(() => { if (/https?:\/\//i.test(ta.value)) run(); }, 30));
    box.querySelector('[data-ib-none]').onclick = () => {
      const L = allProducts.filter(p => p && !p._is_offer && !hasImg(p) && !ROWS.some(r => r.pid === String(p.id) && r.st !== 'saved')); if (!L.length) return showToast('كلّ المنتجات إلها صور', 'success');
      L.slice(0, 30).forEach(p => add({ kind: 'name', name: p.name, pid: String(p.id), st: 'pick', msg: 'بلا صورة — دوّر من النت أو الصق رابط' })); paint();
    };
    const lab = list.firstElementChild; if (lab) lab.textContent = 'راجع كلّ سطر: الصورة · المنتج · المكان — وبعدها احفظ:';
    el('bulk-img-rows').style.maxHeight = 'none';
    el('bulk-img-rows').addEventListener('click', onClick);
    el('bulk-img-rows').addEventListener('input', e => { if (e.target.matches('[data-ib-q]')) hits(e.target); });
    el('bulk-img-rows').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-ib-url]')) { e.preventDefault(); linkInto(e.target); } });
  }
  function count() {
    const n = ROWS.filter(r => r.st === 'ready' && r.pid && r.im).length, b = doc.querySelector('#bulk-img-footer .btn-primary'), none = doc.querySelector('[data-ib-none]');
    el('bulk-img-list').style.display = ROWS.length ? 'block' : 'none'; el('bulk-img-footer').style.display = ROWS.length ? 'flex' : 'none';
    if (b) { b.textContent = saving ? '⏳ عم احفظ…' : '💾 احفظ الكلّ (' + n + ')'; b.disabled = saving; }
    if (none) { const k = allProducts.filter(p => p && !p._is_offer && !hasImg(p)).length; none.textContent = '📷 منتجات بلا صورة (' + k + ')'; none.style.display = k ? '' : 'none'; }
  }
  const sbtn = (id, a, t, on) => `<button type="button" class="ib-b${on ? ' on' : ''}" data-ib-a="${a}">${t}</button>`;
  function rowHtml(r) {
    const p = r.pid && byId(r.pid), done = r.st === 'saved', wait = r.st === 'wait' || r.st === 'load' || r.st === 'save';
    let h = r.prev ? `<img class="ib-pv" alt="" data-gimg-allow="1" data-gimg-done="1" src="${r.prev}">` : `<div class="ib-pv">${wait ? '⏳' : r.st === 'err' ? '⚠️' : '📷'}</div>`;
    h += '<div style="min-width:0">';
    h += p ? `<div class="ib-p">${esc(p.name)}${r.guess && !done ? ' <span data-ib-guess style="color:#b45309;font-size:11.5px">· اقتراح، تأكّد منه</span>' : ''}</div><div class="ib-m">${esc(p.barcode || '')} · ${imgsOf(p).length ? 'عنده ' + imgsOf(p).length + ' صورة' : 'بلا صورة'}</div>` : `<div class="ib-p" style="color:#b91c1c">لمين هالصورة؟</div>${r.name ? `<div class="ib-m">${esc(r.name)}</div>` : ''}`;
    if (!done && (!p || r.pick)) h += `<input class="ib-i" style="margin-top:6px" type="search" data-ib-q placeholder="🔎 اسم المنتج أو الباركود"><div class="ib-w" data-ib-hits>${(r.sug || []).map(hitBtn).join('')}</div>`;
    if (r.err || r.msg) h += `<div class="ib-m" data-ib-msg style="${r.err || r.bad ? 'color:#b91c1c;font-weight:800' : ''}">${esc(r.err || r.msg)}</div>`;
    if (r.cands.length && !done) h += '<div class="ib-w">' + r.cands.map((c, i) => `<button type="button" class="ib-c" data-ib-cand="${i}" title="${esc(c.title || '')}"><img alt="" loading="lazy" data-gimg-allow="1" data-gimg-done="1" src="${esc(c.thumb)}" onerror="this.parentNode.remove()"></button>`).join('') + '</div>';
    if (!done && !wait) {
      if (r.im && p) h += '<div class="ib-w">' + POS.map(x => `<button type="button" class="ib-b${r.pos === x[0] ? ' on' : ''}" data-ib-pos="${x[0]}">${x[1]}</button>`).join('') + '</div>';
      h += '<div class="ib-w">' + (r.im ? sbtn(r.id, 'crop', '✂️ قصّ' + (r.box ? ' ✓' : '')) : '') + (p && !r.pick ? sbtn(r.id, 'pick', '🔁 غيّر المنتج') : '') + (r.blob && !p ? sbtn(r.id, 'who', '🧠 اعرفه من الصورة') : '') +
        (p || r.name ? sbtn(r.id, 'web', '🔎 صور من النت') + `<a class="ib-b" target="_blank" rel="noopener" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(p ? p.name : r.name)}">صور غوغل ↗</a>` : '') + sbtn(r.id, 'del', '✕ شيل السطر') + '</div>';
      if (!r.im) h += '<div class="ib-w" style="flex-wrap:nowrap"><input class="ib-i" dir="ltr" data-ib-url placeholder="https://… رابط الصورة">' + sbtn(r.id, 'url', '⬇️') + '</div>';
    }
    if (done && r.undo) h += '<div class="ib-w">' + sbtn(r.id, 'undo', '↩️ تراجع') + '</div>';
    return h + '</div>' + (r.crop && r.im && !done ? `<div class="ib-cr"><canvas data-ib-cv></canvas><div class="ib-m">اسحب على الصورة لتحدّد القطعة</div><div class="ib-w" style="justify-content:center">${r.auto ? sbtn(r.id, 'c-auto', '✨ تلقائي') : ''}${sbtn(r.id, 'c-full', 'كاملة بلا قصّ')}${sbtn(r.id, 'c-sq', '⬜ مربّعة بخلفية بيضا', r.square)}${sbtn(r.id, 'crop', '✓ تمام')}</div></div>` : '');
  }
  const hitBtn = p => `<button type="button" class="ib-b" data-ib-pid="${esc(p.id)}">${esc(p.name)}</button>`;
  function hits(inp) { const q = inp.value.trim(), box = inp.parentNode.querySelector('[data-ib-hits]'); box.innerHTML = !q ? '' : (GMTSuggest.search(q, allProducts, 8).map(hitBtn).join('') || '<span class="ib-m">ما في نتيجة</span>'); }
  function one(r) { const d = doc.querySelector(`#bulk-img-rows [data-ib-row="${r.id}"]`); if (d) { d.innerHTML = rowHtml(r); if (r.crop) cropper(r, d); } count(); }
  function paint() { const box = el('bulk-img-rows'); box.innerHTML = ''; ROWS.slice().reverse().forEach(r => { const d = doc.createElement('div'); d.className = 'ib-r'; d.setAttribute('data-ib-row', r.id); d.innerHTML = rowHtml(r); box.appendChild(d); if (r.crop) cropper(r, d); }); count(); }
  function cropper(r, d) {
    const cv = d.querySelector('[data-ib-cv]'); if (!cv || !r.im) return; const W = r.im.naturalWidth, H = r.im.naturalHeight, k = Math.min(1, Math.min(460, d.clientWidth - 24) / W, 420 / H); cv.width = Math.max(40, Math.round(W * k)); cv.height = Math.max(40, Math.round(H * k));
    const x = cv.getContext('2d'); let s = null, b = r.box;
    const draw = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(r.im, 0, 0, cv.width, cv.height); if (!b) return; const X = b.x * cv.width, Y = b.y * cv.height, w = b.w * cv.width, h = b.h * cv.height; x.fillStyle = 'rgba(15,18,25,.5)'; x.beginPath(); x.rect(0, 0, cv.width, cv.height); x.rect(X, Y, w, h); x.fill('evenodd'); x.strokeStyle = '#D5001C'; x.lineWidth = 2; x.strokeRect(X, Y, w, h); };
    const at = e => { const q = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - q.left) / q.width)), Math.min(1, Math.max(0, (e.clientY - q.top) / q.height))]; };
    cv.onpointerdown = e => { s = at(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); };
    cv.onpointermove = e => { if (!s) return; const p = at(e); b = { x: Math.min(s[0], p[0]), y: Math.min(s[1], p[1]), w: Math.abs(p[0] - s[0]), h: Math.abs(p[1] - s[1]) }; draw(); };
    cv.onpointerup = cv.onpointercancel = () => { if (!s) return; s = null; if (b && b.w * W >= 20 && b.h * H >= 20) { r.box = b; preview(r); const im = d.querySelector('img.ib-pv'); if (im) im.src = r.prev; } else { b = r.box; draw(); } };
    draw();
  }
  function linkInto(inp) { const r = rowOf(inp), u = (inp.value || '').trim(); if (!r) return; if (!http(u)) return note(r, 'الصق رابط بيبلّش بـ https', 1); r.src = window.GMTUtil && GMTUtil.imgUrl ? (GMTUtil.imgUrl(u) || u) : u; r.st = 'wait'; r.err = ''; r.msg = ''; pump(); }
  const rowOf = t => { const d = t.closest('[data-ib-row]'); return d && ROWS.find(r => String(r.id) === d.getAttribute('data-ib-row')); };
  function onClick(e) {
    const t = e.target.closest('button'); if (!t || saving) return; const r = rowOf(t); if (!r) return; const g = k => t.getAttribute(k);
    if (g('data-ib-pid')) { r.pid = g('data-ib-pid'); r.pick = r.guess = false; r.bad = false; if (/اختر منتجك|لقيت/.test(r.msg)) r.msg = ''; return one(r); }
    if (g('data-ib-pos')) { r.pos = g('data-ib-pos'); return one(r); }
    if (g('data-ib-cand') != null) { r.src = r.cands[+g('data-ib-cand')].url; r.st = 'wait'; r.err = r.msg = ''; r.bad = false; one(r); return pump(); }
    const a = g('data-ib-a');
    if (a === 'del') { ROWS.splice(ROWS.indexOf(r), 1); return paint(); }
    if (a === 'pick') { r.pick = true; one(r); const i = doc.querySelector(`[data-ib-row="${r.id}"] [data-ib-q]`); if (i) i.focus(); return; }
    if (a === 'web') return webPics(r); if (a === 'who') return whoIs(r); if (a === 'undo') return undoRow(r);
    if (a === 'url') return linkInto(t.parentNode.querySelector('[data-ib-url]'));
    if (a === 'crop') r.crop = !r.crop; else if (a === 'c-auto') r.box = r.auto; else if (a === 'c-full') { r.box = null; r.square = false; } else if (a === 'c-sq') r.square = !r.square;
    preview(r); one(r);
  }

  /* ── الأسماء العامّة (onclick بالـHTML) ── */
  function openBulkImgModal() {
    shell(); for (let i = ROWS.length - 1; i >= 0; i--) if (ROWS[i].st === 'saved') ROWS.splice(i, 1);   // اللي ما انحفظ بيضلّ مكانه
    el('bulk-img-input').value = ''; paint(); el('bulk-img-modal').style.display = 'flex';
  }
  function handleBulkImgSelect(files) {
    shell(); [].slice.call(files || []).forEach(f => { if (!/^image\//.test(f.type || 'image/')) return; if (ROWS.some(r => r.file && r.file.name === f.name && r.file.size === f.size && r.st !== 'saved')) return; add({ kind: 'file', file: f, name: f.name, text: f.name }); });
    try { el('bulk-img-input').value = ''; } catch (_) {}
    paint(); return pump();
  }
  window.openBulkImgModal = openBulkImgModal; window.handleBulkImgSelect = handleBulkImgSelect; window.saveBulkImages = saveAll;
  /* السحب والإفلات: العنصر موجود بالصفحة أصلاً، والوحدة تُحمَّل بعد DOMContentLoaded فنربطه فوراً */
  const drop = el('bulk-img-drop');
  if (drop && drop.dataset.invBulkBound !== '1') {
    drop.dataset.invBulkBound = '1';
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.style.borderColor = 'var(--red)'; });
    drop.addEventListener('dragleave', () => { drop.style.borderColor = 'var(--border)'; });
    drop.addEventListener('drop', e => { e.preventDefault(); drop.style.borderColor = 'var(--border)'; const u = e.dataTransfer.getData('text/uri-list') || ''; if (e.dataTransfer.files.length) handleBulkImgSelect(e.dataTransfer.files); else if (u) { shell(); addLinks(u); } });
  }
  window.GMTInvBulkImg = { rows: ROWS, addLinks, parseLinks, match, autoBox, cleanText };   /* علامة التحميل (probe بـGMTLazyLib) + للاختبار */
})();
