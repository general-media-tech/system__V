// (المالك seq 2121) الجرد السريع · غرض «نواقص»: خياران يختارهما كلّ مرّة — «📉 عجز بالمخزون» (للمراجعة، الكمّية = الناقصة) أو «🛒 لازم نشتريها» (بنود بخطّة «نواقص الجرد السريع»)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = async t => (await H.call('/rest/v1/' + t, undefined, 'GET')) || [];
(async () => {
  const { prods } = await H.seed();
  const BC = prods.map(p => p.barcode);
  const { browser, pg, errs } = await H.open('%D9%85%D8%B3%D8%AA%D9%88%D8%AF%D8%B9.html#quick', { w: 390, mobile: true, wait: 6000 });
  await pg.evaluate(() => { try { localStorage.removeItem('gmt_basket_v1'); localStorage.removeItem('gmt_baskets_v1'); } catch (_) {} });
  await pg.reload(); await sleep(5000);
  pg.on('dialog', d => d.accept());
  const confirmAsk = async () => { try { await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-gmt-ask] button, .gmt-ask button, [data-gmt-modal] button')].find(x => /إرسال|تأكيد|نعم|متابعة|موافق|إضافة/.test(x.textContent)); if (b) b.click(); }); } catch (_) {} };
  const scan = async (bc, qty) => {
    await pg.fill('[data-q="code"]', bc); await pg.press('[data-q="code"]', 'Enter'); await sleep(250);
    await pg.keyboard.type(String(qty)); await pg.keyboard.press('Enter'); await sleep(250);
  };
  const pickShort = async () => { if (await pg.isVisible('[data-pick="shortage"]')) { await pg.click('[data-pick="shortage"]'); await sleep(200); } else await pg.evaluate(() => GMTBasket.setMeta({ purpose: 'shortage' })); };
  const btns = () => pg.evaluate(() => [...document.querySelectorAll('[data-q="acts"] button')].map(x => x.getAttribute('data-act')));

  await pg.selectOption('[data-q="branch"]', 'daraa');
  await pickShort();
  await scan(BC[0], 2);
  await pg.click('[data-act="done"]'); await sleep(300);
  const b1 = await btns();
  ok(b1.includes('short_loss') && b1.includes('short_buy') && b1.includes('export') && b1.includes('save'), 'غرض «نواقص» ⇒ الخيارين «عجز بالمخزون» و«لازم نشتريها» + تصدير + حفظ: ' + JSON.stringify(b1));
  ok(!b1.includes('count') && !b1.includes('transfer') && !b1.includes('sale'), 'ما في تسوية/نقل/مبيع بغرض النواقص');

  /* ١) عجز ⇒ stock_counts للمراجعة، الكمّية = الناقصة، والمخزون ما بيتغيّر */
  const before = await rows('stock_counts');
  await pg.click('[data-act="short_loss"]'); await sleep(700); await confirmAsk(); await sleep(1800);
  const after = await rows('stock_counts');
  const row = after.find(r => !before.some(b => b.id === r.id));
  const d = row && (typeof row.details === 'string' ? JSON.parse(row.details) : row.details || {});
  ok(!!row && d.status === 'submitted' && d.kind === 'shortage', 'عجز ⇒ سجل stock_counts بحالة submitted ونوع shortage: ' + JSON.stringify(d || {}).slice(0, 160));
  const it = d && d.items && d.items[0];
  ok(it && Number(it.system) - Number(it.actual) === 2, 'الكمّية الناقصة = 2 ⇒ المعدود = النظام − 2: ' + JSON.stringify(it || {}));
  ok(await pg.evaluate(() => GMTBasket.items().length === 0), 'السلّة تُفرَّغ بعد الإرسال');

  /* ٢) لازم نشتريها ⇒ خطّة «نواقص الجرد السريع» + بند src=quickcount، ومرّة ثانية بتزيد الكمّية بدل التكرار */
  await pickShort();
  await scan(BC[0], 3);
  await pg.click('[data-act="done"]'); await sleep(300);
  await pg.click('[data-act="short_buy"]'); await sleep(700); await confirmAsk(); await sleep(1800);
  const plans = (await rows('gmt_buy_plans')).filter(p => p.name === 'نواقص الجرد السريع');
  const items = plans[0] ? (await rows('gmt_buy_plan_items')).filter(x => String(x.plan_id) === String(plans[0].id)) : [];
  ok(plans.length === 1 && plans[0].origin === 'other', 'أُنشئت خطّة «نواقص الجرد السريع» مرّة وحدة: ' + plans.length);
  ok(items.length === 1 && items[0].src === 'quickcount' && items[0].status === 'want' && Number(items[0].qty) === 3, 'بند بالكمّية 3 · src=quickcount · status=want: ' + JSON.stringify(items.map(x => [x.qty, x.src, x.status])));
  ok(await pg.evaluate(() => GMTBasket.items().length === 0), 'السلّة تُفرَّغ بعد الإضافة للخطّة');

  await pickShort();
  await scan(BC[0], 4);
  await pg.click('[data-act="done"]'); await sleep(300);
  await pg.click('[data-act="short_buy"]'); await sleep(700); await confirmAsk(); await sleep(1800);
  const plans2 = (await rows('gmt_buy_plans')).filter(p => p.name === 'نواقص الجرد السريع');
  const items2 = (await rows('gmt_buy_plan_items')).filter(x => plans2[0] && String(x.plan_id) === String(plans2[0].id));
  ok(plans2.length === 1 && items2.length === 1 && Number(items2[0].qty) === 7, 'نفس الصنف مرّة ثانية ⇒ الكمّية زادت (3+4=7) بدون بند مكرّر: ' + JSON.stringify(items2.map(x => x.qty)));

  { const E = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e)); ok(!E.length, 'بلا أخطاء JS ' + JSON.stringify(E).slice(0, 400)); }
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
