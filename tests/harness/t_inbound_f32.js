// (ORD-F32 · المالك seq A1391 · A1392 · A1399) «شحنة جاية إلي» = أوردر جاي إلنا بكلّ قواعده:
//  ① نافذة لحالها (data-gmt-modal) والإيصال بينرفع جوّاها ⇐ الرقم والمرسل والفرع بيتعبّوا لحالهن
//  ② «شو هي؟» فيها فواتير الشراء الفوريّة الجاية والنقل الجاي ⇐ الربط بيروح للفاتورة نفسها (ما في سطر مكرّر) + الصورة بمستنداتها
//  ③ عرض الإيصال = نفس نافذة إيصال الأوردر (#receiptViewer جوّا الصفحة: صورة + معلومات + تنزيل) — مو تبويب جديد
//  ④ السبب الجذري لـ«ما في حالة»: آخر ٤ أرقام جوالنا ناقصة ⇐ شريط أحمر 🛑 ⇐ بتنكتب مرّة ⇐ بينحفظ وبيختفي
//  ⑤ موبايل ٣٩٠: النافذة بلا تمرير أفقي · لا أخطاء JS
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  await H.seed();
  const T1 = '55555555-5555-4555-8555-555555555555', F1 = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb';
  await H.call('/rest/v1/import_log', [{ id: 9901, inv_number: 'PO-T-9901', inv_type: 'instant', status: 'transit', supplier: 'مورّد تجربة', inv_date: '2026-12-05', total_amount: 50, cash_payment: 50, dest_branch: 'haleb', items_count: 1, total_qty: 1, items_snapshot: [{ name: 'عدسة أوبن بوكس', qty: 1 }] }]);
  await H.call('/rest/v1/branch_stock_transfers', [{ id: T1, transfer_number: 'TRF-F32-1', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', title: 'نقل تجربة', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/gmt_shipments', [{ id: F1, ref_type: 'inbound', ref_id: F1, shipping_company: 'المفتي', tracking_number: '600999', ref_no: '600999', sender_name: 'مرسل بصورة', reason: 'sent', dest_branch: 'haleb', doc_path: 'po/in-bbbbbbbb/x.jpg', voided: false, received_at: null, created_by: 'محمد', created_at: new Date().toISOString(),
    carrier_live: { cls: 'road', provider: 'mufti', status: 'بالطريق', sender: { desc: 'مرسل بصورة', info: 'دمشق' }, receiver: { info: 'حلب-الفرقان' } } }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 860, wait: 10000 });
  await pg.evaluate(() => { window.__toasts = []; const st = window.showToast; window.showToast = (m, k) => { window.__toasts.push(m); try { st && st(m, k); } catch (_) {} };
    window.__read = { tracking: { status: 'barcode', number: '600111' } }; GMTReceipt.readMufti = async () => window.__read;
    GMTMuftiLive.fetch = async (nums) => { const o = {}; nums.forEach(n => { n = n && typeof n === 'object' ? n.n : n; if (n === '600111') o[n] = { found: true, level: 2, status: 'بالطريق', sender: { desc: 'أبو علي', info: 'دمشق-الميدان' }, receiver: { info: 'حلب-الفرقان' } }; }); return o; };
    GMTPoDocs.urlOf = async (p) => 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    GMTAsk.prompt = async () => '0993 12 1234'; });
  await pg.evaluate(() => switchTab('inbound')); await sleep(1500);
  /* ④ الشريط الأحمر */
  const ban = await pg.evaluate(() => { const b = document.querySelector('#inbound-head [data-in-us4]'); return b ? b.innerText : ''; });
  ok(/تتبّع المفتي واقف/.test(ban), '④ آخر ٤ أرقام جوالنا ناقصة ⇐ شريط أحمر «🛑 تتبّع المفتي واقف»: ' + ban.slice(0, 60));
  /* ① النافذة */
  await pg.evaluate(() => document.querySelector('#inbound-head [data-in-add]').click()); await sleep(700);
  const w1 = await pg.evaluate(() => { const w = document.getElementById('gmt-inwin'); if (!w) return null; const opts = [...w.querySelectorAll('[data-inw="kind"] option')].map(o => o.value);
    return { modal: w.hasAttribute('data-gmt-modal'), zone: !!w.querySelector('[data-inw-zone] input[type=file]'), po: opts.includes('po:9901'), trf: opts.some(v => v === 'trf:' + '55555555-5555-4555-8555-555555555555'), free: opts.includes('sent') && opts.includes('ret'),
      over: document.documentElement.scrollWidth > window.innerWidth + 1 || w.scrollWidth > w.clientWidth + 1 }; });
  ok(w1 && w1.modal && w1.zone, '① «➕ شحنة جاية إلي» ⇐ نافذة لحالها (data-gmt-modal) وفيها خانة صورة الإيصال: ' + JSON.stringify(w1));
  ok(w1 && w1.po && w1.trf && w1.free, '② «شو هي؟» فيها فاتورة الشراء الفوريّة الجاية + النقل الجاي + بلا فاتورة: ' + JSON.stringify(w1 && { po: w1.po, trf: w1.trf }));
  ok(w1 && !w1.over, '⑤ ٣٩٠: النافذة بلا تمرير أفقي');
  await pg.setInputFiles('#gmt-inwin [data-inw-file]', { name: 'r.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([255, 216, 255, 217]) }); await sleep(1500);
  const f1 = await pg.evaluate(() => { const q = k => (document.querySelector('#gmt-inwin [data-inw="' + k + '"]') || {}).value; const th = document.querySelector('#gmt-inwin [data-inw-thumb]');
    return { n: q('number'), s: q('sender_name'), d: q('dest_branch'), note: q('note'), th: th && th.style.display !== 'none', st: (document.querySelector('#gmt-inwin [data-inw-st]') || {}).textContent }; });
  ok(f1.n === '600111' && f1.s === 'أبو علي' && f1.d === 'haleb' && /دمشق-الميدان/.test(f1.note) && f1.th, '① الصورة جوّا النافذة ⇐ الرقم + المرسل + الفرع + مكتبه بيتعبّوا قدّامك: ' + JSON.stringify(f1));
  /* ② ربط بفاتورة الشراء */
  await pg.evaluate(() => { const s = document.querySelector('#gmt-inwin [data-inw="kind"]'); s.value = 'po:9901'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(200);
  const hid = await pg.evaluate(() => ({ sn: document.querySelector('#gmt-inwin [data-inw-row="sender_name"]').style.display, ok: document.querySelector('#gmt-inwin [data-inw-ok]').textContent }));
  ok(hid.sn === 'none' && /فاتورة الشراء/.test(hid.ok), '② اخترت فاتورة الشراء ⇐ خانة المرسل بتختفي (المورّد معروف) والزرّ «🔗 اربط»: ' + hid.ok);
  await pg.evaluate(() => document.querySelector('#gmt-inwin [data-inw-ok]').click()); await sleep(2500);
  const po = (await get('import_log', 'id=eq.9901'))[0] || {}, docs = await get('gmt_po_docs', 'invoice_id=eq.9901'), inb = await get('gmt_shipments', 'tracking_number=eq.600111');
  ok(po.tracking_number === '600111' && po.shipping_company === 'المفتي' && docs.length === 1 && docs[0].kind === 'receipt' && !inb.length && !(await pg.evaluate(() => !!document.getElementById('gmt-inwin'))),
    '② انربط الإيصال بفاتورة الشراء نفسها (رقم + صورة بمستنداتها) وما انعمل سطر مكرّر: ' + JSON.stringify({ n: po.tracking_number, docs: docs.length, dup: inb.length }));
  /* ② ربط بالنقل (رقم مكتوب بلا صورة) */
  await pg.evaluate(() => document.querySelector('#inbound-head [data-in-add]').click()); await sleep(600);
  await pg.evaluate(id => { const w = document.getElementById('gmt-inwin'); const s = w.querySelector('[data-inw="kind"]'); s.value = 'trf:' + id; s.dispatchEvent(new Event('change', { bubbles: true }));
    w.querySelector('[data-inw="number"]').value = '600222'; w.querySelector('[data-inw-ok]').click(); }, T1); await sleep(2200);
  const sh = (await get('gmt_shipments', 'ref_type=eq.transfer&ref_id=eq.' + T1))[0] || {};
  ok(sh.tracking_number === '600222' && sh.ref_no === 'TRF-F32-1', '② النقل الجاي ⇐ انربط إيصاله بالنقل (gmt_shipments transfer): ' + JSON.stringify({ n: sh.tracking_number, r: sh.ref_no }));
  /* ② ناقص رقم مع فاتورة ⇐ خطأ جوّا النافذة */
  await pg.evaluate(() => document.querySelector('#inbound-head [data-in-add]').click()); await sleep(600);
  const e3 = await pg.evaluate(() => { const w = document.getElementById('gmt-inwin'), s = w.querySelector('[data-inw="kind"]'); const o = [...s.options].find(x => /^po:/.test(x.value)); if (!o) return 'no-po';
    s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); w.querySelector('[data-inw="number"]').value = ''; w.querySelector('[data-inw-ok]').click(); return w.querySelector('[data-inw-err]').textContent; });
  ok(/رقم الإيصال/.test(e3) && await pg.evaluate(() => !!document.getElementById('gmt-inwin')), '② ربط بفاتورة بلا رقم ⇐ رسالة جوّا النافذة (ما بتسكّر): ' + e3);
  await pg.evaluate(() => document.querySelector('#gmt-inwin [data-inw-x]').click()); await sleep(300);
  ok(await pg.evaluate(() => !document.getElementById('gmt-inwin')), '① «→ رجوع» بيسكّر النافذة بلا ما يسجّل شي');
  /* ③ عرض الإيصال */
  await pg.evaluate(() => document.querySelector('[data-in-sub="in"]').click()); await sleep(500);
  await pg.evaluate(id => document.querySelector('[data-free-doc="' + id + '"]').click(), F1); await sleep(900);
  const rv = await pg.evaluate(() => { const w = document.getElementById('receiptViewer'); return w ? { modal: w.hasAttribute('data-gmt-modal'), img: !!w.querySelector('img'), txt: w.innerText.replace(/\s+/g, ' ') } : null; });
  ok(rv && rv.modal && rv.img && /إيصال الشحن/.test(rv.txt) && /600999/.test(rv.txt) && /بالطريق/.test(rv.txt) && /تنزيل/.test(rv.txt) && /محمد/.test(rv.txt),
    '③ عرض الإيصال = نافذة إيصال الأوردر جوّا الصفحة (صورة + رقم + حالة + مين رفعه + تنزيل): ' + JSON.stringify(rv && rv.txt.slice(0, 120)));
  await pg.evaluate(() => document.querySelector('#receiptViewer [data-rv-x]').click()); await sleep(200);
  ok(await pg.evaluate(() => !document.getElementById('receiptViewer')), '③ «إغلاق» بيسكّرها');
  await pg.evaluate(() => GMTInbound.rcptPo(9901)); await sleep(900);
  const rv2 = await pg.evaluate(() => { const w = document.getElementById('receiptViewer'); return w ? w.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/PO-T-9901/.test(rv2) && /600111/.test(rv2), '③ إيصال فاتورة الشراء بنفس النافذة (من مستنداتها): ' + rv2.slice(0, 90));
  await pg.evaluate(() => { const w = document.getElementById('receiptViewer'); if (w) w.remove(); });
  /* ④ اكتب آخر ٤ أرقام */
  await pg.evaluate(() => document.querySelector('#inbound-head [data-in-us4]').click()); await sleep(1800);
  const set = (await get('gmt_settings', 'key=eq.mufti_phone4'))[0] || {};
  const ban2 = await pg.evaluate(() => !!document.querySelector('#inbound-head [data-in-us4]'));
  ok(set.value === '1234' && !ban2, '④ كتبتها مرّة ⇐ انحفظت (آخر ٤) والشريط الأحمر راح: ' + JSON.stringify({ v: set.value, ban: ban2 }));
  const real = errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
