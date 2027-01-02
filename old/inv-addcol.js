function openAddColumnModal(editId) {
if (editId === void 0) { editId = null; }
editingColumnId = editId;
var title = document.getElementById('add-col-title');
title.textContent = editId ? 'تعديل العمود' : 'إضافة عمود جديد';
if (editId) {
var col = columns.find(function (c) { return String(c.id) === String(editId); });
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
}
else {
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
var totalCheckbox = document.getElementById('col-include-total');
totalCheckbox.disabled = type !== 'number';
if (type !== 'number')
totalCheckbox.checked = false;
}
document.addEventListener('DOMContentLoaded', function () {
var nameInput = document.getElementById('col-display-name');
if (nameInput) {
nameInput.addEventListener('input', function () {
if (!editingColumnId) {
var key = this.value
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
function saveColumn() {
return __awaiter(this, void 0, void 0, function () {
var displayName, key, type, icon, existingCol, colData, idx;
var _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
displayName = document.getElementById('col-display-name').value.trim();
key = document.getElementById('col-key').value.trim().replace(/\s+/g, '_');
type = document.getElementById('col-type').value;
icon = document.getElementById('col-icon').value.trim() || '📋';
if (!displayName) {
showToast('أدخل اسم العمود', 'error');
return [2];
}
if (!key)
key = 'col_' + Date.now();
existingCol = editingColumnId ? columns.find(function (c) { return String(c.id) === String(editingColumnId); }) : null;
colData = {
id: editingColumnId || key + '_' + Date.now(),
dbId: existingCol ? existingCol.dbId : undefined,
displayName: displayName,
key: key,
type: type,
icon: icon,
fixed: false,
showTable: document.getElementById('col-show-table').checked,
showForm: document.getElementById('col-show-form').checked,
includeInTotal: document.getElementById('col-include-total').checked,
required: document.getElementById('col-required').checked,
isBranch: false,
options: (((_a = document.getElementById('col-options')) === null || _a === void 0 ? void 0 : _a.value) || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
sortOrder: columns.length
};
if (editingColumnId) {
idx = columns.findIndex(function (c) { return String(c.id) === String(editingColumnId); });
if (idx >= 0)
columns[idx] = colData;
}
else {
if (columns.find(function (c) { return c.key === key; })) {
showToast('هذا المعرّف موجود مسبقاً، غيّر اسم العمود', 'error');
return [2];
}
columns.push(colData);
}
if (!!isDemo) return [3, 2];
return [4, saveColumnToDB(colData)];
case 1:
_b.sent();
_b.label = 2;
case 2:
closeModal('add-column-modal');
renderColumnList();
renderAll();
showToast('تم حفظ العمود', 'success');
return [2];
}
});
});
}
window.GMTInvAddCol = true;
