// (POS-F61 · seq 3128 «ما بعثت معه هالفاتوره») صورة الفاتورة بتوصل تيليغرام دايماً: المكتبة ما تحمّلت ⇐ صورة مبسّطة · النت وقف أو الصفحة تسكّرت ⇐ بتنبعت لحالها بعدين ومرّة وحدة · والرابط بيفتح عليها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, ctx, errs } = await H.open('pos.html', { w: 390, mobile: true, init: H.STAFF_INIT, wait: 5000 });
  let mode = 'ok'; const sent = [], texts = [];
  await ctx.route(/api\.telegram|functions\/v1\/gmt-tg/, r => { const b = r.request().postData() || '', ph = /sendPhoto/.test(r.request().url()); if (mode === 'down' && ph) return r.abort(); if (ph) sent.push({ n: b.length, cap: (b.match(/name="caption"\r\n\r\n([\s\S]*?)\r\n--/) || [])[1] || '' }); else texts.push(b); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"ok":true,"result":{"message_id":1}}' }); });
  const sale = nm => pg.evaluate(async nm => { window.GMTAsk && (GMTAsk.confirm = async () => true); newInvoice(); window.__pi = (window.__pi || 0) + 1; const p = allProducts.filter(x => x.daraa > 0)[window.__pi]; addToCartFromDetail(p.id); document.getElementById('custName').value = nm; document.getElementById('custPhone').value = '09331112' + (10 + window.__pi); await Promise.race([saveAndFinish(), new Promise(r => setTimeout(r, 9000))]); return isSaved || document.body.innerText.slice(-500); }, nm);
  const pend = () => pg.evaluate(() => GMTInvPhoto.pending().length);
  ok(await sale('زبون أوّل'), 'انحفظت الفاتورة'); await pg.evaluate(() => newInvoice());   // فاتورة جديدة فوراً
  for (let i = 0; i < 60 && !sent.length; i++) await pg.waitForTimeout(250);
  ok(sent.length === 1 && sent[0].n > 50000, 'الصورة الأصلية وصلت رغم إنّه بلّش فاتورة جديدة فوراً (' + (sent[0] || {}).n + ')');
  ok(/admin_pos\.html\?invoice=/.test((sent[0] || {}).cap) && texts.some(t => /فاتورة جديدة/.test(t) && /admin_pos\.html\?invoice=/.test(t)), 'الرسالة والصورة فيهم رابط بيفتح على الفاتورة'); ok(await pend() === 0, 'والطابور فضي');
  /* المكتبة ما تحمّلت (نت ضعيف) */
  await pg.evaluate(() => { window.exportPNG = (m, cb) => setTimeout(() => cb(null), 300); });
  ok(await sale('زبون تاني') === true, 'الفاتورة التانية انحفظت'); for (let i = 0; i < 40 && sent.length < 2; i++) await pg.waitForTimeout(250);
  ok(sent.length === 2 && sent[1].n > 8000 && sent[1].n < 200000, 'المكتبة ما تحمّلت ⇐ الصورة المبسّطة وصلت (' + (sent[1] || {}).n + ')');
  /* النت وقف وقت الإرسال، والصفحة تسكّرت */
  mode = 'down'; await sale('زبون تالت'); await pg.waitForTimeout(5000); ok(sent.length === 2 && await pend() === 1, 'ما انبعتت ⇐ بتضلّ بالطابور');
  mode = 'ok'; await pg.reload(); await pg.waitForTimeout(4000); await pg.evaluate(() => { const a = GMTInvPhoto.pending(); a[0].last = 0; localStorage.setItem('gmt_inv_photo_q', JSON.stringify(a)); });
  await pg.evaluate(() => Promise.all([GMTInvPhoto.flush(), GMTInvPhoto.flush()])); await pg.waitForTimeout(800);
  ok(sent.length === 3 && await pend() === 0, 'رجعت انبعتت لحالها، ومرّة وحدة (' + sent.length + ')');
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR|html2canvas/.test(x)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
