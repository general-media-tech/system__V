/* ═══════════════════════════════════════════════════════════════
   inv-combinedlabel.js — «ملصق مدمج: QR + باركود» (PDF)
   (SH-D13b) انتقل من inventory.html بلا أيّ تغيير بالسلوك أو النصوص؛
   يُحمَّل عند أوّل فتح عبر GMTLazyLib.need('invcombinedlabel').
   يعتمد على عموميّات الجرد: allProducts · loadLibAsync · closeModal · showToast · escHtml …
   ═══════════════════════════════════════════════════════════════ */
// ── State ──
let clMode = 'full'; // 'full' | 'filtered'
let clSelectedProduct = null;

// ── Open Modal ──
function openCombinedLabelModal(mode) {
  clMode = mode;
  clSelectedProduct = null;
  closeModal('export-modal');

  const data = mode === 'filtered' ? filteredProducts : allProducts;
  const sel = document.getElementById('cl-product-select');
  sel.innerHTML = '<option value="">— اختر منتجاً —</option>' +
    data.map(p => `<option value="${escHtml(p.id)}">${escHtml(p.name || '—')}</option>`).join('');

  document.getElementById('cl-qty-section').style.display = 'none';
  document.getElementById('cl-preview-section').style.display = 'none';
  document.getElementById('cl-generate-btn').style.display = 'none';
  document.getElementById('cl-product-select').value = '';
  document.getElementById('combined-label-modal').style.display = 'flex';
}
window.openCombinedLabelModal = openCombinedLabelModal;

// ── Product change ──
function onCLProductChange() {
  const id = document.getElementById('cl-product-select').value;
  if (!id) {
    document.getElementById('cl-qty-section').style.display = 'none';
    document.getElementById('cl-preview-section').style.display = 'none';
    document.getElementById('cl-generate-btn').style.display = 'none';
    return;
  }
  const data = clMode === 'filtered' ? filteredProducts : allProducts;
  clSelectedProduct = data.find(p => String(p.id) === String(id)) || null;
  if (!clSelectedProduct) return;

  const total = getTotal(clSelectedProduct);
  document.getElementById('cl-qty').value = total > 0 ? total : 1;
  document.getElementById('cl-stock-hint').textContent = `المخزون الإجمالي: ${total} قطعة`;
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
  if (!clSelectedProduct) return;
  const total = getTotal(clSelectedProduct);
  document.getElementById('cl-qty').value = total > 0 ? total : 1;
  updateCLPreviewCount();
}
window.setCLQtyFromStock = setCLQtyFromStock;

function updateCLPreviewCount() {
  const qty = Math.max(1, parseInt(document.getElementById('cl-qty').value) || 1);
  document.getElementById('cl-label-count').textContent = `${qty} ملصق`;
}

// ── Render single preview ──
function renderCLPreview() {
  if (!clSelectedProduct) return;
  const p = clSelectedProduct;
  const name = p.name || '';
  const barcode = p.barcode || '';
  const qrVal = barcode || p.id || '';

  // Name
  document.getElementById('cl-prev-name').textContent = name;
  document.getElementById('cl-prev-barnum').textContent = barcode;

  // QR via API
  const qrCanvas = document.getElementById('cl-prev-qr');
  if (qrVal) renderQRToCanvas(qrCanvas, qrVal);

  // Barcode
  const barSvg = document.getElementById('cl-prev-bar');
  loadJsBarcode(() => {
    if (barcode) {
      try {
        GMTBarcodeSvg.draw(barSvg, barcode, { format: 'CODE128', width: 1, height: 30, displayValue: false, margin: 1 }); /* (PRT-D01) */
      } catch(e) { barSvg.innerHTML = ''; }
    } else {
      barSvg.innerHTML = '';
    }
  });
}

// ── Generate PDF ──
async function generateCombinedLabelPDF() {
  if (!clSelectedProduct) return;
  const qty = Math.max(1, parseInt(document.getElementById('cl-qty').value) || 1);
  const p = clSelectedProduct;

  showLoading('جارٍ إنشاء PDF...');

  // Load libs (no QR lib needed anymore)
  await loadLibAsync('JsBarcode', 'lib/JsBarcode.all.min.js?v=20261003', () => typeof JsBarcode !== 'undefined');
  await loadLibAsync('jspdf', 'lib/jspdf.umd.min.js?v=20261003', () => typeof window.jspdf !== 'undefined');

  try {
    const { jsPDF } = window.jspdf;

    // A4 = 210 × 297 mm
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // Label size: 30mm × 20mm
    const LW = 30; // label width mm
    const LH = 20; // label height mm
    const marginX = 5;
    const marginY = 5;
    const gapX = 3;
    const gapY = 3;

    const cols = Math.floor((210 - 2 * marginX + gapX) / (LW + gapX)); // 6 cols
    const rows = Math.floor((297 - 2 * marginY + gapY) / (LH + gapY)); // 13 rows
    const perPage = cols * rows;

    const barcode = p.barcode || '';
    const qrVal = barcode || p.id || '';
    const name = (p.name || '').substring(0, 32);

    // Fetch QR via API
    let qrDataUrl = null;
    if (qrVal) qrDataUrl = await fetchQRDataUrl(qrVal, 80);

    // Pre-render barcode to canvas
    let barDataUrl = null;
    if (barcode) {
      const barSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      barSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      try {
        GMTBarcodeSvg.draw(barSvg, barcode, { format: 'CODE128', width: 1.8, height: 35, displayValue: false, margin: 2 }); /* (PRT-D01) */
        const svgStr = new XMLSerializer().serializeToString(barSvg);
        const svgBlob = new Blob([svgStr], { type: 'image/svg+xml' });
        const svgUrl = URL.createObjectURL(svgBlob);
        barDataUrl = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0);
            URL.revokeObjectURL(svgUrl);
            resolve(c.toDataURL('image/png'));
          };
          img.onerror = reject;
          img.src = svgUrl;
        });
      } catch(e) { barDataUrl = null; }
    }

    let pageNum = 0;
    for (let i = 0; i < qty; i++) {
      const posInPage = i % perPage;
      if (posInPage === 0) {
        if (i > 0) doc.addPage();
        pageNum++;
      }
      const col = posInPage % cols;
      const row = Math.floor(posInPage / cols);
      const x = marginX + col * (LW + gapX);
      const y = marginY + row * (LH + gapY);

      // Label border
      doc.setDrawColor(180, 180, 180);
      doc.setLineWidth(0.2);
      doc.rect(x, y, LW, LH);

      // Name (top, centered, RTL-ish)
      doc.setFontSize(5.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(20, 20, 20);
      const nameLines = doc.splitTextToSize(name, LW - 2);
      doc.text(nameLines[0] || '', x + LW / 2, y + 3.5, { align: 'center' });

      // QR (left side)
      const qrSize = 12;
      const qrX = x + 1.5;
      const qrY = y + 5;
      if (qrDataUrl) {
        doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      } else {
        // Draw placeholder box
        doc.setDrawColor(200,200,200);
        doc.rect(qrX, qrY, qrSize, qrSize);
        doc.setFontSize(4);
        doc.setTextColor(150,150,150);
        doc.text('QR', qrX + qrSize/2, qrY + qrSize/2, { align: 'center' });
      }

      // Barcode (right side)
      if (barDataUrl) {
        const barW = LW - qrSize - 4.5;
        const barH = 10;
        const barX = x + qrSize + 3;
        const barY = y + 6;
        doc.addImage(barDataUrl, 'PNG', barX, barY, barW, barH);
        // Barcode number text
        if (barcode) {
          doc.setFontSize(4);
          doc.setFont('courier', 'normal');
          doc.setTextColor(80, 80, 80);
          doc.text(barcode, barX + barW / 2, y + 18, { align: 'center' });
        }
      }
    }

    // Save
    const filename = `labels_${(name || 'product').replace(/\s+/g, '_').substring(0,20)}_x${qty}.pdf`;
    doc.save(filename);
    hideLoading();
    closeModal('combined-label-modal');
    invSnd('labelPrint');
    showToast(`✅ تم إنشاء ${qty} ملصق في PDF`, 'success');

  } catch(err) {
    hideLoading();
    console.error(err);
    showToast('خطأ في إنشاء PDF: ' + (window.GMTApiErr ? GMTApiErr.say(err) : err.message), 'error');
  }
}
window.generateCombinedLabelPDF = generateCombinedLabelPDF;

window.GMTInvCombinedLabel = true;   /* علامة التحميل (probe بـGMTLazyLib) */
