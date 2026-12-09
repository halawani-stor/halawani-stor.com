/* المراجعات والتقييمات — ملف مستقل، لا يعتمد على app.js */
(function () {
  'use strict';
  const root = document.getElementById('reviews-root');
  if (!root) return;
  const C = window.KZ_CONFIG || {};
  const LIVE = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const LABELS = { 5: 'رائع', 4: 'ممتاز', 3: 'جيد', 2: 'لا يعجبني', 1: 'سيئ' };
  const PAGE = 5;
  let list = [], shown = PAGE;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const nf = (n) => String(n).replace(/\d/g, (d) => d); // أرقام كما هي
  const star = (on) => '<svg viewBox="0 0 24 24" class="rv-star ' + (on ? 'on' : '') + '"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5L9 8.9z"/></svg>';
  const stars = (n) => [1, 2, 3, 4, 5].map((i) => star(i <= n)).join('');

  async function load() {
    if (!LIVE) return lsGet('hn_reviews', []);
    const r = await fetch(C.SUPABASE_URL + '/rest/v1/reviews?select=id,name,rating,comment,product_id,created_at&order=created_at.desc&limit=500',
      { headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY } });
    if (!r.ok) throw new Error('load ' + r.status);
    return r.json();
  }
  async function save(rv) {
    if (!LIVE) { const a = lsGet('hn_reviews', []); a.unshift(Object.assign({ id: 'l' + Date.now(), created_at: new Date().toISOString() }, rv)); lsSet('hn_reviews', a); return; }
    const r = await fetch(C.SUPABASE_URL + '/rest/v1/reviews', {
      method: 'POST',
      headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(rv)
    });
    if (!r.ok) throw new Error('save ' + r.status);
  }

  function summary() {
    const n = list.length, cnt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    list.forEach((x) => { cnt[x.rating] = (cnt[x.rating] || 0) + 1; });
    const avg = n ? list.reduce((s, x) => s + x.rating, 0) / n : 0;
    return { n, cnt, avg };
  }
  const pname = (id) => { const p = (C.PRODUCTS || []).find((x) => x.id === id); return p ? (p._baseName || p.name) : ''; };

  function render() {
    const s = summary();
    const rows = [5, 4, 3, 2, 1].map((k) =>
      '<div class="rv-row"><span class="rv-lbl">' + LABELS[k] + '</span><span class="rv-stars">' + stars(k) + '</span><span class="rv-cnt">' + s.cnt[k] + '</span></div>').join('');
    const items = list.slice(0, shown).map((x) =>
      '<article class="rv-item"><div class="rv-top"><strong>' + esc(x.name) + '</strong><span class="rv-stars sm">' + stars(x.rating) + '</span></div>' +
      (x.product_id && pname(x.product_id) ? '<div class="rv-prod">' + esc(pname(x.product_id)) + '</div>' : '') +
      (x.comment ? '<p>' + esc(x.comment) + '</p>' : '') +
      '<time>' + esc(new Date(x.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })) + '</time></article>').join('');
    const opts = '<option value="">المتجر بشكل عام</option>' + (C.PRODUCTS || []).map((p) => '<option value="' + esc(p.id) + '">' + esc(p._baseName || p.name) + '</option>').join('');
    root.innerHTML =
      '<section class="section reviews-sec" id="reviews"><div class="container">' +
      '<div class="rv-head"><div class="rv-title"><svg viewBox="0 0 24 24" class="rv-ico"><path d="M4 3h16a2 2 0 012 2v11a2 2 0 01-2 2H9l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 6.5l1.2 2.8 3 .3-2.3 2 .7 3-2.6-1.6-2.6 1.6.7-3-2.3-2 3-.3z" fill="currentColor"/></svg><h2>المراجعات <small>(' + s.n + ')</small></h2></div>' +
      '<button class="btn btn-primary" id="rv-open" type="button">＋ أضف تعليقًا</button></div>' +
      '<div class="rv-summary"><div class="rv-avg"><b>' + (s.n ? s.avg.toFixed(1) : '0.0') + '</b><div class="rv-stars">' + stars(Math.round(s.avg)) + '</div></div><div class="rv-rows">' + rows + '</div></div>' +
      '<form class="rv-form" id="rv-form" hidden novalidate><h3>شاركنا رأيك</h3>' +
      '<div class="field"><label for="rv-name">الاسم</label><input id="rv-name" maxlength="40" autocomplete="name"></div>' +
      '<div class="field"><label>تقييمك</label><div class="rv-pick" id="rv-pick" role="radiogroup" aria-label="التقييم">' +
      [1, 2, 3, 4, 5].map((i) => '<button type="button" data-v="' + i + '" aria-label="' + i + '">' + star(false) + '</button>').join('') + '</div><span class="rv-picklbl" id="rv-picklbl"></span></div>' +
      '<div class="field"><label for="rv-prod">المنتج</label><select id="rv-prod">' + opts + '</select></div>' +
      '<div class="field"><label for="rv-text">تعليقك <span class="opt">(اختياري)</span></label><textarea id="rv-text" maxlength="600" rows="3"></textarea></div>' +
      '<input class="hp" id="rv-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div id="rv-msg"></div><div class="rv-actions"><button class="btn btn-primary" type="submit">إرسال التقييم</button><button class="btn btn-outline" id="rv-cancel" type="button">إلغاء</button></div></form>' +
      '<div class="rv-list">' + (items || '<p class="rv-empty">لا توجد تعليقات بعد، كن أول من يقيّم 🍯</p>') + '</div>' +
      (list.length > shown ? '<div style="text-align:center"><button class="btn btn-outline" id="rv-more" type="button">عرض المزيد من التعليقات</button></div>' : '') +
      '</div></section>';
    wire();
  }

  function wire() {
    const form = root.querySelector('#rv-form'); let rating = 0;
    root.querySelector('#rv-open').onclick = () => { form.hidden = !form.hidden; if (!form.hidden) form.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    root.querySelector('#rv-cancel').onclick = () => { form.hidden = true; };
    const more = root.querySelector('#rv-more'); if (more) more.onclick = () => { shown += PAGE; render(); };
    const pick = root.querySelector('#rv-pick'), lbl = root.querySelector('#rv-picklbl');
    const paint = (n) => { pick.querySelectorAll('.rv-star').forEach((sv, i) => sv.classList.toggle('on', i < n)); lbl.textContent = n ? LABELS[n] : ''; };
    pick.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; rating = +b.dataset.v; paint(rating); });
    pick.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-v]'); if (b) paint(+b.dataset.v); });
    pick.addEventListener('mouseleave', () => paint(rating));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = root.querySelector('#rv-msg'); msg.innerHTML = '';
      if (root.querySelector('#rv-hp').value) return;
      const name = root.querySelector('#rv-name').value.trim(), comment = root.querySelector('#rv-text').value.trim(), product_id = root.querySelector('#rv-prod').value || null;
      if (name.length < 2) { msg.innerHTML = '<div class="msg err">اكتب اسمك</div>'; return; }
      if (!rating) { msg.innerHTML = '<div class="msg err">اختر عدد النجوم</div>'; return; }
      if (Date.now() - lsGet('hn_last_review', 0) < 60000) { msg.innerHTML = '<div class="msg err">انتظر دقيقة قبل إرسال تقييم آخر</div>'; return; }
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        await save({ name, rating, comment: comment || null, product_id });
        lsSet('hn_last_review', Date.now());
        list = await load().catch(() => list); shown = PAGE; render();
        const m = root.querySelector('#rv-msg'); if (m) m.innerHTML = '<div class="msg ok">شكرًا لتقييمك 🍯</div>';
      } catch (err) { msg.innerHTML = '<div class="msg err">تعذر إرسال التقييم، حاول لاحقًا.</div>'; btn.disabled = false; }
    });
  }

  render();
  load().then((d) => { list = Array.isArray(d) ? d : []; render(); }).catch(() => { render(); });
})();
