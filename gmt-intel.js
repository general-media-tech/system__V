/* gmt-intel.js — «محرّك الذكاء» (BRAIN-F32 · المالك seq 2692–2695): أسئلة المدير بالعربي + مستشار الأسعار.
   قراءة بس: ولا كتابة على القاعدة ولا تغيير سعر. حساب صافٍ (GMTIntel.core) بيُختبر بلا متصفّح، والتحميل بيجي من q تبع اللي بينادي (العقل · صفحة مراجعة الأسعار).
   القواعد (نفس باقي النظام، ما في نسخة تانية): الكلفة = cost_price (net_cost هو الحدّ الأدنى للبيع مو كلفة) · المبيعات = فواتير النقطة + الأوردرات المشحونة/المكتملة اللي مو مربوطة بفاتورة
   · التدريب والمحذوف برّا · المرتجع بينطرح · كلفة أو منتج مو معروف ⇒ بينقال صراحةً وما بينحسب ربح. */
(function (G) {
  'use strict';
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function r2(v) { return Math.round((num(v) + 1e-9) * 100) / 100; }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^a-z0-9\u0621-\u064A.]+/g, ' ').trim();
  }
  var DAY = 864e5;

  /* ══ ① الحساب ══ D = { products, invoices, items, orders, imports, branches:[{key,name}] } */
  function index(D) {
    var ix = { byId: {}, byName: {}, br: {}, brName: {} };
    (D.products || []).forEach(function (p) { ix.byId[p.id] = p; var k = norm(p.name); if (k) ix.byName[k] = ix.byName[k] === undefined ? p : null; });   /* اسم مكرّر ⇒ null: ما منخمّن أيّ واحد */
    /* (CAT-F17) اسم مكتوب باليد انربط بمنتجه من «أسماء بلا منتج» · '-' = مو منتج واحد (بكج/عرض) */
    ix.find = function (id, name) { var k = norm(name), a = (D.alias || {})[k]; return ix.byId[id] || ix.byName[k] || (a && a !== '-' && ix.byId[a]) || null; };
    (D.branches || []).forEach(function (b) { ix.br[norm(b.key)] = ix.br[norm(b.name)] = b.key; ix.brName[b.key] = b.name; });
    (D.oldBranches || []).forEach(function (b) { if (!ix.brName[b.key]) { ix.br[norm(b.key)] = ix.br[norm(b.name)] = b.key; ix.brName[b.key] = b.name; } });
    return ix;
  }
  /* كلّ سطر مبيع: { p, name, qty, rev, cost|null, at, br } — خصم الفاتورة ومجموع الأوردر بيتوزّعوا على السطور حسب قيمتها */
  function lines(D, P) {
    var ix = index(D), out = [], inR = function (d) { var t = +new Date(d); return !P || ((!P.a || t >= +P.a) && (!P.b || t < +P.b)); };
    var by = {}; (D.items || []).forEach(function (x) { (by[x.invoice_id] = by[x.invoice_id] || []).push(x); });
    (D.invoices || []).forEach(function (i) {
      if (/^\[تدريب\]/.test(String(i.customer_name || '')) || !inR(i.created_at)) return;
      var L = by[i.id] || [], tot = num(i.total), sum = L.reduce(function (s, x) { return s + num(x.total); }, 0), k = sum ? tot / sum : 1, neg = i.is_refund || tot < 0 ? -1 : 1;
      if (!L.length) { if (tot) out.push({ p: null, name: 'فاتورة بلا بنود', qty: 0, rev: neg * Math.abs(tot), cost: null, at: i.created_at, br: i.branch_key }); return; }
      L.forEach(function (x) {
        var p = ix.find(x.product_id, x.product_name), q = Math.abs(num(x.qty)), c = num(x.cost_price) || num(p && p.cost_price);
        out.push({ p: p, name: (p && p.name) || x.product_name || '—', qty: neg * q, rev: neg * Math.abs(num(x.total) * k), cost: c > 0 ? neg * c * q : null, at: i.created_at, br: x.branch_key || i.branch_key });
      });
    });
    (D.orders || []).forEach(function (o) {
      if (o.is_deleted || o.invoice_id || o.linked_invoice_id || !/^(shipped|delivered|completed)$/.test(o.status) || !inR(o.shipped_at || o.created_at)) return;
      var L = arr(o.items_json); if (!L.length) L = [{ name: o.product, qty: o.qty }];
      var R = L.map(function (x) { var p = ix.find(x.id || x.product_id, x.name), q = Math.abs(num(x.qty)) || 1; return { p: p, raw: x, name: (p && p.name) || x.name || '—', qty: q, w: (num(x.price) || num(p && p.price)) * q }; });
      extras(D, ix, R).forEach(function (x) { x.w = (num(x.raw.price) || num(x.p && x.p.price)) * x.qty; });
      var W = R.reduce(function (s, x) { return s + x.w; }, 0), miss = R.some(function (x) { return !x.w; }), price = num(o.price);
      R.forEach(function (x) {
        var rev = !miss && W ? price * x.w / W : (R.length === 1 ? price : null), pk = x.p ? null : pack(D, ix, x.name), c = num(x.p ? x.p.cost_price : pk && pk.cost); if (pk) x.name = pk.name;
        out.push({ p: x.p, name: x.name, qty: x.qty, rev: rev == null ? price / R.length : rev, cost: c > 0 && rev != null ? c * x.qty : null, at: o.shipped_at || o.created_at, br: ix.br[norm(o.prepared_branch || o.branch)] || o.prepared_branch || o.branch || '', order: true, cand: x.cand });
      });
    });
    return out;
  }
  /* (LNS-F61 · seq 2755) «بطارية إضافية» بأوردر = بطارية المنتج يلي معها. وحدة بس بتركب ⇐ هي هي · أكتر من وحدة (أصلي وكوبي) ⇐ بتطلع بـ«أسماء بلا منتج» باسم المنتج يلي معها لتختار */
  function extras(D, ix, R) {
    var N = G.GMTRelNet; if (!N || !N.extra) return []; var H = null, C = D._ex || (D._ex = {}), out = [];
    R.forEach(function (x) {
      if (x.p || !N.generic(x.name)) return; if (!H) { H = R.filter(function (y) { return y.p && !N.generic(y.name); }).map(function (y) { return y.p; }); if (!H.length) { R.forEach(function (y) { var g = y.p || N.generic(y.name) ? null : suggest(D, y.name, 1)[0]; if (g && ix.byId[g.id]) H.push(ix.byId[g.id]); }); H.guess = true; } } if (!H.length) return;   /* المنتج نفسه مكتوب باليد ⇐ خيارات بس، بلا ربط لحاله */
      var k = N.generic(x.name) + '|' + H.map(function (h) { return h.id; }).join(), E = C[k] || (C[k] = N.extra(x.name, H, D.products || [])), S = E.filter(function (e) { return e.sure; }), on = (E[0] || { on: H[0] }).on;
      x.name = x.name + ' (مع ' + on.name + ')'; var f = ix.find(null, x.name); if (f || S.length === 1 && !H.guess) { x.p = f || S[0].p; x.name = x.p.name; } else x.cand = E.map(function (e) { return e.p; }); out.push(x);
    }); return out;
  }
  /* (seq 2755 «صناعة المحتوى المتكاملة سعرها ٣٠٠») بكج مكتوب باليد ⇐ عرضه من جدول العروض، وكلفته = كلفة قطعه. اسم بيبدأ ببكج أو عرض مو منتج واحد ⇐ ما بينطلب ربطه */
  function isPack(name) { return /^(ال)?(بكج|باكج|بكيج|عرض)( |$)/.test(norm(name)); }
  function pack(D, ix, name) {
    if (!isPack(name)) return null; var k = norm(name), O = (D.offers || []).filter(function (o) { return arr(o.products).length > 1; });
    var hit = O.filter(function (o) { return /صناع/.test(norm(o.name)) && /صناع|محتو/.test(k); }), byP = O.filter(function (o) { var v = Math.round(num(o.offer_price)); return v >= 100 && new RegExp('(^|\\D)' + v + '(\\D|$)').test(k); }), o = hit[0] || (byP.length === 1 && !/عرض/.test(k) ? byP[0] : null); if (!o) return null;
    var c = 0, all = arr(o.products).every(function (i) { var p = ix.byId[i.id], u = num(p && p.cost_price); c += u * (num(i.qty) || 1); return u > 0; }); return { name: o.name, cost: all ? c : null };
  }
  function sums(L) {
    var s = { rev: 0, known: 0, cost: 0, unknown: 0, n: L.length };
    L.forEach(function (x) { s.rev += x.rev; if (x.cost == null) s.unknown += x.rev; else { s.known += x.rev; s.cost += x.cost; } });
    s.profit = r2(s.known - s.cost); s.rev = r2(s.rev); s.unknown = r2(s.unknown); s.known = r2(s.known); s.cost = r2(s.cost); return s;
  }
  function group(L, key) { var m = {}; L.forEach(function (x) { var k = key(x); (m[k] = m[k] || []).push(x); }); return m; }
  function topProfit(D, P, n) {
    var L = lines(D, P), m = group(L.filter(function (x) { return x.cost != null; }), function (x) { return x.p ? 'p' + x.p.id : 'n' + norm(x.name); });
    var R = Object.keys(m).map(function (k) { var s = sums(m[k]); return { name: m[k][0].name, qty: m[k].reduce(function (a, x) { return a + x.qty; }, 0), rev: s.rev, profit: s.profit }; }).filter(function (x) { return x.profit > 0; }).sort(function (a, b) { return b.profit - a.profit; });
    return { rows: R.slice(0, n || 10), all: sums(L) };
  }
  function branches(D, P) {
    var ix = index(D), m = group(lines(D, P), function (x) { return x.br || ''; }), all = sums(lines(D, P)), bySales = all.rev > 0 && all.unknown / all.rev > 0.3;   /* كلفة ناقصة كتير ⇒ ترتيب الربح بيظلم، منرتّب بالمبيعات ومنقولها */
    var R = Object.keys(m).map(function (k) { var s = sums(m[k]); s.key = k; s.name = ix.brName[k] || k || 'بلا فرع مكتوب'; return s; }).filter(function (x) { return x.rev; }).sort(function (a, b) { return bySales ? b.rev - a.rev : b.profit - a.profit || b.rev - a.rev; });
    R.bySales = bySales; return R;
  }
  function local(D) { return (D.branches || []).filter(function (b) { return !/^(china|germany)$/.test(b.key); }).map(function (b) { return b.key; }); }
  function stockOf(D, p) { return local(D).reduce(function (s, k) { return s + Math.max(0, num(p[k])); }, 0); }
  function capital(D, match) {
    var o = { value: 0, qty: 0, noCost: 0, rows: [] };
    (D.products || []).forEach(function (p) { if (match && !match(p)) return; var q = stockOf(D, p), c = num(p.cost_price); if (!q) return; o.qty += q; if (!(c > 0)) { o.noCost += q; return; } o.value += q * c; o.rows.push({ name: p.name, qty: q, value: r2(q * c), cat: p.cat_main || p.group_name || 'بلا قسم' }); });
    o.value = r2(o.value); o.rows.sort(function (a, b) { return b.value - a.value; }); return o;
  }
  /* آخر دخول: آخر فاتورة شراء واصلة فيها المنتج، وإلّا تاريخ تعريفه — لحتى البضاعة الجديدة ما تنحسب راكدة */
  function lastIn(D) { var m = {}; (D.imports || []).forEach(function (s) { if (s.status !== 'arrived') return; var at = +new Date(s.arrived_at || s.created_at); arr(s.items_snapshot).forEach(function (i) { var id = i.id || i.product_id; if (id && at > (m[id] || 0)) m[id] = at; }); }); return m; }
  function stale(D, days, now) {
    now = now || Date.now(); var last = {}, IN = lastIn(D), cut = now - days * DAY;
    lines(D).forEach(function (x) { if (x.p && x.qty > 0) last[x.p.id] = Math.max(last[x.p.id] || 0, +new Date(x.at)); });
    return (D.products || []).map(function (p) { var q = stockOf(D, p), e = Math.max(last[p.id] || 0, IN[p.id] || 0) || +new Date(p.created_at || 0); return { p: p, name: p.name, qty: q, value: r2(q * num(p.cost_price)), last: last[p.id] || null, days: Math.floor((now - e) / DAY), ok: q > 0 && e <= cut }; })
      .filter(function (x) { return x.ok; }).sort(function (a, b) { return b.value - a.value || b.days - a.days; });
  }
  /* ربح بضاعة مصدر (الصين/ألمانيا): منتج انشرى من أكتر من مصدر ⇒ بينحسب إله بنسبة قطعه من هالمصدر */
  function source(D, type, P) {
    var a = {}, t = {}; (D.imports || []).forEach(function (s) { if (s.status !== 'arrived') return; arr(s.items_snapshot).forEach(function (i) { var id = i.id || i.product_id, q = num(i.qty); if (!id || !q) return; t[id] = (t[id] || 0) + q; if (s.inv_type === type) a[id] = (a[id] || 0) + q; }); });
    var mix = 0, L = lines(D, P).filter(function (x) { return x.p && a[x.p.id]; }).map(function (x) { var k = a[x.p.id] / t[x.p.id]; if (k < 1) mix++; return Object.assign({}, x, { rev: x.rev * k, cost: x.cost == null ? null : x.cost * k, qty: x.qty * k }); });
    var s = sums(L); s.mixed = mix; s.left = capital(D, function (p) { return a[p.id]; }).value; s.products = Object.keys(a).length; return s;
  }
  function collected(D, P) {
    var o = { sales: 0, paid: 0, credit: 0, road: 0, asked: 0, nCredit: 0 }, inR = function (d) { var t = +new Date(d); return !P || ((!P.a || t >= +P.a) && (!P.b || t < +P.b)); };
    (D.invoices || []).forEach(function (i) { if (/^\[تدريب\]/.test(String(i.customer_name || '')) || !inR(i.created_at)) return; var s = i.is_refund ? -1 : 1, t = s * Math.abs(num(i.total)), rem = Math.max(0, num(i.remaining_amount)); o.sales += t; o.credit += rem; if (rem) o.nCredit++; o.paid += t - s * rem; });
    (D.orders || []).forEach(function (x) { if (x.is_deleted || x.invoice_id || x.linked_invoice_id || !/^(shipped|delivered|completed)$/.test(x.status) || !inR(x.shipped_at || x.created_at)) return; var p = num(x.price), c = x.collect_amount == null || x.collect_amount === '' ? p : Math.min(p, Math.max(0, num(x.collect_amount))); o.sales += p; if (x.status === 'completed' && x.transfer_state !== 'asked') o.paid += p; else { o.paid += p - c; if (x.status === 'shipped') o.road += c; else o.asked += c; } });
    ['sales', 'paid', 'credit', 'road', 'asked'].forEach(function (k) { o[k] = r2(o[k]); }); o.diff = r2(o.sales - o.paid); return o;
  }
  /* (seq 2692 بند ١٤) شو رح يخلص: سرعة بيع آخر ٩٠ يوم ⇐ كم يوم بيكفّي الموجود · وكم بدنا لـ٦٠ يوم بعد خصم الجاي بالطريق. بيع أقلّ من قطعتين = ما في أساس للتوقّع */
  function runout(D, days, now) {
    now = now || Date.now(); var S = {}, way = {}; lines(D, { a: new Date(now - 90 * DAY) }).forEach(function (x) { if (x.p) S[x.p.id] = (S[x.p.id] || 0) + x.qty; });
    (D.imports || []).forEach(function (s) { if (s.status !== 'transit') return; arr(s.items_snapshot).forEach(function (i) { var id = i.id || i.product_id; if (id) way[id] = (way[id] || 0) + num(i.qty); }); });
    return (D.products || []).map(function (p) { var q = stockOf(D, p), s = S[p.id] || 0, k = s / 90, w = way[p.id] || 0; return { name: p.name, qty: q, sold90: s, way: w, left: s >= 2 ? Math.floor(q / k) : null, need: Math.max(0, Math.ceil(k * 60 - q - w)) }; })
      .filter(function (x) { return x.left != null && x.left <= days; }).sort(function (a, b) { return a.left - b.left || b.sold90 - a.sold90; });
  }
  /* (CAT-F17 · seq 2705) أسماء مكتوبة باليد بلا منتج ⇐ اقتراح منتجها. رقم الموديل لازم يطابق حرفياً، وما في ربط لحاله: القرار بكبسة */
  var TR = { 'كانون': 'canon', 'نيو': 'neo', 'ميني': 'mini', 'سيغما': 'sigma', 'كومبو': 'combo', 'compo': 'combo', 'orgenal': 'original', 'اصلي': 'original', 'اصليه': 'original', 'battary': 'بطاريه', 'battery': 'بطاريه', 'bag': 'حقيبه', 'شنته': 'حقيبه', 'شنتايه': 'حقيبه', 'شنطه': 'حقيبه', 'جنطه': 'حقيبه', 'شنطايه': 'حقيبه', 'جنتايه': 'حقيبه', 'شنتا': 'حقيبه', 'backpack': 'حقيبه', 'cover': 'كفر', 'coveer': 'كفر', 'tripoud': 'ترايبود', 'tripod': 'ترايبود', 'stand': 'ستاند', 'اضايه': 'اضاءه', 'اضاءه': 'اضاءه', 'fji': 'dji', 'sigle': 'single', 'budy': 'body', 'charger': 'شاحن', 'hood': 'هود', 'houd': 'هود' };
  function toks(s) { return norm(s).replace(/\.(?=\s|$)/g, '').replace(/([a-z]{2,})(\d)/g, '$1 $2').replace(/(^| )([a-z]{1,2}) (\d+)(?= |$)/g, '$1$2$3').replace(/(^| )(\d{2,4}) (d|k|m|w|g|mm|mah)(?= |$)/g, '$1$2$3').split(' ').filter(function (w) { return w && !/^(مع|من|في|و|او|عدد|full|the|with|for|only|اضافي|اضافيه|backup|extra|spare)$/.test(w); }).map(function (w) { return TR[w] || w; }); }
  function suggest(D, name, n) {
    var T = toks(name); if (!T.length || T.length > 12) return []; var must = T.filter(function (w) { return /\d/.test(w); });
    if (!D._tk) D._tk = (D.products || []).map(function (p) { return { p: p, a: toks(p.name), b: toks([p.alt_names, arr(p.invoice_names).join(' ')].join(' ')) }; });
    return D._tk.map(function (x) { var hit = function (w) { return x.a.indexOf(w) >= 0 ? 1 : x.b.indexOf(w) >= 0 ? 0.8 : 0; }; if (!must.every(hit)) return null; var s = T.reduce(function (k, w) { return k + hit(w); }, 0) / T.length; return s < 0.5 ? null : { id: x.p.id, name: x.p.name, score: s - Math.max(0, x.a.length - T.length) * 0.02 }; })
      .filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, n || 3);
  }
  function unknown(D) {
    var m = {}; lines(D).forEach(function (x) { if (x.p || !x.name || x.name === '—' || x.name === 'فاتورة بلا بنود' || isPack(x.name)) return; var k = norm(x.name); if (!k || (D.alias || {})[k]) return; (m[k] = m[k] || { key: k, name: x.name, n: 0, rev: 0, cand: x.cand }).n++; m[k].rev += x.rev; });
    return Object.keys(m).map(function (k) { m[k].rev = r2(m[k].rev); return m[k]; }).sort(function (a, b) { return b.rev - a.rev; });
  }
  /* ══ مستشار الأسعار — اقتراح بس ══ المقارنة بوسطي هامش قسم المنتج عنّا (٥ منتجات وأكتر، وإلّا وسطي الكلّ): ما في رقم مخترع. ما بينقترح سعر تحت الحدّ الأدنى ولا تحت الكلفة. */
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; }
  function advise(D, now) {
    now = now || Date.now(); var S90 = {}, last = {}, IN = lastIn(D); lines(D).forEach(function (x) { if (!x.p) return; var t = +new Date(x.at); if (t >= now - 90 * DAY) S90[x.p.id] = (S90[x.p.id] || 0) + x.qty; if (x.qty > 0) last[x.p.id] = Math.max(last[x.p.id] || 0, t); });
    var OK = (D.products || []).filter(function (p) { return num(p.price) > 0 && num(p.cost_price) > 0; }), M = {}, all = [], cat = function (p) { return p.cat_main || p.group_name || ''; }, mg = function (p) { return (num(p.price) - num(p.cost_price)) / num(p.price); };
    OK.forEach(function (p) { var m = mg(p); if (m <= 0) return; all.push(m); (M[cat(p)] = M[cat(p)] || []).push(m); });
    var A = median(all), out = { loss: [], up: [], low: [], down: [], good: 0, skipped: 0 };
    (D.products || []).forEach(function (p) {
      var q = stockOf(D, p); if (!q) return; if (!(num(p.price) > 0 && num(p.cost_price) > 0)) { out.skipped++; return; }
      var C = M[cat(p)], own = cat(p) && C && C.length >= 5, base = own ? median(C) : A, m = mg(p), s = S90[p.id] || 0, e = Math.max(last[p.id] || 0, IN[p.id] || 0) || +new Date(p.created_at || 0), idle = Math.floor((now - e) / DAY), min = num(p.net_cost);
      var x = { id: p.id, name: p.name, price: num(p.price), cost: num(p.cost_price), min: min, qty: q, sold90: s, idle: idle, margin: Math.round(m * 100), base: Math.round((base || 0) * 100), own: own };
      x.target = base ? r2(num(p.cost_price) / (1 - base)) : null;
      if (m <= 0) out.loss.push(x); else if (base && m < base * 0.6) (s >= 2 ? out.up : out.low).push(x);
      else if (idle >= 60 && base && m >= base) { x.floor = r2(Math.max(min, num(p.cost_price))); x.floorIs = min > num(p.cost_price) ? 'الحدّ الأدنى' : 'الكلفة'; if (x.floor < x.price) out.down.push(x); else out.good++; } else out.good++;
    });
    out.up.sort(function (a, b) { return b.sold90 - a.sold90; }); out.low.sort(function (a, b) { return a.margin - b.margin; }); out.loss.sort(function (a, b) { return a.margin - b.margin; }); out.down.sort(function (a, b) { return b.qty * b.cost - a.qty * a.cost; });
    out.base = Math.round((A || 0) * 100); return out;
  }

  /* ══ ② فهم السؤال (فصحى وعامية) ══ */
  function nOf(n, d) { var m = /(\d{1,3})/.exec(n); return m ? Math.max(1, Math.min(50, +m[1])) : d; }
  function intent(q) {
    var n = norm(q); if (!n || n.length > 200) return null;
    if (/(^| )(قصه|قصت|رحله|سيره|احكيلي|خبرني)( |$)|(^| )تاريخ (ال)?(قطعه|منتج|فاتوره|اوردر|كانون|درون|dji|canon|[a-z]+)|شو صار (ب|مع )/.test(n) && !/^(كيف|شلون|ليش)/.test(n)) return { t: 'story' };
    var prof = /(^| )(ال|ب|و)?(ربح|ربحا|ربحنا|ربحت|ارباح|ارباحنا|مربح|حققت ربحا|كسبنا)( |$)/.test(n), most = /(^| )(ال)?(اكثر|اكتر|اعلي|افضل|احسن|اقوي)( |$)/.test(n);
    var src = /(^| )(ال|من ال|ب|بال)?(صين|صيني|صينيه)( |$)/.test(n) ? 'china' : /(^| )(ال|ب|بال)?(المانيا|اوروبا|الماني|المانيه|اوروبيه)( |$)/.test(n) ? 'germany' : null;
    if (prof && src) return { t: 'source', src: src };
    if (/(^| )(فرق|الفرق|مقارنه|قارن|مقابل)( |$)/.test(n) && /مبيع/.test(n) && /(تحصيل|محصل|مقبوض|انقبض|حصلنا|قبضنا)/.test(n) || /(كم|قديش) .*(مبيع|بعنا).*(ما انقبض|ما تحصل|لسا ما حصلنا)/.test(n)) return { t: 'collected' };
    if (/(^| )(ال)?(فرع|فروع|نقطه بيع|نقاط البيع)( |$)/.test(n) && (most || /(اداء|مقارنه|قارن)/.test(n)) && !/(منتج|منتجات|قطعه)/.test(n)) return { t: 'branches' };
    if (prof && most && /(منتج|منتجات|قطعه|قطع|بضاعه|شي|اصناف|صنف)/.test(n)) return { t: 'top', n: nOf(n.replace(/\d+ (يوم|يوما|شهر|اشهر)/, ''), 10) };
    if (/(راكد|راكده|رواكد|بطييه الحركه|بطي الحركه|واقفه من زمان)/.test(n) || /(^| )(ما|لم|مو)( عم)? (تتحرك|يتحرك|تحركت|تحرك|انباعت|انباع|تنباع|بتنباع|بينباع|تبع)( |$)/.test(n) && /(منتج|منتجات|بضاعه|قطع|اصناف|شي|اشيا)/.test(n)) { var d = /(\d+) ?(يوم|يوما|ايام)/.exec(n), mo = /(\d+)? ?(شهرين|شهور|اشهر|شهر)/.exec(n); return { t: 'stale', days: d ? +d[1] : mo ? (mo[2] === 'شهرين' ? 60 : 30 * (+mo[1] || 1)) : 60 }; }
    if (/(^| )(رح|راح|قرب|قربت|عم|سوف|ممكن|متوقع)( |$).*(يخلص|تخلص|بيخلص|بتخلص|ينفد|تنفد|تنفذ|ينفذ)/.test(n) || /(^| )(ال)?(نفاد|تنفد|ستنفد|سينفد|نفادها)( |$)/.test(n) && /(منتج|منتجات|مخزون|بضاعه|شو|متي)/.test(n)) { var dd = /(\d+) ?(يوم|يوما|ايام)/.exec(n); return { t: 'runout', days: dd ? +dd[1] : 30 }; }
    var c = /(?:راس ?(?:ال)?مال(?:نا)?|قيمه (?:ال)?(?:مخزون|بضاعه)|(?:اموال|مصاري|فلوس) (?:ال)?مجمده)(?: (?:الموجود|الموجوده|المجمد|المجمده|يلي|اللي))?(?: ?(?:في|ب|ع|علي|من) ?)?(.*)$/.exec(n);
    if (c && !/(صندوق|شركه|شريك|شركا|زدنا|ضخ)/.test(n) && !/(^| )(كيف|شلون|سجل|ضيف|زيد)( |$)/.test(n) && (/(مخزون|بضاعه|مجمد)/.test(n) || /راس ?(?:ال)?مال.* (في|ب\S+|علي|من) ?/.test(n))) return { t: 'capital', of: c[1].replace(/^(ال)?(مخزون|بضاعه)( |$)/, '').trim() };
    if (/(هامش|هوامش|مربح).*(منخفض|قليل|ضعيف|واطي)/.test(n) || /(^| )(ال)?(سعر|سعره|سعرها|اسعار|اسعارنا|تسعير)( |$)/.test(n) && /(^| )(ارفع|نرفع|نرفعها|رفع|لرفع|اخفض|خفض|نخفض|نخفضها|تخفيض|لتخفيض|ننزل|ننزلها|نصيحه|انصح|انصحني|اقتراح|اقتراحات|تعديل|لتعديل)( |$)/.test(n) && /(شو|ما|اي|منتج|منتجات|اقتراح|اقتراحات|انصحني)/.test(n) && !/(كيف|شلون|وين|مين|سجل)/.test(n)) return { t: 'prices' };
    return null;
  }
  var STOP = /^(ال)?(كاميرات|كاميرا|عدسات|عدسه|منتجات|منتج|قطع|شركه|ماركه|قسم|هلق|حاليا|عنا|عندنا|الموجود|الموجوده)$/;
  /* الكاميرات والعدسات من القسم الرئيسي نفسه (بلا إكسسواراتها) */
  var MAIN = { camera: /^(ال)?كاميرات/, lens: /^(ال)?عدسات/ };
  var KIND = { camera: /كامير|camera/i, lens: /عدس|lens/i, light: /اضاء|إضاء|ليد|فلاش|light|flash/i, mic: /مايك|مايكرو|mic/i, tripod: /ستاند|ترايبود|حوامل|tripod/i, drone: /درون|drone/i, battery: /بطاري|شواحن|batter/i };
  function matcher(of) {
    var W = norm(of).split(' ').filter(function (w) { return w && !/^(في|من|علي|ب|و)$/.test(w); }); if (!W.length) return null;
    var ar = G.GMTBrainSources && GMTBrainSources.ALIAS || {}, AL = { 'كانون': 'canon', 'سوني': 'sony', 'نيكون': 'nikon', 'يولانزي': 'ulanzi', 'جودكس': 'godox', 'جودوكس': 'godox', 'يونغنو': 'yongnuo', 'سيغما': 'sigma', 'تامرون': 'tamron', 'بوايا': 'boya' };
    var kinds = [], words = []; W.forEach(function (w) { var b = w.replace(/^ال(?=.{3})/, ''), hit = Object.keys(KIND).filter(function (k) { return KIND[k].test(b) && !AL[b]; })[0]; if (hit) kinds.push(hit); else if (!STOP.test(w)) words.push(String(AL[b] || (typeof ar[b] === 'string' ? ar[b] : '') || b)); });
    return function (p) { var cat = [p.cat_main, p.cat_sub, p.category, p.group_name].join(' '), hay = norm([p.name, p.brand, cat, p.alt_names].join(' ')); return kinds.every(function (k) { if (MAIN[k]) return MAIN[k].test(norm(p.cat_main || p.group_name || p.category)); return KIND[k].test(cat) || KIND[k].test(norm(cat)); }) && words.every(function (w) { return hay.indexOf(w) >= 0; }); };
  }

  /* ══ ③ التحميل ══ get(path) ⇒ مصفوفة كاملة (بصفحات) */
  var CACHE = null;
  async function load(get) {
    if (CACHE && Date.now() - CACHE.at < 60000) return CACHE.D;
    if (G.document) for (var F = [['GMTKit', 'gmt-kit.js?v=20261215b1900'], ['GMTRelNet', 'gmt-relnet.js?v=20261215b1900']], i = 0; i < F.length; i++) if (!G[F[i][0]]) await new Promise(function (ok) { var x = document.createElement('script'); x.src = F[i][1]; x.onload = x.onerror = ok; document.head.appendChild(x); });   /* لمعرفة شو بيركب على شو */
    var cols = await get('inv_columns?select=key_name,display_name,is_branch&order=sort_order.asc'); if (!Array.isArray(cols)) return null;
    var old = cols.filter(function (c) { return !c.is_branch; }).map(function (c) { return { key: c.key_name, name: c.display_name || c.key_name }; }), B = cols.filter(function (c) { return c.is_branch; }).map(function (c) { return { key: c.key_name, name: c.display_name || c.key_name }; });
    var AL = await get('gmt_settings?key=eq.order_alias&select=value&order=key.asc').catch(function () { return []; }), al = {}; try { al = JSON.parse((AL && AL[0] && AL[0].value) || '{}') || {}; } catch (_) {}
    var R = await Promise.all([get('products?select=*&order=id.asc'), get('invoices?select=id,branch_key,total,created_at,customer_name,paid_amount,remaining_amount,is_refund&order=id.asc'),
      get('invoice_items?select=invoice_id,product_id,product_name,branch_key,qty,total,cost_price&order=id.asc'), get('gmt_orders?select=id,price,status,branch,prepared_branch,created_at,shipped_at,invoice_id,linked_invoice_id,is_deleted,items_json,product,qty,collect_amount,transfer_state&status=in.(shipped,delivered,completed)&order=id.asc'),
      get('import_log?select=inv_type,status,arrived_at,created_at,items_snapshot&order=id.asc'), get('gmt_offers?select=id,name,offer_price,products&order=id.asc').catch(function () { return []; })]);
    if (!R.every(Array.isArray)) return null;
    var D = { branches: B, oldBranches: old, alias: al, products: R[0], invoices: R[1], items: R[2], orders: R[3], imports: R[4], offers: R[5] }; CACHE = { at: Date.now(), D: D }; return D;
  }

  /* ══ ④ الجواب ══ o = { get, h, period(n) ⇒ {t,a,b}|null } — للأدمن بس (فيه كلفة): اللي بينادي بيفحص الصلاحية */
  function money(v) { return '<b dir="ltr">' + (v < 0 ? '-' : '') + '$' + Math.abs(num(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</b>'; }
  function foot(t) { return '<br><span style="font-size:11px;color:#526077">⚡ ' + t + ' — بلا استهلاك رصيد</span>'; }
  function gap(s) { return s.unknown > 0.5 ? '<br>⚠️ ' + money(s.unknown) + ' من المبيعات قطعها مكتوبة باليد أو بلا كلفة ⇐ ما انحسب ربحها. <a href="مراجعة_الأسعار_والمشتريات.html?tab=nm" style="font-weight:900">اربطها بمنتجاتها</a>' : ''; }
  /* (SH-F69) «قصّة …» بملفّها gmt-story.js — بينحمّل بس لمّا ينسأل عنها */
  function story() { return G.GMTStory ? Promise.resolve(G.GMTStory) : new Promise(function (res) { var s = document.createElement('script'); s.src = 'gmt-story.js?v=20261215b1317'; s.onload = function () { res(G.GMTStory || null); }; s.onerror = function () { res(null); }; document.head.appendChild(s); }); }
  async function answer(q, o) {
    var I = intent(q); if (!I) return null; if (I.t === 'story') { var ST = await story(); return ST ? ST.tell(q, o) : null; } var D = await load(o.get); if (!D) return null;
    var h = o.h || function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, n = norm(q), P = o.period ? o.period(n) : null, d = new Date(), M = P || { t: 'هالشهر', a: new Date(d.getFullYear(), d.getMonth(), 1), b: null };
    if (I.t === 'top') { var T = topProfit(D, M, I.n); return '📈 أكتر المنتجات ربحاً ' + h(M.t) + ':' + (T.rows.length ? T.rows.map(function (x, i) { return '<br>' + (i + 1) + '. <b>' + h(x.name) + '</b> — ربح ' + money(x.profit) + ' · ' + r2(x.qty) + ' قطعة'; }).join('') : ' ما في مبيعات معروفة الكلفة.') + (T.all.rev ? '<br><br>الربح المعروف كلّه: ' + money(T.all.profit) + ' من مبيعات ' + money(T.all.rev) : '') + gap(T.all) + foot('قبل العمولات والمصاريف · من الفواتير والأوردرات'); }
    if (I.t === 'branches') { var L = branches(D, M); return '🏪 أداء الفروع ' + h(M.t) + ':' + (L.length ? L.map(function (x, i) { return '<br>' + (i + 1) + '. <b>' + h(x.name) + '</b> — مبيعات ' + money(x.rev) + ' · ربح معروف ' + money(x.profit) + (x.unknown > 0.5 ? ' (منها ' + money(x.unknown) + ' بلا كلفة معروفة)' : ''); }).join('') : ' ما في مبيعات.') + (L.bySales ? '<br>⚠️ كتير مبيعات بلا كلفة معروفة ⇐ الترتيب حسب المبيعات مو الربح.' : '') + foot('قبل العمولات والمصاريف'); }
    if (I.t === 'capital') {
      var mt = matcher(I.of), C = capital(D, mt); if (mt && !C.qty) return '💰 ما لقيت قطع موجودة بالمخزون بهالوصف: «' + h(I.of) + '».' + foot('من الجرد');
      var cats = {}; C.rows.forEach(function (x) { cats[x.cat] = (cats[x.cat] || 0) + x.value; }); var K = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; });
      return '💰 رأس المال ' + (mt ? 'بـ«' + h(I.of) + '»' : 'بالمخزون') + ': ' + money(C.value) + ' · ' + C.qty + ' قطعة' + (mt ? C.rows.slice(0, 8).map(function (x) { return '<br>• ' + h(x.name) + ' — ' + x.qty + ' قطعة · ' + money(x.value); }).join('') + (C.rows.length > 8 ? '<br>… و' + (C.rows.length - 8) + ' غيرهم' : '') : K.slice(0, 8).map(function (k) { return '<br>• ' + h(k) + ' — ' + money(cats[k]); }).join('')) + (C.noCost ? '<br>⚠️ ' + C.noCost + ' قطعة بلا كلفة مكتوبة ⇐ ما انحسبت.' : '') + foot('سعر الكلفة × الموجود بالفروع (بلا اللي بالطريق)');
    }
    if (I.t === 'stale') { var S = stale(D, I.days), v = S.reduce(function (a, x) { return a + x.value; }, 0); return '🐢 ما تحرّكوا من ' + I.days + ' يوم: <b>' + S.length + '</b> منتج · مجمّد فيهم ' + money(v) + S.slice(0, 12).map(function (x) { return '<br>• <b>' + h(x.name) + '</b> — ' + x.qty + ' قطعة · ' + (x.last ? 'آخر بيع من ' : 'ما انباع أبداً، موجود من ') + x.days + ' يوم' + (x.value ? ' · ' + money(x.value) : ''); }).join('') + (S.length > 12 ? '<br>… و' + (S.length - 12) + ' غيرهم' : '') + '<br>⚠️ أوردر قطعته مكتوبة باليد ما بينعرف لأيّ منتج، فممكن منتج هون يكون انباع.' + foot('بضاعة وصلت من فترة قريبة ما بتنحسب راكدة'); }
    if (I.t === 'runout') { var W = runout(D, I.days); return '⏳ حسب سرعة البيع، هدول بيخلصوا خلال ' + I.days + ' يوم: <b>' + W.length + '</b>' + W.slice(0, 12).map(function (x) { return '<br>• <b>' + h(x.name) + '</b> — ' + (x.qty ? 'موجود ' + x.qty + ' بيكفّي ' + x.left + ' يوم' : 'خلصان') + ' · انباع ' + r2(x.sold90) + ' بـ٩٠ يوم' + (x.way ? ' · بالطريق ' + x.way : '') + (x.need ? ' · لشهرين بدنا <b>' + x.need + '</b>' : ''); }).join('') + (W.length > 12 ? '<br>… و' + (W.length - 12) + ' غيرهم' : '') + '<br>⚠️ توقّع من المبيع المسجّل بس: أوردر قطعته مكتوبة باليد ما بينحسب.' + '<br><a href="ما_يجب_شراؤه.html" style="font-weight:900">فتح خطّة الشراء</a>' + foot('منتج انباع منه أقلّ من قطعتين ما بينتوقّع'); }
    if (I.t === 'source') { var s = source(D, I.src, P), nm = I.src === 'china' ? 'الصين' : 'ألمانيا'; if (!s.products) return '📦 ما في فواتير واصلة من ' + nm + '.' + foot('من فواتير الشراء'); return '📦 ربح بضاعة ' + nm + ' ' + h(P ? P.t : 'لحدّ اليوم') + ': ' + money(s.profit) + '<br>• مبيعات منها: ' + money(s.rev) + '<br>• لسّا بالمخزون منها (بسعر الكلفة): ' + money(s.left) + (s.mixed ? '<br>• منتج انشرى من أكتر من مصدر بينحسب إله بنسبة قطعه.' : '') + gap(s) + foot('قبل العمولات والمصاريف'); }
    if (I.t === 'collected') { var c = collected(D, M); return '🧾 المبيعات والتحصيل ' + h(M.t) + ':<br>• المبيعات: ' + money(c.sales) + '<br>• المحصّل: ' + money(c.paid) + '<br>• الفرق: ' + money(c.diff) + (c.credit ? '<br>&nbsp;&nbsp;— دين على زباين: ' + money(c.credit) + ' (' + c.nCredit + ' فاتورة)' : '') + (c.road ? '<br>&nbsp;&nbsp;— أوردرات لسّا بالطريق: ' + money(c.road) : '') + (c.asked ? '<br>&nbsp;&nbsp;— وصلت للزبون وحوالتها ناطرة: ' + money(c.asked) : '') + foot('من الفواتير والأوردرات'); }
    if (I.t === 'prices') { var A = advise(D), one = function (x, t) { return '<br>• <b>' + h(x.name) + '</b> — ' + money(x.price) + ' · هامش ' + x.margin + '%' + t(x); }, sec = function (t, L, f) { return L.length ? '<br><br><b>' + t + '</b> (' + L.length + ')' + L.slice(0, 5).map(function (x) { return one(x, f); }).join('') : ''; };
      return '💲 اقتراحات الأسعار (القرار إلك، ما بيتغيّر شي لحاله):' + sec('🔴 بتنباع بأقلّ من كلفتها', A.loss, function (x) { return ' · الكلفة ' + money(x.cost); }) + sec('⬆️ بتنباع منيح وهامشها قليل ⇐ ارفع سعرها', A.up, function (x) { return ' · انباع ' + x.sold90 + ' بـ٩٠ يوم · بهامش ' + (x.own ? 'قسمها' : 'باقي البضاعة') + ' بيصير ' + money(x.target); }) + sec('🟠 هامشها منخفض', A.low, function (x) { return ' (الوسطي ' + x.base + '%)'; }) + sec('⬇️ واقفة وهامشها منيح ⇐ فيك تنزّل سعرها', A.down, function (x) { return ' · واقفة ' + x.idle + ' يوم · ' + x.floorIs + ' ' + money(x.floor); }) + '<br><br>✅ ' + A.good + ' منتج سعره تمام.' + (A.skipped ? ' ⚠️ ' + A.skipped + ' بلا سعر أو كلفة ما انفحصوا.' : '') + '<br><a href="مراجعة_الأسعار_والمشتريات.html?tab=ad" style="font-weight:900">القائمة كاملة</a>' + foot('أسعار المنافسين مو داخلة: ما عنّا مصدر موثوق'); }
    return null;
  }
  var api = { intent: intent, answer: answer, load: load, core: { lines: lines, sums: sums, topProfit: topProfit, branches: branches, capital: capital, stale: stale, runout: runout, suggest: suggest, unknown: unknown, norm: norm, source: source, collected: collected, advise: advise, matcher: matcher }, _reset: function () { CACHE = null; } };
  G.GMTIntel = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
