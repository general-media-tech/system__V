// (POS-F62 · seq 3149) ① سطر التدقيق ما بيضيع إذا قطع النت، وما بينكتب مرّتين · ② كوبونات نفس الزبون: طلب واحد · ③ خانة كتابة بـonclick مو «زر بلا أثر»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, wait: 5000 });
  let mode = 'cut', posts = [], gets = 0, wrote = new Set(), cp = 0;
  await pg.route(/\/rest\/v1\/gmt_audit/, async r => {
    const q = r.request();
    if (q.method() === 'GET') { gets++; const cid = decodeURIComponent((q.url().match(/cid=eq\.([^&]+)/) || [])[1] || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: wrote.has(cid) ? '[{"id":1}]' : '[]' }); }
    const rows = [].concat(JSON.parse(q.postData()));
    if (mode === 'cut') return r.abort('internetdisconnected');
    if (mode === 'wrote-then-cut') { rows.forEach(x => wrote.add(x.meta.cid)); return r.abort('connectionreset'); }
    rows.forEach(x => { posts.push(x); wrote.add(x.meta.cid); }); return r.fulfill({ status: 201, body: '' });
  });
  await pg.route(/rpc\/gmt_customer_coupons/, r => { cp++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"coupons":[]}' }); });
  const q = () => pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_audit_q') || '[]').length);
  const log = a => pg.evaluate(a => GMTAudit.log({ action: a, entity: 't' }), a);
  await pg.evaluate(() => localStorage.removeItem('gmt_audit_q'));
  ok(await log('a1') === false && await q() === 1, 'قطع النت ⇒ السطر انحفظ عالجهاز');
  mode = 'wrote-then-cut'; await log('a2'); ok(await q() === 2, 'انكتب بالقاعدة وانقطع الردّ ⇒ محفوظ كمان');
  mode = 'ok'; await log('a3'); await pg.waitForTimeout(3500);
  ok(await q() === 0 && gets >= 2, 'رجع النت ⇒ الطابور فضي');
  const n = a => posts.filter(x => x.action === a).length;
  ok(n('a1') === 1 && n('a2') === 0 && n('a3') === 1, 'الضايع انبعت مرّة، واللي كان مكتوب ما تكرّر: ' + [n('a1'), n('a2'), n('a3')]);
  await pg.evaluate(async () => { document.getElementById('custName').value = 'سامر'; refreshCustCoupons('0933111222'); refreshCustCoupons('0933111222'); await refreshCustCoupons('0933111222'); });
  ok(cp === 1, 'نفس الزبون ٣ مرّات ⇒ طلب كوبونات واحد: ' + cp);
  await pg.evaluate(async () => { await refreshCustCoupons('0944111222'); }); ok(cp === 2, 'زبون غيره ⇒ طلب جديد');
  await pg.evaluate(() => { const w = document.createElement('div'); w.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;background:#fff'; w.innerHTML = '<input id="zin" value="5" onclick="this.select()"><button id="zdead" onclick="void 0">زرّ ميّت تجريبي</button>'; document.body.appendChild(w); window.__m = []; const o = GMTBug.log; GMTBug.log = function (k, m) { window.__m.push(String(m)); return o.apply(this, arguments); }; });
  await pg.click('#zin'); await pg.waitForTimeout(1200); await pg.click('#zin'); await pg.waitForTimeout(1300);
  ok(!(await pg.evaluate(() => window.__m.some(x => /this\.select/.test(x)))), 'خانة السعر ⇒ مو «زر بلا أثر»');
  for (let k = 0; k < 5; k++) { await pg.click('#zdead'); await pg.waitForTimeout(1300); if (await pg.evaluate(() => window.__m.some(x => /ميّت تجريبي/.test(x)))) break; }
  ok(await pg.evaluate(() => window.__m.some(x => /ميّت تجريبي/.test(x))), 'زرّ ميّت حقيقي لسّا بينكتب');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
