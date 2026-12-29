/* قسائم الشراء بدل ردّ المصاري — ADMIN-Y12 (المالك seq 3112 · موافقة 3123)
   الزبون اللي رجّع منتج بياخد قسيمة (مع زيادة بتحدّدها الإدارة) بيصرفها وقت ما بدّه، على دفعات.
   الرصيد كلّه بالقاعدة (دوالّ gmt_voucher_* · tools/sql/admin_y12_vouchers.sql) ولازم جلسة موظّف.
   على الفاتورة: «دفع بقسيمة V-XXXXXX: $Y» (بيع) · «قسيمة شراء: $Z» (مرتجع ما طلع فيه كاش).
   API: GMTVoucher.spentOf(notes) · saleNote · refundPlan(o) · refundDone(plan, o) · pick(due) · spend · undo · open() */
(function (g) {
  'use strict';
  var r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
  var money = function (v) { return r2(v).toFixed(2) + '$'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var digits = function (s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, ''); };
  var rnd = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };

  var WHY = {
    staff_only: 'لازم تكون داخل بحسابك بكلمة السرّ — سجّل خروج وادخل من جديد', admin_only: 'هالعمليّة للإدارة بس',
    missing: 'ما في قسيمة بهالرقم', voided: 'القسيمة ملغاة', balance: 'رصيد القسيمة أقلّ من المبلغ', phone: 'رقم هاتف الزبون ناقص',
    amount: 'المبلغ مو صحيح', over: 'المبلغ أكبر من اللي بيحقّ للزبون عن هالمرتجع', 'return': 'فاتورة المرتجع مو موجودة', reason: 'اكتب السبب', op: 'العمليّة انبعتت قبل بمبلغ تاني'
  };
  var why = function (r) { return WHY[r && r.why] || 'ما مشي الحال (' + ((r && r.why) || 'بلا جواب') + ')'; };

  function db() {   /* كلّ صفحة بتسمّي إعدادها شكل */
    if (g.GMT_DB && g.GMT_DB.MAIN) return g.GMT_DB.MAIN;
    if (typeof CONFIG !== 'undefined' && CONFIG.SUPABASE_URL) return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY };
    return {};
  }
  async function http(path, method, body) {
    var c = db(), h = { apikey: c.key, Authorization: 'Bearer ' + c.key };
    if (body) h['Content-Type'] = 'application/json';
    var res = await g.fetch(c.url + '/rest/v1/' + path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    var t = await res.text(); return t ? JSON.parse(t) : null;
  }
  var rpc = function (fn, body) { return http('rpc/' + fn, 'POST', body || {}); };
  var find = function (q) { return rpc('gmt_voucher_find', { p_q: q || '' }); };
  async function bonusPct() {
    try { var r = await http('gmt_settings?key=eq.voucher_bonus_pct&select=value'); var v = Number(r && r[0] && r[0].value); return v >= 0 && v <= 50 ? v : 0; }
    catch (_) { return 0; }
  }

  /* ── قراءة الفاتورة ── */
  function spentOf(notes) {
    var re = /دفع بقسيمة [A-Z0-9-]+: \$\s*([0-9]+(?:\.[0-9]+)?)/g, m, s = 0;
    while ((m = re.exec(String(notes || '')))) s += Number(m[1]);
    return r2(s);
  }
  var saleNote = function (code, amount) { return 'دفع بقسيمة ' + code + ': $' + r2(amount).toFixed(2); };
  /* هويّة البيعة (client_ref) ثابتة حتى لو تغيّر رقم الفاتورة */
  var refOf = function (inv) { return inv.client_ref ? 'sale:' + inv.client_ref : String(inv.branch_key || '') + '#' + String(inv.inv_number || ''); };

  /* ── نصّ الزبون (فصحى) ── */
  function text(v) {
    return 'قسيمة شراء من General Media Tech\n' +
      'رقم القسيمة: ' + v.code + '\n' + (v.name ? 'باسم: ' + v.name + '\n' : '') +
      'قيمتها: ' + money(v.amount) + '\n' + 'الرصيد المتاح: ' + money(v.balance) + '\n\n' +
      'يمكنكم استعمالها في أيّ وقت للشراء من فروعنا، وما يتبقّى من رصيدها يبقى محفوظًا لكم.\n' +
      'يُرجى إبراز رقم القسيمة أو رقم الهاتف المسجَّل عند الشراء.';
  }
  function send(v) {
    if (g.GMTWhatsApp) g.GMTWhatsApp.open(v.phone || '', text(v));
    else g.open('https://wa.me/?text=' + encodeURIComponent(text(v)), '_blank');
  }
  async function show(v) {
    var k = await g.GMTAsk.choose('رقم القسيمة: ' + v.code + '\nالرصيد: ' + money(v.balance) + (v.bonus_pct ? ' (فيها زيادة ' + v.bonus_pct + '%)' : ''),
      { title: '🎫 قسيمة الزبون', choices: [{ k: 'wa', t: '📲 ابعتها للزبون', pri: 1 }, { k: 'ok', t: 'تمّ' }] });
    if (k === 'wa') send(v);
  }

  /* ── المرتجع ──
     o = { inv (الفاتورة الأصليّة من القاعدة), cashBack, name, phone, offer (false بالاستبدال/التلقائي) }
     ⇒ null = ألغى الموظّف · { cashOut, restore, base, name, phone, note } */
  async function refundPlan(o) {
    var cash = r2(o.cashBack), plan = { cashOut: cash, restore: 0, base: 0, name: o.name || '', phone: o.phone || '', note: '' };
    if (cash <= 0.004) return plan;
    var inv = o.inv;
    if (inv.id) {   /* نسخة القاعدة: نسخة الشاشة ممكن تكون ناقصة الملاحظات */
      var fr = await http('invoices?id=eq.' + encodeURIComponent(inv.id) + '&select=notes,client_ref,branch_key,inv_number');
      if (fr && fr[0]) inv = Object.assign({}, inv, fr[0]);
    }
    plan.ref = refOf(inv);
    /* ① اللي اندفع أصلاً بقسيمة بيرجع لقسيمته — مو كاش */
    if (spentOf(inv.notes) > 0) {
      var back = await rpc('gmt_voucher_restore', { p: { ref: plan.ref, amount: cash, op: 'dry:' + rnd(), dry: true } });
      if (!back || !back.ok) throw new Error('هالفاتورة مدفوعة بقسيمة وما قدرنا نرجّعها: ' + why(back));
      plan.restore = r2(Math.min(cash, back.restored)); cash = r2(cash - plan.restore); plan.cashOut = cash;
      if (plan.restore > 0) await g.GMTAsk.alert(money(plan.restore) + ' من هالمرتجع كانت مدفوعة بقسيمة ⇐ بترجع لرصيد القسيمة، مو كاش.', { title: '🎫 قسيمة' });
    }
    /* ② الباقي: كاش ولّا قسيمة */
    if (cash > 0.004 && o.offer !== false && g.GMTAsk && (g.navigator && g.navigator.onLine !== false)) {
      var ok = null; try { ok = await find(''); } catch (_) {}
      if (ok && ok.ok) {
        var pct = await bonusPct(), val = r2(cash * (1 + pct / 100));
        var k = await g.GMTAsk.choose('بيحقّ للزبون ' + money(cash) + '. كيف بدّك ترجّعها؟', { title: '↩️ ردّ المبلغ', choices: [
          { k: 'voucher', t: '🎫 قسيمة شراء ' + money(val) + (pct ? ' (+' + pct + '%)' : ''), pri: 1 }, { k: 'cash', t: '💵 كاش ' + money(cash) }] });
        if (!k) return null;
        if (k === 'voucher') {
          if (digits(plan.phone).length < 9) {
            var f = await g.GMTAsk.form('القسيمة بتنربط برقم الزبون.', { title: '🎫 بيانات الزبون', fields: [
              { k: 'name', label: 'اسم الزبون', value: plan.name }, { k: 'phone', label: 'رقم الهاتف', value: plan.phone, dir: 'ltr', type: 'tel' }],
              submit: function (x) { return digits(x.phone).length >= 9 ? true : { error: 'رقم الهاتف ناقص' }; } });
            if (!f) return null;
            plan.name = f.name || plan.name; plan.phone = f.phone;
          }
          plan.base = cash; plan.cashOut = 0;
        }
      }
    }
    var z = r2(plan.restore + plan.base);
    if (z > 0) plan.note = 'قسيمة شراء: $' + z.toFixed(2);
    return plan;
  }
  /* بعد حفظ فاتورة المرتجع: رجّع للقسيمة القديمة وأصدر الجديدة. نفس op ⇒ الإعادة ما بتكرّر. ⇒ { issues, voucher } */
  async function refundDone(plan, o) {
    var out = { issues: [], voucher: null }, op = 'ret:' + o.refundId;
    async function retry(fn) { var r = null; for (var i = 0; i < 3; i++) { try { r = await fn(); if (r && r.ok) return r; if (r) return r; } catch (_) {} } return r; }
    if (plan.restore > 0) {
      var a = await retry(function () { return rpc('gmt_voucher_restore', { p: { ref: plan.ref || refOf(o.inv), amount: plan.restore, op: op, by: o.by || '' } }); });
      if (!a || !a.ok) out.issues.push('ما رجع ' + money(plan.restore) + ' لرصيد القسيمة — خبّر الإدارة: ' + why(a));
    }
    if (plan.base > 0) {
      var b = await retry(function () { return rpc('gmt_voucher_issue', { p: { op: op, return_ref: String(o.refundId), base: plan.base, name: plan.name, phone: plan.phone, branch_key: o.branch || '', by: o.by || '' } }); });
      if (b && b.ok) out.voucher = b.voucher;
      else out.issues.push('ما انصدرت القسيمة (' + money(plan.base) + ' · ' + plan.phone + ') — أصدرها من الإدارة «قسائم الشراء»: ' + why(b));
    }
    return out;
  }

  /* ── الدفع بقسيمة ── ⇒ { code, amount, balance, name } أو null */
  async function pick(due) {
    if (!(due > 0)) return null;
    var list = [], f = await g.GMTAsk.form('اكتب رقم القسيمة أو رقم هاتف الزبون.', { title: '🎫 الدفع بقسيمة', okText: 'دوّر', fields: [{ k: 'q', label: 'القسيمة أو الهاتف', dir: 'ltr' }],
      submit: async function (x) {
        var q = String(x.q || '').trim(); if (q.length < 3) return { error: 'اكتب الرقم' };
        try { var r = await find(/^[0-9٠-٩+ ]+$/.test(q) ? digits(q) : q.toUpperCase()); if (!r || !r.ok) return { error: why(r) }; list = r.list || []; }
        catch (e) { return { error: 'ما في اتّصال — القسيمة بدها نت' }; }
        return list.length ? true : { error: 'ما في قسيمة برصيد لهالرقم' };
      } });
    if (!f) return null;
    var v = list[0];
    if (list.length > 1) {
      var k = await g.GMTAsk.choose('أيّ قسيمة؟', { title: '🎫 قسائم الزبون', choices: list.map(function (x) { return { k: x.code, t: x.code + ' · ' + money(x.balance) + (x.name ? ' · ' + x.name : '') }; }) });
      v = list.filter(function (x) { return x.code === k; })[0]; if (!v) return null;
    }
    return { code: v.code, amount: r2(Math.min(v.balance, due)), balance: r2(v.balance), name: v.name || '' };
  }
  var spend = function (code, amount, ref, op, by) { return rpc('gmt_voucher_spend', { p: { code: code, amount: r2(amount), ref: ref, op: op, by: by || '' } }); };
  var undo = function (amount, ref, op, by) { return rpc('gmt_voucher_restore', { p: { ref: ref, amount: r2(amount), op: op, by: by || '' } }); };

  /* ── البيع بنقطة البيع: قسيمة واحدة مختارة للفاتورة الحاليّة ── */
  var cur = null;
  function paint() {
    var b = g.document && g.document.getElementById('voucherPayBtn'); if (!b) return;
    b.textContent = cur ? '🎫 ' + cur.code + ' · رصيدها ' + money(cur.balance) + ' — اضغط لشيلها' : '🎫 الدفع بقسيمة';
    b.classList.toggle('active', !!cur);
  }
  function saleClear() { cur = null; paint(); }
  async function saleToggle(total) {
    if (cur) { saleClear(); return; }
    if (!(total > 0)) { await g.GMTAsk.alert('ضيف المنتجات أوّل.', { title: '🎫 قسيمة' }); return; }
    cur = await pick(total); paint();
  }
  /* قبل الحفظ: قدّيش من القسيمة وقدّيش كاش ⇒ { code, amount } أو null (رجوع) */
  async function salePlan(total, cashPart, credit) {
    var amt = r2(Math.min(cur.balance, Math.max(0, total - (cashPart || 0))));
    if (!(amt > 0)) return null;
    var rest = r2(total - (cashPart || 0) - amt);
    var ok = await g.GMTAsk.confirm('من القسيمة ' + cur.code + ': ' + money(amt) +
      (credit ? '\nكاش هلّق: ' + money(cashPart) + '\nدين على الزبون: ' + money(rest) : '\nكاش من الزبون: ' + money(rest)), { title: '🎫 احفظ الفاتورة؟', okText: 'احفظ' });
    return ok ? { code: cur.code, amount: amt } : null;
  }
  /* الصرف ⇒ { ok, amount, note, undo() } · ref = هويّة البيعة */
  async function saleSpend(plan, saleRef, by) {
    var ref = 'sale:' + saleRef, r = null;
    try { r = await spend(plan.code, plan.amount, ref, 'spend:' + rnd(), by); } catch (_) {}
    if (!r || !r.ok) return { ok: false, msg: r ? why(r) : 'ما في اتّصال — القسيمة بدها نت' };
    return { ok: true, amount: plan.amount, note: saleNote(plan.code, plan.amount), undo: function () { return undo(plan.amount, ref, 'undo:' + rnd(), by); } };
  }

  /* ── شاشة الإدارة ── */
  async function open() {
    var r; try { r = await rpc('gmt_voucher_list', {}); } catch (e) { r = null; }
    if (!r || !r.ok) { await g.GMTAsk.alert(why(r), { title: '🎫 قسائم الشراء' }); return; }
    var pct = await bonusPct();
    var rows = (r.list || []).map(function (v) {
      return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-top:8px;' + (v.voided || v.balance <= 0 ? 'opacity:.55;' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;font-weight:900;"><span dir="ltr">' + esc(v.code) + '</span><span>' + (v.voided ? 'ملغاة' : money(v.balance) + ' من ' + money(v.amount)) + '</span></div>' +
        '<div style="font-size:12px;color:#64748b;font-weight:700;">' + esc(v.name || '—') + ' · <span dir="ltr">' + esc(v.phone || '') + '</span> · ' + esc(String(v.at || '').slice(0, 10)) +
        (v.return_ref ? ' · عن مرتجع' : ' · يدويّة') + (v.by ? ' · ' + esc(v.by) : '') + (v.note ? ' · ' + esc(v.note) : '') + '</div>' +
        (v.voided || v.balance <= 0 ? '' : '<div style="display:flex;gap:6px;margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" data-vsend="' + esc(v.code) + '">📲 ابعت</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-vvoid="' + esc(v.code) + '">إلغاء</button></div>') + '</div>';
    }).join('');
    var m = g.GMTModal.open({ id: 'gmt-vouchers', title: '🎫 قسائم الشراء', size: 'md', body:
      '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:900;"><span>رصيد مفتوح للزبائن: ' + money(r.open_total) + '</span><span>زيادة المرتجع: ' + pct + '%</span></div>' +
      '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;"><button type="button" class="btn btn-red btn-sm" data-vnew>＋ قسيمة لزبون</button><button type="button" class="btn btn-ghost btn-sm" data-vpct>نسبة الزيادة</button></div>' +
      (rows || '<p style="text-align:center;color:#64748b;font-weight:700;">لا توجد قسائم بعد</p>') });
    m.body.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-vsend')) { var v = r.list.filter(function (x) { return x.code === t.getAttribute('data-vsend'); })[0]; if (v) send(v); return; }
      if (t.hasAttribute('data-vvoid')) {
        var reason = await g.GMTAsk.prompt('سبب إلغاء القسيمة ' + t.getAttribute('data-vvoid') + '؟', { title: 'إلغاء قسيمة' });
        if (!reason) return;
        var x = await rpc('gmt_voucher_void', { p_code: t.getAttribute('data-vvoid'), p_reason: reason });
        if (!x || !x.ok) await g.GMTAsk.alert(why(x)); else open(); return;
      }
      if (t.hasAttribute('data-vpct')) {
        var n = await g.GMTAsk.prompt('كم بالمية زيادة على قسيمة المرتجع؟ (0 = بلا زيادة)', { title: 'نسبة الزيادة', value: String(pct), inputType: 'number' });
        if (n == null || n === '') return;
        var val = Number(n); if (!(val >= 0 && val <= 50)) { await g.GMTAsk.alert('النسبة بين 0 و 50'); return; }
        await http('gmt_settings?key=eq.voucher_bonus_pct', 'PATCH', { value: String(val) }); open(); return;
      }
      if (t.hasAttribute('data-vnew')) {
        var op = 'man:' + rnd(), made = null;
        var f = await g.GMTAsk.form('قسيمة من الإدارة (بلا مرتجع).', { title: '＋ قسيمة لزبون', fields: [
          { k: 'name', label: 'اسم الزبون' }, { k: 'phone', label: 'رقم الهاتف', dir: 'ltr', type: 'tel' }, { k: 'base', label: 'المبلغ $', type: 'number' },
          { k: 'pct', label: 'زيادة %', type: 'number', value: '0' }, { k: 'note', label: 'السبب' }],
          submit: async function (x) {
            if (digits(x.phone).length < 9) return { error: 'رقم الهاتف ناقص' };
            if (!(Number(x.base) > 0)) return { error: 'المبلغ مو صحيح' };
            var res = await rpc('gmt_voucher_issue', { p: { op: op, base: Number(x.base), bonus_pct: Number(x.pct) || 0, name: x.name, phone: x.phone, note: x.note } });
            if (!res || !res.ok) return { error: why(res) };
            made = res.voucher; return true;
          } });
        if (f && made) { await open(); show(made); }
      }
    });
  }

  g.GMTVoucher = { spentOf: spentOf, saleNote: saleNote, refOf: refOf, find: find, bonusPct: bonusPct, refundPlan: refundPlan, refundDone: refundDone,
    pick: pick, spend: spend, undo: undo, sale: function () { return cur; }, saleToggle: saleToggle, salePlan: salePlan, saleSpend: saleSpend, saleClear: saleClear, paint: paint, show: show, send: send, text: text, open: open, why: why };
})(typeof window !== 'undefined' ? window : globalThis);
