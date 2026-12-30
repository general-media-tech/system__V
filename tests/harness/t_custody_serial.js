// (SH-Y01 · المالك 2714) رقم القطعة بالأمانة والإعارة: بينضاف للفاتورة ولتاريخ الجهاز، والرجوع والبيع بيسألوا أيّ رقم. الكمّيات والمخزون ما بينلمسوا.
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const get = p => H.call('/rest/v1/' + p, undefined, 'GET'), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed(), P = prods.map(p => String(p.id));
  const { pg, browser, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  if (!(await pg.evaluate(() => !!window.GMTCustody))) await pg.addScriptTag({ url: 'gmt-custody.js' });
  await H.call('/rest/v1/gmt_serials', [{ code: 'SOLD9988X', product_id: P[0], product_name: prods[0].name, status: 'sold', branch_key: 'haleb', history: [] }, { code: 'OTHER7766', product_id: P[3], product_name: 'غيره', status: 'in_stock', branch_key: 'haleb', history: [] }, { code: 'DAR5544XZ', product_id: P[0], product_name: prods[0].name, status: 'in_stock', branch_key: 'daraa', history: [] }], 'POST');
  const mk = (who, its) => pg.evaluate(async a => (await GMTCustody.create({ kind: 'consign', holder_name: a.who, branch_key: 'haleb', before: true, items: a.its })).rec.no, { who, its });
  const no = await mk('بلال', [{ pid: P[0], name: prods[0].name, barcode: prods[0].barcode, qty: 2 }, { pid: P[1], name: prods[1].name, barcode: prods[1].barcode, qty: 1 }]);
  const stock = JSON.stringify(await get('products?select=id,haleb&order=id.asc')), rec = async () => (await get('gmt_custody?no=eq.' + no + '&select=*'))[0], ser = async c => (await get('gmt_serials?code=eq.' + c + '&select=*'))[0];
  await pg.evaluate(x => GMTCustody.openDoc(x), no); await pg.waitForSelector('[data-doc-sn]');
  const add = async (sn, pid) => { await pg.click('[data-doc-sn]'); await pg.waitForSelector('.gmtask-b.pri'); await pg.evaluate(a => { const f = [...document.querySelectorAll('.gmtask-ov input,.gmtask-ov select')], i = f.find(e => e.tagName === 'INPUT'), s = f.find(e => e.tagName === 'SELECT'); i.value = a.sn; i.dispatchEvent(new Event('input', { bubbles: true })); if (s && a.pid) { s.value = a.pid; s.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('.gmtask-b.pri').click(); }, { sn, pid }); await sleep(1300); };
  await add('AB12 345-X', P[0]); let r = await rec(), s = await ser('AB12345X');
  ok(r.items[0].sn && r.items[0].sn[0].c === 'AB12345X' && !r.items[1].sn, 'الرقم انحفظ على منتجه بالفاتورة');
  ok(s && s.status === 'in_stock' && s.branch_key === 'haleb' && s.history.map(h => h.ev).join() === 'registered,custody_out' && s.history[1].ref === no, 'رقم جديد: تسجّل جهاز بالمخزون وبتاريخه «طلع أمانة» مع رقم الفاتورة');
  ok(/AB12345X/.test(await pg.innerText('[data-cu-view]')), 'والرقم ظاهر بالفاتورة');
  const same = async (sn, m) => { const b = JSON.stringify((await rec()).items); await add(sn, P[0]); ok(JSON.stringify((await rec()).items) === b, m); };
  await same('AB12345X', 'نفس الرقم مرّتين ⇒ مرفوض'); await same('SOLD9988X', 'رقم مبيوع ⇒ مرفوض'); await same('OTHER7766', 'رقم لمنتج مو بالفاتورة ⇒ مرفوض'); await same('DAR5544XZ', 'رقم مسجّل على فرع تاني ⇒ مرفوض'); await same(prods[0].barcode, 'باركود المنتج مو رقم قطعة ⇒ مرفوض');
  await add('CD67890Y', P[0]); await add('EF11223Z', P[1]); ok(!(await pg.$('[data-doc-sn]')), 'كلّ القطع انكتبت أرقامها ⇒ الزرّ بيختفي');
  const no2 = await mk('سامر', [{ pid: P[0], name: prods[0].name, barcode: '', qty: 1 }]), e2 = await pg.evaluate(async a => { await GMTCustody.openDoc(a); return document.querySelector('[data-cu-view]').dataset.cuView; }, no2); await sleep(300); await add('AB12345X');
  ok(e2 === no2 && !((await get('gmt_custody?no=eq.' + no2 + '&select=items'))[0].items[0].sn), 'قطعة لسّا برّا بفاتورة تانية ⇒ ما بتنسجّل مرّتين');
  // رجوع: كمّية ١ من ٢ مع اختيارين «رجعت» ⇒ مرفوض، وبعدها المختار بس
  await pg.evaluate(x => GMTCustody.openDoc(x), no); await pg.waitForSelector('[data-cu-back]'); await sleep(300); await pg.click('[data-cu-view] [data-cu-back]'); await pg.waitForSelector('.gmtask-b.pri');
  const set = v => pg.evaluate(v => { const f = [...document.querySelectorAll('.gmtask-ov input,.gmtask-ov select')], q = f.filter(e => e.tagName === 'INPUT'), l = f.filter(e => e.tagName === 'SELECT'); v.q.forEach((x, i) => { q[i].value = x; q[i].dispatchEvent(new Event('input', { bubbles: true })); }); v.s.forEach((x, i) => { l[i].value = x; l[i].dispatchEvent(new Event('change', { bubbles: true })); }); document.querySelector('.gmtask-b.pri').click(); }, v);
  await set({ q: ['1', '0'], s: ['1', '1', '0'] }); await sleep(500); ok(await pg.isVisible('.gmtask-b.pri') && (await rec()).items[0].back === 0, 'رقمين لقطعة وحدة ⇒ بيوقف وبيوضّح');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/cus_back.png' });
  await set({ q: ['1', '0'], s: ['0', '1', '0'] }); await sleep(1800); r = await rec();
  ok(r.items[0].back === 1 && !r.items[0].sn[0].st && r.items[0].sn[1].st === 'back' && !r.items[1].sn[0].st, 'رجعت القطعة المختارة بس'); ok((await ser('CD67890Y')).history.pop().ev === 'custody_back' && (await ser('AB12345X')).history.pop().ev === 'custody_out', 'وانكتب رجوعها بتاريخها هيّ بس');
  const sale = await pg.evaluate(async no => { const L = await GMTCustody.list('&no=eq.' + no); return (await GMTCustody.sold(L[0], { [L[0].items[1].pid]: 1 }, { [L[0].items[1].pid]: ['EF11223Z'] })).sale.length; }, no);
  r = await rec(); ok(sale === 1 && r.items[1].sold === 1 && r.items[1].sn[0].st === 'sold' && (await ser('EF11223Z')).history.pop().ev === 'custody_sold', 'المبيوعة تعلّم رقمها بالفاتورة وبتاريخها');
  ok(JSON.stringify(await get('products?select=id,haleb&order=id.asc')) === stock, 'ولا كمّية بالمخزون تغيّرت');
  const E = errs.filter(e => !/404|Failed to load/.test(e)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
