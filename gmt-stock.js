/* ═══════════════════════════════════════════════════════════════════════════
   gmt-stock.js — حركةُ المخزون: مسارٌ واحد لا يفشل صامتاً
   أُنشئ: 2026-10-03 · طلباتك ن٨ و ن٩ (ومعهما البلاغ ٣٦)

   ── ن٨: «الأشياء يلي تعذّر نقلها لازم نلاقيلها حل» ──────────────────────────
   شاشتُك تقول: «الفاتورة TRF-00009# حُفظت «ناقصة». تعذّر خصم ٣١ صنف».
   والسبب المُثبَت (وشاشتُك الثانية تقوله حرفياً): الدالّتان الذرّيتان
   `deduct_branch_stock` و`add_branch_stock` **غير موجودتين في قاعدتك** لأنّ
   ملفّ SQL لم يُشغَّل بعد.

   وحتى الآن كان كلُّ ما نملكه هو **إخبارُك بالسبب**. وهذا ليس حلاً: الفاتورة
   تبقى عالقة، والبضاعة لا تتحرّك، وأنت تنتظر SQL.

   الحلّ هنا — مسارٌ احتياطيٌّ يعمل **بلا أيّ SQL**:
     ① نُجرّب الدالّة الذرّية أوّلاً (الطريق الصحيح، آمنٌ عند تزامن عدّة كاشيرات).
     ② فإن كانت غير موجودة ⇒ نقرأ الكميّة، نكتب الجديدة، **ثمّ نقرأ ثانيةً
        للتأكّد** أنّها كُتبت فعلاً. وإن لم تتطابق القراءةُ الثانية نُعلن فشلاً
        صريحاً ولا ندّعي نجاحاً.
     ③ ونُسجّل أيَّ مسارٍ استُعمل، فتعرف أنّ هذه الحركة تمّت بالاحتياطي.

   ⚠️ وأقولها بصراحة: المسار الاحتياطي **ليس ذرّياً**. لو ضغط كاشيران على
      نفس المنتج في نفس اللحظة قد تضيع إحدى الحركتين. ولذلك هو **احتياطيٌّ
      لا بديل**، ويبقى التنبيه ظاهراً حتى تُشغّل SQL. لكن «يعمل مع خطرٍ نادر»
      أفضل من «لا يعمل أبداً» — وأنت اليوم في الثانية.

   ── ن٩: تجاوز مخزون المصدر بموافقتك ─────────────────────────────────────────
   نصُّك: «وقت حطّ في فاتورة النقل عدد أعلى من مخزون الفرع الأساسي فيعطيني
   رسالة، إذا وافقت عليها فيعلّي مخزون الفرع الأساسي. يعني مثلاً هي قطع فيها
   ٢١، أنا نقلت ٢٢، فيسألني «هاي فيها ٢١»، إذا وافقت فيصير بالمصدر ٢٢».

   فالمنطق المنفَّذ: المطلوب > الموجود ⇒ نسأل بنافذة النظام ⇒ إن وافقت
   يُرفَع المصدر إلى **المطلوب** أوّلاً (ويُسجَّل سببُ الرفع باسمك)، ثمّ تتمّ
   الحركة كاملةً. وإن رفضت لا يُلمَس شيء.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTStock) return;

  var usedFallback = false;      /* هل استُعمل الاحتياطي في هذه الجلسة؟ */
  var rpcMissing   = null;       /* null = لم نفحص · true/false */

  function creds() {
    if (global.GMTCreds) return global.GMTCreds();
    var g = global;
    return {
      url: g.SB || g.SUPABASE_URL || (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.url) || '',
      key: g.KEY || g.SUPABASE_ANON_KEY || (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.key) || ''
    };
  }

  function headers(extra) {
    var c = creds();
    return Object.assign({
      apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json'
    }, extra || {});
  }

  var MISSING_RE = /PGRST202|PGRST203|Could not find the function|could not choose the best candidate|does not exist|42883|42725/i;   /* (2026-10-06) +PGRST203: نسختان من الدالّة في القاعدة (integer وnumeric) ⇒ كل نداءٍ يُرفض */

  /* ── نداءُ الدالّة الذرّية ──────────────────────────────────────────────── */
  /* (INV-F02 · A1940) رقم عمليّة لكلّ حركة (x-gmt-op): القاعدة بترفض نفس الرقم مرّتين على نفس المنتج والفرع (GMT_DUP_OP) بلا ما تغيّر الكمّية.
     ⇐ إذا ضاع الردّ (نت ضعيف) منعيد المحاولة بنفس الرقم بأمان، وجهازين عم يستلموا نفس الفاتورة ما بيضيفوا البند مرّتين. */
  var DUP_RE = /GMT_DUP_OP/;
  function newOp() {
    try { if (global.crypto && crypto.randomUUID) return 'm:' + crypto.randomUUID(); } catch (_) {}
    return 'm:' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
  }
  function opHdr(op, extra) { return Object.assign({}, extra || {}, op ? { 'x-gmt-op': encodeURIComponent(op) } : {}); }

  async function rpc(name, body, op) {
    var c = creds();
    if (!c.url) return { ok: false, missing: false, error: 'لا مفاتيح قاعدة' };
    var r;
    try {
      r = await fetch(c.url + '/rest/v1/rpc/' + name, {
        method: 'POST', headers: headers(opHdr(op)), body: JSON.stringify(body)
      });
    } catch (e) {
      return { ok: false, missing: false, net: true, error: (e && e.message) || 'تعذّر الاتصال' };
    }
    /* ⚠️ `res.ok` قبل قراءة الجسم — قاعدةٌ مسجّلة عندنا */
    if (r.ok) {
      /* (٧ ط · فحص مضاد) نسخةٌ قديمة من الدالّة تُرجع `false` حين لا يكفي الرصيد — كانت تُحسب
         نجاحاً فيُكمَل النقل والمصدرُ لم يُخصم (البضاعة تتضاعف). الآن: false ⇒ رفضٌ صريح. */
      var body = await r.text().catch(function () { return ''; });
      if (String(body).trim() === 'false') return { ok: false, missing: false, refused: true, error: 'الرصيد غير كافٍ (رفضته القاعدة)' };
      return { ok: true, missing: false, value: body };
    }
    var t = await r.text().catch(function () { return ''; });
    if (DUP_RE.test(t)) return { ok: true, missing: false, dup: true };
    return { ok: false, missing: MISSING_RE.test(t) || r.status === 404, error: 'HTTP ' + r.status + ' ' + t.slice(0, 160) };
  }

  /* ── قراءةُ كميّة فرعٍ لمنتج ────────────────────────────────────────────── */
  async function readQty(productId, branchKey) {
    var c = creds();
    var url = c.url + '/rest/v1/products?id=eq.' + encodeURIComponent(productId) +
              '&select=' + encodeURIComponent('id,' + branchKey) + '&limit=1';
    var r = await fetch(url, { headers: headers() });
    if (!r.ok) {
      var t = await r.text().catch(function () { return ''; });
      throw new Error('قراءة المخزون: HTTP ' + r.status + ' ' + t.slice(0, 120));
    }
    var rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) throw new Error('المنتج غير موجود');
    var v = Number(rows[0][branchKey]);
    return isFinite(v) ? v : 0;
  }

  /* ── كتابةُ كميّةٍ مع **قراءةٍ تحقّقية** بعدها ─────────────────────────── */
  async function writeQty(productId, branchKey, newQty, op) {
    var c = creds();
    var patch = {};
    patch[branchKey] = newQty;
    var r = await fetch(c.url + '/rest/v1/products?id=eq.' + encodeURIComponent(productId), {
      method: 'PATCH', headers: headers(opHdr(op, { Prefer: 'return=minimal' })), body: JSON.stringify(patch)
    });
    if (!r.ok && r.status !== 204) {
      var t = await r.text().catch(function () { return ''; });
      if (DUP_RE.test(t)) return 'dup';
      throw new Error('كتابة المخزون: HTTP ' + r.status + ' ' + t.slice(0, 120));
    }
    /* القراءةُ الثانية — بلاها لا نعرف إن كُتبت فعلاً (RLS قد تبتلع الكتابة) */
    var back = await readQty(productId, branchKey);
    if (Number(back) !== Number(newQty)) {
      throw new Error('الكتابةُ لم تُثبَّت: المطلوب ' + newQty + ' والموجود بعدها ' + back +
                      ' — الأرجح صلاحيات RLS على جدول المنتجات.');
    }
    return back;
  }

  /* ── (INV-F13) كتابة شرطيّة: PATCH products?id=eq.X&<فرع>=eq.<قبل> ⇐ صف واحد = تمّ · صفر = تغيّر من جهاز تاني ──
     ذرّية بالقاعدة (WHERE) — ومُشغّل سجلّ المخزون بيكتب الحركة متل أيّ تعديل (المصدر من FLOW) */
  async function casQty(productId, branchKey, before, after, op) {
    var c = creds(), patch = {}; patch[branchKey] = after;
    try { if (FLOW && global.GMTStockCtx) GMTStockCtx(typeof FLOW.src === 'object' ? FLOW.src[after > before ? 'add' : 'deduct'] : FLOW.src, FLOW.ref); } catch (_) {}
    try {
      var r = await fetch(c.url + '/rest/v1/products?id=eq.' + encodeURIComponent(productId) + '&' + branchKey + '=eq.' + encodeURIComponent(before) + '&select=id,' + branchKey,
        { method: 'PATCH', headers: headers(opHdr(op, { Prefer: 'return=representation' })), body: JSON.stringify(patch) });
      try { global.__gmtStockCtx = null; } catch (_) {}
      if (!r.ok) return { ok: false };                       /* صلاحيّة/عطل ⇐ المسار القديم (الدالّة) */
      var rows = await r.json().catch(function () { return null; });
      if (Array.isArray(rows) && rows.length === 1 && Number(rows[0][branchKey]) === Number(after)) return { ok: true };
      if (Array.isArray(rows) && rows.length === 0) {
        var now = null; try { now = await readQty(productId, branchKey); } catch (_) {}
        if (now !== null && Number(now) === Number(before)) return { ok: false };   /* ما تغيّر شي بس الكتابة انبلعت (صلاحيّات) ⇐ المسار القديم */
        return { ok: false, conflict: true, now: now };
      }
      return { ok: false };
    } catch (e) { try { global.__gmtStockCtx = null; } catch (_) {} return { ok: false }; }
  }

  /* ── الحركةُ الواحدة: خصمٌ أو إضافة ───────────────────────────────────── */
  var FLOW = null;   /* (INV-F01) سياق العمليّة الجارية: { src, ref } */
  async function move(kind, productId, branchKey, qty, op) {
    qty = Number(qty) || 0;
    if (!productId || !branchKey || qty <= 0) return { ok: false, error: 'مُدخَلٌ ناقص' };

    var fn = (kind === 'deduct') ? 'deduct_branch_stock' : 'add_branch_stock';
    /* (INV-F01 · seq A1233) مصدر الحركة بسجلّ المخزون: نقل طالع/داخل · إعادة إنشاء — بيتمسح بعد الطلب */
    try { if (FLOW && global.GMTStockCtx) GMTStockCtx(typeof FLOW.src === 'object' ? FLOW.src[kind] : FLOW.src, FLOW.ref); } catch (_) {}
    op = op || newOp();
    var args = { p_product_id: productId, p_branch_key: branchKey, p_qty: qty }, again = false;
    var res = await rpc(fn, args, op);
    if (res.net) {   /* الردّ ضاع: ممكن تكون انكتبت ⇐ نفس الحركة بنفس الرقم، وإن كانت مكتوبة القاعدة بتقول «موجودة» */
      await new Promise(function (z) { setTimeout(z, 2200); });
      try { if (FLOW && global.GMTStockCtx) GMTStockCtx(typeof FLOW.src === 'object' ? FLOW.src[kind] : FLOW.src, FLOW.ref); } catch (_) {}
      again = true; res = await rpc(fn, args, op);
    }
    try { global.__gmtStockCtx = null; } catch (_) {}
    if (res.net) return { ok: false, net: true, error: res.error, path: 'rpc' };   /* ما منكتب بمسار تاني وحالة الأولى مو معروفة */
    if (res.ok) { rpcMissing = false; return { ok: true, path: 'rpc', dup: !!(res.dup && !again) }; }
    if (res.refused) { rpcMissing = false; return { ok: false, refused: true, error: res.error, path: 'rpc' }; }
    /* (2026-10-06 · صورتك «تعذّر خصم ٣٧ صنف») — كل عطلٍ في الدالّة نفسها (نسخةٌ قديمة · نسختان متضاربتان ·
       صلاحيّة) كان يُسقط البند كلّه بصمت. الآن: نحاول المسار الاحتياطيّ المُتحقَّق، ونُرجع **السبب الحقيقي**
       إن فشل هو أيضاً — لا «المخزون لم يكفِ» العامّة. */
    if (!res.missing) {
      try {
        var cur0 = await readQty(productId, branchKey);
        var next0 = (kind === 'deduct') ? (cur0 - qty) : (cur0 + qty);
        /* (INV-F13) متل الدالّة بالقاعدة: الرصيد ما بيكفّي ⇐ رفض، مو قصّ عند الصفر (كان النقل يضيف للوجهة الكمّية كاملة والمصدر ما نقص غير الموجود ⇐ بضاعة من لا شي) */
        if (next0 < 0) return { ok: false, refused: true, error: 'الرصيد غير كافٍ (الموجود ' + cur0 + ' والمطلوب ' + qty + ')', path: 'fallback' };
        if (await writeQty(productId, branchKey, next0, op) === 'dup') return { ok: true, path: 'fallback', dup: true };
        usedFallback = true;
        return { ok: true, path: 'fallback', before: cur0, after: next0, rpcError: res.error };
      } catch (e0) {
        return { ok: false, error: 'الدالّة: ' + res.error + ' · الاحتياطي: ' + ((e0 && e0.message) || ''), path: 'rpc' };
      }
    }

    /* الدالّةُ غير موجودة ⇒ المسارُ الاحتياطي (ن٨) */
    rpcMissing = true;
    try {
      var cur = await readQty(productId, branchKey);
      var next = (kind === 'deduct') ? (cur - qty) : (cur + qty);
      if (next < 0) return { ok: false, refused: true, error: 'الرصيد غير كافٍ (الموجود ' + cur + ' والمطلوب ' + qty + ')', path: 'fallback' };   /* (INV-F13) لا قصّ صامت */
      if (await writeQty(productId, branchKey, next, op) === 'dup') return { ok: true, path: 'fallback', dup: true };
      usedFallback = true;
      return { ok: true, path: 'fallback', before: cur, after: next };
    } catch (e) {
      return { ok: false, error: (e && e.message) || 'فشل الاحتياطي', path: 'fallback' };
    }
  }

  /* ── ن٩: نقلٌ مع سؤالٍ عند تجاوز مخزون المصدر ─────────────────────────── */
  async function transfer(opts) {
    opts = opts || {};
    var productId = opts.productId, from = opts.fromBranch, to = opts.toBranch;
    var qty = Number(opts.qty) || 0;
    var name = opts.productName || 'المنتج';
    if (!productId || !from || !to || qty <= 0) return { ok: false, error: 'مُدخَلٌ ناقص' };
    if (String(from) === String(to)) return { ok: false, error: 'ما بينفع النقل لنفس الفرع' };   /* (INV-F02 · hny⇒hny) الواجهة بتمنعه — وهون كمان */
    if (qty !== Math.floor(qty)) return { ok: false, error: 'الكمّية لازم تكون رقم صحيح' };
    FLOW = { src: { deduct: 'transfer_out', add: 'transfer_in' }, ref: opts.ref || '' };

    var available = null;
    try { available = await readQty(productId, from); } catch (e) { available = null; }

    var raised = 0;
    if (available !== null && qty > available) {
      /* (TASK-A0594 · المالك seq A1151 «صيد النمط اللي خلّى 600SS يتضاعف») جذر التضاعف: إعادة إرسال فاتورة النقل نفسها ⇒ المصدر صار صفراً
         ⇒ «ارفع المصدر وأتمّ» خلق بضاعةً من لا شيء ونقلها مرّة ثانية (TRF-00005⊂06⊂07 · TRF-00009⊂10). قبل الرفع: هل نُقل هذا الصنف
         بين الفرعين نفسيهما خلال ١٤ يوماً؟ ⇒ إيقاف، ولا رفع إلّا بكلمة السرّ السيادية. */
      try {
        var since = new Date(Date.now() - 14 * 864e5).toISOString();
        var ri = await rest('GET', 'stock_transfer_items?product_id=eq.' + encodeURIComponent(productId) + '&created_at=gte.' + encodeURIComponent(since) + '&select=transfer_id,qty');
        var tids = (ri.ok && Array.isArray(ri.data)) ? ri.data.map(function (x) { return x.transfer_id; }).filter(Boolean) : [];
        if (tids.length) {
          var rt = await rest('GET', 'branch_stock_transfers?id=in.(' + tids.map(encodeURIComponent).join(',') + ')&from_branch=eq.' + encodeURIComponent(from) + '&to_branch=eq.' + encodeURIComponent(to) + '&status=neq.cancelled&select=transfer_number,created_at');
          var prev = (rt.ok && Array.isArray(rt.data)) ? rt.data : [];
          if (prev.length) {
            var pm = '«' + name + '» نُقل من نفس الفرع لنفس الوجهة قبل أيّام بفاتورة ' + prev.map(function (x) { return x.transfer_number; }).join(' · ') +
                     '\nوالمصدر فيه الآن ' + available + ' فقط — هذه غالباً **إعادة إرسال** لنفس الفاتورة.\nرفع المصدر هنا يخلق بضاعة من لا شيء ويضاعف الكمّية في الوجهة.';
            var ok2 = global.GMTAuth && GMTAuth.ask ? await GMTAuth.ask('sovereign', '🔒 تكرار نقل محتمل — رفع المصدر يحتاج كلمة السرّ السيادية\n' + pm) : false;
            if (!ok2) return { ok: false, cancelled: true, duplicate: prev, available: available, error: 'أُوقف: تكرار نقل محتمل (' + prev.map(function (x) { return x.transfer_number; }).join(', ') + ')' };
          }
        }
      } catch (_) {}
      /* ن٩ — نسأل بنافذة النظام لا بنافذة المتصفّح */
      var msg = '«' + name + '»\n' +
                'الموجود في المصدر: ' + available + '\n' +
                'المطلوب نقله: ' + qty + '\n\n' +
                'هل أرفع مخزون المصدر إلى ' + qty + ' ثمّ أُتمّ النقل؟';
      var yes;
      if (opts.force === true) yes = true;
      else if (global.GMTAsk) {
        yes = await global.GMTAsk.confirm(msg, {
          title: 'الكمية أكبر من مخزون المصدر',
          okText: 'ارفع المصدر وأتمّ', cancelText: 'لا — أوقف',
          icon: 'ask'
        });
      } else {
        yes = global.confirm(msg);
      }
      if (!yes) return { ok: false, cancelled: true, available: available, error: 'أوقفه المستخدم' };

      var up = await move('add', productId, from, qty - available);
      if (!up.ok) return { ok: false, error: 'تعذّر رفع مخزون المصدر: ' + up.error };
      raised = qty - available;

      /* سجلٌّ للمراجعة — رفعُ مخزونٍ يدويّ لا يمرّ بلا أثر */
      try {
        if (global.GMTAudit) await global.GMTAudit.log({
          action: 'branch_stock_raised',
          entity: 'products', entityId: productId, entityName: name,
          reason: 'ن٩ · رفعُ مخزون المصدر (' + from + ') من ' + available + ' إلى ' + qty +
                  ' بموافقة المستخدم قبل النقل'
        });
      } catch (_) {}
    }

    var d = await move('deduct', productId, from, qty);
    if (!d.ok) return { ok: false, error: d.error, stage: 'deduct', raised: raised };

    var a = await move('add', productId, to, qty);
    if (!a.ok) {
      /* تراجعٌ كي لا تضيع القطع بين فرعين */
      await move('add', productId, from, qty);
      return { ok: false, error: a.error, stage: 'add', rolledBack: true, raised: raised };
    }
    return { ok: true, path: d.path, raised: raised, available: available };
  }

  /* ── (٧ ط · البند ١٤٢ والفحص المضاد) استلامُ فاتورة نقل — مسارٌ واحد للجرد ونقطة البيع ──
     ما كشفه تتبّع العمليّة كاملةً (لا الزرّ المفرد):
       • الجرد: إن أخفق بندٌ واحد بقيت الفاتورة على «receiving» ⇒ لا أحد يستطيع إعادة المحاولة.
       • نقطة البيع: تَسِمها «تحتاج تسوية» ⇒ إعادةُ الاستلام تضيف **كل** البنود ثانيةً (الناجحة أيضاً).
       • نقطة البيع لم تكن تُنزِل «في الطريق» بعد الاستلام (الجرد يفعل) — نسختان مختلفتان (P5).
     الحلّ: كل بندٍ يُضاف يُوسَم «استُلم» في القاعدة (received_at — SQL ٣٠، وإن لم يُشغَّل فعلامةٌ في
     failed_reason الموجود منذ الأساس) ⇒ إعادةُ المحاولة تتخطّى ما استُلم وتُكمل الباقي فقط. */
  var RECV_MARK = 'استُلم ✓';
  function itemReceived(it) {
    return !!(it && (it.received_at || (typeof it.failed_reason === 'string' && it.failed_reason.indexOf(RECV_MARK) === 0)));
  }
  async function rest(method, path, body, prefer) {
    var c = creds();
    if (!c.url) return { ok: false, status: 0, data: null, text: 'لا مفاتيح قاعدة' };
    var r;
    try {
      r = await fetch(c.url + '/rest/v1/' + path, {
        method: method, headers: headers(prefer ? { Prefer: prefer } : null),
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) { return { ok: false, status: 0, data: null, text: (e && e.message) || 'تعذّر الاتصال' }; }
    var t = await r.text().catch(function () { return ''; });
    var data = null; try { data = t ? JSON.parse(t) : null; } catch (_) { data = t; }
    return { ok: r.ok, status: r.status, data: data, text: t };
  }
  async function markReceived(itemId) {
    var iso = new Date().toISOString();
    var q = 'stock_transfer_items?id=eq.' + encodeURIComponent(itemId);
    var r = await rest('PATCH', q, { received_at: iso }, 'return=minimal');
    if (r.ok) return true;
    var r2 = await rest('PATCH', q, { failed_reason: RECV_MARK + ' ' + iso }, 'return=minimal');
    return r2.ok;
  }
  /* ══ (INV-F05 · SH-F12 · seq A1366) «بالطريق» (in_transit) — المسار الوحيد للكتابة ══
     كان كلّ مكان (إرسال النقل · تعبئة التسوية · الاستلام · إلغاء النقل بنقطة البيع) يقرا الـJSON ويكتبو كلّو من جديد —
     ومكان منهم كان يقرا من نسخة الصفحة القديمة. نقلتين لنفس المنتج بنفس اللحظة ⇐ وحدة بتمسح التانية (بالطريق بيطلع غلط).
     هلّق: قراءة مع updated_at ⇐ كتابة **شرطيّة** على نفس النسخة ⇐ إذا تغيّر المنتج بالنص (بيع/نقل تاني) منعيد القراءة ونجمع فوقه.
     delta موجب = طالع عالطريق · سالب = وصل/انلغى. ما بينزل تحت الصفر. */
  async function transit(productId, branchKey, delta) {
    var pid = encodeURIComponent(productId), last = '';
    for (var i = 0; i < 6; i++) {
      var r = await rest('GET', 'products?id=eq.' + pid + '&select=in_transit,updated_at&limit=1');
      if (!r.ok) return { ok: false, error: friendly(r.text) };
      if (!Array.isArray(r.data) || !r.data.length) return { ok: false, error: friendly('غير موجود') };
      var row = r.data[0], cur = row.in_transit || {};
      if (typeof cur === 'string') { try { cur = JSON.parse(cur); } catch (_) { cur = {}; } }
      var nx = Object.assign({}, cur);
      nx[branchKey] = Math.max(0, (Number(cur[branchKey]) || 0) + (Number(delta) || 0));
      var q = 'products?id=eq.' + pid + '&select=id&updated_at=' + (row.updated_at ? 'eq.' + encodeURIComponent(row.updated_at) : 'is.null');
      var w = await rest('PATCH', q, { in_transit: nx }, 'return=representation');
      if (!w.ok) return { ok: false, error: friendly(w.text) };
      if (Array.isArray(w.data) && w.data.length) return { ok: true, in_transit: nx, tries: i + 1 };
      last = 'تغيّر بالنص';   /* سبقنا تعديل تاني على نفس المنتج ⇐ نقرا من جديد */
    }
    return { ok: false, error: 'المنتج عم يتعدّل من أكتر من مكان بنفس اللحظة — جرّب كمان شوي (' + last + ')' };
  }
  async function decTransit(productId, branchKey, qty) {
    return (await transit(productId, branchKey, -(Number(qty) || 0))).ok;
  }
  /* رسالةٌ يفهمها الموظّف بدل «HTTP 400 {code…}» — والنصّ الخام يبقى في الكونسول */
  function friendly(err) {
    var e = String(err || '');
    try { if (e) console.warn('[GMTStock] ' + e); } catch (_) {}
    if (/غير موجود|not found|PGRST116/i.test(e)) return 'المنتج غير موجود في القاعدة (حُذف أو تغيّر)';
    if (/الرصيد غير كافٍ/.test(e)) return 'الرصيد غير كافٍ';
    if (/RLS|permission|42501|401|403/i.test(e)) return 'لا صلاحيّة كتابة على المخزون';
    if (/تعذّر الاتصال|Failed to fetch|NetworkError/i.test(e)) return 'انقطع الاتصال';
    return 'تعذّرت الإضافة';
  }
  async function receiveTransfer(opts) {
    opts = opts || {};
    var id = opts.transferId, to = opts.toBranch;
    var res = { ok: false, added: [], failed: [], skipped: [], waiting: [], unmarked: [] };
    if (!id || !to) { res.error = 'مُدخَلٌ ناقص'; return res; }
    FLOW = { src: 'transfer_in', ref: opts.transferNumber || id };
    var r = await rest('GET', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&select=*');
    if (!r.ok || !Array.isArray(r.data)) { res.error = 'تعذّر جلب البنود (HTTP ' + r.status + ')'; return res; }
    if (!r.data.length) { res.error = 'الفاتورة بلا بنود'; return res; }
    /* (11 ت١ · T-02) الفواتير القديمة بلا عمود «المطلوب»: الأصناف الفاشلة لم تُصفَّر كميّتها (qty = المطلوب) وتُعرَف فقط بأسمائها في ملاحظة الفاتورة.
       استلامُها كان يُضيف للوجهة كميّةً **لم تُخصم من المصدر** (تضاعف المخزون). الآن تُتخطّى حتى تُسوَّى. */
    var legacy = [];
    try {
      var hdr = await rest('GET', 'branch_stock_transfers?id=eq.' + encodeURIComponent(id) + '&select=note,settled&limit=1');
      if (hdr.ok && Array.isArray(hdr.data) && hdr.data[0] && !hdr.data[0].settled) {
        var mm = String(hdr.data[0].note || '').match(/تعذّر خصم\s*\d+\s*صنف\s*:\s*(.+)$/);
        if (mm) legacy = mm[1].split(/[،,]\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
      }
    } catch (_) {}
    for (var i = 0; i < r.data.length; i++) {
      var it = r.data[i], nm = it.product_name || it.product_id || '—', q = Number(it.qty) || 0;
      /* (24 ت1 · TASK-0147) تقدّمٌ لكلّ بند: «جارٍ الاستلام: البند ٥ من ٢٨» (اختياري — لا يغيّر شيئاً لمن لا يمرّره) */
      if (typeof opts.onProgress === 'function') { try { opts.onProgress(i + 1, r.data.length, nm); } catch (_) {} }
      if (itemReceived(it)) { res.skipped.push({ name: nm, why: 'استُلم سابقاً' }); continue; }
      var noReq = (it.requested_qty == null || it.requested_qty === '');
      if (noReq && legacy.indexOf(String(it.product_name || '').trim()) >= 0) { res.waiting.push({ name: nm, why: 'لم يُخصم من المصدر — بانتظار التسوية' }); continue; }
      /* لم يُخصم من المصدر ⇒ لا يُضاف للوجهة؛ تسويتُه (من الجرد) تنقله فعلاً حين تتمّ.
         بند ناقصٌ جزئياً (qty > 0 وdeduction_failed) يُستلم منه ما نُقل فعلاً فقط، والباقي يُضاف عند تسويته. */
      if (it.deduction_failed && q <= 0) { res.waiting.push({ name: nm, why: 'لم يُخصم من المصدر — بانتظار التسوية' }); continue; }
      if (q <= 0 || !it.product_id) { res.skipped.push({ name: nm, why: 'كميّة صفر' }); continue; }
      var mv = await move('add', it.product_id, to, q, 'RCV:' + it.id);   /* رقم ثابت للبند ⇐ بينضاف مرّة وحدة مهما انعاد الاستلام */
      /* (TASK-0150) id البند + هل السبب انقطاع اتصال (net) — لفصل البنود المتعذّرة فعلاً إلى فاتورةٍ جديدة، لا ما فشل لانقطاعٍ عابر */
      if (!mv.ok) { var _why = friendly(mv.error); res.failed.push({ name: nm, why: _why, id: it.id, net: _why === 'انقطع الاتصال' }); continue; }
      if (mv.dup) { try { await markReceived(it.id); } catch (_) {} res.skipped.push({ name: nm, why: 'استُلم سابقاً' }); continue; }   /* جهاز تاني سبق */
      try { await decTransit(it.product_id, to, q); } catch (_) {}
      var mk = false; try { mk = await markReceived(it.id); } catch (_) {}
      if (!mk) res.unmarked.push(nm);
      res.added.push({ name: nm, qty: q, productId: it.product_id, path: mv.path });
      if (typeof opts.onItem === 'function') { try { opts.onItem(it, mv); } catch (_) {} }
    }
    res.ok = res.failed.length === 0;
    return res;
  }

  /* (24 ت1 · TASK-0150 · المالك seq 57) «إذا في أصناف تعذّر نقلها لا تتعلّق الفاتورة كاملة … ننقصها هالبند وهذاك البند تتحوّل
     لفاتورة جديدة معلّقة لبين ما نصلح الموضوع». البنود غير المستلَمة المعطاة تُنقل إلى فاتورةٍ جديدة «في الطريق» بالمصدر والوجهة
     نفسيهما («متبقٍّ من TRF-…»)، فتُختم الأصلية مستلَمةً بما وصل. وإن تعذّر نقل أيٍّ منها يُتراجَع كلّياً (لا فاتورة فارغة ولا بندٌ يتيم). */
  /* رقم فاتورة نقل جديد: الدالّة المتسلسلة في القاعدة، وإلّا رقمٌ زمنيّ فريد */
  async function newTransferNumber() {
    /* (A1943) العدّاد ممكن يتأخّر عن الفواتير (فاتورة انضافت من برّاه) ⇐ منتأكّد إنّ الرقم فاضي، وإلا ناخد اللي بعده */
    for (var tr = 0; tr < 12; tr++) {
      var nr = await rest('POST', 'rpc/next_stock_transfer_number', {});
      if (!(nr.ok && typeof nr.data === 'string' && /^TRF-/.test(nr.data))) break;
      var ex = await rest('GET', 'branch_stock_transfers?transfer_number=eq.' + encodeURIComponent(nr.data) + '&select=id&limit=1');
      if (!(ex.ok && Array.isArray(ex.data) && ex.data.length)) return nr.data;
    }
    var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return 'TRF-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
  }

  async function splitFailed(opts) {
    opts = opts || {};
    var id = opts.transferId, ids = (opts.itemIds || []).filter(Boolean).map(String);
    var out = { ok: false, number: '', id: null, error: '' };
    if (!id || !ids.length) { out.error = 'مُدخَلٌ ناقص'; return out; }
    var h = await rest('GET', 'branch_stock_transfers?id=eq.' + encodeURIComponent(id) + '&select=*&limit=1');
    if (!h.ok || !Array.isArray(h.data) || !h.data[0]) { out.error = 'تعذّر قراءة الفاتورة (HTTP ' + h.status + ')'; return out; }
    var t = h.data[0];
    var num = await newTransferNumber();
    var ins = await rest('POST', 'branch_stock_transfers?select=*', {
      transfer_number: num, from_branch: t.from_branch, from_branch_name: t.from_branch_name || t.from_branch,   /* (VER-4#REQ-0468) العمود not-null */
      to_branch: t.to_branch, to_branch_name: t.to_branch_name || t.to_branch, status: 'pending',
      created_by: opts.by || 'فصلٌ تلقائي عند الاستلام', is_locked: true,
      title: 'متبقٍّ من ' + (t.transfer_number || ''),
      note: 'فُصلت من ' + (t.transfer_number || id) + ' عند الاستلام' + (opts.reason ? ' — ' + String(opts.reason).slice(0, 400) : '')
    }, 'return=representation');
    if (!ins.ok || !Array.isArray(ins.data) || !ins.data[0]) { out.error = 'تعذّر إنشاء الفاتورة الجديدة (HTTP ' + ins.status + ')'; return out; }
    var nt = ins.data[0];
    var mv = await rest('PATCH', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&id=in.(' + ids.map(encodeURIComponent).join(',') + ')',
      { transfer_id: nt.id }, 'return=representation');
    var moved = (mv.ok && Array.isArray(mv.data)) ? mv.data.length : 0;
    if (moved !== ids.length) {
      if (moved) await rest('PATCH', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(nt.id), { transfer_id: id }, 'return=minimal');
      await rest('DELETE', 'branch_stock_transfers?id=eq.' + encodeURIComponent(nt.id), null, 'return=minimal');   // رأسٌ أنشأناه للتوّ فارغ
      out.error = 'تعذّر نقل البنود إلى الفاتورة الجديدة (نُقل ' + moved + ' من ' + ids.length + ') — أُلغيت ولم يتغيّر شيء';
      return out;
    }
    out.ok = true; out.number = nt.transfer_number || num; out.id = nt.id;
    return out;
  }

  /* ══ (TASK-0158 = TASK-0013 · المالك seq 60 + seq 68) فاتورة إعادة إنشاء نقطة البيع ══════════════════════════════════
     «حدّد كل نقطة بيع شو عندها بضائع … أعدّل كميات كل منتج أو كل المنتجات — تعديل سيادي كامل، فقط في بداية الإنشاء …
      وترجع تعمل فاتورة مثل فاتورة النقل: فاتورة إعادة إنشاء». وقرار ١٨ ت١ (ثُبّت seq 68): «يسأل كلّ مرّة» — الفرق في النقطة وحدها،
     أو نقلٌ من/إلى فرعٍ يُختار.
     • الكمّية المحدَّدة **مطلقة**: الفرق يُحسب من قراءةٍ حديثة لحظة الاعتماد (لا من نسخة الشاشة) فتصير النقطة على ما حدّدتَه تماماً.
     • تُكتب كفاتورة نقل (مستلَمة · مقفلة) — وحتى يبقى «سجل الفرع الشامل» صحيحاً (خارجٌ من الفرع/مستلَمٌ فيه) تُقسم بحسب الاتّجاه:
       الزيادات فاتورةٌ **إلى** النقطة، والنقص فاتورةٌ **منها** — والطرف الآخر الفرع المختار أو «تعديل سيادي (إعادة إنشاء)».
     • الحالة أثناء التطبيق `rebuilding` (لا تظهر «واردة» في نقطة البيع ولا تقبل استلاماً) · كل بندٍ طُبّق يُختم received_at
       · ما تعذّر يُذكر في failed_reason (لا deduction_failed: ليست فاتورة تسوية) وفي ملاحظة الفاتورة. */
  var REBUILD_TITLE = 'فاتورة إعادة إنشاء';
  var REBUILD_PSEUDO = { key: 'rebuild', name: 'تعديل سيادي (إعادة إنشاء)' };
  function isRebuild(t) { return !!t && String(t.title || '').indexOf(REBUILD_TITLE) === 0; }
  async function rebuild(opts) {
    opts = opts || {};
    var br = opts.branch || {}, other = opts.mode === 'move' ? (opts.other || null) : null;
    var out = { ok: false, numbers: [], applied: 0, failed: [], skipped: 0, error: '' };
    if (!br.key || !/^[a-z_][a-z0-9_]*$/.test(br.key)) { out.error = 'نقطة البيع غير محدّدة'; return out; }
    if (opts.mode === 'move' && (!other || !other.key || other.key === br.key)) { out.error = 'اختر الفرع الآخر'; return out; }
    FLOW = { src: 'rebuild', ref: '' };
    var lines = (opts.lines || []).filter(function (l) { return l && l.product_id && isFinite(Number(l.after)) && Number(l.after) >= 0; });
    if (!lines.length) { out.error = 'لا بنود'; return out; }
    /* قراءةٌ حديثة للكمّيات الحاليّة (دفعات) */
    var fresh = {}, ids = lines.map(function (l) { return String(l.product_id); });
    for (var k = 0; k < ids.length; k += 60) {
      var part = ids.slice(k, k + 60);
      var rr = await rest('GET', 'products?id=in.(' + part.map(encodeURIComponent).join(',') + ')&select=id,' + br.key);
      if (!rr.ok || !Array.isArray(rr.data)) { out.error = 'تعذّر قراءة الكمّيات الحاليّة (HTTP ' + rr.status + ')'; return out; }
      rr.data.forEach(function (p) { fresh[String(p.id)] = Number(p[br.key]) || 0; });
    }
    var work = [];
    lines.forEach(function (l) {
      var pid = String(l.product_id);
      if (!(pid in fresh)) { out.failed.push({ name: l.name || pid, why: 'المنتج غير موجود' }); return; }
      var before = fresh[pid], after = Math.round(Number(l.after)), d = after - before;
      if (!d) { out.skipped++; return; }
      work.push({ l: l, pid: pid, before: before, after: after, d: d });
    });
    if (!work.length) { out.ok = !out.failed.length; return out; }
    var src = other || REBUILD_PSEUDO;
    var how = other ? ('نقلٌ من/إلى «' + (other.name || other.key) + '»') : 'في النقطة وحدها (تصحيح سيادي)';
    var groups = [{ dir: 'up', from: src, to: br, w: work.filter(function (x) { return x.d > 0; }) },
                  { dir: 'down', from: br, to: src, w: work.filter(function (x) { return x.d < 0; }) }].filter(function (g) { return g.w.length; });
    var by = opts.by || '', rcv = opts.receivedBy || '';
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      g.num = await newTransferNumber();
      var hd = await rest('POST', 'branch_stock_transfers?select=*', {
        transfer_number: g.num, from_branch: g.from.key, from_branch_name: g.from.name || g.from.key,
        to_branch: g.to.key, to_branch_name: g.to.name || g.to.key, status: 'rebuilding', is_locked: true,
        title: REBUILD_TITLE + ' — ' + (br.name || br.key) + (groups.length > 1 ? (g.dir === 'up' ? ' · الزيادات' : ' · النقص') : '') + (opts.titleTag ? ' · ' + String(opts.titleTag).slice(0, 60) : ''),   /* (TASK-0299) «تسوية من الجرد» — البادئة كما هي (isRebuild) */
        created_by: by || null, received_by: rcv || null,
        signature_url: opts.signatureUrl || null,        // (TASK-0237 · seq 164) «اي فاتوره نقل او تسويه او جرد فيها تاكيد من المستخدم وتوقيع»
        note: (opts.kind ? opts.kind + ' — ' : '') + 'إعادة إنشاء «' + (br.name || br.key) + '» — ' + how + (by ? ' · اعتمدها ' + by : '') + (rcv ? ' · المستلم ' + rcv : '') + (opts.signatureUrl ? ' · موقَّعة' : '')
      }, 'return=representation');
      if (!hd.ok || !Array.isArray(hd.data) || !hd.data[0]) {
        for (var gj = 0; gj < gi; gj++) await rest('DELETE', 'branch_stock_transfers?id=eq.' + encodeURIComponent(groups[gj].id), null, 'return=minimal');
        out.error = 'تعذّر إنشاء الفاتورة (HTTP ' + hd.status + ') — لم يتغيّر شيء'; return out;
      }
      g.id = hd.data[0].id;
      var it = await rest('POST', 'stock_transfer_items?select=id,product_id', g.w.map(function (x) {
        return { transfer_id: g.id, product_id: x.pid, product_name: x.l.name || '', barcode: x.l.barcode || null, image_url: x.l.image_url || null,
                 qty: Math.abs(x.d), requested_qty: Math.abs(x.d), unit_cost: Number(x.l.unit_cost) || 0, sale_price: Number(x.l.sale_price) || 0,
                 notes: 'قبل ' + x.before + ' ⇐ بعد ' + x.after + ' (' + (x.d > 0 ? '+' : '−') + Math.abs(x.d) + ')' };
      }), 'return=representation');
      if (!it.ok || !Array.isArray(it.data) || it.data.length !== g.w.length) {
        for (var gk = 0; gk <= gi; gk++) await rest('DELETE', 'branch_stock_transfers?id=eq.' + encodeURIComponent(groups[gk].id), null, 'return=minimal');
        out.error = 'تعذّر كتابة بنود الفاتورة (HTTP ' + it.status + ') — لم يتغيّر شيء'; return out;
      }
      var byPid = {}; it.data.forEach(function (r) { byPid[String(r.product_id)] = r.id; });
      g.w.forEach(function (x) { x.itemId = byPid[x.pid]; x.g = g; });
    }
    /* التطبيق — بنداً بنداً، مع التقدّم */
    var all = [].concat.apply([], groups.map(function (g) { return g.w; })), n = all.length;
    for (var i = 0; i < n; i++) {
      var x = all[i], qty = Math.abs(x.d), why = '';
      FLOW = { src: 'rebuild', ref: (x.g && x.g.num) || '' };   /* (INV-F13) الحركة بتحمل رقم فاتورة التسوية */
      try { if (typeof opts.onProgress === 'function') opts.onProgress(i + 1, n, x.l.name || ''); } catch (_) {}
      if (!other) {
        /* (INV-F13 · جهازين/كبستين) كتابة شرطيّة: «إذا لسّا ${before} ⇐ صير ${after}» — إذا تغيّر من جهاز تاني ما بنضيف الفرق فوقه */
        var opk = newOp(), cs = await casQty(x.pid, br.key, x.before, x.after, opk);
        if (cs.conflict) why = 'الكمّية تغيّرت من جهاز تاني (كانت ' + x.before + ' وصارت ' + cs.now + ') — ما انطبّق شي، أعد الجرد';
        else if (!cs.ok) { var r1 = await move(x.d > 0 ? 'add' : 'deduct', x.pid, br.key, qty, opk); if (!r1.ok) why = r1.error || 'تعذّر'; }
      } else if (x.d > 0) {                                  // الزيادة تُخصم من الفرع المختار ثمّ تُضاف للنقطة
        /* رصيد الفرع الآخر يُفحص أوّلاً: المسار الاحتياطي يقصّ الخصم عند الصفر (لا سالب) فيبدو ناجحاً وتُخلق بضاعةٌ من لا شيء */
        var av = null; try { av = await readQty(x.pid, other.key); } catch (_) {}
        var nowU = null; try { nowU = await readQty(x.pid, br.key); } catch (_) {}
        if (nowU !== null && Number(nowU) !== x.before) av = -1;   /* تغيّرت من جهاز تاني ⇐ ما منطبّق */
        var a1 = av === -1 ? { ok: false, error: 'الكمّية تغيّرت من جهاز تاني — أعد الجرد' } : (av !== null && av < qty) ? { ok: false, error: 'الرصيد فيه ' + av + ' أقلّ من ' + qty } : await move('deduct', x.pid, other.key, qty);
        if (!a1.ok) why = 'لم يُخصم من «' + (other.name || other.key) + '»: ' + (a1.error || '');
        else { var a2 = await move('add', x.pid, br.key, qty); if (!a2.ok) { await move('add', x.pid, other.key, qty); why = a2.error || 'تعذّرت الإضافة'; } }
      } else {                                                // النقص يُخصم من النقطة ويُعاد للفرع المختار
        var nowB = null; try { nowB = await readQty(x.pid, br.key); } catch (_) {}
        if (nowB !== null && Number(nowB) !== x.before) { why = 'الكمّية تغيّرت من جهاز تاني (كانت ' + x.before + ' وصارت ' + nowB + ') — ما انطبّق شي، أعد الجرد'; }
        else {
        var b1 = await move('deduct', x.pid, br.key, qty);
        if (!b1.ok) why = b1.error || 'تعذّر الخصم';
        else { var b2 = await move('add', x.pid, other.key, qty); if (!b2.ok) { await move('add', x.pid, br.key, qty); why = 'لم يُعَد إلى «' + (other.name || other.key) + '»: ' + (b2.error || ''); } }
        }
      }
      if (why) {
        out.failed.push({ name: x.l.name || x.pid, why: friendly(why) });
        if (x.itemId) await rest('PATCH', 'stock_transfer_items?id=eq.' + encodeURIComponent(x.itemId), { failed_reason: 'لم يُطبَّق: ' + String(friendly(why)).slice(0, 200) }, 'return=minimal');
      } else {
        out.applied++;
        if (x.itemId) await rest('PATCH', 'stock_transfer_items?id=eq.' + encodeURIComponent(x.itemId), { received_at: new Date().toISOString() }, 'return=minimal');
      }
    }
    /* الختم: مستلَمة · والملاحظة تذكر الفاتورة الأخرى وما تعذّر */
    for (var gm = 0; gm < groups.length; gm++) {
      var G = groups[gm], bad = G.w.filter(function (x) { return out.failed.some(function (f) { return f.name === (x.l.name || x.pid); }); });
      var mate = groups.length > 1 ? groups[1 - gm].num : '';
      await rest('PATCH', 'branch_stock_transfers?id=eq.' + encodeURIComponent(G.id), {
        status: 'received', received_at: new Date().toISOString(),
        note: (opts.kind ? opts.kind + ' — ' : '') + 'إعادة إنشاء «' + (br.name || br.key) + '» — ' + how + (by ? ' · اعتمدها ' + by : '') + (rcv ? ' · المستلم ' + rcv : '') + (opts.signatureUrl ? ' · موقَّعة' : '') +
              (mate ? ' · مع ' + mate : '') + (bad.length ? ' | لم يُطبَّق ' + bad.length + ': ' + bad.map(function (x) { return x.l.name || x.pid; }).join('، ').slice(0, 300) : '')
      }, 'return=minimal');
      out.numbers.push(G.num);
    }
    out.ok = !out.failed.length;
    return out;
  }


  /* ══ (POS-D06a · seq A1785) إنشاء فاتورة نقل — المسار الوحيد (الجرد + نقطة البيع)
     كان كلّه جوّا _saveStockTransferInner بالجرد ⇐ نقطة البيع ما بتقدر تنقل بلا نسخ الكود.
     بيعمل: رقم ⇐ رأس ⇐ بنود (تراجع كامل إذا فشلت) ⇐ خصم بنداً بنداً (المتاح/رفع المصدر) ⇐ «بالطريق» ⇐ وسم «تحتاج تسوية».
     الواجهة (أسئلة · رسائل · ذاكرة الصفحة) بتضلّ عند المنادي — هون بيانات بس.
     opts: { from, fromName, to, toName, items:[{id,name,barcode,image_url,qty,unit_cost,sale_price}],
             creator, title, raise:bool, onProgress(done,total) } ══ */
  var COL_RE = /Could not find the '([^']+)' column|column [\w.]*?(\w+) does not exist/i;
  function colOf(t) { var m = String(t || '').match(COL_RE); return m && (m[1] || m[2]); }
  function errOf(r) { var d = r && r.data; return (d && (d.message || d.hint)) || (r && r.text) || ('HTTP ' + (r && r.status)); }
  function fallbackNo() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return 'TRF-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }
  async function createTransfer(o) {
    o = o || {};
    var items = (o.items || []).filter(function (i) { return i && i.id; });
    if (!o.from || !o.to) return { ok: false, error: 'اختر الفرعين' };
    if (o.from === o.to) return { ok: false, error: 'الفرعان متطابقان' };
    if (!items.length) return { ok: false, error: 'ما في بنود' };
    if (items.some(function (i) { return !(Number(i.qty) > 0); })) return { ok: false, error: 'كمية غير صالحة' };
    if (!o.creator) return { ok: false, error: 'اسم المنشئ ناقص' };
    var number = await newTransferNumber();
    var hr = await rest('POST', 'branch_stock_transfers?select=*', {
      transfer_number: number,
      from_branch: o.from, from_branch_name: o.fromName || o.from,
      to_branch: o.to, to_branch_name: o.toName || o.to,
      status: 'pending', created_by: o.creator, is_locked: true, title: o.title || null
    }, 'return=representation');
    var transfer = hr.ok && Array.isArray(hr.data) && hr.data[0];
    if (!transfer) return { ok: false, error: 'فشل إنشاء الفاتورة: ' + errOf(hr) };
    var rows = items.map(function (i) {
      return { transfer_id: transfer.id, product_id: i.id, product_name: i.name,
        barcode: i.barcode || null, image_url: i.image_url || null,
        qty: Number(i.qty), requested_qty: Number(i.qty), unit_cost: Number(i.unit_cost) || 0, sale_price: Number(i.sale_price) || 0 };
    });
    var colsMissing = false, itErr = null;
    for (var k = 0; k < 4; k++) {
      var ir = await rest('POST', 'stock_transfer_items', rows, 'return=minimal');
      if (ir.ok) { itErr = null; break; }
      itErr = errOf(ir);
      if (colOf(ir.text) === 'requested_qty') { rows.forEach(function (r) { delete r.requested_qty; }); colsMissing = true; continue; }
      break;
    }
    if (itErr) {
      var dr = await rest('DELETE', 'branch_stock_transfers?id=eq.' + transfer.id, null, 'return=representation');
      var gone = dr.ok && Array.isArray(dr.data) && dr.data.length > 0;
      return { ok: false, transfer: gone ? null : transfer, rolledBack: gone,
        error: 'تعذّر حفظ بنود الفاتورة (' + itErr + ')' + (gone ? ' — أُلغيت الفاتورة ولم يُخصم شيء' : ' — ⛔ تعذّر إلغاء رأس الفاتورة #' + transfer.transfer_number) };
    }
    var res = { ok: true, transfer: transfer, colsMissing: colsMissing, moved: [], failedItems: [], failWhy: [],
      markFail: [], transitFail: [], usedFallback: false, raisedTotal: 0 };
    for (var n = 0; n < items.length; n++) {
      var it = items[n], want = Number(it.qty), take = want, okm, why = '';
      if (o.onProgress) { try { o.onProgress(n + 1, items.length); } catch (_) {} }
      if (n % 10 === 9) await new Promise(function (r) { setTimeout(r, 0); });
      var have = null; try { have = await readQty(it.id, o.from); } catch (_) {}
      if (o.raise && have !== null && want > have) {
        var up = await move('add', it.id, o.from, want - have);
        if (up.ok) {
          res.raisedTotal += (want - have);
          try { if (global.GMTAudit) await GMTAudit.log({ action: 'branch_stock_raised', entity: 'products', entityId: it.id, entityName: it.name,
            reason: 'ن٩ · رُفع مخزون المصدر (' + o.from + ') من ' + have + ' إلى ' + want + ' بموافقتك قبل النقل' }); } catch (_) {}
          have = want;
        }
      }
      if (have !== null && have < want) take = colsMissing ? 0 : Math.max(0, have);
      if (take <= 0) { okm = false; take = 0; why = 'لا مخزون كافٍ في المصدر (المتاح ' + (have === null ? '؟' : have) + ' والمطلوب ' + want + ')'; }
      else {
        var mv = await move('deduct', it.id, o.from, take);
        if (mv.ok && mv.path === 'fallback') res.usedFallback = true;
        okm = !!mv.ok;
        if (!mv.ok) { why = mv.error || 'تعذّرت الحركة'; take = 0; }
      }
      if (!okm || take < want) {
        res.failedItems.push(take > 0 ? (it.name + ' (' + take + ' من ' + want + ')') : it.name);
        var w = why || 'الرصيد لا يكفي كاملاً';
        res.failWhy.push(String(w).slice(0, 160));
        var mark = { qty: take, requested_qty: want, deduction_failed: true, failed_reason: String(w).slice(0, 160) }, marked = false;
        for (var j = 0; j < 5 && !marked; j++) {
          var pr = await rest('PATCH', 'stock_transfer_items?transfer_id=eq.' + transfer.id + '&product_id=eq.' + encodeURIComponent(it.id), mark, 'return=representation');
          if (pr.ok) { marked = Array.isArray(pr.data) && pr.data.length > 0; break; }
          var c2 = colOf(pr.text);
          if (c2 && (c2 in mark)) { if (c2 === 'requested_qty' && take > 0) { mark.qty = want; take = 0; } delete mark[c2]; continue; }
          break;
        }
        if (!marked) res.markFail.push(it.name);
        if (take <= 0) continue;
      }
      var tr = await transit(it.id, o.to, take);
      if (!tr.ok) res.transitFail.push(it.name);
      res.moved.push({ id: it.id, name: it.name, take: take, in_transit: tr.ok ? tr.in_transit : null });
    }
    if (res.failedItems.length) {
      var hp = await rest('PATCH', 'branch_stock_transfers?id=eq.' + transfer.id, {
        status: 'needs_settlement',
        note: 'تعذّر خصم ' + res.failedItems.length + ' صنف: ' + res.failedItems.map(function (x) { return x.replace(/\s*\(\d+ من \d+\)$/, ''); }).join('، ')
      }, 'return=representation');
      res.settleMarked = hp.ok && Array.isArray(hp.data) && hp.data.length > 0;
    }
    return res;
  }

  /* ══ (INV-F17 · seq B1712 «اعدل على الكميات او اعدل من وين لوين بدون فك الفاتورة») تعديل فاتورة نقل معلّقة بمكانها
     بس للمعلّقة الكاملة (pending · كلّ بنودها انخصمت كاملة) — الناقصة بتضلّ على «فكّ ⇐ تعديل» لأنّ عندها حساب تسوية.
     نفس المصدر ⇐ الفرق بس (زيادة = خصم الفرق · نقص = رجّع الفرق) · مصدر جديد ⇐ رجّع الكلّ للقديم وخصم من الجديد ·
     الوجهة ⇐ «بالطريق» بيتحرّك. أيّ فشل ⇐ تراجع عن كلّ حركة صارت والفاتورة بترجع متل ما كانت.
     opts: { id, from, fromName, to, toName, items:[{id,name,barcode,image_url,qty,unit_cost,sale_price}], by } ══ */
  async function editTransfer(o) {
    o = o || {};
    var items = (o.items || []).filter(function (i) { return i && i.id && Number(i.qty) > 0; });
    if (!o.id) return { ok: false, error: 'ما في فاتورة' };
    if (!o.from || !o.to || o.from === o.to) return { ok: false, error: 'الفرعان غلط' };
    if (!items.length) return { ok: false, error: 'ما في بنود — إذا بدّك تلغيها استعمل «إلغاء»' };
    /* (INV-F35a · قاعدة المالك B1713 «ممنوع تنفك الفاتورة») كلّ فاتورة غير مستلَمة بتتعدّل بمكانها: معلّقة · تحتاج تسوية · مسوّدة — ما في فكّ ولا إلغاء أبداً */
    var pre = await rest('GET', 'branch_stock_transfers?id=eq.' + o.id + '&select=status&limit=1');
    var prev = pre.ok && Array.isArray(pre.data) && pre.data[0] && pre.data[0].status;
    if (['pending', 'needs_settlement', 'draft'].indexOf(prev) < 0) return { ok: false, error: 'الفاتورة مو قابلة للتعديل بمكانها (حالتها: ' + (prev || '؟') + ') — ما انلمس شي' };
    var isDraft = prev === 'draft';
    var reason = String(o.reason || '').trim();
    if (!isDraft && reason.length < 3) return { ok: false, error: 'سبب التعديل إجباري (٣ أحرف على الأقل) — ما انلمس شي' };
    var lk = await rest('PATCH', 'branch_stock_transfers?id=eq.' + o.id + '&status=eq.' + prev, { status: 'reopening' }, 'return=representation');
    var t = lk.ok && Array.isArray(lk.data) && lk.data[0];
    if (!t) return { ok: false, error: 'الفاتورة تغيّرت حالتها أو عم تتعدّل هلّق — ما انلمس شي' };
    var unlock = function () { return rest('PATCH', 'branch_stock_transfers?id=eq.' + o.id + '&status=eq.reopening', { status: prev }, 'return=minimal'); };
    var ir = await rest('GET', 'stock_transfer_items?transfer_id=eq.' + o.id + '&select=*');
    if (!ir.ok || !Array.isArray(ir.data)) { await unlock(); return { ok: false, error: 'تعذّر قراءة البنود' }; }
    var old = {}; ir.data.forEach(function (r) { var k = String(r.product_id); old[k] = old[k] || { rows: [], qty: 0 }; old[k].rows.push(r); old[k].qty += Number(r.qty) || 0; });
    var nw = {}; items.forEach(function (i) { var k = String(i.id); nw[k] = nw[k] ? Object.assign(nw[k], { qty: nw[k].qty + Number(i.qty) }) : Object.assign({}, i, { qty: Number(i.qty) }); });
    var sameFrom = o.from === t.from_branch, sameTo = o.to === t.to_branch;
    var plan = [];   /* [kind, pid, branch, q] للمخزون · ['transit', pid, branch, delta] */
    var keys = Object.keys(old).concat(Object.keys(nw).filter(function (k) { return !old[k]; }));
    keys.forEach(function (k) {
      var oq = old[k] ? old[k].qty : 0, nq = nw[k] ? nw[k].qty : 0;
      if (sameFrom) { if (nq > oq) plan.push(['deduct', k, o.from, nq - oq]); else if (oq > nq) plan.push(['add', k, o.from, oq - nq]); }
      else { if (oq > 0) plan.push(['add', k, t.from_branch, oq]); if (nq > 0) plan.push(['deduct', k, o.from, nq]); }
      if (sameTo) { if (nq !== oq) plan.push(['transit', k, o.to, nq - oq]); }
      else { if (oq > 0) plan.push(['transit', k, t.to_branch, -oq]); if (nq > 0) plan.push(['transit', k, o.to, nq]); }
    });
    /* الإرجاعات أوّلاً (ما بتفشل عادةً) ثمّ الخصومات — وفحص الرصيد قبل كلّ خصم */
    plan.sort(function (a, b) { var r = { add: 0, deduct: 1, transit: 2 }; return r[a[0]] - r[b[0]]; });
    if (isDraft) plan = [];   /* المسوّدة ما انخصم منها شي ولا في «بالطريق» ⇒ تعديل بنود/فروع بلا حركات */
    FLOW = { src: { deduct: 'transfer_out', add: 'transfer_in' }, ref: 'EDIT:' + o.id };   /* بيسهّل «فكّ العالقة» والجرد */
    var done = [], fail = null;
    for (var i = 0; i < plan.length; i++) {
      var s = plan[i];
      if (s[0] === 'transit') { var tr = await transit(s[1], s[2], s[3]); if (tr.ok) done.push(s); continue; }   /* «بالطريق» عرض — ما بيوقّف */
      if (s[0] === 'deduct') {
        var have = null; try { have = await readQty(s[1], s[2]); } catch (_) {}
        if (have !== null && have < s[3]) { fail = { pid: s[1], error: 'المصدر ما فيه كفاية (المتاح ' + have + ' والمطلوب زيادة ' + s[3] + ')' }; break; }
      }
      var mv = await move(s[0], s[1], s[2], s[3]);
      if (!mv.ok) { fail = { pid: s[1], error: mv.error || 'تعذّرت الحركة' }; break; }
      done.push(s);
    }
    if (fail) {
      for (var j = done.length - 1; j >= 0; j--) {
        var d = done[j];
        try { if (d[0] === 'transit') await transit(d[1], d[2], -d[3]); else await move(d[0] === 'add' ? 'deduct' : 'add', d[1], d[2], d[3]); } catch (_) {}
      }
      await unlock();
      var nm = (nw[fail.pid] || {}).name || ((old[fail.pid] || { rows: [{}] }).rows[0].product_name) || fail.pid;
      return { ok: false, error: '«' + nm + '»: ' + fail.error + ' — رجّعت كلّ شي متل ما كان' };
    }
    /* البنود: تعديل الموجود · إضافة الجديد · حذف المشطوب (والبند الناقص بيصير كامل: deduction_failed=false) */
    var rowErr = [];
    var writeRow = async function (method, path, body) {
      var r = await rest(method, path, body, 'return=representation');
      for (var tries = 0; !r.ok && tries < 3; tries++) {
        var cc = colOf(r.text);
        if (!cc || cc === 'qty' || !(cc in body)) break;
        delete body[cc]; r = await rest(method, path, body, 'return=representation');
      }
      return r;
    };
    for (var a = 0; a < keys.length; a++) {
      var k2 = keys[a], n2 = nw[k2], o2 = old[k2];
      if (o2 && n2) {
        var keep = o2.rows[0];
        var pr = await writeRow('PATCH', 'stock_transfer_items?id=eq.' + keep.id, { qty: n2.qty, requested_qty: n2.qty, deduction_failed: false });
        if (!pr.ok) rowErr.push(n2.name);
        for (var b = 1; b < o2.rows.length; b++) await rest('DELETE', 'stock_transfer_items?id=eq.' + o2.rows[b].id, null, 'return=minimal');
      } else if (n2) {
        var row = { transfer_id: o.id, product_id: n2.id, product_name: n2.name, barcode: n2.barcode || null, image_url: n2.image_url || null,
          qty: n2.qty, requested_qty: n2.qty, deduction_failed: false, unit_cost: Number(n2.unit_cost) || 0, sale_price: Number(n2.sale_price) || 0 };
        var po = await writeRow('POST', 'stock_transfer_items', row);
        if (!po.ok) rowErr.push(n2.name);
      } else {
        for (var c = 0; c < o2.rows.length; c++) { var dl = await rest('DELETE', 'stock_transfer_items?id=eq.' + o2.rows[c].id, null, 'return=minimal'); if (!dl.ok) rowErr.push(o2.rows[c].product_name); }
      }
    }
    var baseNote = String(t.note || '').replace(/تعذّر خصم\s*\d+\s*صنف\s*:\s*.+$/, '').replace(/\s*\|\s*$/, '').trim();   /* البنود صارت كاملة ⇒ علامة النقص بتروح */
    var hd = { status: isDraft ? 'draft' : 'pending', from_branch: o.from, from_branch_name: o.fromName || o.from, to_branch: o.to, to_branch_name: o.toName || o.to,
      note: (baseNote ? baseNote + ' | ' : '') + 'عُدّلت بمكانها ' + new Date().toLocaleString('ar-SY') + (o.by ? ' — ' + o.by : '') + (reason ? ' — السبب: ' + reason : '') };
    if (o.title !== undefined) hd.title = o.title || null;
    var hr = null;
    for (var ht = 0; ht < 3; ht++) {
      hr = await rest('PATCH', 'branch_stock_transfers?id=eq.' + o.id + '&status=eq.reopening', hd, 'return=representation');
      if (hr.ok && Array.isArray(hr.data) && hr.data[0]) break;
    }
    var movesN = plan.filter(function (x) { return x[0] !== 'transit'; }).length;
    var closed = !!(hr && hr.ok && Array.isArray(hr.data) && hr.data[0]);
    try { if (global.GMTAudit) await GMTAudit.log({ action: 'transfer_edit_inplace', entity: 'branch_stock_transfers', entityId: o.id, entityName: t.transfer_number,
      oldValue: t.from_branch + '→' + t.to_branch + ' (' + prev + ')', newValue: o.from + '→' + o.to + (closed ? '' : ' (الختم تعثّر)'),
      reason: 'INV-F35 · تعديل بمكانها' + (reason ? ' — ' + reason : '') + ' · ' + movesN + ' حركة مخزون (الفرق بس)' }); } catch (_) {}
    /* ما بندّعي نجاح لو الحركات والبنود انكتبت والرأس ضلّ «قيد التعديل»: «فكّ العالقة» بيرجّعها للحالة الصحيحة بدون ما يلمس المخزون (حركاتها موسومة EDIT) */
    if (!closed) return { ok: false, stuck: true, error: 'انكتبت الحركات والبنود لكن تعذّر ختم الفاتورة (ضلّت «قيد التعديل») — لا تعدّلها مرّة ثانية؛ استعمل «فكّ العالقة» من قائمة الفواتير' };
    return { ok: true, transfer: hr.data[0], prev: prev, moves: movesN, rowErr: rowErr };
  }
  /* (INV-F13) سياق المصدر (FLOW) بينمسح بآخر كلّ عمليّة — كان يضلّ ويوسم حركة «إضافة» عاديّة بعدها بـ«نقل داخل» ورقم فاتورة النقل */
  function flowed(fn) { return async function () { try { return await fn.apply(this, arguments); } finally { FLOW = null; } }; }
  global.GMTStock = {
    newTransferNumber: newTransferNumber,
    move: function (k, p, b, q) { FLOW = null; return move(k, p, b, q); },
    transfer: flowed(transfer),
    receiveTransfer: flowed(receiveTransfer),
    splitFailed: flowed(splitFailed),
    rebuild: flowed(rebuild),
    isRebuild: isRebuild,
    REBUILD_TITLE: REBUILD_TITLE,
    itemReceived: itemReceived,
    readQty: readQty,
    createTransfer: function (o) { FLOW = null; return createTransfer(o); },
    editTransfer: flowed(function (o) { FLOW = null; return editTransfer(o); }),   /* (INV-F17) تعديل المعلّقة بمكانها — الفرق بس */   /* (POS-D06a) الجرد + نقطة البيع */
    transit: transit,   /* (INV-F05) «بالطريق» بكتابة شرطيّة — لا تكتب in_transit إلّا من هون */
    /* هل تعمل الدالّةُ الذرّية؟ null = لم نعرف بعد */
    rpcMissing: function () { return rpcMissing; },
    usedFallback: function () { return usedFallback; },
    /* فحصٌ غيرُ ضارّ: كميّةٌ صفر ومعرّفٌ لا وجود له */
    probe: async function () {
      var r = await rpc('deduct_branch_stock', {
        p_product_id: '00000000-0000-0000-0000-000000000000',
        p_branch_key: '__probe__', p_qty: 0
      });
      rpcMissing = !!r.missing;
      return { missing: !!r.missing, error: r.error || '' };
    }
  };
})(window);
