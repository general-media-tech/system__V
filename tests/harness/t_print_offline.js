// PRT-F95 (المالك ٢٦ ك١ «كلّ الأدوات طباعة كذا لازم تشتغل بدون انترنت»): بعد أوّل فتحة، صفحة الملصقات بتفتح وبتطبع والنت مقطوع — طابعة وهمية
const { chromium } = require('playwright'); const BASE = 'http://127.0.0.1:' + (process.env.BASE_PORT || 8767);
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✔ ' : '✘ ') + m); };
(async () => {
  const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 390, height: 800 } });
  await cx.route(/supabase\.co|fonts\.g/, r => r.abort());
  await cx.addInitScript(() => { try { sessionStorage.setItem('gmt_admin_mode', '1'); localStorage.setItem('gmt_whatsnew_seen', '999999'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); } catch (_) {} });
  const pg = await cx.newPage(); await pg.goto(BASE + '/labels.html'); await pg.evaluate(() => navigator.serviceWorker.ready); await pg.waitForTimeout(4000); await pg.reload(); await pg.waitForFunction(() => localStorage.getItem('gmt_print_warm'), null, { timeout: 30000 }).catch(() => {});
  await cx.setOffline(true); let e = ''; try { await pg.reload({ timeout: 25000 }); } catch (x) { e = x.message.slice(0, 120); } await pg.waitForTimeout(3000);
  const s = await pg.evaluate(async () => { try { await _lbLoad(_LB_PRINT); for (let i = 0; i < 60 && !(window.GMTPrint && GMTPrint.queue); i++) await new Promise(r => setTimeout(r, 100)); if (!window.JsBarcode) await _lbLoad([['lib/JsBarcode.all.min.js?v=20261003', () => !!window.JsBarcode]]); const j = GMTPrint.queue.add({ items: [{ name: 'تجربة', barcode: '629000000041', qty: 1 }], cfg: { w: 40, h: 30, name: true, code: true } }); return { q: j.st, img: !!GMTPhomemo.renderAny(j.items[0], j.cfg), net: navigator.onLine }; } catch (x) { return { e: x.message }; } });
  ok(!e && s.q === 'queued' && s.img && s.net === false, 'والنت مقطوع: الصفحة فتحت، محرّك الطابعة اشتغل، والمهمّة انحفظت والملصق انرسم: ' + JSON.stringify(s) + e);
  await b.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
