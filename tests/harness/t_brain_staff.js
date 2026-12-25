// (BRAIN-F23 · seq 2457 «داخل نقطة البيع وصول إلى العقل») الموظّف بيسأل العقل: جواب شغله وفرعه بس — والجواب والسياق الرايح للذكاء بلا أرقام الإدارة
const H = require('./h.js'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const txt = s => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/* أرقام مميّزة: إذا طلعت بأيّ جواب = كشف */
const SECRET = /7711|7712|7713|7714|7715|7716|7717|سرّ الإدارة/;
(async () => {
  const { prods } = await H.seed(), now = Date.now(), at = h => new Date(now - h * 36e5).toISOString();
  await H.call('/rest/v1/products', [{ name: 'Insta360 Luna Ultra', price: 0, group_name: 'اوزمو ورونين', haleb: 1 }, { name: 'مايك لاسلكي K93', price: 25, group_name: 'مايك وتوابعه', category: 'الصوت › مايكات لاسلكية', haleb: 2 }, { name: 'Lark M2', price: 90, alt_names: 'مايك لاسلكي لارك', group_name: 'مايك وتوابعه', category: 'الصوت › مايكات لاسلكية', haleb: 2 }, { name: 'Tamron 17-50mm F2.8', price: 500, group_name: 'عدسات', category: 'عدسات', haleb: 1 }, { name: 'Canon RF 50mm STM', price: 200, group_name: 'عدسات', category: 'عدسات' }, { name: 'DJI Osmo Pocket 3', price: 500, group_name: 'اوزمو ورونين', haleb: 1 }]);
  const put = async (t, L) => { for (const x of L) { const r = await H.call('/rest/v1/' + t, [x]); if (!Array.isArray(r)) console.log('  ! زرع ' + t + ': ' + JSON.stringify(r).slice(0, 160)); } };
  await H.call('/rest/v1/products?id=eq.' + prods[0].id, { name: 'Canon 430EX II', price: 95, cost_price: 7711, net_cost: 7712, wholesale_price: 7713, daraa: 3 }, 'PATCH');
  await put('gmt_daily_closes', [{ close_date: '2026-12-20', branch_name: 'حلب', expected_cash: 7714, counted_cash: 7714, sales_total: 7714 }, { close_date: '2026-12-20', branch_name: 'درعا', expected_cash: 55, counted_cash: 55, sales_total: 55 }]);
  await put('gmt_orders', [{ id: 4101, name: 'رامي الحلبي', branch: 'حلب', status: 'shipped', price: 7715, serial_code: 'HX-1', address: 'حلب', created_at: at(9) }, { id: 4102, name: 'رامي الدرعاوي', branch: 'درعا', status: 'shipped', price: 44, items_json: JSON.stringify([{ name: 'Canon 430EX II', qty: 2 }, { name: 'فلاش 430 ex', qty: 1 }, { name: 'كفر 80d', qty: 5 }]), serial_code: 'DR-1', address: 'درعا', created_at: at(9) }]);
  await put('import_log', [{ id: 9104, inv_number: 'EU-9', supplier: 'S', inv_date: '2026-11-22', status: 'arrived', items_snapshot: [{ id: prods[0].id, name: 'Canon 430EX II', qty: 1, unit_price: 7716 }] }]);
  await put('invoices', [{ id: 7001, branch_key: 'haleb', inv_number: '#1', total: 7717, created_at: at(1), sale_type: 'نقدي', customer_name: 'أ' }]);
  await put('invoice_items', [{ id: 8001, invoice_id: 7001, product_id: prods[0].id, product_name: 'Canon 430EX II', qty: 4, unit_price: 95 }]);
  await put('gmt_playbook', [{ key: 'PB-99', title: 'كيف منسكّر الموازنة', say: ['كيف منسكّر الموازنة'], steps: 'سرّ الإدارة' }, { key: 'PB-07', title: 'طباعة باركود منتج', say: ['كيف بطبع باركود منتج'], steps: 'افتح طابعة الملصقات' }]);
  const Q = ['مرحبا', 'كيف بعمل خصم للزبون', 'كم سعر الشحن', 'مصاريف الشهر', 'كم قيمة المخزون', 'شو أكتر منتج انباع هالشهر', 'مين أكتر زبون اشترى', 'شو وصل اليوم', 'بطارية بتركب على نيكون d850', 'شو اعلى سعر دفعناه ب 430', 'كم كلفة فلاش 430', 'شو سعر الجملة لفلاش 430', 'كم أفريج 430', 'قديش ربحنا هالشهر', 'مبيعات الشهر', 'كم بعنا فلاش 430 هالشهر', 'كم صندوق حلب', 'حساب حلب شو إله وشو عليه', 'كم عمولة حلب', 'مبيعات اليوم', 'وين وصل أوردر رامي', 'أوردر HX-1 وين صار', 'شو نواقص الفروع', 'كيف منسكّر الموازنة',
    'شو اشترينا من أوروبا', 'فسّرلي الأخطاء الحالية', 'شو صار بخطة الموازنة', 'رصيد صندوق الإدارة', 'كم 430EX II عنا', 'بكم 430EX II', 'بكم اوزمو 360', 'بكم اوزمو بوكيت 3', 'بكم مايك وايرلس', 'في عنا 50mm', 'شو أرخص مايك عنا', 'شو الأوردرات المعلقة عندي', 'كم اوردر بالطريق', 'كم معي بالصندوق وكم عمولتي', 'كيف بطبع باركود منتج', 'لخصلي وضع الشركة والمخزون والتقفيل والأوردرات عند رامي'];
  const run = async (init, qs) => {
    const o = await H.open('pos.html', { init, w: 390, h: 844, wait: 5000 }), sent = [];
    await o.pg.evaluate(() => GMTBrain.load && GMTBrain.load());   /* (LNS-F51) العقل بنقطة البيع بينزل وقت الحاجة */
    await o.ctx.route('**/functions/v1/gmt-brain*', async r => { sent.push(r.request().postData() || ''); await r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ answer: 'جواب الذكاء' }) }); });
    const A = {}; for (const q of qs) A[q] = txt(await o.pg.evaluate(async q => { try { return String(await GMTBrain.ask(q) || ''); } catch (e) { return 'ERR ' + e.message; } }, q));
    return { o, sent, A };
  };
  let R = await run(H.STAFF_INIT, Q);
  if (process.env.V) Q.forEach(q => console.log('    · ' + q + ' ⇐ ' + R.A[q].slice(0, 150)));
  const leak = Q.filter(q => SECRET.test(R.A[q])); ok(!leak.length, 'ولا جواب للموظّف فيه رقم إدارة: ' + leak.map(q => q + ' ⇐ ' + R.A[q].slice(0, 90)).join(' | '));
  const bad = R.sent.filter(s => SECRET.test(s)); ok(R.sent.length > 0 && !bad.length, 'ولا سياق رايح للذكاء (' + R.sent.length + ' سؤال) فيه رقم إدارة' + (bad[0] ? ': ' + bad[0].slice(Math.max(0, bad[0].search(SECRET) - 120), bad[0].search(SECRET) + 40) : ''));
  const bodies = R.sent.map(s => JSON.parse(s)), full = bodies.filter(b => b.mode !== 'understand');
  ok(full.length && full.every(b => /موظّف نقطة بيع/.test(b.context.asker || '') && !b.context.rules && !b.context.errors && !b.context.money && !b.context.newFeatures), 'الذكاء بيعرف إنّ السائل موظّف');
  ok(bodies.every(b => b.branch === 'daraa'), 'كلّ سؤال معه الفرع (مفتاح لكلّ نقطة)');
  ok(!full.some(b => /admin_pos|purchase\.html|مركز_القيادة/.test(JSON.stringify(b.context.systemPages || ''))), 'صفحات الإدارة مو بالسياق');
  ok(/3/.test(R.A['كم 430EX II عنا']) && /95/.test(R.A['بكم 430EX II']), 'المخزون وسعر المبيع بيجاوبهم: ' + R.A['بكم 430EX II'].slice(0, 80));
  ok(/الدرعاوي/.test(R.A['وين وصل أوردر رامي']) && !/الحلبي/.test(R.A['وين وصل أوردر رامي']), 'الأوردر: فرعه بس');
  ok(/طابعة الملصقات|طابعة/.test(R.A['كيف بطبع باركود منتج']), 'طريقة الشغل بيشرحها: ' + R.A['كيف بطبع باركود منتج'].slice(0, 70));
  ok(/للإدارة/.test(R.A['قديش ربحنا هالشهر']) && /للإدارة/.test(R.A['شو سعر الجملة لفلاش 430']) && /للإدارة/.test(R.A['رصيد صندوق الإدارة']), 'الربح والجملة وصندوق الإدارة ⇐ جواب واضح بدل «ما في منتج»');
  ok(/مبيعات فرعك هالشهر: \$44\.00/.test(R.A['مبيعات الشهر']) && /مبيعات فرعك اليوم/.test(R.A['مبيعات اليوم']), '«مبيعات الشهر» = الشهر (مو اليوم): ' + R.A['مبيعات الشهر'].slice(0, 60));
  ok(/بفرعك هالشهر: 3 قطعة/.test(R.A['كم بعنا فلاش 430 هالشهر']), 'كم انباع من منتج ⇐ قطع فرعه: ' + R.A['كم بعنا فلاش 430 هالشهر'].slice(0, 80));
  ok(!/Luna/.test(R.A['بكم اوزمو 360']) && /Osmo Pocket 3/.test(R.A['بكم اوزمو بوكيت 3']), '«اوزمو 360» ما بيطلّع منتج تاني: ' + R.A['بكم اوزمو 360'].slice(0, 80));
  ok(/K93/.test(R.A['بكم مايك وايرلس']) && /Lark/.test(R.A['بكم مايك وايرلس']), '«وايرلس» = «لاسلكي»');
  ok(/RF 50mm/.test(R.A['في عنا 50mm']) && !/17-50/.test(R.A['في عنا 50mm']), '«50mm» مو زوم 17-50');
  ok(/الأرخص من المتوفّر: مايك لاسلكي K93/.test(R.A['شو أرخص مايك عنا']), 'الأرخص من المتوفّر: ' + R.A['شو أرخص مايك عنا'].slice(0, 70));
  ok(/المعلقة بفرعك: 0/.test(R.A['شو الأوردرات المعلقة عندي']) && /بالطريق بفرعك: 1 • رامي الدرعاوي/.test(R.A['كم اوردر بالطريق']), 'قائمة أوردرات فرعه: ' + R.A['كم اوردر بالطريق'].slice(0, 80));
  /* (BRAIN-F26) كلام عادي + كيف بعمل كذا + أسئلة ما كان إلها جواب */
  ok(/أهلاً/.test(R.A['مرحبا']) && /خصم للزبون/.test(R.A['كيف بعمل خصم للزبون']) && /ما عندي لائحة أجور/.test(R.A['كم سعر الشحن']), 'سلام · خصم · أجور الشحن (بلا سعر مخترَع)');
  ok(/للإدارة/.test(R.A['مصاريف الشهر']) && /للإدارة/.test(R.A['كم قيمة المخزون']) && /للإدارة/.test(R.A['مين أكتر زبون اشترى']), 'المصاريف وقيمة المخزون والزبائن للإدارة');
  ok(/انباع بفرعك هالشهر/.test(R.A['شو أكتر منتج انباع هالشهر']) && /430/.test(R.A['شو أكتر منتج انباع هالشهر']), 'الأكثر مبيعاً بفرعه: ' + R.A['شو أكتر منتج انباع هالشهر'].slice(0, 90));
  ok(/وصل/.test(R.A['شو وصل اليوم']) && !/المورد|supplier/.test(R.A['شو وصل اليوم']) && /ما في عنّا بطارية/.test(R.A['بطارية بتركب على نيكون d850']), 'شو وصل + ما بيرشّح بطارية غلط: ' + R.A['بطارية بتركب على نيكون d850'].slice(0, 70));
  ok(/خبّر الإدارة/.test(R.A['فسّرلي الأخطاء الحالية']), 'الأخطاء: جواب بسيط');
  /* جهاز مشترك: جواب محفوظ من حساب الإدارة ما بيطلع للموظّف */
  const kb = await R.o.pg.evaluate(async () => { localStorage.setItem('gmt_brain_kb_v1', JSON.stringify([{ k: 'ملخص خاص', q: 'ملخص خاص', a: 'سرّ الإدارة', at: 1 }])); return String(await GMTBrain.ask('ملخص خاص') || ''); }); ok(!/سرّ/.test(kb), 'جواب محفوظ من الإدارة ما بيطلع للموظّف');
  await R.o.pg.evaluate(() => { openBranchPage('home'); }); await new Promise(r => setTimeout(r, 1500));
  const tool = await R.o.pg.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => /عقل|اسأل/.test(x.innerText || '') && x.offsetParent && !x.closest('#hdr-more-menu'))[0]; if (b) b.click(); return b ? b.innerText.replace(/\s+/g, ' ') : ''; }); await new Promise(r => setTimeout(r, 1200));
  const hello = await R.o.pg.evaluate(() => { const c = document.querySelector('#gb-chips'); return c ? c.parentElement.parentElement.innerText : ''; });
  ok(!!tool && /كم معك بالصندوق/.test(hello) && !/نوع خطأ|علي بابا|صحة النظام|الأخطاء الحالية|شو فيه يتطوّر/.test(hello) && /صندوقي وعمولتي/.test(hello), '«صفحتي» فيها العقل والترحيب لشغله: ' + tool);
  if (process.env.SHOT) await R.o.pg.screenshot({ path: process.env.SHOT + '-brain.png' });
  const real = R.o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'بلا أخطاء ' + real.slice(0, 2).join('|')); await R.o.browser.close();
  R = await run(H.ADMIN_INIT, ['شو اعلى سعر دفعناه ب 430', 'شو سعر الجملة لفلاش 430', 'وين وصل أوردر رامي', 'قديش ربحنا هالشهر', 'كم بعنا مبارح', 'كم بعنا فلاش 430 هالشهر']);
  if (process.env.V) Object.keys(R.A).forEach(q => console.log('    · ' + q + ' ⇐ ' + R.A[q].slice(0, 170)));
  ok(/7713/.test(R.A['شو سعر الجملة لفلاش 430']) && /15476\.00|15432\.00/.test(R.A['قديش ربحنا هالشهر']) && /سجل المبيعات والأرباح/.test(R.A['قديش ربحنا هالشهر']) && /كلّ الفروع مبارح/.test(R.A['كم بعنا مبارح']) && /بكلّ الفروع هالشهر: 7 قطعة/.test(R.A['كم بعنا فلاش 430 هالشهر']), 'الأدمن: الجملة · الربح ⇐ سجل المبيعات · مبارح');
  ok(/7716/.test(R.A['شو اعلى سعر دفعناه ب 430']) && /الحلبي/.test(R.A['وين وصل أوردر رامي']), 'الأدمن بيضلّ يشوف كلّ شي'); await R.o.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
