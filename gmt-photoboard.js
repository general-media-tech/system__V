/* (INV-D05 · المالك seq 993 «صورة تعريفية حقيقية لكل منتج … العلبة الأصلية كما يستلمها الموظف» · seq 994 «محرك الأرشيف البصري …
   المنتجات التي تحتاج إلى تصوير … لوحة متابعة التصوير … نسبة اكتمال الأرشيف البصري … يجب تخزين نوع كل صورة ومصدرها وتاريخها») —
   📸 لوحة التصوير: مكوّن واحد (الجرد اليوم · نقطة البيع لاحقاً):
   ① العدّادات = الفلاتر نفسها: بلا صورة · صور نت فقط · صورتنا بلا تصنيف · علبة فقط (بدها صورة فعلية) · مكتملة · وصلت بفاتورة وما تصوّرت · ونسبة الاكتمال
   ② لكلّ منتج: صورته الأساسية + كلّ صوره بنوعها ومصدرها (فعلية · علبة · ملصق · باركود · تفاصيل · محتويات · مرجعية)
   ③ 📸 صوّر/ارفع ⇐ تختار النوع ⇐ «اعتمدها أساسية» (ما بتتغيّر الأساسية لحالها — seq 993) ⇐ بتنضاف لصور المنتج + نوعها وتاريخها ومين ورقم الفاتورة
   ④ كبسة على أيّ صورة ⇐ تغيير نوعها أو اعتمادها أساسية · «✔️ تمّ تصويره» يدوي للمنتج اللي ما إله علبة
   ⑤ فلاتر: الفرع (اللي عنده كمّية) · القسم · الماركة · الفاتورة · بحث واحد · ⬇️ Excel · رجوع/Esc · كلّ تغيير بسطر بالسجلّ
   القاعدة (seq 994): الأساسية للجرد = صورة القطعة الفعلية اللي صوّرناها؛ العلبة/المرجعية مؤقّتاً مع توضيح نوعها.
   البيانات: products.image_meta = { "<url>": { k, src, at, by, inv }, "__done": { at, by } } (tools/sql/a1387_products_image_meta.sql)
   GMTPhotoBoard.open({ products, branches:[{key,name}], buyMap: async()=>m, buyOf:(p,m)=>tag, who:()=>name, onSaved:(p)=>{}, onOpenProduct:(p)=>{}, only: id })
   GMTPhotoBoard.statusOf(p) · kindOf(p, url) · needsPhoto(p) */
(function (global) {
  'use strict';
  var doc = global.document;
  var KINDS = [
    ['actual', 'القطعة الفعلية', '#15803d'], ['box', 'العلبة', '#b45309'], ['label', 'الملصق/الموديل', '#7c3aed'],
    ['barcode', 'الباركود', '#0f172a'], ['details', 'تفاصيل/منافذ', '#0369a1'], ['contents', 'المحتويات', '#0e7490'], ['ref', 'مرجعية (نت/شركة)', '#64748b']];
  var ST = [
    ['none', 'بلا صورة', '#dc2626'], ['ref', 'صور نت فقط', '#ea580c'], ['own', 'صورتنا بلا تصنيف', '#ca8a04'],
    ['box', 'علبة فقط — بدها صورة فعلية', '#b45309'], ['done', 'مكتملة', '#15803d']];
  function kName(k) { var f = KINDS.find(function (x) { return x[0] === k; }); return f ? f[1] : 'غير مصنّفة'; }
  function kColor(k) { var f = KINDS.find(function (x) { return x[0] === k; }); return f ? f[2] : '#a16207'; }
  function sName(s) { var f = ST.find(function (x) { return x[0] === s; }); return f ? f[1] : s; }
  function sColor(s) { var f = ST.find(function (x) { return x[0] === s; }); return f ? f[2] : '#475569'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function dt(s) { if (!s) return ''; var d = new Date(s); return isNaN(d) ? '' : d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }

  function meta(p) { var m = p && p.image_meta; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (_) { m = null; } } return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {}; }
  function urls(p) {
    var out = [], seen = {};
    [p && p.image_url].concat(Array.isArray(p && p.images) ? p.images : []).forEach(function (u) { u = String(u || '').trim(); if (!u || /^data:/.test(u) || seen[u]) return; seen[u] = 1; out.push(u); });
    return out;
  }
  /* مصدر الصورة من رابطها: صور الكتالوج (أمازون/النت) ⇐ مرجعية · المرفوعة من عنّا (الجرد/العدسة/الصور القديمة بالموقع) ⇐ «صورتنا» بلا نوع لحدّ ما تتصنّف */
  function isNet(u) { return /\/catalog\//.test(u) || !/(supabase\.co\/storage\/v1\/object\/public\/products-images\/|\/img\/p\/products\/)/.test(u); }
  function kindOf(p, u) { var m = meta(p)[u]; if (m && m.k) return m.k; return isNet(u) ? 'ref' : ''; }
  function srcOf(p, u) { var m = meta(p)[u]; if (m && m.src) return m.src; return isNet(u) ? 'net' : 'own'; }
  function statusOf(p) {
    var M = meta(p), us = urls(p);
    if (M.__done && M.__done.at) return 'done';
    if (!us.length) return 'none';
    var ks = us.map(function (u) { return kindOf(p, u); });
    if (ks.indexOf('actual') >= 0) return 'done';
    if (ks.indexOf('box') >= 0) return 'box';
    if (ks.indexOf('') >= 0) return 'own';
    return 'ref';
  }
  function needsPhoto(p) { return statusOf(p) !== 'done'; }

  function creds() { var M = (global.GMT_DB && GMT_DB.MAIN) || (global.GMTCreds && GMTCreds()) || {}; if (!M.url || !M.key) throw new Error('إعدادات القاعدة ما انحمّلت'); return M; }
  async function rest(method, path, body, extra) {
    var M = creds(), h = Object.assign({ apikey: M.key, Authorization: 'Bearer ' + M.key }, extra || {});
    if (body !== undefined) h['Content-Type'] = 'application/json';
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  async function upload(pid, file) {
    var M = creds();
    try { if (global.GMTImgShrink) file = await GMTImgShrink(file); } catch (_) {}
    var ext = (String(file.type || '').split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'jpg';
    var path = 'photos/' + String(pid).replace(/[^a-z0-9-]/gi, '') + '/' + Date.now() + '.' + ext;
    var r = await fetch(M.url + '/storage/v1/object/products-images/' + path, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'true' }, body: file });
    if (!r.ok) throw new Error('فشل رفع الصورة (HTTP ' + r.status + ')');
    return M.url + '/storage/v1/object/public/products-images/' + path;
  }
  function audit(action, p, reason, extra) {
    try { if (global.GMTAudit && GMTAudit.log) return GMTAudit.log(Object.assign({ action: action, entity: 'products', entityId: p.id, entityName: p.name || '', reason: reason }, extra || {})); } catch (_) {}
  }

  var S = null;
  function close() { var b = doc.getElementById('photo-board'); if (b) b.remove(); doc.removeEventListener('keydown', onKey, true); S = null; }
  function onKey(e) { if (e.key !== 'Escape' || !doc.getElementById('photo-board')) return; e.stopPropagation(); var ed = doc.querySelector('#photo-board [data-pb-edit]'); if (ed) { ed.remove(); return; } close(); }

  var CSS = '#photo-board{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:inherit}' +
    '#photo-board .pb-box{background:#fff;border-radius:16px;width:min(1100px,100%);max-height:94vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
    '#photo-board .pb-hd{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid #e2e8f0;flex-wrap:wrap}' +
    '#photo-board .pb-hd button,#photo-board .pb-btn{border:1px solid #cbd5e1;background:#f8fafc;border-radius:9px;padding:6px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}' +
    '#photo-board .pb-bd{overflow:auto;padding:10px 12px;flex:1}' +
    '#photo-board .pb-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
    '#photo-board .pb-chip{border:1.5px solid #e2e8f0;border-radius:10px;padding:6px 9px;font-size:12px;font-weight:800;cursor:pointer;background:#fff}' +
    '#photo-board .pb-chip.on{background:#0f172a;color:#fff;border-color:#0f172a}' +
    '#photo-board .pb-f{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}#photo-board .pb-f select,#photo-board .pb-f input{border:1px solid #cbd5e1;border-radius:9px;padding:6px 8px;font:inherit;font-size:12px;min-width:0}' +
    '#photo-board .pb-f input[type=search]{flex:1;min-width:160px}' +
    '#photo-board .pb-bar{height:8px;border-radius:6px;background:#f1f5f9;overflow:hidden;margin:2px 0 10px}#photo-board .pb-bar i{display:block;height:100%;background:#15803d}' +
    '#photo-board .pb-row{display:grid;grid-template-columns:72px 1fr;gap:10px;border:1px solid #e2e8f0;border-radius:12px;padding:8px;margin-bottom:8px}' +
    '#photo-board .pb-main{width:72px;height:72px;border-radius:10px;object-fit:contain;background:#f8fafc;border:1px solid #e2e8f0}' +
    '#photo-board .pb-nm{font-weight:900;font-size:13px;line-height:1.4}#photo-board .pb-s{font-size:11.5px;color:#64748b}' +
    '#photo-board .pb-st{display:inline-block;border-radius:8px;padding:1px 7px;font-size:11px;font-weight:900;color:#fff}' +
    '#photo-board .pb-imgs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}' +
    '#photo-board .pb-th{position:relative;width:58px;cursor:pointer;text-align:center}#photo-board .pb-th img{width:58px;height:58px;object-fit:contain;border-radius:8px;border:2px solid #e2e8f0;background:#f8fafc}' +
    '#photo-board .pb-th.main img{border-color:#dc2626}#photo-board .pb-th span{display:block;font-size:9.5px;font-weight:800;line-height:1.2;margin-top:1px}' +
    '#photo-board .pb-acts{display:flex;gap:6px;flex-wrap:wrap}' +
    '#photo-board [data-pb-edit]{border:1.5px dashed #94a3b8;border-radius:10px;padding:8px;margin-top:6px;background:#f8fafc}' +
    '#photo-board .pb-kinds{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}' +
    '#photo-board .pb-empty{padding:30px;text-align:center;color:#64748b}' +
    '@media(max-width:600px){#photo-board{padding:0;align-items:flex-end}#photo-board .pb-box{border-radius:16px 16px 0 0;max-height:96vh}}';

  function stockOf(p, keys) { return keys.reduce(function (a, k) { return a + Math.max(0, num(p[k])); }, 0); }
  function catOf(p) { return String((p && (p.cat_main || String(p.category || '').split(/›|\//)[0])) || '').trim(); }

  function rows() {
    var keys = S.branches.map(function (b) { return b.key; });
    return S.products().filter(function (p) { return p && p.id && !p._is_offer; }).map(function (p) {
      return { p: p, st: statusOf(p), q: S.br ? Math.max(0, num(p[S.br])) : stockOf(p, keys), inv: S.buy && S.buyOf ? (S.buyOf(p, S.buy) || '') : '' };
    });
  }
  function filtered(all) {
    var q = String(S.q || '').trim().toLowerCase(), G = global.GMTSuggest, src = q && G && G.filter ? G.filter(S.q, all, function (r) { return r.p; }) : all;   /* (CAT-F02) البحث المشترك */
    return src.filter(function (r) {
      if (S.only) return String(r.p.id) === String(S.only);
      if (S.st === 'arrived') { if (!(r.inv && r.st !== 'done')) return false; }
      else if (S.st && r.st !== S.st) return false;
      if (S.instock && r.q <= 0) return false;
      if (S.cat && catOf(r.p) !== S.cat) return false;
      if (S.brand && String(r.p.brand || '').trim() !== S.brand) return false;
      if (S.inv && r.inv !== S.inv) return false;
      if (q && src === all && (String(r.p.name || '') + ' ' + (r.p.barcode || '') + ' ' + (r.p.brand || '') + ' ' + (r.p.alt_names || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return (!!b.inv - !!a.inv) || (b.q - a.q) || String(a.p.name || '').localeCompare(String(b.p.name || ''), 'ar'); });
  }
  function opts(list, cur, all) { return '<option value="">' + esc(all) + '</option>' + list.map(function (v) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join(''); }
  function uniq(a) { var s = {}; return a.filter(function (x) { x = String(x || '').trim(); if (!x || s[x]) return false; s[x] = 1; return true; }).sort(function (x, y) { return x.localeCompare(y, 'ar'); }); }

  function paint() {
    var b = doc.getElementById('photo-board'); if (!b || !S) return;
    var all = rows(), base = all.filter(function (r) { return !S.instock || r.q > 0; });
    var cnt = { none: 0, ref: 0, own: 0, box: 0, done: 0, arrived: 0 };
    base.forEach(function (r) { cnt[r.st]++; if (r.inv && r.st !== 'done') cnt.arrived++; });
    var pct = base.length ? Math.round(cnt.done / base.length * 100) : 0;
    var chips = '<button type="button" class="pb-chip' + (!S.st ? ' on' : '') + '" data-pb-st="">الكلّ ' + base.length + '</button>' +
      ST.map(function (s) { return '<button type="button" class="pb-chip' + (S.st === s[0] ? ' on' : '') + '" data-pb-st="' + s[0] + '" style="border-color:' + s[2] + '">' + esc(s[1]) + ' <b data-pb-n="' + s[0] + '">' + cnt[s[0]] + '</b></button>'; }).join('') +
      '<button type="button" class="pb-chip' + (S.st === 'arrived' ? ' on' : '') + '" data-pb-st="arrived" style="border-color:#0369a1">🧾 وصلت بفاتورة وما تصوّرت <b data-pb-n="arrived">' + cnt.arrived + '</b></button>';
    var f = filtered(all), shown = f.slice(0, S.limit);
    b.querySelector('[data-pb-top]').innerHTML = chips;
    b.querySelector('[data-pb-prog]').innerHTML = '<div class="pb-s">اكتمال الأرشيف البصري: <b data-pb-pct>' + pct + '٪</b> (' + cnt.done + ' من ' + base.length + (S.instock ? ' — اللي عندنا منها بالمخزن' : '') + ')</div><div class="pb-bar"><i style="width:' + pct + '%"></i></div>';
    var invs = uniq(all.map(function (r) { return r.inv; }));
    b.querySelector('[data-pb-f]').innerHTML =
      '<input type="search" data-pb-q placeholder="🔎 اسم · باركود · ماركة" value="' + esc(S.q || '') + '">' +
      '<select data-pb-br>' + '<option value="">كلّ الفروع</option>' + S.branches.map(function (x) { return '<option value="' + esc(x.key) + '"' + (x.key === S.br ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
      '<select data-pb-cat>' + opts(uniq(all.map(function (r) { return catOf(r.p); })), S.cat, 'كلّ الأقسام') + '</select>' +
      '<select data-pb-brand>' + opts(uniq(all.map(function (r) { return r.p.brand; })), S.brand, 'كلّ الماركات') + '</select>' +
      (invs.length ? '<select data-pb-inv>' + opts(invs, S.inv, 'كلّ الفواتير') + '</select>' : '') +
      '<label class="pb-s" style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-pb-instock' + (S.instock ? ' checked' : '') + '> بس اللي عندنا بالمخزن</label>';
    var L = b.querySelector('[data-pb-list]');
    if (!f.length) { L.innerHTML = '<div class="pb-empty">' + (S.st === 'done' ? 'ما في منتجات مكتملة بهالفلتر لسّا' : '✓ ما في منتجات بهالفلتر بحاجة تصوير') + '</div>'; return; }
    L.innerHTML = shown.map(function (r) { return rowHtml(r); }).join('') +
      (f.length > shown.length ? '<button type="button" class="pb-btn" data-pb-more style="width:100%">عرض المزيد (' + (f.length - shown.length) + ')</button>' : '');
  }
  function rowHtml(r) {
    var p = r.p, us = urls(p), M = meta(p), main = String(p.image_url || us[0] || '');
    var th = us.map(function (u, i) {
      var k = kindOf(p, u), m = M[u] || {};
      return '<div class="pb-th' + (u === main ? ' main' : '') + '" data-pb-img="' + esc(p.id) + '" data-pb-i="' + i + '" title="' + esc(kName(k) + (m.at ? ' · ' + dt(m.at) : '') + (m.by ? ' · ' + m.by : '') + (m.inv ? ' · فاتورة ' + m.inv : '') + ' — كبسة لتغيير النوع أو اعتمادها أساسية') + '">' +
        '<img loading="lazy" src="' + esc(u) + '" alt=""><span style="color:' + kColor(k) + '">' + esc(kName(k)) + (u === main ? ' ⭐' : '') + '</span></div>';
    }).join('');
    return '<div class="pb-row" data-pb-row="' + esc(p.id) + '">' +
      (main ? '<img class="pb-main" loading="lazy" src="' + esc(main) + '" alt="">' : '<div class="pb-main" style="display:flex;align-items:center;justify-content:center;font-size:26px">📷</div>') +
      '<div style="min-width:0"><div class="pb-nm">' + esc(p.name || '') + '</div>' +
      '<div class="pb-s">' + esc([p.barcode, p.brand, catOf(p)].filter(Boolean).join(' · ')) + ' · بالمخزن <b>' + r.q + '</b>' + (r.inv ? ' · 🧾 وصل بفاتورة <b>' + esc(r.inv) + '</b>' : '') + '</div>' +
      '<div style="margin-top:3px"><span class="pb-st" data-pb-status style="background:' + sColor(r.st) + '">' + esc(sName(r.st)) + '</span>' +
      (r.st === 'done' && M.__done && M.__done.at ? ' <span class="pb-s">✔️ مختوم يدوياً ' + esc(dt(M.__done.at)) + (M.__done.by ? ' · ' + esc(M.__done.by) : '') + '</span>' : '') + '</div>' +
      (th ? '<div class="pb-imgs">' + th + '</div>' : '') +
      '<div class="pb-acts"><button type="button" class="pb-btn" data-pb-shot="' + esc(p.id) + '" style="background:#ecfdf5;border-color:#6ee7b7;color:#047857">📸 صوّر/ارفع</button>' +
      (r.st !== 'done' ? '<button type="button" class="pb-btn" data-pb-done="' + esc(p.id) + '" title="للمنتج اللي ما إله علبة أو صوره كافية — بيطلع من قائمة التصوير">✔️ تمّ تصويره</button>'
        : (M.__done && M.__done.at ? '<button type="button" class="pb-btn" data-pb-undone="' + esc(p.id) + '">↶ رجّعه للقائمة</button>' : '')) +
      (S.onOpenProduct ? '<button type="button" class="pb-btn" data-pb-open="' + esc(p.id) + '">📄 المنتج</button>' : '') + '</div></div></div>';
  }
  function findP(id) { return S.products().find(function (p) { return String(p.id) === String(id); }); }
  function kindChips(cur) { return '<div class="pb-kinds">' + KINDS.map(function (k) { return '<button type="button" class="pb-chip' + (k[0] === cur ? ' on' : '') + '" data-pb-k="' + k[0] + '">' + esc(k[1]) + '</button>'; }).join('') + '</div>'; }
  function editBox(rowEl, html) { var old = doc.querySelector('#photo-board [data-pb-edit]'); if (old) old.remove(); var d = doc.createElement('div'); d.setAttribute('data-pb-edit', ''); d.innerHTML = html; rowEl.querySelector('.pb-acts').after(d); return d; }

  /* ③ صوّر/ارفع ⇐ النوع ⇐ أساسية؟ ⇐ حفظ */
  function startShot(p) {
    var inp = doc.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment'); inp.style.display = 'none'; inp.setAttribute('data-pb-file', p.id);
    doc.body.appendChild(inp);
    inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.remove(); if (f) askKind(p, f); });
    inp.click();
  }
  function askKind(p, file) {
    var rowEl = doc.querySelector('#photo-board [data-pb-row="' + p.id + '"]'); if (!rowEl) return;
    var st = statusOf(p), mainK = p.image_url ? kindOf(p, p.image_url) : '';
    var url = ''; try { url = URL.createObjectURL(file); } catch (_) {}
    var d = editBox(rowEl, '<div style="display:flex;gap:8px;align-items:center">' + (url ? '<img src="' + url + '" style="width:64px;height:64px;object-fit:contain;border-radius:8px;border:1px solid #e2e8f0">' : '') +
      '<div class="pb-s"><b>شو هي هالصورة؟</b> (النوع بيبيّن بكلّ مكان إنّها مو صورة كتالوج)</div></div>' + kindChips('actual') +
      '<label class="pb-s" style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-pb-main' + (mainK !== 'actual' || st !== 'done' ? ' checked' : '') + '> اعتمدها الصورة الأساسية بالجرد</label>' +
      '<div class="pb-acts" style="margin-top:6px"><button type="button" class="pb-btn" data-pb-save style="background:#0f172a;color:#fff">💾 احفظ</button><button type="button" class="pb-btn" data-pb-cancel>إلغاء</button></div>');
    var kind = 'actual';
    d.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return; e.stopPropagation();
      if (t.hasAttribute('data-pb-k')) { kind = t.getAttribute('data-pb-k'); d.querySelectorAll('[data-pb-k]').forEach(function (x) { x.classList.toggle('on', x === t); }); return; }
      if (t.hasAttribute('data-pb-cancel')) { d.remove(); return; }
      if (t.hasAttribute('data-pb-save')) {
        t.disabled = true; t.textContent = '⏳ جارٍ الرفع…';
        try { await addPhoto(p, file, kind, !!d.querySelector('[data-pb-main]').checked); }
        catch (err) { t.disabled = false; t.textContent = '💾 احفظ'; toast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(err) : err.message) + ' — الصورة ما ضاعت، جرّب كمان مرّة', 'error'); }
      }
    });
  }
  async function fresh(p) {
    var r = await rest('GET', 'products?id=eq.' + encodeURIComponent(p.id) + '&select=id,image_url,images,image_meta');
    return (Array.isArray(r) && r[0]) || { id: p.id, image_url: p.image_url, images: p.images, image_meta: p.image_meta };
  }
  async function save(p, patch, action, reason, extra) {
    var out = await rest('PATCH', 'products?id=eq.' + encodeURIComponent(p.id), patch, { Prefer: 'return=representation' });
    if (!Array.isArray(out) || !out.length) throw new Error('ما انحفظ (ما في صلاحية أو المنتج انحذف)');
    Object.keys(patch).forEach(function (k) { p[k] = patch[k]; });
    audit(action, p, reason, extra);
    try { if (S && S.onSaved) S.onSaved(p); } catch (_) {}
    paint();
  }
  function who() { try { return (S && S.who && S.who()) || (global.GMTRole && GMTRole.name && GMTRole.name()) || ''; } catch (_) { return ''; } }
  async function addPhoto(p, file, kind, asMain) {
    var url = await upload(p.id, file), cur = await fresh(p);
    var imgs = urls(cur).filter(function (u) { return u !== url; }), M = meta(cur);
    M[url] = { k: kind, src: 'own', at: new Date().toISOString(), by: who() || undefined, inv: (S.buy && S.buyOf ? S.buyOf(p, S.buy) : '') || undefined };
    var patch = { images: asMain ? [url].concat(imgs) : imgs.concat([url]), image_meta: M };
    if (asMain || !cur.image_url) patch.image_url = url;
    await save(p, patch, 'photo_add', 'لوحة التصوير: ' + kName(kind) + (asMain ? ' · اعتُمدت أساسية' : ''), { newValue: url, meta: { kind: kind, main: !!asMain, old_main: cur.image_url || null } });
    toast('📸 انحفظت (' + kName(kind) + ')' + (asMain ? ' وصارت الأساسية' : ''), 'success');
  }
  function editImg(p, i) {
    var us = urls(p), u = us[i]; if (!u) return;
    var rowEl = doc.querySelector('#photo-board [data-pb-row="' + p.id + '"]'); if (!rowEl) return;
    var k = kindOf(p, u), isMain = u === String(p.image_url || us[0] || '');
    var d = editBox(rowEl, '<div style="display:flex;gap:8px;align-items:center"><img src="' + esc(u) + '" style="width:64px;height:64px;object-fit:contain;border-radius:8px;border:1px solid #e2e8f0"><div class="pb-s">النوع الحالي: <b>' + esc(kName(k)) + '</b> · المصدر: ' + (srcOf(p, u) === 'own' ? 'صوّرناها نحن' : 'نت/كتالوج') + '</div></div>' +
      kindChips(k) + '<div class="pb-acts" style="margin-top:6px">' + (isMain ? '<span class="pb-s">⭐ هي الأساسية</span>' : '<button type="button" class="pb-btn" data-pb-setmain>⭐ اعتمدها أساسية</button>') + '<button type="button" class="pb-btn" data-pb-cancel>إغلاق</button></div>');
    d.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return; e.stopPropagation();
      if (t.hasAttribute('data-pb-cancel')) { d.remove(); return; }
      try {
        var cur = await fresh(p), M = meta(cur);
        if (t.hasAttribute('data-pb-k')) {
          var nk = t.getAttribute('data-pb-k'), old = (M[u] && M[u].k) || '';
          M[u] = Object.assign({}, M[u] || {}, { k: nk, src: (M[u] && M[u].src) || srcOf(p, u), tagged_at: new Date().toISOString(), tagged_by: who() || undefined });
          await save(p, { image_meta: M }, 'photo_kind', 'لوحة التصوير: نوع الصورة ⇐ ' + kName(nk), { oldValue: old || null, newValue: nk, meta: { url: u } });
          toast('✓ صارت «' + kName(nk) + '»', 'success');
        } else if (t.hasAttribute('data-pb-setmain')) {
          var rest_ = urls(cur).filter(function (x) { return x !== u; });
          await save(p, { image_url: u, images: [u].concat(rest_) }, 'photo_main', 'لوحة التصوير: اعتماد صورة أساسية (' + kName(kindOf(p, u)) + ')', { oldValue: cur.image_url || null, newValue: u });
          toast('⭐ صارت الأساسية', 'success');
        }
      } catch (err) { toast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(err) : err.message), 'error'); }
    });
  }
  async function setDone(p, on) {
    try {
      var cur = await fresh(p), M = meta(cur);
      if (on) M.__done = { at: new Date().toISOString(), by: who() || undefined }; else delete M.__done;
      await save(p, { image_meta: M }, on ? 'photo_done' : 'photo_undone', on ? 'لوحة التصوير: «تمّ تصويره» يدوياً' : 'لوحة التصوير: رجّعه لقائمة التصوير');
      toast(on ? '✔️ طلع من قائمة التصوير' : '↶ رجع لقائمة التصوير', 'success');
    } catch (err) { toast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(err) : err.message), 'error'); }
  }
  function toast(m, t) { try { (global.showToast || function (x) { console.log(x); })(m, t); } catch (_) {} }
  function csv() {
    var f = filtered(rows()), lines = [['المنتج', 'الباركود', 'الماركة', 'القسم', 'بالمخزن', 'الحالة', 'الفاتورة', 'عدد الصور', 'أنواعها'].join(',')];
    f.forEach(function (r) { var us = urls(r.p); lines.push([r.p.name, r.p.barcode, r.p.brand, catOf(r.p), r.q, sName(r.st), r.inv, us.length, us.map(function (u) { return kName(kindOf(r.p, u)); }).join(' / ')].map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',')); });
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'قائمة_التصوير.csv'; doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
    return lines.length - 1;
  }

  async function open(o) {
    o = o || {}; close();
    if (!doc.getElementById('gmt-pb-css')) { var st = doc.createElement('style'); st.id = 'gmt-pb-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var prods = typeof o.products === 'function' ? o.products : function () { return o.products || []; };
    S = { products: prods, branches: o.branches || [], buyOf: o.buyOf, buy: null, who: o.who, onSaved: o.onSaved, onOpenProduct: o.onOpenProduct,
      only: o.only || '', st: o.only ? '' : (o.status || 'none'), instock: o.instock !== false && !o.only, q: '', br: '', cat: '', brand: '', inv: '', limit: 60 };
    var b = doc.createElement('div'); b.id = 'photo-board'; b.setAttribute('data-gmt-modal', 'لوحة التصوير');
    b.innerHTML = '<div class="pb-box"><div class="pb-hd"><button type="button" data-pb-x>→ رجوع</button><div style="flex:1;min-width:0"><div style="font-weight:900">📸 لوحة التصوير — الأرشيف البصري</div>' +
      '<div class="pb-s">الأساسية بالجرد = صورة القطعة الفعلية اللي صوّرناها · العلبة والنت مؤقّتاً وبيبيّن نوعها</div></div>' +
      (o.only ? '<button type="button" data-pb-all>كلّ القائمة</button>' : '') + '<button type="button" data-pb-csv>⬇️ Excel</button></div>' +
      '<div class="pb-bd"><div class="pb-chips" data-pb-top></div><div data-pb-prog></div><div class="pb-f" data-pb-f></div><div data-pb-list><div class="pb-empty">⏳ …</div></div></div></div>';
    doc.body.appendChild(b);
    doc.addEventListener('keydown', onKey, true);
    b.addEventListener('click', function (e) {
      if (e.target === b) return close();
      var t = e.target.closest('button,[data-pb-img]'); if (!t || !S) return;
      if (t.closest('[data-pb-edit]')) return;
      if (t.hasAttribute('data-pb-x')) return close();
      if (t.hasAttribute('data-pb-csv')) { var n = csv(); toast('⬇️ ' + n + ' منتج', 'success'); return; }
      if (t.hasAttribute('data-pb-all')) { S.only = ''; S.st = 'none'; S.instock = true; t.remove(); return paint(); }
      if (t.hasAttribute('data-pb-st')) { S.st = t.getAttribute('data-pb-st'); S.limit = 60; return paint(); }
      if (t.hasAttribute('data-pb-more')) { S.limit += 60; return paint(); }
      var p;
      if (t.hasAttribute('data-pb-shot') && (p = findP(t.getAttribute('data-pb-shot')))) return startShot(p);
      if (t.hasAttribute('data-pb-done') && (p = findP(t.getAttribute('data-pb-done')))) return setDone(p, true);
      if (t.hasAttribute('data-pb-undone') && (p = findP(t.getAttribute('data-pb-undone')))) return setDone(p, false);
      if (t.hasAttribute('data-pb-open') && (p = findP(t.getAttribute('data-pb-open')))) { var cb = S.onOpenProduct; close(); return cb(p); }
      if (t.hasAttribute('data-pb-img') && (p = findP(t.getAttribute('data-pb-img')))) return editImg(p, Number(t.getAttribute('data-pb-i')));
    });
    b.addEventListener('input', function (e) { if (!S) return; if (e.target.hasAttribute('data-pb-q')) { S.q = e.target.value; S.limit = 60; clearTimeout(S._t); S._t = setTimeout(function () { var pos = e.target.selectionStart; paint(); var q = doc.querySelector('#photo-board [data-pb-q]'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (_) {} } }, 250); } });
    b.addEventListener('change', function (e) {
      if (!S) return; var t = e.target;
      if (t.hasAttribute('data-pb-br')) S.br = t.value; else if (t.hasAttribute('data-pb-cat')) S.cat = t.value; else if (t.hasAttribute('data-pb-brand')) S.brand = t.value;
      else if (t.hasAttribute('data-pb-inv')) S.inv = t.value; else if (t.hasAttribute('data-pb-instock')) S.instock = t.checked; else return;
      S.limit = 60; paint();
    });
    paint();
    if (o.buyMap) { try { var m = await o.buyMap(); if (S) { S.buy = m; paint(); } } catch (_) {} }
  }
  global.GMTPhotoBoard = { open: open, close: close, statusOf: statusOf, kindOf: kindOf, needsPhoto: needsPhoto, statusName: sName, KINDS: KINDS };
})(window);
