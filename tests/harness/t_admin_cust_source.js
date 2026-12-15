// POS-D09h — فحوصات عرض/حفظ مصدر العميل في إدارة العملاء.
const fs=require('fs'),path=require('path'),assert=require('assert'); const F=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(F,'admin_pos.html'),'utf8');
assert(/GMTCustSrc\.LIST/.test(html),'مصادر القائمة من القاموس');
assert(/data-cust-source/.test(html)&&/cust-source-flt/.test(html),'شارة وفلتر المصدر');
assert(/setCustomerSource/.test(html)&&/customer_source/.test(html),'تعيين المصدر وسجل التدقيق');
assert(/SQL B1317/.test(html),'رسالة عمود source واضحة عند غيابه');
console.log('ALL PASS (4)');
