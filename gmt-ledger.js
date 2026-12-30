/* ═══════════════════════════════════════════════════════════════════════════
   gmt-ledger.js — دفتر المحاسبة (مصدرٌ واحد لصندوق الإدارة المركزي والربح وربط فواتير الشراء بالمصاريف)
   ───────────────────────────────────────────────────────────────────────────
   لماذا؟ لوحة المحاسبة كانت تُظهر «الصندوق المركزي 0.00$» و«الربح 0.00$» بينما بقية البطاقات أرقامها كبيرة:
     • الصندوق كان يُحسب لشهرٍ واحدٍ فقط (فشهرٌ بلا فواتير = صفر) — والصندوق رصيدٌ متراكم لا حركة شهر؛
     • الربح يُعدّ فواتيراً بلا كلفة معروفة كأنّ كلفتها صفر (فيتضخّم) أو يصير صفراً بلا تفسير؛
     • دفعات فواتير الشراء والجمارك لم تكن تدخل الحسابات إلّا بزرٍّ يدويّ يُدخلها «مصروفاً» فتُحسب مرّتين (الكلفة + المصروف).
   ما يقدّمه هذا الملف (دوالّ صرفة قابلة للاختبار بلا شبكة، ثم مزامنة الشراء):
     GMTLedger.centralCash(ctx, range) — صندوق الإدارة المركزي: افتتاحي + (مقبوض مبيعات المقرّ + ما رُحّل من الفروع
         + التحصيلات) − (مصاريف المقرّ من درجه + عمولات مدفوعة + مصاريف الإدارة + مشتريات واستيراد دفعتها الإدارة).
         المصروف الذي دُفع من صندوق فرعٍ **لا** يُنقَص من المركزي ثانيةً (نقص من درج الفرع فوصل المركزيَّ أقلّ).
     GMTLedger.profit(ctx, range, costFn) — الربح على الفواتير **معروفة الكلفة فقط**، ومبيعات بلا كلفة تُعدّ وتُقال.
         المشتريات والجمارك ليست مصروفاً في الربح (هي كلفة بضاعة تدخل net_cost) — تظهر خروجَ نقدٍ فقط.
     GMTLedger.syncPurchase(api, purchase, opts) — يطابق دفعات فاتورة شراء مع gmt_expenses بدفترٍ إضافيّ فقط
         (صفٌّ جديد بالفرق، موجبٌ أو سالب، بوسم [PO:<id>:<g|c>:<n>] في الملاحظة) — لا تعديل ولا حذف لصفّ سابق
         فيبقى الأثر كاملاً، و«من دفع» محفوظٌ في كل صفّ. التكرار آمن: الفرق صفرٌ ⇒ لا كتابة.
   لا SQL جديد: كل شيءٍ على أعمدة gmt_expenses الموجودة (والأعمدة غير الموجودة تُسقَط عند PGRST204 ثم يُعاد).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GMTLedger) return;

  var TAG_RE = /\[PO:([^:\]]+):([gc]):(\d+)\]/;
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };

  /* ── تعريفات ── */
  function usd(e) {
    var a = num(e && e.amount);
    if (!e || !e.currency || String(e.currency).toLowerCase() === 'usd') return a;
    var rt = num(e.exchange_rate) || num(window.GMT_DEFAULT_RATE) || 140;
    return a / rt;
  }
  function poInfo(e) {
    var m = TAG_RE.exec(String((e && e.note) || ''));
    return m ? { pid: m[1], part: m[2], seq: num(m[3]) } : null;
  }
  function isCapital(e) {
    return /^رأسمالي/.test(String((e && e.kind) || '')) || /النوع:\s*رأسمالي/.test(String((e && e.note) || ''));
  }
  /* (TASK-0204 · المالك seq 135) «المسحوبات الشخصية للمدير … لا تُسجَّل كمصروفٍ تشغيلي للشركة» ⇐ حسابٌ مستقلّ:
     لا تدخل مصاريف التشغيل ولا تُطرح من الربح، لكنّها نقدٌ خرج فعلاً فتنقص الصندوق في سطرٍ وحدها */
  /* (ACC-D01 م٤) عمود nature اختياري: صالح ومناسب لنوع الصفّ ⇐ بيغلب · غير هيك null ⇐ الاستنتاج القديم بالحرف */
  var EXP_NAT = ['purchase', 'operating', 'subscription', 'personal_draw', 'owner_settlement', 'other'];
  var MOVE_NAT = { owner_in: ['owner_in'], owner_out: ['personal_draw', 'owner_settlement'], other_in: ['other'],
                   other_out: ['other', 'purchase', 'operating', 'subscription', 'personal_draw', 'owner_settlement'] };
  function natureOf(x) {
    var n = x && x.nature; if (!n) return null;
    return (MOVE_NAT[x.kind] || EXP_NAT).indexOf(n) >= 0 ? n : null;
  }
  function isDrawing(e) {
    var n = natureOf(e);
    if (n === 'personal_draw' || n === 'owner_settlement') return true;   /* مال راح للمالك — مو مصروف تشغيل */
    if (n && n !== 'other') return false;
    return /^مسحوبات/.test(String((e && e.kind) || '')) || /النوع:\s*مسحوبات/.test(String((e && e.note) || ''));
  }
  function paidByAdmin(e) { return /دفعتها الإدارة/.test(String((e && e.note) || '')); }
  /* من أين خرج النقد؟ central = جيب الإدارة/صندوقها · branch = درج فرع (نقص منه بحركة type='expense') */
  function cashSource(e) {
    if (!e) return 'central';
    if (poInfo(e)) return e.branch_key && !e.is_general ? 'branch' : 'central';
    if (e.is_general || !e.branch_key) return 'central';
    return paidByAdmin(e) ? 'central' : 'branch';
  }
  /* نوع المصروف للحساب: po (مشتريات/استيراد — خروج نقد لا مصروف ربح) · capital · drawing (مسحوبات المدير) · op */
  function expClass(e) { return poInfo(e) ? 'po' : (isCapital(e) ? 'capital' : (isDrawing(e) ? 'drawing' : 'op')); }

  /* مفتاح التكرار: الوسم + المبلغ + الفرع — فالتكرار الحقيقيّ (سباق مزامنتين بنفس القيمة) يُسقَط، أمّا صفّان بنفس الوسم
     ومبلغين مختلفين فكلاهما حقيقيّ ويُحسبان (ثم تتقارب المزامنة التالية إلى المجموع الصحيح) — لا يُسقَط أحدهما بحسب ترتيب المصفوفة. */
  function dupKey(e, t) { return t.pid + ':' + t.part + ':' + t.seq + '|' + r2(e.amount) + '|' + (e.branch_key || ''); }
  /* صفوف الدفتر لفاتورة شراء — بلا تكرار حرفيّ، وبلا صفوف ملغاة */
  function ledgerRows(expenses, pid) {
    var seen = {}, out = [];
    (expenses || []).forEach(function (e) {
      if (!e || e.voided) return;
      var t = poInfo(e); if (!t) return;
      if (pid != null && String(t.pid) !== String(pid)) return;
      var k = dupKey(e, t);
      if (seen[k]) return; seen[k] = 1; out.push(e);
    });
    return out;
  }
  function sumRows(rows, part) {
    return r2(rows.reduce(function (s, e) { var t = poInfo(e); return t && t.part === part ? s + usd(e) : s; }, 0));
  }
  /* (TASK-0378 · المالك seq C1121 — يصحّح B1099) الفاتورة الصينية قسمان:
       ① قبل ما تنشحن ⇐ يندفع بالصين: سعر الفاتورة + «تكاليف النقل» (الشحن الداخلي بالصين — جواب المالك) + أجور التحويل
       ② عند الوصول: الشحن إلى سوريا + الجمارك + داخل سوريا
     ⇒ supplierDue = ① · costsTotal = ② . فواتير قديمة اندفع فيها الشحن مع الفاتورة (CN-0004/5/6: الدفعة = الفاتورة + الشحن بالضبط)
       ⇒ الفائض فوق ① يُحسب مدفوعاً من ② (coveredByInvoice) — لا يُعدّ مرّتين ولا يظهر «مدفوع أكثر».
     غير الصين بلا تغيير: المورّد = البضاعة · التكاليف = جمارك + شحن + نقل + داخلي + تحويل (B1240). */
  function isChina(p) { return String((p && p.inv_type) || '') === 'china'; }
  function shipWithInvoice(p) { return false; }   /* (TASK-0378) أُلغي: الشحن لسوريا صار عند الوصول — يبقى الاسم للتوافق */
  function supplierDue(p) {
    if (p && p.parent_po) return 0;   /* (seq A1236) وصول جزئي من فاتورة أمّ ⇐ البضاعة مدفوعة ضمن الأمّ */
    return r2(num(p && p.total_amount) + (isChina(p) ? num(p && p.cost_transport) + num(p && p.cost_transfer) : 0));
  }
  function costsTotal(p) {
    return isChina(p) ? r2(num(p && p.cost_shipping) + num(p && p.cost_customs) + num(p && p.cost_local))
                      : r2(num(p && p.cost_customs) + num(p && p.cost_shipping) + num(p && p.cost_transport) + num(p && p.cost_local) + num(p && p.cost_transfer));   /* (seq B1240) أجور التحويل كانت برّا الدفتر لغير الصين — الفاتورة بتعدّها (EU-0009: 215 مقابل 200) */
  }
  /* فواتير الأرشفة (جرد أثري ARC- · جرد تدقيق AUDIT-) ليست مشتريات من مورد: لا دفعة ولا دَين */
  function isArchival(p) {
    return !!p && (String(p.inv_type || '') === 'athenaeum' || /^(ARC|AUDIT)-/.test(String(p.inv_number || '')));
  }
  function isCancelled(p) { return !!p && /cancel|ملغ/i.test(String(p.status || '')); }
  /* ما دُفع على بضاعة الفاتورة. القاعدة (واحدة في الدفتر وفي شاشة الشراء والطباعة):
       • خانة الدفعة النقدية **فارغة** (null) = دُفعت البضاعة كاملةً  → إجمالي البضاعة
       • رقمٌ صريح (ومنه 0 = «آجل: لم يُدفع شيء») = ذلك الرقم
     purchase.html يحفظ الفراغ null والصفر 0 صراحةً (كانا يُحفظان null كلاهما فتعذّر تسجيل فاتورة غير مدفوعة). */
  function paidGoods(p) {
    if (!p || isArchival(p) || p.parent_po) return 0;   /* (seq A1236) وصول جزئي ⇐ البضاعة بقيد الأمّ — ما بتنحسب مرّتين */
    var raw = p.cash_payment;
    if (raw == null || raw === '') return Math.max(0, supplierDue(p));   /* فاتورة قديمة بلا مبلغ دفع = مدفوعة كاملة (مع شحن الصين) */
    return Math.max(0, r2(num(raw)));
  }
  /* المطلوب تسجيله لفاتورة الشراء: g = ما دُفع على البضاعة · c = تكاليف الجمارك/الشحن إن «دُفعت» */
  /* (TASK-0378) ما دُفع للمورّد فوق حصّة الصين ⇐ دفعٌ مسبق من تكاليف الوصول (فواتير اندفع شحنها مع الفاتورة) */
  function coveredByInvoice(p) {
    if (!p || !isChina(p) || isArchival(p)) return 0;
    return r2(Math.min(costsTotal(p), Math.max(0, paidGoods(p) - supplierDue(p))));
  }
  /* تكاليف الوصول الباقية بعد ما غطّته دفعة المورّد */
  function costsDue(p) { return r2(Math.max(0, costsTotal(p) - coveredByInvoice(p))); }
  /* (PUR-F15 · seq A1195) حالة دفع لكلّ مصروف: cost_status = { cost_shipping: {state:'paid'|'on_receipt'|'unpaid'}, … } · غايب ⇐ costs_paid القديم */
  function costKeys(p) { return isChina(p) ? ['cost_shipping', 'cost_customs', 'cost_local'] : ['cost_customs', 'cost_shipping', 'cost_transport', 'cost_local', 'cost_transfer']; }
  function costStatusOf(p) { var c = p && p.cost_status; if (typeof c === 'string') { try { c = JSON.parse(c); } catch (_) { c = null; } } return (c && typeof c === 'object') ? c : null; }
  function paidCosts(p) {
    if (!p || isArchival(p)) return 0;
    var st = costStatusOf(p);
    if (!st) return p.costs_paid ? costsDue(p) : 0;
    var paid = costKeys(p).reduce(function (s, k) { return s + ((st[k] && st[k].state === 'paid') ? num(p[k]) : 0); }, 0);
    return r2(Math.min(costsDue(p), paid));
  }
  function desired(p) {
    if (!p || isArchival(p)) return { g: 0, c: 0 };
    return { g: paidGoods(p), c: paidCosts(p) };
  }
  /* الفرق بين المطلوب والمسجَّل — لإظهار «N فاتورة تحتاج ربطاً» دون كتابة.
     transfers (اختياريّ): صفوف branch_transfers — يُكتشف بها صفّ دفتر لفرعٍ بلا حركة درج (فشلٌ جزئيّ سابق).
     وتُكتشف الصفوف **اليتيمة**: وسوم PO لفاتورةٍ لم تعد موجودة ومجموعها غير صفر (بقيت بعد حذفٍ فشل عكسُه). */
  /* (ACC-F22 · المالك seq 2553 «كلّ شيء قديم راح نسكّر عليه … ونبدا من سنة جديدة») closedThrough = آخر سنة مقفولة (gmt_fiscal_years):
     فاتورة تاريخها بسنة مقفولة ما بتطلع «تحتاج ربط» — فرقها انسكّر باللقطة. بلا closedThrough ⇐ متل قبل. */
  function closedYear(p, closedThrough) {
    var y = parseInt(String((p && (p.inv_date || p.created_at)) || '').slice(0, 4), 10);
    return !!closedThrough && y > 0 && y <= Number(closedThrough);
  }
  function drift(purchases, expenses, transfers, opts) {
    var out = [], known = {};
    var closedThrough = (opts && opts.closedThrough) || (typeof window !== 'undefined' && window.GMT_CLOSED_THROUGH) || 0;
    var haveT = Array.isArray(transfers), tagged = {};
    if (haveT) transfers.forEach(function (t) { var m = TAG_RE.exec(String((t && t.note) || '')); if (m) tagged[m[0]] = 1; });
    (purchases || []).forEach(function (p) {
      if (!p || p.id == null) return;
      known[String(p.id)] = 1;
      if (closedYear(p, closedThrough)) return;
      var rows = ledgerRows(expenses, p.id), d = desired(p);
      var dg = r2(d.g - sumRows(rows, 'g')), dc = r2(d.c - sumRows(rows, 'c'));
      var miss = haveT ? rows.filter(function (e) {
        var t = poInfo(e); return e.branch_key && !e.is_general && !tagged[ '[PO:' + t.pid + ':' + t.part + ':' + t.seq + ']' ];
      }).length : 0;
      /* (TASK-0378) فاتورة مدفوعة بالكامل (costs_paid) تغيّر فقط تصنيف المدفوع بين المورّد والتكاليف والمجموع نفسه ⇒ لا نقد ناقص ولا زائد ⇒ لا تنبيه */
      if (p.costs_paid && !miss && Math.abs(dg + dc) < 0.005) return;
      if (Math.abs(dg) >= 0.005 || Math.abs(dc) >= 0.005 || miss) out.push({ purchase: p, dg: dg, dc: dc, missingMoves: miss });
    });
    var orphans = {};
    ledgerRows(expenses, null).forEach(function (e) {
      var t = poInfo(e); if (known[t.pid]) return;
      (orphans[t.pid] = orphans[t.pid] || []).push(e);
    });
    Object.keys(orphans).forEach(function (pid) {
      var rows = orphans[pid], dg = sumRows(rows, 'g'), dc = sumRows(rows, 'c');
      if (Math.abs(dg) >= 0.005 || Math.abs(dc) >= 0.005)
        out.push({ purchase: { id: pid, inv_number: pid, cash_payment: 0, costs_paid: false, orphan: true }, dg: -dg, dc: -dc, orphan: true, missingMoves: 0 });
    });
    return out;
  }

  /* ── الفترة ──
     🔴 (مراجعة ACCT-11) الحدود بالتوقيت **المحلّي** لا UTC: فاتورة 01:30 صباح ١ تشرين (+٠٣) هي ٣٠ أيلول 22:30 بالتوقيت العالميّ ⇒ كانت تُحسب في الشهر السابق. */
  function localYMD(v) {
    var s = String(v == null ? '' : v);
    if (s.length <= 10) return s;
    /* (seq 2590 · ACC-F24) يوم **دمشق** (+٣ ثابت) مو يوم الجهاز: نفس الفاتورة كانت تنحسب بـ٢٠٢٦ على جهاز بألمانيا و٢٠٢٧ بسوريا ⇒ إقفال السنة يختلف حسب الجهاز */
    var t = v instanceof Date ? v.getTime() : Date.parse(s);
    return isNaN(t) ? s.slice(0, 10) : new Date(t + 3 * 36e5).toISOString().slice(0, 10);
  }
  /* (ACC-F33) شهر الحركة = شهر دمشق: مصروف الساعة ١ الصبح أوّل الشهر كان ينحسب على الشهر (أو السنة) اللي قبله بحساب المالك */
  function ymOf(v) { return localYMD(v).slice(0, 7); }
  function inRange(dateStr, range) {
    if (!range || (!range.ym && !range.from && !range.to)) return true;
    var s = String(dateStr || '');
    if (!s) return false;
    var d = localYMD(s);
    if (range.ym) return d.slice(0, 7) === range.ym;
    if (range.from && d < range.from) return false;
    if (range.to && d > range.to) return false;
    return true;
  }
  function realInvoices(ctx) {
    var ex = ctx.isExcluded || function () { return false; };
    return (ctx.invoices || []).filter(function (i) {
      return i && !String(i.customer_name || '').startsWith('[تدريب]') && !ex(i.branch_key);
    });
  }

  /* ═════════ صندوق الإدارة المركزي ═════════
     ctx = { invoices, transfers, comm, expenses, isMgmt(key), isExcluded(key), opening }
     range = null (منذ البداية) | {ym:'YYYY-MM'} | {from,to}   — الافتتاحي يدخل «منذ البداية» وحدها */
  /* ══ (المركز المالي F1 · seq A1177–A1179 · A1183) «مصدر المال» لكلّ دفعة: صندوق · من جيب المالك · مصدر تاريخي غير معروف ══
     المالك: «انا عم ادفع من حسابي الخاص شهريا للمشروع … لازم نعرف لحتى نعرف النمو الحقيقي» · «دفعات الإدارة (24,718$): ما بعرف من أي مال»
     القاعدة: الدفعة اللي دفعها المالك من جيبه = تمويل من المالك (مو خروج من الصندوق) · دفعات «الإدارة» قبل البداية النظيفة = مصدر غير موثَّق
     (ما بتنطرح من الصندوق — بتنقفل مع الافتتاحي F8). الإعداد: window.GMT_FIN (gmt_settings.fin_cfg) — أسماء المالك وتاريخ البداية. */
  function finCfg() {
    var c = (typeof window !== 'undefined' && window.GMT_FIN) || {};
    return { ownerNames: c.ownerNames || ['محمد خير'], unknownPayers: c.unknownPayers || ['الإدارة'], cutover: c.cutover || '2026-12-01', explicitFrom: c.explicitFrom || '2026-11-29',
             /* (seq A1196 «السيولة صفر» · A1203) الكاش الفعلي: جرد نقدي بتاريخ + حركات بعده */ cashFrom: c.cashFrom || '2026-11-29', cashOpening: (c.cashOpening != null ? Number(c.cashOpening) : 0) };
  }
  function payerOf(e) { var m = /دفعها:\s*([^·\]]+)/.exec(String((e && e.note) || '')); return m ? m[1].trim() : ''; }
  function fundSource(e) {
    if (!e || !poInfo(e)) return 'cash';
    var c = finCfg(), who = payerOf(e), note = String(e.note || '');
    /* (A1200) «دفعها: X» = مين كان فاتح النظام، مو من وين المال (الكروما 180$ انكتب «محمد خير» وهي من الكاش) ⇐
       ① علامة صريحة «من: الصندوق / من: جيب المالك» بتغلب · ② من explicitFrom وطالع: بلا علامة = من الصندوق (A1196 «الدفعات تتاخد من الكاش») · ③ الأقدم: الاستنتاج القديم بالاسم */
    if (/من:\s*(صندوق|الصندوق|الكاش)/.test(note)) return 'cash';
    if (/من:\s*جيب/.test(note)) return 'owner';
    if (/^تصحيح بأمر المالك/.test(who)) return 'owner';
    if (String(e.created_at || '') >= c.explicitFrom) return 'cash';
    if ( c.ownerNames.some(function (n) { return n && who === String(n).trim(); })) return 'owner';
    if (c.unknownPayers.indexOf(who) >= 0 && String(e.created_at || '') < c.cutover) return 'unknown';
    return 'cash';
  }
  /* (A1200) التخفيض (مبلغ سالب) بيورث مصدر آخر دفعة موجبة لنفس الفاتورة والجزء — وإلّا تخفيض دفعة «من الجيب» بينحسب «رجع للصندوق» (CN-0007 −400) */
  function sourcesOf(list) {
    var last = {}, map = new Map();
    ledgerAll(list).filter(function (e) { return e && poInfo(e); }).sort(function (a, b) { return String(a.created_at || '').localeCompare(String(b.created_at || '')); })
      .forEach(function (e) {
        var t = poInfo(e), k = t.pid + ':' + t.part, fs = (num(e.amount) < 0 && last[k]) ? last[k] : fundSource(e);
        if (num(e.amount) > 0 && !e.voided) last[k] = fs;
        map.set(e, fs);
      });
    return function (e) { return map.has(e) ? map.get(e) : fundSource(e); };
  }
  /* حساب المالك بالشهر: دفعه من جيبه للمشروع (مشتريات/جمارك) · مسحوباته · الصافي (ضخّ − سحب) */
  /* (POS-S01b) «مسحوبات شخصية» من صندوق نقطة البيع (branch_transfers type='drawing') = مال أخده المالك ⇒ بحسابه وبالدفتر.
     العكس (reversal) سطر سالب بتاريخه · الملغى ما بينعدّ. بترجع [{at, amount, branch, id}] */
  function drawerDraws(ctx) {
    var by = {}, out = [];
    (ctx.transfers || []).forEach(function (t) { if (t && t.id != null) by[t.id] = t; });
    (ctx.transfers || []).forEach(function (t) {
      if (!t || t.status === 'cancelled') return;
      var at = t.created_at || t.transfer_date, a = Math.abs(num(t.amount));
      if (t.type === 'drawing') { out.push({ at: at, amount: a, branch: t.branch_key || '', id: t.id }); return; }
      if (t.type !== 'reversal') return;
      var oid = t.reversed_of || (/^reversal:(.+)$/.exec(String(t.kind || '')) || [])[1], o = oid && by[oid];
      if (o && o.type === 'drawing') out.push({ at: at, amount: -a, branch: t.branch_key || '', id: t.id });
    });
    return out;
  }
  function ownerAccount(ctx) {
    var M = {}, T = { funded: 0, drawings: 0, unknown: 0, settlements: 0 };
    /* (A1200) ضخّ/سحب المالك المسجّل صراحةً (gmt_fin_moves) */
    (ctx.finMoves || []).forEach(function (f) {
      if (!f || f.voided || (f.kind !== 'owner_in' && f.kind !== 'owner_out')) return;
      var ym = ymOf(f.at || f.created_at) || '—', m = M[ym] || (M[ym] = { ym: ym, funded: 0, drawings: 0, unknown: 0 }), a = num(f.amount);
      if (f.kind === 'owner_in') { m.funded += a; T.funded += a; } else { m.drawings += a; T.drawings += a; if (classify(f).nature === 'owner_settlement') T.settlements += a; }   /* settlements = جزء من السحوبات (للعرض) */
    });
    var srcOf = sourcesOf(ctx.expenses);
    ledgerAll(ctx.expenses).forEach(function (e) {
      if (!e || !e.approved || e.voided) return;
      var ym = ymOf(e.created_at) || '—', m = M[ym] || (M[ym] = { ym: ym, funded: 0, drawings: 0, unknown: 0 }), a = usd(e);
      var fs = srcOf(e);
      if (fs === 'owner') { m.funded += a; T.funded += a; }
      else if (fs === 'unknown') { m.unknown += a; T.unknown += a; }
      else if (!poInfo(e) && isDrawing(e)) { m.drawings += a; T.drawings += a; }
    });
    drawerDraws(ctx).forEach(function (d) { var ym = ymOf(d.at) || '—', m = M[ym] || (M[ym] = { ym: ym, funded: 0, drawings: 0, unknown: 0 }); m.drawings += d.amount; T.drawings += d.amount; });
    var months = Object.keys(M).sort().reverse().map(function (k) { var x = M[k]; return { ym: x.ym, funded: r2(x.funded), drawings: r2(x.drawings), unknown: r2(x.unknown), net: r2(x.funded - x.drawings) }; })
      .filter(function (x) { return x.funded || x.drawings || x.unknown; });
    return { months: months, funded: r2(T.funded), drawings: r2(T.drawings), unknown: r2(T.unknown), settlements: r2(T.settlements), net: r2(T.funded - T.drawings) };
  }

  /* ═════════ (ACC-D01 م١+م٢ · المالك س1178/س1179 «المحاسبة تعرف كلّ شي») تصنيف الحركة + «حساب المالك والنموّ» ═════════
     طبقة قراءة فقط فوق الموجود (ما بتغيّر centralCash ولا الربح): كلّ حركة لها محوران مستقلّان — (من دفع؟ paidBy) × (طبيعتها nature).
     الطبائع: purchase · operating · subscription · personal_draw · owner_in · owner_settlement · other (دراسة docs/studies/ACC-D01.md).
     «نموذج ChatGPT» من طلب المالك: Cloud 30$ مدفوع شخصياً = اشتراك بتمويل المالك · فاتورة أوروبية = مشتريات · سحب = personal_draw · مصروف شخصي من الصندوق = personal_draw ·
     إعادة مبلغ لحسابه = owner_settlement (تخفّض المستحقّ له) · «النظام لا يعتبر كلّ ما تدفعه من حسابك مصروفاً ولا كلّ ما تسحبه خسارة». */
  var SUB_RE = /(اشتراك|subscription|instagram|انستغرام|انستقرام|فيسبوك|facebook|meta ads|اعلان|إعلان|اعلانات|إعلانات|\bads?\b|claude|cloud|كلاود|chatgpt|openai|domain|دومين|hosting|استضافة|supabase|github|canva|zoom|google workspace)/i;
  var SETTLE_RE = /(تسوية مستحقات|تسوية مستحقّات|مستحقات المالك|مستحقّات المالك|إعادة (?:مبلغ|دفعة)?\s*(?:سابق|للمالك|لحساب)|ارجاع (?:مبلغ )?للمالك|رد(?:ّ)? (?:مبلغ )?للمالك)/i;
  var PERSONAL_RE = /(شخصي|شخصيّ|personal|سحب(?:ت)?\s*(?:مالك|شخصي))/i;
  function classify(x) {
    x = x || {};
    var a = Math.abs(num(x.amount)), txt = [x.kind, x.title, x.category, x.note, x.party].filter(Boolean).join(' ');
    var isMove = x.kind === 'owner_in' || x.kind === 'owner_out' || x.kind === 'other_in' || x.kind === 'other_out';
    var out = { nature: 'other', paidBy: 'cash', ownerEffect: 0, affectsCash: true, amount: a }, nat = natureOf(x);   /* (م٤) nature الصريح أوّلاً */
    if (isMove) {   /* حركة gmt_fin_moves */
      if (x.kind === 'owner_in') { out.nature = 'owner_in'; out.ownerEffect = a; return out; }
      if (x.kind === 'owner_out') { out.nature = nat || (SETTLE_RE.test(txt) ? 'owner_settlement' : 'personal_draw'); out.ownerEffect = -a; return out; }
      out.nature = nat || 'other';
      if (nat === 'personal_draw' || nat === 'owner_settlement') out.ownerEffect = -a;
      return out;
    }
    var po = poInfo(x), fs = po ? fundSource(x) : (/من:\s*جيب/.test(String(x.note || '')) ? 'owner' : /من:\s*(?:صندوق|الصندوق|الكاش)/.test(String(x.note || '')) ? 'cash' : 'cash');
    out.paidBy = fs;
    if (nat ? nat === 'owner_settlement' : SETTLE_RE.test(txt)) { out.nature = 'owner_settlement'; out.ownerEffect = -a; return out; }
    if (nat ? nat === 'personal_draw' : isDrawing(x) || (!po && PERSONAL_RE.test(txt) && fs !== 'owner')) { out.nature = 'personal_draw'; out.ownerEffect = -a; return out; }
    out.nature = nat ? nat : po ? 'purchase' : (SUB_RE.test(txt) ? 'subscription' : 'operating');
    if (fs === 'owner') { out.ownerEffect = a; out.affectsCash = false; }   /* مدفوع من جيب المالك ⇒ تمويل منه (مو خروج من الصندوق) */
    if (fs === 'unknown') out.affectsCash = false;
    return out;
  }
  /* (ACC-D01 م٣ · F1ب seq A1201 · قرار المالك 19 ك١ «مستحقّ») «من جيبي» = ضخّ owner_in مربوط بدفعة (ref) + الدفعة من الصندوق.
     هالضخّ مو إيداع رأس مال: هو مال دفعه المالك عن الشركة ⇐ مستحقّ له، ومرّة وحدة (الدفعة نفسها «من الصندوق» فما بتنعدّ).
     بيرجّع null = إيداع عادي (بلا ref · أو الدفعة المربوطة ملغاة والمال ضلّ بالصندوق) · وإلّا { field, dup: المصروف اللي بيحمل نفس المال }.
       exp:<id> مصروف · po_pay:<دفعة> · po:<فاتورة> · po_cost:<فاتورة>:<خانات> · dep-own:<حدث وديعة> */
  var LINK_RE = /^(exp|po_pay|po_cost|po):([^:]+)/;
  function pocketLink(f, ctx) {
    if (!f || f.kind !== 'owner_in') return null;
    if (/^dep-own:/.test(String(f.ref || ''))) return { field: 'paidOps' };   /* (ACC-D03) ربح/ردّ وديعة دفعه المالك من جيبه ⇐ مستحقّ له (العكس بيلغي الضخّ نفسه) */
    var m = LINK_RE.exec(String(f.ref || '')); if (!m) return null;
    var list = ctx && ctx.expenses, id = m[2];
    if (m[1] === 'exp') {
      if (!list) return { field: 'paidOps' };
      var e = list.filter(function (x) { return x && String(x.id) === id; })[0];
      if (!e || e.voided || !e.approved) return null;
      var c = classify(e);
      return { field: c.nature === 'purchase' ? 'paidPurchases' : c.nature === 'subscription' ? 'paidSubs' : 'paidOps', dup: c.paidBy === 'owner' ? e : null };
    }
    var pid = id, part = m[1] === 'po_cost' ? 'c' : 'g';
    if (m[1] === 'po_pay') {
      var p = ((ctx && ctx.poPays) || []).filter(function (x) { return x && String(x.id) === id; })[0];
      if (p && p.voided) return null;
      pid = p ? String(p.purchase_id) : null;
    }
    if (pid == null) return { field: 'paidPurchases' };
    var rows = ledgerRows(list, pid).filter(function (x) { return poInfo(x).part === part && x.approved; });
    if (m[1] !== 'po_pay' && rows.length && sumRows(rows, part) <= 0.005) return null;   /* الفاتورة انلغت وانعكست دفعاتها */
    /* نفس المال مكتوب «من: جيب المالك» على القيد كمان (علامة صريحة · نفس المبلغ واليوم) ⇐ ما بينعدّ مرّتين */
    var day = localYMD(f.at || f.created_at);
    return { field: 'paidPurchases', dup: rows.filter(function (x) { return /من:\s*جيب/.test(String(x.note || '')) && Math.abs(usd(x) - num(f.amount)) < 0.005 && localYMD(x.created_at) === day; })[0] || null };
  }
  /* حساب المالك والنموّ بالشهر: إيداعات + مدفوع شخصياً (مشتريات/اشتراكات/مصاريف) − سحوبات = صافي الضخّ · وتسوية المستحقّات تخفّض «المستحقّ له».
     cfg.pocketPaid: 'owed' (الافتراضي — قرار المالك 19 ك1: ما دفعه من جيبه = مستحقّ له، والسحوبات الشخصية تتقاصّ منه) | 'capital' (رأس مال دائم) — قرار المالك ⑧-٢ بالدراسة. إيداعاته owner_in بلا دفعة مربوطة = رأس مال دائم دائماً. */
  function ownerGrowth(ctx, cfg) {
    cfg = cfg || {}; var pocket = cfg.pocketPaid === 'capital' ? 'capital' : 'owed';
    var M = {}, T = { deposits: 0, paidPurchases: 0, paidSubs: 0, paidOps: 0, drawings: 0, settlements: 0, unknown: 0 };
    var add = function (ym, f, a) { var m = M[ym] || (M[ym] = { ym: ym, deposits: 0, paidPurchases: 0, paidSubs: 0, paidOps: 0, drawings: 0, settlements: 0, unknown: 0 }); m[f] += a; T[f] += a; };
    var counted = [];   /* قيود انعدّت من حركة ضخّها المربوطة */
    (ctx.finMoves || []).forEach(function (f) {
      if (!f || f.voided) return; var c = classify(f), ym = ymOf(f.at || f.created_at) || '—', a = num(f.amount);
      var lk = c.nature === 'owner_in' ? pocketLink(f, ctx) : null;
      if (lk) { add(ym, lk.field, a); if (lk.dup) counted.push(lk.dup); }
      else if (c.nature === 'owner_in') add(ym, 'deposits', a); else if (c.nature === 'personal_draw') add(ym, 'drawings', a); else if (c.nature === 'owner_settlement') add(ym, 'settlements', a);
    });
    ledgerAll(ctx.expenses).forEach(function (e) {
      if (!e || !e.approved || e.voided) return;
      var c = classify(e), ym = ymOf(e.created_at) || '—', a = usd(e);
      if (c.nature === 'personal_draw') { add(ym, 'drawings', a); return; }
      if (c.nature === 'owner_settlement') { add(ym, 'settlements', a); return; }
      if (c.paidBy === 'unknown') { add(ym, 'unknown', a); return; }
      if (counted.indexOf(e) >= 0) return;
      if (c.paidBy === 'owner') add(ym, c.nature === 'purchase' ? 'paidPurchases' : c.nature === 'subscription' ? 'paidSubs' : 'paidOps', a);
    });
    drawerDraws(ctx).forEach(function (d) { add(ymOf(d.at) || '—', 'drawings', d.amount); });
    var fin = function (x) { var paid = x.paidPurchases + x.paidSubs + x.paidOps, net = x.deposits + paid - x.drawings;
      return { ym: x.ym, deposits: r2(x.deposits), paidPurchases: r2(x.paidPurchases), paidSubs: r2(x.paidSubs), paidOps: r2(x.paidOps), drawings: r2(x.drawings), settlements: r2(x.settlements), unknown: r2(x.unknown),
               netInjected: r2(net),
               /* (جواب المالك 19 ك1 «مستحقّ لأنّي أحياناً أسحب من أموال الشركة مصروف شخصي») ما دفعه من جيبه = مستحقّ له، وسحوباته الشخصية بتتقاصّ منه:
                  الرصيد = المدفوع من جيبه − التسويات − السحوبات (موجب = الشركة مدينة له · سالب = سحب أكتر من مستحقّه ⇒ من رأس ماله) */
               ownerBalance: pocket === 'owed' ? r2(paid - x.settlements - x.drawings) : 0,
               owedToOwner: pocket === 'owed' ? r2(Math.max(0, paid - x.settlements - x.drawings)) : 0,
               drawnFromCapital: pocket === 'owed' ? r2(Math.max(0, x.drawings + x.settlements - paid)) : r2(x.drawings),
               permanentCapital: r2(x.deposits + (pocket === 'capital' ? paid : 0)) }; };
    return { pocketPaid: pocket, months: Object.keys(M).sort().reverse().map(function (k) { return fin(M[k]); }), total: fin(Object.assign({ ym: 'total' }, T)) };
  }
  function centralCash(ctx, range) {
    var isMgmt = ctx.isMgmt || function () { return false; };
    var L = { opening: 0, salesCash: 0, collections: 0, branchIn: 0, drawerExp: 0, commPaid: 0,
              expCentral: 0, capitalCentral: 0, drawingsCentral: 0, purchasesPaid: 0, importPaid: 0, ownerFunded: 0, unknownFunded: 0, debtIn: 0, debtOut: 0, ownerIn: 0, ownerOut: 0, otherIn: 0, otherOut: 0,
              branchDrawings: 0, kasr: 0, inTransit: 0 };   /* آخر ٣ للعرض بس — ما بيدخلوا total */
    var full = !range || (!range.ym && !range.from && !range.to);
    if (full) L.opening = r2(num(ctx.opening));

    realInvoices(ctx).forEach(function (i) {
      if (!isMgmt(i.branch_key) || !inRange(i.created_at, range)) return;
      var v = (window.GMTCash && GMTCash.invCash) ? GMTCash.invCash(i)
        : ((i.paid_amount != null && i.paid_amount !== '') ? num(i.paid_amount) : num(i.total));
      L.salesCash += v - num(i.paid_external);
    });
    function drawerOut(type, a, mg) {
      if (type === 'drawing') { L.branchDrawings += a; if (mg) L.drawingsCentral += a; }
      else if (type === 'comm_box') { if (mg) L.commPaid += a; }
      else { L.kasr += a; if (mg) L.drawerExp += a; }
    }
    var _trById = {};
    (ctx.transfers || []).forEach(function (t) { if (t && t.id != null) _trById[t.id] = t; });
    (ctx.transfers || []).forEach(function (t) {
      if (!t || !inRange(t.created_at || t.transfer_date, range)) return;
      if (t.status === 'cancelled') return;                                   /* (POS-S01b) مرفوضة ⇐ ما وصلت */
      var mg = isMgmt(t.branch_key), a = num(t.amount);
      /* (POS-S01b) أنواع ما بتدخل صندوق الإدارة نقداً: عمولة من الدرج · كسر · دين موظّف · سحب لجيب المالك */
      /* من درج فرع عادي ⇒ ما بتمسّ صندوق الإدارة. من درج المقرّ ⇒ الكاش طلع فعلاً من الصندوق (مبيعات المقرّ محسوبة فيه) ⇒ بتنطرح */
      if (/^(comm_box|kasr|emp_debt|drawing)$/.test(t.type || '')) { drawerOut(t.type, a, mg); return; }
      /* 📤 الموظّف كتب «بعت» والأدمن لسّا ما أكّد ⇒ بالطريق، مو بالصندوق (الصفوف القديمة pending بلا kind = واصلة) */
      if ((t.type || 'remit') === 'remit' && t.status === 'pending' && t.kind === 'pos_sent') { if (!mg) L.inTransit += a; return; }
      if (t.type === 'reversal') {                                            /* عكس: عكس أثر الأصل على الإدارة */
        var oid = t.reversed_of || (/^reversal:(.+)$/.exec(String(t.kind || '')) || [])[1], o = oid && _trById[oid];
        var ot = o ? o.type : 'remit';
        if (ot === 'collection') { if (mg) L.collections -= Math.abs(a); }
        else if (ot === 'expense') { if (mg) L.drawerExp -= -a; }
        else if (/^(comm_box|kasr|emp_debt|drawing)$/.test(ot || '')) drawerOut(ot, -(o ? num(o.amount) : a), mg);
        else if (!mg) L.branchIn -= Math.abs(a);
        return;
      }
      if (t.type === 'collection') { if (mg) L.collections += Math.abs(a); return; }
      if (t.type === 'expense') { if (mg) L.drawerExp += -a; return; }    /* سالب = خصم · موجب = استرداد */
      if (!mg) L.branchIn += a;     /* سحوبات المقرّ من درجه داخليّة: النقد يبقى في المركز */
    });
    /* (A1807 · POS-S01 ب) عمولة قبضها الموظف من درج الفرع (حركة kind='commission' على نفس التسوية) ⇐ ما طلعت من صندوق المركز */
    var drawerPaidSet = {};
    (ctx.transfers || []).forEach(function (t) { if (t && t.kind === 'commission' && t.settlement_id != null) drawerPaidSet[String(t.settlement_id)] = 1; });
    (ctx.comm || []).forEach(function (c) {
      if (!c || !c.paid || c.zeroed) return;
      if (c.paid_from === 'branch_box' || (c.settlement_id != null && drawerPaidSet[String(c.settlement_id)])) return;
      if (!inRange(c.paid_at || c.created_at, range)) return;
      L.commPaid += num(c.amount);
    });
    var srcOf = sourcesOf(ctx.expenses);
    ledgerAll(ctx.expenses).forEach(function (e) {
      if (!e.approved || e.voided || !inRange(e.created_at, range)) return;
      if (cashSource(e) !== 'central') return;
      var a = usd(e), t = poInfo(e), fs = srcOf(e);
      if (fs === 'owner') { L.ownerFunded += a; return; }        /* (F1) من جيب المالك ⇒ تمويل — ما نقص من الصندوق */
      if (fs === 'unknown') { L.unknownFunded += a; return; }    /* (F1 · A1183) مصدر غير موثَّق قبل البداية النظيفة */
      if (t) { if (t.part === 'c') L.importPaid += a; else L.purchasesPaid += a; }
      else if (isCapital(e)) L.capitalCentral += a;
      else if (isDrawing(e)) L.drawingsCentral += a;
      else L.expCentral += a;
    });
    /* (F2 · A1178) الديون اللي «تحرّك فيها مال» من/إلى صندوق الإدارة بس — الدين القديم بلا حركة ما بيمسّ الصندوق */
    if (ctx.debtEvents && window.GMTDebts && GMTDebts.cashMoves) {
      var DM = GMTDebts.cashMoves(ctx.debtEvents, range, inRange);
      L.debtIn += DM.in; L.debtOut += DM.out;
      /* (ACC-D04d) منها الجمعية (أقساط طلعت · قبضة دخلت) — جزء من الديون فوق، للعرض لحالها بس (مو ربح ولا مصروف) */
      var JM = GMTDebts.cashMoves(ctx.debtEvents.filter(function (e) { return e && String(e.person_name || '').trim().indexOf('جمعية:') === 0; }), range, inRange);
      L.jamIn = JM.in; L.jamOut = JM.out;
    }
    /* (A1200) مال دخل/طلع من الصندوق برّا البيع والشراء: ضخّ المالك · سحبه · إضافات تانية */
    (ctx.finMoves || []).forEach(function (f) {
      if (!f || f.voided || (f.box || 'admin') !== 'admin' || !inRange(f.at || f.created_at, range)) return;
      var a = num(f.amount), k = { owner_in: 'ownerIn', owner_out: 'ownerOut', other_in: 'otherIn', other_out: 'otherOut' }[f.kind];
      if (k) L[k] += a;
    });
    Object.keys(L).forEach(function (k) { L[k] = r2(L[k]); });
    var total = r2(L.opening + L.salesCash + L.collections + L.branchIn - L.drawerExp - L.commPaid
                   - L.expCentral - L.capitalCentral - L.drawingsCentral - L.purchasesPaid - L.importPaid + L.debtIn - L.debtOut
                   + L.ownerIn - L.ownerOut + L.otherIn - L.otherOut);
    return { lines: L, total: total, full: full };
  }
  /* (A1203) الكاش الفعلي = الجرد النقدي بتاريخ cashFrom (المالك: «السيولة صفر») + كلّ حركات الصندوق من هاليوم وطالع.
     الرصيد الدفتري المتراكم (centralCash بلا مدى) بيضلّ للموازنة القديمة. */
  function liveCash(ctx) {
    var c = finCfg(), R = centralCash(ctx, { from: c.cashFrom });
    return { cash: r2(num(c.cashOpening) + R.total), from: c.cashFrom, opening: r2(num(c.cashOpening)), lines: R.lines };
  }
  /* ══ (ACC-F01 · المالك seq 2487 «لازم تفسّرها رياضياً» · 2472/2473 داخل أخضر وطالع أحمر، بلا إيموجي وبلا سالب مبهم) صندوق الإدارة مفسَّر ══
     عرض بس: كلّ رقم من سطور centralCash نفسها. IN/OUT لازم يغطّوا كلّ حدود معادلة total — والمجموع بينفحص، وإن اختلف ما منعرض شرح غلط. */
  var BOX_IN = { opening: 'رصيد افتتاحي', collections: 'تحصيل أوردرات الشحن', branchIn: 'وصل من الفروع', salesCash: 'مبيعات حلب', ownerIn: 'حطّيت من جيبك', otherIn: 'دفع مسبق ومال تاني', debtIn: 'ديون رجعت أو استلفتها' };
  var BOX_OUT = { purchasesPaid: 'دفعات فواتير الشراء', importPaid: 'جمارك وشحن', expCentral: 'مصاريف', drawerExp: 'مصاريف من صندوق حلب', commPaid: 'عمولات دفعتها', capitalCentral: 'أصول ومعدّات', drawingsCentral: 'سحوباتك الشخصية', ownerOut: 'سحبت لإلك', debtOut: 'سلّفت أو سدّدت دين', otherOut: 'مال تاني طلع' };
  function boxSides(L) {
    var side = function (D) { return Object.keys(D).map(function (k) { return { k: k, label: D[k], v: r2(L[k] || 0) }; }).filter(function (x) { return Math.abs(x.v) > 0.004; }); };
    var i = side(BOX_IN), o = side(BOX_OUT), sum = function (a) { return r2(a.reduce(function (t, x) { return t + x.v; }, 0)); };
    return { in: i, out: o, inSum: sum(i), outSum: sum(o) };
  }
  var IC = '#047857', OC = '#b91c1c', mny = function (v) { return '$' + Math.abs(r2(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var bx = function (v, c) { return '<b dir="ltr"' + (c ? ' style="color:' + c + '"' : '') + '>' + mny(v) + '</b>'; };
  var arrow = function (inn) { return '<svg data-arw="' + (inn ? 'in' : 'out') + '" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="' + (inn ? IC : OC) + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="' + (inn ? 'M12 4v15M5 12l7 7 7-7' : 'M12 20V5M5 12l7-7 7 7') + '"/></svg>'; };
  var balWord = function (v) { return v > 0.004 ? 'موجود ' + bx(v) : v < -0.004 ? 'ناقص تسجيل ' + bx(v) : 'صفر'; };
  function boxUI(B, D) {
    if (!B || !B.lines) return '';
    var S = boxSides(B.lines), neg = B.cash < -0.004, ok = Math.abs(r2(B.opening + S.inSum - S.outSum) - B.cash) < 0.01, c = neg ? OC : IC;
    var col = function (inn) { var L = inn ? S.in : S.out, k = inn ? IC : OC;
      return '<div data-box-' + (inn ? 'in' : 'out') + ' style="background:' + (inn ? '#ecfdf5' : '#fef2f2') + ';border-radius:14px;padding:10px;min-width:0;"><div style="display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:900;color:' + k + ';">' + arrow(inn) + (inn ? 'داخل' : 'طالع') + '</div><div dir="ltr" style="text-align:center;font-size:19px;font-weight:900;color:' + k + ';">' + mny(inn ? S.inSum : S.outSum) + '</div>' +
        L.map(function (x) { return '<div style="background:#fff;border-radius:10px;padding:6px 9px;margin-top:6px;"><span style="display:block;font-size:12px;font-weight:800;color:#334155;line-height:1.5;">' + x.label + '</span><b dir="ltr" style="font-size:14px;color:' + k + ';">' + (x.v < 0 ? '−' : '') + mny(x.v) + '</b></div>'; }).join('') + '</div>'; };
    var bar = function (l, r, big) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:' + (big ? '#0f172a' : '#f1f5f9') + ';color:' + (big ? '#fff' : '#334155') + ';border-radius:12px;padding:10px 12px;font-size:' + (big ? 14 : 12.5) + 'px;font-weight:900;"><span>' + l + '</span><span>' + r + '</span></div>'; };
    return '<section data-box-card style="background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:12px;margin-bottom:12px;color:#0f172a;">' +
      '<div style="background:' + (neg ? '#fef2f2' : '#ecfdf5') + ';border:2px solid ' + c + '33;border-radius:16px;padding:12px;text-align:center;"><div style="font-size:14px;font-weight:900;color:' + c + ';">' + (neg ? 'صندوق الإدارة: مسجَّل إنّه طلع أكتر من اللي دخل' : 'الكاش بصندوق الإدارة هلّق') + '</div><div data-live-cash data-cash="' + B.cash + '" dir="ltr" style="font-size:34px;font-weight:900;line-height:1.3;color:' + c + ';">' + mny(B.cash) + '</div>' +
        (neg ? '<div data-box-why style="font-size:12.5px;font-weight:800;color:#7f1d1d;line-height:1.8;">الصندوق ما بيصير تحت الصفر بالواقع. يعني ' + bx(B.cash) + ' يا إمّا دخلوا وما تسجّلوا، يا إمّا دفعتهم من جيبك وانكتبوا «من الصندوق».</div>' : '') + '</div>' +
      (ok ? '<div data-box-eq style="display:grid;gap:8px;margin-top:10px;">' + bar('جرد ' + String(B.from).split('-').reverse().join('/'), balWord(B.opening)) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start;">' + col(true) + col(false) + '</div>' + bar('هلّق', balWord(B.cash), true) + '</div>' : '') + lowNote(D) + '</section>';
  }
  /* الصندوق ما بينزل تحت الصفر بالواقع: أدنى رصيد سالب = أقلّ مبلغ أكيد اندفع من برّاه (أو دخل وما تسجّل)، حتى لو الرقم رجع موجب بعدها */
  function boxLow(D) { if (!D || !D.ok) return null; var m = null; D.days.forEach(function (x) { if (x.bal < -0.004 && (!m || x.bal < m.bal)) m = x; }); return m; }
  function lowNote(D) { var m = boxLow(D); if (!m || D.cash < -0.004) return '';
    return '<div data-box-low style="background:#fffbeb;border-radius:12px;padding:9px 11px;margin-top:10px;font-size:12.5px;font-weight:800;color:#78350f;line-height:1.8;">بـ' + m.d.split('-').reverse().join('/') + ' كان الصندوق ناقص ' + bx(m.bal) + '. الكاش ما بينزل تحت الصفر، يعني هالمبلغ دفعته من برّا الصندوق أو دخل وما تسجّل. إذا دفعته من جيبك، الموجود معك فعلاً ' + bx(D.cash - m.bal) + '.</div>'; }
  /* يوم بيوم: نفس centralCash على كلّ يوم إلو حركة ⇒ كان + دخل − طلع = صار. ok=false إذا المجموع ما طابق الكاش الفعلي (ما منعرض شرح ناقص) */
  function boxDays(ctx) {
    var B = liveCash(ctx), seen = {}, out = [], bal = B.opening;
    [ctx.invoices, ctx.transfers, ctx.comm, ctx.expenses, ctx.finMoves, ctx.debtEvents].forEach(function (L) { (L || []).forEach(function (x) { if (!x) return;
      ['at', 'created_at', 'paid_at', 'approved_at', 'transfer_date', 'received_at'].forEach(function (f) { if (x[f]) { var d = localYMD(String(x[f])); if (d && d >= B.from) seen[d] = 1; } }); }); });
    Object.keys(seen).sort().forEach(function (d) { var S = boxSides(centralCash(ctx, { from: d, to: d }).lines); if (!S.in.length && !S.out.length) return;
      var was = bal; bal = r2(bal + S.inSum - S.outSum); out.push({ d: d, was: was, S: S, bal: bal }); });
    return { days: out, opening: B.opening, cash: B.cash, ok: Math.abs(bal - B.cash) < 0.01 };
  }
  function boxDaysUI(ctx) {
    var R = boxDays(ctx); if (!R.ok) return '<div style="padding:10px;font-size:12.5px;font-weight:800;color:#92400e;">في حركة تاريخها مو واضح، فما فيني فصّل الأيام بالزبط. المجموع فوق صحيح.</div>';
    if (!R.days.length) return '<div style="padding:10px;color:#64748b;font-size:12.5px;">ما في حركات بعد الجرد.</div>';
    var n = function (v) { return v < -0.004 ? '<span style="color:' + OC + ';">ناقص ' + bx(v) + '</span>' : bx(v); };
    return R.days.slice().reverse().map(function (x) {
      var parts = x.S.in.map(function (y) { return [1, y]; }).concat(x.S.out.map(function (y) { return [0, y]; }));
      return '<div data-box-day="' + x.d + '" style="border-top:1px solid #eef2f7;padding:9px 0;"><div style="font-size:12px;font-weight:900;color:#475569;">' + x.d.split('-').reverse().join('/') + '</div>' +
        parts.map(function (q) { var y = q[1], inn = q[0] ? y.v >= 0 : y.v < 0; return '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;padding:2px 0;"><span>' + y.label + '</span><b dir="ltr" style="color:' + (inn ? IC : OC) + ';">' + (inn ? '+' : '−') + mny(y.v) + '</b></div>'; }).join('') +
        '<div style="font-size:12.5px;font-weight:900;margin-top:3px;color:#334155;">' + n(x.was) + (x.S.inSum ? ' + ' + bx(x.S.inSum, IC) : '') + (x.S.outSum ? ' − ' + bx(x.S.outSum, OC) : '') + ' = ' + n(x.bal) + '</div>' + (x.bal < -0.004 && x.bal < Math.min(x.was, 0) ? '<div data-box-short style="background:#fffbeb;border-radius:10px;padding:7px 9px;margin-top:4px;font-size:12px;font-weight:800;color:#92400e;line-height:1.8;">طلع أكتر من الموجود بـ' + bx(r2(Math.min(x.was, 0) - x.bal)) + '. غالباً اندفعوا من جيبك وانكتبوا «من الصندوق».</div>' : '') + '</div>'; }).join('');
  }
  /* كل المصاريف مع إسقاط التكرار في صفوف الدفتر (سباق مزامنتين) */
  function ledgerAll(expenses) {
    var seen = {}, out = [];
    (expenses || []).forEach(function (e) {
      if (!e) return;
      var t = poInfo(e);
      if (t && !e.voided) { var k = dupKey(e, t); if (seen[k]) return; seen[k] = 1; }   /* الملغى لا يُخفي بديله الحيّ */
      out.push(e);
    });
    return out;
  }

  /* ═════════ الربح ═════════
     الربح = (مبيعات − كلفة − عمولة) للفواتير **معروفة الكلفة** − المصاريف التشغيلية.
     ctx = { invoices, comm, expenses, isExcluded(key) } · costFn(invId) → {cost, known} */
  function profit(ctx, range, costFn) {
    var out = { salesAll: 0, salesKnown: 0, cogs: 0, comm: 0, expenses: 0, capital: 0, drawings: 0, poOut: 0,
                invCount: 0, unknownCount: 0, unknownSales: 0, profit: 0 };
    var commBy = {};
    (ctx.comm || []).forEach(function (c) {
      if (!c || c.zeroed) return;
      var k = String(c.invoice_id); commBy[k] = (commBy[k] || 0) + num(c.amount);
    });
    realInvoices(ctx).forEach(function (i) {
      if (!inRange(i.created_at, range)) return;
      var t = num(i.total), ret = t < 0 ? -1 : 1;
      out.salesAll += t; out.invCount++;
      var k = costFn ? costFn(i.id) : { known: false, cost: 0 };
      if (k && k.known) {
        out.salesKnown += t; out.cogs += ret * num(k.cost); out.comm += commBy[String(i.id)] || 0;
      } else { out.unknownCount++; out.unknownSales += t; }
    });
    ledgerAll(ctx.expenses).forEach(function (e) {
      if (!e.approved || e.voided || !inRange(e.created_at, range)) return;
      var c = expClass(e), a = usd(e);
      if (c === 'po') out.poOut += a; else if (c === 'capital') out.capital += a; else if (c === 'drawing') out.drawings += a; else out.expenses += a;
    });
    Object.keys(out).forEach(function (k) { if (typeof out[k] === 'number' && k !== 'invCount' && k !== 'unknownCount') out[k] = r2(out[k]); });
    out.profit = r2(out.salesKnown - out.cogs - out.comm - out.expenses);
    return out;
  }

  /* مستحق للموردين (بضاعة): ما بقي من قيمة فواتير الشراء بعد المدفوع — لا يُعدّ فاتورةً مُلغاة */
  function supplierPayable(purchases) {
    return r2((purchases || []).reduce(function (s, p) {
      if (!p || isCancelled(p) || isArchival(p)) return s;
      return s + Math.max(0, supplierDue(p) - paidGoods(p));   /* (TASK-0378) حصّة الصين (بضاعة + نقل داخلي + تحويل) — نفس GMTPoPay.summary */
    }, 0));
  }

  /* ═════════ المزامنة ═════════
     api = { sb(method, path, body, headers) → data | throws }
     opts = { payer: 'اسم من دفع', payerBranch: 'مفتاح فرعٍ إن دُفع من درجه · null = الإدارة · (غائب) = ورِث من آخر قيد',
              backdate: ISO (للربط الأوّل لفواتير قديمة فقط), now: ISO }
     تُرجع { posted: [{part, delta, seq}], error? } — لا ترمي: فشلُ الربط لا يُفشل حفظ الفاتورة.
     🔴 (مراجعة) التسلسل: مزامنتان لنفس الفاتورة في الصفحة تُنفَّذان **بالتتابع** (لا «مشغول فتجاهل» الذي كان يُضيع التعديل السريع وعكس الحذف). */
  function esc(s) { return encodeURIComponent(s); }
  /* UUID حتميّ من الوسم: صفّان من تبويبين لنفس (فاتورة · جزء · تسلسل) يتصادمان على المفتاح الأساسيّ فيفوز واحدٌ ويُعيد الآخر القراءة —
     فلا يتكرّر القيد ولا خصم الدرج (كان التكرار يحدث بقراءةٍ ثم كتابةٍ بلا حارس). */
  function detUuid(str) {
    var h = [0x811c9dc5, 0x01000193, 0xdeadbeef, 0x12345678];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      for (var j = 0; j < 4; j++) { h[j] = Math.imul(h[j] ^ (c + j * 31), 0x01000193 + 2 * j) >>> 0; h[j] ^= h[(j + 1) % 4] >>> 13; }
    }
    var x = h.map(function (v) { return ('00000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-4' + x.slice(13, 16) + '-a' + x.slice(17, 20) + '-' + x.slice(20, 32);
  }
  var DUP_RE = /duplicate key|23505|unique constraint|\b409\b/i;
  async function postAdaptive(api, table, row) {
    var r = Object.assign({}, row);
    for (var n = 0; n < 8; n++) {
      try {
        var res = await api.sb('POST', '/rest/v1/' + table, r, { Prefer: 'return=representation' });
        return Array.isArray(res) ? res[0] : (res && res.data ? (Array.isArray(res.data) ? res.data[0] : res.data) : res);
      } catch (e) {
        var msg = String(e && e.message);
        var m = /Could not find the '([^']+)' column|column "?([a-z_]+)"? (?:of relation|does not exist)/i.exec(msg);
        var col = m && (m[1] || m[2]);
        if (col && col in r) { delete r[col]; continue; }
        if (('id' in r) && /invalid input syntax for type/i.test(msg)) { delete r.id; continue; }   /* id ليس uuid في هذه القاعدة */
        throw e;
      }
    }
    throw new Error('تعذّر الكتابة في ' + table);
  }
  function rowsOf(got) { return Array.isArray(got) ? got : (got && got.data) || []; }
  /* حركة الدرج لقيود الفروع: تُنشأ **بالوسم** وتُعاد محاولتها عند كل مزامنة (حتى لو لا فرق جديد) — فلا يضيع خصمٌ بفشلٍ جزئيّ */
  async function ensureDrawerMoves(api, pid, rows, opts) {
    var br = rows.filter(function (e) { return e && e.branch_key && !e.is_general && poInfo(e); });
    if (!br.length) return 0;
    var got = rowsOf(await api.sb('GET', '/rest/v1/branch_transfers?note=like.' + esc('*[PO:' + pid + ':*') + '&select=note&limit=1000'));
    var have = {};
    got.forEach(function (t) { var m = TAG_RE.exec(String((t && t.note) || '')); if (m) have[m[0]] = 1; });
    var made = 0;
    for (var i = 0; i < br.length; i++) {
      var e = br[i], t = poInfo(e), tag = '[PO:' + t.pid + ':' + t.part + ':' + t.seq + ']';
      if (have[tag]) continue;
      var who = (/دفعها:\s*([^·\]]+)/.exec(String(e.note || '')) || [])[1] || e.requested_by || 'الإدارة';
      try {
        await postAdaptive(api, 'branch_transfers', (window.GMTCashTx ? GMTCashTx.fill : function (r) { return r; })({
          id: detUuid('PT:' + tag),      /* مفتاحٌ حتميّ: تبويبان معاً ⇒ يفوز واحد ويُرفض الآخر بتعارض المفتاح فلا يتكرّر الخصم */
          branch_key: e.branch_key, branch_name: (opts && opts.branchName) || e.branch_key, amount: -num(e.amount), type: 'expense',
          note: 'مصروف: ' + (e.title || 'دفعة فاتورة شراء') + ' ' + tag, created_by: String(who).trim(),
          created_at: e.created_at || e.approved_at || new Date().toISOString()
        }));
        made++;
      } catch (err) {
        if (!DUP_RE.test(String((err && err.message) || err))) throw err;   /* كتبه تبويبٌ آخر قبلنا */
      }
      have[tag] = 1;
    }
    return made;
  }
  async function syncOnce(api, p, opts) {
    var pid = String(p.id), posted = [];
    try {
      var want = desired(p);
      var nowIso = opts.now || new Date().toISOString();
      var label = '#' + (p.inv_number || pid) + (p.supplier ? ' (' + p.supplier + ')' : '');
      var parts = [['g', 'دفعة شراء — فاتورة ', 'مشتريات'], ['c', 'جمارك/شحن — فاتورة شراء ', 'استيراد']];
      /* (seq B1099 · خطأ حرج 409) raw = كلّ القيود حتى الملغاة: الرقم التالي لازم يتخطّاها — كان يحسب من الحيّة بس ⇒ يعيد رقم قيد ملغى
         ⇒ نفس المعرّف المحسوب ⇒ 23505 بكلّ محاولة ⇒ الدفتر ما بيتصحّح أبداً (فاتورة #99: 3999.20 مسجّل والمدفوع 2308) */
      var raw = rowsOf(await api.sb('GET', '/rest/v1/gmt_expenses?note=like.' + esc('*[PO:' + pid + ':*') + '&select=*&order=created_at.asc&limit=1000'));
      var existing = ledgerRows(raw, pid);
      var explicitBranch = Object.prototype.hasOwnProperty.call(opts, 'payerBranch') && opts.payerBranch !== undefined;
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i][0], saved = null;
        for (var attempt = 0; attempt < 4 && !saved; attempt++) {
          var rows = existing.filter(function (e) { return poInfo(e).part === part; });
          var cur = sumRows(rows, part);
          var delta = r2(want[part] - cur);
          if (Math.abs(delta) < 0.005) break;
          /* (F0 · seq A1171) «تخفيض» دفعات مسجّلة ما بينكتب بصمت من حفظ فاتورة (EU-2026-0001: −11439.25 من رقم دخيل):
             بيرجع «blocked» والصفحة بتسأل بسبب — بيمرق بس مع opts.allowReduce (إلغاء دفعة صريح · حذف فاتورة · ربط من المحاسبة) */
          if (delta < 0 && !opts.allowReduce) { (opts._blocked || (opts._blocked = [])).push({ part: part, delta: delta, recorded: cur, want: want[part] }); break; }
          var seq = raw.concat(existing).reduce(function (m, e) { var t = poInfo(e); return t && String(t.pid) === pid && t.part === part ? Math.max(m, t.seq) : m; }, 0) + 1;
          var last = rows.slice().sort(function (a, b) { return poInfo(a).seq - poInfo(b).seq; }).pop();
          var payer = String(opts.payer || '').trim() ||
            (last && (/دفعها:\s*([^·\]]+)/.exec(String(last.note || '')) || [])[1]) || String(opts.payerDefault || '').trim() || 'الإدارة';
          payer = String(payer).trim();
          /* صراحةً: null/'' = الإدارة (لا يرث درج فرعٍ سبق) · غائب = ورِث من آخر قيد (إعادة تلقائية بلا واجهة) */
          var branch = explicitBranch ? (opts.payerBranch || null) : ((last && last.branch_key) || null);
          var tag = '[PO:' + pid + ':' + part + ':' + seq + ']';
          var title = parts[i][1] + label + (delta < 0 ? ' — تصحيح قيد' : '');
          var row = {
            id: detUuid('PO:' + pid + ':' + part + ':' + seq),
            branch_key: branch || null, title: title, amount: delta, currency: 'usd', exchange_rate: null,
            note: tag + ' دفعها: ' + payer + (delta < 0 ? (opts.reduceReason ? ' · ' + String(opts.reduceReason).trim() : ' · تصحيح قيد (مو دفعة)') : ''),   /* (PUR-F16) إلغاء دفعة حقيقي ⇐ سببه */   /* (seq A1202) «ما في دفعة عليها تخفيض» — الفرق السالب = تصحيح حساب (قاعدة/تعديل)، مو دفعة انخفضت */
            is_general: !branch, approved: true, approved_at: nowIso,
            created_at: (!rows.length && opts.backdate) ? opts.backdate : nowIso,
            kind: parts[i][2], requested_by: payer, created_by: payer     /* created_by موجودٌ في قاعدتك؛ kind/requested_by تُسقَط إن غابت */
          };
          try {
            saved = await postAdaptive(api, 'gmt_expenses', row);
          } catch (e) {
            if (!DUP_RE.test(String((e && e.message) || e))) throw e;
            /* كتبها تبويبٌ آخر قبلنا: أعد القراءة واحسب من جديد (لا نكرّر القيد) */
            raw = rowsOf(await api.sb('GET', '/rest/v1/gmt_expenses?note=like.' + esc('*[PO:' + pid + ':*') + '&select=*&order=created_at.asc&limit=1000'));
            existing = ledgerRows(raw, pid);
            continue;
          }
          if (!saved) throw new Error('لم يُسجَّل صفُّ الدفتر');
          posted.push({ part: part, delta: delta, seq: seq, row: saved });
          existing.push(saved);
        }
      }
      /* حركات الدرج لقيود الفروع — دائماً (تُصلح فشلاً جزئيّاً سابقاً حتى بلا فرق جديد) */
      await ensureDrawerMoves(api, pid, existing, opts);
      return opts._blocked && opts._blocked.length ? { posted: posted, blocked: opts._blocked } : { posted: posted };
    } catch (e) {
      return { posted: posted, error: String((e && e.message) || e) };
    }
  }
  var _chain = {};
  function syncPurchase(api, p, opts) {
    opts = opts || {};
    if (!p || p.id == null) return Promise.resolve({ posted: [], skipped: true });
    var pid = String(p.id);
    var run = (_chain[pid] || Promise.resolve()).then(function () { return syncOnce(api, p, opts); });
    _chain[pid] = run.then(function () {}, function () {});
    return run;
  }
  /* يُنادى عند حذف فاتورة شراء: يعكس كل دفعاتها (دفتر إضافيّ، لا حذف) — يتبع أيّ مزامنةٍ جارية لنفس الفاتورة */
  function reversePurchase(api, p, opts) {
    return syncPurchase(api, Object.assign({}, p, { cash_payment: 0, costs_paid: false, cost_status: null }), Object.assign({ reduceReason: 'حذف الفاتورة' }, opts || {}, { allowReduce: true }));   /* حذف فاتورة = عكس صريح */
  }

  window.GMTLedger = { boxUI: boxUI, boxSides: boxSides, boxDays: boxDays, boxLow: boxLow, boxDaysUI: boxDaysUI, drawerDraws: drawerDraws,
    centralCash: centralCash, profit: profit, supplierPayable: supplierPayable,
    syncPurchase: syncPurchase, reversePurchase: reversePurchase, drift: drift, fundSource: fundSource, sourcesOf: sourcesOf, liveCash: liveCash, costKeys: costKeys, costStatusOf: costStatusOf, paidCosts: paidCosts, ownerAccount: ownerAccount, classify: classify, ownerGrowth: ownerGrowth, natureOf: natureOf, pocketLink: pocketLink, detUuid: detUuid, finCfg: finCfg, payerOf: payerOf,
    desired: desired, closedYear: closedYear, paidGoods: paidGoods, isArchival: isArchival, costsTotal: costsTotal, supplierDue: supplierDue, shipWithInvoice: shipWithInvoice, isChina: isChina, coveredByInvoice: coveredByInvoice, costsDue: costsDue, ledgerRows: ledgerRows, poInfo: poInfo,
    expClass: expClass, isDrawing: isDrawing, isCapital: isCapital, cashSource: cashSource, usd: usd, inRange: inRange, localYMD: localYMD
  };
})();
