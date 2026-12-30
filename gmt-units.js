/* ═══ gmt-units.js — «سجلّ القطع» (SH-Y01 · المالك seq 2714 · موافقة 3141) ═══
   كلّ جهاز إله رقم عنّا (U-000123) وتاريخ ما بينمسح: وصل · انباع · انتقل · رجع · تصلّح، ومين عملها. الغلط بيتصحّح بسطر جديد مربوط بالقديم.
   القراءة والكتابة من باب واحد بالقاعدة (gmt_unit) وبجلسة الموظّف؛ الجداول نفسها مسكّرة. ما بتعرض كلفة. تجربة القاعدة: tests/sql/run_sh_y01.sh
   GMTUnits.open(رقم) — نافذة تاريخ جهاز (من المسحة أو الصيانة) · GMTUnits.mount(عنصر, {q}) — القائمة والبحث · GMTUnits.mountHistory(عنصر, رقم) — تاريخ جهاز واحد (بيسكت إذا ما في شي) */
(function (g) {
  'use strict';
  if (g.GMTUnits) return;
  var ST = { stock: { in_stock: 'بالمخزون', sold: 'مبيع', returned: 'مرتجع', warranty: 'بالكفالة', void: 'رقمه ملغى' },
    repair: { new: 'ناطر يشحن', shipped: 'بالطريق إلنا', received: 'وصل لعنّا', checking: 'عم ينفحص', report: 'ناطر موافقة الزبون', repairing: 'عم يتصلّح', ready: 'جاهز للإرجاع', returned: 'رجع للزبون', cancelled: 'ملغى' } };
  var EV = { registered: 'تسجّل رقمه', purchase_received: 'وصل من الشراء', purchase_linked: 'انربط بفاتورة شرائه', in_stock: 'دخل المخزون', sold: 'انباع', returned: 'رجع من الزبون', transfer: 'انتقل', warranty: 'انعملت كفالته', custody_out: 'طلع أمانة أو إعارة', custody_back: 'رجع من الأمانة', custody_sold: 'انباع عند يلي معه', missing: 'تعدّلت النواقص', cost: 'تعدّلت بيانات الشراء',
    void: 'انلغى الرقم', note: 'ملاحظة', correct: 'تصحيح', place: 'تغيّر مكانه', seen: 'تغيّر وضعه وما انكتب ليش' };
  var KIND = { stock: 'جهاز من بضاعتنا', repair: 'جهاز زبون للصيانة' }, BR = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function say(t, k) { try { g.GMTUI.toast(t, k || 'ok'); } catch (_) {} }
  function dt(v) { var d = new Date(v); return v && !isNaN(d) ? d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''; }
  function st(u, s) { return (ST[u.kind] || {})[s] || s || ''; }
  function H() { var D = g.GMT_DB.MAIN; return { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }; }
  async function rpc(op, p) {
    var r = await g.fetch(g.GMT_DB.MAIN.url + '/rest/v1/rpc/gmt_unit', { method: 'POST', headers: H(), body: JSON.stringify({ p_op: op, p: p || {} }) }), j = null;
    try { j = await r.json(); } catch (_) {}
    if (r.ok) return j;
    var t = String((j && j.message) || ''), e = new Error(r.status === 404 ? 'سجلّ القطع لسّا ما اشتغل بالقاعدة' : /GMT_LOGIN/.test(t) ? 'ادخل على حسابك من جديد، وبعدها افتح السجلّ' : /^GMT: /.test(t) ? t.slice(5) : 'ما وصلنا للقاعدة. تأكّد من النت وجرّب من جديد');
    e.off = r.status === 404; throw e;
  }
  async function branches() { if (BR) return; try { var r = await g.fetch(g.GMT_DB.MAIN.url + '/rest/v1/inv_columns?select=key_name,display_name', { headers: H() }); if (r.ok) { BR = {}; (await r.json()).forEach(function (c) { BR[c.key_name] = c.display_name || c.key_name; }); } } catch (_) {} }
  function br(k) { return k ? (BR || {})[k] || k : ''; }
  var opN = 0; function opKey() { return 'u' + Date.now().toString(36) + '-' + (++opN) + '-' + Math.random().toString(36).slice(2, 10); }

  function css() {
    if (document.getElementById('gun-css')) return; var s = document.createElement('style'); s.id = 'gun-css';
    s.textContent = '.gun-b{min-height:44px;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:11px;padding:8px 14px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}.gun-b.k{background:#D5001C;border-color:#D5001C;color:#fff}.gun-b[aria-pressed=true]{background:#111;border-color:#111;color:#fff}.gun-b:disabled{opacity:.55}' +
      '.gun-in{width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid #cbd5e1;border-radius:11px;padding:9px 12px;font:inherit;font-size:16px;background:#fff;color:#0f172a}.gun-f{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}' +
      '.gun-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:10px}.gun-c{display:block;width:100%;text-align:start;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px;font:inherit;color:#0f172a;cursor:pointer}.gun-c:hover,.gun-c:focus-visible{border-color:#111}' +
      '.gun-t{font-weight:800;overflow-wrap:anywhere}.gun-m{font-size:13px;color:#5b6472;overflow-wrap:anywhere}.gun-s{display:inline-block;background:#f1f5f9;border-radius:99px;padding:2px 10px;font-size:12.5px;font-weight:800}.gun-u{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;margin-bottom:12px}' +
      '.gun-e{border-top:1px solid #eef2f6;padding:10px 0}.gun-e:first-child{border-top:0}.gun-e b{font-weight:800}.gun-w{color:#9a3412;font-weight:800}.gun-x{margin:6px 0 0;padding:8px 10px;background:#f0fdf4;border-radius:10px;font-size:13.5px}.gun-lnk{border:0;background:none;color:#1d4ed8;font:inherit;font-size:13px;font-weight:800;cursor:pointer;min-height:44px;padding:4px 6px}.gun-em{text-align:center;color:#5b6472;padding:24px 8px}';
    document.head.appendChild(s);
  }
  /* سطر واحد بالتاريخ + تصحيحاته تحته */
  function evHtml(u, x, fix, admin, o) {
    var t = x.ev === 'state' ? (x.from ? 'صار: ' : '') + st(u, x.to) : (EV[x.ev] || x.ev), sub = [dt(x.at), x.by, x.ref, x.branch ? br(x.branch) : ''].filter(Boolean).map(esc).join(' · ');
    if (x.ev === 'seen' && x.from) t += ' (من «' + st(u, x.from) + '» لـ«' + st(u, x.to) + '»)';
    return '<div class="gun-e" data-ev="' + x.id + '"><b' + (x.ev === 'seen' ? ' class="gun-w"' : '') + '>' + esc(t) + '</b>' + (x.note ? ': ' + esc(x.note) : '') + (x.off && x.ev !== 'seen' ? ' <span class="gun-w" style="font-size:12.5px">خارج الترتيب المعتاد</span>' : '') +
      '<div class="gun-m">' + sub + '</div>' + (x.reason ? '<div class="gun-m">السبب: ' + esc(x.reason) + '</div>' : '') + (o ? shipHtml(o) : '') +
      fix.map(function (f) { return '<div class="gun-x"><b>تصحيح:</b> ' + esc(f.note) + '<div class="gun-m">السبب: ' + esc(f.reason) + ' · ' + esc(f.by) + ' · ' + dt(f.at) + '</div></div>'; }).join('') +
      (admin ? '<button type="button" class="gun-lnk" data-fix="' + x.id + '">صحّح هالسطر</button>' : '') + '<div data-form></div></div>';
  }
  /* وين القطعة هلّق: آخر حركة أمانة بلا رجوع ولا بيع بعدها */
  function away(u) { var r = ''; (u.events || []).forEach(function (x) { if (x.ev === 'custody_out') r = x.ref || 'أمانة'; else if (/^(custody_back|custody_sold|sold|returned|void)$/.test(x.ev)) r = ''; }); return r; }
  /* شحن القطعة: من فاتورة بيعها للأوردر المربوط فيها. قراءة بس، وإذا ما لقى بيسكت */
  async function ships(U) {
    var M = {}, inv = []; U.forEach(function (u) { (u.events || []).forEach(function (x) { if (x.ev === 'sold' && x.ref && inv.indexOf(x.ref) < 0) inv.push(x.ref); }); }); if (!inv.length) return M;
    var get = async function (p) { var r = await g.fetch(g.GMT_DB.MAIN.url + '/rest/v1/' + p, { headers: H() }); if (!r.ok) throw new Error(r.status); return r.json(); };
    try {
      var I = (await get('invoices?select=inv_number,order_id&order_id=not.is.null&inv_number=in.(' + encodeURIComponent(inv.slice(0, 40).map(function (x) { return '"' + String(x).replace(/["\\]/g, '') + '"'; }).join(',')) + ')')) || []; if (!I.length) return M;
      var O = {}; ((await get('gmt_orders?select=id,serial_code,status,shipping_company,tracking_number,shipped_at,delivered_at,returned_at&id=in.(' + I.map(function (x) { return Number(x.order_id); }).filter(Boolean).join(',') + ')')) || []).forEach(function (o) { O[o.id] = o; });
      I.forEach(function (x) { if (O[x.order_id]) M[x.inv_number] = O[x.order_id]; });
    } catch (_) {}
    return M;
  }
  function shipHtml(o) {
    var t = o.returned_at || o.status === 'returned' ? 'رجع من الشحن' : o.delivered_at || o.status === 'completed' ? 'وصل للزبون' : o.shipped_at || o.status === 'shipped' ? 'بالطريق للزبون' : 'عم يتجهّز للشحن';
    return '<div class="gun-m" data-ship><b>الشحن: ' + t + '</b> · أوردر <span dir="ltr">' + esc(o.serial_code || o.id) + '</span>' + (o.shipping_company ? ' · ' + esc(o.shipping_company) : '') + (o.tracking_number ? ' · تتبّع <span dir="ltr">' + esc(o.tracking_number) + '</span>' : '') +
      [['طلع', o.shipped_at], ['وصل', o.delivered_at], ['رجع', o.returned_at]].map(function (d) { return d[1] ? ' · ' + d[0] + ' <span dir="ltr">' + dt(d[1]) + '</span>' : ''; }).join('') + '</div>';
  }
  function unitHtml(u, admin, S) {
    var E = u.events || [], F = E.filter(function (x) { return x.ev === 'correct'; }), L = E.filter(function (x) { return x.ev !== 'correct'; }).slice().reverse(), aw = away(u);
    return '<div class="gun-u" data-unit="' + u.id + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b dir="ltr">' + esc(u.code) + '</b><span class="gun-s">' + esc(aw && u.state === 'in_stock' ? 'برّا: ' + aw : st(u, u.state)) + '</span>' + (u.place ? '<span class="gun-s">' + esc(br(u.place)) + '</span>' : '') + '</div>' +
      '<div class="gun-t" style="margin-top:6px">' + esc(u.title || 'بلا اسم') + '</div><div class="gun-m">' + KIND[u.kind] + (u.serial ? ' · <span dir="ltr">' + esc(u.serial) + '</span>' : '') + (u.ref ? ' · <span dir="ltr">' + esc(u.ref) + '</span>' : '') + '</div>' +
      (u.who ? '<div class="gun-m">الزبون: ' + esc(u.who) + (u.phone ? ' · <span dir="ltr">' + esc(u.phone) + '</span>' : '') + '</div>' : '') +
      '<div class="gun-f"><button type="button" class="gun-b" data-note>زيد ملاحظة</button></div><div data-nform></div><div data-tl>' + (L.length ? L.map(function (x) { return evHtml(u, x, F.filter(function (f) { return f.corrects === x.id; }), admin, x.ev === 'sold' && S ? S[x.ref] : null); }).join('') : '<div class="gun-em">ما في أحداث لسّا</div>') + '</div></div>';
  }
  /* نموذج صغير بمكانه: ملاحظة أو تصحيح. اللي انكتب ما بيضيع إذا وقع النت، والكبسة مرّتين = سطر واحد */
  function form(box, fix, send) {
    if (box.firstChild) { box.innerHTML = ''; return; }
    var key = opKey(), id = 'gun' + (++opN);
    box.innerHTML = '<label for="' + id + 'n" style="display:block;font-weight:800;font-size:14px;margin:8px 0 4px">' + (fix ? 'شو الصحيح؟' : 'الملاحظة') + '</label><textarea id="' + id + 'n" class="gun-in" rows="2" maxlength="500"></textarea>' +
      (fix ? '<label for="' + id + 'r" style="display:block;font-weight:800;font-size:14px;margin:8px 0 4px">ليش عم تصحّح؟</label><input id="' + id + 'r" class="gun-in" maxlength="300"><div class="gun-m" style="margin-top:6px">السطر القديم بيضلّ ظاهر، والتصحيح بينكتب تحته باسمك.</div>' : '') +
      '<div class="gun-f"><button type="button" class="gun-b k" data-ok>احفظ</button><button type="button" class="gun-b" data-no>إلغاء</button></div>';
    var n = box.querySelector('textarea'), r = box.querySelector('input'); n.focus();
    box.querySelector('[data-no]').onclick = function () { box.innerHTML = ''; };
    box.querySelector('[data-ok]').onclick = async function () {
      if (n.value.trim().length < 2) { say(fix ? 'اكتب شو الصحيح' : 'اكتب الملاحظة', 'warn'); n.focus(); return; }
      if (fix && r.value.trim().length < 3) { say('اكتب سبب التصحيح', 'warn'); r.focus(); return; }
      var b = this; b.disabled = true;
      try { await send({ op: key, note: n.value.trim(), reason: r ? r.value.trim() : null }); } catch (e) { b.disabled = false; say(e.message, 'err'); }
    };
  }
  function wire(el, reload) {
    el.onclick = function (e) {
      var b = e.target.closest('button'), U = b && b.closest('[data-unit]'); if (!U) return; var id = Number(U.dataset.unit);
      if (b.hasAttribute('data-note')) form(U.querySelector('[data-nform]'), false, async function (p) { await rpc('note', Object.assign({ unit: id }, p)); say('انكتبت الملاحظة'); await reload(); });
      else if (b.dataset.fix) form(b.parentNode.querySelector('[data-form]'), true, async function (p) { await rpc('correct', Object.assign({ unit: id, event: Number(b.dataset.fix) }, p)); say('انكتب التصحيح'); await reload(); });
    };
  }
  /* الماسح أو الكتابة بلا أصفار وشرطة: r3 ⇒ R-00003 · u12 ⇒ U-000012 */
  function norm(q) { q = String(q == null ? '' : q).trim(); var m = /^([ru])[-\s]?(\d{1,9})$/i.exec(q); if (!m) return q; var k = m[1].toUpperCase(), n = String(Number(m[2])), w = k === 'R' ? 5 : 6; while (n.length < w) n = '0' + n; return k + '-' + n; }
  function isCode(q) { return /^(R-\d{5,}|U-\d{6,})$/.test(norm(q)); }
  async function history(el, q, quiet) {
    q = norm(q); css(); var go = async function () { var r = await rpc('track', { q: q }); await branches(); var U = (r && r.units) || [], S = await ships(U); el.innerHTML = U.length ? U.map(function (u) { return unitHtml(u, r.admin, S); }).join('') : quiet ? '' : '<div class="gun-em">ما لقينا قطعة بهالرقم</div>'; return U.length; };
    wire(el, go);
    async function first() { try { return await go(); } catch (e) { if (quiet) { el.innerHTML = ''; return 0; } el.innerHTML = err(e); var a = el.querySelector('[data-again]'); if (a) a.onclick = function () { this.disabled = true; first(); }; return 0; } }
    return first();
  }
  function err(e) { return '<div class="gun-em" role="alert">' + esc(e.message) + (e.off ? '' : '<br><button type="button" class="gun-b" data-again style="margin-top:10px">جرّب من جديد</button>') + '</div>'; }

  function mount(el, o) {
    css(); var F = '', q = (o && o.q) || '', n = 0, t = 0;
    el.innerHTML = '<div class="gun-m" style="margin-bottom:8px">كلّ جهاز إله رقم وتاريخ ما بينمسح. اكبس على الجهاز لتشوف تاريخه.</div><input class="gun-in" type="search" aria-label="بحث بسجلّ القطع" placeholder="ابحث بالاسم أو السيريال أو رقم الصيانة"><div class="gun-f">' +
      [['', 'الكلّ'], ['stock', 'بضاعتنا'], ['repair', 'أجهزة الزباين']].map(function (f) { return '<button type="button" class="gun-b" data-k="' + f[0] + '" aria-pressed="' + (f[0] === F) + '">' + f[1] + '</button>'; }).join('') + '</div><div data-gun-l aria-live="polite"></div>';
    var I = el.querySelector('input'), L = el.querySelector('[data-gun-l]'); I.value = q;
    async function load() {
      var my = ++n; L.onclick = null; L.innerHTML = '<div class="gun-em">عم حمّل السجلّ…</div>';
      try {
        var r = await rpc('list', { q: q, kind: F }); await branches(); if (my !== n) return; var U = r.units || [];
        L.innerHTML = U.length ? '<div class="gun-m" style="margin-bottom:8px">' + (U.length < r.total ? 'عم نعرض ' + U.length + ' من ' + r.total : 'العدد: ' + U.length) + '</div><div class="gun-l">' + U.map(function (u) {
          return '<button type="button" class="gun-c" data-open="' + esc(u.code) + '"><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b dir="ltr">' + esc(u.code) + '</b><span class="gun-s">' + esc(st(u, u.state)) + '</span></span><span class="gun-t" style="display:block;margin-top:6px">' + esc(u.title || 'بلا اسم') + '</span><span class="gun-m" style="display:block">' +
            [KIND[u.kind], u.serial && '<span dir="ltr">' + esc(u.serial) + '</span>', u.ref && '<span dir="ltr">' + esc(u.ref) + '</span>', u.place && esc(br(u.place)), u.last_at && dt(u.last_at)].filter(Boolean).join(' · ') + '</span></button>'; }).join('') + '</div>'
          : '<div class="gun-em">' + (q || F ? 'ما في قطع بهالبحث' : 'السجلّ فاضي. أوّل ما يتسجّل رقم جهاز أو طلب صيانة بيطلع هون لحاله.') + '</div>';
        L.onclick = function (e) { var b = e.target.closest('[data-open]'); if (b) one(b.dataset.open); };
      } catch (e) { if (my === n) { L.innerHTML = err(e); L.onclick = function (x) { if (x.target.closest('[data-again]')) load(); }; } }
    }
    function one(code) {
      n++; L.onclick = null; L.innerHTML = '<div class="gun-f" style="margin-top:0"><button type="button" class="gun-b" data-back>→ رجوع للقائمة</button></div><div data-gun-h><div class="gun-em">عم حمّل التاريخ…</div></div>';
      L.querySelector('[data-back]').onclick = load; history(L.querySelector('[data-gun-h]'), code); try { L.scrollIntoView({ block: 'nearest' }); } catch (_) {}
    }
    I.oninput = function () { clearTimeout(t); t = setTimeout(function () { q = I.value.trim(); load(); }, 350); };
    el.querySelector('.gun-f').onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; F = b.dataset.k; [].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); }); load(); };
    if (o && o.open) { one(o.open); } else load();
  }
  async function open(code) {
    var w = g.GMTModal.open({ title: 'تاريخ الجهاز ' + norm(code), size: 'md', body: '<div data-hs><div class="gun-em">عم حمّل التاريخ…</div></div>' }); css();
    await history(w.body.querySelector('[data-hs]'), code); return w;
  }
  g.GMTUnits = { open: open, norm: norm, isCode: isCode, rpc: rpc, st: st, mount: mount, mountHistory: function (el, q) { return history(el, q, true); } };
})(window);
