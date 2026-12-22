// (INV-F39a) عقد مكوّن مستقل فقط: كتابة/ماسح USB (Enter)/لصق متعدد الأسطر/Luhn/غموض/تكرار/كمية/Callback.
// لا يفتح فاتورة ولا يكتب إلى import_log أو gmt_serials؛ الفحص الحيّ غير مطلوب هنا.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const W of [390, 1366]) {
    const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 });
    try {
      await pg.evaluate(() => {
        window.GMTScan = undefined; // جهاز الاختبار بلا كاميرا: يجب إخفاء الزر لا كسر النافذة.
        window.__seSaved = null; window.__seChecks = []; window.__seWrites = [];
        const nativeFetch = window.fetch;
        window.fetch = function (url, opts) {
          const method = String((opts && opts.method) || 'GET').toUpperCase();
          if (/gmt_serials/.test(String(url)) && !['GET', 'HEAD'].includes(method)) window.__seWrites.push(method);
          return nativeFetch.apply(this, arguments);
        };
        window.GMTSerialEntry.open({
          product: { id: 'TEST-S', name: 'منتج تسلسلي تجريبي', serial_req: 'serial' }, qty: 3,
          existing: [],
          check: async code => { window.__seChecks.push(code); return { ok: true }; },
          onSave: async list => { window.__seSaved = list; }
        });
      });
      const initial = await pg.evaluate(() => ({
        modal: !!document.querySelector('#gmt-serial-entry[data-gmt-modal]'),
        camera: getComputedStyle(document.querySelector('#gmt-serial-entry [data-se-cam]')).display,
        photo: getComputedStyle(document.querySelector('#gmt-serial-entry [data-se-photo]')).display
      }));
      ok(initial.modal && initial.camera === 'none' && initial.photo === 'none', `${W}: النافذة تعمل والكاميرا/الصورة مخفيتان عند عدم توفرهما`);

      await pg.evaluate(() => {
        const input = document.querySelector('#gmt-serial-entry [data-se-in]');
        const ev = new Event('paste', { bubbles: true, cancelable: true });
        Object.defineProperty(ev, 'clipboardData', { value: { getData: () => 'SN:ABC12345\nSN:ABC12346\nSN:ABC12347' } });
        input.dispatchEvent(ev);
      });
      await sleep(900);
      let st = await pg.evaluate(() => ({
        rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length,
        codes: [...document.querySelectorAll('#gmt-serial-entry [data-se-list] span[dir="ltr"]')].map(x => x.textContent.trim())
      }));
      ok(st.rows === 3, `${W}: لصق ٣ أسطر أضاف ٣ أرقام (${st.rows})`);

      await pg.evaluate(() => {
        const input = document.querySelector('#gmt-serial-entry [data-se-in]');
        input.value = 'SN:ABC12345';
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      });
      await sleep(250);
      st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent }));
      ok(st.rows === 3 && /مكرّر/.test(st.msg), `${W}: قارئ USB/Enter يرفض الرقم المكرر`);

      await pg.evaluate(() => {
        window.GMTAsk = { choose: async (_message, opts) => { window.__seChoiceOpts = opts; return '0'; } };
        const input = document.querySelector('#gmt-serial-entry [data-se-in]');
        input.value = 'S/N:XYZ12345 and S/N:XYZ12346';
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      });
      await sleep(350);
      st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, choices: window.__seChoiceOpts && window.__seChoiceOpts.choices }));
      ok(st.rows === 3 && st.choices && st.choices.length === 2 && ['k', 't', 'pri'].every(k => k in st.choices[0]), `${W}: القراءة الملتبسة تطلب اختياراً صريحاً ببنية GMTAsk.choose`);

      await pg.evaluate(() => document.querySelector('#gmt-serial-entry [data-se-ok]').click());
      await sleep(250);
      st = await pg.evaluate(() => ({ saved: window.__seSaved, checks: window.__seChecks, writes: window.__seWrites, closed: !document.getElementById('gmt-serial-entry') }));
      ok(st.saved && st.saved.length === 3 && st.saved.every(x => x.kind === 'serial'), `${W}: onSave يستلم قائمة {code,kind} فقط`);
      ok(st.checks.length === 3 && st.writes.length === 0 && st.closed, `${W}: check يُستدعى لكل رقم ولا توجد أي كتابة لـgmt_serials`);

      // IMEI بخوارزمية Luhn: الرقم ذو checksum خاطئ لا يُقبل حتى مع وسم IMEI.
      await pg.evaluate(() => {
        window.__imeiSaved = null; window.__imeiChoiceCalls = 0;
        window.GMTAsk = { choose: async () => { window.__imeiChoiceCalls++; return '0'; } };
        GMTSerialEntry.open({ product: { name: 'كاميرا IMEI', serial_req: 'imei' }, qty: 1,
          onSave: async list => { window.__imeiSaved = list; } });
      });
      await pg.evaluate(() => {
        const input = document.querySelector('#gmt-serial-entry [data-se-in]'); input.value = 'IMEI:490154203237519';
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      });
      await sleep(250);
      st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent, choices: window.__imeiChoiceCalls }));
      ok(st.rows === 0 && st.choices === 0 && /IMEI|رقم|⛔/.test(st.msg), `${W}: IMEI غير صحيح Luhn مرفوض ولا يمكن تجاوز التحقق باختيار غامض`);
      await pg.evaluate(() => {
        const input = document.querySelector('#gmt-serial-entry [data-se-in]'); input.value = '490154203237518';
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      });
      await sleep(250);
      st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent }));
      ok(st.rows === 1, `${W}: IMEI صالح Luhn مقبول`);
      await pg.evaluate(() => {
        const input = document.querySelector('#gmt-serial-entry [data-se-in]'); input.value = '356938035643809';
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      });
      await sleep(250);
      st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent }));
      ok(st.rows === 1 && /اكتملت/.test(st.msg), `${W}: احترام حدّ الكمية بعد إدخال IMEI صالح`);
      await pg.keyboard.press('Escape'); await sleep(100);
      ok(await pg.evaluate(() => !document.getElementById('gmt-serial-entry')), `${W}: Escape يغلق النافذة`);
      await pg.evaluate(() => { GMTSerialEntry.open({ product: { name: 'رجوع' }, qty: 1, onSave: async () => {} }); history.back(); });
      await sleep(150);
      ok(await pg.evaluate(() => !document.getElementById('gmt-serial-entry')), `${W}: حدث رجوع المتصفح/الهاتف يغلق النافذة`);
      ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, `${W}: لا أخطاء تشغيل JavaScript`);
    } finally { await browser.close(); }
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
