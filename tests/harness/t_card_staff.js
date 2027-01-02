/* ADMIN-Y15 — الموظّف وبطاقة الزبون: رابط التفعيل · ضاع الموبايل · مسح رمز الزبون والخصم · شارة الأوردر · المرتجع · الدفعة المقدّمة (بلا قاعدة) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = (process.env.ROOT || path.join(__dirname, '..', '..'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ✔ ' : '  ✘ FAIL ') + m); };
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 780 } }), errs = [], calls = []; pg.on('pageerror', e => errs.push(e.message));
  const R = { gmt_card_link: { ok: true, token: 'T'.repeat(43), phone: '0933000000', number: '9000101234567890' }, gmt_card_take: { ok: true, id: 7, name: 'أحمد', phone: '0933000000', number: '9000101234563750', balance: 60 }, gmt_card_sale: { ok: true, balance: 0 }, gmt_card_reset: { ok: true, devices: 2 },
    gmt_card_pays_of: { ok: true, list: [{ order: 'ORD-1', amount: 60, status: 'paid' }, { order: 'ORD-2', amount: 60, status: 'reversed' }] }, gmt_voucher_restore: { ok: true, restored: 60 } };
  await pg.route('http://t.local/**', r => { const p = new URL(r.request().url()).pathname, fn = p.split('/').pop();
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html dir="rtl"><meta charset="utf-8"><body><input id="custName"><input id="custPhone"><div id="o"></div></body></html>' });
    if (R[fn]) { calls.push([fn, JSON.parse(r.request().postData() || '{}')]); return r.fulfill({ contentType: 'application/json', body: JSON.stringify(R[fn]) }); }
    const f = process.env.OVR && p === '/gmt-voucher.js' ? process.env.OVR : path.join(root, p); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  await pg.goto('http://t.local/');
  await pg.evaluate(() => { window.GMT_DB = { MAIN: { url: 'http://t.local', key: 'k' } }; window.showToast = () => {}; window.wa = []; });
  for (const f of ['gmt-ask.js', 'gmt-modal.js', 'gmt-prepaid.js', 'gmt-voucher.js']) await pg.addScriptTag({ url: 'http://t.local/' + f });
  await pg.evaluate(() => { window.GMTWhatsApp = { open: (p, t) => wa.push([p, t]) }; });
  const press = async t => { await pg.waitForSelector('.gmtask-ov', { timeout: 5000 }); await pg.evaluate(t => { const L = [...document.querySelectorAll('.gmtask-ov button')], x = L.find(b => b.textContent.includes(t)); if (!x) throw new Error('ما في زرّ ' + t + ': ' + L.map(b => b.textContent)); x.click(); }, t); await pg.waitForTimeout(250); };
  /* الإرسال */
  await pg.evaluate(() => GMTVoucher.show({ code: 'V-K7M2QP', name: 'أحمد', phone: '0999999999', amount: 60, balance: 60 })); await pg.waitForSelector('#gmt-voucher-card [data-vc="text"]');
  await pg.click('#gmt-voucher-card [data-vc="text"]'); await press('افتح واتساب');
  const w = (await pg.evaluate(() => wa))[0];
  ok(w && w[0] === '0933000000' && w[1].includes('store.html#card=9000101234567890&k=' + 'T'.repeat(43)), 'رابط التفعيل بيروح للرقم المسجّل بالقاعدة، مو اللي عالشاشة');
  await pg.click('#gmt-voucher-card [data-vc="lost"]'); await press('طلّعها'); ok(/2 جهاز/.test(await pg.textContent('.gmtask-ov')) && calls.some(c => c[0] === 'gmt_card_reset' && c[1].p_code === 'V-K7M2QP'), 'ضاع الموبايل ⇒ طلعت من الأجهزة'); await press('حسناً');
  await pg.evaluate(() => { const m = document.getElementById('gmt-voucher-card'); if (m) m.remove(); });
  /* المسح */
  ok(await pg.evaluate(() => !GMTVoucher.catchScan('6912345678901') && !GMTVoucher.catchScan('12345678')), 'باركود منتج ما بينمسك كبطاقة');
  ok(await pg.evaluate(() => GMTVoucher.catchScan('GMTC:12345678')), 'رمز موبايل الزبون بينمسك'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => GMTVoucher.sale() && document.getElementById('custName').value === 'أحمد' && document.getElementById('custPhone').value === '0933000000'), 'انربطت بالفاتورة وتعبّى اسمه ورقمه');
  const plan = pg.evaluate(() => GMTVoucher.salePlan(100, 0, false)); await press('احفظ'); const P = await plan;
  ok(P && P.amount === 60 && P.ok === 7 && P.code === 'CARD-3750', 'الفاتورة 100 ⇒ 60 من البطاقة');
  await pg.evaluate(p => GMTVoucher.saleSpend(p, 'abc', 'موظّف'), P); const s = calls.find(c => c[0] === 'gmt_card_sale');
  ok(s && s[1].p_id === 7 && s[1].p_amount === 60 && s[1].p_ref === 'sale:abc', 'الخصم بإذن الزبون وبهويّة البيعة');
  const note = await pg.evaluate(() => GMTVoucher.saleNote('CARD-3750', 60)); ok(await pg.evaluate(t => GMTVoucher.spentOf(t) === 60, note), 'وملاحظة الفاتورة بتنقرا للمرتجع: ' + note);
  R.gmt_card_take = { ok: false, why: 'expired' }; await pg.evaluate(() => { GMTVoucher.catchScan('GMTC:87654321'); }); await pg.waitForSelector('.gmtask-ov'); ok(/خلصت مدّة الرمز/.test(await pg.textContent('.gmtask-ov')), 'رمز قديم ⇒ بيقول للموظّف شو يعمل'); await press('حسناً');
  /* الأوردرات */
  const N = 'x\n💳 مدفوع من بطاقة الرصيد ••••3750: $60.00';
  const chips = await pg.evaluate(async N => { document.getElementById('o').innerHTML = ['ORD-1', 'ORD-2', 'ORD-3'].map(o => GMTVoucher.orderChip({ order_number: o, notes: N })).join(''); await new Promise(r => setTimeout(r, 900)); return [...document.querySelectorAll('#o span')].map(s => s.textContent); }, N);
  ok(/✓/.test(chips[0]) && /رجعوا/.test(chips[1]) && /ما انخصم شي/.test(chips[2]), 'شارة الأوردر من القاعدة: مدفوع · رجع · مكتوب وما انخصم');
  ok(await pg.evaluate(N => GMTPrepaid.amount({ price: 102, collect_amount: 42, notes: N }) === 0 && GMTPrepaid.amount({ price: 102, collect_amount: 32, notes: N }) === 10 && GMTPrepaid.amount({ price: 102, collect_amount: 42 }) === 60, N), 'مبلغ البطاقة ما بينحسب دفعة كاش · والدفعة الحقيقية فوقه بتنحسب');
  /* مرتجع فاتورة أوردر مدفوع من البطاقة */
  const on = await pg.evaluate(N => GMTVoucher.orderNote({ order_number: 'ORD-1', notes: N }), N);
  const inv = { client_ref: 'zz', notes: on, customer_phone: '0933000000', customer_name: 'أحمد' };
  const rp = pg.evaluate(([i]) => GMTVoucher.refundPlan({ inv: i, cashBack: 60, offer: false }).catch(e => ({ err: e.message })), [inv]);
  await Promise.race([rp, pg.waitForSelector('.gmtask-ov', { timeout: 4000 }).then(() => press('حسناً')).catch(() => {})]); const r1 = await rp;
  ok(r1 && r1.restore === 60 && r1.cashOut === 0 && calls.some(c => c[0] === 'gmt_voucher_restore' && c[1].p.ref === 'order:ORD-1'), 'المرتجع بيرجع لبطاقته مو كاش');
  R.gmt_card_pays_of = { ok: true, list: [{ order: 'ORD-1', amount: 60, status: 'reversed' }] };
  await pg.waitForFunction(() => !document.querySelector('.gmtask-ov'));
  const rq = pg.evaluate(([i]) => GMTVoucher.refundPlan({ inv: i, cashBack: 60, offer: false }).catch(e => ({ err: e.message })), [inv]); await press('حسناً'); const r2 = await rq;
  ok(r2 && r2.restore === 0 && r2.cashOut === 0, 'الأوردر رجع من قبل ⇒ ما بينعطى مرّتين');
  /* NFC (قارئ وهمي): كتابة ⇐ تأكّد ⇐ قفل · وقراءة بالنقطة */
  await pg.evaluate(() => { document.querySelectorAll('.gmtask-ov').forEach(x => x.remove()); window.tag = { url: '', lock: false, fail: '', auto: 1 };
    const wait = s => new Promise((ok, no) => { const t = setInterval(() => { if (s && s.aborted) { clearInterval(t); no(new DOMException('a', 'AbortError')); } else if (tag.near) { clearInterval(t); tag.near = 0; ok(); } }, 20); });
    window.NDEFReader = class { async write(m, o) { await wait(o.signal); if (tag.fail) throw new DOMException('x', tag.fail); tag.url = m.records[0].data; }
      async scan(o) { wait(o.signal).then(() => this.onreading({ message: { records: [{ data: new TextEncoder().encode(tag.swap || tag.url) }] } })).catch(() => {}); }
      async makeReadOnly(o) { await wait(o.signal); tag.lock = true; } }; });
  const tap = async () => { await pg.waitForFunction(() => /قرّب/.test(([...document.querySelectorAll('.gmtask-ov')].pop() || {}).textContent || '')); await pg.evaluate(() => { tag.near = 1; }); await pg.waitForTimeout(350); };
  const openCard = async () => { await pg.evaluate(() => { document.querySelectorAll('.gmtask-ov').forEach(x => x.remove()); const m = document.getElementById('gmt-voucher-card'); if (m) m.remove(); GMTVoucher.show({ code: 'V-K7M2QP', name: 'أحمد', phone: '0933000000', amount: 60, balance: 60 }); }); await pg.waitForSelector('#gmt-voucher-card [data-vc="nfc"]'); await pg.click('#gmt-voucher-card [data-vc="nfc"]'); };
  await openCard(); await tap(); await tap(); ok(/جاهزة/.test(await pg.textContent('.gmtask-ov')), 'NFC: انكتبت وانقرت وتأكّدنا منها'); await press('اقفلها'); await tap();
  const tg = await pg.evaluate(() => ({ ...tag, id: GMTCard.idOf(tag.url), txt: ([...document.querySelectorAll('.gmtask-ov')].pop() || {}).textContent })); ok(tg.lock && tg.id === 'V-K7M2QP' && !/k=/.test(tg.url) && /انقفلت/.test(tg.txt), 'وعليها رابط البطاقة بس (بلا مفتاح)، وانقفلت: ' + tg.url.slice(-24)); await press('حسناً');
  await pg.evaluate(() => { tag.swap = 'https://x/'; }); await openCard(); await tap(); await tap(); ok(/ما طلع نفس بطاقة/.test(await pg.textContent('.gmtask-ov')), 'قرا غير اللي انكتب ⇒ بينبّه'); await press('حسناً');
  await pg.evaluate(() => { tag.swap = ''; tag.fail = 'NotReadableError'; }); await openCard(); await tap(); ok(/مطفّي/.test(await pg.textContent('.gmtask-ov')), 'NFC مطفّي ⇒ بيقول للموظّف شو يعمل'); await press('حسناً');
  await openCard(); await press('إلغاء'); await pg.waitForTimeout(250); ok(await pg.evaluate(() => !document.querySelector('.gmtask-ov')), 'إلغاء ⇒ بيرجع بلا كتابة');
  R.gmt_voucher_find = { ok: true, list: [{ code: 'V-K7M2QP', balance: 60, amount: 60, name: 'أحمد' }] };
  await pg.evaluate(() => { tag.fail = ''; const m = document.getElementById('gmt-voucher-card'); if (m) m.remove(); window.pk = null; GMTVoucher.pick(100).then(x => { window.pk = x; }); });
  await pg.waitForSelector('.gmtask-ov'); if (/كيف بدّك/.test(await pg.textContent('.gmtask-ov'))) await press('قرّب بطاقة NFC'); await tap(); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => pk && pk.code === 'V-K7M2QP' && !document.querySelector('.gmtask-ov')), 'بالنقطة: تقريب البطاقة بيجيبها، والنافذة بتسكّر لحالها');
  ok(!errs.length, 'بلا أخطاء' + (errs[0] ? ': ' + errs[0] : ''));
  await b.close(); console.log(bad ? `FAILED ${bad}/${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
