/* ═════════════════════════════════════════════════════════════════════
   gmt-jamiya.js — الجمعية (ACC-D04b · الدراسة docs/studies/ACC-D04.md · س1179)
   «ممكن انا ادخل جمعية. وعلي دفعات وبيطلعلي دفعات كمان لازم نزبطلها حسبان وخطة شاملة»
   دالّة صافية بس (بلا واجهة ولا كتابة) — الواجهة بـACC-D04c.

   الجمعية = دين بـgmt_manual_debts: person_name «جمعية: <الاسم>» · direction 'owed_to_me'
     · note فيها {"jam":{"members":N,"share":C,"cur":"USD","start":"YYYY-MM","day":25,"my_turn":k,"shares":1}}
     (المالك C2418: «في كل 25 بالشهر. دفع 50$» ⇒ القسط بيستحقّ يوم day من كلّ شهر، وبعده متأخّر)
   الأحداث (gmt_debt_events، إلحاق فقط):
     create  (owed_to_me) = قسط دفعته أنا  ⇒ مصاري طلعت (cashMoves بيعرفها أصلاً)
     payment (owed_to_me) = القبضة لمّا يطلع دوري ⇒ مصاري دخلت
     reverse = عكس حدث غلط · void على الدين = إبطال الجمعية كلّها
   القبضة مو ربح والقسط مو مصروف: الصافي (مدفوع − مقبوض) بالمركز المالي بس.
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  var PREFIX = 'جمعية:';
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function r2(v) { return Math.round(num(v) * 100) / 100; }
  function isJamiya(d) { return !!d && String(d.person_name || '').trim().indexOf(PREFIX) === 0; }
  function meta(d) {
    var n = d && d.note, o = null;
    if (n && typeof n === 'object') o = n.jam || null;
    else { var m = String(n || '').match(/\{[\s\S]*\}/); if (m) { try { o = (JSON.parse(m[0]) || {}).jam || null; } catch (_) { o = null; } } }
    if (!o) return null;
    var members = Math.max(1, Math.floor(num(o.members))), shares = Math.max(1, Math.floor(num(o.shares) || 1));
    return { members: members, share: r2(o.share), shares: shares, cur: o.cur || 'USD', start: String(o.start || ''), my_turn: Math.min(members, Math.max(1, Math.floor(num(o.my_turn) || 1))), every: o.every || 'month', day: Math.min(28, Math.max(1, Math.floor(num(o.day) || 28))) };
  }
  function addMonths(ym, k) {
    var m = String(ym).match(/^(\d{4})-(\d{2})/); if (!m) return '';
    var t = Number(m[1]) * 12 + Number(m[2]) - 1 + k;
    return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
  }
  /* d = صفّ الدين · evs = أحداثه · ref = 'YYYY-MM-DD' (اليوم افتراضياً) */
  function summary(d, evs, ref) {
    var M = meta(d); if (!M) return null;
    var today = String(ref || (typeof GMTClock !== 'undefined' ? GMTClock.today() : new Date().toISOString().slice(0, 10))).slice(0, 10); if (today.length === 7) today += '-01'; ref = today.slice(0, 7);
    var dd = String(M.day).padStart(2, '0');
    evs = (evs || []).filter(function (e) { return e && String(e.debt_id || d.id) === String(d.id); });
    var rev = {}; evs.forEach(function (e) { if (e.kind === 'reverse' && e.ref_event) rev[String(e.ref_event)] = 1; });
    var live = evs.filter(function (e) { return e.kind !== 'reverse' && !rev[String(e.id)]; });
    var paid = 0, got = 0;
    live.forEach(function (e) { if (e.kind === 'create') paid += num(e.amount); else if (e.kind === 'payment') got += num(e.amount); });
    var inst = r2(M.share * M.shares), total = r2(inst * M.members), pot = total;
    /* جدول الأقساط: القسط i (١..N) بشهر start+i−1 · المدفوع بيغطّي الأقدم أوّل */
    var left = r2(paid), sched = [], overdue = 0, due = 0;
    for (var i = 1; i <= M.members; i++) {
      var ym = addMonths(M.start, i - 1), dueOn, cover = Math.min(inst, Math.max(0, left)); left = r2(left - cover);
      var rest = r2(inst - cover), dueOn = ym ? ym + '-' + dd : '', st = rest <= 0.005 ? 'paid' : (dueOn && dueOn < today ? 'late' : (ym === ref ? 'due' : 'next'));
      if (st === 'late') overdue = r2(overdue + rest); if (st === 'due') due = r2(due + rest);
      sched.push({ n: i, month: ym, dueOn: dueOn, amount: inst, paid: r2(cover), rest: rest, state: st, payout: i === M.my_turn });
    }
    var voided = !!(d && d.voided);
    return {
      isJamiya: true, voided: voided, cur: M.cur, members: M.members, shares: M.shares, installment: inst, total: total,
      payoutMonth: addMonths(M.start, M.my_turn - 1), day: M.day,
      nextDue: (function () { for (var k = 0; k < sched.length; k++) if (sched[k].state !== 'paid') return sched[k].dueOn; return ''; })(), payoutAmount: pot, payoutTaken: got > 0.005,
      paid: r2(paid), received: r2(got),
      net: r2(paid - got),                       /* موجب ⇒ إلي عندهم · سالب ⇒ إلهم عندي */
      remainingToPay: r2(Math.max(0, total - paid)),
      overdue: overdue, dueNow: due, schedule: sched,
      done: !voided && paid >= total - 0.005 && got >= pot - 0.005
    };
  }
  g.GMTJamiya = { PREFIX: PREFIX, isJamiya: isJamiya, meta: meta, summary: summary, _addMonths: addMonths };
})(typeof window !== 'undefined' ? window : globalThis);
