// LNS-F55 م١ (المالك seq 2682: الفاتورة المختومة «ممكن يكتب فيها اشياء»): ملاحظة على فاتورة محفوظة من نقطة البيع والإدارة — بتنزاد وما بتنمحى، وولا رقم مالي بيتغيّر
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-7701', customer_name: 'أحمد سالم', total: 945, paid_amount: 945, remaining_amount: 0, branch_key: 'daraa', branch_name: 'درعا', payment_status: 'paid', review_status: 'pending', notes: 'للزبون', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: A.id, product_name: 'كاميرا', branch_key: 'daraa', qty: 1, unit_price: 945, actual_price: 945, total: 945 }]);
  const row = async () => (await H.call('/rest/v1/invoices?id=eq.' + A.id + '&select=*', undefined, 'GET'))[0];
  const write = async (pg, t) => { await pg.click('[data-invnote-add]'); await pg.waitForSelector('.gmtask-in'); await pg.fill('.gmtask-in', t); await pg.keyboard.press('Enter'); await pg.waitForFunction(x => { const e = document.querySelector('[data-invnote]'); return e && e.textContent.includes(x); }, t, { timeout: 8000 }).catch(() => {}); };
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg;
  await pg.evaluate(() => openInvoiceHistory()); await pg.waitForSelector('[data-inv-view]', { timeout: 9000 });
  await pg.evaluate(id => openInvDetailModal(id), A.id); await pg.waitForSelector('[data-invnote-add]', { timeout: 9000 });
  ok(await pg.evaluate(() => document.querySelector('[data-invnote-add]').offsetHeight >= 44), 'زرّ «أضف ملاحظة» بحجم الإصبع');
  await write(pg, 'الزبون بدّو يرجع ياخد <b>الشاحن</b>');
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('[data-invnote]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(400); await pg.screenshot({ path: process.env.SHOT + '/invnote.png' }); }
  let r = await row(); ok(/الشاحن/.test(r.note || ''), 'انحفظت بالقاعدة');
  ok(await pg.evaluate(() => !document.querySelector('[data-invnote-list] b')), 'النصّ بينعرض نصّ مو كود');
  ok(r.total == 945 && r.paid_amount == 945 && r.remaining_amount == 0 && r.notes === 'للزبون', 'ولا رقم تغيّر، وملاحظة الزبون المطبوعة متل ما هي');
  // حدا تاني كتب من جهاز تاني ⇒ ولا وحدة بتضيع
  await H.call('/rest/v1/invoices?id=eq.' + A.id, { note: r.note + '\n[من الإدارة] شفناها' }, 'PATCH');
  await write(pg, 'تمّ التسليم'); r = await row();
  ok(/الشاحن/.test(r.note) && /شفناها/.test(r.note) && /تمّ التسليم/.test(r.note), 'ملاحظة من جهاز تاني بنفس الوقت ⇒ الثلاثة محفوظين');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-invnote-list] > div').length) === 3, 'الثلاثة ظاهرين');
  let js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, 'نقطة البيع بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  const a = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 850, mobile: false, wait: 5000 });
  await a.pg.waitForFunction(() => window.allInvoices && allInvoices.length, null, { timeout: 12000 }); await a.pg.evaluate(id => openInvoiceDetail(id), A.id);
  await a.pg.waitForSelector('[data-invnote-list]', { timeout: 9000 }).catch(() => {});
  ok(await a.pg.evaluate(() => /تمّ التسليم/.test((document.querySelector('[data-invnote]') || {}).textContent || '')), 'الإدارة بتشوف ملاحظات النقطة');
  await write(a.pg, 'جواب الإدارة'); r = await row(); ok(/جواب الإدارة/.test(r.note) && /الشاحن/.test(r.note), 'والإدارة بتكتب جوابها عليها');
  js = a.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, 'الإدارة بلا أخطاء ' + js.slice(0, 1)); await a.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(2); });
