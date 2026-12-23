// 🐞 (CRIT-D06d) فاتورة شحن انقبض أوردرها (collection بالصندوق والفاتورة بلا تعديل) ⇒ مو «مجمّدة» ولا «غير محصّلة» بالإدارة · الجزئي بينقص بقدر ما انقبض · العكس بيرجّعها
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
(async () => {
  await H.seed(); const mk = (n, t, r) => ({ inv_number: '80 1-1#00000' + n, customer_name: 'زبون ' + n, customer_phone: '093311100' + n, total: t, paid_amount: 0, remaining_amount: r == null ? t : r, branch_key: 'daraa', payment_status: 'unpaid', sale_type: 'آجل (شحن)', created_at: ago(3) });
  const I = await H.call('/rest/v1/invoices', [mk(1, 945), mk(2, 60), mk(3, 100), mk(4, 70)]);
  const col = (i, a, o) => Object.assign({ branch_key: 'daraa', type: 'collection', status: 'pending', amount: a, invoice_id: I[i].id, created_at: ago(1) }, o);
  const T = await H.call('/rest/v1/branch_transfers', [col(0, 945), col(2, 40), col(3, 70)]); await H.call('/rest/v1/branch_transfers', [{ branch_key: 'daraa', type: 'reversal', status: 'received', amount: 70, reversed_of: T[2].id, created_at: ago(0.5) }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { w: 390, h: 844, wait: 6500 });
  await pg.waitForSelector('#ov-frozen', { timeout: 15000 }); const fz = await pg.evaluate(() => document.getElementById('ov-frozen').innerText.replace(/\s+/g, ' '));
  ok(/190\.00/.test(fz) && !/1175|945/.test(fz), '① المجمّد = 60 + (100−40) + 70 المعكوسة = 190، بلا الـ945 المقبوضة: ' + fz);
  const d = await pg.evaluate(async () => { await loadDebts(); return allDebts.map(x => [x.inv_number.slice(-1), Number(x.remaining_amount)]).sort(); }); ok(JSON.stringify(d) === '[["2",60],["3",60],["4",70]]', '② الديون: ' + JSON.stringify(d));
  const raw = await H.call('/rest/v1/invoices?select=*', undefined, 'GET'); ok(raw.filter(x => x.total === 945)[0].remaining_amount === 945, '③ الفاتورة بالقاعدة ما انلمست (عرض بس)');
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء: ' + js.slice(0, 2)); await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
