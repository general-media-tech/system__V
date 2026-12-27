/* ═══════════════════════════════════════════════════════════════════════════
   gmt-boxcount.js — «جرد الصناديق» (ACC-F21 · المالك seq 2505 «من بعد راس السنه … بالصناديق كلها ونبلش من اول وجديد»)
   كلّ صندوق (الإدارة + كلّ فرع): المسجَّل ⇄ المعدود (دولار + ليرة) ⇐ الفرق بالكلام ⇐ «اعتمد» بيكتبه مرّة وحدة:
     • فرع: سطر واحد «فرق افتتاحي» بـbranch_transfers (type='kasr' · kind='opening_diff') — بيظبط الصندوق وما بيمسّ الربح ولا صندوق الإدارة.
     • صندوق الإدارة: بداية جرد جديدة (fin_cfg.cashFrom/cashOpening) — القديم بيضلّ متل ما هو، بلا حذف ولا تعديل.
   العدّ مسوّدة (gmt_settings.box_count_draft) فبتكمّل بأيّ وقت ومن أيّ جهاز. الاعتماد مسكّر قبل START. وإلو «تراجع».
   ═══════════════════════════════════════════════════════════════════════════ */
(function (G) {
  'use strict';
  var KEY = 'box_count_draft', START = '2027-01-01', IC = '#047857', OC = '#b91c1c', MU = '#475569';
  var CTX = null, D = null, M = null, busy = '';
  var num = function (v) { var n = Number(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[,\s]/g, '')); return isFinite(n) ? n : 0; };
  var r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var usd = function (v) { return '$' + Math.abs(r2(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var b = function (v, c) { return '<b dir="ltr"' + (c ? ' style="color:' + c + '"' : '') + '>' + usd(v) + '</b>'; };
  var today = function () { return typeof GMTClock !== 'undefined' && GMTClock.today ? GMTClock.today() : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  var openNow = function () { return (CTX.now ? CTX.now() : today()) >= START; };
  /* المعدود بالدولار: الليرة ÷ سعر الدولار. السعر بالليرة الجديدة؛ القديمة ÷ ١٠٠ */
  function counted(x) { if (!x || ((x.usd === '' || x.usd == null) && (x.syp === '' || x.syp == null))) return null;
    var rate = num(x.rate) || CTX.rate(); return r2(num(x.usd) + (rate > 0 ? num(x.syp) / (x.old ? 100 : 1) / rate : 0)); }
  function say(v, mg) { return v > 0.004 ? 'مسجَّل فيه ' + b(v) : v < -0.004 ? (mg ? 'مسجَّل ناقص ' : 'مسجَّل إنّ الإدارة سحبت زيادة ') + b(v) : 'مسجَّل فيه صفر'; }
  function diffHtml(c, reg) { var d = r2(c - reg); return Math.abs(d) < 0.005 ? '<span style="color:' + IC + ';">مطابق — ما في فرق</span>' : 'الفرق: <span style="color:' + (d > 0 ? IC : OC) + ';">' + (d > 0 ? 'زيادة ' : 'نقص ') + b(d, d > 0 ? IC : OC) + '</span>'; }
  function rowsOf(x) { return Array.isArray(x) ? x : ((x && x.data) || []); }
  async function load() { var L = rowsOf(await CTX.sb('GET', '/rest/v1/gmt_settings?key=eq.' + KEY + '&select=value')); var v = L[0] && L[0].value; try { v = typeof v === 'string' ? JSON.parse(v) : v; } catch (_) { v = null; } return v && v.boxes ? v : { boxes: {} }; }
  /* كتابة خانة صندوق وحدة فوق أحدث نسخة ⇒ جهازين بيعدّوا سوا وما حدا بيمحي عدّ التاني */
  /* بالدور: حفظين بنفس اللحظة كان ممكن الأقدم يوصل بعد الأجدد ويمحيه (البروفة: 100.50 بدل 150) */
  var Q = Promise.resolve();
  function save(k, patch) { return (Q = Q.catch(function () {}).then(async function () { var cur = await load(); cur.boxes[k] = Object.assign({}, cur.boxes[k] || {}, patch);
    await CTX.sb('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: KEY, value: JSON.stringify(cur) }, { Prefer: 'resolution=merge-duplicates,return=minimal' });
    if ('done' in patch) D.boxes[k] = cur.boxes[k]; })); }
  var idOf = function (k) { return String(k).replace(/[^A-Za-z0-9_-]/g, ''); };
  function card(B) {
    var x = D.boxes[B.key] || {}, dn = x.done, reg = dn ? dn.reg : B.reg(), c = dn ? dn.counted : counted(x), inp = 'width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:9px;min-height:44px;font:inherit;font-size:16px;font-weight:900;text-align:center;';
    var head = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:15px;">' + esc(B.name) + '</b><span style="font-size:12.5px;font-weight:800;color:' + MU + ';">' + say(reg, B.mg) + '</span></div>';
    if (dn) return '<div data-bc="' + esc(B.key) + '" data-bc-done style="background:#ecfdf5;border:1.5px solid #a7f3d0;border-radius:14px;padding:11px 12px;margin-bottom:10px;">' + head + '<div style="font-size:13px;font-weight:800;margin-top:6px;">انعدّ ' + b(c) + ' · ' + diffHtml(c, reg) + '</div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;"><span style="font-size:12.5px;font-weight:900;color:' + IC + ';">معتمد بـ' + esc(String(dn.at).slice(0, 10).split('-').reverse().join('/')) + ' — هاد رصيد البداية</span><button type="button" data-bc-undo="' + esc(B.key) + '" style="min-height:40px;background:#fff;border:1.5px solid #cbd5e1;border-radius:10px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;">تراجع</button></div></div>';
    var id = idOf(B.key), rate = x.rate || CTX.rate(), lab = function (t, f, h) { return '<label for="bc-' + f + '-' + id + '" style="display:block;font-size:12px;font-weight:800;color:' + MU + ';min-width:0;">' + t + h + '</label>'; };
    return '<div data-bc="' + esc(B.key) + '" style="background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:11px 12px;margin-bottom:10px;">' + head +
      '<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:8px;margin-top:8px;">' + lab('دولار', 'usd', '<input id="bc-usd-' + id + '" data-f="usd" inputmode="decimal" dir="ltr" value="' + esc(x.usd == null ? '' : x.usd) + '" placeholder="0" style="' + inp + '">') +
        lab('ليرة', 'syp', '<input id="bc-syp-' + id + '" data-f="syp" inputmode="decimal" dir="ltr" value="' + esc(x.syp == null ? '' : x.syp) + '" placeholder="0" style="' + inp + '">') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:8px;margin-top:6px;">' + lab('سعر الدولار (ليرة جديدة)', 'rate', '<input id="bc-rate-' + id + '" data-f="rate" inputmode="decimal" dir="ltr" value="' + esc(rate) + '" style="' + inp + 'font-size:14px;">') +
        lab('نوع الليرة', 'old', '<select id="bc-old-' + id + '" data-f="old" style="' + inp + 'font-size:14px;"><option value="">جديدة</option><option value="1"' + (x.old ? ' selected' : '') + '>قديمة</option></select>') + '</div>' +
      '<div data-bc-sum aria-live="polite" style="font-size:13px;font-weight:800;line-height:1.9;margin-top:8px;">' + sumHtml(B, x) + '</div></div>';
  }
  function sumHtml(B, x) {
    var c = counted(x), reg = B.reg(); if (c == null) return '<span style="color:#64748b;">اكتب اللي عدّيته بالإيد. إذا الصندوق فاضي اكتب 0.</span>';
    var rate = num(x.rate) || CTX.rate(), s = num(x.syp) / (x.old ? 100 : 1), can = openNow();
    return (s ? b(num(x.usd)) + ' + ' + '<b dir="ltr">' + r2(s).toLocaleString('en-US') + '</b> ليرة ÷ <b dir="ltr">' + rate + '</b> = ' : 'المعدود ') + b(c) + '<br>المعدود ' + b(c) + (reg < -0.004 ? ' + ناقص مسجَّل ' : ' − المسجَّل ') + b(reg) + ' ⇐ ' + diffHtml(c, reg) +
      '<button type="button" data-bc-ok="' + esc(B.key) + '"' + (can ? '' : ' disabled') + ' style="display:block;width:100%;min-height:44px;margin-top:8px;border:0;border-radius:12px;padding:10px;font:inherit;font-size:13.5px;font-weight:900;background:' + (can ? '#0f172a' : '#e2e8f0') + ';color:' + (can ? '#fff' : MU) + ';cursor:' + (can ? 'pointer' : 'not-allowed') + ';">' + (can ? 'اعتمده رصيد البداية' : 'الاعتماد بيفتح 01/01/2027') + '</button>';
  }
  function paint() {
    if (!M) return; var L = CTX.boxes(), tot = 0, n = 0, dn = 0; L.forEach(function (B) { var x = D.boxes[B.key] || {}, c = x.done ? x.done.counted : counted(x); if (c != null) { tot += c; n++; } if (x.done) dn++; });
    M.body.innerHTML = '<div data-gmt-title="جرد الصناديق" style="font-family:Cairo,Tahoma,sans-serif;direction:rtl;font-weight:700;color:#0f172a;"><h2 style="font-size:17px;font-weight:900;margin:0 0 4px;">جرد الصناديق</h2>' +
      '<div style="font-size:12.5px;color:' + MU + ';line-height:1.8;margin-bottom:10px;">عدّ الكاش الموجود بكلّ صندوق واكتبه. بعد الاعتماد بيصير هو رصيد البداية، والفرق بينكتب سطر واحد. القديم بيضلّ متل ما هو.</div>' +
      '<div data-bc-top style="display:flex;justify-content:space-between;gap:8px;background:#0f172a;color:#fff;border-radius:12px;padding:11px 13px;margin-bottom:10px;font-size:13.5px;font-weight:900;"><span>انعدّ ' + n + ' من ' + L.length + (dn ? ' · معتمد ' + dn : '') + '</span><span>المجموع <span dir="ltr">' + usd(tot) + '</span></span></div>' +
      (openNow() ? '' : '<div data-bc-early style="background:#fffbeb;color:#78350f;border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:12.5px;font-weight:800;line-height:1.8;">هلّق فيك تجرّب وتكتب. الاعتماد بيفتح أوّل يوم بالسنة الجديدة، وعدّ من جديد وقتها قبل ما تعتمد.</div>') +
      L.map(card).join('') + '</div>';
  }
  async function guard(k, fn) { if (busy) return; busy = k; try { await fn(); } catch (e) { CTX.toast('ما انحفظ: ' + ((e && e.message) || e), 'err'); } finally { busy = ''; } }
  /* (SH-F08) الاعتماد وتراجعه كلّ واحد عكس التاني كامل (سطر الفرق أو رصيد الصندوق المركزي) ⇒ فوراً + «↶ تراجع» · again/back = جاي من شريط التراجع */
  function undoU() { return G.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null; }
  function offer(label, fn) { undoU().offer('boxcount', { label: label, undo: async function () { if (busy) throw new Error('لسّا في عملية ماشية — جرّب كمان مرّة'); busy = 'undo'; try { if (!(await fn())) throw new Error('الصندوق تغيّر بالأثناء — ما غيّرت شي'); } finally { busy = ''; } } }); }
  async function approve(k, again) {
    var B = CTX.boxes().find(function (x) { return x.key === k; }); if (!B || !openNow()) return;
    var here = D.boxes[k] || {}; await Q; await CTX.refresh(); D = await load();   /* أحدث أرقام من القاعدة قبل الكتابة */
    if (!(D.boxes[k] || {}).done && counted(here) !== counted(D.boxes[k])) { paint(); throw new Error('العدّ بالقاعدة غير اللي قدّامك (يمكن من جهاز تاني) — راجع الرقم واعتمد من جديد'); }
    var x = D.boxes[k] || {}; if (x.done) { CTX.toast('هالصندوق انعتمد من قبل', 'info'); return paint(); }
    B = CTX.boxes().find(function (y) { return y.key === k; });
    var c = counted(x), reg = r2(B.reg()), d = r2(c - reg), at = CTX.now ? CTX.now() : today(); if (c == null) return paint();
    var U = undoU(), ok = again || U ? true : await G.GMTAsk.confirm(B.name + '\nالمعدود: ' + usd(c) + '\nالمسجَّل: ' + (reg < 0 ? 'ناقص ' : '') + usd(reg) + '\n' + (Math.abs(d) < 0.005 ? 'ما في فرق.' : 'بينكتب «فرق افتتاحي»: ' + (d > 0 ? 'زيادة ' : 'نقص ') + usd(d)) + '\n\nبيصير ' + usd(c) + ' رصيد البداية.', { title: 'اعتماد رصيد البداية', okText: 'اعتمد', cancelText: 'لسّا' }); if (!ok) return;
    var note = 'فرق افتتاحي — جرد ' + at + ': معدود ' + usd(c) + ' (' + num(x.usd) + '$ + ' + num(x.syp) + (x.old ? ' ليرة قديمة' : ' ليرة') + ' بسعر ' + (num(x.rate) || CTX.rate()) + ') · مسجَّل ' + (reg < 0 ? '−' : '') + usd(reg), done = { at: at, reg: reg, counted: c, diff: d };
    if (B.mg) { done.prev = await CTX.setMain(at, c); }
    else if (Math.abs(d) >= 0.005) { var no = 'OPEN-' + at.replace(/-/g, '') + '-' + idOf(k) + '-' + (x.n || 0);   /* رقم فريد بالقاعدة ⇒ الاعتماد مرّتين مستحيل */
      done.no = no; await CTX.post({ branch_key: k, branch_name: B.name, transfer_number: no, type: 'kasr', kind: 'opening_diff', status: 'received', amount: r2(-d), note: note, created_by: 'admin · جرد الصناديق', created_at: new Date().toISOString() }); }
    await save(k, { done: done }); CTX.audit('box_count_ok', k, note); await CTX.refresh(); if (U && !again) offer('انعتمد ' + B.name + ' ' + usd(c) + (Math.abs(d) < 0.005 ? ' (ما في فرق)' : ' — ' + (d > 0 ? 'زيادة ' : 'نقص ') + usd(d)), function () { return undo(k, true); }); else if (!U) CTX.toast('انعتمد: ' + B.name + ' ' + usd(c), 'ok'); paint(); return true;
  }
  async function undo(k, again) {
    await Q; D = await load(); var x = D.boxes[k] || {}, dn = x.done, B = CTX.boxes().find(function (y) { return y.key === k; }); if (!dn) return paint();
    var U = undoU(); if (!again && !U && !await G.GMTAsk.confirm('تراجع عن اعتماد «' + B.name + '»؟\nسطر الفرق بينلغى (ما بينمسح)، والرصيد بيرجع متل ما كان مسجَّل.', { title: 'تراجع', okText: 'تراجع' })) return;
    if (B.mg) await CTX.restoreMain(dn.prev);
    else if (dn.no) await CTX.sb('PATCH', '/rest/v1/branch_transfers?transfer_number=eq.' + encodeURIComponent(dn.no), { status: 'cancelled' }, { Prefer: 'return=minimal' });
    await save(k, { done: null, n: (x.n || 0) + 1 }); CTX.audit('box_count_undo', k, dn.no || 'main'); await CTX.refresh(); if (U && !again) offer('انلغى اعتماد ' + B.name, function () { return approve(k, true); }); else if (!U) CTX.toast('رجع متل ما كان', 'ok'); paint(); return true;
  }
  async function open(ctx) {
    CTX = ctx; if (M) try { M.close(); } catch (_) {}
    M = G.GMTModal.open({ id: 'gmt-boxcount' }); M.el.setAttribute('data-gmt-modal', ''); M.body.innerHTML = '<div style="padding:30px;text-align:center;font-weight:800;">عم نجيب الصناديق…</div>';
    try { await Q.catch(function () {}); D = await load(); } catch (e) { M.body.innerHTML = '<div style="padding:24px;text-align:center;font-weight:800;color:' + OC + ';">تعذّرت القراءة: ' + esc((e && e.message) || e) + '</div>'; return; }
    paint();
    var boxEl = function (t) { return t.closest('[data-bc]'); };
    M.body.oninput = function (e) { var f = e.target.getAttribute && e.target.getAttribute('data-f'), c = f && boxEl(e.target); if (!c) return; var k = c.getAttribute('data-bc'), x = D.boxes[k] = Object.assign({}, D.boxes[k]); x[f] = f === 'old' ? !!e.target.value : e.target.value; c.querySelector('[data-bc-sum]').innerHTML = sumHtml(CTX.boxes().find(function (y) { return y.key === k; }), x); };
    M.body.onchange = function (e) { var f = e.target.getAttribute && e.target.getAttribute('data-f'), c = f && boxEl(e.target); if (!c) return; var k = c.getAttribute('data-bc'), x = D.boxes[k] || {}; save(k, { usd: x.usd, syp: x.syp, rate: x.rate, old: !!x.old, seen: new Date().toISOString() }).catch(function (e2) { CTX.toast('العدّ ما انحفظ: ' + ((e2 && e2.message) || e2), 'err'); }); };
    M.body.onclick = function (e) { var o = e.target.closest('[data-bc-ok]'), u = e.target.closest('[data-bc-undo]'); if (o) guard(o.getAttribute('data-bc-ok'), function () { return approve(o.getAttribute('data-bc-ok')); }); else if (u) guard(u.getAttribute('data-bc-undo'), function () { return undo(u.getAttribute('data-bc-undo')); }); };
  }
  G.GMTBoxCount = { open: open, counted: function (x, rate) { CTX = CTX || { rate: function () { return rate; } }; return counted(x); }, START: START };
})(typeof window !== 'undefined' ? window : globalThis);
