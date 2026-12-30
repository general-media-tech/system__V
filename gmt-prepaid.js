/* ═══════════════════════════════════════════════════════════════════════════
   gmt-prepaid.js — الدفع المسبق بالأوردر: وين وصل؟ ⇐ حركة وحدة بصندوق الإدارة (CRIT-D06ج · المالك seq 2429)
   كان: الزبون بيدفع قسم مسبقاً، والفرق (قيمة الطلب − المطلوب تحصيله) بينكتب نصّ بس وما بيدخل أيّ صندوق.
   • الحركة بـgmt_fin_moves (other_in · ref=prepaid:<رقم الأوردر>) ⇐ دفتر الإدارة بيقراها لحاله (GMTLedger.centralCash). الفهرس الفريد على ref ⇐ مرّة وحدة.
     مو بـbranch_transfers: فيه «تحصيل واحد لكلّ أوردر» ⇐ كان رح يمنع التحصيل الأصلي وقت الاستلام.
   • الجواب بينكتب سطر داخلي بملاحظات الأوردر (ما بينطبع للزبون) ⇐ ما منرجع نسأل.
   • أوردر إله فاتورة ⇒ ولا سؤال: نقطة البيع بتسجّل المدفوع. · الجديد بس (من START) · فرق أقلّ من ٥$ = تقريب.
     linked(id) بعد ربط فاتورة: محسوبين مرّتين؟ · GMTPrepaid.after(o, {patch, prev}) بعد الحفظ · chip(o) شارة · ask(id) · back(o) بعد حذف/مرتجع · of(id) الحركة الفعّالة
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTPrepaid) return;
  var START = '2026-12-23T09:00:00Z', MIN = 5;
  var CH = { sham: 'شام كاش', hawala: 'حوالة', cash: 'نقدي', other: 'طريقة تانية' };
  var RE = /^\s*💵 الدفع المسبق ([\d.]+)\$: (.+?)\s*$/m, WAIT = 'لسا ما وصل', DISC = 'خصم مو دفع', dep = null;
  function n(v) { return Number(v) || 0; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /* (ADMIN-Y15) اللي اندفع من بطاقة الرصيد مو مصاري جديدة ⇒ ما بيدخل ولا صندوق */
  function card(o) { var m = /💳 مدفوع من بطاقة الرصيد ••••\d{4}: \$([\d.]+)/.exec(String(o && o.notes || '')); return m ? n(m[1]) : 0; }
  function amount(o) { if (!o) return 0; var p = n(o.price), c = o.collect_amount; return c == null || c === '' ? 0 : Math.max(0, r2(p - n(c) - card(o))); }
  function tag(o) { var m = RE.exec(String(o && o.notes || '')); return m ? { amt: n(m[1]), how: m[2] } : null; }
  function real(o) {   /* فرق حقيقي = دفع، مو كمالة أوردر ولا دين على الزبون ولا تقريب */
    var a = amount(o), nt = String(o && o.notes || ''); if (!(a > 0)) return 0;
    if (o.doc_type === 'debt' || /السبب: (كمالة أوردر|دين على الزبون)/.test(nt)) return 0;
    return a >= MIN || (n(o.collect_amount) === 0 && !card(o)) ? a : 0;
  }
  function mine(o) { return !!(o && o.id != null && !o.is_deleted && o.status !== 'returned' && (!o.created_at || String(o.created_at) >= g.GMTPrepaid.START) && !(o.invoice_id || o.invoice_number || o.linked_invoice_id) && !(g.isBranchTransferOrder && g.isBranchTransferOrder(o))); }
  function say(t, k) { try { (g.showToast || function () {})(t, k || 'ok'); } catch (_) {} }
  function who() { try { return (g.getOperatorName && g.getOperatorName()) || (g.GMTRole && g.GMTRole.name && g.GMTRole.name()) || null; } catch (_) { return null; } }
  function day() { return new Date(Date.now() + 10800000).toISOString().slice(0, 10); }   /* يوم دمشق */
  function code(o) { return o.serial_code || '#' + o.id; }
  async function req(method, path, body) {
    var D = g.GMT_DB && g.GMT_DB.MAIN; if (!D) throw new Error('القاعدة مو جاهزة');
    var r = await fetch(D.url + '/rest/v1/' + path, { method: method, headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined });
    var t = await r.text(); if (!r.ok) { var e = new Error(t.slice(0, 160) || 'HTTP ' + r.status); e.dup = r.status === 409; throw e; }
    return t ? JSON.parse(t) : [];
  }
  async function byRef(ref) { return (await req('GET', 'gmt_fin_moves?select=id,amount,note,at&voided=is.false&ref=eq.' + encodeURIComponent(ref) + '&limit=1'))[0] || null; }
  function of(id) { return byRef('prepaid:' + id); }
  function howOf(mv) { return (/ · طريقة الدفع: (.+)$/.exec(String(mv && mv.note || '')) || [])[1] || CH.other; }
  function audit(o, act, v) { try { g.GMTAudit && g.GMTAudit.log({ action: act, entity: 'gmt_orders', entityId: String(o.id), entityName: 'أوردر ' + code(o), newValue: v }); } catch (_) {} }
  async function voidMove(mv, why) {
    var r = await req('PATCH', 'gmt_fin_moves?id=eq.' + encodeURIComponent(mv.id) + '&voided=is.false', { voided: true, voided_at: new Date().toISOString(), voided_by: who(), void_reason: why });
    if (!r.length) throw new Error('الحركة تعدّلت من جهاز تاني');
  }
  async function put(o, a, how) {
    try { await req('POST', 'gmt_fin_moves', { kind: 'other_in', amount: a, box: 'admin', at: day(), party: 'أوردر ' + code(o), note: 'دفع مسبق — أوردر ' + code(o) + ' · طريقة الدفع: ' + how, created_by: who(), voided: false, ref: 'prepaid:' + o.id }); }
    catch (e) { if (!e.dup) throw e; var m = await of(o.id); if (!m || Math.abs(n(m.amount) - a) > 0.004) throw new Error('مسجّل من جهاز تاني بمبلغ غير — حدّث الصفحة'); return; }
    audit(o, 'order_prepaid', a + '$ · ' + how);
  }
  async function mark(o, a, how) {   /* سطر الملاحظات — فشله ما بيأثّر عالمال: المرّة الجاية بتنلقى الحركة وبينكتب السطر بلا سؤال */
    var L = String(o.notes || '').split('\n').filter(function (l) { return !RE.test(l); }); if (how) L.push('💵 الدفع المسبق ' + a + '$: ' + how);
    var v = L.join('\n').trim(); if (v === String(o.notes || '').trim()) return;
    try { var r = dep && dep.patch ? await dep.patch(o.id, { notes: v }) : null; if (!r || r.ok !== false) o.notes = v; } catch (_) {}
    try { dep && dep.render && dep.render(); } catch (_) {}
  }
  /* في سؤال تاني مفتوح (تبليغ الزبون · عملة الرسالة) ⇐ منستنّى يتسكّر، ما منطلع فوقه */
  async function calm() { for (var i = 0; i < 240 && g.document.querySelector('.gmtask-ov'); i++) await new Promise(function (r) { setTimeout(r, 250); }); }
  var busy = {};
  async function run(o, force) {
    if (!mine(o) || busy[o.id]) return null; busy[o.id] = 1;
    try {
      var a = real(o), t = tag(o), paid = t && t.how !== WAIT && t.how !== DISC;
      if (!force && t && Math.abs(t.amt - a) < 0.005) return t.how;      /* جاوبنا على نفس المبلغ */
      if (!a && !t) return null;
      var mv = await of(o.id);
      if (mv && Math.abs(n(mv.amount) - a) < 0.005) { await mark(o, a, howOf(mv)); return howOf(mv); }
      if (mv) {   /* مسجّل بمبلغ تاني */
        await calm();
        var ok = await g.GMTAsk.confirm('مسجّل بالصندوق دفع مسبق ' + n(mv.amount) + '$ لهالأوردر، وهلّق صار ' + a + '$. نعدّل المسجّل؟', { title: '💵 الدفع المسبق', okText: a ? 'عدّله لـ' + a + '$' : 'الغي المسجّل' });
        if (!ok) return null; var h = howOf(mv); await voidMove(mv, 'تعدّل المبلغ من الأوردر'); if (a) await put(o, a, h); await mark(o, a, a ? h : ''); say(a ? '💵 تعدّل الدفع المسبق: ' + a + '$' : '💵 انلغى الدفع المسبق المسجّل'); return h;
      }
      if (!a) { await mark(o, 0, ''); return null; }
      await calm();
      var how = /السبب: مدفوع شام كاش/.test(String(o.notes || '')) && !force ? CH.sham : '';   /* قالها وقت «قيمة صفر» ⇐ بلا سؤال تاني */
      if (!how) {
        var k = await g.GMTAsk.choose('الزبون دافع مسبقاً ' + a + '$ — وين وصلوا؟', { title: '💵 الدفع المسبق', cancelText: 'بعدين',
          choices: [{ k: 'sham', t: '📱 شام كاش', pri: 1 }, { k: 'hawala', t: '🏦 حوالة' }, { k: 'cash', t: '💵 نقدي' }, { k: 'other', t: 'طريقة تانية' }, { k: 'wait', t: '⏳ لسا ما وصلوا' }, { k: 'disc', t: '🏷️ خصم، مو دفع' }] });
        if (!k) return null;
        if (k === 'wait' || k === 'disc') { how = k === 'wait' ? WAIT : DISC; await mark(o, a, how); return how; }
        how = CH[k];
      }
      await put(o, a, how); await mark(o, a, how); say('💵 دخل صندوق الإدارة: ' + a + '$ دفع مسبق (' + how + ')'); return how;
    } catch (e) { say('⚠️ الأوردر محفوظ، بس الدفع المسبق ما انسجّل: ' + (e && e.message || e) + ' — اكبس على الشارة وجرّب', 'err'); return null; }
    finally { delete busy[o.id]; }
  }
  function after(o, d) { if (d) dep = d; return run(o, false); }
  function ask(id) { var o = dep && dep.find ? dep.find(id) : null; return o ? run(o, true) : null; }
  /* (ORD-F63) الأوردر مسجّل إله دفع مسبق بصندوق الإدارة وبعدها انعملت/انربطت إله فاتورة:
     المقبوض بالدرج (بلا شام كاش/حوالة — هدول ما بيدخلوا الدرج أصلاً) + الدفع المسبق أكتر من الفاتورة ⇒ نفس المصاري انحسبت مرّتين.
     منسأل بس — ما منلغي شي لحالنا. الجواب بينكتب بالملاحظات ⇒ ما منرجع نسأل */
  var INV = 'انحسب بالفاتورة', APART = ' · غير الفاتورة', dupOf = {}, wait = null;
  function open2(o) { var t = o && o.id != null && !o.is_deleted && o.status !== 'returned' && o.invoice_id ? tag(o) : null; return t && t.how !== WAIT && t.how !== DISC && t.how !== INV && t.how.indexOf(APART) < 0 ? t : null; }
  function dbl(inv, pre) {
    var tot = n(inv && inv.total); if (!(tot > 0)) return 0;
    var got = (g.GMTCash && g.GMTCash.invCash ? n(g.GMTCash.invCash(inv)) : n(inv.paid_amount)) - Math.max(0, n(inv.paid_external));
    return got > 0.004 ? Math.max(0, Math.min(pre, r2(got + pre - tot))) : 0;
  }
  function scan() {   /* دفعة وحدة لكلّ الأوردرات الناطرة فحص */
    wait = null; var L = Object.keys(dupOf).filter(function (k) { return dupOf[k].d == null && !dupOf[k].go; }).map(function (k) { dupOf[k].go = 1; return dupOf[k]; }); if (!L.length) return;
    req('GET', 'invoices?select=*&id=in.(' + L.map(function (x) { return encodeURIComponent(x.inv); }).join(',') + ')').then(function (R) {
      var hit = 0; L.forEach(function (x) { var i = R.filter(function (z) { return String(z.id) === x.inv; })[0]; x.d = i ? dbl(i, x.pre) : 0; if (x.d >= 0.5) hit = 1; });
      if (hit) try { dep && dep.render && dep.render(); } catch (_) {}
    }).catch(function () { L.forEach(function (x) { x.go = 0; }); });
  }
  function dupChip(o) {
    var t = open2(o); if (!t) return '';
    var k = o.id + ':' + o.invoice_id, x = dupOf[k];
    if (!x) { dupOf[k] = { inv: String(o.invoice_id), pre: t.amt, d: null }; if (!wait) wait = setTimeout(scan, 400); return ''; }
    if (!(x.d >= 0.5)) { if (x.d == null && !x.go && !wait) wait = setTimeout(scan, 8000); return ''; }
    return '<button type="button" data-prepaid="dup" onclick="event.stopPropagation();GMTPrepaid.linked(' + Number(o.id) + ')" class="block mt-1 rounded-lg border border-red-300 bg-red-50 text-red-700 text-[10px] font-black px-2 py-1" style="min-height:30px">⚠️ ' + x.d + '$ محسوبين مرّتين؟</button>';
  }
  async function linked(id) {
    var o = dep && dep.find ? dep.find(id) : null, t = open2(o); if (!t || busy[o.id]) return null; busy[o.id] = 1;
    try {
      var mv = await of(o.id); if (!mv) return null;
      var inv = (await req('GET', 'invoices?select=*&id=eq.' + encodeURIComponent(o.invoice_id) + '&limit=1'))[0], pre = n(mv.amount), d = inv ? dbl(inv, pre) : 0; if (d < 0.5) return null;
      await calm();
      var k = await g.GMTAsk.choose('الزبون دافع مسبقاً ' + pre + '$ وهنّي بصندوق الإدارة، وفاتورته #' + (inv.inv_number || inv.id) + ' (' + n(inv.total) + '$) محسوبة كمان مقبوضة بالدرج. يعني ' + d + '$ زيادة عن الفاتورة. هنّي نفس المصاري؟', { title: '💵 محسوبين مرّتين؟', cancelText: 'بعدين',
        choices: [{ k: 'same', t: '✅ إي نفسهم — شيل ' + d + '$ من صندوق الإدارة', pri: 1 }, { k: 'apart', t: 'لأ، دفعتين مختلفتين' }] });
      if (!k) return null; var how = howOf(mv), a = t.amt;
      if (k === 'same') { var rest = r2(pre - d); await voidMove(mv, 'نفس مصاري الفاتورة #' + (inv.inv_number || inv.id)); if (rest > 0.004) try { await put(o, rest, how); } catch (e) { say('⚠️ انلغى قيد الـ' + pre + '$ القديم، بس الباقي ' + rest + '$ ما انكتب (' + (e && e.message || e) + ') — سجّله بصندوق الإدارة', 'err'); await mark(o, a, INV); return 'half'; } audit(o, 'order_prepaid_dup', d + '$ · فاتورة ' + (inv.inv_number || inv.id)); await mark(o, a, INV); say('💵 انشالوا ' + d + '$ من صندوق الإدارة — محسوبين بالفاتورة'); }
      else await mark(o, a, how + APART);
      dupOf[o.id + ':' + o.invoice_id] = { d: 0 }; try { dep && dep.render && dep.render(); } catch (_) {} return k;
    } catch (e) { say('⚠️ ما تغيّر شي بالصندوق: ' + (e && e.message || e), 'err'); return null; }
    finally { delete busy[o.id]; }
  }
  function chip(o) {
    if (o && o.invoice_id) return dupChip(o);
    if (!mine(o)) return ''; var a = real(o), t = tag(o); if (!a || (t && t.how === DISC && Math.abs(t.amt - a) < 0.005)) return '';
    var done = t && t.how !== WAIT && Math.abs(t.amt - a) < 0.005;
    if (done) return '<span data-prepaid="done" class="block text-[10px] font-bold text-gray-500">مسبق: ' + esc(t.how) + '</span>';
    return '<button type="button" data-prepaid="ask" onclick="event.stopPropagation();GMTPrepaid.ask(' + Number(o.id) + ')" class="block mt-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-black px-2 py-1" style="min-height:30px">💵 مسبق ' + a + '$ — ' + (t && t.how === WAIT ? 'لسا ما وصل' : 'وين وصل؟') + '</button>';
  }
  /* الأوردر انحذف أو رجع والدفع المسبق بالصندوق ⇐ رجّعناه للزبون؟ (حركة خروج بتاريخ اليوم، مو مسح) */
  async function back(o, d) {
    if (d) dep = d; if (!o || o.id == null || !tag(o)) return null;
    try {
      var mv = await of(o.id); if (!mv || await byRef('prepaid_back:' + o.id)) return null;
      if (!(await g.GMTAsk.confirm('الزبون كان دافع مسبقاً ' + n(mv.amount) + '$. رجّعتوهم إله؟', { title: '💵 الدفع المسبق', okText: 'إي، رجّعناهم', cancelText: 'لسا' }))) return false;
      await req('POST', 'gmt_fin_moves', { kind: 'other_out', amount: n(mv.amount), box: 'admin', at: day(), party: 'أوردر ' + code(o), note: 'ردّ دفع مسبق — أوردر ' + code(o) + ' · طريقة الدفع: ' + howOf(mv), created_by: who(), voided: false, ref: 'prepaid_back:' + o.id });
      audit(o, 'order_prepaid_back', n(mv.amount) + '$'); say('💵 طلع من صندوق الإدارة: ' + n(mv.amount) + '$ ردّ للزبون'); return true;
    } catch (e) { say('⚠️ ردّ الدفع المسبق ما انسجّل: ' + (e && e.message || e), 'err'); return null; }
  }
  g.GMTPrepaid = { START: START, after: after, ask: ask, chip: chip, linked: linked, dbl: dbl, back: back, of: of, amount: real, tag: tag, RE: RE, init: function (d) { dep = d; } };
})(window);
