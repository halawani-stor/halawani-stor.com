/* مؤثرات الموقع: نحل بيطير، عسل بيسيح، نحلة بتطير للسلة. لا تعتمد على أي مكتبة خارجية.
   لإلغائها: احذف سطر <script src="js/fx.js"> من الصفحات. */
(function () {
  'use strict';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BEE = '<svg viewBox="0 0 60 60"><g class="wing"><ellipse cx="22" cy="18" rx="11" ry="7" fill="#fff" opacity=".85" stroke="#9ec5d6"/><ellipse cx="38" cy="18" rx="11" ry="7" fill="#fff" opacity=".85" stroke="#9ec5d6"/></g><ellipse cx="30" cy="36" rx="18" ry="14" fill="#FFC94A" stroke="#3A2008" stroke-width="2.5"/><path d="M24 23v26M33 22v28M42 26v20" stroke="#3A2008" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="34" r="7" fill="#3A2008"/><circle cx="12" cy="32" r="1.8" fill="#fff"/><path d="M10 28q-3-8-8-8M15 27q0-9-4-12" stroke="#3A2008" stroke-width="2" fill="none"/><path d="M48 36l7 2-7 2z" fill="#3A2008"/></svg>';
  const says = ['زززز 🍯', 'عسل طازج!', 'تعال شوف!', 'حلّي يومك', 'بزززز'];
  const FX = {
    bees: [],
    start() {
      if (reduce) return;
      const n = innerWidth < 700 ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const el = document.createElement('div'); el.className = 'fx-bee'; el.innerHTML = BEE; document.body.appendChild(el);
        const b = { el, x: Math.random() * innerWidth, y: 120 + Math.random() * 300, t: Math.random() * 100, sp: .6 + Math.random() * .7, tx: 0, ty: 0, dir: 1, spin: 0 };
        this.pick(b);
        el.addEventListener('click', (e) => { e.stopPropagation(); el.dataset.say = says[Math.floor(Math.random() * says.length)]; el.classList.add('talk'); b.spin = 40; setTimeout(() => el.classList.remove('talk'), 1400); });
        this.bees.push(b);
      }
      addEventListener('mousemove', (e) => { this.mx = e.clientX; this.my = e.clientY; this.mt = Date.now(); });
      const loop = () => { this.tick(); requestAnimationFrame(loop); }; loop();
    },
    pick(b) { b.tx = 40 + Math.random() * (innerWidth - 100); b.ty = 90 + Math.random() * (innerHeight - 180); },
    tick() {
      for (const b of this.bees) {
        b.t += .05;
        if (this.mt && Date.now() - this.mt < 1500 && b.sp > 1) { b.tx = this.mx + 20; b.ty = this.my + 20; }
        const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
        if (d < 20) this.pick(b);
        b.x += dx / (d || 1) * b.sp * 2.2; b.y += dy / (d || 1) * b.sp * 2.2;
        if (Math.abs(dx) > 4) b.dir = dx > 0 ? -1 : 1;
        if (b.spin > 0) b.spin--;
        const rot = b.spin ? b.spin * 18 : Math.sin(b.t * 2) * 8;
        b.el.style.transform = 'translate(' + b.x + 'px,' + (b.y + Math.sin(b.t * 3) * 10) + 'px) scaleX(' + b.dir + ') rotate(' + rot + 'deg)';
      }
    },
    drop(x, y) { const d = document.createElement('div'); d.className = 'fx-fall'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 800); },
    flyToCart(from) {
      const cart = document.getElementById('cartBtn'); if (!cart || reduce || !from) return;
      const a = from.getBoundingClientRect(), b = cart.getBoundingClientRect();
      const el = document.createElement('div'); el.className = 'fx-fly'; el.innerHTML = BEE;
      el.style.left = a.left + 'px'; el.style.top = a.top + 'px'; el.style.transition = 'transform .9s cubic-bezier(.5,-0.4,.5,1)';
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.transform = 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) rotate(360deg) scale(.6)'; });
      setTimeout(() => { el.remove(); cart.classList.remove('bump'); void cart.offsetWidth; cart.classList.add('bump'); }, 950);
      for (let i = 0; i < 3; i++) setTimeout(() => this.drop(a.left + 10, a.top + 20), i * 160);
    },
    heroDrops() {
      const host = document.querySelector('.hero-banner'); if (!host || reduce) return;
      const box = document.createElement('div'); box.className = 'fx-drops'; host.appendChild(box);
      for (let i = 0; i < 14; i++) { const d = document.createElement('i'); d.style.left = Math.random() * 100 + '%'; d.style.animationDuration = 4 + Math.random() * 6 + 's'; d.style.animationDelay = -Math.random() * 8 + 's'; box.appendChild(d); }
    },
    reveal() {
      if (reduce || !('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); } }), { threshold: .1 });
      document.querySelectorAll('.card, .section-title').forEach((e) => { e.classList.add('fx-rv'); io.observe(e); });
    }
  };
  window.FX = FX;
  const go = () => { setTimeout(() => { FX.start(); FX.heroDrops(); FX.reveal(); }, 300); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
