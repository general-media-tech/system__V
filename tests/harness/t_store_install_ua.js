// (STO-F30) بطاقة التثبيت: متصفّح جوّا تطبيق (واتساب · تيليغرام · إنستا · جيميل · WebView) ⇒ «افتح بكروم» — والمتصفّحات العادية لأ
const fs = require('fs'), path = require('path'); let f = 0, p = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? p++ : f++; };
const s = fs.readFileSync(path.join(__dirname, '../../gmt-store-onboard.js'), 'utf8'), a = s.indexOf('function inApp('), b = s.indexOf('function standalone(', a);
const inApp = new Function('nav', 'UA', s.slice(a, b) + ';return inApp;')({}, '');
const A = 'Mozilla/5.0 (Linux; Android 14; SM-A546B', K = 'AppleWebKit/537.36 (KHTML, like Gecko)', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
[['واتساب أندرويد', A + '; wv) ' + K + ' Version/4.0 Chrome/126.0 Mobile Safari/537.36 WhatsApp/2.24', 1], ['واتساب آيفون', I + ' Mobile/15E148', 1], ['تيليغرام أندرويد', A + ') ' + K + ' Chrome/126.0 Mobile Safari/537.36 Telegram-Android/11.0', 1],
  ['إنستغرام', I + ' Mobile/15E148 Instagram 330.0', 1], ['WebView عام', A + '; wv) ' + K + ' Version/4.0 Chrome/126.0 Mobile Safari/537.36', 1], ['WebView قديم', A + ') ' + K + ' Version/4.0 Chrome/90.0 Mobile Safari/537.36', 1], ['تطبيق جوجل آيفون', I + ' GSA/320.0 Mobile/15E148 Safari/604.1', 1],
  ['كروم أندرويد', A + ') ' + K + ' Chrome/126.0.0.0 Mobile Safari/537.36', 0], ['كروم آيفون', I + ' CriOS/126.0 Mobile/15E148 Safari/604.1', 0], ['سفاري آيفون', I + ' Version/17.5 Mobile/15E148 Safari/604.1', 0],
  ['سامسونغ', A + ') ' + K + ' SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36', 0], ['إيدج', A + ') ' + K + ' Chrome/126.0 Mobile Safari/537.36 EdgA/126.0', 0], ['فايرفوكس', 'Mozilla/5.0 (Android 14; Mobile; rv:127.0) Gecko/127.0 Firefox/127.0', 0], ['كروم كمبيوتر', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ' + K + ' Chrome/126.0 Safari/537.36', 0]
].forEach(([n, ua, w]) => ok(!!inApp(ua) === !!w, n + ' ⇒ ' + (w ? 'جوّا تطبيق' : 'متصفّح عادي')));
console.log(f ? `FAIL ${f} / ${p + f}` : `ALL PASS (${p})`); process.exit(f ? 1 : 0);
