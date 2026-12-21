/* Liquid glass: bending tab bar + stretchy highlights (v14) */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Move a pill between two edges: the leading edge goes first, the trailing edge follows and snaps.
  const movePill = (pill, box, left, right) => {
    const W = box.clientWidth;
    const prevL = parseFloat(pill.dataset.l);
    pill.dataset.l = left;
    const r = W - right;
    if (reduce || isNaN(prevL) || !pill.classList.contains('on')) {
      pill.style.transition = 'opacity .3s ease';
    } else if (left > prevL) {
      pill.style.transition = 'opacity .3s ease, right .26s cubic-bezier(.3,.8,.3,1), left .5s .09s cubic-bezier(.34,1.56,.64,1), transform .35s ease';
    } else {
      pill.style.transition = 'opacity .3s ease, left .26s cubic-bezier(.3,.8,.3,1), right .5s .09s cubic-bezier(.34,1.56,.64,1), transform .35s ease';
    }
    if (!reduce && !isNaN(prevL) && Math.abs(left - prevL) > 2) {
      pill.classList.add('stretching');
      clearTimeout(pill._t);
      pill._t = setTimeout(() => pill.classList.remove('stretching'), 260);
    }
    pill.style.left = left + 'px';
    pill.style.right = r + 'px';
    pill.classList.add('on');
  };

  const sections = ['services', 'portfolio', 'how', 'pricing', 'websites', 'reviews', 'booking', 'about', 'faq', 'areas', 'contact']
    .map((id) => document.getElementById(id)).filter(Boolean);
  const currentSection = () => {
    const mid = window.innerHeight * 0.4;
    let cur = null;
    for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = s.id; }
    return cur;
  };

  // --- Tab bar ---
  const bar = document.getElementById('mobileBar');
  const tabs = bar ? [...bar.querySelectorAll('.tab')] : [];
  const tabPill = bar && bar.querySelector('.tab-pill');
  const tabFor = { portfolio: 'portfolio', services: 'portfolio', how: 'pricing', pricing: 'pricing', websites: 'websites', booking: 'booking' };

  const setTab = (id) => {
    if (!bar) return;
    const key = tabFor[id];
    const t = tabs.find((x) => x.dataset.sec === key);
    tabs.forEach((x) => x.removeAttribute('aria-current'));
    if (!t) { tabPill.classList.remove('on'); return; }
    t.setAttribute('aria-current', 'true');
    if (t.classList.contains('tab-book')) { tabPill.classList.remove('on'); return; }
    movePill(tabPill, bar, t.offsetLeft, t.offsetLeft + t.offsetWidth);
  };

  if (bar) {
    const release = () => {
      bar.classList.remove('pressing');
      tabs.forEach((x) => x.classList.remove('is-pressed', 'is-near'));
    };
    bar.addEventListener('pointerdown', (e) => {
      if (reduce) return;
      const rect = bar.getBoundingClientRect();
      bar.style.setProperty('--bx', (e.clientX - rect.left) + 'px');
      bar.classList.add('pressing');
      const t = e.target.closest('.tab');
      if (!t) return;
      const i = tabs.indexOf(t);
      t.classList.add('is-pressed');
      if (tabs[i - 1]) tabs[i - 1].classList.add('is-near');
      if (tabs[i + 1]) tabs[i + 1].classList.add('is-near');
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => bar.addEventListener(ev, release));
    tabs.forEach((t) => t.addEventListener('click', () => {
      if (t.dataset.sec && !t.classList.contains('tab-book')) movePill(tabPill, bar, t.offsetLeft, t.offsetLeft + t.offsetWidth);
    }));
  }

  // --- Desktop nav pill ---
  const links = document.getElementById('navLinks');
  const navA = links ? [...links.querySelectorAll(':scope > a:not(.nav-cta)')] : [];
  let navPill = null;
  if (links) {
    navPill = document.createElement('span');
    navPill.className = 'nav-pill';
    navPill.setAttribute('aria-hidden', 'true');
    links.prepend(navPill);
  }
  const desktop = () => window.matchMedia('(min-width: 1101px)').matches;
  const pillTo = (a) => {
    if (!navPill || !desktop()) return;
    if (!a) { navPill.classList.remove('on'); return; }
    movePill(navPill, links, a.offsetLeft, a.offsetLeft + a.offsetWidth);
  };
  let activeLink = null;
  const setNav = (id) => {
    activeLink = navA.find((a) => a.getAttribute('href') === '#' + id) || null;
    navA.forEach((a) => (a === activeLink ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (!hovering) pillTo(activeLink);
  };
  let hovering = false;
  navA.forEach((a) => {
    a.addEventListener('mouseenter', () => { hovering = true; pillTo(a); });
    a.addEventListener('focus', () => pillTo(a));
  });
  if (links) links.addEventListener('mouseleave', () => { hovering = false; pillTo(activeLink); });

  // --- Scroll spy ---
  let last, ticking = false;
  const update = () => {
    ticking = false;
    const id = currentSection();
    if (id === last) return;
    last = id;
    setTab(id);
    setNav(id);
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', () => { last = undefined; update(); });
  update();
})();
