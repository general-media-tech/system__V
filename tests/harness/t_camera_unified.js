// (LNS-D02 · seq A1438 · المالك س1048) 📷 GMTCamera — مدخل الكاميرا الوحيد
// ① فحص ثابت: ما في getUserMedia( خارج gmt-core.js (lib/tests/tools مستثناة)  ② حالة موحّدة جاهز/يمسح/وجد/فشل على <html data-gmt-cam>
// ③ الصفحة اختفت ⇐ الكاميرا بتنطفي (ضوّها ما بيضلّ شاعل) + الماسح بيتسكّر  ④ رفض الإذن ⇐ «failed» برسالة مفهومة  ⑤ العدسة من نفس المدخل
const H = require('./h.js');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '../..');

(async () => {
  /* ① فحص ثابت */
  const files = execFileSync('git', ['ls-files', '-z', '*.js', '*.html'], { cwd: ROOT }).toString().split('\0').filter(f => f && !/^(lib|lite|tests|tools|old|\.claude)\//.test(f));
  const out = [];
  for (const f of files) {
    if (f === 'gmt-core.js') continue;
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    s.split('\n').forEach((l, i) => { if (/getUserMedia\s*\(/.test(l)) out.push(f + ':' + (i + 1)); });
  }
  ok(!out.length, '① ما في getUserMedia( خارج GMTCamera (gmt-core.js): ' + (out.join(' ') || 'نظيف'));

  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 800, wait: 6000 });
  await pg.evaluate(() => {
    window.__gum = 0; window.__deny = false; window.__states = [];
    window.addEventListener('gmt-camera', e => window.__states.push(e.detail.state));
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const g = cv.getContext('2d'); let k = 0; setInterval(() => { g.fillStyle = (k++ % 2) ? '#fff' : '#fefefe'; g.fillRect(0, 0, 320, 240); }, 80);   // مجرى حيّ: الإطار بيتجدّد
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'back1', label: 'camera 0, facing back' }];
    navigator.mediaDevices.getUserMedia = async () => {
      window.__gum++;
      if (window.__deny) { const e = new Error('denied'); e.name = 'NotAllowedError'; throw e; }
      const s = cv.captureStream(10), t = s.getVideoTracks()[0];
      t.getSettings = () => ({ deviceId: 'back1' }); t.getCapabilities = () => ({}); t.applyConstraints = async () => {};
      (window.__streams = window.__streams || []).push(s); return s;
    };
    window.__hide = () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); };
    window.__allEnded = () => (window.__streams || []).every(s => s.getTracks().every(t => t.readyState === 'ended'));
  });

  /* ② فتح مباشر ⇐ ready · إيقاف ⇐ idle */
  const r1 = await pg.evaluate(async () => { const s = await GMTCamera.open({ owner: 't' }); const a = [GMTCamera.state, document.documentElement.getAttribute('data-gmt-cam'), GMTCamera.live()]; GMTCamera.stop(s); return a.concat([GMTCamera.state, s.getTracks()[0].readyState]); });
  ok(r1[0] === 'ready' && r1[1] === 'ready' && r1[2] === 1 && r1[3] === 'idle' && r1[4] === 'ended', '② فتح ⇐ «ready» على <html> · إيقاف ⇐ «idle» والمسار انطفى: ' + r1.join(','));

  /* ③ الماسح المشترك: يمسح ⇐ الصفحة اختفت ⇐ الكاميرا انطفت والماسح تسكّر */
  await pg.evaluate(() => { window.__got = []; GMTScan.camera(c => { window.__got.push(c); }); });
  for (let i = 0; i < 40 && (await pg.evaluate(() => GMTCamera.state)) !== 'scanning'; i++) await sleep(250);
  const s1 = await pg.evaluate(() => ({ st: GMTCamera.state, ui: !!document.getElementById('gmt-scan-ui'), live: GMTCamera.live(), states: window.__states.slice() }));
  ok(s1.ui && s1.st === 'scanning' && s1.live >= 1 && s1.states.includes('opening'), '③ الماسح فاتح ⇐ الحالة «scanning»: ' + JSON.stringify(s1));
  await pg.evaluate(() => window.__hide()); await sleep(400);
  const s2 = await pg.evaluate(() => ({ st: GMTCamera.state, ui: !!document.getElementById('gmt-scan-ui'), live: GMTCamera.live(), ended: window.__allEnded() }));
  ok(!s2.ui && s2.live === 0 && s2.ended && s2.st === 'idle', '④ الصفحة اختفت ⇐ كلّ مسارات الكاميرا انطفت والماسح تسكّر (لا شاشة سودا ولا ضوّ شاعل): ' + JSON.stringify(s2));

  /* ⑤ رفض الإذن ⇐ failed + رسالة مفهومة */
  const d = await pg.evaluate(async () => { window.__deny = true; try { await GMTCamera.open({ owner: 't' }); return 'opened?'; } catch (e) { return [GMTCamera.state, e.gmtWhy, e.message]; } finally { window.__deny = false; } });
  ok(Array.isArray(d) && d[0] === 'failed' && d[1] === 'denied' && /إذن/.test(d[2]), '⑤ رفض الإذن ⇐ «failed» + «' + (d[2] || '') + '»');

  /* ⑥ العدسة من نفس المدخل · واختفاء الصفحة بيطفيها */
  const n0 = await pg.evaluate(() => window.__gum);
  const hasLens = await pg.evaluate(async () => { if (!window.GMTLens) return false; GMTLens.open({ products: () => [] }); return true; });
  if (hasLens) {
    await sleep(2500);
    const l1 = await pg.evaluate(() => ({ gum: window.__gum, live: GMTCamera.live(), st: GMTCamera.state }));
    ok(l1.gum > n0 && l1.live === 1, '⑥ العدسة فتحت الكاميرا عبر GMTCamera: ' + JSON.stringify(l1));
    await pg.evaluate(() => window.__hide()); await sleep(300);
    const l2 = await pg.evaluate(() => ({ live: GMTCamera.live(), ended: window.__allEnded(), msg: (document.querySelector('#gmt-lens [data-cmsg]') || {}).textContent || '' }));
    ok(l2.live === 0 && l2.ended && /انطفت/.test(l2.msg), '⑦ اختفاء الصفحة طفى كاميرا العدسة ونبّه: ' + l2.msg.slice(0, 50));
  } else ok(false, '⑥ GMTLens مو محمّل بنقطة البيع');

  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
