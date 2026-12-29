// (TASK-A0580 · المالك seq 978) تنبيه البوت «زر بلا أثر: صوّر المنتج / العلبة» كان كاذباً: الزرّ يفتح منتقي الملفّات/الكاميرا (نافذة النظام
// لا تغيّر الصفحة). صيد النمط: كلّ فتحٍ لمنتقي ملفّ (input[type=file].click/showPicker) أو للكاميرا (getUserMedia) أثرٌ — وزرٌّ ميّتٌ حقيقيّ ما زال يُسجَّل.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{Object.defineProperty(navigator,'share',{configurable:true,writable:true,value:function(){window.__shared=(window.__shared||0)+1;return new Promise(function(){})}})}catch(e){}", w: 1366, h: 900, mobile: false, wait: 0 });
  await pg.route(/\/functions\/v1\/gmt-tg\//, r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await pg.waitForTimeout(6000);
  const grab = () => pg.evaluate(() => { let a = []; try { a = JSON.parse(localStorage.getItem('gmt_bugs_v3') || '[]'); } catch (_) {} return a.map(x => x.type + ': ' + x.msg); });
  const clear = () => pg.evaluate(() => { try { localStorage.removeItem('gmt_bugs_v3'); } catch (_) {} });
  await pg.evaluate(() => {
    const host = document.getElementById('tab-btn-log').parentNode;
    const f = document.createElement('input'); f.type = 'file'; f.hidden = true; f.id = 'fp'; document.body.appendChild(f);
    const b = document.createElement('button'); b.id = 'shotbtn'; b.textContent = '📸 صوّر المنتج / العلبة'; b.onclick = () => f.click(); host.appendChild(b);
    const c = document.createElement('button'); c.id = 'cambtn'; c.textContent = 'كاميرا تجريبية'; c.onclick = () => { (window.GMTCamera ? GMTCamera.open({ owner: 'test' }) : Promise.reject()).catch(() => {}); };   /* (LNS-D02) الكاميرا من GMTCamera بس — getUserMedia مباشر ممنوع (t_camera_unified) */ host.appendChild(c);
    const d = document.createElement('button'); d.id = 'deadbtn'; d.textContent = 'زر تجريبي ميّت'; d.setAttribute('onclick', 'void 0'); host.appendChild(d);
  });
  await pg.evaluate(() => { const s = document.createElement('button'); s.id = 'sharebtn'; s.textContent = 'مشاركة رابطه على المتجر'; s.onclick = () => { navigator.share({ title: 'x', url: location.href }); }; document.getElementById('tab-btn-log').parentNode.appendChild(s); });
  pg.on('filechooser', fc => {});
  await pg.waitForTimeout(800); await clear();
  await pg.click('#shotbtn'); await pg.waitForTimeout(2600);
  let L = await grab();
  ok(!L.some(x => /بلا أثر/.test(x) && /صوّر المنتج/.test(x)), '«صوّر المنتج / العلبة» (يفتح منتقي الملفّات) ⇒ لا «زر بلا أثر»: ' + JSON.stringify(L.filter(x => /بلا أثر/.test(x))));
  await clear(); await pg.click('#cambtn'); await pg.waitForTimeout(2600); L = await grab();
  ok(!L.some(x => /بلا أثر/.test(x) && /كاميرا تجريبية/.test(x)), 'زرّ يفتح الكاميرا ⇒ لا «زر بلا أثر»');
  await clear(); await pg.click('#sharebtn'); await pg.waitForTimeout(2600); L = await grab();
  ok(await pg.evaluate(() => window.__shared === 1) && !L.some(x => /بلا أثر/.test(x) && /مشاركة رابطه/.test(x)), 'زرّ بيفتح قائمة المشاركة ⇒ لا «زر بلا أثر»، والمشاركة انطلبت مرّة وحدة');
  /* (seq 3101 «تصدير السجلّ») تنزيل ملفّ من الكود = أثر */
  await pg.evaluate(() => { const s = document.createElement('button'); s.id = 'dlbtn'; s.textContent = 'تصدير السجلّ'; s.onclick = () => { const a = document.createElement('a'); a.href = 'data:text/plain,x'; a.download = 'x.txt'; a.click(); }; document.getElementById('tab-btn-log').parentNode.appendChild(s); });
  await clear(); await pg.click('#dlbtn'); await pg.waitForTimeout(2600); L = await grab();
  ok(!L.some(x => /بلا أثر/.test(x) && /تصدير السجلّ/.test(x)), 'زرّ بينزّل ملفّ ⇒ لا «زر بلا أثر»');
  /* أوّل ضغطة بتحمّل مكتبة الأصوات، ونشاط الخلفية (فحص ذاتي · عقل) بينحسب «أثراً» لو وقع بنفس الثانيتين ⇒ حتى ٥ ضغطات */
  await clear(); for (let k = 0; k < 5; k++) { await pg.click('#deadbtn'); await pg.waitForTimeout(2600); L = await grab(); if (L.some(x => /زر تجريبي ميّت/.test(x))) break; }
  ok(L.some(x => /بلا أثر/.test(x) && /زر تجريبي ميّت/.test(x)), 'زرّ ميّت حقيقي ما زال يُسجَّل');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
