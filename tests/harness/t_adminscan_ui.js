// POS-D09r — بنية واجهة الماسح للأدمن.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'pos.html'),'utf8')+fs.readFileSync(path.join(F,'pos-scantools.js'),'utf8');   /* (SH-D13) النوافذ بملفّها */
for(const s of ['gmt-adminscan-menu','openAdminScanner','GMTAdminScan.create','GMTScan.camera','data-scan-list','data-actions','data-undo','data-clear','❓ غير معروف','asUnknownPersist','gmt_ascan_unknown_','بالمخزون']) assert(h.includes(s),'عنصر واجهة الماسح: '+s);
assert(/if \(!isAdmin\(\)\) return apiError\('الماسح الموحّد متاح للأدمن فقط'\)/.test(h),'حارس الأدمن');
console.log('ALL PASS (13)');
