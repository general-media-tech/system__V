/* ═══════════════════════════════════════════════════════════════
   inv-addcol.js — نافذة «إضافة/تعديل عمود» (إدارة الأعمدة)
   (SH-D13b) انتقلت من inventory.html بلا أيّ تغيير بالسلوك أو النصوص؛
   تُحمَّل عند أوّل فتح عبر GMTLazyLib.need('invaddcol').
   تعتمد على عموميّات الجرد: columns · editingColumnId · isDemo · saveColumnToDB · renderColumnList
   · renderAll · showToast · closeModal.
   ═══════════════════════════════════════════════════════════════ */
function openAddColumnModal(editId = null) {
  editingColumnId = editId;
  const title = document.getElementById('add-col-title');
  title.textContent = editId ? 'تعديل العمود' : 'إضافة عمود جديد';

  if (editId) {
    const col = columns.find(c => String(c.id) === String(editId));
    if (col) {
      document.getElementById('col-display-name').value = col.displayName;
      document.getElementById('col-key').value = col.key;
      document.getElementById('col-type').value = col.type;
      document.getElementById('col-icon').value = col.icon || '';
      document.getElementById('col-include-total').checked = col.includeInTotal;
      document.getElementById('col-required').checked = col.required;
      document.getElementById('col-show-table').checked = col.showTable;
      document.getElementById('col-show-form').checked = col.showForm;
    }
  } else {
    document.getElementById('col-display-name').value = '';
    document.getElementById('col-key').value = '';
    document.getElementById('col-type').value = 'number';
    document.getElementById('col-icon').value = '🏪';
    document.getElementById('col-include-total').checked = false;
    document.getElementById('col-required').checked = false;
    document.getElementById('col-show-table').checked = true;
    document.getElementById('col-show-form').checked = true;
  }

  onColTypeChange(document.getElementById('col-type').value);
  document.getElementById('add-column-modal').style.display = 'flex';
}

function openEditColumnModal(id) {
  openAddColumnModal(id);
}

function onColTypeChange(type) {
  document.getElementById('col-select-options').style.display = type === 'select' ? 'block' : 'none';
  const totalCheckbox = document.getElementById('col-include-total');
  totalCheckbox.disabled = type !== 'number';
  if (type !== 'number') totalCheckbox.checked = false;
}

// Auto-generate key from display name
document.addEventListener('DOMContentLoaded', () => {
  const nameInput = document.getElementById('col-display-name');
  if (nameInput) {
    nameInput.addEventListener('input', function() {
      if (!editingColumnId) {
        const key = this.value
          .toLowerCase()
          .replace(/\s+/g, '_')
          .replace(/[أإآ]/g, 'a')
          .replace(/[ب]/g, 'b')
          .replace(/[ت]/g, 't')
          .replace(/[ث]/g, 'th')
          .replace(/[ج]/g, 'j')
          .replace(/[ح]/g, 'h')
          .replace(/[خ]/g, 'kh')
          .replace(/[د]/g, 'd')
          .replace(/[ذ]/g, 'dh')
          .replace(/[ر]/g, 'r')
          .replace(/[ز]/g, 'z')
          .replace(/[س]/g, 's')
          .replace(/[ش]/g, 'sh')
          .replace(/[ص]/g, 'so')
          .replace(/[ض]/g, 'dh')
          .replace(/[ط]/g, 'ta')
          .replace(/[ظ]/g, 'za')
          .replace(/[ع]/g, 'aa')
          .replace(/[غ]/g, 'gh')
          .replace(/[ف]/g, 'f')
          .replace(/[ق]/g, 'q')
          .replace(/[ك]/g, 'k')
          .replace(/[ل]/g, 'l')
          .replace(/[م]/g, 'm')
          .replace(/[ن]/g, 'n')
          .replace(/[ه]/g, 'h')
          .replace(/[و]/g, 'w')
          .replace(/[ي]/g, 'y')
          .replace(/[^a-z0-9_]/g, '');
        document.getElementById('col-key').value = key || 'col_' + Date.now();
      }
    });
  }
});

async function saveColumn() {
  const displayName = document.getElementById('col-display-name').value.trim();
  let key = document.getElementById('col-key').value.trim().replace(/\s+/g, '_');
  const type = document.getElementById('col-type').value;
  const icon = document.getElementById('col-icon').value.trim() || '📋';

  if (!displayName) { showToast('أدخل اسم العمود', 'error'); return; }
  if (!key) key = 'col_' + Date.now();

  // إذا كنا نعدّل عمود موجود، احتفظ بـ dbId الخاص به
  const existingCol = editingColumnId ? columns.find(c => String(c.id) === String(editingColumnId)) : null;

  const colData = {
    id: editingColumnId || key + '_' + Date.now(),
    dbId: existingCol ? existingCol.dbId : undefined,
    displayName,
    key,
    type,
    icon,
    fixed: false,
    showTable: document.getElementById('col-show-table').checked,
    showForm: document.getElementById('col-show-form').checked,
    includeInTotal: document.getElementById('col-include-total').checked,
    required: document.getElementById('col-required').checked,
    isBranch: false,
    options: (document.getElementById('col-options')?.value || '').split(',').map(s=>s.trim()).filter(Boolean),
    sortOrder: columns.length
  };

  if (editingColumnId) {
    const idx = columns.findIndex(c => String(c.id) === String(editingColumnId));
    if (idx >= 0) columns[idx] = colData;
  } else {
    // Check duplicate key
    if (columns.find(c => c.key === key)) {
      showToast('هذا المعرّف موجود مسبقاً، غيّر اسم العمود', 'error');
      return;
    }
    columns.push(colData);
  }

  // Save to DB
  if (!isDemo) await saveColumnToDB(colData);

  closeModal('add-column-modal');
  renderColumnList();
  renderAll();
  showToast('تم حفظ العمود', 'success');
}

window.GMTInvAddCol = true;   /* علامة التحميل (probe بـGMTLazyLib) */
