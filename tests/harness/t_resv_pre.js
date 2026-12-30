// (STO-Y14 · سجلّ 745 · 3194) الحجز المسبق بعربون ٢٠٪: زرّ المتجر ⇒ طلب ناطر العربون ⇒ المصاري مرّة وحدة بالصندوق ⇒ أوردر بالسعر الكامل
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), A = '00000000-0000-0000-0000-0000000000a1', B = '00000000-0000-0000-0000-0000000000b2', C = '00000000-0000-0000-0000-0000000000c3';
const VIS = `try{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
const dump = async t => (await H.call('/__dump', undefined, 'GET'))[t] || [], real = e => !/favicon|net::ERR|Failed to load|status of|404|403/.test(e);
(async () => {
  await H.seed(); await H.call('/__opts', { preorder: { [A]: { price: 299, eta: '2027-01-20', max: 3, name: 'DJI Neo 2' } } });
  const prods = [{ id: 's_a', inv_id: A, name: 'DJI Neo 2', price: 299, stock: 0, category_id: 'c1', images: [] }, { id: 's_b', inv_id: B, name: 'متوفّر', price: 50, stock: 5, category_id: 'c1', images: [] }, { id: 's_c', inv_id: C, name: 'مو جاي', price: 60, stock: 0, category_id: 'c1', images: [] },
    { id: 's_d', name: 'بخيارات', price: 299, stock: 0, category_id: 'c1', images: [], options: [{ name: 'النوع', values: [{ value: 'أ', inv_id: A }, { value: 'ب', inv_id: C }] }] }];
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-12T10:00:00Z', categories: [{ id: 'c1', name: 'درونات', order: 1 }], banners: [], offers: [], branches: [], products: prods }]);
  /* ═══ المتجر ═══ */
  const o = await H.open('logo.jpg', { init: VIS, w: 390, h: 844, mobile: true, wait: 0 }), pg = o.pg;
  try {
    await o.ctx.route(/\/store\/home\.json/, r => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => typeof store !== 'undefined' && store.products && store.products.length >= 4, null, { timeout: 20000 }); await sleep(1500);
    await pg.evaluate(([a, b, c]) => { _invMap = { [a]: { q: 0 }, [b]: { q: 5 }, [c]: { q: 0 } }; window.sendTG = m => { (window.__tg = window.__tg || []).push(m); }; window.GMTOpenExt = u => { window.__wa = u; }; }, [A, B, C]);
    const show = async id => { await pg.evaluate(i => { openProductModal(i); pmPaintStock(); }, id); await sleep(900); return pg.evaluate(() => { const b = document.getElementById('pm-resv'); return b.hidden ? '' : b.innerText.replace(/\s+/g, ' ').trim(); }); };
    const T = await show('s_a'); ok(/احجزه الآن بعربون 20٪/.test(T) && /20\/1\/2027/.test(T), '① مو موجود وجاي بالطريق ⇒ «' + T + '»');
    ok(!(await show('s_b')) && !(await show('s_c')), '② متوفّر بالمحلّ أو مو جاي ⇒ ما في زرّ');
    ok(!(await show('s_d')), '③ منتج بخيارات بلا اختيار ⇒ ما في زرّ');
    await show('s_a'); await pg.click('#pm-resv'); await sleep(300);
    const sum = () => pg.evaluate(() => document.querySelector('#gmt-resv [data-sum]').innerText.replace(/\s+/g, ' ')); let s = await sum();
    ok(/299/.test(s) && /\$60/.test(s) && /\$239/.test(s), '④ الكامل 299 · العربون 60 · الباقي 239: ' + s);
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/resv-store.png' });
    await pg.click('#gmt-resv [data-q="1"]'); s = await sum(); ok(/\$598/.test(s) && /\$120/.test(s) && /\$478/.test(s), '⑤ قطعتين ⇒ 598 · 120 · 478');
    await pg.click('#gmt-resv [data-q="1"]'); ok(await pg.isDisabled('#gmt-resv [data-q="1"]'), '⑤ ما بيزيد عن الحدّ المتاح (3)'); await pg.click('#gmt-resv [data-q="-1"]');
    const err = () => pg.innerText('#gmt-resv .er'); const go = async () => { await pg.click('#gmt-resv [data-go]'); await sleep(700); };
    await go(); ok(/الاسم/.test(await err()), '⑥ بلا اسم ⇒ بيوقف'); await pg.fill('#gmt-resv [data-f=name]', 'سامر <b>'); await go(); ok(/هاتف/.test(await err()), '⑥ بلا رقم ⇒ بيوقف');
    await pg.fill('#gmt-resv [data-f=phone]', '٠٩٣٣٠٠٠٠٣١'); await go(); ok(/الموافقة/.test(await err()) && !(await dump('gmt_reservations')).length, '⑥ بلا موافقة على الشروط ⇒ ما بينحفظ شي');
    ok(await pg.evaluate(() => document.querySelectorAll('#gmt-resv li').length === GMTResv.TERMS.length && GMTResv.TERMS.length === 10), '⑦ شروط المالك العشرة كلّها');
    await pg.check('#gmt-resv [data-ok]'); await H.call('/__opts', { preorder: { [A]: { price: 310, eta: '2027-01-20', max: 3, name: 'DJI Neo 2' } } }); await go();
    ok(/تغيّر سعر/.test(await err()) && /\$620/.test(await sum()) && !(await dump('gmt_reservations')).length, '⑧ السعر تغيّر ⇒ بيراجع المبلغ الجديد قبل التأكيد');
    await go(); let R = await dump('gmt_reservations'); ok(R.length === 1 && R[0].status === 'requested' && Number(R[0].deposit) === 0 && R[0].phone === '0933000031', '⑨ انحفظ «ناطر العربون» والعربون صفر');
    const tx = await pg.innerText('#gmt-resv .bx'); ok(/رقم 1/.test(tx) && /\$124/.test(tx) && /\$496/.test(tx), '⑨ التأكيد: رقم الحجز والعربون 124 والباقي 496');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/resv-done.png' });
    await pg.click('#gmt-resv [data-wa]'); ok(/wa\.me/.test(await pg.evaluate(() => window.__wa)) && /124/.test(decodeURIComponent(await pg.evaluate(() => window.__wa))), '⑩ واتساب برقم الحجز والعربون');
    ok(await pg.evaluate(() => __tg.length === 1 && !/<b>\s*$|سامر <b>/.test(__tg[0])), '⑩ رسالة وحدة للموظّفين واسم الزبون مهرّب');
    await pg.keyboard.press('Escape'); await sleep(200); ok(!(await pg.$('#gmt-resv')) && /حجزك رقم 1/.test(await show('s_a')), '⑪ Esc بيسكّر · والزرّ صار «حجزك رقم 1»');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '⑪ بلا تمرير أفقي'); ok(!o.errs.filter(real).length, 'المتجر بلا أخطاء JS ' + o.errs.filter(real).slice(0, 2));
  } finally { await o.browser.close(); }
  /* ═══ الأوردرات ═══ */
  await H.call('/rest/v1/import_log', [{ status: 'transit', eta_date: '2027-01-20', items_snapshot: [{ id: A, qty: 4, unit_price: 777 }] }]);
  const S = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 7000 }), p2 = S.pg;
  try {
    await p2.evaluate(() => { GMTPrepaid.START = '2026-10-01'; window.__q = []; window.__k = 'sham'; window.blockIfDuplicate = async () => false; GMTAsk.choose = async m => { __q.push(m); return window.__k; }; GMTAsk.confirm = async m => { __q.push(m); return true; }; window.notifyWithSheet = async () => true; window.notifyResCreated = async () => true; window.saveResReceipt = async () => null; window.sendNewOrderNotification = async () => {}; });
    await p2.evaluate(() => openReservationsPanel()); await sleep(1500);
    const L = () => p2.evaluate(() => document.getElementById('res-list').innerText.replace(/\s+/g, ' ')); let t = await L();
    ok(/ناطر العربون/.test(t) && /وصل العربون 124\$/.test(t) && /جاي 4 · 20\/1\/2027/.test(t) && !/777/.test(t), '⑫ البطاقة: ناطر العربون 124$ · الجاي 4 · بلا كلفة');
    ok(await p2.evaluate(() => /^\$?0/.test(document.getElementById('res-stat-deposit').innerText.replace(/[^\d$.]/g, '')) && document.getElementById('res-badge-requested').textContent === '1'), '⑫ ما انحسب مع العربون المقبوض، والتبويب بيعدّه');
    if (process.env.SHOT) await p2.screenshot({ path: process.env.SHOT + '/resv-staff.png' });
    await p2.evaluate(() => { window.__k = null; }); await p2.click('[data-resv-paid]'); await sleep(700); ok(!(await dump('gmt_fin_moves')).length && (await dump('gmt_reservations'))[0].status === 'requested', '⑬ «لسا ما وصل» ⇒ ولا شي تغيّر');
    await p2.evaluate(() => { window.__k = 'sham'; GMTResvStaff.paid(1); GMTResvStaff.paid(1); }); await sleep(1500);
    let M = (await dump('gmt_fin_moves')).filter(m => !m.voided); R = await dump('gmt_reservations');
    ok(M.length === 1 && Number(M[0].amount) === 124 && M[0].ref === 'resv:1' && M[0].kind === 'other_in' && !/سامر/.test(M[0].note + M[0].party), '⑬ كبستين ⇒ حركة وحدة 124$ وبلا اسم الزبون');
    ok(R[0].status === 'reserved' && Number(R[0].deposit) === 124 && Number(R[0].remaining) === 496 && /العربون بصندوق الإدارة: شام كاش/.test(await L()), '⑬ تثبّت الحجز والباقي 496');
    await p2.evaluate(async () => { const r = reservations.find(x => x.id == 1); r.deposit = 100; r.remaining = 520; await sbUpdateReservation(1, { deposit: 100, remaining: 520 }); await GMTResvStaff.after(1); }); M = await dump('gmt_fin_moves');
    ok(M.length === 2 && M.filter(m => !m.voided).length === 1 && Number(M.find(m => !m.voided).amount) === 100, '⑭ تعدّل العربون لـ100 ⇒ القديمة ملغاة والجديدة 100');
    await p2.evaluate(async () => { __q.length = 0; await sbUpdateReservation(1, { status: 'arrived' }); reservations.find(x => x.id == 1).status = 'arrived'; await convertToOrder(1); }); await sleep(1500);
    const O = (await dump('gmt_orders')).find(x => /DJI Neo 2/.test(x.product || '')); M = (await dump('gmt_fin_moves')).filter(m => !m.voided); R = await dump('gmt_reservations');
    ok(O && Number(O.price) === 620 && Number(O.collect_amount) === 520, '⑮ الأوردر بالسعر الكامل 620 وللتحصيل 520 (كان ينقص قدّ العربون)');
    ok(M.length === 1 && M[0].ref === 'prepaid:' + O.id && Number(M[0].amount) === 100 && !(await p2.evaluate(() => __q.length)), '⑮ نفس الحركة صارت تبع الأوردر، بلا سؤال وبلا تكرار');
    ok(R.length === 1 && R[0].status === 'completed' && /صار أوردر/.test(R[0].note), '⑮ الحجز انحفظ «صار أوردر» وما انمحى');
    ok(await p2.evaluate(id => { const o = orders.find(x => x.id == id); return /مسبق: شام كاش/.test(GMTPrepaid.chip(o)) && !/الدفع المسبق/.test(buildOrderSheetHTML(o, false, 'usd')); }, O.id), '⑮ الأوردر بيعرف وين العربون، وورقة الزبون بلا السطر الداخلي');
    /* إلغاء مع ردّ · إلغاء والعربون بيضلّ · إلغاء طلب بلا عربون */
    const mk = async (d, st) => { const [r] = await H.call('/rest/v1/gmt_reservations', [{ name: 'زبون', phone: '0944', item: 'عدسة', qty: 1, full_price: 300, deposit: d, remaining: 300 - d, status: st, created_at: new Date().toISOString() }]); await p2.evaluate(() => openReservationsPanel()); await sleep(900); return r.id; }, st = async id => (await dump('gmt_reservations')).find(r => r.id == id);
    const x1 = await mk(60, 'reserved'); ok(/العربون 60\$ — وين وصل/.test(await L()), '⑯ حجز بإيد الموظّف وعربونه مو مسجّل ⇒ زرّ «وين وصل؟»');
    await p2.evaluate(i => GMTResvStaff.after(i), x1); await p2.evaluate(i => { window.__k = 'back'; return GMTResvStaff.off(i); }, x1); M = await dump('gmt_fin_moves');
    ok((await st(x1)).status === 'cancelled' && M.some(m => m.kind === 'other_out' && Number(m.amount) === 60 && m.ref === 'resv_back:' + x1), '⑯ انلغى ورجع 60$ ⇒ خروج من الصندوق');
    const x2 = await mk(60, 'reserved'); await p2.evaluate(async i => { window.__k = 'cash'; await GMTResvStaff.after(i); window.__k = 'keep'; await GMTResvStaff.off(i); }, x2); M = await dump('gmt_fin_moves');
    ok((await st(x2)).status === 'cancelled' && !M.some(m => m.ref === 'resv_back:' + x2) && M.some(m => m.ref === 'resv:' + x2 && !m.voided), '⑰ «بيضلّ عنّا» ⇒ ولا حركة خروج');
    const x3 = await mk(0, 'requested'); await p2.evaluate(i => GMTResvStaff.off(i), x3); ok((await st(x3)).status === 'cancelled', '⑱ طلب بلا عربون ⇒ بينلغى بسؤال واحد');
    const x4 = await mk(0, 'requested'); await p2.evaluate(async i => { window.__k = 'sham'; const f = window.fetch; window.fetch = (u, k) => /gmt_fin_moves/.test(String(u)) && k && k.method === 'POST' ? Promise.resolve(new Response('x', { status: 500 })) : f(u, k); await GMTResvStaff.paid(i); window.fetch = f; }, x4);
    ok((await st(x4)).status === 'requested', '⑲ النت فشل بالصندوق ⇒ الحجز ما بينكتب «مثبّت»');
    ok(!S.errs.filter(e => real(e) && !/500/.test(e)).length, 'الأوردرات بلا أخطاء JS ' + S.errs.filter(real).slice(0, 2));
  } finally { await S.browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('✘', e); process.exit(2); });
