// STO-D01 — بيع بطاقة هدية من نقطة البيع الحقيقية (القاعدة مزيّفة · منطقها بـtests/sql/sto_d01_gift)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = async () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  const calls = []; let mode = 'ok';
  await pg.route(/\/rest\/v1\/rpc\/gmt_(gift_sell|card_link)/, async r => {
    const fn = r.request().url().split('/').pop(), body = JSON.parse(r.request().postData() || '{}'); calls.push([fn, body]);
    if (mode === 'net') return r.abort();
    let d = { ok: true, token: 'T'.repeat(43), phone: '0933000111', number: '9000101234567890' };
    if (fn === 'gmt_gift_sell') {
      if (mode === 'staff') d = { ok: false, why: 'staff_only' };
      else {   /* نفس اللي بتكتبه القاعدة */
        const p = body.p;
        await H.call('/rest/v1/branch_transfers', [{ transfer_number: 'CASH-GIFT-TEST01', branch_key: p.branch_key, branch_name: 'درعا', type: 'collection', kind: 'gift', status: 'received', amount: p.amount, currency: 'usd', note: 'بيع بطاقة هدية V-TEST01 لـ' + p.name + ' — من ' + p.from, created_at: new Date().toISOString() }]);
        d = { ok: true, voucher: { code: 'V-TEST01', name: p.name, phone: p.phone, amount: p.amount, balance: p.amount, gift: true, gift_from: p.from, branch_key: p.branch_key } };
      }
    }
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(d) });
  });
  const press = async t => { await pg.waitForSelector('.gmtask-ov', { timeout: 6000 }); await pg.evaluate(t => { const L = [...document.querySelectorAll('.gmtask-ov button')], b = L.find(b => b.textContent.includes(t)); if (!b) throw new Error('ما في زرّ ' + t); b.click(); }, t); await pg.waitForTimeout(350); };
  const fill = async v => pg.evaluate(v => { const i = [...document.querySelectorAll('.gmtask-ov input')]; v.forEach((x, n) => { i[n].value = x; i[n].dispatchEvent(new Event('input', { bubbles: true })); }); }, v);
  const txt = () => pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov')].map(x => x.textContent).join(' '));
  const n0 = ((await dump()).invoices || []).length, key = await pg.evaluate(() => branch.key);
  await pg.evaluate(() => openBranchStats()); await pg.evaluate(() => setBranchTab('overview')); await pg.waitForTimeout(1200);
  const before = await pg.evaluate(() => document.getElementById('bs-pending').textContent);
  ok(await pg.isVisible('[data-gift-sell]'), 'الزرّ ظاهر بصفحة الفرع');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/1.png' });
  await pg.click('[data-gift-sell]'); await pg.waitForSelector('.gmtask-ov input');
  await press('قبضت الكاش'); ok(/المبلغ مو صحيح/.test(await txt()) && !calls.length, 'بلا مبلغ ⇒ ما بينبعت شي');
  await fill(['50', '0933', 'سامر', 'أحمد']); await press('قبضت الكاش'); ok(/ناقص/.test(await txt()) && !calls.length, 'رقم ناقص ⇒ ما بينبعت شي');
  await fill(['50', '0933000111', 'سامر', 'أحمد']); ok(/حطّ 50\.00\$ كاش/.test(await txt()), 'بيقول للموظّف قدّيش يحطّ بالدرج');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/2.png' });
  mode = 'net'; await press('قبضت الكاش'); ok(/ما بتنحسب مرّتين/.test(await txt()), 'انقطع النت ⇒ بيطلب يعيد');
  mode = 'staff'; await press('قبضت الكاش'); ok(/سجّل خروج/.test(await txt()), 'بلا جلسة ⇒ السبب واضح');
  mode = 'ok'; await press('قبضت الكاش'); await pg.waitForSelector('#gmt-voucher-card img', { timeout: 9000 });
  const s = calls.filter(c => c[0] === 'gmt_gift_sell');
  ok(s.length === 3 && new Set(s.map(c => c[1].p.op)).size === 1 && s[2][1].p.amount === 50 && s[2][1].p.branch_key === key && s[2][1].p.phone === '0933000111', 'نفس هويّة العمليّة بالإعادة · المبلغ والفرع صح');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/3.png' });
  await pg.evaluate(() => { window.wa = []; window.GMTWhatsApp = { open: (p, t) => wa.push([p, t]) }; }); await pg.click('#gmt-voucher-card [data-vc="text"]'); await press('افتح واتساب');
  const w = (await pg.evaluate(() => wa))[0]; ok(w && w[0] === '0933000111' && /^🎁 وصلتكم هديّة من أحمد/.test(w[1]) && /store\.html#card=/.test(w[1]), 'رسالة المستلم: هديّة من أحمد + رابط البطاقة');
  const D = await dump(); ok((D.invoices || []).length === n0, 'ما انعملت فاتورة ⇒ لا مبيع ولا ربح');
  const tr = (D.branch_transfers || []).filter(t => t.kind === 'gift');
  ok(await pg.evaluate(t => { const E = GMTCash.expected([], t), L = GMTCash.log([], t); return E.balance === 50 && E.collected === 50 && !E.unknownTypes.length && L[0].amount === 50; }, tr), 'والصندوق زاد 50');
  ok(await pg.evaluate(t => { const rv = { id: 'r1', type: 'reversal', kind: 'reversal:' + t.id, reversed_of: t.id, amount: 50, status: 'received' }; return GMTCash.expected([], [t, rv]).balance === 0; }, tr[0]), 'إلغاؤها بيرجّع الصندوق متل ما كان');
  ok(await pg.evaluate(t => { const f = _cashFeedText(t, [t]); return f.i === '🎁' && /بيع بطاقة هدية/.test(f.x); }, tr[0]), 'وبسجلّ الصندوق مكتوبة «بيع بطاقة هدية»');
  await pg.evaluate(() => { const m = document.getElementById('gmt-voucher-card'); if (m) (m._gmtClose || m.remove).call(m); }); await pg.waitForTimeout(1800);
  const after = await pg.evaluate(() => document.getElementById('bs-pending').textContent), num = x => Number(String(x).replace(/[^\d.-]/g, ''));
  ok(num(after) - num(before) === 50, 'رقم «بالصندوق هلّق» تحدّث لحاله: ' + before + ' ⇐ ' + after);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/4.png' });
  const real = errs.filter(x => !/Failed to load resource/.test(String(x))); ok(!real.length, 'بلا أخطاء ' + real.slice(0, 2).join(' · '));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ CRASH ' + e.message.slice(0, 300)); process.exit(1); });
