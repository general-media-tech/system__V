/* gmt-brain-money.js — (BRAIN-Y02) العقل بيجاوب عن صندوق الإدارة والديون بنفس حساب «المحاسبة»: GMTLedger.liveCash وGMTDebts.
   قراءة فقط (GET) · للإدارة بس · إذا أيّ مصدر ما انقرا ⇐ ما منعطي رقم. */
(function (g) {
  'use strict';
  var LIBS = [['GMTLedger', 'gmt-ledger.js?v=20261215b1158'], ['GMTPoPay', 'gmt-popay.js?v=20261215b2693'], ['GMTDebts', 'gmt-debts.js?v=20261215b2693']];
  function need(x) {
    if (g[x[0]]) return Promise.resolve();
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = x[1]; s.onload = function () { res(); }; s.onerror = function () { rej(new Error(x[1])); }; document.head.appendChild(s); });
  }
  var num = function (v) { return Number(v) || 0; }, r2 = function (v) { return Math.round(num(v) * 100) / 100; };

  /* ── شو المطلوب؟ n = السؤال موحَّد الحروف (ا · ه · ي) ── */
  function intent(n) {
    n = ' ' + n + ' ';
    if (/^ (?:اعطيني |بدي )?(?:ملخص|خلاصه)(?: اليوم| يومي| مبارح| الشغل)? $|^ شو (?:الوضع|وضع الشغل) (?:اليوم |هلق )?$/.test(n)) return { brief: true };
    if (/ (?:كيف|شلون|وين|ليش|اكتب|سجل|ضيف|اضف|سدد|ادفع|حط|حطلي|قيد|الغي|احذف|صلح|اعمل) /.test(n)) return null;
    if (/صندوق (?:ال)?(?:اداره|مركزي|مركز)|(?:كاش|سيوله|مصاري) (?:ال)?اداره/.test(n) || /^ (?:كم|قديش|قدي|اديش|شو) (?:في |عنا |عندي |مجود |موجود )?(?:بال|ب)?صندوق (?:هلق |هلا |اليوم |حاليا )?$/.test(n)) return { box: true };
    if (!/ [وبل]{0,2}(?:ال)?(?:دين|ديون|الديون|مديون|مديونين)(?:ه|ها|هم|نا|ي|ك|كم)? | عليه دين | عليهم دين | مين عليه | مين (?:اله|له|الو) /.test(n)) return null;
    var i = / (?:علينا|عليي|مورد|موردين|الموردين|للمورد|للموردين|المورد) | (?:الناس|الزباين) علينا /.test(n), me = / (?:النا|الي|لنا|عليه|عليهم|الزباين|زباين|زبائن|الزبائن|زبون) | مين عليه /.test(n);
    return { dir: i && !me ? 'i' : me && !i ? 'me' : null };
  }

  var CACHE = null;
  async function load(io) {
    if (CACHE && Date.now() - CACHE.at < 60000) return CACHE;
    for (var i = 0; i < LIBS.length; i++) await need(LIBS[i]);
    var R = await Promise.all([
      io.all('invoices?select=*&order=created_at.desc'), io.all('branch_transfers?order=created_at.desc'), io.all('invoice_commissions?order=created_at.desc'),
      io.all('gmt_expenses?order=created_at.desc'), io.get('gmt_fin_moves?order=at.desc,created_at.desc&limit=2000'), io.all('gmt_debt_events?order=created_at.desc'),
      io.get('import_log?order=created_at.desc&limit=1000'), io.all('gmt_manual_debts?order=created_at.desc'), io.get('gmt_po_payments?select=id&limit=1'),
      io.get('gmt_settings?key=in.(acc_opening_balance,fin_cfg)&select=key,value')]);
    if (!R.every(Array.isArray)) return null;
    await g.GMTPoPay.loadAll(); if (g.GMTPoPay.ready && !g.GMTPoPay.ready()) return null;
    var set = {}; R[9].forEach(function (x) { set[x.key] = x.value; });
    if (!g.GMT_FIN && set.fin_cfg) try { g.GMT_FIN = JSON.parse(set.fin_cfg); } catch (_) {}
    var D = g.GMTDebts, poPays = []; R[6].forEach(function (p) { poPays = poPays.concat(g.GMTPoPay.of(p.id)); });
    var ctx = { invoices: R[0], transfers: R[1], comm: R[2], expenses: R[3].filter(function (e) { return !e.voided; }), isMgmt: function (k) { return !!(g.GMTBranch && g.GMTBranch.isMgmt(k)); },
      isExcluded: function (k) { return !!(g.GMTTransit && g.GMTTransit.is(k)); }, opening: parseFloat(set.acc_opening_balance) || 0, debtEvents: R[5], finMoves: R[4], poPays: poPays };
    var manual = D.enrich(R[7].filter(function (d) { return !d.voided; }), R[5]);
    var credit = R[0].filter(function (v) { return v.sale_type === 'آجل (شحن)' || num(v.remaining_amount) > 0; });
    var sale = D.lessCollected(credit, D.invColBy(R[1])).filter(D.isOpenSale).map(D.fromSale);
    var debts = manual.filter(function (d) { return !D.isJam(d); }).concat(sale, D.purchaseRows(R[6])).filter(D.isOpen);
    CACHE = { at: Date.now(), box: g.GMTLedger.liveCash(ctx), debts: debts, way: R[6].filter(function (p) { return p.status === 'transit' && p.inv_type !== 'instant'; }).length };
    return CACHE;
  }

  async function answer(want, q, io, h, norm) {
    var X = await load(io);
    if (!X) return '⚠️ ما قدرت أقرا كلّ مصادر المحاسبة هلّق، فما رح أعطيك رقم ناقص. جرّب كمان مرّة.';
    var $ = function (v) { return '<b dir="ltr">$' + Math.abs(r2(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</b>'; };
    var foot = function (tab, name) { return '<br><span style="font-size:11px;color:#526077">⚡ نفس حساب <a href="admin_pos.html?tab=' + tab + '">' + name + '</a> — بلا استهلاك رصيد</span>'; };
    if (want.brief) {
      var now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), y0 = new Date(d0); y0.setDate(y0.getDate() - 1);
      var S = io.sales ? await Promise.all([io.sales({ a: d0, b: null }), io.sales({ a: y0, b: d0 })]) : [null, null];
      var sum = function (dir) { return X.debts.reduce(function (s, d) { return s + (d.direction === dir ? g.GMTDebts.remainOf(d) : 0); }, 0); };
      var line = function (t, v) { return '• ' + t + ': ' + v; }, sales = function (s) { return s ? $(s.total) + ' (' + s.inv + ' فاتورة · ' + s.ord + ' أوردر)' : 'ما انقرت'; };
      return '🌅 <b>ملخّص اليوم</b><br>' + [line('مبيعات اليوم', sales(S[0])), line('مبيعات مبارح', sales(S[1])),
        line('صندوق الإدارة', X.box.cash < -0.004 ? 'ناقص تسجيل ' + $(X.box.cash) : $(X.box.cash)), line('إلك عند الناس', $(sum('owed_to_me'))), line('عليك للناس', $(sum('i_owe'))),
        line('فواتير شراء بالطريق', X.way)].join('<br>') + foot('accounting', 'المحاسبة');
    }
    if (want.box) {
      var B = X.box;
      return '🏦 <b>صندوق الإدارة</b>: ' + (B.cash < -0.004 ? 'ناقص تسجيل ' + $(B.cash) + '<br>الصندوق ما بينزل تحت الصفر بالواقع ⇐ في مال دخل وما تسجّل.' : 'موجود ' + $(B.cash)) +
        '<br>محسوب من جرد ' + h(String(B.from).split('-').reverse().join('/')) + ' وكلّ حركة بعده.' + foot('accounting', 'المحاسبة');
    }
    var rows = X.debts, t = ' ' + norm(q) + ' ';
    var who = rows.filter(function (d) { return norm(d.person_name).split(' ').some(function (w) { return w.length >= 3 && !/^(?:شركه|محل|فرع|زبون|ابو|مورد|the|ltd)$/i.test(w) && t.indexOf(' ' + w + ' ') >= 0; }); });
    var br = who.length ? [] : rows.filter(function (d) { var b = norm(d.branch || '').replace(/^ال/, ''); return b.length >= 3 && t.indexOf(b) >= 0; });
    if (who.length) rows = who; else if (br.length) rows = br;
    var part = function (dir, title) {
      var L = rows.filter(function (d) { return d.direction === dir; }); if (!L.length) return title + ': ما في';
      var P = {}; L.forEach(function (d) { var k = g.GMTDebts.normName(d.person_name); (P[k] || (P[k] = { n: d.person_name, v: 0, c: 0 })).v += g.GMTDebts.remainOf(d); P[k].c++; });
      var S = Object.keys(P).map(function (k) { return P[k]; }).sort(function (a, b) { return b.v - a.v; });
      return title + ': ' + $(L.reduce(function (s, d) { return s + g.GMTDebts.remainOf(d); }, 0)) + ' (' + L.length + ' مفتوح)<br>' +
        S.slice(0, 6).map(function (p) { return '• ' + h(p.n) + ' — ' + $(p.v) + (p.c > 1 ? ' (' + p.c + ')' : ''); }).join('<br>') + (S.length > 6 ? '<br>… و' + (S.length - 6) + ' كمان' : '');
    };
    var out = [];
    if (want.dir !== 'i') out.push(part('owed_to_me', '💰 <b>إلك عند الناس</b>'));
    if (want.dir !== 'me') out.push(part('i_owe', '📌 <b>عليك للناس</b>'));
    return (br.length ? '🏪 فواتير الفرع المذكور بس<br>' : / فرع /.test(t) && !who.length ? 'ما لقيت دين مسجَّل على فواتير هالفرع ⇐ هاد المجموع العام:<br>' : '') + out.join('<br><br>') + foot('debts', 'المحاسبة ⇐ الديون');
  }
  g.GMTBrainMoney = { intent: intent, answer: answer, load: load, _reset: function () { CACHE = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
