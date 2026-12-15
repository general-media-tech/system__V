// ORD-F45d — تدقيق تحميل صور الإيصالات الكسول وحدوده.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','gmt-inbound.js'),'utf8');let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
const a=s.indexOf('function watchReceiptThumbs() {'),b=s.indexOf('\n  function cardHTML',a),f=s.slice(a,b);
yes(/IntersectionObserver/.test(f),'استخدام IntersectionObserver');yes(/rootMargin: '200px'/.test(f),'هامش تحميل 200px');yes(/THUMB\[path\]/.test(f),'ذاكرة مسار/رابط موقّع');yes(/THUMB_PENDING\[path\]/.test(f),'منع طلبين للمسار نفسه');yes(/GMTPoDocs\.urlOf\(j\.path\)/.test(s),'استخدام urlOf للمسار بعد ظهوره');yes(/while \(THUMB_ACTIVE < 4/.test(s),'أربعة طلبات متزامنة كحد أقصى');yes(/if \(typeof g\.IntersectionObserver !== 'function'\) return/.test(f),'لا تحميل في متصفح لا يدعم IO');yes(s.includes('catch (_) { /* تبقى الصورة مخفية عند الفشل */ }'),'إخفاء الصورة عند الفشل دون خطأ');
yes(!/localStorage\.(setItem|getItem).*THUMB/.test(s),'عدم تخزين الروابط المؤقتة محلياً');yes(/watchReceiptThumbs\(\);/.test(s),'إعادة ربط المراقب بعد الرسم');
console.log(`ALL PASS (${n})`);
