// (سجلّ 3134 · CRIT-Y07) نقل الصور لمستودعها: الروابط بتتبدّل صح · الأدوات بتلاقي الصورة بالمكانين · الرابط القديم بيلاقي صورته بالمستودع الجديد
const H = require('./h.js'), cp = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '../..'), S = 'https://general-media-tech.github.io/'; let bad = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const py = cp.execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0,'tools'); import media_split as t
S='${S}'; g=t.swap('images', S+'system__V/', S+'gmt-images/'); v=t.swap('videos', S+'system__V/', S+'gmt-videos/'); b=t.swap('images', S+'gmt-images/', S+'system__V/')
u=S+'system__V/img/p/a%20b.jpg'
print(json.dumps([g(u), g(S+'system__V/img/t/x.webp'), g(S+'system__V/img/v/DSShYxXjP50.mp4'), g(S+'system__V/store.html'), b(g(u))==u, v(S+'system__V/img/v/DSShYxXjP50.mp4'), v('https://www.instagram.com/reel/DSShYxXjP50/?x=1'), v('https://www.instagram.com/reel/NOPE_nope12/'), v('شوف https://www.instagram.com/reel/DSShYxXjP50/')]))`], { cwd: ROOT, encoding: 'utf8' });
  const r = JSON.parse(py);
  ok(r[0] === S + 'gmt-images/img/p/a%20b.jpg' && r[1] === S + 'gmt-images/img/t/x.webp', 'الصورة والمصغّرة صارو على المستودع الجديد');
  ok(r[2] === S + 'system__V/img/v/DSShYxXjP50.mp4' && r[3] === S + 'system__V/store.html', 'الفيديو وروابط الصفحات ما انلمسوا مع الصور');
  ok(r[4] === true, 'الرجعة بترجّع نفس الرابط بالضبط');
  ok(r[5] === S + 'gmt-videos/img/v/DSShYxXjP50.mp4' && r[6] === r[5], 'الفيديو، ورابط إنستغرام اللي فيديوه عنّا');
  ok(/NOPE_nope12/.test(r[7]) && r[8].indexOf('شوف') === 0, 'رابط بلا نسخة عنّا أو جوّا نصّ ⇒ متل ما هو');

  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')); fs.mkdirSync(D + '/img/p', { recursive: true }); fs.writeFileSync(D + '/img/p/only there.jpg', 'x');
  process.env.GMT_IMAGES_DIR = D; const MP = require(ROOT + '/tools/media_path.js');
  const some = cp.execSync('git ls-files img/p | grep -E "^[A-Za-z0-9/_.-]+jpg$" | head -1', { cwd: ROOT, encoding: 'utf8' }).trim();
  ok(MP.local(S + 'system__V/' + some + '?v=1') === path.join(ROOT, some) && MP.local(S + 'gmt-images/' + some) === path.join(ROOT, some), 'الأداة بتلاقي الصورة هون مهما كان الرابط');
  ok(MP.local(S + 'gmt-images/img/p/only%20there.jpg') === D + '/img/p/only there.jpg' && MP.local(S + 'system__V/img/p/only%20there.jpg') === D + '/img/p/only there.jpg', 'والصورة اللي انتقلت بتلاقيها بنسخة المستودع الجديد');
  ok(MP.local(S + 'system__V/../../etc/passwd') === '' && MP.local('https://x.com/img/p/a.jpg') === '' && MP.local(null) === '', 'رابط غريب أو فيه .. ⇒ ولا شي');
  fs.rmSync(D, { recursive: true });

  await H.seed(); const o = await H.open('orders.html', { init: H.ADMIN_INIT, w: 400, h: 800, wait: 2500 });
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64'), hit = [];
  await o.ctx.route(/\/img\/[pt]\//, q => { const u = q.request().url(); hit.push(u.replace(/^https?:\/\/[^/]+/, '')); if (/gmt-images\/img\/p\/moved/.test(u)) return q.fulfill({ status: 200, contentType: 'image/png', body: PNG }); q.fulfill({ status: 404, body: '' }); });
  const run = (on, src) => o.pg.evaluate(async ([on, src]) => { window.GMT_MEDIA_ON = on; const im = new Image(); im.dataset.gimgNear = '1'; let own = 0; im.onerror = () => own++; document.body.appendChild(im); im.src = src; await new Promise(r => setTimeout(r, 900)); const w = im.naturalWidth; im.remove(); return [w, own]; }, [on, src]);
  let w = await run(false, S + 'system__V/img/p/moved.jpg'); ok(w[0] === 0 && w[1] === 1 && !hit.some(h => /gmt-images/.test(h)), 'والمفتاح مطفي: ولا طلب زيادة، ومعالج الصورة القديم شغّال ' + JSON.stringify(w));
  w = await run(true, S + 'system__V/img/p/moved.jpg'); ok(w[0] === 10 && w[1] === 0, 'والمفتاح شغّال: السجلّ القديم لقى صورته ' + JSON.stringify(w));
  hit.length = 0; await run(false, S + 'system__V/img/t/gone0.webp'); const base = hit.length;      // إعادات المحاولة الموجودة أصلاً لكلّ رابط ناقص
  hit.length = 0; w = await run(true, S + 'system__V/img/t/gone.webp'); console.log('   قبل', base, 'بعد', hit.length); ok(w[0] === 0 && w[1] === 1 && hit.length <= base * 2 + 1, 'ناقصة بالمكانين: محاولة وحدة وبعدها المعالج القديم ' + JSON.stringify([w, hit]));
  hit.length = 0; w = await run(true, 'https://x.example/img/p/moved.jpg'); ok(!hit.some(h => /gmt-images/.test(h)), 'صورة من موقع غريب ما بتتحوّل');
  await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
