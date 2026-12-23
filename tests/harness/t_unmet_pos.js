// (CRIT-F05 · seq 2457) «زبون طلب شي ما عنا ياه»: نافذة الموظّف ⇒ قائمة الإدارة · الكمية والنقطة · رقم الهاتف ما بينحفظ
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SHOT = process.env.SHOT_DIR;
(async () => {
  await H.seed(); const o = await H.open('طلبات_غير_متوفرة.html', { w: 390, h: 844, mobile: true, wait: 2500 }), pg = o.pg;
  const rows = async () => (await H.call('/rest/v1/gmt_audit?select=*', undefined, 'GET')).filter(r => r.action === 'unmet_demand');
  const btn = (t) => pg.evaluate((t) => { [...document.querySelectorAll('#gmt-unmet button')].filter(b => b.textContent === t)[0].click(); }, t);
  await pg.evaluate(() => GMTUnmet.open({ term: 'سيغما 18-35', branch: 'daraa', branchName: 'درعا' })); await pg.waitForSelector('#um-t');
  ok(await pg.inputValue('#um-t') === 'سيغما 18-35', '① كلمة البحث بتنكتب لحالها');
  const box = await pg.evaluate(() => { const r = document.querySelector('#gmt-unmet .gmt-modal-box').getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }); ok(box, '① النافذة جوّا شاشة الهاتف');
  if (SHOT) await pg.screenshot({ path: SHOT + '/unmet390.png' });
  await pg.fill('#um-t', ' '); await btn('سجّل الطلب'); ok(/اكتب اسم المنتج/.test(await pg.innerText('#um-e')) && (await rows()).length === 0, '② بلا اسم ⇒ بيقول شو ناقص وما بينحفظ شي');
  await pg.fill('#um-t', 'سيغما 18-35'); await pg.fill('#um-q', '٣'); await pg.fill('#um-n', 'كانون، رقمه 0999 111 222'); await btn('سجّل الطلب'); await pg.waitForTimeout(900);
  let R = await rows(), nv = JSON.parse((R[0] || {}).new_value || '{}');
  ok(R.length === 1 && nv.qty === 3 && nv.branch === 'daraa' && R[0].field === 'none', '③ سطر واحد: الكمية ٣ (أرقام عربية) والنقطة'); ok(!/0999|111/.test(JSON.stringify(R)) && /كانون/.test(nv.msg), '③ رقم الزبون انشال والملاحظة بقيت');
  ok(!(await pg.$('#gmt-unmet')), '③ النافذة سكّرت');
  await pg.evaluate(() => { GMTUnmet.save({ term: 'سيغما 18-35', qty: 1, branch: 'haleb', branchName: 'حلب' }); return GMTOpLog.flush(); }); await pg.waitForTimeout(500); await pg.click('#rl'); await pg.waitForTimeout(1200);
  const t = (await pg.innerText('#list')).replace(/\s+/g, ' ');
  ok(await pg.evaluate(() => document.querySelectorAll('#list [data-k]').length) === 1 && /المطلوب 4 قطعة/.test(t) && /درعا 1/.test(t) && /حلب 1/.test(t), '④ الإدارة بتشوف صنف واحد: ' + t.slice(0, 200));
  if (SHOT) await pg.screenshot({ path: SHOT + '/unmet_list.png' });
  await pg.fill('#add-t', 'درون DJI'); await pg.click('#add-b'); await pg.waitForSelector('#um-t'); await pg.fill('#um-q', '2'); await btn('سجّل الطلب'); await pg.waitForTimeout(1800);
  ok(/درون DJI/.test(await pg.innerText('#list')) && (await rows()).length === 3, '⑤ «إضافة» من صفحة الإدارة بنفس النافذة وبتطلع بالقائمة');
  ok(!(o.errs || o.errors || []).length, 'لا أخطاء بالصفحة');
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
