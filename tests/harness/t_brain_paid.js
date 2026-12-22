// (س2312) «شو اعلى سعر دفعناه ب فلاش كانزن 430» كان يجاوب «ما لقيت هالمعلومة بالسياق» ⇒ أسعار الشراء الفعلية من طرود أوروبا + فواتير الشراء · للإدارة بس
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const E = (title, d, p, t, o) => Object.assign({ title, status: 'arrived', bought_at: d, eur_price: p, eur_shipping: Math.round((t - p) * 100) / 100, items: [], tracking: 'T' + d + t }, o);
  await H.call('/rest/v1/gmt_eu_parcels', [E('Canon Speedlite 430EX II (جديد)', '2026-12-19', 35, 43.27), E('Canon Speedlite 430EX II', '2026-12-04', 28, 32.25), E('Canon Speedlite 430EX II (الثاني)', '2026-12-22', 35, 40.07),
    E('Canon Speedlite 430EX II', '2026-12-20', 90, 99, { status: 'cancelled' }), E('Canon Speedlite 430EX II ×2', '2026-12-10', 66, 70, { items: [{ qty: 2, name: 'Canon 430ex iiفلاش' }] }),
    E('Canon Speedlite 430EX II + حقيبة', '2026-12-11', 80, 88, { items: [{ qty: 1, name: 'أ' }, { qty: 1, name: 'ب' }] }), E('Canon Speedlite 600EX', '2026-12-12', 80, 91)]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T1', inv_date: '2026-11-22', currency: 'USD', items_snapshot: [{ name: 'Canon 430ex iiفلاش', qty: 1, unit_price: '76' }] },
    { inv_number: 'EU-T2', inv_date: '2026-12-04', currency: 'USD', items_snapshot: [{ name: 'Canon Speedlite 430EX II — جديد', qty: 5, unit_price: '141.4', eur: { from_parcels: ['x'] } }] }]);
  const run = async (init, L) => {
    const { browser, pg, errs } = await H.open('orders.html', { init, w: 430, h: 900, wait: 4500 }), R = [];
    for (const q of L) { const t = (await pg.evaluate(async q => String(await GMTBrain.ask(q)), q)).replace(/<br>/g, ' | ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); console.log('    «' + q + '» ⇐ ' + t.slice(0, 330)); R.push(t); }
    await browser.close(); return R;
  };
  const [a, b, f, s, o, bk] = await run(H.ADMIN_INIT, ['شو اعلى سعر دفعناه ب فلاش كانزن 430', 'شو أرخص سعر دفعناه بفلاش 430', 'وآخر سعر دفعناه؟', 'كم سعر الشراء فلاش 430', 'كم سعر فلاش 430', 'كم دفعنا بفلاش 999']);
  ok(/الأعلى: 43\.27€ \(للبائع 35€\) · 2026-12-19/.test(a), 'سؤال المالك حرفياً (مع غلطة «كانزن») ⇐ 43.27€');
  ok(a.indexOf('الأعلى') < a.indexOf('الأرخص') && /الأرخص: 32\.25€/.test(a), 'والأرخص معه بنفس الجواب');
  ok(/\$76 للقطعة · EU-T1/.test(a) && !/141/.test(a), 'فاتورة الشراء بالدولار لحالها · وسطر مجمّع من الطرود ما انعدّ مرّتين');
  ok(!/99€|88€|91€/.test(a) && /1 طرد فيه أكتر من غرض/.test(a), 'الملغي وموديل تاني برّا · والطرد المجمّع بينذكر');
  ok(b.indexOf('الأرخص') < b.indexOf('الأعلى'), '«أرخص» ⇐ الأرخص أوّل'); ok(/آخر شراء: 40\.07€/.test(f) && f.indexOf('آخر شراء') < f.indexOf('الأعلى'), 'المتابعة «وآخر سعر» ⇐ نفس المنتج');
  ok(/43\.27/.test(s), '«سعر الشراء» مو سعر البيع'); ok(!/43\.27|76/.test(o), '«سعر فلاش» ⇐ سعر البيع متل ما كان'); ok(/ما لقيت/.test(bk), 'مو موجود ⇐ بصراحة');
  const [x] = await run(H.STAFF_INIT, ['شو اعلى سعر دفعناه ب فلاش كانون 430']); ok(/للإدارة بس/.test(x) && !/43|76|32/.test(x), 'الموظّف ما بيشوف سعر الشراء');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
