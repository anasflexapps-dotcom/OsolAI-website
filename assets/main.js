/* Osol AI — interactions (no dependencies) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  window.__osolReady = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const fancy = !reduce;

  /* ---------- Nav: mobile menu ---------- */
  const nav = $('#nav');
  const burger = $('.nav__burger');
  const mnav = $('#mnav');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mnav.hidden = !open;
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', mnav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Split text into words ---------- */
  let wordIndex = 0;
  const splitWords = (node, wrapClass, innerClass) => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          outer.className = wrapClass;
          if (innerClass) {
            const inner = document.createElement('span');
            inner.className = innerClass;
            inner.style.setProperty('--i', wordIndex++);
            inner.textContent = part;
            outer.appendChild(inner);
          } else {
            outer.textContent = part;
          }
          frag.appendChild(outer);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        splitWords(n, wrapClass, innerClass);
      }
    });
  };

  /* Headings: words rise out of a mask */
  if (fancy) {
    $$('.hero__title, .cs-title, .h2[data-reveal], .final h2').filter(h => !h.classList.contains('split')).forEach(h => {
      wordIndex = 0;
      const label = h.textContent.replace(/\s+/g, ' ').trim();
      splitWords(h, 'wm', 'wi');
      h.setAttribute('aria-label', label);
      $$('.wm', h).forEach(w => w.setAttribute('aria-hidden', 'true'));
      h.classList.add('split');
      if (!h.hasAttribute('data-reveal')) h.setAttribute('data-reveal', '');
    });
  }

  /* ---------- Reveal on scroll (with sibling stagger) ---------- */
  const revealEls = $$('[data-reveal]');
  revealEls.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
  });
  if ('IntersectionObserver' in window && fancy) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- Number counters ---------- */
  const fmt = n => n.toLocaleString('en-US');
  const countUp = el => {
    const target = +el.dataset.count;
    const prefix = el.dataset.prefix || '';
    if (!fancy) { el.textContent = prefix + fmt(target); return; }
    // Reserve the final width first, so neighbours never shift while it counts
    el.textContent = prefix + fmt(target);
    if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
    el.style.minWidth = `${Math.ceil(el.getBoundingClientRect().width)}px`;
    const dur = 1600, t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = prefix + fmt(Math.round(target * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const countIO = new IntersectionObserver(ents => ents.forEach(en => {
    if (en.isIntersecting) { countUp(en.target); countIO.unobserve(en.target); }
  }), { threshold: 0.6 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  /* ---------- Cards: spotlight + 3D tilt, magnetic buttons ---------- */
  $$('.spot').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
  if (fancy && finePointer) {
    $$('.tilt').forEach(card => {
      const max = card.classList.contains('tile--funnel') ? 2.5 : 5;
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add('is-tilting');
        card.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    $$('.btn--primary').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        btn.style.transform = `translate(${(x * 0.18).toFixed(1)}px, ${(y * 0.3).toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- Hero dashboard ---------- */
  const dash = $('#dash');
  const heroDemo = $('#heroDemo');
  const feed = $('#feed');
  if (dash) {
    let feedTimer = null;
    const startFeed = () => {
      if (!feed || feedTimer || !fancy) return;
      const items = $$('.feed__item', feed);
      let i = 0;
      feedTimer = setInterval(() => {
        const cur = items[i];
        i = (i + 1) % items.length;
        const next = items[i];
        cur.classList.remove('is-on'); cur.classList.add('is-out');
        next.classList.remove('is-out'); next.classList.add('is-on');
        setTimeout(() => cur.classList.remove('is-out'), 650);
      }, 2600);
    };
    const stopFeed = () => { clearInterval(feedTimer); feedTimer = null; };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        setTimeout(() => dash.classList.add('on'), fancy ? 500 : 0);
        startFeed();
      } else stopFeed();
    }, { threshold: 0.25 }).observe(dash);

    if (fancy && finePointer) {
      const hero = $('.hero');
      const floats = $$('.float', heroDemo);
      hero.addEventListener('pointermove', e => {
        const r = heroDemo.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / innerWidth;
        const y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        dash.classList.add('is-tracking');
        dash.style.setProperty('--dy', `${(x * 10).toFixed(2)}deg`);
        dash.style.setProperty('--dx', `${(-y * 8).toFixed(2)}deg`);
        floats.forEach(f => {
          const d = +f.dataset.depth || 20;
          f.style.setProperty('--fx', `${(x * d).toFixed(1)}px`);
          f.style.setProperty('--fy', `${(y * d).toFixed(1)}px`);
        });
      });
      hero.addEventListener('pointerleave', () => {
        dash.classList.remove('is-tracking');
        dash.style.setProperty('--dx', '0deg');
        dash.style.setProperty('--dy', '0deg');
        floats.forEach(f => { f.style.setProperty('--fx', '0px'); f.style.setProperty('--fy', '0px'); });
      });
    }
  }

  /* ---------- Statement: word-by-word scroll reveal ---------- */
  const statement = $('#statement');
  let updateStatement = () => {};
  if (statement && fancy) {
    splitWords(statement, 'w');
    const words = $$('.w', statement);
    updateStatement = () => {
      const r = statement.getBoundingClientRect();
      const vh = innerHeight;
      const start = vh * 0.85, end = vh * 0.35;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.6)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
  } else if (statement) {
    statement.classList.add('no-split');
  }

  /* ---------- One scroll loop: nav, progress bar, parallax, process line ---------- */
  const progress = $('#progress');
  const blobs = $$('[data-parallax]');
  const ptl = $('#ptl');
  const ptlItems = ptl ? $$('.ptl__item', ptl) : [];
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 24);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    updateStatement();
    if (!fancy) return;
    if (y < innerHeight * 1.5) blobs.forEach(b => { b.style.transform = `translate3d(0, ${(y * +b.dataset.parallax).toFixed(1)}px, 0)`; });
    if (ptl) {
      const r = ptl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      ptl.style.setProperty('--p', p.toFixed(3));
      ptlItems.forEach(item => {
        item.classList.toggle('is-active', item.getBoundingClientRect().top + 28 < innerHeight * 0.6);
      });
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  if (!fancy) {
    ptlItems.forEach(i => i.classList.add('is-active'));
    if (ptl) ptl.style.setProperty('--p', 1);
  }

  /* ---------- Before / after flow toggle ---------- */
  const flow = $('#flow');
  if (flow) {
    const toggle = $('.toggle');
    const tabs = $$('.toggle button');
    let userToggled = false;
    const setState = state => {
      flow.dataset.state = state;
      tabs.forEach(b => {
        const on = b.dataset.state === state;
        b.setAttribute('aria-selected', on);
        if (on) {
          toggle.style.setProperty('--tw', `${b.offsetWidth}px`);
          toggle.style.setProperty('--tx', `${b.offsetLeft - 5}px`);
        }
      });
    };
    tabs.forEach(b => b.addEventListener('click', () => { userToggled = true; setState(b.dataset.state); }));
    setState('before');
    addEventListener('resize', () => setState(flow.dataset.state));
    if (document.fonts) document.fonts.ready.then(() => setState(flow.dataset.state));
    new IntersectionObserver(([en], obs) => {
      if (en.isIntersecting) {
        obs.disconnect();
        setTimeout(() => { if (!userToggled) setState('after'); }, 1800);
      }
    }, { threshold: 0.4 }).observe(flow);
  }

  /* ---------- Calendly: load only for a real visitor (after they interact)
     and when the audit section nears. Keeps third-party code out of page load. ---------- */
  const cal = $('#calendly');
  if (cal) {
    let active = false, near = false, done = false;
    const tryLoad = () => { if (active && near && !done) { done = true; load(); } };
    const wake = () => { active = true; tryLoad(); };
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(t => addEventListener(t, wake, { once: true, passive: true }));
    addEventListener('scroll', () => { if (scrollY > 40) wake(); }, { passive: true });
    const load = () => {
      cal.innerHTML = '';
      const w = document.createElement('div');
      w.className = 'calendly-inline-widget';
      w.dataset.url = cal.dataset.url;
      w.style.minWidth = '280px';
      w.style.height = '100%';
      cal.appendChild(w);
      const s = document.createElement('script');
      s.src = 'https://assets.calendly.com/assets/external/widget.js';
      s.async = true;
      document.body.appendChild(s);
    };
    new IntersectionObserver(([en], obs) => {
      if (en.isIntersecting) { obs.disconnect(); near = true; tryLoad(); }
    }, { rootMargin: '600px 0px' }).observe(cal);
  }

  /* ---------- Mobile sticky CTA ---------- */
  const sticky = $('#stickyCta');
  const hero = $('.hero');
  if (sticky && hero) {
    let pastHero = false, nearBook = false;
    const syncSticky = () => sticky.classList.toggle('show', pastHero && !nearBook);
    new IntersectionObserver(([en]) => { pastHero = !en.isIntersecting; syncSticky(); }, { threshold: 0.05 }).observe(hero);
    const nb = new Set();
    const bookObs = new IntersectionObserver(ens => {
      ens.forEach(en => en.isIntersecting ? nb.add(en.target) : nb.delete(en.target));
      nearBook = nb.size > 0; syncSticky();
    });
    [$('#audit'), $('.final')].forEach(el => el && bookObs.observe(el));
  }

  /* ---------- Case studies: highlight the teardown in view ---------- */
  const subLinks = $$('.subnav a');
  if (subLinks.length) {
    const secs = subLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
    const setActive = () => {
      const mid = innerHeight * 0.4;
      let cur = null;
      secs.forEach(s => { if (s.getBoundingClientRect().top < mid) cur = s; });
      subLinks.forEach(a => {
        const on = cur && a.getAttribute('href') === '#' + cur.id && cur.getBoundingClientRect().bottom > mid;
        a.classList.toggle('is-active', !!on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', () => requestAnimationFrame(setActive), { passive: true });
    setActive();
  }
})();
