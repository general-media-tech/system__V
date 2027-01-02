/* ═══════════════════════════════════════════════════════════════════════════
   gmt-deposits.js — GMTDeposits «الودائع بربح شهري» (ACC-D03 · المركز المالي F4 · seq A1179 · A1183–A1187 · 2246)
   «المصاري يلي الناس بتعطيني ياهن … بشتغل فيهن وبعطيهن عليهن مربح بنسبة ممكن تتغيّر»
   «له معي 4000$ لكن الـ2300 هيه يلي بتنمو فقط» · «الأرباح اللي بتتجمّع ما بتاخد مربح — فقط المربح عالإيداع الأصلي»

   القواعد (قرارات المالك §٨ب — ملزمة):
     • الوديعة التزام علينا: مو رأس مال ولا إيراد · ردّ الأصل بينقص الالتزام بس (مو مصروف) · الربح = كلفة تمويل.
     • الربح الشهري = النسبة السارية × الأصل القائم فقط. الأرباح المتراكمة ما بتربح أبداً.
     • السحب من الأرباح أوّلاً ثمّ من الأصل (وبينختار) · سحب الأصل بينقّص قاعدة الربح من تاريخه.
   النموذج: gmt_deposits (الرأس: مين · يوم الاستحقاق) + gmt_deposit_events (إلحاق فقط) — tools/sql/b1571_acc_deposits.sql.
     كلّ الأرقام من calc() وحدها (بطاقة · كشف · ميزانية · تذكير). بالسنت الصحيح (BigInt) والتقريب مرّة وحدة لكلّ دورة.
   الدورة = من يوم الاستحقاق ليوم الاستحقاق (٢٩–٣١ بالشهر القصير = آخر يوم). نصّ الدورة بينحسب بالأيّام (افتراض موثّق — docs/studies/ACC-D03.md ⑧).
   الصندوق: حركة gmt_fin_moves وحدة لكلّ حدث مال (ref = dep:<الحدث>) ⇐ centralCash بيقراها لحاله · ما بتلمس مصاريف ولا ربح.
   الجدول مو موجود (404) ⇐ كلّ شي مخفي بهدوء وولا رقم بيتغيّر.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTDeposits) return;
  var doc = g.document, NEAR = 3;

  /* ═════════ النواة الصرفة (بلا DOM ولا شبكة) ═════════ */
  function cents(v) { var n = Number(v); return isFinite(n) ? Math.round(n * 100 + (n < 0 ? -1e-6 : 1e-6)) : 0; }
  function usd(c) { return c / 100; }
  function dayNo(s) { var p = String(s).slice(0, 10).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function dayStr(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }   /* m = 1..12 */
  function dueOf(y, m, payDay) {                                                /* يوم ٣١ بشباط ⇐ ٢٨/٢٩ — وبآذار بيرجع ٣١ (ما بينجرف) */
    y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1;
    return dayStr(Date.UTC(y, m - 1, Math.min(payDay, lastDay(y, m))) / 864e5);
  }
  function byAt(a, b) { return String(a.at).localeCompare(String(b.at)) || String(a.created_at || '').localeCompare(String(b.created_at || '')); }
  function revMap(evs) { var r = {}; (evs || []).forEach(function (e) { if (e.kind === 'reverse' && e.ref_event) r[String(e.ref_event)] = e; }); return r; }
  function at10(e) { return String(e.at || '').slice(0, 10); }

  /* الجدول الزمني: الأصل · النسبة · طريقة الصرف — بأيّ يوم */
  function timeline(evs) {
    var R = revMap(evs), L = (evs || []).filter(function (e) { return e.kind !== 'reverse' && !R[String(e.id)]; }).sort(byAt);
    var pick = function (k) { return L.filter(function (e) { return e.kind === k; }); };
    var cap = L.filter(function (e) { return e.kind === 'deposit' || e.kind === 'withdraw'; }).map(function (e) { return { at: at10(e), c: (e.kind === 'deposit' ? 1 : -1) * cents(e.amount) }; });
    var rates = pick('rate').map(function (e) { return { at: at10(e), v: Math.round(Number(e.rate_pct) * 1e4) }; });
    var modes = pick('mode').map(function (e) { return { at: at10(e), v: e.payout_mode }; });
    var lastOf = function (list, d, def) { var v = def; list.forEach(function (x) { if (x.at <= d) v = x.v; }); return v; };
    var deps = pick('deposit');
    return {
      R: R, live: L, cap: cap, rates: rates, modes: modes, start: deps.length ? at10(deps[0]) : null,
      principalAt: function (d) { return cap.reduce(function (s, x) { return x.at <= d ? s + x.c : s; }, 0); },
      rateAt: function (d) { return lastOf(rates, d, 0); },
      modeAt: function (d) { return lastOf(modes, d, (modes[0] || {}).v || 'accumulate'); }
    };
  }
  /* ربح المدّة [from, to) من دورة طولها full يوم: مجموع (الأصل × النسبة × الأيّام) ثمّ تقريب واحد لأقرب سنت */
  function earn(T, from, to, full) {
    var a = dayNo(from), b = dayNo(to), cuts = [a, b];
    if (b <= a) return { c: 0, parts: [] };
    T.cap.concat(T.rates).forEach(function (x) { var n = dayNo(x.at); if (n > a && n < b && cuts.indexOf(n) < 0) cuts.push(n); });
    cuts.sort(function (x, y) { return x - y; });
    var sum = BigInt(0), parts = [];
    for (var i = 0; i < cuts.length - 1; i++) {
      var d = dayStr(cuts[i]), P = Math.max(0, T.principalAt(d)), r = T.rateAt(d), days = cuts[i + 1] - cuts[i];
      sum += BigInt(P) * BigInt(r) * BigInt(days);
      var last = parts[parts.length - 1];
      if (last && last._p === P && last._r === r) { last.days += days; last.to = dayStr(cuts[i + 1]); }
      else parts.push({ from: d, to: dayStr(cuts[i + 1]), days: days, principal: usd(P), rate: r / 1e4, _p: P, _r: r });
    }
    var den = BigInt(full) * BigInt(1000000);   /* النسبة ×10⁴ ÷ 100% */
    return { c: Number((sum * BigInt(2) + den) / (den * BigInt(2))), parts: parts.map(function (p) { return { from: p.from, to: p.to, days: p.days, of: full, principal: p.principal, rate: p.rate }; }) };
  }
  /* حالة وديعة وحدة بتاريخ today — المصدر الوحيد لكلّ رقم */
  function calc(dep, evs, today) {
    evs = (evs || []).filter(function (e) { return String(e.deposit_id) === String(dep.id); });
    var T = timeline(evs), S = { dep: dep, events: evs, start: T.start, cycles: [], plan: [], dues: [], next: null, principal: 0, profit: 0, total: 0, accrued: 0, opening: 0, paid: 0, rate: 0, mode: 'accumulate', status: 'incomplete' };
    var sumK = function (k) { return T.live.filter(function (e) { return e.kind === k && at10(e) <= today; }).reduce(function (s, e) { return s + cents(e.amount); }, 0); };
    var opening = sumK('profit_open'), paid = sumK('pay_profit'), accrued = 0;
    /* آخر صفّ لكلّ دورة (أعلى rev_no) */
    var posted = {}; evs.forEach(function (e) { if (e.kind === 'accrue') { var k = e.period_key; if (!posted[k] || Number(e.rev_no || 0) > Number(posted[k].rev_no || 0)) posted[k] = e; } });
    /* آخر مرّة تغيّر فيها شي بيأثّر عالحساب — الاستحقاق المكتوب ما بيتصحّح إلا إذا انسجّل بعده تغيير بتاريخ قديم */
    var byId = {}; evs.forEach(function (e) { byId[String(e.id)] = e; });
    var isTerm = function (e) { return !!e && (e.kind === 'deposit' || e.kind === 'withdraw' || e.kind === 'rate'); };
    var touched = evs.reduce(function (m, e) { var t = isTerm(e) || (e.kind === 'reverse' && isTerm(byId[String(e.ref_event)])); return t && String(e.created_at || '') > m ? String(e.created_at || '') : m; }, '');
    var stale = function (p) { return touched >= String(p.created_at || ''); };
    var push = function (c) { S.cycles.push(c); accrued += c.c; if (c.act) S.plan.push(c); };
    var seen = {}, pd = Number(dep.pay_day) || (T.start ? +T.start.slice(8, 10) : 1);
    if (T.start) {
      var y = +T.start.slice(0, 4), m = +T.start.slice(5, 7), from, due, i;
      for (i = 0; i < 1200; i++, m++) {
        due = dueOf(y, m, pd); if (due <= T.start) continue;
        from = dueOf(y, m - 1, pd);
        var full = dayNo(due) - dayNo(from), a = from < T.start ? T.start : from;
        if (due > today) {
          var ex = earn(T, a, due, full), so = today > a ? earn(T, a, today, full) : { c: 0 };
          S.next = { due: due, from: a, amount: usd(ex.c), earned: usd(Math.min(so.c, ex.c)), mode: T.modeAt(due), days: dayNo(due) - dayNo(today), parts: ex.parts };
          break;
        }
        var key = due.slice(0, 7), E = earn(T, a, due, full), P = posted[key], c = { key: key, from: a, due: due, c: E.c, parts: E.parts, mode: T.modeAt(due), row: P || null };
        seen[key] = 1;
        if (P && T.R[String(P.id)]) { c.c = 0; c.skipped = true; }                               /* المالك عكس استحقاق هالدورة ⇐ ما بيرجع لحاله */
        else if (P) { if (cents(P.amount) !== E.c && stale(P)) { c.act = 'fix'; c.old = cents(P.amount); c.rev = Number(P.rev_no || 0) + 1; } else c.c = cents(P.amount); }
        else if (E.c > 0) { c.act = 'post'; c.rev = 0; }
        push(c);
      }
    }
    /* استحقاق مكتوب لدورة ما عادت موجودة (انعكس الإيداع الأوّل مثلاً) */
    Object.keys(posted).forEach(function (k) {
      var P = posted[k]; if (seen[k] || T.R[String(P.id)] || at10(P) > today || !cents(P.amount)) return;
      var st = stale(P); push({ key: k, from: String(P.period_from || P.at).slice(0, 10), due: at10(P), c: st ? 0 : cents(P.amount), old: cents(P.amount), rev: Number(P.rev_no || 0) + 1, act: st ? 'fix' : null, parts: [], mode: T.modeAt(at10(P)), row: P });
    });
    /* المدفوع بيسكّر أوّلاً دورات «يُصرف شهرياً» (الأقدم فالأقدم) والباقي من المتراكم */
    var pool = paid;
    S.cycles.forEach(function (c) {
      c.amount = usd(c.c); if (c.mode !== 'monthly' || !(c.c > 0)) return;
      var use = Math.min(pool, c.c); pool -= use; c.left = usd(c.c - use);
      if (c.c - use > 0) S.dues.push({ key: c.key, due: c.due, amount: usd(c.c - use), late: c.due < today });
    });
    var pr = T.principalAt(today), pf = opening + accrued - paid;
    S.principal = usd(pr); S.opening = usd(opening); S.accrued = usd(accrued); S.paid = usd(paid); S.profit = usd(pf); S.total = usd(pr + pf);
    S.dueNow = usd(S.dues.reduce(function (s, d) { return s + cents(d.amount); }, 0));
    S.rate = T.rateAt(today) / 1e4; S.mode = T.modeAt(today); S.T = T;
    var ever = evs.some(function (e) { return e.kind === 'deposit'; });
    S.status = !ever ? 'incomplete' : (pr || pf || (S.next && S.next.amount > 0)) ? 'open' : !T.start ? 'void' : 'closed';
    return S;
  }
  /* الأصل ما بينزل تحت الصفر بأيّ يوم (سحب بتاريخ قديم · عكس إيداع انسحب منه) */
  function principalGap(evs) {
    var T = timeline(evs), run = 0, bad = null;
    T.cap.slice().sort(function (a, b) { return a.at.localeCompare(b.at) || b.c - a.c; }).forEach(function (x) { run += x.c; if (run < 0 && !bad) bad = { at: x.at, short: usd(-run) }; });
    return bad;
  }
  /* تقسيم السحب: auto = الأرباح أوّلاً ثمّ الأصل */
  function split(S, amount, src) {
    var a = cents(amount), pf = Math.max(0, cents(S.profit)), pr = Math.max(0, cents(S.principal));
    if (!(a > 0)) return { error: 'اكتب مبلغ أكبر من صفر' };
    if (src === 'profit') return a > pf ? { error: 'أرباحه المتراكمة ' + money(usd(pf)) + ' بس' } : { profit: usd(a), principal: 0 };
    if (src === 'principal') return a > pr ? { error: 'الأصل ' + money(usd(pr)) + ' بس' } : { profit: 0, principal: usd(a) };
    if (a > pf + pr) return { error: 'كلّ شي إله معك ' + money(usd(pf + pr)) + ' بس' };
    var p = Math.min(a, pf); return { profit: usd(p), principal: usd(a - p) };
  }
  /* صفوف الاستحقاق الناقصة/المتصحّحة (المفتاح الفريد بالقاعدة: وديعة + دورة + رقم التصحيح) */
  function accrualRows(S) {
    return S.plan.map(function (c) {
      return { deposit_id: S.dep.id, kind: 'accrue', amount: usd(c.c), at: c.due, period_key: c.key, period_from: c.from, rev_no: c.rev,
               note: c.act === 'fix' ? 'تصحيح — انسجّل تغيير بتاريخ قبل هالاستحقاق' : null, before: c.act === 'fix' ? { amount: usd(c.old) } : null, after: { parts: c.parts } };
    });
  }
  /* حركات الصندوق المتوقَّعة لحدث: «من جيبي» = ضخّ مالك ⇐ ثمّ دفع من الصندوق (صافي الصندوق صفر — نفس دفعات المورّد) */
  function movesOf(ev, dep) {
    if (!ev.cash_box || !(cents(ev.amount) > 0)) return [];
    var lbl = { deposit: 'وديعة من ' + dep.person_name, pay_profit: 'ربح وديعة لـ' + dep.person_name, withdraw: 'ردّ من أصل وديعة ' + dep.person_name }[ev.kind]; if (!lbl) return [];
    var base = { amount: usd(cents(ev.amount)), box: 'admin', at: at10(ev), voided: false };
    var out = [Object.assign({ kind: ev.kind === 'deposit' ? 'other_in' : 'other_out', party: dep.person_name, note: '🏦 ' + lbl, ref: 'dep:' + ev.id }, base)];
    if (ev.cash_box === 'owner') out.unshift(Object.assign({ kind: 'owner_in', party: null, note: 'ضخّ ل' + lbl + ' (من جيب المالك)', ref: 'dep-own:' + ev.id }, base));
    return out;
  }
  /* مطابقة: كلّ حدث مال ساري إله حركة صندوق وحدة · والمعكوس ما إله */
  function movesDiff(deps, evs, moves) {
    var want = {}, have = {}, R = revMap(evs), byDep = {};
    (deps || []).forEach(function (d) { byDep[String(d.id)] = d; });
    (evs || []).forEach(function (e) { var d = byDep[String(e.deposit_id)]; if (d && !R[String(e.id)]) movesOf(e, d).forEach(function (m) { want[m.ref] = m; }); });
    (moves || []).forEach(function (m) { if (m && !m.voided && /^dep(-own)?:/.test(String(m.ref || ''))) have[m.ref] = m; });
    return { add: Object.keys(want).filter(function (k) { return !have[k]; }).map(function (k) { return want[k]; }), drop: Object.keys(have).filter(function (k) { return !want[k]; }) };
  }
  /* مستحقّات قريبة: ربح «يُصرف شهرياً» (متأخّر · اليوم · خلال ٣ أيّام) + ديون إلها موعد */
  function dueRows(states, debts, today, near) {
    near = near == null ? NEAR : near; var out = [], lim = dayStr(dayNo(today) + near);
    (states || []).forEach(function (S) {
      if (S.status !== 'open') return;
      S.dues.forEach(function (d) { out.push({ type: 'deposit', id: S.dep.id, key: S.dep.id + '|' + d.key, name: S.dep.person_name, amount: d.amount, due: d.due }); });
      if (S.next && S.next.mode === 'monthly' && S.next.amount > 0 && S.next.due <= lim) out.push({ type: 'deposit', id: S.dep.id, key: S.dep.id + '|' + S.next.due.slice(0, 7), name: S.dep.person_name, amount: S.next.amount, due: S.next.due, soon: true });
    });
    (debts || []).forEach(function (d) {
      if (!d || d.voided || !d.due_date) return; var due = String(d.due_date).slice(0, 10), rem = d.remaining != null ? Number(d.remaining) : (d.settled ? 0 : Number(d.amount));
      if (!(rem > 0.005) || due > lim) return;
      out.push({ type: 'debt', id: d.id, key: 'debt|' + d.id, name: d.person_name || '—', amount: rem, due: due, dir: d.direction, src: d.src || 'manual', ref: d.ref || '' });
    });
    out.forEach(function (r) { r.days = dayNo(r.due) - dayNo(today); r.late = r.days < 0; });
    return out.sort(function (a, b) { return a.days - b.days || String(a.name).localeCompare(String(b.name)); });
  }
  function sumBy(list, f) { return usd(list.reduce(function (s, x) { return s + cents(f(x)); }, 0)); }
  function liabilityOf(states) {
    var L = states.filter(function (S) { return S.status === 'open'; });
    return { principal: sumBy(L, function (S) { return S.principal; }), profit: sumBy(L, function (S) { return S.profit; }), total: sumBy(L, function (S) { return S.total; }), n: L.length };
  }
  /* كلفة التمويل = الأرباح المستحقّة بالفترة (حسب تاريخ الاستحقاق) — مو المدفوعة · inRange(تاريخ) اختياري */
  function costOf(states, inRange) {
    var c = 0; states.forEach(function (S) { S.cycles.forEach(function (x) { if (!inRange || inRange(x.due)) c += x.c; }); }); return usd(c);
  }

  /* ═════════ الشبكة ═════════ */
  var DATA = { status: 'idle', deps: [], events: [], moves: [], states: [], syncErr: '' }, _loading = null, CTX = {};
  function today() { try { if (g.GMTClock && GMTClock.today) return GMTClock.today(); } catch (_) {} var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nowIso() { try { if (g.GMTClock && GMTClock.iso) return GMTClock.iso(); } catch (_) {} return new Date().toISOString(); }
  function uid() { return (g.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || 'admin'; } catch (_) { return 'admin'; } }
  function audit(action, dep, extra) { try { g.GMTAudit && GMTAudit.log(Object.assign({ action: action, entity: 'gmt_deposits', entityId: dep && dep.id, entityName: (dep && dep.person_name) || '' }, extra || {})); } catch (_) {} }
  async function req(method, path, body, prefer, probe) {
    var M = g.GMT_DB && g.GMT_DB.MAIN; if (!M || !M.url) throw new Error('إعدادات القاعدة غير محمّلة');
    var h = { apikey: M.key, Authorization: 'Bearer ' + M.key }; if (body != null) h['Content-Type'] = 'application/json'; if (prefer) h.Prefer = prefer;
    /* gmtMaybeMissing: 404 = الجدول لسّا ما انعمل (بانتظار موافقة المالك) ⇐ gmt-core ما بيسجّله خطأ حرج */
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store', gmtMaybeMissing: !!probe });
    if (probe && r.status === 404) return null;
    var t = await r.text();
    if (!r.ok) { var j = {}; try { j = JSON.parse(t); } catch (_) {} var e = new Error(j.message || ('HTTP ' + r.status)); e.status = r.status; e.code = j.code; throw e; }
    return t ? JSON.parse(t) : [];
  }
  async function all(path, probe) {
    var out = [], off = 0;
    for (;;) {
      var rows = await req('GET', path + '&limit=1000&offset=' + off, null, null, probe); if (rows === null) return null;
      if (!Array.isArray(rows)) throw new Error('ردّ غير متوقَّع من القاعدة');
      out = out.concat(rows); if (rows.length < 1000 || off > 60000) return out; off += 1000;
    }
  }
  function recalc() { var t = today(); DATA.states = DATA.deps.map(function (d) { return calc(d, DATA.events, t); }); }
  async function pull() {
    var deps = await all('gmt_deposits?select=*&order=created_at.desc,id.asc', true);
    if (deps === null) { DATA.status = 'missing'; DATA.deps = []; DATA.events = []; DATA.moves = []; DATA.states = []; return; }
    var evs = [], mv = [];
    if (deps.length) {
      var got = await Promise.all([all('gmt_deposit_events?select=*&order=created_at.asc,id.asc', true), all('gmt_fin_moves?select=id,kind,amount,at,ref,voided&ref=like.dep*&order=created_at.asc,id.asc')]);
      if (got[0] === null) { DATA.status = 'missing'; DATA.deps = []; DATA.states = []; return; }
      evs = got[0]; mv = got[1];
    }
    DATA.deps = deps; DATA.events = evs; DATA.moves = mv; DATA.status = 'ok'; recalc();
  }
  /* توليد الاستحقاقات الناقصة: مفتاح فريد + «تجاهل المكرّر» ⇐ مية مرّة أو جهازين = صفّ واحد. فشل الكتابة ما بيغيّر الأرقام (calc بيحسبها) */
  async function sync() {
    var rows = []; DATA.states.forEach(function (S) { rows = rows.concat(accrualRows(S)); });
    DATA.syncErr = ''; if (!rows.length) return 0;
    rows.forEach(function (r) { r.id = uid(); r.created_by = 'تلقائي'; });
    try {
      await req('POST', 'gmt_deposit_events?on_conflict=deposit_id,period_key,rev_no', rows, 'resolution=ignore-duplicates,return=minimal');
      audit('deposit_accrue', { id: rows.length === 1 ? rows[0].deposit_id : 'batch', person_name: '' }, { newValue: rows.length + ' استحقاق · ' + money(sumBy(rows, function (r) { return r.amount; })) });
      await pull(); return rows.length;
    } catch (e) { DATA.syncErr = e.message || String(e); return 0; }
  }
  /* load({sync:false}) = قراءة بس (التذكير من صفحات تانية) */
  function load(o) {
    if (DATA.status === 'missing') return Promise.resolve(DATA);   /* مو موجود ⇐ ما منعيد السؤال بنفس الصفحة */
    if (_loading) return _loading;
    _loading = (async function () {
      try { await pull(); if (DATA.status === 'ok' && !(o && o.sync === false)) await sync(); }
      catch (e) { DATA.status = 'error'; DATA.err = e.message || String(e); }
      finally { _loading = null; }
      return DATA;
    })();
    return _loading;
  }
  /* كتابة بمعرّفات ثابتة من النموذج: الردّ ضاع وانعادت المحاولة ⇐ منقرا بالمعرّف قبل ما نكتب ⇐ سجلّ واحد */
  async function putOnce(table, rows, retry) {
    var ids = 'id=in.(' + rows.map(function (r) { return r.id; }).join(',') + ')', there = function () { return req('GET', table + '?select=id&' + ids); };
    if (retry && (await there()).length === rows.length) return;
    try { await req('POST', table, rows, 'return=minimal'); }
    catch (e) { var n = 0; try { n = (await there()).length; } catch (_) {} if (n !== rows.length) throw e; }
  }
  async function putMoves(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i], live = function () { return req('GET', 'gmt_fin_moves?select=id&voided=is.false&ref=eq.' + encodeURIComponent(m.ref)); };
      if ((await live()).length) continue;
      try { await req('POST', 'gmt_fin_moves', Object.assign({ created_by: who() }, m), 'return=minimal'); }
      catch (e) { if (!(await live()).length) throw e; }
    }
  }
  async function dropMoves(refs, why) {
    for (var i = 0; i < refs.length; i++) await req('PATCH', 'gmt_fin_moves?voided=is.false&ref=eq.' + encodeURIComponent(refs[i]), { voided: true, voided_at: nowIso(), voided_by: who(), void_reason: why }, 'return=minimal');
  }
  /* created_at من ساعة القاعدة (default now()) — ترتيب «انسجّل بعد الاستحقاق؟» ما بيعتمد على ساعة الجهاز */
  function stamp(rows) { var w = who(); rows.forEach(function (r) { r.id = r.id || uid(); r.created_by = w; }); return rows; }
  /* بعد أيّ كتابة: حركة الصندوق ⇐ إعادة قراءة ⇐ الاستحقاقات ⇐ الصندوق والشاشة */
  async function finish(why) {
    var D = movesDiff(DATA.deps, DATA.events, DATA.moves), err = '';
    try { await dropMoves(D.drop, why || 'مطابقة الودائع'); await putMoves(D.add); } catch (e) { err = e.message || String(e); }
    if (_loading) await _loading;   /* قراءة بدأت قبل الكتابة ⇐ ما منكتفي فيها */
    await load();
    if (D.add.length || D.drop.length) { try { if (CTX.finChanged) await CTX.finChanged(); } catch (_) {} }
    if (err) toast('⚠️ العملية انحفظت بس حركة الصندوق ما انكتبت (' + err + ') — اضغط «كمّل حركة الصندوق» ببطاقة الودائع', 'err');
    paint(); return !err;
  }
  async function writeEvents(dep, rows, retry) { await putOnce('gmt_deposit_events', rows, retry); await pull(); }

  /* ═════════ الواجهة ═════════ */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(v) { var c = cents(v); return (c < 0 ? '−' : '') + (Math.abs(c) / 100).toFixed(2) + '$'; }
  function bd(v) { return '<bdi dir="ltr">' + money(v) + '</bdi>'; }
  function pct(r) { return String(Math.round(Number(r) * 1e4) / 1e4) + '٪'; }
  function fmtD(s) { if (!s) return ''; var d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? String(s) : d.toLocaleDateString('ar-SY', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function toast(m, k) { try { (g.showToast || g.toast || function () {})(m, k); } catch (_) {} }
  function norm(s) { return g.GMTDebts && GMTDebts.normName ? GMTDebts.normName(s) : String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function errSay(e) { return g.GMTApiErr ? GMTApiErr.say(e) : (e.message || String(e)); }
  var MODE = { monthly: 'بينصرفله كلّ شهر', accumulate: 'بيتراكم عندك' };
  var KIND = { deposit: '➕ إيداع', profit_open: '📥 أرباح قديمة متراكمة', rate: '٪ نسبة الربح', mode: '🔁 طريقة الصرف', accrue: '📈 ربح دورة', pay_profit: '💵 أخد من أرباحه', withdraw: '➖ سحب من الأصل', reverse: '↩️ عكس' };
  var CSS = '.gdp{background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px;margin-bottom:14px;font-family:Cairo,sans-serif}' +
    '.gdp-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.gdp-h b{flex:1;min-width:150px;font-size:14px;font-weight:900}' +
    '.gdp-s{font-size:11.5px;color:#64748b;font-weight:700;line-height:1.7}' +
    '.gdp-b{border:0;border-radius:9px;padding:7px 11px;min-height:34px;font-family:Cairo,sans-serif;font-weight:800;font-size:12px;cursor:pointer;background:#f1f5f9;color:#0f172a}' +
    '.gdp-b.p{background:#0f172a;color:#fff}.gdp-b.g{background:#dcfce7;color:#15803d}.gdp-b.r{background:#fef2f2;color:#b91c1c}' +
    '.gdp-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin:10px 0}.gdp-k>div{border:1.5px solid #e2e8f0;background:#f8fafc;border-radius:12px;padding:8px;text-align:center}' +
    '.gdp-k b{display:block;font-size:17px;font-weight:900}.gdp-k span{font-size:10.5px;font-weight:800;color:#64748b}' +
    '.gdp-c{border:1px solid #e2e8f0;border-right:4px solid #334155;border-radius:12px;padding:10px 12px;margin-top:8px}' +
    '.gdp-r{display:flex;gap:8px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}' +
    '.gdp-a{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid #f1f5f9}' +
    '.gdp-w{background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;margin-top:8px;line-height:1.7}' +
    '.gdp-f label{display:block;font-size:11.5px;font-weight:800;color:#475569;margin:10px 0 4px}.gdp-f input,.gdp-f select{width:100%;box-sizing:border-box;border:2px solid #e2e8f0;border-radius:10px;padding:9px 12px;font-family:Cairo,sans-serif;font-size:14px;font-weight:700;background:#fff}' +
    '.gdp-f small{display:block;font-size:10.5px;color:#64748b;font-weight:700;margin-top:3px}' +
    '.gdp-what{background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:10px;padding:9px 11px;font-size:12.5px;font-weight:700;line-height:1.8;max-height:24vh;overflow:auto;margin-bottom:4px}' +
    '.gdp-e{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-bottom:1px dashed #e2e8f0;font-size:12px;font-weight:700}.gdp-e.x{opacity:.5;text-decoration:line-through}';
  function css() { if (!doc || doc.getElementById('gdp-css')) return; var s = doc.createElement('style'); s.id = 'gdp-css'; s.textContent = CSS; doc.head.appendChild(s); }

  var EL = null, DUE = null, Q = '', SHOW = 'open';
  function stateOf(id) { return DATA.states.find(function (S) { return String(S.dep.id) === String(id); }); }
  function dueText(days) { return days < 0 ? 'متأخّر ' + (-days) + ' يوم' : days === 0 ? 'اليوم' : days === 1 ? 'بكرا' : 'بعد ' + days + ' أيّام'; }

  function card(S) {
    var d = S.dep, id = esc(d.id);
    if (S.status === 'incomplete') return '<div class="gdp-c" data-dep="' + id + '" style="border-right-color:#ea580c"><b>' + esc(d.person_name) + '</b><div class="gdp-w">الاسم انحفظ بس الإيداع ما انكتب (انقطع النت؟). <button class="gdp-b" data-dep-finish="' + id + '">كمّل الإيداع</button></div></div>';
    var off = S.status !== 'open';
    return '<div class="gdp-c" data-dep="' + id + '"' + (off ? ' style="opacity:.65"' : '') + '><div class="gdp-r"><div style="flex:1;min-width:150px">' +
      '<div style="font-size:13.5px;font-weight:900">' + esc(d.person_name) + (window.GMTCustFile ? GMTCustFile.icon(d.phone, d.person_name) : '') + (d.phone ? ' <span class="gdp-s" dir="ltr">' + esc(d.phone) + '</span>' : '') + '</div>' +
      '<div class="gdp-s">' + pct(S.rate) + ' بالشهر · ' + MODE[S.mode] + ' · من ' + fmtD(S.start) + (d.note ? ' · ' + esc(d.note) : '') + '</div>' +
      (S.next && S.next.amount > 0 ? '<div class="gdp-s">الربح الجاي ' + bd(S.next.amount) + ' بـ' + fmtD(S.next.due) + (S.next.earned > 0 ? ' · ماشي لهلّق ' + bd(S.next.earned) : '') + '</div>' : '') +
      (S.dueNow > 0 ? '<div class="gdp-s" style="color:#b91c1c">لازم تدفعله ربح ' + bd(S.dueNow) + ' — من ' + fmtD(S.dues[0].due) + '</div>' : '') +
      '</div><div style="text-align:left"><div style="font-size:18px;font-weight:900" data-dep-total>' + bd(S.total) + '</div><div class="gdp-s">' + (off ? (S.status === 'void' ? 'معكوسة' : 'خالصة') : 'إله معك') + '</div></div></div>' +
      (off ? '' : '<div class="gdp-s" data-dep-parts>الأصل <b style="color:#0f172a">' + bd(S.principal) + '</b> (بيربح) + أرباح <b style="color:#0f172a">' + bd(S.profit) + '</b> (ما بتربح)' + (S.profit < 0 ? ' — دفعتله زيادة عن أرباحه' : '') + '</div>') +
      '<div class="gdp-a">' + (off ? '' : (S.profit > 0 ? '<button class="gdp-b g" data-dep-pay="' + id + '">دفع ربح</button>' : '') + '<button class="gdp-b" data-dep-out="' + id + '">سحب</button>') +
      '<button class="gdp-b" data-dep-stmt="' + id + '">كشف حسابه</button>' +
      '<details style="position:relative"><summary class="gdp-b" style="list-style:none">المزيد</summary><div style="position:absolute;inset-inline-end:0;top:110%;z-index:5;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:4px;min-width:170px;box-shadow:0 8px 24px rgba(2,6,23,.15)">' +
        '<button class="gdp-b" data-dep-more="' + id + '">إيداع زيادة</button><button class="gdp-b" data-dep-rate="' + id + '">تغيير النسبة</button><button class="gdp-b" data-dep-mode="' + id + '">تغيير طريقة الصرف</button><button class="gdp-b" data-dep-edit="' + id + '">تعديل الاسم والهاتف</button></div></details></div></div>';
  }
  function listed() {
    var q = norm(Q);
    return DATA.states.filter(function (S) { return (SHOW === 'all' || S.status === 'open' || S.status === 'incomplete') && (!q || norm([S.dep.person_name, S.dep.phone, S.dep.note, S.total].join(' ')).indexOf(q) >= 0); });
  }
  function cardsHTML() {
    var L = listed(), by = {}, order = [];
    L.forEach(function (S) { var k = norm(S.dep.person_name); if (!by[k]) { by[k] = []; order.push(k); } by[k].push(S); });
    return order.map(function (k) {
      var a = by[k], open = a.filter(function (S) { return S.status === 'open'; });
      /* نفس الشخص بأكتر من وديعة ⇐ «شو إله معي» المجموع أوّلاً */
      return (open.length > 1 ? '<div data-dep-person style="margin-top:10px;font-size:13px;font-weight:900">' + esc(a[0].dep.person_name) + ' — كلّ شي إله معك ' + bd(sumBy(open, function (S) { return S.total; })) + ' (' + open.length + ' ودائع)</div>' : '') + a.map(card).join('');
    }).join('') || '<div class="gdp-s" style="padding:10px 0">' + (DATA.states.length ? 'ما في وديعة بهالبحث' : 'ما في ودائع مسجّلة') + '</div>';
  }
  function paint() {
    paintDue(); if (!EL) return; css();
    if (DATA.status === 'missing' || DATA.status === 'idle') { EL.innerHTML = ''; return; }
    if (DATA.status === 'error') { EL.innerHTML = '<div class="gdp" data-dep-error><div class="gdp-w" style="margin:0">الودائع ما تحمّلت — مو يعني إنّها صفر. <button class="gdp-b" data-dep-retry>جرّب مرّة تانية</button></div></div>'; wire(EL); return; }
    var A = liabilityOf(DATA.states), ym = today().slice(0, 7), D = movesDiff(DATA.deps, DATA.events, DATA.moves), off = DATA.states.filter(function (S) { return S.status === 'closed' || S.status === 'void'; }).length;
    EL.innerHTML = '<div class="gdp" data-dep-card><div class="gdp-h"><b>🏦 ودائع بربح شهري</b><button class="gdp-b p" data-dep-new>+ وديعة جديدة</button></div>' +
      '<div class="gdp-s">مصاري ناس عم تشغّلها وإلها ربح كلّ شهر — دين عليك، مو ربح ولا رأس مال. الربح عالأصل بس، والأرباح المتراكمة ما بتربح. نصّ الشهر بينحسب بالأيّام.</div>' +
      (DATA.states.length ? '<div class="gdp-k"><div><span>كلّ شي إلن معك</span><b data-dep-sum-total>' + bd(A.total) + '</b><span>' + A.n + ' وديعة · برّا مجموع الديون تحت</span></div>' +
        '<div><span>الأصل (بيربح)</span><b data-dep-sum-principal>' + bd(A.principal) + '</b></div><div><span>أرباح (ما بتربح)</span><b data-dep-sum-profit>' + bd(A.profit) + '</b></div>' +
        '<div><span>كلفة التمويل هالشهر</span><b data-dep-sum-cost>' + bd(costOf(DATA.states, function (d) { return d.slice(0, 7) === ym; })) + '</b></div></div>' : '') +
      (D.add.length || D.drop.length ? '<div class="gdp-w" data-dep-fixbox>في ' + (D.add.length + D.drop.length) + ' حركة صندوق ناقصة أو زايدة من الودائع — رقم الصندوق مو كامل. <button class="gdp-b" data-dep-moves>كمّل حركة الصندوق</button></div>' : '') +
      (DATA.syncErr ? '<div class="gdp-w">استحقاقات جديدة ما انكتبت بالسجلّ (' + esc(DATA.syncErr) + ') — الأرقام هون محسوبة صح، وبتنكتب لحالها بالفتحة الجاية.</div>' : '') +
      (DATA.states.length > 5 || off ? '<div class="gdp-h" style="margin-top:8px"><input data-dep-q value="' + esc(Q) + '" placeholder="دوّر بالاسم أو الهاتف" style="flex:1;min-width:150px;border:1.5px solid #e2e8f0;border-radius:9px;padding:7px 10px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700">' +
        (off ? '<button class="gdp-b" data-dep-show>' + (SHOW === 'all' ? 'المفتوحة بس' : 'مع الخالصة (' + off + ')') + '</button>' : '') + '</div>' : '') +
      '<div data-dep-list>' + cardsHTML() + '</div>' +
      (DATA.states.length ? '<div class="gdp-h" style="margin-top:8px"><button class="gdp-b" data-dep-print>🖨️ طباعة</button><button class="gdp-b" data-dep-csv>⬇️ Excel</button></div>' : '') + '</div>';
    wire(EL);
  }
  function paintDue() {
    if (!DUE) return; css();
    var rows = dueRows(DATA.states, CTX.debts ? CTX.debts() : [], today());
    DUE.innerHTML = !rows.length ? '' : '<div class="gdp" data-due-card style="border-color:' + (rows.some(function (r) { return r.late; }) ? '#fecaca' : '#fed7aa') + '"><div class="gdp-h"><b>⏰ مستحقّات قريبة (' + rows.length + ')</b></div><div class="gdp-s">اللي فات موعده واللي جاي خلال ' + NEAR + ' أيّام.</div>' +
      rows.slice(0, 30).map(function (r) {
        return '<div class="gdp-e" data-due="' + esc(r.key) + '"><div style="flex:1;min-width:0">' + esc(r.name) + ' · ' + (r.type === 'deposit' ? 'ربح وديعة' : r.dir === 'owed_to_me' ? 'إلي عنده' : 'إلو عندي') + (r.ref ? ' <bdi dir="ltr">' + esc(r.ref) + '</bdi>' : '') + '<div class="gdp-s" style="color:' + (r.late ? '#b91c1c' : '#9a3412') + '">' + dueText(r.days) + ' · ' + fmtD(r.due) + '</div></div>' +
          '<b>' + bd(r.amount) + '</b><button class="gdp-b" data-due-go="' + esc(r.type + '|' + r.id) + '">' + (r.type === 'deposit' && !r.soon ? 'ادفع' : 'افتح') + '</button></div>';
      }).join('') + (rows.length > 30 ? '<div class="gdp-s">و' + (rows.length - 30) + ' غيرهن</div>' : '') + '</div>';
    wire(DUE);
  }
  function wire(el) {
    if (el.__gdp) return; el.__gdp = 1;
    el.addEventListener('input', function (e) { if (e.target.matches('[data-dep-q]')) { Q = e.target.value; var l = el.querySelector('[data-dep-list]'); if (l) l.innerHTML = cardsHTML(); } });
    el.addEventListener('click', function (e) { act(e).catch(function (er) { toast('تعذّر: ' + errSay(er), 'err'); }); });
  }
  async function act(e) {
    var t = e.target.closest('button'); if (!t) return;
    var v = function (a) { return t.getAttribute('data-dep-' + a); }, S;
    if (t.hasAttribute('data-due-go')) {
      var p = t.getAttribute('data-due-go').split('|');
      if (p[0] === 'deposit') { S = stateOf(p[1]); if (!S) { toast('ما لقيت الوديعة — حدّث الصفحة', 'warn'); return; } if (S.profit > 0) openOut(S.dep.id, 'profit'); else openStatement(S.dep.id); }
      else if (CTX.openDebt) CTX.openDebt(p.slice(1).join('|'));
      return;
    }
    if (t.hasAttribute('data-dep-new')) return openNew();
    if (t.hasAttribute('data-dep-retry')) { t.disabled = true; await load(); paint(); if (CTX.rerender) CTX.rerender(); return; }
    if (t.hasAttribute('data-dep-show')) { SHOW = SHOW === 'all' ? 'open' : 'all'; paint(); return; }
    if (t.hasAttribute('data-dep-print')) return printList();
    if (t.hasAttribute('data-dep-csv')) return csvList();
    if (t.hasAttribute('data-dep-moves')) { t.disabled = true; await pull(); if (await finish()) { toast('✅ حركة الصندوق صارت مطابقة', 'ok'); } return; }
    if (v('finish')) return openNew(stateOf(v('finish')).dep);
    if (v('pay')) return openOut(v('pay'), 'profit');
    if (v('out')) return openOut(v('out'), 'auto');
    if (v('more')) return openMore(v('more'));
    if (v('rate')) return openRate(v('rate'));
    if (v('mode')) return openMode(v('mode'));
    if (v('edit')) return openEdit(v('edit'));
    if (v('stmt')) return openStatement(v('stmt'));
  }

  /* ── نموذج واحد لكلّ العمليّات: حقول + «شو بيصير؟» حيّ + حفظ بمعرّفات ثابتة ── */
  function form(o) {
    css();
    if (!g.GMTModal) { toast('مكوّن النوافذ ما تحمّل — حدّث الصفحة', 'err'); return; }
    var dirty = false, tries = 0, busy = false;
    var M = GMTModal.open({ title: o.title, size: 'md', body: '<div class="gdp-f">' + (o.intro ? '<div class="gdp-s">' + o.intro + '</div>' : '') + o.fields.map(function (f) {
        var id = 'gdp-' + f.k, v = f.value == null ? '' : f.value;
        return '<div data-dep-fld="' + f.k + '"><label for="' + id + '">' + esc(f.label) + '</label>' + (f.options
          ? '<select id="' + id + '">' + f.options.map(function (x) { return '<option value="' + esc(x.v) + '"' + (String(x.v) === String(v) ? ' selected' : '') + '>' + esc(x.t) + '</option>'; }).join('') + '</select>'
          : '<input id="' + id + '" value="' + esc(v) + '" ' + (f.type === 'number' ? 'type="number" min="0" step="' + (f.step || '0.01') + '" inputmode="decimal" dir="ltr"' : 'type="' + (f.type || 'text') + '"') + (f.max ? ' max="' + f.max + '"' : '') + ' placeholder="' + esc(f.placeholder || '') + '" autocomplete="off">') + (f.hint ? '<small>' + esc(f.hint) + '</small>' : '') + '</div>';
      }).join('') + '</div>',
      /* «شو بيصير؟» بالتذييل الثابت ⇐ ظاهر جنب زرّ الحفظ عالموبايل كمان */
      footer: '<div style="flex:1 1 100%;min-width:0;font-family:Cairo,sans-serif"><div class="gdp-what" data-dep-what></div><div data-dep-err style="color:#b91c1c;font-weight:800;font-size:12.5px"></div></div><button type="button" class="gmt-modal-btn primary" data-dep-save style="flex:1">' + esc(o.ok) + '</button><button type="button" class="gmt-modal-btn ghost" data-dep-cancel>رجوع</button>',
      onBack: function (m) {
        if (busy) return true; if (!dirty || !g.GMTAsk) return false;
        GMTAsk.confirm('تطلع بلا حفظ؟ اللي كتبته بيروح.').then(function (y) { if (y) m.close('back'); }); return true;
      } });
    var q = function (s) { return M.el.querySelector(s); };
    var vals = function () { var x = {}; o.fields.forEach(function (f) { x[f.k] = String(q('#gdp-' + f.k).value || '').trim(); }); return x; };
    var ids = [uid(), uid(), uid(), uid(), uid()];
    var show = function () { var x = vals(); o.fields.forEach(function (f) { if (f.show) q('[data-dep-fld="' + f.k + '"]').style.display = f.show(x) ? '' : 'none'; }); var w = ''; try { w = o.what(x) || ''; } catch (_) {} q('[data-dep-what]').innerHTML = '<b>شو بيصير؟</b> ' + (w || 'عبّي الخانات وبقلّك.'); };
    M.el.addEventListener('input', function () { dirty = true; q('[data-dep-err]').textContent = ''; show(); });
    M.el.addEventListener('change', show);
    M.el.addEventListener('click', async function (e) {
      if (e.target.closest('[data-dep-cancel]')) { M.el._gmtClose(); return; }
      var b = e.target.closest('[data-dep-save]'); if (!b || busy) return;
      var x = vals(), fail = function (r) { q('[data-dep-err]').textContent = r.error; var i = r.field && q('#gdp-' + r.field); if (i) i.focus(); };
      var r = o.check(x); if (r && r.error) { fail(r); return; }
      busy = true; b.disabled = true; b.textContent = 'عم يحفظ…';
      try {
        if (!tries && DATA.status === 'ok') { await pull(); r = o.check(x); if (r && r.error) { fail(r); return; } }   /* جهاز تاني غيّر شي بهالوقت؟ */
        await o.save(x, ids, tries > 0); dirty = false; M.close('saved');
      } catch (er) { tries++; q('[data-dep-err]').textContent = 'ما انحفظ: ' + errSay(er) + ' — جرّب مرّة تانية'; }
      finally { busy = false; b.disabled = false; b.textContent = o.ok; }
    });
    show(); setTimeout(function () { var i = q(o.focus ? '#gdp-' + o.focus : '.gdp-f input'); if (i) i.focus(); }, 40);
    return M;
  }
  var OUT_OPTS = [{ v: 'admin', t: 'من صندوق الإدارة' }, { v: 'owner', t: 'من جيبي (بينحسب ضخّ منّي)' }, { v: '', t: 'لا — ما بيمسّ الصندوق (عملية قديمة أو مقاصّة)' }];
  var IN_OPTS = [{ v: '?', t: '— اختار —' }, { v: 'admin', t: 'نعم — دخل صندوق الإدارة' }, { v: '', t: 'لا — وديعة قديمة أو المال مو بالصندوق' }];
  function inText(box, a) { return box === 'admin' ? ' الصندوق بيزيد ' + bd(a) + '.' : box === '' ? ' الصندوق ما بيتغيّر.' : ''; }
  function outText(box, a) { return box === 'admin' ? ' الصندوق بينقص ' + bd(a) + '.' : box === 'owner' ? ' الصندوق ما بيتغيّر، وبينكتب ضخّ منّك ' + bd(a) + '.' : ' الصندوق ما بيتغيّر.'; }
  function dateErr(at, S) { if (!/^\d{4}-\d{2}-\d{2}$/.test(at)) return 'اختار التاريخ'; if (S && S.start && at < S.start) return 'التاريخ قبل أوّل إيداع (' + fmtD(S.start) + ')'; return ''; }
  function sim(S, add) { return calc(S.dep, S.events.concat(add.map(function (e, i) { return Object.assign({ id: 'sim' + i, deposit_id: S.dep.id, created_at: '9999' }, e); })), today()); }
  /* تغيير بتاريخ قديم ⇐ منقول شو بيتغيّر بالاستحقاقات اللي فاتت قبل ما ينحفظ */
  function pastText(S, N) {
    var d = usd(cents(N.accrued) - cents(S.accrued)); if (!d) return '';
    return ' <b>التاريخ قديم:</b> أرباحه اللي فاتت بتصير ' + bd(N.accrued) + ' بدل ' + bd(S.accrued) + ' (' + (d > 0 ? 'زيادة ' : 'نقص ') + bd(Math.abs(d)) + ').';
  }
  function boxShort(at, a) {
    var b = CTX.box ? CTX.box() : g.GMT_BOX; if (!b || typeof b.cash !== 'number' || (b.from && at < b.from)) return '';
    return cents(a) > cents(b.cash) ? 'الكاش الفعلي بالصندوق ' + money(b.cash) + ' بس — اختار «من جيبي» أو «لا»' : '';
  }

  function openNew(dep) {
    var t = today(), names = {};
    DATA.deps.forEach(function (d) { names[d.person_name] = 1; });
    var terms = function (x) { return [{ kind: 'deposit', amount: x.amount, at: x.at }, { kind: 'rate', rate_pct: x.rate, at: x.at }, { kind: 'mode', payout_mode: x.mode, at: x.at }].concat(cents(x.open) > 0 ? [{ kind: 'profit_open', amount: x.open, at: x.at }] : []); };
    form({ title: '🏦 وديعة جديدة', ok: 'حفظ الوديعة', focus: dep ? 'amount' : 'name',
      fields: [{ k: 'name', label: 'اسم المودِع *', value: dep ? dep.person_name : '' }, { k: 'phone', label: 'الهاتف (اختياري)', type: 'tel', value: dep ? dep.phone : '' },
        { k: 'amount', label: 'المبلغ $ * (الأصل اللي بيربح)', type: 'number', placeholder: '0.00' }, { k: 'rate', label: 'نسبة الربح بالشهر ٪ *', type: 'number', step: '0.0001', placeholder: 'مثلاً 7' },
        { k: 'at', label: 'تاريخ الاستلام', type: 'date', value: t, max: t }, { k: 'day', label: 'يوم الاستحقاق بالشهر (١–٣١)', type: 'number', step: '1', value: dep ? dep.pay_day : '', placeholder: 'نفس يوم الاستلام', hint: '٢٩ أو ٣٠ أو ٣١ بالشهر القصير = آخر يوم فيه. ما بيتغيّر بعد الحفظ.' },
        { k: 'mode', label: 'الربح', options: [{ v: 'monthly', t: 'بينصرفله كلّ شهر' }, { v: 'accumulate', t: 'بيتراكم عندي' }], value: 'monthly' },
        { k: 'cash', label: 'هل دخل المال الصندوق الآن؟ *', options: IN_OPTS, value: '?' },
        { k: 'open', label: 'أرباح قديمة متراكمة إله من قبل $ (اختياري)', type: 'number', placeholder: '0.00', hint: 'بس لوديعة قديمة: ما بتربح وما بتمسّ الصندوق.' }, { k: 'note', label: 'ملاحظة', value: dep ? dep.note : '' }],
      what: function (x) {
        if (!(cents(x.amount) > 0) || x.rate === '' || !x.at) return '';
        var S = calc({ id: 'new', pay_day: +x.day || +x.at.slice(8, 10) }, terms(x).map(function (e, i) { return Object.assign({ id: 'n' + i, deposit_id: 'new', created_at: '9' }, e); }), t);
        var dup = (CTX.debts ? CTX.debts() : []).filter(function (d) { return d && !d.voided && d.direction === 'i_owe' && (d.src || 'manual') === 'manual' && norm(d.person_name) === norm(x.name) && x.name; }).reduce(function (s, d) { return s + cents(d.remaining != null ? d.remaining : d.settled ? 0 : d.amount); }, 0);
        return 'بيصير إله معك ' + bd(S.total) + ' — دين عليك، مو ربح ولا رأس مال. الشهر الكامل بيعطيه ' + bd(usd(Math.round(cents(x.amount) * Number(x.rate) / 100))) + ' (' + pct(x.rate) + ' من الأصل بس).' +
          (S.next ? ' أوّل استحقاق جاي ' + fmtD(S.next.due) + ': ' + bd(S.next.amount) + '.' : '') + (S.accrued > 0 ? ' <b>التاريخ قديم:</b> بينحسبله ' + S.cycles.length + ' استحقاق فات = ' + bd(S.accrued) + '.' : '') + inText(x.cash, x.amount) +
          (dup > 0 ? '<br><b style="color:#b91c1c">انتبه:</b> مسجّل إله بالديون «إلو عندي» ' + bd(usd(dup)) + ' — إذا هي نفس المصاري رح تنحسب مرّتين.' : '');
      },
      check: function (x) {
        if (!x.name) return { error: 'اكتب اسم المودِع', field: 'name' };
        if (!(cents(x.amount) > 0)) return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' };
        if (x.rate === '' || !(Number(x.rate) >= 0 && Number(x.rate) <= 100)) return { error: 'النسبة بين 0 و100', field: 'rate' };
        var e = dateErr(x.at); if (e) return { error: e, field: 'at' }; if (x.at > t) return { error: 'التاريخ لسّا ما إجا', field: 'at' };
        if (x.day !== '' && !(/^\d+$/.test(x.day) && +x.day >= 1 && +x.day <= 31)) return { error: 'اليوم بين 1 و31', field: 'day' };
        if (x.cash === '?') return { error: 'جاوب: دخل المال الصندوق ولا لأ؟', field: 'cash' };
        if (Number(x.open) < 0) return { error: 'الأرباح القديمة ما بتكون سالبة', field: 'open' };
      },
      save: async function (x, ids, retry) {
        var D = dep || { id: ids[4], person_name: x.name, phone: x.phone || null, pay_day: +x.day || +x.at.slice(8, 10), note: x.note || null };
        if (!dep) { stamp([D]); await putOnce('gmt_deposits', [D], retry); }
        var rows = stamp(terms(x).map(function (e, i) { return Object.assign(blank(D), e, { id: ids[i] }); }));
        rows[0].cash_box = x.cash || null; rows.forEach(numbers);
        await writeEvents(D, rows, retry);
        audit('deposit_open', D, { newValue: money(x.amount) + ' · ' + pct(x.rate) + ' · ' + MODE[x.mode] + (x.cash ? ' · دخل الصندوق' : ' · بلا صندوق') });
        await finish(); toast('✅ انحفظت الوديعة — ' + money(x.amount), 'ok');
      } });
  }
  /* PostgREST: دفعة صفوف وحدة ⇐ نفس المفاتيح بكلّ صفّ */
  function blank(D) { return { deposit_id: D.id, kind: null, amount: 0, rate_pct: null, payout_mode: null, at: null, cash_box: null, ref_event: null, note: null, before: null, after: null }; }
  function numbers(r) { r.amount = usd(cents(r.amount)); if (r.rate_pct != null) r.rate_pct = Math.round(Number(r.rate_pct) * 1e4) / 1e4; }

  function openOut(id, src) {
    var S = stateOf(id), t = today(); if (!S) return; var cur = function () { return stateOf(id) || S; };
    var need = src === 'profit' ? (S.dueNow > 0 ? S.dueNow : S.profit) : '';
    var rows = function (x) { var p = split(cur(), x.amount, x.src); if (p.error) return p; return { p: p, rows: (p.profit ? [{ kind: 'pay_profit', amount: p.profit, at: x.at }] : []).concat(p.principal ? [{ kind: 'withdraw', amount: p.principal, at: x.at }] : []) }; };
    form({ title: (src === 'profit' ? '💵 دفع ربح — ' : '➖ سحب — ') + S.dep.person_name, ok: 'سجّل الدفعة', focus: 'amount', intro: 'إله معك ' + bd(S.total) + ': الأصل ' + bd(S.principal) + ' + أرباح ' + bd(S.profit),
      fields: [{ k: 'amount', label: 'المبلغ $ *', type: 'number', value: need ? cents(need) / 100 : '', placeholder: '0.00' }, { k: 'src', label: 'من شو بينسحب؟', options: [{ v: 'auto', t: 'من الأرباح أوّلاً، وبعدها من الأصل' }, { v: 'profit', t: 'من الأرباح بس' }, { v: 'principal', t: 'من الأصل بس' }], value: src === 'profit' ? 'profit' : 'auto' },
        { k: 'at', label: 'التاريخ', type: 'date', value: t, max: t }, { k: 'cash', label: 'من وين اندفعت؟', options: OUT_OPTS, value: 'admin' }, { k: 'note', label: 'ملاحظة (اختياري)' }],
      what: function (x) {
        if (!(cents(x.amount) > 0) || !x.at) return ''; var r = rows(x); if (r.error) return esc(r.error) + '.'; var C = cur(), N = sim(C, r.rows);
        return (r.p.profit ? 'من أرباحه ' + bd(r.p.profit) + '. ' : '') + (r.p.principal ? 'من الأصل ' + bd(r.p.principal) + ' — الأصل بيصير ' + bd(N.principal) + ' والربح من ' + fmtD(x.at) + ' وطالع عليه بس. ' : '') + 'بيضلّ إله معك ' + bd(N.total) + '.' + outText(x.cash, x.amount) + ' ما بينكتب مصروف.' +
          (r.p.principal && N.next && N.next.amount !== C.next.amount ? ' الربح الجاي ' + bd(N.next.amount) + ' بدل ' + bd(C.next.amount) + ' (بالأيّام).' : '') + pastText(C, N);
      },
      check: function (x) {
        var C = cur(), r = rows(x); if (r.error) return { error: r.error, field: 'amount' };
        var e = dateErr(x.at, C); if (e) return { error: e, field: 'at' }; if (x.at > t) return { error: 'التاريخ لسّا ما إجا', field: 'at' };
        var gap = principalGap(C.events.concat(r.rows.map(function (y, i) { return Object.assign({ id: 'c' + i }, y); }))); if (gap) return { error: 'بتاريخ ' + fmtD(gap.at) + ' الأصل ما كان بيكفّي (ناقص ' + money(gap.short) + ')', field: 'at' };
        if (x.cash === 'admin') { var b = boxShort(x.at, x.amount); if (b) return { error: b, field: 'cash' }; }
      },
      save: async function (x, ids, retry) {
        var C = cur(), r = rows(x), ev = stamp(r.rows.map(function (y, i) { return Object.assign(blank(C.dep), y, { id: ids[i], cash_box: x.cash || null, note: x.note || null, before: { principal: C.principal, profit: C.profit } }); }));
        ev.forEach(numbers); await writeEvents(C.dep, ev, retry);
        audit('deposit_out', C.dep, { oldValue: money(C.total), newValue: (r.p.profit ? 'أرباح ' + money(r.p.profit) + ' ' : '') + (r.p.principal ? 'أصل ' + money(r.p.principal) : ''), reason: x.note || '' });
        await finish(); toast('✅ انسجّلت — ' + money(x.amount), 'ok');
      } });
  }
  function openMore(id) {
    var S = stateOf(id), t = today(); if (!S) return; var cur = function () { return stateOf(id) || S; };
    form({ title: '➕ إيداع زيادة — ' + S.dep.person_name, ok: 'سجّل الإيداع', focus: 'amount',
      fields: [{ k: 'amount', label: 'المبلغ $ *', type: 'number', placeholder: '0.00' }, { k: 'at', label: 'تاريخ الاستلام', type: 'date', value: t, max: t }, { k: 'cash', label: 'هل دخل المال الصندوق الآن؟ *', options: IN_OPTS, value: '?' }, { k: 'note', label: 'ملاحظة (اختياري)' }],
      what: function (x) { if (!(cents(x.amount) > 0) || !x.at) return ''; var C = cur(), N = sim(C, [{ kind: 'deposit', amount: x.amount, at: x.at }]); return 'الأصل بيصير ' + bd(N.principal) + ' بدل ' + bd(C.principal) + '، والزيادة بتربح من ' + fmtD(x.at) + ' (بالأيّام).' + (N.next ? ' الربح الجاي ' + bd(N.next.amount) + '.' : '') + inText(x.cash, x.amount) + pastText(C, N); },
      check: function (x) {
        if (!(cents(x.amount) > 0)) return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' }; var e = dateErr(x.at, cur()); if (e) return { error: e, field: 'at' }; if (x.at > t) return { error: 'التاريخ لسّا ما إجا', field: 'at' };
        if (x.cash === '?') return { error: 'جاوب: دخل المال الصندوق ولا لأ؟', field: 'cash' };
      },
      save: async function (x, ids, retry) {
        var C = cur(), ev = stamp([Object.assign(blank(C.dep), { id: ids[0], kind: 'deposit', amount: x.amount, at: x.at, cash_box: x.cash || null, note: x.note || null, before: { principal: C.principal } })]);
        ev.forEach(numbers); await writeEvents(C.dep, ev, retry); audit('deposit_add', C.dep, { oldValue: money(C.principal), newValue: '+' + money(x.amount), reason: x.note || '' });
        await finish(); toast('✅ انسجّل الإيداع', 'ok');
      } });
  }
  function openTerm(id, k) {
    var S = stateOf(id), t = today(), isRate = k === 'rate'; if (!S) return; var cur = function () { return stateOf(id) || S; };
    var ev1 = function (x) { return isRate ? { kind: 'rate', rate_pct: x.v, at: x.at } : { kind: 'mode', payout_mode: x.v, at: x.at }; };
    form({ title: (isRate ? 'تغيير نسبة الربح — ' : 'تغيير طريقة الصرف — ') + S.dep.person_name, ok: 'حفظ التغيير', focus: 'v', intro: 'هلّق: ' + (isRate ? pct(S.rate) + ' بالشهر' : MODE[S.mode]),
      fields: [isRate ? { k: 'v', label: 'النسبة الجديدة بالشهر ٪ *', type: 'number', step: '0.0001', placeholder: 'مثلاً 5' } : { k: 'v', label: 'الربح', options: [{ v: 'monthly', t: 'بينصرفله كلّ شهر' }, { v: 'accumulate', t: 'بيتراكم عندي' }], value: S.mode === 'monthly' ? 'accumulate' : 'monthly' },
        { k: 'at', label: 'من تاريخ', type: 'date', value: t, hint: isRate ? 'قبله بالنسبة القديمة وبعده بالجديدة — بالأيّام.' : 'كلّ استحقاق بهالتاريخ أو بعده بيمشي عالطريقة الجديدة.' }, { k: 'note', label: 'ملاحظة (اختياري)' }],
      what: function (x) {
        if (x.v === '' || !x.at) return ''; var C = cur(), N = sim(C, [ev1(x)]);
        return isRate ? 'من ' + fmtD(x.at) + ' النسبة ' + pct(x.v) + ' بدل ' + pct(C.rate) + '.' + (N.next ? ' الربح الجاي (' + fmtD(N.next.due) + ') ' + bd(N.next.amount) + (N.next.amount !== C.next.amount ? ' بدل ' + bd(C.next.amount) : '') + '.' : '') + ' الأصل ما بيتغيّر.' + pastText(C, N)
                      : 'من ' + fmtD(x.at) + ' الربح ' + MODE[x.v] + '. الأرقام ما بتتغيّر، بس ' + (x.v === 'monthly' ? 'بيصير يذكّرك تدفعله كلّ شهر.' : 'ما عاد يذكّرك بالدفع — بينضاف لأرباحه المتراكمة.');
      },
      check: function (x) {
        if (isRate && (x.v === '' || !(Number(x.v) >= 0 && Number(x.v) <= 100))) return { error: 'النسبة بين 0 و100', field: 'v' };
        var C = cur(), e = dateErr(x.at, C); if (e) return { error: e, field: 'at' };
        if (isRate ? C.T.rateAt(x.at) === Math.round(Number(x.v) * 1e4) : C.T.modeAt(x.at) === x.v) return { error: 'هي نفسها هلّق — ما في شي يتغيّر', field: 'v' };
      },
      save: async function (x, ids, retry) {
        var C = cur(), ev = stamp([Object.assign(blank(C.dep), ev1(x), { id: ids[0], note: x.note || null, before: isRate ? { rate_pct: C.rate } : { payout_mode: C.mode } })]);
        ev.forEach(numbers); await writeEvents(C.dep, ev, retry); audit('deposit_' + k, C.dep, { oldValue: isRate ? pct(C.rate) : MODE[C.mode], newValue: (isRate ? pct(x.v) : MODE[x.v]) + ' من ' + x.at, reason: x.note || '' });
        await finish(); toast('✅ انحفظ التغيير', 'ok');
      } });
  }
  function openRate(id) { openTerm(id, 'rate'); }
  function openMode(id) { openTerm(id, 'mode'); }
  function openEdit(id) {
    var S = stateOf(id); if (!S) return; var d = S.dep;
    form({ title: 'تعديل بيانات المودِع', ok: 'حفظ التعديل', fields: [{ k: 'name', label: 'الاسم *', value: d.person_name }, { k: 'phone', label: 'الهاتف', type: 'tel', value: d.phone }, { k: 'note', label: 'ملاحظة', value: d.note }],
      what: function () { return 'بيتغيّر الاسم والهاتف والملاحظة بس — ولا رقم بيتغيّر.'; },
      check: function (x) { if (!x.name) return { error: 'الاسم فاضي', field: 'name' }; },
      save: async function (x) {
        var r = await req('PATCH', 'gmt_deposits?id=eq.' + encodeURIComponent(d.id), { person_name: x.name, phone: x.phone || null, note: x.note || null, updated_at: nowIso() }, 'return=representation');
        if (!r.length) throw new Error('التعديل ما وصل للقاعدة');
        audit('deposit_edit', d, { oldValue: [d.person_name, d.phone, d.note].join(' · '), newValue: [x.name, x.phone, x.note].join(' · ') }); await load(); paint(); toast('✅ انحفظ التعديل', 'ok');
      } });
  }

  /* ── الكشف ── */
  function statementRows(S) {
    var R = S.T.R, top = {}; S.events.forEach(function (e) { if (e.kind === 'accrue' && (!top[e.period_key] || Number(e.rev_no) > Number(top[e.period_key].rev_no))) top[e.period_key] = e; });
    var firstDep = S.events.filter(function (e) { return e.kind === 'deposit'; }).sort(byAt)[0];
    return S.events.slice().sort(function (a, b) { return -byAt(a, b); }).map(function (e) {
      var rv = R[String(e.id)], old = e.kind === 'accrue' && top[e.period_key] !== e, dead = !!rv || old, a = cents(e.amount), r = { e: e, dead: dead, principal: 0, profit: 0, title: KIND[e.kind] || e.kind, sub: [] };
      if (e.kind === 'deposit') { r.principal = a; if (e !== firstDep) r.title = '➕ إيداع زيادة'; } else if (e.kind === 'withdraw') r.principal = -a; else if (e.kind === 'pay_profit') r.profit = -a; else if (e.kind === 'accrue' || e.kind === 'profit_open') r.profit = a;
      if (e.kind === 'rate') r.title = 'نسبة الربح ' + pct(e.rate_pct) + ' بالشهر'; if (e.kind === 'mode') r.title = 'طريقة الصرف: ' + MODE[e.payout_mode];
      if (e.kind === 'accrue') { r.title = '📈 ربح دورة ' + fmtD(e.period_from) + ' ← ' + fmtD(e.at); ((e.after || {}).parts || []).forEach(function (p) { r.sub.push(money(p.principal) + ' × ' + pct(p.rate) + (p.days === p.of ? '' : ' × ' + p.days + ' من ' + p.of + ' يوم')); }); }
      if (e.kind === 'reverse') { var b = S.events.find(function (x) { return x.id === e.ref_event; }); r.title = '↩️ عكس: ' + (b ? KIND[b.kind] + (cents(b.amount) ? ' ' + money(b.amount) : '') : ''); }
      if (e.cash_box) r.sub.push(e.cash_box === 'owner' ? 'من جيب المالك' : 'صندوق الإدارة'); if (e.note) r.sub.push(e.note);
      if (rv) r.sub.push('انعكس: ' + (rv.note || '')); else if (old) r.sub.push('تصحّح بصفّ أحدث');
      r.canRev = !dead && e.kind !== 'reverse'; r.canBack = !!rv && e.kind === 'accrue' && !old;
      return r;
    });
  }
  function openStatement(id) {
    var S = stateOf(id); if (!S) return; css(); if (!g.GMTModal) { toast('مكوّن النوافذ ما تحمّل — حدّث الصفحة', 'err'); return; }
    var body = function () {
      var C = stateOf(id) || S, rows = statementRows(C);
      return '<div data-dep-stmt-body style="font-family:Cairo,sans-serif"><div style="text-align:center;padding:6px 0"><div class="gdp-s">شو إله معي</div><div style="font-size:28px;font-weight:900" data-stmt-total>' + bd(C.total) + '</div></div>' +
        '<div class="gdp-k"><div><span>الأصل (بيربح ' + pct(C.rate) + ')</span><b data-stmt-principal>' + bd(C.principal) + '</b></div><div><span>أرباح متراكمة (ما بتربح)</span><b data-stmt-profit>' + bd(C.profit) + '</b></div><div><span>كلّ أرباحه</span><b>' + bd(usd(cents(C.accrued) + cents(C.opening))) + '</b></div><div><span>أخد منها</span><b>' + bd(C.paid) + '</b></div></div>' +
        (C.next && C.next.amount > 0 ? '<div class="gdp-s">الدورة الماشية: ' + fmtD(C.next.from) + ' ← ' + fmtD(C.next.due) + ' · ماشي لهلّق ' + bd(C.next.earned) + ' من ' + bd(C.next.amount) + ' (مو محسوبة بالمجموع لحدّ ما تستحقّ)</div>' : '') +
        '<div class="gdp-h" style="margin:8px 0"><button class="gdp-b" data-st-print>🖨️ طباعة الكشف</button><button class="gdp-b" data-st-csv>⬇️ Excel</button></div>' +
        '<div style="font-size:13px;font-weight:900">كلّ الحركات — الأحدث فوق</div>' +
        rows.map(function (r) { return '<div class="gdp-e' + (r.dead ? ' x' : '') + '" data-ev="' + esc(r.e.id) + '" data-ev-kind="' + esc(r.e.kind) + '"><div style="flex:1;min-width:0"><b>' + fmtD(r.e.at) + '</b> · ' + esc(r.title) + (r.sub.length ? '<div class="gdp-s">' + r.sub.map(esc).join(' · ') + '</div>' : '') + '<div class="gdp-s" style="font-size:10px">' + esc(r.e.created_by || '') + '</div></div>' +
          (r.principal ? '<span>أصل ' + bd(usd(r.principal)) + '</span>' : r.profit ? '<span>ربح ' + bd(usd(r.profit)) + '</span>' : '') +
          (r.canRev ? '<button class="gdp-b r" data-st-rev="' + esc(r.e.id) + '" style="min-height:28px;padding:3px 9px;font-size:11px">عكس</button>' : r.canBack ? '<button class="gdp-b" data-st-back="' + esc(r.e.id) + '" style="min-height:28px;padding:3px 9px;font-size:11px;text-decoration:none">رجّعه</button>' : '') + '</div>'; }).join('') + '</div>';
    };
    var M = GMTModal.open({ id: 'gdp-stmt', title: '🏦 ' + S.dep.person_name + ' — كشف وديعة', size: 'lg', body: body(), footer: [{ text: 'رجوع', kind: 'ghost' }] });
    M.el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var C = stateOf(id) || S;
      if (b.hasAttribute('data-st-print')) return printStatement(C);
      if (b.hasAttribute('data-st-csv')) return csvStatement(C);
      if (b.hasAttribute('data-st-rev')) return openReverse(id, b.getAttribute('data-st-rev'), function () { M.setBody(body()); });
      if (b.hasAttribute('data-st-back')) return openBack(id, b.getAttribute('data-st-back'), function () { M.setBody(body()); });
    });
  }
  function reverseErr(C, ev) {
    if (C.T.R[String(ev.id)]) return 'هالحركة معكوسة من قبل';
    if ((ev.kind === 'rate' && C.T.rates.length < 2) || (ev.kind === 'mode' && C.T.modes.length < 2)) return 'هي الوحيدة للوديعة — غيّرها من «المزيد» بدل ما تعكسها';
    var gap = principalGap(C.events.concat([{ id: 'rv', kind: 'reverse', ref_event: ev.id }])); if (gap) return 'ما بينعكس: انسحب من هالمبلغ بـ' + fmtD(gap.at) + ' — اعكس السحب أوّل';
    return '';
  }
  function openReverse(id, evId, done) {
    var S = stateOf(id), ev = S && S.events.find(function (e) { return String(e.id) === String(evId); }); if (!ev) { toast('ما لقيت الحركة — حدّث الصفحة', 'warn'); return; }
    var cur = function () { return stateOf(id) || S; };
    form({ title: '↩️ عكس — ' + S.dep.person_name, ok: 'اعكس الحركة', intro: esc(KIND[ev.kind]) + (cents(ev.amount) ? ' ' + bd(ev.amount) : '') + ' · ' + fmtD(ev.at), fields: [{ k: 'why', label: 'ليش؟ (إجباري)' }],
      what: function () {
        var C = cur(), er = reverseErr(C, ev); if (er) return esc(er) + '.'; var N = sim(C, [{ kind: 'reverse', ref_event: ev.id }]);
        return 'الحركة بتضلّ بالسجلّ وبينكتب فوقها «عكس». إله معك بيصير ' + bd(N.total) + ' بدل ' + bd(C.total) + '.' + (ev.cash_box ? ' حركة الصندوق تبعها بتنلغى.' : '') + (ev.kind === 'accrue' ? ' ربح هالدورة ما بيرجع لحاله — إلا إذا كبست «رجّعه».' : pastText(C, N));
      },
      check: function (x) { var er = reverseErr(cur(), ev); if (er) return { error: er }; if (!x.why) return { error: 'اكتب السبب', field: 'why' }; },
      save: async function (x, ids, retry) {
        var C = cur(), row = stamp([Object.assign(blank(C.dep), { id: ids[0], kind: 'reverse', amount: ev.amount, at: today(), ref_event: ev.id, note: x.why, before: { principal: C.principal, profit: C.profit } })]);
        row.forEach(numbers); await writeEvents(C.dep, row, retry); audit('deposit_reverse', C.dep, { oldValue: KIND[ev.kind] + ' ' + money(ev.amount) + ' ' + at10(ev), reason: x.why });
        await finish('عكس: ' + x.why); toast('✅ انعكست', 'ok'); if (done) done();
      } });
  }
  /* استحقاق انعكس بالغلط ⇐ صفّ جديد برقم تصحيح أعلى */
  async function openBack(id, evId, done) {
    var S = stateOf(id), ev = S && S.events.find(function (e) { return String(e.id) === String(evId); }), c = S && S.cycles.find(function (x) { return x.skipped && x.key === ev.period_key; }); if (!c) return;
    var amt = c.parts.length ? earnedOf(S, c) : 0;
    if (!await GMTAsk.confirm('ترجّع ربح دورة ' + fmtD(c.due) + ' = ' + money(amt) + '؟')) return;
    var row = stamp([Object.assign(blank(S.dep), { kind: 'accrue', amount: amt, at: c.due, note: 'رجع بعد العكس', after: { parts: c.parts } })])[0]; row.period_key = c.key; row.period_from = c.from; row.rev_no = Number(ev.rev_no || 0) + 1;
    try { await putOnce('gmt_deposit_events', [row]); await pull(); audit('deposit_accrue_back', S.dep, { newValue: money(amt) + ' · ' + c.key }); await finish(); toast('✅ رجع ربح الدورة', 'ok'); if (done) done(); } catch (e) { toast('ما انحفظ: ' + errSay(e), 'err'); }
  }
  function earnedOf(S, c) { var f = (c.parts[0] || {}).of || 1; return usd(earn(S.T, c.from, c.due, f).c); }

  /* ── طباعة وتصدير ── */
  function printWin(title, html) {
    if (!g.GMTPrintOpen) { toast('مكوّن الطباعة ما انحمّل — حدّث الصفحة', 'err'); return; }
    g.GMTPrintOpen('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;padding:16px}table{border-collapse:collapse;width:100%;font-size:12px}td,th{border:1px solid #cbd5e1;padding:5px;text-align:right}th{background:#f1f5f9}h2{margin:0 0 6px}.x{text-decoration:line-through;color:#94a3b8}</style></head><body><h2>' + esc(title) + '</h2><div style="font-size:11px;color:#64748b;margin-bottom:10px">' + fmtD(today()) + '</div>' + html + '</body></html>', { say: function (m) { toast(m, 'err'); } });   /* (PRT-D01d) */
  }
  function statementHTML(S) {
    return '<p><b>إله معنا: ' + bd(S.total) + '</b> = الأصل ' + bd(S.principal) + ' (بيربح ' + pct(S.rate) + ' بالشهر) + أرباح متراكمة ' + bd(S.profit) + ' (ما بتربح)</p><table><tr><th>التاريخ</th><th>الحركة</th><th>الأصل</th><th>الأرباح</th><th>تفصيل</th></tr>' +
      statementRows(S).map(function (r) { return '<tr' + (r.dead ? ' class="x"' : '') + '><td>' + fmtD(r.e.at) + '</td><td>' + esc(r.title) + '</td><td>' + (r.principal ? bd(usd(r.principal)) : '') + '</td><td>' + (r.profit ? bd(usd(r.profit)) : '') + '</td><td>' + r.sub.map(esc).join(' · ') + '</td></tr>'; }).join('') + '</table>';
  }
  function printStatement(S) { printWin('كشف وديعة — ' + S.dep.person_name, statementHTML(S)); }
  function printList() {
    printWin('الودائع بربح شهري', '<table><tr><th>المودِع</th><th>من تاريخ</th><th>النسبة</th><th>الصرف</th><th>الأصل</th><th>الأرباح</th><th>إله معنا</th><th>الاستحقاق الجاي</th></tr>' + listed().map(function (S) { return '<tr><td>' + esc(S.dep.person_name) + '</td><td>' + fmtD(S.start) + '</td><td>' + pct(S.rate) + '</td><td>' + MODE[S.mode] + '</td><td>' + bd(S.principal) + '</td><td>' + bd(S.profit) + '</td><td><b>' + bd(S.total) + '</b></td><td>' + (S.next ? fmtD(S.next.due) + ' · ' + bd(S.next.amount) : '') + '</td></tr>'; }).join('') + '</table>');
  }
  function csv(name, lines) {
    var q = function (s) { s = String(s == null ? '' : s); if (/^[=+@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.map(function (l) { return l.map(q).join(','); }).join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = name + '_' + today() + '.csv'; doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }
  function csvList() { csv('ودائع', [['المودِع', 'الهاتف', 'من تاريخ', 'النسبة %', 'الصرف', 'الأصل', 'الأرباح', 'المجموع', 'الاستحقاق الجاي', 'مبلغه']].concat(listed().map(function (S) { return [S.dep.person_name, S.dep.phone, S.start, S.rate, MODE[S.mode], S.principal, S.profit, S.total, S.next ? S.next.due : '', S.next ? S.next.amount : '']; }))); }
  function csvStatement(S) { csv('كشف_وديعة_' + S.dep.person_name, [['التاريخ', 'الحركة', 'الأصل', 'الأرباح', 'تفصيل', 'ساري؟']].concat(statementRows(S).map(function (r) { return [at10(r.e), r.title, r.principal ? usd(r.principal) : '', r.profit ? usd(r.profit) : '', r.sub.join(' · '), r.dead ? 'لا' : 'نعم']; }))); }

  g.GMTDeposits = {
    /* النواة */ calc: calc, split: split, principalGap: principalGap, accrualRows: accrualRows, movesOf: movesOf, movesDiff: movesDiff, dueRows: dueRows, dueOf: dueOf, costOf: costOf, liabilityOf: liabilityOf,
    /* الشبكة */ load: load, status: function () { return DATA.status; }, states: function () { return DATA.states; }, init: function (c) { CTX = c || {}; },
    /* للقرّاء: null = ما في ودائع (ولا رقم بيتغيّر) · {error} = ما تحمّلت (مو صفر) */
    liability: function () { if (DATA.status === 'error') return { error: true }; if (DATA.status !== 'ok' || !DATA.states.some(function (S) { return S.status === 'open' || S.cycles.length; })) return null; return liabilityOf(DATA.states); },
    cost: function (inRange) { return DATA.status === 'ok' ? costOf(DATA.states, inRange) : 0; },
    dueCount: async function () { await load({ sync: false }); if (DATA.status === 'error') return { err: DATA.err || 'تعذّرت القراءة' }; return { n: dueRows(DATA.states, [], today()).length }; },
    /* الواجهة */ mount: function (el, dueEl) { EL = el; DUE = dueEl; paint(); }, repaint: paint, openNew: openNew, openStatement: openStatement
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTDeposits;
})(typeof window !== 'undefined' ? window : globalThis);
