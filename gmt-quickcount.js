/* ═════════════════════════════════════════════════════════════════
   gmt-quickcount.js — GMTQuickCount «جرد سريع» لجهاز الجرد اليدوي (INV-F36c · docs/studies/INV-F36.md · seq 2046/2050)
   المالك: «الأجهزة هاي ما فيها كاميرا … بدي دقّ باركودات وأكتب عدد وملاحظة … أصدّر إكسل بصيغة يقبلها الجرد … أحفظها باسم وأكمل بعدين».
   يركب على GMTBasket (السلّة) + GMTBasketStore (سلال مسمّاة) + GMTBasketFile (إكسل). ما في مسار مخزون جديد:
   «جرد» ⇐ stock_counts بانتظار المراجعة (نفس صيغة العدّ الدوّار) · غيره ⇐ ملف إكسل للإدارة.
     GMTQuickCount.mount(el, { who }) — يرسم الواجهة داخل العنصر ويحمّل المنتجات والفروع.
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTQuickCount) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function creds() { return g.GMT_DB && g.GMT_DB.MAIN; }
  async function rest(method, path, body, extra) {
    var M = creds(), h = Object.assign({ apikey: M.key, Authorization: 'Bearer ' + M.key }, extra || {});
    if (body !== undefined) h['Content-Type'] = 'application/json';
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  async function pageAll(path) {
    var out = [], off = 0, step = 1000;
    for (;;) { var rows = await rest('GET', path + (path.indexOf('?') < 0 ? '?' : '&') + 'limit=' + step + '&offset=' + off); out = out.concat(rows || []); if (!rows || rows.length < step) break; off += step; if (off > 20000) break; }
    return out;
  }
  function cue(n) { try { if (g.GMTSound && g.GMTSound.cue) g.GMTSound.cue(n); } catch (_) {} }
  function toast(m, k) { try { (g.showToast || function () {})(m, k || 'info'); } catch (_) {} }
  function ask() { return g.GMTAsk; }
  /* (المالك seq 2052) ما لا يراه إلا الأدمن (مخزون كلّ الفروع · في الطريق · الفواتير · الإعدادات) ⇒ للأدمن فقط */
  function isAdm() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }

  var CSS = '.qc{--red:#D5001C;--ln:rgba(15,18,25,.12);font-size:15px}.qc *{box-sizing:border-box}' +
    '.qc .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.qc .row>*{flex:1;min-width:120px}' +
    '.qc input,.qc select{width:100%;padding:11px;border:1.5px solid var(--ln);border-radius:12px;font:inherit;background:#fff}' +
    '.qc .scan input{border:2px solid #0f1219;font-size:18px;direction:ltr;text-align:right}' +
    '.qc button{border:1.5px solid var(--ln);background:#fff;border-radius:12px;padding:11px 13px;font:inherit;font-weight:800;cursor:pointer}' +
    '.qc button.pri{background:#0f1219;color:#fff;border-color:#0f1219}.qc button.red{background:var(--red);color:#fff;border-color:var(--red)}' +
    '.qc button:disabled{opacity:.45}.qc .last{margin-top:10px;border-radius:16px;padding:12px 14px;background:#f0fdf4;border:2px solid #16a34a;min-height:64px}' +
    '.qc .last.unk{background:#fffbeb;border-color:#d97706}.qc .last.err{background:#fef2f2;border-color:#dc2626}' +
    '.qc .last b{font-size:17px}.qc .last .q{font-size:30px;font-weight:900;float:left;line-height:1}' +
    '.qc .it{display:grid;grid-template-columns:1fr 84px;gap:6px 8px;border:1px solid var(--ln);border-radius:14px;padding:9px 11px;margin-top:8px;background:#fff}' +
    '.qc .it.unk{border-color:#d97706;background:#fffbeb}.qc .it .n{font-weight:800}.qc .it .bc{font-size:12px;color:#5b6472;direction:ltr;text-align:right}' +
    '.qc .it input{padding:8px;text-align:center}.qc .it .note{grid-column:1/3}.qc .it .acts{grid-column:1/3;display:flex;gap:6px}.qc .it .acts button{padding:6px 11px;font-size:13px}' +
    '.qc .tot{display:flex;gap:14px;font-weight:900;margin-top:10px}.qc .msg{min-height:1.4em;margin-top:6px;font-weight:800;font-size:13.5px}' +
    '.qc .saved{border:1px solid var(--ln);border-radius:12px;padding:8px 10px;margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.qc .saved .t{flex:1;min-width:140px}';

  function mount(el, opts) {
    opts = opts || {};
    if (!doc.getElementById('gmt-qc-css')) { var st = doc.createElement('style'); st.id = 'gmt-qc-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var S = { branches: [], branch: '', products: [], byId: {}, last: null, busy: false };
    var B = g.GMTBasket, F = g.GMTBasketFile, ST = g.GMTBasketStore;
    el.classList.add('qc');
    el.innerHTML =
      '<div class="row"><input data-q="name" placeholder="اسم الجرد (مثال: رف ٣ — درعا)" maxlength="80"><select data-q="purpose"></select><select data-q="branch"></select></div>' +
      '<div data-q="pick" style="display:none;margin:8px 0"><div style="font-weight:900;margin-bottom:6px">١) شو بدّك تعمل؟ اختار أوّلاً:</div><div data-q="picks" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px"></div></div>' +
      '<div class="row scan" data-q="scanrow"><input data-q="code" placeholder="امسح الباركود هنا" autocomplete="off" inputmode="text"><button type="button" data-act="cam" title="مسح بكاميرا الهاتف" aria-label="مسح بكاميرا الهاتف" style="flex:0 0 auto;font-size:20px;min-width:54px">📷</button></div>' +
      '<div class="row"><button type="button" data-act="done" class="pri" style="font-size:16px;min-height:48px">✅ خلصت — شو بدّك تعمل فيها؟</button></div>' +
      '<div data-q="acts" style="display:none;border:2px solid #D5001C;border-radius:14px;padding:10px;margin:8px 0;background:#fff"></div>' +
      '<div class="msg" data-q="msg"></div><div class="last" data-q="last" style="display:none"></div>' +
      '<div class="tot"><span data-q="t-lines">0 صنف</span><span data-q="t-qty">0 قطعة</span></div>' +
      '<div class="row"><button data-act="undo">تراجع عن آخر مسحة</button><button data-act="save">حفظ باسم</button><button data-act="clear">تفريغ</button></div>' +
      '<div class="row"><button type="button" data-act="cust_list">📋 سجلّ الودائع — شو برّا ومع مين</button></div>' +
      '<div class="row"><button data-act="export" class="pri">تصدير إكسل</button><button data-act="print">🧾 اطبعها</button><button data-act="import">استيراد ملف</button><button data-act="submit" class="red" style="display:none">إرسال للإدارة للمراجعة</button></div>' +
      (isAdm() ? '<div class="row"><button type="button" data-act="stockin" class="red" style="font-size:16px;min-height:50px">➕ نزّلها على <span data-q="inbr">النقطة</span></button></div>' : '') +
      (isAdm() ? '<div class="row" data-q="adm"><a href="inventory.html?basket=1" style="text-decoration:none"><button style="width:100%">قارن مع المخزون (إدارة)</button></a><a href="inventory.html?transfer=1&basket=1" style="text-decoration:none"><button style="width:100%">حوّل لفاتورة نقل</button></a><a href="pos.html?go=basket" style="text-decoration:none"><button style="width:100%">أضف لسلّة البيع</button></a></div>' : '') +
      '<input type="file" data-q="file" accept=".xlsx,.xls,.csv" style="display:none">' +
      '<div style="font-weight:900;margin-top:14px">سلالي المحفوظة <span data-q="n-saved"></span></div><div data-q="saved"></div>' +
      '<div style="font-weight:900;margin-top:14px">البنود (الأحدث أوّلاً)</div><div data-q="list"></div>';
    var $ = function (k) { return el.querySelector('[data-q="' + k + '"]'); };
    var selP = $('purpose'), selB = $('branch');
    selP.innerHTML = '<option value="">— الغرض —</option>' + Object.keys(F.PURPOSES).map(function (k) { return '<option value="' + k + '">' + F.PURPOSES[k] + '</option>'; }).join('');
    /* (المالك seq 2077 «السكنر السريع … ما بيسألني عن الإجراء بعد الكاميرا … اخترت جرد ⇐ سكانر ⇐ رقم ⇐ ثمّ التصدير أو تسوية أو نقل أو مبيع»):
       ١) الغرض أوّلاً ⇐ ٢) مسح (سكانر أو 📷 كاميرا) ⇐ ٣) خانة العدد بتنفتح لحالها: رقم + Enter (ومن الكاميرا بترجع للقطعة الجاية) ⇐ ٤) «✅ خلصت» ⇐ الإجراءات والأنسب للغرض أوّلاً */
    $('picks').innerHTML = Object.keys(F.PURPOSES).map(function (k) { return '<button type="button" data-pick="' + k + '" style="min-height:46px;font-size:15px;font-weight:900">' + F.PURPOSES[k] + '</button>'; }).join('');
    function paintPick() { var has = !!B.meta().purpose; $('pick').style.display = has ? 'none' : ''; $('scanrow').style.opacity = has ? '' : '.45'; }

    function say(html, cls) { $('msg').innerHTML = html ? '<span style="color:' + (cls === 'bad' ? '#b91c1c' : cls === 'warn' ? '#b45309' : '#15803d') + '">' + html + '</span>' : ''; }
    function branchName(k) { var b = S.branches.filter(function (x) { return x.key === k; })[0]; return b ? b.name : k; }

    function syncMeta() {
      var m = B.meta();
      $('name').value = m.name || ''; selP.value = m.purpose || ''; try { paintPick(); } catch (_) {}
      if (m.branch && S.branches.some(function (b) { return b.key === m.branch; })) { S.branch = m.branch; selB.value = m.branch; }
      $('code').focus && 0;
    }
    function render() {
      var items = B.items(), qty = items.reduce(function (a, i) { return a + (Number(i.qty) || 0); }, 0);
      $('t-lines').textContent = items.length + ' صنف'; $('t-qty').textContent = qty + ' قطعة';
      $('list').innerHTML = items.slice().reverse().map(function (i) {
        var pid = esc(i.pid), unk = i.unknown;
        return '<div class="it' + (unk ? ' unk' : '') + '" data-pid="' + pid + '"><div><div class="n">' + (unk ? 'باركود غير معروف' : esc(i.name)) + '</div><div class="bc">' + esc(i.barcode) + '</div></div>' +
          '<input type="text" inputmode="numeric" autocomplete="off" data-f="qty" value="' + (Number(i.qty) || 1) + '" aria-label="الكمية">' +
          '<input class="note" data-f="note" placeholder="ملاحظة" maxlength="200" value="' + esc(i.note || '') + '">' +
          '<div class="acts"><button data-act="plus">+1</button><button data-act="minus">−1</button>' + ((unk || !isAdm()) ? '' : '<button data-act="card">بطاقة المنتج</button>') + '<button data-act="del">حذف</button></div></div>';
      }).join('') || '<div style="color:#5b6472;padding:10px 0">لا بنود بعد — ابدأ بالمسح.</div>';
      var cnt = selP.value === 'count', ib = $('inbr'); if (ib) ib.textContent = S.branch ? branchName(S.branch) : 'النقطة';
      el.querySelector('[data-act="submit"]').style.display = cnt ? '' : 'none';
      renderSaved();
    }
    function renderSaved() {
      var L = ST.list(); $('n-saved').textContent = L.length ? '(' + L.length + ')' : '';
      $('saved').innerHTML = L.map(function (x) {
        var n = x.basket.items.length;
        return '<div class="saved" data-sid="' + esc(x.id) + '"><div class="t"><b>' + esc(x.name) + '</b><div style="font-size:12px;color:#5b6472">' + esc(F.PURPOSES[x.purpose] || 'عامّة') + ' · ' + n + ' صنف · ' + esc(new Date(x.saved_at).toLocaleString('ar-SY')) + '</div></div>' +
          '<button data-act="open">فتح</button><button data-act="rm">حذف</button></div>';
      }).join('') || '<div style="color:#5b6472;padding:6px 0">لا سلال محفوظة.</div>';
    }
    function showLast(r, code) {
      var L = $('last'); L.style.display = ''; L.className = 'last';
      if (!r || !r.ok) { L.className = 'last err'; L.innerHTML = '<b>' + esc(code || '') + '</b> — لم يُسجَّل'; return; }
      if (r.unknown) { L.className = 'last unk'; L.innerHTML = '<span class="q">' + r.qty + '</span><b>باركود غير معروف</b><div class="bc" style="direction:ltr;text-align:right">' + esc(code) + '</div><div style="font-size:12.5px">سُجّل بالملف وستراجعه الإدارة.</div>'; return; }
      L.innerHTML = '<span class="q">' + r.qty + '</span><b>' + esc(r.name) + '</b><div style="font-size:12.5px;color:#5b6472">' + esc(code) + '</div>';
    }
    function scan(code, qty) {
      code = String(code || '').trim(); if (!code) return;
      if (/^CUS-\d{1,8}$/i.test(code)) { S.last = ''; needCustody().then(function () { return g.GMTCustody.openDoc(code); }).catch(function (e) { say('تعذّر: ' + esc(e.message), 'bad'); }); return; }   /* (seq 2298) رقم فاتورة وديعة ⇐ بتنفتح */
      if (!B.meta().by && opts.who) B.setMeta({ by: opts.who() });
      var r = B.add(code, qty || 1, 'scan');
      if (r && r.unknown) r = B.addUnknown(code, qty || 1);
      cue(r && r.ok ? (r.unknown ? 'error' : 'scan') : 'error');
      S.last = code; showLast(r, code); render();
      if (r && r.ok) focusQty(r.pid || (B.items().slice(-1)[0] || {}).pid, S.src === 'camera');
    }
    function focusQty(pid, fromCam) {
      setTimeout(function () {
        var q = pid ? el.querySelector('[data-pid="' + String(pid).replace(/"/g, '') + '"] [data-f="qty"]') : null;
        if (!q) q = el.querySelector('[data-q="list"] [data-f="qty"]');
        if (!q) return; q._fromCam = !!fromCam; q.focus(); try { q.select(); } catch (_) {}
      }, 30);
    }
    function camera() {
      if (!(g.GMTScan && g.GMTScan.camera)) { say('الكاميرا مو متاحة بهالجهاز', 'warn'); return; }
      if (!B.meta().purpose) { say('اختار شو بدّك تعمل أوّلاً', 'warn'); paintPick(); return; }
      g.GMTScan.camera(function (c) { S.src = 'camera'; scan(c); S.src = ''; }, { title: '📷 امسح القطعة — بعدها اكتب العدد' });
    }
    function showActs() {
      var m = B.meta(), box = $('acts'), adm = isAdm();
      if (!B.items().length) { say('السلّة فاضية — امسح شي أوّلاً', 'warn'); return; }
      var A = {
        export: '<button type="button" data-act="export" class="pri">⬇️ تصدير إكسل</button>',
        print: '<button type="button" data-act="print">🧾 اطبعها ورقة صغيرة</button>',
        save: '<button type="button" data-act="save">💾 حفظ باسم وكمّل بعدين</button>',
        submit: '<button type="button" data-act="submit" class="red">📤 إرسال للإدارة للمراجعة</button>',
        stockin: adm ? '<button type="button" data-act="stockin" class="red">➕ نزّلها على ' + esc(S.branch ? branchName(S.branch) : 'النقطة') + ' (فوق الموجود)</button>' : '',
        count: adm ? '<a href="inventory.html?basket=1" style="text-decoration:none"><button type="button" style="width:100%">🧮 قارن مع المخزون وأنشئ تسوية</button></a>' : '',
        transfer: adm ? '<a href="inventory.html?transfer=1&basket=1" style="text-decoration:none"><button type="button" style="width:100%">🔁 حوّل لفاتورة نقل</button></a>' : '',
        sale: adm ? '<a href="pos.html?go=basket" style="text-decoration:none"><button type="button" style="width:100%">🧾 حوّل لفاتورة مبيع</button></a>' : '',
        cust_m: '<button type="button" data-act="cust_m" class="pri">🔧 سلّم للصيانة (بتطلع من المخزون لحدّ ما ترجع)</button>',
        cust_c: '<button type="button" data-act="cust_c" class="pri">🤝 اعمل فاتورة وديعة (مع عقد أو بلا)</button>',
        boxes: '<button type="button" data-act="boxes">📦 عدّ أغراض المحل لهالفرع</button>',   /* (seq 2476) لكلّ اللي بيجرد، مو الأدمن بس */
        cust_list: '<button type="button" data-act="cust_list">📋 سجلّ الودائع</button>',
        short_loss: '<button type="button" data-act="short_loss" class="red">📉 عجز بالمخزون — أرسلها للمراجعة (الكمّية = الناقصة)</button>',
        short_buy: adm ? '<button type="button" data-act="short_buy" class="pri">🛒 لازم نشتريها — أضفها لخطّة شراء «نواقص الجرد السريع»</button>' : '',
        ret: adm ? '<a href="pos.html?go=basket&as=return" style="text-decoration:none"><button type="button" style="width:100%">↩️ مرتجع على فاتورة المبيع</button></a>' : ''
      };
      var ORD = { count: ['count', 'stockin', 'submit', 'boxes', 'export', 'save'], transfer: ['transfer', 'export', 'save'], sale: ['sale', 'export', 'save'], 'return': ['ret', 'export', 'save'], maintenance: ['cust_m', 'export', 'save', 'cust_list'], shortage: ['short_loss', 'short_buy', 'export', 'save'], deposit: ['cust_c', 'export', 'save', 'cust_list'] }[m.purpose] || ['export', 'save', 'submit'];
      var rest = ['export', 'print', 'save', 'submit', 'count', 'transfer', 'sale'].filter(function (k) { return ORD.indexOf(k) < 0; });
      if (m.purpose !== 'count') rest = rest.filter(function (k) { return k !== 'submit'; });
      box.innerHTML = '<div style="font-weight:900;margin-bottom:6px">' + (m.purpose ? 'الغرض: ' + esc(F.PURPOSES[m.purpose]) + ' · ' : '') + B.items().length + ' صنف — شو بدّك تعمل فيها؟</div>' +
        '<div style="display:grid;gap:6px">' + ORD.concat(rest).map(function (k) { return A[k]; }).filter(Boolean).join('') + '</div>';
      box.style.display = ''; box.scrollIntoView && box.scrollIntoView({ block: 'nearest' });
    }

    /* ── أحداث ── */
    $('code').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (/^CUS-\d{1,8}$/i.test(this.value.trim())) { scan(this.value); this.value = ''; return; } if (!B.meta().purpose) { say('اختار شو بدّك تعمل أوّلاً', 'warn'); paintPick(); return; } scan(this.value); this.value = ''; } });
    el.addEventListener('keydown', function (e) {
      var t = e.target; if (e.key !== 'Enter' || !t || t.getAttribute('data-f') !== 'qty') return;
      e.preventDefault(); var row = t.closest('[data-pid]'), pid = row && row.getAttribute('data-pid'), v = String(t.value || '').trim(), cam = t._fromCam;
      var cur = B.items().filter(function (i) { return i.pid === pid; })[0];
      if (/[^0-9]/.test(v) || v.length > 5) { if (cur) t.value = cur.qty; t.blur(); scan(v); return; }   /* سكانر ضرب بخانة العدد ⇒ مسحة جديدة مو عدد */
      if (v === '' || !(Math.floor(Number(v)) > 0)) { if (cur) t.value = cur.qty; }   /* Enter فاضي/صفر ⇒ العدد ما بيتغيّر (ولا بينحذف البند) */
      t.blur();   /* الـblur بيطلق «change» ⇒ B.set + render (مرّة وحدة — بلا رسم مزدوج) */
      if (cam) camera(); else { var c = $('code'); c && c.focus(); }
    });
    el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-pick]'); if (!b) return; var k = b.getAttribute('data-pick'); B.setMeta({ purpose: k }); selP.value = k; paintPick(); render(); say('الغرض: ' + esc(F.PURPOSES[k]) + ' — امسح القطعة (سكانر أو 📷)', ''); var c = $('code'); c && c.focus(); });
    $('name').addEventListener('change', function () { B.setMeta({ name: this.value }); });
    selP.addEventListener('change', function () { B.setMeta({ purpose: this.value }); paintPick(); render(); });
    selB.addEventListener('change', function () { S.branch = this.value; B.setMeta({ branch: this.value }); render(); });
    el.addEventListener('change', function (e) {
      var t = e.target, row = t.closest && t.closest('[data-pid]'); if (!row) return; var pid = row.getAttribute('data-pid');
      if (t.getAttribute('data-f') === 'qty') { var n = Math.floor(Number(t.value)); if (n > 0) B.set(pid, n); else if (!n || n < 1) B.remove(pid); render(); }
      else if (t.getAttribute('data-f') === 'note') B.setNote(pid, t.value);
    });
    el.addEventListener('click', async function (e) {
      var b = e.target.closest && e.target.closest('[data-act]'); if (!b) return; var act = b.getAttribute('data-act');
      var row = b.closest('[data-pid]'), pid = row && row.getAttribute('data-pid'), srow = b.closest('[data-sid]');
      var cur = function () { return B.items().filter(function (i) { return i.pid === pid; })[0]; };
      if (act === 'plus' && cur()) { B.set(pid, cur().qty + 1); render(); }
      else if (act === 'minus' && cur()) { B.set(pid, cur().qty - 1); render(); }
      else if (act === 'card' && cur() && isAdm()) openCard(cur());
      else if (act === 'del') { B.remove(pid); render(); }
      else if (act === 'undo') { say(B.undoLast() ? 'تراجعتُ عن آخر مسحة' : 'لا شيء للتراجع', B.items().length || true ? '' : 'warn'); render(); }
      else if (act === 'clear') { if (B.items().length && B.withUndo('فضيت السلّة (' + B.items().length + ' صنف)', B.clear, redraw)) { redraw(); say(''); return; } if (B.items().length && !(await ask().confirm('تفريغ السلّة الحاليّة؟ (احفظها أوّلاً إن أردت)', { title: 'تفريغ' }))) return; B.clear(); syncMeta(); render(); say(''); }
      else if (act === 'save') await doSave();
      else if (act === 'open' && srow) await doOpen(srow.getAttribute('data-sid'));
      else if (act === 'rm' && srow) { var rid = srow.getAttribute('data-sid'), rr = ST.list().filter(function (x) { return x.id === rid; })[0]; if (rr && B.canUndo()) { ST.remove(rid); renderSaved(); GMTUndoCore.offer('basket', { label: 'انحذفت السلّة «' + rr.name + '»', undo: function () { ST.put(rr); renderSaved(); } }); return; } if (await ask().confirm('حذف هذه السلّة المحفوظة؟', { title: 'حذف' })) { ST.remove(srow.getAttribute('data-sid')); renderSaved(); } }
      else if (act === 'cam') camera();
      else if (act === 'done') showActs();
      else if (act === 'print') await doPrint();
      else if (act === 'export') await doExport();
      else if (act === 'import') $('file').click();
      else if (act === 'submit') await doSubmit(b);
      else if (act === 'stockin') await doStockIn(b);
      else if (act === 'short_loss') await doSubmit(b, 'shortage');
      else if (act === 'short_buy') await doShortBuy(b);
      else if (act === 'boxes') await countBoxes();
      else if (/^cust_/.test(act || '')) await custody(act);
    });
    $('file').addEventListener('change', async function () { var f = this.files && this.files[0]; this.value = ''; if (f) await doImport(f); });

    /* (INV-F36e · المالك seq 2089/2090) صيانة · أمانة ⇒ عهدة (القطع بتطلع من مخزون الفرع لحدّ ما ترجع/تنباع) */
    function needCustody() {
      if (g.GMTCustody) return Promise.resolve();
      return new Promise(function (res, rej) { var sc = doc.createElement('script'); sc.src = 'gmt-custody.js?v=20261215b2647'; sc.onload = function () { res(); }; sc.onerror = function () { rej(new Error('تعذّر تحميل «العهدة»')); }; doc.head.appendChild(sc); });
    }
    /* (seq 2439/2445) عدّ الكراتين الفارغة لنفس الفرع (أدمن) — مو بضاعة، ما بتدخل بالجرد نفسه */
    async function countBoxes() {
      try {
        if (!g.GMTSpareBoxes) await new Promise(function (res, rej) { var sc = doc.createElement('script'); sc.src = 'gmt-spare-boxes.js?v=20261215b2114'; sc.onload = function () { res(); }; sc.onerror = function () { rej(new Error('ما انحمّلت شاشة الكراتين — تأكّد من النت')); }; doc.head.appendChild(sc); });
        await g.GMTSpareBoxes.open({ count: S.branch || true, staff: true });
      } catch (e) { say('تعذّر: ' + esc(e.message), 'bad'); }
    }
    async function custody(act) {
      try {
        await needCustody();
        if (act === 'cust_list') return g.GMTCustody.openPanel();
        var r = await g.GMTCustody.fromBasket(act === 'cust_m' ? 'maintenance' : 'consign');
        if (r) { render(); var bx = $('acts'); if (bx) bx.style.display = 'none'; say('✅ ' + r.rec.no + ' — القطع طلعت من المخزون وانسجّلت على ' + esc(r.rec.holder_name)); }
      } catch (e) { say('تعذّر: ' + esc(e.message), 'bad'); }
    }
    async function doSave() {
      if (!B.items().length) { say('السلّة فارغة', 'warn'); return; }
      var name = B.meta().name || $('name').value.trim();
      if (!name) { name = await ask().prompt('اسم السلّة:', { title: 'حفظ باسم', value: '' }); if (!name || !String(name).trim()) return; }
      var r = ST.save(name); if (!r.ok) { say('تعذّر الحفظ (' + r.why + ')', 'bad'); return; }
      $('name').value = B.meta().name; say('حُفظت «' + esc(B.meta().name) + '»' + (r.dropped ? ' — حُذفت ' + r.dropped + ' من الأقدم (الحدّ ' + ST.MAX + ')' : ''), ''); renderSaved();
    }
    function redraw() { syncMeta(); render(); }   /* (SH-F08) */
    async function doOpen(id) {
      var r = ST.open(id);
      if (!r.ok && r.why === 'dirty' && B.withUndo(function () { return 'انفتحت «' + (B.meta().name || 'المحفوظة') + '» بدل اللي كانت بالسلّة'; }, function () { r = ST.open(id, { force: true }); }, redraw)) { /* فوراً + تراجع */ }
      else if (!r.ok && r.why === 'dirty') {
        var ch = await ask().confirm('السلّة الحاليّة فيها مسحات غير محفوظة. هل تستبدلها بالمحفوظة؟ (اضغط إلغاء ثم احفظ الحاليّة أوّلاً)', { title: 'استبدال' });
        if (!ch) return; r = ST.open(id, { force: true });
      }
      if (!r.ok) { say('تعذّر الفتح (' + r.why + ')', 'bad'); return; }
      var m = B.meta(); if (m.branch && S.branch && m.branch !== S.branch && S.branches.some(function (b) { return b.key === m.branch; })) say('تنبيه: هذه السلّة لفرع «' + esc(branchName(m.branch)) + '».', 'warn');
      syncMeta(); render(); say('فُتحت «' + esc(m.name) + '» — تابع المسح من حيث توقّفت.', '');
    }
    function meta() { var m = B.meta(); return { id: m.id, name: m.name || $('name').value.trim(), purpose: selP.value, branch: S.branch, by: m.by || (opts.who ? opts.who() : ''), created_at: m.at || Date.now() }; }
    async function doExport() {
      if (!B.items().length) { say('السلّة فارغة', 'warn'); return; }
      B.setMeta({ name: $('name').value, purpose: selP.value, branch: S.branch });
      try { var nm = await F.download(B.snapshot(), meta()); say('نُزِّل الملف: ' + esc(nm) + ' — أرسله للإدارة.', ''); } catch (e) { say('تعذّر التصدير: ' + esc(e.message), 'bad'); }
    }
    /* (PRT-Y05) نفس السلّة على طابعة الفواتير الصغيرة — بلا أسعار */
    async function doPrint() {
      if (!B.items().length) { say('السلّة فارغة', 'warn'); return; }
      if (!g.GMTStockSlip) await new Promise(function (ok) { var s = doc.createElement('script'); s.src = 'gmt-stock-slip.js?v=20261215b2607'; s.onload = s.onerror = ok; doc.head.appendChild(s); });
      if (!g.GMTStockSlip) { say('ما تحمّلت شاشة الطباعة — تأكّد من النت وجرّب', 'bad'); return; }
      var sb = $('branch'), who = ''; try { who = (opts.who && opts.who()) || ''; } catch (_) {}
      await g.GMTStockSlip.open({ title: F.PURPOSES[selP.value] || 'جرد سريع', ref: '', sign: ['التوقيع'], info: [['الاسم', $('name').value.trim()], ['الفرع', sb && sb.selectedIndex >= 0 && sb.value ? sb.options[sb.selectedIndex].text : ''], ['بإيد', who], ['التاريخ', new Date().toLocaleString('ar-SY', { dateStyle: 'short', timeStyle: 'short' })]],
        items: B.items().map(function (i) { return { name: i.unknown || !i.name ? 'باركود غير معروف' : i.name, barcode: i.barcode, qty: i.qty, note: i.note }; }) });
    }
    async function doImport(file) {
      try { if (g.GMTLazyLib && g.GMTLazyLib.need) await g.GMTLazyLib.need('xlsx'); } catch (_) {}
      var buf = await file.arrayBuffer(), P = F.parse(buf);
      if (!P.ok) { say('الملف مرفوض: ' + esc((P.errors[0] || {}).why || ''), 'bad'); return; }
      var U = B.items().length && B.canUndo(); if (B.items().length && !U && !(await ask().confirm('الاستيراد يضيف بنود الملف إلى السلّة الحاليّة. متابعة؟', { title: 'استيراد' }))) return;
      var add = 0, unk = 0, fill = function () { P.items.forEach(function (i) { var r = B.add(i.barcode, i.qty, 'file'); if (r && r.unknown) { B.addUnknown(i.barcode, i.qty); unk++; } else add++; if (i.note) { var it = B.items().filter(function (x) { return x.barcode === i.barcode; })[0]; if (it) B.setNote(it.pid, i.note); } });
      var fid = P.meta.id || P.meta.basket_id; if (fid) B.setMeta({ from: fid });
      if (P.meta.name && !B.meta().name) B.setMeta({ name: P.meta.name });
      if (P.meta.purpose && F.PURPOSES[P.meta.purpose]) B.setMeta({ purpose: P.meta.purpose }); };
      if (!U || !B.withUndo('انضاف الملف فوق السلّة: ' + P.items.length + ' صنف', fill, redraw)) fill();
      syncMeta(); render();
      say('استُورد ' + P.items.length + ' صنف (' + unk + ' غير معروف)' + (P.errors.length ? ' · ' + P.errors.length + ' سطر مرفوض (أرقام الأسطر: ' + P.errors.slice(0, 8).map(function (e) { return e.row; }).join('، ') + ')' : ''), P.errors.length ? 'warn' : '');
    }
    /* (INV-F91 · سجلّ 3289 «من جهاز مستودع أضيفهم على حلب») سلّة الخزانة ⇐ بتنضاف فوق الموجود بالنقطة بفاتورة تسوية وحدة (GMTStock.rebuild).
       كلّ سلّة/ملفّ بينزل مرّة وحدة: رقمه بملاحظة الفاتورة. اللي ما نزل بيضلّ بالسلّة برقم جديد. */
    async function doStockIn(btn) {
      if (S.busy) return; if (!isAdm()) { say('للأدمن بس', 'warn'); return; }
      var items = B.items().filter(function (i) { return !i.unknown && Number(i.qty) > 0; }), unk = B.items().filter(function (i) { return i.unknown; });
      if (!items.length) { say('ما في أصناف معروفة بالسلّة', 'warn'); return; }
      if (!S.branch) { say('اختار النقطة أوّلاً (حلب · درعا …)', 'warn'); selB.focus(); return; }
      S.busy = true; var old = btn.innerHTML; btn.disabled = true; btn.textContent = '…';
      try {
        var br = S.branch, nm = branchName(br), m = B.meta(), ids = [m.id].concat(m.from || []).filter(function (x) { return /^[\w-]{4,40}$/.test(x); });
        if (!g.GMTStock || !g.GMTStock.rebuild) await new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = 'gmt-stock.js?v=20261215b3014'; s.onload = ok; s.onerror = function () { no(new Error('ما تحمّلت وحدة المخزون — تأكّد من النت')); }; doc.head.appendChild(s); });
        var dup = ids.length ? await rest('GET', 'branch_stock_transfers?to_branch=eq.' + encodeURIComponent(br) + '&or=(' + ids.map(function (x) { return 'note.like.*' + x + '*'; }).join(',') + ')&select=transfer_number,status&limit=3') : [];
        if (dup && dup.length) { say('هالسلّة نازلة من قبل على «' + esc(nm) + '» بالفاتورة ' + esc(dup.map(function (d) { return d.transfer_number; }).join(' + ')) + '. ما نزّلتها مرّة تانية.', 'bad'); return; }
        var live = {}, pids = items.map(function (i) { return i.pid; });
        for (var k = 0; k < pids.length; k += 60) (await rest('GET', 'products?id=in.(' + pids.slice(k, k + 60).map(encodeURIComponent).join(',') + ')&select=id,name,barcode,image_url,price,cost_price,' + encodeURIComponent(br)) || []).forEach(function (p) { live[String(p.id)] = p; });
        var go = items.filter(function (i) { return live[i.pid]; }), pcs = go.reduce(function (a, i) { return a + Number(i.qty); }, 0);
        if (!go.length) throw new Error('ولا صنف من السلّة موجود بالنظام');
        var had = go.filter(function (i) { return (Number(live[i.pid][br]) || 0) > 0; });
        if (!(await ask().confirm(go.length + ' صنف · ' + pcs + ' قطعة بتنزل على «' + nm + '» هلّق.' + (had.length ? '\n\nفي ' + had.length + ' صنف موجود منه أصلاً، فبيزيد فوقه:\n' + had.slice(0, 8).map(function (i) { var q = Number(live[i.pid][br]) || 0; return '• ' + live[i.pid].name + ': ' + q + ' ⇐ ' + (q + Number(i.qty)); }).join('\n') + (had.length > 8 ? '\n• و' + (had.length - 8) + ' غيرهم' : '') : '') +
          (unk.length ? '\n\n' + unk.length + ' باركود غير معروف بيضلّوا بالسلّة.' : ''), { title: '➕ تنزيل على ' + nm, okText: 'نزّلها' }))) { say('ما نزل شي', 'warn'); return; }
        if (g.GMTAuth && g.GMTAuth.ask && !(await g.GMTAuth.ask('sovereign', '🔒 تنزيل ' + pcs + ' قطعة على «' + nm + '»'))) return;
        var who = (opts.who && opts.who()) || 'الأدمن';
        var R = await g.GMTStock.rebuild({ branch: { key: br, name: nm }, mode: 'local', by: who, receivedBy: who, titleTag: 'جهاز المستودع' + (m.name ? ': ' + m.name : ''), kind: 'تنزيل سلّة من جهاز المستودع (' + ids.join(' · ') + ')',
          lines: go.map(function (i) { var p = live[i.pid]; return { product_id: String(p.id), name: p.name || '', barcode: p.barcode || '', image_url: /^https?:/.test(p.image_url || '') ? p.image_url : '', add: Number(i.qty), unit_cost: Number(p.cost_price) || 0, sale_price: Number(p.price) || 0 }; }),
          onProgress: function (i, n) { btn.textContent = 'عم نزّل ' + i + ' من ' + n + '…'; } });
        if (!R.applied && R.error) throw new Error(R.error);
        var bad = {}, doubt = []; R.failed.forEach(function (f) { if (f.unknown) doubt.push(f.name); else bad[String(f.pid || '')] = f.why; });
        var left = B.items().filter(function (i) { return i.unknown || !live[i.pid] || bad[i.pid]; });
        try { if (g.GMTAudit && g.GMTAudit.log) g.GMTAudit.log({ action: 'basket_stock_in', entity: 'branch_stock_transfers', entityName: R.numbers.join(' + '), reason: 'تنزيل سلّة على ' + nm + ' — ' + R.applied + ' صنف' + (R.failed.length ? ' · ما نزل ' + R.failed.length : '') }); } catch (_) {}
        B.clear(); if (left.length) { var sn = B.snapshot(); sn.items = left; sn.branch = br; if (m.purpose) sn.purpose = m.purpose; B.restore(sn); }
        syncMeta(); render(); var bx = $('acts'); if (bx) bx.style.display = 'none';
        say('✅ نزل ' + R.applied + ' صنف على «' + esc(nm) + '» بالفاتورة ' + esc(R.numbers.join(' + ')) + (left.length ? ' · ضلّ بالسلّة ' + left.length + ' ما نزلوا' : '') + (doubt.length ? ' · تأكّد من كمّية: ' + esc(doubt.slice(0, 5).join('، ')) : ''), left.length || doubt.length ? 'warn' : '');
        cue('success');
      } catch (e) { say('ما نزلت: ' + esc(e.message), 'bad'); }
      finally { S.busy = false; btn.disabled = false; btn.innerHTML = old; render(); }
    }
    /* جرد ⇒ stock_counts بانتظار المراجعة (نفس صيغة العدّ الدوّار) — المخزون لا يتغيّر قبل اعتماد الإدارة */
    async function doSubmit(btn, mode) {
      var SH = mode === 'shortage';   /* (seq 2121 نواقص ⇒ عجز بالمخزون): الكمّية الممسوحة = الناقصة ⇒ العدّ الفعلي = النظام − الناقصة، وبتمرّ بنفس مراجعة الجرد */
      if (S.busy) return; var items = B.items(); if (!items.length) { say('السلّة فارغة', 'warn'); return; }
      if (!S.branch) { say('اختر الفرع أوّلاً', 'warn'); return; }
      var known = items.filter(function (i) { return !i.unknown; }), unknown = items.filter(function (i) { return i.unknown; });
      if (!(await ask().confirm('إرسال ' + known.length + ' صنف' + (unknown.length ? ' + ' + unknown.length + ' باركود غير معروف' : '') + ' ' + (SH ? 'كعجز (الكمّية = الناقصة)' : 'كجرد') + ' لفرع «' + branchName(S.branch) + '» للمراجعة؟\nالمخزون لا يتغيّر قبل اعتماد الإدارة.', { title: 'إرسال الجرد' }))) return;
      S.busy = true; var old = btn.textContent; btn.disabled = true; btn.textContent = '…';
      try {
        var b = S.branch, live = {}, ids = known.map(function (i) { return i.pid; });
        for (var k = 0; k < ids.length; k += 60) {
          var r = await rest('GET', 'products?id=in.(' + ids.slice(k, k + 60).map(encodeURIComponent).join(',') + ')&select=id,name,barcode,' + encodeURIComponent(b));
          (r || []).forEach(function (p) { live[String(p.id)] = p; });
        }
        var rows = known.filter(function (i) { return live[i.pid]; }).map(function (i) {
          var p = live[i.pid], sys = Number(p[b]) || 0, act = SH ? Math.max(0, sys - (Number(i.qty) || 0)) : Number(i.qty) || 0;
          var note = SH ? 'عجز مُبلَّغ ' + (Number(i.qty) || 0) : act === sys ? '' : (act < sys ? 'نقص ' + (sys - act) : 'زيادة ' + (act - sys));
          return { id: String(p.id), name: p.name || '', barcode: p.barcode || '', counted_as: p.name || '', actual: act, sys_at: sys, system: sys, diff: act - sys, include: true, note: [note, i.note].filter(Boolean).join(' · ') };
        });
        if (!rows.length) throw new Error('لا منتجات معروفة لإرسالها');
        var sh = rows.filter(function (x) { return x.diff < 0; }).length, sp = rows.filter(function (x) { return x.diff > 0; }).length, at = new Date().toISOString();
        var who = (opts.who && opts.who()) || '', m = meta();
        var ins = await rest('POST', 'stock_counts?select=id', [{ branch_key: b, branch_name: branchName(b), counted_by: who || null, total_counted: rows.length, total_uncounted: 0,
          shortages_count: sh, surplus_count: sp, created_at: at,
          details: { status: 'submitted', source: 'device', mode: 'count', kind: SH ? 'shortage' : undefined, items: rows, live_at: at, uncounted: 0, partial: true, basket_id: m.id,
            unknown: unknown.map(function (u) { return { barcode: u.barcode, qty: u.qty }; }),
            sources: [{ label: (SH ? 'عجز بالجرد السريع «' : 'جرد سريع «') + (m.name || 'بلا اسم') + '» — ' + branchName(b) + ' — ' + (who || '—') }] } }], { Prefer: 'return=representation' });
        var id = ins && ins[0] && ins[0].id;
        try { if (g.GMTAudit && g.GMTAudit.log) g.GMTAudit.log({ action: 'device_count_submit', entity: 'stock_counts', entityId: id, entityName: 'جرد سريع ' + branchName(b), reason: rows.length + ' صنف · نقص ' + sh + ' · زيادة ' + sp + (unknown.length ? ' · غير معروف ' + unknown.length : ''), meta: { branch: b, basket: m.id } }); } catch (_) {}
        /* العدّ الأعمى الافتراضي (GMTBlind.isDefault) ⇒ الموظّف ما بيشوف كم صنف طلع ناقص/زايد */
        var hide = false;
        if (!isAdm()) { try { if (!g.GMTBlind && g.GMTLazyLib) await g.GMTLazyLib.need('blind'); hide = !!(g.GMTBlind && g.GMTBlind.isDefault && await g.GMTBlind.isDefault()); } catch (_) {} }
        say('أُرسل للمراجعة' + (id ? ' #' + id : '') + (hide ? ' — ' + rows.length + ' صنف' : ' — مطابق ' + (rows.length - sh - sp) + (sh ? ' · نقص ' + sh : '') + (sp ? ' · زيادة ' + sp : '')) + '. المخزون لم يتغيّر بعد.', '');
        cue('scan'); B.clear(); syncMeta(); render();
        /* (seq 2476 «بعد ما يسجل كل شيء عنده يسجل كل الكراتين اللي عنده») */
        if (!SH) setTimeout(async function () { if (await ask().confirm('خلص جرد البضاعة. ضلّ أغراض المحل اللي مو للبيع (كراتين فارغة · صناديق عرض · لباس · أعلام · أجهزة) بفرع «' + branchName(b) + '» — نعدّها هلّق؟', { title: '📦 الكراتين' })) countBoxes(); }, 400);
      } catch (e) { say('لم يُرسَل: ' + esc(e.message) + ' — العدّ محفوظ على الجهاز.', 'bad'); }
      finally { S.busy = false; btn.disabled = false; btn.textContent = old; }
    }


    /* (seq 2121) «لازم نشتريها» ⇒ بنود بخطّة شراء «نواقص الجرد السريع» (ما بتغيّر المخزون) — بتنضاف للموجود بدل ما تتكرّر */
    async function doShortBuy(btn) {
      if (S.busy) return; var items = B.items().filter(function (i) { return !i.unknown; });
      if (!items.length) { say('ما في أصناف معروفة بالسلّة', 'warn'); return; }
      var U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null, snap = B.snapshot(), newIds = [], more = [], newPlan = null;   /* (SH-F08) فوراً + تراجع */
      if (!U && !(await ask().confirm('إضافة ' + items.length + ' صنف لخطّة الشراء «نواقص الجرد السريع»؟\n(المخزون ما بيتغيّر — بس قائمة شراء)', { title: 'لازم نشتريها' }))) return;
      S.busy = true; var old = btn.textContent; btn.disabled = true; btn.textContent = '…';
      try {
        var who = (opts.who && opts.who()) || '', NAME = 'نواقص الجرد السريع';
        var pl = await rest('GET', 'gmt_buy_plans?name=eq.' + encodeURIComponent(NAME) + '&voided=eq.false&select=id&limit=1');
        var pid = pl && pl[0] && pl[0].id;
        if (!pid) { var np = await rest('POST', 'gmt_buy_plans?select=id', [{ name: NAME, origin: 'other', note: 'بنود من «جرد سريع — نواقص» (الكمّية = اللازم شراؤه)', created_by: who || null }], { Prefer: 'return=representation' }); pid = newPlan = np && np[0] && np[0].id; }
        if (!pid) throw new Error('تعذّر إنشاء الخطّة');
        var ids = items.map(function (i) { return i.pid; }), ex = {};
        for (var k = 0; k < ids.length; k += 60) {
          var rr = await rest('GET', 'gmt_buy_plan_items?plan_id=eq.' + pid + '&voided=eq.false&status=eq.want&product_id=in.(' + ids.slice(k, k + 60).map(encodeURIComponent).join(',') + ')&select=id,product_id,qty');
          (rr || []).forEach(function (x) { ex[String(x.product_id)] = x; });
        }
        var added = 0, merged = 0;
        for (var j = 0; j < items.length; j++) {
          var it = items[j], e = ex[String(it.pid)], nm = (S.byId[String(it.pid)] || {}).name || it.name || '';
          if (e) { await rest('PATCH', 'gmt_buy_plan_items?id=eq.' + e.id, { qty: (Number(e.qty) || 0) + (Number(it.qty) || 0), updated_at: new Date().toISOString() }, { Prefer: 'return=minimal' }); merged++; more.push({ id: e.id, by: Number(it.qty) || 0 }); }
          else { var nr = await rest('POST', 'gmt_buy_plan_items?select=id', [{ plan_id: pid, product_id: it.pid, name: nm, qty: Number(it.qty) || 1, note: it.note || null, status: 'want', batch: 1, src: 'quickcount', created_by: who || null }], { Prefer: 'return=representation' }); if (nr && nr[0]) newIds.push(nr[0].id); added++; }
        }
        say('انضافت لخطّة «' + NAME + '» — ' + added + ' جديد' + (merged ? ' · ' + merged + ' زيدت كمّيتهم' : '') + '. (من «خطط الشراء»)', '');
        cue('scan'); B.clear(); syncMeta(); render();
        if (U) U.offer('quickcount', { label: 'انضاف ' + (added + merged) + ' صنف لخطّة «' + NAME + '»', undo: async function () {
          var now = function () { return new Date().toISOString(); }, min = { Prefer: 'return=minimal' };
          while (newIds.length) { await rest('PATCH', 'gmt_buy_plan_items?id=eq.' + newIds[0], { voided: true, updated_at: now() }, min); newIds.shift(); }
          while (more.length) {   /* منطرح اللي زدناه بس — إذا حدا غيّر الكمّية بالأثناء تعديله بيضلّ */
            var q0 = await rest('GET', 'gmt_buy_plan_items?id=eq.' + more[0].id + '&select=qty');
            if (q0 && q0[0]) await rest('PATCH', 'gmt_buy_plan_items?id=eq.' + more[0].id, { qty: Math.max(0, (Number(q0[0].qty) || 0) - more[0].by), updated_at: now() }, min);
            more.shift();
          }
          if (newPlan) { var left = await rest('GET', 'gmt_buy_plan_items?plan_id=eq.' + newPlan + '&voided=eq.false&select=id&limit=1'); if (!(left || []).length) await rest('PATCH', 'gmt_buy_plans?id=eq.' + newPlan, { voided: true, voided_at: now(), voided_by: who || null }, min); }
          if (!B.items().length) B.restore(snap);
          if (selP.isConnected) { syncMeta(); render(); say('رجعت السلّة متل ما كانت.', ''); }
        } });
      } catch (e) { say('لم تنضف: ' + esc(e.message) + ' — العدّ محفوظ على الجهاز.', 'bad'); }
      finally { S.busy = false; btn.disabled = false; btn.textContent = old; }
    }

    /* بطاقة المنتج: مخزونه بكلّ فرع + «في الطريق» + روابط التفاصيل/الحركة والفواتير/التعديل (inventory.html?pid=&view=) */
    function openMoves(pid, bc, nm) {
      var go = function () { g.GMTProdMoves.open(pid, { barcode: bc || '', name: nm || '' }); if (!doc.getElementById('gmt-mm-z')) { var st = doc.createElement('style'); st.id = 'gmt-mm-z'; st.textContent = '#movement-modal{z-index:100000 !important}'; doc.head.appendChild(st); } };
      if (g.GMTProdMoves) return go();
      var sc = doc.createElement('script'); sc.src = 'gmt-prodmoves.js?v=20261215b1874'; sc.onload = go; sc.onerror = function () { toast('تعذّر تحميل «حركة المنتج»', 'error'); }; doc.head.appendChild(sc);
    }
    function openCard(it) {
      if (!isAdm()) return;
      var p = S.byId[String(it.pid)] || {}, bc = it.barcode || p.barcode || '', tr = (p.in_transit && typeof p.in_transit === 'object') ? p.in_transit : {};
      var rows = S.branches.map(function (b) {
        var q = Number(p[b.key]) || 0, t = Number(tr[b.key]) || 0;
        return '<tr><td style="padding:6px 8px">' + esc(b.name) + '</td><td style="padding:6px 8px;font-weight:900;text-align:center">' + q + '</td><td style="padding:6px 8px;text-align:center;color:' + (t ? '#b45309' : '#9aa1ad') + '">' + (t || '—') + '</td></tr>';
      }).join('');
      var extra = Object.keys(tr).filter(function (k) { return !S.branches.some(function (b) { return b.key === k; }) && Number(tr[k]); });
      var base = 'inventory.html?bc=' + encodeURIComponent(bc) + '&view=';
      var body = '<div style="font-weight:900;font-size:16px">' + esc(p.name || it.name) + '</div><div style="direction:ltr;text-align:right;color:#5b6472;font-size:13px">' + esc(bc) + '</div>' +
        '<div style="margin:10px 0;padding:8px 10px;background:#f6f7f9;border-radius:10px">في سلّتك الآن: <b>' + (Number(it.qty) || 0) + '</b>' + (it.note ? ' — ' + esc(it.note) : '') + '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="background:#f0f1f4"><th style="padding:6px 8px;text-align:right">المكان</th><th>المخزون</th><th>في الطريق</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (extra.length ? '<div style="margin-top:6px;font-size:13px;color:#b45309">في الطريق خارج الفروع: ' + extra.map(function (k) { return esc(k) + ' ' + Number(tr[k]); }).join(' · ') + '</div>' : '') +
        '<div data-qc-cust></div>' +
        '<button type="button" data-qc-moves style="width:100%;margin-top:12px;background:#0f1219;color:#fff">📜 شو انباع منه · شو انشرى وكيف · النقل والمرتجع</button>' +
        '<div class="row" style="margin-top:12px"><a href="' + base + 'det" target="_blank" rel="noopener" style="text-decoration:none"><button style="width:100%">التفاصيل</button></a>' +
        '<a href="' + base + 'mov" target="_blank" rel="noopener" style="text-decoration:none"><button style="width:100%">الحركة والفواتير</button></a>' +
        '<a href="' + base + 'edit" target="_blank" rel="noopener" style="text-decoration:none"><button style="width:100%">الإعدادات والتعديل</button></a></div>' +
        '<div style="margin-top:8px;font-size:12px;color:#5b6472">تُفتح بنافذة جديدة؛ سلّتك محفوظة ولا تضيع.</div>';
      if (g.GMTModal) {
        var M = g.GMTModal.open({ title: 'بطاقة المنتج', body: body, size: 'md', footer: [{ text: 'إغلاق', kind: 'ghost' }] });
        /* (seq 2088) حركة المنتج بنفس الصفحة: مبيع · شراء (من مين وبكم) · نقل · مرتجع · جرد — قراءة فقط */
        if (M && M.body) needCustody().then(function () { return g.GMTCustody.summary(it.pid); }).then(function (cs) { var el = M.body.querySelector('[data-qc-cust]'); if (el) el.innerHTML = g.GMTCustody.summaryHTML(cs); }).catch(function () {});
        if (M && M.body) M.body.addEventListener('click', function (e) { if (!(e.target.closest && e.target.closest('[data-qc-moves]'))) return; openMoves(String(it.pid), bc, p.name || it.name || ''); });
      }
      else toast('مكوّن النوافذ لم يُحمَّل', 'error');
    }

    /* ── تحميل الفروع والمنتجات ── */
    async function load() {
      say('جارٍ تحميل المنتجات…', 'warn');
      /* (INV-F78) الفروع والمنتجات بتنحفظ عالجهاز ⇒ المسح بيمشي بلا إنترنت (الإرسال بدّه نت لأنه بيقارن برصيد اللحظة) */
      var LK = 'gmt_qc_cache_v1', kept = null, cols;
      try { cols = await rest('GET', 'inv_columns?select=key_name,display_name,is_branch,include_in_total&order=sort_order.asc'); }
      catch (e) { try { kept = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (_) {} if (!kept) throw e; cols = kept.cols; }
      S.branches = (cols || []).filter(function (c) { return c.is_branch && !(g.GMTTransit && g.GMTTransit.is && g.GMTTransit.is(c.key_name)) && !/^(germany|china)$/i.test(c.key_name); }).map(function (c) { return { key: c.key_name, name: c.display_name || c.key_name }; });
      selB.innerHTML = '<option value="">— الفرع —</option>' + S.branches.map(function (b) { return '<option value="' + esc(b.key) + '">' + esc(b.name) + '</option>'; }).join('');
      var keys = S.branches.map(function (b) { return b.key; });
      S.products = kept ? kept.products : await pageAll('products?select=' + ['id', 'name', 'barcode', 'in_transit'].concat(keys).map(encodeURIComponent).join(',') + '&order=id.asc');
      if (!kept) { try { localStorage.setItem(LK, JSON.stringify({ cols: cols, products: S.products })); } catch (_) {} }
      S.products.forEach(function (p) { S.byId[String(p.id)] = p; });
      B.setProducts(S.products.map(function (p) { return { id: p.id, name: p.name, barcode: p.barcode }; }));
      var m = B.meta(); if (!m.branch && !S.branch) { try { var lb = localStorage.getItem('gmt_qc_branch'); if (lb && keys.indexOf(lb) >= 0) S.branch = lb; } catch (_) {} }
      if (m.branch && keys.indexOf(m.branch) >= 0) S.branch = m.branch;
      selB.value = S.branch || ''; if (S.branch) B.setMeta({ branch: S.branch });
      selB.addEventListener('change', function () { try { localStorage.setItem('gmt_qc_branch', this.value); } catch (_) {} });
      syncMeta(); render(); say(S.products.length + ' منتج جاهز للمسح' + (kept ? ' — من الجهاز (بلا إنترنت): الإرسال والمقارنة لمّا يرجع النت' : ''), kept ? 'warn' : '');
      B.listen({ onScan: function (r, code) { /* ضربة سكانر خارج الحقول ⇒ نفس المسار */ if (r && r.unknown) B.addUnknown(code, 1); S.last = code; showLast(r && r.unknown ? B.addUnknown(code, 0) && { ok: true, unknown: true, qty: 1 } : r, code); cue(r && r.ok ? 'scan' : 'error'); render(); } });
      try { $('code').focus(); } catch (_) {}
    }
    load().catch(function (e) { say('تعذّر التحميل: ' + esc(e.message), 'bad'); });
    return { scan: scan, render: render, state: S, reload: load };
  }
  g.GMTQuickCount = { mount: mount };
})(window);
