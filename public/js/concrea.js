(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Analytics helper (PRD bagian 12) ---------- */
  const track = (event, params = {}) => {
    window.dataLayer.push({ event, ...params });
    // console.debug('[track]', event, params);
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-track]');
    if (!el) return;
    track(el.dataset.track, { label: el.dataset.label, section: el.dataset.section, position: el.dataset.position });
  });

  /* ---------- Announcement bar (diingat per sesi) ---------- */
  const announce = $('#announce');
  try { if (sessionStorage.getItem('announce-closed')) announce.hidden = true; } catch (_) {}
  $('#announce-close')?.addEventListener('click', () => {
    announce.hidden = true;
    try { sessionStorage.setItem('announce-closed', '1'); } catch (_) {}
  });

  /* ---------- Header: solid, auto-hide, progress bar ---------- */
  const header = $('#header'), progress = $('#progress');
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastY = window.scrollY, rafId = 0;
  const syncHeader = () => {
    rafId = 0;
    const y = window.scrollY, delta = y - lastY;
    header.classList.toggle('is-solid', y > 80);
    if (Math.abs(delta) > 6) {
      const hide = delta > 0 && y > 200 && !header.matches(':focus-within');
      header.classList.toggle('is-hidden', hide);
      root.style.setProperty('--sticky-top', hide ? '0px' : header.offsetHeight + 'px');
      lastY = y;
    }
    if (progress) {
      const max = root.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    }
  };
  window.addEventListener('scroll', () => { if (!rafId) rafId = requestAnimationFrame(syncHeader); }, { passive: true });
  syncHeader();

  /* ---------- Scrollspy: tandai menu sesuai section yang terlihat ---------- */
  const spyLinks = $$('.header-nav a[data-spy]');
  const spyMap = new Map();
  spyLinks.forEach(a => a.dataset.spy.split(' ').forEach(id => spyMap.set(id, a)));
  const spyTargets = [...spyMap.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if (spyTargets.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      spyLinks.forEach(a => { a.classList.remove('is-current'); a.removeAttribute('aria-current'); });
      const link = spyMap.get(e.target.id);
      link.classList.add('is-current'); link.setAttribute('aria-current', 'true');
    }), { rootMargin: '-40% 0px -55% 0px' });
    spyTargets.forEach(t => spy.observe(t));
  }

  /* ---------- Menu fullscreen + focus trap ---------- */
  const menu = $('#menu'), openBtn = $('#menu-open'), closeBtn = $('#menu-close');
  const focusables = () => $$('a, button', menu);
  const openMenu = () => {
    menu.classList.add('is-open'); openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden'; closeBtn.focus();
  };
  const closeMenu = () => {
    menu.classList.remove('is-open'); openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = ''; openBtn.focus();
  };
  openBtn.addEventListener('click', openMenu);
  closeBtn.addEventListener('click', closeMenu);
  $$('a', menu).forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') return closeMenu();
    if (e.key !== 'Tab') return;
    const f = focusables(), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- Katalog: filter produk nyata ---------- */
  const catalog = $('#catalog');
  if (catalog) {
    const chips = $$('.chip[data-filter]', catalog);
    const cards = $$('#catalog-grid .card', catalog);
    const grid = $('#catalog-grid'), count = $('#catalog-count'), empty = $('#catalog-empty');
    const valid = new Set(chips.map(c => c.dataset.filter));
    let played = false;

    const play = list => list.forEach((card, i) => {
      card.style.setProperty('--i', Math.min(i, 8));
      card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
    });

    const apply = (f, { push = true } = {}) => {
      if (!valid.has(f)) f = 'all';
      chips.forEach(c => {
        const on = c.dataset.filter === f;
        c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on);
      });
      const shown = [];
      cards.forEach(card => {
        const show = f === 'all' || card.dataset.cat === f;
        card.hidden = !show;
        if (show) shown.push(card);
      });
      count.textContent = `${shown.length} ${shown.length === 1 ? 'piece' : 'pieces'}`;
      empty.hidden = shown.length > 0;
      if (push) {
        const u = new URL(location.href);
        f === 'all' ? u.searchParams.delete('cat') : u.searchParams.set('cat', f);
        history.replaceState(null, '', u);
      }
      return shown;
    };

    chips.forEach(chip => chip.addEventListener('click', () => {
      played = true;
      play(apply(chip.dataset.filter));
    }));

    apply(new URLSearchParams(location.search).get('cat') || 'all', { push: false });
    root.classList.add('catalog-ready');
    const first = () => { if (!played) { played = true; play(cards.filter(c => !c.hidden)); } };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { first(); ob.disconnect(); } }, { threshold: .1 });
      io.observe(grid);
    } else { first(); }
  }

  /* ---------- Carousel Featured ---------- */
  const track_ = $('#feat-track');
  if (track_) {
    const cards = $$('.card', track_), count = $('#feat-count');
    const step = dir => {
      const w = cards[0].getBoundingClientRect().width + 12;
      track_.scrollBy({ left: dir * w, behavior: 'smooth' });
      window.dataLayer.push({ event: 'carousel_interact', direction: dir > 0 ? 'next' : 'prev' });
    };
    $('#feat-prev').addEventListener('click', () => step(-1));
    $('#feat-next').addEventListener('click', () => step(1));
    track_.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    track_.addEventListener('scroll', () => {
      const w = cards[0].getBoundingClientRect().width + 12;
      const i = Math.min(cards.length, Math.round(track_.scrollLeft / w) + 1);
      count.textContent = `${String(i).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    }, { passive: true });
  }

  /* ---------- Finishes Explorer (tab accessible) ---------- */
  const tabs = $$('.tab');
  const selectTab = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      $('#panel-' + t.dataset.finish).classList.toggle('is-active', on);
    });
    track('finish_select', { label: tab.textContent.trim() });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!n) return;
      const next = tabs[(i + n + tabs.length) % tabs.length];
      next.focus(); selectTab(next);
    });
  });

  /* ---------- Form enquiry (AJAX) ---------- */
  const form = $('#enquiry-form'), msg = $('#form-msg');
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    msg.className = ''; msg.textContent = '';
    btn.disabled = true;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: {
          'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
          'Accept': 'application/json',
        },
        body: new FormData(form),
      });
      const data = await res.json();
      if (res.ok) {
        msg.className = 'form-msg ok'; msg.textContent = data.message;
        form.reset();
        track('enquiry_submit', { result: 'success', label: form.project_type.value });
      } else {
        const first = data.errors ? Object.values(data.errors)[0][0] : (data.message || 'Something went wrong.');
        msg.className = 'form-msg err'; msg.textContent = first;
        track('enquiry_submit', { result: 'error' });
      }
    } catch (_) {
      msg.className = 'form-msg err'; msg.textContent = 'Network error. Please try again or use WhatsApp.';
    } finally { btn.disabled = false; }
  });

  /* ---------- Reveal on scroll (stagger per sibling) ---------- */
  const revealSel = 'main .eyebrow, main h2, main .lead, .trust li, .cat, .spot-photo, .specs li, .about-grid > *, .stats > *, '
    + '.steps li, .gallery figure, .cta-grid > *, .alt-contact, .feat-track .card, .grid-products .card, .pdp-photos img, .pdp-info, .crumbs';
  const revealTargets = $$(revealSel).filter(el => !el.closest('.hero, #catalog-grid, .finish, .menu'));
  if ('IntersectionObserver' in window && revealTargets.length) {
    root.classList.add('reveal-ready');
    const rio = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible'); rio.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    revealTargets.forEach(el => {
      const idx = [...el.parentElement.children].indexOf(el);
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--d', Math.min(idx, 5) * 70 + 'ms');
      rio.observe(el);
    });
  }

  /* ---------- Count-up statistik (angka saja, placeholder "X+" dilewati) ---------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const nums = $$('.stats b').map(b => ({ b, m: b.textContent.trim().match(/^(\D*)(\d[\d,.]*)(.*)$/) })).filter(o => o.m);
    const cio = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const o = nums.find(n => n.b === e.target), [, pre, num, post] = o.m;
      const end = parseFloat(num.replace(/,/g, '')), t0 = performance.now(), dur = 1100;
      const tick = now => {
        const p = Math.min(1, (now - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        o.b.textContent = pre + v.toLocaleString('en-US') + post;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: .6 });
    nums.forEach(o => cio.observe(o.b));
  }

  /* ---------- Scroll depth 25/50/75/100 ---------- */
  const fired = new Set();
  window.addEventListener('scroll', () => {
    const p = (window.scrollY + innerHeight) / document.documentElement.scrollHeight * 100;
    [25, 50, 75, 100].forEach(m => {
      if (p >= m - 1 && !fired.has(m)) { fired.add(m); track('scroll_depth', { percent: m }); }
    });
  }, { passive: true });
})();