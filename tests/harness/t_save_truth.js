// (٢٣ ك١) «تمّ» ما بتطلع إلا إذا انحفظ فعلاً: أسماء الفروع بالإدارة · فكّ الأوردر عن فاتورته · صورة إيصال الشحن.
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const A = await H.open('admin_pos.html', { w: 390, h: 844, wait: 4000, init: H.ADMIN_INIT });
  let down = true;
  await A.pg.route(/\/rest\/v1\/inv_columns\?key_name=eq\./, r => down && r.request().method() === 'PATCH' ? r.fulfill({ status: 503, body: '{}' }) : r.fallback());
  const save = async v => { await A.pg.evaluate(() => { window.__t = []; const s = window.__s = window.__s || window.showToast; window.showToast = (m, t) => { __t.push(m); return s(m, t); }; });
    await A.pg.evaluate(v => { document.querySelector('#bn-list [data-bk]').value = v; document.getElementById('bn-save').click(); }, v); await A.pg.waitForTimeout(700); return A.pg.evaluate(() => __t.join('|')); };
  await A.pg.evaluate(() => openBranchNames()); await A.pg.waitForSelector('#bn-list [data-bk]', { timeout: 10000 });
  let t = await save('اسم جديد'); ok(/ما انحفظ/.test(t) && !/تمّ تحديث/.test(t) && await A.pg.evaluate(() => !!document.querySelector('#bn-list [data-bk]')), 'اسم فرع ما انحفظ ⇒ بيقول ما انحفظ، والنافذة بتضلّ: ' + t);
  down = false; t = await save('اسم جديد'); ok(/تمّ تحديث 1/.test(t), 'والمرّة التانية انحفظ: ' + t);
  await A.browser.close();
  const src = fs.readFileSync(__dirname + '/../../orders.html', 'utf8'), i = src.indexOf('order_id: null, order_serial: null'), seg = src.slice(i, i + 900);
  ok(/if \(!ir\.ok\) invLeft = true/.test(seg) && /if \(invLeft\)[\s\S]*else\s+showToast\('✅ تم فك الارتباط/.test(seg), 'فكّ الأوردر: الفاتورة القديمة ما اتنضّفت ⇒ تنبيه بدل «تم»');
  const ib = fs.readFileSync(__dirname + '/../../gmt-inbound.js', 'utf8'), k = ib.indexOf("'/rest/v1/gmt_po_docs', { method: 'POST'");
  ok(/if \(!d\.ok\) throw/.test(ib.slice(k, k + 700)), 'صورة الإيصال: سطرها ما انكتب ⇒ بيوصل للشاشة إنه ما انحفظ');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
