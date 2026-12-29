// (seq A1227 «ليش ما تعرف هذا النمط وتتدرب عليه لحتى … ما ترجع لنفس الغلط») — فحص آلي لأنماط تصحيحات المالك
// الجدول والشرح: docs/أنماط_تصحيحات_المالك.md · يشتغل بلا متصفّح ولا قاعدة (ثواني) — إلزامي قبل كلّ نشر (CLAUDE.md 6ن)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const uiFiles = fs.readdirSync(ROOT).filter(f => (/\.html$/.test(f) || /^gmt-.*\.js$/.test(f)) && !/^gmt-whatsnew(-old)?\.js$/.test(f));   /* «شو الجديد» = تاريخ (بيحكي شو كان) */

/* ── P1: كلّ خانة مبلغ إلها آليّة «مدفوع ولا لأ» مسجّلة — خانة جديدة بلا تسجيل ⇐ فشل (القرار لازم ينكتب) ── */
const MONEY_INPUTS = {
  'cost-transport': { how: 'cst-row', key: 'cost_transport' }, 'cost-shipping': { how: 'cst-row', key: 'cost_shipping' },
  'cost-customs': { how: 'cst-row', key: 'cost_customs' }, 'cost-local': { how: 'cst-row', key: 'cost_local' }, 'cost-transfer': { how: 'cst-row', key: 'cost_transfer' },
  'exp-amount': { how: 'sibling', sel: 'id="exp-auto-approve"', why: '«✅ اندفع هلّق» — بلا صحّ ⇐ ⏳ غير مدفوع' },
  'in-cash-payment': { how: 'paid', why: 'الخانة نفسها = المدفوع للمورّد (+ «من وين»)' },
  'ins-cash-payment': { how: 'paid', why: 'الخانة نفسها = المدفوع للمورّد (+ «من وين»)' },
  'approve-amount': { how: 'paid', why: 'عمولة ⇐ بتندفع بتسوية الفرع (حركة صندوق)' },
  'comm-amount-${inv.id}': { how: 'paid', why: 'عمولة ⇐ تسوية الفرع' }, 'comm-edit-amount-${comm.id}': { how: 'paid', why: 'عمولة ⇐ تسوية الفرع' },
  'col-amount': { how: 'paid', why: 'استلام تحصيل = مال داخل' }, 'tr-amount': { how: 'paid', why: 'حركة صندوق' },
  'mdebt-amount': { how: 'paid', why: 'دين ⇐ حالته «مسدّد/لأ» بالديون' },
  'f-cost-price': { how: 'none', why: 'كلفة منتج — مو دفعة' }, 'f-net-cost': { how: 'none', why: 'كلفة منتج — مو دفعة' },
  'np-price': { how: 'none', why: 'سعر بيع منتج — مو دفعة' }, 'f-price': { how: 'none', why: 'سعر بيع' }, 'f-wholesale-price': { how: 'none', why: 'سعر جملة' },
  'xr-cost': { how: 'paid', why: '(PUR-R14 · gmt-poextra.js) جنبها «⏳ لسّا ما دفعتها / ✅ دفعتها للمورّد» (data-xr-paid) — فحص P48' },
  'inv-raise-price': { how: 'paid', why: '(LNS-F55 م٢) تحتها «قبضت الفرق؟» إلزامي: كاش / وصل للإدارة / دين (data-r-pay)' },
  'ins-expenses': { how: 'sibling', sel: 'data-cst-src="ins-expenses"', why: 'ACC #٣: ⏳/📦/✅ جنب مصاريف الشراء الفوري' },
};
const MONEY_RE = /<input[^>]*type="number"[^>]*id="([^"]*(?:cost|fee|expense|amount|cash|pay|paid|salary|price)[^"]*)"/g;
const found = {};
['purchase.html', 'admin_pos.html', 'inventory.html', 'orders.html', 'pos.html'].forEach(f => { const s = read(f); let m; while ((m = MONEY_RE.exec(s))) (found[m[1]] = found[m[1]] || []).push(f); });
const unknown = Object.keys(found).filter(id => !MONEY_INPUTS[id]);
ok(!unknown.length, 'P1: كلّ خانة مبلغ إلها قرار «مدفوع ولا لأ» مسجّل' + (unknown.length ? ' — جديدة بلا قرار: ' + unknown.map(i => i + ' (' + found[i].join(',') + ')').join(' · ') : ''));
const pur = read('purchase.html');
const badCst = Object.keys(MONEY_INPUTS).filter(id => MONEY_INPUTS[id].how === 'cst-row' && pur.indexOf('data-cst-row="' + MONEY_INPUTS[id].key + '"') === -1);
ok(!badCst.length, 'P1/P5: خانات تكاليف الفاتورة جنبها ⏳/📦/✅ بنفس المكان (data-cst-row) ' + badCst.join(' '));
const badSib = Object.keys(MONEY_INPUTS).filter(id => MONEY_INPUTS[id].how === 'sibling' && !(found[id] || []).some(f => read(f).indexOf(MONEY_INPUTS[id].sel) !== -1));
ok(!badSib.length, 'P1: المصروف جنبه «✅ اندفع هلّق» ' + badSib.join(' '));
const gaps = Object.keys(MONEY_INPUTS).filter(id => MONEY_INPUTS[id].how === 'gap');
if (gaps.length) console.log('  ⚠️ دَين P1 مسجّل (لازم يتسكّر): ' + gaps.map(g => g + ' — ' + MONEY_INPUTS[g].why).join(' · '));

/* ── P2: ما في «حذف نهائي» بالواجهة — الحذف بيروح لسلّة المحذوفات (إلّا جملة «لا حذف نهائي») ── */
const DEL_RE = /(?:حذف نهائي|حذف نهائياً|احذف نهائياً|حذفٌ نهائيّ|حذف نهائيّ|حُذف نهائياً|تم حذفه نهائياً)/g;
const delHits = [];
uiFiles.forEach(f => { const s = read(f); let m; while ((m = DEL_RE.exec(s))) { const before = s.slice(Math.max(0, m.index - 14), m.index); if (/(^|[\s«("'>])لا(\s|$)/.test(before)) continue;   /* «لا شيء يُحذف نهائياً» · «لا تُحذف نهائياً» = القاعدة نفسها */ delHits.push(f + ':' + (s.slice(0, m.index).split('\n').length)); } });
/* نفس النمط مقسوم: «حُذف الحساب «x» نهائياً» · «حذف «x» نهائياً؟» */
uiFiles.forEach(f => { const s = read(f); const re = /نهائياً|نهائيّاً/g; let m; while ((m = re.exec(s))) { const b = s.slice(Math.max(0, m.index - 60), m.index);
  const ln = s.slice(s.lastIndexOf('\n', m.index) + 1, m.index).trim(); if (/^(\/\/|\*|\/\*|<!--)/.test(ln)) continue; if (s.lastIndexOf('/*', m.index) > s.lastIndexOf('*/', m.index)) continue;   /* جوّا تعليق /* … */   /* تعليق بالكود — مو نصّ للمستخدم */
  if (/(?:^|[^ا-ي])(?:حُذف|حذف|احذف|يُحذف|تُحذف)(?:[^ا-ي]|$)/.test(b) && !/(^|[\s«("'>])لا(\s|$)|إغلاق|أغلق/.test(b)) { const h = f + ':' + (s.slice(0, m.index).split('\n').length); if (delHits.indexOf(h) === -1) delHits.push(h); } } });
uiFiles.forEach(f => { const s = read(f); const re = /لا يمكن التراجع|لا يمكن استرجاع|لا رجعة فيه|بشكل نهائي/g; let m; while ((m = re.exec(s))) { const b = s.slice(Math.max(0, m.index - 80), m.index); if (/حذف|يُحذف/.test(b)) delHits.push(f + ':' + (s.slice(0, m.index).split('\n').length) + '(لا رجعة)'); } });
ok(!delHits.length, 'P2: ولا مكان بيقول «حذف نهائي» (الحذف ⇐ سلّة المحذوفات) ' + delHits.join(' · '));
const trash = read('سلة_المحذوفات.html');
ok(!/data-a="purge"/.test(trash), 'P2: سلّة المحذوفات بلا زرّ حذف نهائي');
ok(!/executeExport\(true\)/.test(read('orders.html')) && !/أرشفة نهائية<\/button>/.test(read('orders.html')), 'P2: الأوردرات بلا «حذف المكتملة» ولا «أرشفة نهائية» بتحذف');

/* ── P3: ما في افتراض معنى تجاري ── */
ok(!/منها شحن \$/.test(read('orders.html')), 'P3: «الزيادة» عالأوردر = احتياط مرتجعات (مو «منها شحن») — seq A1224');
ok(!/currency[^;\n]{0,30}!==\s*cur\b/.test(read('gmt-poreports.js')), 'P3: التقارير ما بتستثني فواتير حسب العملة (اليورو بس للإدخال — seq A1225)');

/* ── P9: أثر التغيير — مكان بيقرا الحالة القديمة مباشرة بدل الدالّة الموحّدة ── */
const adm = read('admin_pos.html');
ok(!/&&\s*!p\.costs_paid\)/.test(adm), 'P9: لوحة المحاسبة ما بتفلتر «تكاليف غير مدفوعة» بـcosts_paid القديم (لازم حالة كلّ تكلفة — seq A1228)');
ok(/GMTPoPay\.setCostState/.test(adm), 'P9: «✅ تسجيل الدفع» بالمحاسبة بيمرق من نفس دالّة «💳 الدفعات» (setCostState)');

/* ── P11 (B1238 · B1244): أسعار المنتج بس من آخر شراء حقيقي ── */
{ const ph = read('purchase.html');
  const fnBody = n => { const i = ph.indexOf(n); if (i < 0) return ''; const r = ph.slice(i + n.length); const e = r.search(/\n(?:async )?function [A-Za-z_]/); return e < 0 ? r : r.slice(0, e); };
  ok(/function _purGuardPrices/.test(ph) && /_purGuardPrices\(/.test(fnBody('async function _pushShipPrices')) && /_purGuardPrices\(/.test(fnBody('async function saveInvEdits')),
    'P11: حفظ الشحنة وتعديل الفاتورة بيمرقوا من «آخر شراء حقيقي» (_purGuardPrices) — فاتورة قديمة/تسوية/بند صفر ما بتكتب سعر');
  ok(/prevLines\.length > 1/.test(read('gmt-poitem.js')), 'P11: «آخر مرّة اشتريته» ما بياخد رقم من فاتورة فيها سطرين مختلفين لنفس المنتج'); }
/* ── P12 (B1240 · B1241): قائمة وحدة لخانات التكاليف ── */
{ global.window = global.window || globalThis; delete require.cache[require.resolve(path.join(ROOT, 'gmt-ledger.js'))]; require(path.join(ROOT, 'gmt-ledger.js'));
  const p = { inv_type: 'germany', total_amount: 100, cost_customs: 1, cost_shipping: 2, cost_transport: 3, cost_local: 4, cost_transfer: 5 };
  const led = window.GMTLedger.costsTotal(p); require(path.join(ROOT, 'gmt-popay.js')); const pay = window.GMTPoPay.summary(p, []).costs;
  ok(led === 15 && pay === 15, 'P12: التكاليف بالدفتر = بنافذة الدفعات = الفاتورة (كلّ الخانات مع التحويل): ' + led + ' / ' + pay);
  ok(/kind: 'opening', amount: r2\(full\)/.test(read('gmt-popay.js')), 'P12: أوّل دفعة على فاتورة قديمة «مدفوعة بلا مبلغ» ⇐ افتتاحية بقيمتها (ما بتمحي «مدفوعة»)'); }
/* ── P13 (B1268): خلط أدوات — «📥 لازم نستلم» بالأوردرات = مشتريات محلّية بس (الاستيراد مكانه المشتريات) ── */
{ const ib = read('gmt-inbound.js'), nt = read('gmt-notify.js'), sw = read('tools/orders/inbound_sweep.sql');
  ok(/import_log\?status=eq\.transit&inv_type=eq\.instant/.test(ib) && /status=eq\.transit&inv_type=eq\.instant&carrier_live/.test(nt) && /status = 'transit' and inv_type = 'instant'/.test(sw),
    'P13: الأوردرات ⇐ «📥 لازم نستلم» والإشعار والفحص الدوري = مشتريات محلّية (instant) بس — بلا استيراد (seq B1268)'); }
/* ── P15 (B1300): واجهة الزبون رسمية بهويّة الشركة — مو كرتونية ── */
{ const ob = read('gmt-store-onboard.js'), ui = ob.slice(ob.indexOf('/* ── الواجهة'));
  const emo = ui.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || [];
  ok(!emo.length && !/linear-gradient/.test(ui) && /logo\.jpg/.test(ui) && /#D5001C/.test(ui), 'P15: شاشة «مرحباً بك» للزبون: بلا إيموجي ولا تدرّجات · فيها الشعار ولون الهويّة (seq B1300)' + (emo.length ? ' — ' + emo.slice(0, 5).join(' ') : '')); }
/* P15 (B1327): شاشات الزبون الجديدة كمان (رشّح لصديق) — بلا إيموجي · ولون الهويّة · ونصوصها فصحى (اللهجة للموظّفين بس) */
{ const DIA = /(^|[\s'(«])(بي[ء-ي]{2,}|لمّا|لما|هلّق|هلق|شو|منشان|بدّك|صاحبك|أصحابك|بتوصل|انتسخ|إلهم)(?=[\s.،:)»']|$)/;
  for (const f of ['gmt-store-ref.js', 'gmt-store-account.js', 'gmt-store-verify.js']) {
    const src = read(f), strs = (src.match(/'(?:[^'\\\n]|\\.)*'/g) || []).filter(x => /[ء-ي]/.test(x));
    const emo = strs.join(' ').match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || [], dia = strs.filter(x => DIA.test(x));
    ok(!emo.length && !dia.length && /#D5001C/.test(src) && !/linear-gradient/.test(src), 'P15: ' + f + ' (شاشة للزبون): فصحى رسمية بلا إيموجي (seq B1300 · B1327)' + (dia.length ? ' — لهجة: ' + dia.slice(0, 3).join(' | ') : '') + (emo.length ? ' — ' + emo.join(' ') : ''));
  } }
/* ── P16 (B1319 · B1321): «ممنوع شي بلا صور او بلا سعر او حتى بلا مواصفات» — بوّابة الاكتمال على كلّ منتجات المتجر ── */
{ const st = read('store.html');
  ok(/store\.products\s*=\s*_gmtGate\(/.test(st) && /function gmtIncomplete\(/.test(st) && /miss\.push\('صور'\)/.test(st) && /miss\.push\('سعر'\)/.test(st) && /miss\.push\('مواصفات'\)/.test(st) && /GMT_GATE_HIDE\s*=\s*\[[^\]]*'صور'[^\]]*'مواصفات'/.test(st),
    'P16: المتجر بيمرّق كلّ المنتجات من بوّابة الاكتمال قبل العرض — بلا صور/مواصفات مخفي · بلا سعر «السعر عند الطلب» حالياً (seq B1321 · B1322)'); }
/* ── P10: ضغطة بترجع بصمت ── */
const silent = [];
['inventory.html', 'pos.html', 'orders.html', 'purchase.html'].forEach(f => { const s = read(f); const re = /function (\w*[Oo]pen\w*)\([^)]*\)\s*\{\s*\n?\s*const p = [^;]+;\s*if \(!p[^)]*\) return;/g; let m; while ((m = re.exec(s))) silent.push(f + ':' + m[1]); });
ok(!silent.length, 'P10: ما في دالّة فتح بترجع بصمت لمّا ما تلاقي المنتج (لازم احتياط أو رسالة — seq A1229) ' + silent.join(' · '));

/* ── P21 (A1348): «مين عمل» بالسجلّ لازم يكون إنسان — مو اسم الفرع ولا «غير معروف» لمّا الموظّف مسجَّل ── */
{ const st = read('gmt-staff.js'), ol = read('gmt-oplog.js');
  const a = (st.match(/function actor\(\) \{[\s\S]*?\n  \}/) || [''])[0], b = (ol.match(/function actor\(\) \{[\s\S]*?\n  \}/) || [''])[0];
  ok(/currentUser/.test(a) && /currentUser/.test(b) && !/\|\| localStorage\.getItem\('gmt_branch'\) \|\|/.test(a),
    'P21: فاعل السجلّ (GMTAudit + GMTOpLog) بيقرا الموظّف المسجَّل أوّلاً — ما بيكتب اسم الفرع كأنه شخص (seq A1348)'); }
/* ── P22 (A1348): كلّ وقت بينكتب بالقاعدة من نقطة البيع من ساعة الخادم ── */
{ const pos = read('pos.html'); const bad = pos.split('\n').filter(l => /\b(\w+_at|close_date|last_login)\s*:\s*new Date\(/.test(l)).length;
  ok(!bad && /GMTClock/.test(read('gmt-core.js')), 'P22: نقطة البيع ما بتكتب «xxx_at: new Date()» — من GMTClock (ساعة الخادم · seq A1348) ' + bad); }

/* ── P23 (A1350): فلتر نصّي (ilike/like) على عمود jsonb ⇐ 400 دايماً وبيفشل بصمت ── */
{ const JSONB = ['products', 'items_snapshot'], hits = [];
  ['inventory.html', 'pos.html', 'orders.html', 'purchase.html', 'gmt-staff.js', 'gmt-core.js', 'gmt-prodmoves.js'].forEach(f => { const s = read(f);
    JSONB.forEach(c => { if (new RegExp('[?&]' + c + '=i?like\\.').test(s)) hits.push(f + ':' + c); }); });
  ok(!hits.length, 'P23: ما في ilike/like على عمود jsonb (products · items_snapshot) — استعمل cs أو فلتر محلّي (seq A1350) ' + hits.join(' · ')); }

/* ── P24 (A1357): ماسح خاصّ بلا «صوّره» — كلّ ماسح بصفحة بيجرّب الماسح المشترك أوّلاً · والعدسة بتفكّ الصورة عميقاً ── */
{ const bad = [];
  ['inventory.html', 'pos.html', 'المنتجات.html', 'orders.html', 'purchase.html', 'guarantee.html'].forEach(f => { const s = read(f);
    const re = /new (window\.)?BarcodeDetector\(|new ZXing\.BrowserMultiFormatReader\(/g; let m;
    while ((m = re.exec(s))) { const head = s.slice(0, m.index), fr = /function\s+([A-Za-z_$][\w$]*)\s*\(/g; let fm, at = 0, name = ''; while ((fm = fr.exec(head))) { at = fm.index; name = fm[1]; }
      const body = s.slice(at, m.index);   /* openScanner بنقطة البيع: داخلي بلا زرّ (الكاميرا = العدسة) */
      if (!/GMTScan\.camera/.test(body) && name !== 'openScanner') bad.push(f + ':' + name); } });
  ok(!bad.length && /decodeDeep/.test(read('gmt-lens.js')), 'P24: كلّ ماسح باركود بيجرّب GMTScan.camera (فيه «📸 صوّر الباركود») · والعدسة بتفكّ الصورة عميقاً (seq A1357) ' + bad.join(' · ')); }

/* ── P25 (A1365 · س1138 «كتابة مزدوجة على gmt_orders#296»): انتقال حالة فيه مال/شحن من جهازين ⇐ لازم كتابة شرطيّة ── */
{ const o = read('orders.html'), sy = read('gmt-sync.js');
  const confirmOk = /sbUpdateOrThrow\(id, patch, o && o\.status \? \{ ifMatch: \{ status: o\.status \} \}/.test(o);
  const shipOk = /_shOpt = orders\[idx\]\.status \? \{ ifMatch: \{ status:/.test(o) && /sbUpdateOrThrow\(shipOrderId, data, _shOpt\)/.test(o);
  const editOk = /await ordSaveEditMerged\(id, data\)/.test(o) && !/await sbUpdateOrThrow\(id, data\);\s*\/\/ \(وثيقة الطلبات §٢\)/.test(o);
  const apiOk = /global\.GMTApi = \{ write/.test(sy) && /ifUpdatedAt/.test(sy) && /status === 409 && op\.method === 'POST'/.test(sy);
  ok(confirmOk && shipOk && editOk && apiOk, 'P25: التحصيل/الاستلام والشحن بشرط الحالة · تعديل الأوردر بدمج ثلاثي · GMTApi.write الشرطيّ والإنشاء بلا تكرار: ' + JSON.stringify({ confirmOk, shipOk, editOk, apiOk })); }

/* ── P26 (A1366 · INV-F05): «بالطريق» قراءة-ثمّ-كتابة من كذا مكان ⇐ نقلتين بيمسحوا بعض — المسار الوحيد GMTStock.transit الشرطيّ ── */
{ const st = read('gmt-stock.js'), bad = [];
  ['inventory.html', 'admin_pos.html', 'pos.html', 'purchase.html', 'orders.html'].forEach(f => { const s = read(f);
    if (/['"`]PATCH['"`][^\n]*in_transit/.test(s)) bad.push(f); });
  ok(!bad.length && /function transit\(productId, branchKey, delta\)/.test(st) && /&updated_at=' \+ \(row\.updated_at/.test(st), 'P26: «بالطريق» بينكتب بس من GMTStock.transit بشرط النسخة: ' + bad.join(',')); }

/* ── P27 (A1381 · SH-F13 · B1069/B1085 «ميزة موجودة ورجعت مرّة تانية بغير شكل» · س1134): زرّ كان بالنشر السابق وغاب بلا سبب مكتوب ⇐ فشل ── */
{ let gone = [], err = '';
  try { const B = require('../../tools/btn_snapshot.js'); gone = B.diff(B.load(B.SNAP, {}), B.current(), B.load(B.LEDGER, [])).gone; } catch (e) { err = String(e.message || e).slice(0, 120); }
  ok(!err && !gone.length, 'P27: ولا زرّ غاب عن النشر السابق بلا سطر بـbtn_removed.json (السبب + seq): ' + (err || JSON.stringify(gone.slice(0, 5)))); }

/* ── P28 (A1382 · 🐞 «gmt_shipments_ref_type_check» حيّاً والاختبارات خضرا): قيمة جديدة لعمود مقيّد بالقاعدة ⇐ الترحيل + db_checks.json (الـmock بيطبّقها) ── */
{ let C = {}; try { C = JSON.parse(read('tests/harness/db_checks.json')).checks || {}; } catch (_) {}
  const m = read('tests/harness/mock.py'), inb = read('gmt-inbound.js');
  const used = [...new Set((inb.match(/ref_type: '([a-z_]+)'/g) || []).map(x => x.slice(11, -1)))];
  ok(Object.keys(C).length > 20 && /DB_CHECKS\.get\(t\)/.test(m) && /23514/.test(m) && used.every(v => (C.gmt_shipments || {}).ref_type && C.gmt_shipments.ref_type.includes(v)),
    'P28: الـmock بيطبّق قيود CHECK تبع القاعدة (db_checks.json · ' + Object.keys(C).length + ' جدول) · وكلّ ref_type للشحنات مسموح: ' + JSON.stringify(used)); }

/* ── P29 (A1388 · 🐞 «حط ايصال الشحن بالاوردرات مو شغال»): قراءة صورة بلا سقف وقت ولا إشارة ⇐ عالموبايل بتعلق وبتبيّن «ما صار شي».
   كلّ نداء GMTReceipt.readMufti( برّا gmt-receipt.js لازم يمرّر cancel: (يوقّف لمّا ينتهي الوقت أو تتسكّر الشاشة) ── */
{ const bad = [];
  ['orders.html', 'gmt-inbound.js', 'purchase.html', 'pos.html', 'inventory.html'].forEach(f => { let s = ''; try { s = read(f); } catch (_) { return; }
    let i = -1; while ((i = s.indexOf('GMTReceipt.readMufti(', i + 1)) >= 0) { const call = s.slice(i, i + 400); if (!/[{,\s]cancel\s*[:,}]/.test(call)) bad.push(f + '@' + s.slice(0, i).split('\n').length); } });
  ok(!bad.length, 'P29: كلّ قراءة إيصال إلها cancel/سقف وقت (ما بتعلق بلا إشارة): ' + (bad.join(' · ') || 'تمام')); }

/* ── P31 (A1428 · B678 «صورة البوستر ما بتظهر من الخارج»): بطاقة المتجر بتطلب المصغّرة img/t/…webp — صورة باقة/عرض جديدة بلا مصغّرة
   ⇐ 404 ثمّ إعادة للأصلية الكبيرة (بطيئة/ما بتطلع عالموبايل). كلّ img/p/s/pkg_* لازم إلها img/t/s/…webp (python3 tools/make_thumbs.py) ── */
{ const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), dir = path.join(R, 'img/p/s'); let miss = [];
  try { miss = fs.readdirSync(dir).filter(f => /^pkg_.*\.(jpe?g|png|webp)$/i.test(f) && !fs.existsSync(path.join(R, 'img/t/s', f.replace(/\.[^.]+$/, '.webp')))); } catch (_) {}
  ok(!miss.length, 'P31: كلّ صورة باقة/بوستر بالمتجر إلها مصغّرة (python3 tools/make_thumbs.py): ' + (miss.slice(0, 5).join(' · ') || 'تمام')); }

/* ── P32 (A1429 «السوفت بوكس ليش ماله صفحة … بينزل بدون ملف او بدون صفحه على المتجر»): كلّ منتج بالمتجر (home.json الحيّ)
   إله صفحة مشاركة p/<id>.html محدّثة (اسم + صورة) — غير هيك رابطه بيطلع بشعار المتجر. الإصلاح: node tools/make_share_pages.js
   (بلا شبكة ⇐ تحذير مو فشل). والبذرة المخفية بتترقّى لحالها بالقاعدة: gmt_store_promote_stubs (tools/sql/a1429_store_promote_stubs.sql). ── */
{ let out = '', code = 0;
  try { out = require('child_process').execFileSync('node', [require('path').join(__dirname, '..', '..', 'tools/make_share_pages.js'), '--check'], { timeout: 45000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { code = e.status || 1; out = String(e.stdout || '') + String(e.stderr || '').slice(0, 200); }
  const net = /home\.json HTTP|fetch failed|ENOTFOUND|ETIMEDOUT|ECONNRESET/.test(out);
  if (net && code) console.log('  ⚠ P32: ما قدرت اقرا home.json (شبكة) — شغّل node tools/make_share_pages.js --check يدوياً');
  else ok(code === 0, 'P32: كلّ منتج بالمتجر إله صفحة مشاركة محدّثة (node tools/make_share_pages.js): ' + out.trim().slice(0, 300)); }

/* ── P37 (B1649 «استفيد من اللي غلط معنا اليوم من القاعدة … حط أكتر من رادع لما يتكرّر»): القاعدة انقفلت (402) لأنّ صور منسوخة للموقع
   ضلّت بالتخزين + إكسلات/وسائط بالأرشيف. أيّ ملفّ جديد بيرفع للتخزين ⇐ لازم ينضاف هون **عن قصد** (مع: وين بتنمسح؟ مين بينسخها للموقع؟)
   ⇐ ما في رفع جديد بيتسرّب بصمت. القائمة = حالة ٩ ك١ ٢٠٢٦. ── */
{ const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
  const KNOWN = ['admin_site.html', 'inventory.html', 'orders.html', 'pos.html', 'purchase.html', 'store.html', 'ما_يجب_شراؤه.html', 'gmt-buyplans.js', 'gmt-euparcels.js', 'gmt-inbound.js', 'gmt-packages.js', 'gmt-photoboard.js', 'gmt-podocs.js', 'gmt-signpad.js', 'gmt-staff.js', 'gmt-store-sync.js', 'admin_store.html', 'gmt-enrich-queue.js',
    'gmt-blind.js', 'gmt-offline-ops.js'];   /* (LNS-F53) صورة قطعة مو معروفة بالجرد: ١٠٠٠px · ٣ صور عالأكتر · stocktake/<الفرع-الجرد>/ (مجلّد لحاله ⇐ بينمسح بعد اعتماد الجرد) · ما بتنسخ للموقع */   /* (POS-F53) gmt-offline-ops: نفس إيصال «بعت للإدارة» (po-docs/po/cash-<الفرع>/) — بينرفع مرّة وحدة بس متأخّر إذا انحفظ بلا نت */
  const re = /storage\/v1\/object\/(?!public|sign|list|info)|\.storage\.from\([^)]*\)\.upload\(|\bstorage\b[^\n]{0,80}\.upload\(/;
  const now = fs.readdirSync(R).filter(f => /^(.*\.html|gmt-.*\.js)$/.test(f)).filter(f => { try { return re.test(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return false; } });
  const extra = now.filter(f => KNOWN.indexOf(f) < 0);
  ok(!extra.length, 'P37: ما في مكان رفع جديد للتخزين بلا مراجعة (حدّ الملفّات — توقّف ٩ ك١): ' + (extra.join(' · ') || 'تمام (' + now.length + ' معروف)')); }
/* ── P38 (B1652): المالك رفع حزمة خطّة لـClaude العادي بلا كلمة ⇐ ردّ «بدّك ابدأ؟» وما اشتغل. الحزمة لازم تقول إنّ الرفع نفسه = ابدأ
   (00_ابدأ_هون.md + START.md + تعليمات المشروع) — B1651: وفيها كلّ شي بيخصّ الخطّة (gmt-core + الاختبارات بـreference/) */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), cc = fs.readFileSync(path.join(ROOT, 'مركز_القيادة.html'), 'utf8');
  const sm = (x.match(/function startMd[\s\S]{0,200}/) || [''])[0], sh = (x.match(/function startHere[\s\S]{0,200}/) || [''])[0];
  ok(/var AUTO_GO = '[^']*بلا ما تسأل/.test(x) && /AUTO_GO/.test(sm) && /AUTO_GO/.test(sh) && /حتى بلا ولا كلمة[^']*ابدأ/.test(cc),
    'P38: رفع الحزمة = «ابدأ» بلا سؤال (00_ابدأ_هون · START · تعليمات المشروع)');
  ok(/'gmt-core\.js'[^;]*\.concat\(\(WS_CACHE\[S\.t\.code\][^;]*\.tests\)/.test(x), 'P38ب: الحزمة فيها gmt-core واختبارات الأداة بـreference/ (B1651)'); }
/* ── P39 (B1657 «تعطيهم خطّة منظّمة … أشياء إنت بتعرف إنّه ما بيعرفها … ونرجع نضطرّ للإصلاح من أوّل وجديد»): مراجعة ٩ ك١ لقت ٤٢ بند مختار آلياً
   (١٧ مال/قاعدة · ملفّات مو موجودة · خالصين). ⇐ ولا بند بيروح لـClaude العادي بلا مواصفة مكتوبة بـحزم_Claude_العادي.md وملفّاتها موجودة + KNOWHOW بالحزمة */
{ const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/command_center.json'), 'utf8')), bad = [];
  /* (A1824) ملفّ بتنشئه مرحلة تانية بنفس حزمة الأداة (gmt-vcf.js من POS-D09e ⇐ يقراه g) مو ناقص */
  const pkgNew = {}; D.tools.forEach(t => { pkgNew[t.code] = new Set(); t.items.forEach(it => { if (it.delegable && it.spec) (it.spec.new || []).forEach(f => pkgNew[t.code].add(f)); }); });
  D.tools.forEach(t => t.items.forEach(it => { if (!it.delegable) return; const sp = it.spec;
    if (!sp || !sp.files.length || !sp.steps.length || !sp.accept.length) bad.push(it.id + ' بلا مواصفة كاملة');
    else (sp.files.concat(sp.read)).forEach(f => { if (!fs.existsSync(path.join(ROOT, f)) && !(sp.new || []).includes(f) && !pkgNew[t.code].has(f)) bad.push(it.id + ': ' + f + ' مو موجود'); }); }));   /* (B1695) اختبار جديد t_*.js مسموح ينخلق */
  ok(!bad.length, 'P39: كلّ بند لـClaude العادي إله مواصفة (ملفّات موجودة · خطوات · قبول): ' + (bad.join(' · ') || 'تمام'));
  const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8');
  ok(/دليل_المنفّذ_الخارجي\.md/.test(x) && fs.existsSync(path.join(ROOT, 'docs/دليل_المنفّذ_الخارجي.md')), 'P39ب: KNOWHOW (دليل المنفّذ الخارجي) بينزل مع كلّ حزمة');
  ok(!/data-sdp/.test(x) && /data-sdl/.test(x) && /محادثة جديدة/.test(x), 'P39ج (نسخها A1740 «لا تعطيني بروستات فوق القديم … ملفات جديده لانشاه محادثات جديده»): ولا نصّ إضافة فوق حزمة قديمة — كلّ شغل جديد = ملف لمحادثة جديدة'); }

/* ── P40 (B1660 «طلبات صغيرة … ضاعت بين حجم الطلبات» · لقينا B1544 و B1553 بلا ولا سطر): كلّ رسالة لازم يكون إلها حالة نهائية أو ذكر بخطّة
   + (B1660 م٣ «يمنع إعادة تكليفه بمهمة منجزة … لا يُرسل إليه عمل سبق إنجازه في حزمة أخرى») سجلّ حزم دائم بالمستودع مو بجهاز المالك */
{ const b = fs.readFileSync(path.join(ROOT, 'tools/cc_build.py'), 'utf8'), h = fs.readFileSync(path.join(ROOT, 'مركز_القيادة.html'), 'utf8');
  ok(/def unstatused\(/.test(b) && /hyg\['nostatus'\] = unstatused/.test(b) && /nostatus-alert/.test(h) && /cl-nost/.test(h), 'P40: فحص «ولا رسالة بلا حالة» بالمولّد + بطاقة بالرئيسية + التنظيف');
  const pk = fs.readFileSync(path.join(ROOT, 'tools/cc_packages.py'), 'utf8'), rv = fs.readFileSync(path.join(ROOT, 'tools/cc_review_delivery.py'), 'utf8');
  ok(/OPEN = \('issued', 'waiting', 'needs_fix', 'review'\)/.test(pk) && /DONE = \('verified',\)/.test(pk) && /ما بتنبعت مرّة تانية/.test(pk), 'P40ب: سجلّ الحزم بيمنع حزمة تانية لبند عنده حزمة أو انعمل');
  ok(/pkg_items\(\)\.get\(it\['id'\]\)/.test(b) && /cc_packages\.record\(/.test(rv), 'P40ج: المولّد بيستثني البنود المشغولة/المنجزة من التفويض + الاستلام بيسجّل لحاله');
  ok(!/localStorage\.(get|set)Item/.test(pk), 'P40د: السجلّ الدائم مو بـlocalStorage'); }

/* ── P41 (B1666–B1668 «الايجنت التاني لازم يكون عنده سكيل … يعرف منين يجيب نسخة النظام … وين يحطها» · «كل واحد باسم مختلف او رقم … متسلسل»):
   سكيل الإيجنت الصغير موجود ومرتّب · الحزم مرقّمة متسلسلة · التسليم بنفس الرقم + r · الاستلام بيأرشف */
{ const sk = path.join(ROOT, 'skills/gmt-small-agent/SKILL.md'), x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), rv = fs.readFileSync(path.join(ROOT, 'tools/cc_review_delivery.py'), 'utf8');
  const s = fs.existsSync(sk) ? fs.readFileSync(sk, 'utf8') : '';
  ok(/^---\nname: gmt-small-agent\ndescription: .{40,1000}\n---/.test(s) && /raw\.githubusercontent\.com\/general-media-tech\/system__V\/<الإصدار>/.test(s) && /GMT-DLV-<رقم الحزمة>-r<محاولة>\.zip/.test(s) && /منجزة ومتحقّقة/.test(s), 'P41: سكيل الإيجنت الصغير (منين النسخة · وين التسليم · الحالات)');
  ok(/function nextNo\(D\)/.test(x) && /'GMT-PKG-' \+ nextNo\(D\)/.test(x) && /function dlvName/.test(x), 'P41ب: الحزم مرقّمة متسلسلة والتسليم بنفس الرقم + r');
  ok(/packages', re\.sub/.test(rv), 'P41ج: الاستلام بينسخ التسليم للأرشيف الخاصّ'); }

/* ── P42 (B1671 «قص البرونتات ما بصير تنقص عند اي حد سواء انا اللي عم الصقها هون عم الصقها هنيك»):
   حدّ اللصق ٢٠٬٠٠٠ بالمحادثة بيقصّ قبل ما يوصل ⇐ حارس بيكشفه فوراً بالأرشفة · ولا عرض بالنظام بيقصّ بلا «اعرض الكلّ» */
{ const g = path.join(ROOT, 'tools/paste_guard.py'), oa = fs.readFileSync(path.join(ROOT, 'tools/owner_archive_add.py'), 'utf8'), ch = fs.readFileSync(path.join(ROOT, 'gmt-cc-chat.js'), 'utf8');
  const s = fs.existsSync(g) ? fs.readFileSync(g, 'utf8') : '';
  ok(/LIMIT = 20000/.test(s) && /def cut_report/.test(s), 'P42: حارس القصّ موجود (حدّ ٢٠٬٠٠٠)');
  ok(/from paste_guard import cut_report/.test(oa) && /وصلت مقطوعة بالإرسال/.test(oa), 'P42ب: الأرشفة بتكشف اللصقة المقطوعة وبتكتبها بالحالة');
  ok(!/m\.text\.slice\(0, 1500\) \+ '…' :/.test(ch) && /اعرض الكلّ/.test(ch), 'P42ج: محادثة المركز ما بتقصّ النصّ بلا «اعرض الكلّ»'); }

/* ── P43 (B1671 «تكون مفصل له كل شيء او على الاقل تذاكر له شو بدك في بالضبط واعطيه انت معيارات»):
   معايير Claude العادي موجودة وبتنزل مع الحزمة والسكيل · كلّ تذكرة بحزم_Claude_العادي فيها الملفّات/الخطوات/القبول/المزالق */
{ const st = path.join(ROOT, 'docs/معايير_Claude_العادي.md'), s = fs.existsSync(st) ? fs.readFileSync(st, 'utf8') : '';
  const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), sb = fs.readFileSync(path.join(ROOT, 'tools/cc_skill_build.py'), 'utf8');
  ok(['التصليح', 'التعديل', 'البناء الصغير', 'الفحص', 'المواصفة', 'تعريف الاكتمال'].every(function (k) { return s.indexOf(k) >= 0; }), 'P43: المعايير بتغطّي التصليح/التعديل/البناء/الفحص/المواصفة + «خلص»');
  ok(/docs\/معايير_Claude_العادي\.md/.test(x) && /STANDARDS\.md/.test(sb), 'P43ب: المعايير بتنزل مع حزمة CCX ومع سكيل الإيجنت الصغير');
  const pk = fs.readFileSync(path.join(ROOT, 'docs/الخطط/حزم_Claude_العادي.md'), 'utf8').split(/\n(?=### )/).slice(1).map(function (b) { return b.split(/\n## /)[0]; });
  const bad = pk.filter(function (b) { return !/خالص|بدّه Claude Code/.test(b.split('\n')[0]) && !['- الملفّات:', '- الخطوات:', '- القبول:', '- المزالق:'].every(function (k) { return b.indexOf(k) >= 0; }); }).map(function (b) { return b.split('\n')[0]; });
  ok((fs.readFileSync(path.join(ROOT, 'tests/harness/t_command_center.js'), 'utf8').match(/cc_review_delivery\.py'\), '--no-record'/g) || []).length >= 3, 'P43د: اختبار المركز ما بيسجّل حزم وهمية بالسجلّ الحقيقي (--no-record)');
  ok(pk.length >= 3 && !bad.length, 'P43ج: كلّ تذكرة كاملة (الملفّات · الخطوات · القبول · المزالق)' + (bad.length ? ' — ناقصة: ' + bad.join(' · ') : '')); }

/* ── P44 (B1673 «اذا انضاف شيء لازم يعطيني ارجع انزلها … اما برونت فوق الملف القديم او … ملف جديد» · B1677 «نشكل 10% … 40% من الشغل»):
   بصمة بنود بالحزمة + كشف التغيير + زرّين · وبنود الخطّة الواضحة بتنعطى بمواصفة مولَّدة بس بلا خطّ أحمر */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), b = fs.readFileSync(path.join(ROOT, 'tools/cc_build.py'), 'utf8');
  ok(/function itemFp/.test(x) && /item_fp:/.test(x) && !/data-supd/.test(x) && /era_reset/.test(x) && /superseded/.test(x), 'P44 (A1740): الحزم القديمة انتسيت (superseded) ⇐ ولا برومبت تحديث فوقها · بنودها الناقصة بترجع بملف جديد');
  ok(/def auto_spec\(/.test(b) && /SENSITIVE\.search\(it\['title'\]\)/.test(b), 'P44ب: مواصفة مولَّدة لبنود الخطّة الواضحة + فلتر الخطّ الأحمر (B1677)');
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/command_center.json'), 'utf8')), RX = /سعر|أسعار|كلف|دفع|مال|قاعدة|SQL|مخزون|سرّ|حذف/, bad = [];
  D.tools.forEach(t => t.items.forEach(it => { if (it.delegable && it.spec && it.spec.study) bad.push(it.id + ' دراسة بالتفويض');   /* (B1694) الدراسة ما بتنعطى للخارجي أبداً · (B1704) البند الواضح بمواصفة مولَّدة مسموح */ if (it.delegable && it.spec && it.spec.auto && RX.test(it.title)) bad.push(it.id); if (it.delegable && it.spec && it.spec.files.some(f => /(^|\/)(sw|gmt-core|gmt-config)\.js$/.test(f))) bad.push(it.id + ' ملفّ ممنوع'); }));
  ok(!bad.length, 'P44ج: ولا بند مال/مخزون/قاعدة ولا ملفّ ممنوع (sw/core/config) بالتفويض: ' + (bad.join(' · ') || 'تمام')); }

/* ── P45 (B1674 «ما بصير انا لازم اعطيك شيء او انسخ شيء خلاص انت لحالك بتقرا من هنيك» · B1682 «اللي رفعت لك اياه انا ادمجه»):
   الرفع بالمركز بيبعت التسليم لصندوق الجلسة (إدخال فقط) بكلّ مكان رفع · وأداة التجميع موجودة · والسحب بالتعليمات */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), cl = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');
  ok(/function shipDelivery/.test(x) && (x.match(/shipDelivery\(fl\d/g) || []).length >= 2 && /gmt_cc_deliveries/.test(x) && /return=minimal/.test(x), 'P45: الرفع بالمركز ⇐ صندوق التسليمات بكلّ مكان رفع (B1674)');
  ok(fs.existsSync(path.join(ROOT, 'tools/cc_pull_delivery.py')) && /gmt_cc_deliveries/.test(cl) && /PB-B32/.test(cl), 'P45ب: السحب أوّل كلّ دور (PB-B32) + أداة التجميع');
  ok(/x\.st\.fresh\.length \|\| x\.st\.open\.length/.test(x) && /data-sup/.test(x), 'P45ج (A1740 «الخطه اللي ما في الها شيء جديد خلص لا تعرض لي اياها»): الخطّة بلا جديد ولا ناطرة نتيجة ما بتنعرض · زرّ رفع واحد'); }

/* ── P49/P50 (B1693 «قد ما بتحسن اعطيها شغل» ⇐ انصحّح بـB1694: «نصف الشغل ممكن يكون لانماذج الخارجيه … كلاود العادي … ما شغلته يحط دراسه او يدرس / شغلته ينفذ فقط»
   «والاشياء يلي بدها دراسه … راح نشتغل على دراستها كاولويه بحيث خلاص كل الجلسات … يشتغلوا من الخطط المدروسه مسبقا») */
{ const b = fs.readFileSync(path.join(ROOT, 'tools/cc_build.py'), 'utf8'), x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), cj = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/command_center.json'), 'utf8'));
  const all = [].concat.apply([], cj.tools.map(t => t.items)), open = all.filter(i => ['pending', 'studied', 'partial'].includes(i.status)).length, dl = all.filter(i => i.delegable);
  ok(!/def study_spec/.test(b) && /DELEG_CAP = 0\.6/.test(b) && /def cap_delegation/.test(b) && dl.length <= open * 0.6 && !dl.some(i => i.spec && i.spec.study), 'P50: الخارجي بينفّذ بس — ' + dl.length + ' من ' + open + ' مفتوح (سقف بالوزن · B1704) ولا دراسة بالتفويض (B1694)');
  const R = fs.existsSync(path.join(ROOT, 'docs/studies/README.md')) ? fs.readFileSync(path.join(ROOT, 'docs/studies/README.md'), 'utf8') : '', q = all.filter(i => i.study_queue);
  ok(cj.kpi.study_queue === q.length &&   /* (٢٠ ك١ — أمر المالك «ما بدي شي ينتظر دراسة الجلسات») الطابور ممكن يكون فاضي (٠ بند = الهدف) */ /## الجلسة A/.test(R) && /## الجلسة B/.test(R) && q.every(i => R.includes(i.id)), 'P50ب: 📝 طابور الدراسة للجلسات A/B/C بـdocs/studies/README.md (' + q.length + ' بند)');
  ok(/data-ccs-kinds/.test(x) && /ناطر دراسة بالجلسات/.test(x) && !/📝 بند دراسة/.test(x), 'P50ج: المركز بيفرّق «💻 جاهز للتنفيذ» عن «📝 ناطر دراسة بالجلسات» · ولا دراسة بالحزمة'); }

/* ── P51 (B1712 «خطأ كارثي: فاتورة النقل — بعد التعديل ما طلعت الفروع») كلّ مسار بيفتح نافذة النقل بيعبّي القائمتين بالدالّة الموحّدة */
{ const inv = fs.readFileSync(path.join(ROOT, 'inventory.html'), 'utf8');
  const raw = (inv.match(/getElementById\('st-(from|to)-select'\)\.value\s*=/g) || []).length;
  ok(/function stFillBranchSelects/.test(inv) && (inv.match(/stFillBranchSelects\(/g) || []).length >= 5 && raw <= 1 && !/await stLoadDraft|^\s*try\{ if\(typeof stLoadDraft==='function'\) stLoadDraft\(\);/m.test(inv),
     'P51: كلّ مسار بيفتح نافذة النقل (جديد · تعديل · استئناف · تكرار) بيعبّي القائمتين بـstFillBranchSelects — مو select.value على قائمة فاضية (' + raw + ' تعيين مباشر)'); }

/* ── P48 (B1676 «بدنا نعمل هيك اضافات يدويه … ويتقسم بالفاتوره» · B1680 «وين فيني عدل او ضيف منتجات مع الشحنة او عرف منتجات») */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-poextra.js'), 'utf8'), pu = fs.readFileSync(path.join(ROOT, 'purchase.html'), 'utf8'), eu = fs.readFileSync(path.join(ROOT, 'gmt-euparcels.js'), 'utf8');
  ok(/id="xr-cost"/.test(x) && /data-xr-paid/.test(x) && /data-gmt-modal/.test(x) && /data-xr-open/.test(pu) && /gmt-poextra\.js\?v=/.test(pu), 'P48: «➕ استلمت زيادة» بالفاتورة + كلفتها جنبها «دفعتها ولا لأ» (B1676)');
  ok(/_raw:i,/.test(pu) && /items_snapshot:cart\.map\(c=>\(\{\.\.\.\(c\._raw\|\|\{\}\)/.test(pu), 'P48ب: تعديل الفاتورة بيحافظ على حقول السطر الأصليّة (eur · from_parcel · extra)');
  ok(/const _npInv=_npFromInvView/.test(pu) && /data-sp-new/.test(eu) && /data-eu-where/.test(eu), 'P48ج: «＋ عرّف منتج جديد» بيرجع لمكانه (الفاتورة · الفوري · الزيادة · التفكيك) + «✏️ وين بعدّل؟» (B1680)'); }

/* ── P47 (B1689 «ما فيني ارجع انزله مره ثانيه … ممكن اضيع النسخه» · B1690 «يكتب لي تنزيل مره اخرى») */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8');
  ok(/function redownload\(/.test(x) && /putZip\(/.test(x) && /gmt_cc_zips/.test(x) && /تنزيل مرّة أخرى/.test(x) && /نزّلتها قبل/.test(x) && fs.existsSync(path.join(ROOT, 'tests/harness/t_cc_redownload.js')), 'P47: «تنزيل مرّة أخرى» + «نزّلتها قبل» + نسخة محفوظة بالجهاز (B1689/B1690)'); }

/* ── P46 (B1684 «بعد ما تكتمل عندك خطه بتراجع كل شيء فيها … قارنه بالطلبات» + «فحص للبنيه داخل متصفح حقيقي» · B1686 «تختصر توكينز قدر الامكان») */
{ const cl = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8'), rv = fs.readFileSync(path.join(ROOT, 'tools/cc_review_delivery.py'), 'utf8'), x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8');
  ok(fs.existsSync(path.join(ROOT, 'tools/cc_plan_review.py')) && fs.existsSync(path.join(ROOT, 'tests/harness/plan_browser.js')) && /cc_plan_review\.py/.test(cl), 'P46: مراجعة الخطّة لمّا تكمل قدّام الطلبات + متصفّح حقيقي (B1684)');
  ok(/--brief/.test(rv) && /مختصر \(B1686\)/.test(x) && /sql\/NN_/.test(x), 'P46ب: التسليم بأقلّ توكنز — ملفّات كاملة + SQL بملفّات + وثائق قصيرة + --brief (B1686)'); }

/* ── P55 (A1764 «في الملفات اللي بنزلها … تتخطى هيك مشاكل … نقلل الاعتماد عليك … صيد هذا النمط»): عامل وقف «مواصفات … D14 غير مرفقة»
   ⇐ ولا بند مفوَّض معتمد على بند مو خالص (إلّا بنفس حزمة الأداة) · ولا مرحلة قبل مرحلة سابقة مو معها · والعامل بيتخطّى الناقص بدل ما يسأل */
{ const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/command_center.json'), 'utf8')), x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8'), bad = [];
  const idx = {}; D.tools.forEach(t => t.items.forEach(it => { idx[it.id] = { t: t.code, it }; }));
  D.tools.forEach(t => t.items.forEach(it => { if (!it.delegable) return;
    const deps = String(it.deps || '').replace(/يخدم[^·|]*/g, ' ').match(/[A-Z]{2,6}-[A-Z]{1,2}\d{2}[a-z]?(?![0-9])/g) || [];
    deps.forEach(d => { const o = idx[d]; if (!o || d === it.id || d === it.parent || new RegExp('^' + d + '[a-z]$').test(it.id)) return;
      if (!['done', 'cancelled'].includes(o.it.status) && !(o.t === t.code && o.it.delegable)) bad.push(it.id + '⇐' + d); });
    const m = it.id.match(/^(.+\d)([a-z])$/); if (m) Object.keys(idx).filter(k => new RegExp('^' + m[1] + '[a-z]$').test(k) && k < it.id).forEach(k => { const o = idx[k];
      if (!['done', 'cancelled'].includes(o.it.status) && !(o.t === t.code && o.it.delegable) && !o.it.side_stage) bad.push(it.id + '⇐' + k); }); }));   /* (A1824) side_stage = مرحلة جانبيّة «مو شرط» */
  ok(!bad.length && /لا تسأل ولا تخمّن: اعمل منه كلّ اللي ما بيعتمد على الناقص، واكتبه بـREPORT\.md «تنفيذ جزئي: ناقص <شو بالضبط>» وكمّل الباقي/.test(x) /* seq 2337 «واللي ما بتحسن تنفذه كليا اكتب تنفيذ جزئي» بدل «تخطّاه ⛔ موقوف» */, 'P55: ولا بند لـClaude العادي ناطر بند مو خالص + الناقص «تنفيذ جزئي» بلا سؤال ولا وقوف: ' + (bad.join(' · ') || 'تمام')); }
/* ── P56 (A1766 · تسليم GMT-DLV-0034): «tests/harness/h.js غير موجود … لا يمكن تشغيل harness» ⇐ حزمة فيها اختبار بدون محرّك الاختبارات = العامل ما بيقدر يتحقّق */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8');
  ok(/tests\\\/harness\\\/t_/.test(x) && x.includes("'tests/harness/h.js', 'tests/harness/mock.py'"), 'P56: أيّ حزمة فيها اختبار ⇐ h.js وmock.py معها للقراءة'); }
/* ── P57 (A1768 · حزمة GMT-PKG-0039 SH): بنود بتلمس ملفّات محميّة/قرار معماري/ملفّ مو موجود انعطت لعامل خارجي ⇐ ما قدر يعمل شي */
{ const b = fs.readFileSync(path.join(ROOT, 'tools/cc_build.py'), 'utf8');
  ok(b.includes('بيلمس ملفّ محمي') && b.includes('قرار معماري (دمج/تقسيم/توحيد') && b.includes('بيسمّي ملفّ مو موجود'), 'P57: المولّد بيمنع تفويض بند محمي/معماري/ملفّه ناقص'); }
/* ── P58 (A1769 «الخطط اللي انا سلمت نتيجتها هون عدلها انها هنيك»): تسليم انرفع بالمحادثة وسجّلته الجلسة ⇐ المركز ما بيطلب رفعه مرّة تانية */
{ const x = fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8');
  ok(/RECV\[p\.id\] \|\| regOf\(p\)/.test(x) && x.includes('data-sup-reg'), 'P58: الحزمة المسجّلة بالسجلّ (دمج/تصحيح/إلغاء) بتنعرض «وصلت» مو «ناطر نتيجته»'); }

/* ── P59 (A1781 «بعد التحديث ما بيطلع لي شو الجديد»): ١٣ نشر (a87–a99) بلا بطاقة ⇐ «شو الجديد» ما في شي يعرضه. كلّ نشر = بطاقة بدفعته */
{ const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), wn = fs.readFileSync(path.join(ROOT, 'gmt-whatsnew.js'), 'utf8');
  const ver = (sw.match(/const VERSION = '([^']+)'/) || [])[1] || '';
  ok(ver && wn.includes('دفعة ' + ver), 'P59: إصدار sw.js (' + ver + ') إله بطاقة «شو الجديد» (تعليق «/* دفعة ' + ver + '» فوق بندها) — النشر بلا بطاقة ممنوع'); }

/* ── P60 (A1808 · خطأ أدمن نقاط البيع «Invalid or unexpected token» + زر «موافقة» بلا أثر): معرّف العمولة UUID انحقن بـonclick بلا اقتباس ⇐ كلّ معرّف UUID بالسمات لازم يكون بين '' */
{ const bad = [];
  ['admin_pos.html', 'pos.html', 'gmt-staff.js', 'inventory.html'].forEach(f => { let x = ''; try { x = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (_) { return; }
    (x.match(/on(?:click|change)="[A-Za-z_.]+\(\$\{(?:cm|comm)\.id\}/g) || []).forEach(m => bad.push(f + ': ' + m)); });
  ok(!bad.length, 'P60: معرّف UUID (عمولة/عرض) بسمة onclick لازم يكون مقتبس — ' + bad.join(' | ')); }

/* ── P61 (A1822 «عدل القارئ ليقرا كل شيء»): قارئ الكاميرا ما بيتقيّد بقائمة أنواع ثابتة ناقصة (ITF/Code93/Codabar/QR) ⇐ إمّا بلا formats أو من getSupportedFormats/قائمة كاملة مفلترة */
{ const bad = [];
  fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f)).forEach(f => { let x = ''; try { x = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (_) { return; }
    (x.match(/new\s+(?:window\.|global\.)?BarcodeDetector\(\s*\{\s*formats\s*:\s*\[[^\]]*\]/g) || []).forEach(m => { if (!/itf/.test(m) || !/code_93/.test(m) || !/codabar/.test(m)) bad.push(f + ': ' + m.slice(0, 80)); }); });
  ok(!bad.length, 'P61: قارئ كاميرا مقيّد بأنواع ناقصة — ' + bad.join(' | ')); }

/* ── P64 (B1879/B1880 «صلح هذا الموضوع لحتى ما يتكرر وصيد هذا النمط في كل مكان»): مصدر دفع العمولة ما بيكون افتراضي —
   السحب ما بيبدأ بـcommMode:'debt' والتسوية فيها اختيار «من وين انقبضت» إجباري */
{ let x = ''; try { x = fs.readFileSync(path.join(ROOT, 'gmt-staff.js'), 'utf8'); } catch (_) {}
  ok(!/commMode:\s*'debt'\s*,\s*approveAll/.test(x) && /commMode:\s*null/.test(x), 'P64: نافذة السحب لازم تبدأ بلا اختيار افتراضي لمصدر العمولة');
  ok(/data-st-src="box"/.test(x) && /data-st-src="pocket"/.test(x) && /if \(!SRC\)/.test(x), 'P64: التسوية لازم تسأل «من وين انقبضت» قبل الختم'); }

/* ── P65 (B1886/B1887 «العموله هي نصف الربح ولكن ممكن انا ازيدها وانقصها تنحسب اللي انا ادخلته يدويا كادمن»):
   الافتراضي نصّ الربح · قيمة الأدمن اليدويّة هي المعتمدة: بالبيع نيابةً (actingCommAmt بيبدأ بالمحسوب وبيتعدّل) · بتعديل العمولة (created_by='admin') · وبالمرتجع العكس من قيمته مو من المحسوب */
{ let p = '', a = ''; try { p = fs.readFileSync(path.join(ROOT, 'pos.html'), 'utf8'); a = fs.readFileSync(path.join(ROOT, 'admin_pos.html'), 'utf8'); } catch (_) {}
  ok(/if \(amt && !_actingCommEdited\) amt\.value = auto\.toFixed\(2\)/.test(p), 'P65: عمولة الأدمن بتبدأ بالمحسوب وبتنعدّل يدوياً');
  ok(/created_by: 'admin',/.test(a) && /some\(r => r\.created_by === 'admin'\)/.test(p), 'P65: عمولة عدّلها الأدمن ⇐ المرتجع بيعكس من قيمته اليدويّة'); }

/* ── P66 (٢٠ ك١ — «وفّر التوكنز: لا ترسم وتفحص وترجع تصلّح»): تذاكر الحزم الجديدة تُفحَص آلياً قبل ما تنبعت للمنفّذ الخارجي:
   ملفّ ناتج مذكور بالخطوات وما هو بـ«الملفّات» · ملفّ موجود مذكور وما هو بـ«الملفّات»/«للقراءة» · ملفّ بلا «(جديد)» · ملفّ محميّ بالقائمة.
   (سبب جذري لخروج المنفّذ عن النطاق: tools/sanitize_carrier_sample.py كان بالخطوات وما هو بالقائمة ⇒ حطّه بـsupport/) */
{ const r = require('child_process').spawnSync('python3', ['tools/cc_ticket_lint.py', '--ci'], { cwd: ROOT, encoding: 'utf8' });
  ok(r.status === 0, 'P66: تذاكر الحزم سليمة (python3 tools/cc_ticket_lint.py --ci --fix يصلّح الآلي): ' + String(r.stdout || r.stderr).split('\n').filter(l => l && !/^—/.test(l)).slice(0, 3).join(' | ').slice(0, 300)); }

/* ── P67 (٢٠ ك١): كلّ html/js/md لازم يكون UTF-8 صالحاً — إيموجي مكتوب كـsurrogate pairs (\xED\xA0…) بيطلع � بالمتصفّح وبيكسر release.py بصمت
   (لقيناه بتسليم المنفّذ الخارجي لـorders.html — cc_review_delivery بيصلّحه آلياً هلّق) */
{ const cp = require('child_process'); const dec = new TextDecoder('utf-8', { fatal: true }); const badF = [];
  for (const f of cp.execSync('git -c core.quotepath=off ls-files "*.html" "*.js" "*.md" ":!old"', { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean)) {
    try { dec.decode(fs.readFileSync(path.join(ROOT, f))); } catch (_) { if (fs.existsSync(path.join(ROOT, f))) badF.push(f); } }
  ok(badF.length === 0, 'P67: ملفّات بـUTF-8 غير صالح (إيموجي surrogate؟): ' + badF.slice(0, 4).join(' · ')); }

/* ── P68 (٢٢ ك١ · t_all_buttons): كلّ عنصر بـpages ببطاقات «شو الجديد» = اسم صفحة واحدة موجودة (بلا فاصلة) — كان ٢٢ بطاقة بـ'a.html,b.html' كعنصر واحد ⇒ رابط مكسور */
{ const wn = ['gmt-whatsnew.js', 'gmt-whatsnew-old.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n'); const bad = [];
  for (const m of wn.matchAll(/pages:\s*\[([^\]]*)\]/g)) for (const x of m[1].matchAll(/'([^']*)'|"([^"]*)"/g)) { const v = (x[1] || x[2] || '').replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));   /* «\u0627…» = نفس الاسم بالعربي (بطاقة b370) */
    if (/,/.test(v) || !/\.html$/.test(v) || !fs.existsSync(path.join(ROOT, v))) bad.push(v.slice(0, 40)); }
  ok(bad.length === 0, 'P68: عناصر pages ببطاقات «شو الجديد» لازم صفحة واحدة موجودة: ' + bad.slice(0, 3).join(' · ')); }

/* ── P69 (٢٢ ك١ · PUR-F50): صفحة فيها GMTModal.open لازم تحمّل gmt-modal.js بوسم بالرأس — بلاه الروابط اللي بتفتح نافذة لحالها (?audit=1) كانت تسبق التحميل وتفشل بصمت */
{ const cp = require('child_process'); const bad = cp.execSync('git -c core.quotepath=off ls-files "*.html" ":!old"', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && !/^(tests|docs)\//.test(f) && fs.existsSync(path.join(ROOT, f)))
    .filter(f => { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); return /GMTModal\.open\(/.test(t) && !/<script src="gmt-modal\.js/.test(t); });
  ok(bad.length === 0, 'P69: صفحات بتستعمل GMTModal بلا وسم gmt-modal.js: ' + bad.join(' · ')); }

/* ── P70 (٢٢ ك١ · SH-F21): onclick بالنصّ ما بيشوف متغيّر محلّي ⇒ `onclick="_gmtM_….close()"` = زرّ إغلاق ميّت (٤ نوافذ منها إغلاق اليوم) — استعمل GMTModal.of(this).close() */
{ const cp = require('child_process'); const bad = cp.execSync('git -c core.quotepath=off ls-files "*.html" "*.js" ":!old"', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && !/^(tests|docs|tools|lib)\//.test(f) && fs.existsSync(path.join(ROOT, f)))
    .filter(f => /\son[a-z]+=\\?["'][^"'\n]*_gmtM_\w+\./.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  ok(bad.length === 0, 'P70: onclick بينادي متغيّر نافذة محلّي (زرّ ميّت): ' + bad.join(' · ')); }

/* ── P71 (٢٢ ك١ · SH-F24): «if (!ov.parentNode)» معلّق بآخر السطر (انحذف appendChild وضلّ شرطه) ⇒ السطر اللي بعده ما بيتنفّذ أبداً — هيك ماتوا «✅ استلمت» و«✗ ما وصل» ── */
{ const cp = require('child_process'); const bad = cp.execSync('git -c core.quotepath=off ls-files "*.html" "*.js" ":!old"', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && !/^(tests|docs|tools|lib)\//.test(f) && fs.existsSync(path.join(ROOT, f)))
    .filter(f => /if ?\(!?\w+\.(parentNode|isConnected)\) *\n/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  ok(bad.length === 0, 'P71: شرط parentNode معلّق بآخر السطر (بيبلع السطر اللي بعده): ' + bad.join(' · ')); }

/* ── P72 (٢٣ ك١ · b404): نزل عالحيّ ملفّات فيها علامات تعارض دمج ⇒ كلّ الصفحات كانت بتوقف لو الموقع أخدها ── */
{ const cp = require('child_process'); const r = cp.spawnSync('git', ['-c', 'core.quotepath=off', 'grep', '-lE', '^(<<<<<<<|>>>>>>>) ', '--', '*.js', '*.html', '*.json', '*.py', '*.css', '*.md'], { cwd: ROOT, encoding: 'utf8' });
  ok(!r.stdout.trim(), 'P72: علامات تعارض دمج بالملفّات: ' + r.stdout.trim().split('\n').slice(0, 6).join(' · ')); }

/* ── P73 (seq 2403 · «ممنوع ممنوع هذا الكلام العامي… كلام قوي وقانوني»): نصوص الزبون بالمتجر والكفالة بلا عامية ── */
{ const W = /(?<![\u0600-\u06FF])(شو|هلّ?ق|ليش|بدّك|بدّي|بدّنا|ما في|ما عنا|فيك|هيك|هالكود|هالعرض|هالطلب|كتير|منيح|لحتى|مشان|إلك|إلنا|تاني|خلصت|اكبس|كبوس|خبّرنا|ومن[أجب][\u0600-\u06FF]{3,}|بيضلّ|بتشوفه|بيركب|انستعمل|من هون|ياه)(?![\u0600-\u06FF])/;
  const bad = []; for (const f of ['store.html', 'gmt-store-info.js', 'gmt-store-account.js', 'gmt-store-verify.js', 'gmt-store-cat.js', 'gmt-studio.js', 'gmt-camfinder.js', 'gmt-shop-assistant.js', 'track_order.html', 'guarantee.html']) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ''));
    t.split('\n').forEach((l, i) => { for (const m of l.replace(/(^|[\s;{}])\/\/.*$/, '$1').matchAll(/(["'`>])([^"'`<>]*[\u0600-\u06FF][^"'`<>]*)/g)) { const w = m[2].match(W); if (w && !/console\.\w+\($/.test(l.slice(0, m.index))) bad.push(f + ':' + (i + 1) + ' «' + w[1] + '»'); } }); }
  ok(!bad.length, 'P73: كلام عامي بنصّ بيشوفه الزبون: ' + bad.slice(0, 8).join(' · ') + (bad.length > 8 ? ' … ' + bad.length : '')); }

/* ── P75 (seq 2755): كلمة «تسوية» بملاحظات الشحن ما بتحوّل فاتورة شراء لتسوية (المورّد أو الرقم بس) ── */
{
  const fs = require('fs'), dir = require('path').join(__dirname, '..', '..'), hit = [];
  fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f)).forEach(f => fs.readFileSync(dir + '/' + f, 'utf8').split('\n').forEach((l, i) => { if (/\/[^\/]*تسوية[^\/]*\/i?\.test\([^;]*shipping_notes/.test(l)) hit.push(f + ':' + (i + 1)); }));
  ok(!hit.length, 'P75: التسوية من المورّد أو الرقم، مو من ملاحظات الشحن ' + hit.join(' '));
}
/* ── P74 (C2615): صورة فيها أرقام ⇐ الأرقام بتنكتب بنفس الدور (الأرشيف الخاصّ للكتابة بس — ما حدا بيرجع يقراه) */
{ const cm = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8'), ms = fs.readFileSync(path.join(ROOT, 'tools/owner_media_sync.py'), 'utf8');
  ok(/C2615[^\n]*gmt_serials[^\n]*بنفس الدور/.test(cm) && /C2615/.test(ms), 'P74: صورة فيها أرقام ⇐ بتنكتب بنفس الدور (CLAUDE.md 6ق + تذكير أداة الرفع)'); }

/* ── P76 (seq 2922 · 2925 «كلّ ما كان فيه هيك سبب بتصيد هذا النمط»): شغل محفوظ بجهاز واحد ⇒ ما بيطلع على باقي أجهزة الحساب.
   أيّ نصّ «على هذا الجهاز فقط» بملفّ جديد لازم يتزامن (متل GMTPrint.queue.cloud) أو ينضاف هون مع سببه ── */
{ const WHY = { 'gmt-print-groups.js': 'PRT-F92 بالخطّة' }; const dir = path.join(ROOT), bad = [];
  fs.readdirSync(dir).filter(f => /^gmt-print.*\.js$|^gmt-labels\.js$|^labels\.html$/.test(f) && !WHY[f]).forEach(f => { const t = fs.readFileSync(path.join(dir, f), 'utf8'); if (/محفوظة على هذا الجهاز فقط|تُحفظ على هذا الجهاز فقط/.test(t)) bad.push(f); });
  const q = fs.readFileSync(path.join(ROOT, 'gmt-print-queue.js'), 'utf8');
  ok(!bad.length && /print_jobs_/.test(q) && /cloud\.soon\(\)/.test(q), 'P76: شغل طباعة محبوس بجهاز واحد: ' + bad.join(' · ')); }

/* ── P77 (المالك ٢٧ ك١ «عم غير العملة عم تضل بالدولار … صيد هذا النمط بكل مكان لما نحول العملات حتى بالمتجر»):
   نصّ بيوصل للزبون (فاتورة · واتساب · إشعار سعر) وفيه رمز الدولار ثابت ⇐ لازم يمرّ على دالّة العملة */
{ const st = read('store.html'), or = read('orders.html'), tp = read('gmt-invoice-tpl.js'), bad = [];
  st.split('\n').forEach((l, i) => { if (!/CONFIG\.CURRENCY|\) \+ '\$'/.test(l) || /^\s*(\/\/|\/\*|\*)/.test(l)) return;
    if (/storeCur\(\)|_syp \?/.test(l) || /return \(pid \? centShow/.test(l) || /\bmsg ?\+=/.test(l)) return;   /* msg = تيليغرام الموظّفين بالدولار */
    bad.push('store.html:' + (i + 1)); });
  const sh = tp.slice(tp.indexOf('function storeHTML('), tp.indexOf('function quoteHTML('));
  if (/currency: 'دولار/.test(sh)) bad.push('قالب فاتورة المتجر: عملة ثابتة');
  if (!/autoPrint: true, cur \}/.test(or) || !/autoPrint: false, cur:/.test(or)) bad.push('orders.html: فاتورة طلب المتجر بلا عملة');
  if (!/syp: syp,/.test(st)) bad.push('store.html: الفاتورة بلا أرقام الليرة');
  ok(!bad.length, 'P77: رمز دولار ثابت بنصّ للزبون رغم تبديل العملة: ' + bad.join(' · ')); }

console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
