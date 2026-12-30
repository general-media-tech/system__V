/* ═════════════════════════════════════════════════════════════════
   gmt-serial-stock.js — أرقام أجهزة المخزون: «أجهزة بلا أرقام» (n من m) · إضافة رقم · النواقص · الكلفة الفعلية للقطعة
   (INV-F40c · F39e · F41a · F41b · نواقص القطعة بند ٤/١٥/١٦/١٩ من دراسة INV-IMEI · المالك seq 2173–2183)

   الواجهة (بتحمّل gmt-serial / gmt-serial-entry / gmt-serial-receive / gmt-ask لحالها إذا مو موجودين):
     GMTSerialStock.addFor(productId, branchKey, { first, onDone })   نافذة إضافة الأرقام (كتابة · لصق · ماسح · كاميرا · صورة ملصق)
     GMTSerialStock.mountNeed(el, { pending })     قائمة «أجهزة بالمخزون بلا أرقام» لكلّ منتج وفرع
     GMTSerialStock.mountMissing(el, { onOpen })   فلتر «ناقصها شي»
     GMTSerialStock.mountProduct(el, product)      قطع منتج واحد وأرقامها (بعد مسح باركودنا أو باركود الشركة)
     GMTSerialStock.mountCard(el, serialRow, { onChange })  نواقص الجهاز + كلفته الفعلية وتاريخ شرائه (الكلفة للأدمن بس)
     GMTSerialStock.linkBatch(product, codes) · inPurchase(code)   ربط دفعة أرقام بفاتورة شرائها · رقم بفاتورة لسّا ما وصلت (أدمن)
     GMTSerialStock.saleCost(el, invoiceItems)     (أدمن) متوسط كلفة القطع المباعة مقابل الكلفة المسجّلة بالفاتورة — عرض فقط
   القواعد:
     • ما بيلمس كمّيات المخزون ولا كلفة المنتج ولا الربح — سجلّ gmt_serials بس (وpurchase_cost تبع القطعة).
     • بلا حذف: رقم غلط ⇒ «ملغى» بسبب · كلّ تغيير حدث بتاريخ الجهاز + سطر بسجلّ التدقيق.
     • الموظّف: نقطته بس وبلا أيّ كلفة (العمود ما بينطلب من القاعدة أصلاً) · الأدمن: كلّ شي.
     • أجهزة = منتج مفعَّل رقمه (serial_req) أو تصنيفه كاميرا/درون (GMTSerial.isDevice). «اللي بالطريق» أرقامه من فاتورة الشراء.
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSerialStock) return;
  var doc = g.document, TRANSIT = { germany: 1, china: 1 };
  var KINDS = ['كرتونة', 'جلدة فيو فايندر', 'مراوح', 'شاحن', 'كيبل', 'بطارية', 'وصلات', 'حقيبة', 'ستاند/قطع'];   /* نفس MISS_KINDS بفاتورة الشراء */
  var DEPS = [['GMTSerial', 'gmt-serial.js?v=20261215b2647'], ['GMTSerialEntry', 'gmt-serial-entry.js?v=20261215b2737'], ['GMTSerialReceive', 'gmt-serial-receive.js?v=20261215b785'], ['GMTAsk', 'gmt-ask.js?v=20261215b2469']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(t, k) { var f = g.toast || g.showToast; if (f) return f(t, k || 'ok'); try { var d = doc.createElement('div'); d.textContent = t; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);max-width:92vw;z-index:2147483000;background:' + (k === 'err' ? '#b91c1c' : '#0f1219') + ';color:#fff;border-radius:12px;padding:10px 16px;font:800 13px/1.6 inherit;font-family:inherit'; doc.body.appendChild(d); setTimeout(function () { d.remove(); }, 3800); } catch (_) {} }
  function admin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function sess() { try { return JSON.parse(localStorage.getItem('gmt_session') || 'null') || {}; } catch (_) { return {}; } }
  function who() { try { return (admin() && g.GMTRole.name && g.GMTRole.name()) || localStorage.getItem('gmt_operator_name') || sess().display_name || sess().username || ''; } catch (_) { return ''; } }
  function canBranch(b) { return admin() || (!!sess().branch_key && String(sess().branch_key) === String(b)); }
  function money(n) { return (Math.round(Number(n) * 100) / 100).toFixed(2) + '$'; }
  function day(v) { return v ? String(v).slice(0, 10) : ''; }
  function load1(d) { return new Promise(function (res, rej) { if (g[d[0]]) return res(); var s = doc.createElement('script'); s.src = d[1]; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل وحدة الأرقام — تأكّد من النت')); }; doc.head.appendChild(s); }); }
  function deps() { return Promise.all(DEPS.map(load1)); }
  async function api(method, path, body, prefer) {
    var M = (g.GMT_DB && g.GMT_DB.MAIN) || { url: g.SB, key: g.KEY };
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, cache: 'no-store', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: prefer || 'return=minimal' }, body: body == null ? undefined : JSON.stringify(body) });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} var e = new Error(r.status === 409 || /23505/.test(t) ? 'رقم منهم انسجّل قبل لحظة من جهاز تاني — حدّث وجرّب' : 'HTTP ' + r.status); e.status = r.status; throw e; }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  async function pages(path) { var out = [], n = 1000; for (var k = 0; k < 20; k++) { var r = (await api('GET', path + '&limit=' + n + '&offset=' + k * n)) || []; out = out.concat(r); if (r.length < n) break; } return out; }
  /* كلّ تغيير ⇒ سجلّ التدقيق (GMTAudit إن كانت محمّلة، وإلّا نفس الجدول مباشرةً — صفحة «سجلّ الأجهزة» خفيفة وما بتحمّل gmt-staff) */
  function audit(e) {
    e = Object.assign({ entity: 'gmt_serials', sovereign: false }, e);
    try {
      if (e.entity === 'products' && g.GMTOpLog) return;   /* gmt-oplog بيسجّل تعديل المنتج لحاله من طبقة الشبكة */
      if (g.GMTAudit && g.GMTAudit.log) return g.GMTAudit.log(e);
      if (g.GMTOpLog && g.GMTOpLog.log) return g.GMTOpLog.log(e);
    } catch (_) {}
  }
  function hist(s) { var h = s && s.history; if (typeof h === 'string') { try { h = JSON.parse(h); } catch (_) { h = []; } } return Array.isArray(h) ? h : []; }

  /* ── النواقص: عمود missing نصّي ⇒ منخزّن فيه [{k,n}] (نفس شكل نواقص سطر الشراء) · ومنقرا نصّ حرّ قديم «كرتونة · شاحن» ── */
  function parseMissing(v) {
    if (v == null || v === '') return [];
    var a = v; if (typeof v === 'string') { try { a = JSON.parse(v); } catch (_) { a = v.split(/[·,،|\n]+/); } }
    if (!Array.isArray(a)) a = [a];
    return a.map(function (x) { return x && typeof x === 'object' ? { k: String(x.k || '').trim(), n: Math.max(1, Number(x.n) || 1) } : { k: String(x == null ? '' : x).trim(), n: 1 }; }).filter(function (x) { return x.k; });
  }
  function fmtMissing(v) { return parseMissing(v).map(function (x) { return x.k + (x.n > 1 ? ' ×' + x.n : ''); }).join(' · '); }

  /* ── البيانات ── */
  var SCOLS = 'id,code,kind,product_id,product_name,status,branch_key,missing,notes,purchase_ref';
  async function branches() {
    var r = (await api('GET', 'inv_columns?select=key_name,display_name,is_branch,sort_order&order=sort_order.asc').catch(function () { return []; })) || [];
    return r.filter(function (c) { return c.key_name && !TRANSIT[c.key_name]; }).map(function (c) { return { key: c.key_name, name: c.display_name || c.key_name }; });
  }
  async function data() {
    var br = await branches(), cols = 'id,name,barcode,maker_barcode,image_url,category,serial_req' + br.map(function (b) { return ',' + b.key; }).join('');
    var a = await Promise.all([pages('products?select=' + cols + '&order=name.asc,id.asc'), pages('gmt_serials?status=in.(in_stock,returned)&select=' + SCOLS + '&order=created_at.asc,id.asc')]);
    return { branches: br, products: a[0], serials: a[1] };
  }
  function isDev(p) { var S = g.GMTSerial; return !!(S && (S.need(p) || (S.isDevice && S.isDevice(p)))); }
  /* n من m لكلّ منتج وفرع: m = رصيد الفرع · n = أرقام القطع الموجودة فيه (بالمخزون أو مرتجعة) — نقيّة بلا شبكة */
  function coverage(D) {
    var by = {}; (D.serials || []).forEach(function (s) { var k = s.product_id + '|' + (s.branch_key || ''); (by[k] = by[k] || []).push(s); });
    var out = [];
    (D.products || []).forEach(function (p) {
      if (!isDev(p)) return;
      var rows = (D.branches || []).map(function (b) { var m = Math.max(0, Number(p[b.key]) || 0), l = by[p.id + '|' + b.key] || []; return { branch: b.key, name: b.name, m: m, n: l.length, left: Math.max(0, m - l.length), list: l }; }).filter(function (r) { return r.m > 0 || r.n > 0; });
      if (rows.length) out.push({ p: p, need: g.GMTSerial.need(p), rows: rows, m: rows.reduce(function (t, r) { return t + r.m; }, 0), n: rows.reduce(function (t, r) { return t + r.n; }, 0), left: rows.reduce(function (t, r) { return t + r.left; }, 0) });
    });
    return out;
  }

  /* ── إضافة رقم ── */
  async function addFor(pid, branch, o) {
    o = o || {}; await deps();
    if (!canBranch(branch)) { say('🔒 بتقدر تضيف أرقام أجهزة نقطتك بس', 'err'); return null; }
    var p, reg, bn = branch;
    try {
      p = ((await api('GET', 'products?id=eq.' + encodeURIComponent(pid) + '&select=*')) || [])[0];
      reg = (await api('GET', 'gmt_serials?product_id=eq.' + encodeURIComponent(pid) + '&branch_key=eq.' + encodeURIComponent(branch) + '&status=in.(in_stock,returned)&select=id&limit=2000')) || [];
      bn = ((await branches()).filter(function (b) { return b.key === branch; })[0] || {}).name || branch;
    } catch (e) { say('تعذّر قراءة المنتج: ' + e.message, 'err'); return null; }
    if (!p) { say('المنتج مو موجود', 'err'); return null; }
    var m = Math.max(0, Number(p[branch]) || 0), left = m - reg.length;
    if (left <= 0) { await g.GMTAsk.alert(m ? 'كلّ القطع إلها أرقام: ' + reg.length + ' من ' + m + ' بـ' + bn + '.\nإذا رقم منهم غلط، الغيه من بطاقته أوّل.' : 'رصيد «' + p.name + '» بـ' + bn + ' صفر — ما في قطعة نحطّلها رقم.', { title: '🔢 إضافة رقم' }); return null; }
    var need = g.GMTSerial.need(p);
    return g.GMTSerialEntry.open({
      name: p.name, qty: left, need: need, z: 99500, first: o.first, title: '➕ إضافة رقم', okText: '💾 سجّل الأرقام', note: '🏪 ' + bn + ' — مسجَّل ' + reg.length + ' من ' + m + ' · الباقي ' + left,
      check: async function (code) {
        var x = ((await api('GET', 'gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=neq.void&select=status,product_id,product_name,branch_key,sale_inv_number&limit=1')) || [])[0];
        if (!x) return { ok: true };
        if (x.status === 'sold') return { ok: false, why: 'هالرقم مبيع' + (x.sale_inv_number ? ' بالفاتورة ' + x.sale_inv_number : '') };
        if (String(x.product_id) !== String(pid)) return { ok: false, why: 'مسجَّل لمنتج ثاني: ' + (x.product_name || '') };
        return { ok: false, why: 'مسجَّل من قبل' + (x.branch_key && x.branch_key !== branch ? ' بفرع ثاني — غيّر فرعه من بطاقته' : '') };
      },
      /* باركود الشركة (EAN/UPC): بيأكّد إنّها علبة هالمنتج · والأدمن بيقدر يحفظه للمنتج من هون */
      onMaker: async function (code, msg) {
        var cur = String(p.maker_barcode || '').trim();
        if (cur && cur === code) return msg('✅ باركود الشركة مطابق لهالمنتج — هلّق امسح رقم القطعة (S/N أو IMEI)', '#15803d');
        if (cur) return msg('⚠️ باركود الشركة مختلف عن المسجَّل لهالمنتج — تأكّد إنّها نفس القطعة', '#b45309');
        if (!admin()) return;
        var oth = ((await api('GET', 'products?maker_barcode=eq.' + encodeURIComponent(code) + '&select=id,name&limit=1')) || [])[0];
        if (oth) return msg('⚠️ هالباركود مسجَّل لمنتج ثاني: ' + oth.name, '#b45309');
        var U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null, was = p.maker_barcode;   /* (SH-F08) فوراً + تراجع */
        if (!U && !(await g.GMTAsk.confirm('«' + code + '» باركود الشركة (واحد لكلّ علب هالموديل).\nأحفظه لـ«' + p.name + '»؟ بعدها مسحه بيعرف المنتج لحاله.', { title: '🏭 باركود الشركة', okText: 'احفظه' }))) return;
        await api('PATCH', 'products?id=eq.' + encodeURIComponent(pid), { maker_barcode: code });
        audit({ action: 'product_edit', entity: 'products', entityId: pid, entityName: p.name, field: 'maker_barcode', oldValue: '', newValue: code });
        p.maker_barcode = code; msg('✅ انحفظ باركود الشركة — هلّق امسح رقم القطعة', '#15803d');
        if (U) U.offer('serial-stock', { label: 'انحفظ ' + code + ' باركود الشركة لـ«' + p.name + '»', undo: async function () {
          var r = await api('PATCH', 'products?id=eq.' + encodeURIComponent(pid) + '&maker_barcode=eq.' + encodeURIComponent(code), { maker_barcode: was || null }, 'return=representation');
          if (!r || !r.length) throw new Error('باركود الشركة تغيّر بالأثناء — ما غيّرت شي');
          audit({ action: 'product_edit', entity: 'products', entityId: pid, entityName: p.name, field: 'maker_barcode', oldValue: code, newValue: was || '' });
          p.maker_barcode = was;
        } });
      },
      onSave: async function (list) {
        if (!list.length) throw new Error('ما في أرقام للحفظ');
        var now = new Date().toISOString(), by = who();
        await api('POST', 'gmt_serials', list.map(function (x) { return { code: x.code, kind: x.kind, product_id: p.id, product_name: p.name, status: 'in_stock', branch_key: branch, created_by: by, history: [{ at: now, ev: 'registered', by: by, ref: bn }] }; }));
        audit({ action: 'serial_add', entityId: p.id, entityName: p.name, newValue: list.length + ' رقم · ' + bn });
        say('🔢 تسجّل ' + list.length + ' رقم — ' + (reg.length + list.length) + ' من ' + m); if (o.onDone) try { o.onDone(list); } catch (_) {}
        if (admin()) setTimeout(function () { linkBatch(p, list.map(function (x) { return x.code; })).then(function (n) { if (n && o.onDone) o.onDone(list); }).catch(function (e) { say('الأرقام محفوظة، بس ما انربطت بالفاتورة: ' + e.message, 'err'); }); }, 350);   /* (PUR-F72) */
      }
    });
  }

  /* ── تفعيل زرّ الرقم بنقطة البيع (أدمن) — اختياري دايماً: المالك seq 2296 + 2384 «مافي شي ممنوع» ── */
  async function enable(items) {
    if (!admin() || !items.length) return false;
    var k = await g.GMTAsk.choose((items.length === 1 ? '«' + items[0].name + '»' : items.length + ' منتج') + ': نقطة البيع بتعرض زرّ «🔢 الرقم» لهالجهاز، والرقم بيروح للفاتورة والكفالة. اختياري — البيع بيمشي بلاه.\nشو نوع الرقم؟', { title: '🔔 زرّ الرقم عند البيع', choices: [{ k: 'serial', t: 'رقم تسلسلي S/N (كاميرات · درونات)', pri: 1 }, { k: 'imei', t: 'IMEI (هواتف)' }, { k: 'both', t: 'أيّ واحد منهم' }] });
    if (!k) return false;
    for (var i = 0; i < items.length; i++) { await api('PATCH', 'products?id=eq.' + encodeURIComponent(items[i].id), { serial_req: k }); audit({ action: 'product_edit', entity: 'products', entityId: items[i].id, entityName: items[i].name, field: 'serial_req', oldValue: items[i].serial_req || '', newValue: k }); items[i].serial_req = k; }
    say('🔔 طلع زرّ الرقم لـ' + items.length + ' منتج'); return true;
  }

  /* ── الستايل ── */
  function css() {
    if (doc.getElementById('gss-css')) return; var s = doc.createElement('style'); s.id = 'gss-css';
    s.textContent = '.gss{font-family:inherit;color:#0f1219}.gss *{box-sizing:border-box}.gss-b{border:1.5px solid #d5dae2;background:#fff;color:#0f1219;border-radius:10px;padding:7px 11px;font:800 12.5px/1.4 inherit;font-family:inherit;cursor:pointer;min-height:36px;text-decoration:none;display:inline-flex;align-items:center;gap:4px}.gss-b.k{background:#D5001C;border-color:#D5001C;color:#fff}.gss-b.on{background:#0f1219;border-color:#0f1219;color:#fff}' +
      '.gss-c{background:#fff;border:1px solid #e3e7ed;border-radius:14px;padding:10px 12px;margin-bottom:8px}.gss-h{display:flex;gap:10px;align-items:center}.gss-h img,.gss-h i{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#f4f6f9;flex:none;display:grid;place-items:center;font-style:normal;font-size:20px}.gss-n{flex:1;min-width:0;font-weight:900;font-size:13.5px;line-height:1.5;overflow-wrap:anywhere}' +
      '.gss-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px dashed #e3e7ed;margin-top:8px;padding-top:8px;font-size:12.5px;font-weight:800}.gss-r .g{flex:1;min-width:130px}.gss-r[data-gss-cost] .g{min-width:min(100%,250px)}.gss-p{display:inline-block;border-radius:99px;padding:2px 10px;font-size:11.5px;font-weight:900}.gss-p.w{background:#fff1f2;color:#9f1239}.gss-p.o{background:#ecfdf5;color:#047857}.gss-p.y{background:#fffbeb;color:#92400e}' +
      '.gss-bar{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 10px}.gss-bar input,.gss-bar select{border:1.5px solid #d5dae2;border-radius:10px;padding:8px 10px;font:inherit;font-size:13.5px;background:#fff;min-width:0}.gss-bar input{flex:1 1 170px}.gss-sum{background:#0f1219;color:#fff;border-radius:14px;padding:10px 14px;margin-bottom:10px;font-size:13px;font-weight:800;line-height:1.8}.gss-sum b{font-size:18px}.gss-m{color:#64748b;font-size:12px;font-weight:700}.gss-l{width:100%;display:grid;gap:5px}.gss-l a{border:1px solid #e3e7ed;border-radius:9px;padding:6px 9px;color:#0f1219;text-decoration:none;font-size:12.5px;font-weight:800;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.gss-l a span{overflow-wrap:anywhere}';
    doc.head.appendChild(s);
  }
  function empty(t) { return '<div class="gss-c" style="text-align:center;color:#64748b;font-weight:800;padding:22px 10px">' + t + '</div>'; }
  function devLink(code) { return 'سجل_الأجهزة.html?q=' + encodeURIComponent(code); }
  function listHtml(list) { return '<div class="gss-l">' + list.map(function (s) { var ms = fmtMissing(s.missing); return '<a data-gwn-off data-gss-dev="' + esc(s.code) + '" href="' + devLink(s.code) + '"><span dir="ltr">' + esc(s.code) + '</span><span style="font-size:11px">' + (s.status === 'returned' ? '<span class="gss-p y">مرتجع</span> ' : '') + (ms ? '<span class="gss-p y">🧩 ناقصها: ' + esc(ms) + '</span> ' : '') + (admin() ? (s.purchase_ref ? '<span class="gss-p o" data-gss-ref>🧾 ' + esc(s.purchase_ref) + '</span>' : '<span class="gss-p w" data-gss-ref>بلا فاتورة شراء</span>') : '') + '</span></a>'; }).join('') + '</div>'; }
  function rowHtml(x, r, openKey) {
    var k = x.p.id + '|' + r.branch, st = r.n > r.m ? '<span class="gss-p y">⚠️ أرقام أكتر من الرصيد</span>' : r.left ? '<span class="gss-p w">الباقي ' + r.left + ' بلا رقم</span>' : '<span class="gss-p o">✅ مكتملة</span>';
    return '<div class="gss-r" data-gss-row="' + esc(k) + '"><span class="g">🏪 ' + esc(r.name) + ': <b data-gss-n>' + r.n + ' من ' + r.m + '</b> ' + st + '</span>' +
      (r.n ? '<button type="button" class="gss-b" data-gss-list="' + esc(k) + '">🔍 الأرقام</button>' : '') + (r.left && canBranch(r.branch) ? '<button type="button" class="gss-b k" data-gss-add="' + esc(k) + '">➕ إضافة رقم</button>' : '') + (openKey === k ? listHtml(r.list) : '') + '</div>';
  }
  function prodHtml(x, openKey) {
    var p = x.p;
    return '<div class="gss-c" data-gss-prod="' + esc(p.id) + '"><div class="gss-h">' + (p.image_url ? '<img loading="lazy" alt="" src="' + esc(p.image_url) + '" onerror="this.style.visibility=\'hidden\'">' : '<i>📷</i>') + '<div class="gss-n">' + esc(p.name) + '<div class="gss-m" dir="ltr" style="text-align:right">' + esc(p.barcode || '') + '</div></div></div>' +
      x.rows.map(function (r) { return rowHtml(x, r, openKey); }).join('') +
      (!x.need ? '<div class="gss-r"><span class="g gss-m">🔕 ما في زرّ رقم لهالجهاز بنقطة البيع — إذا انباع بيضلّ رقمه «بالمخزون»</span>' + (admin() ? '<button type="button" class="gss-b" data-gss-enable="' + esc(p.id) + '">🔔 اعرض الزرّ</button>' : '') + '</div>' : '') + '</div>';
  }

  /* ── «أجهزة بالمخزون بلا أرقام» ── */
  async function mountNeed(el, o) {
    o = o || {}; css(); await deps(); var D = null, f = { q: '', b: admin() ? '' : String(sess().branch_key || ''), all: false }, openKey = '';
    el.innerHTML = '<div class="gss">' + empty('جارٍ حساب الأجهزة…') + '</div>'; var root = el.firstChild;
    async function reload() { try { D = await data(); paint(); } catch (e) { root.innerHTML = empty('تعذّر التحميل: ' + esc(e.message) + '<br><button type="button" class="gss-b" data-gss-reload style="margin-top:8px">↻ حاول مرّة تانية</button>'); } }
    function view() {
      var q = f.q.trim().toLowerCase();
      return coverage({ products: D.products, serials: D.serials, branches: D.branches.filter(function (b) { return !f.b || b.key === f.b; }) }).filter(function (x) { return (f.all || x.left > 0) && (!q || [x.p.name, x.p.barcode, x.p.maker_barcode].join(' ').toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return b.left - a.left || String(a.p.name).localeCompare(String(b.p.name), 'ar'); });
    }
    function paint() {
      var A = coverage({ products: D.products, serials: D.serials, branches: D.branches.filter(function (b) { return !f.b || b.key === f.b; }) }), t = A.reduce(function (s, x) { s.m += x.m; s.n += Math.min(x.n, x.m); s.l += x.left; if (x.left) s.p++; return s; }, { m: 0, n: 0, l: 0, p: 0 });
      var off = A.filter(function (x) { return !x.need; });
      root.innerHTML = (o.pending ? '<div class="gss-c" style="border-color:#fcd34d;background:#fffbeb;font-size:13px;font-weight:800" data-gss-pending>🔢 الرقم <span dir="ltr">' + esc(o.pending) + '</span> جاهز — اضغط «➕ إضافة رقم» جنب جهازه وفرعه.</div>' : '') +
        '<div class="gss-sum" data-gss-sum>🔢 مسجَّل <b>' + t.n + '</b> من <b>' + t.m + '</b> جهاز بالمخزون<br>' + (t.l ? '⏳ الباقي ' + t.l + ' قطعة بلا رقم بـ' + t.p + ' منتج' : t.m ? '✅ كلّ الأجهزة إلها أرقام' : 'ما في أجهزة بالمخزون هون') + '</div>' +
        '<div class="gss-bar"><input type="search" data-gss-q placeholder="ابحث باسم المنتج أو باركوده" value="' + esc(f.q) + '">' + (admin() ? '<select data-gss-b aria-label="الفرع"><option value="">كلّ الفروع</option>' + D.branches.map(function (b) { return '<option value="' + esc(b.key) + '"' + (f.b === b.key ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select>' : '') +
        '<button type="button" class="gss-b' + (f.all ? '' : ' on') + '" data-gss-all="0">الناقصة بس</button><button type="button" class="gss-b' + (f.all ? ' on' : '') + '" data-gss-all="1">كلّ الأجهزة</button></div>' +
        (admin() && off.length > 1 ? '<div class="gss-c gss-m">🔕 ' + off.length + ' جهاز بلا زرّ رقم بنقطة البيع. <button type="button" class="gss-b" data-gss-enable-all>🔔 فعّلهم كلّهم (' + off.length + ')</button></div>' : '') + '<div data-gss-items></div><div class="gss-m" style="text-align:center;padding:6px">البضاعة اللي بالطريق أرقامها بتنكتب بفاتورة الشراء (زرّ «🔢 أرقام» جنب البند) وبتنسجّل لمّا توصل.</div>';
      items();
    }
    function items() { var V = view(); root.querySelector('[data-gss-items]').innerHTML = V.length ? V.map(function (x) { return prodHtml(x, openKey); }).join('') : empty(f.q ? 'ما في جهاز بهالاسم' : f.all ? 'ما في أجهزة بالمخزون' : '✅ ما في أجهزة بلا أرقام هون'); }
    root.addEventListener('input', function (e) { if (e.target.matches('[data-gss-q]')) { f.q = e.target.value; items(); } });
    root.addEventListener('change', function (e) { if (e.target.matches('[data-gss-b]')) { f.b = e.target.value; paint(); } });
    root.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-gss-reload')) return reload();
      if (t.dataset.gssAll) { f.all = t.dataset.gssAll === '1'; return paint(); }
      if (t.dataset.gssList) { openKey = openKey === t.dataset.gssList ? '' : t.dataset.gssList; return items(); }
      if (t.dataset.gssAdd) { var k = t.dataset.gssAdd.split('|'); return addFor(k[0], k[1], { first: o.pending, onDone: function () { o.pending = ''; reload(); } }); }
      if (t.dataset.gssEnable || t.hasAttribute('data-gss-enable-all')) { var ps = t.dataset.gssEnable ? D.products.filter(function (p) { return String(p.id) === t.dataset.gssEnable; }) : coverage({ products: D.products, serials: D.serials, branches: D.branches.filter(function (b) { return !f.b || b.key === f.b; }) }).filter(function (x) { return !x.need; }).map(function (x) { return x.p; }); try { await enable(ps); } catch (err) { say('تعذّر التفعيل: ' + err.message, 'err'); } paint(); }
    });
    await reload(); return { reload: reload };
  }

  /* ── منتج واحد: قطعه وأرقامها (مسح باركودنا أو باركود الشركة بسجلّ الأجهزة) ── */
  async function mountProduct(el, pid) {
    css(); await deps(); el.innerHTML = '<div class="gss"></div>'; var root = el.firstChild;
    async function paint() {
      var D = await data(), p = D.products.filter(function (x) { return String(x.id) === String(pid); })[0]; if (!p) return;
      var x = coverage({ products: [Object.assign({}, p, { serial_req: p.serial_req || 'both' })], serials: D.serials, branches: admin() ? D.branches : D.branches.filter(function (b) { return canBranch(b.key); }) })[0];
      if (!x) { root.innerHTML = empty('📦 ' + esc(p.name) + '<br>ما في منه قطع بالمخزون.'); return; }
      x.p = p; x.need = g.GMTSerial.need(p); root.innerHTML = prodHtml(x, ''); x.rows.forEach(function (r) { if (!r.list.length) return; var h = root.querySelector('[data-gss-row="' + p.id + '|' + r.branch + '"]'); h.insertAdjacentHTML('beforeend', listHtml(r.list)); var b = h.querySelector('[data-gss-list]'); if (b) b.remove(); });
      root.__p = p;
    }
    root.addEventListener('click', async function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.gssAdd) { var k = t.dataset.gssAdd.split('|'); addFor(k[0], k[1], { onDone: paint }); } else if (t.dataset.gssEnable) { if (await enable([root.__p])) paint(); } });
    await paint();
  }
  /* باركود ⇒ منتجات (باركودنا أو باركود الشركة) */
  async function findProducts(code) {
    code = String(code || '').trim(); if (!/^[\w\-.]{4,40}$/.test(code)) return [];
    var c = encodeURIComponent('"' + code + '"'); return (await api('GET', 'products?or=(barcode.eq.' + c + ',maker_barcode.eq.' + c + ')&select=id,name,serial_req,category&limit=6')) || [];
  }

  /* ── محرّر النواقص ── */
  function editMissing(o) {
    var st = parseMissing(o.current), old = doc.getElementById('gss-miss'); if (old) old.remove();
    css(); var w = doc.createElement('div'); w.id = 'gss-miss'; w.setAttribute('data-gmt-modal', ''); w.className = 'gss';
    w.style.cssText = 'position:fixed;inset:0;z-index:99500;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px;direction:rtl';
    var close = function () { w.remove(); doc.removeEventListener('keydown', kd, true); }, kd = function (e) { if (e.key === 'Escape' && !doc.querySelector('.gmtask-ov')) { e.stopPropagation(); close(); } };
    w._gmtClose = close; doc.addEventListener('keydown', kd, true);
    function paint() {
      w.innerHTML = '<div role="dialog" aria-label="نواقص الجهاز" style="background:#fff;border-radius:20px;width:100%;max-width:440px;max-height:88vh;overflow:auto;padding:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:14px;overflow-wrap:anywhere">🧩 شو ناقص هالقطعة؟<div class="gss-m">' + esc(o.name || '') + '</div></b><button type="button" class="gss-b" data-x aria-label="إغلاق">✕</button></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0">' + KINDS.filter(function (k) { return !st.some(function (x) { return x.k === k; }); }).map(function (k) { return '<button type="button" class="gss-b" data-add="' + esc(k) + '">+ ' + esc(k) + '</button>'; }).join('') + '<button type="button" class="gss-b" data-other style="border-style:dashed">+ غير ذلك…</button></div>' +
        (st.length ? st.map(function (x, i) { return '<div data-miss-row style="display:flex;align-items:center;gap:8px;border:1.5px solid #fed7aa;background:#fff7ed;border-radius:12px;padding:6px 10px;margin-bottom:6px;font-weight:900;font-size:13px;color:#9a3412"><span style="flex:1">' + esc(x.k) + (x.n > 1 ? ' ×' + x.n : '') + '</span><button type="button" class="gss-b" data-del="' + i + '" aria-label="شيل">✕</button></div>'; }).join('') : '<div class="gss-m" style="text-align:center;padding:10px">✅ القطعة كاملة — ما ناقصها شي</div>') +
        '<button type="button" class="gss-b k" data-ok style="width:100%;justify-content:center;margin-top:8px;padding:11px">💾 حفظ</button></div>';
    }
    w.addEventListener('click', async function (e) {
      if (e.target === w) return close(); var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-x')) return close();
      if (t.dataset.add) { st.push({ k: t.dataset.add, n: 1 }); return paint(); }
      if (t.dataset.del != null) { st.splice(Number(t.dataset.del), 1); return paint(); }
      if (t.hasAttribute('data-other')) { var v = await g.GMTAsk.prompt('شو الناقص؟', { title: '🧩 ناقص آخر' }); v = String(v || '').trim().slice(0, 40); if (v && !st.some(function (x) { return x.k === v; })) st.push({ k: v, n: 1 }); return paint(); }
      if (t.hasAttribute('data-ok')) { t.disabled = true; try { await o.onSave(st); close(); } catch (err) { t.disabled = false; say('ما انحفظ: ' + err.message, 'err'); } }
    });
    paint(); doc.body.appendChild(w);
  }

  /* تعديل سجلّ جهاز: بنقرا آخر نسخة من تاريخه ومنضيف الحدث (ما منمحي أحداث انكتبت من جهاز تاني) */
  async function patchDev(s, patch, ev, au, onlyStatus) {
    var cur = ((await api('GET', 'gmt_serials?id=eq.' + encodeURIComponent(s.id) + '&select=id,status,history')) || [])[0]; if (!cur) throw new Error('السجلّ مو موجود');
    if (onlyStatus && onlyStatus.indexOf(cur.status) < 0) throw new Error('حالة الجهاز تغيّرت — حدّث الصفحة');
    var r = await api('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(s.id) + '&status=eq.' + encodeURIComponent(cur.status), Object.assign({}, patch, { history: hist(cur).concat([Object.assign({ at: new Date().toISOString(), by: who() }, ev)]) }), 'return=representation');
    if (!Array.isArray(r) || !r.length) throw new Error('ما انحفظ — حدّث الصفحة وجرّب');
    Object.assign(s, patch, { history: r[0].history }); audit(Object.assign({ entityId: s.id, entityName: (s.product_name || '') + ' · ' + s.code }, au)); return s;
  }

  /* ── «ناقصها شي» ── */
  async function mountMissing(el, o) {
    o = o || {}; css(); await deps(); var L = [], br = {}, kind = ''; el.innerHTML = '<div class="gss">' + empty('جارٍ التحميل…') + '</div>'; var root = el.firstChild;
    async function reload() {
      try {
        var mine = admin() ? '' : '&branch_key=eq.' + encodeURIComponent(sess().branch_key || '-');
        var a = await Promise.all([branches(), pages('gmt_serials?missing=not.is.null&status=in.(in_stock,returned)' + mine + '&select=' + SCOLS + '&order=product_name.asc,id.asc')]);
        a[0].forEach(function (b) { br[b.key] = b.name; }); L = a[1].filter(function (s) { return parseMissing(s.missing).length; }); paint();
      } catch (e) { root.innerHTML = empty('تعذّر التحميل: ' + esc(e.message)); }
    }
    function paint() {
      var c = {}; L.forEach(function (s) { parseMissing(s.missing).forEach(function (x) { c[x.k] = (c[x.k] || 0) + x.n; }); }); if (kind && !c[kind]) kind = '';
      var V = L.filter(function (s) { return !kind || parseMissing(s.missing).some(function (x) { return x.k === kind; }); });
      root.innerHTML = '<div class="gss-sum">🧩 <b>' + L.length + '</b> جهاز بالمخزون ناقصه شي</div>' + (L.length ? '<div class="gss-bar"><button type="button" class="gss-b' + (kind ? '' : ' on') + '" data-kind="">الكلّ</button>' + Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(function (k) { return '<button type="button" class="gss-b' + (kind === k ? ' on' : '') + '" data-kind="' + esc(k) + '">' + esc(k) + ' (' + c[k] + ')</button>'; }).join('') + '</div>' : '') +
        (V.length ? V.map(function (s) { return '<div class="gss-c" data-gss-miss="' + esc(s.code) + '"><div class="gss-n">' + esc(s.product_name || '—') + '</div><div class="gss-m"><span dir="ltr">' + esc(s.code) + '</span>' + (s.branch_key ? ' · 🏪 ' + esc(br[s.branch_key] || s.branch_key) : '') + '</div><div class="gss-r"><span class="g"><span class="gss-p y">🧩 ' + esc(fmtMissing(s.missing)) + '</span></span><button type="button" class="gss-b" data-edit="' + esc(s.id) + '">✏️ عدّل</button><a class="gss-b" data-gss-dev="' + esc(s.code) + '" href="' + devLink(s.code) + '">🔎 بطاقته</a></div></div>'; }).join('') : empty('✅ ما في أجهزة ناقصها شي.<br><span class="gss-m">لتسجّل ناقص: افتح بطاقة الجهاز برقمه ⇐ «🧩 شو ناقصها».</span>'));
    }
    root.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.kind != null) { kind = t.dataset.kind; return paint(); } if (t.dataset.edit) { var s = L.filter(function (x) { return String(x.id) === t.dataset.edit; })[0]; if (s) missFor(s, reload); } });
    await reload(); return { reload: reload };
  }
  function missFor(s, done) { editMissing({ name: (s.product_name || '') + ' · ' + s.code, current: s.missing, onSave: async function (l) { var was = fmtMissing(s.missing), v = l.length ? JSON.stringify(l) : null; await patchDev(s, { missing: v }, { ev: 'missing', ref: l.length ? fmtMissing(l) : 'صارت كاملة' }, { action: 'serial_missing', field: 'missing', oldValue: was, newValue: fmtMissing(l) }); say(l.length ? '🧩 انحفظت النواقص' : '✅ القطعة كاملة'); done(); } }); }

  /* ── بطاقة الجهاز: النواقص للكلّ · الكلفة الفعلية وتاريخ الشراء والمتوسط للأدمن بس ── */
  async function costInfo(s) {
    var a = await Promise.all([
      api('GET', 'gmt_serials?id=eq.' + encodeURIComponent(s.id) + '&select=purchase_cost,purchased_at,purchase_invoice_id,purchase_ref').then(function (r) { return (r || [])[0] || {}; }),
      s.product_id ? api('GET', 'products?id=eq.' + encodeURIComponent(s.product_id) + '&select=cost_price').then(function (r) { return (r || [])[0] || {}; }).catch(function () { return {}; }) : {},
      s.status === 'sold' && s.sale_invoice_id && s.product_id ? api('GET', 'gmt_serials?sale_invoice_id=eq.' + encodeURIComponent(s.sale_invoice_id) + '&product_id=eq.' + encodeURIComponent(s.product_id) + '&status=eq.sold&select=purchase_cost').catch(function () { return []; }) : []
    ]);
    return { cost: a[0].purchase_cost == null ? null : Number(a[0].purchase_cost), at: a[0].purchased_at, inv: a[0].purchase_invoice_id, ref: a[0].purchase_ref, avg: Number(a[1].cost_price) > 0 ? Number(a[1].cost_price) : null, sold: avgOf(a[2]) };
  }
  /* متوسط الكلفة الفعلية لقطع — القطع بلا كلفة معروفة ما بتدخل بالحساب (ومنقول كم وحدة ناقصة) */
  function isAvg(s) { var e = hist(s).filter(function (h) { return h && (h.ev === 'purchase_received' || h.ev === 'purchase_linked' || h.ev === 'cost'); }).pop(); return !!(e && e.avg); }   /* انكتبت من متوسط سطر الفاتورة مو كلفتها الخاصّة */
  function avgOf(rows) { var v = (rows || []).map(function (r) { return r.purchase_cost; }).filter(function (c) { return c != null && Number(c) > 0; }).map(Number); return { n: v.length, all: (rows || []).length, avg: v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10000) / 10000 : null }; }
  function diffTxt(real, avg) { var d = Math.round((real - avg) * 100) / 100; return Math.abs(d) < 0.01 ? 'متل المتوسط' : d > 0 ? 'أغلى من المتوسط بـ' + money(d) : 'أرخص من المتوسط بـ' + money(-d); }
  async function mountCard(el, s, o) {
    o = o || {}; css(); await deps(); if (!s || !s.id) return;
    var live = s.status === 'in_stock' || s.status === 'returned', mine = canBranch(s.branch_key), A = admin(); el.innerHTML = '<div class="gss" data-gss-card></div>'; var root = el.firstChild;
    async function paint() {
      var ms = fmtMissing(s.missing), h = '<div class="gss-r"><span class="g">🧩 النواقص: ' + (ms ? '<span class="gss-p y" data-gss-missing>' + esc(ms) + '</span>' : '<span class="gss-p o" data-gss-missing>كاملة</span>') + '</span>' + (s.status !== 'void' ? '<button type="button" class="gss-b" data-act="label">🏷️ اطبع ملصق</button>' : '') + (live && mine ? '<button type="button" class="gss-b" data-act="miss">🧩 شو ناقصها</button>' : '') + (live && A ? '<button type="button" class="gss-b" data-act="branch">🏪 غيّر الفرع</button><button type="button" class="gss-b" data-act="void" style="color:#b91c1c">🚫 الغِ الرقم</button>' : '') + '</div>';
      if (A) {
        var c = null; try { c = await costInfo(s); } catch (_) {}
        h += '<div class="gss-r" data-gss-cost><span class="g">' + (!c ? 'تعذّر قراءة الكلفة' : '💰 رأس مالها: ' + (c.cost == null ? '<b>مو مسجّل</b>' : '<b dir="ltr">$' + (Math.round(c.cost * 100) / 100).toFixed(2) + '</b>' + (isAvg(s) ? ' (متوسط الفاتورة)' : '')) + ' · 📅 تاريخ الشراء: <b>' + (c.at ? '<span dir="ltr">' + esc(day(c.at)) + '</span>' : 'غير معروف') + '</b>' + (c.ref ? ' · 🧾 ' + (c.inv != null ? '<a href="purchase.html?open=' + encodeURIComponent(c.inv) + '" target="_blank" rel="noopener">' + esc(c.ref) + '</a>' : esc(c.ref)) : '') +
          (c.avg != null ? '<div class="gss-m" data-gss-avg>متوسط كلفة المنتج: ' + money(c.avg) + (c.cost != null ? ' — هالقطعة ' + diffTxt(c.cost, c.avg) : '') + '</div>' : '') +
          (c.sold.all > 1 && c.sold.avg != null ? '<div class="gss-m" data-gss-sold-avg>متوسط كلفة قطع هالمنتج بنفس فاتورة البيع: ' + money(c.sold.avg) + ' (' + c.sold.n + ' من ' + c.sold.all + ')</div>' : '')) + '</span>' +
          (s.status !== 'void' && c ? (c.inv == null && s.product_id ? '<button type="button" class="gss-b" data-act="link">🧾 اربطها بفاتورة شرائها</button>' : '') + '<button type="button" class="gss-b" data-act="cost">✏️ الكلفة والتاريخ</button>' : '') + '</div><div class="gss-m">🔒 الكلفة ظاهرة للأدمن بس — وتعديلها هون ما بيغيّر كلفة المنتج ولا الربح.</div>';
        root.__c = c;
      }
      root.innerHTML = h;
    }
    var done = async function () { await paint(); if (o.onChange) try { o.onChange(s); } catch (_) {} };
    root.addEventListener('click', async function (e) {
      var t = e.target.closest('[data-act]'); if (!t) return; var act = t.dataset.act;
      try {
        if (act === 'label') { await load1(['GMTDeviceLabel', 'gmt-device-label.js?v=20261215b2607']); return g.GMTDeviceLabel.open(s); }   /* (PRT-F10c) */
        if (act === 'miss') return missFor(s, done);
        if (act === 'branch') {
          var bs = (await branches()).filter(function (b) { return b.key !== s.branch_key; }), k = await g.GMTAsk.choose('وين القطعة هلّق؟ (بيتغيّر مكان الرقم بس — كمّيات المخزون بتتغيّر من فاتورة النقل)', { title: '🏪 فرع الجهاز', choices: bs.map(function (b) { return { k: b.key, t: b.name }; }) });
          if (!k) return; var nm = bs.filter(function (b) { return b.key === k; })[0].name, was = s.branch_key; await patchDev(s, { branch_key: k }, { ev: 'transfer', ref: nm }, { action: 'serial_branch', field: 'branch_key', oldValue: was, newValue: k }, ['in_stock', 'returned']); say('🏪 صار بـ' + nm); return done();
        }
        if (act === 'void') {
          var why = await g.GMTAsk.prompt('ليش بدّك تلغي هالرقم؟ (بيضلّ محفوظ «ملغى» وفيك تسجّله من جديد)', { title: '🚫 إلغاء رقم', suggest: ['انكتب غلط', 'لمنتج ثاني', 'القطعة مو موجودة'] }); if (!why || !String(why).trim()) return;
          await patchDev(s, { status: 'void', void_reason: String(why).trim() }, { ev: 'void', ref: String(why).trim() }, { action: 'serial_void', reason: String(why).trim() }, ['in_stock', 'returned']); live = false; say('🚫 انلغى الرقم'); return done();
        }
        if (act === 'cost') {
          var c = root.__c || {}, v = await g.GMTAsk.form('كلفة هالقطعة بالذات وتاريخ شرائها — ما بتغيّر كلفة المنتج ولا الربح.', { title: '💰 الكلفة الفعلية', okText: 'حفظ', fields: [{ k: 'cost', label: 'كلفة القطعة $', type: 'number', value: c.cost == null ? '' : c.cost, dir: 'ltr', attrs: { step: 'any', min: '0', inputmode: 'decimal' } }, { k: 'at', label: 'تاريخ الشراء', type: 'date', value: day(c.at), dir: 'ltr' }],
            submit: function (x) { var n = String(x.cost).trim(); if (n && !(Number(n) > 0)) return { error: 'الكلفة لازم تكون أكبر من صفر — أو اتركها فاضية إذا مو معروفة', field: 'cost' }; return null; } });
          if (!v) return; var nc = String(v.cost).trim() ? Math.round(Number(v.cost) * 10000) / 10000 : null, na = v.at ? new Date(v.at).toISOString() : null;
          await patchDev(s, { purchase_cost: nc, purchased_at: na }, { ev: 'cost', ref: 'تعديل بيانات الشراء' }, { action: 'serial_cost', field: 'purchase_cost', oldValue: c.cost, newValue: nc }); delete s.purchase_cost; say('💰 انحفظت'); return done();
        }
        if (act === 'link') { if (await linkInvoice(s)) return done(); }
      } catch (err) { say('ما انحفظ: ' + err.message, 'err'); }
    });
    await paint();
  }
  /* ربط قطعة (أثر رجعي) بفاتورة شرائها ⇒ كلفتها الواصلة وتاريخها من الفاتورة نفسها */
  /* فواتير الشراء الواصلة اللي فيها هالمنتج ولسّا إلها مكان لأرقام (left) — سطر الفاتورة بيحدّد الكلفة */
  async function invoicesFor(pid) {
    var R = g.GMTSerialReceive, L = [], used = {}, a = await Promise.all([
      api('GET', 'import_log?select=*&status=eq.arrived&items_snapshot=cs.' + encodeURIComponent(JSON.stringify([{ id: pid }])) + '&order=inv_date.desc.nullslast,created_at.desc&limit=300'),
      api('GET', 'gmt_serials?product_id=eq.' + encodeURIComponent(pid) + '&status=neq.void&purchase_invoice_id=not.is.null&select=purchase_invoice_id')]);
    (a[1] || []).forEach(function (x) { used[x.purchase_invoice_id] = (used[x.purchase_invoice_id] || 0) + 1; });
    (a[0] || []).forEach(function (inv) {
      var ls = (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []).filter(function (l) { return l && String(l.id) === pid && Number(l.qty) > 0; }), q = ls.reduce(function (n, l) { return n + Number(l.qty); }, 0), u = used[inv.id] || 0;
      if (u < q) ls.forEach(function (l) { L.push({ inv: inv, line: l, q: q, u: u, left: q - u, cost: R.unitCost(inv, l) }); });
    });
    return L;
  }
  /* فواتير تحت بعض — سطر لكلّ فاتورة بدل أزرار مزنوقة جنب بعض على الموبايل */
  function pickInv(msg, o) {
    var p = g.GMTAsk.choose(msg, o), b = [].slice.call(doc.querySelectorAll('.gmtask-ov .gmtask-b')).pop(), r = b && b.parentNode;
    if (r) { r.style.cssText += ';display:flex;flex-direction:column;align-items:stretch'; [].forEach.call(r.children, function (x) { x.style.cssText += ';width:100%;flex:none'; }); }
    /* (PUR-F99) الاسم بالأوّل ورقم النظام صغير تحته — بلاه فاتورتين من نفس المورّد بنفس اليوم بيطلعوا متل بعض */
    if (r) (o.choices || []).forEach(function (c, i) { var e = r.querySelectorAll('.gmtask-b')[i]; if (!c.num || !e) return; var m = doc.createElement('small'); m.dir = 'ltr'; m.setAttribute('data-inv-num', c.num); m.style.cssText = 'display:block;font-size:11px;font-weight:600;opacity:.8'; m.textContent = c.num; e.appendChild(m); });
    return p;
  }
  function invTxt(x) { return (globalThis.GMTPoName?GMTPoName.of(x.inv):(x.inv.inv_number||'#'+x.inv.id)) + ' · ' + (x.cost ? money(x.cost) : 'بلا كلفة') + ' · مربوط ' + x.u + '/' + x.q; }
  function invNum(x) { return String(x.inv.inv_number || '#' + x.inv.id); }
  async function linkTo(s, x) {
    var R = g.GMTSerialReceive, line = Object.assign({}, x.line); await R.boughtDates([line]);
    var p = { purchase_invoice_id: x.inv.id, purchase_ref: x.inv.inv_number || null, purchased_at: R.dayOf(x.inv, line) }; if (x.cost) p.purchase_cost = x.cost;
    var ev = { ev: 'purchase_linked', ref: x.inv.inv_number || '' }; if (Number(x.line.qty) > 1) ev.avg = true;
    await patchDev(s, p, ev, { action: 'serial_link', field: 'purchase_invoice_id', newValue: x.inv.inv_number || x.inv.id }); delete s.purchase_cost;
  }
  async function linkInvoice(s) {
    var L = await invoicesFor(String(s.product_id));
    if (!L.length) { await g.GMTAsk.alert('ما لقينا فاتورة شراء واصلة فيها هالمنتج ولسّا إلها مكان. اكتب الكلفة والتاريخ بـ«✏️ الكلفة والتاريخ».', { title: '🧾 فاتورة الشراء' }); return false; }
    var k = await pickInv('من أيّ فاتورة هالقطعة؟', { title: '🧾 فاتورة الشراء', choices: L.slice(0, 8).map(function (x, i) { return { k: String(i), t: invTxt(x), num: invNum(x), pri: i === 0 ? 1 : 0 }; }) });
    if (k == null) return false; await linkTo(s, L[Number(k)]); say('🧾 انربطت بـ' + (L[Number(k)].inv.inv_number || '')); return true;
  }
  /* (PUR-F72 · seq 2537 «عندي أكتر من فلاش … السيريال نمبر يتبع لفاتورة الشراء») بعد تسجيل الأرقام: سؤال واحد «من أيّ فاتورة هالقطع؟»
     بيربط كلّ الأرقام سوا، أو كلّ قطعة بفاتورتها. ما منخمّن أبداً، وما بتنربط بفاتورة أكتر من كمّيتها. بيرجّع كم رقم انربط. */
  async function linkBatch(p, codes) {
    var q = codes.map(function (c) { return '"' + String(c).replace(/["\\]/g, '') + '"'; }).join(','), done = 0, pid = String(p.id);
    var S = (await api('GET', 'gmt_serials?code=in.(' + encodeURIComponent(q) + ')&status=eq.in_stock&purchase_invoice_id=is.null&select=' + SCOLS)) || [], L = S.length ? await invoicesFor(pid) : [];
    if (!L.length) return 0;
    var ask = function (msg, list, extra) { return pickInv(msg, { title: '🧾 فاتورة الشراء', cancelText: 'بعدين', choices: list.slice(0, 8).map(function (x, i) { return { k: String(i), t: invTxt(x), num: invNum(x), pri: i === 0 ? 1 : 0 }; }).concat(extra || []) }); };
    if (S.length > 1) {
      var F = L.filter(function (x) { return x.left >= S.length; });
      if (F.length) {
        var k = await ask('«' + p.name + '»: من أيّ فاتورة شراء هالـ' + S.length + ' قطع؟', F, [{ k: 'each', t: '🔢 كلّ قطعة من فاتورة' }]);
        if (k == null) return 0;
        if (k !== 'each') { for (var i = 0; i < S.length; i++) { await linkTo(S[i], F[Number(k)]); done++; } say('🧾 انربط ' + done + ' رقم بـ' + (F[Number(k)].inv.inv_number || '')); return done; }
      }
    }
    for (var n = 0; n < S.length; n++) {
      if (n) L = await invoicesFor(pid); if (!L.length) break;
      var c = await ask('«' + p.name + '»\nالقطعة ' + S[n].code + (S.length > 1 ? ' (' + (n + 1) + ' من ' + S.length + ')' : '') + ': من أيّ فاتورة شراء؟', L);
      if (c == null) break; await linkTo(S[n], L[Number(c)]); done++;
    }
    if (done) say('🧾 انربط ' + done + ' من ' + S.length + ' بفواتير الشراء'); return done;
  }
  /* رقم مكتوب بفاتورة شراء ولسّا ما دخل سجلّ الأجهزة (بالطريق أو ما استُلم) — للأدمن بس */
  async function inPurchase(code) {
    if (!admin()) return [];
    var r = (await api('GET', 'import_log?items_snapshot=cs.' + encodeURIComponent(JSON.stringify([{ serials: [{ code: code }] }])) + '&select=id,inv_number,inv_date,status,items_snapshot&limit=5')) || [];
    return r.map(function (v) { var l = (Array.isArray(v.items_snapshot) ? v.items_snapshot : []).filter(function (x) { return x && (x.serials || []).some(function (y) { return String(y && y.code || y) === code; }); })[0] || {}, y = (l.serials || []).filter(function (z) { return String(z && z.code || z) === code; })[0] || {}; return { id: v.id, ref: v.inv_number || '#' + v.id, status: v.status, name: l.name || '', at: day(y.at || l.bought_at || v.inv_date) }; });
  }

  /* ── (INV-F41b) فاتورة البيع عند الأدمن: متوسط الكلفة الفعلية لقطع كلّ سطر مقابل الكلفة المسجّلة بالفاتورة — عرض فقط ── */
  async function saleCost(el, items) {
    if (!el || !admin()) return; await deps(); css();
    var of = function (it) { return g.GMTSerial.codesOf(it); }, codes = []; (items || []).forEach(function (it) { codes = codes.concat(of(it)); }); if (!codes.length) return;
    var by = {}, q = codes.map(function (c) { return '"' + String(c).replace(/["\\]/g, '') + '"'; }).join(',');
    ((await api('GET', 'gmt_serials?code=in.(' + encodeURIComponent(q) + ')&status=neq.void&select=code,purchase_cost,purchased_at')) || []).forEach(function (r) { by[r.code] = r; });
    var L = (items || []).map(function (it) { var c = of(it); if (!c.length) return ''; var a = avgOf(c.map(function (x) { return by[x] || {}; })), inv = Number(it.cost_price) || 0; return '<div class="gss-r"><span class="g">' + esc(it.product_name || '') + '<div class="gss-m">' + (a.avg == null ? 'الكلفة الفعلية غير معروفة لهالقطع' : 'متوسط الكلفة الفعلية: <b>' + money(a.avg) + '</b> (' + a.n + ' من ' + c.length + ' قطعة)') + (inv > 0 ? ' · كلفة الفاتورة: <b>' + money(inv) + '</b>' : '') + '</div></span>' + c.map(function (x) { return '<a data-gwn-off class="gss-b" style="font-size:11px" href="' + devLink(x) + '" target="_blank" rel="noopener"><span dir="ltr">' + esc(x) + '</span>' + (by[x] && by[x].purchase_cost != null ? ' · ' + money(by[x].purchase_cost) : '') + '</a>'; }).join('') + '</div>'; }).join('');
    el.innerHTML = '<div class="gss gss-c no-print" data-gss-sale><b style="font-size:12.5px">🔒 كلفة القطع بأرقامها (للأدمن — عرض فقط)</b>' + L + '</div>';
  }

  g.GMTSerialStock = { addFor: addFor, mountNeed: mountNeed, mountMissing: mountMissing, mountProduct: mountProduct, mountCard: mountCard, saleCost: saleCost, linkBatch: linkBatch, inPurchase: inPurchase, findProducts: findProducts, coverage: coverage, parseMissing: parseMissing, fmtMissing: fmtMissing, avgOf: avgOf, editMissing: editMissing, admin: admin, canBranch: canBranch, ready: deps };
})(typeof window !== 'undefined' ? window : globalThis);
