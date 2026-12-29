# BRAIN-Y04 — العقل ⑤: مسودّة نقل بضاعة بموافقتك (BRAIN-EXEC ٥)

## الموجود قبل
- فاتورة النقل بالجرد (`openNewStockTransferModal` · مسوّدة محلّية · الحفظ عبر `GMTStock.createTransfer`) · «تحديد ثمّ نقل».

## اللي انعمل
- «انقل 2 بطارية من المستودع لدرعا» · «جهّز نقل من حلب للفاخوري: …» ⇐ معاينة (الفرعين · البديل · رصيد المصدر) ⇐ رابط `inventory.html?trf=من:إلى:id*عدد#transfer`.
- `GMTBrainPrep.fill()` بتعبّي فاتورة النقل بدوالّ الصفحة نفسها (بلا تعديل بـ`inventory.html`).
- **الصلاحية:** للإدارة (معاينة وتعبئة). **منع التكرار:** الرابط بينستهلك مرّة، ومسوّدة محفوظة ما بتنستبدل بلا سؤال. **العكس:** إلغاء الفاتورة الموجود بالجرد.
- ولا حركة مخزون من العقل: الحفظ بكبسة المستخدم. فحص `t_brain_move`.

## ملاحظة للصيانة
`fill()` بتعتمد على: `openNewStockTransferModal` · `stFillBranchSelects` · `onStBranchChange` · `stState` · `stNextSeq` · `renderStSelectedList` · `stSaveDraft` — `t_brain_move` بيفشل إذا تغيّر اسم منها.
