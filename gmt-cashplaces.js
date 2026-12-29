/* ═══════════════════════════════════════════════════════════════════════════
   gmt-cashplaces.js — (ACC-F28 · المالك seq 2910 «عندنا تقسيمات … كاش وشام كاش او في حسابي في اوروبا ولكن مجموعهم واحد،
   مجموعهم هو صندوق الاداره … افتح صندوق الاداره اعرف شو معي وين موزعين»)
   التوزيع عرض فوق نفس الرقم: ما بيكتب حركة ولا بيغيّر رصيد الصندوق ولا الربح. الصفوف + «ما توزّع بعد» = رصيد الصندوق دايماً.
   كلّ مكان بعملته (دولار · ليرة جديدة · يورو) وقيمته بالدولار بتتجمّد وقت الحفظ (تغيّر السعر بكرا ما بيخرب التوزيع).
   التخزين: gmt_settings.cash_places = {rows:[{n,cur,v,usd}], at, by, syp, eur}
   ═══════════════════════════════════════════════════════════════════════════ */
(function (G) {
  'use strict';
  var KEY = 'cash_places', IC = '#047857', OC = '#b91c1c', MU = '#475569', C = null, P = null;
  var CUR = { usd: 'دولار', syp: 'ليرة جديدة', eur: 'يورو' };
  var DEF = [{ n: 'كاش دولار', cur: 'usd' }, { n: 'كاش ليرة', cur: 'syp' }, { n: 'شام كاش', cur: 'usd' }, { n: 'حسابي بأوروبا', cur: 'eur' }];
  var num = function (v) { var n = Number(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/٫/g, '.').replace(/[,٬\s]/g, '')); return isFinite(n) ? n : 0; };
  var r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var usd = function (v) { return '$' + Math.abs(r2(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var b = function (v, c) { return '<b dir="ltr"' + (c ? ' style="color:' + c + '"' : '') + '>' + usd(v) + '</b>'; };
  function toUsd(r, rt) { var v = num(r.v); return r2(r.cur === 'syp' ? (rt.syp > 0 ? v / rt.syp : 0) : r.cur === 'eur' ? v * rt.eur : v); }
  function clean(v) { return v && Array.isArray(v.rows) ? { rows: v.rows.filter(function (r) { return r && r.n; }).slice(0, 12).map(function (r) { return { n: String(r.n).slice(0, 40), cur: CUR[r.cur] ? r.cur : 'usd', v: num(r.v), usd: r2(r.usd) }; }), at: v.at || '', by: v.by || '', syp: num(v.syp), eur: num(v.eur) } : null; }
  function sum(p) { p = p === undefined ? P : p; return p ? r2(p.rows.reduce(function (t, r) { return t + r.usd; }, 0)) : 0; }
  async function read(key) { var x = await C.sb('GET', '/rest/v1/gmt_settings?key=eq.' + key + '&select=value'), L = Array.isArray(x) ? x : ((x && x.data) || []), v = L[0] && L[0].value; try { v = typeof v === 'string' ? JSON.parse(v) : v; } catch (_) { v = null; } return v; }
  async function load(ctx) { if (ctx) C = ctx; P = clean(await read(KEY)); return P; }
  /* بطاقة المحاسبة: تحت رصيد الصندوق مباشرةً. cash = نفس الرقم المعروض فوقها */
  function html(cash) {
    var btn = function (t) { return '<button type="button" data-places-open onclick="accCashPlaces()" style="width:100%;min-height:44px;margin-top:8px;border:1px solid #e2e8f0;background:#f1f5f9;color:#0f172a;border-radius:12px;padding:10px;font:inherit;font-size:13px;font-weight:900;cursor:pointer;">' + t + '</button>'; };
    var box = function (h) { return '<section data-places style="background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:12px;margin-bottom:12px;color:#0f172a;"><div style="font-size:14px;font-weight:900;">وين موزّعين؟</div>' + h + '</section>'; };
    var say = function (t) { return '<div style="font-size:12.5px;font-weight:700;color:' + MU + ';line-height:1.8;margin-top:4px;">' + t + '</div>'; };
    if (cash < -0.004) return box(say('الصندوق مسجَّل ناقص، فالتوزيع بيصير صحيح بعد «جرد الصناديق».') + btn('عدّ حسب المكان'));
    if (!P || !P.rows.length) return box(say('كاش، شام كاش، حساب أوروبا… اكتب قدّيش بكلّ مكان، ومجموعهن هو الصندوق.') + btn('وزّع المبلغ'));
    var left = r2(cash - sum()), sym = { usd: '', syp: ' ليرة', eur: ' €' };
    return box('<div style="display:grid;gap:6px;margin-top:8px;">' + P.rows.map(function (r) {
      return '<div data-place style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f8fafc;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:800;"><span style="min-width:0;overflow-wrap:anywhere;">' + esc(r.n) + (r.cur === 'usd' ? '' : '<small dir="ltr" style="display:block;text-align:right;color:' + MU + ';font-size:12px;">' + r2(r.v).toLocaleString('en-US') + sym[r.cur] + '</small>') + '</span>' + b(r.usd) + '</div>'; }).join('') +
      (Math.abs(left) > 0.004 ? '<div data-places-left="' + left + '" style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:' + (left > 0 ? '#ecfdf5' : '#fef2f2') + ';border-radius:12px;padding:9px 12px;font-size:13px;font-weight:800;color:' + (left > 0 ? IC : OC) + ';"><span>' + (left > 0 ? 'باقي بلا توزيع' : 'موزّع زيادة عن الصندوق') + '</span>' + b(left, left > 0 ? IC : OC) + '</div>' : '') +
      '<div data-places-total style="display:flex;justify-content:space-between;gap:8px;background:#0f172a;color:#fff;border-radius:12px;padding:10px 12px;font-size:14px;font-weight:900;"><span>المجموع = الصندوق</span>' + b(cash) + '</div></div>' +
      (P.at ? say('آخر توزيع: <span dir="ltr">' + esc(String(P.at).slice(0, 10).split('-').reverse().join('/')) + '</span>' + (P.by ? ' · ' + esc(P.by) : '')) : '') + btn('عدّل التوزيع'));
  }
  /* o.total = رصيد الصندوق (null بالجرد: المعدود هو المجموع) · o.count = من نافذة الجرد · o.saved(sum) */
  async function open(o) {
    o = o || {}; if (o.ctx) C = o.ctx; var M = G.GMTModal.open({ id: 'gmt-cashplaces' }); M.el.setAttribute('data-gmt-modal', ''); M.body.innerHTML = '<div style="padding:30px;text-align:center;font-weight:800;">لحظة…</div>';
    var rt = { syp: Number(C.rate()) || 0, eur: 0 }, busy = false, base;
    try { base = await load(); var e = await read('eur_usd_rate'); rt.eur = num(e && e.rate) || 0; } catch (x) { M.body.innerHTML = '<div style="padding:24px;text-align:center;font-weight:800;color:' + OC + ';">تعذّرت القراءة: ' + esc((x && x.message) || x) + '</div>'; return; }   /* بلا قراءة ما منفتح فاضي ⇐ الحفظ كان بيمحي التوزيع القديم */
    var R = (base && base.rows.length ? base.rows : DEF).map(function (r) { return { n: r.n, cur: r.cur, v: r.v ? String(r.v) : '' }; });
    var S = 'width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px;min-height:44px;font:inherit;font-size:16px;font-weight:800;min-width:0;';
    var tot = function () { return r2(R.reduce(function (t, r) { return t + toUsd(r, rt); }, 0)); };
    function foot() { var t = tot(), L = o.total == null ? 0 : r2(o.total - t), need = R.some(function (r) { return num(r.v) && r.cur !== 'usd' && !(rt[r.cur] > 0); });
      return '<div style="display:flex;justify-content:space-between;background:#0f172a;color:#fff;border-radius:12px;padding:10px 12px;font-size:14px;font-weight:900;"><span>المجموع</span>' + b(t) + '</div>' +
        (need ? '<div style="color:' + OC + ';font-size:12.5px;font-weight:800;margin-top:6px;">اكتب سعر الصرف حتى ينحسب المجموع.</div>' : '') +
        (o.total == null || o.total < -0.004 ? '' : '<div data-cp-left style="font-size:13px;font-weight:800;margin-top:6px;color:' + (Math.abs(L) < 0.005 ? IC : OC) + ';">' + (Math.abs(L) < 0.005 ? 'مطابق للصندوق ' + b(o.total) : 'الصندوق ' + b(o.total) + ' ⇐ ' + (L > 0 ? 'ناقص توزيع ' : 'زايد ') + b(L)) + '</div>'); }
    function paint() {
      M.body.innerHTML = '<div data-gmt-title="توزيع الصندوق" style="font-family:Cairo,Tahoma,sans-serif;direction:rtl;font-weight:700;color:#0f172a;"><h2 style="font-size:17px;font-weight:900;margin:0 0 4px;">' + (o.count ? 'عدّ صندوق الإدارة حسب المكان' : 'وين موزّعين؟') + '</h2>' +
        '<div style="font-size:12.5px;color:' + MU + ';line-height:1.8;margin-bottom:10px;">' + (o.count ? 'اكتب قدّيش بكلّ مكان. المجموع بينكتب لحاله بخانة الصندوق بالجرد.' : 'اكتب قدّيش بكلّ مكان. هاد توزيع بس: رصيد الصندوق ما بيتغيّر.') + '</div>' +
        R.map(function (r, i) { return '<div data-cp-row="' + i + '" style="display:grid;grid-template-columns:1fr 96px 44px;gap:6px;background:#f8fafc;border-radius:12px;padding:8px;margin-bottom:8px;"><input data-f="n" aria-label="اسم المكان" maxlength="40" value="' + esc(r.n) + '" style="' + S + 'font-size:14px;"><select data-f="cur" aria-label="العملة" style="' + S + 'font-size:13px;">' + Object.keys(CUR).map(function (k) { return '<option value="' + k + '"' + (k === r.cur ? ' selected' : '') + '>' + CUR[k] + '</option>'; }).join('') + '</select><button type="button" data-cp-del="' + i + '" aria-label="شيل المكان" style="border:1px solid #e2e8f0;background:#fff;border-radius:10px;min-height:44px;font-size:16px;color:' + OC + ';cursor:pointer;">✕</button>' +
          '<input data-f="v" aria-label="المبلغ" inputmode="decimal" dir="ltr" placeholder="0" value="' + esc(r.v) + '" style="' + S + 'grid-column:1/-1;text-align:center;font-weight:900;"></div>'; }).join('') +
        '<button type="button" data-cp-add style="width:100%;min-height:44px;border:1.5px dashed #cbd5e1;background:#fff;border-radius:12px;font:inherit;font-size:13px;font-weight:900;cursor:pointer;margin-bottom:8px;">إضافة مكان</button>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;"><label style="font-size:12px;font-weight:800;color:' + MU + ';">ليرة جديدة مقابل الدولار<input data-rate="syp" inputmode="decimal" dir="ltr" value="' + esc(rt.syp || '') + '" style="' + S + 'text-align:center;"></label><label style="font-size:12px;font-weight:800;color:' + MU + ';">اليورو بالدولار<input data-rate="eur" inputmode="decimal" dir="ltr" value="' + esc(rt.eur || '') + '" style="' + S + 'text-align:center;"></label></div>' +
        '<div data-cp-foot aria-live="polite">' + foot() + '</div><button type="button" data-cp-save style="width:100%;min-height:48px;margin-top:10px;border:0;border-radius:12px;background:' + IC + ';color:#fff;font:inherit;font-size:14.5px;font-weight:900;cursor:pointer;">احفظ</button></div>';
    }
    paint();
    M.body.oninput = M.body.onchange = function (e) { var t = e.target, w = t.closest('[data-cp-row]'), q = t.getAttribute('data-rate'); if (q) rt[q] = num(t.value); else if (w) R[+w.getAttribute('data-cp-row')][t.getAttribute('data-f')] = t.value; else return; M.body.querySelector('[data-cp-foot]').innerHTML = foot(); };
    M.body.onclick = async function (e) {
      var d = e.target.closest('[data-cp-del]'); if (d) { R.splice(+d.getAttribute('data-cp-del'), 1); return paint(); }
      if (e.target.closest('[data-cp-add]')) { if (R.length < 12) R.push({ n: '', cur: 'usd', v: '' }); paint(); var L = M.body.querySelectorAll('[data-f="n"]'); if (L.length) L[L.length - 1].focus(); return; }
      if (!e.target.closest('[data-cp-save]') || busy) return;
      if (R.some(function (r) { return num(r.v) && !String(r.n).trim(); })) return C.toast('في مبلغ بلا اسم مكان', 'err');
      if (R.some(function (r) { return num(r.v) && r.cur !== 'usd' && !(rt[r.cur] > 0); })) return C.toast('اكتب سعر الصرف', 'err');
      if (R.some(function (r) { return num(r.v) < 0; })) return C.toast('المبلغ ما بيصير تحت الصفر', 'err');
      busy = true;
      try {
        var v = { rows: R.filter(function (r) { return String(r.n).trim(); }).map(function (r) { return { n: String(r.n).trim(), cur: r.cur, v: num(r.v), usd: toUsd(r, rt) }; }), at: new Date().toISOString(), by: (G.GMTRole && G.GMTRole.name && G.GMTRole.name()) || '', syp: rt.syp, eur: rt.eur };
        await C.sb('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: KEY, value: JSON.stringify(v) }, { Prefer: 'resolution=merge-duplicates,return=minimal' });
        var old = P; P = clean(v); try { C.audit('cash_places', (old ? usd(sum(old)) : '—'), usd(sum())); } catch (_) {}
        C.toast('انحفظ التوزيع: ' + usd(sum()), 'ok'); M.close(); if (o.saved) await o.saved(sum());
      } catch (x) { C.toast('ما انحفظ: ' + ((x && x.message) || x), 'err'); } finally { busy = false; }
    };
  }
  G.GMTCashPlaces = { load: load, html: html, open: open, sum: sum, get: function () { return P; } };
})(typeof window !== 'undefined' ? window : globalThis);
