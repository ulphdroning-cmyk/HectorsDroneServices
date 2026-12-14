/* Small motion details (v12). Everything here is decoration: the page works the same without it,
   and visitors who ask their device for less motion get the calm version. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  root.classList.add('craft');

  /* ---------- Split headings into words (blur-in, second line trails) ---------- */
  function splitWords(el, startDelay) {
    if (!el || el.dataset.split) return;
    el.dataset.split = '1';
    var i = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            w.className = 'w';
            w.style.setProperty('--d', (startDelay + i * 70) + 'ms');
            w.textContent = part;
            frag.appendChild(w);
            i++;
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains('hide-sm') && !child.classList.contains('show-sm')) {
          if (child.tagName === 'EM') i += 2; // let the italic line trail a little behind
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add('split');
  }

  var headline = document.querySelector('.hero-headline');
  splitWords(headline, 120);
  requestAnimationFrame(function () { requestAnimationFrame(function () { if (headline) headline.classList.add('in'); }); });

  document.querySelectorAll('.section-title').forEach(function (t) { splitWords(t, 0); });

  /* ---------- Prices: digits pop in one after another ---------- */
  document.querySelectorAll('.price-card .price, .web-offer .price').forEach(function (p) {
    var textNode = Array.prototype.slice.call(p.childNodes).filter(function (n) {
      return n.nodeType === 3 && /\S/.test(n.textContent);
    }).pop();
    if (!textNode) return;
    var value = textNode.textContent.trim();
    var wrap = document.createElement('span');
    wrap.className = 'num';
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = value;
    var vis = document.createElement('span');
    vis.className = 'digits';
    vis.setAttribute('aria-hidden', 'true');
    value.split('').forEach(function (ch, idx) {
      var d = document.createElement('span');
      d.className = 'dg';
      d.style.setProperty('--d', (idx * 65) + 'ms');
      d.textContent = ch;
      vis.appendChild(d);
    });
    wrap.appendChild(sr);
    wrap.appendChild(vis);
    textNode.parentNode.insertBefore(document.createTextNode(' '), textNode);
    textNode.parentNode.replaceChild(wrap, textNode);
    p.classList.add('pop');
  });

  /* Run the word and digit animations when each one scrolls into view */
  var watch = document.querySelectorAll('.section-title.split, .price.pop');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.4, rootMargin: '0px 0px -30px 0px' });
    watch.forEach(function (el) { io.observe(el); });
  } else {
    watch.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- "Learn more" arrows that open up on hover ---------- */
  var arrowSvg = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
    '<path class="arr-stem" d="M2.5 8h10"/><path class="arr-head" d="M8.5 3.5 13 8l-4.5 4.5"/></svg>';
  document.querySelectorAll('main a.btn').forEach(function (a) {
    if (a.querySelector('.arr') || a.closest('.cal-gate') || a.closest('.web-offer-more')) return;
    a.insertAdjacentHTML('beforeend', arrowSvg);
    a.classList.add('has-arr');
  });

  /* ---------- Portfolio: 3D tilt with a glare that follows the cursor ---------- */
  if (finePointer && !reduce) {
    document.querySelectorAll('.tile').forEach(function (tile) {
      var raf = 0;
      tile.classList.add('tilt');
      tile.addEventListener('pointermove', function (e) {
        var r = tile.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          tile.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
          tile.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
          tile.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
          tile.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
          tile.classList.add('tilting');
        });
      });
      tile.addEventListener('pointerleave', function () {
        cancelAnimationFrame(raf);
        tile.classList.remove('tilting');
        tile.style.setProperty('--rx', '0deg');
        tile.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- FAQ: answers slide open and closed instead of jumping ---------- */
  document.querySelectorAll('.faq-list details').forEach(function (d) {
    var summary = d.querySelector('summary');
    var busy = null;
    summary.addEventListener('click', function (e) {
      if (reduce || !d.animate) return;
      e.preventDefault();
      if (busy) busy.cancel();
      var start = d.offsetHeight;
      var opening = !d.open;
      if (opening) d.open = true;
      var end = opening ? d.scrollHeight : summary.offsetHeight;
      d.style.overflow = 'hidden';
      d.classList.toggle('closing', !opening);
      busy = d.animate({ height: [start + 'px', end + 'px'] }, {
        duration: opening ? 380 : 260,
        easing: 'cubic-bezier(.2,.8,.2,1)'
      });
      busy.onfinish = function () {
        busy = null;
        if (!opening) d.open = false;
        d.classList.remove('closing');
        d.style.overflow = '';
      };
    });
  });

  /* ---------- Booking sent: confetti from the calendar, then a toast ---------- */
  function confetti(originEl) {
    if (reduce) return;
    var c = document.createElement('canvas');
    c.className = 'confetti';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    var ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    var r = originEl ? originEl.getBoundingClientRect() : { left: W / 2 - 1, top: H / 2, width: 2, height: 0 };
    var ox = r.left + r.width / 2, oy = Math.min(Math.max(r.top + 80, 80), H - 80);
    var colours = ['#b8955a', '#e7c98f', '#111214', '#3f7d58', '#d8644a', '#4a7bd8'];
    var bits = [];
    for (var i = 0; i < 120; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      var s = 6 + Math.random() * 9;
      bits.push({ x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: colours[i % colours.length] });
    }
    var t0 = performance.now();
    (function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      bits.forEach(function (b) {
        b.vy += 0.32; b.vx *= 0.985; b.vy *= 0.985;
        b.x += b.vx; b.y += b.vy; b.rot += b.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t / 2200);
        ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.col;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      });
      if (t < 2200) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  function toast(message) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="m7 12.5 3.2 3.2L17 9"/></svg><span></span>';
    el.querySelector('span').textContent = message;
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('show'); }); });
    setTimeout(function () {
      el.classList.remove('show');
      el.classList.add('hide');
      setTimeout(function () { el.remove(); }, 400);
    }, 5200);
  }

  var celebrated = false;
  window.hdsCelebrate = function () {
    if (celebrated) return;
    celebrated = true;
    confetti(document.querySelector('.booking-card'));
    toast('Request sent! I’ll text or email you with a price soon.');
  };
})();
