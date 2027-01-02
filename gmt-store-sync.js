/* gmt-store-sync.js — ما يتغيّر في الجرد يتغيّر في المتجر (TASK-0292 · المالك seq 276)
   «المنتجات اللي بحذفها أنا من الجرد خلاص تنحذف لحالها من المتجر …
    في منتجات دمجناها لساتهم يطلعوا في المتجر كمنتج مختلف وهذا غلط — الأشياء التي تتأثّر في الجرد تتأثّر في المتجر».
   مكانٌ واحد لهذا المنطق (لا نسخة في الجرد وأخرى في شاشة المشابهات — نمط «أداة تتطوّر في مكان دون آخر» seq 268).

   GMTStoreSync.removeFor(invId, storeUrl)   ⇐ يحذف من المتجر كلّ قائمة مربوطة بمنتج الجرد المحذوف
                                               (inv_id أو رابطه)، ويخرجه من خيارات المنتجات الأخرى.
   GMTStoreSync.mergeInto(fromInv, fromUrl, toInv, toUrl, toBarcode)
                                             ⇐ بعد دمج منتجين في الجرد: قائمة المحذوف تُدمج في قائمة الباقي
                                               (الصور تُجمع) ثمّ تُحذف؛ وإن لم يكن للباقي قائمة تنتقل قائمة المحذوف إليه.
   كلّ كتابة بشرط updated_at (حماية التزامن)، وما يُحذف يُسجَّل كاملاً في gmt_audit (قابل للاسترجاع). */
(function (global) {
  'use strict';
  if (global.GMTStoreSync) return;
  const sidOf = u => { const m = /#product=([^&]+)/.exec(String(u || '')); return m ? decodeURIComponent(m[1]) : ''; };
  function S() { return global.GMT_DB && GMT_DB.STORE; }
  function M() { return global.GMT_DB && GMT_DB.MAIN; }
  async function audit(row) {
    try {
      const d = M(); if (!d) return;
      await fetch(d.url + '/rest/v1/gmt_audit', { method: 'POST', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify([Object.assign({ actor: (global.GMTRole && GMTRole.name && GMTRole.name()) || 'النظام', page: (location.pathname.split('/').pop() || ''), entity: 'store_product' }, row)]) });
    } catch (_) {}
  }
  /* (INV-F83) سجلّ المتجر صفّ واحد (فوق الميغا) بينرفع كلّه بكلّ حفظ. مهلة الـ٢٠ث العامة كانت تقطع الرفع بنصّه عالنت البطيء وينعاد من أوّله ⇒ ٦٠ث */
  const BIG_MS = 60000;
  async function bigFetch(url, init) {
    let c = null; try { c = new AbortController(); } catch (_) {}
    if (!c) return fetch(url, init);
    const t = setTimeout(() => c.abort(new Error('انقطع حفظ المتجر بعد ٦٠ ثانية (نت بطيء)')), BIG_MS);
    try { return await fetch(url, Object.assign({}, init, { signal: c.signal })); } finally { clearTimeout(t); }
  }
  /* تعديلات المتجر من هالصفحة ورا بعض: سوا كانوا يتصادموا على updated_at وينعاد تنزيل ورفع السجلّ كلّه */
  let _line = Promise.resolve();
  function edit(fn, o) { const p = _line.then(() => editNow(fn, o || {})); _line = p.catch(() => {}); return p; }
  /* (INV-F84) لباقي الملفات (المواصفات · صفحة التعديل · المشابهات): نفس الدور ونفس الشرط.
     fn(المنتجات الطازجة) ⇐ { products, … } بينكتب وبيرجع هو نفسه · بلا products ⇐ ما بينكتب شي وبيرجع متل ما هو (أو null). بتنعاد fn إذا جهاز تاني كتب بالنصّ.
     msg: { read(status) · none · conflict } نصوص الخطأ عند كلّ شاشة. ما نجح ⇐ بيرمي خطأ */
  async function write(fn, msg) {
    const r = await edit(async prods => { const x = await fn(prods); return x && x.products ? Object.assign({}, x, { changed: true }) : { changed: false, out: x || null }; }, Object.assign({ own: true }, msg));
    if (!r.changed) return r.out;
    try { localStorage.removeItem('sbc_store'); } catch (_) {}
    return r;
  }
  /* شاشة كتبت قائمة بالمتجر بإيدها ⇐ قيمها هي الحكم: سعر/اسم الجرد الناطر من قبلها ما بينكتب فوق هالقائمة (باقي المنتجات بتضلّ ناطرة) */
  let _seq = 0; const _own = new Map(), _qAt = new Map();
  /* بس يلي الشاشة غيّرته فعلاً (سعر القائمة · سعر خيار · الاسم): حفظ صورة أو مواصفات ما بيسقّط سعر ناطر */
  const valsOf = x => [].concat(...((x && x.options) || []).map(o => (o && o.values) || [])).filter(v => v && v.inv_id);
  function markOwn(prev, next) {
    const had = new Set(prev), was = new Map(prev.map(x => [String(x && x.id), x])), n = ++_seq;
    next.forEach(x => {
      if (!x || had.has(x)) return; const o = was.get(String(x.id)) || {}, k = x.id + '|';
      if (Number(o.price || 0) !== Number(x.price || 0)) _own.set('p' + k, n);
      if (String(o.name || '') !== String(x.name || '')) _own.set('n' + k, n);
      const ov = new Map(valsOf(o).map(v => [String(v.inv_id), Number(v.price || 0)]));
      valsOf(x).forEach(v => { if (ov.get(String(v.inv_id)) !== Number(v.price || 0)) _own.set('p' + k + v.inv_id, n); });
    });
  }
  /* (INV-F43 · سجلّ 3225) تغيّر كم منتج بس ⇐ بينرفعوا هنّ (≈٣ كيلو للواحد) بدل القائمة كلّها (≈١٫٦ ميغا)، بدالّة gmt_store_patch بقاعدة المتجر.
     إضافة/حذف/ترتيب، أو الدالّة مو موجودة ⇐ متل قبل: القائمة كلّها. was = نصّ كلّ منتج قبل fn (fn ممكن تعدّل المنتج بمكانه) */
  const NOFN = 'gmt_store_patch_no', NOFN_MS = 30 * 60000;
  function fewOf(was, next) {
    if (!Array.isArray(next) || next.length !== was.length) return null;
    const seen = new Set(), out = []; let size = 0, all = 0;
    for (let i = 0; i < next.length; i++) {
      const x = next[i], id = x && typeof x === 'object' ? String(x.id == null ? '' : x.id) : ''; if (!id || seen.has(id) || was[i].id !== x.id) return null; seen.add(id);
      const t = JSON.stringify(x); all += t.length; if (t !== was[i].t) { out.push(x); size += t.length; }
    }
    return out.length && out.length <= 200 && size * 2 < all ? out : null;
  }
  /* 'ok' انكتب · 'again' جهاز تاني كتب ⇐ اقرا من جديد · 'full' ⇐ ارفع القائمة كلّها */
  async function sendFew(s, H, prev, items) {
    try { if (Date.now() - Number(localStorage.getItem(NOFN) || 0) < NOFN_MS) return 'full'; } catch (_) {}
    /* fetch العادي: وضع التدريب والجلسة بيضلّوا شغّالين · gmtMaybeMissing: «الدالّة مو موجودة» مو خطأ */
    const w = await bigFetch(s.url + '/rest/v1/rpc/gmt_store_patch', { method: 'POST', gmtMaybeMissing: true, headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify({ p_prev: prev, p_items: items }) });
    if (w.status === 404) { try { localStorage.setItem(NOFN, String(Date.now())); } catch (_) {} return 'full'; }
    if (!w.ok) return 'full';
    const j = await w.json().catch(() => null); return j && j.ok ? 'ok' : j && j.why === 'conflict' ? 'again' : 'full';
  }
  /* يقرأ المتجر، يطبّق fn على القائمة، ويكتب بشرط التزامن (٣ محاولات) */
  async function editNow(fn, o) {
    const s = S(); if (!s) throw new Error('لا مفاتيح المتجر');
    const H = { apikey: s.key, Authorization: 'Bearer ' + s.key };
    for (let i = 0; i < 3; i++) {
      const g = await bigFetch(s.url + '/rest/v1/gmt_store?id=eq.1&select=id,updated_at,products', { headers: H });
      if (!g.ok) throw new Error(o.read ? o.read(g.status) : 'قراءة المتجر HTTP ' + g.status);
      const rec = ((await g.json()) || [])[0]; if (!rec && o.none) throw new Error(o.none); if (!rec) return { changed: false };   /* لا سجلّ متجر ⇒ لا شيء يُزامَن */
      const prods = Array.isArray(rec.products) ? rec.products : [];
      const was = prods.map(x => ({ id: x && x.id, t: JSON.stringify(x) }));
      const res = await fn(prods.slice());
      if (!res || !res.changed) return res || { changed: false };
      const few = rec.updated_at ? fewOf(was, res.products) : null;
      if (few) {
        const st = await sendFew(s, H, rec.updated_at, few);
        if (st === 'ok') { if (o.own) markOwn(prods, res.products); homePublish(); return res; }
        if (st === 'again') continue;
      }
      let url = s.url + '/rest/v1/gmt_store?id=eq.1&select=id'; const body = { products: res.products };
      if ('updated_at' in rec) { url += rec.updated_at ? '&updated_at=eq.' + encodeURIComponent(rec.updated_at) : '&updated_at=is.null'; body.updated_at = new Date().toISOString(); }
      const w = await bigFetch(url, { method: 'PATCH', __gmtSyncWrite: true, headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, H), body: JSON.stringify(body) });
      if (!w.ok) throw new Error('حفظ المتجر HTTP ' + w.status);
      const rows = await w.json().catch(() => null); if (Array.isArray(rows) && rows.length) { if (o.own) markOwn(prods, res.products); return res; }
    }
    throw new Error(o.conflict || 'المتجر يتغيّر من جهةٍ أخرى — أعد المحاولة');
  }
  const linked = (p, inv, sid) => (inv && String(p.inv_id || '') === String(inv)) || (sid && String(p.id) === String(sid));

  /* منتج جرد آخر ما زال رابطه على القائمة؟ (أُعيد إنشاؤه بعد الحذف) ⇒ تُنقل القائمة إليه بدل حذفها */
  async function otherOwner(sid, invId) {
    try {
      const d = M(); if (!d || !sid) return null;
      const r = await fetch(d.url + '/rest/v1/products?select=id&id=neq.' + encodeURIComponent(invId) + '&store_url=like.' + encodeURIComponent('*#product=' + sid), { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
      const j = r.ok ? await r.json() : []; return (Array.isArray(j) && j[0]) ? String(j[0].id) : null;
    } catch (_) { return null; }
  }
  async function removeFor(invId, storeUrl) {
    const sid = sidOf(storeUrl); let removed = [];
    const owner = await otherOwner(sid, invId);
    const res = await edit(prods => {
      if (owner) {   /* لا حذف: القائمة لمنتجٍ آخر الآن */
        const next = prods.map(p => linked(p, invId, sid) ? Object.assign({}, p, { inv_id: owner }) : p);
        return { changed: true, products: next };
      }
      removed = prods.filter(p => linked(p, invId, sid));
      let changed = removed.length > 0;
      const next = prods.filter(p => !linked(p, invId, sid)).map(p => {
        if (!Array.isArray(p.options)) return p;
        let touched = false;
        const opts = p.options.map(o => { const vals = (o.values || []).filter(v => String(v && v.inv_id || '') !== String(invId)); if (vals.length !== (o.values || []).length) touched = true; return Object.assign({}, o, { values: vals }); });
        if (touched) { changed = true; return Object.assign({}, p, { options: opts }); }
        return p;
      });
      return { changed, products: next };
    });
    for (const r of removed) await audit({ action: 'store_remove', entity_id: String(r.id), entity_name: r.name, old_value: JSON.stringify(r), reason: 'المالك seq 276: حُذف منتجه من الجرد ⇒ يُحذف من المتجر تلقائياً', meta: { inv_id: String(invId) } });
    return { removed: removed.length, changed: !!(res && res.changed) };
  }

  /* (المالك seq 291 «ليش مالهن كود») القائمة الباقية تحمل باركود منتج الجرد الباقي (toBarcode) — لا باركود المحذوف ولا فراغ */
  async function mergeInto(fromInv, fromUrl, toInv, toUrl, toBarcode) {
    const bcOf = () => (toBarcode ? { barcode: String(toBarcode) } : {});
    const fsid = sidOf(fromUrl), tsid = sidOf(toUrl); let removed = [], moved = false;
    const res = await edit(prods => {
      const src = prods.filter(p => linked(p, fromInv, fsid));
      const tgt = prods.find(p => linked(p, toInv, tsid) && !src.includes(p));
      let next = prods, changed = false;
      if (src.length && !tgt) {          /* للباقي لا قائمة ⇒ تنتقل الأولى إليه، والزائد يُدمج فيها */
        const keep = src[0]; removed = src.slice(1); moved = true; changed = true;
        const imgs = [...new Set([].concat(...src.map(p => p.images || [])))];
        next = prods.filter(p => !removed.includes(p)).map(p => p === keep ? Object.assign({}, p, { inv_id: String(toInv), images: imgs }, bcOf(p)) : p);
      } else if (src.length && tgt) {   /* للاثنين قائمة ⇒ صور المحذوف تُجمع في قائمة الباقي، وقائمته تُحذف */
        removed = src; changed = true;
        const imgs = [...new Set([].concat(tgt.images || [], ...src.map(p => p.images || [])))];
        const price = Number(tgt.price) > 0 ? tgt.price : (Math.max(0, ...src.map(p => Number(p.price) || 0)) || tgt.price);
        next = prods.filter(p => !src.includes(p)).map(p => p === tgt ? Object.assign({}, p, { images: imgs, price, inv_id: String(toInv) }, p.barcode ? {} : bcOf(p)) : p);
      }
      /* الخيارات المربوطة بالمحذوف تنتقل إلى الباقي */
      next = next.map(p => {
        if (!Array.isArray(p.options)) return p; let touched = false;
        const opts = p.options.map(o => Object.assign({}, o, { values: (o.values || []).map(v => { if (v && String(v.inv_id || '') === String(fromInv)) { touched = true; return Object.assign({}, v, { inv_id: String(toInv) }, bcOf(v)); } return v; }) }));
        if (touched) { changed = true; return Object.assign({}, p, { options: opts }); } return p;
      });
      return { changed, products: next, keepSid: moved && src[0] ? src[0].id : (tgt && tgt.id) };
    });
    for (const r of removed) await audit({ action: 'store_merge', entity_id: String(r.id), entity_name: r.name, old_value: JSON.stringify(r), reason: 'المالك seq 276: المنتجان دُمجا في الجرد ⇒ قائمة واحدة في المتجر', meta: { from: String(fromInv), into: String(toInv) } });
    return { removed: removed.length, moved, keepSid: res && res.keepSid };
  }

  /* ══ (TASK-0298 · المالك seq 315) «الفلاتر أو المجموعات مثل الفلاتر والأغطية والكفرات: إذا غيّرت فيهم ترتيب أو أضفت عليهم صورة
        تنضاف للكل حتى في الجرد ليس فقط في المتجر · الأغطية والفلاتر حسب الأقطار يختلف السعر — عوامل التصفية بتغيّر السعر لما يحدّد الشخص»
     العائلة = قائمة متجر بخيارات، كلّ قيمة منها مربوطة بمنتج جرد (inv_id): فلتر UV ⇐ 43 · 49 · 58mm … ══ */
  const famIds = sp => { const s = new Set(); (Array.isArray(sp && sp.options) ? sp.options : []).forEach(o => (Array.isArray(o && o.values) ? o.values : []).forEach(v => { if (v && v.inv_id) s.add(String(v.inv_id)); })); return [...s]; };
  const familyOf = (prods, invId) => (prods || []).find(sp => sp && String(sp.inv_id || '') !== String(invId) && famIds(sp).indexOf(String(invId)) !== -1) || null;
  /* صور منتجٍ من العائلة بعد تغيّر صور القائمة: المحذوف يُحذف · الجديد يُضاف · والترتيب ترتيب القائمة · وصوره الخاصّة (ليست في القائمة) تبقى بعدها */
  function imgsAfter(member, oldL, newL) {
    const oldS = new Set(oldL), newS = new Set(newL), own = (member || []).filter(u => !oldS.has(u) && !newS.has(u));
    return newL.filter(u => u).concat(own.filter(u => newL.indexOf(u) === -1));
  }
  const imgsOf = p => { const a = []; [p && p.image_url].concat(Array.isArray(p && p.images) ? p.images : []).forEach(u => { if (u && typeof u === 'string' && a.indexOf(u) === -1) a.push(u); }); return a; };
  /* صور قائمة العائلة تغيّرت (أدمن المتجر · عمود المتجر في صفحة التعديل) ⇒ منتجات الجرد في العائلة تأخذ التغيير — يُرجع عددها */
  async function listingImagesToInv(oldSp, newSp, opt) {
    opt = opt || {};
    const d = M(); if (!d || !newSp) return 0;
    const oldL = (Array.isArray(oldSp && oldSp.images) ? oldSp.images : []).filter(Boolean), newL = (Array.isArray(newSp.images) ? newSp.images : []).filter(Boolean);
    if (!newL.length || JSON.stringify(oldL) === JSON.stringify(newL)) return 0;
    const ids = famIds(newSp).filter(id => !opt.skip || String(id) !== String(opt.skip)); if (!ids.length) return 0;
    const H = { apikey: d.key, Authorization: 'Bearer ' + d.key };
    const r = await fetch(d.url + '/rest/v1/products?select=id,name,image_url,images&id=in.(' + ids.map(encodeURIComponent).join(',') + ')', { headers: H });
    const rows = r.ok ? await r.json() : []; let n = 0;
    for (const p of (Array.isArray(rows) ? rows : [])) {
      const cur = imgsOf(p), nx = imgsAfter(cur, oldL, newL);
      if (!nx.length || JSON.stringify(cur) === JSON.stringify(nx)) continue;
      const w = await fetch(d.url + '/rest/v1/products?id=eq.' + encodeURIComponent(p.id), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, H), body: JSON.stringify({ image_url: nx[0], images: nx }) });
      const ok = w.ok && ((await w.json().catch(() => [])) || []).length;
      if (ok) { n++; if (typeof opt.onRow === 'function') try { opt.onRow(p.id, { image_url: nx[0], images: nx }); } catch (_) {} }
    }
    if (n) audit({ action: 'family_images', field: 'images', entity: 'products', entity_id: String(newSp.id), entity_name: newSp.name || '', new_value: String(n), reason: 'المالك seq 315: صور العائلة (ترتيب/إضافة/حذف) تصل لكل منتجاتها في الجرد' });
    return n;
  }
  /* (seq 528 · 2391) خيار «مع بطاريتين وشاحن» مربوط بنفس منتج الجرد وإله ملحقات (with): سعره = سعر الجرد + الملحقات.
     قبل: كان بينكتب سعره هو على الجرد مع كلّ حفظ (اللوح لحاله صار بسعر اللوح مع بطارياته)، وتعديل سعر الجرد كان يلغي فرق الملحقات */
  const isBundle = v => !!(v && Array.isArray(v.with) && v.with.length);
  const bundleExtra = v => isBundle(v) ? v.with.reduce((t, x) => t + (Number(x && x.price) || 0) * (Number(x && x.qty) || 1), 0) : 0;
  const priceFor = (v, inv) => Number(inv) > 0 ? Math.round((Number(inv) + bundleExtra(v)) * 100) / 100 : (Number(inv) || 0);
  /* ══ (seq 2408 «ما عاد في شي اسمه سعر المتجر … السعر واحد ومكان تخزينه 1») السعر = products.price بالجرد، نقطة.
     اللي محفوظ بسجلّ المتجر نسخة عرض بس: كلّ قارئ (المتجر · إدارته · النسخة الخفيفة) بيمرّ من invPriced، وكلّ كاتب بيكتب على الجرد.
     PRICE_HOLD: أسعار جرد غلط ناطرة موافقة المالك بصفحة المراجعة ⇒ الزبون بيضلّ يشوف نفس سعر اليوم. بينفكّ لحاله أوّل ما يتغيّر سعر الجرد. */
  const PRICE_HOLD = { '71fac2f7-24d0-4583-ab3e-d7e220ec4332': 38.6, 'e68f08a2-bedb-4974-99af-143d4260b6f5': 42.4, 'edfcc489-deb6-4baf-85dc-201980d6ab91': 47.4,
    '2b13b65a-4583-4222-865a-66d5b9474812': 82.4, 'bda2e9ed-21d8-4c4c-9a0a-715e09d99539': 52.4, 'f404a1ab-ed82-491b-89c0-6e2c0ba72f1b': 27.4, '9e425322-84c3-40da-8a91-2f4d6fe7dd20': 97.4,
    'e1988ef0-9438-4405-8ba3-05b231d481c1': 57.4, '4ba108cd-fa76-4375-8891-84f5dab389c1': 77.4, '7675176d-4f67-4676-bc3a-7deaa559949e': 31.4, '65758a26-b1d1-428c-94ef-2cafed778e72': 0 };
  const invHeld = (id, price) => Object.prototype.hasOwnProperty.call(PRICE_HOLD, String(id)) && PRICE_HOLD[String(id)] === (Number(price) || 0);
  /* priceOf(id) ⇒ سعر الجرد (أو undefined إذا ما انقرا ⇒ بتضلّ النسخة) */
  function invPriced(p, priceOf) {
    if (!p || typeof p !== 'object') return p;
    const at = id => { if (id == null || id === '') return undefined; const x = priceOf(String(id)); return x == null || invHeld(id, x) ? undefined : Number(x) || 0; };
    if (famIds(p).length) {
      let hit = false;
      const options = (p.options || []).map(o => {
        if (!o || !Array.isArray(o.values)) return o;
        let ch = false;
        const values = o.values.map(v => { const x = v && typeof v === 'object' ? at(v.inv_id) : undefined; if (x === undefined) return v; const np = priceFor(v, x); if (Number(v.price || 0) === np) return v; ch = true; return Object.assign({}, v, { price: np }); });
        if (!ch) return o; hit = true; return Object.assign({}, o, { values, affectsPrice: true });
      });
      if (!hit) return p;
      const ps = []; options.forEach(o => { if (o && o.affectsPrice) (o.values || []).forEach(v => { const x = Number(v && v.price || 0); if (x > 0) ps.push(x); }); });
      return Object.assign({}, p, { options, price: ps.length ? Math.min.apply(null, ps) : 0 });
    }
    const x = at(p.inv_id); return x === undefined || Number(p.price || 0) === x ? p : Object.assign({}, p, { price: x });
  }
  async function invPriceMap() {
    const d = M(), m = {}; if (!d) return m;
    for (let off = 0; off < 20000; off += 1000) {
      const r = await fetch(d.url + '/rest/v1/products?select=id,price&order=id.asc&limit=1000&offset=' + off, { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
      if (!r.ok) throw new Error('الجرد HTTP ' + r.status);
      const a = await r.json(); (a || []).forEach(x => { m[String(x.id)] = Number(x.price) || 0; }); if (!a || a.length < 1000) break;
    }
    return m;
  }
  /* فشلت القراءة ⇒ القائمة كما هي (نسخة العرض) — ما منوقّف متجر ولا حفظ */
  async function withInvPrices(list) { try { const m = await invPriceMap(); return (list || []).map(p => invPriced(p, id => m[id])); } catch (_) { return list || []; } }
  /* سعر منتجٍ من العائلة ⇒ سعر قيمته في القائمة · الخيار يغيّر السعر عند الاختيار (affectsPrice) · سعر القائمة الظاهر = أقلّ سعرٍ موجب («يبدأ من») ·
     ومواصفاته (إن أُعطيت) تصير مواصفات قيمته لا مواصفات العائلة كلّها */
  async function setValueFields(invId, f) {
    f = f || {};
    return edit(prods => {
      const sp = familyOf(prods, invId); if (!sp) return { changed: false };
      let changed = false;
      const options = (sp.options || []).map(o => {
        const hit = (o.values || []).some(v => v && String(v.inv_id || '') === String(invId)); if (!hit) return o;
        const values = (o.values || []).map(v => {
          if (!v || String(v.inv_id || '') !== String(invId)) return v;
          const nv = Object.assign({}, v);
          if (f.price != null && Number(v.price || 0) !== priceFor(v, f.price)) { nv.price = priceFor(v, f.price); changed = true; }
          if (Array.isArray(f.specs) && f.specs.length && JSON.stringify(v.specs || []) !== JSON.stringify(f.specs)) { nv.specs = f.specs; changed = true; }
          if (f.compat && v.compat !== f.compat) { nv.compat = f.compat; changed = true; }
          return nv;
        });
        if (f.price != null && !o.affectsPrice) { changed = true; return Object.assign({}, o, { values, affectsPrice: true }); }
        return Object.assign({}, o, { values });
      });
      if (!changed) return { changed: false };
      const ps = []; options.forEach(o => { if (o.affectsPrice) (o.values || []).forEach(v => { const x = Number(v && v.price || 0); if (x > 0) ps.push(x); }); });
      const next = Object.assign({}, sp, { options }); if (f.price != null) next.price = ps.length ? Math.min.apply(null, ps) : 0;
      return { changed: true, sid: sp.id, products: prods.map(x => x === sp ? next : x) };
    });
  }

  /* ══ (TASK-0300 · المالك seq 322) «لازم يحمل له أثناء الانترو، يفتح له الواجهة فوراً … وفي الخلفية تنزل»
     نسخةٌ خفيفة من واجهة المتجر — ملفّ JSON في التخزين العامّ للقاعدة الرئيسية (products-images/store/home.json · يُضغط brotli ⇒ ~عُشر الكتالوج):
     بلا مواصفات/وصف/توافق/أسماء بديلة · أوّل ٣ صور · قيم الخيارات بلا مواصفات. تُعاد كتابتها بعد كلّ حفظٍ للمتجر من صفحات الموظّفين
     (اعتراض fetch هنا + نداءٌ صريح من أدمن المتجر) ومن المتجر نفسه لموظّفٍ يفتحه والنسخة قديمة. لا تغيير على أيّ قاعدة. ══ */
  const HOME_PATH = 'store/home.json';
  function homeUrl() { const d = M(); return d ? d.url + '/storage/v1/object/public/products-images/' + HOME_PATH : ''; }
  /* نفس شرط الإخفاء بـstore.html (GMT_GATE_HIDE: صور · مواصفات) — t_store_light بيقارنهم */
  function homeOk(p) {
    if (!p || p.is_package || p.package_items) return true;
    const im = (Array.isArray(p.images) ? p.images : []).some(u => typeof u === 'string' && u) || !!p.image_url;
    return im && ((Array.isArray(p.specs) ? p.specs : []).some(x => x && String(x.value || '').trim()) || String(p.description || '').trim().length >= 20);
  }
  function homeBuild(rec) {
    const strip = (o, keys) => { const x = Object.assign({}, o); keys.forEach(k => delete x[k]); return x; };
    const products = (Array.isArray(rec && rec.products) ? rec.products : []).map(p => {
      /* (seq B687) video_url يبقى في النسخة الخفيفة: النقطة الحمراء على بطاقة المنتج الذي له فيديو تظهر فوراً */
      const x = strip(p, ['specs', 'description', 'compat', 'alt_names', 'search_terms', 'images_hidden']);
      /* (TASK-A0557 · سجلّ الأخطاء: «الطلب استغرق … ثانية: GET store/home.json» عند زبائن المتجر) البطاقة تعرض الصورة الأولى فقط
         (_buildProductCard: images[0]) — الصور كانت ٤٢٪ من الملفّ ⇒ صورةٌ واحدة (٧٨ ⇐ ٦٤ ك.ب مضغوطاً) · البقيّة مع الكتالوج الكامل */
      if (Array.isArray(p.images)) x.images = p.images.filter(u => !/^data:/i.test(String(u || ''))).slice(0, 1);   // صورةٌ مضمّنة (base64) لا تُضغط ⇒ تنتظر الكتالوج الكامل
      /* (STO-F96) الخفيفة بلا مواصفات ⇒ بوّابة الاكتمال بالمتجر (gmtIncomplete) كانت تخفي كلّ منتجاتها ⇒ متجر فاضي لحدّ ما ينزل الكامل ورسم مرّتين. النتيجة بتنحسب هون: 1 = بينعرض */
      x._ok = homeOk(p) ? 1 : 0;
      if (Array.isArray(p.options)) x.options = p.options.map(o => Array.isArray(o && o.values) ? Object.assign({}, o, { values: o.values.map(v => v && typeof v === 'object' ? strip(v, ['specs', 'compat']) : v) }) : o);
      return x;
    });
    return Object.assign(strip(rec || {}, ['products']), { products, __light: true, __src_updated_at: (rec && rec.updated_at) || null, __built_at: new Date().toISOString() });
  }
  async function homeUpload(rec) {
    const d = M(); if (!d || !rec || !Array.isArray(rec.products) || !rec.products.length) return false;
    const body = JSON.stringify(homeBuild(Object.assign({}, rec, { products: await withInvPrices(rec.products) })));
    const w = await fetch(d.url + '/storage/v1/object/products-images/' + HOME_PATH, { method: 'POST',
      headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'max-age=60' }, body });
    return w.ok;
  }
  let _homeT = null, _homeBusy = false;
  /* بعد حفظٍ للمتجر: يُقرأ السجلّ الطازج (بعد ٣ ث — حفظاتٌ متتالية تُجمع) وتُرفع النسخة الخفيفة */
  function homePublish(rec) {
    clearTimeout(_homeT);
    return new Promise(res => {
      _homeT = setTimeout(async () => {
        if (_homeBusy) { res(false); return; } _homeBusy = true;
        try {
          let r = rec;
          if (!r) { const s = S(); const g = await fetch(s.url + '/rest/v1/gmt_store?id=eq.1&select=*', { headers: { apikey: s.key, Authorization: 'Bearer ' + s.key } }); r = g.ok ? ((await g.json()) || [])[0] : null; }
          res(await homeUpload(r));
        } catch (_) { res(false); } finally { _homeBusy = false; }
      }, rec ? 0 : 3000);
    });
  }
  /* النسخة المنشورة أقدم من هذا السجلّ؟ ⇒ تُرفع (يستدعيه المتجر لموظّفٍ يفتحه) */
  async function homeRefreshIfStale(rec) {
    try {
      const g = await fetch(homeUrl(), { cache: 'no-store' });
      const cur = g.ok ? await g.json() : null;
      if (cur && cur.__src_updated_at && rec && cur.__src_updated_at === rec.updated_at) return false;
      return await homeUpload(rec);
    } catch (_) { return false; }
  }
  /* كلّ كتابةٍ ناجحة على سجلّ المتجر من هذه الصفحة (الجرد · المزامنة · صفحة التعديل · المواصفات) ⇒ نشرٌ مؤجَّل */
  try {
    if (global.fetch && !global.__gmtHomeHook) {
      global.__gmtHomeHook = true;
      const _f = global.fetch.bind(global);
      global.fetch = function (input, init) {
        const p = _f(input, init);
        try {
          const url = typeof input === 'string' ? input : (input && input.url) || '', m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          const s = S();
          if (s && (m === 'PATCH' || m === 'POST') && url.indexOf(s.url + '/rest/v1/gmt_store') === 0) {
            /* (TASK-0340) الصفحة نفسها كتبت المتجر صراحةً (شاشة تعديل المنتج: «الاسم/السعر في المتجر») ⇒ قيمها هي الحكم،
               لا نكتب فوقها اسم/سعر الجرد المنتظرَين في الطابور (كتابة المزامنة الداخلية لا تمرّ هنا: edit() يُعلَّم) */
            if (!(init && init.__gmtSyncWrite)) { _pq.clear(); _nq.clear(); }
            p.then(r => { if (r && r.ok) homePublish(); }).catch(() => {});
          }
        } catch (_) {}
        return p;
      };
    }
  } catch (_) {}

  /* ══ (TASK-0339 · المالك seq 567/573) «أسعار البيع تتسعّر فوراً في الجرد والمتجر وتتزامن»
     الجذر: سعر المنتج يُكتب في الجرد من أماكن كثيرة (فاتورة الشراء · الشحنة · الشراء الفوري · الجرد · الأدوات)، والمتجر
     سجلٌّ منفصل لا يعرف بذلك — فقط شاشة «تعديل المنتج» كانت تنقل السعر. فكان المتجر يبقى على سعرٍ قديم أو صفر.
     الحلّ في مكانٍ واحد: كلّ كتابةٍ ناجحة لسعر منتج (PATCH على products?id=eq.X فيها price) ⇒ تُجمع خلال ثانيتين
     وتُطبَّق على قائمة المتجر المربوطة (inv_id أو رابط المتجر) وعلى قيمته داخل عائلة (خيار بسعر) — بلا نسخة منطقٍ في كل صفحة. ══ */
  const _pq = new Map(), _nq = new Map(); let _pt = null;
  function queuePrice(id, price) {
    if (id == null || !(Number(price) >= 0)) return;
    _pq.set(String(id), Number(price)); _qAt.set('p' + id, ++_seq); clearTimeout(_pt); _pt = setTimeout(flushPrices, 2000);
  }
  /* (TASK-0340 · المالك seq 575 «أيّ تغيير في أيّ مكان يؤدّي إلى الكلّ … الاسم أو الصورة أو ترتيب الصور أو السعر») */
  function queueName(id, name) {
    if (id == null || !String(name || '').trim()) return;
    _nq.set(String(id), String(name).trim()); _qAt.set('n' + id, ++_seq); clearTimeout(_pt); _pt = setTimeout(flushPrices, 2000);
  }
  /* ══ (PUR-F33) المنتج يلي انسعّر وقائمته بقسم «منتجات مخفية» ⇒ بتنتقل لقسم إخوته لحالها.
     قبل: gmt_store_promote_stubs بترقّي المخفي إذا كان بلا صور بس؛ يلي إله صورة وسعره صفر كان يضلّ مخفي بعد ما ينسعّر.
     الشروط: سعر > 0 · صورة · قسم بالجرد · مو keep_hidden (المالك خبّاها قصداً) · مو عائلة · وكان سعر القائمة صفر (أوّل تسعير بس). */
  const HID = 'c_hidden_products';
  const catsOf = p => { const a = (Array.isArray(p && p.category_ids) && p.category_ids.length) ? p.category_ids : [p && p.category_id]; return a.filter(Boolean).map(String); };
  const isHid = p => { const c = catsOf(p); return !c.length || c.every(x => x === HID); };
  /* القسم = الأكتر تكراراً بين قوائم نفس القسم الفرعي بالجرد، وإلا نفس القسم الرئيسي · بلا إخوة ⇒ '' (بتضلّ مخفية، ما منحزر) */
  function pickCat(prods, sibs, sub) {
    const by = new Map(sibs.map(r => [String(r.id), r]));
    const top = same => { const n = new Map(); prods.forEach(x => { const r = x && by.get(String(x.inv_id || '')), c = String((x && x.category_id) || ''); if (r && c && c !== HID && same(r)) n.set(c, (n.get(c) || 0) + 1); });
      return [...n.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0])[0] || ''; };
    return (sub && top(r => String(r.cat_sub || '') === String(sub))) || top(() => true);
  }
  function unhide(sp, inv, sibs, prods) {
    if (!inv || !inv.cat_main || String(sp.keep_hidden) === 'true' || !isHid(sp)) return null;
    const imgs = (Array.isArray(sp.images) && sp.images.length) ? sp.images : [...new Set([].concat(Array.isArray(inv.images) ? inv.images : [], inv.image_url || []).filter(u => /^https:\/\//.test(String(u || ''))))].slice(0, 7);
    if (!imgs.length) return null;
    const c = pickCat(prods, sibs, inv.cat_sub); if (!c) return null;
    return { images: imgs, category_id: c, category_ids: [c], promoted_from_stub: new Date().toISOString().slice(0, 10) };
  }
  /* دفعة وحدة بالمرّة: اللي بيتسعّر والرفع شغّال بينجمع كلّه بالدفعة يلي بعدها (مو رفعة لكلّ منتج) */
  let _fl = null, _flNext = null, _fails = 0;
  function flushPrices() {
    if (_flNext) return _flNext;
    if (_fl) return (_flNext = _fl.then(() => { _flNext = null; return flushPrices(); }));
    return (_fl = flushNow().finally(() => { _fl = null; }));
  }
  async function flushNow() {
    if (!_pq.size && !_nq.size) return { changed: false };
    const batch = new Map(_pq); _pq.clear();
    const names = new Map(_nq); _nq.clear(); const at = new Map(_qAt);
    const d = M(); let urls = {}; const inv = {}, sibs = {};
    try {
      const ids = [...new Set([...batch.keys(), ...names.keys()])].filter(x => /^[0-9a-f-]{8,}$/i.test(x));
      if (d && ids.length) {
        const g = await fetch(d.url + '/rest/v1/products?select=id,store_url,cat_main,cat_sub,image_url,images&id=in.(' + ids.join(',') + ')', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
        if (g.ok) (await g.json()).forEach(r => { urls[String(r.id)] = sidOf(r.store_url); inv[String(r.id)] = r; });
        for (const m of new Set([...batch.keys()].filter(id => batch.get(id) > 0 && inv[id] && inv[id].cat_main).map(id => inv[id].cat_main))) {
          const q = await fetch(d.url + '/rest/v1/products?select=id,cat_sub&cat_main=eq.' + encodeURIComponent(m) + '&limit=1000', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
          if (q.ok) sibs[m] = await q.json();
        }
      }
    } catch (_) {}
    try {
      const res = await edit(prods => {
        let changed = false; const touched = [], shown = [];
        const out = prods.map(sp => {
          if (!sp) return sp;
          let next = sp; const live = (k, id, val) => !(_own.get(k + sp.id + '|' + (val ? id : '')) > (at.get(k + id) || 0));
          const own = [...batch.keys()].find(id => live('p', id) && (String(sp.inv_id || '') === id || (urls[id] && String(sp.id) === urls[id])));
          if (own != null && Number(sp.price || 0) !== batch.get(own) && !famIds(sp).length) {
            next = Object.assign({}, next, { price: batch.get(own) }); changed = true; touched.push(sp.name || sp.id);
            const up = batch.get(own) > 0 && !(Number(sp.price) > 0) ? unhide(sp, inv[own], sibs[(inv[own] || {}).cat_main] || [], prods) : null;
            if (up) { Object.assign(next, up); shown.push(sp.name || sp.id); }
          }
          /* الاسم: قائمةٌ لمنتجٍ واحد فقط (العائلة اسمها اسم المجموعة «فلتر UV» — لا يُستبدل باسم أحد أقطارها) */
          const ownN = [...names.keys()].find(id => live('n', id) && (String(sp.inv_id || '') === id || (urls[id] && String(sp.id) === urls[id])));
          if (ownN != null && !famIds(sp).length && String(sp.name || '') !== names.get(ownN)) {
            next = Object.assign({}, next, { name: names.get(ownN) }); changed = true; touched.push(names.get(ownN));
          }
          if (famIds(sp).some(id => batch.has(id) && live('p', id, 1))) {
            let fc = false;
            const options = (next.options || []).map(o => {
              const values = (o.values || []).map(v => {
                if (!v || !batch.has(String(v.inv_id || '')) || !live('p', String(v.inv_id), 1)) return v;
                const np = priceFor(v, batch.get(String(v.inv_id))); if (Number(v.price || 0) === np) return v;
                fc = true; return Object.assign({}, v, { price: np });
              });
              return fc && !o.affectsPrice ? Object.assign({}, o, { values, affectsPrice: true }) : Object.assign({}, o, { values });
            });
            if (fc) {
              const ps = []; options.forEach(o => { if (o.affectsPrice) (o.values || []).forEach(v => { const x = Number(v && v.price || 0); if (x > 0) ps.push(x); }); });
              next = Object.assign({}, next, { options, price: ps.length ? Math.min.apply(null, ps) : Number(next.price || 0) });
              changed = true; touched.push(sp.name || sp.id);
            }
          }
          return next;
        });
        return changed ? { changed: true, products: out, touched, shown } : { changed: false };
      });
      if (res && res.changed && res.shown.length) audit({ action: 'store_unhide', field: 'category_id', entity_name: res.shown.slice(0, 20).join(' · '), reason: 'PUR-F33: انسعّر أوّل مرّة ⇒ طلع من «منتجات مخفية» لقسم إخوته' });
      if (res && res.changed) audit({ action: 'price_sync', field: names.size ? 'price,name' : 'price', entity_name: (res.touched || []).slice(0, 20).join(' · '), new_value: JSON.stringify([...batch.entries()].slice(0, 50)), reason: 'المالك seq 573: سعر الجرد ⇐ المتجر فوراً' });
      _fails = 0; return res;
    } catch (e) { batch.forEach((v, k) => { if (!_pq.has(k)) _pq.set(k, v); }); names.forEach((v, k) => { if (!_nq.has(k)) _nq.set(k, v); }); clearTimeout(_pt); _pt = setTimeout(flushPrices, Math.min(60000, 15000 * Math.pow(2, _fails++))); return { changed: false, error: String(e && e.message || e) }; }
  }
  try {
    if (global.fetch && !global.__gmtPriceHook) {
      global.__gmtPriceHook = true;
      const _f2 = global.fetch.bind(global);
      global.fetch = function (input, init) {
        const p = _f2(input, init);
        try {
          const url = typeof input === 'string' ? input : (input && input.url) || '', m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          const d = M(), mm = /\/rest\/v1\/products\?(?:[^#]*&)?id=eq\.([^&]+)/.exec(url);
          const fromStore = !!(init && init.__gmtFromStore);   /* كتابةٌ قادمة من المتجر ⇒ لا ترجع إليه */
          if (d && m === 'PATCH' && mm && !fromStore && url.indexOf(d.url) === 0 && init && typeof init.body === 'string' && /"(price|name)"/.test(init.body)) {
            let b = null; try { b = JSON.parse(init.body); } catch (_) {}
            const pid = decodeURIComponent(mm[1]);
            if (b && !Array.isArray(b)) p.then(r => {
              if (!r || !r.ok) return;
              if (b.price != null) queuePrice(pid, b.price);   /* السعر كما في الجرد — المتجر يعرضه ناقص سنت (seq 577) */
              if (b.name != null) queueName(pid, b.name);
            }).catch(() => {});
          }
        } catch (_) {}
        return p;
      };
    }
  } catch (_) {}


  /* ══ (المالك seq 775 · «على الطريق») منتجات فواتير الشراء التي حالتها transit ⇒ p.incoming = {eta, from} على قائمة المتجر
     (المطابقة كـ flushPrices: inv_id ثمّ رابط المتجر ثمّ الباركود) · الفاتورة التي وصلت ⇒ يُحذف الحقل. لا كتابة إن لم يتغيّر شيء. ══ */
  async function refreshIncoming() {
    const d = M(); if (!d) return { changed: false };
    const H = { apikey: d.key, Authorization: 'Bearer ' + d.key };
    try {
      const r = await fetch(d.url + '/rest/v1/import_log?status=eq.transit&select=inv_number,inv_type,eta_date,items_snapshot', { headers: H });
      if (!r.ok) return { changed: false, error: 'HTTP ' + r.status };
      const invs = (await r.json()) || [];
      const byId = new Map(), byBc = new Map();
      const better = (m, k, v) => { const o = m.get(k); if (!o || (v.eta && (!o.eta || v.eta < o.eta))) m.set(k, v); };
      invs.forEach(iv => {
        if (!iv || !iv.eta_date) return;
        const v = { eta: String(iv.eta_date).slice(0, 10), from: /germ|de/i.test(String(iv.inv_type || '')) ? 'germany' : (/chin|cn/i.test(String(iv.inv_type || '')) ? 'china' : String(iv.inv_type || '')) };
        let items = iv.items_snapshot; if (typeof items === 'string') { try { items = JSON.parse(items); } catch (_) { items = []; } }
        (Array.isArray(items) ? items : []).forEach(it => { if (!it) return; if (it.id != null && it.id !== '') better(byId, String(it.id), v); if (it.barcode) better(byBc, String(it.barcode), v); });
      });
      /* رابط المتجر لمنتجات الجرد المعنيّة (id ⇒ sid) */
      const sidToInv = new Map(); const ids = [...byId.keys()].filter(x => /^[0-9a-f-]{8,}$/i.test(x));
      if (ids.length) { try { const g = await fetch(d.url + '/rest/v1/products?select=id,store_url&id=in.(' + ids.join(',') + ')', { headers: H }); if (g.ok) (await g.json()).forEach(x => { const sid = sidOf(x.store_url); if (sid) sidToInv.set(sid, String(x.id)); }); } catch (_) {} }
      const pick = (invId, sid, bc) => (invId != null && invId !== '' && byId.get(String(invId))) || (sid != null && sidToInv.has(String(sid)) && byId.get(sidToInv.get(String(sid)))) || (bc && byBc.get(String(bc))) || null;
      const same = (a, b) => (!a && !b) || (a && b && a.eta === b.eta && a.from === b.from);
      const res = await edit(prods => {
        let changed = false;
        const setInc = (o, inc) => {
          if (same(o.incoming, inc)) return o;
          changed = true; const n = Object.assign({}, o); if (inc) n.incoming = { eta: inc.eta, from: inc.from }; else delete n.incoming; return n;
        };
        const out = prods.map(sp => {
          if (!sp) return sp;
          let next = setInc(sp, pick(sp.inv_id, sp.id, sp.barcode));
          if (Array.isArray(next.options)) {
            let oc = false;
            const options = next.options.map(o => {
              if (!o || !Array.isArray(o.values)) return o;
              const values = o.values.map(v => {
                if (!v || typeof v !== 'object' || (!v.inv_id && !v.barcode)) return v;
                const nv = setInc(v, pick(v.inv_id, null, v.barcode)); if (nv !== v) oc = true; return nv;
              });
              return Object.assign({}, o, { values });
            });
            if (oc) next = Object.assign({}, next, { options });
          }
          return next;
        });
        return changed ? { changed: true, products: out } : { changed: false };
      });
      if (res && res.changed) { try { await homePublish(); } catch (_) {} }
      return res || { changed: false };
    } catch (e) { return { changed: false, error: String(e && e.message || e) }; }
  }

  /* ══ (TASK-0340 · المالك seq 575) الاتجاه المعاكس: ما يتغيّر في «إدارة المتجر» يصل للجرد ونقطة البيع وفواتير الشراء
     قائمة لمنتجٍ واحد (inv_id): الاسم · السعر · الصور وترتيبها (الصورة الأولى = صورة المنتج) · عائلة: سعر كلّ قيمة ⇒ سعر منتجها.
     oldList/newList = قوائم المتجر قبل الحفظ وبعده. الكتابة موسومة كي لا تعود فتكتب المتجر مرّة ثانية. ══ */
  async function listingToInv(oldList, newList) {
    const d = M(); if (!d) return 0;
    const oldBy = new Map((oldList || []).filter(Boolean).map(x => [String(x.id), x]));
    const ups = new Map();
    const add = (id, k, v) => { if (id == null || id === '') return; const o = ups.get(String(id)) || {}; o[k] = v; ups.set(String(id), o); };
    (newList || []).forEach(sp => {
      if (!sp) return; const o = oldBy.get(String(sp.id)); if (!o) return;
      if (famIds(sp).length) {
        (sp.options || []).forEach(op => (op && op.values || []).forEach(v => {
          if (!v || !v.inv_id || v.price == null || isBundle(v)) return;
          const ov = ((o.options || []).find(x => x && x.name === op.name) || {}).values || [];
          const same = ov.filter(x => x && !isBundle(x) && String(x.inv_id || '') === String(v.inv_id)), old = same.find(x => x.name === v.name) || same[0];
          if (old && Number(old.price || 0) !== Number(v.price || 0) && Number(v.price) > 0) add(v.inv_id, 'price', Number(v.price));
        }));
        return;
      }
      if (!sp.inv_id) return;
      if (String(o.name || '') !== String(sp.name || '') && String(sp.name || '').trim()) add(sp.inv_id, 'name', String(sp.name).trim());
      if (Number(o.price || 0) !== Number(sp.price || 0) && Number(sp.price) > 0) add(sp.inv_id, 'price', Number(sp.price));
      const oi = Array.isArray(o.images) ? o.images : [], ni = (Array.isArray(sp.images) ? sp.images : []).filter(u => u && !/^data:/i.test(String(u)));
      if (ni.length && JSON.stringify(oi) !== JSON.stringify(sp.images || [])) { add(sp.inv_id, 'images', ni); add(sp.inv_id, 'image_url', ni[0]); }
    });
    let n = 0;
    for (const [id, upd] of ups) {
      try {
        const r = await fetch(d.url + '/rest/v1/products?id=eq.' + encodeURIComponent(id), { method: 'PATCH', __gmtFromStore: true,
          headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(upd) });
        if (r.ok) { n++; audit({ action: 'store_to_inv', entity: 'products', entity_id: id, field: Object.keys(upd).join(','), new_value: JSON.stringify(upd).slice(0, 500), reason: 'المالك seq 575: تعديل من إدارة المتجر ⇐ الجرد' }); }
      } catch (_e) { window.gmtSwallow && gmtSwallow('مزامنة المتجر ⇐ الجرد (PATCH products)', _e); }
    }
    return n;
  }

  global.GMTStoreSync = { write, removeFor, mergeInto, sidOf, famIds, familyOf, imgsAfter, listingImagesToInv, setValueFields, invPriced, withInvPrices, homeBuild, homeUrl, homePublish, homeRefreshIfStale, queuePrice, queueName, flushPrices, refreshIncoming, listingToInv };
})(window);
