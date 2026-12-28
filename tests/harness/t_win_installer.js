// (SH-Y08) ملف تثبيت ويندوز: ترميز ومحتوى الملف + الأيقونة + زرّ التنزيل بشاشة «أرسل التطبيق»
const fs = require('fs'), path = require('path'); const H = require('./h.js'); const R = path.join(__dirname, '../..');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const buf = fs.readFileSync(path.join(R, 'gmt-install-windows.bat')), t = buf.toString('utf8');
  ok(!(buf[0] === 0xEF && buf[1] === 0xBB), 'بلا BOM');
  ok(Buffer.from(t, 'utf8').equals(buf), 'UTF-8 سليم');
  ok(!/[^\r]\n/.test(t), 'كلّ الأسطر CRLF');
  const ar = t.search(/[\u0600-\u06FF]/), cp = t.indexOf('chcp 65001 >nul');
  ok(cp > 0 && ar > cp, 'chcp 65001 قبل أوّل حرف عربي');
  ok(t.split('\r\n').filter(l => /[^\x00-\x7F]/.test(l)).length === 1, 'العربي بسطر الاسم فقط');
  ok(!/ExecutionPolicy|-enc\b|EncodedCommand|certutil|bitsadmin|Invoke-WebRequest|DownloadFile|\biex\b|WindowStyle|runas|reg add|schtasks/i.test(t), 'بلا أنماط مريبة');
  ok(t.includes("'--app=' + $env:GMT_URL") && /--app=%GMT_URL%/.test(t), 'وضع التطبيق --app');
  ok(/msedge\.exe/.test(t) && /chrome\.exe/.test(t), 'Edge أو Chrome');
  ok(/'Desktop','Programs'/.test(t), 'سطح المكتب وقائمة ابدأ');
  ok((t.match(/https?:\/\/[^\s"']+/g) || []).every(u => u.startsWith('https://general-media-tech.github.io/system__V/')), 'الروابط من موقعنا فقط');
  const ps = t.split('\r\n').find(l => l.startsWith('powershell.exe'));
  ok(!!ps && (ps.match(/"/g) || []).length === 2, 'أمر PowerShell بلا علامات تنصيص داخلية');
  const ico = fs.readFileSync(path.join(R, 'gmt-app.ico'));
  ok(ico.readUInt16LE(2) === 1 && ico.readUInt16LE(4) >= 5, 'أيقونة ICO متعدّدة المقاسات');

  await H.seed();
  const { browser, pg, errs } = await H.open('install.html?share=1', { w: 390, h: 844, wait: 2500 });
  const a = await pg.evaluate(() => { const x = document.querySelector('a[data-win]'); return x && [x.getAttribute('href'), x.getAttribute('download')]; });
  ok(a && a[0] === 'gmt-install-windows.bat' && /\.bat$/.test(a[1]), 'زرّ التنزيل بتبويب الموظّفين');
  if (a) { const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }).catch(() => null), pg.click('a[data-win]')]);
    ok(!!d && fs.readFileSync(await d.path()).equals(buf), 'الكبسة بتنزّل الملف نفسه بايت ببايت'); }
  await pg.click('button[data-k="1"]'); ok(!(await pg.$('a[data-win]')), 'ما بيظهر بتبويب المتجر');
  ok(!errs.length, 'بلا أخطاء JS ' + errs.join(' | '));
  await browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
