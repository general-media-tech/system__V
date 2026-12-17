// (PRT-F04b · seq 977) مصفوفة الطباعة بانتظار الصور بكلّ شكل: إطار srcdoc · الصفحة نفسها {thumbs:false} · بلا صور · سقف الوقت · GMTShare.print — بمتصفّح + صورة بطيئة ٢٫٥ث
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const IMG = '/img/p/catalog/f88a9047-1532-41f7-96ee-29dacae1ff3d/07c75432802b.jpg';
const IMG2 = '/img/p/catalog/02ebe8f7-18be-4e14-9775-a3100d1286b4/a3e9f3e10f6c.jpg';   /* صورة تانية للحالة ⑤: الأولى بتنخزّن بالكاش بعد ① */
(async () => {
  await H.seed();
  const { browser, pg, ctx } = await H.open('center.html', { init: H.ADMIN_INIT.replace('window.open=()=>null;', ''), w: 1000, mobile: false, wait: 4000 });
  await pg.waitForFunction(() => window.GMTPrintWhenReady && window.GMTShare && GMTShare.print, null, { timeout: 15000 }).catch(() => {});
  await ctx.route('**/img/t/catalog/f88a9047-1532-41f7-96ee-29dacae1ff3d/07c75432802b.webp', async r => { await new Promise(z => setTimeout(z, 2500)); r.continue(); });
  await ctx.route('**/img/t/catalog/02ebe8f7-18be-4e14-9775-a3100d1286b4/a3e9f3e10f6c.webp', async r => { await new Promise(z => setTimeout(z, 2500)); r.continue(); });
  /* ① إطار srcdoc */
  const a = await pg.evaluate(src => new Promise(res => {
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:1000px'; document.body.appendChild(fr);
    fr.onload = () => { const s = Date.now(); GMTPrintWhenReady(fr.contentWindow, () => { const im = fr.contentDocument.getElementById('a'); res({ ms: Date.now() - s, done: im.complete && im.naturalWidth > 0 }); }); };
    fr.srcdoc = '<!doctype html><body><img id="a" src="' + src + '"></body>';
  }), IMG);
  ok(a.ms >= 2400 && a.done, '① إطار srcdoc: انتظرت الصورة البطيئة (' + a.ms + 'ms)');
    /* ② الصفحة نفسها بـ{thumbs:false} */
  const b = await pg.evaluate(src => new Promise(res => {
    const im = document.createElement('img'); im.id = 'pz'; im.src = src; document.body.appendChild(im);
    const s = Date.now(); GMTPrintWhenReady(window, () => res({ ms: Date.now() - s, src: im.getAttribute('src') }), { thumbs: false });
  }), IMG);
  ok(b.src === IMG, '② {thumbs:false}: ما تبدّل مسار الصورة (' + b.src.slice(-30) + ') · ' + b.ms + 'ms');
    /* ③ بلا صور */
  const c = await pg.evaluate(() => new Promise(res => {
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:600px'; document.body.appendChild(fr);
    fr.onload = () => { const s = Date.now(); GMTPrintWhenReady(fr.contentWindow, () => res(Date.now() - s)); };
    fr.srcdoc = '<!doctype html><body><h1>نصّ بس</h1></body>';
  }));
  ok(c < 1500, '③ بلا صور: ما بتتأخّر (' + c + 'ms)');
    /* ④ صورة بتعلّق للأبد + سقف ١٥٠٠ */
  await ctx.route('**/img/p/hang-prt-f04b/**', () => { /* لا ردّ */ });
  const d = await pg.evaluate(() => new Promise(res => {
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:600px'; document.body.appendChild(fr);
    /* صورة معلّقة ⇒ onload الإطار ما بيجي أبداً ⇒ نكتب الوثيقة ونناديها مباشرة (متل طباعة الأوردرات) */
    const w = fr.contentWindow; w.document.open(); w.document.write('<!doctype html><body><img src="/img/p/hang-prt-f04b/x.jpg"></body>'); w.document.close();
    const s = Date.now(); GMTPrintWhenReady(w, () => res(Date.now() - s), { timeout: 1500, thumbs: false });
  }));
  ok(d >= 1400 && d < 3000, '④ سقف الوقت: طبع بعد ' + d + 'ms رغم صورة معلّقة');
    /* ⑤ المشاركة GMTShare.print */
  const e = await pg.evaluate(src => new Promise(res => {
    const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === 'IFRAME') { const hook = () => { try { n.contentWindow.print = () => { window.__pAt = window.__pAt || Date.now(); }; } catch (_) {} }; hook(); n.addEventListener('load', hook, true); } })));
    mo.observe(document.body, { childList: true });
    window.__pAt = 0; const s = Date.now();
    GMTShare.print('<!doctype html><body><img src="' + src + '"></body>', 'اختبار');
    const t = setInterval(() => { if (window.__pAt || Date.now() - s > 9000) { clearInterval(t); mo.disconnect(); res({ ms: window.__pAt ? window.__pAt - s : -1 }); } }, 100);
  }), IMG2);
  ok(e.ms >= 2400, '⑤ GMTShare.print: ما انطبع إلّا بعد تحميل الصورة (' + e.ms + 'ms)');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
