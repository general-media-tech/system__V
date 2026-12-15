// (INV-F18) بحثٌ تقريبيّ احتياطيّ: «60ss» ⇐ «YM-600SS» — فقط حين يفشل الصارم
global.window = globalThis; global.self = globalThis; require('../../gmt-suggest.js'); const G = globalThis.GMTSuggest;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const L = [{ name: 'YM-600SS ميكروفون' }, { name: 'Canon R50' }, { name: 'Neck holder telesin' }, { name: 'LP-E17 بطارية' }];
const n = q => G.filterProducts(q, L).map(p => p.name);
const r = G.filterProducts('60ss', L);
ok(r.length === 1 && r[0].name === 'YM-600SS ميكروفون', '«60ss» ⇐ YM-600SS: ' + n('60ss').join('|'));
ok(r[0] && r[0].fuzzy === true && r[0]._fuzzyDist > 0, 'fuzzy:true و _fuzzyDist مضبوطان');
ok(r[0] && r[0] !== L[0] && !L[0].fuzzy, 'نسخة سطحيّة — الأصل لا يُلمس');
ok(n('ym-600ss').length === 1 && !G.filterProducts('ym-600ss', L)[0].fuzzy, 'بحثٌ دقيق ⇐ بلا fuzzy');
ok(n('canon').length === 1 && !G.filterProducts('canon', L)[0].fuzzy, 'نتيجة صارمة ⇐ بلا fuzzy');
ok(n('').length === 4, 'بحث فارغ ⇐ الكلّ');
ok(n('qzxwvk').length === 0, 'هراء ⇐ لا شيء');
ok(n('telsin').join() === 'Neck holder telesin', 'خطأ إملائي «telsin» ⇐ telesin');
const big = []; for (let i = 0; i < 50; i++) big.push({ name: 'ZX-500AB n' + i });
ok(G.fuzzyProducts(big, '50ab').length === 20, 'السقف 20: ' + G.fuzzyProducts(big, '50ab').length);
ok(G._lev('abc', 'abd') === 1 && G._lev('abc', 'xyzxyz', 2) > 2, '_lev محدود');
ok(G._fzTokens('YM-600 SS').join(',') === 'ym,600,ss', '_fzTokens يفصل الحروف والأرقام');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
