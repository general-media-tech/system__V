// طابعة YHK: ترتيب البتّات · أمر GS v 0 · صفحة الربط مع بلوتوث وهميّ (ما في جهاز حقيقي).
const path = require('path');
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const t = (n, c) => { if (c) pass++; else { fail++; console.log('✘ ' + n); } };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.__sent = [];
    const tx = { uuid: '49535343-8841-43f4-a8d4-ecbe34729bb3', properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async u => { window.__sent.push(Array.from(u)); } };
    const gatt = { connected: false, connect: async () => { gatt.connected = true; return { getPrimaryServices: async () => [{ uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455', getCharacteristics: async () => [tx] }] }; }, disconnect() { gatt.connected = false; } };
    Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async o => { window.__opt = o; return { name: 'YHK-TEST', gatt }; } } });
  });
  await p.goto('file://' + path.join(__dirname, '../../', 'طابعة_القطة.html'));
  const r = await p.evaluate(() => {
    const px = new Uint8ClampedArray(384 * 4).fill(255); px.set([0, 0, 0, 255], 0); px.set([0, 0, 0, 255], 9 * 4);
    const bits = GMTYhk._bits(px, 384, 1); return { b0: bits[0], b1: bits[1], n: bits.length, job: Array.from(GMTYhk._job(bits, 300)).slice(0, 14) };
  });
  t('أيسر نقطة = البت الأعلى', r.b0 === 0x80 && r.b1 === 0x40 && r.n === 48);
  t('GS v 0 · عرض ٤٨ بايت · الارتفاع', r.job.join() === [27, 64, 29, 73, 240, 25, 29, 118, 48, 0, 48, 0, 44, 1].join());
  await p.click('#ble'); await p.waitForFunction(() => /مربوطة: YHK-TEST/.test(document.getElementById('st').textContent));
  t('الفلترة بالاسم YHK وخدمة ISSC', await p.evaluate(() => __opt.filters[0].namePrefix === 'YHK' && __opt.optionalServices[0].startsWith('49535343')));
  await p.click('#test'); await p.waitForFunction(() => /انبعتت/.test(document.getElementById('st').textContent), null, { timeout: 20000 });
  const s = await p.evaluate(() => ({ max: Math.max(...__sent.map(x => x.length)), all: __sent.flat() }));
  t('دفعات ≤ ١٨٠ بايت', s.max <= 180);
  const i = s.all.join().indexOf([29, 118, 48, 0, 48, 0].join()); t('انبعت أمر الصورة', i >= 0);
  t('ما منبعت ##UPPG', s.all.join().indexOf([27, 35, 35, 85].join()) < 0);
  t('بلا أخطاء بالصفحة', !errs.length);
  await b.close();
  console.log(fail ? `FAIL ${fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})();
