// ORD-D11a — بصمة شكل الإيصال (gmt-receipt-shape.js): بصمات تركيبية (صور مولَّدة بالكود) تثبت إنّ المصنّف بيميّز · بيرجّع null تحت العتبة/اللُبس · بيعرف الاتجاهات الأربعة. نقيّ — بلا متصفّح ولا عيّنات حقيقية.
const fs = require('fs'), path = require('path');
const S = require('../../gmt-receipt-shape.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
/* مولّد صور: paint(x,y,w,h) ⇐ [r,g,b] */
function img(w, h, paint, noise, seed) {
  const d = new Uint8ClampedArray(w * h * 4); let s = seed || 1; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = paint(x, y, w, h), n = noise ? (rnd() - 0.5) * 2 * noise : 0, i = (y * w + x) * 4; d[i] = c[0] + n; d[i + 1] = c[1] + n; d[i + 2] = c[2] + n; d[i + 3] = 255; }
  return { d, w, h };
}
const WHITE = [250, 250, 250], INK = [30, 30, 30];
const lines = (x, y, w, h, x0, x1, y0, step, thick) => x >= x0 * w && x <= x1 * w && y >= y0 * h && ((y - y0 * h) % (step * h)) < thick * h;
/* «شركة أ» — شريط أخضر علوي ٢٢٪ + ٣ أسطر حبر يسار + مربّع داكن أسفل اليمين */
const A = (x, y, w, h) => y < 0.22 * h ? [30, 140, 60] : (lines(x, y, w, h, 0.08, 0.5, 0.3, 0.08, 0.02) && y < 0.55 * h ? INK : (x > 0.6 * w && y > 0.75 * h && x < 0.92 * w && y < 0.95 * h ? [40, 40, 40] : WHITE));
/* «شركة ب» — شريط أزرق ١٢٪ + شريط برتقالي جانبي ١٥٪ + جدول (شبكة حبر) بالنصف */
const B = (x, y, w, h) => y < 0.12 * h ? [20, 60, 170] : (x < 0.15 * w ? [230, 120, 20] : ((y > 0.35 * h && y < 0.7 * h && (Math.abs((y / h * 100) % 8) < 0.9 || Math.abs((x / w * 100) % 14) < 0.9)) ? INK : WHITE));
/* «شركة ج» — أبيض بنصّ كثيف أعلى اليسار */
const C = (x, y, w, h) => (x < 0.6 * w && y < 0.5 * h && lines(x, y, w, h, 0.05, 0.6, 0.05, 0.035, 0.015)) ? INK : WHITE;
const sigOf = (p, w = 300, h = 450, n = 0, seed = 1) => { const i = img(w, h, p, n, seed); return S.signature(i.d, i.w, i.h); };
const refs = [{ co: 'a', sig: sigOf(A) }, { co: 'b', sig: sigOf(B) }, { co: 'c', sig: sigOf(C) }];

const s1 = sigOf(A);
ok(Array.isArray(s1) && s1.length === 1 + 8 + 24 && s1.every(v => typeof v === 'number' && isFinite(v)), 'البصمة ٣٣ رقم (نسبة + ٨ ألوان + ٢٤ حبر) — أرقام بس');
ok(JSON.stringify(sigOf(A)) === JSON.stringify(sigOf(A)), 'حتميّة: نفس الصورة ⇐ نفس البصمة');
ok(Math.abs(s1[0] - 300 / 450) < 0.002, 'نسبة الأبعاد = ع/ط');
/* تمييز مع ضجيج ودقّة مختلفة */
for (const [co, P] of [['a', A], ['b', B], ['c', C]]) {
  const c = S.classify(sigOf(P, 600, 900, 14, 7), refs);
  ok(c && c.co === co && c.score >= S.THRESH, 'شركة ' + co + ' (دقّة ×٢ + ضجيج ±١٤) ⇐ ' + (c ? c.co + ' ' + c.score : 'null'));
}
const c2 = S.classify(sigOf(A, 450, 675, 20, 3), refs); ok(c2 && c2.co === 'a', 'شركة أ بدقّة ×١٫٥ وضجيج ±٢٠ ما بتنخلط');
/* null «لا تخمين» */
const white = img(300, 450, () => WHITE), black = img(300, 450, () => [5, 5, 5]), rnd = img(300, 450, (x, y) => [(x * 37 + y * 11) % 256, (x * 91 + y * 7) % 256, (x * 13 + y * 53) % 256]);
ok(S.classify(S.signature(white.d, white.w, white.h), refs) === null, 'ورقة بيضا فاضية ⇒ null');
ok(S.classify(S.signature(black.d, black.w, black.h), refs) === null, 'صورة سودا ⇒ null');
ok(S.classify(S.signature(rnd.d, rnd.w, rnd.h), refs) === null, 'ضجيج عشوائي ⇒ null');
ok(S.classify(s1, []) === null && S.classify(null, refs) === null && S.classify(s1, null) === null, 'بلا مراجع/بصمة ⇒ null');
ok(S.signature(new Uint8ClampedArray(10), 300, 450) === null && S.signature(null, 1, 1) === null && S.signature(white.d, 0, 5) === null, 'مدخلات تالفة ⇒ null');
ok(S.similarity([1, 2], [1, 2, 3]) === 0 && S.similarity(null, s1) === 0, 'أطوال مختلفة/فاضي ⇒ تشابه ٠');
/* لُبس: مرجعين لشركتين مختلفتين ببصمة واحدة ⇒ null */
ok(S.classify(s1, [{ co: 'x', sig: s1 }, { co: 'y', sig: s1 }]) === null, 'نفس البصمة لشركتين ⇒ لُبس ⇒ null');
ok((S.classify(s1, [{ co: 'x', sig: s1 }, { co: 'x', sig: s1 }]) || {}).co === 'x', 'نفس الشركة بمرجعين ⇒ مو لُبس');
const noisyId = S.signature(rnd.d, rnd.w, rnd.h); ok(S.classify(noisyId, refs) === null && S.classify(noisyId, refs, { threshold: 0, margin: 0 }) !== null, 'العتبة والهامش قابلين للتغيير (ضجيج: null افتراضياً · بعتبة ٠ بيرجّع أقرب شركة)');
const strict = S.classify(sigOf(A, 300, 450, 40, 5), refs, { threshold: 0.9999 }); ok(strict === null, 'عتبة عالية جداً ⇒ null');
/* اتجاهات */
const base = img(300, 450, A, 6, 9);
const r1 = S._rotate(base.d, base.w, base.h, 1), r2 = S._rotate(base.d, base.w, base.h, 2), r3 = S._rotate(base.d, base.w, base.h, 3);
ok(r1.w === 450 && r1.h === 300 && r3.w === 450 && r3.h === 300 && r2.w === 300 && r2.h === 450, 'التدوير بيبدّل الأبعاد بـ٩٠/٢٧٠ ويبقيها بـ١٨٠');
const r2b = S._rotate(r1.d, r1.w, r1.h, 1); ok(r2b.d.every((v, i) => v === r2.d[i]), '٩٠° مرّتين = ١٨٠°');
const r4 = S._rotate(r3.d, r3.w, r3.h, 1); ok(r4.d.every((v, i) => v === base.d[i]), '٢٧٠° + ٩٠° = الأصل');
for (const [q, r] of [[1, r1], [2, r2], [3, r3]]) { const c = S.classifyImage(r.d, r.w, r.h, refs); ok(c && c.co === 'a', 'صورة أ مقلوبة ' + (q * 90) + '° ⇐ classifyImage بيعرفها (' + (c ? c.score : 'null') + ')'); }
const raw180 = S.classify(S.signature(r2.d, r2.w, r2.h), refs); ok(!raw180 || raw180.score < S.classifyImage(base.d, base.w, base.h, refs).score || raw180.co !== 'a', 'بلا تجربة الاتجاهات: ١٨٠° ما بتتصنّف بثقة أ');
ok(S.classifyImage(white.d, white.w, white.h, refs) === null, 'ورقة بيضا ⇒ null حتى بالاتجاهات الأربعة');
/* أمان: الوحدة نقيّة */
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-receipt-shape.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|document\.|navigator\.|importScripts|eval\()/.test(src), 'الوحدة نقيّة: بلا شبكة/تخزين/DOM');
console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
