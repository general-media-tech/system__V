// SH-F74 (المالك seq 3016/3017): رابط أو QR واحد ⇐ كبسة وحدة ⇐ نافذة التثبيت الأصلية، والآيباد خطوتين
const { chromium } = require('playwright'); const B = 'http://127.0.0.1:' + (process.env.BASE_PORT || 8767); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const br = await chromium.launch(), S = process.env.SHOT;
  const open = async (q, ua, w) => { const c = await br.newContext({ viewport: { width: w || 390, height: 844 }, userAgent: ua, serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(B + '/install.html' + q); await p.waitForTimeout(500); return p; };
  const AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', IPAD = 'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 Version/12.1 Safari/604.1';
  let p = await open('', AND); ok(await p.getAttribute('link[rel=manifest]', 'href') === 'manifest.json', 'تطبيق الموظّفين');
  await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.ASKED = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); });
  if (S) await p.screenshot({ path: S + '-and.png' }); await p.click('[data-i]'); await p.waitForTimeout(200); ok(/جارٍ تثبيت/.test(await p.innerText('#v')) && !/تم تثبيت/.test(await p.innerText('#v')), 'بعد الموافقة ⇒ «جارٍ التثبيت» (مو «تم» قبل ما يتثبّت)'); await p.evaluate(() => window.dispatchEvent(new Event('appinstalled'))); await p.waitForTimeout(200); ok(await p.evaluate(() => window.ASKED === 1) && /تم تثبيت/.test(await p.innerText('#v')), 'كبسة وحدة ⇒ نافذة التثبيت ⇒ «تم»'); ok(!p.errs.length, 'بلا أخطاء ' + p.errs);
  p = await open('', AND.replace('Chrome', 'Version/4.0 Chrome').replace('SM-S918B', 'SM-S918B; wv')); ok(/^intent:.*com\.android\.chrome/.test(await p.getAttribute('a.b', 'href')), 'من جوّا تطبيق تاني ⇒ بيفتح بكروم');
  p = await open('', IPAD, 768); ok(/زر المشاركة/.test(await p.innerText('#v')) && !p.errs.length, 'آيباد قديم: خطوتين'); if (S) await p.screenshot({ path: S + '-ipad.png' });
  p = await open('?app=store', AND); ok(await p.getAttribute('link[rel=manifest]', 'href') === 'store.webmanifest', 'تطبيق المتجر');
  p = await open('?share=1', AND); await p.waitForSelector('#qr svg', { timeout: 15000 }); ok(/install\.html$/.test(await p.innerText('#u')), 'QR + رابط الموظّفين'); if (S) await p.screenshot({ path: S + '-share.png' });
  await p.click('[data-k="1"]'); ok(/app=store$/.test(await p.innerText('#u')) && await p.$('#qr svg'), 'وتطبيق المتجر'); ok(!p.errs.length, 'بلا أخطاء ' + p.errs);
  await br.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
