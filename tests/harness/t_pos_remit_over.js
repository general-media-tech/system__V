/* POS-F38 (المالك seq 2487 «كيف تصالحه لقدّام»): الموظّف بيبعت للإدارة أكتر من صندوقه ⇒ ما بينحفظ لحتى يقول من وين إجت الزيادة. */
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); n++; if (!c) f++; };
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
(async () => {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ inv_number: 'T-1', branch_key: 'daraa', total: 6, paid_amount: 6, payment_status: 'paid', customer_name: 'زبون', sale_type: 'نقدي', created_at: new Date(Date.now() - 6e5).toISOString() }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(() => openSendRemit()); await pg.waitForFunction(() => /6\.00/.test((document.getElementById('sr-box') || {}).innerText || ''), null, { timeout: 12000 });
  await pg.evaluate(b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); document.getElementById('gmt-send-remit')._setFile(new File([u], 'x.png', { type: 'image/png' })); }, png);
  const sent = async () => ((await H.call('/__dump', undefined, 'GET')).branch_transfers || []).filter(t => t.kind === 'pos_sent');
  ok(!(await pg.evaluate(() => document.getElementById('sr-over').innerText.trim())), 'بعت قدّ صندوقه ⇒ ولا سؤال');
  await pg.fill('#sr-amount', '22');
  const q = await pg.evaluate(() => document.getElementById('sr-over').innerText.replace(/\s+/g, ' ')); ok(/22/.test(q) && /6/.test(q) && /16/.test(q) && /من وين إجت الزيادة/.test(q), '22 والصندوق 6 ⇒ «16 زيادة، من وين إجت؟»: ' + q.slice(0, 90));
  await pg.click('#sr-save'); await pg.waitForTimeout(500);
  ok(!(await sent()).length && /أكتر من صندوقك/.test(await pg.evaluate(() => document.getElementById('sr-err').innerText)), 'بلا جواب ⇒ ما انحفظ شي والرسالة واضحة');
  await pg.click('[data-over-pick="sale"]'); await pg.click('#sr-save'); await pg.waitForTimeout(400);
  ok(!(await sent()).length && /سجّل البيعة/.test(await pg.evaluate(() => document.getElementById('sr-over').innerText)), '«بيعة ما تسجّلت» ⇒ سجّل البيعة أوّلاً، وما بينحفظ');
  await pg.click('[data-over-pick="advance"]'); await pg.fill('#sr-note', 'مع أبو محمد'); await pg.click('#sr-save'); await pg.waitForTimeout(1800);
  const s = await sent(); ok(s.length === 1 && Number(s[0].amount) === 22 && /سلفة على بيع جاي/.test(s[0].notes || '') && /مع أبو محمد/.test(s[0].notes || ''), '«سلفة» ⇒ انحفظ مرّة وحدة والسبب مكتوب للإدارة: ' + JSON.stringify(s.map(x => [x.amount, x.notes])));
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا سحب لجنب');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'بلا أخطاء ' + JSON.stringify(real.slice(0, 2)));
  await browser.close(); console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
