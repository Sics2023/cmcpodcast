(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.body.dataset.root || '';
  const eps = JSON.parse($('#ep-data').textContent);
  const byN = new Map(eps.map((e) => [e.n, e]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion = !reduce && window.gsap && window.ScrollTrigger;
  let lenis = null;

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastT;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  };
  const copy = async (text, ok) => {
    try { await navigator.clipboard.writeText(text); toast(ok); } catch { toast(text); }
  };

  /* ---------- Player: opens as a theatre, shrinks to a corner, keeps playing ---------- */
  const theater = $('#theater');
  const page = $('#page');
  let current = null;
  let opener = null;
  const setState = (s) => {
    theater.dataset.state = s;
    theater.setAttribute('aria-modal', s === 'open');
    page.inert = s === 'open';
    if (lenis) s === 'open' ? lenis.stop() : lenis.start();
    document.documentElement.style.overflow = s === 'open' ? 'hidden' : '';
    const b = $('[data-t=mini]', theater);
    b.setAttribute('aria-label', s === 'mini' ? 'Expand player' : 'Minimise player');
  };
  const load = (n) => {
    const e = byN.get(n);
    if (!e) return;
    current = n;
    $('#t-meta').textContent = `Episode ${e.n}, ${e.guest}`;
    $('#t-title').textContent = e.title;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${e.yt}?autoplay=1&rel=0&playsinline=1`;
    f.title = e.title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    $('#t-video').replaceChildren(f);
    $('[data-t=prev]').disabled = !byN.has(n - 1);
    $('[data-t=next]').disabled = !byN.has(n + 1);
  };
  const play = (n, from) => {
    opener = from || null;
    clearTimeout(closeT);
    theater.hidden = false;
    void theater.offsetWidth;
    load(n);
    setState('open');
    $('[data-t=close]', $('.t-ctl')).focus({ preventScroll: true });
  };
  let closeT;
  const close = () => {
    setState('closed');
    $('#t-video').replaceChildren();
    closeT = setTimeout(() => { theater.hidden = true; }, 450);
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  };
  theater.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-t]');
    if (!t) return;
    const a = t.dataset.t;
    if (a === 'close') close();
    if (a === 'mini') setState(theater.dataset.state === 'mini' ? 'open' : 'mini');
    if (a === 'prev') load(current - 1);
    if (a === 'next') load(current + 1);
  });
  addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (theater.dataset.state === 'open') close();
    else if (mega.open) { mega.set(false); if (mega.el.contains(document.activeElement) || mega.btn === document.activeElement) mega.btn.focus(); }
    else if (document.body.classList.contains('menu-open')) menu(false);
  });

  /* ---------- Watch later ---------- */
  const KEY = 'dwd-watch-later';
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* storage unavailable */ }
  const paintSaved = () => {
    $$('[data-save]').forEach((b) => b.setAttribute('aria-pressed', saved.has(+b.dataset.save)));
    const c = $('#saved-n');
    if (c) c.textContent = saved.size;
  };
  paintSaved();

  /* ---------- Mega menu: every episode ---------- */
  const mega = (() => {
    const el = $('#mega'), btn = $('.mega-btn'), host = $('.has-mega'), link = $('a', host), glide = $('.mega-glide'), list = $('.mega-list');
    const show = { img: $('.mega-img'), meta: $('.mega-meta'), hook: $('.mega-hook'), who: $('.mega-who'), text: $('.mega-text') };
    const mis = $$('.mi', el);
    const small = matchMedia('(max-width: 900px)');
    const m = { el, btn, open: false, y: 0 };
    let timer, pickT, on = null;

    const glideTo = (li) => {
      glide.style.cssText = `width:${li.offsetWidth}px;height:${li.offsetHeight}px;transform:translate(${li.offsetLeft}px,${li.offsetTop}px);opacity:1`;
    };
    const pick = (li) => {
      if (!li) return;
      if (!small.matches) glideTo(li);
      if (li === on) return;
      if (on) on.classList.remove('on');
      on = li;
      li.classList.add('on');
      if (small.matches) return;
      const n = li.dataset.n;
      const im = new Image();
      im.alt = '';
      im.src = `${root}assets/img/ep-${n.padStart(2, '0')}.webp`;
      im.decode().catch(() => {}).then(() => {
        if (on !== li) return;
        show.img.insertBefore(im, $('.dot', show.img));
        const old = $$('img', show.img).slice(0, -1);
        if (!reduce && old.length) im.animate([{ clipPath: 'inset(0 0 100% 0)', scale: 1.15 }, { clipPath: 'inset(0)', scale: 1 }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' }).finished.catch(() => {}).then(() => old.forEach((o) => o.remove()));
        else old.forEach((o) => o.remove());
      });
      show.img.dataset.play = n;
      $('.mega-act button').dataset.play = n;
      $('.mega-act a').href = $('a', li).href;
      show.img.setAttribute('aria-label', `Play episode ${n}`);
      show.meta.textContent = li.dataset.meta;
      show.hook.innerHTML = li.dataset.hook;
      show.who.textContent = $('strong', li).textContent;
      if (!reduce) [show.meta, show.hook, show.who].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: i * 40, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    };
    const enter = (els) => {
      if (!reduce) els.forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 60 + Math.min(i, 24) * 16, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    };
    const visible = () => mis.filter((li) => !li.hidden);
    m.set = (open) => {
      clearTimeout(timer);
      if (open === m.open) return;
      m.open = open;
      m.y = scrollY;
      document.body.classList.toggle('mega-open', open);
      btn.setAttribute('aria-expanded', open);
      if (!open) return;
      if (small.matches) $$('img[data-src]', el).forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
      enter(visible());
      pick(on && !on.hidden ? on : visible()[0]);
    };
    const later = (open, ms) => { clearTimeout(timer); timer = setTimeout(() => m.set(open), ms); };

    // Mouse: open on hover, with a short grace period when leaving.
    [host, el].forEach((x) => {
      x.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && !small.matches) later(true, x === host ? 90 : 0); });
      x.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse' && !small.matches) later(false, 260); });
    });
    // Touch and phone menu: tapping "Episodes" opens the list.
    let touch = false;
    link.addEventListener('pointerdown', (ev) => { touch = ev.pointerType === 'touch'; });
    link.addEventListener('click', (ev) => {
      if (small.matches || (touch && !m.open)) { ev.preventDefault(); m.set(true); } else m.set(false);
    });
    btn.addEventListener('click', (ev) => {
      const byKey = ev.detail === 0;
      m.set(byKey || small.matches ? !m.open : true);
      if (byKey && m.open) $('.mega-tabs button', el).focus();
    });
    $('.mega-back').addEventListener('click', () => { m.set(false); btn.focus({ preventScroll: true }); });

    mis.forEach((li) => {
      li.addEventListener('pointerenter', () => { clearTimeout(pickT); pickT = setTimeout(() => pick(li), 50); });
      li.addEventListener('focusin', () => pick(li));
    });
    el.addEventListener('pointerleave', () => clearTimeout(pickT));
    $$('[data-mcat]', el).forEach((b) => b.addEventListener('click', () => {
      $$('[data-mcat]', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
      mis.forEach((li) => { li.hidden = b.dataset.mcat !== 'all' && !li.dataset.cats.split(' ').includes(b.dataset.mcat); });
      list.parentElement.scrollTop = 0;
      enter(visible());
      pick(visible()[0]);
    }));
    document.addEventListener('click', (ev) => {
      if (!m.open) return;
      if (ev.target.closest('.mega [data-play], .mega a')) { m.set(false); if (document.body.classList.contains('menu-open')) menu(false); }
      else if (!ev.target.closest('.mega, .has-mega, .burger')) m.set(false);
    }, true);
    el.addEventListener('focusout', (ev) => { if (!small.matches && ev.relatedTarget && !el.contains(ev.relatedTarget) && !host.contains(ev.relatedTarget)) m.set(false); });
    addEventListener('scroll', () => { if (m.open && !small.matches && Math.abs(scrollY - m.y) > 90) m.set(false); }, { passive: true });
    addEventListener('resize', () => { if (m.open) m.set(false); glide.style.opacity = 0; });
    return m;
  })();

  /* ---------- Menu ---------- */
  const burger = $('.burger');
  const menu = (open) => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    if (!open) mega.set(false);
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')));
  $$('.nav-links a').forEach((a) => a.addEventListener('click', (ev) => { if (!ev.defaultPrevented) menu(false); }));

  document.addEventListener('click', (ev) => {
    const p = ev.target.closest('[data-play]');
    if (p) return play(+p.dataset.play, p);
    const s = ev.target.closest('[data-save]');
    if (s) {
      const n = +s.dataset.save;
      const had = saved.delete(n);
      if (!had) saved.add(n);
      try { localStorage.setItem(KEY, JSON.stringify([...saved])); } catch { /* storage unavailable */ }
      paintSaved();
      toast(had ? 'Removed from Watch later' : 'Saved to Watch later');
      if (state.cat === 'saved') apply();
      return;
    }
    const c = ev.target.closest('[data-copy]');
    if (c) return copy(c.dataset.copy, 'Number copied');
    if (ev.target.closest('[data-share]')) {
      if (navigator.share && !fine) navigator.share({ title: document.title, url: location.href }).catch(() => {});
      else copy(location.href, 'Link copied');
    }
  });

  /* ---------- Archive: filter, search, sort ---------- */
  const rows = $('.archive #rows');
  const state = { cat: 'all', q: '', sort: 'new' };
  const items = rows ? $$('.row', rows) : [];
  function apply() {
    if (!rows) return;
    const order = [...items].sort((a, b) => (state.sort === 'views' ? b.dataset.views - a.dataset.views : 0) || b.dataset.n - a.dataset.n);
    const shown = [];
    order.forEach((r) => {
      const okCat = state.cat === 'all' || (state.cat === 'saved' ? saved.has(+r.dataset.n) : r.dataset.cats.split(' ').includes(state.cat));
      const ok = okCat && state.q.split(/\s+/).every((w) => r.dataset.search.includes(w));
      r.hidden = !ok;
      r.style.display = ok ? '' : 'none';
      rows.append(r);
      if (ok) shown.push(r);
    });
    const empty = $('#empty');
    empty.hidden = shown.length > 0;
    empty.textContent = shown.length ? '' : state.cat === 'saved' && !state.q ? 'Nothing saved yet. Tap the bookmark on any episode to keep it here.' : 'No episodes match. Try another name or category.';
    if (motion) {
      gsap.fromTo(shown, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.035, overwrite: true, clearProps: 'transform,opacity' });
      ScrollTrigger.refresh();
    }
  }
  const setCat = (c) => {
    state.cat = c;
    $$('.chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === c));
    apply();
  };
  if (rows) {
    $$('.chip').forEach((b) => b.addEventListener('click', () => setCat(b.dataset.cat)));
    $$('[data-sort]').forEach((b) => b.addEventListener('click', () => {
      state.sort = b.dataset.sort;
      $$('[data-sort]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      apply();
    }));
    let qt;
    $('#q').addEventListener('input', (ev) => { clearTimeout(qt); qt = setTimeout(() => { state.q = ev.target.value.trim().toLowerCase(); apply(); }, 140); });
  }
  // Category links in the footer or on episode pages preselect the filter.
  $$('[data-cat-link]').forEach((a) => a.addEventListener('click', () => {
    if (rows) setCat(a.dataset.catLink);
    else try { sessionStorage.setItem('dwd-cat', a.dataset.catLink); } catch { /* storage unavailable */ }
  }));
  try {
    const c = sessionStorage.getItem('dwd-cat');
    if (rows && c) { sessionStorage.removeItem('dwd-cat'); setCat(c); }
  } catch { /* storage unavailable */ }

  /* ---------- Platform fill starts where the pointer enters ---------- */
  $$('.plat').forEach((p) => ['pointerenter', 'pointerleave'].forEach((t) => p.addEventListener(t, (ev) => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--x', `${ev.clientX - r.left}px`);
    p.style.setProperty('--y', `${ev.clientY - r.top}px`);
  })));

  /* ---------- Hero dial ---------- */
  const orbit = $('#orbit');
  if (orbit) {
    const knob = $('#knob');
    const ticks = $$('[data-tick]');
    const N = eps.length;
    const step = (Math.PI * 2) / N;
    let angle = 0; // 0 is the top of the ring
    let target = 0;
    let idx = -1;
    let dragging = false;
    let touched = false;
    let visible = true;
    let ptr = null;
    let last = performance.now();
    let idle = 0;

    const select = (i) => {
      i = ((i % N) + N) % N;
      if (i === idx) return;
      const first = idx === -1;
      idx = i;
      const e = eps[i];
      ticks.forEach((t, k) => t.classList.toggle('on', k === i));
      knob.setAttribute('aria-valuenow', e.n);
      knob.setAttribute('aria-valuetext', `Episode ${e.n}: ${e.guest}`);
      if (first) return;
      const btn = $('#deck-play');
      btn.dataset.play = e.n;
      btn.setAttribute('aria-label', `Play episode ${e.n}`);
      $('#deck-meta').textContent = `Episode ${e.n}, ${e.time}`;
      $('#deck-hook').textContent = e.hook;
      $('#deck-guest').textContent = e.guest;
      if (motion) gsap.fromTo('.deck-text p', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'expo.out', overwrite: true });
    };
    const nearest = (a) => Math.round(a / step);
    const touch = () => { touched = true; $('.dial-hint').classList.add('off'); };
    const fromPointer = (ev) => {
      const r = orbit.getBoundingClientRect();
      const a = Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2) + Math.PI / 2;
      const d = Math.atan2(Math.sin(a - target), Math.cos(a - target)); // shortest way round
      target += d;
      select(nearest(target));
    };
    knob.addEventListener('pointerdown', (ev) => { dragging = true; touch(); knob.classList.add('drag'); knob.setPointerCapture(ev.pointerId); ev.preventDefault(); knob.focus({ preventScroll: true }); });
    knob.addEventListener('pointermove', (ev) => dragging && fromPointer(ev));
    const drop = () => { if (!dragging) return; dragging = false; knob.classList.remove('drag'); target = nearest(target) * step; };
    knob.addEventListener('pointerup', drop);
    knob.addEventListener('pointercancel', drop);
    knob.addEventListener('keydown', (ev) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (d) { ev.preventDefault(); touch(); target = (nearest(target) + d) * step; select(nearest(target)); }
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); play(eps[idx].n, knob); }
    });
    // Clicking a number on the ring jumps to it.
    orbit.addEventListener('click', (ev) => {
      if (ev.target === knob) return;
      const r = orbit.getBoundingClientRect();
      const d = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2) / r.width;
      if (d > 0.4 && d < 0.52) { touch(); fromPointer(ev); target = nearest(target) * step; }
    });
    addEventListener('pointermove', (ev) => { ptr = ev; }, { passive: true });

    const cv = $('#wave');
    const cx = cv.getContext('2d');
    let S = 0;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      S = orbit.clientWidth;
      cv.width = cv.height = S * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    new ResizeObserver(() => { size(); draw(performance.now()); }).observe(orbit);
    const BARS = 132;
    const amp = new Float32Array(BARS);
    const draw = (now) => {
      if (!S) size();
      const t = now / 1000;
      cx.clearRect(0, 0, S, S);
      const c = S / 2;
      const r0 = S * 0.325;
      let px = null;
      let pd = 0;
      if (ptr && fine) {
        const r = orbit.getBoundingClientRect();
        const x = ptr.clientX - r.left - r.width / 2;
        const y = ptr.clientY - r.top - r.height / 2;
        px = Math.atan2(y, x) + Math.PI / 2;
        pd = Math.max(0, 1 - Math.abs(Math.hypot(x, y) / r.width - 0.38) * 4);
      }
      cx.lineWidth = Math.max(1.5, S * 0.0036);
      cx.lineCap = 'round';
      for (let i = 0; i < BARS; i++) {
        const a = (i / BARS) * Math.PI * 2;
        const near = (b, w) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) / w);
        let v = 0.2 + 0.36 * Math.abs(Math.sin(i * 0.9 + t * 2.1) * Math.sin(i * 0.37 - t * 1.3));
        const k = near(angle, 0.55);
        v += k * (0.35 + 0.35 * Math.abs(Math.sin(i * 1.7 + t * 7)));
        if (px !== null) v += near(px, 0.5) * pd * 0.6;
        amp[i] += (Math.min(1, v) - amp[i]) * (reduce ? 1 : 0.16);
        const len = amp[i] * S * 0.09;
        cx.strokeStyle = k > 0.05 ? '#F0DA76' : '#8F7134';
        const s = Math.sin(a);
        const o = -Math.cos(a);
        cx.beginPath();
        cx.moveTo(c + s * r0, c + o * r0);
        cx.lineTo(c + s * (r0 + len), c + o * (r0 + len));
        cx.stroke();
      }
    };
    const placeKnob = () => {
      const r = S * (268 / 600);
      knob.style.transform = `translate(${Math.sin(angle) * r}px, ${-Math.cos(angle) * r}px)`;
    };
    const frame = (now) => {
      const dt = Math.min(50, now - last);
      last = now;
      if (visible && !document.hidden) {
        if (!touched && !reduce && theater.dataset.state !== 'open') {
          idle += dt;
          if (idle > 4200) { idle = 0; target += step; select(nearest(target)); }
        }
        angle += (target - angle) * (reduce ? 1 : 1 - Math.pow(0.0008, dt / 1000 * (dragging ? 3 : 1)));
        placeKnob();
        draw(now);
      }
      requestAnimationFrame(frame);
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(orbit);
    // Hovering or focusing the play deck holds the auto-advance.
    const deck = $('.deck');
    ['pointerenter', 'focusin'].forEach((t) => deck.addEventListener(t, () => { touched = true; }));
    size();
    select(0);
    requestAnimationFrame(frame);
  }

  /* ---------- Nav state ---------- */
  const nav = $('#nav');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('solid', y > 60 && !document.body.classList.contains('home') || y > innerHeight * 1.6);
    nav.classList.toggle('up', y > lastY && y > 200);
    if (Math.abs(y - lastY) > 4) lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('.rail i').style.transform = `translateY(${(max > 0 ? y / max : 0) * innerHeight * 0.6}px)`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    const a = $(`.nav-links a[href$="#${e.target.id}"]`);
    if (a) a.classList.toggle('on', e.isIntersecting);
  }), { rootMargin: '-45% 0px -50%' });
  $$('main section[id]').forEach((s) => spy.observe(s));

  /* ---------- Pointer extras ---------- */
  if (fine && !reduce) {
    document.body.classList.add('has-follow');
    const f = document.createElement('div');
    f.className = 'follow';
    f.setAttribute('aria-hidden', 'true');
    f.textContent = 'Play';
    document.body.append(f);
    const peek = $('#peek');
    let x = 0, y = 0, fx = 0, fy = 0, kx = 0, ky = 0;
    let over = null;
    const check = (t) => {
      const el = t && t.closest ? t.closest('[data-cursor]') : null;
      f.classList.toggle('on', !!el && theater.dataset.state !== 'open');
      if (!peek) return;
      const r = t && t.closest ? t.closest('.archive .row') : null;
      if (r !== over) {
        over = r;
        if (r) $('img', peek).src = `${root}assets/img/ep-${String(r.dataset.n).padStart(2, '0')}-s.webp`;
      }
      peek.classList.toggle('on', !!r && !t.closest('button'));
    };
    addEventListener('pointermove', (ev) => { x = ev.clientX; y = ev.clientY; check(ev.target); }, { passive: true });
    addEventListener('scroll', () => check(document.elementFromPoint(x, y)), { passive: true });
    document.documentElement.addEventListener('pointerleave', () => check(null));
    const tick = () => {
      fx += (x - fx) * 0.2; fy += (y - fy) * 0.2;
      kx += (x - kx) * 0.12; ky += (y - ky) * 0.12;
      f.style.transform = `translate(${fx}px,${fy}px)`;
      if (peek) {
        const w = peek.offsetWidth, h = peek.offsetHeight;
        const px = Math.min(innerWidth - w - 24, kx + 40);
        peek.style.transform = `translate(${px}px,${Math.max(12, Math.min(innerHeight - h - 12, ky - h / 2))}px) rotate(${Math.max(-9, Math.min(9, (x - kx) * 0.05))}deg)`;
      }
      requestAnimationFrame(tick);
    };
    tick();

    // Magnetic round buttons
    $$('.deck-play, .nav-cta').forEach((b) => {
      b.addEventListener('pointermove', (ev) => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(ev.clientX - r.left - r.width / 2) * 0.22}px ${(ev.clientY - r.top - r.height / 2) * 0.22}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  if (!motion) return;

  /* ==================== Scroll choreography ==================== */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Word masks for headlines
  $$('[data-split]').forEach((h) => {
    const walk = (node) => [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((p) => {
          if (!p.trim()) { frag.append(p); return; }
          const o = document.createElement('span');
          const i = document.createElement('span');
          o.className = 'sw';
          i.textContent = p;
          o.append(i);
          frag.append(o);
        });
        c.replaceWith(frag);
      } else walk(c);
    });
    walk(h);
    gsap.from($$('.sw>span', h), { yPercent: 125, rotate: 5, duration: 1.2, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: h, start: 'top 88%' } });
  });

  const mm = gsap.matchMedia();
  const hero = $('.hero');

  if (hero) {
    // Arrival
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.ring', { strokeDashoffset: 1, duration: 1.8, ease: 'power3.inOut' }, 0)
      .from('#disc', { scale: 0, duration: 1.5 }, 0.1)
      .from('.host img', { yPercent: 70, duration: 1.6 }, 0.35)
      .from('.hero .ln>span', { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.25)
      .from('.dial g', { opacity: 0, duration: 0.5, stagger: 0.04 }, 0.7)
      .from('.hero-tag, .deck, .dial-hint', { opacity: 0, y: 24, duration: 1, stagger: 0.1, clearProps: 'all' }, 0.8);

    // The gold disc floods the screen and becomes the next section
    const flood = () => {
      const r = orbit.getBoundingClientRect();
      const h = hero.getBoundingClientRect();
      const cx = r.left + r.width / 2 - h.left;
      const cy = r.top + r.height / 2 - h.top;
      const far = Math.hypot(Math.max(cx, h.width - cx), Math.max(cy, h.height - cy));
      return (far / (r.width * 0.31)) * 1.05;
    };
    mm.add('(min-width: 901px)', () => {
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=95%', pin: true, scrub: 0.6, invalidateOnRefresh: true } })
        .fromTo('.hero-text', { xPercent: 0, opacity: 1 }, { xPercent: -22, opacity: 0, duration: 0.5, ease: 'power1.in', immediateRender: false }, 0.12)
        .fromTo('.dial, #wave, #knob, .dial-hint', { opacity: 1 }, { opacity: 0, duration: 0.3, immediateRender: false }, 0)
        .fromTo('.host', { yPercent: 0, opacity: 1 }, { yPercent: 14, opacity: 0, duration: 0.4, immediateRender: false }, 0.12)
        .fromTo('#disc', { scale: 1 }, { scale: flood, duration: 0.95, ease: 'power1.in', immediateRender: false }, 0.05);
      if (fine) {
        const hx = gsap.quickTo('.host img', 'x', { duration: 1, ease: 'power3' });
        const move = (ev) => hx((ev.clientX / innerWidth - 0.5) * -26);
        hero.addEventListener('pointermove', move);
        return () => hero.removeEventListener('pointermove', move);
      }
    });

    // Reading the manifesto lights it word by word
    gsap.set('.mani .w', { opacity: 0.16 });
    gsap.to('.mani .w', { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.mani', start: 'top 78%', end: 'bottom 52%', scrub: 0.4 } });

    // Guest names drift, and rush when you scroll fast
    const strip = $('.marq-in');
    let mx = 0;
    let boost = 0;
    const st = ScrollTrigger.create({ trigger: '.marq', start: 'top bottom', end: 'bottom top', onUpdate: (s) => { boost = gsap.utils.clamp(-14, 14, s.getVelocity() / 160); } });
    let hold = false;
    strip.parentElement.addEventListener('pointerenter', () => { hold = true; });
    strip.parentElement.addEventListener('pointerleave', () => { hold = false; });
    gsap.ticker.add((t, d) => {
      if (!st.isActive) return;
      const w = strip.firstElementChild.offsetWidth;
      mx -= ((hold ? 0 : 1.1) + boost) * (d / 16.7);
      boost *= 0.94;
      mx = gsap.utils.wrap(-w, 0, mx);
      strip.style.transform = `translate3d(${mx}px,0,0)`;
    });

    // Latest episode opens like a curtain
    mm.add('(min-width: 901px)', () => {
      gsap.fromTo('.latest .stage', { clipPath: 'inset(10% 24% 10% 24% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.latest .stage', start: 'top 90%', end: 'top 12%', scrub: 0.5 } });
      gsap.fromTo('.latest .stage img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.latest .stage', start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Featured cards settle back as the next one lands
    $$('.card').forEach((c, i, all) => {
      if (i === all.length - 1) return;
      gsap.to($('.card-in', c), { scale: 0.93 + i * 0.015, ease: 'none', scrollTrigger: { trigger: all[i + 1], start: 'top bottom', end: 'top 90px', scrub: true } });
    });

    // Guests travel sideways
    mm.add('(min-width: 901px)', () => {
      const reel = $('#reel');
      const dist = () => Math.max(0, reel.scrollWidth - innerWidth);
      const tw = gsap.to(reel, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.guests-pin', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true } });
      $$('.cover').forEach((c) => gsap.from(c, { rotate: 5, yPercent: 9, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left 105%', end: 'left 72%', scrub: true } }));
      const focus = (ev) => {
        if (!ev.target.matches('.cover:focus-visible')) return;
        const s = tw.scrollTrigger;
        const p = gsap.utils.clamp(0, 1, (ev.target.offsetLeft - innerWidth * 0.3) / dist());
        const y = s.start + p * (s.end - s.start);
        lenis ? lenis.scrollTo(y) : scrollTo(0, y);
      };
      reel.addEventListener('focusin', focus);
      return () => reel.removeEventListener('focusin', focus);
    });

    gsap.from('.archive .row', { opacity: 0, y: 40, duration: 0.9, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity', scrollTrigger: { trigger: '#rows', start: 'top 85%' } });

    gsap.fromTo('.host-fig img', { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.host-fig', start: 'top bottom', end: 'bottom top', scrub: true } });
    $$('[data-count]').forEach((d) => {
      const o = { v: 0 };
      const to = +d.dataset.count;
      gsap.to(o, { v: to, duration: 1.8, ease: 'expo.out', onUpdate: () => { d.textContent = Math.round(o.v); }, scrollTrigger: { trigger: d, start: 'top 90%', once: true } });
    });

    gsap.from('.plat-t', { xPercent: -12, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, clearProps: 'all', scrollTrigger: { trigger: '.plats', start: 'top 82%' } });

    gsap.from('.book-stage', { y: 160, rotate: 9, ease: 'none', scrollTrigger: { trigger: '.book', start: 'top bottom', end: 'top 25%', scrub: 0.6 } });
    if (fine) {
      const b = $('.book-3d');
      const ry = gsap.quickTo(b, 'rotationY', { duration: 0.9, ease: 'power3' });
      const rx = gsap.quickTo(b, 'rotationX', { duration: 0.9, ease: 'power3' });
      gsap.set(b, { rotationY: -24, rotationX: 8 });
      $('.book').addEventListener('pointermove', (ev) => {
        const r = $('.book').getBoundingClientRect();
        ry(-24 + ((ev.clientX - r.left) / r.width - 0.5) * 34);
        rx(8 - ((ev.clientY - r.top) / r.height - 0.5) * 22);
      });
    }

    gsap.fromTo('.contact-bg', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });
  } else {
    gsap.from('.ep-head>*', { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 });
    if ($('.stage.flat')) gsap.from('.stage.flat', { clipPath: 'inset(12% 12% 12% 12% round 24px)', duration: 1.4, ease: 'expo.out', delay: 0.15, clearProps: 'all' });
  }

  gsap.from('.foot-word', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.foot-word', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } });

  // Once fonts and images have settled, measure again and honour a #section in the address.
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }));
  Promise.all([document.fonts.ready, loaded]).then(() => {
    ScrollTrigger.refresh();
    const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!t) return;
    setTimeout(() => {
      if (lenis) lenis.resize();
      const y = t.getBoundingClientRect().top + scrollY;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      scrollTo(0, y);
    }, 120);
  });
})();
