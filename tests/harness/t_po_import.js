// (PUR-D04) استيراد فاتورة مورّد من PDF نصّي / Word ⇐ شاشة مراجعة الإكسل — كلّ البيانات مصنوعة هون (بلا مورّد حقيقي)
const path = require('path');
const H = require('./h.js');
const JSZip = require(path.join(__dirname, '..', '..', 'lib', 'jszip.min.js'));
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };

/* PDF صغير: صفحة = [[x, y, نصّ]] بخطّ Helvetica · صفحة بلا نصّ = مربّع (متل السكان) */
function pdf(pages) {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'], kids = [];
  pages.forEach(items => {
    const s = items.length ? items.map(([x, y, t]) => `BT /F1 10 Tf ${x} ${y} Td (${t.replace(/([()\\])/g, '\\$1')}) Tj ET`).join('\n') : '0.5 g 50 50 500 700 re f';
    const n = objs.length + 1;
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${n + 1} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    kids.push(n + ' 0 R');
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}
async function docx(rows, before) {
  const p = t => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
  const tbl = rows ? '<w:tbl>' + rows.map(r => '<w:tr>' + r.map(c => `<w:tc>${p(c)}</w:tc>`).join('') + '</w:tr>').join('') + '</w:tbl>' : '';
  const z = new JSZip();
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${(before || []).map(p).join('')}${tbl}</w:body></w:document>`);
  return z.generateAsync({ type: 'nodebuffer' });
}
const HDR = [[50, 760, 'Description'], [300, 760, 'Qty'], [370, 760, 'Unit Price'], [470, 760, 'Amount']];
const row = (y, a, b, c, d) => [[50, y, a], [300, y, b], [370, y, c], [470, y, d]].filter(i => i[2] !== '');

(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { w: 1366, h: 900, mobile: false, wait: 6000 });
  const before = await H.call('/__dump', undefined, 'GET');
  await pg.evaluate(() => { openAddModal('germany'); });
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !window.GMTPoImport), 'الملفّ ما بينحمّل مع الصفحة');

  const give = async (name, buffer) => {
    await pg.evaluate(() => { window._said = []; GMTAsk.alert = async m => { window._said.push(String(m)); }; clearExcel(); });
    await pg.setInputFiles('#excel-file', { name, mimeType: 'application/octet-stream', buffer });
    await pg.waitForFunction(() => window._said.length, null, { timeout: 20000 }).catch(() => {});
    return pg.evaluate(() => ({ said: window._said.join(' | '), rows: exRows.map(r => ({ n: r.name, q: r.qty, c: r.netCost, s: r.price, w: r.wholePrice, m: r.minPrice, img: r.image_url })), shown: !document.getElementById('excel-prev').classList.contains('hidden') }));
  };

  const a = await give('inv.pdf', pdf([[[50, 800, 'ACME TEST INVOICE No 1'], ...HDR, ...row(740, 'Demo Tripod T1', '5', '$12.50', '62.50'), ...row(720, 'Demo Lens Cap 58mm', '1,000', '0.40', '400.00'), ...row(700, 'Demo Strap', '3', '', ''), [50, 660, 'Total'], [470, 660, '462.50']],
    [...HDR, ...row(740, 'Demo Battery B2', '2', '7', '14.00')]]));
  ok(a.shown && a.rows.length === 4, 'PDF صفحتين ⇐ ٤ بنود بشاشة المراجعة ' + JSON.stringify(a.rows.map(r => [r.n, r.q, r.c])));
  ok(a.rows[0] && a.rows[0].n === 'Demo Tripod T1' && a.rows[0].q === 5 && a.rows[0].c === 12.5, 'الاسم والكمية وسعر الوحدة (مو الإجمالي)');
  ok(a.rows[1] && a.rows[1].q === 1000 && a.rows[1].c === 0.4, '«1,000» = ألف');
  ok(a.rows[2] && a.rows[2].c === 0 && /بلا سعر/.test(a.said), 'بند بلا سعر ⇐ فاضي ومذكور بالرسالة ' + a.said);
  ok(a.rows.every(r => !r.s && !r.w && !r.m && !r.img), 'ولا سعر مبيع/جملة/أدنى ولا صورة مخترعة');

  const b = await give('inv.docx', await docx([['م', 'اسم المنتج', 'الكمية', 'سعر الوحدة', 'الإجمالي'], ['1', 'حامل تجريبي', '٤', '٦٫٥', '26'], ['2', 'غطاء تجريبي', '', '€ 3', ''], ['', 'المجموع', '', '', '26']], ['فاتورة تجريبية']));
  ok(b.rows.length === 2 && b.rows[0].n === 'حامل تجريبي' && b.rows[0].q === 4 && b.rows[0].c === 6.5, 'Word عربي بأرقام هنديّة ' + JSON.stringify(b.rows.map(r => [r.n, r.q, r.c])));
  ok(b.rows[1] && b.rows[1].q === 1 && b.rows[1].c === 3 && /بلا كمية/.test(b.said) && /يورو/.test(b.said), 'بند بلا كمية ⇐ تنبيه · وتنبيه عملة ' + b.said);

  /* PDF عربي حقيقي: Chromium بيطبع جدول RTL مصنوع هون */
  const p2 = await browser.newPage();
  await p2.setContent('<html dir="rtl"><body style="font-family:sans-serif"><p>فاتورة تجريبية</p><table style="width:100%" border="1" cellpadding="8"><tr><th>اسم المنتج</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr><tr><td>حامل كاميرا تجريبي</td><td>5</td><td>12.5</td><td>62.5</td></tr><tr><td>بطارية تجريبية B2</td><td>3</td><td>7</td><td>21</td></tr><tr><td>قطعة بلا سعر</td><td>4</td><td></td><td></td></tr></table></body></html>');
  const arPdf = await p2.pdf({ format: 'A4' }); await p2.close();
  const ar = await give('ar.pdf', arPdf);
  ok(ar.rows.length === 3 && ar.rows[2].q === 4 && ar.rows[2].c === 0 && ar.rows[0].q === 5 && ar.rows[0].c === 12.5 && ar.rows[1].q === 3 && ar.rows[1].c === 7, 'PDF عربي: الكمية والسعر ' + JSON.stringify(ar.rows.map(r => [r.n, r.q, r.c])) + ' ' + (ar.rows.length ? '' : ar.said));
  ok(ar.rows[0] && ar.rows[0].n === 'حامل كاميرا تجريبي', 'PDF عربي: ترتيب كلمات الاسم مظبوط «' + (ar.rows[0] && ar.rows[0].n) + '»');

  const glyphs = (x, y, t) => [...t].map((ch, i) => [x + i * 6, y, ch]).filter(g => g[2] !== ' ');   /* Helvetica حرف حرف */
  const gl = await give('glyphs.pdf', pdf([[...HDR, ...glyphs(50, 740, 'Demo Mount'), [300, 740, '2'], [370, 740, '9'], [470, 740, '18']]]));
  ok(gl.rows.length === 1 && gl.rows[0].q === 2 && gl.rows[0].c === 9 && /Demo ?Mount/.test(gl.rows[0].n), 'PDF حرف حرف ⇐ الكلمات ما بتتفكّك ' + JSON.stringify(gl.rows.map(r => [r.n, r.q, r.c])));

  const sh = await give('shift.docx', await docx([['', 'Description', 'Qty', 'Price'], ['1', 'Demo Hub', '6', '']]));
  ok(sh.rows.length === 1 && sh.rows[0].n === 'Demo Hub' && sh.rows[0].q === 6 && sh.rows[0].c === 0, 'عمود بلا عنوان + سعر ناقص ⇐ الكمية ما بتنزلق على السعر ' + JSON.stringify(sh.rows.map(r => [r.n, r.q, r.c])));

  const c = await give('scan.pdf', pdf([[]]));
  ok(!c.rows.length && !c.shown && /سكان/.test(c.said), 'PDF ممسوح ⇐ مرفوض برسالة واضحة، والبنود القديمة انمسحت: ' + c.said);
  const d = await give('nohdr.pdf', pdf([[...row(740, 'Demo Thing', '5', '12', '60'), ...row(720, 'Other Thing', '2', '3', '6')]]));
  ok(!d.rows.length && /عناوين/.test(d.said), 'جدول بلا عناوين ⇐ ما منخمّن: ' + d.said);
  const e = await give('old.doc', Buffer.from('x'));
  ok(!e.rows.length && /docx/.test(e.said), '‎.doc القديم ⇐ رسالة');
  const f = await give('bad.docx', Buffer.from('not a zip'));
  ok(!f.rows.length && /Word/.test(f.said), 'docx تالف ⇐ رسالة');

  const nums = await pg.evaluate(() => ['12,5', '1.250,50', '1,250.50', 'USD 7', '3-4', 'abc', '', '7 3'].map(GMTPoImport._number));
  ok(JSON.stringify(nums) === JSON.stringify([12.5, 1250.5, 1250.5, 7, null, null, null, null]), 'قراءة الأرقام ' + JSON.stringify(nums));

  /* لحدّ «+ إضافة للفاتورة»: بتفوت عالفاتورة بس، بلا حفظ */
  await give('inv.pdf', pdf([[...HDR, ...row(740, 'Demo Tripod T1', '5', '12.50', '62.50')]]));
  await pg.evaluate(() => importExcel());
  await pg.waitForTimeout(800);
  const cart1 = await pg.evaluate(() => cart.map(x => ({ n: x.product.name, q: x.qty, u: x.unitPrice })));
  ok(cart1.length === 1 && cart1[0].q === 5 && cart1[0].u === 12.5, '«إضافة للفاتورة» ⇐ السلّة ' + JSON.stringify(cart1));
  const after = await H.call('/__dump', undefined, 'GET');
  const n = (x, t) => (x[t] || []).length;
  ok(['import_log', 'products', 'gmt_import_profiles'].every(t => n(before, t) === n(after, t)), 'ما انحفظ شي بالقاعدة');
  const real = errs.filter(x => !/vibrate|favicon|ERR_|Failed to load resource|404|InvalidPDF|zip/i.test(x));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' | '));
  await browser.close();
  console.log(`${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})();
