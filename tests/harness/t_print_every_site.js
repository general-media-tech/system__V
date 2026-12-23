// (PRT-F04a) كلّ طباعة تلقائية بالنظام لازم تنطر الصور (GMTPrintWhenReady) — «فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913) — Node ثابت
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const FILES = ['orders.html', 'pos.html', 'inventory.html', 'purchase.html', 'admin_pos.html', 'guarantee.html', 'labels.html', 'quote.html', 'ما_يجب_شراؤه.html', 'gmt-listtools.js', 'gmt-share.js', 'gmt-buyplans.js', 'gmt-transfer-print.js', 'gmt-labels.js', 'gmt-sticker.js'];
/* سكربتات مضمّنة بنصوص (gmt-invoice-tpl.js · store.html) خارج القائمة عن قصد: ملفّ للزبون بنسخته */
const OKCTX = [/GMTPrintWhenReady/, /__gmtPrintReady/, /__pw\(/, /onclick="/, /im\.onload/, /window\.onload\s*=\s*function\s*\(\)\s*\{\s*window\.print\(\)/,
  /* (PUR-F56 · نشرة الأسعار) حلقة انتظار يدوية: document.images كلّها complete (أو مهلة) قبل print */ /document\.images[\s\S]{0,120}!i\.complete/];
FILES.forEach(f => {
  let s; try { s = R(f); } catch (e) { ok(false, f + ' — الملفّ مش موجود'); return; }
  const re = /\b(window|w|win|pw|wnd|contentWindow)\.print\s*\(\s*\)/g; let m, n = 0, bad = 0;
  while ((m = re.exec(s))) {
    n++;
    const ctx = s.slice(Math.max(0, m.index - 400), m.index) + s.slice(m.index, s.indexOf('\n', m.index) + 1);
    if (!OKCTX.some(r => r.test(ctx))) { bad++; ok(false, f + ':' + (s.slice(0, m.index).split('\n').length) + ' — طباعة بلا انتظار الصور'); }
  }
  if (!bad) ok(true, f + ' — ' + n + ' موقع طباعة، كلّها بتنطر الصور');
  ok(!/window\.GMTPrintWhenReady \? GMTPrintWhenReady :/.test(s), f + ' — بلا احتياط ميّت لـGMTPrintWhenReady');
});
const o = R('orders.html');
ok(!/buildOrderSheetHTML\([^)]*,\s*true\)/.test(o) && !/buildResSheetHTML\([^)]*,\s*true\)/.test(o), 'orders.html: ما في طباعة تلقائية (autoprint) بورقة الأوردر/الحجز');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
