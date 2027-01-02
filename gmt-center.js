/* ═══ gmt-center.js — «المركز المعتمد» (CEN-Y01 · الدراسة docs/studies/CEN-Y01.md) ═══
   ① حساب الدفعات · ② نقطة البيع (بيشتغل للمركز بس) · ③ شاشة الإدارة GMTCenter.admin()
   المصدر الوحيد للي إلنا = القاعدة (gmt_center): بتحسبه من الفواتير وفواتير النقل نفسها، فالحساب هون للعرض والتنبيه قبل الحفظ بس.
   المبالغ بالسنت الصحيح ⇐ ما في كسور ضايعة، وما في جبر لفوق (الجبر كان بينقص من حقّنا). */
(function (global) {
  'use strict';
  function cents(v) { var n = Number(v); if (!isFinite(n)) return NaN; return Math.round(n * 100 + (n >= 0 ? 1e-7 : -1e-7)); }
  function qtyOk(q) { return Number.isInteger(q) && q > 0; }
  function err(code, msg) { return { ok: false, code: code, error: msg }; }
  function sn(x) { return String(x && x.code != null ? x.code : x == null ? '' : x).trim().toUpperCase(); }
  function older(a, b) { return String(a.at || '').localeCompare(String(b.at || '')) || String(a.id).localeCompare(String(b.id)); }

  /* البيع بياخد من وين؟ الرقم التسلسلي من دفعته هو، والباقي من الأقدم. كلّه أو ولا شي، وما بيعدّل الدفعات اللي انبعتت. */
  function allocate(lots, items) {
    var L = (lots || []).map(function (l) { return { id: l.id, product_id: String(l.product_id), left: Number(l.left) || 0, price: l.price, at: l.at, serials: (l.serials || []).map(sn) }; }).sort(older);
    var out = [], seen = {}, i, plan = [];
    function take(l, q, line) {
      if (!(cents(l.price) >= 0) || l.price == null || l.price === '') return false;
      l.left -= q;
      var u = out[line].uses.filter(function (x) { return x.lot_id === l.id; })[0];
      if (u) u.qty += q; else out[line].uses.push({ lot_id: l.id, product_id: l.product_id, qty: q, price: cents(l.price) / 100 });
      return true;
    }
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i], q = Number(it.qty), S = (it.serials || []).map(sn).filter(Boolean);
      if (!qtyOk(q)) return err('qty', 'الكمّية لازم تكون عدد صحيح أكبر من صفر');
      if (S.length > q) return err('serials', 'الأرقام التسلسلية أكتر من الكمّية');
      out.push({ line: i, uses: [] }); plan.push({ q: q, S: S, pid: String(it.product_id) });
    }
    /* الأرقام أوّل لكلّ السطور ⇐ سطر بلا رقم ما بياخد قطعة محجوزة لرقم */
    for (i = 0; i < plan.length; i++) for (var k = 0; k < plan[i].S.length; k++) {
      var s = plan[i].S[k]; if (seen[s]) return err('serial_twice', 'الرقم ' + s + ' مكرّر بنفس الفاتورة'); seen[s] = 1;
      var hit = L.filter(function (l) { return l.product_id === plan[i].pid && l.serials.indexOf(s) >= 0; })[0];
      if (!hit) continue;   /* رقم مو مسجّل بالدفعات ⇐ بيمشي على الأقدم */
      if (hit.left < 1) return err('serial_gone', 'القطعة ' + s + ' مو موجودة عند المركز');
      if (!take(hit, 1, i)) return err('no_price', 'دفعة بلا سعر — خبّر الإدارة');
      hit.serials.splice(hit.serials.indexOf(s), 1); plan[i].q--;
    }
    for (i = 0; i < plan.length; i++) {
      for (var j = 0; j < L.length && plan[i].q > 0; j++) {
        var l = L[j]; if (l.product_id !== plan[i].pid || l.left < 1) continue;
        var n = Math.min(l.left, plan[i].q); if (!take(l, n, i)) return err('no_price', 'دفعة بلا سعر — خبّر الإدارة'); plan[i].q -= n;
      }
      if (plan[i].q > 0) return err('short', 'الكمّية أكتر من الموجود عند المركز');
    }
    return { ok: true, lines: out, left: L.map(function (l) { return { id: l.id, left: l.left }; }) };
  }

  function usesDue(uses) { return (uses || []).reduce(function (s, u) { return s + cents(u.price) * Number(u.qty); }, 0); }
  /* فاتورة كاملة: net = اللي دفعه الزبون بعد الخصم. إلنا = سعرنا × الكمّية دايماً، وربحه = الباقي (بيقبل السالب: الفرق عليه) */
  function split(net, uses) { var d = usesDue(uses), n = cents(net); if (!isFinite(n) || !isFinite(d)) return null; return { net: n / 100, due: d / 100, profit: (n - d) / 100 }; }

  /* المرتجع: كلّ قطعة لنفس دفعتها وبسعرها وقت البيع (آخر دفعة انأخذ منها أوّل)، وما بيرجع أكتر من اللي انباع */
  function giveBack(uses, qty, already) {
    if (!qtyOk(Number(qty))) return err('qty', 'الكمّية لازم تكون عدد صحيح أكبر من صفر');
    var used = {}, q = Number(qty), back = []; (already || []).forEach(function (b) { used[b.lot_id] = (used[b.lot_id] || 0) + Number(b.qty); });
    (uses || []).slice().reverse().forEach(function (u) {
      var free = Number(u.qty) - (used[u.lot_id] || 0), n = Math.min(free, q); if (n > 0) { back.push({ lot_id: u.lot_id, product_id: u.product_id, qty: n, price: u.price }); q -= n; }
    });
    return q > 0 ? err('over', 'المرتجع أكتر من اللي انباع') : { ok: true, back: back, due: usesDue(back) / 100 };
  }

  /* ═══ نقطة البيع: S فاضية ⇐ نقطة عاديّة وما بيتغيّر عليها شي ═══ */
  var S = null, bk = '';
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function usd(n) { return '$' + (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  async function rpc(op, p) {
    var D = global.GMT_DB.MAIN, r = await global.fetch(D.url + '/rest/v1/rpc/gmt_center', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_op: op, p: p || {} }) }), j = null;
    try { j = await r.json(); } catch (_) {}
    if (!r.ok) { var t = String((j && j.message) || 'HTTP ' + r.status), e = new Error(/GMT_LOGIN/.test(t) ? 'ادخل على حسابك من جديد' : t.replace(/^GMT: /, '')); e.status = r.status; throw e; }
    return j;
  }
  function key() { return 'gmt_center_' + bk; }
  function keep() { try { global.localStorage.setItem(key(), JSON.stringify(S)); } catch (_) {} }
  /* النقطة مركز؟ بترجع true إذا إي. بلا نت أو الخادم ما ردّ ⇐ آخر جواب محفوظ عالجهاز */
  async function load(branch) {
    if (!branch) return false;
    if (branch !== bk) { bk = branch; S = null; try { S = JSON.parse(global.localStorage.getItem(key()) || 'null'); } catch (_) {} }
    var mine = bk;
    try {
      var r = await rpc('me', { branch: branch }); if (mine !== bk) return !!S;
      if (r && r.center === true) { S = r; keep(); } else if (r && r.center === false) { S = null; try { global.localStorage.removeItem(key()); } catch (_) {} }
    } catch (_) {}
    return !!S;
  }
  function on() { return !!S; }
  function first(pid) { var a = S.lots.filter(function (l) { return String(l.product_id) === String(pid) && l.left > 0; }).sort(older)[0]; return a ? Number(a.price) : 0; }
  /* سعرنا عليه بيوقف مكان سعر الجملة بكلّ الشاشات. الأصل محفوظ بـ_ws0 */
  /* (CEN-Y07 · المالك 2811 «مع سعر مبيع استرشادي») الاسترشادي المكتوب بفاتورته = السعر اللي بيطلع للبيّاع أوّل ما يضيف القطعة، وبيقدر يغيّره. بلا استرشادي ⇐ سعر المنتج */
  function guide(pid) { var a = S ? S.lots.filter(function (l) { return String(l.product_id) === String(pid) && l.left > 0; }).sort(older)[0] : null; return a && Number(a.guide) > 0 ? Number(a.guide) : 0; }
  function apply(prods) {
    if (!S) return; var P = {}, G = {}; S.lots.slice().sort(older).forEach(function (l) { if (l.left > 0 && !(l.product_id in P)) { P[l.product_id] = Number(l.price); G[l.product_id] = Number(l.guide) || 0; } });
    (prods || []).forEach(function (p) {
      if (!p || p._is_offer) return; if (p._ws0 === undefined) p._ws0 = p.wholesale_price == null ? null : p.wholesale_price; p.wholesale_price = P[p.id] || 0;
      if (p._pr0 === undefined || Number(p.price) !== p._prG) p._pr0 = p.price;   /* السعر تحدّث من القاعدة ⇐ هاد الأصل الجديد */
      p._prG = G[p.id] > 0 ? G[p.id] : Number(p._pr0) || 0; p.price = G[p.id] > 0 ? G[p.id] : p._pr0;
    });
  }
  /* العرض بينفكّ لقطعه (متل ما بتكتبه الفاتورة) ⇐ كلّ قطعة بسعر دفعتها. k = سطر السلّة · bad = عرض ما انعرفت قطعه */
  function lines(items) {
    var out = [], bad = null;
    (items || []).forEach(function (i, k) {
      if (!i.prod._is_offer) { out.push({ k: k, prod: i.prod, product_id: i.prod.id, qty: Number(i.qty) || 0, serials: i.serials || [] }); return; }
      var c = global.offerComponents ? global.offerComponents(i) : null; if (!c || c.length !== (i.prod._offer_items || []).length) { bad = bad || i; return; }
      c.forEach(function (x) { out.push({ k: k, prod: x.prod, product_id: x.prod.id, qty: x.qty, serials: x.serials || [] }); });
    });
    out.bad = bad; return out;
  }
  /* سعرنا لكلّ سطر بالسلّة (متوسّط إذا أخد من دفعتين) */
  function base(items) {
    var L = lines(items), r = allocate(S.lots, L);
    return (items || []).map(function (i, k) { return L.reduce(function (s, x, n) { return x.k !== k ? s : s + (r.ok ? usesDue(r.lines[n].uses) / 100 : first(x.product_id) * x.qty); }, 0) / (Number(i.qty) || 1); });
  }
  /* بوّابة الحفظ: كلّ قطعة لازم يكون إلها دفعة وسعر */
  async function check(items) {
    if (!S) return { ok: true };
    if (global.navigator.onLine !== false) await load(bk);
    if (!S) return { ok: true };
    if (S.active === false) return err('off', 'حساب المركز موقّف. راجع الإدارة');
    var L = lines(items); if (L.bad) return err('offer', 'ما انعرفت قطع العرض «' + L.bad.prod.name + '». حدّث الصفحة، أو بيع القطع لحالها');
    for (var k = 0; k < L.length; k++) if (!first(L[k].product_id)) return err('nolot', '«' + L[k].prod.name + '» ما إله سعر من الإدارة، أو ما ضلّ منه شي');
    return allocate(S.lots, L);
  }
  function sold(r) { if (!S || !r || !r.left) return; r.left.forEach(function (x) { S.lots.forEach(function (l) { if (l.id === x.id) l.left = x.left; }); }); keep(); }

  /* ربح فاتورة بعد مرتجعها. null ⇐ مو معروف (نت مقطوع أو فاتورة من قبل المركز) وبيمشي الحساب العادي */
  async function profit(id) { try { var r = await rpc('profit', { branch: bk, invoice: String(id) }); return r && r.known ? { profit: Number(r.profit), due: Number(r.due) } : null; } catch (_) { return null; } }

  /* ═══ الكشف: شو إلنا، شو وصل، شو باقي ═══
     عليه: سعرنا على اللي انباع + الاشتراك + قبض أوردراتنا + قسايم طلّعناها لزبونه بدل ما يرجّعله كاش
     وصلنا: حوالات مؤكّدة + اللي دفعه الزبون إلنا مباشرة (حوالة/بطاقة/قسيمة). سحب ربحه من الصندوق مو إلنا، ومصاريفه عليه */
  /* نفس الحساب بالقاعدة لإشعار الصبح: gmt__center_late ⇐ أيّ تعديل هون بيتعدّل هونيك */
  function statement(A, invs, trs, now) {
    var ord = {}, C = global.GMTCash, by = {}, orders = 0, ext = 0, vch = 0, got = 0, wait = 0, old = 0;
    (A.sales || []).forEach(function (s) { if (s.ord) ord[s.pool] = 1; else if (now - new Date(s.at).getTime() > 7 * 864e5) old += cents(s.due); });
    (invs || []).forEach(function (i) {
      if (/^\[تدريب\]/.test(i.customer_name || '')) return; var e = cents(Math.max(0, Number(i.paid_external) || 0)), m, re = /قسيمة شراء:\s*\$?\s*([0-9]+(?:\.[0-9]+)?)/g;
      if (ord[i.original_invoice_id || i.id] || i.order_id || i.order_serial) { ord[i.id] = 1; orders += cents(C.invCash(i)) - e; return; }
      ext += e; while ((m = re.exec(String(i.notes || '')))) if (i.original_invoice_id) vch += cents(m[1]);
    });
    (trs || []).forEach(function (t) { by[t.id] = t; });
    var ours = { remit: 1, drawing: 1, kasr: 1 }, ship = /^مصروف: أجور أوردر مرتجع /;   /* أجور مرتجع أوردراتنا دفعها من صندوقه ⇐ علينا (المالك 2813) */
    (trs || []).forEach(function (t) {
      if (t.status === 'cancelled') return; var k = C.kindOf(t), e = cents(C.effect(t, by)), o = k === 'reversal' ? by[t.reversed_of || String(t.kind || '').replace(/^reversal:/, '')] : null;
      if (k === 'collection' && (ord[t.invoice_id] || t.kind === 'gift') || (o && o.kind === 'gift')) orders += e;   /* (STO-D01) باع بطاقة هدية ⇐ الكاش بدرجه إلنا، والرصيد علينا · وإلغاؤها بينقصه */
      if (ours[k] || (o && ours[C.kindOf(o)]) || (k === 'expense' && ship.test(String(t.note || '')))) { if (t.status === 'received') got -= e; else wait -= e; }
    });
    var fees = (A.fees || []).reduce(function (s, f) { return s + cents(f.usd); }, 0), due = cents(A.due), bal = due + fees + orders + vch - got - ext;
    return { due: due / 100, fees: fees / 100, orders: orders / 100, vouchers: vch / 100, got: got / 100, ext: ext / 100, waiting: wait / 100, balance: bal / 100, late: Math.max(0, Math.min(bal, old + fees + orders + vch - got - ext)) / 100 };
  }
  async function pages(path) {
    var D = global.GMT_DB.MAIN, out = [];
    for (var k = 0; k < 50; k++) {
      var r = await global.fetch(D.url + '/rest/v1/' + path + '&order=id&limit=1000&offset=' + k * 1000, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('ما قدرت أجيب حركة الصندوق. جرّب من جديد');
      var j = await r.json(); out = out.concat(j); if (j.length < 1000) return out;
    }
    throw new Error('الحركات كتيرة وما انجابت كلّها');
  }
  async function account(b) {
    var A = await rpc('account', { branch: b }), q = '&created_at=gte.' + encodeURIComponent(A.since), e = encodeURIComponent(A.branch);
    var R = await Promise.all([pages('invoices?branch_key=eq.' + e + q + '&select=id,total,paid_amount,remaining_amount,paid_external,payment_status,sale_type,notes,customer_name,original_invoice_id,order_id,order_serial'),
      pages('branch_transfers?branch_key=eq.' + e + q + '&select=id,type,kind,status,amount,reversed_of,invoice_id,note')]);
    A.st = statement(A, R[0], R[1], Date.now()); return A;
  }
  function stHtml(s) {
    var row = function (t, v) { return Math.abs(v) < 0.005 ? '' : '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;font-size:14px"><span>' + t + '</span><b dir="ltr">' + (v < 0 ? '-' : '') + usd(Math.abs(v)) + '</b></div>'; }, z = Math.abs(s.balance) < 0.005;
    return '<div data-c-st style="border:2px solid ' + (s.late > 0 ? '#b91c1c' : '#0f172a') + ';border-radius:14px;padding:12px 14px;margin-bottom:12px"><div style="text-align:center;font-weight:800">' + (z ? 'الحساب مسكّر، ما في شي باقي' : s.balance > 0 ? 'باقي للإدارة عند المركز' : 'باقي للمركز عند الإدارة') + '</div>' + (z ? '' : '<div dir="ltr" style="text-align:center;font-size:28px;font-weight:900">' + usd(Math.abs(s.balance)) + '</div>') +
      (s.late > 0 ? '<div role="alert" style="text-align:center;color:#b91c1c;font-weight:800;margin-bottom:6px">منهم ' + usd(s.late) + ' مرق عليهم أكتر من أسبوع</div>' : '') +
      row('سعر الإدارة على اللي انباع', s.due) + row('اشتراك شهري', s.fees) + row('قبض أوردرات الإدارة وبطاقات الهدايا', s.orders) + row('قسايم للزبائن بدل الكاش', s.vouchers) + row('وصل للإدارة', -s.got) + row('دفعه الزبون للإدارة مباشرة', -s.ext) + (s.waiting > 0 ? '<div style="font-size:13px;color:#92400e;font-weight:700">في ' + usd(s.waiting) + ' انبعتت وناطرة تأكيد الإدارة</div>' : '') + '</div>';
  }
  function salesHtml(A) { return fold('المبيعات (' + (A.sales || []).length + ')', (A.sales || []).slice(0, 100).map(function (s) { return box('<b dir="ltr">' + esc(s.no || '—') + '</b> · ' + esc(String(s.at || '').slice(0, 10)) + (s.ord ? ' · أوردر للإدارة' : '<div style="font-size:13px">المبيع ' + usd(s.net) + ' · للإدارة ' + usd(s.due) + ' · الربح ' + (s.profit < 0 ? '-' : '') + usd(Math.abs(s.profit)) + (Number(s.remaining) > 0 ? ' · باقي عالزبون ' + usd(s.remaining) : '') + '</div>')); }).join('') || '<p style="color:#5b6472;font-weight:700">ما في مبيعات لسّا</p>'); }
  function lotsHtml(A) { var L = (A.lots || []).filter(function (l) { return !(Number(l.left_qty) === 0 && Number(l.got) > 0); }), z = (A.lots || []).length - L.length; return fold('البضاعة عند المركز (' + L.length + ')', (L.map(function (l) { return box('<b>' + esc(l.product_name) + '</b><div style="font-size:13px">ضلّ ' + l.left_qty + ' من ' + l.got + ' · سعر الإدارة ' + usd(l.price) + (l.guide ? ' · الاسترشادي ' + usd(l.guide) : '') + '</div>'); }).join('') || '<p style="color:#5b6472;font-weight:700">ما في بضاعة مسعّرة</p>') + (z ? '<p style="font-size:13px;color:#5b6472">و' + z + ' سطر خلصت بضاعته</p>' : '')); }
  /* كشف المركز لنفسه (من قائمة نقطة البيع) */
  function plus() { return global.GMTCenterPlus ? Promise.resolve(global.GMTCenterPlus) : (PL = PL || new Promise(function (ok, no) { var s = global.document.createElement('script'); s.src = 'gmt-center-plus.js?v=20261215b3061'; s.onload = function () { ok(global.GMTCenterPlus); }; s.onerror = function () { PL = null; s.remove(); no(new Error('plus')); }; global.document.head.appendChild(s); })); }
  var PL = null;
  function more(m, A, name, adm) { var el = m.body.querySelector('[data-c-plus]'); if (el) plus().then(function (P) { return P.mount(el, A, name, adm); }).catch(function () { el.innerHTML = ''; }); }
  function fold(t, body) { return '<details style="border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px"><summary style="min-height:44px;box-sizing:border-box;padding:11px 12px;font-size:15px;font-weight:900;cursor:pointer">' + t + '</summary><div style="padding:0 12px 6px">' + body + '</div></details>'; }
  async function mine() {
    var m = global.GMTModal.open({ id: 'gmt-center-mine', title: 'حسابي مع الإدارة', size: 'md' }); m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
    try { var A = await account(bk); m.setBody(stHtml(A.st) + '<div data-c-plus></div>' + lotsHtml(A) + salesHtml(A)); more(m, A, (S && S.print_name) || '', false); } catch (e) { m.setBody(warn(esc(e.message))); }
  }
  function menu(after) {
    var d = global.document; if (!after || d.getElementById('pos-center-acc')) return; var b = after.cloneNode(false); b.id = 'pos-center-acc'; b.removeAttribute('onclick'); b.setAttribute('data-hint', 'شو باقي عليك للإدارة، وشو ضلّ عندك بضاعة، وربحك بكلّ فاتورة.'); b.textContent = 'حسابي مع الإدارة';
    b.addEventListener('click', function () { try { global.closeHdrMoreMenu(); } catch (_) {} mine(); }); after.parentNode.insertBefore(b, after);
  }

  /* ═══ (CEN-Y07) تعبئة الأسعار بكبسة: بتعبّي الخانات الفاضية بس، والحفظ بيضلّ بإيد الإنسان ═══ */
  var QF = '<div data-qf style="background:#f8fafc;border:1px dashed #94a3b8;border-radius:12px;padding:10px 12px;margin-bottom:10px"><div style="font-size:13.5px;font-weight:800;margin-bottom:6px">عبّي الخانات الفاضية مرّة وحدة:</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + [['last', 'متل آخر مرّة'], ['ws', 'سعر الجملة']].map(function (x) { return '<button type="button" data-q="' + x[0] + '" style="min-height:44px;border-radius:11px;padding:8px 12px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a">' + x[1] + '</button>'; }).join('') +
    '<span style="display:inline-flex;gap:6px;align-items:center"><button type="button" data-q="cost" style="min-height:44px;border-radius:11px;padding:8px 12px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a">الكلفة +</button><input data-q-pct type="number" min="0" max="500" step="1" inputmode="numeric" value="10" aria-label="كم بالمية فوق الكلفة" style="width:68px;box-sizing:border-box;min-height:44px;border:1.5px solid #cbd5e1;border-radius:11px;padding:8px;font:inherit;font-size:16px;text-align:center"><b>%</b></span></div><div data-q-msg role="status" style="font-size:13px;font-weight:700;color:#334155;margin-top:6px"></div></div>';
  async function shop(ids) {
    var D = global.GMT_DB.MAIN, R = {};
    for (var i = 0; i < ids.length; i += 60) { var r = await global.fetch(D.url + '/rest/v1/products?id=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')&select=id,price,wholesale_price', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('ما قدرت أجيب أسعار المنتجات. جرّب من جديد'); (await r.json()).forEach(function (p) { R[p.id] = p; }); }
    return R;
  }
  async function unpricedRef(b, root) {
    var D = global.GMT_DB.MAIN, ids = Array.prototype.map.call(root.querySelectorAll('[data-i]'), function (d) { return d.dataset.i; }), I = [], L = ((await rpc('account', { branch: b })).lots || []);
    for (var i = 0; i < ids.length; i += 60) { var r = await global.fetch(D.url + '/rest/v1/stock_transfer_items?id=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')&select=id,product_id,unit_cost', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('ما قدرت أقرا بنود الفاتورة'); I = I.concat(await r.json()); }
    return I.map(function (x) { var l = L.filter(function (z) { return String(z.product_id) === String(x.product_id); })[0]; return { key: x.id, pid: x.product_id, cost: Number(x.unit_cost) || 0, last: l ? Number(l.price) : 0, lastG: l ? Number(l.guide) || 0 : 0 }; });
  }
  /* سعر القطعة حسب الطريقة · 0 ⇐ ما في معلومة، وبتضلّ فاضية */
  function priceBy(how, x, s, pct) { var v = how === 'last' ? x.last : how === 'ws' ? Number((s || {}).wholesale_price) || 0 : x.cost > 0 ? x.cost * (1 + pct / 100) : 0; return v > 0 ? cents(v) / 100 : 0; }
  function quick(e, root, rowSel, pSel, gSel, keyOf, ref) {
    var t = e.target.closest('[data-q]'); if (!t) return false; if (t.disabled) return true; var box0 = t.closest('[data-qf]'), msg = box0.querySelector('[data-q-msg]'), how = t.dataset.q, pct = Number(box0.querySelector('[data-q-pct]').value);
    if (how === 'cost' && !(pct >= 0 && pct <= 500) || (how === 'cost' && box0.querySelector('[data-q-pct]').value === '')) { msg.textContent = 'اكتب نسبة من 0 لـ500'; return true; }
    t.disabled = true; msg.textContent = 'لحظة…';
    ref().then(async function (R) {
      var S0 = await shop(R.map(function (x) { return x.pid; })), by = {}, n = 0, no = 0, low = 0; R.forEach(function (x) { by[x.key] = x; });
      root.querySelectorAll(rowSel).forEach(function (d) {
        var x = by[keyOf(d)], p = d.querySelector(pSel), g = d.querySelector(gSel); if (!p) return;
        if (p.value === '') { var v = x ? priceBy(how, x, S0[x.pid], pct) : 0; if (!v) { no++; return; } p.value = v; p.dispatchEvent(new Event('input', { bubbles: true })); n++; if (x.cost > 0 && cents(v) < cents(x.cost)) low++; }
        var gv = x ? (how === 'last' && x.lastG) || Number((S0[x.pid] || {}).price) || 0 : 0; if (g && g.value === '' && gv >= Number(p.value) && gv > 0) { g.value = gv; g.dispatchEvent(new Event('input', { bubbles: true })); }
      });
      msg.textContent = (n ? 'تعبّى ' + n : 'ما تعبّى شي') + (no ? ' · ' + no + (how === 'last' ? ' ما إلها سعر من قبل' : how === 'ws' ? ' ما إلها سعر جملة' : ' ما إلها كلفة') : '') + (low ? ' · ' + low + ' أقلّ من كلفتنا' : '') + (n ? '. راجع الأسعار قبل الحفظ' : '');
    }).catch(function (er) { msg.textContent = er.message; }).then(function () { t.disabled = false; });
    return true;
  }

  /* ═══ السعر جوّا فاتورة النقل (الجرد): الوجهة مركز ⇐ خانة سعر لكلّ قطعة، ونقطة عاديّة ⇐ ولا شي ═══ */
  var F = { list: null, acc: {}, sig: '' };
  async function dest(to) {
    if (!to) return null;
    if (!F.list) { var p = F.list = rpc('list'); p.catch(function () { if (F.list === p) F.list = null; }); }
    var L; try { L = await F.list; } catch (_) { return null; }   /* مو أدمن أو بلا نت ⇐ بيضلّوا «بضاعة بلا سعر» عند الإدارة، وما بتنباع بلا سعر */
    if (!(L || []).some(function (c) { return c.branch_key === to; })) return null;
    if (!F.acc[to]) F.acc[to] = rpc('account', { branch: to }).catch(function () { return { lots: [] }; });
    return (await F.acc[to]).lots || [];
  }
  async function form(el, st, changed) {
    if (!el) return; var ids = Object.keys(st.items || {}), to = st.toBranch, sig = to + '|' + (st.editingId || '') + '|' + ids.join();
    if (el.__sig === sig && el.__st === st) return; el.__sig = sig; el.__st = st;
    var lots = ids.length ? await dest(to) : null; if (el.__sig !== sig || el.__st !== st) return;
    if (!lots) { el.innerHTML = ''; return; }
    ids.forEach(function (id) { var i = st.items[id], old = st.editingId && lots.filter(function (l) { return l.transfer_id === st.editingId && String(l.product_id) === String(id); })[0]; if (old && i.cp === undefined) { i.cp = Number(old.price); i.cg = old.guide == null ? null : Number(old.guide); } });
    el.innerHTML = H('سعرنا عالمركز') + '<p style="font-size:13px;color:#5b6472;margin:0 0 8px">الوجهة مركز معتمد: هاد اللي بناخده منه لمّا يبيع القطعة، واللي فوقه ربحه.</p>' + QF + ids.map(function (id) {
      var i = st.items[id], last = lots.filter(function (l) { return String(l.product_id) === String(id) && l.transfer_id !== st.editingId; })[0], v = function (x) { return x == null ? '' : x; };
      return '<div data-ci="' + esc(id) + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px;overflow-wrap:anywhere"><b>' + esc(i.name) + '</b><div style="font-size:13px;color:#5b6472">كلفتنا ' + usd(i.unit_cost) + (last ? ' · آخر مرّة سعّرناه عليه ' + usd(last.price) : '') + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><label style="font-size:13px;font-weight:800">سعرنا عليه $<input data-cp type="number" min="0.01" step="0.01" inputmode="decimal" value="' + v(i.cp) + '" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">الاسترشادي $<input data-cg type="number" min="0" step="0.01" inputmode="decimal" value="' + v(i.cg) + '" style="' + IN + '"></label></div><div data-cl style="font-size:13px;color:#b91c1c;font-weight:700"></div></div>';
    }).join('');
    el.onclick = function (e) {
      quick(e, el, '[data-ci]', '[data-cp]', '[data-cg]', function (d) { return d.dataset.ci; }, function () { return Promise.resolve(ids.map(function (id) { var l = lots.filter(function (x) { return String(x.product_id) === String(id) && x.transfer_id !== st.editingId; })[0]; return { key: id, pid: id, cost: Number(st.items[id].unit_cost) || 0, last: l ? Number(l.price) : 0, lastG: l ? Number(l.guide) || 0 : 0 }; })); });
    };
    el.oninput = function (e) {
      var d = e.target.closest('[data-ci]'), i = d && st.items[d.dataset.ci]; if (!i) return; var n = e.target.value === '' ? null : Number(e.target.value);
      if (e.target.hasAttribute('data-cp')) i.cp = n; else i.cg = n;
      d.querySelector('[data-cl]').textContent = i.cp > 0 && i.cp < Number(i.unit_cost) ? 'أقلّ من كلفتنا' : ''; if (changed) changed();
    };
  }
  /* '' ⇐ تمام. نصّ ⇐ شو ناقص */
  async function formCheck(st) {
    if (!await dest(st.toBranch)) return ''; var I = Object.values(st.items);
    for (var k = 0; k < I.length; k++) { if (!(cents(I[k].cp) > 0)) return 'اكتب سعرنا عالمركز لـ«' + I[k].name + '»'; if (I[k].cg != null && I[k].cg < I[k].cp) return '«' + I[k].name + '»: الاسترشادي أقلّ من سعرنا'; }
    return '';
  }
  async function formSave(id, st) {
    var lots = await dest(st.toBranch); if (!lots) return;
    try {
      var D = global.GMT_DB.MAIN, r = await global.fetch(D.url + '/rest/v1/stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&select=id,product_id', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('ما قدرت أقرا بنود الفاتورة');
      var I = (await r.json()).map(function (x) { var i = st.items[x.product_id], o = lots.filter(function (l) { return l.transfer_id === id && String(l.product_id) === String(x.product_id); })[0]; return !i || (o && cents(o.price) === cents(i.cp) && (o.guide == null ? null : cents(o.guide)) === (i.cg == null ? null : cents(i.cg))) ? null : { item_id: x.id, price: i.cp, guide: i.cg == null ? null : i.cg }; }).filter(Boolean);
      if (I.length) await rpc('price', { branch: st.toBranch, items: I });
    } catch (e) { await global.GMTAsk.alert('الفاتورة انحفظت، بس أسعار المركز لأ: ' + e.message + '\n\nحطّها من «المراكز المعتمدة». قبلها ما بيقدر المركز يبيع هالبضاعة.', { title: 'أسعار المركز' }); }
    F.acc = {};
  }

  /* ═══ شاشة الإدارة ═══ */
  var B1 = 'min-height:44px;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;border:0;background:#D5001C;color:#fff', B2 = 'min-height:44px;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a',
    IN = 'width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid #cbd5e1;border-radius:11px;padding:9px 12px;font:inherit;font-size:16px';
  function H(t) { return '<h3 style="font-size:15px;font-weight:900;margin:18px 0 8px">' + t + '</h3>'; }
  function box(t) { return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px;overflow-wrap:anywhere">' + t + '</div>'; }
  function warn(t) { return '<div role="alert" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-weight:700;font-size:14px">' + t + '</div>'; }
  async function branches() {
    var D = global.GMT_DB.MAIN, r = await global.fetch(D.url + '/rest/v1/inv_columns?is_branch=eq.true&select=key_name,display_name', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } });
    if (!r.ok) throw new Error('ما قدرت أجيب النقاط'); return r.json();
  }
  /* start = مفتاح النقطة ⇐ بتنفتح شاشتها فوراً (زرّ العقل)، وإذا لسّا مو مركز ⇐ بتتحدّد بالقائمة وبس */
  async function admin(start) {
    var m = global.GMTModal.open({ id: 'gmt-centers', title: 'المراكز المعتمدة', size: 'md' }), N = {}, now = '';
    function bad(e) { m.setBody(warn(esc(e.message)) + '<button type="button" data-c-home style="' + B2 + '">رجوع</button>'); }
    async function home() {
      now = ''; m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
      try {
        var R = await Promise.all([rpc('list'), branches()]), L = R[0] || []; N = {}; R[1].forEach(function (b) { N[b.key_name] = b.display_name; });
        var free = R[1].filter(function (b) { return !L.some(function (c) { return c.branch_key === b.key_name; }) && ['haleb', 'germany', 'china'].indexOf(b.key_name) < 0; });
        var T = await Promise.all(L.map(function (c) { return account(c.branch_key).catch(function () { return null; }); }));
        var O = L.map(function (c, k) { return { c: c, x: T[k], z: T[k] && T[k].st }; }).sort(function (a, b) { return ((b.z || {}).late || 0) - ((a.z || {}).late || 0) || ((b.z || {}).balance || 0) - ((a.z || {}).balance || 0); }), sum = function (f) { return O.reduce(function (s, o) { return s + (o.x ? cents(f(o)) : 0); }, 0) / 100; }, lateN = O.filter(function (o) { return o.z && o.z.late > 0; }).length, miss = O.filter(function (o) { return !o.x; }).length;
        m.setBody((L.length > 1 ? '<div data-c-sum style="border:2px solid #0f172a;border-radius:14px;padding:12px 14px;margin-bottom:12px;font-size:14.5px;font-weight:700"><div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>باقي عند المراكز كلّها</span><b dir="ltr">' + usd(sum(function (o) { return Math.max(0, o.z.balance); })) + '</b></div><div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>بضاعتنا عندهم</span><b dir="ltr">' + usd(sum(function (o) { return o.x.goods; })) + '</b></div>' + (lateN ? '<div role="alert" style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;color:#b91c1c;font-weight:800"><span>متأخّر أكتر من أسبوع (' + lateN + ')</span><b dir="ltr">' + usd(sum(function (o) { return o.z.late; })) + '</b></div>' : '') + (miss ? '<div style="color:#b91c1c">ما انجاب حساب ' + miss + '، فالمجموع ناقص</div>' : '') + '</div>' : '') + (O.map(function (o) { var c = o.c, z = o.z, due = !z ? 'ما انجاب الحساب' : Math.abs(z.balance) < 0.005 ? 'الحساب مسكّر' : (z.balance > 0 ? 'باقي عنده ' : 'باقي له ') + usd(Math.abs(z.balance)) + (z.late > 0 ? ' · متأخّر ' + usd(z.late) : ''); return '<button type="button" data-c-open="' + esc(c.branch_key) + '" style="' + B2 + ';width:100%;text-align:start;margin-bottom:8px">' + esc(N[c.branch_key] || c.branch_key) + (c.active ? '' : ' (موقّف)') + '<div style="font-size:13px;color:' + (z && z.late > 0 ? '#b91c1c' : '#5b6472') + '">' + due + '</div></button>'; }).join('') || '<p style="text-align:center;color:#5b6472;font-weight:700">ما في مراكز معتمدة لسّا</p>') +
          H('مركز جديد') + (free.length ? '<label for="cen-b" style="font-weight:800;font-size:14px">أيّ نقطة؟</label><select id="cen-b" style="' + IN + ';margin:4px 0 10px"><option value="">اختار</option>' + free.map(function (b) { return '<option value="' + esc(b.key_name) + '">' + esc(b.display_name) + '</option>'; }).join('') + '</select><button type="button" data-c-new style="' + B1 + '">خلّيها مركز معتمد</button>' : '') + '<p style="font-size:13px;color:#5b6472">إذا المركز مو بالقائمة، ضيفه أوّل كنقطة بيع جديدة.</p>');
      } catch (e) { bad(e); }
    }
    async function show(b) {
      now = b; m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
      try {
        var A = await account(b), U = A.unpriced || [], c = function (t, v) { return '<div style="background:#f8fafc;border-radius:12px;padding:10px;text-align:center"><div style="font-size:12.5px;font-weight:700;color:#5b6472">' + t + '</div><b dir="ltr" style="font-size:18px">' + v + '</b></div>'; };
        m.setBody('<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><button type="button" data-c-home style="' + B2 + '">رجوع</button><b style="font-size:17px">' + esc(N[b] || b) + '</b></div>' +
          stHtml(A.st) + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">' + c('مبيعاته', usd(A.net)) + c('ربحه', (A.profit < 0 ? '-' : '') + usd(Math.abs(A.profit))) + c('بضاعتنا عنده', usd(A.goods)) + '</div>' +
          (A.nolot || []).map(function (x) { return warn('في ' + Math.abs(x.qty) + ' قطعة انباعت بلا دفعة مسعّرة' + (x.priced ? ' (انحسبت على آخر سعر)' : ' (مو محسوبة)')); }).join('') +
          (A.diff || []).map(function (x) { return warn('«' + esc(x.name) + '»: بمخزونه ' + x.stock + '، وبحسابه ' + x.lots); }).join('') + (U.length ? '' : '<div data-c-plus></div>') +
          (U.length ? H('بضاعة بلا سعر (' + U.length + ')') + QF + U.map(function (x) { return '<div data-i="' + esc(x.item_id) + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b>' + esc(x.name) + '</b> ×' + x.qty + '<div style="font-size:13px;color:#5b6472">' + esc(x.transfer) + (x.received ? '' : ' · لسّا ما استلمها') + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><label style="font-size:13px;font-weight:800">سعرنا عليه $<input data-p type="number" min="0.01" step="0.01" inputmode="decimal" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">الاسترشادي $<input data-g type="number" min="0" step="0.01" inputmode="decimal" style="' + IN + '"></label></div></div>'; }).join('') + '<div data-c-err role="alert" style="color:#b91c1c;font-weight:800;min-height:20px"></div><button type="button" data-c-save style="' + B1 + ';width:100%">احفظ الأسعار</button>' : '') +
          (U.length ? '<div data-c-plus></div>' : '') + lotsHtml(A) + salesHtml(A) + H('الاشتراك الشهري') + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="font-size:13px;font-weight:800">القيمة $<input data-f-usd type="number" min="0" step="0.5" inputmode="decimal" value="' + (A.fee_usd == null ? '' : A.fee_usd) + '" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">يوم بالشهر (1 لـ28)<input data-f-day type="number" min="1" max="28" inputmode="numeric" value="' + (A.fee_day == null ? '' : A.fee_day) + '" style="' + IN + '"></label></div><div data-f-err role="alert" style="color:#b91c1c;font-weight:800;min-height:20px"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-c-fee style="' + B2 + '">احفظ الاشتراك</button><button type="button" data-c-act="' + (A.active ? '0' : '1') + '" style="' + B2 + '">' + (A.active ? 'وقّف بيع المركز' : 'رجّع بيع المركز') + '</button></div>');
        more(m, A, N[b] || b, true);
      } catch (e) { bad(e); }
    }
    m.body.addEventListener('click', async function (e) {
      if (quick(e, m.body, '[data-i]', '[data-p]', '[data-g]', function (d) { return d.dataset.i; }, function () { return unpricedRef(now, m.body); })) return;
      var t = e.target.closest('button'); if (!t || t.disabled) return;
      if (t.hasAttribute('data-c-home')) return home();
      if (t.dataset.cOpen) return show(t.dataset.cOpen);
      if (t.hasAttribute('data-c-new')) {
        var b = m.body.querySelector('#cen-b').value; if (!b) { m.body.querySelector('#cen-b').focus(); return; }
        if (!await global.GMTAsk.confirm('من هلّق «' + N[b] + '» بتبيع بسعرنا المكتوب بكلّ فاتورة، والباقي ربحها. البضاعة اللي عندها من قبل ما بتنباع إلّا إذا وصلتها بفاتورة نقل جديدة ومسعّرة.', { title: 'مركز معتمد', okText: 'خلّيها مركز', cancelText: 'رجوع' })) return;
        t.disabled = true; try { await rpc('save', { branch: b }); await show(b); } catch (er) { bad(er); } return;
      }
      if (t.hasAttribute('data-c-fee')) {
        var fu = m.body.querySelector('[data-f-usd]').value, fd = m.body.querySelector('[data-f-day]').value, fe = m.body.querySelector('[data-f-err]');
        if ((fu !== '' && !(Number(fu) >= 0)) || (Number(fu) > 0 && !(Number(fd) >= 1 && Number(fd) <= 28 && Number(fd) % 1 === 0))) { fe.textContent = 'اكتب القيمة، ويوم من 1 لـ28'; return; }
        t.disabled = true; try { await rpc('save', { branch: now, fee_usd: fu === '' ? null : Number(fu), fee_day: fd === '' ? null : Number(fd) }); await show(now); } catch (e3) { fe.textContent = e3.message; t.disabled = false; } return;
      }
      if (t.dataset.cAct) {
        var go = t.dataset.cAct === '1'; if (!await global.GMTAsk.confirm(go ? 'بيرجع المركز يبيع من نقطته.' : 'ما عاد يقدر يحفظ فاتورة بيع. حسابه وبضاعته بيضلّوا متل ما هنّي.', { title: go ? 'رجّع البيع' : 'وقّف البيع', okText: go ? 'رجّعه' : 'وقّفه', cancelText: 'رجوع' })) return;
        t.disabled = true; try { await rpc('save', { branch: now, active: go }); await show(now); } catch (e4) { bad(e4); } return;
      }
      if (t.hasAttribute('data-c-save')) {
        var E = m.body.querySelector('[data-c-err]'), I = []; E.textContent = '';
        m.body.querySelectorAll('[data-i]').forEach(function (d) { var p = d.querySelector('[data-p]').value, g = d.querySelector('[data-g]').value; if (p !== '' || g !== '') I.push({ item_id: d.dataset.i, price: Number(p), guide: g === '' ? null : Number(g), n: d.querySelector('b').textContent }); });
        if (!I.length) { E.textContent = 'اكتب سعر قطعة وحدة عالأقلّ'; return; }
        for (var k = 0; k < I.length; k++) { if (!(I[k].price > 0)) { E.textContent = 'اكتب سعرنا على «' + I[k].n + '»'; return; } if (I[k].guide != null && I[k].guide < I[k].price) { E.textContent = '«' + I[k].n + '»: الاسترشادي أقلّ من سعرنا'; return; } }
        t.disabled = true; try { await rpc('price', { branch: now, items: I.map(function (x) { return { item_id: x.item_id, price: x.price, guide: x.guide }; }) }); await show(now); } catch (er2) { E.textContent = er2.message; t.disabled = false; }
      }
    });
    await home();
    if (typeof start === 'string' && start) { if (m.body.querySelector('[data-c-open="' + start.replace(/[^\w-]/g, '') + '"]')) await show(start); else { var pick = m.body.querySelector('#cen-b'); if (pick) { pick.value = start; pick.focus(); } } }
  }

  global.GMTCenter = { allocate: allocate, split: split, giveBack: giveBack, load: load, on: on, apply: apply, base: base, check: check, sold: sold, guide: guide, account: account, list: function () { return rpc('list'); }, branches: branches, plus: plus, priceBy: priceBy, profit: profit, statement: statement, mine: mine, menu: menu, form: form, formCheck: formCheck, formSave: formSave, admin: admin };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.GMTCenter;
})(typeof window !== 'undefined' ? window : globalThis);
