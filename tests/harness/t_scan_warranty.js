// (LNS-F50 · seq 2660 «دربلي القارئ على باركودات الكفالة يتعلم يقرأها») سيريال صافي من كلّ أشكال الباركود · رمز شهادة الكفالة · بحث متسامح — الأرقام مخترعة
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SCAN = /const SCAN = `([\s\S]*?)`;\n/.exec(fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'))[1].replace(/\\\\/g, '\\')
  .replace("const P = {", "const P = { ']':'BracketRight','#':'Digit3','(':'Digit9',')':'Digit0','&':'Digit7',").replace('/[A-Z?:_]/', '/[A-Z?:_#()&]/').replace("if (o.lay === 'ar' && ch === '/') key = 'ظ';", "if (o.lay === 'ar' && ch === '/') key = 'ظ'; if (o.lay === 'ar' && ch === ']') key = 'د';");
(async () => {
  await H.seed();
  const W = (short_id, serial_no, x) => Object.assign({ short_id, customer_name: 'زبون ' + short_id, product_name: 'كاميرا ' + short_id, serial_no, invoice_no: '1', purchase_date: '2026-12-01', expiry_date: '2027-12-01', status: 'active' }, x);
  await H.call('/rest/v1/warranties', [W('WTESTA1', 'Sn-11112222333344445555'), W('WTESTB2', ']C121280000000017'), W('WTESTC3', '063031009999')]);
  const o = await H.open('guarantee.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg; await pg.evaluate(SCAN);
  const S = c => pg.evaluate(c => GMTWedge.serial(c), c);
  for (const [c, w, m] of [['Sn-11112222333344445555', '11112222333344445555', 'Sn-'], ['S/N: 063031009999', '063031009999', 'S/N:'], ['Serial No. 063031009999', '063031009999', 'Serial No.'], [']C121280000000017', '280000000017', 'نوع الباركود + (21)'], ['21280000000017', '280000000017', 'كانون: 21 + ١٢ رقم'],
    ['(21)280000000017', '280000000017', '(21) مكتوبة'], ['010496099961794721280000000017', '280000000017', 'باركود المنتج + السيريال سوا'], ['SN123456789012', '123456789012', 'SN لازقة برقم طويل'], ['SN4GPYZ77', 'SN4GPYZ77', 'سيريال أوّله SN بلا فاصل ما بينقصّ'], ['4960999617947', '4960999617947', 'باركود المنتج بيضلّ متل ما هو'], ['https://x.y/guarantee.html?w=WTESTA1', '', 'رابط ⇐ مو سيريال']])
    { const g = await S(c); ok(g === w, m + ' ⇐ ' + (g || 'ولا شي')); }
  const val = () => pg.evaluate(() => document.getElementById('serialNo').value), clr = () => pg.evaluate(() => { document.getElementById('serialNo').value = ''; document.activeElement && document.activeElement.blur(); });
  const card = async () => { await pg.waitForTimeout(1300); return pg.evaluate(() => { const c = document.querySelector('[data-scan-card]'), t = c ? c.textContent + [...c.querySelectorAll('a')].map(a => a.getAttribute('href')).join(' ') : ''; document.querySelectorAll('#gmt-scancard [data-close],#gmt-scancard .gmt-modal-x').forEach(x => x.click()); return t; }); };
  /* الخانة: كلّ الأشكال بتكتب السيريال الصافي */
  for (const [c, x, w, m] of [[']C121280000000017', {}, '280000000017', 'خانة السيريال: نوع الباركود ما بينكتب'], [']C121280000000017', { lay: 'ar' }, '280000000017', 'خانة السيريال + كيبورد عربي'], ['Sn-11112222333344445555', { lay: 'ar' }, '11112222333344445555', 'خانة السيريال: Sn- + عربي']])
    { await clr(); await pg.evaluate(([c, x]) => __scan(c, x), [c, Object.assign({ el: '#serialNo' }, x)]); await pg.waitForTimeout(250); const g = await val(); ok(g === w, m + ' ⇐ ' + g); }
  await clr(); await pg.evaluate(c => __scan(c, {}), ']C121280000000017'); await pg.waitForTimeout(250); ok(await val() === '280000000017', 'المؤشّر برّا الخانات ⇐ السيريال راح لخانته: ' + await val());
  /* رمز شهادة الكفالة */
  const URL = 'https://system.example/guarantee.html?w=WTESTA1';
  for (const x of [{}, { lay: 'ar' }, { el: '#serialNo' }]) { await clr(); await pg.evaluate(([c, x]) => __scan(c, x), [URL, x]); const t = await card(); ok(/كاميرا WTESTA1/.test(t) && /guarantee\.html\?w=WTESTA1/.test(t), 'رمز الشهادة ⇐ بطاقة الكفالة ' + JSON.stringify(x)); ok(await val() === '', 'والرابط ما انكتب بالسيريال'); }
  const e1 = o.errs.filter(x => !/Failed to load|status of|Estimating/.test(x)); ok(!e1.length, 'لا أخطاء ' + e1.slice(0, 2)); await o.browser.close();
  /* أيّ صفحة: السيريال ⇐ كفالته ولو انحفظت بشكل قديم */
  const q = await H.open('orders.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4500 }); await q.pg.evaluate(SCAN);
  for (const [c, w] of [['11112222333344445555', 'WTESTA1'], ['280000000017', 'WTESTB2'], [']C121280000000017', 'WTESTB2'], ['SN-063031009999', 'WTESTC3'], ['010496099961794721063031009999', 'WTESTC3']]) {
    await q.pg.evaluate(c => { document.activeElement && document.activeElement.blur(); return __scan(c, {}); }, c); await q.pg.waitForTimeout(1500);
    const t = await q.pg.evaluate(() => (document.querySelector('[data-scan-card]') || {}).textContent || ''); ok(t.includes('كاميرا ' + w), c + ' ⇐ كفالته ' + w); }
  /* فاصل GS1 (Ctrl+]) بنصّ الكود ما بيضيّع أوّله */
  const g = await q.pg.evaluate(async () => { let got = ''; GMTWedge.on(c => { got = c; }, { minLen: 6 }); const f = (key, code, ctrlKey) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code, ctrlKey: !!ctrlKey, bubbles: true, cancelable: true })), P = () => new Promise(r => setTimeout(r, 8));
    for (const ch of '0104960999617947') { f(ch, 'Digit' + ch); await P(); } f('Control', 'ControlLeft', true); await P(); f(']', 'BracketRight', true); await P(); for (const ch of '21063031009999') { f(ch, 'Digit' + ch); await P(); } f('Enter', 'Enter'); await P(); return got; });
  ok(g === '010496099961794721063031009999', 'فاصل بنصّ الباركود ⇐ الكود كامل: ' + g); await q.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
