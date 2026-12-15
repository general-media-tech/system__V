// POS-D09l — تحقّق بنيوي لواجهة محرر ملف الفاتورة؛ اختبار بصري بالمتصفح غير متاح هنا.
const fs=require('fs'),path=require('path'),assert=require('assert'); const F=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(F,'pos.html'),'utf8');
for(const x of ['gmt-invoice-profile-modal','data-field="center_name"','data-field="username_seller"','data-field="header_extra"','data-field="footer_extra"','data-preview','data-save','data-reset','GMTAccount.saveProfile']) assert(html.includes(x),'واجهة الملف: '+x);
assert(/acting_admin/.test(html)&&/user_profile_/.test(html),'مفتاح الأدمن داخل النقطة');
assert(/gmt_invoice_profile_local_only_/.test(html),'fallback محلي معلّم عند فشل الشبكة');
console.log('ALL PASS (11)');
