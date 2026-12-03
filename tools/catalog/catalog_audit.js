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
(async () => {
  const M = GMT_DB.MAIN, H = { apikey: M.key, Authorization: 'Bearer ' + M.key };
  let rows = [];
  for (let off = 0; ; off += 1000) {
    const r = await realFetch(M.url + '/rest/v1/products?select=id,name,alt_names,group_name,category,brand,image_url,images,specs,store_url&order=name.asc&limit=1000&offset=' + off, { headers: H });
    if (!r.ok) throw new Error('products HTTP ' + r.status);
    const j = await r.json(); rows = rows.concat(j); if (j.length < 1000) break;
  }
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
  const foreign = rows.filter(p => p.store_url && !/^https:\/\/general-media-tech\.github\.io\/system__V\/store\.html/.test(p.store_url));
  const rep = { at: new Date().toISOString(), products: rows.length, noArabic: noAr.length, latinNameArabicAltOnly: nameOnlyLatin.length,
    altCollisions: coll.length, missing: Object.fromEntries(Object.entries(miss).map(([k, v]) => [k, v.length])), foreignStoreUrl: foreign.length };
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
  L.push('## ④ رابط متجر غريب', '', ...(foreign.length ? foreign.map(p => '- ' + p.name + ' — ' + p.store_url) : ['- لا شي ✅']), '');
  const out = L.join('\n');
  if (mdOut) { fs.writeFileSync(mdOut, out); console.log(JSON.stringify(rep)); } else console.log(out);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
