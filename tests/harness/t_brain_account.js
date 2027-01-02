// (BRAIN-F21/F22 · صورة المالك 22 ك1) «شو اعلى سعر دفعناه ب فلاش كانزن 430» كان «ما لقيت بالسياق» · و«عمولة درعا / شو إله وشو عليه»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const txt = s => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
(async () => {
  await H.seed();
  const put = async (t, L) => { for (const x of L) { const r = await H.call('/rest/v1/' + t, [x]); if (!Array.isArray(r)) console.log('  ✘ زرع ' + t + ': ' + JSON.stringify(r).slice(0, 200)); } };
  await put('import_log', [
    { id: 9104, inv_number: 'EU-T-9', supplier: 'S', inv_date: '2026-11-22', status: 'arrived', items_snapshot: [{ id: 'p430', name: 'Canon 430ex iiفلاش', qty: 1, unit_price: 76 }, { id: 'px', name: 'Battery 4300 mah', qty: 9, unit_price: 500 }] },
    { id: 9114, inv_number: 'EU-T-10', supplier: 'S', inv_date: '2026-12-04', status: 'transit', eur_rate: 1.1, items_snapshot: [{ id: 'p430', name: 'Canon Speedlite 430EX II (متوسط)', qty: 2, unit_price: 41, eur: { from_parcels: ['e1', 'e2'] } }] },
    { id: 9115, inv_number: 'EU-T-11', supplier: 'S', inv_date: '2026-10-01', status: 'arrived', items_snapshot: [{ id: 'p430', name: 'سبيدلايت قديم', qty: 3, unit_price: 20 }, { id: 'n', name: 'Nikon SB 700', qty: 1, unit_price: 90 }] }]);
  await put('gmt_eu_parcels', [
    { id: 'e1', title: 'Canon Speedlite 430EX II', status: 'transit', bought_at: '2026-12-18', eur_price: 40, invoice_id: 9114 },
    { id: 'e2', title: 'Canon Speedlite 430EX II (جديد)', status: 'bought', bought_at: '2026-12-22', eur_price: 30, invoice_id: 9114 },
    { id: 'e3', title: 'Canon Speedlite 430EX II', status: 'cancelled', bought_at: '2026-12-22', eur_price: 900, invoice_id: 9114 }]);
  const now = Date.now(), at = h => new Date(now - h * 36e5).toISOString();
  await put('invoices', [{ id: 7001, branch_key: 'daraa', inv_number: '#1', total: 130, created_at: at(50), sale_type: 'نقدي', customer_name: 'أ' }, { id: 7002, branch_key: 'daraa', inv_number: '#2', total: 60, created_at: at(40), sale_type: 'نقدي', customer_name: 'ب' }, { id: 7003, branch_key: 'daraa', inv_number: '#3', total: 500, created_at: at(30), sale_type: 'نقدي', customer_name: '[تدريب] ج' }]);
  await put('invoice_commissions', [{ id: 801, invoice_id: 7001, branch_key: 'daraa', cashier_name: 'هاني', amount: 10, approved: true, paid: true, approved_at: at(45), paid_at: at(44), created_at: at(50) }, { id: 802, invoice_id: 7002, branch_key: 'daraa', cashier_name: 'هاني', amount: 7, approved: true, paid: false, approved_at: at(39), created_at: at(40) }, { id: 803, invoice_id: 7002, branch_key: 'daraa', cashier_name: 'هاني', amount: 4, approved: false, paid: false, created_at: at(40) }]);
  await put('branch_transfers', [{ id: 901, branch_key: 'daraa', amount: 100, status: 'received', type: 'remit', created_at: at(20) }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 4000 });
  pg.on('console', m => { if (/GMTBrain/.test(m.text())) console.log(m.text().slice(0, 300)); });
  const ans = async q => pg.evaluate(async q => String(await GMTBrain._localAnswer(q) || ''), q);
  let a = txt(await ans('شو اعلى سعر دفعناه ب فلاش كانزن 430'));
  ok(/^⬆️ أعلى سعر دفعناه: \$76\.00/.test(a) && /EU-T-9/.test(a), 'سؤال الصورة حرفياً ⇐ ' + a.slice(0, 130));
  ok(!/500|990/.test(a) && !/Nikon/.test(a), '«4300 mah» والقطعة الملغاة ومنتج تاني ما دخلوا');
  ok(/\$44\.00/.test(a) && /\$33\.00/.test(a) && !/متوسط\)/.test(a), 'قطع أوروبا كلّ وحدة بسعرها ($ بسعر صرف الفاتورة) بدل سطر المتوسّط');
  ok(/6 قطعة/.test(a) && /متوسّط سعر الفاتورة \$35\.50/.test(a), 'نفس المنتج باسم تاني بفاتورة تانية انحسب (بالرقم) والمتوسّط بالكمّية: ' + a.slice(130, 230));
  a = txt(await ans('أرخص سعر اشترينا فيه فلاش 430')); ok(/^⬇️ أرخص سعر دفعناه: \$20\.00/.test(a), 'أرخص ⇐ ' + a.slice(0, 70));
  a = txt(await ans('بكم اشترينا آخر مرة speedlite ٤٣٠؟')); ok(/آخر سعر دفعناه: \$33\.00/.test(a), 'آخر سعر + أرقام عربية ⇐ ' + a.slice(0, 80));
  a = txt(await ans('شو اعلى سعر دفعناه بكاميرا سوني 7300')); ok(!/دفعناه: \$/.test(a), 'منتج مو موجود ⇒ ما بيخترع سعر');
  a = txt(await ans('كم فلاش 430 عنا بالمشتريات')); ok(/2 قطعة/.test(a) && !/سعر دفعناه/.test(a), 'سؤال العدد ضلّ عدد');
  await put('import_log', [{ id: 9120, inv_number: 'EU-T-12', supplier: 'S', inv_date: '2026-09-01', status: 'arrived', items_snapshot: [{ id: 'k7', name: 'كفر سيليكون EOS 700D', qty: 5, unit_price: 4 }, { id: 'c7', name: 'Canon 700D body only', qty: 1, unit_price: 147 }] }]);
  a = txt(await ans('أرخص سعر دفعناه بكاميرا 700d')); ok(/أرخص سعر دفعناه: \$147/.test(a) && !/سيليكون/.test(a), 'الكاميرا بلا كفرها ⇐ ' + a.slice(0, 80));
  a = txt(await ans('أرخص سعر دفعناه بكفر 700d')); ok(/\$4\.00/.test(a) && /سيليكون/.test(a), 'وإذا انسأل عن الكفر بيطلع');
  a = txt(await ans('شو متوسط سعر شراء فلاش 430')); ok(!/سعر دفعناه: \$/.test(a), 'المتوسّط بيضلّ «الأفريج» الواصل (مصدر واحد) ⇐ ' + a.slice(0, 70));
  /* الحساب */
  a = txt(await ans('شو عمولة درعا'));
  ok(/إلك عنده[^$]*\$90\.00/.test(a) && /إله عندك[^$]*\$7\.00/.test(a) && /لازم يحوّلك \$83\.00/.test(a), 'حساب درعا: معه 90 · إله 7 · الصافي 83 ⇐ ' + a.slice(0, 200));
  ok(/استحقّ \$17\.00 · انقبض \$10\.00 · باقي \$7\.00/.test(a) && /1 عمولة لسا ما توافق/.test(a), 'العمولة مفصّلة');
  const same = await pg.evaluate(async () => { const g = async p => (await fetch(GMT_DB.MAIN.url + '/rest/v1/' + p, { headers: { apikey: GMT_DB.MAIN.key } })).json(); const R = GMTSettlements.statementCore({ invoices: await g('invoices?branch_key=eq.daraa'), comms: await g('invoice_commissions?branch_key=eq.daraa'), transfers: await g('branch_transfers?branch_key=eq.daraa') }); return [R.box, R.owed, R.net]; });
  ok(same[0] === 90 && same[1] === 7 && same[2] === 83, 'مطابق لـ«كشفي» (statementCore): ' + same);
  a = txt(await ans('درعا شو إله وشو عليه')); ok(/إله عندك/.test(a), '«شو إله وشو عليه» ⇐ نفس الجواب');
  a = txt(await ans('كيف بيتحسب الصندوق؟')); ok(!/إله عندك/.test(a), 'سؤال «كيف» بيضلّ شرح');
  await put('branch_transfers', [{ id: 902, branch_key: 'daraa', amount: 200, status: 'received', type: 'remit', kind: 'remit', created_at: at(1) }]);
  a = txt(await ans('حساب درعا')); ok(/لسا ما حوّله\): \$0\.00/.test(a) && /حوّلك زيادة[^$]*\$110\.00/.test(a) && /إله عندك \$117\.00/.test(a) && !/-\$110/.test(a), 'حوّل أكتر من اللي معه ⇒ «حوّلك زيادة» مو رقم سالب ⇐ ' + a.slice(0, 230));
  /* الموظّف */
  a = await pg.evaluate(async () => { GMTRole.isAdmin = () => false; localStorage.setItem('gmt_session', JSON.stringify({ branch_key: 'haleb', display_name: 'سامر' })); return [await GMTBrain._localAnswer('شو اعلى سعر دفعناه بفلاش 430'), await GMTBrain._localAnswer('شو عمولة درعا')].map(String); });
  ok(/للأدمن بس/.test(a[0]) && !/76/.test(a[0]), 'الموظّف ما بيشوف سعر الشراء'); ok(/فرعك بس/.test(a[1]) && !/90/.test(a[1]), 'والموظّف ما بيشوف حساب فرع غيره');
  /* (CEN-Y06) «كم ربحي» عند الموظّف = نفس جواب «كم عمولتي»، وربح الشركة بيضلّ للإدارة */
  a = await pg.evaluate(async () => [await GMTBrain._localAnswer('كم ربحي'), await GMTBrain._localAnswer('كم عمولتي'), await GMTBrain._localAnswer('كم ربحنا هالشهر')].map(String));
  ok(a[0] === a[1] && /ربحك \(العمولة\)/.test(a[0]), '«كم ربحي» = «كم عمولتي» ⇐ ' + txt(a[0]).slice(0, 160)); ok(/للإدارة/.test(a[2]) && !/\$\d/.test(a[2]), '«كم ربحنا» مقفولة عالموظّف ⇐ ' + txt(a[2]).slice(0, 80));
  const E = errs.filter(e => !/Failed to load|status of|favicon/.test(e)); ok(!E.length, 'لا أخطاء JS ' + E.slice(0, 2).join('|'));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
