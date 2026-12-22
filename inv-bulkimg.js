/* ═══════════════════════════════════════════════════════════════
   inv-bulkimg.js — «رفع صور عدّة منتجات دفعة واحدة» (نافذة نادرة)
   (SH-D13b) انتقلت من inventory.html بلا أيّ تغيير بالسلوك أو النصوص؛
   تُحمَّل عند أوّل فتح للنافذة عبر GMTLazyLib.need('invbulkimg').
   تعتمد على عموميّات صفحة الجرد: allProducts · sbClient · BUCKET · imgName · imgExt
   · invImageToStore · renderAll · showToast · closeModal · invSnd · escHtml.
   ═══════════════════════════════════════════════════════════════ */
// ============================================
// BULK IMAGE UPLOAD
// ============================================
let bulkImgFiles = [];

function openBulkImgModal() {
  bulkImgFiles = [];
  document.getElementById('bulk-img-list').style.display = 'none';
  document.getElementById('bulk-img-footer').style.display = 'none';
  document.getElementById('bulk-img-rows').innerHTML = '';
  document.getElementById('bulk-img-input').value = '';
  document.getElementById('bulk-img-modal').style.display = 'flex';
}

function handleBulkImgSelect(files) {
  bulkImgFiles = Array.from(files);
  if (!bulkImgFiles.length) return;

  const rowsEl = document.getElementById('bulk-img-rows');
  rowsEl.innerHTML = '';

  bulkImgFiles.forEach((file, i) => {
    const previewUrl = URL.createObjectURL(file);
    const options = allProducts.map(p =>
      `<option value="${escHtml(p.id)}">${escHtml(p.name)}</option>`
    ).join('');

    rowsEl.innerHTML += `
      <div style="display:flex;align-items:center;gap:12px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:10px;">
        <img src="${previewUrl}" style="width:56px;height:56px;object-fit:cover;border-radius:6px;flex-shrink:0;">
        <div style="font-size:13px;color:var(--text2);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(file.name)}</div>
        <select id="bulk-select-${i}" style="background:var(--surface3);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text);font-size:13px;font-family:inherit;min-width:180px;">
          <option value="">— اختر منتج —</option>
          ${options}
        </select>
        <div id="bulk-status-${i}" style="font-size:18px;min-width:24px;text-align:center;"></div>
      </div>`;
  });

  document.getElementById('bulk-img-list').style.display = 'block';
  document.getElementById('bulk-img-footer').style.display = 'flex';
}

async function saveBulkImages() {
  if (!sbClient) { showToast('يجب الاتصال بـ Supabase أولاً', 'error'); return; }

  let saved = 0, skipped = 0;
  for (let i = 0; i < bulkImgFiles.length; i++) {
    const productId = document.getElementById(`bulk-select-${i}`)?.value;
    const statusEl = document.getElementById(`bulk-status-${i}`);
    if (!productId) { statusEl.textContent = '⏭️'; skipped++; continue; }

    statusEl.textContent = '⏳';
    try {
      const file = window.GMTImgShrink ? await GMTImgShrink(bulkImgFiles[i]) : bulkImgFiles[i];   /* (TASK-A0564) ≤٢٠٠٠px قبل الرفع */
      const path = `products/${imgName(productId, imgExt(file))}`;   /* (OWN-05#123) اسمٌ لاتيني صغير موحّد (كان «<id>.<امتداد الملف كما كُتب>») */

      // Upload to Supabase storage
      const { error: upErr } = await sbClient.storage.from(BUCKET).upload(path, file, { upsert: true });
      if (upErr) throw upErr;

      // Get public URL
      const { data: urlData } = sbClient.storage.from(BUCKET).getPublicUrl(path);
      const publicUrl = urlData.publicUrl;

      // Update product record
      const { error: dbErr } = await sbClient.from('products').update({ image_url: publicUrl }).eq('id', productId);
      if (dbErr) throw dbErr;

      // Update local state
      const prod = allProducts.find(p => String(p.id) === String(productId));
      if (prod) { prod.image_url = publicUrl; invImageToStore(prod, publicUrl); }

      statusEl.textContent = '✅';
      saved++;
    } catch (err) {
      console.error(err);
      document.getElementById(`bulk-status-${i}`).textContent = '❌';
    }
  }

  renderAll();
  if (saved > 0) invSnd('invPhoto');
  showToast(`تم رفع ${saved} صورة${skipped ? ` — تم تخطي ${skipped}` : ''}`, saved > 0 ? 'success' : 'warning');
  if (saved > 0) setTimeout(() => closeModal('bulk-img-modal'), 1200);
}

/* السحب والإفلات: العنصر موجود بالصفحة أصلاً، والوحدة تُحمَّل بعد DOMContentLoaded فنربطه فوراً */
(function () {
  function bindDrop() {
    const drop = document.getElementById('bulk-img-drop');
    if (!drop || drop.dataset.invBulkBound === '1') return;
    drop.dataset.invBulkBound = '1';
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.style.borderColor = 'var(--red)'; });
    drop.addEventListener('dragleave', () => { drop.style.borderColor = 'var(--border)'; });
    drop.addEventListener('drop', e => {
      e.preventDefault();
      drop.style.borderColor = 'var(--border)';
      handleBulkImgSelect(e.dataTransfer.files);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindDrop); else bindDrop();
})();
window.GMTInvBulkImg = true;   /* علامة التحميل (probe بـGMTLazyLib) */
