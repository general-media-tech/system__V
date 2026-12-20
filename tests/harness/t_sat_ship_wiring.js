// ORD-F49c — ربط قارئ سات بنافذة الشحن: حالات العرض، اختيار المرشّح، وعدم تلويث قارئي المفتي/القدموس.
const H = require('./h.js');
const assert = require('node:assert/strict');
let pass = 0;
const ok = (v, m) => { assert.ok(v, m); pass++; };
(async () => {
  await H.seed();
  const [order] = await H.call('/rest/v1/gmt_orders', [{ name: 'اختبار سات', phone: '0933000000', product: 'كاميرا', qty: 1, price: 100, status: 'pending', branch: 'حلب', address: 'دمشق' }]);
  const { browser, pg, errs, r404 } = await H.open('orders.html', { w: 390, h: 844, wait: 4500, mobile: true, init: H.ADMIN_INIT });
  try {
    await pg.evaluate(id => openShipModal(id), order.id);
    const run = async status => pg.evaluate(async status => {
      const sel = document.getElementById('ship-company'), inp = document.getElementById('ship-tracking');
      sel.value = 'سات'; sel.dataset.auto = '1'; inp.value = ''; _shipRcptAuto = false;
      const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'sat-' + status + '.jpg', { type: 'image/jpeg' });
      _shipOrig = file; _shipRcptFile = file; _shipEarly = null; _shipPre = null; _shipScan = null; _shipCoGen++;
      let calls = 0;
      GMTReceipt.readSat = async (f, opts) => {
        calls++;
        if (status === 'barcode' || status === 'differ') opts.onTracking({ status: 'barcode', number: 'SAT115861072' });
        const tracking = {
          barcode: { status: 'barcode', number: 'SAT115861072', candidates: ['SAT115861072'] },
          match: { status: 'match', number: 'SAT115861072', candidates: ['SAT115861072'] },
          printed: { status: 'printed', number: 'SAT220000001', candidates: ['SAT220000001'] },
          differ: { status: 'differ', number: null, candidates: ['SAT115861072', 'SAT220000001'] },
          ambiguous: { status: 'ambiguous', number: null, candidates: ['SAT220000001', 'SAT330000004'] },
          none: { status: 'none', number: null, candidates: [] }
        }[status];
        return { company: 'سات', type: { kind: 'sat', why: 'ملصق سات' }, reader: 'sat', barcode: ['barcode', 'match', 'differ'].includes(status) ? { number: 'SAT115861072', raw: 'SAT115861072' } : null,
          printed: ['printed', 'match', 'differ'].includes(status) ? { number: status === 'match' ? 'SAT115861072' : 'SAT220000001' } : null, tracking, text: '' };
      };
      window.applyDetectedShipFrom = () => 'ignored';
      shipStartEarlyRead(file);
      await shipReadTracking(false);
      return { company: sel.value, value: inp.value, auto: _shipRcptAuto, text: document.getElementById('ship-track-auto').innerText,
        buttons: document.querySelectorAll('#ship-track-auto button').length, calls, reading: _shipReading };
    }, status);
    const barcode = await run('barcode');
    ok(barcode.company === 'سات' && barcode.value === 'SAT115861072' && barcode.auto, 'باركود سات يملأ الخانة تلقائياً ويحافظ على شركة سات');
    ok(barcode.text.includes('من الباركود') && barcode.calls === 1 && !barcode.reading, 'نتيجة الباركود تظهر وينتهي مسار القراءة');
    const match = await run('match');
    ok(match.value === 'SAT115861072' && match.auto && match.text.includes('تطابق الرقم المطبوع مع الباركود'), 'تطابق الباركود والمطبوع يظهر نجاح التحقق ويملأ الرقم');
    const printed = await run('printed');
    ok(printed.value === 'SAT220000001' && printed.auto && printed.text.includes('مقروء من النصّ المطبوع'), 'OCR المطبوع يملأ مع تنبيه المراجعة');
    const differ = await run('differ');
    ok(differ.value === '' && !differ.auto && differ.buttons === 2, 'اختلاف الباركود والمطبوع يسحب التعبئة ويعرض الرقمين للاختيار');
    await pg.locator('#ship-track-auto button').first().click();
    ok((await pg.locator('#ship-tracking').inputValue()) === 'SAT115861072', 'اختيار مرشّح الاختلاف يضع الرقم يدوياً');
    const ambiguous = await run('ambiguous');
    ok(ambiguous.value === '' && ambiguous.buttons === 2 && ambiguous.text.includes('أكثر من رقم سات'), 'التباس OCR يعرض الخيارات ولا يختار بصمت');
    const none = await run('none');
    ok(none.value === '' && none.text.includes('اكتبه يدوياً'), 'غياب القراءة يطلب إدخالاً يدوياً واضحاً');

    const guards = await pg.evaluate(async () => {
      let satCalls = 0;
      const old = { sat: GMTReceipt.readSat, other: GMTReceipt.readOther, mufti: GMTReceipt.readMufti };
      GMTReceipt.readSat = async () => { satCalls++; return {}; };
      GMTReceipt.readOther = async (_f, o) => ({ company: o.company, type: { kind: 'qadmous' }, tracking: { status: 'none' }, reader: 'other' });
      GMTReceipt.readMufti = async () => ({ company: 'المفتي', type: { kind: 'mufti' }, tracking: { status: 'none' }, reader: 'mufti' });
      const file1 = new File([new Uint8Array([1])], 'q.jpg', { type: 'image/jpeg' });
      const sel = document.getElementById('ship-company');
      sel.value = 'القدموس'; sel.dataset.auto = '1'; _shipOrig = file1; _shipRcptFile = file1; _shipEarly = null; _shipCoGen++;
      shipStartEarlyRead(file1); await _shipEarly.p;
      const q = satCalls;
      const file2 = new File([new Uint8Array([2])], 'm.jpg', { type: 'image/jpeg' });
      sel.value = 'المفتي'; sel.dataset.auto = '1'; _shipOrig = file2; _shipRcptFile = file2; _shipEarly = null; _shipCoGen++;
      shipStartEarlyRead(file2); await _shipEarly.p;
      const m = satCalls;
      GMTReceipt.readSat = old.sat; GMTReceipt.readOther = old.other; GMTReceipt.readMufti = old.mufti;
      return { q, m };
    });
    ok(guards.q === 0 && guards.m === 0, 'القدموس والمفتي لا يستدعيان قارئ سات');

    const prompt = await pg.evaluate(async () => {
      const sel = document.getElementById('ship-company'), inp = document.getElementById('ship-tracking');
      sel.value = 'سات'; inp.value = '123456789';
      let calls = 0; const old = window.GMTAsk;
      window.GMTAsk = Object.assign({}, old, { confirm: async message => { calls++; window.__satConfirmMessage = message; return false; } });
      await confirmShippingRun(); window.GMTAsk = old;
      return { calls, message: window.__satConfirmMessage, value: inp.value };
    });
    ok(prompt.calls === 1 && prompt.message.includes('SAT + ٩ أرقام') && prompt.value === '123456789', 'الحفظ يعرض تنبيهاً لرقم سات غير مطابق');
    const continued = await pg.evaluate(async () => {
      const oldConfirm = GMTAsk.confirm, oldFind = orders.findIndex;
      let searched = false;
      GMTAsk.confirm = async () => false;
      orders.findIndex = function () { searched = true; return -1; };
      document.getElementById('ship-company').value = 'سات';
      document.getElementById('ship-tracking').value = '123456789';
      try { await confirmShippingRun(); }
      finally { GMTAsk.confirm = oldConfirm; orders.findIndex = oldFind; }
      return searched;
    });
    ok(continued, 'رفض نافذة التنبيه لا يمنع متابعة مسار الحفظ');
    const realErrs = errs.filter(e => !/status of (400|503)/.test(e));   // ضجيج الـharness: مرحّل التلغرام (503) مقصود
    ok(realErrs.length === 0, 'لا أخطاء JavaScript: ' + realErrs.join(' | '));
    ok(r404.length === 0, 'لا موارد 404: ' + r404.join(', '));
    console.log(`ALL PASS (${pass})`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
