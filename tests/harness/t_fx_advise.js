// (seq 2085) مستشار قرار سعر الصرف: لمّا يجي سعر مقترح — الاتّجاه (صعود/نزول/تذبذب) + أعلى/أدنى الأسبوع + الشراء/المبيع
// + «لو اعتمدت / لو أبقيت» + توصية (اعتمد/أبقِ/استنى) — بالرئيسية (سطر) وبلوحة «💵 الليرة الآن» (كامل) · ما في شي بينعتمد لحاله
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const now = Date.now(), iso = (h) => new Date(now - h * 3600e3).toISOString();
  await H.call('/rest/v1/gmt_fx_rates', [
    { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'الأدمن', decided_at: iso(30), fetched_at: iso(30) },
    { id: 2, pair: 'USD/SYP', source: 'sp-today', raw: 144, proposed: 145, status: 'superseded', fetched_at: iso(20) },
    { id: 3, pair: 'USD/SYP', source: 'sp-today', raw: 148.5, raw_buy: 14700, raw_sell: 14850, proposed: 150, status: 'proposed', fetched_at: iso(1) }]);
  const { browser, pg } = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 7000 });
  await pg.waitForFunction(() => document.querySelector('[data-fx-home-card]'), null, { timeout: 9000 }).catch(() => {});
  // ① الحساب الصافي
  const u = await pg.evaluate(() => {
    const A = GMTFx._advise, R = (raws) => raws.map((r, i) => ({ raw: r, status: 'x', fetched_at: new Date(Date.now() - i * 3600e3).toISOString() }));
    return {
      up: A({ raw: 148.5, proposed: 150, raw_buy: 14700, raw_sell: 14850 }, R([148.5, 144, 140]), 140),
      small: A({ raw: 141, proposed: 145 }, R([141, 140]), 140),
      flip: A({ raw: 144, proposed: 145 }, R([144, 141, 143]), 140),
      down: A({ raw: 132, proposed: 135 }, R([132, 136, 140]), 140),
      none: A(null, [], 140)
    };
  });
  ok(u.up.verdict === 'approve' && u.up.gap === 6.07 && u.up.streak === 2 && u.up.sdir === 1, 'سوق أعلى 6.07% وصاعد قراءتين ⇒ «اعتمد» ' + JSON.stringify([u.up.verdict, u.up.gap, u.up.streak]));
  ok(u.up.buy === 147 && u.up.sell === 148.5, 'الشراء/المبيع بالليرة الجديدة (14700 ⇒ 147) ' + JSON.stringify([u.up.buy, u.up.sell]));
  ok(/14,000 ⇐ 15,000 S\.P/.test(u.up.ifApprove) && /بتطلع/.test(u.up.ifApprove) && /الفواتير القديمة ما بتتغيّر/.test(u.up.ifApprove), '«لو اعتمدت»: منتج بـ100$ من 14,000 لـ15,000 S.P والفواتير القديمة ثابتة');
  ok(/6\.07%/.test(u.up.ifKeep), '«لو أبقيت»: الفرق 6.07% بيضلّ عليك');
  ok(u.small.verdict === 'keep', 'فرق صغير (<1.5%) ⇒ «أبقِ»');
  ok(u.flip.verdict === 'wait' && u.flip.flips > 0, 'سوق متذبذب وفرق صغير ⇒ «استنى القراءة الجاية»');
  ok(u.down.verdict === 'approve' && u.down.up === false && /بتنزل/.test(u.down.ifApprove), 'سوق نازل تحت المعتمد 5.7% ⇒ «اعتمد» (نزول)');
  ok(u.none === null, 'بلا مقترح ⇒ ما في توصية');
  // ② الرئيسية: سطر التوصية جوّا بطاقة المقترح
  const h = await pg.evaluate(() => { const e = document.querySelector('[data-fx-home-pend] [data-fx-advice]'); return e ? { v: e.getAttribute('data-fx-advice'), t: e.innerText } : null; });
  ok(h && h.v === 'approve' && /التوصية: اعتمد/.test(h.t), 'الرئيسية: «✅ التوصية: اعتمد — …» تحت المقترح ' + JSON.stringify(h));
  // ③ اللوحة: المربّع الكامل + أزرار القرار
  await pg.evaluate(() => document.querySelector('[data-fx-home-card]').click());
  await pg.waitForFunction(() => document.querySelector('[data-fx-pending] [data-fx-advice]'), null, { timeout: 8000 }).catch(() => {});
  const pnl = await pg.evaluate(() => { const b = document.querySelector('[data-fx-pending]'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/اتّجاه السوق/.test(pnl) && /▲ صعود/.test(pnl) && /أعلى\/أدنى أسبوع/.test(pnl) && /148\.5/.test(pnl), 'اللوحة: الاتّجاه + أعلى/أدنى الأسبوع');
  ok(/شراء 147 · مبيع 148\.5/.test(pnl) && !/14700/.test(pnl), 'اللوحة: الشراء/المبيع بالليرة الجديدة (مو 14700)');
  ok(/لو اعتمدت/.test(pnl) && /لو أبقيت/.test(pnl) && /القرار إلك/.test(pnl), 'اللوحة: «لو اعتمدت / لو أبقيت» + «القرار إلك»');
  ok(await pg.evaluate(() => !!document.querySelector('[data-fx-approve]') && !!document.querySelector('[data-fx-keep]') && !!document.querySelector('[data-fx-other]')), 'أزرار: اعتمد · أبقِ · رقم آخر');
  const st = await H.call('/rest/v1/gmt_fx_rates?id=eq.3&select=status', null, 'GET').catch(() => null);
  ok(!st || !Array.isArray(st) || !st[0] || st[0].status === 'proposed', 'فتح اللوحة ما بيعتمد شي لحاله');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
