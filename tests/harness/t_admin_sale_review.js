// ADMIN-D02d — بطاقة المراجعة تعتمد على البيانات المحفوظة لا على إعادة حساب العمولة.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'admin_pos.html'),'utf8');
for(const x of ['openSaleReview','invoice_items?invoice_id=eq.','invoice_commissions?invoice_id=eq.','لا عمولة محفوظة','تعذّر جلب البنود','coupon_code','discount_amount','order_serial','SN:','تفاصيل كاملة','لاحقاً','paid_amount','remaining_amount','wholesale_price','تحت سعر الجملة']) assert(h.includes(x),'بطاقة المراجعة: '+x);
assert(/commissions\.reduce\(\(n,r\) => n \+ \(Number\(r\.amount\) \|\| 0\)/.test(h),'جمع الصفوف المحفوظة');assert(/Number\(item\.actual_price/.test(h),'سعر البيع');assert(/wholesale > 0 && price < wholesale/.test(h),'التحذير تحت الجملة من صف الفاتورة');
console.log('ALL PASS (15)');
