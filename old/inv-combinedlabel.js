var clMode = 'full';
var clSelectedProduct = null;
function openCombinedLabelModal(mode) {
clMode = mode;
clSelectedProduct = null;
closeModal('export-modal');
var data = mode === 'filtered' ? filteredProducts : allProducts;
var sel = document.getElementById('cl-product-select');
sel.innerHTML = '<option value="">— اختر منتجاً —</option>' +
data.map(function (p) { return "<option value=\"".concat(escHtml(p.id), "\">").concat(escHtml(p.name || '—'), "</option>"); }).join('');
document.getElementById('cl-qty-section').style.display = 'none';
document.getElementById('cl-preview-section').style.display = 'none';
document.getElementById('cl-generate-btn').style.display = 'none';
document.getElementById('cl-product-select').value = '';
document.getElementById('combined-label-modal').style.display = 'flex';
}
window.openCombinedLabelModal = openCombinedLabelModal;
function onCLProductChange() {
var id = document.getElementById('cl-product-select').value;
if (!id) {
document.getElementById('cl-qty-section').style.display = 'none';
document.getElementById('cl-preview-section').style.display = 'none';
document.getElementById('cl-generate-btn').style.display = 'none';
return;
}
var data = clMode === 'filtered' ? filteredProducts : allProducts;
clSelectedProduct = data.find(function (p) { return String(p.id) === String(id); }) || null;
if (!clSelectedProduct)
return;
var total = getTotal(clSelectedProduct);
document.getElementById('cl-qty').value = total > 0 ? total : 1;
document.getElementById('cl-stock-hint').textContent = "\u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ".concat(total, " \u0642\u0637\u0639\u0629");
document.getElementById('cl-qty-section').style.display = 'block';
document.getElementById('cl-preview-section').style.display = 'block';
document.getElementById('cl-generate-btn').style.display = 'inline-flex';
updateCLPreviewCount();
renderCLPreview();
}
window.onCLProductChange = onCLProductChange;
function setCLQty(n) {
document.getElementById('cl-qty').value = n;
updateCLPreviewCount();
}
window.setCLQty = setCLQty;
function setCLQtyFromStock() {
if (!clSelectedProduct)
return;
var total = getTotal(clSelectedProduct);
document.getElementById('cl-qty').value = total > 0 ? total : 1;
updateCLPreviewCount();
}
window.setCLQtyFromStock = setCLQtyFromStock;
function updateCLPreviewCount() {
var qty = Math.max(1, parseInt(document.getElementById('cl-qty').value) || 1);
document.getElementById('cl-label-count').textContent = "".concat(qty, " \u0645\u0644\u0635\u0642");
}
function renderCLPreview() {
if (!clSelectedProduct)
return;
var p = clSelectedProduct;
var name = p.name || '';
var barcode = p.barcode || '';
var qrVal = barcode || p.id || '';
document.getElementById('cl-prev-name').textContent = name;
document.getElementById('cl-prev-barnum').textContent = barcode;
var qrCanvas = document.getElementById('cl-prev-qr');
if (qrVal)
renderQRToCanvas(qrCanvas, qrVal);
var barSvg = document.getElementById('cl-prev-bar');
loadJsBarcode(function () {
if (barcode) {
try {
GMTBarcodeSvg.draw(barSvg, barcode, { format: 'CODE128', width: 1, height: 30, displayValue: false, margin: 1 });
}
catch (e) {
barSvg.innerHTML = '';
}
}
else {
barSvg.innerHTML = '';
}
});
}
function generateCombinedLabelPDF() {
return __awaiter(this, void 0, void 0, function () {
var qty, p, jsPDF, doc, LW, LH, marginX, marginY, gapX, gapY, cols, rows, perPage, barcode, qrVal, name, qrDataUrl, barDataUrl, barSvg, svgStr, svgBlob, svgUrl_1, e_1, pageNum, i, posInPage, col, row, x, y, nameLines, qrSize, qrX, qrY, barW, barH, barX, barY, filename, err_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!clSelectedProduct)
return [2];
qty = Math.max(1, parseInt(document.getElementById('cl-qty').value) || 1);
p = clSelectedProduct;
showLoading('جارٍ إنشاء PDF...');
return [4, loadLibAsync('JsBarcode', 'lib/JsBarcode.all.min.js?v=20261003', function () { return typeof JsBarcode !== 'undefined'; })];
case 1:
_a.sent();
return [4, loadLibAsync('jspdf', 'lib/jspdf.umd.min.js?v=20261003', function () { return typeof window.jspdf !== 'undefined'; })];
case 2:
_a.sent();
_a.label = 3;
case 3:
_a.trys.push([3, 10, , 11]);
jsPDF = window.jspdf.jsPDF;
doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
LW = 30;
LH = 20;
marginX = 5;
marginY = 5;
gapX = 3;
gapY = 3;
cols = Math.floor((210 - 2 * marginX + gapX) / (LW + gapX));
rows = Math.floor((297 - 2 * marginY + gapY) / (LH + gapY));
perPage = cols * rows;
barcode = p.barcode || '';
qrVal = barcode || p.id || '';
name = (p.name || '').substring(0, 32);
qrDataUrl = null;
if (!qrVal) return [3, 5];
return [4, fetchQRDataUrl(qrVal, 80)];
case 4:
qrDataUrl = _a.sent();
_a.label = 5;
case 5:
barDataUrl = null;
if (!barcode) return [3, 9];
barSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
barSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
_a.label = 6;
case 6:
_a.trys.push([6, 8, , 9]);
GMTBarcodeSvg.draw(barSvg, barcode, { format: 'CODE128', width: 1.8, height: 35, displayValue: false, margin: 2 });
svgStr = new XMLSerializer().serializeToString(barSvg);
svgBlob = new Blob([svgStr], { type: 'image/svg+xml' });
svgUrl_1 = URL.createObjectURL(svgBlob);
return [4, new Promise(function (resolve, reject) {
var img = new Image();
img.onload = function () {
var c = document.createElement('canvas');
c.width = img.width;
c.height = img.height;
var ctx = c.getContext('2d');
ctx.fillStyle = 'white';
ctx.fillRect(0, 0, c.width, c.height);
ctx.drawImage(img, 0, 0);
URL.revokeObjectURL(svgUrl_1);
resolve(c.toDataURL('image/png'));
};
img.onerror = reject;
img.src = svgUrl_1;
})];
case 7:
barDataUrl = _a.sent();
return [3, 9];
case 8:
e_1 = _a.sent();
barDataUrl = null;
return [3, 9];
case 9:
pageNum = 0;
for (i = 0; i < qty; i++) {
posInPage = i % perPage;
if (posInPage === 0) {
if (i > 0)
doc.addPage();
pageNum++;
}
col = posInPage % cols;
row = Math.floor(posInPage / cols);
x = marginX + col * (LW + gapX);
y = marginY + row * (LH + gapY);
doc.setDrawColor(180, 180, 180);
doc.setLineWidth(0.2);
doc.rect(x, y, LW, LH);
doc.setFontSize(5.5);
doc.setFont('helvetica', 'bold');
doc.setTextColor(20, 20, 20);
nameLines = doc.splitTextToSize(name, LW - 2);
doc.text(nameLines[0] || '', x + LW / 2, y + 3.5, { align: 'center' });
qrSize = 12;
qrX = x + 1.5;
qrY = y + 5;
if (qrDataUrl) {
doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
}
else {
doc.setDrawColor(200, 200, 200);
doc.rect(qrX, qrY, qrSize, qrSize);
doc.setFontSize(4);
doc.setTextColor(150, 150, 150);
doc.text('QR', qrX + qrSize / 2, qrY + qrSize / 2, { align: 'center' });
}
if (barDataUrl) {
barW = LW - qrSize - 4.5;
barH = 10;
barX = x + qrSize + 3;
barY = y + 6;
doc.addImage(barDataUrl, 'PNG', barX, barY, barW, barH);
if (barcode) {
doc.setFontSize(4);
doc.setFont('courier', 'normal');
doc.setTextColor(80, 80, 80);
doc.text(barcode, barX + barW / 2, y + 18, { align: 'center' });
}
}
}
filename = "labels_".concat((name || 'product').replace(/\s+/g, '_').substring(0, 20), "_x").concat(qty, ".pdf");
doc.save(filename);
hideLoading();
closeModal('combined-label-modal');
invSnd('labelPrint');
showToast("\u2705 \u062A\u0645 \u0625\u0646\u0634\u0627\u0621 ".concat(qty, " \u0645\u0644\u0635\u0642 \u0641\u064A PDF"), 'success');
return [3, 11];
case 10:
err_1 = _a.sent();
hideLoading();
console.error(err_1);
showToast('خطأ في إنشاء PDF: ' + (window.GMTApiErr ? GMTApiErr.say(err_1) : err_1.message), 'error');
return [3, 11];
case 11: return [2];
}
});
});
}
window.generateCombinedLabelPDF = generateCombinedLabelPDF;
window.GMTInvCombinedLabel = true;
