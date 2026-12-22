#!/usr/bin/env node
/* tools/catalog/catalog_audit.js — تقرير اكتمال الكتالوج (TASK-0384 · CAT-F03/F04/F07 · المالك س1170 · C1320)
   قراءة فقط · بمفتاح القراءة العامّ نفسه اللي بتستعمله الصفحات (gmt-config.js) — ما بيكتب شي.
   التشغيل:  NODE_USE_ENV_PROXY=1 node tools/catalog/catalog_audit.js [--md ملف.md] [--json]
   الأقسام: ① بلا اسم عربي (حروف وأرقام بس — س1170 «عرّفها») ② اسم بديل واحد لمنتجات من مجموعات مختلفة
            ③ ناقص: ماركة · مجموعة · صورة · مواصفات ④ رابط متجر على دومين غير متجر النظام */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
global.window = globalThis; globalThis.location = { href: 'https://general-media-tech.github.io/system__V/' };
globalThis.document = { readyState: 'complete', addEventListener() {} }; globalThis.localStorage = { getItem() { return null; }, setItem() {} };
const realFetch = fetch;
vm.runInThisContext(fs.readFileSync(path.join(root, 'gmt-config.js'), 'utf8'), { filename: 'gmt-config.js' });
globalThis.fetch = realFetch;
const AR = /[؀-ۿ]/;
/* نوع المنتج بالمفرد من المجموعة — للاقتراح فقط (المالك بيراجع) · مجموعة مو بالقاموس ⇐ اسمها كما هو */
const TYPE = { 'بانيل ليد': 'بانيل إضاءة ليد', 'عدسات': 'عدسة', 'مايك وتوابعه': 'مايك', 'كاميرات جديد فقط': 'كاميرا', 'اوبن بوكس ومستعمل': 'كاميرا (أوبن بوكس/مستعمل)',
  'اوزمو ورونين': 'جيمبل تثبيت', 'بطاريات وشواحن': 'بطارية/شاحن', 'كف لد واضائة صغيرة': 'إضاءة ليد صغيرة', 'تيوب لايت': 'تيوب لايت (عصا إضاءة)', 'فلاشات': 'فلاش',
  'ستاندات وترايبود': 'ستاند/ترايبود', 'هيد لايت ورؤوس اضائة': 'هيد لايت (رأس إضاءة)', 'ملحقات واكسسوار درون': 'ريموت/ملحق درون', 'سوفت بوكس وعواكس': 'سوفت بوكس',
  'درونات': 'درون', 'إضاءة دائرية': 'رينغ لايت (إضاءة دائرية)', 'هولدرات ومساند وملحقات هاتف': 'هولدر موبايل', 'كروت ذاكرة وملحقاتها ووصلات': 'كرت ذاكرة', 'متفرقات': '' };
const typeOf = p => { const g = String(p.group_name || '').trim(); return g in TYPE ? TYPE[g] : g; };
const args = process.argv.slice(2), mdOut = args.includes('--md') ? args[args.indexOf('--md') + 1] : '';
module.exports = { TYPE, typeOf, AR };
if (require.main === module) (async () => {
  const M = GMT_DB.MAIN, H = { apikey: M.key, Authorization: 'Bearer ' + M.key };
  let rows = [];
  const fromF = args.includes('--from') ? args[args.indexOf('--from') + 1] : '';
  if (fromF) rows = JSON.parse(fs.readFileSync(fromF, 'utf8'));
  else for (let off = 0; ; off += 1000) {
    const r = await realFetch(M.url + '/rest/v1/products?select=id,name,alt_names,group_name,category,brand,image_url,images,specs,store_url,price,cost_price&order=name.asc&limit=1000&offset=' + off, { headers: H });
    if (!r.ok) throw new Error('products HTTP ' + r.status);
    const j = await r.json(); rows = rows.concat(j); if (j.length < 1000) break;
  }
  /* ⑦ (TASK-0385 · B1321/B1322 · المالك seq 2310) ناقص المتجر حيّاً — قاعدة المتجر نفسها: gmtIncomplete تُقرأ من store.html وقت التشغيل
     (لو تغيّرت القاعدة بالمتجر بيتغيّر التقرير معها) · قبلها نفس _invOverlay: سعر الجرد للقائمة بلا خيارات · المخفي عن الزبون = GMT_GATE_HIDE */
  let store = { ok: false, rows: [], hideKeys: [] };
  try {
    const src = fs.readFileSync(path.join(root, 'store.html'), 'utf8');
    const fnSrc = (src.match(/function gmtIncomplete\(p\)\{[\s\S]*?\n\}/) || [])[0];
    const hideSrc = (src.match(/const GMT_GATE_HIDE = (\[[^\]]*\]);/) || [])[1];
    if (!fnSrc || !hideSrc) throw new Error('ما لقيت gmtIncomplete/GMT_GATE_HIDE بـstore.html');
    const gmtIncomplete = vm.runInNewContext('(' + fnSrc.replace(/^function gmtIncomplete/, 'function') + ')');
    const hideKeys = JSON.parse(hideSrc.replace(/'/g, '"'));
    const S = GMT_DB.STORE, HS = { apikey: S.key, Authorization: 'Bearer ' + S.key };
    const rs = await realFetch(S.url + '/rest/v1/gmt_store?id=eq.1&select=products', { headers: HS });
    if (!rs.ok) throw new Error('المتجر HTTP ' + rs.status);
    let sp = ((await rs.json())[0] || {}).products; if (typeof sp === 'string') sp = JSON.parse(sp);
    const invPrice = new Map(rows.map(p => [String(p.id), Number(p.price) || 0]));
    const out = [];
    (Array.isArray(sp) ? sp : []).forEach(l => {
      if (!l) return; const x = Object.assign({}, l);
      if (x.inv_id != null && !(Array.isArray(x.options) && x.options.length) && invPrice.get(String(x.inv_id)) > 0) x.price = invPrice.get(String(x.inv_id));
      const m = gmtIncomplete(x); if (m.length) out.push({ name: x.name || x.id, miss: m, hidden: m.some(k => hideKeys.includes(k)) });
    });
    store = { ok: true, rows: out, hideKeys, total: Array.isArray(sp) ? sp.length : 0 };
  } catch (e) { store = { ok: false, err: e.message, rows: [], hideKeys: [] }; }
  const alts = p => String(p.alt_names || '').split(/[،,]/).map(s => s.trim()).filter(s => s.length >= 4);
  const noAr = rows.filter(p => !AR.test(p.name || '') && !AR.test(p.alt_names || ''));
  const nameOnlyLatin = rows.filter(p => !AR.test(p.name || '') && AR.test(p.alt_names || ''));
  const byPh = new Map();
  rows.forEach(p => alts(p).forEach(a => { const k = a.toLowerCase(); if (!byPh.has(k)) byPh.set(k, []); byPh.get(k).push(p); }));
  const coll = [...byPh.entries()].map(([ph, ps]) => ({ ph, ps: [...new Map(ps.map(p => [p.id, p])).values()] }))
    .filter(x => new Set(x.ps.map(p => p.group_name || '')).size >= 2).sort((a, b) => b.ps.length - a.ps.length);
  const imgN = p => (p.image_url ? 1 : 0) + (Array.isArray(p.images) ? p.images.length : 0);
  const specN = p => p.specs && typeof p.specs === 'object' ? Object.keys(p.specs).filter(k => !/^__/.test(k)).length : 0;
  const miss = { brand: rows.filter(p => !String(p.brand || '').trim()), group: rows.filter(p => !String(p.group_name || '').trim()),
    image: rows.filter(p => imgN(p) === 0), specs: rows.filter(p => specN(p) === 0) };
  /* (CAT-F07a) شذوذ الأسعار والكلفة */
  const num = x => Number(x) || 0;
  const noPrice = rows.filter(p => num(p.price) <= 0), belowCost = rows.filter(p => num(p.cost_price) > 0 && num(p.price) > 0 && num(p.price) < num(p.cost_price)), noCost = rows.filter(p => num(p.cost_price) <= 0);
  const foreign = rows.filter(p => p.store_url && !/^https:\/\/general-media-tech\.github\.io\/system__V\/store\.html/.test(p.store_url));
  const rep = { at: new Date().toISOString(), products: rows.length, noArabic: noAr.length, latinNameArabicAltOnly: nameOnlyLatin.length,
    altCollisions: coll.length, missing: Object.fromEntries(Object.entries(miss).map(([k, v]) => [k, v.length])), foreignStoreUrl: foreign.length, store: store.ok ? { listings: store.total, incomplete: store.rows.length, hiddenFromCustomers: store.rows.filter(r => r.hidden).length, priceOnly: store.rows.filter(r => r.miss.length === 1 && r.miss[0] === 'سعر').length } : { error: store.err }, price: { noPrice: noPrice.length, belowCost: belowCost.length, noCost: noCost.length } };
  if (args.includes('--json')) { console.log(JSON.stringify(rep, null, 1)); return; }
  const L = [];
  L.push('# تقرير اكتمال الكتالوج — ' + rep.at.slice(0, 10), '', '> مولَّد بـ`tools/catalog/catalog_audit.js` (قراءة فقط) · ' + rows.length + ' منتج', '',
    '| الفجوة | العدد |', '|---|---|',
    '| ① بلا أيّ اسم عربي (لا بالاسم ولا بالبديلة) — س1170 «عرّفها» | **' + noAr.length + '** |',
    '| ①ب الاسم لاتيني بس والعربي بالبديلة فقط | ' + nameOnlyLatin.length + ' |',
    '| ② عبارة بديلة واحدة لمجموعات مختلفة | ' + coll.length + ' |',
    '| ③ بلا ماركة · بلا مجموعة · بلا صورة · بلا مواصفات | ' + [miss.brand.length, miss.group.length, miss.image.length, miss.specs.length].join(' · ') + ' |',
    '| ④ رابط متجر على دومين غريب | ' + foreign.length + ' |', '');
  L.push('## ① بلا اسم عربي (يحتاج تعريف استخدام — مراجعة المالك بدفعات)', '', ...noAr.map(p => '- ' + p.name + ' — ' + (p.group_name || 'بلا مجموعة')), '');
  L.push('## ①ب الاسم حروف وأرقام بس (س1170 «اسم + تعريف لشو بيستخدم») — اقتراح للمراجعة بدفعات، ما في شي اتغيّر', '',
    '| # | الاسم الحالي | المجموعة | الاسم المقترح |', '|---|---|---|---|',
    ...nameOnlyLatin.map((p, i) => '| ' + (i + 1) + ' | ' + p.name + ' | ' + (p.group_name || '—') + ' | ' + (typeOf(p) ? typeOf(p) + ' ' + p.name : p.name + ' — ❓ عرّفه') + ' |'), '');
  L.push('## ② عبارات بديلة مشتركة بين مجموعات (راجع: وصف عامّ مقبول ولّا اسم غلط؟)', '', ...coll.map(x => '- «' + x.ph + '» ⇐ ' + x.ps.map(p => p.name + ' [' + (p.group_name || '—') + ']').join(' · ')), '');
  if (store.ok) {
    const grp = {}; store.rows.forEach(r => { const k = r.miss.join(' + '); (grp[k] = grp[k] || []).push(r); });
    L.push('## ⑦ ناقص المتجر (حيّ — بقاعدة المتجر نفسها `gmtIncomplete` بعد سعر الجرد · بدل اللقطة اليدوية)', '',
      '> ' + store.total + ' قائمة · ناقص **' + store.rows.length + '** · **مخفي عن الزبون ' + store.rows.filter(r => r.hidden).length + '** (ناقص ' + store.hideKeys.join(' أو ') + ') · الباقي ظاهر «السعر عند الطلب».', '',
      ...Object.keys(grp).sort((a, b) => grp[b].length - grp[a].length).flatMap(k => ['### ناقص: ' + k + ' (' + grp[k].length + ')' + (grp[k][0].hidden ? ' — 🚫 مخفي عن الزبون' : ''), '', ...grp[k].map(r => '- ' + r.name), '']));
  } else L.push('## ⑦ ناقص المتجر', '', '- ⚠️ تعذّر: ' + store.err, '');
  L.push('## ④ رابط متجر غريب', '', ...(foreign.length ? foreign.map(p => '- ' + p.name + ' — ' + p.store_url) : ['- لا شي ✅']), '');
  L.push('## ⑤ الأسعار والكلفة (CAT-F07a — قراءة فقط · ما في تعديل)', '',
    '| الشذوذ | العدد |', '|---|---|', '| ⑤أ سعر بيع ≤ ٠ | **' + noPrice.length + '** |', '| ⑤ب سعر البيع < الكلفة | ' + belowCost.length + ' |', '| ⑤ج كلفة ≤ ٠ | ' + noCost.length + ' |', '');
  if (belowCost.length) L.push('### ⑤ب سعر < كلفة', '', ...belowCost.slice(0, 30).map(p => '- ' + p.name + ' — سعر ' + p.price + ' · كلفة ' + p.cost_price), '');
  if (noPrice.length) L.push('### ⑤أ سعر ≤ ٠ (أوّل ٣٠)', '', ...noPrice.slice(0, 30).map(p => '- ' + p.name + ' — ' + (p.group_name || 'بلا مجموعة')), '');
  /* مقارنة بالتقرير السابق (ملحوظة JSON مخفيّة بآخر الملفّ) */
  let prev = null; try { if (mdOut && fs.existsSync(mdOut)) { const m = /<!-- rep:(\{.*\}) -->/.exec(fs.readFileSync(mdOut, 'utf8')); if (m) prev = JSON.parse(m[1]); } } catch (_) {}
  if (prev) {
    const d = (a, b) => (a == null || b == null) ? '—' : (b - a >= 0 ? '+' : '') + (b - a);
    L.push('## ⑥ الفرق منذ آخر تقرير (' + String(prev.at || '').slice(0, 10) + ')', '', '| البند | كان | الآن | الفرق |', '|---|---|---|---|',
      '| بلا اسم عربي | ' + prev.noArabic + ' | ' + rep.noArabic + ' | ' + d(prev.noArabic, rep.noArabic) + ' |',
      '| بلا ماركة | ' + (prev.missing || {}).brand + ' | ' + rep.missing.brand + ' | ' + d((prev.missing || {}).brand, rep.missing.brand) + ' |',
      '| بلا صورة | ' + (prev.missing || {}).image + ' | ' + rep.missing.image + ' | ' + d((prev.missing || {}).image, rep.missing.image) + ' |',
      '| بلا مواصفات | ' + (prev.missing || {}).specs + ' | ' + rep.missing.specs + ' | ' + d((prev.missing || {}).specs, rep.missing.specs) + ' |',
      '| سعر ≤ ٠ | ' + ((prev.price || {}).noPrice == null ? '—' : prev.price.noPrice) + ' | ' + noPrice.length + ' | ' + d((prev.price || {}).noPrice, noPrice.length) + ' |', '');
  }
  L.push('<!-- rep:' + JSON.stringify(rep) + ' -->');
  const out = L.join('\n');
  if (mdOut) { fs.writeFileSync(mdOut, out); console.log(JSON.stringify(rep)); } else console.log(out);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
