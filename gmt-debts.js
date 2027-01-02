/* ═══════════════════════════════════════════════════════════════════════════
   gmt-debts.js — الديون v2 (المركز المالي F2 · seq A1175 · A1178 · A1191–A1193)
   «ما فيها اشخاص … ما في سجل ما في فوتره ما في فلتره … ولا تاريخ» · «تسجيل دفعات من ديون سواء اخذت منه او اخذ مني … سجل تعديل الديون»

   النموذج: الدين = صفّ بـgmt_manual_debts (المبلغ الأصلي) + أحداث بـgmt_debt_events (إلحاق فقط):
     create · payment (دفعة) · writeoff (شطب/مسامحة) · reverse (عكس حدث بسبب) · edit (من/إلى) · void (إبطال)
   الباقي = الأصل − الدفعات − الشطب + المعكوس ⇐ يُحسب دائماً من الأحداث (مو خانة بتتعدّل بالإيد).
   الصندوق: الحدث اللي «تحرّك فيه مال» (cash_box='admin') بس هو اللي بيمسّ صندوق الإدارة — الدين القديم بلا حركة ما بيمسّه.
   الأشخاص: تجميع بالاسم الموحَّد (بلا دمج تلقائي لأسماء مختلفة) ⇐ كشف شخص: إلي عنده · إلو عندي · الصافي.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var doc = global.document;
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  var r2 = function (v) { return Math.round(num(v) * 100) / 100; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var today = function () { try { if (typeof GMTClock !== 'undefined' && GMTClock.today) return GMTClock.today(); } catch (_) {} var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var DIR = { owed_to_me: { t: 'إلي عنده', s: 'هو بيدفعلي', ico: '💰', clr: '#b91c1c', bg: '#fef2f2' },
              i_owe: { t: 'إلو عندي', s: 'أنا بدفعله', ico: '💸', clr: '#334155', bg: '#f1f5f9' } };
  /* (seq A1197) «مو بس الديون اليدوية — فواتير بيع أو شراء بالدين» ⇐ نفس التبويب بيجمع ٣ مصادر */
  var SRC = { manual: { t: 'دين يدوي', ico: '✍️' }, sale: { t: 'فاتورة بيع بالدين', ico: '🧾' }, purchase: { t: 'فاتورة شراء مو مدفوعة', ico: '🛒' }, order: { t: 'أوردر شحن بانتظار التحصيل', ico: '📦' } };
  var KIND = { create: 'تسجيل الدين', payment: 'دفعة', writeoff: 'شطب (مسامحة)', reverse: 'عكس حدث', edit: 'تعديل', void: 'إبطال' };

  /* ═════════ منطق صافٍ (بلا شبكة — مختبَر بـt_debts_v2) ═════════ */
  function normName(s) {
    return String(s || '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة(?=\s|$)/g, 'ه').replace(/ى(?=\s|$)/g, 'ي').toLowerCase();
  }
  /* (ACC-F03) مفتاح الشخص: أسماؤه المدموجة بترجع لنفس المفتاح (gmt-people.js) · بلا الملفّ ⇐ الاسم الموحَّد متل قبل */
  function pk(n) { var k = normName(n); return global.GMTPeople ? global.GMTPeople.key(k) : k; }
  function byDebt(events) {
    var m = {};
    (events || []).forEach(function (e) { if (!e || !e.debt_id) return; (m[String(e.debt_id)] = m[String(e.debt_id)] || []).push(e); });
    return m;
  }
  /* الأحداث المعكوسة (ref_event) ما بتنحسب — والعكس نفسه ما إله مبلغ */
  function summarize(d, evs) {
    evs = evs || [];
    var rev = {}; evs.forEach(function (e) { if (e.kind === 'reverse' && e.ref_event) rev[String(e.ref_event)] = 1; });
    var paid = 0, wo = 0, n = 0, last = null;
    evs.forEach(function (e) {
      if (rev[String(e.id)]) return;
      if (e.kind === 'payment') { paid += num(e.amount); n++; if (!last || String(e.at || e.created_at) > last) last = String(e.at || e.created_at); }
      else if (e.kind === 'writeoff') wo += num(e.amount);
    });
    var orig = num(d && d.amount);
    /* الدين القديم «✅ تمت التسوية» بلا أحداث دفع = مسدَّد كامل (كانت التسوية كلّية) */
    var legacySettled = d && d.settled && !evs.some(function (e) { return e.kind === 'payment' || e.kind === 'writeoff'; });
    var remain = legacySettled ? 0 : r2(Math.max(0, orig - paid - wo));
    return { orig: r2(orig), paid: r2(legacySettled ? orig : paid), writeoff: r2(wo), remain: remain, open: !(d && d.voided) && remain > 0.005, payCount: n, lastPay: last, legacySettled: !!legacySettled };
  }
  function enrich(debts, events) {
    var m = byDebt(events);
    (debts || []).forEach(function (d) {
      var S = summarize(d, m[String(d.id)]);
      d.remaining = S.remain; d._paid = S.paid; d._wo = S.writeoff; d._open = S.open; d._lastPay = S.lastPay; d._events = (m[String(d.id)] || []).slice().sort(newest);
    });
    return debts;
  }
  function newest(a, b) { return String(b.created_at || b.at || '').localeCompare(String(a.created_at || a.at || '')); }
  function isOpen(d) { return !!d && !d.voided && (d.remaining != null ? num(d.remaining) > 0.005 : (!d.settled && num(d.amount) > 0.005)); }
  function remainOf(d) { return d ? (d.remaining != null ? num(d.remaining) : (d.settled ? 0 : num(d.amount))) : 0; }
  function overdue(d, ref) { return isOpen(d) && d.due_date && String(d.due_date) < (ref || today()); }
  function persons(debts) {
    var m = {};
    (debts || []).forEach(function (d) {
      if (!d || d.voided) return;
      var k = pk(d.person_name); if (!k) return;
      var p = m[k] || (m[k] = { key: k, name: String(d.person_name).trim(), owedMe: 0, iOwe: 0, open: 0, count: 0, last: '' });
      var rem = remainOf(d);
      if (d.direction === 'owed_to_me') p.owedMe += rem; else p.iOwe += rem;
      if (rem > 0.005) p.open++;
      p.count++;
      if (String(d.created_at || '') > p.last) { p.last = String(d.created_at || ''); p.name = String(d.person_name).trim(); }
    });
    return Object.keys(m).map(function (k) { var p = m[k]; p.owedMe = r2(p.owedMe); p.iOwe = r2(p.iOwe); p.net = r2(p.owedMe - p.iOwe); return p; })
      .sort(function (a, b) { return (b.open - a.open) || b.last.localeCompare(a.last); });
  }
  /* حركات صندوق الإدارة من الديون: + داخل · − طالع */
  function cashMoves(events, range, inRange) {
    var byId = {}; (events || []).forEach(function (e) { if (e && e.id) byId[String(e.id)] = e; });
    var sign = function (e) {
      if (!e || e.cash_box !== 'admin') return 0;
      if (e.kind === 'create') return e.direction === 'owed_to_me' ? -1 : 1;     /* عطيته مصاري ⇒ طلعت · استلفت ⇒ دخلت */
      if (e.kind === 'payment') return e.direction === 'owed_to_me' ? 1 : -1;    /* رجّعلي ⇒ دخلت · رجّعتله ⇒ طلعت */
      return 0;
    };
    var out = { in: 0, out: 0, rows: [] };
    (events || []).forEach(function (e) {
      if (!e) return;
      var s, a = num(e.amount), rev = e.kind === 'reverse';
      if (rev) { var base = byId[String(e.ref_event)]; s = sign(base); a = num(base && base.amount); }
      else s = sign(e);
      if (!s || !a) return;
      var at = e.at || e.created_at;
      if (inRange && !inRange(at, range)) return;
      /* العكس بينقص نفس الجهة اللي انحسب فيها الأصل (مو حركة معاكسة جديدة) */
      if (s > 0) out.in += rev ? -a : a; else out.out += rev ? -a : a;
      out.rows.push({ at: at, amount: (rev ? -s : s) * a, person: e.person_name, kind: e.kind });
    });
    out.in = r2(out.in); out.out = r2(out.out); out.net = r2(out.in - out.out);
    return out;
  }

  /* ═════════ الشبكة (صفحة الإدارة: sb · _sbAll) ═════════ */
  var EVENTS = [], _evOk = true;
  function rows(x) { return Array.isArray(x) ? x : (x && Array.isArray(x.data) ? x.data : (x ? [x] : [])); }
  async function loadEvents() {
    try {
      var r = global._sbAll ? await global._sbAll('/rest/v1/gmt_debt_events?order=created_at.desc')
                            : await global.sb('GET', '/rest/v1/gmt_debt_events?order=created_at.desc&limit=5000');
      EVENTS = rows(r); _evOk = true;
    } catch (e) { EVENTS = []; _evOk = false; try { console.warn('[GMTDebts] سجلّ أحداث الديون ما تحمّل:', e && e.message); } catch (_) {} }
    return EVENTS;
  }
  async function addEvent(d, kind, ex) {
    ex = ex || {};
    var body = { debt_id: d.id, direction: d.direction, person_name: d.person_name, kind: kind, amount: r2(ex.amount || 0),
                 cash_box: ex.cash_box || null, ref_event: ex.ref_event || null, at: ex.at || today(), note: ex.note || null,
                 before: ex.before || null, after: ex.after || null, created_by: who(), created_at: new Date().toISOString() };
    /* (P0-أ · seq A1372) معرّف من الجهاز ⇐ الردّ ضاع ⇐ منقرا بالمعرّف بدل ما يصير الحدث مرّتين */
    body.id = (global.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); });
    var r;
    try { r = rows(await global.sb('POST', '/rest/v1/gmt_debt_events', body, { Prefer: 'return=representation' }))[0] || body; }
    catch (e) {
      var ex = null; try { ex = rows(await global.sb('GET', '/rest/v1/gmt_debt_events?id=eq.' + body.id + '&select=*'))[0]; } catch (_) {}
      if (!ex) throw e; r = ex;
    }
    EVENTS.unshift(r);
    return r;
  }
  function who() { try { return (global.GMTAuth && GMTAuth.user && GMTAuth.user().name) || global.currentUserName || 'admin'; } catch (_) { return 'admin'; } }
  function audit(action, d, extra) {
    try { global.GMTAudit && GMTAudit.log(Object.assign({ action: action, entity: 'gmt_manual_debts', entityId: d && d.id, entityName: (d && d.person_name) || '' }, extra || {})); } catch (_) {}
  }
  function toast(m, k) { try { (global.showToast || global.toast || function () {})(m, k); } catch (_) {} }
  async function patchDebt(id, body, guard) {
    var r = await global.sb('PATCH', '/rest/v1/gmt_manual_debts?id=eq.' + encodeURIComponent(id) + (guard || ''), body, { Prefer: 'return=representation' });
    return rows(r);
  }
  /* بعد أيّ دفعة/عكس/تعديل: خانة settled تلحق الباقي (لقرّاء قدامى: الملخّص · الميزانية) */
  async function syncSettled(d) {
    var S = summarize(d, byDebt(EVENTS)[String(d.id)]);
    var want = S.remain <= 0.005;
    if (!!d.settled === want) return;
    try { await patchDebt(d.id, { settled: want, settled_at: want ? new Date().toISOString() : null, updated_at: new Date().toISOString() }); d.settled = want; } catch (_) {}
  }

  /* ═════════ الواجهة ═════════ */
  var CSS = '#gdebt-ov{position:fixed;inset:0;z-index:9200;background:rgba(15,18,25,.6);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;direction:rtl;font-family:Cairo,sans-serif}' +
    '#gdebt-ov .bx{background:#fff;border-radius:18px;width:100%;max-width:900px;margin:auto;overflow:hidden;box-shadow:0 24px 60px rgba(2,6,23,.3)}' +
    '#gdebt-ov .hd{background:#0f1219;color:#fff;padding:12px 14px;border-bottom:3px solid #D5001C;display:flex;gap:10px;align-items:center}' +
    '#gdebt-ov .bd{padding:12px 14px}' +
    '.gd-btn{border:0;border-radius:9px;padding:7px 11px;font-family:Cairo,sans-serif;font-weight:800;font-size:12px;cursor:pointer;background:#f1f5f9;color:#0f172a}' +
    '.gd-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}.gd-k>div{border-radius:12px;padding:10px;text-align:center;border:1.5px solid #e2e8f0;background:#f8fafc}' +
    '.gd-k b{display:block;font-size:19px;font-weight:900}.gd-k span{font-size:10.5px;font-weight:800;color:#64748b}' +
    '.gd-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px}' +
    '.gd-row{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}' +
    '.gd-tag{display:inline-block;font-size:10px;font-weight:900;border-radius:6px;padding:1px 7px}' +
    '.gd-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid #f1f5f9}' +
    '.gd-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.gd-bar input,.gd-bar select{border:1.5px solid #e2e8f0;border-radius:9px;padding:7px 10px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700}' +
    '.gd-bar input{flex:1;min-width:170px}' +
    '.gd-ev{font-size:11.5px;padding:6px 0;border-bottom:1px dashed #e2e8f0}' +
    '.gd-f label{display:block;font-size:11px;font-weight:800;color:#475569;margin:10px 0 4px}.gd-f input,.gd-f select{width:100%;box-sizing:border-box;border:2px solid #e2e8f0;border-radius:10px;padding:9px 12px;font-family:Cairo,sans-serif;font-size:13px;font-weight:700}' +
    '.gd-dir{display:flex;gap:6px}.gd-dir button{flex:1;border:2px solid #e2e8f0;background:#f8fafc;border-radius:12px;padding:10px 6px;font-family:Cairo,sans-serif;font-weight:900;font-size:13px;cursor:pointer;line-height:1.5}' +
    '.gd-dir button small{display:block;font-size:10.5px;font-weight:700;color:#64748b}' +
    '.gd-dir button[aria-pressed="true"]{border-color:#0f172a;background:#0f172a;color:#fff}.gd-dir button[aria-pressed="true"] small{color:#cbd5e1}';
  function ensureCss() { if (!doc || doc.getElementById('gdebt-css')) return; var s = doc.createElement('style'); s.id = 'gdebt-css'; s.textContent = CSS; doc.head.appendChild(s); }
  function money(v) { return r2(v).toFixed(2) + '$'; }
  function fmtD(s) { if (!s) return ''; var d = new Date(String(s).length <= 10 ? s + 'T12:00:00' : s); return isNaN(d) ? String(s) : d.toLocaleDateString('ar-SY', { day: '2-digit', month: '2-digit', year: 'numeric' }); }

  var ST = { q: '', dir: 'all', status: 'open', view: 'debts', src: 'all' };
  var CTX = null;   /* { debts: () => allManualDebts, invoiceDebts: () => [صفوف فواتير], openInvoice(row), rerender: fn, customers: () => [] } */
  function invRows() { try { return (CTX && CTX.invoiceDebts ? CTX.invoiceDebts() : []) || []; } catch (_) { return []; } }
  function isJam(d) { return !!d && String(d.person_name || '').trim().indexOf('جمعية:') === 0; }   /* (ACC-D04c) الجمعية بقسمها — مو دين عادي */
  function allRows() { return (CTX.debts() || []).filter(function (d) { return d && !d.voided && !isJam(d); }).concat(invRows()); }

  function debtCard(d) {
    var D = DIR[d.direction] || DIR.owed_to_me, rem = remainOf(d), od = overdue(d);
    if (d.src && d.src !== 'manual') return invCard(d, D, rem, od);
    return '<div class="gd-card" data-debt-row="' + esc(d.id) + '" style="border-right:4px solid ' + D.clr + '">' +
      '<div class="gd-row"><div style="min-width:0;flex:1">' +
        '<div style="font-size:13.5px;font-weight:900"><a href="#" data-gd-person="' + esc(pk(d.person_name)) + '" style="color:#0f172a;text-decoration:none">👤 ' + esc(d.person_name || '—') + '</a>' + (window.GMTCustFile ? GMTCustFile.icon(d.phone, d.person_name) : '') + '</div>' +
        '<div style="font-size:11px;color:#64748b;font-weight:700">' + fmtD(d.created_at) + (d.note ? ' · ' + esc(d.note) : '') + '</div>' +
        (d.linked_invoice_number ? '<div style="font-size:10.5px;color:#D5001C;font-weight:800">🔗 فاتورة #' + esc(d.linked_invoice_number) + '</div>' : '') +
        (d.due_date ? '<div style="font-size:10.5px;font-weight:800;color:' + (od ? '#b91c1c' : '#64748b') + '">' + (od ? '⏰ متأخّر — كان موعده ' : '📅 الموعد ') + fmtD(d.due_date) + '</div>' : '') +
      '</div><div style="text-align:left">' +
        '<div style="font-size:17px;font-weight:900;color:' + (rem > 0.005 ? D.clr : '#15803d') + '" data-debt-remain>' + money(rem) + '</div>' +
        '<span class="gd-tag" style="background:' + D.bg + ';color:' + D.clr + '">' + D.ico + ' ' + D.t + '</span>' +
        (num(d._paid) > 0.005 || num(d._wo) > 0.005 ? '<div style="font-size:10px;color:#64748b;font-weight:700;margin-top:2px">من ' + money(d.amount) + ' · دُفع ' + money(d._paid) + (num(d._wo) > 0.005 ? ' · شُطب ' + money(d._wo) : '') + '</div>' : '') +
        (rem <= 0.005 ? '<div class="gd-tag" style="background:#dcfce7;color:#15803d;margin-top:2px">✅ مسدَّد</div>' : '') +
      '</div></div>' +
      '<div class="gd-acts">' +
        (rem > 0.005 ? '<button class="gd-btn" data-gd-pay="' + esc(d.id) + '" style="background:#dcfce7;color:#15803d;flex:1">💵 ' + (d.direction === 'owed_to_me' ? 'أخذت منه دفعة' : 'دفعتله دفعة') + '</button>' : '') +
        '<button class="gd-btn" data-gd-edit="' + esc(d.id) + '">✏️ تعديل</button>' +
        '<button class="gd-btn" data-gd-log="' + esc(d.id) + '">📜 السجلّ' + ((d._events || []).length ? ' (' + d._events.length + ')' : '') + '</button>' +
        /* (A1213 ب٧) زحمة أزرار ⇐ «🚚 أوردر» و«🗑 إبطال» تحت «⋯» */
        '<details class="gd-more" style="display:inline-block;position:relative"><summary class="gd-btn" style="list-style:none;cursor:pointer" title="المزيد">⋯</summary>' +
          '<div style="position:absolute;inset-inline-end:0;top:110%;z-index:5;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:4px;min-width:150px;box-shadow:0 8px 24px rgba(2,6,23,.15)">' +
          '<button class="gd-btn" data-gd-doc="' + esc(d.id) + '" title="سند دين ينطبع: الأصل والدفعات والباقي والتوقيع">🖨️ سند الدين</button>' +
          '<a class="gd-btn" href="orders.html?fromdoc=debt:' + esc(d.id) + '" title="أوردر شحن من هالدين (seq A1212)" style="text-decoration:none">🚚 أوردر شحن</a>' +
          '<button class="gd-btn" data-gd-void="' + esc(d.id) + '" style="background:#fef2f2;color:#b91c1c" title="إبطال بسبب — ما بينحذف">🗑 إبطال</button></div></details>' +
      '</div></div>';
  }
  function invCard(d, D, rem, od) {
    var S = SRC[d.src] || SRC.manual;
    return '<div class="gd-card" data-debt-row="' + esc(d.id) + '" data-debt-src="' + esc(d.src) + '" style="border-right:4px solid ' + D.clr + ';background:#fcfcfd">' +
      '<div class="gd-row"><div style="min-width:0;flex:1">' +
        '<div style="font-size:13.5px;font-weight:900"><a href="#" data-gd-person="' + esc(pk(d.person_name)) + '" style="color:#0f172a;text-decoration:none">👤 ' + esc(d.person_name || '—') + '</a>' + (window.GMTCustFile ? GMTCustFile.icon(d.phone, d.person_name) : '') + '</div>' +
        '<div style="font-size:11px;color:#64748b;font-weight:700">' + fmtD(d.created_at) + ' · ' + S.ico + ' ' + S.t + ' <b dir="auto">' + esc(d.ref || '') + '</b>' + (d.branch ? ' · ' + esc(d.branch) : '') + '</div>' +
        (d.note ? '<div style="font-size:10.5px;color:#64748b;font-weight:700">' + esc(d.note) + '</div>' : '') +
        (d.due_date ? '<div style="font-size:10.5px;font-weight:800;color:' + (od ? '#b91c1c' : '#64748b') + '">' + (od ? '⏰ متأخّر — كان موعده ' : '📅 الموعد ') + fmtD(d.due_date) + '</div>' : '') +
      '</div><div style="text-align:left">' +
        '<div style="font-size:17px;font-weight:900;color:' + D.clr + '" data-debt-remain>' + money(rem) + '</div>' +
        '<span class="gd-tag" style="background:' + D.bg + ';color:' + D.clr + '">' + D.ico + ' ' + D.t + '</span>' +
        (num(d._paid) > 0.005 ? '<div style="font-size:10px;color:#64748b;font-weight:700;margin-top:2px">من ' + money(d.amount) + ' · دُفع ' + money(d._paid) + '</div>' : '') +
      '</div></div>' +
      '<div class="gd-acts"><button class="gd-btn" data-gd-inv="' + esc(d.id) + '" style="background:#dcfce7;color:#15803d;flex:1">' +
        (d.src === 'purchase' ? '💵 دفعة للمورّد · الدفعات' : d.src === 'order' ? '📦 فتح الأوردر (💰 تم التحصيل منه)' : '💵 تحصيل · فتح الفاتورة') + '</button></div></div>';
  }
  function filtered(list) {
    var q = normName(ST.q);
    return (list || []).filter(function (d) {
      if (!d || d.voided) return false;
      if (ST.dir !== 'all' && d.direction !== ST.dir) return false;
      if (ST.src !== 'all' && (d.src || 'manual') !== ST.src) return false;
      var o = isOpen(d);
      if (ST.status === 'open' && !o) return false;
      if (ST.status === 'paid' && o) return false;
      if (ST.status === 'late' && !overdue(d)) return false;
      if (!q) return true;
      return normName([d.person_name, d.note, d.linked_invoice_number, d.ref, d.no, d.branch, d.amount, fmtD(d.created_at)].join(' ')).indexOf(q) >= 0;
    }).sort(newest);
  }
  /* القسم بتبويب الديون — c = حاوية */
  /* (ACC-F03) كلّ الأشخاص: الديون + الودائع + اللي معن أغراضنا */
  function everyone() { var R = allRows(), P = persons(R); return global.GMTPeople ? global.GMTPeople.extend(P, R) : P; }
  var _ppP = null;
  function peopleLib() {
    if (global.GMTPeople) return global.GMTPeople.load();
    return _ppP || (_ppP = new Promise(function (res, rej) {
      var sc = doc.createElement('script'); sc.src = 'gmt-people.js?v=20261215b2639'; sc.onload = function () { global.GMTPeople ? res(global.GMTPeople.load()) : rej(new Error('ملفّ ناقص')); };
      sc.onerror = function () { _ppP = null; sc.remove(); rej(new Error('ما وصل الملفّ')); }; doc.head.appendChild(sc);
    }));
  }
  function renderSection(el) {
    if (!el || !CTX) return;
    ensureCss();
    if (isAdm() && !el.__pp) { el.__pp = 1; peopleLib().then(function () { if (el.isConnected) renderSection(el); }).catch(function () { el.__pp = 0; }); }
    var all = allRows();
    var bySrc = function (k) { return all.filter(function (d) { return (d.src || 'manual') === k && isOpen(d); }); };
    var owedMe = all.filter(function (d) { return d.direction === 'owed_to_me' && isOpen(d); }), iOwe = all.filter(function (d) { return d.direction === 'i_owe' && isOpen(d); });
    var tot = function (a) { return a.reduce(function (s, d) { return s + remainOf(d); }, 0); };
    var late = all.filter(function (d) { return overdue(d); });
    var P = everyone();
    var list = filtered(all);
    var body = ST.view === 'persons'
      ? (global.GMTPeople && !ST.q ? global.GMTPeople.hints(P) : '') + (P.filter(function (p) { var q = normName(ST.q); return !q || (p.find || p.key).indexOf(q) >= 0; }).map(function (p) {
          return '<div class="gd-card" data-gd-person="' + esc(p.key) + '" style="cursor:pointer"><div class="gd-row"><div><div style="font-size:13.5px;font-weight:900">👤 ' + esc(p.name) + (window.GMTCustFile ? GMTCustFile.icon(p.phone, p.name) : '') + '</div>' +
            '<div style="font-size:11px;color:#64748b;font-weight:700">' + (p.count ? p.count + ' سجلّ · ' + p.open + ' مفتوح · آخر شي ' + fmtD(p.last) : 'بلا ديون') + '</div></div>' +
            '<div style="text-align:left;font-size:12px;font-weight:800">' + (p.owedMe > 0.005 ? '<div style="color:#b91c1c">إلي عنده ' + money(p.owedMe) + '</div>' : '') + (p.iOwe > 0.005 ? '<div style="color:#334155">إلو عندي ' + money(p.iOwe) + '</div>' : '') +
            (p.owedMe > 0.005 && p.iOwe > 0.005 ? '<div style="color:#0f172a">الصافي ' + (p.net >= 0 ? 'إلي ' : 'إلو ') + money(Math.abs(p.net)) + '</div>' : '') + (global.GMTPeople ? global.GMTPeople.lines(p) : '') + (p.open || p.trust || p.pcs ? '' : '<div style="color:#15803d">✅ خالص</div>') + '</div></div></div>';
        }).join('') || '<div style="color:#64748b;font-weight:700;font-size:12px;padding:10px">ما في أشخاص بهالبحث</div>')
      : (list.map(debtCard).join('') || '<div style="color:#64748b;font-weight:700;font-size:12px;padding:10px">ما في ديون بهالفلتر' + (ST.status === 'open' ? ' — جرّب «الكلّ»' : '') + '</div>');
    el.innerHTML =
      '<div class="gd-k">' +
        '<div style="background:#fef2f2;border-color:#fecaca"><span>💰 إلي عند الناس (بيدفعولي)</span><b style="color:#b91c1c" data-gd-tot-owed>' + money(tot(owedMe)) + '</b><span>' + owedMe.length + ' دين مفتوح</span></div>' +
        '<div><span>💸 إلن عندي (بدفعلن)</span><b style="color:#334155" data-gd-tot-iowe>' + money(tot(iOwe)) + '</b><span>' + iOwe.length + ' دين مفتوح</span></div>' +
        '<div style="' + (late.length ? 'background:#fff7ed;border-color:#fed7aa' : '') + '"><span>⏰ متأخّر عن موعده</span><b style="color:' + (late.length ? '#c2410c' : '#64748b') + '">' + late.length + '</b><span>' + P.length + ' شخص</span></div>' +
      '</div>' +
      (_evOk ? '' : '<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;color:#9a3412;margin-bottom:8px">⚠️ سجلّ الدفعات ما تحمّل — الأرقام هي المبالغ الأصلية. حدّث الصفحة.</div>') +
      '<div class="gd-bar">' +
        '<input data-gd-q placeholder="🔎 دوّر بالاسم · الملاحظة · رقم الفاتورة · المبلغ…" value="' + esc(ST.q) + '">' +
        '<select data-gd-dir><option value="all">الاتجاهين</option><option value="owed_to_me">💰 إلي عندن</option><option value="i_owe">💸 إلن عندي</option></select>' +
        '<select data-gd-src><option value="all">كلّ المصادر</option><option value="manual">✍️ ديون يدوية (' + bySrc('manual').length + ')</option><option value="sale">🧾 فواتير بيع بالدين (' + bySrc('sale').length + ')</option><option value="purchase">🛒 فواتير شراء مو مدفوعة (' + bySrc('purchase').length + ')</option><option value="order">📦 أوردرات بانتظار التحصيل (' + bySrc('order').length + ')</option></select>' +
        '<select data-gd-status><option value="open">المفتوحة</option><option value="late">المتأخّرة</option><option value="paid">المسدَّدة</option><option value="all">الكلّ</option></select>' +
        '<button class="gd-btn" data-gd-view aria-pressed="' + (ST.view === 'persons') + '">' + (ST.view === 'persons' ? '📋 الديون' : '👥 الأشخاص') + '</button>' +
        '<button class="gd-btn" data-gd-print>🖨️ طباعة</button><button class="gd-btn" data-gd-csv>⬇️ Excel</button>' + (isAdm() ? '<button class="gd-btn" data-gd-cupanel title="ودائع · إعارة · صيانة — نفس السجلّ اللي بالجرد">🎒 أغراضنا عند ناس</button>' : '') +
      '<button class="gd-btn" data-gd-jnew title="جمعية: أقساط بتدفعها وقبضة بتستلمها — مو ربح ولا مصروف">🤝 جمعية جديدة</button>' +
      '</div><div data-gd-jam></div><div data-gd-list>' + body + '</div>';
    jamRender(el.querySelector('[data-gd-jam]'));
    /* (ACC-D04d) مجموع الجمعيات بمربّعات الديون فوق: الصافي لحالو (مو ربح ولا دين زبون) */
    if (jams().length) jamLib().then(function (J) {
      var net = jams().reduce(function (t, d) { var S = J.summary(d, evsOf(d)); return t + (S ? S.net : 0); }, 0), k = el.querySelector('.gd-k');
      if (!k || k.querySelector('[data-gd-jtot]')) return;
      var c = doc.createElement('div'); c.setAttribute('data-gd-jtot', ''); c.style.cssText = 'background:#eef2ff;border-color:#c7d2fe';
      c.innerHTML = '<span>🤝 الجمعيات (صافي)</span><b style="color:' + (net >= 0 ? '#15803d' : '#b91c1c') + '">' + (net >= 0 ? 'إلي ' : 'عليّ ') + money(Math.abs(net)) + '</b><span>' + jams().length + ' جمعية · مو ربح</span>';
      k.appendChild(c);
    }).catch(function () {});
    el.querySelector('[data-gd-dir]').value = ST.dir; el.querySelector('[data-gd-status]').value = ST.status; el.querySelector('[data-gd-src]').value = ST.src;
    if (!el.__gdWired) { wire(el); el.__gdWired = 1; }
  }
  function wire(el) {
    el.addEventListener('input', function (e) {
      if (e.target.matches('[data-gd-q]')) { ST.q = e.target.value; var pos = e.target.selectionStart; renderSection(el); var i = el.querySelector('[data-gd-q]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (_) {} } }
    });
    el.addEventListener('change', function (e) {
      if (e.target.matches('[data-gd-dir]')) { ST.dir = e.target.value; renderSection(el); }
      if (e.target.matches('[data-gd-status]')) { ST.status = e.target.value; renderSection(el); }
      if (e.target.matches('[data-gd-src]')) { ST.src = e.target.value; renderSection(el); }
    });
    el.addEventListener('click', function (e) { if (global.GMTPeople && global.GMTPeople.click(e, '', everyone, function () { renderSection(el); })) return; onAction(e, function () { renderSection(el); }); });
  }
  async function onAction(e, after) {
    var j = e.target.closest('[data-gd-jnew],[data-gd-jpay],[data-gd-jgot],[data-gd-jsched]');
    if (j) { e.preventDefault(); try { if (await jamAction(j)) { enrich(CTX.debts(), EVENTS); after(); if (CTX.rerender) CTX.rerender(); } } catch (err) { GMTAsk.alert('تعذّر: ' + (global.GMTApiErr ? GMTApiErr.say(err) : (err && err.message) || err)); } return; }
    var t = e.target.closest('[data-gd-pay],[data-gd-edit],[data-gd-log],[data-gd-void],[data-gd-person],[data-gd-view],[data-gd-print],[data-gd-csv],[data-gd-rev],[data-gd-inv],[data-gd-doc],[data-gd-cupanel]');
    if (!t) return;
    e.preventDefault();
    var get = function (a) { return t.getAttribute(a); };
    try {
      if (t.hasAttribute('data-gd-view')) { ST.view = ST.view === 'persons' ? 'debts' : 'persons'; after(); return; }
      if (t.hasAttribute('data-gd-print')) { printList(filtered(allRows())); return; }
      if (t.hasAttribute('data-gd-cupanel')) { openCustody(); return; }
      if (t.hasAttribute('data-gd-csv')) { csvList(filtered(allRows())); return; }
      if (t.hasAttribute('data-gd-inv')) { var r = invRows().find(function (x) { return String(x.id) === get('data-gd-inv'); }); if (r && CTX.openInvoice) CTX.openInvoice(r); return; }
      if (t.hasAttribute('data-gd-doc')) { printDoc(find(get('data-gd-doc'))); return; }
      if (t.hasAttribute('data-gd-person')) { openPerson(get('data-gd-person')); return; }
      var d = find(get('data-gd-pay') || get('data-gd-edit') || get('data-gd-log') || get('data-gd-void') || get('data-gd-rev-debt'));
      var changed = false;
      if (t.hasAttribute('data-gd-pay')) changed = await pay(d);
      else if (t.hasAttribute('data-gd-edit')) changed = await edit(d);
      else if (t.hasAttribute('data-gd-log')) { openLog(d); return; }
      else if (t.hasAttribute('data-gd-void')) changed = await voidDebt(d);
      else if (t.hasAttribute('data-gd-rev')) changed = await reverse(find(get('data-gd-rev-debt')), get('data-gd-rev'));
      if (changed) { enrich(CTX.debts(), EVENTS); after(); refreshOpen(); if (CTX.rerender) CTX.rerender(); }
    } catch (err) { (global.GMTAsk ? GMTAsk.alert('تعذّر: ' + (window.GMTApiErr ? GMTApiErr.say(err) : (err && (window.GMTApiErr ? GMTApiErr.say(err) : err.message) || err))) : toast('تعذّر: ' + (err && (window.GMTApiErr ? GMTApiErr.say(err) : err.message)), 'err')); }
  }
  function find(id) { return (CTX.debts() || []).find(function (x) { return String(x.id) === String(id); }); }

  /* ── دين جديد ── */
  function knownNames() {
    var s = {}; (CTX && CTX.debts() || []).forEach(function (d) { if (d && d.person_name) s[String(d.person_name).trim()] = 1; });
    try { (CTX.customers ? CTX.customers() : []).forEach(function (c) { if (c && c.name) s[String(c.name).trim()] = 1; }); } catch (_) {}
    return Object.keys(s).slice(0, 800);
  }
  function overlay(title, html) {
    ensureCss();
    var old = doc.getElementById('gdebt-ov'); if (old) old.remove();
    var ov = doc.createElement('div'); ov.id = 'gdebt-ov'; ov.setAttribute('data-gmt-modal', '');
    ov.innerHTML = '<div class="bx"><div class="hd"><div style="flex:1;font-size:15px;font-weight:900">' + title + '</div><button class="gd-btn" data-gmt-close data-gd-close style="background:rgba(255,255,255,.15);color:#fff">→ رجوع</button></div><div class="bd">' + html + '</div></div>';
    doc.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-gd-close]')) ov.remove(); });
    return ov;
  }
  function openNew(pre) {
    pre = pre || {};
    var dir = pre.direction || 'owed_to_me';
    var ov = overlay('➕ دين جديد',
      '<div class="gd-f">' +
      '<div style="font-size:11.5px;color:#475569;font-weight:700;margin-bottom:6px">مين لازم يدفع لمين؟</div>' +
      '<div class="gd-dir"><button data-gd-d="owed_to_me" aria-pressed="' + (dir === 'owed_to_me') + '">💰 إلي عنده<small>هو بيدفعلي (بعته بالدين · سلّفته)</small></button>' +
        '<button data-gd-d="i_owe" aria-pressed="' + (dir === 'i_owe') + '">💸 إلو عندي<small>أنا بدفعله (أخدت منه بالدين · استلفت)</small></button></div>' +
      '<label>اسم الشخص/الجهة *</label><input id="gd-name" list="gd-names" autocomplete="off" value="' + esc(pre.person_name || '') + '" placeholder="اكتب أو اختار من الموجودين"><datalist id="gd-names">' + knownNames().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<div data-gd-hint style="font-size:11px;font-weight:800;color:#0369a1;margin-top:3px"></div>' +
      '<label>المبلغ $ *</label><input id="gd-amount" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="' + esc(pre.amount || '') + '">' +
      '<label>هل تحرّك مال هلّق؟</label><select id="gd-cash"><option value="">لا — دين بلا كاش (قديم · بضاعة · حساب)</option><option value="admin">نعم — طلع/دخل من صندوق الإدارة</option></select>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>تاريخ الدين</label><input id="gd-at" type="date" value="' + today() + '"></div><div><label>موعد الدفع (اختياري)</label><input id="gd-due" type="date"></div></div>' +
      '<label>ربط بفاتورة/أوردر (اختياري)</label><input id="gd-inv" dir="ltr" value="' + esc(pre.linked_invoice_number || '') + '" placeholder="رقم الفاتورة">' +
      '<label>ملاحظة</label><input id="gd-note" value="' + esc(pre.note || '') + '" placeholder="سبب الدين…">' +
      '<div data-gd-err style="color:#b91c1c;font-weight:800;font-size:12px;margin-top:8px"></div>' +
      '<button class="gd-btn" data-gd-save style="width:100%;margin-top:12px;padding:12px;background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;font-size:14px">💾 حفظ الدين</button></div>');
    var hint = function () {
      var k = pk(ov.querySelector('#gd-name').value), p = k && persons(allRows()).find(function (x) { return x.key === k; });
      ov.querySelector('[data-gd-hint]').textContent = p ? ('👤 موجود: ' + (p.owedMe > 0.005 ? 'إلي عنده ' + money(p.owedMe) + ' ' : '') + (p.iOwe > 0.005 ? 'إلو عندي ' + money(p.iOwe) : '') + (p.open ? '' : 'خالص')) : '';
    };
    if (pre.cash_box) ov.querySelector('#gd-cash').value = pre.cash_box;   /* (A1200) «دين/سلفة استلمتها نقداً» من زرّ «دخل مال للصندوق» */
    ov.querySelector('#gd-name').addEventListener('input', hint); hint();
    ov.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-gd-d]');
      if (b) { dir = b.getAttribute('data-gd-d'); ov.querySelectorAll('[data-gd-d]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
      if (!e.target.closest('[data-gd-save]')) return;
      var sv = e.target.closest('[data-gd-save]'); if (sv.disabled) return;
      var v = function (id) { return (ov.querySelector('#' + id).value || '').trim(); };
      var err = ov.querySelector('[data-gd-err]'), amount = parseFloat(v('gd-amount'));
      if (!v('gd-name')) { err.textContent = 'اكتب اسم الشخص'; ov.querySelector('#gd-name').focus(); return; }
      if (!(amount > 0)) { err.textContent = 'اكتب مبلغ أكبر من صفر'; ov.querySelector('#gd-amount').focus(); return; }
      sv.disabled = true; sv.textContent = '⏳ عم يحفظ…';
      try {
        var at = v('gd-at') || today();
        var row = { direction: dir, person_name: v('gd-name'), amount: r2(amount), note: v('gd-note') || null, linked_invoice_number: v('gd-inv') || null,
                    due_date: v('gd-due') || null, cash_box: v('gd-cash') || null, settled: false, created_by: who(),
                    created_at: at === today() ? new Date().toISOString() : new Date(at + 'T12:00:00').toISOString() };
        var rec = rows(await global.sb('POST', '/rest/v1/gmt_manual_debts', row, { Prefer: 'return=representation' }))[0];
        if (!rec || !rec.id) throw new Error('القاعدة ما رجّعت الدين المحفوظ');
        CTX.debts().unshift(rec);
        try { await addEvent(rec, 'create', { amount: rec.amount, cash_box: row.cash_box, at: at, note: row.note }); }
        catch (e2) { toast('⚠️ الدين انحفظ بس حدث السجلّ ما انكتب: ' + e2.message, 'warn'); }
        audit('debt_create', rec, { newValue: (DIR[dir].t) + ' ' + money(rec.amount) + (row.cash_box ? ' · من/إلى صندوق الإدارة' : ' · بلا حركة كاش') });
        enrich(CTX.debts(), EVENTS);
        ov.remove(); toast('✅ انحفظ الدين — ' + DIR[dir].t + ' ' + money(rec.amount), 'ok');
        if (CTX.rerender) CTX.rerender();
      } catch (e3) { err.textContent = 'ما انحفظ: ' + (e3.message || e3) + ' — جرّب مرّة تانية'; sv.disabled = false; sv.textContent = '💾 حفظ الدين'; }
    });
    setTimeout(function () { var i = ov.querySelector(pre.person_name ? '#gd-amount' : '#gd-name'); if (i) i.focus(); }, 30);
  }

  /* ── دفعة / شطب ── */
  async function pay(d) {
    if (!d) return false;
    var rem = remainOf(d), D = DIR[d.direction] || DIR.owed_to_me;
    var v = await GMTAsk.form((d.direction === 'owed_to_me' ? '💵 أخدت من ' : '💵 دفعت لـ') + d.person_name + '\nالباقي: ' + money(rem) + ' (' + D.t + ')', {
      title: '💵 دفعة دين', okText: 'سجّل',
      fields: [{ k: 'kind', label: 'نوعها', options: [{ v: 'payment', t: 'دفعة (مصاري)' }, { v: 'writeoff', t: 'شطب — مسامحة بلا مصاري' }], value: 'payment' },
               { k: 'amount', label: 'المبلغ $ (الباقي كلّه مكتوب — غيّره للدفعة الجزئية)', type: 'number', value: rem.toFixed(2), dir: 'ltr' },
               { k: 'cash', label: 'المصاري دخلت/طلعت من صندوق الإدارة؟', options: [{ v: 'admin', t: 'نعم — صندوق الإدارة' }, { v: '', t: 'لا — مقاصّة/حساب تاني/شخصي' }], value: 'admin' },
               { k: 'at', label: 'التاريخ', type: 'date', value: today() },
               { k: 'note', label: 'ملاحظة (اختياري)', value: '' }],
      submit: function (x) {
        var a = parseFloat(x.amount);
        if (!(a > 0)) return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' };
        if (a > rem + 0.005 && !(d.direction === 'i_owe' && x.kind !== 'writeoff')) return { error: 'أكبر من الباقي (' + money(rem) + ') — إذا دفع زيادة سجّل الزيادة دين جديد بالاتجاه المعاكس', field: 'amount' };
        return { result: x };
      } });
    var x = v && (v.result || v); if (!x) return false;
    var a = r2(parseFloat(x.amount)), kind = x.kind === 'writeoff' ? 'writeoff' : 'payment', over = r2(a - rem);
    /* (ACC-Y01① · seq 3193 «ننبّه ونسمح») رجّعناله أكتر من حقّه ⇐ تنبيه، والزيادة بتصير دين إلنا عنده */
    if (over > 0.005) {
      if (!await GMTAsk.confirm('⚠️ هاد أكتر من حقّه: إلو ' + money(rem) + ' وعم تعطيه ' + money(a) + '.\nإذا كمّلت، الزيادة ' + money(over) + ' بتتسجّل دين إلك عنده.', { title: 'أكتر من حقّه', okText: 'كمّل', cancelText: 'رجوع' })) return false;
      a = rem;
    } else over = 0;
    await addEvent(d, kind, { amount: a, cash_box: kind === 'payment' ? (x.cash || null) : null, at: x.at || today(), note: x.note || null, before: { remaining: rem }, after: { remaining: r2(rem - a) } });
    await syncSettled(d);
    audit(kind === 'payment' ? 'debt_payment' : 'debt_writeoff', d, { oldValue: money(rem), newValue: money(rem - a), reason: x.note || '' });
    if (over) {
      try {
        var nt = 'زيادة رجعت لإلو فوق حقّه';
        var ex = rows(await global.sb('POST', '/rest/v1/gmt_manual_debts', { direction: 'owed_to_me', person_name: d.person_name, phone: d.phone || null, amount: over, note: nt, cash_box: x.cash || null, settled: false, created_by: who(), created_at: new Date().toISOString() }, { Prefer: 'return=representation' }))[0];
        if (!ex || !ex.id) throw new Error('القاعدة ما رجّعت الدين');
        CTX.debts().unshift(ex);
        await addEvent(ex, 'create', { amount: over, cash_box: x.cash || null, at: x.at || today(), note: nt });
        audit('debt_overpay', ex, { newValue: money(over) + ' فوق ' + money(rem) });
      } catch (e) { await GMTAsk.alert('انسجّل حقّه ' + money(a) + '، بس الزيادة ' + money(over) + ' ما انسجّلت كاملة: ' + (e.message || e) + '\nتأكّد من ديون ' + d.person_name + ' قبل ما تسجّلها بإيدك.', { title: 'الزيادة ناقصة' }); return true; }
      toast('✅ خلص حقّه ' + money(a) + ' · والزيادة ' + money(over) + ' صارت إلك عنده', 'ok'); return true;
    }
    toast('✅ ' + KIND[kind] + ' ' + money(a) + ' — الباقي ' + money(Math.max(0, rem - a)), 'ok');
    return true;
  }
  async function reverse(d, evId) {
    var ev = EVENTS.find(function (e) { return String(e.id) === String(evId); });
    if (!d || !ev) return false;
    var why = await GMTAsk.prompt('↩️ عكس «' + KIND[ev.kind] + ' ' + money(ev.amount) + '» تاريخ ' + fmtD(ev.at || ev.created_at) + '\nالحدث ما بينمسح — بينكتب حدث عكس فوقه.\nليش؟', { title: 'عكس حركة', must: true, suggest: ['انسجّلت بالغلط', 'المبلغ غلط', 'مكرّرة', 'رجّعنا المصاري'] });
    if (why == null) return false;
    if (!String(why).trim()) { toast('السبب إجباري', 'err'); return false; }
    var before = remainOf(d);
    await addEvent(d, 'reverse', { amount: ev.amount, ref_event: ev.id, cash_box: ev.cash_box || null, note: String(why).trim(), before: { remaining: before } });
    await syncSettled(d);
    audit('debt_reverse', d, { oldValue: KIND[ev.kind] + ' ' + money(ev.amount), reason: String(why).trim() });
    return true;
  }
  /* ── تعديل (من/إلى بالسجلّ) ── */
  async function edit(d) {
    if (!d) return false;
    var S = summarize(d, byDebt(EVENTS)[String(d.id)]);
    var v = await GMTAsk.form('✏️ تعديل دين ' + d.person_name + (S.paid > 0 ? '\nمدفوع منه ' + money(S.paid) + ' — المبلغ ما بيصير أقلّ من هيك' : ''), {
      title: '✏️ تعديل الدين', okText: 'حفظ التعديل',
      fields: [{ k: 'person_name', label: 'الاسم', value: d.person_name || '' },
               { k: 'direction', label: 'الاتجاه', options: [{ v: 'owed_to_me', t: '💰 إلي عنده (هو بيدفعلي)' }, { v: 'i_owe', t: '💸 إلو عندي (أنا بدفعله)' }], value: d.direction },
               { k: 'amount', label: 'المبلغ الأصلي $', type: 'number', value: num(d.amount).toFixed(2), dir: 'ltr' },
               { k: 'due_date', label: 'موعد الدفع', type: 'date', value: d.due_date || '' },
               { k: 'note', label: 'ملاحظة', value: d.note || '' },
               { k: 'why', label: 'سبب التعديل (بينكتب بالسجلّ)', value: '' }],
      submit: function (x) {
        var a = parseFloat(x.amount);
        if (!String(x.person_name || '').trim()) return { error: 'الاسم فاضي', field: 'person_name' };
        if (!(a > 0)) return { error: 'المبلغ لازم أكبر من صفر', field: 'amount' };
        if (a + 0.005 < S.paid + S.writeoff) return { error: 'المدفوع والمشطوب ' + money(S.paid + S.writeoff) + ' — المبلغ ما بيصير أقلّ', field: 'amount' };
        if (x.direction !== d.direction && (S.paid > 0 || S.writeoff > 0)) return { error: 'عليه دفعات — ما بيتقلب اتجاهه. اعكس الدفعات أوّل أو سجّل دين جديد', field: 'direction' };
        return { result: x };
      } });
    var x = v && (v.result || v); if (!x) return false;
    var keys = ['person_name', 'direction', 'amount', 'due_date', 'note'], before = {}, after = {}, ch = 0;
    keys.forEach(function (k) {
      var nv = k === 'amount' ? r2(parseFloat(x[k])) : (String(x[k] || '').trim() || null), ov = k === 'amount' ? r2(d[k]) : (d[k] == null || d[k] === '' ? null : d[k]);
      if (String(nv) !== String(ov)) { before[k] = ov; after[k] = nv; ch++; }
    });
    if (!ch) { toast('ما تغيّر شي', 'info'); return false; }
    after.updated_at = new Date().toISOString();
    var r = await patchDebt(d.id, after);
    if (!r.length) throw new Error('التعديل ما وصل للقاعدة');
    delete after.updated_at;
    Object.keys(after).forEach(function (k) { d[k] = after[k]; });
    await addEvent(d, 'edit', { before: before, after: after, note: String(x.why || '').trim() || null });
    await syncSettled(d);
    audit('debt_edit', d, { oldValue: JSON.stringify(before), newValue: JSON.stringify(after), reason: String(x.why || '').trim() });
    toast('✅ انحفظ التعديل', 'ok');
    return true;
  }
  async function voidDebt(d) {
    if (!d) return false;
    var S = summarize(d, byDebt(EVENTS)[String(d.id)]);
    var why = await GMTAsk.prompt('🗑 إبطال دين ' + d.person_name + ' ' + money(d.amount) + '\nما بينحذف — بيختفي من القائمة وبيضل بالسجلّ.' + (S.paid > 0 ? '\n⚠️ عليه دفعات ' + money(S.paid) + ' — إذا انسجّل غلط، سجّله صحّ بعدين.' : '') + '\nليش؟', { title: 'إبطال دين', must: true, suggest: ['انسجّل بالغلط', 'مكرّر', 'المبلغ غلط', 'كان تجربة'] });
    if (why == null) return false;
    if (!String(why).trim()) { toast('سبب الإبطال إجباري', 'err'); return false; }
    await patchDebt(d.id, { voided: true, voided_at: new Date().toISOString(), voided_by: who(), void_reason: String(why).trim(), updated_at: new Date().toISOString() });
    d.voided = true;
    try { await addEvent(d, 'void', { note: String(why).trim(), before: { amount: d.amount, remaining: S.remain } }); } catch (_) {}
    audit('debt_void', d, { oldValue: money(d.amount), reason: String(why).trim() });
    toast('✅ انبطل (محفوظ للتدقيق)', 'ok');
    return true;
  }

  /* ── السجلّ · كشف الشخص · الطباعة ── */
  function evLine(e, d) {
    var undone = EVENTS.some(function (x) { return x.kind === 'reverse' && String(x.ref_event) === String(e.id); });
    var txt = KIND[e.kind] || e.kind;
    if (e.kind === 'edit') txt += ': ' + Object.keys(e.after || {}).map(function (k) { return k + ' ' + esc((e.before || {})[k]) + ' ⇐ ' + esc((e.after || {})[k]); }).join(' · ');
    return '<div class="gd-ev" data-ev-kind="' + esc(e.kind) + '"' + (undone ? ' style="opacity:.55;text-decoration:line-through"' : '') + '><b>' + fmtD(e.at || e.created_at) + '</b> · ' + txt +
      (num(e.amount) && e.kind !== 'edit' ? ' <b dir="ltr">' + money(e.amount) + '</b>' : '') + (e.cash_box === 'admin' ? ' · 🏦 صندوق الإدارة' : '') +
      (e.note ? ' · ' + esc(e.note) : '') + ' <span style="color:#94a3b8">(' + esc(e.created_by || '') + ')</span>' +
      ((e.kind === 'payment' || e.kind === 'writeoff') && !undone && d ? ' <button class="gd-btn" data-gd-rev="' + esc(e.id) + '" data-gd-rev-debt="' + esc(d.id) + '" style="padding:2px 8px;font-size:10.5px;background:#fef2f2;color:#b91c1c">↩️ عكس</button>' : '') + '</div>';
  }
  function openLog(d) {
    if (!d) return;
    var evs = (byDebt(EVENTS)[String(d.id)] || []).slice().sort(newest);
    var ov = overlay('📜 سجلّ دين ' + esc(d.person_name),
      '<div style="font-size:12px;font-weight:800;margin-bottom:8px">' + (DIR[d.direction] || DIR.owed_to_me).t + ' · الأصل ' + money(d.amount) + ' · الباقي <b>' + money(remainOf(d)) + '</b></div>' +
      (evs.length ? evs.map(function (e) { return evLine(e, d); }).join('') : '<div style="color:#64748b;font-size:12px">ما في أحداث — دين قديم قبل السجلّ (سُجّل ' + fmtD(d.created_at) + ')</div>'));
    ov.setAttribute('data-gd-open', 'log:' + d.id);
    ov.addEventListener('click', function (e) { onAction(e, function () {}); });   /* refreshOpen بيعيد فتحها */
  }
  function personData(key) {
    var ds = allRows().filter(function (d) { return pk(d.person_name) === key; }).sort(newest);
    var p = everyone().find(function (x) { return x.key === key; }) || persons(ds)[0] || { name: key, owedMe: 0, iOwe: 0, net: 0 };
    var evs = []; ds.forEach(function (d) { (byDebt(EVENTS)[String(d.id)] || []).forEach(function (e) { evs.push({ e: e, d: d }); }); });
    evs.sort(function (a, b) { return newest(a.e, b.e); });
    return { ds: ds, p: p, evs: evs };
  }
  /* ── (ADMIN-D01b) ربط العُهد بالشخص — قراءة بس، ما بيندمج شي بالقاعدة ── */
  function phoneKey(p) {
    if (global.GMTCustCache && GMTCustCache._phoneKey) return GMTCustCache._phoneKey(p);
    var d = String(p == null ? '' : p).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, '').replace(/^(00963|963|0)/, '');
    return d.length >= 7 ? d : '';
  }
  /* الهاتف أوّلاً · الاسم المطابق حرفياً بس لمّا الهاتف ناقص بجهة · أيّ شكّ ⇐ «احتمال يكون هو» (maybe) بلا دمج
     rows = كلّ الديون (لنعرف إذا نفس الرقم لشخصين) · cust = صفوف gmt_custody */
  function custodyMatch(person, rows, cust) {
    var key = person && person.key, own = {}, share = {}, out = { sure: [], maybe: [] };
    (rows || []).forEach(function (d) { var k = d && !d.voided && phoneKey(d.phone); if (!k) return; if (pk(d.person_name) === key) own[k] = 1; else (share[k] = share[k] || {})[pk(d.person_name)] = 1; });
    if (person && phoneKey(person.phone)) own[phoneKey(person.phone)] = 1;
    var L = (cust || []).filter(function (c) { return c && c.status !== 'closed'; }), nOwn = Object.keys(own).length;
    var sameNamePhones = {}; L.forEach(function (c) { var p = phoneKey(c.holder_phone); if (p && pk(c.holder_name) === key) sameNamePhones[p] = 1; });
    var nHold = Object.keys(sameNamePhones).length;
    L.forEach(function (c) {
      var p = phoneKey(c.holder_phone), same = !!key && pk(c.holder_name) === key;
      if (p && own[p]) {
        if (!same && share[p]) out.maybe.push({ rec: c, why: 'نفس الرقم مسجّل لأكتر من شخص' }); else out.sure.push({ rec: c, why: 'نفس الهاتف' });
      } else if (same) {
        if (p && nOwn) out.maybe.push({ rec: c, why: 'نفس الاسم بس رقم تاني' });
        else if (p ? nHold > 1 : (nOwn > 1 || nHold > 1)) out.maybe.push({ rec: c, why: 'نفس الاسم مسجّل بأكتر من رقم' });
        else out.sure.push({ rec: c, why: 'نفس الاسم' });
      }
    });
    return out;
  }
  function isAdm() { try { return !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) { return false; } }
  var _cuP = null;
  /* ── 🤝 الجمعية (ACC-D04c · الدراسة docs/studies/ACC-D04.md · المالك س1179 · C2428/C2430/C2431) ──
     الجمعية = صفّ بـgmt_manual_debts (person_name «جمعية: …» · amount 0 · note {"jam":…}) + أحداث:
     create = قسط دفعته (مصاري طلعت) · payment = القبضة (مصاري دخلت). الحساب كلّه بـgmt-jamiya.js (دالّة وحدة). */
  var _jmP = null;
  function jamLib() {
    if (global.GMTJamiya) return Promise.resolve(global.GMTJamiya);
    return _jmP || (_jmP = new Promise(function (res, rej) {
      var sc = doc.createElement('script'); sc.src = 'gmt-jamiya.js?v=20261215b1032'; sc.onload = function () { global.GMTJamiya ? res(global.GMTJamiya) : rej(new Error('ملفّ ناقص')); };
      sc.onerror = function () { _jmP = null; sc.remove(); rej(new Error('ملفّ الجمعية ما وصل — تأكّد من النت')); }; doc.head.appendChild(sc);
    }));
  }
  function jams() { return (CTX && CTX.debts() || []).filter(function (d) { return d && !d.voided && isJam(d); }); }
  function evsOf(d) { return EVENTS.filter(function (e) { return String(e.debt_id) === String(d.id); }); }
  var ST_AR = { paid: '✅', late: '⏰ متأخّر', due: '📌 هالشهر', next: '' };
  function jamRender(box) {
    if (!box) return; var L = jams(); if (!L.length) { box.innerHTML = ''; return; }
    jamLib().then(function (J) {
      box.innerHTML = L.map(function (d) {
        var S = J.summary(d, evsOf(d)); if (!S) return '';
        var nm = esc(String(d.person_name).replace(/^جمعية:\s*/, ''));
        var pos = S.net >= 0 ? '<b style="color:#15803d">إلي عندهم ' + money(S.net) + '</b>' : '<b style="color:#b91c1c">إلهم عندي ' + money(-S.net) + '</b>';
        return '<div class="gd-card" style="border-color:#c7d2fe;background:#eef2ff"><div class="gd-row"><div>' +
          '<div style="font-size:13.5px;font-weight:900">🤝 جمعية ' + nm + '</div>' +
          '<div style="font-size:11px;color:#475569;font-weight:700">' + S.members + ' مشترك · القسط ' + money(S.installment) + ' كلّ ' + S.day + ' بالشهر · دوري ' + (S.schedule.filter(function (x) { return x.payout; })[0] || {}).n + ' (' + S.payoutMonth + ')' + (S.payoutTaken ? ' · ✅ قبضت ' + money(S.received) : '') + '</div>' +
          '<div style="font-size:11.5px;font-weight:800;margin-top:3px">دفعت ' + money(S.paid) + ' · قبضت ' + money(S.received) + ' · ' + pos + '</div>' +
          (S.overdue > 0.005 ? '<div style="font-size:11.5px;font-weight:900;color:#c2410c">⏰ متأخّر ' + money(S.overdue) + '</div>' : '') +
          (S.remainingToPay > 0.005 ? '<div style="font-size:11px;color:#334155;font-weight:700">باقي عليّ ' + money(S.remainingToPay) + (S.nextDue ? ' · القسط الجاي ' + S.nextDue : '') + '</div>' : '<div style="font-size:11px;color:#15803d;font-weight:800">✅ خلصت الأقساط</div>') +
          '<div style="font-size:10.5px;color:#64748b;font-weight:700">ℹ️ القبضة مو ربح والقسط مو مصروف — الصافي بس بيدخل المركز المالي</div>' +
          '</div><div style="display:flex;flex-direction:column;gap:5px">' +
          (S.remainingToPay > 0.005 ? '<button class="gd-btn" data-gd-jpay="' + esc(d.id) + '">💵 قسط</button>' : '') +
          (S.payoutTaken ? '' : '<button class="gd-btn" data-gd-jgot="' + esc(d.id) + '">🎉 قبضت</button>') +
          '<button class="gd-btn" data-gd-jsched="' + esc(d.id) + '">📋 الجدول</button></div></div></div>';
      }).join('');
    }).catch(function (e) { box.innerHTML = '<div style="color:#b91c1c;font-size:12px;font-weight:800;padding:6px">⚠️ ' + esc(e.message) + '</div>'; });
  }
  var CASH_OPT = [{ v: 'admin', t: 'صندوق الإدارة' }, { v: '', t: 'شخصي/حساب تاني (ما بيمسّ الصندوق)' }];
  async function jamAction(t) {
    var J = await jamLib();
    if (t.hasAttribute('data-gd-jnew')) {
      var ym = today().slice(0, 7);
      var v = await GMTAsk.form('🤝 جمعية جديدة — الأقساط اللي بتدفعها مصاري إلك عندهم، والقبضة مصاري بتستردّها/بتستلفها. ولا شي منها ربح أو مصروف.', {
        title: '🤝 جمعية جديدة', okText: 'سجّل الجمعية',
        fields: [{ k: 'name', label: 'اسمها (مثلاً: الشباب · السوق)', value: '' },
                 { k: 'members', label: 'عدد المشتركين', type: 'number', value: '10', dir: 'ltr' },
                 { k: 'share', label: 'القسط $', type: 'number', value: '50', dir: 'ltr' },
                 { k: 'day', label: 'يوم الدفع بالشهر', type: 'number', value: '25', dir: 'ltr' },
                 { k: 'start', label: 'أوّل قسط بأيّ شهر (سنة-شهر)', value: ym, dir: 'ltr', placeholder: '2026-09' },
                 { k: 'turn', label: 'دوري رقم كم', type: 'number', value: '1', dir: 'ltr' },
                 { k: 'past', label: 'الأقساط اللي دفعتها لهلّق (بتنسجّل هلّق بتواريخها)', type: 'number', value: '0', dir: 'ltr' },
                 { k: 'got', label: 'قبضت؟', options: [{ v: '', t: 'لسّا' }, { v: '1', t: 'إي — قبضت القبضة' }], value: '' },
                 { k: 'cash', label: 'الأقساط والقبضة من/إلى', options: CASH_OPT, value: '' }],
        submit: function (x) {
          if (!String(x.name || '').trim()) return { error: 'اكتب اسم الجمعية', field: 'name' };
          var n = parseInt(x.members, 10), c = parseFloat(x.share), dd = parseInt(x.day, 10), k = parseInt(x.turn, 10), p = parseInt(x.past, 10) || 0;
          if (!(n >= 2)) return { error: 'المشتركين لازم ٢ أو أكتر', field: 'members' };
          if (!(c > 0)) return { error: 'اكتب القسط', field: 'share' };
          if (!(dd >= 1 && dd <= 28)) return { error: 'اليوم بين ١ و٢٨', field: 'day' };
          if (!/^\d{4}-\d{2}$/.test(String(x.start || '').trim())) return { error: 'اكتب الشهر هيك: 2026-09', field: 'start' };
          if (!(k >= 1 && k <= n)) return { error: 'دورك بين ١ و' + n, field: 'turn' };
          if (p < 0 || p > n) return { error: 'الأقساط المدفوعة بين ٠ و' + n, field: 'past' };
          return { result: x };
        } });
      var x = v && (v.result || v); if (!x) return false;
      var meta = { jam: { members: parseInt(x.members, 10), share: r2(parseFloat(x.share)), cur: 'USD', start: String(x.start).trim(), day: parseInt(x.day, 10), my_turn: parseInt(x.turn, 10), shares: 1 } };
      var row = { direction: 'owed_to_me', person_name: 'جمعية: ' + String(x.name).trim(), amount: 0, note: 'جمعية ' + JSON.stringify(meta), cash_box: x.cash || null, settled: false, created_by: who(), created_at: new Date().toISOString(), due_date: null };   /* بلا due_date: وإلّا تنبيه «ديون متأخّرة» (gmt-notify) بيعدّها دين متأخّر */
      var payDay = J._addMonths(meta.jam.start, meta.jam.my_turn - 1) + '-' + String(meta.jam.day).padStart(2, '0');
      var rec = rows(await global.sb('POST', '/rest/v1/gmt_manual_debts', row, { Prefer: 'return=representation' }))[0];
      if (!rec || !rec.id) throw new Error('القاعدة ما رجّعت الجمعية المحفوظة');
      CTX.debts().unshift(rec);
      var past = parseInt(x.past, 10) || 0;
      for (var i = 0; i < past; i++) await addEvent(rec, 'create', { amount: meta.jam.share, cash_box: x.cash || null, at: (function (a) { return a <= today() ? a : today(); })(J._addMonths(meta.jam.start, i) + '-' + String(meta.jam.day).padStart(2, '0')), note: 'قسط ' + (i + 1) + ' (تسجيل الموجود)' });
      if (x.got) await addEvent(rec, 'payment', { amount: r2(meta.jam.share * meta.jam.members), cash_box: x.cash || null, at: payDay <= today() ? payDay : today(), note: 'القبضة (تسجيل الموجود)' });
      audit('jamiya_create', rec, { newValue: meta.jam.members + ' × ' + money(meta.jam.share) + ' · دوري ' + meta.jam.my_turn + ' · ' + past + ' قسط مدفوع' + (x.got ? ' · قبضت' : '') });
      toast('✅ انسجّلت الجمعية', 'ok'); return true;
    }
    var d = find(t.getAttribute('data-gd-jpay') || t.getAttribute('data-gd-jgot') || t.getAttribute('data-gd-jsched')); if (!d) return false;
    var S = J.summary(d, evsOf(d));
    if (t.hasAttribute('data-gd-jsched')) {
      overlay('📋 جدول ' + esc(d.person_name), '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr style="background:#f1f5f9"><th>#</th><th>الاستحقاق</th><th>القسط</th><th>المدفوع</th><th>الحالة</th></tr>' +
        S.schedule.map(function (r) { return '<tr style="border-bottom:1px solid #e2e8f0' + (r.payout ? ';background:#fef9c3' : '') + '"><td>' + r.n + '</td><td dir="ltr">' + r.dueOn + '</td><td>' + money(r.amount) + '</td><td>' + money(r.paid) + '</td><td>' + (ST_AR[r.state] || '') + (r.payout ? ' 🎉 دوري — القبضة ' + money(S.payoutAmount) : '') + '</td></tr>'; }).join('') + '</table>');
      return false;
    }
    var got = t.hasAttribute('data-gd-jgot');
    var amt = got ? S.payoutAmount : (S.overdue > 0.005 ? Math.min(S.overdue + S.dueNow, S.remainingToPay) : Math.min(S.installment, S.remainingToPay));
    var w = await GMTAsk.form(got ? '🎉 قبضت جمعية ' + d.person_name.replace(/^جمعية:\s*/, '') + ' — مو ربح: بعدها بيصير عليك ' + money(S.remainingToPay) + ' أقساط' : '💵 قسط جمعية ' + d.person_name.replace(/^جمعية:\s*/, '') + (S.overdue > 0.005 ? '\n⏰ متأخّر ' + money(S.overdue) : ''), {
      title: got ? '🎉 القبضة' : '💵 قسط', okText: 'سجّل',
      fields: [{ k: 'amount', label: 'المبلغ $', type: 'number', value: r2(amt).toFixed(2), dir: 'ltr' },
               { k: 'cash', label: got ? 'دخلت على' : 'طلعت من', options: CASH_OPT, value: d.cash_box || '' },
               { k: 'at', label: 'التاريخ', type: 'date', value: today() }],
      submit: function (y) { var a = parseFloat(y.amount); if (!(a > 0)) return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' }; if (!got && a > S.remainingToPay + 0.005) return { error: 'أكبر من الباقي (' + money(S.remainingToPay) + ')', field: 'amount' }; return { result: y }; } });
    var y = w && (w.result || w); if (!y) return false;
    await addEvent(d, got ? 'payment' : 'create', { amount: r2(parseFloat(y.amount)), cash_box: y.cash || null, at: y.at || today(), note: got ? 'القبضة' : 'قسط' });
    audit(got ? 'jamiya_payout' : 'jamiya_installment', d, { newValue: money(parseFloat(y.amount)) });
    toast('✅ ' + (got ? 'انسجّلت القبضة ' : 'انسجّل القسط ') + money(parseFloat(y.amount)), 'ok'); return true;
  }
  function custodyLib() {
    if (global.GMTCustody) return Promise.resolve(global.GMTCustody);
    return _cuP || (_cuP = new Promise(function (res, rej) {
      var sc = doc.createElement('script'); sc.src = 'gmt-custody.js?v=20261215b3014'; sc.onload = function () { global.GMTCustody ? res(global.GMTCustody) : rej(new Error('ملفّ ناقص')); };
      sc.onerror = function () { _cuP = null; sc.remove(); rej(new Error('ما وصل الملفّ — تأكّد من النت وجرّب مرّة تانية')); }; doc.head.appendChild(sc);
    }));
  }
  /* لوحة الودائع/الإعارة/الصيانة نفسها (gmt-custody.js) — ما في لوحة تانية */
  function openCustody() { custodyLib().then(function (C) { C.openPanel(); }).catch(function (e) { toast(e.message, 'err'); }); }
  function fillCustody(ov, X) {
    var el = ov.querySelector('[data-gd-custody]'); if (!el) return;
    el.innerHTML = '<div style="font-size:12px;color:#64748b;font-weight:700;margin-bottom:8px">🎒 معه من أغراضنا: جارٍ التحميل…</div>';
    custodyLib().then(function (C) { return C.list('&status=eq.open').then(function (rows) {
      if (!el.isConnected) return;
      var R = custodyMatch(X.p, allRows(), rows), left = function (r) { return (r.items || []).filter(function (x) { return C._left(x) > 0; }); };
      var line = function (m) {
        var r = m.rec, K = C.KIND[C.kindOf(r)] || ['📦', r.kind], due = C.dueOf(r);
        return '<div class="gd-ev" data-gd-cu-row="' + esc(r.id) + '" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:180px;overflow-wrap:anywhere"><b>' + K[0] + ' ' + esc(K[1]) + '</b> · ' + left(r).map(function (x) { return esc(x.name || x.barcode) + ' × <b>' + C._left(x) + '</b>'; }).join(' · ') +
          '<div style="color:#64748b">من ' + fmtD(C.givenOf(r) || r.created_at) + (due ? ' · الرجوع ' + fmtD(due) + (C.isLate(r) ? ' <b style="color:#b91c1c">فات موعدها</b>' : '') : '') + ' · <span dir="ltr">' + esc(r.no || '') + '</span>' + (pk(r.holder_name) !== X.p.key || (global.GMTPeople && GMTPeople.row(X.p.key) && r.holder_name !== X.p.name) ? ' · مسجّلة باسم «' + esc(r.holder_name) + '»' : '') + (m.maybe ? ' · <b style="color:#b45309">' + esc(m.why) + '</b>' : '') + '</div></div>' + (r.no ? '<button class="gd-btn" data-gd-cu="' + esc(r.no) + '">فتح</button>' : '') + '</div>';
      };
      if (!R.sure.length && !R.maybe.length) { el.innerHTML = ''; return; }
      var pcs = R.sure.reduce(function (t, m) { return t + left(m.rec).reduce(function (a, x) { return a + C._left(x); }, 0); }, 0);
      el.innerHTML = '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:9px 12px;margin-bottom:10px;background:#fcfcfd">' + (R.sure.length ? '<div style="font-size:13px;font-weight:900" data-gd-cu-n="' + pcs + '">🎒 معه من أغراضنا — العدد ' + pcs + '</div>' + R.sure.map(line).join('') : '') +
        (R.maybe.length ? '<div data-gd-cu-maybe style="margin-top:8px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:7px 10px"><div style="font-size:12px;font-weight:900;color:#92400e">❓ احتمال يكون هو — مو محسوبة عليه</div>' + R.maybe.map(function (m) { return line({ rec: m.rec, why: m.why, maybe: 1 }); }).join('') + '</div>' : '') + '</div>';
    }); }).catch(function (e) { if (el.isConnected) el.innerHTML = '<div style="font-size:12px;color:#b91c1c;font-weight:700;margin-bottom:8px">🎒 أغراضنا اللي معه ما تحمّلت: ' + esc(e && e.message || e) + '</div>'; });
  }
  function openPerson(key) {
    key = global.GMTPeople ? global.GMTPeople.key(key) : key;
    var X = personData(key);
    var ov = overlay('👤 ' + esc(X.p.name) + ' — كشف حساب',
      '<div class="gd-k"><div style="background:#fef2f2;border-color:#fecaca"><span>💰 إلي عنده</span><b style="color:#b91c1c">' + money(X.p.owedMe) + '</b></div>' +
        '<div><span>💸 إلو عندي</span><b>' + money(X.p.iOwe) + '</b></div>' +
        '<div><span>الصافي</span><b style="color:' + (X.p.net >= 0 ? '#b91c1c' : '#334155') + '">' + (Math.abs(X.p.net) < 0.005 ? 'خالص ✅' : (X.p.net > 0 ? 'إلي ' : 'إلو ') + money(Math.abs(X.p.net))) + '</b></div>' + (X.p.trust > 0.005 ? '<div><span>🔐 أمانة إله (وديعة)</span><b style="color:#7c3aed" data-pp-trust>' + money(X.p.trust) + '</b></div>' : '') + '</div>' + (isAdm() && global.GMTPeople ? global.GMTPeople.sheet(key) : '') +
      '<div class="gd-bar"><button class="gd-btn" data-gd-new-for style="background:#0f172a;color:#fff">➕ دين جديد لإلو</button><button class="gd-btn" data-gd-pprint>🖨️ طباعة الكشف</button></div>' + (isAdm() ? '<div data-gd-custody></div>' : '') +
      '<div style="font-size:13px;font-weight:900;margin:4px 0 6px">الديون والفواتير (' + X.ds.length + ') — الأحدث فوق</div>' + X.ds.map(debtCard).join('') +
      '<div style="font-size:13px;font-weight:900;margin:12px 0 6px">📜 كلّ الحركات — الأحدث فوق</div>' +
      (X.evs.length ? X.evs.map(function (x) { return evLine(x.e, x.d); }).join('') : '<div style="color:#64748b;font-size:12px">ما في حركات مسجّلة بعد</div>'));
    X.p.key = key; ov.setAttribute('data-gd-open', 'person:' + key); fillCustody(ov, X);
    ov.addEventListener('click', function (e) {
      if (global.GMTPeople && global.GMTPeople.click(e, key, everyone, function (k) { openPerson(k || key); if (CTX.rerender) CTX.rerender(); })) return;
      if (e.target.closest('[data-gd-new-for]')) { openNew({ person_name: X.p.name }); return; }
      if (e.target.closest('[data-gd-pprint]')) { printPerson(X); return; }
      var cu = e.target.closest('[data-gd-cu]'); if (cu) { custodyLib().then(function (C) { return C.openDoc(cu.getAttribute('data-gd-cu')); }).catch(function (x) { toast(x.message, 'err'); }); return; }
      if (e.target.closest('[data-gd-person]')) { e.preventDefault(); return; }
      onAction(e, function () {});
    });
  }
  function refreshOpen() {
    var ov = doc && doc.getElementById('gdebt-ov'); if (!ov) return;
    var k = ov.getAttribute('data-gd-open') || '';
    if (k.indexOf('person:') === 0) openPerson(k.slice(7)); else if (k.indexOf('log:') === 0) openLog(find(k.slice(4)));
  }
  function tableOf(list) {
    return '<table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr><th>التاريخ</th><th>الشخص</th><th>المصدر</th><th>الاتجاه</th><th>الأصل</th><th>المدفوع</th><th>الباقي</th><th>الموعد</th><th>ملاحظة</th></tr></thead><tbody>' +
      list.map(function (d) { return '<tr><td>' + fmtD(d.created_at) + '</td><td>' + esc(d.person_name) + '</td><td>' + (SRC[d.src || 'manual'].t) + (d.ref ? ' ' + esc(d.ref) : '') + '</td><td>' + (DIR[d.direction] || DIR.owed_to_me).t + '</td><td>' + money(d.amount) + '</td><td>' + money(d._paid || 0) + '</td><td><b>' + money(remainOf(d)) + '</b></td><td>' + fmtD(d.due_date) + '</td><td>' + esc(d.note || '') + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function printWin(title, html) {
    if (!global.GMTPrintOpen) { toast('مكوّن الطباعة ما انحمّل — حدّث الصفحة', 'err'); return; }
    global.GMTPrintOpen('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;padding:16px}th{background:#f1f5f9}h2{margin:0 0 6px}</style></head><body>' +
      '<h2>' + esc(title) + '</h2><div style="font-size:11px;color:#64748b;margin-bottom:10px">' + new Date().toLocaleString('ar-SY') + '</div>' + html + '</body></html>', { say: function (m) { toast(m, 'err'); } });   /* (PRT-D01d) */
  }
  /* (ACC-F03 «فواتير الدين») سند لكلّ دين: الأصل · الدفعات (بلا المعكوسة) · الباقي · التوقيع — نفس شكل العقود (css/style.css) */
  function docHTML(d, evs) {
    var und = {}; (evs || []).forEach(function (e) { if (e.kind === 'reverse') und[String(e.ref_event)] = 1; });
    var L = (evs || []).filter(function (e) { return (e.kind === 'payment' || e.kind === 'writeoff') && !und[String(e.id)]; }).slice().sort(function (a, b) { return String(a.at || a.created_at).localeCompare(String(b.at || b.created_at)) || String(a.created_at || '').localeCompare(String(b.created_at || '')); });
    var rem = remainOf(d), mine = d.direction !== 'i_owe', nm = esc(d.person_name || '—'), left = num(d.amount), no = 'D-' + String(d.id).slice(0, 8).toUpperCase(), day = function (x) { return '<span dir="ltr">' + esc(String(x || '').slice(0, 10)) + '</span>'; };
    var row = function (k, v) { return '<tr><td class="k">' + k + '</td><td>' + v + '</td></tr>'; };
    return '<div class="sheet"><div class="c-head"><div class="logo">General Media Tech<small>جنرال ميديا تيك — سند دين</small></div><div class="meta">الرقم: <b style="color:#C00012" dir="ltr">' + esc(no) + '</b><br>طُبع: ' + day(today()) + '</div></div>' +
      '<div class="c-title">' + (rem > 0.005 ? 'سند دين' : 'سند دين — مسدَّد بالكامل') + '<small>' + (mine ? 'مبلغ مترتّب للشركة بذمّة: ' : 'مبلغ مترتّب على الشركة لصالح: ') + nm + '</small></div>' +
      '<table class="c-data">' + row(mine ? 'المدين' : 'الدائن', nm + (d.phone ? ' — <span dir="ltr">' + esc(d.phone) + '</span>' : '')) + row('المبلغ الأصلي', '<b dir="ltr">' + money(d.amount) + '</b>') + row('تاريخ الدين', day(d.created_at)) + (d.due_date ? row('موعد السداد', day(d.due_date)) : '') + (d.linked_invoice_number ? row('فاتورة', '<span dir="ltr">#' + esc(d.linked_invoice_number) + '</span>') : '') + (d.note ? row('البيان', esc(d.note)) : '') + '</table>' +
      (L.length ? '<table class="c-data c-table"><tr><th style="width:24%">التاريخ</th><th>الحركة</th><th style="width:20%">المبلغ</th><th style="width:20%">الباقي بعدها</th></tr>' + L.map(function (e) { left = r2(left - num(e.amount)); return '<tr><td>' + day(e.at || e.created_at) + '</td><td>' + (e.kind === 'writeoff' ? 'مسامحة' : 'دفعة') + (e.note ? ' — ' + esc(e.note) : '') + '</td><td dir="ltr" style="text-align:center">' + money(e.amount) + '</td><td dir="ltr" style="text-align:center">' + money(Math.max(0, left)) + '</td></tr>'; }).join('') + '</table>' : '') +
      '<div class="c-note" style="font-size:14px">الباقي حتى تاريخه: <b dir="ltr">' + money(rem) + '</b></div>' +
      '<div class="sign-grid"><div class="sign-box"><span class="role">' + (mine ? 'المدين' : 'الدائن') + '</span><div class="ln">الاسم: ' + nm + '</div><div class="ln">التوقيع: ____________________</div></div><div class="sign-box"><span class="role">عن الشركة</span><div class="ln">الاسم: ________________</div><div class="ln">التوقيع والختم: ____________________</div></div></div></div>';
  }
  function printDoc(d) {
    if (d) sheetWin('سند دين — ' + d.person_name, docHTML(d, byDebt(EVENTS)[String(d.id)] || []));
  }
  function printList(list) { printWin('💳 الديون', tableOf(list)); }
  /* (ACC-F03b · A1178 «فواتير الدين») كشف حساب الشخص بورقة وحدة، بنفس شكل سند الدين. ممكن ينعطى للشخص ⇐ فصحى، وبلا الملاحظات الداخلية ولا الصندوق ولا مين سجّل.
     الأرقام من personData نفسها (نفس اللي عالشاشة)، والدفعات المعكوسة ما بتنكتب */
  function personHTML(X) {
    var nm = esc(X.p.name), day = function (x) { return '<span dir="ltr">' + esc(String(x || '').slice(0, 10)) + '</span>'; }, m = function (v) { return '<td dir="ltr" style="text-align:center;white-space:nowrap">' + money(v) + '</td>'; };
    var KD = { sale: 'فاتورة مبيع', purchase: 'فاتورة شراء', order: 'طلب شحن' }, up = function (a, b) { return String(a.created_at || '').localeCompare(String(b.created_at || '')); };
    var part = function (dir, title) {
      var L = X.ds.filter(function (d) { return (d.direction === 'i_owe') === (dir === 'i_owe'); }).slice().sort(up); if (!L.length) return '';
      return '<div class="c-note" style="font-size:14px;margin-top:12px"><b>' + title + '</b></div><table class="c-data c-table" data-st="' + dir + '"><thead><tr><th style="width:15%">التاريخ</th><th>البيان</th><th style="width:16%">الأصل</th><th style="width:16%">المسدَّد</th><th style="width:16%">المتبقّي</th></tr></thead><tbody>' +
        L.map(function (d) { var src = d.src || 'manual', wo = num(d._wo); return '<tr><td>' + day(d.created_at) + '</td><td>' + (KD[src] || (src === 'manual' ? 'دين' : 'فاتورة')) + (d.ref || d.linked_invoice_number ? ' <span dir="ltr">' + esc(d.ref || '#' + d.linked_invoice_number) + '</span>' : '') + (d.due_date ? ' — موعد السداد ' + day(d.due_date) : '') + (wo > 0.005 ? ' — إعفاء ' + money(wo) : '') + '</td>' + m(d.amount) + m(d._paid || 0) + (remainOf(d) > 0.005 ? m(remainOf(d)) : '<td style="text-align:center">مسدَّد</td>') + '</tr>'; }).join('') + '</tbody></table>';
    };
    var und = {}; X.evs.forEach(function (x) { if (x.e.kind === 'reverse') und[String(x.e.ref_event)] = 1; });
    var P = X.evs.filter(function (x) { return (x.e.kind === 'payment' || x.e.kind === 'writeoff') && !und[String(x.e.id)]; }).sort(function (a, b) { return String(a.e.at || a.e.created_at).localeCompare(String(b.e.at || b.e.created_at)); });
    var row = function (k, v) { return '<tr><td class="k">' + k + '</td><td><b>' + v + '</b></td></tr>'; }, net = Math.abs(X.p.net) < 0.005 ? 'الحساب خالص' : '<span dir="ltr">' + money(Math.abs(X.p.net)) + '</span> (' + (X.p.net > 0 ? 'لصالح الشركة' : 'لصالح ' + nm) + ')';
    return '<div class="sheet"><div class="c-head"><div class="logo">General Media Tech<small>جنرال ميديا تيك — كشف حساب</small></div><div class="meta">تاريخ الكشف: ' + day(today()) + '</div></div>' +
      '<div class="c-title">كشف حساب<small>' + nm + '</small></div>' +
      '<table class="c-data" data-st-sum>' + row('المستحقّ للشركة', '<span dir="ltr">' + money(X.p.owedMe) + '</span>') + row('المستحقّ على الشركة', '<span dir="ltr">' + money(X.p.iOwe) + '</span>') + row('الصافي', net) + '</table>' +
      (part('owed_to_me', 'مبالغ مستحقّة للشركة') + part('i_owe', 'مبالغ مستحقّة على الشركة') || '<div class="c-note">لا توجد مبالغ مسجّلة.</div>') +
      (P.length ? '<div class="c-note" style="font-size:14px;margin-top:12px"><b>الدفعات المسجّلة على الديون</b></div><table class="c-data c-table" data-st="pays"><thead><tr><th style="width:18%">التاريخ</th><th>الحركة</th><th style="width:20%">المبلغ</th></tr></thead><tbody>' + P.map(function (x) { var mine = x.d.direction !== 'i_owe'; return '<tr><td>' + day(x.e.at || x.e.created_at) + '</td><td>' + (x.e.kind === 'writeoff' ? 'إعفاء' : mine ? 'دفعة مقبوضة من ' + nm : 'دفعة مسدَّدة إلى ' + nm) + '</td>' + m(x.e.amount) + '</tr>'; }).join('') + '</tbody></table>' : '') +
      '<div class="c-note" style="font-size:12px">يعرض هذا الكشف الديون المسجّلة والفواتير غير المسدّدة بتاريخ طباعته، ولا يشمل الفواتير المسدّدة سابقاً.</div>' +
      '<div class="sign-grid"><div class="sign-box"><span class="role">' + nm + '</span><div class="ln">التوقيع: ____________________</div></div><div class="sign-box"><span class="role">عن الشركة</span><div class="ln">التوقيع والختم: ____________________</div></div></div></div>';
  }
  function sheetWin(title, html) {
    if (!global.GMTPrintOpen) { toast('مكوّن الطباعة ما انحمّل — حدّث الصفحة', 'err'); return; }
    var base = location.href.replace(/[^\/]*([?#].*)?$/, '');
    global.GMTPrintOpen('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><base href="' + esc(base) + '"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800;900&display=swap"><link rel="stylesheet" href="css/style.css?v=20261010b"><style>@page{size:A4;margin:8mm}@media print{.sheet{padding:6mm 4mm 14mm}thead{display:table-header-group}tr,.sign-grid{break-inside:avoid}}</style></head><body>' + html + '</body></html>', { say: function (m) { toast(m, 'err'); } });
  }
  function printPerson(X) { sheetWin('كشف حساب — ' + X.p.name, personHTML(X)); }
  function csvList(list) {
    var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
    var lines = [['التاريخ', 'الشخص', 'المصدر', 'الاتجاه', 'الأصل', 'المدفوع', 'المشطوب', 'الباقي', 'الموعد', 'فاتورة', 'ملاحظة'].map(q).join(',')].concat(list.map(function (d) {
      return [String(d.created_at || '').slice(0, 10), d.person_name, SRC[d.src || 'manual'].t + (d.ref ? ' ' + d.ref : ''), (DIR[d.direction] || DIR.owed_to_me).t, r2(d.amount), r2(d._paid || 0), r2(d._wo || 0), r2(remainOf(d)), d.due_date || '', d.linked_invoice_number || d.ref || '', d.note || ''].map(q).join(',');
    }));
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'ديون_' + today() + '.csv';
    doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }

  /* صفوف الفواتير — نفس شكل الدين اليدوي (+src · ref · branch) */
  function fromSale(i) {
    var rem = i.remaining_amount != null && i.remaining_amount !== '' ? num(i.remaining_amount) : (String(i.payment_status || '') === 'paid' ? 0 : num(i.total));
    return { src: 'sale', id: 'sale:' + i.id, invId: i.id, direction: 'owed_to_me', person_name: String(i.customer_name || '').trim() || ('زبون ' + (i.branch_name || i.branch_key || '')),
             amount: r2(i.total), remaining: r2(rem), _paid: r2(Math.max(0, num(i.total) - rem)), created_at: i.created_at, ref: '#' + (i.inv_number || i.id), branch: i.branch_name || i.branch_key || '', branch_key: i.branch_key, note: i.customer_phone ? '📞 ' + i.customer_phone : '' };
  }
  /* (BRAIN-Y02) فواتير البيع والشراء المفتوحة — كانت جوّا صفحة الإدارة، صارت هون لحتى العقل والصفحة يحسبوا من مكان واحد */
  function isOpenSale(r) {
    if (!r) return false;
    var rem = r.remaining_amount;
    if (rem != null && rem !== '') return Number(rem) > 0.004;
    return String(r.payment_status || '') !== 'paid';
  }
  /* (CRIT-D06d) التحصيل المربوط برقم الفاتورة (branch_transfers type='collection') بينطرح من الباقي — عرض بس */
  function invColBy(trs) {
    var rev = {}, m = {}, ref = function (t) { return String(t.reversed_of || (t.type === 'reversal' ? (/^reversal:(.+)$/.exec(String(t.kind || '')) || [])[1] : '') || ''); };
    (trs || []).forEach(function (t) { var x = t.status !== 'cancelled' && ref(t); if (x) rev[x] = 1; });
    (trs || []).forEach(function (t) { if (t.type !== 'collection' || t.status === 'cancelled' || ref(t) || rev[String(t.id)]) return;
      var k = String(t.invoice_id || (/invoice_id=([\w-]+)/.exec(String(t.note || '')) || [])[1] || ''); if (k) m[k] = Math.round(((m[k] || 0) + Math.abs(Number(t.amount) || 0)) * 100) / 100; });
    return m;
  }
  function lessCollected(rows, by) {
    return rows.map(function (r) { var c = by[String(r.id)]; if (!c) return r;
      var rem = r.remaining_amount != null && r.remaining_amount !== '' ? Number(r.remaining_amount) : Math.max(0, (Number(r.total) || 0) - (Number(r.paid_amount) || 0));
      return Object.assign({}, r, { remaining_amount: Math.max(0, Math.round((rem - c) * 100) / 100) }); });
  }
  function purchaseRows(purchases) {
    var out = [], P = global.GMTPoPay, L = global.GMTLedger;
    if (P && P.summary) (purchases || []).forEach(function (p) {
      if (!p || /cancel/i.test(String(p.status || ''))) return;
      if (L && L.isArchival && L.isArchival(p)) return;
      if (/تسوية/.test(String(p.supplier || '') + ' ' + String(p.inv_number || ''))) return;   /* (seq 2755) المورّد أو الرقم بس — كلمة «تسوية» بالملاحظات كانت تخفي دين مورّد حقيقي */
      var S = P.summary(p, P.of(p.id)), r = fromPurchase(p, S);
      if (r.remaining > 0.005) out.push(r);   /* (seq A1236) بالطريق ⇐ باقي البضاعة بس (التكاليف عند الوصول مو دين هلّق) */
      var fw = forwarderRow(p, S); if (fw) out.push(fw);   /* (seq A1237) تكاليف الصين ⇐ سوريا لكيو كارجو */
    });
    return out;
  }
  function fromPurchase(p, S) {
    /* (seq A1235–A1236 «ديون شينزن ما عرفتها» · «إذا لسّا على الطريق ما في شي مدفوع») فاتورة بالطريق: تكاليف الوصول (شحن لسوريا · جمارك · داخلي)
       بتندفع عند الوصول ⇐ مو دين هلّق — الدين الحالي = باقي البضاعة بس، والتكاليف بتنكتب «عند الوصول» */
    var transit = String(p.status || '') === 'transit', arrival = transit ? r2(S.costsDue) : 0, onRecv = transit ? r2(S.remaining) : 0, rem = transit ? 0 : r2(S.totalRemaining);   /* (ACC-F27 · seq 2917 «اللي ما استلمتها لا تعدّها دين — بس إذا استلمتها وما سدّدت») */
    /* (seq A1237 «الشحن والتكاليف من الصين لسوريا … ما نفس المورد · الدفع لشركة كيو كارجو») الصينية: الشحن لسوريا والجمارك والداخلي ⇐ دين لكيو كارجو
       (سطر لحاله — forwarderRow) · المورّد إله باقي البضاعة + النقل الداخلي بالصين + التحويل بس */
    var cn = String(p.inv_type || '') === 'china';
    if (cn && !transit) rem = r2(S.remaining);
    var withCosts = !transit && !cn;
    return { src: 'purchase', id: 'po:' + p.id, poId: p.id, direction: 'i_owe', person_name: String(p.supplier || '').trim() || 'مورّد', arrivalCosts: arrival, onReceive: onRecv,
             amount: r2(num(S.value) + (withCosts ? num(S.costs) : 0)), remaining: rem, _paid: r2(Math.max(0, num(S.value) + (withCosts ? num(S.costs) : 0) - rem - onRecv)),
             created_at: p.inv_date ? p.inv_date + 'T12:00:00' : p.created_at, no: p.inv_number || '', ref: (globalThis.GMTPoName?GMTPoName.short(p):(p.inv_number||'#'+p.id)), due_date: S.nextDue || null,
             note: (p.parent_po ? '📦 وصول جزئي من ' + p.parent_po + ' (البضاعة مدفوعة هناك) · ' : '') + (transit ? '🚢 بالطريق' + (onRecv > 0.005 ? ' · باقي للمورّد بعد الاستلام ' + money(onRecv) : '') + (arrival > 0.005 ? ' · تكاليف عند الوصول ' + money(arrival) + (cn ? ' لـ«' + FORWARDER + '»' : '') + ' (مو دين هلّق)' : '') : cn ? (S.costsDue > 0.005 ? 'الشحن لسوريا والجمارك (' + money(S.costsDue) + ') دين لـ«' + FORWARDER + '» — سطر لحاله' : '') :
               (S.remaining > 0.005 && S.costsDue > 0.005 ? 'للمورّد ' + money(S.remaining) + ' + تكاليف ' + money(S.costsDue) : (S.costsDue > 0.005 ? 'تكاليف (شحن/جمارك) ' + money(S.costsDue) : ''))) };
  }
  /* (seq A1237) شركة شحن الصين ⇐ سوريا — الدائن بتكاليف الوصول للفواتير الصينية */
  var FORWARDER = 'كيو كارجو';
  function forwarderRow(p, S) {
    if (String(p.inv_type || '') !== 'china' || String(p.status || '') === 'transit' || !(num(S.costsDue) > 0.005)) return null;
    return { src: 'purchase', id: 'pofw:' + p.id, poId: p.id, direction: 'i_owe', person_name: FORWARDER, amount: r2(S.costs), remaining: r2(S.costsDue), _paid: r2(Math.max(0, num(S.costs) - num(S.costsDue))),
             created_at: p.arrived_at || (p.inv_date ? p.inv_date + 'T12:00:00' : p.created_at), no: p.inv_number || '', ref: (globalThis.GMTPoName?GMTPoName.short(p):(p.inv_number||'#'+p.id)), note: 'شحن الصين ⇐ سوريا + جمارك + داخلي · فاتورة ' + (globalThis.GMTPoName ? GMTPoName.of(p) : (p.inv_number || '')) };
  }
  /* (F1ج · seq A1196) أوردرات الشحن المشحونة/الواصلة اللي لسّا ما تحصّلت — المبلغ = «المراد تحصيله» (collect_amount وإلّا السعر) */
  function orderDue(o) { var c = o && o.collect_amount; return (c === null || c === undefined || c === '') ? num(o && o.price) : num(c); }
  function openOrders(list) {
    return (list || []).filter(function (o) { return o && !o.is_deleted && (o.status === 'shipped' || o.status === 'delivered') && orderDue(o) > 0.005; })
      .map(function (o) { return Object.assign({}, o, { _due: r2(orderDue(o)) }); });
  }
  function fromOrder(o) {
    var due = r2(orderDue(o)), ref = o.serial_code || o.order_number || ('#' + o.id);
    return { src: 'order', id: 'ord:' + o.id, orderId: o.id, direction: 'owed_to_me', person_name: String(o.shipping_company || o.ship_from_office || 'شركة الشحن').trim(),
             amount: due, remaining: due, _paid: 0, created_at: o.shipped_at || o.created_at, ref: ref, ref_q: o.serial_code || o.order_number || String(o.id),
             note: (o.name ? 'الزبون: ' + o.name : '') + (o.status === 'delivered' ? ' · ✅ وصل للزبون' : ' · 🚚 بالطريق') + (o.transfer_state === 'asked' ? ' · 📨 انطلبت الحوالة' : '') };
  }
  global.GMTDebts = { isOpenSale: isOpenSale, invColBy: invColBy, lessCollected: lessCollected, purchaseRows: purchaseRows, isJam: isJam, custodyMatch: custodyMatch, _custody: custodyLib, _phoneKey: phoneKey, pk: pk, everyone: everyone, _docHTML: docHTML, _personHTML: personHTML, normName: normName, summarize: summarize, enrich: enrich, persons: persons, cashMoves: cashMoves, isOpen: isOpen, remainOf: remainOf, overdue: overdue,
    loadEvents: loadEvents, eventsOk: function () { return _evOk; }, events: function () { return EVENTS; }, setEvents: function (e) { EVENTS = e || []; },
    init: function (ctx) { CTX = ctx; }, setFilter: function (f) { f = f || {}; ['q', 'dir', 'status', 'view', 'src'].forEach(function (k) { if (f[k] != null) ST[k] = f[k]; }); if (f.src) { ST.view = 'debts'; ST.dir = 'all'; } }, fromSale: fromSale, fromPurchase: fromPurchase, forwarderRow: forwarderRow, FORWARDER: FORWARDER, fromOrder: fromOrder, openOrders: openOrders, orderDue: orderDue, SRC: SRC, renderSection: renderSection, openNew: openNew, openPerson: openPerson, openLog: openLog, pay: pay, edit: edit, DIR: DIR };
})(typeof window !== 'undefined' ? window : globalThis);
