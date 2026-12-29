/* ═════════════════════════════════════════════════════════════════
   gmt-basketrecv.js — GMTBasketRecv «استقبال ملف/سلّة جهاز الجرد» (INV-F36d · docs/studies/INV-F36.md · المالك seq 2046/2050/2053)
   الإدارة تستلم ما عدّه الجهاز اليدوي (سلّة الجهاز نفسه أو ملف إكسل) وتقارنه بالنظام ثمّ تحوّله لما اختاره الموظّف:
     • جرد  ⇒ يُرسَل كطلب مراجعة بـ stock_counts (المخزون ما يتغيّر قبل الاعتماد — نفس مسار العدّ الدوّار)
     • نقل  ⇒ يفتح أداة النقل معبّأة (المصدر = فرع الجهاز · الكمية مسقوفة برصيد المصدر) والإدارة تختار الوجهة وتحفظ
     • بيع  ⇒ بنقطة البيع: يعبّئ السلّة (مسقوفة برصيد الفرع) — يُفتح من نقطة البيع نفسها
     • مرتجعات ⇒ بنقطة البيع: فواتير المبيع يلي فيها القطع ⇐ تختار ⇐ مرتجع نقطة البيع نفسه «جزئي» معبّى (seq 2089)
     • صيانة/إيداع/نواقص ⇒ لا أداة وجهة لها بعد: قائمة مقارنة قابلة للتصدير (انظر الدراسة)
   للأدمن فقط بالمخزون (يرى كلّ الفروع/الفرق) · بنقطة البيع لأيّ موظّف بلا أعمدة الفرق.
     GMTBasketRecv.open({ target:'inventory'|'pos' })
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBasketRecv) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function isAdm() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function toast(m, k) { try { (g.showToast || function () {})(m, k || 'info'); } catch (_) {} }
  function F() { return g.GMTBasketFile; }
  function prods() { try { return (typeof allProducts !== 'undefined' && allProducts) || g.allProducts || []; } catch (_) { return []; } }
  function creds() { return g.GMT_DB && g.GMT_DB.MAIN; }
  async function post(path, body) {
    var M = creds(), r = await fetch(M.url + '/rest/v1/' + path, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(body) });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  function branchOpts(target) {   /* الفروع الفعليّة: stBranchCols() بالمخزون · branch بنقطة البيع */
    var out = [];
    try { if (typeof stBranchCols === 'function') stBranchCols().forEach(function (c) { out.push({ key: c.key, name: c.displayName || c.key }); }); } catch (_) {}
    if (!out.length && g.branch && g.branch.key) out.push({ key: g.branch.key, name: g.branch.name || g.branch.key });
    return out;
  }

  /* ── مطابقة ملف/سلّة مع النظام ── */
  function compare(data, branchKey) {
    var P = prods(), byBc = {};
    P.forEach(function (p) { var b = String(p.barcode || '').trim(); if (b) byBc[b] = p; });
    var rows = [], unknown = [];
    (data.items || []).forEach(function (i) {
      if (i.unknown) { unknown.push(i); return; }
      var p = byBc[String(i.barcode || '').trim()];
      if (!p) { unknown.push(i); return; }
      var sys = Number(p[branchKey]) || 0, dev = Number(i.qty) || 0;
      rows.push({ p: p, barcode: p.barcode, name: p.name, dev: dev, sys: sys, diff: dev - sys, note: i.note || '' });
    });
    return { rows: rows, unknown: unknown };
  }
  async function getJ(path) {
    var M = creds(), r = await fetch(M.url + '/rest/v1/' + path, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } });
    if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }
  function fromBasket() {
    var B = g.GMTBasket; if (!B) return null; var items = B.items();
    return items.length ? { meta: B.meta(), items: items.map(function (i) { return { barcode: i.barcode, qty: i.qty, note: i.note || '', unknown: !!i.unknown }; }), errors: [] } : null;
  }

  function open(opts) {
    opts = opts || {}; var target = opts.target || 'inventory', admin = isAdm();
    if (target === 'inventory' && !admin) { toast('استقبال ملف الجهاز للأدمن فقط', 'warning'); return; }
    if (!F()) { toast('مكوّن ملف الجهاز لم يُحمَّل', 'error'); return; }
    var M = g.GMTModal; if (!M) { toast('مكوّن النوافذ لم يُحمَّل', 'error'); return; }
    var S = { data: null, branch: '', purpose: 'count' }, brs = branchOpts(target);
    var body = doc.createElement('div'); body.setAttribute('data-brecv', '');
    var m = M.open({ title: 'استقبال جرد الجهاز', body: body, size: 'lg', footer: [{ text: 'إغلاق', kind: 'ghost' }] });

    function draw() {
      var d = S.data, h = '';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-r="local"' + (fromBasket() ? '' : ' disabled') + '>سلّة هذا الجهاز</button>' +
        '<button class="btn btn-ghost btn-sm" data-r="file">استيراد ملف إكسل</button><input type="file" data-r="inp" accept=".xlsx,.xls,.csv" style="display:none"></div>';
      if (!d) { body.innerHTML = h + '<div style="margin-top:12px;color:#5b6472">اختر سلّة هذا الجهاز أو ملف إكسل صادراً من «جرد سريع».</div>'; return; }
      var cmp = compare(d, S.branch), rows = cmp.rows, adm = target === 'inventory';
      var sh = rows.filter(function (r) { return r.diff < 0; }).length, sp = rows.filter(function (r) { return r.diff > 0; }).length, ok = rows.length - sh - sp;
      h += '<div style="margin-top:10px;font-weight:900">' + esc(d.meta.name || 'بلا اسم') + ' — ' + esc(F().PURPOSES[S.purpose] || '') + ' — ' + rows.length + ' صنف' + (cmp.unknown.length ? ' + ' + cmp.unknown.length + ' غير معروف' : '') + '</div>';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><label>الفرع <select data-r="branch" class="form-select"><option value="">— اختر —</option>' + brs.map(function (b) { return '<option value="' + esc(b.key) + '"' + (b.key === S.branch ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select></label>' +
        '<label>الغرض <select data-r="purpose" class="form-select">' + Object.keys(F().PURPOSES).map(function (k) { return '<option value="' + k + '"' + (k === S.purpose ? ' selected' : '') + '>' + F().PURPOSES[k] + '</option>'; }).join('') + '</select></label></div>';
      if (adm && S.branch) h += '<div style="margin-top:8px;font-weight:800">مطابق ' + ok + ' · نقص ' + sh + ' · زيادة ' + sp + '</div>';
      h += '<div style="max-height:46vh;overflow:auto;margin-top:8px"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr style="background:#f0f1f4"><th style="padding:6px;text-align:right">المنتج</th><th>عدّ الجهاز</th>' + (adm && S.branch ? '<th>النظام</th><th>الفرق</th>' : '') + '<th style="text-align:right">ملاحظة</th></tr></thead><tbody>' +
        rows.map(function (r) { var c = !adm || !S.branch ? '' : r.diff < 0 ? '#b91c1c' : r.diff > 0 ? '#b45309' : '#15803d';
          return '<tr style="border-top:1px solid #e5e7eb"><td style="padding:6px">' + esc(r.name) + '<div style="font-size:11.5px;color:#5b6472;direction:ltr;text-align:right">' + esc(r.barcode) + '</div></td><td style="text-align:center;font-weight:900">' + r.dev + '</td>' +
            (adm && S.branch ? '<td style="text-align:center">' + r.sys + '</td><td style="text-align:center;font-weight:900;color:' + c + '">' + (r.diff > 0 ? '+' : '') + r.diff + '</td>' : '') + '<td style="padding:6px">' + esc(r.note) + '</td></tr>'; }).join('') +
        cmp.unknown.map(function (u) { return '<tr style="border-top:1px solid #e5e7eb;background:#fffbeb"><td style="padding:6px">غير معروف<div style="font-size:11.5px;direction:ltr;text-align:right">' + esc(u.barcode) + '</div></td><td style="text-align:center;font-weight:900">' + (Number(u.qty) || 0) + '</td>' + (adm && S.branch ? '<td></td><td></td>' : '') + '<td>' + esc(u.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      /* الإجراءات حسب الغرض */
      var act = '';
      if (target === 'inventory') {
        if (S.purpose === 'count') act += '<button class="btn btn-primary" data-r="act-count">إرسال كجرد للمراجعة</button>';
        else if (S.purpose === 'transfer') act += '<label>الوجهة <select data-r="to" class="form-select"><option value="">— اختر —</option>' + brs.filter(function (b) { return b.key !== S.branch; }).map(function (b) { return '<option value="' + esc(b.key) + '">' + esc(b.name) + '</option>'; }).join('') + '</select></label> <button class="btn btn-primary" data-r="act-transfer">افتح بفاتورة نقل</button>';
        else if (S.purpose === 'sale') act += '<span style="color:#5b6472">البيع من نقطة البيع: افتحها واختر «استقبال سلّة جهاز».</span>';
        else if (S.purpose === 'return') act += '<span style="color:#5b6472">المرتجع من نقطة البيع (على فاتورة المبيع نفسها): افتحها واختر «استقبال سلّة جهاز».</span>';
        else act += '<span style="color:#5b6472">لا أداة وجهة لهذا الغرض بعد — صدّر القائمة وتابعها يدوياً.</span>';
      } else {
        if (S.purpose === 'sale') act += '<button class="btn btn-primary" data-r="act-sale">أضف للسلّة</button>';
        else if (S.purpose === 'return') act += '<button class="btn btn-primary" data-r="act-return">↩️ دوّر على فاتورة المبيع وارجع عليها</button>';
        else act += '<span style="color:#5b6472">نقطة البيع تستقبل «بيع» و«مرتجعات» بس.</span>';
      }
      act += ' <button class="btn btn-ghost" data-r="exp">تصدير إكسل</button>';
      body.innerHTML = h + '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:end">' + act + '</div><div data-r="msg" style="margin-top:8px;font-weight:800"></div><div data-r="retlist"></div>';
    }
    function say(t, bad) { var e = body.querySelector('[data-r="msg"]'); if (e) e.innerHTML = '<span style="color:' + (bad ? '#b91c1c' : '#15803d') + '">' + esc(t) + '</span>'; }
    function load(d) { S.data = d; S.purpose = (d.meta && F().PURPOSES[d.meta.purpose]) ? d.meta.purpose : 'count'; S.branch = (d.meta && d.meta.branch && brs.some(function (b) { return b.key === d.meta.branch; })) ? d.meta.branch : (target === 'pos' && g.branch ? g.branch.key : ''); draw(); }

    body.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return; var r = b.getAttribute('data-r');
      if (r === 'local') { var d = fromBasket(); if (d) load(d); }
      else if (r === 'file') body.querySelector('[data-r="inp"]').click();
      else if (r === 'exp') { try { await F().download({ items: (S.data.items || []).map(function (i, k) { return { pid: 'x' + k, barcode: i.barcode, name: '', qty: i.qty, note: i.note }; }) }, Object.assign({}, S.data.meta, { purpose: S.purpose, branch: S.branch })); } catch (er) { say(er.message, true); } }
      else if (r === 'act-count') await actCount(b);
      else if (r === 'act-transfer') actTransfer();
      else if (r === 'act-sale') actSale();
      else if (r === 'act-return') await actReturn(b);
      else if (r === 'ret-pick') { if (typeof g.posStartBasketReturn !== 'function') { say('نقطة البيع غير جاهزة', true); return; } var want = S._want || {}; m.close(); g.posStartBasketReturn(b.getAttribute('data-inv'), want); }
    });
    body.addEventListener('change', async function (e) {
      var t = e.target, r = t.getAttribute && t.getAttribute('data-r');
      if (r === 'inp') { var f = t.files && t.files[0]; t.value = ''; if (!f) return; try { if (g.GMTLazyLib && g.GMTLazyLib.need) await g.GMTLazyLib.need('xlsx'); } catch (_) {}
        var P = F().parse(await f.arrayBuffer()); if (!P.ok) { say('الملف مرفوض: ' + ((P.errors[0] || {}).why || ''), true); return; }
        load({ meta: P.meta, items: P.items, errors: P.errors }); if (P.errors.length) say(P.errors.length + ' سطر مرفوض (أرقامها: ' + P.errors.slice(0, 8).map(function (x) { return x.row; }).join('، ') + ')', true); }
      else if (r === 'branch') { S.branch = t.value; draw(); }
      else if (r === 'purpose') { S.purpose = t.value; draw(); }
    });

    async function actCount(btn) {
      if (!S.branch) { say('اختر الفرع أوّلاً', true); return; }
      var cmp = compare(S.data, S.branch); if (!cmp.rows.length) { say('لا منتجات معروفة', true); return; }
      if (g.GMTAsk && !(await g.GMTAsk.confirm('إرسال ' + cmp.rows.length + ' صنف كجرد للمراجعة؟ المخزون لا يتغيّر قبل الاعتماد.', { title: 'جرد الجهاز' }))) return;
      btn.disabled = true;
      try {
        var at = new Date().toISOString(), sh = 0, sp = 0, nm = (g.GMTRole && g.GMTRole.name && g.GMTRole.name()) || '';
        var items = cmp.rows.map(function (r) { if (r.diff < 0) sh++; if (r.diff > 0) sp++;
          return { id: String(r.p.id), name: r.name, barcode: r.barcode, counted_as: r.name, actual: r.dev, sys_at: r.sys, system: r.sys, diff: r.diff, include: true, note: [r.diff === 0 ? '' : (r.diff < 0 ? 'نقص ' + (-r.diff) : 'زيادة ' + r.diff), r.note].filter(Boolean).join(' · ') }; });
        var bn = (brs.filter(function (x) { return x.key === S.branch; })[0] || {}).name || S.branch;
        var ins = await post('stock_counts?select=id', [{ branch_key: S.branch, branch_name: bn, counted_by: nm || null, total_counted: items.length, total_uncounted: 0, shortages_count: sh, surplus_count: sp, created_at: at,
          details: { status: 'submitted', source: 'device', mode: 'count', items: items, live_at: at, uncounted: 0, partial: true, unknown: cmp.unknown.map(function (u) { return { barcode: u.barcode, qty: u.qty }; }),
            sources: [{ label: 'ملف جهاز «' + (S.data.meta.name || 'بلا اسم') + '» — ' + bn + ' — استقبلها ' + (nm || 'الإدارة') }] } }]);
        try { if (g.GMTAudit && g.GMTAudit.log) g.GMTAudit.log({ action: 'device_count_import', entity: 'stock_counts', entityId: ins && ins[0] && ins[0].id, entityName: 'ملف جهاز ' + bn, reason: items.length + ' صنف · نقص ' + sh + ' · زيادة ' + sp }); } catch (_) {}
        say('أُرسل للمراجعة' + (ins && ins[0] ? ' #' + ins[0].id : '') + ' — افتح «مطابقة الجرد» لاعتماده. المخزون لم يتغيّر.');
      } catch (er) { say('لم يُرسَل: ' + er.message, true); btn.disabled = false; }
    }
    function actTransfer() {
      var to = (body.querySelector('[data-r="to"]') || {}).value;
      if (!S.branch || !to) { say('اختر فرع المصدر والوجهة', true); return; }
      if (typeof stState === 'undefined' || typeof switchAppMode !== 'function') { say('أداة النقل غير متاحة بهذه الصفحة', true); return; }
      var cmp = compare(S.data, S.branch), added = 0, capped = 0, none = 0;
      try { switchAppMode('transfer'); } catch (_) {}
      var f = doc.getElementById('st-from-select'), t = doc.getElementById('st-to-select');
      if (!f || !t) { say('تعذّر فتح أداة النقل', true); return; }
      try { stFillBranchSelects(S.branch, to); } catch (_) { f.value = S.branch; t.value = to; }
      onStBranchChange();
      cmp.rows.forEach(function (r) {
        var avail = Number(r.p[S.branch]) || 0; if (avail <= 0) { none++; return; }
        var q = Math.min(r.dev, avail); if (q < r.dev) capped++;
        stState.items[r.p.id] = { id: r.p.id, name: r.p.name, barcode: r.p.barcode || '', image_url: r.p.image_url || '', qty: q, unit_cost: Number(r.p.cost_price) || 0, sale_price: Number(r.p.price) || 0, maxAvail: avail, _seq: stNextSeq() }; added++;
      });
      try { renderStSelectedList(); recalcStSummary(); stSaveDraft(); } catch (_) {}
      m.close(); toast('✅ أُضيف ' + added + ' صنف لفاتورة النقل' + (capped ? ' · ' + capped + ' كمياتها خُفّضت لرصيد المصدر' : '') + (none ? ' · ' + none + ' بلا رصيد بالمصدر' : '') + (cmp.unknown.length ? ' · ' + cmp.unknown.length + ' غير معروف تُرك' : '') + ' — راجع الكميات ثمّ احفظ', 'ok');
    }
    /* (seq 2089 «منربط المرتجع») مرتجع من جهاز الجرد = مرتجع نقطة البيع نفسه على فاتورة المبيع الأصلية:
       نلاقي فواتير المبيع يلي فيها هالقطع ⇐ تختار وحدة ⇐ شاشة المرتجع بتنفتح «جزئي» ومعبّاية (مسقوفة بكمّية الفاتورة) — ولا مسار مال/مخزون جديد */
    async function actReturn(btn) {
      var cmp = compare(S.data, S.branch || ''), want = {};
      cmp.rows.forEach(function (r) { want[String(r.p.id)] = (want[String(r.p.id)] || 0) + (Number(r.dev) || 0); });
      var ids = Object.keys(want), box = body.querySelector('[data-r="retlist"]');
      if (!ids.length) { say('ما في ولا صنف معروف بالسلّة', true); return; }
      btn.disabled = true; say('جارٍ البحث عن فواتير المبيع…');
      try {
        var lines = await getJ('invoice_items?product_id=in.(' + ids.join(',') + ')&select=invoice_id,product_id,qty&order=created_at.desc&limit=600');
        var byInv = {}; (lines || []).forEach(function (l) { var k = String(l.invoice_id); (byInv[k] = byInv[k] || []).push(l); });
        var invIds = Object.keys(byInv).slice(0, 120);
        var invs = invIds.length ? await getJ('invoices?id=in.(' + invIds.join(',') + ')&select=id,inv_number,customer_name,created_at,total,sale_type,is_refund,branch_key&order=created_at.desc') : [];
        invs = (invs || []).filter(function (v) { return !(v.is_refund || Number(v.total) < 0 || String(v.sale_type || '').indexOf('مرتجع') >= 0); });
        var rows = invs.map(function (v) {
          var got = {}, pcs = 0; (byInv[String(v.id)] || []).forEach(function (l) { var pid = String(l.product_id); var q = Math.min(Number(l.qty) || 0, (want[pid] || 0) - (got[pid] || 0)); if (q > 0) { got[pid] = (got[pid] || 0) + q; pcs += q; } });
          return { v: v, kinds: Object.keys(got).length, pcs: pcs };
        }).filter(function (x) { return x.pcs > 0; }).sort(function (a, b) { return b.kinds - a.kinds || String(b.v.created_at).localeCompare(String(a.v.created_at)); }).slice(0, 15);
        S._want = want;
        if (!rows.length) { say('ما لقيت فاتورة مبيع فيها هالقطع — المرتجع لازم يكون على فاتورته', true); box.innerHTML = ''; return; }
        say('اختار فاتورة المبيع (الأكتر تطابقاً أوّلاً):');
        box.innerHTML = '<div style="display:grid;gap:6px;margin-top:6px">' + rows.map(function (x) {
          var v = x.v, d = String(v.created_at || '').slice(0, 10);
          return '<button type="button" data-r="ret-pick" data-inv="' + esc(v.id) + '" style="text-align:right;padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-family:inherit;cursor:pointer">' +
            '<b>فاتورة #' + esc(v.inv_number || v.id) + '</b> · ' + esc(v.customer_name || 'زبون نقدي') + (window.GMTCustFile ? GMTCustFile.icon(v.customer_phone, v.customer_name) : '') + ' · ' + esc(d) +
            '<div style="font-size:12px;color:#5b6472">فيها ' + x.kinds + ' من ' + ids.length + ' صنف · ' + x.pcs + ' قطعة بترجع · الإجمالي $' + (Number(v.total) || 0).toFixed(2) + '</div></button>';
        }).join('') + '</div>';
      } catch (e) { say('تعذّر البحث: ' + e.message, true); }
      finally { btn.disabled = false; }
    }
    function actSale() {
      if (typeof cart === 'undefined' || !g.branch) { say('نقطة البيع غير جاهزة', true); return; }
      var cmp = compare(S.data, g.branch.key), added = 0, capped = 0, none = 0;
      cmp.rows.forEach(function (r) {
        var avail = Number(r.p[g.branch.key]) || 0; if (avail <= 0) { none++; return; }
        var q = Math.min(r.dev, avail); if (q < r.dev) capped++;
        var cur = cart[r.p.id]; q = Math.min((cur ? cur.qty : 0) + q, avail);
        cart[r.p.id] = cur ? Object.assign(cur, { qty: q }) : { prod: r.p, qty: q, price: Number(r.p.price) || 0, _seq: ++_cartSeq }; added++;
      });
      try { updateFab(); renderProds(); } catch (_) {}
      m.close(); toast('✅ أُضيف ' + added + ' صنف للسلّة' + (capped ? ' · ' + capped + ' خُفّضت لرصيد الفرع' : '') + (none ? ' · ' + none + ' بلا رصيد' : '') + (cmp.unknown.length ? ' · ' + cmp.unknown.length + ' غير معروف تُرك' : ''), 'ok');
    }
    draw();
    /* (seq 2089) جاي من «↩️ مرتجع» بالسلّة ⇒ سلّة هذا الجهاز بغرض المرتجع مباشرة */
    if (opts.purpose && F().PURPOSES[opts.purpose]) { var _d = fromBasket(); if (_d) { load(_d); S.purpose = opts.purpose; draw(); } }
    return m;
  }
  g.GMTBasketRecv = { open: open, compare: compare };
})(window);
