/* ═══════════════════════════════════════════════════════════════════════════
   gmt-subs.js — الاشتراكات والمصاريف المتكرّرة (ACC-D05 · المالك س1179 «اشتراكات بدفعها انا مثلا لانستغرام … بيكونو من دفعاتي الخاصة»)
   بلا جدول جديد:
     • القائمة = مفتاح واحد بـgmt_settings (KEY · JSON بإصدار v). الكتابة: قراءة طازجة ⇐ تعديل البند المطلوب بس ⇐ حفظ مشروط بـupdated_at
       (جهاز تاني حفظ بالنصّ ⇒ منعيد من نسخته — ما حدا بيمسح تعديل حدا).
     • الاستحقاق محسوب مو مخزَّن: غير المدفوع تذكير بس — ما بيمسّ الصندوق ولا الربح ولا المستحقّ.
     • الدفعة = مصروف واحد لكلّ دورة بـgmt_expenses: علامة [SUB:<id>:<YYYY-MM>] · nature=subscription · معرّف حتميّ من (الاشتراك، الدورة، عدد الملغى قبله)
       ⇒ ضغطتين أو جهازين = نفس المعرّف = صفّ واحد · ودورة انلغت دفعتها بتاخد معرّف جديد وبتندفع من جديد.
     • «من جيبي» = نفس آليّة F1ب (GMTPoPay.srcApply · ref=exp:<id>): ضخّ + مصروف ⇒ الصندوق صافيه صفر والمستحقّ للمالك بيزيد.
   GMTSubs.open() · paintCard(el) · schedule/dueOf/priceAt/totals (صرفة) · dueNow() لـgmt-notify
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSubs) return;
  var KEY = 'acc_subscriptions', VER = 1, SOON = 3;
  var TAG = /\[SUB:([\w-]+):(\d{4}-\d{2})\]/;
  var POCKET = 'الدافع: من جيبي';   /* نيّة الدفع — بلا صيغة «من: جيب» حتى الدفتر يعدّ الضخّ المربوط وحده */
  var num = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  var r2 = function (n) { return Math.round(num(n) * 100) / 100; };
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nowIso() { try { if (g.GMTClock) return GMTClock.iso(); } catch (_) {} return new Date().toISOString(); }
  function today() { try { if (g.GMTClock) return GMTClock.today(); } catch (_) {} var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || 'الإدارة'; } catch (_) { return 'الإدارة'; } }
  /* (ACC-Y01② · seq 3197) اشتراك باليورو: السعر بيضلّ يورو، والدفعة بتنكتب بالدولار على سعر يومها. السعر المقترح = سعر السوق (gmt-eurusd.js) */
  var EUR = 0, CUR = { syp: 'syp', eur: 'eur', usd: 'usd' }, _eurP = null;
  function eurLoad() {
    if (g.GMTEurUsd) return g.GMTEurUsd.market().then(function (m) { return m && m.rate > 0 ? m : g.GMTEurUsd.load(); }).then(function (m) { EUR = num(m && m.rate); return EUR; }).catch(function () { return EUR; });
    if (!g.document) return Promise.resolve(EUR);
    return (_eurP || (_eurP = new Promise(function (ok) { var x = document.createElement('script'); x.src = 'gmt-eurusd.js?v=20261215b1522'; x.onload = function () { ok(1); }; x.onerror = function () { _eurP = null; x.remove(); ok(0); }; document.head.appendChild(x); }))).then(function (k) { return k && g.GMTEurUsd ? eurLoad() : EUR; });
  }
  function rate() { try { if (g.GMTFx && GMTFx.rate) return num(GMTFx.rate()); } catch (_) {} return num(g.GMT_DEFAULT_RATE) || 140; }

  /* ═════ حساب صافٍ (بلا شبكة) ═════ */
  function lastDay(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(); }
  function dueOf(s, ym) { return ym + '-' + p2(Math.min(Math.max(1, Math.round(num(s.day)) || 1), lastDay(ym))); }   /* ٣١ بشهر قصير = آخر يوم */
  function addM(ym, n) { var t = (+ym.slice(0, 4)) * 12 + (+ym.slice(5, 7)) - 1 + n; return Math.floor(t / 12) + '-' + p2(t % 12 + 1); }
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function stateAt(s, day) {   /* الحالة بيوم معيّن: آخر تغيير قبله أو فيه */
    var st = 'active'; (s.states || []).forEach(function (x) { if (x && String(x.at) <= day) st = x.state; }); return st;
  }
  /* السعر الساري لدورة: آخر سعر «من دورة» ≤ هي */
  function priceAt(s, ym) {
    var L = (s.prices || []).slice().sort(function (a, b) { return String(a.from).localeCompare(String(b.from)); }), out = L[0] || { amount: 0, currency: 'usd' };
    L.forEach(function (x) { if (String(x.from) <= ym) out = x; });
    return { amount: num(out.amount), currency: CUR[out.currency] || 'usd' };
  }
  function firstPeriod(s) { var ym = String(s.start).slice(0, 7), step = s.cycle === 'year' ? 12 : 1; return dueOf(s, ym) < String(s.start).slice(0, 10) ? addM(ym, step) : ym; }
  /* الدورات غير المدفوعة: كلّ اللي حان موعدها + أوّل جاية. pays = { ym: {live, voided} } */
  function schedule(s, pays, day) {
    var out = [], step = s.cycle === 'year' ? 12 : 1, ym = firstPeriod(s), k = 0; pays = pays || {};
    for (; k < 1200; k++, ym = addM(ym, step)) {
      var due = dueOf(s, ym), left = days(day, due), future = left > 0;
      if (future && stateAt(s, '9999-12-31') !== 'active') break;
      var skipped = (s.skips || {})[ym], paid = pays[ym] && pays[ym].live;
      if (!paid && !skipped && (future || stateAt(s, due) === 'active'))
        out.push({ ym: ym, due: due, left: left, state: left < 0 ? 'late' : left === 0 ? 'due' : 'next', remind: left <= SOON, price: priceAt(s, ym) });
      if (future && !paid && !skipped) break;
      if (left > 800) break;
    }
    return out;
  }
  function usd(p) { if (p.currency === 'eur') return num(p.amount) * (num(p.rate) || EUR); return p.currency === 'syp' ? num(p.amount) / (num(p.rate) || rate()) : num(p.amount); }
  function rowUsd(e) { return g.GMTLedger ? GMTLedger.usd(e) : (e.currency === 'usd' ? num(e.amount) : num(e.amount) / (num(e.exchange_rate) || rate())); }
  function parsePays(rows) {
    var M = {};
    (rows || []).forEach(function (e) {
      var m = TAG.exec(String((e && e.note) || '')); if (!m) return;
      var x = (M[m[1]] = M[m[1]] || {}), y = (x[m[2]] = x[m[2]] || { live: null, voided: [] });
      if (e.voided) y.voided.push(e); else y.live = y.live || e;
    });
    return M;
  }
  function view(doc, pays, day) {
    return (doc.items || []).map(function (s) {
      var P = pays[s.id] || {}, sch = schedule(s, P, day), st = stateAt(s, '9999-12-31');
      return { s: s, pays: P, sched: sch, state: st, now: sch.filter(function (x) { return x.state !== 'next'; }), next: sch.filter(function (x) { return x.state === 'next'; })[0] || null, first: sch[0] || null };
    }).sort(function (a, b) {   /* الأقرب فوق · المتوقّف والملغى تحت */
      var o = { active: 0, paused: 1, cancelled: 2 }, oa = a.now.length ? 0 : o[a.state], ob = b.now.length ? 0 : o[b.state];
      return oa - ob || String((a.first || {}).due || '9').localeCompare(String((b.first || {}).due || '9')) || String(a.s.name).localeCompare(String(b.s.name));
    });
  }
  function totals(V, day) {
    var T = { noEur: 0, monthly: 0, year: 0, nowN: 0, nowUsd: 0, lateN: 0, soonN: 0 }, y = String(day).slice(0, 4), ymNow = String(day).slice(0, 7);
    V.forEach(function (v) {
      if (v.state === 'active') { var pr = priceAt(v.s, v.next ? v.next.ym : ymNow); if (pr.currency === 'eur' && !EUR) T.noEur++; T.monthly += usd(pr) / (v.s.cycle === 'year' ? 12 : 1); }
      Object.keys(v.pays).forEach(function (k) { var e = v.pays[k].live; if (e && String(g.GMTLedger ? GMTLedger.localYMD(e.created_at) : e.created_at).slice(0, 4) === y) T.year += rowUsd(e); });
      v.now.forEach(function (x) { T.nowN++; T.nowUsd += usd(x.price); if (x.state === 'late') T.lateN++; });
      if (v.next && v.next.remind) T.soonN++;
    });
    T.monthly = r2(T.monthly); T.year = r2(T.year); T.nowUsd = r2(T.nowUsd); return T;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/اشتراك|subscription/g, ' ').replace(/[^0-9a-zء-ي]+/g, ' ').trim(); }
  /* مصروف حديث ممكن يكون نفس الدفعة: نفس الاسم، أو اشتراك بنفس المبلغ تقريباً (±٥٪) — غير دفعات هالاشتراك نفسه */
  function similar(rows, s, amountUsd, day) {
    var n = norm(s.name), win = s.cycle === 'year' ? 330 : 25;
    return (rows || []).filter(function (e) {
      if (!e || e.voided) return false;
      var m = TAG.exec(String(e.note || '')); if (m && m[1] === s.id) return false;
      if (Math.abs(days(String(e.created_at).slice(0, 10), day)) > win) return false;
      if (n.length > 1 && (' ' + norm((e.title || '') + ' ' + (e.note || '')) + ' ').indexOf(' ' + n + ' ') >= 0) return true;
      if (m) return false;   /* دفعة اشتراك تاني معروف — نفس المبلغ صدفة */
      var a = Math.abs(rowUsd(e)); if (!(amountUsd > 0) || Math.abs(a - amountUsd) > amountUsd * 0.05 + 0.005) return false;
      return !!(g.GMTLedger && GMTLedger.classify(e).nature === 'subscription');
    });
  }

  /* ═════ القاعدة ═════ */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.GMT_CONFIG && g.GMT_CONFIG.SUPABASE_URL) return { url: g.GMT_CONFIG.SUPABASE_URL, key: g.GMT_CONFIG.SUPABASE_ANON_KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    var t = await r.text(); if (!r.ok) throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 220) : ''));
    return t ? JSON.parse(t) : null;
  }
  var q = encodeURIComponent;
  function say(e) { try { if (g.GMTApiErr && GMTApiErr.say) return GMTApiErr.say(e); } catch (_) {} return (e && e.message) || String(e); }
  function toast(m, t) { if (typeof g.showToast === 'function') g.showToast(m, t || 'ok'); else if (g.GMTAsk) GMTAsk.alert(m); }
  function audit(o) { try { g.GMTAudit && GMTAudit.log(o); } catch (_) {} }
  async function readDoc() {
    var rows = await req('GET', 'gmt_settings?key=eq.' + KEY + '&select=value,updated_at'), row = (rows || [])[0] || null, doc = { v: VER, items: [] };
    if (row && row.value) {
      try { doc = JSON.parse(row.value); } catch (_) { throw new Error('قائمة الاشتراكات المحفوظة ما عم تنقرا — ما رح نكتب فوقها'); }
      if (num(doc.v) > VER) throw new Error('القائمة محفوظة بنسخة أحدث — حدّث الصفحة');
      if (!Array.isArray(doc.items)) doc.items = [];
    }
    return { row: row, doc: doc };
  }
  /* تعديل آمن بين الأجهزة: fn(doc) بتلمس البند المطلوب بس — والحفظ بيمشي بس إذا ما حدا غيّر القائمة من وقت القراءة */
  async function mutate(fn) {
    for (var n = 0; n < 6; n++) {
      var R = await readDoc(), out = fn(R.doc), at = nowIso(), old = R.row && R.row.updated_at, saved;
      if (old && Date.parse(at) <= Date.parse(old)) at = new Date(Date.parse(old) + 1).toISOString();
      R.doc.v = VER; var row = { value: JSON.stringify(R.doc), updated_at: at };
      if (!R.row) saved = await req('POST', 'gmt_settings?on_conflict=key', Object.assign({ key: KEY }, row), 'resolution=ignore-duplicates,return=representation');
      else saved = await req('PATCH', 'gmt_settings?key=eq.' + KEY + '&updated_at=' + (old ? 'eq.' + q(old) : 'is.null'), row, 'return=representation');
      if (saved && saved.length) return { doc: R.doc, out: out };
    }
    throw new Error('في جهاز تاني عم يعدّل القائمة هلّق — جرّب كمان مرّة');
  }
  function find(doc, id) { var s = (doc.items || []).filter(function (x) { return x.id === id; })[0]; if (!s) throw new Error('الاشتراك مو موجود بالقائمة — حدّث الشاشة'); return s; }
  function logIt(s, what, why) { (s.log = s.log || []).push({ at: nowIso(), by: who(), what: what, why: why || undefined }); if (s.log.length > 200) s.log = s.log.slice(-200); }
  function newId() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function money(p) { if (p.currency === 'eur') return num(p.amount).toFixed(2) + '€'; return p.currency === 'syp' ? Math.round(num(p.amount)).toLocaleString('en-US') + ' ل.س' : num(p.amount).toFixed(2) + '$'; }

  async function addSub(v) {
    var s = { id: newId(), name: v.name, cycle: v.cycle, day: v.day, start: v.start, payer: v.payer, states: [], skips: {}, log: [], created_at: nowIso() };
    s.prices = [{ from: firstPeriod(s), amount: v.amount, currency: v.currency }]; logIt(s, 'انضاف: ' + money(v) + (v.cycle === 'year' ? ' بالسنة' : ' بالشهر'));
    await mutate(function (doc) { if (!doc.items.some(function (x) { return x.id === s.id; })) doc.items.push(s); });
    audit({ action: 'sub_add', entity: 'gmt_settings', entityId: s.id, entityName: s.name, newValue: money(v) + ' · ' + s.cycle });
    return s;
  }
  /* تغيير السعر من الدورة الجاية بس: اللي حان موعدها (مدفوعة أو لأ) بتضلّ بسعرها */
  function nextFrom(s, day) { var ym = firstPeriod(s), step = s.cycle === 'year' ? 12 : 1, i = 0; while (dueOf(s, ym) <= day && i++ < 1200) ym = addM(ym, step); return ym; }
  async function editSub(id, v, canCycle) {
    var ch = [];
    await mutate(function (doc) {
      var s = find(doc, id), day = today(); ch = [];
      var set = function (k, lbl, val) { if (val != null && String(s[k]) !== String(val)) { ch.push(lbl + ': ' + s[k] + ' ⇐ ' + val); s[k] = val; } };
      set('name', 'الاسم', v.name); set('payer', 'الدافع', v.payer);
      if (canCycle) { set('cycle', 'الدورة', v.cycle); set('start', 'البداية', v.start); }
      set('day', 'يوم الاستحقاق', v.day);
      if (canCycle && !dueList(s, day).length) s.prices = [Object.assign({}, priceAt(s, '9999-12'), { from: firstPeriod(s) })];
      var from = nextFrom(s, day), cur = priceAt(s, from);
      if (cur.amount !== v.amount || cur.currency !== v.currency) {
        s.prices = s.prices.filter(function (x) { return String(x.from) < from; }).concat([{ from: from, amount: v.amount, currency: v.currency }]);
        ch.push('السعر: ' + money(cur) + ' ⇐ ' + money(v) + ' من دورة ' + from);
      }
      if (ch.length) logIt(s, ch.join(' · '));
    });
    if (ch.length) audit({ action: 'sub_edit', entity: 'gmt_settings', entityId: id, entityName: v.name, newValue: ch.join(' · ') });
    return ch;
  }
  function dueList(s, day) { return schedule(s, {}, day).filter(function (x) { return x.state !== 'next'; }); }
  var ST = { active: 'فعّال', paused: 'متوقّف', cancelled: 'ملغى' };
  async function setState(id, st, why) {
    var nm = '';
    await mutate(function (doc) { var s = find(doc, id), d = today(); nm = s.name; s.states = (s.states || []).filter(function (x) { return x.at !== d; }).concat([{ at: d, state: st, why: why || undefined }]); logIt(s, 'الحالة: ' + ST[st], why); });
    audit({ action: 'sub_state', entity: 'gmt_settings', entityId: id, entityName: nm, newValue: ST[st], reason: why || '' });
  }
  async function setSkip(id, ym, why) {
    var nm = '';
    await mutate(function (doc) { var s = find(doc, id); nm = s.name; s.skips = s.skips || {}; if (why) { s.skips[ym] = { at: nowIso(), by: who(), why: why }; logIt(s, 'تخطّي دورة ' + ym, why); } else { delete s.skips[ym]; logIt(s, 'رجعت دورة ' + ym + ' (كانت متخطّاة)'); } });
    audit({ action: why ? 'sub_skip' : 'sub_unskip', entity: 'gmt_settings', entityId: id, entityName: nm, newValue: ym, reason: why || '' });
  }

  /* ═════ الدفع ═════ */
  var COLS = 'select=*';
  function payRows(id, ym) { return req('GET', 'gmt_expenses?note=like.' + q('*[SUB:' + (id ? id + ':' + (ym ? ym + ']' : '') : '') + '*') + '&' + COLS + '&order=created_at.desc&limit=5000'); }
  function pocketMoves() { return req('GET', 'gmt_fin_moves?ref=like.' + q('exp:*') + '&select=id,ref,voided&limit=5000'); }
  /* مصروف «من جيبي» انكتب وضخّه لأ (انقطع النت بالنصّ) ⇒ لازم يكتمل وإلّا الصندوق بينقص. ضخّ ملغى = قرار صريح ⇒ ما منلمسه */
  function needsMove(e, moves) { return !!e && !e.voided && String(e.note || '').indexOf(POCKET) >= 0 && !(moves || []).some(function (m) { return m && m.ref === 'exp:' + e.id; }); }
  function moveNote(e) { return 'مصروف «' + (e.title || '') + '»'; }
  async function completeMove(e) {
    var r = await GMTPoPay.srcApply('owner', '', r2(rowUsd(e)), GMTLedger.localYMD(e.created_at), moveNote(e), 'exp:' + e.id);
    if (!r) throw new Error('ما انكتب الضخّ');
  }
  function buildRow(s, ym, v, tries) {
    var iso = v.date === today() ? nowIso() : new Date(v.date + 'T12:00:00').toISOString();   /* نفس قاعدة نافذة المصروف */
    return { id: GMTLedger.detUuid('SUB:' + s.id + ':' + ym + (tries ? ':r' + tries : '')), branch_key: null, title: 'اشتراك: ' + s.name + ' — ' + ym, amount: v.currency === 'eur' ? r2(v.amount * v.rate) : v.amount, currency: v.currency === 'eur' ? 'usd' : v.currency,
      exchange_rate: v.currency === 'syp' ? v.rate : null, note: '[SUB:' + s.id + ':' + ym + '] ' + (v.src === 'owner' ? POCKET : v.src === 'loan' ? 'الدافع: دين من ' + v.lender : 'الدافع: الصندوق') + (v.currency === 'eur' ? ' · بالأصل ' + money(v) + ' (1€ = ' + v.rate + '$)' : '') + (v.note ? ' · ' + v.note : ''),
      is_general: true, approved: true, approved_at: nowIso(), created_at: iso, kind: 'اشتراك', requested_by: 'الإدارة', created_by: who(), nature: 'subscription' };
  }
  var BUSY = {};
  /* v = { amount, currency, rate, date, src:'box'|'owner'|'loan', lender, note } ⇒ { row, dup, moveErr } */
  async function pay(s, ym, v) {
    var k = s.id + ':' + ym; if (BUSY[k]) return BUSY[k];   /* نفس الضغطة مرّتين ⇐ نفس العمليّة */
    BUSY[k] = payInner(s, ym, v); try { return await BUSY[k]; } finally { delete BUSY[k]; }
  }
  async function payInner(s, ym, v) {
    var had = (parsePays(await payRows(s.id, ym))[s.id] || {})[ym] || { live: null, voided: [] };
    if (had.live) return { row: had.live, dup: true };
    var row = buildRow(s, ym, v, had.voided.length), rec = null;
    for (var n = 0; n < 2 && !rec; n++) {
      try { var r = await req('POST', 'gmt_expenses', row, 'return=representation'); rec = (Array.isArray(r) ? r[0] : r) || row; }
      catch (e) {
        if (n === 0 && row.nature && /nature/i.test(String(e.message)) && !/23514|check constraint/i.test(String(e.message))) { row = Object.assign({}, row); delete row.nature; continue; }   /* العمود لسّا ما انضاف ⇐ النوع «اشتراك» بيكفّي للاستنتاج */
        var ex = null; try { ex = ((await req('GET', 'gmt_expenses?id=eq.' + q(row.id) + '&' + COLS)) || [])[0] || null; } catch (_) {}
        if (!ex) throw e;
        if (ex.voided) throw new Error('هالدورة تغيّرت من جهاز تاني — افتحها من جديد وجرّب');
        if (/HTTP 409|23505/.test(String(e.message)) || Date.parse(ex.created_at) !== Date.parse(row.created_at)) return { row: ex, dup: true };   /* جهاز تاني سبقنا */
        rec = ex;   /* انكتب صفّنا والردّ ضاع */
      }
    }
    if (!rec) throw new Error('ما انكتبت الدفعة');
    var moveErr = null;
    if (v.src === 'owner' || v.src === 'loan') {
      try { if (!await GMTPoPay.srcApply(v.src, v.lender || '', r2(rowUsd(rec)), v.date, moveNote(rec), 'exp:' + rec.id)) throw new Error('ما انكتب'); } catch (e2) { moveErr = e2; }
    }
    audit({ action: 'sub_pay', entity: 'gmt_expenses', entityId: rec.id, entityName: s.name, newValue: ym + ' · ' + money(v) + ' · ' + (v.src === 'owner' ? 'من جيبي' : v.src === 'loan' ? 'دين من ' + v.lender : 'من الصندوق') });
    return { row: rec, moveErr: moveErr };
  }
  async function voidPay(s, e, why) {
    await req('PATCH', 'gmt_expenses?id=eq.' + q(e.id), { voided: true, voided_at: nowIso(), voided_by: who(), void_reason: why }, 'return=minimal');
    await GMTPoPay.srcVoid('exp:' + e.id, 'إلغاء دفعة اشتراك: ' + why);
    audit({ action: 'sub_pay_void', entity: 'gmt_expenses', entityId: e.id, entityName: s.name, reason: why });
    var still = await req('GET', 'gmt_fin_moves?ref=eq.' + q('exp:' + e.id) + '&select=id,voided');
    return !(still || []).some(function (m) { return !m.voided; });
  }

  /* ═════ تحميل ═════ */
  var LAST = null;
  async function load() {
    var A = await Promise.all([readDoc(), payRows(), pocketMoves().catch(function () { return null; })]), day = today(), V = view(A[0].doc, parsePays(A[1]), day);
    if (A[0].doc.items.some(function (s) { return (s.prices || []).some(function (p) { return p.currency === 'eur'; }); })) await eurLoad();
    if (A[2]) V.forEach(function (v) { v.fix = Object.keys(v.pays).map(function (k) { return v.pays[k].live; }).filter(function (e) { return needsMove(e, A[2]); }); });
    return (LAST = { doc: A[0].doc, V: V, T: totals(V, day), day: day, at: Date.now() });
  }
  /* لـgmt-notify: كلّ دورة مرّة وحدة (متأخّرة · اليوم · خلال ٣ أيام) — بلا قراءة المصاريف إذا ما في اشتراكات */
  async function dueNow() {
    var R = await readDoc(); if (!R.doc.items.length) return 0;
    var V = view(R.doc, parsePays(await payRows()), today()), T = totals(V, today()); return T.nowN + T.soonN;
  }

  /* ═════ الواجهة ═════ */
  var M = null, OPEN_ID = null;
  var B = 'border:1.5px solid #d9dee7;background:#fff;color:#0f172a;border-radius:10px;padding:8px 11px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;';
  function whenTxt(x) { return x.state === 'late' ? 'متأخّرة ' + (-x.left === 1 ? 'يوم' : -x.left === 2 ? 'يومين' : -x.left + (-x.left <= 10 ? ' أيام' : ' يوم')) : x.state === 'due' ? 'موعدها اليوم' : x.left === 1 ? 'بكرا' : 'بعد ' + (x.left === 2 ? 'يومين' : x.left + (x.left <= 10 ? ' أيام' : ' يوم')); }
  function tone(x) { return x.state === 'late' ? ['#fee2e2', '#991b1b'] : x.state === 'due' ? ['#fef3c7', '#92400e'] : x.remind ? ['#fef9c3', '#854d0e'] : ['#eef2f7', '#334155']; }
  function chip(t, c) { return '<span style="display:inline-block;border-radius:99px;padding:3px 9px;font-size:11px;font-weight:900;background:' + c[0] + ';color:' + c[1] + '">' + esc(t) + '</span>'; }
  function tile(k, v, c, a) { return '<div style="flex:1 1 105px;min-width:0;background:#f8fafc;border-radius:12px;padding:9px 11px"><div style="font-size:11px;font-weight:800;color:#64748b">' + k + '</div><div ' + a + ' style="font-size:18px;font-weight:900;color:' + c + '">' + v + '</div></div>'; }
  function cyc(s) { return s.cycle === 'year' ? 'كلّ سنة' : 'كلّ شهر'; }
  function curPrice(v, day) { return priceAt(v.s, v.next ? v.next.ym : v.first ? v.first.ym : String(day).slice(0, 7)); }
  function listHTML(D) {
    var T = D.T;
    return '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        tile('متوقّع بالشهر', '<span dir="ltr">' + T.monthly.toFixed(2) + '$</span>', '#0f172a', 'data-subs-monthly') +
        tile('اندفع هالسنة', '<span dir="ltr">' + T.year.toFixed(2) + '$</span>', '#15803d', 'data-subs-year') +
        tile('لازم يندفع هلّق', T.nowN ? '<span dir="ltr">' + T.nowUsd.toFixed(2) + '$</span>' : 'ولا شي', T.nowN ? '#b91c1c' : '#64748b', 'data-subs-now') + '</div>' +
      '<div style="font-size:11.5px;color:#64748b;font-weight:700;line-height:1.8;margin:8px 0">اللي لسّا ما اندفع تذكير بس: ما بينقص الصندوق ولا الربح لحتى تضغط «دفع».</div>' +
      '<button type="button" data-sub-add style="width:100%;border:0;background:#0f1219;color:#fff;border-radius:12px;padding:12px;font-family:inherit;font-size:14px;font-weight:900;cursor:pointer;margin-bottom:10px">➕ اشتراك جديد</button>' +
      (D.V.length ? '<div data-gmt-list data-gmt-title="الاشتراكات" data-subs-list>' + D.V.map(function (v) { return cardHTML(v, D.day); }).join('') + '</div>'
        : '<div style="text-align:center;color:#64748b;font-weight:700;padding:26px 10px">ما في ولا اشتراك لسّا.<br>ضيف متل: استضافة الموقع · إعلانات · برنامج شهري.</div>');
  }
  function cardHTML(v, day) {
    var s = v.s, x = v.now[0] || v.next, off = v.state !== 'active', c = curPrice(v, day);
    return '<div data-sub="' + esc(s.id) + '" style="border:1.5px solid ' + (v.now.length ? '#fecaca' : '#e2e8f0') + ';border-radius:13px;padding:11px 12px;margin-bottom:8px;' + (off && !v.now.length ? 'opacity:.65;' : '') + '">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div style="min-width:0"><div style="font-size:14.5px;font-weight:900;overflow-wrap:anywhere">' + esc(s.name) + '</div>' +
      '<div style="font-size:11.5px;color:#64748b;font-weight:700;margin-top:2px">' + cyc(s) + ' · يوم ' + esc(s.day) + ' · ' + (s.payer === 'pocket' ? 'من جيبي' : 'من الصندوق') + '</div></div>' +
      '<b style="font-size:16px;white-space:nowrap" dir="' + (c.currency === 'syp' ? 'rtl' : 'ltr') + '">' + money(c) + '</b></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + (off ? chip(ST[v.state], ['#e2e8f0', '#475569']) : '') +
        (x ? chip(whenTxt(x) + ' · ' + x.due, tone(x)) : '') + (v.now.length > 1 ? chip(v.now.length + ' دورات ما اندفعت', ['#fee2e2', '#991b1b']) : '') +
        ((v.fix || []).length ? chip('ضخّ ناقص', ['#fef3c7', '#92400e']) : '') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">' +
        (x ? '<button type="button" data-sub-pay="' + x.ym + '" style="' + B + 'flex:1 1 120px;background:' + (x.state === 'next' ? '#fff' : '#15803d') + ';color:' + (x.state === 'next' ? '#15803d' : '#fff') + ';border-color:#15803d">✅ دفع دورة ' + x.ym + '</button>' : '') +
        '<button type="button" data-sub-open style="' + B + '">تفاصيل وتعديل</button></div></div>';
  }
  function detailHTML(v, D) {
    var s = v.s, c = curPrice(v, D.day), rows = [];
    Object.keys(v.pays).forEach(function (ym) { var y = v.pays[ym]; (y.live ? [y.live] : []).concat(y.voided).forEach(function (e) { rows.push({ ym: ym, e: e }); }); });
    rows.sort(function (a, b) { return String(b.e.created_at).localeCompare(String(a.e.created_at)); });
    var act = function (a, t, col) { return '<button type="button" ' + a + ' style="' + B + 'flex:1 1 110px;color:' + col + ';border-color:' + col + '">' + t + '</button>'; };
    return '<button type="button" data-sub-back style="' + B + 'margin-bottom:10px">→ رجوع للقائمة</button>' +
      '<div style="font-size:17px;font-weight:900;overflow-wrap:anywhere">' + esc(s.name) + ' ' + chip(ST[v.state], v.state === 'active' ? ['#dcfce7', '#166534'] : ['#e2e8f0', '#475569']) + '</div>' +
      '<div style="font-size:12.5px;color:#475569;font-weight:700;line-height:1.9;margin:4px 0 10px">' + money(c) + ' ' + cyc(s) + ' · يوم ' + esc(s.day) + ' · من ' + esc(s.start) + ' · ' + (s.payer === 'pocket' ? 'عادةً من جيبي' : 'عادةً من الصندوق') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' + (v.state !== 'cancelled' ? act('data-sub-edit', '✏️ تعديل', '#0f172a') : '') +
        (v.state === 'active' ? act('data-sub-st="paused"', '⏸ وقّفه مؤقّتاً', '#92400e') : act('data-sub-st="active"', '▶️ رجّعه فعّال', '#15803d')) +
        (v.state !== 'cancelled' ? act('data-sub-st="cancelled"', '⛔ إلغاء الاشتراك', '#b91c1c') : '') + '</div>' +
      (v.fix || []).map(function (e) { return '<div style="background:#fef3c7;color:#92400e;border-radius:11px;padding:9px 11px;font-size:12px;font-weight:800;margin-bottom:8px;line-height:1.8">«' + esc(e.title) + '» دفعتها من جيبك بس الضخّ ما انكتب، فالصندوق ناقص. <button type="button" data-sub-fix="' + esc(e.id) + '" style="' + B + 'padding:5px 10px">كمّل التسجيل</button></div>'; }).join('') +
      '<div style="font-size:13px;font-weight:900;margin:6px 0">الدورات اللي ما اندفعت</div>' +
      (v.sched.length ? v.sched.slice().reverse().map(function (x) {
        return '<div data-sub-period="' + x.ym + '" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid #e2e8f0;border-radius:11px;padding:8px 10px;margin-bottom:6px"><b style="flex:1 1 120px;font-size:12.5px">' + x.ym + ' · ' + money(x.price) + '</b>' + chip(whenTxt(x), tone(x)) +
          '<button type="button" data-sub-pay="' + x.ym + '" style="' + B + 'color:#15803d;border-color:#15803d;padding:6px 10px">دفع</button><button type="button" data-sub-skip="' + x.ym + '" style="' + B + 'padding:6px 10px">تخطّي</button></div>'; }).join('') : '<div style="font-size:12px;color:#64748b;font-weight:700">ولا وحدة.</div>') +
      Object.keys(s.skips || {}).sort().reverse().map(function (ym) { return '<div style="font-size:12px;color:#64748b;font-weight:700;margin:5px 0">' + ym + ' متخطّاة — ' + esc(s.skips[ym].why) + ' <button type="button" data-sub-unskip="' + ym + '" style="' + B + 'padding:3px 9px;font-size:11.5px">رجّعها</button></div>'; }).join('') +
      '<div style="font-size:13px;font-weight:900;margin:14px 0 6px">الدفعات (الأحدث فوق)</div>' +
      (rows.length ? '<div style="overflow-x:auto"><table data-gmt-title="دفعات ' + esc(s.name) + '" style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="color:#64748b;text-align:right"><th style="padding:5px">الدورة</th><th>التاريخ</th><th>المبلغ</th><th>من وين</th><th></th></tr></thead><tbody>' +
        rows.map(function (r) { var e = r.e, src = /الدافع: ([^·]+)/.exec(String(e.note || '')); return '<tr data-sub-payrow="' + r.ym + '" style="border-top:1px solid #eef2f7;' + (e.voided ? 'opacity:.55;' : '') + '"><td style="padding:6px 5px;font-weight:800' + (e.voided ? ';text-decoration:line-through' : '') + '">' + r.ym + '</td><td>' + esc(GMTLedger.localYMD(e.created_at)) + '</td><td style="font-weight:900">' + money({ amount: e.amount, currency: e.currency }) + ((/بالأصل ([\d.]+€)/.exec(String(e.note || '')) || [])[1] ? ' <span style="color:#64748b;font-weight:700">(' + /بالأصل ([\d.]+€)/.exec(e.note)[1] + ')</span>' : '') + '</td><td>' + esc(src ? src[1].trim() : '') + '</td><td>' +
          (e.voided ? 'ملغاة: ' + esc(e.void_reason || '') : '<button type="button" data-sub-void="' + esc(e.id) + '" style="' + B + 'padding:4px 9px;font-size:11.5px;color:#b91c1c;border-color:#fecaca">إلغاء</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div style="font-size:12px;color:#64748b;font-weight:700">لسّا ما في دفعات.</div>') +
      '<details style="margin-top:14px;font-size:12px"><summary style="cursor:pointer;font-weight:900">سجلّ التغييرات (' + (s.log || []).length + ')</summary>' + (s.log || []).slice().reverse().map(function (l) { return '<div style="padding:5px 0;border-top:1px solid #f1f5f9;line-height:1.7"><b>' + esc(GMTLedger.localYMD(l.at)) + '</b> · ' + esc(l.by) + ' · ' + esc(l.what) + (l.why ? ' — ' + esc(l.why) : '') + '</div>'; }).join('') + '</details>';
  }
  function vOf(id) { return LAST && LAST.V.filter(function (v) { return v.s.id === id; })[0]; }
  function draw() {
    if (!M || !LAST) return; var v = OPEN_ID && vOf(OPEN_ID); if (!v) OPEN_ID = null;
    M.setBody('<div data-subs-body>' + (v ? detailHTML(v, LAST) : listHTML(LAST)) + '</div>'); M.body.scrollTop = 0;
  }
  async function refresh(changedMoney) {
    try { await load(); } catch (e) { if (M) M.setBody('<div data-subs-body style="padding:20px;text-align:center;font-weight:800;color:#991b1b">ما قدرنا نجيب الاشتراكات: ' + esc(say(e)) + '<br><button type="button" data-sub-retry style="' + B + 'margin-top:10px">جرّب كمان مرّة</button></div>'); return; }
    draw(); if (changedMoney) { try { if (g.GMTSubsHost && GMTSubsHost.changed) await GMTSubsHost.changed(); } catch (_) {} }
    repaintCards();
  }
  function open(id) {
    if (!g.GMTModal || !g.GMTLedger) { toast('الشاشة لسّا عم تتحمّل — جرّب بعد ثانية', 'err'); return; }
    if (M) M.close('api'); OPEN_ID = id || null;
    M = GMTModal.open({ id: 'gmt-subs', size: 'lg', title: 'الاشتراكات والمصاريف المتكرّرة', body: '<div data-subs-body style="padding:26px;text-align:center;font-weight:800;color:#64748b">عم نجيب القائمة…</div>',
      onBack: function () { if (OPEN_ID) { OPEN_ID = null; draw(); return true; } return false; }, onClose: function () { M = null; OPEN_ID = null; } });
    M.body.addEventListener('click', onClick);
    return refresh();
  }
  function idFrom(t) { var c = t.closest('[data-sub]'); return c ? c.getAttribute('data-sub') : OPEN_ID; }
  async function onClick(ev) {
    var t = ev.target.closest('button'); if (!t) return; var a = function (k) { return t.getAttribute(k); }, id = idFrom(t), v = id && vOf(id);
    try {
      if (t.hasAttribute('data-sub-retry')) return await refresh();
      if (t.hasAttribute('data-sub-add')) return await uiForm(null);
      if (t.hasAttribute('data-sub-back')) { OPEN_ID = null; return draw(); }
      if (!v) return;
      if (t.hasAttribute('data-sub-open')) { OPEN_ID = id; return draw(); }
      if (t.hasAttribute('data-sub-edit')) return await uiForm(v);
      if (a('data-sub-pay')) return await uiPay(v, a('data-sub-pay'));
      if (a('data-sub-st')) return await uiState(v, a('data-sub-st'));
      if (a('data-sub-skip')) {
        var why = await GMTAsk.prompt('دورة ' + a('data-sub-skip') + ' ما رح تنطلب منك — وما بيتسجّل أيّ مصروف. ليش؟', { title: 'تخطّي دورة', okText: 'تخطّيها', suggest: ['شهر مجّاني', 'ما تجدّد هالشهر', 'اندفعت بفاتورة شراء'] });
        if (why == null) return; if (!String(why).trim()) return toast('اكتب السبب', 'err');
        await setSkip(id, a('data-sub-skip'), String(why).trim()); toast('انتخطّت الدورة'); return await refresh();
      }
      if (a('data-sub-unskip')) { await setSkip(id, a('data-sub-unskip'), null); toast('رجعت الدورة'); return await refresh(); }
      if (a('data-sub-void')) {
        var e = null; Object.keys(v.pays).forEach(function (k) { var l = v.pays[k].live; if (l && String(l.id) === a('data-sub-void')) e = l; }); if (!e) return refresh();
        var w = await GMTAsk.prompt('إلغاء هالدفعة: المبلغ بيرجع للحساب متل ما كان، والدورة بترجع «ما اندفعت». الدفعة بتضلّ بالسجلّ. ليش؟', { title: 'إلغاء دفعة', okText: 'إلغاء الدفعة', must: true, suggest: ['انسجّلت بالغلط', 'مكرّرة', 'المبلغ غلط', 'انرفضت الدفعة'] });
        if (w == null) return; if (!String(w).trim()) return toast('السبب إجباري', 'err');
        var clean = await voidPay(v.s, e, String(w).trim());
        toast(clean ? 'انلغت الدفعة — الدورة بترجع تندفع' : 'انلغت الدفعة بس الضخّ المربوط ضلّ — الغيه من «حركات الصندوق»', clean ? 'ok' : 'err');
        if (/الدافع: دين من/.test(String(e.note || ''))) await GMTAsk.alert('هالدفعة كانت من دين. الدين نفسه ضلّ مسجّل — إذا رجّعته سجّله من تبويب الديون.', { title: 'انتبه' });
        return await refresh(true);
      }
      if (a('data-sub-fix')) { var f = (v.fix || []).filter(function (x) { return String(x.id) === a('data-sub-fix'); })[0]; if (f) await completeMove(f); toast('اكتمل التسجيل'); return await refresh(true); }
    } catch (err) { toast('ما زبط: ' + say(err), 'err'); }
  }
  async function uiState(v, st) {
    var n = v.now.length, tail = n ? '\nفي ' + n + ' دورة حان موعدها وما اندفعت — بتضلّ تبيّن لحتى تدفعها أو تتخطّاها.' : '', why = '', U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null;
    var last = (v.s.states || []).filter(function (x) { return x && String(x.at) <= today(); }).pop(), was = stateAt(v.s, today());
    if (st === 'active') { if (!U && !await GMTAsk.confirm('«' + v.s.name + '» بيرجع يذكّرك من دورته الجاية. الدورات اللي مرقت وهو واقف ما بتنطلب.', { title: 'تشغيل الاشتراك', okText: 'رجّعه' })) return; }
    else {
      why = await GMTAsk.prompt((st === 'paused' ? 'ما رح يذكّرك فيه لحتى ترجّعه.' : 'ما رح تنطلب دورات جديدة. الدفعات القديمة بتضلّ متل ما هي.') + tail + '\nليش؟', { title: st === 'paused' ? 'توقيف مؤقّت' : 'إلغاء الاشتراك', okText: st === 'paused' ? 'وقّفه' : 'الغيه', must: true, suggest: st === 'paused' ? ['ما عم نستعمله هلّق', 'نرجعله بعدين', 'السعر غالي'] : ['ما عاد نستعمله', 'لقينا بديل', 'السعر غالي', 'انسجّل بالغلط'] });
      if (why == null) return; if (!String(why).trim()) return toast('السبب إجباري', 'err');
    }
    await setState(v.s.id, st, String(why).trim());
    if (st === 'active' && U && was !== 'active') U.offer('subs', { label: '«' + v.s.name + '» رجع يذكّرك من دورته الجاية', undo: async function () { await setState(v.s.id, was, (last && last.why) || ''); await refresh(); } });   /* (SH-F08) */
    else toast('صار ' + ST[st]);
    await refresh();
  }
  async function uiForm(v) {
    var s = v && v.s, day = today(), paid = v && Object.keys(v.pays).some(function (k) { return v.pays[k].live; }), pr = s ? priceAt(s, nextFrom(s, day)) : { amount: '', currency: 'usd' };
    var parse = function (x) {
      return { name: String(x.name || '').trim(), amount: r2(parseFloat(x.amount)), currency: CUR[x.currency] || 'usd', cycle: paid ? s.cycle : (x.cycle === 'year' ? 'year' : 'month'), start: paid ? s.start : String(x.start || ''), day: parseInt(x.day, 10), payer: x.payer === 'box' ? 'box' : 'pocket' };
    };
    var okDate = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)); };
    var fields = [{ k: 'name', label: 'اسم الاشتراك', value: s ? s.name : '', placeholder: 'استضافة الموقع' }, { k: 'amount', label: 'المبلغ كلّ دورة', type: 'number', value: pr.amount, dir: 'ltr', attrs: { min: '0', step: '0.01', inputmode: 'decimal' } },
      { k: 'currency', label: 'العملة', options: [{ v: 'usd', t: 'دولار' }, { v: 'eur', t: 'يورو (بينحسب على سعر يوم الدفع)' }, { v: 'syp', t: 'ليرة سورية' }], value: pr.currency }];
    if (!paid) fields.push({ k: 'cycle', label: 'بيتكرّر', options: [{ v: 'month', t: 'كلّ شهر' }, { v: 'year', t: 'كلّ سنة' }], value: s ? s.cycle : 'month' }, { k: 'start', label: 'من تاريخ', type: 'date', value: s ? s.start : day });
    fields.push({ k: 'day', label: 'يوم الاستحقاق (1–31)', type: 'number', value: s ? s.day : +day.slice(8), dir: 'ltr', attrs: { min: '1', max: '31', step: '1', inputmode: 'numeric' } },
      { k: 'payer', label: 'مين بيدفعه عادةً؟', options: [{ v: 'pocket', t: 'من جيبي (بيصير مستحقّ إلي)' }, { v: 'box', t: 'من الصندوق' }], value: s ? s.payer : 'pocket' });
    var lastStart = s ? s.start : day;
    var x = await GMTAsk.form(s ? (paid ? 'التكرار وتاريخ البداية ما بيتغيّروا لأنّ في دفعات مسجّلة — إذا تغيّر النظام كلّه الغي هاد واعمل واحد جديد.' : 'عدّل اللي بدّك ياه.') : 'هاد تذكير بس — ما بينقص شي من الصندوق لحتى تدفع الدورة.', {
      title: s ? 'تعديل اشتراك' : 'اشتراك جديد', okText: s ? 'احفظ' : 'ضيفه', fields: fields,
      live: function (r, fs) {
        if (!paid && r.start !== lastStart && okDate(r.start)) { var df = fs.filter(function (f) { return f.k === 'day'; })[0]; if (+r.day === +lastStart.slice(8)) { df.el.value = +r.start.slice(8); r.day = df.el.value; } lastStart = r.start; }   /* يوم الاستحقاق بيلحق البداية لحتى تغيّره */
        var n = parse(r); if (!okDate(n.start) || !(n.day >= 1 && n.day <= 31)) return '';
        var tmp = Object.assign({}, s || {}, n, { prices: [{ from: '0000-01', amount: n.amount, currency: n.currency }] }), late = schedule(tmp, v ? v.pays : {}, day).filter(function (z) { return z.state === 'late'; }).length, nf = nextFrom(tmp, day), t = [];
        if (!s) t.push('أوّل دورة: ' + dueOf(tmp, firstPeriod(tmp)));
        if (n.day > 28) t.push('بالشهر القصير الموعد آخر يوم فيه.');
        if (s && n.amount > 0 && (n.amount !== pr.amount || n.currency !== pr.currency)) t.push('السعر الجديد من دورة ' + nf + ' (' + dueOf(tmp, nf) + ') — اللي قبلها ما بيتغيّر.');
        if (late) t.push(late + ' دورة قديمة رح تطلع متأخّرة — إذا ما بدّك ياها خلّي البداية من اليوم.');
        return { text: t.join('\n'), warn: !!late };
      },
      submit: function (r) {
        var n = parse(r);
        if (!n.name) return { error: 'اكتب اسم الاشتراك', field: 'name' };
        if (!(n.amount > 0)) return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' };
        if (!okDate(n.start)) return { error: 'التاريخ مو صحيح', field: 'start' };
        if (!(n.day >= 1 && n.day <= 31)) return { error: 'اليوم من 1 لـ31', field: 'day' };
        return { result: n };
      } });
    if (!x) return;
    var twin = LAST.V.filter(function (o) { return o.state !== 'cancelled' && (!s || o.s.id !== s.id) && norm(o.s.name) === norm(x.name); })[0];
    if (twin && !await GMTAsk.confirm('في اشتراك بنفس الاسم «' + twin.s.name + '». بدّك تكمّل؟', { title: 'اسم مكرّر', okText: 'كمّل' })) return;
    if (s) { var ch = await editSub(s.id, x, !paid); toast(ch.length ? 'انحفظ التعديل' : 'ما تغيّر شي'); } else { await addSub(x); toast('انضاف الاشتراك'); }
    await refresh();
  }
  async function uiPay(v, ym) {
    var s = v.s, day = today(), pr = priceAt(s, ym); if (pr.currency === 'eur') await eurLoad(); var amtUsd = r2(usd(pr));
    if (!g.GMTPoPay || !GMTPoPay.srcApply) return toast('نافذة الدفع ما انحمّلت — حدّث الصفحة', 'err');
    var since = new Date(Date.parse(day + 'T00:00:00Z') - (s.cycle === 'year' ? 335 : 32) * 864e5).toISOString();
    var recent = await req('GET', 'gmt_expenses?created_at=gte.' + q(since) + '&' + COLS + '&order=created_at.desc&limit=1000'), sim = similar(recent, s, amtUsd, day);
    if (sim.length && !await GMTAsk.confirm('في مصروف مسجّل بيشبه هالدفعة:\n' + sim.slice(0, 3).map(function (e) { return '• ' + (e.title || 'مصروف') + ' — ' + money({ amount: e.amount, currency: e.currency }) + ' — ' + GMTLedger.localYMD(e.created_at); }).join('\n') + '\n\nإذا هو نفسه لا تسجّله مرّتين (بتقدر «تتخطّى» الدورة). بدّك تكمّل؟', { title: 'ممكن تكون مسجّلة', danger: true, okText: 'كمّل الدفع', cancelText: 'رجوع' })) return;
    var eur = pr.currency === 'eur', syp = pr.currency === 'syp' || eur, parse = function (r) { return { amount: r2(parseFloat(r.amount)), currency: pr.currency, rate: syp ? num(r.rate) : null, date: String(r.date || ''), src: r.src === 'box' ? 'box' : 'owner', lender: '', note: String(r.note || '').replace(/[\[\]]/g, ' ').trim() }; };
    var fields = [{ k: 'amount', label: 'المبلغ ' + (eur ? '€' : syp ? 'ل.س' : '$'), type: 'number', value: pr.amount, dir: 'ltr', attrs: { min: '0', step: '0.01', inputmode: 'decimal' } }];
    if (eur) fields.push({ k: 'rate', label: 'سعر اليورو يوم الدفع (كم دولار)', type: 'number', value: EUR || '', dir: 'ltr', attrs: { min: '0.5', max: '3', step: '0.0001', inputmode: 'decimal' } });
    else if (syp) fields.push({ k: 'rate', label: 'سعر الصرف (ليرة لكلّ دولار)', type: 'number', value: rate(), dir: 'ltr' });
    fields.push({ k: 'date', label: 'تاريخ الدفع', type: 'date', value: day, attrs: { max: day } }, { k: 'src', label: 'من وين اندفعت؟', options: [{ v: 'owner', t: 'من جيبي' }, { v: 'box', t: 'من الصندوق' }], value: s.payer === 'box' ? 'box' : 'owner' }, { k: 'note', label: 'ملاحظة (اختياري)', value: '' });
    var x = await GMTAsk.form('«' + s.name + '» — دورة ' + ym + ' (موعدها ' + dueOf(s, ym) + ')', {
      title: 'دفع اشتراك', okText: 'سجّل الدفعة', fields: fields,
      live: function (r) {
        var n = parse(r); if (!(n.amount > 0) || (syp && !(n.rate > 0)) || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)) return 'شو بيصير؟ عبّي المبلغ والتاريخ.';
        var H = g.GMTSubsHost, end = (eur ? '\n' + money(n) + ' = ' + r2(usd(n)).toFixed(2) + '$' + (n.date < day ? ' — تأكّد إنّ السعر سعر يوم ' + n.date + ' مو سعر اليوم.' : '') : '') + '\nبينحسب مصروف اشتراك على الشركة.';
        if (!H || !H.whatIf) return 'شو بيصير؟ ' + (n.src === 'owner' ? 'الصندوق ما بيتغيّر، والمبلغ بيصير مستحقّ إلك.' : 'المبلغ بينقص من الصندوق.') + end;
        var e = buildRow(s, ym, n, 0), w = H.whatIf({ expense: e, move: n.src === 'owner' ? { kind: 'owner_in', amount: r2(rowUsd(e)), box: 'admin', at: n.date, ref: 'exp:' + e.id } : null });
        return { text: 'شو بيصير؟\n' + H.text(w) + end + (w.short && n.src === 'box' ? '\n⚠️ الصندوق ما بيكفّي — بعد «سجّل» منسألك من وين المصاري.' : ''), warn: w.short && n.src === 'box' };
      },
      submit: function (r) {
        var n = parse(r);
        if (!(n.amount > 0)) return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' };
        if (syp && !(n.rate > 0)) return { error: eur ? 'اكتب سعر اليورو' : 'اكتب سعر الصرف', field: 'rate' };
        if (eur && (n.rate < 0.5 || n.rate > 3)) return { error: 'سعر اليورو مو منطقي (متلاً 1.17)', field: 'rate' };
        if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date) || n.date > day) return { error: 'التاريخ لازم يكون اليوم أو قبل', field: 'date' };
        return { result: n };
      } });
    if (!x) return;
    if (x.src === 'box') { var sr = await GMTPoPay.askSrcIfShort(r2(usd(x))); if (!sr) return; x.src = sr.src; x.lender = sr.lender; }
    var R = await pay(s, ym, x);
    toast(R.dup ? 'هالدورة مدفوعة من قبل — ما انسجّل شي تاني' : R.moveErr ? 'الدفعة انسجّلت بس ' + (x.src === 'loan' ? 'الدين ما انكتب — سجّله من تبويب الديون: ' : 'الضخّ ما انكتب — افتح التفاصيل واضغط «كمّل التسجيل»: ') + say(R.moveErr) : 'انسجّلت الدفعة', R.dup || R.moveErr ? 'err' : 'ok');
    await refresh(true);
  }

  /* ═════ بطاقة المحاسبة (التذكير) ═════ */
  var CARDS = [];
  function cardInto(el) {
    var D = LAST; if (!D) return; var T = D.T, L = [];
    D.V.forEach(function (v) { v.sched.forEach(function (x) { if (x.remind) L.push({ v: v, x: x }); }); }); L.sort(function (a, b) { return a.x.due.localeCompare(b.x.due); });
    el.innerHTML = '<div data-subs-card style="background:#fff;border:1.5px solid ' + (T.lateN ? '#fecaca' : '#e2e8f0') + ';border-radius:16px;padding:13px 15px;margin-bottom:16px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><div style="font-size:13px;font-weight:900;color:#0f172a">🔁 الاشتراكات والمصاريف المتكرّرة</div>' +
      '<div style="font-size:11px;color:#64748b;font-weight:700;margin-top:2px">' + (D.V.length ? 'متوقّع ' + T.monthly.toFixed(2) + '$ بالشهر' + (T.noEur ? ' (بلا اليورو: ما في سعر هلّق)' : '') + ' · اندفع هالسنة ' + T.year.toFixed(2) + '$' : 'ضيف اشتراكاتك ومنذكّرك قبل الموعد بـ3 أيام.') + '</div></div>' +
      '<button type="button" data-subs-go style="' + B + '">' + (D.V.length ? 'فتح القائمة' : 'ضيف اشتراك') + '</button></div>' +
      L.slice(0, 5).map(function (o) { return '<div data-subs-remind="' + esc(o.v.s.id) + ':' + o.x.ym + '" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:8px;margin-top:8px"><b style="flex:1 1 110px;font-size:12.5px;overflow-wrap:anywhere">' + esc(o.v.s.name) + ' · ' + money(o.x.price) + '</b>' + chip(whenTxt(o.x), tone(o.x)) + '<button type="button" data-subs-pay="' + esc(o.v.s.id) + '" data-ym="' + o.x.ym + '" style="' + B + 'padding:6px 11px;color:#15803d;border-color:#15803d">دفع</button></div>'; }).join('') +
      (L.length > 5 ? '<div style="font-size:11px;color:#64748b;font-weight:800;margin-top:7px">و' + (L.length - 5) + ' كمان بالقائمة.</div>' : '') + '</div>';
    el.querySelector('[data-subs-go]').onclick = function () { open(); };
    [].forEach.call(el.querySelectorAll('[data-subs-pay]'), function (b) { b.onclick = async function () { b.disabled = true; try { var v = vOf(b.getAttribute('data-subs-pay')); if (v) await uiPay(v, b.getAttribute('data-ym')); } catch (e) { toast('ما زبط: ' + say(e), 'err'); } b.disabled = false; }; });
  }
  function repaintCards() { CARDS = CARDS.filter(function (el) { return document.contains(el); }); CARDS.forEach(cardInto); }
  async function paintCard(el) {
    if (!el) return; if (CARDS.indexOf(el) < 0) CARDS.push(el);
    if (LAST) cardInto(el); if (LAST && Date.now() - LAST.at < 60000 && LAST.day === today()) return;
    try { await load(); repaintCards(); if (M) draw(); }
    catch (e) { if (!LAST) el.innerHTML = '<div style="background:#fff;border:1.5px solid #e2e8f0;border-radius:16px;padding:12px 15px;margin-bottom:16px;font-size:12px;font-weight:800;color:#991b1b">الاشتراكات: ما قدرنا نقراها هلّق (' + esc(say(e)) + ')</div>'; }
  }

  g.GMTSubs = { KEY: KEY, open: open, paintCard: paintCard, dueNow: dueNow, load: load, refresh: refresh, pay: pay, voidPay: voidPay, addSub: addSub, editSub: editSub, setState: setState, setSkip: setSkip, mutate: mutate, needsMove: needsMove,
    dueOf: dueOf, schedule: schedule, priceAt: priceAt, stateAt: stateAt, firstPeriod: firstPeriod, nextFrom: nextFrom, view: view, totals: totals, parsePays: parsePays, similar: similar, buildRow: buildRow };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTSubs;
})(typeof window !== 'undefined' ? window : globalThis);
