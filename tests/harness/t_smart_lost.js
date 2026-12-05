// (seq A1357 «يعمل لي سطر ثاني تحت المربع فيه الاشياء اللي ما فهمها … بحيث ما يضيع اي نص») حارس «ولا كلمة تضيع» باللصق الذكي:
// أيّ كلمة من الرسالة ما وصلت لأيّ خانة ولا للمربّع الأصفر ⇐ بتنزل بالمربّع الأصفر + تنبيه
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'Canon EOS 250D', barcode: 'SPL1', price: 500, daraa: 2 }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  const r = await pg.evaluate(() => ({
    none: spLostFragments('الاسم: محمد علي\nالرقم: 0933123456\nالعنوان: حلب الفرقان', ['محمد علي', '0933123456', 'حلب الفرقان']),
    lost: spLostFragments('الاسم: محمد علي\nالرقم: 0933123456\nبدو ياه بلون ازرق ضروري', ['محمد علي', '0933123456']),
    prefix: spLostFragments('والفرقان بحلب', ['الفرقان حلب']),
  }));
  ok(!r.none.length, 'رسالة فُهمت كلّها ⇐ ولا شي متروك: ' + JSON.stringify(r.none));
  ok(r.lost.length === 1 && /ازرق/.test(r.lost[0]), 'كلام ما انفهم ⇐ بيطلع ليتحطّ بالمربّع الأصفر: ' + JSON.stringify(r.lost));
  ok(!r.prefix.length, 'السوابق (و/ب/ال) ما بتعتبر كلام ضايع: ' + JSON.stringify(r.prefix));
  /* (seq A1358 «انت افصلهم») ذيل سطر المنتج اللي مو منتج بينفصل */
  const cut = await pg.evaluate(() => { const cat = [{ id: 1, name: 'Canon 250D', barcode: 'C250' }, { id: 2, name: 'Godox V1 فلاش', barcode: 'G1' }, { id: 3, name: 'فرن تجفيف', barcode: 'F1' }];
    return { a: spSplitTail('كانون 250D والدفع عند الاستلام', cat), b: spSplitTail('Godox V1 فلاش مستعجل بكرا', cat), c: spSplitTail('كانون 250D', cat), d: spSplitTail('Canon 250D اسود', cat) }; });
  ok(cut.a && cut.a.extra === 'والدفع عند الاستلام' && /250D/.test(cut.a.prod), '«كانون 250D والدفع عند الاستلام» ⇐ المنتج لحاله والدفع للمربّع: ' + JSON.stringify(cut.a));
  ok(cut.b && cut.b.extra === 'مستعجل بكرا', '«… مستعجل بكرا» بينفصل: ' + JSON.stringify(cut.b));
  ok(!cut.c && !cut.d, 'سطر منتج بلا ذيل ملاحظة ما بينقصّ (حتى «اسود»): ' + JSON.stringify([cut.c, cut.d]));
  /* من الأوّل للآخر: الرسالة كاملة */
  const e2e = await pg.evaluate(async () => { try { openAddModal && openAddModal(); } catch (_) {} await new Promise(z => setTimeout(z, 500));
    document.getElementById('sp-text').value = 'محمد الأحمد\n0944123456\nحلب الفرقان\nكانون 250D والدفع عند الاستلام';
    await smartFillFromPaste(); await new Promise(z => setTimeout(z, 1500));
    return { rows: [...document.querySelectorAll('#add-items-container > *')].map(r => (r.dataset.raw || '') + '|' + [...r.querySelectorAll('input')].map(i => i.value).join('|')),
      notes: document.getElementById('in-notes').value, unk: (document.getElementById('sp-unk-text') || {}).value || '' }; });
  ok(e2e.rows.length && !e2e.rows.some(r => /الدفع/.test(r)) && e2e.rows.some(r => /250D/.test(r)), 'رسالة كاملة: صفّ المنتج بلا «والدفع عند الاستلام»: ' + JSON.stringify(e2e.rows));
  ok(/الدفع عند الاستلام/.test(e2e.notes + ' ' + e2e.unk), 'والذيل ما ضاع — بالملاحظات/المربّع: ' + JSON.stringify({ n: e2e.notes, u: e2e.unk }));
  ok(!errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e)).length, 'لا أخطاء JS');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
