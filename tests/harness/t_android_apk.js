// (SH-Y03) ملف APK: موجود وموقّع وبصمته متل assetlinks · زرّه للموظّفين بأندرويد وشاشة الإرسال · المفتاح مو بالمستودع
const fs = require('fs'), path = require('path'), cp = require('child_process'); const H = require('./h.js'); const R = path.join(__dirname, '../..');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const AND = "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'});";
(async () => {
  const buf = fs.readFileSync(path.join(R, 'gmt-android.apk'));
  ok(buf.slice(0, 2).toString() === 'PK' && buf.includes('APK Sig Block 42'), 'APK سليم وموقّع (v2+)');
  const fp = JSON.parse(fs.readFileSync(path.join(R, 'android/assetlinks.json'), 'utf8'))[0].target.sha256_cert_fingerprints[0].replace(/:/g, '').toLowerCase();
  const seq = []; for (let i = buf.indexOf('APK Sig Block 42') - 20000 < 0 ? 0 : buf.indexOf('APK Sig Block 42') - 20000; i < buf.indexOf('APK Sig Block 42'); i++) if (buf[i] === 0x30 && buf[i + 1] === 0x82) { const L = buf.readUInt16BE(i + 2) + 4; if (L > 500 && L < 3000) seq.push(require('crypto').createHash('sha256').update(buf.slice(i, i + L)).digest('hex')); }
  ok(seq.includes(fp), 'بصمة شهادة الـAPK = assetlinks.json');
  const files = cp.execSync('git ls-files', { cwd: R, encoding: 'utf8', maxBuffer: 1 << 26 });
  ok(!/\.(jks|keystore|p12)$/m.test(files), 'ما في مفتاح توقيع بالمستودع');
  await H.seed();
  const see = async (u, o) => { const { browser, pg, errs } = await H.open(u, Object.assign({ w: 390, h: 844, wait: 1500 }, o)); const a = await pg.evaluate(() => { const x = document.querySelector('a[data-apk]'); return x && x.getAttribute('href'); });
    let same = null; if (a && !o) { const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }).catch(() => null), pg.click('a[data-apk]')]); same = !!d && fs.readFileSync(await d.path()).equals(buf); await pg.click('button[data-k="1"]'); same = same && !(await pg.$('a[data-apk]')); }
    await browser.close(); return { a, same, errs }; };
  const [s, d, st, pc] = await Promise.all([see('install.html?share=1'), see('install.html', { init: AND }), see('install.html?app=store', { init: AND }), see('install.html', { init: '' })]);
  ok(s.a === 'gmt-android.apk' && s.same, 'شاشة الإرسال: الكبسة بتنزّل الملف نفسه، وما بيظهر بتبويب المتجر');
  ok(d.a === 'gmt-android.apk', 'أندرويد: الزرّ ظاهر'); ok(!st.a, 'تطبيق المتجر: ما بيظهر'); ok(!pc.a, 'كمبيوتر: ما بيظهر');
  ok(![s, d, st, pc].some(x => x.errs.length), 'بلا أخطاء JS');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
