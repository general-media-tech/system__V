/* ═══ gmt-center.js — حساب «المركز المعتمد» (CEN-Y01 · الدراسة docs/studies/CEN-Y01.md) ═══
   حساب بس: لا شبكة ولا كتابة ولا واجهة، ولسّا مو مربوط بأيّ صفحة (ناطر القاعدة).
   دفعة  lot  = { id, product_id, left, price, guide, at, serials:[…] }   price = سعرنا عالمركز بهالفاتورة
   استعمال use = { lot_id, product_id, qty, price }                        بينحفظ مع البيع وما بيتغيّر بعدين
   كلّ المبالغ بتنحسب بالسنت الصحيح ⇐ ما في كسور ضايعة، وما في جبر لفوق (الجبر كان بينقص من حقّنا). */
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

  /* حساب المركز: كلّ اللي إلنا − اللي وصل + الاشتراك. overdue = فواتير فات عليها أسبوع وما اندفع حقّنا منها (الدفعات بتسكّر الأقدم أوّل) */
  function account(o) {
    var day = 864e5, now = new Date(o.now || Date.now()).getTime(), back = 0, fees = 0, paid = 0, due = 0;
    (o.paid || []).forEach(function (p) { paid += cents(p.amount); }); (o.backs || []).forEach(function (b) { back += cents(b.due); }); (o.fees || []).forEach(function (f) { fees += cents(f.amount); });
    var S = (o.sales || []).map(function (x) { due += cents(x.due); return { no: x.no, at: x.at, c: cents(x.due) }; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
    var pool = paid + back, late = [];
    S.forEach(function (x) { var c = Math.min(pool, x.c); pool -= c; var rest = x.c - c; if (rest > 0 && now - new Date(x.at).getTime() > (o.days || 7) * day) late.push({ no: x.no, at: x.at, rest: rest / 100 }); });
    return { due: due / 100, back: back / 100, fees: fees / 100, paid: paid / 100, balance: (due + fees - back - paid) / 100, overdue: late };
  }

  global.GMTCenter = { allocate: allocate, split: split, giveBack: giveBack, account: account };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.GMTCenter;
})(typeof window !== 'undefined' ? window : globalThis);
