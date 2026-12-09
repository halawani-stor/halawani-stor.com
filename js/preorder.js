/* التحكم في الحجز المسبق (شمع الأساس البلدي) — ملف مستقل لا يعدّل app.js
   الحالة الافتراضية: الحجز المسبق مفعّل. الأدمن يوقفه من لوحة الأدمن بزر واحد. */
(function () {
  'use strict';
  var C = window.KZ_CONFIG || {};
  var KEY = 'baladi';                       // رقم/اسم المنتج (id) في config.js
  var URL_ = C.SUPABASE_URL, ANON = C.SUPABASE_ANON_KEY;
  if (!URL_ || !ANON) return;

  var H = { apikey: ANON, Authorization: 'Bearer ' + ANON };
  var off = false;
  try { off = localStorage.getItem('hn_pre_off') === '1'; } catch (e) { }

  /* CSS: يخفي كل عناصر الحجز المسبق لما يتوقف */
  var st = document.createElement('style');
  st.textContent = 'html.pre-off .notice-bar,html.pre-off .preorder-box,html.pre-off .soldout-ribbon,html.pre-off .preorder-date{display:none!important}' +
    '.pre-admin{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;background:#fff3cf;border:2px solid #c8963e;border-radius:14px;padding:12px 16px;margin-bottom:14px;color:#2b1a05}' +
    '.pre-admin.off{background:#eef6e8;border-color:#7aa05a}.pre-admin span{font-size:.95rem}';
  document.head.appendChild(st);

  function stripNames() {
    (C.PRODUCTS || []).forEach(function (p) { if (p.name) p.name = p.name.replace(/\s*[—–-]\s*حجز مسبق.*$/, ''); });
  }
  function patchCards() {
    if (!off) return;
    document.querySelectorAll('[data-pid="' + KEY + '"]').forEach(function (card) {
      var a = card.querySelector('[data-add]'); if (a && /احجز/.test(a.textContent)) a.textContent = 'أضف للسلة';
      var o = card.querySelector('a.btn-outline'); if (o && /احجز/.test(o.textContent)) o.textContent = 'اشتري الآن';
    });
  }
  function apply(v) {
    off = !!v;
    try { localStorage.setItem('hn_pre_off', off ? '1' : '0'); } catch (e) { }
    document.documentElement.classList.toggle('pre-off', off);
    if (off) { stripNames(); patchCards(); }
  }
  apply(off);

  function getFlag() {
    return fetch(URL_ + '/rest/v1/site_settings?key=eq.preorder&select=value', { headers: H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { return !(d && d[0] && d[0].value && d[0].value[KEY] === false); }) // true = الحجز المسبق شغال
      .catch(function () { return !off; });
  }
  getFlag().then(function (on) { apply(!on); });

  /* مراقبة الصفحة: تحديث أزرار الكروت بعد رسمها + رسم زر الأدمن */
  var busy = false;
  new MutationObserver(function () {
    if (busy) return; busy = true;
    requestAnimationFrame(function () { busy = false; patchCards(); drawAdmin(); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  function token() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.*-auth-token$/.test(k)) { var s = JSON.parse(localStorage.getItem(k)); return (s && (s.access_token || (s.currentSession && s.currentSession.access_token))) || ''; }
      }
    } catch (e) { }
    return '';
  }
  function pname() { var p = (C.PRODUCTS || []).filter(function (x) { return x.id === KEY; })[0]; return p ? p.name : KEY; }

  function drawAdmin() {
    var root = document.getElementById('admin-root');
    if (!root || !document.getElementById('admin-logout')) return;
    var box = document.getElementById('pre-admin');
    var on = !off;
    var html = '<div><strong>🕒 الحجز المسبق: ' + pname() + '</strong><br><span>' +
      (on ? 'الحجز المسبق <b>مفعّل</b> الآن — العملاء يشوفوا الإشعار و"الدفعة نفدت" ويحجزوا بنفس السعر.'
          : 'الحجز المسبق <b>متوقف</b> — المنتج والإشعار رجعوا عاديين لكل العملاء.') +
      '</span></div><button class="btn ' + (on ? 'btn-primary' : 'btn-outline') + '" id="pre-toggle" type="button">' +
      (on ? 'إلغاء الحجز المسبق (رجوع لشراء عادي)' : 'تفعيل الحجز المسبق') + '</button>';
    if (!box) { box = document.createElement('div'); box.id = 'pre-admin'; root.insertBefore(box, root.firstChild); }
    var cls = 'pre-admin ' + (on ? 'on' : 'off');
    if (box.className === cls && box.dataset.s === (on ? '1' : '0')) return;
    box.className = cls; box.dataset.s = on ? '1' : '0'; box.innerHTML = html;
    document.getElementById('pre-toggle').onclick = toggle;
  }

  function toggle() {
    var btn = document.getElementById('pre-toggle'); btn.disabled = true;
    var turnOn = off;                      // لو متوقف → هنفعّله، والعكس
    var val = {}; val[KEY] = turnOn;
    var t = token();
    fetch(URL_ + '/rest/v1/site_settings?on_conflict=key', {
      method: 'POST',
      headers: { apikey: ANON, Authorization: 'Bearer ' + (t || ANON), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ key: 'preorder', value: val, updated_at: new Date().toISOString() }])
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      apply(!turnOn); drawAdmin();
      if (!turnOn) alert('تم إلغاء الحجز المسبق. الإشعار وتفاصيل الحجز اختفت، والمنتج رجع كالباقي.');
    }).catch(function (e) {
      alert('تعذر الحفظ (' + e.message + '). تأكد إنك شغّلت ملف preorder.sql في Supabase وإنك مسجل دخول كأدمن.');
      btn.disabled = false;
    });
  }
})();
