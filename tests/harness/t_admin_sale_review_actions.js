// ADMIN-D02e — اعتماد مباشر عبر confirmApproveCommission القائم؛ تعديل عبر approveCommission؛ لا PATCH موازٍ.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'admin_pos.html'),'utf8');
assert(/quickApproveCommission\(firstPending\.id, inv\.branch_key, commSum\)/.test(h),'اعتماد البطاقة يدخل مسار quickApproveCommission الحالي');assert(/approveCommission\(firstPending\.id, inv\.branch_key, commSum\)/.test(h),'التعديل يفتح نافذة الاعتماد الحالية');assert(h.includes('confirmApproveCommission'),'المسار الأصلي للـPATCH الذري محفوظ');
const ix=h.indexOf('/* ADMIN-D02c/d/e');const part=h.slice(ix);assert(!/sb\('PATCH'[^\n]*invoice_commissions/.test(part),'لا PATCH جديد من البطاقة');assert(/offerCustomerFeedback\(/.test(h),'مسار رأي الزبون محفوظ بعد الاعتماد');assert(/await openSaleReview\(inv\.id\)/.test(part),'إعادة تحميل البطاقة من القاعدة بعد الاعتماد');
console.log('ALL PASS (5)');
