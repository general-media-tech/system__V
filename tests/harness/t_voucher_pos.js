// ADMIN-Y12 — الدفع بقسيمة على نقطة البيع الحقيقية (دوالّ القسيمة مزيّفة · منطقها بـtests/sql/admin_y12)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = async () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [p] = await H.call('/rest/v1/products', [{ name: 'كاميرا القسيمة', barcode: 'VCH1', price: 100, wholesale_price: 80, net_cost: 70, daraa: 20 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  const calls = []; let balance = 60, spendOk = true; const bad = [];
  pg.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.request().method() + ' ' + r.url().slice(0, 150)); });
  await pg.route(/\/rest\/v1\/rpc\/gmt_voucher_/, r => {
    const fn = r.request().url().split('/').pop(), body = JSON.parse(r.request().postData() || '{}'); calls.push([fn, body]);
    let d = { ok: true };
    if (fn === 'gmt_voucher_find') d = { ok: true, list: [{ code: 'V-TEST01', balance, amount: balance, name: 'زبون' }] };
    if (fn === 'gmt_voucher_spend') d = spendOk ? { ok: true, voucher: { balance: balance - body.p.amount } } : { ok: false, why: 'balance' };
    if (fn === 'gmt_voucher_restore') d = { ok: true, restored: Math.min(60, body.p.amount) };
    if (fn === 'gmt_voucher_issue') d = { ok: true, voucher: { code: 'V-NEW001', balance: body.p.base, amount: body.p.base, bonus_pct: 0 } };
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(d) });
  });
  const press = async t => { await pg.waitForSelector('.gmtask-ov', { timeout: 6000 }); await pg.evaluate(t => { const L = [...document.querySelectorAll('.gmtask-ov button')], b = L.find(b => b.textContent.trim() === t); if (!b) throw new Error('ما في زرّ «' + t + '» · الموجود: ' + L.map(x => x.textContent.trim()).join(' | ')); b.click(); }, t); await pg.waitForTimeout(400); };
  const prep = async cust => { await pg.evaluate(([pid, cust]) => { newInvoice(); addToCartFromDetail(pid); saleType = 'نقدي'; document.getElementById('custName').value = cust; document.getElementById('custPhone').value = ''; }, [p.id, cust]); };
  const pickV = async () => { await pg.evaluate(() => { posVoucherBtn(); }); await pg.waitForSelector('.gmtask-ov'); if (!(await pg.$('.gmtask-ov input'))) await press('اكتب الرقم أو الهاتف'); await pg.waitForSelector('.gmtask-ov input'); await pg.fill('.gmtask-ov input', 'V-TEST01'); await press('دوّر'); };
  const inv = async n => ((await dump()).invoices || []).filter(i => i.customer_name === n);

  await prep('زبون القسيمة'); await pickV();
  ok(/V-TEST01/.test(await pg.textContent('#voucherPayBtn')), 'الزرّ بيعرض رمز القسيمة ورصيدها');
  await pg.evaluate(() => { saveAndFinish(); });
  await pg.waitForSelector('.gmtask-ov'); const q = await pg.textContent('.gmtask-ov');
  ok(/60\.00\$/.test(q) && /40\.00\$/.test(q), 'قبل الحفظ: من القسيمة 60 وكاش 40');
  await press('احفظ'); await pg.waitForTimeout(1500);
  let i = (await inv('زبون القسيمة'))[0];
  ok(i && Number(i.total) === 100 && Number(i.paid_external) === 60 && i.prepaid_channel === 'voucher', 'الفاتورة: المجموع 100 · خارج الدرج 60');
  ok(i && /دفع بقسيمة V-TEST01: \$60\.00/.test(i.notes || ''), 'وملاحظتها فيها رمز القسيمة');
  const s = calls.find(c => c[0] === 'gmt_voucher_spend');
  ok(s && s[1].p.amount === 60 && s[1].p.ref === 'sale:' + i.client_ref, 'انصرف 60 بهويّة البيعة نفسها');
  ok(await pg.evaluate(r => GMTCash.expected([r], []).expected === 40, i), 'المتوقّع بالدرج من هالفاتورة 40');

  spendOk = false; calls.length = 0;
  await prep('زبون مرفوض'); await pickV();
  await pg.evaluate(() => { saveAndFinish(); }); await press('احفظ'); await pg.waitForTimeout(1200);
  ok((await inv('زبون مرفوض')).length === 0, 'القسيمة ما انصرفت ⇒ ولا فاتورة');
  ok(!(await pg.evaluate(() => isSaved)), 'والسلّة بتضلّ مفتوحة');

  await prep('زبون عادي');
  ok(/الدفع بقسيمة/.test(await pg.textContent('#voucherPayBtn')), 'فاتورة جديدة ⇒ القسيمة انشالت');
  await pg.evaluate(() => saveAndFinish()); await pg.waitForTimeout(1200);
  i = (await inv('زبون عادي'))[0];
  ok(i && !Number(i.paid_external) && !i.prepaid_channel, 'البيع العادي ما تغيّر');
  /* المرتجع */
  const refund = async id => { await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1500)); }); await pg.evaluate(id => startRefundFromHistory(id), id); await pg.waitForTimeout(1500); await pg.evaluate(() => { confirmRefund().catch(e => console.error('refund: ' + e.message)); }); await pg.waitForTimeout(2000); console.log('   ⓘ', await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov,.toast')].map(x => x.textContent.replace(/\s+/g, ' ').slice(0, 160)).join(' || ') + ' · view=' + (document.querySelector('.view.active') || {}).id)); };
  const retOf = async id => ((await dump()).invoices || []).filter(x => String(x.original_invoice_id) === String(id))[0];
  const paid = (await inv('زبون القسيمة'))[0]; calls.length = 0;
  await refund(paid.id); await press('حسناً');
  await press('كاش 40.00$');
  await pg.waitForTimeout(2500);
  let rr = await retOf(paid.id);
  ok(rr && Number(rr.paid_amount) === -40 && /قسيمة شراء: \$60\.00/.test(rr.notes || ''), 'مرتجع فاتورة مدفوعة بقسيمة: 60 لرصيدها و40 كاش');
  ok(calls.some(c => c[0] === 'gmt_voucher_restore' && !c[1].p.dry && c[1].p.amount === 60 && c[1].p.ref === 'sale:' + paid.client_ref), 'ورجع الرصيد بعد حفظ المرتجع');

  const cashInv = (await inv('زبون عادي'))[0]; calls.length = 0;
  await pg.evaluate(async id => { await sbFetchTimeout(CONFIG.SUPABASE_URL + '/rest/v1/invoices?id=eq.' + id, { method: 'PATCH', headers: { ...sbHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ customer_phone: '0933000000' }) }, 8000); }, cashInv.id);
  await pg.evaluate(() => document.querySelectorAll('.gmt-modal-ov,.gmtask-ov').forEach(x => x.remove()));
  await refund(cashInv.id);
  await pg.waitForSelector('.gmtask-ov', { timeout: 6000 });
  await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov button')].find(b => /قسيمة شراء/.test(b.textContent)).click());
  await pg.waitForTimeout(2500);
  rr = await retOf(cashInv.id);
  ok(rr && Number(rr.paid_amount) === 0 && /قسيمة شراء: \$100\.00/.test(rr.notes || ''), 'مرتجع نقدي ⇒ قسيمة: ولا قرش من الدرج');
  ok(await pg.evaluate(r => GMTCash.invCash(r) === 0, rr), 'وحساب الصندوق بيقراه صفر');
  const is = calls.find(c => c[0] === 'gmt_voucher_issue');
  ok(is && is[1].p.base === 100 && is[1].p.return_ref === String(rr.id), 'وانصدرت القسيمة على هالمرتجع');
  /* (ADMIN-Y13) ملفّ الزبون */
  await pg.evaluate(() => { document.querySelectorAll('.gmt-modal-ov,.gmtask-ov').forEach(x => x.remove()); GMTCustFile.open('0933000000', 'زبون'); });
  await pg.waitForFunction(() => /رصيد قسيمة/.test((document.getElementById('cust-profile') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  ok(/إله \(رصيد قسيمة\)60\.00 \$/.test(await pg.evaluate(() => (document.getElementById('cust-profile') || {}).textContent || '')), 'ملفّ الزبون: «إله (رصيد قسيمة) 60$» جنب «عليه»');
  if (bad.length) console.log('   ⓘ ' + [...new Set(bad)].slice(0, 4).join('\n   ⓘ '));
  const real = errs.filter(e => !/Failed to load resource/.test(String(e)));
  ok(!real.length, 'بلا أخطاء' + (real.length ? ': ' + String(real[0]).slice(0, 120) : ''));
  await browser.close(); console.log(fails ? `FAILED ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
