/* ═══════════════════════════════════════════════════════════════════════════
   gmt-wclaims.js — سجلّ استخدام الضمان لكل كفالة (TASK-0209 · المالك seq 139)
   أُنشئ: 2026-10-28

   طلبُك: «تفاصيل مثلا استخدام الضمان مثلا صارت الكاميرا مرتجع واستبدلنا له اياها ايمت استرجعناها وشو تقرير الفحص
   مثلا شو قدمنا له حلول ان كان اصلاح او ان كان استبدال وانه تمت الاستفاده من الضمان … الكفاله والضمان هو مره واحده استخدامه».

   كل استخدامٍ صفٌّ في warranty_claims (قاعدة الكفالات) مربوطٌ برقم الكفالة (short_id):
     تاريخ الاستلام (الإرجاع) · شكوى الزبون · تقرير الفحص · الحلّ (قيد الفحص · إصلاح · استبدال · استرجاع المبلغ · رُفض)
     · تفاصيل الحلّ · الرقم التسلسلي البديل · تاريخ التسليم للزبون · «تمت الاستفادة من الضمان».
   الضمان مرّةً واحدة: بعد استخدامٍ مُستفاد منه تظهر الكفالة «🛠 استُخدم الضمان» وأيّ استخدامٍ جديد يُنبَّه قبله.
   جدول الكفالات نفسه لا يُمسّ (صفحة الزبون والتفعيل كما هي). لا حذف: الخطأ يُبطَل بسبب.

   GMTWClaims.load({ url, key })     يقرأ كل الاستخدامات (مرّة) ⇒ Promise
   GMTWClaims.badge(shortId)         شارة الحالة لعمود الجدول ('' إن لا استخدام)
   GMTWClaims.open(row, onDone)      النافذة: السجلّ السابق + نموذج استخدامٍ جديد/تحديث
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTWClaims) return;
  var doc = global.document, DB = null, BY = {}, READY = false, ERR = '';
  var RES = { pending: 'قيد الفحص', repair: 'إصلاح', replace: 'استبدال', refund: 'استرجاع المبلغ', rejected: 'رُفض (خارج الضمان)' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ymd = function (d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var dmy = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? (+m[3]) + '/' + (+m[2]) + '/' + m[1] : '—'; };

  function req(method, path, body, db) {
    db = db || DB;
    return fetch(db.url + '/rest/v1/' + path, {
      method: method, body: body ? JSON.stringify(body) : undefined,
      headers: { apikey: db.key, Authorization: 'Bearer ' + db.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }
    }).then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {} if (!r.ok) { var e = new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status)); e.status = r.status; throw e; } return j; }); });
  }
  function index(rows) { BY = {}; (rows || []).forEach(function (c) { if (!c || c.voided) return; (BY[c.warranty_short_id] = BY[c.warranty_short_id] || []).push(c); }); Object.keys(BY).forEach(function (k) { BY[k].sort(function (a, b) { return String(b.received_at || '').localeCompare(a.received_at || '') || ((Number(b.id) || 0) - (Number(a.id) || 0)); }); /* (SH-D16c) الأحدث فوق */ }); }
  function load(o) {
    DB = o || DB; if (!DB) return Promise.resolve();
    var q = 'warranty_claims?select=*&voided=not.is.true&order=id.asc';   /* (ARC-MD-06#19) كلّها صفحةً صفحة — السقف 1000 كان يُخفي الاستعمال السابق للكفالة */
    return (window.GMTFetchAll ? window.GMTFetchAll(function (p) { return req('GET', p); }, q) : req('GET', q + '&limit=10000')).then(function (r) { index(r); READY = true; ERR = ''; }, function (e) { READY = false; ERR = e.message || String(e); });
  }
  function used(sid) { var u = (BY[sid] || []).filter(function (c) { return c.consumed; }); return u[u.length - 1] || null; }   /* (SH-D16c) index صار «الأحدث أولاً» ⇒ «المستعمَل» يبقى الأقدم كما كان */
  function badge(sid) {
    var l = BY[sid] || []; if (!l.length) return '';
    var u = used(sid), last = l[0]; /* (SH-D16c) index مرتب بالأحدث أولاً */
    if (u) return '<span class="px-2 py-1 rounded text-xs font-bold" style="background:#ede9fe;color:#5b21b6" data-wc-badge title="' + esc(RES[u.resolution] || '') + ' · ' + esc(dmy(u.received_at)) + '">🛠 استُخدم الضمان · ' + esc(RES[u.resolution] || '') + '</span>';
    return '<span class="px-2 py-1 rounded text-xs font-bold" style="background:#fef3c7;color:#92400e" data-wc-badge>🛠 ' + esc(RES[last.resolution] || 'قيد الفحص') + '</span>';
  }

  function css() {
    if (doc.getElementById('gmt-wc-css')) return;
    var s = doc.createElement('style'); s.id = 'gmt-wc-css';
    s.textContent = '#gmt-wc{position:fixed;inset:0;z-index:9600;background:rgba(2,6,23,.5);display:grid;place-items:center;padding:14px;direction:rtl;font-family:Cairo,system-ui,sans-serif}' +
      '#gmt-wc .wc-box{width:100%;max-width:620px;max-height:92vh;display:flex;flex-direction:column;background:#fff;border-radius:20px;box-shadow:0 30px 80px rgba(15,18,25,.25)}' +
      '#gmt-wc .wc-h{padding:16px 18px 8px}#gmt-wc .wc-h b{display:block;font-size:17px;font-weight:900}#gmt-wc .wc-h small{display:block;color:#5b6472;font-size:12.5px;font-weight:700;margin-top:2px}' +
      '#gmt-wc .wc-b{overflow:auto;padding:0 18px 8px}#gmt-wc label{display:block;font-size:12.5px;font-weight:900;color:#334155;margin:9px 0 4px}' +
      '#gmt-wc input,#gmt-wc select,#gmt-wc textarea{width:100%;box-sizing:border-box;border:1px solid rgba(15,18,25,.18);border-radius:10px;padding:9px 11px;font:inherit;font-size:13.5px;font-weight:700;background:#fff}' +
      '#gmt-wc .wc-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:520px){#gmt-wc .wc-row{grid-template-columns:1fr}}' +
      '#gmt-wc .wc-f{display:flex;gap:8px;align-items:center;padding:12px 18px;border-top:1px solid rgba(15,18,25,.08);flex-wrap:wrap}#gmt-wc .wc-f [data-wc-msg]{flex:1;min-width:150px;font-size:12.5px;font-weight:800;color:#5b6472}' +
      '#gmt-wc button{font:inherit;font-weight:900;border-radius:10px;padding:9px 14px;cursor:pointer;border:1px solid rgba(15,18,25,.15);background:#fff}#gmt-wc .wc-save{background:#D5001C;color:#fff;border-color:#D5001C}' +
      '#gmt-wc .wc-item{border:1px solid rgba(15,18,25,.1);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:12.5px;line-height:1.75}#gmt-wc .wc-item.used{border-color:#c4b5fd;background:#faf5ff}' +
      '#gmt-wc .wc-item b{font-weight:900}#gmt-wc .wc-item .wc-ed{float:left;font-size:11.5px;padding:4px 9px}' +
      '#gmt-wc .wc-warn{background:#faf5ff;border:1.5px solid #c4b5fd;color:#5b21b6;border-radius:12px;padding:9px 12px;font-size:12.5px;font-weight:800;margin:6px 0}' +
      '#gmt-wc .wc-chk{display:flex;gap:8px;align-items:center;font-size:13px;font-weight:900;margin-top:10px}#gmt-wc .wc-chk input{width:18px;height:18px;flex:none}';
    s.textContent += s.textContent.replace(/#gmt-wc/g, '#gmt-wcs');   /* (BAL-F11) نافذة السحب بنفس الشكل */
    (doc.head || doc.documentElement).appendChild(s);
  }

  /* ══ (BAL-F11) «سحب البديل من المخزون» — زرّ صريح على استخدام محفوظ «استبدال»، ولا مرّة تلقائي ══
     القاعدة بتنكتب بطلبين (الكفالة + المخزون) ⇐ الترتيب: ① حجز على الكفالة (كتابة شرطيّة: واحد بس بيربح) ② الخصم برقم عمليّة محفوظ بالحجز
     ③ تثبيت. انقطع بالنصّ ⇐ بيضلّ «ما تأكّد»، والتأكيد بيعيد **نفس الرقم** والقاعدة بترفضه مرّتين (GMT_DUP_OP). لو الخصم أوّل والعلامة بعده
     كان ضياع الردّ بيخلّي الكفالة نضيفة والقطعة طالعة ⇐ خصم تاني.
     العلامة بـvoid_reason (فاضي بكلّ صفّ مو مُبطَل · صفحة الزبون ما بتقراه):
       { k:'stk', s:'outing'|'out'|'undoing', op, p, pn, b, bl, by, at, t } — t بيتغيّر مع كلّ كتابة وهو شرط الكتابة اللي بعدها.
     الحركة: مصدر warranty ورقم العمليّة WC:<رقم الاستخدام>:<عشوائي>:out / :in */
  var MINE = {}, TRANSIT = /^(china|germany)$/, WAIT_MS = 45000;
  var NET = 'ما قدرنا نتأكّد من القاعدة — شيّك النت وجرّب كمان مرّة';
  function rnd() { try { return crypto.randomUUID().replace(/-/g, '').slice(0, 16); } catch (_) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); } }
  function me() { var w = ''; try { w = (global.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) {} return w; }
  function mark(c) { var v = c && c.void_reason; if (!v) return null; try { var m = JSON.parse(v); if (m && m.k === 'stk' && m.op && m.t) return m; } catch (_) {} return { s: 'other' }; }
  function next(m, ch) { return Object.assign({}, m, { t: rnd(), at: new Date().toISOString() }, ch); }
  function fresh(id) { return req('GET', 'warranty_claims?id=eq.' + encodeURIComponent(id) + '&select=*&limit=1').then(function (r) { if (!r || !r[0]) throw new Error('السجلّ مو موجود'); return r[0]; }); }
  /* كتابة شرطيّة للعلامة: true = نحنا كتبناها · false = تغيّرت من غيرنا · خطأ = ما منعرف. الردّ الضايع ⇐ منقرا الصفّ ومنشوف */
  async function cas(id, old, now, extra) {
    for (var i = 0; ; i++) {
      try {
        var r = await req('PATCH', 'warranty_claims?id=eq.' + encodeURIComponent(id) + '&void_reason=' + (old ? 'like.*' + old.t + '*' : 'is.null') + (extra || ''), { void_reason: now ? JSON.stringify(now) : null, updated_at: new Date().toISOString() });
        if (Array.isArray(r) && r.length) return true;
      } catch (e) { if (i > 1) throw e; }
      var cur = mark(await fresh(id));
      if (now ? (cur && cur.t === now.t) : !cur) return true;
      if (old ? (!cur || cur.t !== old.t) : !!cur) return false;
      if (i > 1) throw new Error('الكتابة ما ثبتت');
    }
  }
  function moves(id) { return req('GET', 'stock_moves?op_key=like.WC:' + encodeURIComponent(id) + ':*&select=op_key,delta,item_id,item_name,branch_key,user_name,created_at&order=id.asc&limit=1000').then(function (r) { if (!Array.isArray(r)) throw new Error(NET); return r; }); }
  function has(L, op) { return L.some(function (x) { return x.op_key === op; }); }
  /* الحركة نفسها ⇐ 'done' · 'unknown' · نصّ السبب (ما تحرّك شي) */
  async function run(c, m, dir) {
    var op = m.op + ':' + dir, r;
    try { r = await GMTStock.move(dir === 'out' ? 'deduct' : 'add', m.p, m.b, 1, { src: 'warranty', ref: 'كفالة ' + c.warranty_short_id, op: op }); }
    catch (e) { r = { ok: false, unknown: true }; }
    if (r.ok) return 'done';
    if (r.unknown) return 'unknown';
    try { if (has(await moves(c.id), op)) return 'done'; } catch (_) { return 'unknown'; }
    return r.refused ? 'ما في رصيد بهالفرع' : (r.error || 'القاعدة رفضت الحركة');
  }
  function audit(c, m, undo) {
    var t = m.pn + ' · ' + m.bl, f = undo ? 'رجوع البديل للمخزون' : 'سحب البديل من المخزون';
    try { if (global.GMTAudit) Promise.resolve(GMTAudit.log({ action: undo ? 'warranty_stock_undo' : 'warranty_stock_out', entity: 'warranty_claims', entityId: String(c.id), entityName: 'كفالة ' + c.warranty_short_id, oldValue: undo ? t : null, newValue: undo ? f : t, sovereign: false })).catch(function () {}); } catch (_) {}
    try { if (global.GMTOpLog && GMTOpLog.log) GMTOpLog.log({ action: 'update:warranties', entity: 'warranties', entityId: c.warranty_short_id, entityName: 'كفالة ' + c.warranty_short_id, field: f, oldValue: undo ? t : null, newValue: undo ? 'رجعت قطعة للمخزون' : t + ' · قطعة وحدة', reason: null }); } catch (_) {}
  }
  var res = function (ok, text) { return { ok: ok, text: text }; };
  async function finish(c, m, dir) {
    var r = await run(c, m, dir), out = dir === 'out';
    if (r === 'unknown') { MINE[m.t] = 1; return res(false, 'انقطع الاتصال وما تأكّدنا إذا تحرّك المخزون — اكبس «تأكّد» (ما بتنحسب مرّتين)'); }
    var good = r === 'done', to = good === out ? next(m, { s: 'out' }) : null, w;
    try { w = await cas(c.id, m, to); if (!w && good && out) await cas(c.id, null, to); }
    catch (_) { MINE[m.t] = 1; return res(false, (good ? 'المخزون تحرّك' : 'ما تحرّك شي بالمخزون (' + r + ')') + ' بس ما انحفظت العلامة عالكفالة — اكبس «تأكّد» (ما بتنحسب مرّتين)'); }
    if (good) { if (w) audit(c, m, !out); return res(true, out ? 'انسحبت قطعة من ' + m.bl : 'رجعت القطعة لـ' + m.bl); }
    return res(false, (out ? 'ما انسحب شي: ' : 'ما رجعت القطعة: ') + r);
  }
  async function pull(id, p, b) {
    var c = await fresh(id), m0 = mark(c);
    if (m0) return res(false, m0.s === 'other' ? 'في ملاحظة قديمة عالسجلّ — ما فينا نسحب' : 'البديل مسحوب من قبل (أو عم ينسحب هلّق)');
    if (c.voided || c.resolution !== 'replace') return res(false, 'الحلّ المحفوظ مو «استبدال»');
    var m = next({ k: 'stk', op: 'WC:' + c.id + ':' + rnd(), p: String(p.id), pn: p.name || '', b: b.key_name, bl: b.display_name || b.key_name, by: me() }, { s: 'outing' });
    if (!await cas(id, null, m, '&resolution=eq.replace&voided=not.is.true')) return res(false, 'سبقك جهاز تاني — ما انسحب شي من عندك');
    /* السجلّ بيحكم كمان: قطعة طالعة لهالاستخدام وما رجعت (علامة انمسحت) ⇐ منرجّع العلامة بلا خصم */
    var L; try { L = await moves(id); } catch (_) { try { await cas(id, m, null); } catch (_) { MINE[m.t] = 1; } return res(false, 'ما انسحب شي — ' + NET); }
    var lost = L.filter(function (x) { return /:out$/.test(x.op_key) && !has(L, x.op_key.replace(/:out$/, ':in')); })[0];
    if (lost) { await cas(id, m, next(m, { s: 'out', op: lost.op_key.slice(0, -4), p: lost.item_id, pn: lost.item_name || '', b: lost.branch_key, bl: lost.branch_key === m.b ? m.bl : lost.branch_key, by: lost.user_name || '' })); return res(false, 'البديل مسحوب من قبل — ما انسحب شي هلّق'); }
    return finish(c, m, 'out');
  }
  async function undo(id) {
    var c = await fresh(id), m = mark(c);
    if (!m || m.s !== 'out') return res(false, m ? 'ناطرة تأكيد' : 'رجعت القطعة من قبل');
    var u = next(m, { s: 'undoing' });
    if (!await cas(id, m, u)) return res(false, 'سبقك جهاز تاني');
    return finish(c, u, 'in');
  }
  /* حركة معلّقة: منستلمها (جهاز واحد) ومنسأل السجلّ، وإذا ما انكتبت منعيدها بنفس رقمها */
  async function settle(id) {
    var c = await fresh(id), m = mark(c), age = m && Date.now() - Date.parse(m.at);
    if (!m || !/^(outing|undoing)$/.test(m.s)) return res(true, 'تأكّدت');
    if (!MINE[m.t] && age >= 0 && age < WAIT_MS) return res(false, 'لسّا عم تنكتب — استنّى دقيقة وجرّب');
    var L = await moves(id), n = next(m, {});
    if (!await cas(id, m, n)) return res(false, 'سبقك جهاز تاني');
    if (has(L, n.op + ':in')) { await cas(id, n, null); audit(c, n, true); return res(true, 'القطعة راجعة للمخزون'); }
    return finish(c, n, n.s === 'outing' ? 'out' : 'in');
  }

  function stockHTML(c) {
    var m = mark(c), id = esc(c.id), btn = function (a, t) { return '<br><button type="button" data-wc-stk="' + a + '" data-id="' + id + '">' + t + '</button>'; };
    if (!m) return c.resolution === 'replace' ? btn('pull', '📤 سحب البديل من المخزون') : '';
    if (m.s === 'other') return '';
    var t = esc(m.pn) + ' · ' + esc(m.bl);
    if (m.s === 'out') return '<br><b data-wc-stk-done>📤 البديل انسحب من المخزون</b>: ' + t + (m.by ? ' · ' + esc(m.by) : '') + ' · ' + esc(dmy(m.at)) + btn('undo', '↩️ رجّع القطعة للمخزون');
    return '<br><b style="color:#92400e" data-wc-stk-wait>⏳ ' + (m.s === 'outing' ? 'سحب البديل' : 'رجوع البديل') + ' ما تأكّد</b>: ' + t + btn('settle', '🔄 تأكّد');
  }

  /* نافذة السحب: المنتج + الفرع + قبل/بعد ⇐ كبسة تأكيد وحدة */
  async function pullWindow(row, c, others, done) {
    var old = doc.getElementById('gmt-wcs'); if (old) old.remove();
    var root = doc.createElement('div'), pick = null, brs = [], found = [], busy = false, tm = 0, seq = 0; root.id = 'gmt-wcs';
    root.innerHTML = '<div class="wc-box" role="dialog" aria-modal="true" aria-label="سحب البديل من المخزون"><div class="wc-h"><b>📤 سحب البديل من المخزون</b><small>كفالة ' + esc(row.short_id) + ' · ' + esc(row.product_name || '') + '</small></div>' +
      '<div class="wc-b">' + (others ? '<div class="wc-warn">⚠️ في بديل تاني مسحوب لنفس الكفالة</div>' : '') +
      '<label for="wcs-q">المنتج البديل</label><input id="wcs-q" placeholder="اسم أو باركود" autocomplete="off"><div data-wcs-list></div>' +
      '<label for="wcs-b">من أيّ فرع؟</label><select id="wcs-b"></select><div class="wc-item" data-wcs-see></div></div>' +
      '<div class="wc-f"><span data-wc-msg></span><button type="button" data-wc-x>إغلاق</button><button type="button" class="wc-save" data-wcs-go disabled>اسحب قطعة</button></div></div>';
    root.setAttribute('data-gmt-modal', ''); root.setAttribute('data-keep-fab', '1');
    doc.body.appendChild(root);
    var $ = function (s) { return root.querySelector(s); }, q = $('#wcs-q'), sel = $('#wcs-b'), go = $('[data-wcs-go]');
    var say = function (t, bad) { var m = $('[data-wc-msg]'); m.style.color = bad ? '#b91c1c' : '#5b6472'; m.textContent = t; };
    var qty = function (k) { return Number(pick && pick[k]) || 0; };
    var br = function () { return brs.filter(function (b) { return b.key_name === sel.value; })[0]; };
    var see = function () {
      var b = br(), n = b ? qty(b.key_name) : 0, ok = !!(pick && b && n >= 1);
      $('[data-wcs-see]').innerHTML = !pick ? 'اختار المنتج' : '<b>' + esc(pick.name) + '</b><br>' + (!b ? 'اختار الفرع' : ok ? esc(b.display_name) + ': قبل <b data-wcs-before>' + n + '</b> ⇐ بعد <b data-wcs-after>' + (n - 1) + '</b>' : '<b style="color:#b91c1c">ما في رصيد بـ' + esc(b.display_name) + '</b>');
      go.disabled = busy || !ok;
    };
    var fillBr = function () { var v = sel.value; sel.innerHTML = '<option value="">اختار الفرع</option>' + brs.map(function (b) { return '<option value="' + esc(b.key_name) + '">' + esc(b.display_name || b.key_name) + (pick ? ' (' + qty(b.key_name) + ')' : '') + '</option>'; }).join(''); sel.value = v; see(); };
    var choose = function (p) { pick = p; q.value = p.name || ''; $('[data-wcs-list]').innerHTML = ''; fillBr(); };
    var cols = function () { return 'products?select=id,name,barcode' + brs.map(function (b) { return ',' + b.key_name; }).join(''); };
    var find = async function () {
      var w = q.value.trim(), my = ++seq; if (w.length < 2) { $('[data-wcs-list]').innerHTML = ''; return; }
      var rs = await Promise.all([req('GET', cols() + '&barcode=eq.' + encodeURIComponent(w) + '&limit=5'), req('GET', cols() + '&name=ilike.' + encodeURIComponent('*' + w.replace(/[*%_\\]/g, ' ').trim().split(/\s+/).join('*') + '*') + '&order=name.asc&limit=20')]);
      if (my !== seq) return;
      found = rs[0].concat(rs[1].filter(function (x) { return !rs[0].some(function (y) { return y.id === x.id; }); }));
      $('[data-wcs-list]').innerHTML = found.map(function (p, i) { return '<button type="button" data-wcs-p="' + i + '" style="display:block;width:100%;text-align:right;margin-top:4px;overflow-wrap:anywhere">' + esc(p.name) + (p.barcode ? ' <small dir="ltr">' + esc(p.barcode) + '</small>' : '') + '</button>'; }).join('') || 'ما لقينا منتج';
    };
    var close = function () { root.remove(); doc.removeEventListener('keydown', onKey, true); };
    var onKey = function (e) { if (!root.isConnected) return doc.removeEventListener('keydown', onKey, true); if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!busy) close(); } };
    doc.addEventListener('keydown', onKey, true);
    q.addEventListener('input', function () { pick = null; fillBr(); clearTimeout(tm); tm = setTimeout(function () { find().catch(function () { say(NET, true); }); }, 300); });
    sel.addEventListener('change', see);
    root.addEventListener('click', async function (e) {
      if (e.target === root || e.target.closest('[data-wc-x]')) { if (!busy) close(); return; }
      var pb = e.target.closest('[data-wcs-p]'); if (pb && !busy) return choose(found[+pb.getAttribute('data-wcs-p')]);
      if (!e.target.closest('[data-wcs-go]') || busy || go.disabled) return;
      var b = br(), p = pick; busy = true; go.disabled = q.disabled = sel.disabled = true; say('عم نسحب…');
      var r; try { r = await pull(c.id, p, b); } catch (err) { r = res(false, 'ما انسحب شي — ' + NET); }
      close(); done(r);
    });
    fillBr();
    try {
      brs = (await req('GET', 'inv_columns?is_branch=eq.true&select=key_name,display_name&order=sort_order.asc')).filter(function (b) { return /^[a-z_][a-z0-9_]*$/.test(b.key_name) && !TRANSIT.test(b.key_name); });
      fillBr();
      if (row.product_name && !q.value) { var ex = await req('GET', cols() + '&name=eq.' + encodeURIComponent(row.product_name) + '&limit=2'); if (ex.length === 1 && !q.value) choose(ex[0]); }
    } catch (_) { say(NET, true); }
  }

  function itemHTML(c) {
    var parts = ['<b>' + esc(RES[c.resolution] || c.resolution) + '</b>' + (c.consumed ? ' · <b style="color:#5b21b6">تمت الاستفادة من الضمان</b>' : ''),
      'استُلم (أُرجع): ' + esc(dmy(c.received_at)) + (c.delivered_at ? ' · سُلّم للزبون: ' + esc(dmy(c.delivered_at)) : ' · لم يُسلَّم بعد')];
    if (c.complaint) parts.push('الشكوى: ' + esc(c.complaint));
    if (c.inspection_report) parts.push('تقرير الفحص: ' + esc(c.inspection_report));
    if (c.resolution_details) parts.push('الحلّ: ' + esc(c.resolution_details));
    if (c.replacement_serial) parts.push('الرقم التسلسلي البديل: <span dir="ltr">' + esc(c.replacement_serial) + '</span>');
    if (c.created_by) parts.push('<span style="color:#64748b">سجّله: ' + esc(c.created_by) + '</span>');
    return '<div class="wc-item' + (c.consumed ? ' used' : '') + '" data-wc-item="' + esc(c.id) + '"><button type="button" class="wc-ed" data-wc-edit="' + esc(c.id) + '">✏️ تحديث</button>' + parts.join('<br>') + stockHTML(c) + '</div>';
  }

  function open(row, onDone) {
    if (!row || !row.short_id || !DB) return null;
    css(); var old = doc.getElementById('gmt-wc'); if (old) old.remove();
    var sid = row.short_id, list = BY[sid] || [], u = used(sid), editing = null;
    var who = '';
    try { who = (global.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) {}
    var root = doc.createElement('div'); root.id = 'gmt-wc'; root.setAttribute('data-keep-fab', '1');
    root.innerHTML = '<div class="wc-box" role="dialog" aria-modal="true" aria-label="استخدام الضمان">' +
      '<div class="wc-h"><b>🛠 استخدام الضمان</b><small>' + esc(row.customer_name || '') + (window.GMTCustFile ? GMTCustFile.icon(row.phone_no, row.customer_name) : '') + ' · ' + esc(row.product_name || '') + (row.serial_no ? ' · <span dir="ltr">' + esc(row.serial_no) + '</span>' : '') + ' · كفالة ' + esc(sid) + '</small></div>' +
      '<div class="wc-b">' +
        '<div data-wc-stats style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">' + [['إجمالي السجلّ', list.length], ['استُخدم الضمان', list.filter(function (c) { return c.consumed; }).length], ['قيد الفحص', list.filter(function (c) { return c.resolution === 'pending'; }).length]].map(function (x) { return '<div style="flex:1;min-width:130px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:7px 10px"><div style="font-size:11px;color:#64748b;font-weight:800">' + x[0] + '</div><b dir="ltr" style="font-size:18px;font-weight:900">' + x[1] + '</b></div>'; }).join('') + '</div>' + /* (SH-D16d) */
        (ERR ? '<div class="wc-warn" style="background:#fef2f2;border-color:#fecaca;color:#991b1b">تعذّرت قراءة سجلّ الاستخدام: ' + esc(ERR) + '</div>' : '') +
        (u ? '<div class="wc-warn" data-wc-used>⚠️ الضمان استُخدم سابقاً (' + esc(RES[u.resolution] || '') + ' · ' + esc(dmy(u.received_at)) + ') — الكفالة والضمان مرّةٌ واحدة.</div>' : '') +
        (list.length ? '<div style="font-weight:900;font-size:13px;margin-top:6px">السجلّ (' + list.length + ')</div>' + list.map(itemHTML).join('') : '<div style="color:#64748b;font-size:12.5px;font-weight:700;margin:6px 0">لا استخدام مسجَّل لهذه الكفالة.</div>') +
        '<div style="font-weight:900;font-size:14px;margin-top:12px" data-wc-ftitle>استخدامٌ جديد</div>' +
        '<div class="wc-row"><div><label for="wc-rec">تاريخ الاستلام (الإرجاع) *</label><input type="date" id="wc-rec" max="' + ymd() + '" value="' + ymd() + '"></div>' +
        '<div><label for="wc-res">الحلّ</label><select id="wc-res">' + Object.keys(RES).map(function (k) { return '<option value="' + k + '">' + esc(RES[k]) + '</option>'; }).join('') + '</select></div></div>' +
        '<label for="wc-cmp">شكوى الزبون</label><textarea id="wc-cmp" rows="2" placeholder="مثال: الكاميرا لا تشتغل بعد أسبوع"></textarea>' +
        '<label for="wc-rep">تقرير الفحص</label><textarea id="wc-rep" rows="3" placeholder="ما وُجد عند الفحص"></textarea>' +
        '<label for="wc-det">تفاصيل الحلّ</label><input id="wc-det" placeholder="مثال: استُبدلت بكاميرا جديدة من المستودع">' +
        '<div class="wc-row"><div data-wc-serial-wrap><label for="wc-ser">الرقم التسلسلي البديل</label><input id="wc-ser" dir="ltr" placeholder="عند الاستبدال"></div>' +
        '<div><label for="wc-del">تاريخ التسليم للزبون</label><input type="date" id="wc-del" max="' + ymd() + '"></div></div>' +
        '<label class="wc-chk"><input type="checkbox" id="wc-used"> تمت الاستفادة من الضمان (مرّةً واحدة)</label>' +
      '</div>' +
      '<div class="wc-f"><span data-wc-msg></span><button type="button" data-wc-x>إغلاق</button><button type="button" class="wc-save" data-wc-save>حفظ</button></div></div>';
    root.setAttribute('data-gmt-modal', '');   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١ · seq B1117) */
    doc.body.appendChild(root);
    var $ = function (id) { return root.querySelector('#' + id); }, msg = root.querySelector('[data-wc-msg]');
    var bad = function (t) { msg.style.color = '#b91c1c'; msg.textContent = t; };
    /* الحلّ يحدّد «استُفيد» تلقائياً (إصلاح · استبدال · استرجاع) ويُظهر الرقم البديل للاستبدال — وتبقى قابلةً للتعديل */
    var sync = function (auto) { var r = $('wc-res').value; root.querySelector('[data-wc-serial-wrap]').style.opacity = r === 'replace' ? '1' : '.55'; if (auto) $('wc-used').checked = /^(repair|replace|refund)$/.test(r); };
    $('wc-res').addEventListener('change', function () { sync(true); }); sync(false);
    var fill = function (c) {
      editing = c; root.querySelector('[data-wc-ftitle]').textContent = c ? 'تحديث استخدام ' + dmy(c.received_at) : 'استخدامٌ جديد';
      $('wc-rec').value = c ? String(c.received_at || '').slice(0, 10) : ymd(); $('wc-res').value = c ? c.resolution : 'pending';
      $('wc-cmp').value = c ? c.complaint || '' : ''; $('wc-rep').value = c ? c.inspection_report || '' : ''; $('wc-det').value = c ? c.resolution_details || '' : '';
      $('wc-ser').value = c ? c.replacement_serial || '' : ''; $('wc-del').value = c && c.delivered_at ? String(c.delivered_at).slice(0, 10) : ''; $('wc-used').checked = !!(c && c.consumed); sync(false);
      msg.textContent = ''; try { $('wc-rec').scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {}
    };
    var close = function () { root.remove(); doc.removeEventListener('keydown', onKey, true); };
    var onKey = function (e) { if (e.key === 'Escape' && !doc.getElementById('gmt-wcs')) { e.preventDefault(); close(); } };
    doc.addEventListener('keydown', onKey, true);
    var busy = false;
    /* (BAL-F11) بعد أيّ حركة مخزون: السجلّ بيتحدّث بمكانه بلا ما يضيع اللي عم ينكتب بالنموذج */
    var stockDone = async function (r) {
      busy = false; await load(); list = BY[sid] || [];
      list.forEach(function (c) { var el = root.querySelector('[data-wc-item="' + c.id + '"]'); if (el) el.outerHTML = itemHTML(c); });
      msg.style.color = r.ok ? '#166534' : '#b91c1c'; msg.textContent = r.text;
    };
    var stockClick = async function (b) {
      if (busy) return; busy = true;
      var c = list.filter(function (x) { return String(x.id) === b.getAttribute('data-id'); })[0], a = b.getAttribute('data-wc-stk'), r;
      if (!c || !global.GMTStock) return stockDone(res(false, 'حدّث الصفحة وجرّب'));
      if (a === 'pull') { busy = false; return pullWindow(row, c, list.some(function (x) { return x !== c && mark(x); }), stockDone); }
      msg.style.color = '#5b6472'; msg.textContent = '…';
      try {
        if (a === 'undo') { var m = mark(c); if (!(global.GMTAsk && GMTAsk.confirm && await GMTAsk.confirm('بترجع قطعة وحدة لـ' + m.bl + ':\n' + m.pn, { title: 'رجّع القطعة للمخزون', okText: 'رجّعها' }))) { busy = false; msg.textContent = ''; return; } }
        r = await (a === 'undo' ? undo(c.id) : settle(c.id));
      } catch (e) { r = res(false, NET); }
      return stockDone(r);
    };
    root.addEventListener('click', async function (e) {
      if (e.target === root || e.target.closest('[data-wc-x]')) { if (!busy) close(); return; }
      var ed = e.target.closest('[data-wc-edit]'); if (ed) { fill(list.filter(function (c) { return String(c.id) === ed.getAttribute('data-wc-edit'); })[0] || null); return; }
      var stk = e.target.closest('[data-wc-stk]'); if (stk) return stockClick(stk);
      if (!e.target.closest('[data-wc-save]') || busy) return;
      var rec = $('wc-rec').value, del = $('wc-del').value, today = ymd();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rec)) return bad('أدخل تاريخ الاستلام');
      if (rec > today || (del && del > today)) return bad('التاريخ في المستقبل');
      if (del && del < rec) return bad('تاريخ التسليم قبل تاريخ الاستلام');
      var body = { warranty_short_id: sid, received_at: rec, resolution: $('wc-res').value, complaint: $('wc-cmp').value.trim() || null, inspection_report: $('wc-rep').value.trim() || null,
        resolution_details: $('wc-det').value.trim() || null, replacement_serial: $('wc-ser').value.trim() || null, delivered_at: del || null, consumed: $('wc-used').checked, updated_at: new Date().toISOString() };
      if (body.resolution === 'replace' && !body.replacement_serial && !body.resolution_details) return bad('الاستبدال: اكتب الرقم التسلسلي البديل أو تفاصيل الحلّ');
      /* الضمان مرّةً واحدة: استفادةٌ ثانية تحتاج تأكيدك صراحةً */
      var other = list.filter(function (c) { return c.consumed && (!editing || c.id !== editing.id); })[0];
      if (body.consumed && other) {
        var ok = global.GMTAsk && GMTAsk.confirm ? await GMTAsk.confirm('الضمان استُخدم سابقاً (' + (RES[other.resolution] || '') + ' · ' + dmy(other.received_at) + ').\nالكفالة والضمان مرّةٌ واحدة — تسجيل استفادةٍ ثانية؟', { title: 'الضمان مستخدم', okText: 'سجّلها رغم ذلك', danger: true }) : false;
        if (!ok) return;
      }
      busy = true; msg.style.color = '#5b6472'; msg.textContent = '…';
      try {
        var saved = editing ? await req('PATCH', 'warranty_claims?id=eq.' + encodeURIComponent(editing.id), body) : await req('POST', 'warranty_claims', Object.assign(body, { created_by: who || null }));
        try { global.GMTAudit && await GMTAudit.log({ action: editing ? 'warranty_claim_update' : 'warranty_claim_add', entity: 'warranty_claims', entityId: String((saved && saved[0] && saved[0].id) || (editing && editing.id) || sid), entityName: 'كفالة ' + sid, oldValue: editing ? ((RES[editing.resolution] || editing.resolution || '') + (editing.consumed ? ' · استُفيد' : '')) : null, newValue: (RES[body.resolution] || body.resolution) + (body.consumed ? ' · استُفيد' : ''), sovereign: false }); } catch (_) {} /* (SH-D16e) */
        /* (WAR-F03c) سجلّ قبل/بعد على الكفالة نفسها؛ لا نمرّر تقرير الفحص أو رقم الاستبدال. */
        try {
          if (global.GMTOpLog && GMTOpLog.log) GMTOpLog.log({ action: 'update:warranties', entity: 'warranties', entityId: sid, entityName: 'كفالة ' + sid, field: editing ? 'تحديث استخدام الضمان' : 'استخدام ضمان جديد', oldValue: editing ? ((RES[editing.resolution] || editing.resolution || '') + (editing.consumed ? ' · استُفيد' : '')) : null, newValue: (RES[body.resolution] || body.resolution) + (body.consumed ? ' · استُفيد' : '') + ' · استلام ' + dmy(body.received_at) + (body.delivered_at ? ' · تسليم ' + dmy(body.delivered_at) : ''), reason: body.complaint ? String(body.complaint).slice(0, 120) : null });
        } catch (_) {}
        await load(); close(); if (onDone) try { onDone(); } catch (_) {}
      } catch (err) { busy = false; bad('تعذّر الحفظ: ' + (err.message || err)); }
    });
    return root;
  }

  /* ══ (TASK-0214 · المالك seq 144) صفحة الكفالة للزبون: «يجب ان تتزامن ان الحاله ساريه مفعول ولكن تم استخدامها بسبب حط الاسباب
     مثلا تمت صيانه تم الاستبدال وتاريخ الاستبدال» ══
     قراءةٌ لكفالةٍ واحدة بحقول الزبون فقط (لا «سجّله») · نصوصٌ بصيغة الزبون. */
  var CUST = { pending: 'قيد الفحص لدينا', repair: 'تمت الصيانة (إصلاح)', replace: 'تم الاستبدال', refund: 'تم استرجاع المبلغ', rejected: 'رُفض — خارج الضمان' };
  var CUST_COLS = 'id,warranty_short_id,received_at,complaint,inspection_report,resolution,resolution_details,replacement_serial,delivered_at,consumed';
  function fetchFor(db, sid) {
    if (!db || !sid) return Promise.resolve([]);
    return req('GET', 'warranty_claims?select=' + CUST_COLS + '&warranty_short_id=eq.' + encodeURIComponent(sid) + '&voided=not.is.true&order=received_at.asc,id.asc', null, db).then(function (r) { return Array.isArray(r) ? r : []; });
  }
  /* (TASK-0251 · المالك seq 173) «سيء التنفيذ وخارج الهويه البصريه … طويل … الوانه سيء طريقه الكتابة سيئه … راجع الصفحه وشوف كيف مكتوبه
     وكيف تنسيقها … ورسميه كثير وثم اضع لها مكان ولكن في الاسفل»: لا صندوق بنفسجيّ ولا تحذير — نفس عناصر الوثيقة حرفياً
     (صندوق «ماذا يشمل هذا الضمان» + جدول البيانات بعمود العناوين الرماديّ وأيقونات fa) · صياغة رسمية قصيرة · تقرير الفحص سطران وزرّ «عرض كامل التقرير».
     مكانه أسفل الوثيقة (بعد التوقيع) — يضعه guarantee.html. */
  var SERVICE = { pending: 'قيد الفحص', repair: 'صيانة (إصلاح)', replace: 'استبدال الجهاز', refund: 'استرجاع المبلغ', rejected: 'خارج الضمان' };
  /* سطرٌ واحد تحت الحالة: «استُخدمت خدمة الضمان: استبدال الجهاز · 12/10/2026» أو «الجهاز قيد الفحص لدينا منذ …» أو '' */
  function summary(list) {
    list = list || [];
    var u = list.filter(function (c) { return c.consumed; })[0];
    if (u) return 'استُخدمت خدمة الضمان: ' + (SERVICE[u.resolution] || CUST[u.resolution] || u.resolution) + ' · ' + dmy(u.delivered_at || u.received_at);
    var open1 = list.filter(function (c) { return c.resolution === 'pending'; })[0];
    return open1 ? 'الجهاز قيد الفحص لدينا منذ ' + dmy(open1.received_at) : '';
  }
  function customerHTML(list) {
    list = list || []; if (!list.length) return '';
    var u = list.filter(function (c) { return c.consumed; })[0];
    var L = 'p-4 bg-gray-50 w-1/3 font-bold text-gray-600', V = 'p-4 font-bold text-black', E = 'p-4 font-english text-gray-800';
    var row = function (ic, lbl, val, cls) { return '<tr class="data-row group"><td class="' + L + '"><i class="fas ' + ic + ' ml-2 text-gray-400"></i> ' + lbl + '</td><td class="' + (cls || V) + '">' + val + '</td></tr>'; };
    var item = function (c) {
      var rows = [row('fa-tools', 'نوع الخدمة', esc(SERVICE[c.resolution] || CUST[c.resolution] || c.resolution))];
      rows.push(row('fa-calendar-check', 'تاريخ الاستلام', dmy(c.received_at), E));
      if (c.complaint) rows.push(row('fa-comment-alt', 'الشكوى', esc(c.complaint), 'p-4 text-gray-800'));
      if (c.inspection_report) rows.push(row('fa-clipboard-check', 'نتيجة الفحص',
        '<span class="line-clamp-2" data-wcc-rep>' + esc(c.inspection_report) + '</span>' +
        (String(c.inspection_report).length > 70 ? '<button type="button" class="text-canon-red text-[11px] font-bold mt-1 no-print" onclick="var s=this.previousElementSibling;s.classList.toggle(\'line-clamp-2\');this.textContent=s.classList.contains(\'line-clamp-2\')?\'عرض كامل التقرير\':\'إخفاء\'">عرض كامل التقرير</button>' : ''),
        'p-4 text-gray-800'));
      if (c.resolution_details && c.resolution !== 'replace') rows.push(row('fa-info-circle', 'ملاحظات', esc(c.resolution_details), 'p-4 text-gray-800'));
      if (c.resolution === 'replace' && c.replacement_serial) rows.push(row('fa-barcode', 'الجهاز البديل', '<span dir="ltr">' + esc(c.replacement_serial) + '</span>', 'p-4 font-mono text-gray-800 tracking-wider'));
      if (c.resolution !== 'pending') rows.push(row('fa-calendar-alt', c.resolution === 'replace' ? 'تاريخ الاستبدال' : 'تاريخ التسليم', c.delivered_at ? dmy(c.delivered_at) : 'لم يُسلَّم بعد', E));
      return '<div class="data-table-container mt-3" data-wcc-item><table class="w-full text-sm text-right"><tbody class="divide-y divide-gray-100">' + rows.join('') + '</tbody></table></div>';
    };
    return '<div data-wcc>' +
      '<h4 class="font-bold text-gray-800 mb-1 border-b border-gray-200 pb-2 flex items-center justify-between gap-2">' +
        '<span class="flex items-center gap-2"><i class="fas fa-tools text-canon-red"></i> سجلّ خدمة الضمان</span>' +
        '<span class="font-english text-gray-400 uppercase tracking-wider whitespace-nowrap" style="font-size:9px">Service Record</span></h4>' +
      (u ? '<p class="text-xs text-gray-500 mt-2">تبقى الكفالة سارية حتى تاريخ انتهائها، وتُقدَّم خدمة الضمان مرّةً واحدة.</p>' : '') +
      list.map(item).join('') + '</div>';
  }
  function customerCss() {}   // (TASK-0251) لا أنماط خاصّة — عناصر الوثيقة نفسها

  global.GMTWClaims = { load: load, badge: badge, open: open, used: used, ready: function () { return READY; }, _labels: RES,
    fetchFor: fetchFor, summary: summary, customerHTML: function (l) { customerCss(); return customerHTML(l); }, _cust: CUST };
})(typeof window !== 'undefined' ? window : this);
