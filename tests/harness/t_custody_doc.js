// (المالك seq 2298) 🧾 فاتورة وديعة عند حدا: من الجرد أو السكنر السريع · مع عقد أو بلا عقد · طباعة · سجلّ (المفتوح والمسكّر) · مسح رقم الفاتورة بيفتحها
const H = require('./h.js'); const path = require('path'); const SHOT = process.env.SHOT || '';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)); const get = p => H.call('/rest/v1/' + p, undefined, 'GET');
const shot = async (pg, n, o) => { if (SHOT) await pg.screenshot(Object.assign({ path: path.join(SHOT, n + '.png') }, o || {})); };
/* نافذة الطباعة الوهمية: منمسك المستند بدل ما ينطبع */
const PRINT = `;window.__printed=[];window.open=()=>({closed:false,focus(){},close(){this.closed=true},print(){},document:{open(){},close(){},write(h){window.__printed.push(h)}}});`;
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id));
  let { pg, browser, errs } = await H.open('inventory.html?out=new', { init: H.ADMIN_INIT + PRINT, w: 390, h: 844, wait: 7000 });
  await pg.waitForSelector('[data-ho-q]', { timeout: 15000 }); ok(true, 'رابط «فاتورة جديدة» بيفتح النموذج لحاله');
  await pg.selectOption('[data-ho-kind]', 'consign'); await pg.selectOption('[data-ho-br]', 'haleb'); await pg.fill('[data-ho-q]', prods[0].barcode); await pg.click(`[data-ho-pick="${P[0]}"]`); await pg.fill('[data-ho-n="0"]', '2'); await pg.fill('[data-ho-name]', 'عبيدة <b>');
  ok(!(await pg.isVisible('[data-ho-val]')), 'بلا عقد: خانة القيمة مخفيّة'); await pg.selectOption('[data-ho-con]', '1'); ok(await pg.isVisible('[data-ho-val]'), 'مع عقد: بتطلع خانة القيمة المتّفق عليها'); await pg.fill('[data-ho-val]', '150'); await shot(pg, 'new', {});
  await pg.click('[data-ho-save]'); await pg.waitForSelector('[data-cu-view]', { timeout: 10000 }); await sleep(400); await shot(pg, 'doc');
  let C = (await get('gmt_custody?select=*'))[0]; const NO = C.no;
  ok(await pg.getAttribute('[data-cu-view]', 'data-cu-view') === NO && /اعمل العقد واطبعه/.test(await pg.innerText('[data-doc-con]')) && C.log[0].contract === true && C.log[0].value === 150, 'بعد الحفظ بتنفتح الفاتورة ' + NO + ' وفيها زرّ العقد');
  // طباعة الفاتورة
  await pg.click('[data-doc-print]'); await pg.waitForFunction(() => window.__printed.length === 1, null, { timeout: 15000 });
  const inv = await pg.evaluate(() => window.__printed[0]);
  ok(inv.includes(NO) && inv.includes('فاتورة وديعة') && inv.includes('حلب') && !/haleb/.test(inv) && inv.includes('عبيدة &lt;b&gt;') && !inv.includes('عبيدة <b>') && inv.includes('data:image/png'), 'الفاتورة: الرقم · الباركود · الفرع بالعربي · الاسم مأمّن');
  ok(!/كلفة|60\.00|60\$|\$/.test(inv), 'الفاتورة ما فيها ولا كلفة ولا سعر');
  // العقد — ضغطتين ⇒ عقد واحد
  await pg.evaluate(() => { const b = document.querySelector('[data-doc-con]'); b.click(); b.click(); }); await pg.waitForFunction(() => window.__printed.length === 2, null, { timeout: 15000 }); await sleep(800);
  let K = await get('contracts?select=*'); const con = await pg.evaluate(() => window.__printed[1]);
  ok(K.length === 1 && /^GMT-C-\d{5}$/.test(K[0].contract_no) && K[0].contract_type === 'custody' && K[0].party_name === 'عبيدة <b>' && K[0].details.custodyNo === NO, 'العقد انسجّل مرّة وحدة بسجلّ العقود: ' + K.map(k => k.contract_no).join());
  ok(con.includes(K[0].contract_no) && con.includes('عقد وديعة') && con.includes(NO) && con.includes('150 $') && con.includes('نسخة المستلِم') && con.includes('نسخة الشركة'), 'العقد: نسختين · رقمه · رقم الفاتورة · القيمة');
  const bad = con.replace(/<!--.*?-->/g, '').match(/.{0,30}(?:عقد العمل|مستحقاتي|علاقتي بالشركة|الصفة:|undefined|null).{0,20}/); ok(!/عقد العمل|مستحقاتي|علاقتي بالشركة|الصفة:|undefined|null/.test(con), 'العقد قائم بذاته — ما فيه بنود عقد العمل ' + (bad ? bad[0] : ''));
  await pg.click('[data-doc-con]'); await pg.waitForFunction(() => window.__printed.length === 3, null, { timeout: 15000 }); ok((await get('contracts?select=id')).length === 1, 'طباعة العقد مرّة تانية ما بتعمل عقد جديد');
  if (SHOT) for (const [n, h] of [['p_inv', inv], ['p_con', con]]) { const p2 = await pg.context().newPage(); await p2.setViewportSize({ width: 1000, height: 1300 }); await p2.goto('http://127.0.0.1:' + (process.env.BASE_PORT || 8765) + '/css/style.css'); await p2.setContent(h); await sleep(900); await p2.screenshot({ path: path.join(SHOT, n + '.png'), fullPage: true }); await p2.close(); }
  ok(!errs.filter(e => !/404|Failed to load/.test(e)).length, 'بلا أخطاء JS ' + errs.filter(e => !/404|Failed to load/.test(e)).slice(0, 2)); await browser.close();
  // ── (seq 2319) «أعطيته ياهن امبارح»: التاريخ بيتغيّر عالفاتورة والسجلّ · طلعت من قبل ⇐ بتنسجّل حتى لو عدد الفرع ما بيكفّي · المخزون ما بينلمس
  { await H.call('/rest/v1/products?id=eq.' + P[5], { haleb: 0 }, 'PATCH'); const o = await H.open('inventory.html?out=new', { init: H.ADMIN_INIT + PRINT, w: 390, h: 844, wait: 6000 }); const g = o.pg, q5 = async () => Number((await get('products?select=id,haleb')).find(x => String(x.id) === P[5]).haleb);
    const D = await g.evaluate(() => { const t = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus' }).format(new Date()), d = n => { const x = new Date(t + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); }; return { t, y: d(1), w: d(7) }; });
    await g.waitForSelector('[data-ho-q]', { timeout: 15000 }); await g.selectOption('[data-ho-br]', 'haleb'); await g.fill('[data-ho-q]', prods[5].barcode);
    ok(await g.inputValue('[data-ho-given]') === D.t && await g.isDisabled(`[data-ho-pick="${P[5]}"]`), 'الافتراضي «اليوم»، ويلي ما منه بالفرع ما بينختار');
    await g.click(`[data-ho-day="${D.y}"]`); ok(await g.inputValue('[data-ho-given]') === D.y && await g.getAttribute(`[data-ho-day="${D.y}"]`, 'aria-pressed') === 'true', 'زرّ «امبارح» حطّ تاريخ البارحة'); await g.click(`[data-ho-pick="${P[5]}"]`); await g.fill('[data-ho-n="0"]', '3'); await g.fill('[data-ho-name]', 'رؤى'); await shot(g, 'before');
    await g.click(`[data-ho-day="${D.t}"]`); await g.click('[data-ho-save]'); ok(/ما منه بهالفرع/.test(await g.innerText('[data-ho-err]')), 'رجع «اليوم» ⇒ بيمنع يلي مو موجود'); await g.click(`[data-ho-day="${D.y}"]`);
    await g.click('[data-ho-save]'); await g.waitForSelector('[data-cu-view]', { timeout: 10000 }); let r = (await get('gmt_custody?select=*')).find(x => x.holder_name === 'رؤى');
    ok(r && r.log[0].given === D.y && r.items[0].qty === 3 && await q5() === 0 && (await g.innerText('[data-cu-view]')).includes(D.y), 'انسجّلت بتاريخ البارحة والمخزون ما تغيّر');
    await g.click('[data-doc-print]'); await g.waitForFunction(() => window.__printed.length === 1, null, { timeout: 15000 }); ok(await g.evaluate(y => window.__printed[0].includes(y), D.y), 'والفاتورة المطبوعة بتاريخ البارحة');
    // تصحيح التاريخ بعدين (للفواتير المسجّلة من قبل)
    await g.click('[data-doc-given]'); await g.waitForSelector('.gmtask-in'); await g.evaluate(d => { const i = document.querySelector('.gmtask-in'); i.value = d; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.gmtask-b.pri').click(); }, D.w); await sleep(1800);
    r = (await get('gmt_custody?select=*')).find(x => x.holder_name === 'رؤى'); ok(r.log.length === 3 && r.log[2].given === D.w && (await g.innerText('[data-cu-view]')).includes(D.w), 'تغيير التاريخ بعد الحفظ: انضاف بالسجلّ والفاتورة تغيّرت');
    await g.evaluate(() => document.querySelector('[data-cu-view] [data-cu-back]').click()); await g.waitForSelector('.gmtask-b.pri'); await g.click('.gmtask-b.pri'); await sleep(2000); ok(await q5() === 0 && (await get('gmt_custody?select=*')).find(x => x.holder_name === 'رؤى').status === 'closed', 'رجّعتها ⇒ تسكّرت والمخزون ما انلمس (الودائع ما بتنقص المخزون)'); await H.call('/rest/v1/gmt_custody?id=eq.' + r.id, {}, 'DELETE').catch(() => {}); await o.browser.close(); }
  // ── السكنر السريع (المستودع): غرض «وديعة» ⇒ فاتورة بلا عقد · ومسح رقم الفاتورة بيفتحها
  for (const [w, h] of [[390, 844], [1366, 850]]) {
    ({ pg, browser, errs } = await H.open('مستودع.html', { init: H.ADMIN_INIT + PRINT, w, h, mobile: w < 700, wait: 5000 }));
    await pg.evaluate(() => { const b = document.querySelector('[data-tab="quick"],[data-card="quick"]'); if (b) b.click(); else location.hash = '#quick'; }); await sleep(2500);
    ok(await pg.evaluate(() => [...document.querySelectorAll('[data-pick]')].some(b => /وديعة عند حدا/.test(b.textContent))), w + ': السكنر السريع: الغرض «وديعة عند حدا»');
    const before = await pg.evaluate(() => GMTBasket.count());
    await pg.evaluate(no => { const i = document.querySelector('[data-q="code"]'); i.value = no.toLowerCase(); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, NO);
    await pg.waitForSelector('[data-cu-view]', { timeout: 10000 }); await sleep(300);
    ok(await pg.getAttribute('[data-cu-view]', 'data-cu-view') === NO && await pg.evaluate(() => GMTBasket.count()) === before, w + ': مسح ' + NO + ' فتح الفاتورة وما انضاف بضاعة'); ok(/من حلب/.test(await pg.innerText('[data-cu-view]')), w + ': اسم الفرع بالعربي هون كمان');
    await shot(pg, 'scan' + w); await pg.keyboard.press('Escape'); await sleep(400);
    if (w === 390) {
      await pg.evaluate(() => [...document.querySelectorAll('[data-pick]')].find(b => /وديعة عند حدا/.test(b.textContent)).click());
      await pg.evaluate(bc => { GMTBasket.setMeta({ branch: 'daraa' }); const i = document.querySelector('[data-q="code"]'); i.value = bc; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, prods[1].barcode); await sleep(400);
      await pg.evaluate(() => document.querySelector('[data-act="done"]').click()); await sleep(300); await shot(pg, 'acts'); await pg.evaluate(() => document.querySelector('[data-act="cust_c"]').click()); await pg.waitForSelector('.gmtask-in'); await sleep(300); await shot(pg, 'bform');
      const lb = await pg.evaluate(() => document.querySelector('.gmtask-b.pri').closest('div[role=dialog],.gmtask-ov,.gmtask').innerText); ok(/العقد/.test(lb) && /إيمتى بترجع/.test(lb), 'نموذج السكنر فيه: لشو · موعد الرجوع · العقد');
      await pg.evaluate(() => { const i = document.querySelector('.gmtask-in'); i.value = 'بلال'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.gmtask-b.pri').click(); }); await pg.waitForSelector('[data-cu-view]', { timeout: 10000 });
      C = (await get('gmt_custody?select=*')).find(x => x.holder_name === 'بلال'); ok(C && !C.log[0].contract && /اعمله عقد/.test(await pg.innerText('[data-doc-con]')), 'فاتورة بلا عقد من السكنر — وبتقدر تعمله بعدين'); await pg.keyboard.press('Escape'); await sleep(400);
      // رجوع كامل من الفاتورة نفسها
      await pg.evaluate(id => GMTCustody.openDoc(id), C.no); await pg.waitForSelector('[data-cu-back]'); await pg.click('[data-cu-back]'); await pg.waitForSelector('.gmtask-b.pri'); await pg.click('.gmtask-b.pri'); await sleep(2000);
      ok(/مسكّرة/.test(await pg.innerText('[data-cu-view]')), 'رجعت كلّها ⇒ الفاتورة صارت «مسكّرة» وهيّ مفتوحة قدامه'); await pg.keyboard.press('Escape'); await sleep(400);
    }
    await pg.evaluate(() => document.querySelector('[data-act="cust_list"]').click()); await pg.waitForSelector('[data-custody]'); const nO = await pg.$$eval('[data-custody]', x => x.length); await pg.click('[data-cu-tab="all"]'); await sleep(1200); const nA = await pg.$$eval('[data-custody]', x => x.length); await shot(pg, 'log' + w);
    ok(nO === 1 && nA === 2, w + ': السجلّ: برّا ' + nO + ' · الكلّ ' + nA + ' (الراجعة ما بتضيع)');
    await pg.fill('[data-cu-q]', 'بلال'); await sleep(1200); ok(await pg.$$eval('[data-custody]', x => x.length) === 1 && await pg.evaluate(() => document.activeElement.matches('[data-cu-q]')), w + ': البحث بالاسم بيشتغل والكتابة ما بتنقطع');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ': بلا تمرير أفقي'); await browser.close();
  }
  { const b = require('fs').readFileSync(path.join(__dirname, '../../gmt-basketbar.js'), 'utf8'), m = require('fs').readFileSync(path.join(__dirname, '../../مستودع.html'), 'utf8'); ok(/deposit: 'وديعة عند حدا'/.test(b) && /<b>سجلّ الودائع<\/b>/.test(m), 'نفس الاسم بسلّة المسح والمستودع'); }
  // ── الموظّف: بلا عقد
  ({ pg, browser } = await H.open('مستودع.html', { init: H.STAFF_INIT + PRINT, wait: 5000 }));
  const st = await pg.evaluate(async no => { if (!window.GMTCustody) await new Promise(r => { const s = document.createElement('script'); s.src = 'gmt-custody.js'; s.onload = r; document.head.appendChild(s); }); const W = await GMTCustody.openDoc(no); return !!W; }, NO);
  ok(!st, 'الموظّف ما بيفتح فاتورة فرع تاني'); await browser.close();
  console.log(fails ? `FAIL ${fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 400)); process.exit(1); });
