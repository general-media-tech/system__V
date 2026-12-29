/* gmt-staff-channels.js — GMTStaffChannels.open({ user: معرّف الحساب } أو { admin: اسم الأدمن }, الاسم): رابط دخول لقنوات تيليغرام (NOTIF-Y01 · المالك seq 3031)
   تيليغرام ما بيسمح لبوت يضمّ حدا لحاله، فالأدمن بيختار القنوات وبيطلع رابط لكلّ وحدة: لشخص واحد وبيخلص بعد ٣ أيّام. السيرفر بيتأكّد إنّ الطالب أدمن. */
(function (g) {
  'use strict';
  if (g.GMTStaffChannels) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var BT = 'min-height:46px;border-radius:11px;padding:9px 14px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;', B1 = BT + 'border:0;background:#D5001C;color:#fff', B2 = BT + 'border:1.5px solid #cbd5e1;background:#fff;color:#0f172a';
  var ERR = { auth: 'ادخل الإدارة من جديد باسمك وكلمة سرّك، وبعدها جرّب', no_token: 'بوت تيليغرام مو شغّال هلّق', telegram: 'تيليغرام ما ردّ. جرّب بعد شوي', not_approved: 'الحساب موقوف أو لسا ما توافق عليه' };
  async function call(b) {
    var D = g.GMT_DB.MAIN, t = '', r, j = null; try { t = g.sessionStorage.getItem('gmt_adm_sess') || ''; } catch (_) {}
    if (!t) { r = new Error(ERR.auth); r.auth = 1; throw r; }
    try { r = await g.fetch(D.url + '/functions/v1/gmt-staff-channels', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json', 'x-gmt-session': t }, body: JSON.stringify(b) }); } catch (_) { throw new Error('النت مقطوع أو ضعيف. جرّب مرّة تانية'); }
    try { j = await r.json(); } catch (_) {}
    if (!r.ok || !j || !j.ok) { var er = new Error(ERR[j && j.error] || 'ما زبطت. جرّب مرّة تانية'); er.auth = !!(j && j.error === 'auth'); throw er; }
    return j;
  }
  function text(name, L, days) { return 'مرحباً ' + name + '،\nهذه روابط قنوات العمل في تيليغرام. كل رابط يُستخدم مرة واحدة، وصالح لمدة ' + days + ' أيام:\n\n' + L.map(function (x) { return x.t + ':\n' + x.url; }).join('\n\n'); }
  async function open(who, name) {
    var m = g.GMTModal.open({ id: 'gmt-staff-ch', title: 'قنوات تيليغرام — ' + name, size: 'sm' }), msg = '';
    var fail = function (e) { if (m.body.isConnected) m.setBody('<div role="alert" style="padding:18px;text-align:center;font-weight:800;color:#b91c1c">' + esc(e.message) + '</div><button type="button" data-re' + (e.auth ? '="in"' : '') + ' style="' + B2 + ';width:100%">' + (e.auth ? 'ادخل الإدارة' : 'جرّب مرّة تانية') + '</button>'); };
    async function list() {
      m.setBody('<div style="padding:26px;text-align:center;font-weight:700;color:#5b6472">لحظة…</div>');
      try {
        var L = (await call({ a: 'list' })).list, no = L.filter(function (x) { return !x.can; }); if (!m.body.isConnected) return;
        m.setBody('<div style="font-size:14px;color:#334155;font-weight:700;margin-bottom:8px">علّم القنوات اللي بدّك «' + esc(name) + '» يشوفها:</div>' + L.map(function (x) { return '<label style="display:flex;gap:10px;align-items:center;min-height:46px;border-bottom:1px solid #eef2f7;font-weight:800;' + (x.can ? '' : 'color:#94a3b8') + '"><input type="checkbox" data-ch="' + esc(x.k) + '"' + (x.can ? '' : ' disabled') + ' style="flex:0 0 22px;width:22px;height:22px;min-height:0;padding:0;margin:0">' + esc(x.t) + '</label>'; }).join('') +
          (no.length ? '<div style="font-size:13px;color:#92400e;font-weight:700;margin-top:8px">الرماديّة: البوت ما معه صلاحية دعوة فيها. من تيليغرام: القناة ← المشرفين ← البوت ← شغّل «دعوة مستخدمين».</div>' : '') + '<button type="button" data-mk style="' + B1 + ';width:100%;margin-top:12px">اعمل الروابط</button>');
      } catch (e) { fail(e); }
    }
    m.body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-re')) { if (b.getAttribute('data-re') === 'in' && g.GMTAuth && g.GMTAuth.admin) { if (!await g.GMTAuth.admin.login('قنوات تيليغرام')) return; } list(); return; }
      if (b.hasAttribute('data-wa')) { g.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); return; }
      if (b.hasAttribute('data-cp')) { try { await g.navigator.clipboard.writeText(msg); b.textContent = 'انتسخت'; } catch (_) { var a = m.body.querySelector('textarea'); a.focus(); a.select(); b.textContent = 'انسخها من المربّع'; } return; }
      if (!b.hasAttribute('data-mk')) return;
      var ks = [].map.call(m.body.querySelectorAll('[data-ch]:checked'), function (x) { return x.dataset.ch; }); if (!ks.length) { g.GMTAsk.alert('علّم قناة وحدة على الأقلّ', { title: 'قنوات تيليغرام' }); return; }
      b.disabled = true; b.textContent = 'لحظة…';
      try {
        var r = await call(Object.assign({ a: 'links', ks: ks }, who)), ok = r.links.filter(function (x) { return x.url; }), bad = r.links.filter(function (x) { return !x.url; }); if (!m.body.isConnected) return;
        if (!ok.length) throw new Error('تيليغرام ما عطى ولا رابط. جرّب بعد شوي');
        msg = text(name, ok, r.days);
        m.setBody('<div style="font-size:14px;color:#334155;font-weight:700;margin-bottom:8px">الروابط جاهزة. كلّ رابط لشخص واحد وبيخلص بعد ' + r.days + ' أيّام.</div><textarea readonly rows="9" aria-label="الرسالة" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:11px;padding:10px;font:inherit;font-size:14px;line-height:1.7">' + esc(msg) + '</textarea>' +
          (bad.length ? '<div style="font-size:13px;color:#b91c1c;font-weight:800;margin-top:6px">ما طلع رابط لـ: ' + esc(bad.map(function (x) { return x.t; }).join('، ')) + '</div>' : '') + '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-wa style="' + B1 + ';flex:1">ابعتها واتساب</button><button type="button" data-cp style="' + B2 + ';flex:1">انسخ الرسالة</button></div>');
      } catch (er) { fail(er); }
    });
    await list(); return m;
  }
  g.GMTStaffChannels = { open: open };
})(window);
