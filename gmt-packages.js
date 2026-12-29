/* gmt-packages.js — الباقات (TASK-0321 · المالك seq 514)
   «اضافه بكجات سواء في المتجر او نقاط البيع — بكج اكثر من منتج ولهم سعر خاص او سعر محسوم»

   مصدرٌ واحد: جدول العروض نفسه (gmt_offers · offer_type = 'bundle') في القاعدة الرئيسية، فتظهر الباقة في:
     • نقطة البيع تحت «🔥 العروض الخاصة» (كانت تدعم الباقة: سطراً واحداً أو مفكّكة، وخصم مخزون كلّ مكوّن)،
     • المتجر في قسم «📦 الباقات» وتُضاف للسلّة، والطلب يُكتب بمكوّناتها (فيتحوّل لفاتورة بمخزونٍ صحيح).
   targets = { pos: true|false, store: true|false, mode: 'price'|'percent'|'amount', value: n } — غيابها (باقات قديمة) = نقطة البيع وحدها.
   المكوّنات products = [{ id, name, qty, price, image_url }] — تُحفظ نصّ JSON كما تحفظها الشاشات القديمة (يقرؤها الكلّ). */
(function (g) {
  'use strict';
  var doc = g.document;
  var r2 = function (x) { var n = Number(x); return isFinite(n) ? Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100 : 0; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function db() {
    var d = (g.GMT_DB && g.GMT_DB.MAIN) || null;
    if (d && d.url) return d;
    var C = g.CONFIG || {};
    return C.SUPABASE_URL ? { url: C.SUPABASE_URL, key: C.SUPABASE_ANON_KEY || C.SUPABASE_KEY } : null;
  }
  function H(extra) { var d = db(); var h = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }; for (var k in (extra || {})) h[k] = extra[k]; return h; }
  function parseItems(o) {
    var a = o && o.products; if (typeof a === 'string') { try { a = JSON.parse(a); } catch (_) { a = []; } }
    return (Array.isArray(a) ? a : []).filter(function (x) { return x && x.id != null; })
      .map(function (x) { return { id: String(x.id), name: String(x.name || ''), qty: Math.max(1, parseInt(x.qty, 10) || 1), price: Number(x.price) || 0, image_url: x.image_url || '' }; });
  }
  /* (seq 518) قسم المتجر «باقات وعروض» — الباقة تُصنَّف فيه وفي أيّ قسمٍ آخر كالمنتج */
  var PKG_CAT = 'c_bundles';
  function rawTargets(o) { var t = o && o.targets; if (typeof t === 'string') { try { t = JSON.parse(t); } catch (_) { t = null; } } return (t && typeof t === 'object' && !Array.isArray(t)) ? t : {}; }
  /* (seq A1431 «الاضاءه بالاول … بعده باقه صناعه المحتوى … ال 500 واط ثم البكج المنتجات · العروض للكاميرات اخر شيء»)
     ترتيب المتجر: targets.rank (الأصغر أوّل) · بلا rank = 0 ⇐ الباقة الجديدة فوق (seq A1428) · ثمّ الأحدث */
  /* (seq 3088) نقاط المنتجات فوق بوستر الباقة: targets.scene = {img, ratio, points:[{x,y,id}]} — id = رقم القطعة بالجرد.
     البوستر تبدّل ⇒ النقاط لصورة تانية ⇒ ما بتبيّن (المقارنة باسم الملفّ) */
  function sceneOf(o, first) {
    var s = rawTargets(o).scene, f = function (u) { return String(u || '').split(/[?#]/)[0].split('/').pop(); };
    return s && Array.isArray(s.points) && s.points.length && first && f(s.img) === f(first) ? s : null;
  }
  function rankOf(o) { var r = Number(rawTargets(o).rank); return isFinite(r) ? r : 0; }
  function targetsOf(o) {
    var t = o && o.targets; if (typeof t === 'string') { try { t = JSON.parse(t); } catch (_) { t = null; } }
    t = (t && typeof t === 'object') ? t : {};
    return { pos: t.pos !== false, store: t.store === true, mode: t.mode || 'price', value: t.value,
      /* (seq 515) «البكج يكون في مكان معين وله تصنيف»: أقسام المتجر التي تظهر فيها (كاميرات · عروض حصرية …) + قسم «📦 الباقات» نفسه */
      cats: (function () { var c = Array.isArray(t.cats) ? t.cats.map(String) : []; if (t.own !== false && c.indexOf(PKG_CAT) === -1) c.unshift(PKG_CAT); return c; })(), own: false };
  }

  /* (CAT-F01) سعر القطعة جوّا الباقة = سعرها اليوم بالجرد. المحفوظ بالباقة (0 أو قديم) بس احتياط إذا المنتج مو معروف أو بلا سعر.
     كلّ شاشة بتعرض أو بتجمع أسعار القطع بتمرّ من هون — سعر الباقة نفسه وبياناتها ما بيتغيّروا. */
  function itemPrice(stored, live) { var n = Number(live); return isFinite(n) && n > 0 ? r2(n) : (Number(stored) || 0); }
  function liveItems(items, byId) {
    var get = byId && typeof byId.get === 'function' ? function (k) { return byId.get(k); } : function (k) { return byId && byId[k]; };
    return (items || []).map(function (x) {
      var q = get(String(x.id)); if (!q) return x;
      var y = Object.assign({}, x, { price: itemPrice(x.price, q.price) });
      if (!y.image_url && q.image_url) y.image_url = q.image_url; if (!y.name && q.name) y.name = q.name;
      return y;
    });
  }
  function sumOf(items) { return r2((items || []).reduce(function (s, x) { return s + (Number(x.price) || 0) * (Number(x.qty) || 1); }, 0)); }
  /* «قبل العرض»: رقم كتبه المدير (targets.was) ⇐ وإلا مجموع أسعار القطع اليوم إذا كلّها معروفة ⇐ وإلا المحفوظ */
  function wasOf(o, items) {
    var w = Number(rawTargets(o).was); if (isFinite(w) && w > 0) return r2(w);
    var sum = sumOf(items); return sum > 0 && items.every(function (x) { return Number(x.price) > 0; }) ? sum : (Number(o && o.original_price) || sum);
  }
  /* (CAT-D03) كم باقة بتطلع من المخزون الموجود (الفروع المحلّية بلا العبور): أقلّ قطعة ÷ كمّيتها · null = مو معروف */
  function stockKeys() { try { if (g.GMTBranch && g.GMTBranch.keys) return g.GMTBranch.keys('local'); } catch (_) {} return ['daraa', 'haleb', 'fakhouri']; }
  function stockOf(p) { return p ? stockKeys().reduce(function (s, k) { return s + (Number(p[k]) || 0); }, 0) : null; }
  function availOf(items, byId) {
    var m = null; for (var i = 0; i < (items || []).length; i++) { var q = byId[String(items[i].id)]; if (!q) return null; var n = Math.max(0, Math.floor(stockOf(q) / (Number(items[i].qty) || 1))); m = m == null ? n : Math.min(m, n); }
    return m;
  }
  /* وقت الانتهاء: «ينتهي بعد 5 ساعات» لآخر 3 أيام · وإلا التاريخ والساعة */
  function isEnded(o, now) { return !!(o && o.ends_at) && new Date(o.ends_at).getTime() <= (now || Date.now()); }
  function endsLabel(ends, now) {
    if (!ends) return ''; var ms = new Date(ends).getTime() - (now || Date.now()); if (!isFinite(ms)) return ''; if (ms <= 0) return 'انتهى';
    var h = Math.floor(ms / 36e5), m = Math.max(1, Math.round(ms / 6e4));
    if (h < 1) return 'باقي ' + m + ' دقيقة'; if (h < 72) return 'باقي ' + h + ' ساعة';
    var d = new Date(ends), z = function (n) { return (n < 10 ? '0' : '') + n; }; return 'حتى ' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' الساعة ' + z(d.getHours()) + ':' + z(d.getMinutes());
  }

  /* السعر: مجموع أسعار المكوّنات × كمّياتها ⇐ «سعر خاص» أو «خصم %» أو «خصم $» */
  function compute(items, mode, value) {
    var sum = r2((items || []).reduce(function (s, x) { return s + (Number(x.price) || 0) * (Number(x.qty) || 1); }, 0));
    var v = Number(value), price;
    if (mode === 'percent') price = sum * (1 - Math.min(100, Math.max(0, isFinite(v) ? v : 0)) / 100);
    else if (mode === 'amount') price = sum - Math.max(0, isFinite(v) ? v : 0);
    else price = isFinite(v) ? v : 0;
    price = r2(Math.max(0, price));
    var save = r2(Math.max(0, sum - price));
    return { sum: sum, price: price, save: save, pct: sum > 0 ? Math.round(save / sum * 100) : 0 };
  }

  /* توزيع سعر الباقة على مكوّناتها بنسبة أسعارها (آخر سطرٍ يأخذ الباقي فيساوي المجموع سعرها تماماً) — للطلب والفاتورة */
  function expand(pkgItems, pkgPrice, pkgQty) {
    var items = pkgItems || [], qn = Math.max(1, Number(pkgQty) || 1), total = r2(Number(pkgPrice) * qn);
    var base = items.reduce(function (s, x) { return s + (Number(x.price) || 0) * (Number(x.qty) || 1); }, 0);
    var used = 0;
    return items.map(function (x, i) {
      var q = (Number(x.qty) || 1) * qn;
      var w = base > 0 ? ((Number(x.price) || 0) * (Number(x.qty) || 1)) / base : 1 / items.length;
      var line = i === items.length - 1 ? r2(total - used) : r2(total * w);
      used = r2(used + line);
      return { id: x.id, name: x.name, qty: q, line: line, unit: q ? Math.round(line / q * 1e4) / 1e4 : 0, image_url: x.image_url || '' };
    });
  }

  /* ── القراءة ── */
  async function fetchAll(opts) {
    opts = opts || {}; var d = db(); if (!d) return [];
    var q = d.url + '/rest/v1/gmt_offers?offer_type=eq.bundle&select=*&order=created_at.desc' + (opts.active ? '&is_active=eq.true' : '');
    var r = await fetch(q, { headers: H() }); if (!r.ok) throw new Error('HTTP ' + r.status);
    var rows = await r.json(); return Array.isArray(rows) ? rows : [];
  }
  /* باقات المتجر: فعّالة · لم تنتهِ · «في المتجر» · مكوّناتها معروفة */
  var _snapP = null;
  function loadSnap() {
    if (!_snapP) _snapP = fetch(new URL('p/packages.json', location.href.replace(/[^/]*$/, '')).href, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && Array.isArray(j.offers) ? j : null; }).catch(function () { return null; });
    return _snapP;
  }
  /* (المالك seq 2105 «طلبت بكجات الإضاءة دوماً قبل عروض الكاميرات من بعد إذنك») 0 = إضاءة · 1 = غيرها · 2 = كاميرات (باسم الباقة؛ الإضاءة تغلب لو الاسم فيه الاثنين) */
  function kindOf(p) {
    var n = String((p && p.name) || '');
    if (/إضاءة|اضاءة|إنارة|ضوء|لايت|light|softbox|سوفت\s*بوكس|\bYM-?\s*\d|\bRGB\b/i.test(n)) return 0;
    if (/كاميرا|كاميرات|camera|\bEOS\b|canon|كانون|mirrorless|ميرورليس|DSLR/i.test(n)) return 2;
    return 1;
  }
  async function forStore() {
    var snap = null, all;
    /* (seq B1625 · B1616 «تتوقف قاعدة ما يفشل المشروع كلّه») القاعدة الرئيسية ما ردّت ⇐ نسخة الباقات العامّة بالموقع نفسه p/packages.json
       (بتنعمل من القاعدة: نفس الحقول اللي بيعرضها المتجر بس) ⇐ الزبون الجديد بيشوف الباقة ومكوّناتها حتى لو القاعدة واقفة */
    try { all = await fetchAll({ active: true }); }
    catch (e) { snap = await loadSnap(); if (!snap) throw e; all = snap.offers || []; }
    forStore.snapAt = snap ? (Date.parse(snap.made || '') || 1) : 0;   /* (STO-F63) >0 ⇒ هالقائمة من النسخة الاحتياطية مو من القاعدة */
    var rows = all.filter(function (o) { return targetsOf(o).store && !isEnded(o); });
    /* (seq 515) «يضغط على عرض المنتجات وياخذها لصفحة كل منتج» ⇒ رابط كلّ مكوّن في المتجر (store_url «#product=») */
    var sid = {}, inv = {};
    try {
      var ids = []; rows.forEach(function (o) { parseItems(o).forEach(function (x) { if (ids.indexOf(x.id) === -1) ids.push(x.id); }); });
      if (ids.length && snap) (snap.products || []).forEach(function (p) { inv[String(p.id)] = p; if (p.sid) sid[String(p.id)] = String(p.sid); });
      else if (ids.length) {
        var d = db(), r = await fetch(d.url + '/rest/v1/products?id=in.(' + ids.map(encodeURIComponent).join(',') + ')&select=id,name,price,image_url,store_url', { headers: H() });
        /* (seq 516) باقاتٌ قديمة حُفظت مكوّناتها بلا سعرٍ ولا صورة ⇒ تُكمَل من الجرد نفسه (السعر الحالي · الصورة · رابط المتجر) */
        if (r.ok) (await r.json()).forEach(function (p) { var m = /#product=([^&\s]+)/.exec(String(p.store_url || '')); inv[String(p.id)] = p; if (m) sid[String(p.id)] = decodeURIComponent(m[1]); });
      }
    } catch (_) {}
    return rows
      .map(function (o) {
        var items = parseItems(o), imgs = [];
        try { imgs = Array.isArray(o.images) ? o.images : (typeof o.images === 'string' ? JSON.parse(o.images) : []); } catch (_) { imgs = []; }
        if (o.image_url && imgs.indexOf(o.image_url) === -1) imgs.unshift(o.image_url);
        var own = imgs.slice();   /* (seq 713) صور الباقة نفسها بترتيب المدير (بوستر المالك ⇐ صورة الشبكة) — بلا صور القطع */
        items.forEach(function (x) { if (x.image_url && imgs.indexOf(x.image_url) === -1) imgs.push(x.image_url); });
        var t = targetsOf(o);
        items = liveItems(items, inv); items.forEach(function (x) { if (sid[x.id]) x.sid = sid[x.id]; });
        return { id: String(o.id), name: o.name, description: o.description || '', images: imgs.slice(0, 16), ownImgs: own.slice(0, 8), scene: sceneOf(o, own[0]), items: items, video_url: o.reel_url || '',   /* (seq B703) فيديو الباقة داخل المتجر */
          price: Number(o.offer_price) || 0,
          /* «قبل الخصم» = مجموع أسعار منتجاتها الحالية إن عُرفت كلّها، وإلّا الرقم المحفوظ */
          original: wasOf(o, items), wasSet: Number(rawTargets(o).was) > 0,
          ends_at: o.ends_at || null, cats: t.cats, own: t.own, rank: rankOf(o) };
      }).filter(function (p) { return p.items.length && p.price > 0; })
      .map(function (p, i) { p._i = i; p._k = kindOf(p); return p; }).sort(function (a, b) { return (a._k - b._k) || (a.rank - b.rank) || (a._i - b._i); });   /* (seq 2105) بكجات الإضاءة دوماً قبل بكجات الكاميرات · ثمّ الـrank · ثابت: نفس الـrank ⇐ الأحدث أوّل */
  }

  /* ── المنتجات للاختيار (صفحاتٌ من ١٠٠٠ — حدّ القاعدة) ── */
  var _prods = null;
  async function products() {
    if (_prods) return _prods;
    var d = db(), all = [];
    for (var off = 0; off < 20000; off += 1000) {
      var r = await fetch(d.url + '/rest/v1/products?select=id,name,price,image_url,net_cost,cost_price,wholesale_price,barcode,' + stockKeys().join(',') + '&order=name.asc&limit=1000&offset=' + off, { headers: H() });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var rows = await r.json(); all = all.concat(rows || []); if (!rows || rows.length < 1000) break;
    }
    _prods = all.filter(function (p) { return p && p.name; }); return _prods;
  }

  /* ── الحفظ ── */
  async function save(rec, id) {
    var d = db(); if (!d) throw new Error('إعداد القاعدة غير متاح');
    var url = d.url + '/rest/v1/gmt_offers' + (id ? '?id=eq.' + encodeURIComponent(id) : '');
    var r = await fetch(url, { method: id ? 'PATCH' : 'POST', headers: H({ Prefer: 'return=representation' }), body: JSON.stringify(rec) });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text().catch(function () { return ''; })).slice(0, 140));
    var rows = await r.json().catch(function () { return []; });
    if (!Array.isArray(rows) || !rows.length) throw new Error('لم يُحفظ (لا صفّ بعد الكتابة)');
    return rows[0];
  }

  /* ── نافذة الإنشاء/التعديل ── */
  var CSS = '#gmt-pkg{position:fixed;inset:0;z-index:9600;background:rgba(15,18,25,.5);display:grid;place-items:center;padding:12px;direction:rtl;font-family:Cairo,Tajawal,Tahoma,sans-serif}' +
    '#gmt-pkg .bx{width:100%;max-width:640px;max-height:92vh;overflow:auto;background:#fff;border-radius:22px;padding:16px 16px 18px;box-sizing:border-box}' +
    '#gmt-pkg h3{margin:0;font-size:17px;flex:1}#gmt-pkg .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}' +
    '#gmt-pkg label.l{display:block;font-size:12px;font-weight:800;color:#334155;margin:10px 0 4px}' +
    '#gmt-pkg input[type=text],#gmt-pkg input[type=number],#gmt-pkg input[type=url],#gmt-pkg input[type=datetime-local],#gmt-pkg textarea{width:100%;box-sizing:border-box;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px}' +
    '#gmt-pkg .x{border:0;background:#f1f5f9;border-radius:10px;padding:7px 12px;font:inherit;font-weight:800;cursor:pointer}' +
    '#gmt-pkg .res{border:1px solid #e2e8f0;border-radius:12px;margin-top:4px;max-height:220px;overflow:auto}#gmt-pkg .res:empty{display:none}' +
    '#gmt-pkg .ri{display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;border-bottom:1px solid #f1f5f9;font-size:13px}#gmt-pkg .ri:hover{background:#fef2f2}' +
    '#gmt-pkg .ri img,#gmt-pkg .it img{width:36px;height:36px;object-fit:contain;border-radius:8px;background:#f8fafc;flex-shrink:0}' +
    '#gmt-pkg .it{display:flex;align-items:center;gap:8px;padding:8px;border:1px solid #eef2f7;border-radius:12px;margin-top:6px}' +
    '#gmt-pkg .it .nm{flex:1;min-width:0;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#gmt-pkg .st{display:flex;align-items:center;gap:4px}#gmt-pkg .st button{width:30px;height:30px;border-radius:9px;border:1px solid #e2e8f0;background:#fff;font-size:16px;font-weight:900;cursor:pointer}' +
    '#gmt-pkg .st b{min-width:22px;text-align:center}#gmt-pkg .seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}' +
    '#gmt-pkg .seg button{padding:9px 6px;border:1.5px solid #e2e8f0;border-radius:12px;background:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}#gmt-pkg .seg button.on{border-color:#D5001C;color:#D5001C;background:#fef2f2}' +
    '#gmt-pkg .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}#gmt-pkg .sum div{background:#f8fafc;border-radius:12px;padding:8px;text-align:center;font-size:11px;color:#526077;font-weight:700}' +
    '#gmt-pkg .sum b{display:block;font-size:16px;color:#0f172a}#gmt-pkg .sum .p b{color:#D5001C}#gmt-pkg .warn{color:#b45309;font-size:12px;font-weight:800;margin-top:6px}' +
    '#gmt-pkg .imgs{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}#gmt-pkg .imgs img{width:58px;height:58px;object-fit:contain;border-radius:10px;border:3px solid transparent;background:#f8fafc;cursor:pointer}#gmt-pkg .imgs img.on{border-color:#D5001C}' +
    '#gmt-pkg .pimgs{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}#gmt-pkg .pim{position:relative;width:86px;border:2px solid #e2e8f0;border-radius:12px;background:#f8fafc;padding:3px}#gmt-pkg .pim.first{border-color:#D5001C}#gmt-pkg .pim img{width:100%;height:76px;object-fit:contain;display:block;border-radius:8px}' +
    '#gmt-pkg .pim .tg{position:absolute;top:4px;right:4px;background:#D5001C;color:#fff;font-size:10px;font-weight:900;border-radius:6px;padding:0 5px}#gmt-pkg .pim .bt{display:flex;justify-content:space-between;margin-top:3px}#gmt-pkg .pim .bt button{border:0;background:#fff;border-radius:6px;width:20px;height:20px;font-size:11px;cursor:pointer;padding:0;box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
    '#gmt-pkg .addimg{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}#gmt-pkg .addimg input[type=url]{flex:1 1 170px;min-width:0;width:auto}#gmt-pkg .addimg label{position:relative;min-height:38px}#gmt-pkg .addimg button,#gmt-pkg .upl{border:1.5px solid #e2e8f0;background:#fff;border-radius:10px;padding:0 12px;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap}' +
    '#gmt-pkg .cats{display:flex;gap:6px;flex-wrap:wrap}#gmt-pkg .cats button{border:1.5px solid #e2e8f0;background:#fff;border-radius:999px;padding:6px 11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}#gmt-pkg .cats button.on{border-color:#D5001C;background:#fef2f2;color:#D5001C}' +
    '#gmt-pkg .chk{display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px;font-weight:800}#gmt-pkg .err{min-height:1.2em;color:#b91c1c;font-size:13px;font-weight:800;margin-top:8px}' +
    '#gmt-pkg .go{width:100%;margin-top:6px;background:#D5001C;color:#fff;border:0;border-radius:14px;padding:13px;font:inherit;font-size:15px;font-weight:900;cursor:pointer}#gmt-pkg .go:disabled{opacity:.6}';

  function open(opts) {
    opts = opts || {};
    var o = opts.offer || null, t = targetsOf(o || { targets: { pos: true, store: true } });
    var S = { items: o ? parseItems(o) : [], mode: o ? (t.mode || 'price') : 'percent', value: o ? (t.mode === 'price' && Number(o.offer_price) > 0 ? Number(o.offer_price) : t.value != null ? t.value : o.offer_price) : 10, was: Number(rawTargets(o).was) || null, okd: '',
      cover: (o && o.image_url) || '', images: (function () { var a = []; try { a = Array.isArray(o && o.images) ? o.images.slice() : (o && typeof o.images === 'string' ? JSON.parse(o.images) : []); } catch (_) { a = []; } if (o && o.image_url && a.indexOf(o.image_url) === -1) a.unshift(o.image_url); return a.filter(Boolean).map(String); })(), pos: o ? t.pos : true, store: o ? t.store : true, cats: t.cats.slice(), own: o ? t.own : true, CATS: null };
    if (!doc.getElementById('gmt-pkg-css')) { var st = doc.createElement('style'); st.id = 'gmt-pkg-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var old = doc.getElementById('gmt-pkg'); if (old) old.remove();
    var w = doc.createElement('div'); w.id = 'gmt-pkg'; w.setAttribute('data-keep-fab', '1');
    var endsVal = '';
    if (o && o.ends_at) { var dd = new Date(o.ends_at); endsVal = new Date(dd.getTime() - dd.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
    w.innerHTML = '<div class="bx"><div class="hd"><h3>📦 ' + (o ? 'تعديل الباقة' : 'باقة جديدة') + '</h3><button type="button" class="x" data-close>✕</button></div>' +
      '<label class="l">اسم الباقة *</label><input type="text" data-name maxlength="120" value="' + esc(o ? o.name : '') + '" placeholder="مثلاً: باقة صانع المحتوى">' +
      '<label class="l">منتجات الباقة * <small style="color:#64748b">(ابحث بالاسم أو الباركود)</small></label><input type="text" data-q placeholder="🔍 ابحث عن منتج لإضافته…"><div class="res" data-res></div><div data-items></div>' +
      '<label class="l">السعر</label><div class="seg"><button type="button" data-m="price">💲 سعر خاص</button><button type="button" data-m="percent">٪ خصم نسبة</button><button type="button" data-m="amount">➖ خصم مبلغ</button></div>' +
      '<input type="number" data-v step="0.01" min="0" style="margin-top:6px;font-size:18px;font-weight:900;text-align:center">' +
      '<label class="l">السعر قبل العرض (اختياري) <small style="color:#64748b">فاضي = مجموع أسعار القطع</small></label><input type="number" data-was step="0.01" min="0" value="' + (S.was || '') + '">' +
      '<div class="sum"><div><span data-s1l>مجموع أسعارها</span><b data-s1>0</b></div><div class="p">سعر الباقة<b data-s2>0</b></div><div>توفير الزبون<b data-s3>0</b></div></div><div class="warn" data-warn></div><div class="warn" data-live style="color:#1d4ed8"></div>' +
      '<label class="l">تظهر في</label><div class="chk"><label><input type="checkbox" data-pos> نقاط البيع</label><label><input type="checkbox" data-store> المتجر الإلكتروني</label></div>' +
      '<div data-catsbox><label class="l">أقسامها في المتجر <small style="color:#64748b">(كالمنتج: «باقات وعروض» وأيّ قسمٍ آخر — مثلاً «الكاميرات»)</small></label><div class="cats" data-cats><span style="font-size:12px;color:#94a3b8">جارٍ تحميل أقسام المتجر…</span></div></div>' +
      /* (المالك seq B690) «الباقات ممكن أنا أتحكّم في تعديل الصور … المصمّمة هي الواجهة ثمّ صورة عدد القطع ثمّ بوستر كلّ منتج — وفيني أعدّل فيهم» */
      '<label class="l">صور الباقة <small style="color:#64748b">(الأولى هي الواجهة · رتّبها بالأسهم · ⭐ تجعلها الواجهة)</small></label><div class="pimgs" data-pimgs></div>' +
      '<div style="font-size:11.5px;color:#64748b;font-weight:800;margin-top:8px">أضف من صور منتجاتها:</div><div class="imgs" data-imgs></div>' +
      '<div class="addimg"><input type="url" data-cover placeholder="أو الصق رابط صورة https://…"><button type="button" data-addurl>➕ إضافة</button><label class="upl" style="display:flex;align-items:center">📤 رفع<input type="file" accept="image/*" data-upload multiple style="display:none"></label></div>' +
      '<button type="button" class="upl" data-gengrid style="margin-top:8px;white-space:normal;padding:9px 12px;width:100%;border-color:#D5001C;color:#D5001C">🧩 توليد صورة المنتجات تلقائياً (كلّ منتج في مربّع أبيض + السعر)</button>' +
      '<label class="l">الوصف (اختياري)</label><textarea data-desc rows="2">' + esc(o ? (o.description || '') : '') + '</textarea>' +
      '<label class="l">تنتهي في (اختياري) <small style="color:#64748b">بتختفي لحالها بهالوقت من المتجر ونقطة البيع</small></label><input type="datetime-local" data-ends value="' + endsVal + '">' +
      '<div class="chk" style="gap:6px;margin-top:6px">' + [24, 48, 72].map(function (h) { return '<button type="button" class="x" data-hrs="' + h + '">' + h + ' ساعة من هلّق</button>'; }).join('') + '<button type="button" class="x" data-hrs="0">بلا نهاية</button></div>' +
      (o ? '<label class="l"><input type="checkbox" data-active ' + (o.is_active !== false ? 'checked' : '') + '> فعّالة</label>' : '') +
      '<div class="err" data-err></div><button type="button" class="go" data-save>💾 حفظ الباقة</button></div>';
    w.setAttribute('data-gmt-modal', '');   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١ · seq B1117) */
    doc.body.appendChild(w);
    var $ = function (s) { return w.querySelector(s); };
    $('[data-pos]').checked = !!S.pos; $('[data-store]').checked = !!S.store;
    var PR = [];
    /* أقسام المتجر (قاعدة المتجر) — للاختيار */
    (async function () {
      var box = $('[data-cats]');
      try {
        var st = g.GMT_DB && g.GMT_DB.STORE, list = [];
        if (st && st.url) { var r = await fetch(st.url + '/rest/v1/gmt_store?id=eq.1&select=categories', { headers: { apikey: st.key, Authorization: 'Bearer ' + st.key } }); if (r.ok) { var rr = await r.json(); list = (rr && rr[0] && rr[0].categories) || []; } }
        S.CATS = (Array.isArray(list) ? list : []).filter(function (c) { return c && c.id && c.name && !/c1775889709555|c_hidden_products/.test(String(c.id)); });
      } catch (_) { S.CATS = []; }
      paintCats();
    })();
    function paintCats() {
      var box = $('[data-cats]'); if (!box || !S.CATS) return;
      if (!S.CATS.some(function (c) { return String(c.id) === PKG_CAT; })) S.CATS.unshift({ id: PKG_CAT, name: 'باقات وعروض' });
      box.innerHTML = S.CATS.map(function (c) { return '<button type="button" data-cat="' + esc(c.id) + '" class="' + (S.cats.indexOf(String(c.id)) !== -1 ? 'on' : '') + '">' + (c.parent_id ? '↳ ' : '') + esc(c.name) + '</button>'; }).join('');
      $('[data-catsbox]').style.display = $('[data-store]').checked ? '' : 'none';
    }
    $('[data-store]').addEventListener('change', paintCats);
    if (!g.GMTSimilar && !doc.querySelector('script[src*="gmt-similar.js"]')) { var sc = doc.createElement('script'); sc.src = 'gmt-similar.js?v=20261215b391'; sc.onload = function () { if (w.isConnected) paint(); }; doc.head.appendChild(sc); }
    var BY = null;
    products().then(function (a) {
      PR = a; BY = {}; a.forEach(function (p) { BY[String(p.id)] = p; });
      var s0 = sumOf(S.items), p0 = o ? Number(o.offer_price) || 0 : 0;
      S.items = liveItems(S.items, BY);
      S.items.forEach(function (x) { var p = BY[x.id]; if (p) x.cost = Number(p.cost_price) || 0; /* (د١) الكلفة الواصلة لا الحدّ الأدنى */ });
      var s1 = sumOf(S.items);
      if (o && Math.abs(s1 - s0) > 0.004) {
        /* أسعار القطع تغيّرت ⇐ سعر الباقة بيضلّ متل ما هو (خصم النسبة/المبلغ بينقلب «سعر خاص» بنفس السعر) */
        if (!S.touched && S.mode !== 'price' && p0 > 0 && Math.abs(compute(S.items, S.mode, S.value).price - p0) > 0.004) { S.mode = 'price'; S.value = p0; }
        $('[data-live]').textContent = 'أسعار القطع تحدّثت من الجرد: كانت $' + s0.toFixed(2) + ' وصارت $' + s1.toFixed(2) + ' — سعر الباقة ما تغيّر';
      }
      paint();
    }).catch(function (e) { $('[data-err]').textContent = 'تعذّر تحميل المنتجات: ' + e.message; });
    (opts.preselect || []).forEach(function (p) { if (!S.items.some(function (x) { return x.id === String(p.id); })) S.items.push({ id: String(p.id), name: p.name, qty: Math.max(1, Number(p.qty) || 1), price: Number(p.price) || 0, image_url: p.image_url || '', cost: Number(p.cost_price) || 0 }); });
    if (!S.images.length && S.items[0] && S.items[0].image_url) S.images.push(S.items[0].image_url);
    function stk(x) { var q = BY && stockOf(BY[x.id]); return q == null ? '' : ' · <span style="color:' + (q < x.qty ? '#b91c1c' : '#047857') + '">' + (q > 0 ? 'بالمخزون ' + q : 'مو موجود بالمخزون') + '</span>'; }
    /* (CAT-F01) بند اسمه مو متل المنتج المربوط فيه، أو منتجه انحذف ⇐ منعلّمه */
    function oddOf(x) {
      if (!BY) return null; var p = BY[x.id];
      if (!p) return { gone: true, t: 'المنتج مو موجود بالجرد' };
      return g.GMTSimilar && !GMTSimilar.sameThing(x.name, p) ? { p: p, t: 'مربوط بمنتج تاني: «' + p.name + '»' } : null;
    }
    function paint() {
      var box = $('[data-items]');
      box.innerHTML = S.items.length ? S.items.map(function (x, i) {
        return '<div class="it"><img alt="" src="' + esc(x.image_url || '') + '" onerror="this.style.visibility=\'hidden\'"><div class="nm" title="' + esc(x.name) + '">' + esc(x.name) + '<div style="font-size:11px;color:#64748b;font-weight:700;white-space:normal">$' + r2(x.price).toFixed(2) + ' للقطعة' + stk(x) + '</div>' + (function (b) { return b ? '<div data-odd="' + i + '" style="white-space:normal;font-size:11.5px;color:#b91c1c;font-weight:800">⚠️ ' + esc(b.t) + (b.p ? ' <button type="button" class="x" data-fixn="' + i + '" style="padding:2px 8px;font-size:11.5px">صلّح الاسم</button>' : '') + '</div>' : ''; })(oddOf(x)) + '</div>' +
          '<div class="st"><button type="button" data-dec="' + i + '">−</button><b>' + x.qty + '</b><button type="button" data-inc="' + i + '">+</button></div><button type="button" class="x" data-del="' + i + '" title="إزالة">✕</button></div>';
      }).join('') : '<div style="font-size:12.5px;color:#94a3b8;padding:8px 2px">لم تُضَف منتجات بعد</div>';
      [].forEach.call(w.querySelectorAll('[data-m]'), function (b) { b.classList.toggle('on', b.getAttribute('data-m') === S.mode); });
      var v = $('[data-v]'); if (doc.activeElement !== v) v.value = S.value == null ? '' : S.value;
      v.placeholder = S.mode === 'percent' ? 'نسبة الخصم %' : S.mode === 'amount' ? 'مبلغ الخصم $' : 'سعر الباقة $';
      var c = compute(S.items, S.mode, S.value);
      if (S.was > 0) { c.sum = r2(S.was); c.save = r2(Math.max(0, c.sum - c.price)); c.pct = c.sum > 0 ? Math.round(c.save / c.sum * 100) : 0; }
      $('[data-s1l]').textContent = S.was > 0 ? 'قبل العرض' : 'مجموع أسعارها';
      $('[data-s1]').textContent = '$' + c.sum.toFixed(2); $('[data-s2]').textContent = '$' + c.price.toFixed(2); $('[data-s3]').textContent = '$' + c.save.toFixed(2) + (c.pct ? ' · ' + c.pct + '%' : '');
      var cost = r2(S.items.reduce(function (s, x) { return s + (Number(x.cost) || 0) * x.qty; }, 0));
      $('[data-warn]').textContent = (cost > 0 && c.price > 0 && c.price < cost) ? '⚠️ سعر الباقة ($' + c.price.toFixed(2) + ') أقلّ من كلفة منتجاتها ($' + cost.toFixed(2) + ')' : (S.mode === 'price' && c.price > c.sum && c.sum > 0 ? (S.was > 0 ? '⚠️ سعر الباقة أعلى من السعر قبل العرض' : '⚠️ سعر الباقة أعلى من مجموع أسعار منتجاتها') : '');
      var av = BY && S.items.length ? availOf(S.items, BY) : null; if (av === 0) $('[data-warn]').textContent += ($('[data-warn]').textContent ? ' · ' : '') + '⚠️ في قطعة ما بتكفّي لباقة وحدة بالمخزون';
      paintImgs();
    }
    function paintImgs() {
      var n = S.images.length;
      $('[data-pimgs]').innerHTML = n ? S.images.map(function (u, i) { return '<div class="pim' + (i ? '' : ' first') + '">' + (i ? '' : '<span class="tg">الواجهة</span>') + '<img alt="" src="' + esc(u) + '" onerror="this.style.opacity=.25">' +
        '<div class="bt"><button type="button" data-imv="' + i + ':-1" title="تقديم"' + (i ? '' : ' disabled') + '>→</button><button type="button" data-imf="' + i + '" title="اجعلها الواجهة">⭐</button><button type="button" data-imv="' + i + ':1" title="تأخير"' + (i < n - 1 ? '' : ' disabled') + '>←</button><button type="button" data-imx="' + i + '" title="حذف">✕</button></div></div>'; }).join('')
        : '<div style="font-size:12.5px;color:#94a3b8;padding:6px 2px">لا صور بعد — أضف من صور المنتجات أو ارفع صورة</div>';
      var cand = []; S.items.forEach(function (x) { if (x.image_url && S.images.indexOf(x.image_url) === -1 && cand.indexOf(x.image_url) === -1) cand.push(x.image_url); });
      $('[data-imgs]').innerHTML = cand.slice(0, 16).map(function (u) { return '<img alt="" data-img="' + esc(u) + '" src="' + esc(u) + '" title="إضافة">'; }).join('') || '<span style="font-size:11.5px;color:#94a3b8">كلّ صور المنتجات مضافة</span>';
    }
    function search(q) {
      q = String(q || '').trim().toLowerCase(); var res = $('[data-res]');
      if (!q) { res.innerHTML = ''; return; }
      var G = window.GMTSuggest, hits = G && G.search ? G.search(q, PR, 30) : PR.filter(function (p) { return (p.name || '').toLowerCase().indexOf(q) !== -1 || String(p.barcode || '').toLowerCase() === q; }).slice(0, 30);
      res.innerHTML = hits.length ? hits.map(function (p) { return '<div class="ri" data-add="' + esc(p.id) + '"><img alt="" src="' + esc(p.image_url || '') + '" onerror="this.style.visibility=\'hidden\'"><span style="flex:1">' + esc(p.name) + '</span><b style="color:#D5001C">$' + r2(p.price).toFixed(2) + '</b></div>'; }).join('')
        : '<div class="ri" style="cursor:default;color:#94a3b8">لا نتائج</div>';
    }
    $('[data-q]').addEventListener('input', function (e) { search(e.target.value); });
    $('[data-v]').addEventListener('input', function (e) { S.value = e.target.value === '' ? null : Number(e.target.value); S.touched = true; paint(); });
    $('[data-was]').addEventListener('input', function (e) { S.was = Number(e.target.value) > 0 ? Number(e.target.value) : null; paint(); });
    /* (المالك seq B692) «الأداة فقط تعمل هيك صورة نفس هذه الترتيبة — كلّ منتج على خلفية بيضاء في مربّع — أمّا الصورة الأساسية فأنا بصمّمها وبرفعها»
       ⇒ صورة المنتجات تُرسم في المتصفّح (ترويسة + شعار + مربّعات بيضاء بالاسم والكمّية + شريط السعر) وتُرفع وتوضع بعد الواجهة */
    function loadImg(u) { return new Promise(function (res) { if (!u) return res(null); var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = u; }); }
    async function makeGrid() {   // (seq 713) نفس تصميم صورة بكج الـ300 تماماً — الرسم في drawGrid المشتركة
      var c2 = compute(S.items, S.mode, S.value);
      return drawGrid(doc, { name: $('[data-name]').value.trim() || 'باقة', items: S.items, sum: c2.sum, save: c2.save, price: c2.price });
    }
    function addImg(u) { u = String(u || '').trim(); if (!u || S.images.indexOf(u) !== -1) return; S.images.push(u); paintImgs(); }
    $('[data-upload]').addEventListener('change', async function (e) {
      var files = [].slice.call(e.target.files || []); e.target.value = ''; if (!files.length) return;
      var M = g.GMT_DB && g.GMT_DB.MAIN, err = $('[data-err]'); if (!M || !M.url) { err.textContent = 'تعذّر الرفع: لا اتصال بالقاعدة'; return; }
      for (var k = 0; k < files.length; k++) {
        var f = files[k], ext = (/\.(\w+)$/.exec(f.name) || [, 'jpg'])[1].toLowerCase(), path = 'packages/' + Date.now() + '_' + k + '.' + ext;
        err.textContent = '⏳ رفع ' + (k + 1) + ' / ' + files.length + '…';
        try { var r = await fetch(M.url + '/storage/v1/object/products-images/' + path, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': f.type || 'image/jpeg', 'x-upsert': 'true' }, body: f });
          if (!r.ok) throw new Error('HTTP ' + r.status); addImg(M.url + '/storage/v1/object/public/products-images/' + path);
        } catch (x) { err.textContent = 'تعذّر رفع ' + f.name + ': ' + (x && x.message || x); return; }
      }
      err.textContent = '';
    });
    w.addEventListener('click', function (e) {
      var el;
      if (e.target === w || e.target.closest('[data-close]')) { w.remove(); return; }
      if ((el = e.target.closest('[data-add]'))) {
        var p = PR.find(function (y) { return String(y.id) === el.getAttribute('data-add'); }); if (!p) return;
        var ex = S.items.find(function (x) { return x.id === String(p.id); });
        if (ex) ex.qty++; else S.items.push({ id: String(p.id), name: p.name, qty: 1, price: Number(p.price) || 0, image_url: p.image_url || '', cost: Number(p.cost_price) || 0 });
        if (!S.images.length && p.image_url) S.images.push(p.image_url);
        $('[data-q]').value = ''; $('[data-res]').innerHTML = ''; paint(); return;
      }
      if ((el = e.target.closest('[data-inc]'))) { S.items[+el.getAttribute('data-inc')].qty++; paint(); return; }
      if ((el = e.target.closest('[data-dec]'))) { var it = S.items[+el.getAttribute('data-dec')]; if (it.qty > 1) it.qty--; paint(); return; }
      if ((el = e.target.closest('[data-del]'))) { S.items.splice(+el.getAttribute('data-del'), 1); paint(); return; }
      if ((el = e.target.closest('[data-fixn]'))) { var fx = S.items[+el.getAttribute('data-fixn')], fp = fx && BY && BY[fx.id]; if (fp) { fx.name = fp.name; fx.image_url = fp.image_url || fx.image_url; paint(); } return; }
      if ((el = e.target.closest('[data-hrs]'))) { var hh = +el.getAttribute('data-hrs'), dt = new Date(Date.now() + hh * 36e5); $('[data-ends]').value = hh ? new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''; return; }
      if ((el = e.target.closest('[data-m]'))) { S.touched = true; var nm = el.getAttribute('data-m'); if (nm !== S.mode) { var cc = compute(S.items, S.mode, S.value); S.mode = nm; S.value = nm === 'price' ? cc.price : nm === 'percent' ? cc.pct : cc.save; } paint(); return; }
      if ((el = e.target.closest('[data-cat]'))) { var ck = el.getAttribute('data-cat'), ix = S.cats.indexOf(ck); if (ix === -1) S.cats.push(ck); else S.cats.splice(ix, 1); paintCats(); return; }
      if ((el = e.target.closest('[data-img]'))) { addImg(el.getAttribute('data-img')); return; }
      if (e.target.closest('[data-gengrid]')) { genGrid(); return; }
      if (e.target.closest('[data-addurl]')) { addImg($('[data-cover]').value); $('[data-cover]').value = ''; return; }
      if ((el = e.target.closest('[data-imv]'))) { var pr = el.getAttribute('data-imv').split(':'), a = +pr[0], b = a + (+pr[1]); if (b < 0 || b >= S.images.length) return; var t0 = S.images[a]; S.images[a] = S.images[b]; S.images[b] = t0; paintImgs(); return; }
      if ((el = e.target.closest('[data-imf]'))) { var fi = +el.getAttribute('data-imf'); S.images.unshift(S.images.splice(fi, 1)[0]); paintImgs(); return; }
      if ((el = e.target.closest('[data-imx]'))) { S.images.splice(+el.getAttribute('data-imx'), 1); paintImgs(); return; }
      if (e.target.closest('[data-save]')) doSave();
    });
    /* (seq 713–714) صورة الشبكة: الزرّ يولّدها · والحفظ يولّدها تلقائياً إن غابت — «هذا النمط لازم يكون لكل العروض ولكل البكجات» · مكانها بعد بوستر المالك */
    var isGridUrl = function (u) { return /\/grid_|pkg_grid_|pkg_content_creator_2026-11-14\.jpg/.test(String(u || '')); };
    async function genGrid() {
      var err = $('[data-err]'), M = g.GMT_DB && g.GMT_DB.MAIN; if (!S.items.length) { err.textContent = 'أضف منتجات الباقة أوّلاً'; return false; }
      if (!M || !M.url) { err.textContent = 'تعذّر الرفع: لا اتصال بالقاعدة'; return false; }
      err.textContent = '⏳ توليد صورة المنتجات…';
      try { var blob = await makeGrid(); if (!blob) throw new Error('تعذّر رسم الصورة (صورة منتج من موقعٍ يمنع النسخ؟)');
        var path = 'packages/grid_' + Date.now() + '.jpg';
        var r = await fetch(M.url + '/storage/v1/object/products-images/' + path, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: blob });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var u = M.url + '/storage/v1/object/public/products-images/' + path;
        S.images = S.images.filter(function (x) { return !isGridUrl(x); });   // صورة شبكة واحدة (الأحدث)
        S.images.splice(Math.min(1, S.images.length), 0, u);   // بعد بوستر المالك
        err.textContent = ''; paintImgs(); return true;
      } catch (x2) { err.textContent = 'تعذّر توليد صورة المنتجات: ' + (x2 && x2.message || x2); return false; }
    }
    async function doSave() {
      var err = $('[data-err]'), btn = $('[data-save]'); err.textContent = '';
      var name = $('[data-name]').value.trim(), c = compute(S.items, S.mode, S.value);
      if (!name) { err.textContent = 'اكتب اسم الباقة'; return; }
      /* (المالك seq 565 «العرض يُعدّ كمنتج أو يُعدّ كمجموعة منتجات») عرضٌ على منتجٍ واحد مسموح — والباقة منتجان فأكثر */
      if (S.items.length < 1 || S.items.reduce(function (s, x) { return s + x.qty; }, 0) < 1) { err.textContent = 'اختر منتجاً واحداً على الأقلّ (عرض على منتج) أو أكثر (باقة)'; return; }
      if (!(c.price > 0)) { err.textContent = 'سعر الباقة يجب أن يكون أكبر من صفر'; return; }
      var pos = $('[data-pos]').checked, sto = $('[data-store]').checked;
      if (!pos && !sto) { err.textContent = 'اختر أين تظهر: نقاط البيع أو المتجر'; return; }
      /* (CAT-F01 · CAT-D03) تحذير مرّة وحدة قبل الحفظ: بند مو لمنتجه · وقت نهاية خالص — كبسة «حفظ» تانية بتأكّد */
      var soft = S.items.map(function (x) { var b = oddOf(x); return b ? '«' + x.name + '» ' + b.t : ''; }).filter(Boolean), actv = !$('[data-active]') || $('[data-active]').checked;
      if ($('[data-ends]').value && actv && new Date($('[data-ends]').value).getTime() <= Date.now()) soft.push('وقت النهاية خالص — ما رح تطلع لحدا');
      if (soft.length && S.okd !== soft.join('|')) { S.okd = soft.join('|'); err.textContent = '⚠️ ' + soft.join(' · ') + ' — صلّحها، أو اكبس حفظ مرّة تانية إذا متأكّد'; return; }
      if (sto && S.items.length && !S.images.some(isGridUrl)) { await genGrid(); err.textContent = ''; }   // (seq 714) كلّ باقة في المتجر لها صورة الشبكة
      if (sto && !S.cats.length) { err.textContent = 'اختر قسماً واحداً على الأقلّ في المتجر («باقات وعروض» أو غيره)'; return; }
      var endsRaw = $('[data-ends]').value, act = $('[data-active]');
      /* (seq B690) الصور كما رتّبها المدير — لا تُعاد بناؤها من صور المنتجات عند الحفظ */
      var images = S.images.filter(function (u, i, a) { return u && a.indexOf(u) === i; }).slice(0, 16);
      var rec = {
        name: name, description: $('[data-desc]').value.trim() || null, image_url: images[0] || null, images: images,
        offer_type: 'bundle', offer_price: c.price, original_price: S.was > 0 ? r2(S.was) : c.sum, product_id: null,
        products: JSON.stringify(S.items.map(function (x) { return { id: x.id, name: x.name, qty: x.qty, price: r2(x.price), image_url: x.image_url || '' }; })),
        /* (seq A1431) الحفظ كان يبني targets من الصفر ⇒ كان يضيّع الحقول التانية (ig رابط إنستغرام · rank ترتيب المتجر · note) ⇐ دمج */
        targets: Object.assign({}, rawTargets(o), { pos: pos, store: sto, mode: S.mode, value: S.value == null ? null : Number(S.value), cats: S.cats.slice(), own: false, was: S.was > 0 ? r2(S.was) : null }),
        ends_at: endsRaw ? new Date(endsRaw).toISOString() : null, is_active: act ? act.checked : true
      };
      btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
      try {
        var row = await save(rec, o && o.id);
        try { if (g.GMTAudit && GMTAudit.log) GMTAudit.log({ action: o ? 'package_edit' : 'package_create', entity: 'gmt_offers', entityId: String(row.id), entityName: name, reason: S.items.length + ' منتجات · $' + c.price.toFixed(2) + (rec.ends_at ? ' · ينتهي ' + rec.ends_at.slice(0, 16) : '') + (S.okd ? ' · انحفظت مع تحذير: ' + S.okd.slice(0, 160) : '') }); } catch (_) {}
        w.remove();
        if (typeof opts.onSaved === 'function') opts.onSaved(row);
      } catch (e) { err.textContent = 'تعذّر الحفظ: ' + (e && e.message || e); btn.disabled = false; btn.textContent = '💾 حفظ الباقة'; }
    }
    paint();
    setTimeout(function () { try { $('[data-name]').focus(); } catch (_) {} }, 50);
    return w;
  }


  /* (TASK-B0403 · المالك seq 713 «الصورة الثانية لازم تكون نفس هذه الصورة تماماً · وهذا ينطبق على الكل»)
     صورة شبكة منتجات الباقة — نسخة canvas مطابقة لقالب بكج صناعة المحتوى (1200 عرضاً):
     شريط أحمر · GENERAL MEDIA TECH · PACKAGE · الاسم · «N منتجات» بالأحمر · الشعار · بطاقات بيضاء ٣ أعمدة (صورة ٢٣٨ · اسم عربي · سطر لاتيني · شارة ×الكمية) · شريط السعر الداكن.
     المنتجات من الأغلى إلى الأرخص (قاعدة المالك seq 713). */
  function gridNames(name) {
    var t = String(name || '').replace(/([A-Za-z0-9])([؀-ۿ])/g, '$1 $2').replace(/([؀-ۿ])([A-Za-z0-9])/g, '$1 $2').replace(/\s+/g, ' ').trim();
    var toks = t.split(' '), isAr = function (w) { return /[؀-ۿ]/.test(w); };
    if (!toks.some(isAr)) return { ar: t, en: '' };
    var mi = toks.findIndex(function (w) { return !isAr(w) && /\d/.test(w) && !/^\d$/.test(w); }), model = '';
    if (mi !== -1) { model = toks[mi]; if (/^(cm|mm|m|w|in|inch)$/i.test(toks[mi + 1] || '')) model += ' ' + toks[mi + 1]; }
    var used = model ? model.split(' ').length : 0;
    var ar = toks.filter(isAr).join(' ').replace(/[.·\-–—]+$/, '').replace(/[.·]+(\s|$)/g, '$1').trim() + (model ? ' \u2066' + model + '\u2069' : '');
    var en = toks.filter(function (w, i) { return !isAr(w) && !(mi !== -1 && i >= mi && i < mi + used); }).join(' ').toUpperCase().replace(/\bRGP\b/g, 'RGB').trim();
    return { ar: ar, en: en };
  }
  async function drawGrid(doc, o) {
    doc = doc || document;
    try { if (!doc.fonts.check('900 20px GMTCairo')) { var fa = new FontFace('GMTCairo', 'url(lib/fonts/Cairo-var-arabic.woff2)', { unicodeRange: 'U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF' }), fl = new FontFace('GMTCairo', 'url(lib/fonts/Cairo-var-latin.woff2)'); await Promise.all([fa.load(), fl.load()]); doc.fonts.add(fa); doc.fonts.add(fl); } } catch (_) {}
    var loadImg = function (u) { return new Promise(function (res) { if (!u) return res(null); var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = u; }); };
    var F = '"GMTCairo",Cairo,Tajawal,sans-serif';
    var items = (o.items || []).slice().sort(function (a, b) { return (Number(b.price) || 0) - (Number(a.price) || 0); });
    var n = items.length, cols = n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols);
    var W = 1200, M = 60, G = 20, cw = (W - 2 * M - G * (cols - 1)) / cols, TXT = 14 + 8 + 34 + 26 + 16;
    var avail = 1500 - 240 - 60 - 180, IH = Math.max(150, Math.min(cw - 28, Math.floor((avail - G * (rows - 1)) / rows) - TXT)), ch = IH + TXT;   // القطع القليلة ⇒ صورٌ أكبر
    /* (seq A1447–A1448 · B1524) «داخل صور الباقه … الصوره الجماعيه اللي فيها الشبكه … قمع الاضاءه · وصله الكهرباء · ريموت كنترول … ضمن باكج الكومب داخل الكرتونه»
       o.inbox = [{name, image_url}] ⇐ صفّ صغير «📦 داخل الكرتونة» فوق شريط السعر (مو قطع بالباقة — ما بتنحسب بالسعر) */
    var INB = (o.inbox || []).filter(function (b) { return b && b.name; }), IBH = INB.length ? 230 : 0;
    var H = Math.max(1500, 240 + rows * (ch + G) - G + 60 + 180 + IBH), gridH = rows * (ch + G) - G, Y0 = 240 + Math.max(0, Math.floor((H - 240 - 240 - IBH - gridH) / 2));   // الشبكة في منتصف المساحة
    var cv = doc.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var bg = x.createRadialGradient(W / 2, H * 0.38, 0, W / 2, H * 0.38, H * 0.75); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#f7f8fa'); bg.addColorStop(1, '#eceef2'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#D5001C'; x.fillRect(0, 0, W, 14);
    x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
    x.direction = 'ltr'; x.fillStyle = '#D5001C'; x.font = '800 19px ' + F; var br = 'GENERAL MEDIA TECH · PACKAGE'; var sp = 5, bx = W - M; for (var ci = br.length - 1; ci >= 0; ci--) { var chh = br[ci], cwid = x.measureText(chh).width; bx -= cwid; x.textAlign = 'left'; x.fillText(chh, bx, 70); bx -= sp; }
    x.direction = 'rtl'; x.textAlign = 'right';
    var name = String(o.name || 'باقة'); x.fillStyle = '#0d0e11'; var fs = 54; do { x.font = '900 ' + fs + 'px ' + F; fs -= 2; } while (x.measureText(name).width > W - 2 * M - 300 && fs > 28); x.fillText(name, W - M, 136);
    var qty = items.reduce(function (t, it) { return t + (Number(it.qty) || 1); }, 0), lead = n + ' منتجات', rest = ' · ' + (o.subtitle || (qty > n ? qty + ' قطعة — كلّ ما تحتاجه في باقة واحدة' : 'كلّ ما تحتاجه في باقة واحدة'));
    x.font = '900 27px ' + F; x.fillStyle = '#D5001C'; x.fillText(lead, W - M, 184); var lw0 = x.measureText(lead).width;
    x.font = '700 27px ' + F; x.fillStyle = '#4b5158'; x.fillText(rest, W - M - lw0, 184);
    var logo = await loadImg('genrallogo.png'); if (logo) { var lh = 84, lwid = logo.width * lh / logo.height; x.globalCompositeOperation = 'multiply'; x.drawImage(logo, M, 52, lwid, lh); x.globalCompositeOperation = 'source-over'; }
    var imgs = await Promise.all(items.map(function (it) { return loadImg(it.image_url); }));
    var rr = function (X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
    var fit = function (t, max, wt, sz, min) { var f = sz; do { x.font = wt + ' ' + f + 'px ' + F; f--; } while (x.measureText(t).width > max && f > min); if (x.measureText(t).width > max) { while (t.length > 3 && x.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; } return t; };
    items.forEach(function (it, i) {
      var c = i % cols, r = Math.floor(i / cols), X = W - M - (c + 1) * cw - c * G, Y = Y0 + r * (ch + G);   // من اليمين كالترتيب العربي
      x.save(); x.shadowColor = 'rgba(15,20,30,.07)'; x.shadowBlur = 28; x.shadowOffsetY = 10; rr(X, Y, cw, ch, 26); x.fillStyle = '#fff'; x.fill(); x.restore();
      x.strokeStyle = '#e6e8ec'; x.lineWidth = 1.5; rr(X, Y, cw, ch, 26); x.stroke();
      var im = imgs[i], bw = cw - 28, bh = IH;
      if (im) { var k = Math.min(bw / im.width, bh / im.height), dw = im.width * k, dh = im.height * k; x.globalCompositeOperation = 'multiply'; x.drawImage(im, X + 14 + (bw - dw) / 2, Y + 14 + (bh - dh) / 2, dw, dh); x.globalCompositeOperation = 'source-over'; }
      var nm = gridNames(it.name); x.textAlign = 'center';
      x.fillStyle = '#0d0e11'; var t1 = fit(nm.ar, cw - 24, '900', 23, 15); x.fillText(t1, X + cw / 2, Y + 14 + IH + 8 + 28);
      if (nm.en) { x.direction = 'ltr'; x.fillStyle = '#8a9099'; var t2 = fit(nm.en, cw - 24, '700', 17, 12); x.fillText(t2, X + cw / 2, Y + 14 + IH + 8 + 28 + 26); x.direction = 'rtl'; }
      var q = Number(it.qty) || 1; if (q > 1) { x.font = '900 28px ' + F; x.direction = 'ltr'; var qt = '×' + q, qw = x.measureText(qt).width + 28; x.save(); x.shadowColor = 'rgba(213,0,28,.3)'; x.shadowBlur = 14; x.shadowOffsetY = 6; rr(X + 12, Y + 12, qw, 44, 14); x.fillStyle = '#D5001C'; x.fill(); x.restore(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(qt, X + 12 + qw / 2, Y + 45); x.direction = 'rtl'; }
      x.textAlign = 'right';
    });
    if (IBH) {
      var Yb = H - 180 - IBH, bimgs = await Promise.all(INB.map(function (b) { return loadImg(b.image_url); }));
      x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#0d0e11'; x.font = '900 26px ' + F; x.fillText(o.inboxTitle || 'داخل العلبة مع الإضاءة', W - M, Yb + 30);
      x.fillStyle = '#8a9099'; x.font = '700 19px ' + F; x.fillText('ضمن العلبة — غير محسوبة في السعر', W - M, Yb + 58);
      var bw2 = 170, bh2 = 140, gap2 = 18;
      INB.forEach(function (b, i) {
        var X = W - M - (i + 1) * bw2 - i * gap2, Y = Yb + 72;
        x.save(); x.shadowColor = 'rgba(15,20,30,.06)'; x.shadowBlur = 18; x.shadowOffsetY = 6; rr(X, Y, bw2, bh2, 20); x.fillStyle = '#fff'; x.fill(); x.restore();
        x.strokeStyle = '#e6e8ec'; x.lineWidth = 1.5; rr(X, Y, bw2, bh2, 20); x.stroke();
        var im = bimgs[i], iw = bw2 - 24, ih = bh2 - 46;
        if (im) { var k = Math.min(iw / im.width, ih / im.height), dw = im.width * k, dh = im.height * k; x.globalCompositeOperation = 'multiply'; x.drawImage(im, X + 12 + (iw - dw) / 2, Y + 8 + (ih - dh) / 2, dw, dh); x.globalCompositeOperation = 'source-over'; }
        x.textAlign = 'center'; x.fillStyle = '#0d0e11'; x.fillText(fit(b.name, bw2 - 16, '800', 18, 12), X + bw2 / 2, Y + bh2 - 14); x.textAlign = 'right';
      });
    }
    var Yp = H - 180; x.save(); x.shadowColor = 'rgba(13,14,17,.25)'; x.shadowBlur = 36; x.shadowOffsetY = 16; rr(M, Yp, W - 2 * M, 140, 30); x.fillStyle = '#0d0e11'; x.fill(); x.restore();
    var R0 = W - M - 44; x.direction = 'rtl'; x.textAlign = 'right';
    x.fillStyle = '#c9ccd2'; x.font = '800 26px ' + F; var l1 = 'مجموع أسعار المنتجات '; x.fillText(l1, R0, Yp + 60); var w1 = x.measureText(l1).width;
    x.direction = 'ltr'; x.textAlign = 'right'; x.fillStyle = '#9aa0a8'; x.font = '800 30px ' + F; var sumT = '$' + Number(o.sum || 0).toFixed(2); x.fillText(sumT, R0 - w1, Yp + 60); var sw = x.measureText(sumT).width;
    x.strokeStyle = '#9aa0a8'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(R0 - w1 - sw, Yp + 50); x.lineTo(R0 - w1, Yp + 50); x.stroke();
    x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '800 26px ' + F; var l2 = 'وفّر مع الباقة '; x.fillText(l2, R0, Yp + 100); var w2 = x.measureText(l2).width;
    x.direction = 'ltr'; x.textAlign = 'right'; x.fillStyle = '#ff5a6e'; x.font = '900 26px ' + F; x.fillText('$' + Number(o.save || 0).toFixed(2), R0 - w2, Yp + 100);
    var pt = '$' + (Math.round(Number(o.price || 0) * 100) / 100); x.font = '900 70px ' + F; var pw = Math.max(200, x.measureText(pt).width + 68);
    x.save(); x.shadowColor = 'rgba(213,0,28,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 10; rr(M + 30, Yp + 14, pw, 112, 24); x.fillStyle = '#D5001C'; x.fill(); x.restore();
    x.textAlign = 'center'; x.direction = 'rtl'; x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '800 22px ' + F; x.fillText('سعر الباقة', M + 30 + pw / 2, Yp + 46);
    x.direction = 'ltr'; x.fillStyle = '#fff'; x.font = '900 70px ' + F; x.fillText(pt, M + 30 + pw / 2, Yp + 112);
    return await new Promise(function (res) { cv.toBlob(res, 'image/jpeg', 0.9); });
  }
  g.GMTPackages = { PKG_CAT: PKG_CAT, open: open, compute: compute, expand: expand, parseItems: parseItems, itemPrice: itemPrice, liveItems: liveItems, sumOf: sumOf, wasOf: wasOf, availOf: availOf, stockOf: stockOf, stockKeys: stockKeys, isEnded: isEnded, endsLabel: endsLabel, targetsOf: targetsOf, fetchAll: fetchAll, forStore: forStore, save: save, drawGrid: drawGrid, gridNames: gridNames, _resetCache: function () { _prods = null; } };
})(window);
