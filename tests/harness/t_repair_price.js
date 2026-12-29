// (WAR-Y02 · المالك 2808) سعر الصيانة: مو من عنّا = قطع + أجور · من عنّا = قطع بس · إلو كفالة = القطع برأس المال (الموظّف ما بيشوفه، والأدمن بيسعّر)
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/products', [{ id: 'aaaaaaaa-0000-4000-8000-000000000001', name: 'مكثف فلاش كانون', price: 20, cost_price: 7.5, haleb: 3 }]);
  const mk = (id, o) => Object.assign({ id, code: 'R-0000' + id, status: 'checking', name: 'سامي', phone: '0933000111', device: 'Canon 700D', problem: 'الفلاش', updated_at: new Date().toISOString(), hist: [] }, o);
  const R = [mk(1, {}), mk(2, { from_us: true }), mk(3, { warranty: true })], cost = [];
  const go = async init => { const o = await H.open('orders.html', { init, w: 390, h: 844, mobile: true, wait: 4500 });
    await o.pg.context().route(/\/rpc\/gmt_repair_staff/, x => { const b = JSON.parse(x.request().postData() || '{}'), r = R.find(y => y.id === (b.p || {}).id), J = v => x.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(v) }); if (b.p_op === 'set') { ['status', 'report'].forEach(k => { if (b.p[k]) r[k] = b.p[k]; }); return J(r); } return J(R); });
    o.pg.on('request', q => { if (/products\?id=eq.*cost_price/.test(q.url())) cost.push(q.url()); });
    await o.pg.waitForFunction(() => window.GMTRepairs); await o.pg.evaluate(() => { window.__o = []; window.open = u => { window.__o.push(u); }; GMTRepairs.open(); }); await o.pg.waitForSelector('[data-rp="1"]'); return o; };
  const form = async (pg, id) => { await pg.click(`[data-rp="${id}"] [data-a="next"], [data-rp="${id}"] [data-a="rep"]`); await pg.waitForSelector('#rp-found'); await pg.fill('#rp-found', 'مكثف تالف'); };
  const pick = async pg => { await pg.fill('[data-i="0"] [data-k="name"]', 'مكثف فلاش'); await pg.waitForSelector('[data-pick]', { timeout: 8000 }); await pg.click('[data-pick]'); await pg.waitForTimeout(700); };
  const S = pg => pg.evaluate(() => ({ rule: document.querySelector('#rp-rule').value, price: document.querySelector('[data-i="0"] [data-k="price"]').value, work: document.querySelector('#rp-work').value, sum: document.querySelector('[data-sum]').innerText, text: document.querySelector('#rp-text').value, note: document.querySelector('[data-rnote]').innerText }));
  const close = pg => pg.evaluate(() => { const m = document.querySelector('#rp-found').closest('[data-gmt-modal],.gmt-modal,[role=dialog]'); const x = m && m.querySelector('[data-gmt-close],[aria-label="إغلاق"]'); x ? x.click() : m.remove(); });
  /* موظّف */
  let o = await go(H.STAFF_INIT), pg = o.pg; await form(pg, 1); await pick(pg); await pg.fill('#rp-work', '10'); let s = await S(pg);
  ok(s.rule === 'full' && s.price === '20' && /\$30$/.test(s.sum), 'مو من عنّا: سعر الجرد + الأجور = 30 ' + JSON.stringify([s.price, s.work, s.sum]));
  await pg.selectOption('#rp-rule', 'parts'); await pg.waitForTimeout(600); s = await S(pg); ok(s.work === '0' && /\$20$/.test(s.sum) && /دون أجور إصلاح/.test(s.text), 'من عنّا: الأجور صفر ومسكّرة، والقطعة 20'); await pg.selectOption('#rp-rule', 'full'); await pg.waitForTimeout(500); ok((await S(pg)).work === '10', 'رجعنا ⇒ الأجور رجعت'); 
  await pg.fill('[data-i="0"] [data-k="price"]', '15'); await pg.selectOption('#rp-rule', 'parts'); await pg.waitForTimeout(500); ok((await S(pg)).price === '15', 'سعر مكتوب بالإيد ما بينلمس'); await close(pg); await pg.waitForTimeout(300);
  await form(pg, 3); s = await S(pg); ok(s.rule === 'care' && /لهالجهاز نفسه/.test(s.note), 'إلو كفالة ⇒ القاعدة لحالها مع «تأكّد إنها لهالجهاز»'); await pick(pg); s = await S(pg);
  ok(s.price === '' && /الإدارة بتكتبه/.test(s.sum) && !cost.length && !/7\.5/.test(await pg.evaluate(() => document.body.innerText)), 'الموظّف ما بيشوف رأس المال ولا بينطلب من القاعدة: ' + s.sum);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-staff.png' }); await pg.click('[data-save]'); await pg.waitForTimeout(800);
  ok(R[2].report.need === true && R[2].report.total === null && !(await pg.$('.gmtask-ov')), 'انحفظ ناقص سعر وما عرض يبعته'); await pg.click('[data-rp="3"] [data-a="wa"]'); await pg.waitForTimeout(200); ok(!(await pg.evaluate(() => window.__o.length)) && /ناقص سعر القطع/.test(await pg.innerText('[data-rp="3"]')), 'واتساب موقوف لحدّ ما تتسعّر، ومكتوبة على البطاقة');
  let real = o.errs.filter(e => !/Failed|status of|favicon|ERR_/.test(e)); ok(!real.length, 'الموظّف بلا أخطاء ' + real.slice(0, 1)); await o.browser.close();
  /* أدمن */
  o = await go(H.ADMIN_INIT); pg = o.pg; await pg.click('[data-rp="3"] [data-a="rep"]'); await pg.waitForSelector('#rp-found'); await pg.waitForTimeout(900); s = await S(pg);
  ok(s.price === '7.5' && /\$7\.5$/.test(s.sum) && s.work === '0', 'الأدمن فتحه ⇒ القطعة برأس المال لحالها 7.5'); ok(!/رأس المال|كلفة/.test(s.text) && /بسعر خاص دون أجور/.test(s.text), 'نصّ الزبون فصحى وبلا «رأس المال»'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-admin.png' });
  await pg.click('[data-save]'); await pg.waitForTimeout(700); ok(R[2].report.total === 7.5 && R[2].report.need === false && !JSON.stringify(R[2].report).match(/cost|رأس/), 'انحفظ كامل، وبلا كلمة كلفة بالتقرير اللي بيقراه الزبون');
  real = o.errs.filter(e => !/Failed|status of|favicon|ERR_/.test(e)); ok(!real.length, 'الأدمن بلا أخطاء ' + real.slice(0, 1)); await o.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 500)); process.exit(1); });
