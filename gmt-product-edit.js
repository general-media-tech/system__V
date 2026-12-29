/* ═══════════════════════════════════════════════════════════════════════════
   gmt-product-edit.js — صفحة تعديل كلّ بيانات المنتج: الجرد · الأسعار · جدول المواصفات · المتجر
   أُنشئ: 2026-10-27 · TASK-0201 (المالك seq 133) — للأدمن فقط

   طلبُك: «صفحه تعديل بيانات المنتج … بعدل فيه كل شيء سواء في المتجر او في الجرد او في الجدول او في الفئه او في فئته في المتجر
   او في الاسامي الاخرى او في تصنيف او كل شيء كل شيء كل شيء عنه حتى الاسعار».
   صفحةٌ واحدة (ملء الشاشة) بأقسام:
     ① الجرد: الاسم · المختصر · الباركود · المجموعة · التصنيف · الماركة · الأسماء الأخرى (تُضاف لكلمات البحث)
     ② الأسعار: البيع · الجملة · الحدّ الأدنى (والتكلفة للقراءة — تكتبها فواتير الشراء) · السعر واحد، والمتجر بيقراه من هون (seq 2408)
     ③ جدول المواصفات: صفوفٌ تُعدَّل وتُضاف وتُحذف · الوصف · الموديل · التوافق
     ④ المتجر (إن كان مربوطاً): الاسم فيه · أقسامه · وصفه · صوره (ترتيب · حذف · إضافة · «صورة الجرد»)
   «💾 احفظ» يكتب ما تغيّر فقط: الجرد عبر دالّة الصفحة (saveInv) ثمّ منتج المتجر المربوط بكتابةٍ مشروطة واحدة (GMTSpecs.pushToStore).
   الكميات لا تُعدَّل من هنا (لها النقل والجرد وإعادة الإنشاء).

   GMTProductEdit.open(p, { saveInv(patch) ⇒ Promise<{error}>, groups, categories, onSaved(p2) })
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTProductEdit) return;
  var doc = global.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function asObj(sp) { if (!sp) return {}; if (typeof sp === 'string') { try { sp = JSON.parse(sp); } catch (_) { return {}; } } return (sp && typeof sp === 'object' && !Array.isArray(sp)) ? sp : {}; }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? Math.round(n * 100) / 100 : 0; }
  function storeDb() { return global.GMT_DB && GMT_DB.STORE && GMT_DB.STORE.url ? GMT_DB.STORE : null; }
  async function storeRec() {
    var D = storeDb(); if (!D) return null;
    var r = await fetch(D.url + '/rest/v1/gmt_store?id=eq.1&select=categories,products', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } });
    if (!r.ok) throw new Error('المتجر HTTP ' + r.status);
    return (await r.json())[0] || null;
  }
  /* (TASK-0233 · المالك seq 161) «… وايضا تتعبى هي الماركه تلقائيا»: الماركة الفارغة تُستنتج من الاسم والأسماء الأخرى وجدول المواصفات —
     من ماركات منتجاتك الموجودة (ctx.brands) + قائمة الماركات الشائعة · وبالعربية (كانون · سوني …). تُكتب في الحقل «تلقائياً» قابلةً للتعديل. */
  var BRANDS = ['Canon', 'Sony', 'Nikon', 'Fujifilm', 'Panasonic', 'Olympus', 'Leica', 'Godox', 'SanDisk', 'Lexar', 'Kingston', 'Samsung', 'Sigma', 'Tamron', 'Tokina', 'Viltrox',
    'Yongnuo', 'Meike', '7artisans', 'DJI', 'Zhiyun', 'GoPro', 'Insta360', 'Rode', 'Boya', 'Saramonic', 'Hollyland', 'Manfrotto', 'Benro', 'Ulanzi', 'SmallRig', 'Neewer',
    'Aputure', 'Profoto', 'Elinchrom', 'Westcott', 'Nanlite', 'Jinbei', 'Hoya', 'K&F Concept', 'Epson', 'HP', 'Peak Design', 'Lowepro', 'Vanguard', 'Feiyu', 'Moza', 'Sirui'];
  var AR = { 'كانون': 'Canon', 'كانن': 'Canon', 'سوني': 'Sony', 'نيكون': 'Nikon', 'فوجي': 'Fujifilm', 'فوجي فيلم': 'Fujifilm', 'باناسونيك': 'Panasonic', 'غودوكس': 'Godox', 'جودوكس': 'Godox',
    'قودوكس': 'Godox', 'سانديسك': 'SanDisk', 'سان ديسك': 'SanDisk', 'ليكسار': 'Lexar', 'كينغستون': 'Kingston', 'سامسونغ': 'Samsung', 'سيغما': 'Sigma', 'سيجما': 'Sigma', 'تامرون': 'Tamron',
    'يونغنو': 'Yongnuo', 'دي جي آي': 'DJI', 'ژيون': 'Zhiyun', 'زيون': 'Zhiyun', 'غوبرو': 'GoPro', 'رود': 'Rode', 'بويا': 'Boya', 'مانفروتو': 'Manfrotto', 'أولانزي': 'Ulanzi', 'سمول ريغ': 'SmallRig', 'نيوير': 'Neewer' };
  function guessBrand(p, known) {
    p = p || {}; var sp = asObj(p.specs);
    var direct = String(p.brand || sp.__brand || sp['الماركة'] || sp['العلامة التجارية'] || sp.Brand || sp.brand || '').trim();
    if (direct) return direct;
    var list = [], seen = {};
    [].concat(known || [], BRANDS).forEach(function (b) { b = String(b || '').trim(); var k = b.toLowerCase(); if (b && b.length > 1 && !seen[k]) { seen[k] = 1; list.push(b); } });
    list.sort(function (a, b) { return b.length - a.length; });      // الأطول أوّلاً («K&F Concept» قبل «K»)
    var hay = [p.name, p.short, p.alt_names, p.search_terms].filter(Boolean).join(' · ');
    for (var i = 0; i < list.length; i++) {
      var b = list[i], re = new RegExp('(^|[^A-Za-z0-9])' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'i');
      if (re.test(hay)) return b;
    }
    var ar = Object.keys(AR).sort(function (a, b) { return b.length - a.length; });
    for (var j = 0; j < ar.length; j++) if (hay.indexOf(ar[j]) !== -1) return AR[ar[j]];
    return '';
  }
  /* كتابةٌ مشروطة على الكتالوج الطازج (updated_at) — كالجسر: mut(products) ⇒ مصفوفةٌ جديدة أو null (لا كتابة) */
  /* (CAT-F03a) فحصٌ صافٍ لتعارض الأسماء البديلة عبر المجموعات — لا يغيّر بيانات المنتج. */
  function aliasConflicts(inv, others) {
    if (!inv || typeof inv !== 'object') return [];
    function parts(value) {
      return String(value || '').split(/\s*[,،·|\n]+\s*/).map(function (x) { return x.trim(); }).filter(function (x) { return key(x).length >= 4; });
    }
    function key(value) {
      return String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u064B-\u065F\u0670]/g, '');
    }
    var group = String(inv.group_name || '').trim(), groupKey = key(group);
    if (!groupKey) return [];
    var own = parts(inv.alt_names), rows = Array.isArray(others) ? others : [], out = [];
    own.forEach(function (phrase) {
      if (out.length >= 5) return;
      var wanted = key(phrase); if (!wanted) return;
      var found = [], seen = {};
      rows.forEach(function (other) {
        if (!other || typeof other !== 'object' || String(other.id) === String(inv.id)) return;
        var otherGroup = String(other.group_name || '').trim(), otherGroupKey = key(otherGroup);
        if (!otherGroupKey || otherGroupKey === groupKey) return;
        if (!parts(other.alt_names).some(function (x) { return key(x) === wanted; })) return;
        var idKey = String(other.id);
        if (seen[idKey]) return; seen[idKey] = true;
        if (found.length < 5) found.push({ id: other.id, name: other.name || '', group_name: other.group_name || '' });
      });
      if (found.length) out.push({ phrase: phrase, products: found });
    });
    return out.slice(0, 5);
  }
  /* (TASK-0383 · المالك seq C1314 — بعد دمج #28 جهازٌ بكاش قديم أعاد قائمة متجر «ترايبود3366_s» لمنتجٍ انحذف من الجرد)
     كلّ inv_id جديد أو متغيّر بالكتالوج يُتأكَّد وجوده بالجرد قبل الكتابة — منتجٌ محذوف ⇒ لا قائمة يتيمة. */
  function invIdsOf(arr) {
    var m = {};
    (arr || []).forEach(function (x) {
      if (!x) return; if (x.inv_id != null && x.inv_id !== '') m[String(x.inv_id)] = 1;
      (Array.isArray(x.options) ? x.options : []).forEach(function (o) { ((o && o.values) || []).forEach(function (v) { if (v && typeof v === 'object' && v.inv_id != null && v.inv_id !== '') m[String(v.inv_id)] = 1; }); });
    });
    return m;
  }
  async function invMissing(ids) {
    ids = (ids || []).filter(function (x) { return /^[0-9a-f-]{36}$/i.test(String(x)); }); if (!ids.length) return [];
    var D = (global.GMT_DB && GMT_DB.MAIN) || ((global.GMT_CONFIG || {}).DATABASES || {}).MAIN; if (!D) return [];
    try {
      var r = await fetch(D.url + '/rest/v1/products?select=id&id=in.(' + ids.join(',') + ')', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key }, cache: 'no-store' });
      if (!r.ok) return [];   /* تعذّر الفحص (انقطاع) ⇒ لا نمنع الحفظ — الحارس للمحذوف فعلاً لا للشبكة */
      var have = {}; ((await r.json()) || []).forEach(function (x) { have[String(x.id)] = 1; });
      return ids.filter(function (x) { return !have[x]; });
    } catch (_) { return []; }
  }
  async function storeWrite(mut) {
    var D = storeDb(); if (!D) throw new Error('قاعدة المتجر غير مهيّأة');
    var H = { apikey: D.key, Authorization: 'Bearer ' + D.key };
    for (var i = 0; i < 3; i++) {
      var r = await fetch(D.url + '/rest/v1/gmt_store?id=eq.1&select=id,products,updated_at', { headers: H });
      if (!r.ok) throw new Error('المتجر HTTP ' + r.status);
      var rec = (await r.json())[0]; if (!rec) throw new Error('سجلّ المتجر غير موجود');
      var prev = (Array.isArray(rec.products) ? rec.products : []);
      var next = mut(prev.slice()); if (!next) return null;
      var before = invIdsOf(prev), after = invIdsOf(next), fresh = Object.keys(after).filter(function (k) { return !before[k]; });
      if (fresh.length) { var gone = await invMissing(fresh); if (gone.length) throw new Error('هذا المنتج انحذف من الجرد (أو دُمج بغيره) — حدّث الصفحة. لم يُكتب شيء بالمتجر'); }
      var u = D.url + '/rest/v1/gmt_store?id=eq.1&select=id', body = { products: next };
      if ('updated_at' in rec) { u += rec.updated_at ? '&updated_at=eq.' + encodeURIComponent(rec.updated_at) : '&updated_at=is.null'; body.updated_at = new Date().toISOString(); }
      var w = await fetch(u, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, H), body: JSON.stringify(body) });
      if (!w.ok) throw new Error('حفظ المتجر HTTP ' + w.status);
      var rows = await w.json().catch(function () { return null; });
      if (Array.isArray(rows) && rows.length) { try { localStorage.removeItem('sbc_store'); } catch (_) {} return next; }
    }
    throw new Error('الكتالوج يتغيّر من جهةٍ أخرى — أعد المحاولة');
  }
  /* (CAT-F02) بحث القوائم الثلاث (ربط · خيار · إضافة خيار) من المحرّك المشترك — وما لقي شي ⇒ [] فيشتغل البحث القديم بالكلمات */
  function pick(q, list) { var G = global.GMTSuggest; q = String(q || '').trim(); return q && G && G.search ? G.search(q, list, 8) : []; }
  function storePageUrl(id) { try { return new URL('store.html', global.location.href).href + '#product=' + encodeURIComponent(id); } catch (_) { return 'store.html#product=' + encodeURIComponent(id); } }
  function isHttp(u) { return /^https?:\/\//i.test(String(u || '')); }
  function realImg(u) { return global.GMTUtil && GMTUtil.imgUrl ? GMTUtil.imgUrl(u) : String(u || '').trim(); }   // (TASK-0258) رابط نتيجة غوغل ⇒ الصورة
  /* (TASK-0348) مفتاح الصورة بلا الاستضافة: …/products-images/X (Supabase) ≡ …/system__V/img/p/X (GitHub) */
  function imgKey(u) { return String(u || '').trim().replace(/[?#].*$/, '').replace(/^.*\/storage\/v1\/object\/public\/products-images\//, '').replace(/^.*\/system__V\/img\/p\//, ''); }
  function ownHosted(u) { return /\/\/general-media-tech\.github\.io\/system__V\/img\//.test(String(u || '')); }
  function css() {
    if (doc.getElementById('gmt-pe-css')) return;
    var s = doc.createElement('style'); s.id = 'gmt-pe-css';
    s.textContent =
      '#gmt-pe{position:fixed;inset:0;z-index:2147483100;background:#f3f4f6;display:flex;flex-direction:column;direction:rtl;font-family:Cairo,Tajawal,system-ui,sans-serif;color:#0f1219}' +
      '#gmt-pe .pe-top{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-bottom:1px solid #e5e7eb}' +
      '#gmt-pe .pe-top b{flex:1;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#gmt-pe button{font:inherit;font-weight:800;cursor:pointer;border-radius:10px;border:1px solid #e5e7eb;background:#fff;padding:8px 12px;font-size:13px}' +
      '#gmt-pe button.p{background:#D5001C;border-color:#D5001C;color:#fff}#gmt-pe button:disabled{opacity:.5}' +
      '#gmt-pe .pe-body{flex:1;overflow:auto;padding:12px;display:grid;gap:12px;align-content:start;max-width:980px;width:100%;margin:0 auto;box-sizing:border-box}' +
      '@media(min-width:900px){#gmt-pe .pe-body{grid-template-columns:1fr 1fr}#gmt-pe .pe-wide{grid-column:1/-1}}' +
      '#gmt-pe section{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:12px}' +
      '#gmt-pe h3{margin:0 0 10px;font-size:14px;font-weight:900}' +
      '#gmt-pe label{display:block;font-size:12px;font-weight:800;color:#374151;margin-bottom:8px}' +
      '#gmt-pe input,#gmt-pe textarea,#gmt-pe select{display:block;width:100%;box-sizing:border-box;margin-top:4px;border:1px solid #d1d5db;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;background:#fff;color:inherit}' +
      '#gmt-pe input[type=checkbox]{display:inline-block;width:auto;margin:0 0 0 6px}' +
      '#gmt-pe .pe-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '#gmt-pe .pe-row{display:grid;grid-template-columns:1fr 1.4fr auto auto;gap:6px;margin-bottom:6px;align-items:center}#gmt-pe .pe-row input{margin:0}' +
      '#gmt-pe .pe-row [data-rax]{font-weight:900;color:#9ca3af}#gmt-pe .pe-row [data-rax][aria-pressed="true"]{color:#b45309;background:#fffbeb;border-color:#fcd34d}' +
      '#gmt-pe .pe-imgs{display:flex;flex-wrap:wrap;gap:8px}#gmt-pe .pe-img{width:92px;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;background:#f9fafb}' +
      '#gmt-pe .pe-img img{width:92px;height:92px;object-fit:cover;display:block}#gmt-pe .pe-img div{display:flex;justify-content:space-between}#gmt-pe .pe-img button{border:0;border-radius:0;padding:4px 8px;background:transparent}' +
      '#gmt-pe .pe-cats{display:flex;flex-wrap:wrap;gap:6px}#gmt-pe .pe-cats label{display:inline-flex;align-items:center;border:1px solid #e5e7eb;border-radius:999px;padding:5px 10px;margin:0;font-weight:700}' +
      '#gmt-pe .pe-note{font-size:12px;color:#6b7280;line-height:1.7;margin:4px 0 0}#gmt-pe .pe-msg{font-size:12.5px;font-weight:800;padding:0 12px 8px;min-height:18px}' +
      '#gmt-pe h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#gmt-pe h3 button{margin-inline-start:auto;font-size:12px;padding:6px 10px}' +
      '#gmt-pe [data-auto="1"]{border-color:#93c5fd;background:#eff6ff}#gmt-pe .pe-auto{font-size:11px;font-weight:800;color:#1d4ed8;margin-inline-start:6px}' +
      '#gmt-pe .pe-invimg{display:flex;gap:8px;align-items:center}#gmt-pe .pe-invimg img{width:56px;height:56px;object-fit:contain;border:1px solid #e5e7eb;border-radius:10px;background:#f9fafb;flex-shrink:0}' +
      '#gmt-pe .pe-btns{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px}#gmt-pe .pe-btns a,#gmt-pe .pe-btns button{font-size:12px;font-weight:800;padding:6px 10px;border:1px solid #e5e7eb;border-radius:10px;background:#fff;color:#0f1219;text-decoration:none}' +
      '#gmt-pe .pe-btns a[aria-disabled="true"]{opacity:.45;pointer-events:none}' +
      '#gmt-pe .pe-up{display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;padding:6px 10px;border:1px solid #e5e7eb;border-radius:10px;background:#fff;cursor:pointer;margin:0;flex:1 1 auto}' +
      '#gmt-pe .pe-imglink{display:flex;gap:6px;flex:1 1 100%;align-items:center}#gmt-pe .pe-imglink input{flex:1;min-width:0;margin:0;font-size:12.5px}#gmt-pe .pe-imglink button{flex:0 0 auto}' +
      '#gmt-pe .pe-search{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:8px}#gmt-pe .pe-search button,#gmt-pe .pe-search a{flex:1 1 auto;text-align:center}#gmt-pe .pe-search [data-pe-auto]{background:#0f172a;border-color:#0f172a;color:#fff}' +
      '#gmt-pe .pe-sugg{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}#gmt-pe .pe-sugg figure{margin:0;width:96px;flex-shrink:0;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;background:#fff}' +
      '#gmt-pe .pe-lens{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;max-height:420px;overflow:auto}#gmt-pe .pe-lens figure{margin:0;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#fff;display:flex;flex-direction:column}' +
      '#gmt-pe .pe-lens img{width:100%;height:120px;object-fit:contain;background:#f9fafb;display:block}#gmt-pe .pe-lens figcaption{padding:6px 7px;font-size:11.5px;line-height:1.5;flex:1}#gmt-pe .pe-lens figcaption b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:700}' +
      '#gmt-pe .pe-lens figcaption small{color:#6b7280;font-weight:700}#gmt-pe .pe-lens .pe-la{display:flex;border-top:1px solid #f1f5f9}#gmt-pe .pe-lens .pe-la>*{flex:1;text-align:center;border:0;border-radius:0;padding:6px 2px;font-size:11px;font-weight:800;background:#fff;color:#111;text-decoration:none;cursor:pointer}' +
      '#gmt-pe .pe-sugg img{width:96px;height:96px;object-fit:contain;display:block;background:#f9fafb}#gmt-pe .pe-sugg figure button{display:block;width:100%;border:0;border-top:1px solid #f1f5f9;border-radius:0;padding:5px 4px;font-size:11px}' +
      '#gmt-pe .pe-cand{display:flex;gap:8px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:6px;margin-top:6px;background:#fff}#gmt-pe .pe-cand img{width:44px;height:44px;object-fit:contain;border-radius:8px;background:#f9fafb;flex-shrink:0}' +
      '#gmt-pe .pe-cand span{flex:1;min-width:0;font-size:12.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#gmt-pe .pe-cand small{display:block;font-weight:700;color:#6b7280}';
    (doc.head || doc.documentElement).appendChild(s);
  }

  /* (PRT-F61) الاسم الإنجليزي المقترح للفواتير (gmt-names-en.js بينحمّل مع أوّل فتح) */
  function enOf(p) { return global.GMTNameEn && p && p.name ? global.GMTNameEn.of(p.name, p.id) : ''; }
  function enHint(inp, p) {
    if (!inp || global.GMTNameEn) return; var sc = doc.createElement('script'); sc.src = 'gmt-names-en.js?v=20261215b1517';
    sc.onload = function () { if (inp.isConnected) inp.placeholder = enOf(p); }; doc.head.appendChild(sc);
  }
  function open(p, ctx) {
    ctx = ctx || {};
    if (!p) return null;
    css(); var old = doc.getElementById('gmt-pe'); if (old) old.remove();
    /* (TASK-0241 · المالك seq 164) «ما طلبت تحذف كل شيء تقريبا … يعطيني اشاره عليها انه تقريبي لكن ما تنكتب كلمه تقريب»:
       كانت البنود التقديريّة تُخفى هنا **فيحذفها الحفظ**. الآن تظهر كلّها بقيمتها نظيفةً (بلا الكلمة) ومعها زرّ «≈» مُفعَّل —
       أطفئه بعد التأكّد. الحفظ يُبقي القيمة ويكتب العلامة في specs.__approx لا في النصّ. */
    var sp0 = asObj(p.specs);
    var rows0 = global.GMTSpecs && GMTSpecs.rows ? GMTSpecs.rows(sp0).map(function (r) { return { k: r.key, v: r.value, ax: r.approx }; })
      : Object.keys(sp0).filter(function (k) { return k.indexOf('__') !== 0; }).map(function (k) { return { k: k, v: String(sp0[k]), ax: false }; });
    var root = doc.createElement('div'); root.id = 'gmt-pe'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('data-keep-fab', '1');
    var dl = function (id, list) { return '<datalist id="' + id + '">' + (list || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'; };
    root.innerHTML =
      '<div class="pe-top"><button type="button" data-pe-x aria-label="إغلاق">✕</button><b>✏️ تعديل المنتج — ' + esc(p.name) + '</b>' +
        /* (TASK-0299 · المالك seq 320) «زر التعديل … لازم يحتوي على زر اسمه تعديل الكميات» — كمّيات الفروع بفاتورة تسوية في كلّ نقطة بيع تغيّرت */
        (ctx.onQty ? '<button type="button" data-pe-qty title="كمّيات الفروع ونقاط البيع — بفاتورة تسوية تظهر في سجلّ نقطة البيع">📦 تعديل الكميات</button>'
          : ctx.onQuick ? '<button type="button" data-pe-quick title="الكميّات في الفروع — النافذة السريعة">📦 الكميّات</button>' : '') +
        '<button type="button" class="p" data-pe-save>💾 احفظ</button></div>' +
      '<div class="pe-msg" role="status" data-pe-msg></div>' +
      '<div class="pe-body">' +
        '<section><h3>📦 الجرد</h3>' +
          '<label>الاسم<input data-f="name" value="' + esc(p.name) + '"></label>' +
          /* (CAT-F08 · A1779) الحالة مكتوبة بالاسم ⇐ البحث والفاتورة بيفرّقوا بين الجديد والأوبن بوكس · كبسة وحدة بدل كتابتها بطرق مختلفة */
          '<div class="pe-btns" data-pe-condrow style="align-items:center"><button type="button" data-pe-cond aria-pressed="false">🔓 أوبن بوكس / مستعمل</button><span class="pe-note" data-pe-condnote style="flex:1 1 180px;margin:0"></span></div>' +
          '<label>الاسم بالإنجليزي — بينكتب على الفواتير<input data-f="__name_en" dir="ltr" maxlength="120" placeholder="' + esc(enOf(p)) + '" value="' + esc(sp0.__name_en || '') + '"></label>' +   /* (PRT-F61 · seq 2792) فاضي ⇐ الاسم المقترح الظاهر بالخانة */
          '<div class="pe-2"><label>الاسم المختصر<input data-f="short" value="' + esc(p.short) + '"></label><label>الباركود<input data-f="barcode" dir="ltr" value="' + esc(p.barcode) + '"></label></div>' +
          '<div class="pe-2"><label>المجموعة<input data-f="group_name" list="pe-groups" value="' + esc(p.group_name) + '"></label><label>التصنيف<input data-f="category" list="pe-cats" value="' + esc(p.category) + '"></label></div>' +
          dl('pe-groups', ctx.groups) + dl('pe-cats', ctx.categories) +
          '<label>الماركة<span class="pe-auto" data-pe-brandnote hidden>🔎 تلقائياً — تأكّد</span><input data-f="brand" list="pe-brands" value="' + esc(p.brand || sp0.__brand) + '"></label>' + dl('pe-brands', ctx.brands) +
          '<label>الأسماء الأخرى (عربي وإنجليزي — بينها فاصلة)<textarea data-f="alt_names" rows="2">' + esc(p.alt_names) + '</textarea></label>' +
          /* (TASK-B0537 · seq B1038 «حدّد متطلبات الرقم التسلسلي حسب المنتج … اجعل الإدارة قادرة على التحكم بها») */
          '<label>باركود الشركة المصنِّعة (EAN/UPC على العلبة)<input data-f="maker_barcode" dir="ltr" inputmode="numeric" placeholder="مثلاً 4960999617947" value="' + esc(p.maker_barcode || '') + '"></label>' +
          '<label>الرقم التسلسلي عند البيع<select data-f="serial_req">' + [['', 'لا يلزم'], ['serial', 'رقم تسلسلي (Serial)'], ['imei', 'IMEI (هاتف)'], ['both', 'Serial أو IMEI']].map(function (o) { return '<option value="' + o[0] + '"' + (String(p.serial_req || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
          '<p class="pe-note">إن لزم: نقطة البيع تطلب مسح رقم كلّ قطعة (بعدد الكمية) ولا تحفظ الفاتورة ناقصة · الرقم يظهر بالفاتورة ويمرّ للكفالة.</p>' +
          (p.barcode ? '<p class="pe-note"><a data-pe-serials href="سجل_الأجهزة.html?q=' + encodeURIComponent(p.barcode) + '" target="_blank" rel="noopener" style="font-weight:900;color:#1f348f">🔢 قطع هالمنتج وأرقامها (n من m) + إضافة رقم</a></p>' : '') +
          '<p class="pe-note">الأسماء الأخرى تُضاف لكلمات البحث: الجرد ونقطة البيع والأوردرات يجدون المنتج بها.</p>' +
          /* (TASK-0233) صورة الجرد هنا أيضاً — كانت في نافذة «تعديل المنتج» وحدها */
          /* (TASK-0259 · المالك seq 184 «عم يستبدل الصوره القديمه … لازم اتعامل مع الصور مثل ما تعاملي مع المتجر … في المتجر ترتيبها غير
             ترتيب الجرد ممكن يكون والجرد ممكن ارتب فيه ايضا»): صور الجرد قائمةٌ كصور المتجر — إضافة لا استبدال · ترتيبٌ مستقلّ · الأولى رئيسية */
          /* (TASK-0262 · seq 194) «بتتزامن الصور مع الجرد والنقطة والمتجر الفرق ممكن نعدل فقط في الترتيب او من المتجر ممكن صور ما نعرضها بس تكون
             بالجرد او العكس»: صورةٌ تُضاف ⇒ للجرد ونقطة البيع والمتجر معاً · لكلّ مكانٍ ترتيبه · ✕ ⇒ إخفاءٌ من هذا المكان وحده أو حذفٌ من الكل */
          '<div style="font-size:12px;font-weight:800;color:#374151;margin:6px 0">🖼️ صور المنتج — الجرد ونقطة البيع <span style="font-weight:700;color:#6b7280">(متزامنة مع المتجر · ⭐ الأولى هي الرئيسية · الترتيب هنا للجرد وحده · ✕ يخفيها من هنا أو يحذفها من الكل)</span></div>' +
          '<div class="pe-imgs" data-pe-invimgs></div><div data-pe-invhid></div><input type="hidden" data-f="image_url" value="' + esc(p.image_url) + '">' +
          /* (TASK-0247 · المالك seq 165) «في هذه الصفحة فيني ابحث عن صور من غوغل» · (TASK-0245 · seq 164) «البحث على جوجل باستخدام الصوره … في العدسه» */
          '<div class="pe-btns"><a data-pe-gimg target="_blank" rel="noopener">🔍 صور من غوغل</a><a data-pe-lens target="_blank" rel="noopener" title="بحث بالصورة (عدسة غوغل) — يحتاج صورةً برابط https">🔎 عدسة غوغل</a></div>' +
          '<p class="pe-note">من غوغل: افتح الصورة ⇐ «نسخ عنوان الصورة» ⇐ الصقه في «🔗 الصق رابط صورة» — النظام ينزّلها ويرفعها لمخزننا (لا حاجة لتحميلها على جهازك).</p>' +
          '<div data-pe-suggbox hidden><div style="font-size:12px;font-weight:800;color:#374151;margin:8px 0 6px">🖼️ صور وجدها البحث التلقائي</div><div class="pe-sugg" data-pe-sugg></div></div>' +
        '</section>' +
        '<section><h3>💲 الأسعار</h3>' +
          '<div class="pe-2"><label>سعر البيع $<input data-f="price" type="number" step="0.01" min="0" inputmode="decimal" value="' + esc(p.price) + '"></label><label>سعر الجملة $<input data-f="wholesale_price" type="number" step="0.01" min="0" inputmode="decimal" value="' + esc(p.wholesale_price) + '"></label></div>' +
          '<div class="pe-2"><label>الحدّ الأدنى للمخزون<input data-f="min_stock" type="number" step="1" min="0" value="' + esc(p.min_stock) + '"></label><label>التكلفة $ (للقراءة)<input value="' + esc(p.cost_price) + '" disabled></label></div>' +
          '<div data-pe-sprice></div>' +
          '<div data-pe-phist></div>' +
        '</section>' +
        '<section class="pe-wide"><h3>📋 جدول المواصفات</h3>' +
          /* (TASK-0245 · المالك seq 175 · 176) «من هذه الشاشه … زر اعاده البحث التلقائي والبحث على الصور ايضا عدسه جوجل» · «البحث عن صور المنتج بعدسة غوغل ما لقيته»:
             شريط بحثٍ واحد ظاهر هنا فوق الجدول — لا تحت حقل الصورة وحده */
          '<div class="pe-btns pe-search" data-pe-searchbar>' +
            (global.GMTBrain && GMTBrain.productImportDialog ? '<button type="button" data-pe-auto title="يبحث العقل بصورة المنتج واسمه (علي بابا وغيره) ويعبّئ هذه الصفحة — تراجعها ثمّ تحفظ">🤖 المواصفات التلقائية</button>' : '') +
            /* (seq 515 «ما في داعي تضيف وسيط») أُزيل زرّا «عدسة/صور غوغل هنا» عبر SerpApi — العدسة تُفتح في متصفّح الجهاز */
            '<button type="button" data-pe-lensgo title="يفتح عدسة غوغل بصورة هذا المنتج — صورٌ مشابهة ومصادرها">🔎 عدسة غوغل (بحث بالصورة)</button>' +
            '<a data-pe-gimg2 target="_blank" rel="noopener" title="صور غوغل باسم المنتج وماركته">🔍 صور غوغل</a>' +
            /* (TASK-0256 · seq 178) «ابحث بنفسك … من جهازك … موجوده فقط في تجهيز كل ما ليس لهم مواصفات … وليست موجوده لكل منتج على حده» */
            (global.GMTEnrichQueue && GMTEnrichQueue._search ? '<button type="button" data-pe-webimg title="يبحث في الويب عن صور هذا المنتج ويعرضها لتختار">🖼️ صور من الويب</button>' : '') +
            '<a data-pe-ali target="_blank" rel="noopener" title="نتائج علي بابا باسم المنتج — تجد صفحته فتلصق رابطها في «🔄 إعادة البحث التلقائي»">علي بابا ↗</a>' +
            (ctx.uploadImage ? '<label class="pe-up" title="صورة أو أكثر من جهازك (حدّد عدّة صور معاً) — تُضاف للجرد ونقطة البيع والمتجر">📷 من جهازك<input type="file" accept="image/*" multiple data-pe-file hidden></label>' : '') +
            /* (TASK-0256 · seq 181) «في هذه الشاشه لا يوجد اضافه صور او روابط صور» */
            '<div class="pe-imglink"><input data-pe-linkimg dir="ltr" placeholder="🔗 الصق رابط صورة أو أكتر — يُنزّلها النظام لمخزننا"><button type="button" data-pe-linkadd>+ أضف</button></div>' +
          '</div><div data-pe-rows></div>' +
          '<button type="button" data-pe-addrow>+ بند</button>' +
          '<div class="pe-2" style="margin-top:10px"><label>الموديل<input data-f="__model" value="' + esc(sp0.__model) + '"></label><label>التوافق (متوافق مع)<input data-f="compat" value="' + esc(p.compat) + '"></label></div>' +
          '<label>الوصف<textarea data-f="__desc" rows="3">' + esc(sp0.__desc) + '</textarea></label>' +
          '<p class="pe-note">الجدول والموديل والتوافق والوصف تنتقل لمنتج المتجر المربوط عند الحفظ.</p>' +
        '</section>' +
        '<section class="pe-wide" data-pe-store><h3>🛒 المتجر</h3><p class="pe-note">⏳ جارٍ قراءة منتج المتجر…</p></section>' +
      '</div>';
    root.setAttribute('data-gmt-modal', '');   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١ · seq B1117) */
    doc.body.appendChild(root);
    var $ = function (q) { return root.querySelector(q); }, msg = $('[data-pe-msg]');
    function say(t, bad) { msg.textContent = t || ''; msg.style.color = bad ? '#b91c1c' : '#047857'; }
    /* (TASK-0312 · المالك seq 399) «الاشياء التي يختلف راس مالها … من الصين او … عالم اكسسوار او من اي مورد او مشتريات فوريه لازم تحط للمنتج سجل اسعار وربط بالفواتير»
       سجلّ أسعار الشراء: كل فاتورة شراء فيها هذا المنتج (التاريخ · المورّد · الكمية · السعر · رأس المال بالمصاريف) — من v_product_purchase_history — والفاتورة تُفتح بضغطة */
    (async function phist() {
      var box = $('[data-pe-phist]'), D = (global.GMT_DB && GMT_DB.MAIN) || ((global.GMT_CONFIG || {}).DATABASES || {}).MAIN;
      if (!box || !D || !D.url || !p.id) return;
      box.innerHTML = '<p class="pe-note">⏳ سجلّ أسعار الشراء…</p>';
      try {
        var r = await fetch(D.url + '/rest/v1/v_product_purchase_history?product_id=eq.' + encodeURIComponent(p.id) + '&select=invoice_id,inv_number,inv_type,supplier,supplier_inv,inv_date,qty,unit_price,landed_cost&order=inv_date.desc,invoice_id.desc',
          { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var rows = await r.json();
        if (!rows.length) { box.innerHTML = '<p class="pe-note" data-pe-phist-none>📜 سجلّ أسعار الشراء: لا فاتورة شراء مربوطة بهذا المنتج بعد.</p>'; return; }
        var T = { instant: 'فوري', china: 'الصين', germany: 'أوروبا' }, prices = rows.map(function (x) { return +x.unit_price || 0; }).filter(Boolean);
        var diff = prices.length > 1 && Math.max.apply(null, prices) !== Math.min.apply(null, prices);
        box.innerHTML = '<details class="pe-phist"' + (diff ? ' open' : '') + '><summary style="cursor:pointer;font-weight:800;font-size:12.5px;margin-top:8px">📜 سجلّ أسعار الشراء (' + rows.length + ' فاتورة)' + (diff ? ' — <span style="color:#b45309">⚠️ اشتُري بأسعار مختلفة</span>' : '') + '</summary>' +
          '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:6px"><thead><tr style="background:#f3f4f6"><th style="padding:4px">التاريخ</th><th>المورّد</th><th>الفاتورة</th><th>الكمية</th><th>السعر $</th><th>رأس المال $</th></tr></thead><tbody>' +
          rows.map(function (x) {
            return '<tr style="border-top:1px solid #e5e7eb"><td style="padding:4px;white-space:nowrap">' + esc(x.inv_date || '') + '</td><td>' + esc(x.supplier || '—') + ' <small style="color:#6b7280">' + esc(T[x.inv_type] || x.inv_type || '') + '</small></td>' +
              '<td><a href="purchase.html?inv=' + encodeURIComponent(x.invoice_id) + '" target="_blank" rel="noopener" data-pe-phist-inv>' + esc(x.inv_number || '') + '</a>' + (x.supplier_inv ? ' <small style="color:#6b7280">' + esc(x.supplier_inv) + '</small>' : '') + '</td>' +
              '<td style="text-align:center">' + esc(x.qty) + '</td><td style="text-align:center">' + num(x.unit_price) + '</td><td style="text-align:center">' + (x.landed_cost != null ? num(x.landed_cost) : num(x.unit_price)) + '</td></tr>';
          }).join('') + '</tbody></table></div></details>';
      } catch (e) { box.innerHTML = '<p class="pe-note">تعذّر قراءة سجلّ أسعار الشراء (' + esc(e.message) + ')</p>'; }
    })();
    /* صفوف الجدول */
    var rowsEl = $('[data-pe-rows]');
    function addRow(k, v, ax) {
      var d = doc.createElement('div'); d.className = 'pe-row';
      d.innerHTML = '<input data-rk placeholder="البند (مثل: الوزن)" value="' + esc(k) + '"><input data-rv placeholder="القيمة" value="' + esc(v) + '">' +
        '<button type="button" data-rax aria-pressed="' + (ax ? 'true' : 'false') + '" title="≈ قيمة تقديرية — أطفئها بعد التأكّد">≈</button><button type="button" data-rdel aria-label="احذف البند">✕</button>';
      d.querySelector('[data-rdel]').onclick = function () { d.remove(); };
      d.querySelector('[data-rax]').onclick = function () { this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); };
      rowsEl.appendChild(d); return d;
    }
    rows0.forEach(function (r) { addRow(r.k, r.v, r.ax); });
    if (!rows0.length) addRow('', '');
    $('[data-pe-addrow]').onclick = function () { addRow('', '').querySelector('input').focus(); };
    /* (TASK-0233) الماركة الفارغة ⇒ تُستنتج تلقائياً (قابلة للتعديل) */
    var brandEl = $('[data-f="brand"]'), brandNote = $('[data-pe-brandnote]');
    function autoBrand(src) {
      if (brandEl.value.trim() && brandEl.dataset.auto !== '1') return;
      var g = guessBrand(src || p, ctx.brands);
      if (g && g !== brandEl.value) { brandEl.value = g; brandEl.dataset.auto = '1'; brandNote.hidden = false; }
    }
    brandEl.addEventListener('input', function () { brandEl.dataset.auto = ''; brandNote.hidden = true; });
    autoBrand();
    enHint($('[data-f="__name_en"]'), p);
    $('[data-f="name"]').addEventListener('change', function () { autoBrand({ name: this.value, alt_names: $('[data-f="alt_names"]').value, specs: p.specs }); });
    var imgIn = $('[data-f="image_url"]');
    var INV = { imgs: (Array.isArray(p.images) ? p.images : []).map(String).filter(Boolean), hidden: (Array.isArray(p.images_hidden) ? p.images_hidden : []).map(String).filter(Boolean) };
    /* (TASK-0348 · المالك seq 523) «اذا عدلت منتج من داخل المتجر ما ترجع الصور للقاعدة بعد زر الحفظ»: الصور نُقلت لاستضافة GitHub
       وبقي image_url القديم يشير لمخزن Supabase ⇒ كان يُضاف أوّلاً كصورةٍ «زائدة» فيرجع مع الحفظ. نفس الملف (بأيّ استضافة) لا يُضاف مرّتين. */
    var _has = function (u) { var k = imgKey(u); return INV.imgs.concat(INV.hidden).some(function (x) { return imgKey(x) === k; }); };
    if (p.image_url && !_has(p.image_url)) INV.imgs.unshift(p.image_url);
    function drop(a, u) { var k = imgKey(u); for (var i = a.length - 1; i >= 0; i--) if (a[i] === u || imgKey(a[i]) === k) a.splice(i, 1); }   // (TASK-0348) بالمفتاح: نسختا الاستضافتين صورةٌ واحدة
    /* المخفيّة من مكانٍ: تظهر صغيرةً تحته بزرّ «↺ أظهرها» */
    function paintHidden(sel, arr, where) {
      var box = $(sel); if (!box) return;
      box.innerHTML = arr.length ? '<div class="pe-note" style="margin-top:6px">🙈 مخفيّة من ' + (where === 'inv' ? 'الجرد ونقطة البيع' : 'المتجر') + ' (موجودة في ' + (where === 'inv' ? 'المتجر' : 'الجرد') + '):</div><div class="pe-imgs" style="opacity:.75">' +
        arr.map(function (u) { return '<div class="pe-img" data-hid-u="' + esc(u) + '"><img alt="" src="' + esc(u) + '"><div><button type="button" data-unhide style="width:100%">↺ أظهرها</button></div></div>'; }).join('') + '</div>' : '';
      [].forEach.call(box.querySelectorAll('[data-hid-u]'), function (d) {
        d.querySelector('[data-unhide]').onclick = function () { var u = d.getAttribute('data-hid-u'); if (where === 'inv') { drop(INV.hidden, u); INV.imgs.push(u); paintInv(); } else { drop(S.hidden, u); S.imgs.push(u); paintImgs(); } };
      });
    }
    /* ✕: الصورة في المكان الآخر أيضاً ⇒ «أخفِها من هنا فقط» أو «احذفها من الكل» · وإلّا تُحذف */
    async function removeImg(where, u) {
      var mine = where === 'inv' ? INV : S, other = where === 'inv' ? (S.sp ? S : null) : INV;
      var k = 'del';
      if (other && other.imgs.indexOf(u) !== -1) {
        k = global.GMTAsk ? await GMTAsk.choose('هذه الصورة ظاهرة في ' + (where === 'inv' ? 'المتجر' : 'الجرد ونقطة البيع') + ' أيضاً.', { title: '🖼️ الصورة', cancelText: 'رجوع',
          choices: [{ k: 'hide', t: where === 'inv' ? '🙈 أخفِها من الجرد ونقطة البيع فقط (تبقى في المتجر)' : '🙈 أخفِها من المتجر فقط (تبقى في الجرد)', pri: 1 }, { k: 'all', t: '🗑 احذفها من الكل' }] }) : 'hide';
        if (!k) return;
      }
      drop(mine.imgs, u);
      if (k === 'hide') { if (mine.hidden.indexOf(u) === -1) mine.hidden.push(u); }
      else if (k === 'all') { drop(other.imgs, u); drop(other.hidden, u); drop(mine.hidden, u); }
      paintInv(); if (S.sp) paintImgs();
      say(k === 'hide' ? '🙈 أُخفيت من ' + (where === 'inv' ? 'الجرد ونقطة البيع' : 'المتجر') + ' — «💾 احفظ»' : '🗑 حُذفت — «💾 احفظ»');
    }
    function paintInv() {
      var box = $('[data-pe-invimgs]'); box.innerHTML = '';
      INV.imgs.forEach(function (u, i) {
        var d = doc.createElement('div'); d.className = 'pe-img'; d.setAttribute('data-pe-invimg-i', i); d.setAttribute('data-u', u); d.style.position = 'relative';
        d.innerHTML = '<img alt="" src="' + esc(u) + '">' + (i === 0 ? '<span style="position:absolute;top:4px;right:4px;background:#fff;border-radius:6px;padding:0 4px;font-size:11px" title="الرئيسية">⭐</span>' : '') +
          '<div><button type="button" data-a="r" aria-label="قدّم">›</button><button type="button" data-a="x" aria-label="احذف">✕</button><button type="button" data-a="l" aria-label="أخّر">‹</button></div>';
        d.querySelector('[data-a=x]').onclick = function () { removeImg('inv', u); };
        d.querySelector('[data-a=r]').onclick = function () { if (i > 0) { var t = INV.imgs[i - 1]; INV.imgs[i - 1] = INV.imgs[i]; INV.imgs[i] = t; paintInv(); } };
        d.querySelector('[data-a=l]').onclick = function () { if (i < INV.imgs.length - 1) { var t = INV.imgs[i + 1]; INV.imgs[i + 1] = INV.imgs[i]; INV.imgs[i] = t; paintInv(); } };
        box.appendChild(d);
      });
      if (!INV.imgs.length) box.innerHTML = '<p class="pe-note">لا صور — أضف من «📷 من جهازك» أو «🔗 الصق رابط صورة» أو صور البحث.</p>';
      imgIn.value = INV.imgs[0] || '';
      paintHidden('[data-pe-invhid]', INV.hidden, 'inv');
      if (typeof links === 'function') links();
    }
    /* إضافة صورة ⇒ للجرد ونقطة البيع والمتجر (المربوط) معاً — تُظهر ما كان مخفيّاً منها */
    function addInv(u, main) {
      u = realImg(u); if (!u) return;
      drop(INV.imgs, u); drop(INV.hidden, u); if (main) INV.imgs.unshift(u); else INV.imgs.push(u);
      if (S.sp) { drop(S.hidden, u); if (S.imgs.indexOf(u) === -1) S.imgs.push(u); paintImgs(); }
      paintInv();
    }
    /* تعيين الحقل المخفيّ (برمجياً) = «اجعلها الرئيسية» — والقديمة تبقى بعدها (لا استبدال) */
    imgIn.addEventListener('change', function () { var u = realImg(imgIn.value); if (u && u !== INV.imgs[0]) addInv(u, true); else paintInv(); });
    /* (seq 184 «اسحب رابطها واعطيه الرابط وهو يحملها الى السوبر بيس»): رابط صورةٍ من أيّ موقع ⇒ تُنزَّل (المتصفّح أو وسيط العقل) وتُرفع لمخزننا
       فلا تختفي إن حُذفت من مصدرها. تعذّر التنزيل ⇒ يُستعمل الرابط كما هو ويُقال ذلك. */
    async function stored(u) {
      u = realImg(u); if (!isHttp(u) || /\/storage\/v1\/object\/public\//.test(u) || ownHosted(u) || typeof ctx.uploadImage !== 'function') return { url: u, copied: false };   // (TASK-0348) صورنا على GitHub لا تُنسخ للمخزن
      var blob = null;
      try { blob = global.GMTEnrichQueue && GMTEnrichQueue._imgBlob ? await GMTEnrichQueue._imgBlob(u) : null; } catch (_) {}
      if (!blob) { try { var r = await fetch(u, { mode: 'cors' }); if (r.ok) { var b = await r.blob(); if (/^image\//.test(b.type || '')) blob = b; } } catch (_) {} }
      if (!blob) return { url: u, copied: false };
      var up = null; try { up = await ctx.uploadImage(blob); } catch (_) {}
      return up ? { url: up, copied: true } : { url: u, copied: false };
    }
    function whereTxt() { return 'الجرد ونقطة البيع' + (S.sp ? ' والمتجر' : ''); }
    async function addFromLink(u) {
      say('⏳ تنزيل الصورة إلى مخزننا…'); var r = await stored(u);
      addInv(r.url, false);
      say((r.copied ? '🖼️ نُزّلت لمخزننا و' : '🖼️ (تعذّر تنزيلها — حُفظ رابطها كما هو) ') + 'أُضيفت لصور ' + whereTxt() + ' — «💾 احفظ»', !r.copied);
    }
    paintInv();
    function links() {
      var q = ($('[data-f="name"]').value.trim() || p.name || '') + (brandEl.value.trim() && ($('[data-f="name"]').value || '').toLowerCase().indexOf(brandEl.value.trim().toLowerCase()) === -1 ? ' ' + brandEl.value.trim() : '');
      $('[data-pe-gimg]').href = $('[data-pe-gimg2]').href = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q.trim());
      $('[data-pe-ali]').href = 'https://www.alibaba.com/trade/search?SearchText=' + encodeURIComponent(q.trim());
      var u = imgIn.value.trim(), L = $('[data-pe-lens]');
      L.href = isHttp(u) ? 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(u) : '#';   // يُفتح عبر «🔎 عدسة غوغل» نفسها (ترفع المضمَّنة أوّلاً)
      L.setAttribute('role', 'button'); L.removeAttribute('aria-disabled');
    }
    $('[data-f="name"]').addEventListener('input', links); brandEl.addEventListener('input', links); links();
    /* صور البحث التلقائي (صفحة المنتج) — اختر: صورة الجرد · أو أضفها لصور المتجر */
    function showSugg(list) {
      list = (list || []).map(String).filter(isHttp).filter(function (u, i, a) { return a.indexOf(u) === i; }).slice(0, 12);
      var box = $('[data-pe-suggbox]'), row = $('[data-pe-sugg]'); row.innerHTML = '';
      list.forEach(function (u) {
        var f = doc.createElement('figure');
        f.innerHTML = '<img alt="" loading="lazy" src="' + esc(u) + '"><button type="button" data-a="add">+ أضف</button>';
        f.querySelector('img').onerror = function () { f.remove(); };
        f.querySelector('[data-a=add]').onclick = function () { addFromLink(u); };
        row.appendChild(f);
      });
      box.hidden = !list.length;
    }
    /* (TASK-0233 · seq 161) «ادمج … مع تعديل بيانات تلقائيه … كل مواصفات المنتج في مكان واحد»: المواصفات التلقائية تعبّئ هذه الصفحة نفسها
       (الجدول · الوصف · الموديل · الماركة · التوافق · الأسماء الأخرى) — لا تحفظ وحدها: تراجعها هنا ثمّ «💾 احفظ». */
    function fillFromAuto(pr) {
      pr = pr || {}; var n = 0;
      (pr.specs || []).forEach(function (x) {
        var k = x && String(x.k || '').trim().slice(0, 60), v = x && String(x.v == null ? '' : x.v).trim().slice(0, 300); if (!k || !v) return;
        var row = [].filter.call(rowsEl.querySelectorAll('.pe-row'), function (r) { return r.querySelector('[data-rk]').value.trim() === k; })[0]
          || [].filter.call(rowsEl.querySelectorAll('.pe-row'), function (r) { return !r.querySelector('[data-rk]').value.trim() && !r.querySelector('[data-rv]').value.trim(); })[0];
        if (!row) row = addRow('', '');
        row.querySelector('[data-rk]').value = k; row.querySelector('[data-rv]').value = v; n++;
      });
      var set = function (f, v, always) { var e = $('[data-f="' + f + '"]'); v = String(v || '').trim(); if (e && v && (always || !e.value.trim() || e.dataset.auto === '1')) { e.value = v; e.dataset.auto = '1'; } };
      set('__desc', pr.description_ar, true); set('__model', pr.model); set('compat', Array.isArray(pr.compat) ? pr.compat.join(' · ') : pr.compat);
      if (pr.brand) { set('brand', pr.brand); brandNote.hidden = false; }
      var alt = $('[data-f="alt_names"]'), have = alt.value.split(/[،,|·\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      [].concat(pr.aliases_ar || [], pr.aliases_en || [], pr.name_en ? [pr.name_en] : []).forEach(function (a) { a = String(a || '').trim(); if (a && !have.some(function (x) { return x.toLowerCase() === a.toLowerCase(); })) have.push(a); });
      alt.value = have.join('، ');
      if (pr.source_url) S.source = pr.source_url;
      showSugg([].concat(pr.images || [], pr.image ? [pr.image] : []));      // (TASK-0241) «البحث عن الصور مع البحث عن المواصفات»
      say('🤖 عُبّئت ' + n + ' مواصفة' + (pr.description_ar ? ' والوصف' : '') + ' — راجعها ثمّ «💾 احفظ»');
      try { rowsEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {}
    }
    /* عدسة غوغل بصورة المنتج: رابط https ⇐ تُفتح فوراً · صورةٌ مضمَّنة (data:) ⇐ تُرفع أوّلاً لمخزن الصور (ctx.uploadImage) فتصير رابطاً
       (ويصير هو صورة الجرد عند «💾 احفظ») · بلا صورة ⇐ يقول ذلك. النافذة تُفتح مع الضغطة نفسها كي لا يحجبها المتصفّح. */
    var linkIn = $('[data-pe-linkimg]');
    $('[data-pe-linkadd]').onclick = function () {
      /* (CAT-D04 · المالك B1556) أكتر من رابط بلصقة وحدة ⇒ بينزلوا واحد ورا التاني */
      var us = linkIn.value.replace(/(https?:\/\/)/gi, ' $1').split(/\s+/).map(realImg).filter(isHttp).filter(function (x, i, a) { return a.indexOf(x) === i; });
      if (!us.length) { say('الصق رابط صورة يبدأ بـ https', true); return; }
      linkIn.value = ''; (async function () { for (var i = 0; i < us.length; i++) await addFromLink(us[i]); if (us.length > 1) say('🖼️ انضافت ' + us.length + ' صور من الروابط — «💾 احفظ»'); })();
    };
    /* (seq 181 «عدسة غوغل مو شغالة»: الزرّ تحت صورة الجرد كان معطّلاً لصورةٍ مضمَّنة) ⇒ الزرّان ينفّذان الشيء نفسه */
    $('[data-pe-lens]').addEventListener('click', function (e) { e.preventDefault(); $('[data-pe-lensgo]').click(); });
    var webB = $('[data-pe-webimg]');
    if (webB) webB.onclick = async function () {
      var q = ($('[data-f="name"]').value.trim() || p.name || '') + (brandEl.value.trim() ? ' ' + brandEl.value.trim() : '');
      webB.disabled = true; say('⏳ يبحث عن صور «' + q.trim() + '»…');
      try {
        var r = await GMTEnrichQueue._search('images', q.trim(), 24), list = ((r && r.images) || []).map(function (x) { return x && x.url; }).filter(isHttp);
        showSugg(list); say(list.length ? '🖼️ ' + list.length + ' صورة — «+ أضف» على ما تريد' : 'لم يجد صوراً — جرّب «🔍 صور غوغل» أو «🔎 عدسة غوغل»', !list.length);
      } catch (e) {
        say(e && e.code === 'no_keys' ? 'بحث الصور في الويب يحتاج مفتاح Tavily المجاني — الخطوات في صفحة «تفعيل عقل النظام» ⇐ «🔎 البحث في الويب». إلى ذلك: «🔍 صور غوغل» أو «🔎 عدسة غوغل»' : '❌ تعذّر البحث: ' + ((e && e.message) || e), true);
      }
      webB.disabled = false;
    };
    var fileIn = $('[data-pe-file]');
    /* (TASK-0262 · seq 193) «يمكنني تحديد اكثر من صورة معا» */
    if (fileIn) fileIn.onchange = async function () {
      var files = [].slice.call(fileIn.files || []); fileIn.value = ''; if (!files.length) return;
      var ok = 0, bad = 0;
      for (var i = 0; i < files.length; i++) {
        say('⏳ رفع الصور… ' + (i + 1) + '/' + files.length); var u = null; try { u = await ctx.uploadImage(files[i]); } catch (_) {}
        if (u) { addInv(u, false); ok++; } else bad++;
      }
      say(ok ? '🖼️ أُضيفت ' + ok + ' صورة لصور ' + whereTxt() + (bad ? ' · تعذّر رفع ' + bad : '') + ' — «💾 احفظ»' : '❌ تعذّر رفع الصور', !ok);
    };
    /* (TASK-0323) صورة المنتج رابطاً عامّاً (العدسة لا تقبل المضمَّنة) — الترفع إن لزم */
    async function publicImg() {
      var u = imgIn.value.trim() || p.image_url || '';
      if (!u) return null;
      if (isHttp(u)) return u;
      if (!/^data:image\//.test(u) || typeof ctx.uploadImage !== 'function') return null;
      say('⏳ رفع صورة المنتج للعدسة…'); var up = null; try { up = await ctx.uploadImage(u); } catch (_) {}
      if (!up) return null;
      var at = INV.imgs.indexOf(u); if (at !== -1) INV.imgs[at] = up; else INV.imgs.unshift(up); paintInv();
      return up;
    }
    function showFound(title, items) {
      var box = $('[data-pe-lensbox]'), res = $('[data-pe-lens-res]'); if (!box) return;
      $('[data-pe-lenstitle]').textContent = title; res.innerHTML = '';
      items.forEach(function (m) {
        var f = doc.createElement('figure'), img = m.image || m.thumb;
        f.innerHTML = '<img alt="" loading="lazy" src="' + esc(m.thumb || m.image) + '"><figcaption><b>' + esc(m.title || '') + '</b><small>' + esc([m.source, m.price].filter(Boolean).join(' · ')) + '</small></figcaption>' +
          '<div class="pe-la">' + (isHttp(img) ? '<button type="button" data-a="add">+ أضف</button>' : '') + (isHttp(m.page) ? '<a href="' + esc(m.page) + '" target="_blank" rel="noopener">↗ الصفحة</a>' : '') + '</div>';
        f.querySelector('img').onerror = function () { if (m.thumb && this.src !== m.thumb) this.src = m.thumb; else f.remove(); };
        var a = f.querySelector('[data-a=add]'); if (a) a.onclick = function () { addFromLink(img); a.textContent = '✓'; a.disabled = true; };
        res.appendChild(f);
      });
      box.hidden = !items.length;
    }
    var lcl = $('[data-pe-lensclose]'); if (lcl) lcl.onclick = function () { $('[data-pe-lensbox]').hidden = true; };
    function searchErr(e, what) {
      say(e && e.code === 'no_keys' ? what + ' داخل النظام يحتاج مفتاح SerpApi المجاني (٢٥٠ بحثاً شهرياً) — الخطوات في «تفعيل عقل النظام». إلى ذلك استعمل الزرّ الذي يفتح غوغل.'
        : '❌ تعذّر ' + what + ': ' + ((e && e.message) || e), true);
    }
    var lensIn = $('[data-pe-lensin]');
    if (lensIn) lensIn.onclick = async function () {
      lensIn.disabled = true;
      try {
        var u = await publicImg();
        if (!u) { say('لا صورة لهذا المنتج برابطٍ عامّ — أضف صورته أوّلاً', true); return; }
        say('⏳ عدسة غوغل تبحث بصورة المنتج…');
        var r = await GMTEnrichQueue._search('lens', '', 40, { url: u }), list = (r && r.matches) || [];
        showFound('🔎 عدسة غوغل: ' + list.length + ' نتيجة' + (r && r.guess ? ' · غوغل يظنّه «' + r.guess + '»' : ''), list);
        say(list.length ? '🔎 ' + list.length + ' منتجاً مطابقاً — «+ أضف» للصورة · «↗» لصفحته (مواصفاته وشرحه)' : 'لم تجد العدسة مطابقاً', !list.length);
      } catch (e) { searchErr(e, 'البحث بعدسة غوغل'); }
      finally { lensIn.disabled = false; }
    };
    var gIn = $('[data-pe-gimgin]');
    if (gIn) gIn.onclick = async function () {
      var q = (($('[data-f="name"]').value.trim() || p.name || '') + (brandEl.value.trim() && ($('[data-f="name"]').value || '').toLowerCase().indexOf(brandEl.value.trim().toLowerCase()) === -1 ? ' ' + brandEl.value.trim() : '')).trim();
      gIn.disabled = true; say('⏳ صور غوغل لـ«' + q + '»…');
      try {
        var r = await GMTEnrichQueue._search('images', q, 40), list = ((r && r.images) || []).map(function (x) { return { title: x.title, source: x.source || '', image: x.url, thumb: x.thumb, page: x.page }; });
        showFound('🔍 صور «' + q + '»: ' + list.length + (r && r.provider ? ' · ' + r.provider : ''), list);
        say(list.length ? '🖼️ ' + list.length + ' صورة — «+ أضف» على ما تريد' : 'لم يجد صوراً', !list.length);
      } catch (e) { searchErr(e, 'بحث صور غوغل'); }
      finally { gIn.disabled = false; }
    };
    $('[data-pe-lensgo]').onclick = async function () {
      var u = imgIn.value.trim() || p.image_url || '';
      if (!u) { say('لا صورة لهذا المنتج — أضف صورة الجرد أوّلاً (أو استعمل «🔍 صور غوغل»)', true); return; }
      var w = null; try { w = global.open('about:blank', '_blank'); } catch (_) {}
      if (!isHttp(u)) {
        if (!/^data:image\//.test(u) || typeof ctx.uploadImage !== 'function') { if (w) w.close(); say('صورة المنتج ليست رابطاً — لا تقبلها العدسة', true); return; }
        say('⏳ رفع صورة المنتج للعدسة…');
        var up = null; try { up = await ctx.uploadImage(u); } catch (_) {}
        if (!up) { if (w) w.close(); say('❌ تعذّر رفع الصورة', true); return; }
        var at = INV.imgs.indexOf(u); if (at !== -1) INV.imgs[at] = up; else INV.imgs.unshift(up);
        var as = S.imgs.indexOf(u); if (as !== -1) { S.imgs[as] = up; paintImgs(); } paintInv();
        u = up; say('🖼️ صارت صورة المنتج رابطاً — «💾 احفظ» لتثبيتها');
      }
      var lens = 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(u);
      if (w) w.location.href = lens; else global.open(lens, '_blank');
    };
    var autoB = $('[data-pe-auto]');
    if (autoB) autoB.onclick = function () {
      autoB.textContent = '🔄 إعادة البحث التلقائي';
      GMTBrain.productImportDialog(async function (pr) { fillFromAuto(pr); }, { url: '', name: $('[data-f="name"]').value.trim() || p.name || '', imageUrl: imgIn.value.trim() || p.image_url || '' });
    };
    var quickB = $('[data-pe-quick]');
    if (quickB) quickB.onclick = function () { close(); ctx.onQuick(p); };
    var qtyB = $('[data-pe-qty]'); if (qtyB) qtyB.onclick = function () { ctx.onQty(p); };
    /* المتجر */
    var S = { rec: null, sp: null, imgs: [], hidden: [], cats: [] };
    function paintImgs() {
      var box = $('[data-pe-imgs]'); if (!box) return; box.innerHTML = '';
      S.imgs.forEach(function (u, i) {
        var d = doc.createElement('div'); d.className = 'pe-img';
        d.innerHTML = '<img alt="" src="' + esc(u) + '"><div><button type="button" data-a="r" aria-label="قدّم">›</button><button type="button" data-a="x" aria-label="احذف">✕</button><button type="button" data-a="l" aria-label="أخّر">‹</button></div>';
        d.querySelector('[data-a=x]').onclick = function () { removeImg('st', u); };
        d.querySelector('[data-a=r]').onclick = function () { if (i > 0) { var t = S.imgs[i - 1]; S.imgs[i - 1] = S.imgs[i]; S.imgs[i] = t; paintImgs(); } };
        d.querySelector('[data-a=l]').onclick = function () { if (i < S.imgs.length - 1) { var t = S.imgs[i + 1]; S.imgs[i + 1] = S.imgs[i]; S.imgs[i] = t; paintImgs(); } };
        box.appendChild(d);
      });
      paintHidden('[data-pe-sthid]', S.hidden, 'st');
    }
    function loadStore() { return storeRec().then(function (rec) {
      var sec = $('[data-pe-store]'); S.rec = rec;
      var prods = rec && Array.isArray(rec.products) ? rec.products : [], sp = prods.length && global.GMTSpecs && GMTSpecs._findStore ? GMTSpecs._findStore(prods, p) : null;
      var op = sp && GMTSpecs._optOf ? GMTSpecs._optOf(sp, p) : null;
      S.sp = sp; S.op = op;
      if (!sp) { unlinked(sec, rec); return; }
      S.imgs = (Array.isArray(sp.images) ? sp.images : []).slice(); S.hidden = (Array.isArray(sp.images_hidden) ? sp.images_hidden : []).map(String);
      /* (TASK-0262) المزامنة: ما في المكان الآخر وغير مخفيٍّ هنا يُلحَق بآخر القائمة (فيُرتَّب ويُحفظ) */
      var inv0 = INV.imgs.slice();
      S.imgs.forEach(function (x) { if (INV.imgs.indexOf(x) === -1 && INV.hidden.indexOf(x) === -1) INV.imgs.push(x); });
      inv0.forEach(function (x) { if (S.imgs.indexOf(x) === -1 && S.hidden.indexOf(x) === -1) S.imgs.push(x); });
      paintInv();
      S.cats = (Array.isArray(sp.category_ids) && sp.category_ids.length ? sp.category_ids : (sp.category_id ? [sp.category_id] : [])).map(String);
      var cats = (rec.categories || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      sec.innerHTML = '<h3>🛒 المتجر</h3>' +
        /* (المالك seq 221 «بدي ميزة كثير ضرورية في فكّ ارتباط — ربطت منتج بس بدي أفكّ ارتباطه») */
        (op ? optBar(sp, op) :
        '<div class="pe-linked" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:8px 10px;margin-bottom:10px;font-size:12.5px;font-weight:800;color:#166534">' +
          '<span style="flex:1;min-width:160px">🔗 مربوط بـ «' + esc(sp.name) + '» في المتجر</span><button type="button" data-pe-unlink style="background:#fff;color:#b91c1c;border:1.5px solid #fecaca;border-radius:10px;padding:6px 12px;font:inherit;font-weight:900;cursor:pointer">🔓 فكّ الارتباط</button></div>') +
        optsHTML(sp) +
        '<div class="pe-2"><label>الاسم في المتجر<input data-s="name" value="' + esc(sp.name) + '"></label></div>' +
        /* (seq 2408 «ما عاد في شي اسمه سعر المتجر … السعر واحد») المتجر بيقرا سعر البيع اللي فوق — ما في خانة تانية */
        '<div data-s-oneprice style="font-size:12px;font-weight:800;color:#166534">💲 السعر واحد: سعر البيع اللي فوق هو نفسه يلي بيشوفه الزبون.</div>' +
        '<div style="font-size:12px;font-weight:800;color:#374151;margin:8px 0 6px">أقسامه في المتجر</div><div class="pe-cats">' +
          cats.map(function (c) { return '<label><input type="checkbox" data-scat="' + esc(c.id) + '"' + (S.cats.indexOf(String(c.id)) !== -1 ? ' checked' : '') + '>' + esc(c.name) + '</label>'; }).join('') + '</div>' +
        '<label style="margin-top:10px">الوصف في المتجر<textarea data-s="description" rows="3">' + esc(sp.description) + '</textarea></label>' +
        /* (TASK-0256 · seq 181) «… روابط الفيديوهات التي تكون في المتجر» */
        '<label>رابط فيديو المنتج في المتجر (يوتيوب · إنستغرام)<input data-s="video_url" dir="ltr" placeholder="https://…" value="' + esc(sp.video_url) + '"></label>' +
        '<div style="font-size:12px;font-weight:800;color:#374151;margin:8px 0 6px">صوره في المتجر <span style="font-weight:700;color:#6b7280">(متزامنة مع الجرد · الأولى هي الرئيسية · الترتيب هنا للمتجر وحده · ✕ يخفيها من المتجر أو يحذفها من الكل)</span></div><div class="pe-imgs" data-pe-imgs></div><div data-pe-sthid></div>' +
        '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><input data-pe-newimg dir="ltr" placeholder="https://… رابط صورة" style="flex:1;min-width:180px;margin:0"><button type="button" data-pe-addimg>+ أضف</button></div>';
      paintImgs();
      if (op) wireUnopt(sp, op);
      if ($('[data-pe-unlink]')) $('[data-pe-unlink]').onclick = async function () {
        var ask = global.GMTUndoCore && GMTUndoCore.offer ? Promise.resolve(true) : global.GMTAsk && GMTAsk.confirm ? GMTAsk.confirm('يُفكّ ربط «' + (p.name || '') + '» بمنتج المتجر «' + (sp.name || '') + '».\nيبقى المنتجان كما هما (الاسم والسعر والصور والمواصفات) — فقط لا يعودان مربوطين، ويعود كلٌّ منهما «غير مربوط» في الجسر والمتشابهات.', { title: '🔓 فكّ الارتباط', okText: 'فكّ الارتباط', cancelText: 'تراجع' }) : Promise.resolve(true);
        if (!(await ask)) return;
        var b = this, bc = String(p.barcode || '').trim(), url0 = p.store_url; b.disabled = true;
        try { var was = await unlinkStore(sp.id, bc); offerRelink(url0, function (arr) { return relinkRows(arr, was); }); say('✅ فُكّ الارتباط — المنتجان مستقلّان الآن'); loadStore(); if (ctx.onSaved) try { ctx.onSaved(p, { inv: { store_url: null }, unlink: sp.id }); } catch (_) {} }
        catch (er) { b.disabled = false; say('❌ لم يُفكّ: ' + (er && er.message || er), true); }
      };
      $('[data-pe-addimg]').onclick = function () { var i = $('[data-pe-newimg]'), u = realImg(i.value); if (isHttp(u) && S.imgs.indexOf(u) === -1) { i.value = ''; addFromLink(u); } };
      wireOptAdd(sp, prods);
    }, function (e) { $('[data-pe-store]').innerHTML = '<h3>🛒 المتجر</h3><p class="pe-note" style="color:#b91c1c">تعذّرت قراءة المتجر: ' + esc(e && e.message || e) + '</p>'; }); }
    loadStore();
    /* ══ (المالك seq 223) «ممكن أنا من داخل المتجر أو من داخل إدارة المنتجات أو من داخل الجرد أعطي أكثر من خيار — بس لازم يكونوا فقط في المتجر
       عرض الخيارات … كلّهم مربوطين على نفس المنتج في المتجر بس في الفاتورة … في الجرد كلّ واحد منتج لحاله»:
       منتج الجرد قد يكون خياراً (قيمةً) داخل منتج متجر ⇐ هنا يُعدَّل الخيار وحده (اسمه · سعره · صورته · مواصفاته · توافقه) ولا يُمسّ المنتج الأساسيّ ══ */
    var BOX = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:8px 10px;margin-bottom:10px;font-size:12.5px;font-weight:800;color:#166534';
    var RBTN = 'background:#fff;color:#b91c1c;border:1.5px solid #fecaca;border-radius:10px;padding:6px 12px;font:inherit;font-weight:900;cursor:pointer';
    function vName(v) { return typeof v === 'string' ? v : (v && v.name) || ''; }
    function invName(id) { var l = typeof ctx.invList === 'function' ? (ctx.invList() || []) : []; var q = l.filter(function (x) { return x && String(x.id) === String(id); })[0]; return q ? q.name : ''; }
    /* خيارات منتج المتجر وما يقابل كلّ قيمة في الجرد */
    function optsHTML(sp) {
      var os = Array.isArray(sp.options) ? sp.options.filter(function (o) { return o && (o.values || []).length; }) : [];
      return '<div style="border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px;margin-bottom:10px;font-size:12.5px">' +
        '<div style="font-weight:900;color:#374151;margin-bottom:4px">🧩 خيارات هذا المنتج في المتجر</div>' +
        (os.length ? os.map(function (o) { return '<div style="margin:4px 0"><b>' + esc(o.type || 'خيار') + ':</b> ' + o.values.map(function (v) {
            var id = v && typeof v === 'object' && v.inv_id != null && v.inv_id !== '' ? v.inv_id : null, me = id != null && String(id) === String(p.id);
            var lab = me ? 'هذا المنتج' : id != null ? (invName(id) || 'منتج جرد') : (v && v.barcode ? 'باركود ' + v.barcode : '');
            return '<span style="display:inline-block;background:' + (lab ? '#f0fdf4' : '#f9fafb') + ';border:1px solid #e5e7eb;border-radius:8px;padding:2px 8px;margin:2px">' + esc(vName(v)) +
              (o.affectsPrice && v && v.price != null ? ' · $' + esc(v.price) : '') + '<small style="color:#6b7280;font-weight:700"> — ' + (lab ? '🔗 ' + esc(lab) : 'غير مربوط بالجرد') + '</small></span>'; }).join('') + '</div>'; }).join('')
          : '<p class="pe-note" style="margin:0">لا خيارات بعد.</p>') +
        (typeof ctx.invList === 'function' ? '<div class="pe-btns" style="margin-top:6px"><button type="button" data-pe-optadd>➕ أضف منتجاً من الجرد خياراً هنا</button>' + (typeof ctx.saveInvOf === 'function' ? '<button type="button" data-pe-optnew>📏 مقاس/خيار جديد (مو موجود بالجرد)</button>' : '') + '</div><div data-pe-optbox hidden></div><div data-pe-newbox hidden></div>' : '') +
        '<p class="pe-note" style="margin:2px 0 0">في المتجر منتجٌ واحد يختار الزبون خياره · في الجرد والفاتورة كلّ خيارٍ منتجٌ مستقلّ.</p></div>';
    }
    function wireOptAdd(sp, prods) {
      var b = $('[data-pe-optadd]'), box = $('[data-pe-optbox]'); if (!b || !box) return;
      wireOptNew(sp);
      b.onclick = function () {
        var nb0 = $('[data-pe-newbox]'); if (nb0) nb0.hidden = true;
        box.hidden = !box.hidden; if (box.hidden) return;
        box.innerHTML = '<input data-po-q placeholder="ابحث في الجرد باسم المنتج أو باركوده"><div data-po-list></div><div data-po-form></div>';
        var q = box.querySelector('[data-po-q]'), list = box.querySelector('[data-po-list]');
        var pool = (ctx.invList() || []).filter(function (x) { return x && String(x.id) !== String(p.id) && !(GMTSpecs._findStore && GMTSpecs._findStore(prods, x)); });
        function paint() {
          var t = q.value.trim().toLowerCase(), ws = t ? t.split(/\s+/) : String(sp.name || '').toLowerCase().split(/[\s\-_/·،,()]+/).filter(function (w) { return w.length > 1; });
          var sc = pool.map(function (x) { var n = String(x.name || '').toLowerCase(), k = t && String(x.barcode || '') === t ? 10 : ws.filter(function (w) { return n.indexOf(w) !== -1; }).length; return { x: x, k: t ? (k === ws.length || k === 10 ? k : 0) : k }; })
            .filter(function (o) { return o.k > 0; }).sort(function (a, c) { return c.k - a.k; }).slice(0, 8);
          var gs = pick(t, pool); if (gs.length) sc = gs.map(function (x) { return { x: x }; });
          list.innerHTML = sc.length ? sc.map(function (o) { var x = o.x; return '<div class="pe-cand">' + (x.image_url ? '<img alt="" src="' + esc(x.image_url) + '">' : '') + '<span>' + esc(x.name) + '<small>$' + esc(x.price) + (x.barcode ? ' · ' + esc(x.barcode) : '') + '</small></span><button type="button" data-po-pick="' + esc(x.id) + '">اختر</button></div>'; }).join('')
            : '<p class="pe-note">لا منتج جردٍ غير مربوط بهذا الاسم — اكتب جزءاً من اسمه أو باركوده.</p>';
        }
        q.addEventListener('input', paint); paint(); q.focus();
        list.onclick = function (e) { var k = e.target.closest('[data-po-pick]'); if (!k) return; var x = pool.filter(function (y) { return String(y.id) === k.getAttribute('data-po-pick'); })[0]; if (x) optForm(box.querySelector('[data-po-form]'), sp, x, false); };
      };
    }
    /* (CAT-F09 · المالك B1467 «شنطة كتف S/M/L بـ٢٠/٢٨/٣٠ — منتج واحد بـ٣ مقاسات») المقاس اللي لسّا مو معرّف: بينعمل منتج جرد لحاله (سعره · باركوده · كمّيته)
       بنفس الماركة والقسم والصور، وبعدها بيصير خيار بنفس منتج المتجر. السعر فاضي ⇒ 0 (ما منخترع سعر)، وما منّسخ مواصفات القياس (بتختلف). */
    var SIZE = /(?:^|[\s\-–—(])(?:سمول|ميديوم|لارج|اكس لارج|إكس لارج|صغير[ةه]?|وسط|متوسط[ةه]?|كبير[ةه]?|small|medium|large|xl|xxl|[sml])\)?\s*$/i;
    function wireOptNew(sp) {
      var b = $('[data-pe-optnew]'), box = $('[data-pe-newbox]'); if (!b || !box) return;
      b.onclick = function () {
        box.hidden = !box.hidden; $('[data-pe-optbox]').hidden = true; if (box.hidden) return;
        var base = String(p.name || '').replace(SIZE, '').trim() || p.name;
        box.innerHTML = '<div style="border:1.5px dashed #93c5fd;border-radius:12px;padding:8px 10px;margin-top:8px">' +
          '<div class="pe-2"><label>المقاس/الخيار كما يراه الزبون<input data-pn-v placeholder="مثلاً: وسط M"></label><label>سعره $ <small>(فاضي = بلا سعر هلّق)</small><input data-pn-p type="number" step="0.01" min="0" inputmode="decimal"></label></div>' +
          '<div class="pe-2"><label>اسمه بالجرد<input data-pn-n value="' + esc(base) + '"></label><label>باركوده <small>(فاضي = توليد)</small><input data-pn-b dir="ltr"></label></div>' +
          '<p class="pe-note" style="margin:2px 0 6px">بينعمل منتج جرد مستقلّ بكمّية 0 — كمّيته بتزيد من فاتورة الشراء أو التسوية. القياسات بتكتبها بصفحته.</p>' +
          '<button type="button" class="p" data-pn-go>📏 أنشئه بالجرد</button><div data-pn-form></div></div>';
        var v = box.querySelector('[data-pn-v]'), n = box.querySelector('[data-pn-n]'), touched = false; n.oninput = function () { touched = true; };
        v.oninput = function () { if (!touched) n.value = (base + ' ' + v.value.trim()).trim(); }; v.focus();
        box.querySelector('[data-pn-go]').onclick = async function () {
          var go = this, val = v.value.trim(), nm = n.value.trim(), G = global.GMTSuggest, bc = box.querySelector('[data-pn-b]').value.trim(), L = ctx.invList() || [];
          if (!val) { say('❌ اكتب المقاس', true); return; }
          if (!nm || L.some(function (x) { return x && String(x.name || '').trim() === nm; })) { say('❌ في منتج بنفس الاسم بالجرد — استعمل «➕ أضف منتجاً من الجرد» أو غيّر الاسم', true); return; }
          if (G && G.hasArabic && !G.hasArabic({ name: nm, alt_names: p.alt_names })) { say('❌ ' + G.NEED_AR, true); return; }
          if (bc && L.some(function (x) { return x && String(x.barcode || '') === bc; })) { say('❌ هالباركود لمنتج تاني', true); return; }
          var D = (global.GMT_DB && GMT_DB.MAIN) || ((global.GMT_CONFIG || {}).DATABASES || {}).MAIN; if (!D) { say('❌ إعدادات القاعدة ما انحمّلت', true); return; }
          var row = { name: nm, price: num(box.querySelector('[data-pn-p]').value) || 0, barcode: bc || (typeof global.generateBarcode === 'function' ? global.generateBarcode() : null) };
          ['group_name', 'category', 'brand', 'cat_main', 'cat_sub', 'image_url', 'images', 'compat'].forEach(function (k) { if (p[k] != null && p[k] !== '') row[k] = p[k]; });
          go.disabled = true;
          try {
            var r = await fetch(D.url + '/rest/v1/products', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(row) });
            var j = await r.json().catch(function () { return null; }), q = Array.isArray(j) ? j[0] : j; if (!r.ok || !q || !q.id) throw new Error((j && j.message) || ('HTTP ' + r.status));
            if (L.indexOf(q) === -1) L.push(q);
            go.hidden = true; say('✅ انعمل «' + nm + '» بالجرد — هلّق أضفه خياراً تحت');
            var F = box.querySelector('[data-pn-form]'); optForm(F, sp, q, false); F.querySelector('[data-po-name]').value = val;
            var os = Array.isArray(sp.options) ? sp.options : []; if (!os.length) F.querySelector('[data-po-type]').value = 'المقاس';
          } catch (er) { go.disabled = false; say('❌ ما انعمل: ' + (er && er.message || er), true); }
        };
      };
    }
    /* استمارة الإضافة: المجموعة (موجودة/جديدة) · القيمة (جديدة/قيمةٌ قائمة غير مربوطة) · الاسم الظاهر للزبون · السعر */
    function optForm(el, sp, q, self) {
      var os = Array.isArray(sp.options) ? sp.options : [], diff = function () { var w = String(sp.name || '').toLowerCase().split(/\s+/); return String(q.name || '').split(/\s+/).filter(function (x) { return x && w.indexOf(x.toLowerCase()) === -1; }).join(' ') || q.name || ''; };
      el.innerHTML = '<div style="border:1.5px dashed #a7f3d0;border-radius:12px;padding:8px 10px;margin-top:8px">' +
        '<div style="font-weight:900;font-size:12.5px;margin-bottom:6px">🧩 «' + esc(q.name) + '» خياراً في «' + esc(sp.name) + '»</div>' +
        '<div class="pe-2"><label>مجموعة الخيار<select data-po-g>' + os.map(function (o, i) { return '<option value="' + i + '">' + esc(o.type || ('خيار ' + (i + 1))) + '</option>'; }).join('') + '<option value="-1">➕ مجموعة جديدة</option></select></label>' +
          '<label data-po-tw>اسم المجموعة الجديدة<input data-po-type value="النسخة"></label></div>' +
        '<div class="pe-2"><label>القيمة<select data-po-v></select></label><label>اسمه كما يراه الزبون<input data-po-name value="' + esc(diff()) + '"></label></div>' +
        '<div class="pe-2"><label data-po-mw>اسم خيار المنتج الأساسيّ «' + esc(sp.name) + '»<input data-po-main placeholder="مثلاً: عادي"></label><label data-po-pw>سعر هذا الخيار $<input data-po-price type="number" step="0.01" min="0" inputmode="decimal" value="' + esc(q.price) + '"></label></div>' +
        '<label data-po-aw style="display:flex;align-items:center;font-weight:700"><input type="checkbox" data-po-aff checked> الخيارات تختلف في السعر</label>' +
        '<button type="button" class="p" data-po-go style="margin-top:6px">🧩 أضفه خياراً</button></div>';
      var G = el.querySelector('[data-po-g]'), V = el.querySelector('[data-po-v]'), A = el.querySelector('[data-po-aff]');
      function sync() {
        var gi = +G.value, g = os[gi], nw = gi < 0;
        el.querySelector('[data-po-tw]').hidden = !nw; el.querySelector('[data-po-aw]').hidden = !nw;
        el.querySelector('[data-po-mw]').hidden = !nw;      // المنتج الأساسيّ يصير القيمة الأولى في المجموعة الجديدة
        el.querySelector('[data-po-pw]').hidden = nw ? !A.checked : !(g && g.affectsPrice);
        V.innerHTML = '<option value="-1">➕ قيمةٌ جديدة</option>' + (g ? (g.values || []).map(function (v, vi) { return (v && typeof v === 'object' && (v.inv_id != null && v.inv_id !== '' || v.barcode)) ? '' : '<option value="' + vi + '">' + esc(vName(v)) + ' (غير مربوطة)</option>'; }).join('') : '');
      }
      G.onchange = sync; A.onchange = sync; sync();
      V.onchange = function () { var g = os[+G.value], v = g && g.values[+V.value]; if (v) { el.querySelector('[data-po-name]').value = vName(v); if (g.affectsPrice && v.price != null) el.querySelector('[data-po-price]').value = v.price; } };
      el.querySelector('[data-po-go]').onclick = async function () {
        var b = this, f = { gi: +G.value, vi: +V.value, type: el.querySelector('[data-po-type]').value.trim(), aff: A.checked, name: el.querySelector('[data-po-name]').value.trim(),
          price: num(el.querySelector('[data-po-price]').value), main: el.querySelector('[data-po-main]').value.trim() };
        if (!f.name) { say('❌ اكتب اسم الخيار كما يراه الزبون', true); return; }
        if (f.gi < 0 && !f.type) { say('❌ اكتب اسم المجموعة', true); return; }
        if (f.gi < 0 && !f.main) { say('❌ اكتب اسم خيار المنتج الأساسيّ (يبقى خياراً يختاره الزبون)', true); return; }
        b.disabled = true;
        try {
          await addOpt(sp.id, q, f, self ? sp.inv_id : p.id);
          var url = storePageUrl(sp.id), r = self ? await ctx.saveInv({ store_url: url }) : await ctx.saveInvOf(q.id, { store_url: url });
          if (r && r.error) throw new Error('الجرد: ' + r.error);
          q.store_url = url; if (self) p.store_url = url;
          say('✅ «' + f.name + '» صار خياراً في «' + sp.name + '» — في الجرد يبقى منتجاً مستقلّاً'); loadStore();
          if (ctx.onSaved) try { ctx.onSaved(p, { inv: self ? { store_url: url } : {}, option: { sid: sp.id, inv: q.id } }); } catch (_) {}
        } catch (er) { b.disabled = false; say('❌ ' + (er && er.message || er), true); }
      };
    }
    /* الكتابة: قيمةٌ { name · price · inv_id · barcode · image · specs · compat } في المجموعة — مجموعةٌ جديدة تبدأ بالمنتج الأساسيّ (mainId: منتج جرده إن وُجد) */
    function addOpt(sid, q, f, mainId) {
      var bc = String(q.barcode || '').trim(), sf = global.GMTSpecs && GMTSpecs.storeFields ? GMTSpecs.storeFields({ specs: q.specs, compat: q.compat }, {}) : {};
      var val = { name: f.name, inv_id: q.id }; if (bc) val.barcode = bc;
      var im = q.image_url || (Array.isArray(q.images) && q.images[0]); if (isHttp(im)) val.image = im;
      if (sf.specs && sf.specs.length) val.specs = sf.specs; if (sf.compat) val.compat = sf.compat;
      return storeWrite(function (arr) {
        var t = arr.filter(function (x) { return x && String(x.id) === String(sid); })[0]; if (!t) throw new Error('منتج المتجر لم يعد موجوداً');
        var other = arr.filter(function (x) { return x && x !== t && x.inv_id != null && String(x.inv_id) === String(q.id); })[0];
        if (other) throw new Error('«' + (q.name || '') + '» مربوطٌ بمنتج المتجر «' + (other.name || '') + '» — فكّ ارتباطه أوّلاً');
        var mine = function (v) { return v && typeof v === 'object' && ((v.inv_id != null && String(v.inv_id) === String(q.id)) || (bc && String(v.barcode || '').trim() === bc)); };
        var opts = (Array.isArray(t.options) ? t.options : []).map(function (o) { return Object.assign({}, o, { values: ((o && o.values) || []).map(function (v) {     // لا يُربط بقيمتين
          if (!mine(v)) return v; var c = Object.assign({}, v); delete c.inv_id; if (bc && String(c.barcode || '').trim() === bc) delete c.barcode; return c; }) }); });
        var upd = {}, g = f.gi >= 0 ? opts[f.gi] : null;
        if (!g) {
          g = { type: f.type, affectsPrice: !!f.aff, values: [] };
          if (f.main) {
            var mv = { name: f.main }; if (g.affectsPrice) mv.price = num(t.price); if (t.barcode) mv.barcode = String(t.barcode);
            if (mainId != null && mainId !== '') { mv.inv_id = mainId; if (t.inv_id == null || t.inv_id === '') upd.inv_id = mainId; }   // المنتج الأساسيّ يبقى «مربوطاً» لا خياراً
            var mi = Array.isArray(t.images) && t.images[0]; if (isHttp(mi)) mv.image = mi;
            g.values.push(mv);
          }
          opts.push(g);
        }
        if (g.affectsPrice) val.price = f.price;
        var vi = f.vi >= 0 && g.values[f.vi] ? f.vi : -1;
        if (vi < 0) g.values.forEach(function (v, i) { if (vi < 0 && v && typeof v === 'object' && v.inv_id != null && String(v.inv_id) === String(q.id)) vi = i; });
        if (vi >= 0) { var o0 = g.values[vi]; g.values[vi] = Object.assign({}, typeof o0 === 'object' ? o0 : {}, val, (typeof o0 === 'object' && o0.image) ? { image: o0.image } : {}); }
        else g.values.push(val);
        upd.options = opts;
        return arr.map(function (x) { return x === t ? Object.assign({}, x, upd) : x; });
      });
    }
    /* (seq 223 · مع TASK-0298 seq 315) منتجٌ هو خيارٌ في منتج متجر: الاسم والوصف والأقسام والصور تحته مشتركةٌ للعائلة كلّها ·
       سعره ومواصفاته وتوافقه لقيمته وحدها عند «💾 احفظ» · واسم الخيار كما يراه الزبون هنا */
    function optBar(sp, op) {
      return '<div class="pe-linked" style="' + BOX + '"><span style="flex:1;min-width:160px">🧩 خيار «' + esc(op.v.name) + '»' + (op.type ? ' (' + esc(op.type) + ')' : '') + ' في منتج المتجر «' + esc(sp.name) + '»</span>' +
          '<button type="button" data-pe-unopt style="' + RBTN + '">🔓 أخرجه من الخيار</button></div>' +
        '<label>اسم هذا الخيار كما يراه الزبون<input data-o="name" value="' + esc(op.v.name) + '"></label>' +
        '<p class="pe-note" style="margin:0 0 8px">السعر والمواصفات والتوافق من هذه الصفحة تُحفظ لهذا الخيار وحده · ما تحت (الاسم العامّ · الوصف · الأقسام · الصور) مشتركٌ لكلّ خيارات «' + esc(sp.name) + '».</p>';
    }
    function wireUnopt(sp, op) {
      $('[data-pe-unopt]').onclick = async function () {
        var ask = global.GMTUndoCore && GMTUndoCore.offer ? Promise.resolve(true) : global.GMTAsk && GMTAsk.confirm ? GMTAsk.confirm('يُفكّ ربط «' + (p.name || '') + '» بالخيار «' + (op.v.name || '') + '» في «' + (sp.name || '') + '».\nيبقى الخيار ظاهراً في المتجر (بلا ربط) ويبقى منتج الجرد كما هو.', { title: '🔓 أخرجه من الخيار', okText: 'فكّ الربط', cancelText: 'تراجع' }) : Promise.resolve(true);
        if (!(await ask)) return;
        var b = this, url0 = p.store_url, was = null; b.disabled = true;
        try {
          await storeWrite(function (arr) {
            var t = arr.filter(function (x) { return x && String(x.id) === String(sp.id); })[0], o2 = t && GMTSpecs._optOf(t, p); if (!o2) return null;
            was = { oi: o2.oi, vi: o2.vi, name: o2.v.name, inv_id: o2.v.inv_id, barcode: o2.v.barcode };
            var c = Object.assign({}, o2.v); delete c.inv_id; if (p.barcode && String(c.barcode || '').trim() === String(p.barcode).trim()) delete c.barcode;
            return arr.map(function (x) { return x !== t ? x : Object.assign({}, x, { options: x.options.map(function (o, oi) { return oi !== o2.oi ? o : Object.assign({}, o, { values: o.values.map(function (w, wi) { return wi === o2.vi ? c : w; }) }); }) }); });
          });
          var r = await ctx.saveInv({ store_url: null }); if (r && r.error) throw new Error('الجرد: ' + r.error);
          p.store_url = ''; say('✅ فُكّ الربط — الخيار باقٍ في المتجر بلا ربط'); loadStore();
          if (was) offerRelink(url0, function (arr) {
            var hit = false, out = arr.map(function (x) {
              var ov = x && String(x.id) === String(sp.id) && x.options && x.options[was.oi], v = ov && ov.values && ov.values[was.vi];
              if (!v || v.name !== was.name || v.inv_id != null) return x; hit = true;
              var c = Object.assign({}, v); if (was.inv_id != null) c.inv_id = was.inv_id; if (was.barcode && !c.barcode) c.barcode = was.barcode;
              return Object.assign({}, x, { options: x.options.map(function (o, oi) { return oi !== was.oi ? o : Object.assign({}, o, { values: o.values.map(function (w, wi) { return wi === was.vi ? c : w; }) }); }) });
            });
            return hit ? out : null;
          });
          if (ctx.onSaved) try { ctx.onSaved(p, { inv: { store_url: null }, unlink: sp.id }); } catch (_) {}
        } catch (er) { b.disabled = false; say('❌ لم يُفكّ: ' + (er && er.message || er), true); }
      };
    }
    /* فكّ الارتباط في الجهتين: منتج المتجر يفقد inv_id (والباركود المنقول إليه عند الربط وحده، كي لا يُعاد ربطه بالباركود) ·
       ومنتج الجرد يفقد store_url — لا شيء آخر يُمسّ */
    async function unlinkStore(sid, bc) {
      var was = [];
      await storeWrite(function (arr) {
        was = [];
        return arr.map(function (x) {
          if (!x) return x;
          var mine = String(x.id) === String(sid) || (x.inv_id != null && String(x.inv_id) === String(p.id));
          if (!mine) return x;
          was.push({ id: String(x.id), inv_id: x.inv_id, barcode: x.barcode });
          var o = Object.assign({}, x); if (o.inv_id != null && String(o.inv_id) === String(p.id)) o.inv_id = null;
          if (bc && String(o.barcode || '').trim() === bc) o.barcode = '';
          return o;
        });
      });
      var r = await ctx.saveInv({ store_url: null }); if (r && r.error) throw new Error('الجرد: ' + r.error);
      p.store_url = '';
      return was;
    }
    /* (SH-F08) «↶ تراجع» عن فكّ الربط: بيرجّع الربط نفسه وبس (inv_id · الباركود · الرابط) — وإذا انربط بشي تاني بالأثناء ما بيكتب فوقه */
    function relinkRows(arr, was) {
      var n = 0, bad = false, out = arr.map(function (x) {
        var w = x && was.filter(function (z) { return z.id === String(x.id); })[0]; if (!w) return x; n++;
        if (x.inv_id != null && String(x.inv_id) !== String(w.inv_id)) bad = true;
        var o = Object.assign({}, x); if (w.inv_id !== undefined) o.inv_id = w.inv_id; if (!String(o.barcode || '').trim() && w.barcode) o.barcode = w.barcode; return o;
      });
      return n && !bad ? out : null;
    }
    function offerRelink(url0, restore) {
      if (!(global.GMTUndoCore && GMTUndoCore.offer)) return;
      GMTUndoCore.offer('product-link', { label: 'فُكّ ربط «' + (p.name || '') + '» بالمتجر', undo: async function () {
        if (p.store_url) throw new Error('المنتج انربط من جديد بالأثناء — ما غيّرت شي');
        var miss = false; await storeWrite(function (arr) { var o = restore(arr); miss = !o; return o; });
        if (miss) throw new Error('منتج المتجر تغيّر ربطه بالأثناء — ما غيّرت شي');
        var r = await ctx.saveInv({ store_url: url0 || null }); if (r && r.error) throw new Error('الجرد: ' + r.error);
        p.store_url = url0 || '';
        try { if ($('[data-pe-store]')) { say('↶ رجع الربط متل ما كان'); loadStore(); } } catch (_) {}
        if (ctx.onSaved) try { ctx.onSaved(p, { inv: { store_url: url0 || null } }); } catch (_) {}
      } });
    }
    /* (TASK-0247 · المالك seq 165) «الربط بالمتجر او الانشاء» — من هذه الصفحة نفسها (كان: «اربطه من الجسر») */
    function unlinked(sec, rec) {
      var prods = rec && Array.isArray(rec.products) ? rec.products : [], cats = (rec && rec.categories || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      sec.innerHTML = '<h3>🛒 المتجر</h3><p class="pe-note">هذا المنتج غير مربوط بمنتجٍ في المتجر.</p>' +
        '<div class="pe-btns"><button type="button" data-pe-link>🔗 ربط بمنتجٍ موجود في المتجر</button><button type="button" data-pe-create>➕ إنشاء في المتجر</button><button type="button" data-pe-asopt>🧩 أضفه خياراً لمنتجٍ في المتجر</button></div>' +
        '<div data-pe-asoptbox hidden><input data-pe-asq placeholder="ابحث باسم منتج المتجر الذي سيصير هذا أحد خياراته"><div data-pe-aslist></div><div data-pe-asform></div></div>' +
        '<div data-pe-linkbox hidden><input data-pe-linkq placeholder="ابحث باسم منتج المتجر أو باركوده"><div data-pe-linklist></div></div>' +
        '<div data-pe-createbox hidden><div style="font-size:12px;font-weight:800;color:#374151;margin:8px 0 6px">أقسامه في المتجر (قسمٌ واحد على الأقلّ)</div><div class="pe-cats">' +
          cats.map(function (c) { return '<label><input type="checkbox" data-ccat="' + esc(c.id) + '">' + esc(c.name) + '</label>'; }).join('') + '</div>' +
          '<p class="pe-note">يُنشأ بالاسم والسعر والصورة وجدول المواصفات والتوافق والوصف من هذه الصفحة.</p><button type="button" class="p" data-pe-docreate>➕ أنشئه في المتجر</button></div>';
      var linkbox = $('[data-pe-linkbox]'), q = $('[data-pe-linkq]'), list = $('[data-pe-linklist]');
      var free = prods.filter(function (x) { return x && (x.inv_id == null || x.inv_id === '' || String(x.inv_id) === String(p.id)); });
      var words = function (t) { return String(t || '').toLowerCase().split(/[\s\-_/·،,()]+/).filter(function (w) { return w.length > 1; }); };
      function paint() {
        var qq = q.value.trim().toLowerCase(), mine = words(qq || $('[data-f="name"]').value), bc = String(p.barcode || '').trim();
        var scored = free.map(function (x) {
          var n = String(x.name || '').toLowerCase(), sc = 0;
          if (qq) { if (n.indexOf(qq) !== -1 || String(x.barcode || '') === qq) sc = 10; else sc = words(qq).filter(function (w) { return n.indexOf(w) !== -1; }).length; }
          else { sc = mine.filter(function (w) { return n.indexOf(w) !== -1; }).length + (bc && String(x.barcode || '').trim() === bc ? 10 : 0); }
          return { x: x, sc: sc };
        }).filter(function (o) { return o.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 8);
        var gs = pick(qq, free); if (gs.length) scored = gs.map(function (x) { return { x: x }; });
        list.innerHTML = scored.length ? scored.map(function (o) { var x = o.x, im = Array.isArray(x.images) && x.images[0];
          return '<div class="pe-cand">' + (im ? '<img alt="" src="' + esc(im) + '">' : '') + '<span>' + esc(x.name) + '<small>$' + esc(x.price) + (x.barcode ? ' · ' + esc(x.barcode) : '') + '</small></span><button type="button" data-linkto="' + esc(x.id) + '">اربط</button></div>'; }).join('')
          : '<p class="pe-note">لا منتج مطابق — اكتب جزءاً من الاسم، أو «➕ إنشاء في المتجر».</p>';
      }
      $('[data-pe-link]').onclick = function () { linkbox.hidden = !linkbox.hidden; $('[data-pe-createbox]').hidden = true; $('[data-pe-asoptbox]').hidden = true; if (!linkbox.hidden) { paint(); q.focus(); } };
      q.addEventListener('input', paint);
      list.addEventListener('click', async function (e) {
        var b = e.target.closest('[data-linkto]'); if (!b) return; var sid = b.getAttribute('data-linkto'); b.disabled = true;
        try {
          var inv = collect();
          await storeWrite(function (arr) {
            var t = arr.filter(function (x) { return x && String(x.id) === sid; })[0]; if (!t) throw new Error('منتج المتجر لم يعد موجوداً');
            if (t.inv_id != null && t.inv_id !== '' && String(t.inv_id) !== String(p.id)) throw new Error('هذا المنتج مربوطٌ بمنتجٍ آخر من الجرد');
            var upd = { inv_id: p.id }; if (inv.barcode) upd.barcode = inv.barcode;
            var imgs = Array.isArray(t.images) ? t.images.slice() : [], n0 = imgs.length; (inv.images || []).filter(isHttp).forEach(function (x) { if (imgs.indexOf(x) === -1) imgs.push(x); }); if (imgs.length !== n0) upd.images = imgs;
            if (global.GMTSpecs && GMTSpecs.storeFields) Object.assign(upd, GMTSpecs.storeFields({ specs: inv.specs, compat: inv.compat }, t));
            return arr.map(function (x) { return x === t ? Object.assign({}, x, upd) : x; });
          });
          var url = storePageUrl(sid), r = await ctx.saveInv({ store_url: url }); if (r && r.error) throw new Error('الجرد: ' + r.error);
          p.store_url = url; say('✅ رُبط بمنتج المتجر — الباركود والمواصفات والصورة انتقلت إليه'); loadStore();
          if (ctx.onSaved) try { ctx.onSaved(p, { inv: { store_url: url } }); } catch (_) {}
        } catch (er) { say('❌ ' + (er && er.message || er), true); b.disabled = false; }
      });
      $('[data-pe-create]').onclick = function () { var c = $('[data-pe-createbox]'); c.hidden = !c.hidden; linkbox.hidden = true; $('[data-pe-asoptbox]').hidden = true; };
      /* (seq 223) خياراً في منتج متجرٍ قائم (مربوطٍ أو لا) — يبقى في الجرد منتجاً مستقلّاً */
      var asq = $('[data-pe-asq]'), aslist = $('[data-pe-aslist]');
      function paintAs() {
        var t = asq.value.trim().toLowerCase(), ws = words(t || $('[data-f="name"]').value);
        var sc = prods.filter(Boolean).map(function (x) { var n = String(x.name || '').toLowerCase(); return { x: x, k: t && n.indexOf(t) !== -1 ? 10 : ws.filter(function (w) { return n.indexOf(w) !== -1; }).length }; })
          .filter(function (o) { return o.k > 0; }).sort(function (a, c) { return c.k - a.k; }).slice(0, 8);
        var gs = pick(t, prods.filter(Boolean)); if (gs.length) sc = gs.map(function (x) { return { x: x }; });
        aslist.innerHTML = sc.length ? sc.map(function (o) { var x = o.x, im = Array.isArray(x.images) && x.images[0], no = (x.options || []).reduce(function (a, g) { return a + ((g && g.values) || []).length; }, 0);
          return '<div class="pe-cand">' + (im ? '<img alt="" src="' + esc(im) + '">' : '') + '<span>' + esc(x.name) + '<small>$' + esc(x.price) + (no ? ' · ' + no + ' خيارات' : '') + '</small></span><button type="button" data-as-pick="' + esc(x.id) + '">اختر</button></div>'; }).join('')
          : '<p class="pe-note">لا منتج مطابق — اكتب جزءاً من الاسم.</p>';
      }
      $('[data-pe-asopt]').onclick = function () { var c = $('[data-pe-asoptbox]'); c.hidden = !c.hidden; linkbox.hidden = true; $('[data-pe-createbox]').hidden = true; if (!c.hidden) { paintAs(); asq.focus(); } };
      asq.addEventListener('input', paintAs);
      aslist.onclick = function (e) { var k = e.target.closest('[data-as-pick]'); if (!k) return; var x = prods.filter(function (y) { return y && String(y.id) === k.getAttribute('data-as-pick'); })[0];
        if (x) { var me = collect(); optForm($('[data-pe-asform]'), x, Object.assign({}, p, { name: me.name, price: me.price, barcode: me.barcode, specs: me.specs, compat: me.compat, image_url: INV.imgs[0] || p.image_url }), true); } };
      $('[data-pe-docreate]').onclick = async function () {
        var b = this, ids = [].map.call(root.querySelectorAll('[data-ccat]:checked'), function (x) { return x.getAttribute('data-ccat'); });
        if (!ids.length) { say('❌ اختر قسماً واحداً على الأقلّ', true); return; }
        var inv = collect(); if (!inv.name) { say('❌ الاسم مطلوب', true); return; }
        b.disabled = true;
        try {
          var created = null, existed = null;
          await storeWrite(function (arr) {
            existed = arr.filter(function (x) { return x && x.inv_id != null && String(x.inv_id) === String(p.id); })[0] || null; if (existed) return null;
            var f = global.GMTSpecs && GMTSpecs.storeFields ? GMTSpecs.storeFields({ specs: inv.specs, compat: inv.compat }, {}) : {};
            created = { id: 'p_' + Date.now(), inv_id: p.id, barcode: inv.barcode || '', name: inv.name, short_name: inv.short || inv.name, price: inv.price,
              description: f.description || '', specs: f.specs || [], compat: f.compat || '', images: (inv.images || []).filter(isHttp),
              category_id: ids[0], category_ids: ids, order: arr.length + 1, stock: typeof ctx.stockOf === 'function' ? (Number(ctx.stockOf(p)) || 0) : 0, options: [] };
            return arr.concat([created]);
          });
          var sp = existed || created, url = storePageUrl(sp.id), r = await ctx.saveInv({ store_url: url }); if (r && r.error) throw new Error('الجرد: ' + r.error);
          p.store_url = url; say(existed ? '⚠️ موجودٌ في المتجر سلفاً («' + (existed.name || '') + '») — رُبط به' : '✅ أُنشئ في المتجر وربط به'); loadStore();
          if (ctx.onSaved) try { ctx.onSaved(p, { inv: { store_url: url } }); } catch (_) {}
        } catch (er) { say('❌ ' + (er && er.message || er), true); b.disabled = false; }
      };
    }

    function close() { root.remove(); doc.removeEventListener('keydown', onKey, true); }
    function onKey(e) { if (e.key === 'Escape' && !root.querySelector(':focus-within textarea:focus')) { e.preventDefault(); close(); } }
    doc.addEventListener('keydown', onKey, true);
    $('[data-pe-x]').onclick = close;

    function collect() {
      var f = function (k) { var e = $('[data-f="' + k + '"]'); return e ? e.value.trim() : ''; };
      var specs = {};
      var approx = [];
      rowsEl.querySelectorAll('.pe-row').forEach(function (r) {
        var k = r.querySelector('[data-rk]').value.trim().slice(0, 60), v = r.querySelector('[data-rv]').value.trim().slice(0, 300);
        var c = global.GMTSpecs && GMTSpecs.clean ? GMTSpecs.clean(v) : { value: v, approx: false };     // كتب أحدٌ «تقريبي» بيده ⇒ علامةٌ لا كلمة
        var axBtn = r.querySelector('[data-rax]'), axOn = !!axBtn && axBtn.getAttribute('aria-pressed') === 'true';
        if (k && c.value) { specs[k] = c.value; if (c.approx || axOn) approx.push(k); }
      });
      if (approx.length) specs.__approx = approx;
      if (f('__desc')) specs.__desc = f('__desc').slice(0, 2000);
      if (f('brand')) specs.__brand = f('brand');
      if (f('__model')) specs.__model = f('__model');
      if (f('__name_en')) specs.__name_en = f('__name_en').replace(/\s+/g, ' ').slice(0, 120);
      var inv = { name: f('name'), short: f('short'), barcode: f('barcode'), group_name: f('group_name'), category: f('category') || null, brand: f('brand') || null,
        alt_names: f('alt_names') || null, serial_req: f('serial_req') || null, maker_barcode: (f('maker_barcode') || '').replace(/\s+/g, '') || null, price: num(f('price')), wholesale_price: num(f('wholesale_price')), min_stock: parseInt(f('min_stock'), 10) || 0, specs: specs, compat: f('compat') || null,
        image_url: INV.imgs[0] || null, images: INV.imgs.length ? INV.imgs.slice() : null, images_hidden: INV.hidden.length ? INV.hidden.slice() : null };
      return inv;
    }
    function changed(inv) {
      var patch = {};
      Object.keys(inv).forEach(function (k) {
        var a = inv[k], b = p[k];
        if (k === 'specs') { if (JSON.stringify(a) !== JSON.stringify(asObj(b))) patch.specs = a; return; }
        if (k === 'images_hidden') { if (JSON.stringify(a || []) !== JSON.stringify(Array.isArray(b) ? b : [])) patch.images_hidden = a; return; }
        if (k === 'images') { var bb = Array.isArray(b) ? b : (p.image_url ? [p.image_url] : []); if (JSON.stringify(a || []) !== JSON.stringify(bb)) patch.images = a; return; }
        if (typeof a === 'number') { if (num(b) !== a) patch[k] = a; return; }
        if (String(a == null ? '' : a) !== String(b == null ? '' : b)) patch[k] = a;
      });
      /* الأسماء الأخرى ⇒ كلمات البحث (كما في نافذة المنتج) */
      if ('alt_names' in patch) {
        var cur = String(p.search_terms || '').split(/\s*[,،·]\s*/).filter(Boolean);
        String(patch.alt_names || '').split(/\s*[,،·]\s*/).filter(Boolean).forEach(function (a) { if (cur.indexOf(a) === -1) cur.push(a); });
        if (cur.length) patch.search_terms = cur.join(' · ');
      }
      return patch;
    }
    /* (CAT-F08) زرّ الحالة: بيضيف « — أوبن بوكس» للاسم أو بيشيلها — والحفظ متل العادة */
    (function () {
      var G = global.GMTSuggest, row = $('[data-pe-condrow]'), b = $('[data-pe-cond]'), nm = $('[data-f="name"]'), sh = $('[data-f="short"]'), gr = $('[data-f="group_name"]'), nt = $('[data-pe-condnote]');
      if (!row) return; if (!G || !G.cond) { row.hidden = true; return; }
      function cur() { return G.cond({ name: nm.value, short: sh.value, group_name: gr.value, category: ($('[data-f="category"]') || {}).value }); }
      function paint() {
        var on = cur() === 'open', inName = G.cond(nm.value) === 'open';
        b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.style.cssText = on ? 'background:#fef3c7;border-color:#f59e0b;color:#92400e' : '';
        b.textContent = on && inName ? '🔓 أوبن بوكس ✓' : on ? '🔓 اكتبها بالاسم' : '🔓 أوبن بوكس / مستعمل';
        var k0 = G.key(G.condStrip(nm.value)), sib = !k0 ? [] : (typeof ctx.invList === 'function' ? ctx.invList() || [] : []).filter(function (x) { return x && String(x.id) !== String(p.id) && G.key(G.condStrip(x.name)) === k0; });
        var twin = sib.filter(function (x) { return (G.cond(x) === 'open') !== on; })[0], same = !twin && sib[0];
        nt.textContent = on && !inName ? 'الحالة مو مبيّنة بالاسم' + (twin ? ' — وعنّا كمان «' + twin.name + '»' : '') : twin ? (on ? 'النسخة الجديدة: «' : 'وعنّا نسخة أوبن بوكس: «') + twin.name + '»' : same ? 'في منتج تاني بنفس الاسم: «' + same.name + '» — إذا واحد منهم مستعمل اكبس الزرّ عنده' : '';
      }
      b.onclick = function () {
        if (G.cond(nm.value) === 'open') nm.value = G.condStrip(nm.value); else nm.value = (G.condStrip(nm.value) + ' — أوبن بوكس').trim();
        nm.dispatchEvent(new Event('input', { bubbles: true })); paint();
      };
      [nm, sh, gr].forEach(function (e) { if (e) e.addEventListener('input', paint); }); paint();
    })();
    $('[data-pe-save]').onclick = async function () {
      var b = this, inv = collect();
      if (!inv.name) { say('❌ الاسم مطلوب', true); return; }
      if (!(inv.price >= 0)) { say('❌ السعر غير صحيح', true); return; }
      var patch = changed(inv), sp = S.sp, sUpd = null;
      /* (TASK-0384 · CAT-F03/F04 · المالك س1170 «الاشياء اللي مكتوبه باسمها الصريح بدون تعريف … فقط ارقام وحروف … عرّفها»)
         لا حرف عربي بالاسم ولا بالأسماء البديلة ⇒ تغيير الاسم يُمنع حتى ينكتب اسم/تعريف عربي · وغير ذلك تنبيه بلا منع (تعديل السعر ما بيوقف) */
      var _ar = /[\u0600-\u06FF]/;
      var _noAr = !_ar.test(String(inv.name || '')) && !_ar.test(String(inv.alt_names || ''));
      /* (CAT-F03) وكمان إذا عم تشيل الاسم العربي اللي كان موجود */
      if (_noAr && ('name' in patch || ('alt_names' in patch && _ar.test(String(p.name || '') + String(p.alt_names || ''))))) { say('❌ أضف اسماً عربياً أو تعريف استخدام (مثلاً «هولدر موبايل» · «حامل كاميرا») بالاسم أو بالأسماء الأخرى — الاسم بحروف وأرقام بس ما بيبيّن شو هو', true); return; }
      var _arWarn = _noAr ? ' · ⚠️ المنتج بلا اسم عربي — أضف تعريف استخدام بالأسماء الأخرى' : '';
      /* (CAT-F03a) تنبيه فقط عند تغيير الأسماء البديلة؛ خيار الحفظ يبقى متاحاً ولا تُجرى كتابة قبل القرار. */
      if ('alt_names' in patch && global.GMTAsk && typeof global.GMTAsk.confirm === 'function') {
        var _aliasRows = typeof ctx.invList === 'function' ? (ctx.invList() || []) : [];
        var _aliasHits = aliasConflicts(Object.assign({}, inv, { id: p.id }), _aliasRows);   /* collect() بلا id ⇒ بدونه المنتج بيتعارض مع حاله إذا تغيّرت مجموعته بنفس الحفظة */
        if (_aliasHits.length) {
          var _aliasMessage = _aliasHits.map(function (hit) {
            return 'العبارة «' + hit.phrase + '» موجودة كمان عند: ' + hit.products.map(function (item) { return (item.name || 'منتج بلا اسم') + ' (مجموعة ' + item.group_name + ')'; }).join(' · ');
          }).join('\n');
          _aliasMessage += '\nهيك البحث بيخلط بين المجموعتين. تحفظ بكلّ الأحوال؟';
          var _aliasOK = await global.GMTAsk.confirm(_aliasMessage, { title: 'أسماء بديلة مشتركة', icon: 'ask', okText: 'احفظ', cancelText: 'ارجع أعدّل' });
          if (!_aliasOK) {
            if (b) { b.disabled = false; b.textContent = '💾 احفظ'; }
            say('رجعت لتعديل الأسماء البديلة');
            return;
          }
        }
      }
      /* (TASK-0298 · المالك seq 315) منتجٌ من عائلة (قيمة في خيارات قائمة: فلتر 58mm من «فلتر UV») ⇒ سعره ومواصفاته لقيمته لا للعائلة كلّها */
      var fam = !!(sp && global.GMTStoreSync && GMTStoreSync.famIds && String(sp.inv_id || '') !== String(p.id) && GMTStoreSync.famIds(sp).indexOf(String(p.id)) !== -1);
      /* (seq 223) والخيار المربوط بالباركود وحده (لا inv_id) ⇐ قيمته عبر GMTSpecs · واسم الخيار كما يراه الزبون */
      var oUpd = null;
      if (S.op) {
        fam = true; oUpd = {};
        var on = ($('[data-o="name"]') || {}).value, byInv = S.op.v.inv_id != null && String(S.op.v.inv_id) === String(p.id);
        if (on != null && on.trim() && on.trim() !== S.op.v.name) oUpd.name = on.trim();
        if (!byInv) { if ('price' in patch && S.op.affectsPrice) oUpd.price = inv.price; if (patch.specs && global.GMTSpecs) oUpd.specs = GMTSpecs.forStore(inv.specs); if ('compat' in patch) oUpd.compat = inv.compat || ''; }
        if (!Object.keys(oUpd).length) oUpd = null;
      }
      if (S.source && patch.specs) { patch.specs_source = S.source; patch.specs_checked_at = new Date().toISOString(); }
      if (sp) {
        var g = function (k) { var e = $('[data-s="' + k + '"]'); return e ? e.value.trim() : ''; };
        var cats = [].map.call(root.querySelectorAll('[data-scat]:checked'), function (x) { return x.getAttribute('data-scat'); });
        var sPrice = inv.price;
        var want = { name: g('name') || sp.name, price: sPrice, description: g('description'), images: S.imgs.slice(), video_url: g('video_url') };
        if (cats.length) { want.category_ids = cats; want.category_id = cats[0]; }
        if (S.hidden.length || (Array.isArray(sp.images_hidden) && sp.images_hidden.length)) want.images_hidden = S.hidden.slice();   // (TASK-0262) المخفيّة من المتجر
        sUpd = {};
        Object.keys(want).forEach(function (k) { if (JSON.stringify(want[k]) !== JSON.stringify(k === 'price' ? num(sp[k]) : (sp[k] == null ? (k === 'description' || k === 'video_url' ? '' : sp[k]) : sp[k]))) sUpd[k] = want[k]; });
        if (patch.specs || 'compat' in patch) { var fs = global.GMTSpecs ? GMTSpecs.forStore(inv.specs) : []; sUpd.specs = fs; sUpd.compat = inv.compat || ''; }
        if (fam) { delete sUpd.price; delete sUpd.specs; delete sUpd.compat; }
        if (!Object.keys(sUpd).length) sUpd = null;
      }
      if (!Object.keys(patch).length && !sUpd && !oUpd) { say('لا تغيير لحفظه'); return; }
      b.disabled = true; b.textContent = '⏳ …'; say('');
      try {
        if (Object.keys(patch).length) {
          var r = await ctx.saveInv(patch);
          if (r && r.error) throw new Error('الجرد: ' + r.error);
          var _obc = 'barcode' in patch ? String(p.barcode || '').trim() : '';
          Object.assign(p, patch);
          /* (A1948) تغيّر الباركود ⇒ الملصقات المطبوعة بالقديم بتضلّ شغّالة */
          if (_obc && _obc !== String(patch.barcode || '').trim() && global.GMTOldCodes) try { await global.GMTOldCodes.add(_obc, p.id); } catch (_) { _arWarn += ' · ⚠️ الباركود القديم ما انربط'; }
        }
        var st = null;
        if (sUpd) {
          st = await GMTSpecs.pushToStore(p, { only: function (cur) { var o = {}; for (var k in sUpd) o[k] = sUpd[k]; if (!('description' in o) && sUpd.specs && inv.specs.__desc) { var d = String(cur.description || ''); if (d.indexOf(inv.specs.__desc) === -1) o.description = inv.specs.__desc + (d ? '\n' + d : ''); } return o; } });
          if (!st) throw new Error('لم يُعثر على منتج المتجر المربوط');
        }
        if (oUpd) { var so = await GMTSpecs.pushToStore(p, { only: function (cur, op) { return op ? { __opt: oUpd } : null; } }); st = st || so; }
        if (fam) {
          var vf = {};
          if ('price' in patch) vf.price = inv.price;
          if (patch.specs && global.GMTSpecs) vf.specs = GMTSpecs.forStore(inv.specs);
          if ('compat' in patch) vf.compat = inv.compat || '';
          if (Object.keys(vf).length) { var vr = await GMTStoreSync.setValueFields(p.id, vf); if (vr && vr.changed) st = st || { id: vr.sid }; }
          if (sUpd && sUpd.images) await GMTStoreSync.listingImagesToInv(sp, Object.assign({}, sp, { images: sUpd.images }), { skip: p.id });
        }
        say('✅ حُفظ' + (Object.keys(patch).length ? ' في الجرد' : '') + (st ? (Object.keys(patch).length ? ' والمتجر' : ' في المتجر') : '') + _arWarn);
        if (ctx.onSaved) try { ctx.onSaved(p, { inv: patch, store: sUpd }); } catch (_) {}
        if (sp && sUpd) Object.assign(sp, sUpd);
        if (S.op && oUpd) Object.assign(S.op.v, oUpd);
      } catch (e) { say('❌ ' + (e && e.message || e), true); }
      b.disabled = false; b.textContent = '💾 احفظ';
    };
    if (ctx.autoSpecs && autoB) setTimeout(function () { autoB.click(); }, 50);   // من «المواصفات التلقائية» في قائمة المنتج
    if (ctx.prefill) { fillFromAuto(ctx.prefill); if (autoB) autoB.textContent = '🔄 إعادة البحث التلقائي'; }   // (TASK-0256) من أداة التجهيز: ما جهّزه العقل
    return root;
  }
  global.GMTProductEdit = { open: open, guessBrand: guessBrand, aliasConflicts: aliasConflicts };
})(typeof window !== 'undefined' ? window : this);
