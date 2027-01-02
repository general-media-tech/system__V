/* ═════════════════════════════════════════════════════════════════════
   gmt-popay.js — دفعات فواتير الشراء المتعدّدة (gmt_po_payments) · P1 المالية بالمشتريات
   TASK-B0545 · المالك A1004 §1–2 (GMT PROCUREMENT) · الخطّة B 1.3 · seq B1076 «كمّل كلّ شي».

   قبل: خانة دفعة واحدة (import_log.cash_payment) — فارغة = «مدفوعة بالكامل» افتراضاً.
   الآن: دفعات بعدد ما بدّك (تاريخ · عملة · سعر صرف · طريقة · رقم الإيصال · استحقاق الباقي) · لا حذف (إلغاء بسبب).
   القواعد (الدراسة §٧.٣):
     • لا جمع عملات بلا سعر صرف محفوظ بالحركة ⇒ كلّ دفعة تحفظ usd = المبلغ ÷ سعر الصرف.
     • المحاسبة تبقى على آليّتها: بعد كلّ دفعة/إلغاء ⇒ cash_payment = مجموع الدفعات بالدولار ⇒ GMTLedger.syncPurchase
       (نفس وسم [PO:]) — لا مسار ثانٍ للمال.
     • الفاتورة القديمة بلا دفعات تُقرأ على قاعدتها (cash_payment · فارغة = مدفوعة) — لا ترحيل ولا تغيير.

   GMTPoPay.summary(p, pays) ⇒ { value, paid, remaining, status, source, nextDue, overdue, items, qty }
   GMTPoPay.chip(p, pays)    ⇒ HTML شارة الحالة للبطاقة
   GMTPoPay.loadAll() · GMTPoPay.of(id) · GMTPoPay.open(p, { onChange(pid) })
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTPoPay) return;
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }

  /* ── حساب صافٍ (يُختبر بلا متصفّح) ── */
  function usdOf(x) { var c = String(x.currency || 'USD').toUpperCase(); if (c === 'USD') return r2(x.amount); var fx = num(x.fx_rate); return fx > 0 ? r2(num(x.amount) / fx) : 0; }
  var DEFAULT_CN_PAYEE = 'كيو كارجو';   /* (B1237) شحن وجمارك الصين ⇐ سوريا */
  function summary(p, pays) {
    p = p || {};
    /* (TASK-0378 · المالك C1121) الصينية: «باقي بالصين» = الفاتورة + النقل الداخلي + التحويل (قبل ما تنشحن) · «عند الوصول» = شحن لسوريا + جمارك + داخل سوريا
       — نفس GMTLedger.supplierDue/costsTotal/coveredByInvoice. الفائض المدفوع للمورّد فوق حصّة الصين يُحسب من تكاليف الوصول. */
    var china = String(p.inv_type || '') === 'china';
    /* (seq A1236) فاتورة وصول جزئي من فاتورة أمّ (parent_po) ⇐ البضاعة مدفوعة ضمن الأمّ — الباقي عليها تكاليفها بس */
    var goods = p.parent_po ? 0 : r2(p.total_amount), trans = china && !p.parent_po ? r2(p.cost_transport) : 0, xfer = china && !p.parent_po ? r2(p.cost_transfer) : 0, ship = 0;
    var value = r2(goods + trans + xfer), live = (pays || []).filter(function (x) { return x && !x.voided; });
    var it = arr(p.items_snapshot), qty = it.reduce(function (s, x) { return s + num(x && x.qty); }, 0);
    var paid, source;
    if (live.length) { paid = r2(live.reduce(function (s, x) { return s + (x.usd != null ? num(x.usd) : usdOf(x)); }, 0)); source = 'payments'; }
    /* (PUR-F01 · seq A1171 «مدفوعة كلها … هي ونمطها وشبيهاتها» · B1282) وصول جزئي من فاتورة أمّ: البضاعة مدفوعة بالأمّ ⇐ مبلغ قديم مسجَّل عليها (EU-0009: 5045)
       كان يطلع «دفعت زيادة» (قيمتها ٠) ⇐ ما بينحسب هون — تكاليفها بس (cost_status) */
    else if (p.parent_po) { paid = value; source = 'parent'; }
    else { var raw = p.cash_payment; paid = (raw == null || raw === '') ? value : Math.max(0, r2(raw)); source = (raw == null || raw === '') ? 'legacy-full' : 'legacy'; }
    var remaining = r2(Math.max(0, value - paid));
    var cparts = china
      ? [['شحن لسوريا', r2(p.cost_shipping), 'cost_shipping'], ['جمارك', r2(p.cost_customs), 'cost_customs'], ['داخل سوريا', r2(p.cost_local), 'cost_local']]
      : [['جمارك', r2(p.cost_customs), 'cost_customs'], ['شحن', r2(p.cost_shipping), 'cost_shipping'], ['نقل', r2(p.cost_transport), 'cost_transport'], ['داخلي', r2(p.cost_local), 'cost_local'], ['تحويل', r2(p.cost_transfer), 'cost_transfer']];   /* (B1240) نفس GMTLedger.costKeys */
    cparts = cparts.filter(function (x) { return x[1] > 0; });
    /* (PUR-F15 · seq A1195) حالة لكلّ مصروف (cost_status) — غايب ⇐ costs_paid القديم (كلّها أو لأ) */
    var cst = p.cost_status; if (typeof cst === 'string') { try { cst = JSON.parse(cst); } catch (_) { cst = null; } } if (!cst || typeof cst !== 'object') cst = null;
    /* (seq B1237 «أجور الشحن والتكاليف من الصين لسوريا ما بتندفع للمورّد — الدفع لشركة كيو كارجو» · خطّة PUR-B3) جهة الدفع لكلّ تكلفة */
    var payeeOf = function (key, i) { if (i && i.payee) return String(i.payee); return china && (key === 'cost_shipping' || key === 'cost_customs') ? DEFAULT_CN_PAYEE : ''; };
    /* (seq B1309 · المالك عن EU-0009: «تكاليف شحنها الى سوريا مع الجمارك 155 ولكن باقي التكاليف موزعه مثلا داخل سوريا وداخل اوروبا»)
       فاتورة وصول جزئي من أمّ (parent_po): التكلفة اللي ما إلها حالة صريحة ⇐ موزّعة مع الأمّ (مو دين عليها) — الدين بس اللي مكتوب «مو مدفوع» */
    var costStates = cparts.map(function (x) { var i = cst && cst[x[2]];
      var st = cst ? ((i && i.state) || (p.parent_po ? 'paid' : 'unpaid')) : (p.costs_paid ? 'paid' : 'unpaid');
      if (p.parent_po && !(i && i.state) && !i) i = { state: 'paid', src: 'parent', note: 'موزّعة مع الفاتورة الأمّ ' + p.parent_po };
      return { payee: payeeOf(x[2], i), label: x[0], amount: x[1], key: x[2], state: st, info: i || null }; });
    var paidParts = r2(costStates.reduce(function (a, c) { return a + (c.state === 'paid' ? c.amount : 0); }, 0));
    var costs = r2(cparts.reduce(function (a, x) { return a + x[1]; }, 0)), costsPaid = cst ? (costStates.length > 0 && costStates.every(function (c) { return c.state === 'paid'; })) : !!p.costs_paid;
    var covered = china ? r2(Math.min(costs, Math.max(0, paid - value))) : 0;
    var costsDue = costsPaid ? 0 : r2(Math.max(0, costs - covered - paidParts));
    var onReceipt = costStates.filter(function (c) { return c.state === 'on_receipt'; });
    var status = paid > value + covered + 0.005 ? 'over' : (remaining <= 0.005 ? 'paid' : (paid > 0.005 ? 'partial' : 'unpaid'));
    var dues = live.map(function (x) { return x.due_at; }).filter(Boolean).sort();
    var nextDue = remaining > 0.005 && dues.length ? String(dues[dues.length - 1]).slice(0, 10) : '';
    var chinaParts = china ? [['الفاتورة', goods], ['شحن داخلي', trans], ['أجور تحويل', xfer]].filter(function (x) { return x[1] > 0; }) : [];
    return { costs: costs, costParts: cparts, costStates: costStates, onReceipt: onReceipt, costsPaid: costsPaid, costsDue: costsDue, covered: covered, china: china, chinaParts: chinaParts,
             totalRemaining: r2(remaining + costsDue), goods: goods, ship: ship, value: value, paid: paid, remaining: remaining, status: status, source: source, nextDue: nextDue,
             overdue: !!(nextDue && nextDue < today()), qty: qty, items: it.length };   /* items رجع (انشال بـTASK-0378 بالغلط — t_popay) */
  }
  var ST = { paid: ['✅ مدفوعة', '#dcfce7', '#166534'], partial: ['🟡 جزئية', '#fef3c7', '#92400e'], unpaid: ['🔴 غير مدفوعة', '#fee2e2', '#991b1b'], over: ['⚠️ مدفوع أكثر', '#ede9fe', '#5b21b6'] };
  function chip(p, pays) {
    var s = summary(p, pays), t = ST[s.status];
    return '<span data-popay-chip="' + esc(p.id) + '" style="display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:900;background:' + t[1] + ';color:' + t[2] + '">' + t[0] +
      (s.status === 'partial' || s.status === 'unpaid' ? ' · باقي ' + s.remaining.toFixed(2) + '$' : '') + (s.overdue ? ' · ⏰ مستحقّة' : (s.nextDue ? ' · 📅 ' + s.nextDue : '')) + '</span>' +
      (s.costsDue > 0.005 ? ' <span data-popay-costs="' + esc(p.id) + '" title="' + esc(s.costParts.map(function (x) { return x[0] + ' ' + x[1]; }).join(' · ')) + '" style="display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:900;background:#fee2e2;color:#991b1b">🧾 تكاليف لسّا عليها ' + s.costsDue.toFixed(2) + '$</span>' : '');
  }

  /* ── القاعدة ── */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.SB && g.KEY) return { url: g.SB, key: g.KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : '')); }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  /* (P0-أ · seq A1371–A1372 «إعادة إرسال دفعة تقنياً لا تنشئ حركة مكررة») معرّف من الجهاز ⇐ الردّ ضاع أو انضغط مرّتين ⇐ صفّ واحد */
  function uid() {
    try { if (g.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (_) {}
    var h = '0123456789abcdef', s = ''; for (var i = 0; i < 36; i++) s += (i === 8 || i === 13 || i === 18 || i === 23) ? '-' : (i === 14 ? '4' : h[Math.floor(Math.random() * 16)]);
    return s;
  }
  async function byId(table, id) { try { return ((await req('GET', table + '?id=eq.' + encodeURIComponent(id) + '&select=*&limit=1')) || [])[0] || null; } catch (_) { return null; } }
  /* إنشاء مرّة وحدة: 409 أو انقطاع ⇐ نقرا بالمعرّف · موجود = نجاح (dup) · 409 على مفتاح تاني (افتتاحيّة/مرجع) ⇐ { conflict } */
  async function postOnce(table, row) {
    row = Object.assign({ id: uid() }, row);
    try { var ins = await req('POST', table, row, 'return=representation'); return (Array.isArray(ins) ? ins[0] : ins) || row; }
    catch (e) {
      var ex = await byId(table, row.id);
      if (ex) { ex.dup = true; return ex; }
      if (/HTTP 409/.test(String(e && e.message))) return { conflict: true, error: e };
      throw e;
    }
  }
  var INFLIGHT = {};
  var CACHE = {}, READY = false, LAST = false;   /* LAST = آخر قراءة نجحت (READY = في نسخة ولو قديمة) */
  async function loadAll() {
    var rows = await req('GET', 'gmt_po_payments?select=*&order=created_at.asc&limit=5000').catch(function () { return null; });
    LAST = !!rows; if (!rows) return CACHE; READY = true; CACHE = {}; rows.forEach(function (x) { (CACHE[String(x.purchase_id)] = CACHE[String(x.purchase_id)] || []).push(x); }); return CACHE;
  }
  function of(id) { return CACHE[String(id)] || []; }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) { return ''; } }
  async function writeCash(pid) {
    var live = (await req('GET', 'gmt_po_payments?purchase_id=eq.' + encodeURIComponent(pid) + '&voided=is.false&select=usd')) || [];
    var sum = r2(live.reduce(function (s, x) { return s + num(x.usd); }, 0));
    await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(pid), { cash_payment: sum }, 'return=minimal');
    return sum;
  }
  async function add(p, v) {
    /* (P0-أ) نفس الفاتورة عم تنسجّل دفعتها هلّق ⇐ ما منبعت التانية فوقها */
    if (INFLIGHT[String(p.id)]) throw new Error('في دفعة لهالفاتورة عم تنسجّل هلّق — استنّى ثانية وشوف القائمة');
    INFLIGHT[String(p.id)] = 1;
    try { return await addInner(p, v); } finally { delete INFLIGHT[String(p.id)]; }
  }
  async function addInner(p, v) {
    var pid = p.id, cur = String(v.currency || 'USD').toUpperCase(), fx = cur === 'USD' ? null : num(v.fx_rate);
    var existing = ((await req('GET', 'gmt_po_payments?purchase_id=eq.' + encodeURIComponent(pid) + '&voided=is.false&select=id')) || []).length;
    /* أوّل دفعة على فاتورة قديمة فيها مبلغ مسجَّل ⇒ يُحفظ كـ«دفعة افتتاحية» أوّلاً كي لا يضيع */
    /* (seq B1240 · الجذر) فاتورة قديمة «مدفوعة كاملة» بلا مبلغ (cash_payment فاضي) ⇐ أوّل دفعة كانت تحسب المدفوع = الدفعة الجديدة بس
       (EU-0009: دفعة 35$ ⇐ «باقي 4947$» + قيد دفتر −4947.54) ⇐ هلّق بتنحفظ «دفعة افتتاحية» بقيمتها الكاملة أوّلاً */
    if (!existing && (p.cash_payment == null || p.cash_payment === '')) {
      var full = summary(p, []).value;
      if (full > 0.004) await postOnce('gmt_po_payments', { purchase_id: pid, kind: 'opening', amount: r2(full), currency: 'USD', usd: r2(full), note: 'فاتورة قديمة محسوبة مدفوعة كاملة (بلا مبلغ مسجّل)', created_by: who(), voided: false, paid_at: (p.inv_date ? String(p.inv_date).slice(0, 10) : today()) }, 'return=minimal');
    }
    else if (!existing && p.cash_payment != null && p.cash_payment !== '' && num(p.cash_payment) > 0.004) {
      await postOnce('gmt_po_payments', { purchase_id: pid, kind: 'opening', amount: r2(p.cash_payment), currency: 'USD', usd: r2(p.cash_payment), note: 'مسجّلة على الفاتورة من قبل', created_by: who(), voided: false, paid_at: (p.inv_date || '').slice(0, 10) || null }, 'return=minimal');
    }
    /* (seq B1096) نوع الدفعة تلقائي (ما عاد سؤال بالنموذج): بتسكّر الباقي ⇒ نهائية · غير هيك جزئية */
    var _usd = usdOf({ amount: v.amount, currency: cur, fx_rate: fx }), _rem = summary(p, of(pid)).remaining;
    var row = { purchase_id: pid, kind: v.kind || (_usd >= _rem - 0.005 && _rem > 0 ? 'final' : 'partial'), amount: r2(v.amount), currency: cur, fx_rate: fx, usd: usdOf({ amount: v.amount, currency: cur, fx_rate: fx }),
      method: v.method || null, ref_no: v.ref_no || null, paid_at: v.paid_at || today(), due_at: v.due_at || null, paid_by: v.paid_by || who() || null, note: v.note || null, created_by: who() || null, voided: false };
    if (v.client_id) row.id = v.client_id;
    var rec = await postOnce('gmt_po_payments', row);
    if (rec.conflict) throw rec.error;
    if (rec.dup) { var sum0 = await writeCash(pid); return sum0; }   /* انسجّلت قبل (الردّ ضاع) ⇐ لا ضخّ تاني ولا تدقيق مكرّر */
    /* (seq A1196 · A1201) «من وين؟» — «من جيبي» = ضخّ المالك للصندوق مربوط بالدفعة (ref) ثمّ الدفعة من الصندوق: الصندوق صافيه صفر وحساب المالك بيزيد */
    if ((v.src === 'owner' || v.src === 'loan') && rec.id) {
      try { await srcApply(v.src, v.lender, row.usd, row.paid_at, 'دفعة فاتورة ' + (p.inv_number || pid), 'po_pay:' + rec.id); }
      catch (eF) { if (typeof g.toast === 'function') g.toast('⚠️ الدفعة انسجّلت بس ' + (v.src === 'loan' ? 'الدين' : 'ضخّ المالك') + ' ما انكتب: ' + eF.message, 'err'); }
    }
    var sum = await writeCash(pid);
    try { g.GMTAudit && GMTAudit.log({ action: 'po_payment_add', entity: 'import_log', entityId: String(pid), entityName: p.inv_number || '', newValue: row.amount + ' ' + cur + ' = ' + row.usd + '$' }); } catch (_) {}
    return sum;
  }
  /* (seq A1203) «لمّا ادفع شي وما موجود بالكاش أو مو محصّل يسألني من وين الأموال — دين من شخص مسجّل دين أو ضخّ منّي»
     ⇐ «🤝 دين من شخص» = دين «إلو عندي» + حدث «دخل لصندوق الإدارة» (تبويب الديون) ثمّ الدفعة من الصندوق: الصندوق صافيه صفر والدين مسجّل */
  async function loanIn(person, usd, at, note, ref) {
    person = String(person || '').trim(); usd = r2(usd);
    if (!person || !(usd > 0)) throw new Error('دين من شخص: لازم اسم ومبلغ');
    var d = await req('POST', 'gmt_manual_debts', { direction: 'i_owe', person_name: person, amount: usd, note: note || 'سلفة لدفعة', cash_box: 'admin', settled: false, voided: false,
                                                    created_by: who() || null, created_at: new Date().toISOString() }, 'return=representation');
    d = (Array.isArray(d) ? d[0] : d) || {};
    if (d.id) await req('POST', 'gmt_debt_events', { debt_id: d.id, direction: 'i_owe', person_name: person, kind: 'create', amount: usd, cash_box: 'admin', at: at || today(),
                                                    note: (note || 'سلفة لدفعة') + (ref ? ' · ' + ref : ''), created_by: who() || null }, 'return=minimal');
    try { g.GMTAudit && GMTAudit.log({ action: 'debt_create', entity: 'gmt_manual_debts', entityId: d.id, entityName: person, newValue: 'إلو عندي ' + usd + '$ · دخل لصندوق الإدارة · ' + (note || '') }); } catch (_) {}
    return d;
  }
  /* الكاش الفعلي المعروف (الإدارة بتحسبه — g.GMT_BOX) ⇐ null = ما منعرفه بهالصفحة */
  function boxNow() { var b = g.GMT_BOX; return (b && typeof b.cash === 'number') ? b : null; }
  /* ═══ (seq A1213 · ب٣) «من وين المصاري؟» — مكوّن وحيد لكلّ نوافذ الدفع (المورّد · المصروف · الشراء الفوري)
     نفس الخيارات · نفس فحص الكاش · نفس التسجيل: ضخّ = gmt_fin_moves.owner_in مربوط (ref) · دين = loanIn · والإلغاء بيلغي المربوط ═══ */
  var SRC_OPTS = [{ v: 'box', t: '🏦 من صندوق الإدارة' }, { v: 'owner', t: '💼 ضخّ منّي (من جيبي)' }, { v: 'loan', t: '🤝 دين من شخص (سلفة)' }];
  function srcLabel() { var b = boxNow(); return 'من وين المصاري؟' + (b ? ' (الكاش الفعلي: ' + b.cash.toFixed(2) + '$)' : ''); }
  function srcFields() { return [{ k: 'src', label: srcLabel(), options: SRC_OPTS, value: 'box' }, { k: 'lender', label: 'اسم الشخص (إذا دين)', placeholder: 'مين سلّفك؟' }]; }
  function srcCheck(src, lender, usd) {
    if (src === 'loan' && !String(lender || '').trim()) return 'اكتب اسم الشخص اللي سلّفك';
    var b = boxNow();
    if ((src || 'box') === 'box' && b && num(usd) > b.cash + 0.005) return 'الكاش الفعلي بالصندوق ' + b.cash.toFixed(2) + '$ بس' + (b.cached ? ' (حسب آخر حساب بالمحاسبة)' : '') + ' — من وين المصاري؟ اختار «💼 ضخّ منّي» أو «🤝 دين من شخص»';
    return '';
  }
  function srcSelectHTML(idSel, idLender, style) {
    style = style || 'width:100%;border:2px solid #e5e7eb;border-radius:10px;padding:9px 12px;font-family:inherit;font-size:13px;font-weight:700;box-sizing:border-box';
    return '<select id="' + idSel + '" data-paysrc style="' + style + '">' + SRC_OPTS.map(function (o) { return '<option value="' + o.v + '">' + o.t + (o.v === 'box' && boxNow() ? ' (الكاش الفعلي ' + boxNow().cash.toFixed(2) + '$)' : '') + '</option>'; }).join('') + '</select>' +
      '<input type="text" id="' + idLender + '" data-paysrc-lender placeholder="اسم الشخص اللي سلّفك (إذا دين)" style="' + style + ';margin-top:6px">';
  }
  /* (P0-أ) ضخّ مربوط بمرجع ⇐ مرّة وحدة لكلّ مرجع فعّال (فهرس uq_gmt_fin_moves_ref_live): موجود ⇐ نرجّعه بلا ضخّ تاني */
  async function liveByRef(ref) { try { return ((await req('GET', 'gmt_fin_moves?ref=eq.' + encodeURIComponent(ref) + '&voided=is.false&select=*&limit=1')) || [])[0] || null; } catch (_) { return null; } }
  async function ownerIn(ref, row) {
    if (ref) { var ex = await liveByRef(ref); if (ex) { ex.dup = true; return [ex]; } }
    var r = await postOnce('gmt_fin_moves', row);
    if (r.conflict) { var ex2 = ref && await liveByRef(ref); if (ex2) { ex2.dup = true; return [ex2]; } throw r.error; }
    return [r];
  }
  async function srcApply(src, lender, usd, at, note, ref) {
    usd = r2(usd); if (!(usd > 0)) return null;
    if (src === 'owner') return ownerIn(ref, { kind: 'owner_in', amount: usd, box: 'admin', at: at || today(), party: null, ref: ref || null, note: 'ضخّ ل' + (note || 'دفعة') + ' (من جيب المالك)', created_by: who() || null, voided: false });
    if (src === 'loan') return loanIn(lender, usd, at, 'سلفة ل' + (note || 'دفعة'), ref);
    return null;
  }
  /* (seq A1215) «إذا في مصاري بالكاش ما في داعي يسألني» ⇐ السؤال بس لمّا الكاش الفعلي ما بيكفّي · بيرجّع {src, lender} أو null (لغى) */
  async function askSrcIfShort(usd) {
    var e = srcCheck('box', '', usd);
    if (!e || !g.GMTAsk || !GMTAsk.choose) return { src: 'box', lender: '' };
    var k = await GMTAsk.choose(e, { title: '💵 من وين المصاري؟', choices: [{ k: 'owner', t: SRC_OPTS[1].t, pri: 1 }, { k: 'loan', t: SRC_OPTS[2].t }, { k: 'box', t: SRC_OPTS[0].t + ' متل ما هو' }] });
    if (!k) return null;
    if (k !== 'loan') return { src: k, lender: '' };
    var nm = await GMTAsk.prompt('🤝 اسم الشخص اللي سلّفك:', { title: 'دين من شخص' });
    if (!nm || !String(nm).trim()) return null;
    return { src: 'loan', lender: String(nm).trim() };
  }
  async function srcVoid(ref, why) {
    if (!ref) return;
    try { await req('PATCH', 'gmt_fin_moves?ref=eq.' + encodeURIComponent(ref) + '&voided=is.false', { voided: true, voided_at: new Date().toISOString(), voided_by: who() || null, void_reason: why || 'إلغاء المصدر' }, 'return=minimal'); } catch (_) {}
  }
  async function voidPay(p, id, why) {
    await req('PATCH', 'gmt_po_payments?id=eq.' + encodeURIComponent(id) + '&voided=is.false', { voided: true, voided_at: new Date().toISOString(), voided_by: who() || null, void_reason: why }, 'return=minimal');
    /* (A1201) دفعة «من جيبي» انلغت ⇐ ضخّها المربوط بينلغي معها */
    await srcVoid('po_pay:' + id, 'إلغاء الدفعة: ' + why);
    var sum = await writeCash(p.id);
    try { g.GMTAudit && GMTAudit.log({ action: 'po_payment_void', entity: 'import_log', entityId: String(p.id), reason: why }); } catch (_) {}
    return sum;
  }

  /* ── النافذة: شريط ملخّص ثابت + الدفعات ── */
  var METH = { cash: 'نقداً', transfer: 'حوالة', bank: 'تحويل بنكي', other: 'أخرى' }, KIND = { opening: 'دفعة قديمة', advance: 'مقدّمة', partial: 'جزئية', final: 'نهائية' };
  async function open(p, opt) {
    opt = opt || {};
    var old = document.getElementById('gmt-popay'); if (old) old.remove();
    var MOD = GMTModal.open({ bare: true, id: 'gmt-popay' }); var w = MOD.el; /* (SH-D04h) */
    async function paint() {
      var pays = ((await req('GET', 'gmt_po_payments?purchase_id=eq.' + encodeURIComponent(p.id) + '&select=*&order=created_at.asc')) || []);
      CACHE[String(p.id)] = pays;
      var s = summary(p, pays), t = ST[s.status];
      var cell = function (k, v, c) { return '<div style="flex:1;min-width:92px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:6px 9px"><div style="font-size:10.5px;color:#64748b;font-weight:800">' + k + '</div><div style="font-weight:900;font-size:14px;' + (c ? 'color:' + c : '') + '" dir="ltr">' + v + '</div></div>'; };
      MOD.body.innerHTML = '<div style="background:#f8fafc;border-radius:18px;width:100%;max-width:760px;overflow:hidden">' +
        '<div data-popay-bar style="position:sticky;top:0;background:#f8fafc;padding:12px 14px;border-bottom:1px solid #e5e7eb;z-index:1">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="flex:1;font-size:15px">💳 الدفعات — ' + esc((globalThis.GMTPoName?GMTPoName.of(p):(p.inv_number||'#'+p.id))) + (p.supplier ? '<div style="font-size:12px;font-weight:700;color:#64748b">' + esc(g.GMTSuppliers && GMTSuppliers.canon ? GMTSuppliers.canon(p) : p.supplier) + '</div>' : '') + '</b><span style="border-radius:99px;padding:3px 10px;font-size:12px;font-weight:900;background:' + t[1] + ';color:' + t[2] + '">' + t[0] + '</span><button type="button" data-popay-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-weight:800;cursor:pointer">✕</button></div>' +
        /* (TASK-0378 · المالك C1121) الصينية: ① باقي بالصين (قبل ما تنشحن) ② باقي عند الوصول (شحن لسوريا · جمارك) ③ باقي ككلّ */
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          cell(s.china ? 'المطلوب بالصين' : 'قيمة الفاتورة', s.value.toFixed(2) + '$' + (s.china && s.chinaParts.length > 1 ? '<div style="font-size:10px;font-weight:700;color:#64748b">' + esc(s.chinaParts.map(function (x) { return x[0] + ' ' + x[1].toFixed(2); }).join(' + ')) + '</div>' : '')) +
          cell('دفعت', s.paid.toFixed(2) + '$', '#166534') +
          cell(s.china ? 'باقي عليك بالصين' : 'باقي عليك', s.remaining.toFixed(2) + '$', s.remaining > 0.005 ? '#b91c1c' : '#166534') +
          (s.china && s.costs > 0.005 ? cell('باقي عند الوصول (لكيو كارجو)', s.costsDue.toFixed(2) + '$', s.costsDue > 0.005 ? '#b91c1c' : '#166534') : '') +
          (s.china ? '<div data-popay-total style="flex:1;min-width:92px;background:#0f1219;color:#fff;border-radius:12px;padding:6px 9px"><div style="font-size:10.5px;font-weight:800;opacity:.75">باقي ككلّ</div><div style="font-weight:900;font-size:14px" dir="ltr">' + s.totalRemaining.toFixed(2) + '$</div></div>' : '') +
        (s.nextDue ? cell('موعد دفع الباقي', s.nextDue + (s.overdue ? ' ⏰ فات' : ''), s.overdue ? '#b91c1c' : '') : '') + '</div>' +
        '<div data-popay-stats style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + [['عدد الدفعات', pays.length], ['بنود التكاليف', s.costStates.length], ['غير المدفوعة', s.costStates.filter(function (c) { return c.state !== 'paid'; }).length]].map(function (x) { return '<div style="flex:1;min-width:130px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:7px 10px"><div style="font-size:11px;color:#64748b;font-weight:800">' + x[0] + '</div><b dir="ltr" style="font-size:18px;font-weight:900">' + x[1] + '</b></div>'; }).join('') + '</div>' + /* (SH-D16d) */
        (s.costs > 0.005 ? '<div data-popay-costbox style="margin-top:8px;border-radius:12px;padding:8px 11px;font-size:12.5px;font-weight:800;background:' + (s.costsDue <= 0.005 ? '#f0fdf4;border:1px solid #bbf7d0' : '#fef2f2;border:1px solid #fecaca') + '">' +
          '<div style="display:flex;gap:8px;align-items:center"><span style="flex:1">🧾 ' + (s.china ? 'عند الوصول' : 'الشحن والجمارك') + ' (' + esc(s.costParts.map(function (x) { return x[0] + ' ' + x[1].toFixed(2); }).join(' · ')) + ') = <b dir="ltr">' + s.costs.toFixed(2) + '$</b>' +
          '<div style="font-size:11.5px;color:' + (s.costsDue <= 0.005 ? '#166534' : '#991b1b') + '">' + (s.costsPaid ? '✅ اندفعت كلّها' : (s.costsDue <= 0.005 ? '✅ اندفعت مع دفعة المورّد' : '⏳ لسّا عليها دفع ' + s.costsDue.toFixed(2) + '$')) + '</div></span>' +
          (s.costsPaid || s.costsDue <= 0.005 || s.costStates.filter(function (c) { return c.state !== 'paid'; }).length < 2 ? '' : '<button type="button" data-popay-costs-paid style="border:0;background:#15803d;color:#fff;border-radius:10px;padding:7px 11px;font:inherit;font-size:12px;font-weight:900;cursor:pointer">✅ كلّها اندفعت</button>') + '</div>' +
          /* (PUR-F15) كلّ مصروف لحاله: ✅ مدفوع · 📦 عند الاستلام · ⏳ غير مدفوع */
          '<div data-popay-cparts style="margin-top:6px;display:flex;flex-direction:column;gap:5px">' + s.costStates.map(function (c) {
            var ST2 = { paid: ['✅ مدفوع', '#dcfce7', '#166534'], on_receipt: ['📦 عند الاستلام', '#fef3c7', '#92400e'], unpaid: ['⏳ غير مدفوع', '#fee2e2', '#991b1b'] }[c.state] || ['?', '#f1f5f9', '#334155'];
            var btn = function (st, t) { return c.state === st ? '' : '<button type="button" data-popay-cst="' + esc(c.key) + ':' + st + '" style="border:1px solid #e5e7eb;background:#fff;border-radius:8px;padding:2px 8px;font:inherit;font-size:11px;font-weight:800;cursor:pointer">' + t + '</button>'; };
            return '<div data-cpart="' + esc(c.key) + '" data-cstate="' + c.state + '" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:#fff;border:1px solid #eef2f7;border-radius:9px;padding:5px 8px">' +
              '<span style="flex:1;min-width:110px">' + esc(c.label) + ' <b dir="ltr">' + c.amount.toFixed(2) + '$</b><button type="button" data-popay-payee="' + esc(c.key) + '" title="لمين بتندفع هالتكلفة؟" style="border:0;background:none;color:#475569;font:inherit;font-size:11px;font-weight:800;cursor:pointer;margin-inline-start:4px">· ' + (c.payee ? '🚚 ' + esc(c.payee) : 'لمين؟') + ' ✏️</button></span>' +
              '<span style="border-radius:99px;padding:1px 8px;font-size:10.5px;font-weight:900;background:' + ST2[1] + ';color:' + ST2[2] + '">' + ST2[0] + '</span>' +
              (c.info && c.info.paid_at && c.state === 'paid' ? '<span style="font-size:10.5px;color:#64748b">' + esc(c.info.paid_at) + (c.info.paid_by ? ' · ' + esc(c.info.paid_by) : '') + '</span>' : '') +
              btn('paid', '✅ دفعتها') + btn('on_receipt', '📦 عند الاستلام') + btn('unpaid', '⏳ غير مدفوع') + '</div>';
          }).join('') + '</div>' +
          (s.covered > 0.005 ? '<div style="font-size:11px;color:#64748b;margin-top:2px">' + s.covered.toFixed(2) + '$ منها اندفعت مع دفعة المورّد (فوق حصّة الصين)</div>' : '') + '</div>' : '') +
        '</div><div style="padding:10px 14px 14px">' +
        '<button type="button" data-popay-add style="width:100%;border:0;background:#0f1219;color:#fff;border-radius:12px;padding:11px;font:inherit;font-weight:900;cursor:pointer">➕ دفعة جديدة</button>' +
        (s.source === 'legacy' && s.paid > 0 ? '<div data-popay-legacy style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 11px;margin-top:8px;font-size:12.5px;font-weight:700"><b dir="ltr">' + s.paid.toFixed(2) + '$</b> · دفعة قديمة<div style="color:#64748b">مسجّلة على الفاتورة من قبل</div></div>' : '') +
        (s.source === 'legacy-full' ? '<div data-popay-legacy style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 11px;margin-top:8px;font-size:12.5px;font-weight:700">✅ فاتورة قديمة محسوبة مدفوعة كاملة<div style="color:#64748b">إذا مو صحيح: سجّل الدفعات الحقيقية وبتنحسب هي بدالها</div></div>' : '') +
        (pays.length ? '<div data-gmt-list data-gmt-title="دفعات الفاتورة">' + pays.slice().reverse().map(function (x) {
          return '<div data-popay-row="' + esc(x.id) + '" style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 11px;margin-top:8px;font-size:12.5px;font-weight:700;' + (x.voided ? 'opacity:.55;text-decoration:line-through' : '') + '">' +
            '<b dir="ltr">' + r2(x.amount) + ' ' + esc(x.currency) + '</b>' + (String(x.currency).toUpperCase() !== 'USD' ? ' ÷ ' + esc(x.fx_rate) + ' = <b>' + r2(x.usd) + '$</b>' : '') +
            ' · ' + esc(KIND[x.kind] || x.kind) + (x.method ? ' · ' + esc(METH[x.method] || x.method) : '') + (x.ref_no ? ' · إيصال ' + esc(x.ref_no) : '') +
            '<div style="color:#64748b">' + esc(x.paid_at || String(x.created_at || '').slice(0, 10)) + (x.paid_by ? ' · دفعها ' + esc(x.paid_by) : '') + (x.due_at ? ' · 📅 استحقاق الباقي ' + esc(x.due_at) : '') + (x.note ? ' · ' + esc(x.note) : '') + (x.voided ? ' · ملغاة: ' + esc(x.void_reason || '') : '') + '</div>' +
            (x.voided ? '' : '<button type="button" data-popay-void="' + esc(x.id) + '" style="margin-top:5px;border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:8px;padding:3px 9px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer">إلغاء الدفعة</button>') + '</div>';
        }).join('') + '</div>' : (s.source === 'legacy' || s.source === 'legacy-full' ? '' : '<div style="text-align:center;color:#64748b;padding:16px 6px;font-size:13px">لسّا ما دفعت شي على هالفاتورة.</div>')) + '</div></div>';
    }
    w.addEventListener('click', async function (e) {
      if (e.target === w || e.target.closest('[data-popay-x]')) { MOD.close(); return; }
      var pe = e.target.closest('[data-popay-payee]');
      if (pe && g.GMTAsk) {
        var key = pe.getAttribute('data-popay-payee'), sc1 = summary(p, of(p.id)), c1 = sc1.costStates.find(function (c) { return c.key === key; }) || {};
        var v = await GMTAsk.prompt('لمين بتندفع «' + (c1.label || '') + '» (' + (c1.amount || 0).toFixed(2) + '$)؟\nمثلاً: كيو كارجو · المورّد · المخلّص · شركة الشحن الداخلي', { title: '🚚 جهة الدفع', value: c1.payee || '', placeholder: 'اسم الجهة' });
        if (v == null) return;
        try { p = await setCostPayee(p, key, String(v).trim()); await paint(); if (opt.onChange) opt.onChange(p.id, { kind: 'none' }); } catch (er) { GMTAsk.alert('تعذّر: ' + (er && er.message || er)); }   /* الصفحة بتحدّث نسختها (الموردين يشوفوا الجهة) */
        return;
      }
      var cb = e.target.closest('[data-popay-cst],[data-popay-costs-paid]');
      if (cb && g.GMTAsk) {
        /* (PUR-F15) حالة مصروف (أو كلّها) — «دفعتها» بتسأل «من وين؟» بس إذا الكاش ما بيكفّي · الرجوع عن «مدفوع» = إلغاء دفع (الدفتر بينزل بسببه) */
        var all = cb.hasAttribute('data-popay-costs-paid'), sc0 = summary(p, of(p.id));
        var keys = all ? sc0.costStates.filter(function (c) { return c.state !== 'paid'; }).map(function (c) { return c.key; }) : [cb.getAttribute('data-popay-cst').split(':')[0]];
        try {
          var R = await setCostState(p, keys, all ? 'paid' : cb.getAttribute('data-popay-cst').split(':')[1]);
          if (!R.changed) return;
          p = R.p; await paint();
          if (opt.onChange) opt.onChange(p.id, R.change);
        } catch (er) { if (typeof g.toast === 'function') g.toast('تعذّر: ' + er.message, 'err'); }
        return;
      }
      var b = e.target.closest('[data-popay-add],[data-popay-void]'); if (!b || !g.GMTAsk) return;
      try {
        if (b.hasAttribute('data-popay-add')) {
          var s = summary(p, of(p.id));
          /* (seq B1240 «دفعت 35$ من المصروف فطلع عليّ 4947$») بضاعة الفاتورة مدفوعة ⇐ «دفعة جديدة» للمورّد مو مكان التكاليف */
          if (s.remaining <= 0.005 && s.value > 0.005 || s.goods <= 0.005 && s.costs > 0.005) {
            var why = s.goods <= 0.005 ? 'بضاعة هالفاتورة مدفوعة ضمن الفاتورة الأمّ (' + (p.parent_po || '') + ')' : 'بضاعة هالفاتورة مدفوعة كاملة للمورّد';
            var goOn = await GMTAsk.confirm(why + '.\n\nإذا هالمبلغ للتكاليف (شحن · جمارك · نقل · تحويل…) ⇐ علّم التكلفة ✅ «اندفعت» جنبها بنفس النافذة — مو دفعة للمورّد.\n\nبدّك تسجّلها دفعة إضافية للمورّد رغم هيك؟', { title: '💳 الفاتورة مدفوعة', okText: 'إي، دفعة للمورّد', cancelText: 'لا — للتكاليف' });
            if (!goOn) return;
          }
          /* (ACC-D14 · seq 2075 «يوم الفاتورة») سعر اليورو بيتجمّد يوم الفاتورة: دفعة باليورو بلا سعر ⇐ سعر فاتورتها (eur_rate = $ لكلّ €) */
          var _invFx = Number(p.eur_rate) > 0 ? Math.round(1 / Number(p.eur_rate) * 1e6) / 1e6 : 0;
          var v = await GMTAsk.form('دفعة للمورّد على ' + (globalThis.GMTPoName?GMTPoName.of(p):(p.inv_number||'#'+p.id)) + ' — الباقي ' + s.remaining.toFixed(2) + '$', { title: '💳 دفعة جديدة', okText: 'سجّل الدفعة',
            fields: [{ k: 'amount', label: 'المبلغ', type: 'number', value: s.remaining > 0 ? s.remaining : '' },
              { k: 'currency', label: 'العملة', options: [{ v: 'USD', t: 'دولار $' }, { v: 'EUR', t: 'يورو €' }, { v: 'CNY', t: 'يوان ¥' }, { v: 'SYP', t: 'ليرة سورية' }] },
              { k: 'fx_rate', label: 'سعر الصرف (كم وحدة = ١$) — لغير الدولار' + (_invFx ? ' · لليورو فاضي = سعر يوم الفاتورة (1€ = ' + Number(p.eur_rate) + '$)' : ''), type: 'number', placeholder: 'مثلاً 0.92 لليورو · 7.2 لليوان' },
              { k: 'method', label: 'الطريقة', options: [{ v: 'transfer', t: 'حوالة' }, { v: 'bank', t: 'تحويل بنكي' }, { v: 'cash', t: 'نقداً' }, { v: 'other', t: 'أخرى' }] },
              { k: 'ref_no', label: 'رقم الإيصال/الحوالة', placeholder: 'اختياري' },
              { k: 'paid_at', label: 'تاريخ الدفع', type: 'date', value: today() },
              { k: 'due_at', label: 'استحقاق الباقي (إن بقي شي)', type: 'date' },

              { k: 'paid_by', label: 'مين سجّل/دفع', value: who() },
              { k: 'note', label: 'ملاحظة', placeholder: 'اختياري' }],
            submit: function (x) {
              if (!(num(x.amount) > 0)) return { error: 'اكتب مبلغاً أكبر من صفر', field: 'amount' };
              if (x.currency !== 'USD' && !(num(x.fx_rate) > 0) && !(x.currency === 'EUR' && _invFx)) return { error: 'اكتب سعر الصرف (لا جمع عملات بلا سعر صرف)', field: 'fx_rate' };

              return true;
            } });
          if (!v) return;
          if (v.currency === 'EUR' && !(num(v.fx_rate) > 0) && _invFx) v.fx_rate = _invFx;
          /* (A1215) «من وين؟» بس إذا الكاش ما بيكفّي */
          var _sr = await askSrcIfShort(usdOf({ amount: v.amount, currency: v.currency, fx_rate: v.currency === 'USD' ? null : num(v.fx_rate) }));
          if (!_sr) return; v.src = _sr.src; v.lender = _sr.lender;
          await add(p, v); var _act = { kind: 'add' };
        } else {
          var why = await GMTAsk.prompt('سبب إلغاء الدفعة (بتضلّ مسجّلة للتدقيق ولا بتنحذف):', { title: 'إلغاء دفعة', must: true, suggest: ['انسجّلت بالغلط', 'مكرّرة', 'المبلغ غلط', 'المورّد رجّعها'] });
          if (!why || !String(why).trim()) return;
          await voidPay(p, b.getAttribute('data-popay-void'), String(why).trim());
          _act = { kind: 'void', reason: String(why).trim() };   /* (PUR-F16 · A1202) الدفتر بينزل بس بإلغاء دفعة حقيقي */
        }
        var fresh = ((await req('GET', 'import_log?id=eq.' + encodeURIComponent(p.id) + '&select=*')) || [])[0]; if (fresh) p = fresh;
        await paint(); if (opt.onChange) opt.onChange(p.id, _act);
      } catch (er) { GMTAsk.alert('تعذّر: ' + (er && er.message || er), { title: 'الدفعات' }); }
    });
    try { await paint(); } catch (er) { MOD.body.innerHTML = '<div style="background:#fff;border-radius:14px;padding:16px">تعذّر تحميل الدفعات: ' + esc(er.message) + '</div>'; }
    return w;
  }
  /* المستحقّ والمتأخّر (للإشعارات ولوحة المشتريات) */
  function dueList(purchases) {
    return (purchases || []).map(function (p) { return { p: p, s: summary(p, of(p.id)) }; }).filter(function (x) { return x.s.overdue; });
  }
  /* 📒 كشف الآجلة: كلّ فاتورة شراء باقي عليها للمورّد — المستحقّة أوّلاً ثمّ الأكبر · مجموع لكلّ مورّد */
  function aging(purchases) {
    var rows = (purchases || []).filter(function (p) { return p && p.inv_type !== 'instant' && !/cancel/i.test(p.status || ''); })
      .map(function (p) { return { p: p, s: summary(p, of(p.id)) }; }).filter(function (x) { return x.s.remaining > 0.005; })
      .sort(function (a, b) { return (b.s.overdue - a.s.overdue) || (String(a.s.nextDue || '9') < String(b.s.nextDue || '9') ? -1 : 1) || (b.s.remaining - a.s.remaining); });
    var bySup = {}; rows.forEach(function (x) { var k = x.p.supplier || '—'; bySup[k] = r2((bySup[k] || 0) + x.s.remaining); });
    return { rows: rows, total: r2(rows.reduce(function (t, x) { return t + x.s.remaining; }, 0)), bySupplier: bySup };
  }
  function openAging(purchases, onOpen) {
    var a = aging(purchases), old = document.getElementById('gmt-poaging'); if (old) old.remove();
    var MOD = GMTModal.open({ bare: true, id: 'gmt-poaging' }); var w = MOD.el; /* (SH-D04h) */
    MOD.body.innerHTML = '<div style="background:#fff;border-radius:18px;width:100%;max-width:820px;padding:14px">' +
      '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:16px">📒 الآجلة — باقي للمورّدين ' + a.total.toFixed(2) + '$ · ' + a.rows.length + ' فاتورة</b><button type="button" data-ag-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-weight:800;cursor:pointer">✕</button></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">' + Object.keys(a.bySupplier).sort(function (x, y) { return a.bySupplier[y] - a.bySupplier[x]; }).map(function (k) { return '<span style="background:#f1f5f9;border-radius:99px;padding:4px 10px;font-size:12px;font-weight:800">' + esc(k) + ': ' + a.bySupplier[k].toFixed(2) + '$</span>'; }).join('') + '</div>' +
      (a.rows.length ? a.rows.map(function (x) { var p = x.p, s = x.s;
        return '<div data-ag-row="' + esc(p.id) + '" style="border:1px solid #e5e7eb;border-radius:12px;padding:8px 11px;margin-top:6px;font-size:12.5px;font-weight:700;cursor:pointer;' + (s.overdue ? 'background:#fef2f2;border-color:#fecaca' : '') + '">' +
          '<b>' + esc((globalThis.GMTPoName?GMTPoName.of(p):(p.inv_number||'#'+p.id))) + '</b> · <span dir="ltr">' + esc(p.inv_number || '') + '</span>' + ' · قيمة ' + s.value.toFixed(2) + '$ · مدفوع ' + s.paid.toFixed(2) + '$ · <b style="color:#b91c1c">باقي ' + s.remaining.toFixed(2) + '$</b>' +
          (s.nextDue ? ' · 📅 ' + esc(s.nextDue) + (s.overdue ? ' <b style="color:#b91c1c">⏰ مستحقّة</b>' : '') : '') + '</div>'; }).join('')
        : '<div style="text-align:center;color:#64748b;padding:18px">ما في شي باقي للمورّدين ✅</div>') + '</div>';
    w.addEventListener('click', function (e) {
      if (e.target === w || e.target.closest('[data-ag-x]')) { MOD.close(); return; }
      var r = e.target.closest('[data-ag-row]'); if (r && onOpen) { MOD.close(); onOpen(r.getAttribute('data-ag-row')); }
    });
    return w;
  }
  /* (PUR-F15 · ACC #١ seq A1226) تغيير حالة دفع تكاليف فاتورة — دالّة وحدة لنافذة «💳 الدفعات» ولخانات التكاليف بنموذج الفاتورة:
     «مدفوع» بيسأل «من وين؟» بس إذا الكاش ما بيكفّي · الرجوع عن «مدفوع» = إلغاء دفع (الدفتر بينزل بسببه) · ⇒ { changed, p, change:{kind,reason} } */
  /* (B1237 · PUR-B3) جهة الدفع لتكلفة — بتنحفظ مع حالتها (الحالة والدفتر ما بيتغيّروا) */
  async function setCostPayee(p, key, payee) {
    var sc = summary(p, of(p.id)), st = {};
    sc.costStates.forEach(function (c) { st[c.key] = c.info ? Object.assign({}, c.info, { state: c.state }) : { state: c.state }; if (c.payee && !st[c.key].payee && c.key !== key) st[c.key].payee = c.payee; });
    if (!st[key]) st[key] = { state: 'unpaid' };
    if (payee) st[key].payee = payee; else delete st[key].payee;
    await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(p.id), { cost_status: st }, 'return=minimal');
    try { g.GMTAudit && GMTAudit.log({ action: 'po_cost_payee', entity: 'import_log', entityId: String(p.id), entityName: p.inv_number || '', newValue: key + ' ⇐ ' + (payee || '—') }); } catch (_) {}
    return Object.assign({}, p, { cost_status: st });
  }
  async function setCostState(p, keys, to) {
    var sc = summary(p, of(p.id));
    var parts = sc.costStates.filter(function (c) { return keys.indexOf(c.key) !== -1 && c.state !== to; });
    if (!parts.length) return { changed: false, p: p };
    var amt = r2(parts.reduce(function (a, c) { return a + c.amount; }, 0)), wasPaid = parts.some(function (c) { return c.state === 'paid'; });
    var sr = { src: 'box', lender: '' };
    if (to === 'paid') { sr = await askSrcIfShort(amt); if (!sr) return { changed: false, p: p, cancelled: true }; }
    var st = {}; sc.costStates.forEach(function (c) { st[c.key] = c.info ? Object.assign({}, c.info, { state: c.state }) : { state: c.state }; });
    parts.forEach(function (c) { st[c.key] = to === 'paid' ? { state: 'paid', paid_at: today(), paid_by: who() || null, src: sr.src } : { state: to }; if (c.payee) st[c.key].payee = c.payee; });   /* (B1237) الجهة بتضلّ */
    var allPaid = sc.costStates.every(function (c) { return st[c.key].state === 'paid'; });
    await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(p.id), { cost_status: st, costs_paid: allPaid }, 'return=minimal');
    var ref = 'po_cost:' + p.id + ':' + parts.map(function (c) { return c.key; }).join('+'), lbl = parts.map(function (c) { return c.label; }).join('+');
    if (to === 'paid' && sr.src !== 'box') { try { await srcApply(sr.src, sr.lender, amt, today(), 'تكاليف فاتورة ' + (p.inv_number || p.id), ref); } catch (_) {} }
    if (wasPaid && to !== 'paid') { try { await srcVoid(ref, 'إلغاء دفع ' + lbl); } catch (_) {} }
    try { g.GMTAudit && GMTAudit.log({ action: 'po_cost_status', entity: 'import_log', entityId: String(p.id), entityName: p.inv_number || '', newValue: parts.map(function (c) { return c.label + ' ⇐ ' + to; }).join(' · ') + ' · ' + amt + '$' }); } catch (_) {}
    return { changed: true, p: Object.assign({}, p, { cost_status: st, costs_paid: allPaid }),
             change: wasPaid && to !== 'paid' ? { kind: 'void', reason: 'إلغاء دفع ' + lbl } : { kind: to === 'paid' ? 'add' : 'none', payer: who() || 'الإدارة' } };
  }
  g.GMTPoPay = { ready: function () { return READY; }, lastOk: function () { return LAST; }, setCostState: setCostState, setCostPayee: setCostPayee, DEFAULT_CN_PAYEE: DEFAULT_CN_PAYEE, aging: aging, openAging: openAging, summary: summary, chip: chip, usdOf: usdOf, loadAll: loadAll, of: of, open: open, add: add, voidPay: voidPay, loanIn: loanIn, boxNow: boxNow, SRC_OPTS: SRC_OPTS, srcFields: srcFields, srcCheck: srcCheck, askSrcIfShort: askSrcIfShort, srcSelectHTML: srcSelectHTML, srcApply: srcApply, srcVoid: srcVoid, dueList: dueList, ST: ST, _cache: function () { return CACHE; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTPoPay;
})(typeof window !== 'undefined' ? window : globalThis);
