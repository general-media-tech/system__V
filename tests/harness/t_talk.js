// LNS-F57 (المالك seq 2682 «نظام مراسلات كامل مع الاداره» · 2727): سؤال من فاتورة ⇒ الإدارة بتجاوب ⇒ النقطة بتشوف · بلا نت · نقطة تانية ما بتشوف
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x));
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}", AD = H.ADMIN_INIT + ";try{sessionStorage.setItem('gmt_adm_sess','tok-admin')}catch(e){}";
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-9901', customer_name: 'أحمد سالم', total: 50, paid_amount: 50, remaining_amount: 0, branch_key: 'daraa', branch_name: 'درعا', payment_status: 'paid', review_status: 'pending', sale_type: 'نقدي', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: A.id, product_name: 'فلاش', branch_key: 'daraa', qty: 1, unit_price: 50, actual_price: 50, total: 50 }]);
  const msgs = async () => (await H.call('/rest/v1/gmt_talk_msgs?select=*', undefined, 'GET')) || [];
  const o = await H.open('pos.html', { init: ST, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg;
  const noPin = p => p.evaluate(() => { setInterval(() => { const w = document.getElementById('gmt-pin-set'); if (w) w.remove(); }, 200); });   /* «اختار رمزك» بتطلع لحساب بلا رمز (HOME-F11) — مو موضوع هالفحص */
  await noPin(pg);
  const say = async (p, t) => { await p.fill('#gmt-talk textarea', t); await p.click('[data-t-send]'); };
  const has = (p, t) => p.waitForFunction(x => { const e = document.querySelector('#gmt-talk [data-t-body]'); return e && e.textContent.includes(x); }, t, { timeout: 9000 }).then(() => true, () => false);
  await pg.evaluate(() => openInvoiceHistory()); await pg.waitForSelector('[data-inv-view]', { timeout: 9000 });
  await pg.evaluate(id => openInvDetailModal(id), A.id); await pg.waitForSelector('[data-talk-btn]', { timeout: 9000 }); await pg.click('[data-talk-btn]');
  await pg.waitForSelector('#gmt-talk textarea', { timeout: 9000 }); await say(pg, 'الزبون بدّو <b>خصم</b>');
  ok(await has(pg, 'الزبون بدّو'), 'الموظّف كتب من الفاتورة وبيّنت'); ok(await pg.evaluate(() => !document.querySelector('#gmt-talk [data-t-body] b')), 'النصّ نصّ مو كود');
  ok((await msgs()).length === 1, 'انحفظت مرّة وحدة');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/talk.png' });
  // بلا نت
  await pg.route('**/rpc/gmt_talk_*', r => r.abort()); await say(pg, 'رسالة بلا نت'); ok(await has(pg, 'ناطرة النت'), 'بلا نت ⇒ «ناطرة النت»');
  await pg.unroute('**/rpc/gmt_talk_*'); await pg.evaluate(() => { dispatchEvent(new Event('online')); dispatchEvent(new Event('online')); }); await pg.waitForTimeout(1500);
  const M = await msgs(); ok(M.length === 2 && M[1].body === 'رسالة بلا نت', 'رجع النت ⇒ انبعتت مرّة وحدة ' + M.length); ok(await pg.evaluate(() => !localStorage.getItem('gmt_talk_out_v1')), 'الصادر فضي');
  await pg.evaluate(() => GMTTalk.open({ talk: 77 })); ok(await has(pg, 'مو موجودة'), 'محادثة مو إلك ⇒ ما بتفتح');
  // الإدارة
  const a = await H.open('admin_pos.html', { init: AD, w: 1366, h: 850, mobile: false, wait: 5000 }), ap = a.pg; await noPin(ap);
  await ap.click('.main-sec[data-sec="branches"]'); await ap.click('#admin-talk-tab');   /* صار تحت قسم الفروع */ await ap.waitForSelector('[data-t-open]', { timeout: 9000 }); ok(await has(ap, 'ناطرة جوابك (1)'), 'عند الإدارة: ناطرة جوابك'); ok(await has(ap, 'درعا'), 'واسم النقطة ظاهر');
  await ap.click('[data-t-open]'); await ap.waitForSelector('#gmt-talk textarea', { timeout: 9000 }); ok(await has(ap, 'بلا نت'), 'الإدارة بتشوف الرسالتين'); await say(ap, 'اعطيه خمسة'); await has(ap, 'اعطيه خمسة');
  ok(await ap.evaluate(() => /invoice=/.test((document.querySelector('#gmt-talk a.u-btn') || {}).href || '')), 'رابط الفاتورة موجود');
  await ap.goBack().catch(() => {}); await ap.waitForTimeout(500);
  await ap.evaluate(() => GMTTalk.open({ ref: { type: 'general', label: 'سؤال عامّ' } })); await ap.waitForSelector('[data-t-br]', { timeout: 9000 }); await ap.waitForFunction(() => document.querySelectorAll('[data-t-br] option').length > 1, null, { timeout: 9000 });
  await ap.fill('#gmt-talk textarea', 'بكرا جرد'); await ap.click('[data-t-send]'); await ap.waitForTimeout(400); ok((await msgs()).length === 3, 'بلا نقطة ⇒ ما بتنبعت');
  await ap.selectOption('[data-t-br]', 'daraa'); await ap.click('[data-t-send]'); await has(ap, 'بكرا جرد'); ok((await msgs()).length === 4, 'رسالة جديدة من الإدارة لنقطة');
  ok(!clean(a.errs).length, 'الإدارة بلا أخطاء ' + clean(a.errs).slice(0, 1)); await a.browser.close();
  await pg.evaluate(() => { GMTTalk.close(); try { closeInvDetail && closeInvDetail(); } catch (_) {} toggleHdrMoreMenu(); }); await pg.waitForTimeout(400); await pg.evaluate(() => [...document.querySelectorAll('.hdr-more-item')].find(b => /رسائل الإدارة/.test(b.textContent)).click()); ok(await has(pg, 'ناطرة جوابك (2)'), 'النقطة: التنتين ناطرين جوابها');
  await pg.click('[data-t-open="1"]'); ok(await has(pg, 'اعطيه خمسة'), 'جواب الإدارة وصل'); await pg.waitForSelector('[data-t-done]'); await pg.click('[data-t-done]'); ok(await has(pg, 'خلصت (1)'), '«خلصت» بتنقلها');
  // من شاشة المسح: منتج ممسوح ⇒ «احكي مع الإدارة عنه»
  await H.call('/rest/v1/products', [{ id: 'tk1', name: 'عدسة للسؤال', barcode: '6291041500213', price: 10, is_active: true }]);
  await pg.evaluate(async () => { GMTTalk.close(); await new Promise(r => { const e = document.createElement('script'); e.src = 'gmt-scancard.js'; e.onload = r; document.head.appendChild(e); }); GMTScanCard.show('6291041500213'); });
  await pg.waitForSelector('[data-sc-talk]', { timeout: 9000 }); await pg.getByText('احكي مع الإدارة عنه', { exact: true }).click(); await pg.waitForSelector('#gmt-talk textarea', { timeout: 9000 }); await say(pg, 'مكسور من الطرف'); await has(pg, 'مكسور من الطرف');
  ok((await H.call('/rest/v1/gmt_talks?ref_type=eq.product&select=*', undefined, 'GET')).some(t => t.ref_id === 'tk1' && /عدسة للسؤال/.test(t.ref_label)), 'رسالة من شاشة المسح مربوطة بالمنتج');
  ok(!clean(o.errs).length, 'النقطة بلا أخطاء ' + clean(o.errs).slice(0, 1)); await o.browser.close();
  // نقطة تانية + بلا جلسة سيرفر
  const x = await H.open('pos.html', { init: ST.replace('tok-2-daraa', 'tok-9-homs'), w: 390, h: 844, mobile: true, wait: 4000 }); await x.pg.evaluate(() => GMTTalkGo('list')); ok(await has(x.pg, 'ما في رسائل'), 'نقطة تانية ما بتشوف رسائل درعا'); await x.browser.close();
  const y = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 4000 }); await y.pg.evaluate(() => GMTTalkGo('list')); ok(await y.pg.waitForSelector('#gmt-sess-ask', { timeout: 9000 }).then(() => true, () => false), 'بلا دخول محمي ⇒ بيطلب كلمة السرّ مرّة وحدة'); await y.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})();
