// (PRT-F03bd) نوافذ الطباعة/ملفّات الفواتير بلا Google Fonts: قالب الفاتورة + ورقة الأوردر + تصدير الجرد — خطّ Cairo محلّي بمسار مطلق
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
(async () => {
  await H.seed();
  const { browser, pg, errs, reqs } = await H.open('quote.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4000 });
  const r = await pg.evaluate(async () => {
    const B = GMTInvoiceTpl.B, m = B.match(/<style id="gmt-print-fonts">([\s\S]*?)<\/style>/);
    return { gf: B.indexOf('fonts.googleapis') !== -1, has: !!m, urls: m ? (m[1].match(/url\('([^']+)'/g) || []) : [], pub: GMTInvoiceTpl.publicBase() };
  });
  ok(!r.gf, 'قالب الفاتورة: لا fonts.googleapis');
  ok(r.has && r.urls.length >= 2, 'قالب الفاتورة: <style id="gmt-print-fonts"> بملفّين (عربي + لاتيني): ' + r.urls.length);
  ok(r.urls.every(u => /url\('https?:\/\//.test(u) && /lib\/fonts\//.test(u)), 'المسارات مطلقة (https://…/lib/fonts/): ' + (r.urls[0] || '').slice(0, 70));
  const ext = (reqs || []).filter(u => /fonts\.(googleapis|gstatic)\.com/.test(u));
  ok(ext.length === 0, 'صفر طلب خارجي للخطوط من الصفحة: ' + ext.length);
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS: ' + real.slice(0, 2).join(' | '));
  await browser.close();
  /* ثابت: ورقة الأوردر وتصدير الجرد */
  const o = R('orders.html').split('\n').find(l => /fonts\.googleapis\.com\/css2\?family=Cairo:wght@400;600;700;800;900/.test(l)) || '';
  ok(/GMTPrintFont\s*\?/.test(o) && o.indexOf('GMTPrintFont') < o.indexOf('fonts.googleapis'), 'orders.html (ورقة الأوردر): GMTPrintFont أوّلاً والـ@import احتياط');
  const inv = R('inventory.html').split('\n').find(l => /GMTPrintFont\.css\(\(window\.GMTInvoiceTpl/.test(l)) || '';
  ok(!!inv && inv.indexOf('GMTPrintFont') < inv.indexOf('fonts.googleapis'), 'inventory.html (تصدير HTML): GMTPrintFont أوّلاً والرابط احتياط');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
