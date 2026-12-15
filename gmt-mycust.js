/* (POS-D09f) شاشة «زبائني» المستقلة داخل نقطة البيع — قراءة فقط ومقيّدة دائماً بفرع الجلسة. */
(function (global) {
  'use strict';
  if (global.GMTMyCust) return;

  const PAGE = 50;
  const state = { branchKey: '', branchName: '', isAdmin: false, rows: [], offset: 0, hasMore: false, query: '', source: '', busy: false, fallback: false, error: '' };
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const sourceLabel = value => global.GMTCustSrc ? global.GMTCustSrc.label(value) : '';
  function cfg() {
    try { if (global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url) return { url: GMT_DB.MAIN.url, key: GMT_DB.MAIN.key }; } catch (_) {}
    try { if (global.CONFIG && CONFIG.SUPABASE_URL) return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_ANON_KEY || CONFIG.SUPABASE_KEY }; } catch (_) {}
    return null;
  }
  function headers(d) { return { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }; }
  async function getRows(offset) {
    const d = cfg(); if (!d || !d.url || !d.key) throw new Error('إعداد الاتصال غير متاح');
    const fields = 'id,name,phone,address,source,customer_type,is_blocked,last_invoice,created_at,is_regular';
    const url = d.url + '/rest/v1/gmt_customers?branch_key=eq.' + encodeURIComponent(state.branchKey) + '&select=' + fields + '&order=created_at.desc&limit=' + PAGE + '&offset=' + offset;
    let r = await (typeof global.sbFetchTimeout === 'function' ? global.sbFetchTimeout(url, { headers: headers(d) }, 10000) : fetch(url, { headers: headers(d) }));
    if (!r.ok && /is_regular|column/i.test(await r.clone().text().catch(() => ''))) {
      const fallbackUrl = d.url + '/rest/v1/gmt_customers?branch_key=eq.' + encodeURIComponent(state.branchKey) + '&select=id,name,phone,address,source,customer_type,is_blocked,last_invoice,created_at&order=created_at.desc&limit=' + PAGE + '&offset=' + offset;
      r = await (typeof global.sbFetchTimeout === 'function' ? global.sbFetchTimeout(fallbackUrl, { headers: headers(d) }, 10000) : fetch(fallbackUrl, { headers: headers(d) }));
    }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    if (!Array.isArray(data)) throw new Error('استجابة سجل العملاء غير صالحة');
    return data;
  }
  function filteredRows() {
    const q = state.query.trim().toLocaleLowerCase();
    return state.rows.filter(c => {
      if (state.source === '__empty' && String(c.source || '').trim()) return false;
      if (state.source && state.source !== '__empty' && c.source !== state.source) return false;
      if (!q) return true;
      return String(c.name || '').toLocaleLowerCase().includes(q) || String(c.phone || '').toLocaleLowerCase().includes(q);
    });
  }
  function modal() { return document.getElementById('gmt-mycust-modal'); }
  function render() {
    const root = modal(); if (!root) return;
    const list = filteredRows();
    const sources = (global.GMTCustSrc && GMTCustSrc.LIST) || [];
    const chips = [['', 'الكل'], ...sources.map(x => [x.k, x.ic + ' ' + x.t]), ['__empty', 'بلا مصدر']];
    root.innerHTML = `
      <div style="position:fixed;inset:0;z-index:10020;background:#0009;display:flex;align-items:flex-end;justify-content:center;direction:rtl;font-family:inherit;" data-mycust-backdrop>
        <section role="dialog" aria-modal="true" aria-label="زبائني" style="background:#fff;color:#111;width:100%;max-width:760px;height:min(94dvh,900px);border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 50px #0004;">
          <header style="background:#111827;color:#fff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="min-width:0;"><div style="font-size:16px;font-weight:900;">👥 زبائني</div><div style="font-size:11px;opacity:.8;">${esc(state.branchName)} · ${state.fallback ? 'من الذاكرة المحلية' : 'سجل هذا الفرع'}</div></div>
            <button type="button" data-action="close" title="رجوع" aria-label="رجوع" style="flex:none;border:1px solid #ffffff55;background:#ffffff18;color:#fff;border-radius:10px;padding:8px 12px;font:inherit;font-weight:800;">→ رجوع</button>
          </header>
          <div style="padding:12px 14px 8px;border-bottom:1px solid #e5e7eb;">
            <input data-search type="search" value="${esc(state.query)}" placeholder="ابحث بالاسم أو رقم الهاتف" aria-label="البحث عن زبون" style="box-sizing:border-box;width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:11px 12px;font:inherit;direction:rtl;">
            <div data-source-chips style="display:flex;gap:6px;overflow-x:auto;padding:9px 0 2px;scrollbar-width:thin;">${chips.map(([k,t]) => `<button type="button" data-source="${esc(k)}" style="white-space:nowrap;flex:none;border:1px solid ${state.source===k?'#111827':'#d1d5db'};background:${state.source===k?'#111827':'#fff'};color:${state.source===k?'#fff':'#334155'};border-radius:999px;padding:6px 10px;font:inherit;font-size:11px;font-weight:800;">${esc(t)}</button>`).join('')}</div>
            ${state.error ? `<div role="status" style="background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;border-radius:9px;padding:8px 10px;margin-top:8px;font-size:11px;font-weight:700;">${esc(state.error)}</div>` : ''}
            ${state.fallback ? '<div role="status" style="font-size:11px;color:#92400e;margin-top:5px;">⚠️ تعذّر الاتصال بسجلّ العملاء؛ هذه نسخة محلية قد لا تكون كاملة.</div>' : ''}
          </div>
          <div data-list style="overflow:auto;flex:1;min-height:0;padding:10px 12px;">
            ${state.busy && !state.rows.length ? '<div style="padding:30px;text-align:center;color:#64748b;">جارٍ تحميل زبائن الفرع…</div>' : ''}
            ${!state.busy && !state.rows.length && !state.error ? '<div style="padding:30px;text-align:center;color:#64748b;">لا توجد نتائج محفوظة للعرض.</div>' : ''}
            ${list.map(c => {
              const blocked = !!c.is_blocked;
              const src = sourceLabel(c.source);
              return `<article data-customer="${esc(c.id)}" style="border:1px solid ${blocked?'#fecaca':'#e2e8f0'};background:${blocked?'#fff7f7':'#fff'};border-radius:12px;padding:11px 12px;margin:0 0 9px;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                  <div style="min-width:0;flex:1;"><div style="font-weight:900;font-size:14px;overflow-wrap:anywhere;">${blocked?'🚫 محظور · ':''}${esc(c.name || '—')}${c.is_regular?' <span style="font-size:10px;color:#166534;">⭐ دائم</span>':''}</div><div style="font-size:12px;color:#475569;direction:ltr;text-align:right;margin-top:3px;">${esc(c.phone || '—')}</div><div style="font-size:11px;color:#64748b;margin-top:4px;">${src ? esc(src) : 'بلا مصدر'}${c.customer_type ? ' · ' + esc(c.customer_type) : ''}</div></div>
                  <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px;max-width:54%;">
                    ${c.phone ? `<a href="tel:${esc(String(c.phone).replace(/[^0-9+]/g,''))}" style="text-decoration:none;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:11px;font-weight:800;color:#111827;">📞 اتصال</a>` : ''}
                    ${!blocked && c.phone ? '<button type="button" data-action="whatsapp" data-phone="' + esc(c.phone) + '" data-name="' + esc(c.name || '') + '" style="border:1px solid #86efac;background:#f0fdf4;color:#166534;border-radius:8px;padding:6px 8px;font:inherit;font-size:11px;font-weight:800;">💬 واتساب</button>' : ''}
                    <button type="button" data-action="invoices" data-phone="${esc(c.phone || '')}" data-name="${esc(c.name || '')}" style="border:1px solid #cbd5e1;background:#f8fafc;color:#111827;border-radius:8px;padding:6px 8px;font:inherit;font-size:11px;font-weight:800;">🧾 فواتيره</button>
                  </div>
                </div>
              </article>`;
            }).join('')}
            ${state.busy && state.rows.length ? '<div style="padding:12px;text-align:center;color:#64748b;">جارٍ تحميل المزيد…</div>' : ''}
            ${!state.busy && state.hasMore ? '<button type="button" data-action="more" style="display:block;width:100%;border:1px solid #cbd5e1;background:#f8fafc;border-radius:10px;padding:10px;font:inherit;font-weight:800;">عرض المزيد (حتى ٥٠ زبوناً إضافياً)</button>' : ''}
            ${!state.busy && !list.length && state.rows.length ? '<div style="padding:24px;text-align:center;color:#64748b;">لا توجد نتائج مطابقة للبحث والفلتر.</div>' : ''}
          </div>
          <footer style="border-top:1px solid #e5e7eb;padding:10px 12px;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
            <span style="font-size:11px;color:#64748b;">${list.length} معروض · ${state.rows.length} محمّل</span>
            <button type="button" data-action="export" style="border:0;background:#111827;color:#fff;border-radius:9px;padding:9px 12px;font:inherit;font-size:12px;font-weight:900;">⬇️ جهات اتصال (.vcf)</button>
          </footer>
        </section>
      </div>`;
    const search = root.querySelector('[data-search]');
    if (search) { search.addEventListener('input', () => { state.query = search.value; render(); const n = modal() && modal().querySelector('[data-search]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }
    root.querySelectorAll('[data-source]').forEach(btn => btn.addEventListener('click', () => { state.source = btn.getAttribute('data-source') || ''; render(); }));
    root.querySelectorAll('[data-action]').forEach(btn => btn.addEventListener('click', async () => {
      const action = btn.getAttribute('data-action');
      if (action === 'close') close();
      else if (action === 'more') await load(true);
      else if (action === 'export') exportVcf();
      else if (action === 'whatsapp') {
        if (global.GMTWhatsApp && GMTWhatsApp.open) GMTWhatsApp.open(btn.getAttribute('data-phone'), '');
        else notify('واتساب غير متاح حالياً');
      } else if (action === 'invoices') {
        if (typeof global.openMyCustInvoices === 'function') { const phone = btn.getAttribute('data-phone'); const name = btn.getAttribute('data-name'); close(); global.openMyCustInvoices(phone, name); }
        else notify('سجل الفواتير غير متاح حالياً');
      }
    }));
    const backdrop = root.querySelector('[data-mycust-backdrop]');
    if (backdrop) backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
  }
  function notify(message) { try { if (global.showToast) showToast(message, 'err'); else alert(message); } catch (_) {} }
  function close() { const el = modal(); if (el) el.remove(); }
  async function fallbackLocal() {
    if (!global.GMTCustCache || typeof GMTCustCache.search !== 'function') return false;
    const q = state.query || '';
    const rows = await GMTCustCache.search(q, 200);
    state.rows = (Array.isArray(rows) ? rows : []).filter(c => String(c.branch_key || '') === state.branchKey);
    state.offset = state.rows.length; state.hasMore = false; state.fallback = true;
    return state.rows.length > 0;
  }
  async function load(more) {
    if (state.busy) return;
    state.busy = true; state.error = ''; render();
    const start = more ? state.offset : 0;
    try {
      const page = await getRows(start);
      if (more) state.rows = state.rows.concat(page); else state.rows = page;
      state.offset = start + page.length; state.hasMore = page.length === PAGE; state.fallback = false;
    } catch (e) {
      state.error = 'تعذّر قراءة سجلّ العملاء (' + ((e && e.message) || 'خطأ اتصال') + '). لم نعتبر فشل الاتصال صفراً من العملاء.';
      if (!more) {
        try { const found = await fallbackLocal(); if (found) state.error = 'تعذّرت قراءة السجلّ من الخادم؛ عُرضت البيانات المتاحة في الذاكرة المحلية.'; }
        catch (_) { state.rows = []; state.fallback = false; }
      }
    } finally { state.busy = false; render(); }
  }
  function exportVcf() {
    const rows = filteredRows().filter(c => global.GMTVcf && GMTVcf.phone(c.phone));
    if (!rows.length) { notify('لا توجد زبائن بأرقام هاتف ضمن النتائج الحالية'); return; }
    if (!global.GMTVcf || typeof GMTVcf.build !== 'function') { notify('وحدة جهات الاتصال غير محمّلة'); return; }
    const text = GMTVcf.build(rows, {
      branchName: c => c.branch_name || state.branchName,
      typeLabel: c => ({ wholesale:'جملة', retail:'مفرق', maintenance:'صيانة' }[c.customer_type] || '')
    });
    const date = global.GMTLedger && GMTLedger.localYMD ? GMTLedger.localYMD(new Date()) : new Date().toISOString().slice(0, 10);
    const blob = new Blob([text], { type: 'text/x-vcard' });
    const a = document.createElement('a'); const url = URL.createObjectURL(blob);
    a.href = url; a.download = 'GMT-customers-' + date + '.vcf'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    try { if (global.showToast) showToast('نُزّل ملف جهات الاتصال (' + rows.length + ')', 'ok'); } catch (_) {}
  }
  function open(opts) {
    opts = opts || {};
    const branch = opts.branchKey ? { key: opts.branchKey, name: opts.branchName || opts.branchKey } : (global.branch || {});
    if (!branch.key) { notify('لا يمكن فتح «زبائني» قبل تحديد فرع نقطة البيع'); return; }
    state.branchKey = String(branch.key); state.branchName = String(branch.name || branch.key);
    state.isAdmin = !!opts.isAdmin; state.rows = []; state.offset = 0; state.hasMore = false; state.query = ''; state.source = ''; state.fallback = false; state.error = ''; state.busy = false;
    close();
    const root = document.createElement('div'); root.id = 'gmt-mycust-modal'; root.setAttribute('data-gmt-modal', ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root._gmtClose = close;
    document.body.appendChild(root); render(); load(false);
  }
  global.GMTMyCust = { open, close, exportVcf };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.GMTMyCust;
})(typeof window !== 'undefined' ? window : globalThis);
