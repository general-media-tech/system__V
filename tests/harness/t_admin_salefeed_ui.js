// ADMIN-D02c — فحوصات شريط الفيد؛ سلوك دورة المتصفح يحتاج بيئة Playwright غير متاحة.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'admin_pos.html'),'utf8');
assert(h.includes('gmt-salefeed.js'),'تحميل النواة');assert(h.includes('gmt-sale-feed-btn')&&h.includes('gmt-sale-feed-panel'),'العنصر والقائمة');assert(/45000/.test(h)&&/document\.visibilityState !== 'visible'/.test(h),'poll 45 ثانية عند الظهور فقط');assert(/created_at=gt\./.test(h)&&/order=created_at\.asc&limit=60&select=/.test(h),'قراءة ضيقة بمؤشر created_at');assert(/GMTSound\.play\('cash'\)/.test(h),'صوت واحد لكل دفعة');assert(/GMTAdminSaleFeed/.test(h),'تصدير حالة الفيد');
console.log('ALL PASS (6)');
