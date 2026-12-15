'use strict';
const query = new URLSearchParams(location.search);
const tracking = new URLSearchParams();
for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
  let value = query.get(key);
  try {
    if (value !== null) sessionStorage.setItem(key, value);
    else value = sessionStorage.getItem(key);
  } catch {}
  if (value !== null) tracking.set(key, value);
}
function tracked(href) {
  if (!tracking.size) return href;
  const url = new URL(href);
  tracking.forEach((value, key) => url.searchParams.set(key, value));
  return url.href;
}

class DCLogic {
  state = {};
  setState(update) {
    Object.assign(this.state, update);
    const v = this.renderVals();
    const pin = document.getElementById('rf-pin');
    pin.style.height = v.pinWrapH;
    Object.assign(pin.firstElementChild.style, {position:v.pinPos, top:v.pinTop, minHeight:v.pinMinH});
    const statement = document.getElementById('rf-statement');
    statement.replaceChildren(...v.words.map(wd => {
      const span = document.createElement('span');
      span.style.cssText = 'display: inline-block; margin: 0 0.13em; color: ' + wd.color;
      span.textContent = wd.w;
      return span;
    }));
    const steps = document.getElementById('rf-steps');
    steps.style.height = v.stepsH + 'px';
    steps.querySelector('[data-box]').setAttribute('viewBox', v.lineBox);
    steps.querySelectorAll('[data-wire]').forEach(el => el.setAttribute('d', v.lineD));
    steps.querySelectorAll('[data-top]').forEach(el => el.style.top = v[el.dataset.top] + 'px');
  }
}

class Component extends DCLogic {
  componentDidMount() {
    this._phoneLayout = window.matchMedia('(max-width: 760px)');
    this._reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this._tick = () => {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = null; this.measure(); });
    };
    window.addEventListener('scroll', this._tick, { passive: true });
    window.addEventListener('resize', this._tick);
    this._resRebuild = () => {
      this._nextReveal = null;
      if (this._rs) { cancelAnimationFrame(this._rs.raf); this._rs.raf = null; }
      this._rs = null;
      this._tick();
    };
    window.addEventListener('resize', this._resRebuild);
    this._reducedMotion.addEventListener?.('change', this._resRebuild);
    if (window.ResizeObserver) {
      this._rowSize = new ResizeObserver(this._resRebuild);
      this._rowSize.observe(document.getElementById('rs-rows'));
      this._layoutSize = new ResizeObserver(() => { this._nextReveal = null; this._tick(); });
      this._layoutSize.observe(document.querySelector('.rf-root'));
    }
    this._t3 = setTimeout(this._resRebuild, 600);
    this._t4 = setTimeout(this._resRebuild, 1800);
    this.setupSmooth();
    this.setupAnchors();
    this.setupFaq();
    this.setupZoom();
    this.setupPop();
    this.setupProblems();
    this.setupChat();
    this.setupQualify();
    this.setupMenu();
    this.setupPhone();
    this.setupTip();
    this.measure();
    requestAnimationFrame(() => requestAnimationFrame(() => { this._rvReady = true; this.measure(); }));
    this._t = setTimeout(() => this.measure(), 500);
  }
  componentWillUnmount() {
    if (this._rowSize) this._rowSize.disconnect();
    if (this._layoutSize) this._layoutSize.disconnect();
    if (this._popIO) this._popIO.disconnect();
    if (this._pbIO) this._pbIO.disconnect();
    document.removeEventListener('click', this._chatClick);
    document.removeEventListener('submit', this._chatSubmit, true);
    window.removeEventListener('keydown', this._chatKey);
    clearTimeout(this._coolTimer);
    for (const link of this._bookingLinks) {
      link.removeEventListener('pointerenter', this._qWarm);
      link.removeEventListener('focus', this._qWarm);
    }
    document.removeEventListener('click', this._qClick);
    document.removeEventListener('click', this._menuClick);
    window.removeEventListener('scroll', this._tipCheck);
    document.removeEventListener('click', this._tipClick);
    clearTimeout(this._tipT1); clearTimeout(this._tipT2);
    window.removeEventListener('keydown', this._menuKey);
    window.removeEventListener('scroll', this._barUpd);
    window.removeEventListener('resize', this._barUpd);
    cancelAnimationFrame(this._barRaf); clearTimeout(this._mT);
    document.removeEventListener('input', this._qInput);
    document.removeEventListener('change', this._qInput);
    document.removeEventListener('submit', this._qSubmit);
    window.removeEventListener('keydown', this._qKey);
    (this._qTs || []).forEach(clearTimeout);
    for (const panel of this._touchPanels) panel.removeEventListener('touchmove', this._qTouch);
    if (this._pbOver) document.removeEventListener('mouseover', this._pbOver);
    clearTimeout(this._popT); clearTimeout(this._popT2);
    window.removeEventListener('scroll', this._tick);
    window.removeEventListener('resize', this._tick);
    clearTimeout(this._t);
    clearTimeout(this._t3);
    clearTimeout(this._t4);
    window.removeEventListener('resize', this._resRebuild);
    this._reducedMotion.removeEventListener?.('change', this._resRebuild);
    if (this._rs) cancelAnimationFrame(this._rs.raf);
    cancelAnimationFrame(this._lineRaf);
    if (this._zoom) {
      document.removeEventListener('click', this._zoom.onClick);
      window.removeEventListener('keydown', this._zoom.onKey);
    }
    if (this._jump) cancelAnimationFrame(this._jump.raf);
    document.removeEventListener('click', this._anchorClick);
    document.removeEventListener('click', this._faqClick);
    window.removeEventListener('wheel', this._anchorStop, { capture: true });
    window.removeEventListener('touchstart', this._anchorStop, { capture: true });
    window.removeEventListener('keydown', this._anchorStop, true);
    const sm = this._smooth;
    if (sm) {
      cancelAnimationFrame(sm.st.raf);
      window.removeEventListener('wheel', sm.onWheel);
      window.removeEventListener('scroll', sm.onScroll);
      window.removeEventListener('keydown', sm.cancel);
      window.removeEventListener('pointerdown', sm.cancel);
      window.removeEventListener('touchstart', sm.cancel);
    }
  }
  setupZoom() {
    if (this._zoom) return;
    const close = () => {
      const lb = this._lb;
      if (!lb) return;
      this._lb = null;
      lb.classList.remove('on');
      document.documentElement.style.overflow = '';
      setTimeout(() => lb.remove(), 250);
    };
    const onClick = (e) => {
      if (this._lb || this.isStill()) return;
      const card = e.target.closest && e.target.closest('[data-zoom]');
      if (!card) return;
      e.preventDefault();
      const lb = document.createElement('div');
      lb.className = 'rf-lb';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-label', 'Enlarged screenshot');
      const copy = card.cloneNode(true);
      copy.removeAttribute('title');
      const x = document.createElement('button');
      x.className = 'rf-lb-x';
      x.setAttribute('aria-label', 'Close');
      x.textContent = '×';
      lb.appendChild(copy);
      lb.appendChild(x);
      lb.addEventListener('click', close);
      document.body.appendChild(lb);
      document.documentElement.style.overflow = 'hidden';
      this._lb = lb;
      requestAnimationFrame(() => lb.classList.add('on'));
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    this._zoom = { onClick, onKey };
  }
  // the 2026 Sellerboard tile lifts out once when it scrolls into view, then settles back flat
  setupPop() {
    const el = document.querySelector('.rf-pop');
    if (!el || !('IntersectionObserver' in window)) return;
    this._popIO = new IntersectionObserver((es) => {
      const e = es[0];
      if (!e.isIntersecting || !document.querySelector('.rf-js')) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this._popIO.disconnect();
      this._popT = setTimeout(() => {
        el.classList.add('go');
        this._popT2 = setTimeout(() => el.classList.remove('go'), 2600);
      }, 500);
    }, { threshold: 0.75 });
    this._popIO.observe(el);
  }
  // Menu links, "See how it works", the logo and other in-page links glide to their section instead of jumping:
  // slow start, fast middle, soft landing. Longer trips take a little longer (0.8s to 1.7s). Any wheel, touch or key stops it.
  // FAQ answers slide open and closed instead of appearing at once, and the + turns into an x.
  // A second click mid-way simply reverses from wherever it is.
  setupFaq() {
    document.querySelectorAll('#faq details').forEach((d) => d.classList.toggle('is-open', d.open));
    this._faqClick = (e) => {
      const sm = e.target.closest && e.target.closest('#faq details > summary'); if (!sm) return;
      const d = sm.parentElement, p = sm.nextElementSibling;
      const opening = !d.classList.contains('is-open');
      if (!d.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        d.classList.toggle('is-open', opening); return;
      }
      e.preventDefault();
      const from = d.offsetHeight;
      if (d._anim) { d._anim.cancel(); d._anim = null; }
      if (p && p._anim) { p._anim.cancel(); p._anim = null; }
      d.classList.toggle('is-open', opening);
      let to;
      if (opening) { d.open = true; to = d.offsetHeight; }
      else {
        const cs = getComputedStyle(d);
        to = sm.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      }
      const a = d.animate({ height: [from + 'px', to + 'px'] },
        { duration: opening ? 520 : 400, easing: opening ? 'cubic-bezier(.2,.8,.2,1)' : 'cubic-bezier(.4,0,.2,1)' });
      d._anim = a;
      if (p) p._anim = p.animate(opening ? { opacity: [0, 1], transform: ['translateY(-6px)', 'none'] } : { opacity: [1, 0] },
        { duration: opening ? 440 : 200, delay: opening ? 60 : 0, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
      a.onfinish = () => {
        if (d._anim !== a) return;
        d._anim = null;
        if (!opening) d.open = false;
        if (p && p._anim) { p._anim.cancel(); p._anim = null; }
      };
    };
    document.addEventListener('click', this._faqClick);
  }
  setupAnchors() {
    const ease = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
    const sync = () => { const sm = this._smooth && this._smooth.st; if (sm && !sm.raf) sm.cur = sm.target = window.scrollY; };
    const stop = () => { if (this._jump) { cancelAnimationFrame(this._jump.raf); this._jump = null; sync(); } };
    const go = (y) => {
      stop();
      const sm = this._smooth && this._smooth.st;
      if (sm && sm.raf) { cancelAnimationFrame(sm.raf); sm.raf = null; }
      const from = window.scrollY, dist = y - from;
      if (Math.abs(dist) < 2) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo(0, y); sync(); return; }
      const dur = Math.max(800, Math.min(1700, 700 + Math.abs(dist) * 0.18));
      const t0 = performance.now();
      const j = this._jump = { raf: 0 };
      const tick = (now) => {
        if (this._jump !== j) return;
        const p = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, from + dist * ease(p));
        if (p < 1) j.raf = requestAnimationFrame(tick);
        else { this._jump = null; sync(); }
      };
      j.raf = requestAnimationFrame(tick);
    };
    this._anchorClick = (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || !e.target.closest) return;
      const a = e.target.closest('a[href^="#"]'); if (!a || a.closest('#rf-q') || a.closest('#rf-chat')) return;
      const id = a.getAttribute('href').slice(1);
      const home = !id && a.getAttribute('aria-label') === 'Rank Forest home';
      const el = id ? document.getElementById(id) : null;
      if (!el && !home) return;
      if (this.isStill()) return;
      e.preventDefault();
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const y = el ? el.getBoundingClientRect().top + window.scrollY : 0;
      go(Math.max(0, Math.min(max, Math.round(y))));
    };
    this._anchorStop = stop;
    document.addEventListener('click', this._anchorClick);
    window.addEventListener('wheel', stop, { capture: true, passive: true });
    window.addEventListener('touchstart', stop, { capture: true, passive: true });
    window.addEventListener('keydown', stop, true);
  }
  setupSmooth() {
    if (this._smooth) return;
    const st = { cur: window.scrollY, target: window.scrollY, raf: null };
    const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const step = () => {
      st.cur += (st.target - st.cur) * 0.1;
      if (Math.abs(st.target - st.cur) < 0.4) st.cur = st.target;
      window.scrollTo(0, st.cur);
      st.raf = st.cur !== st.target ? requestAnimationFrame(step) : null;
    };
    const onWheel = (e) => {
      if (e.target.closest && e.target.closest('.rf-chat-panel')) return;
      if (this._qHold && this._qHold(e)) return;
      if (e.ctrlKey || e.defaultPrevented || this._lb || this.isStill()) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;
      else if (e.deltaMode === 2) d *= window.innerHeight;
      e.preventDefault();
      if (!st.raf) st.cur = st.target = window.scrollY;
      st.target = Math.max(0, Math.min(maxY(), st.target + d));
      if (!st.raf) st.raf = requestAnimationFrame(step);
    };
    const cancel = () => {
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = null; }
      st.cur = st.target = window.scrollY;
    };
    const onScroll = () => { if (!st.raf) st.cur = st.target = window.scrollY; };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', cancel);
    window.addEventListener('pointerdown', cancel);
    window.addEventListener('touchstart', cancel, { passive: true });
    this._smooth = { st, onWheel, onScroll, cancel };
  }
  animateLine(still) {
    const path = document.getElementById('rf-line-path');
    const end = document.getElementById('rf-line-end');
    if (!path) return;
    const d = path.getAttribute('d');
    const mobile = this._phoneLayout.matches;
    if (mobile || still) {
      cancelAnimationFrame(this._lineRaf);
      this._lineRaf = null;
      this._lineCur = null;
      if (this._growth) {
        path.ownerSVGElement.parentNode.querySelector('.rv-stretches')?.remove();
        this._growth = null;
        path.style.display = '';
      }
      if (still) {
        path.style.strokeDashoffset = '0';
        this.lightEnd(end, true);
      }
      return;
    }
    if (!this._growth || this._growth.d !== d) {
      const parts = this.wireParts(path, d);
      this._growth = { d, parts };
      this._lineCur = null;
    }
    const paint = (value) => {
      this.fillWire(this._growth.parts, value);
      this.lightEnd(end, value >= 0.995);
    };
    if (this._lineCur == null || (this._growthOutside && this._lineCur !== this._lineTarget)) {
      cancelAnimationFrame(this._lineRaf);
      this._lineRaf = null;
      this._lineCur = this._lineTarget;
      paint(this._lineCur);
    }
    if (this._lineRaf || this._lineCur === this._lineTarget) return;
    let last = performance.now();
    const tick = (now) => {
      const delta = Math.min(100, Math.max(0, now - last));
      last = now;
      const target = this._lineTarget;
      // Short, time-based response on both 60 Hz and high-refresh screens.
      this._lineCur += (target - this._lineCur) * (1 - Math.exp(-delta / 75));
      if (Math.abs(target - this._lineCur) < 0.00008) this._lineCur = target;
      paint(this._lineCur);
      this._lineRaf = this._lineCur === target ? null : requestAnimationFrame(tick);
    };
    this._lineRaf = requestAnimationFrame(tick);
  }
  lightEnd(end, lit) {
    if (!end || lit === this._endLit) return;
    this._endLit = lit;
    end.style.background = lit ? '#D4DF35' : '#2E5A48';
    end.style.boxShadow = '0 0 0 7px rgba(212,223,53,0.16), 0 0 16px rgba(212,223,53,' + (lit ? '0.55' : '0') + ')';
  }
  setupProblems() {
    const play = (c) => { c.classList.remove('play'); void c.offsetWidth; c.classList.add('play'); };
    this._pbOver = (e) => {
      const c = e.target.closest && e.target.closest('.pb-replay');
      if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) play(c);
    };
    document.addEventListener('mouseover', this._pbOver);
  }
  // The canvas frame tops out at 8000px. In that frame only, scale the page down so all of it shows.
  fitStill(still) {
    const root = document.querySelector('.rf-root');
    if (!root) return false;
    const vh = window.innerHeight || 0;
    if (!still || vh < 7900) {
      if (root.style.width) { root.style.width = ''; root.style.transform = ''; root.style.transformOrigin = ''; document.documentElement.style.overflow = ''; return true; }
      return false;
    }
    const W = document.documentElement.clientWidth || 1440;
    const T = vh - 8;
    const before = root.style.width;
    let w = parseFloat(before) || W;
    for (let k = 0; k < 4; k++) {
      const h = root.offsetHeight;
      const next = Math.max(W, Math.ceil(W * h / T));
      if (Math.abs(next - w) < 1) break;
      w = next;
      root.style.width = w + 'px';
    }
    const s = W / w;
    root.style.transformOrigin = '0 0';
    root.style.transform = s < 0.999 ? 'scale(' + s.toFixed(5) + ')' : '';
    if (s >= 0.999) root.style.width = '';
    // the scaled page still takes up its full height in the layout, so stop the empty space below it from scrolling
    document.documentElement.style.overflow = s < 0.999 ? 'hidden' : '';
    return root.style.width !== before;
  }
  setupChat() {
    const box = () => document.getElementById('rf-chat');
    const setOpen = (on) => {
      const c = box(); if (!c) return;
      c.classList.toggle('open', on);
      if (!on) setTimeout(() => { const d = box(); if (d && !d.classList.contains('open')) d.classList.remove('form', 'done'); }, 320);
      const b = c.querySelector('.rf-chat-btn'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
      const bar = document.getElementById('rf-bar'); if (bar) bar.classList.toggle('chat', on);
      if (this._barUpd) this._barUpd();
    };
    this._chatClick = (e) => {
      const c = box(); if (!c || !e.target.closest) return;
      if (e.target.closest('.rf-chat-btn, .rf-bar-chat')) { setOpen(!c.classList.contains('open')); return; }
      if (e.target.closest('.rf-chat-x')) { setOpen(false); return; }
      if (e.target.closest('.rf-chat-go')) { e.preventDefault(); c.classList.add('form'); const f = c.querySelector('.rf-chat-form input'); if (f) setTimeout(() => f.focus(), 50); return; }
      if (e.target.closest('.rf-chat-back')) { e.preventDefault(); c.classList.remove('form'); return; }
      if (e.target.closest('.rf-chat-wa') && e.target.closest('.rf-chat-wa').getAttribute('href') === '#whatsapp') { e.preventDefault(); return; }
      if (c.classList.contains('open') && !e.target.closest('#rf-chat') && !e.target.closest('.rf-bar')) setOpen(false);
    };
    this._chatSubmit = async (e) => {
      const f = e.target.closest && e.target.closest('.rf-chat-form'); if (!f) return;
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      const button = f.querySelector('[type=submit]');
      const error = f.querySelector('[role=alert]');
      if (button.disabled) return;
      button.disabled = true;
      error.hidden = true;
      try {
        const data = new FormData(f);
        data.set('access_key', 'f7fd9507-6a22-4d88-956a-ab4e32a92381');
        data.set('subject', 'New message from rankforest.co');
        data.set('from_name', 'Rank Forest website');
        data.set('botcheck', f.elements.botcheck.checked ? 'on' : '');
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { Accept: 'application/json' }, body: data
        });
        if (!response.ok || !(await response.json()).success) throw new Error();
        const c = box(); c.classList.remove('form'); c.classList.add('done'); f.reset();
      } catch {
        error.hidden = false;
      } finally {
        button.disabled = false;
      }
    };
    this._chatSetOpen = setOpen;
    this._chatKey = (e) => { if (e.key === 'Escape') { const c = box(); if (c && c.classList.contains('open')) setOpen(false); } };
    document.addEventListener('click', this._chatClick);
    document.addEventListener('submit', this._chatSubmit, true);
    window.addEventListener('keydown', this._chatKey);
  }
  // Every "book a call" button opens a full page with three quick questions. Brands doing $30K+ a month go on to Calendly
  // with their answers filled in (a1, a2, a3 = the event's first three questions); smaller brands get a short note instead.
  // Phones: the Menu button opens a full-screen menu that drops down from the top; its links glide to their section.
  setupMenu() {
    const box = () => document.getElementById('rf-menu');
    const setOpen = (on) => {
      const m = box(); if (!m) return;
      clearTimeout(this._mT);
      this._mOpen = on;
      const btn = document.querySelector('.rf-menu-btn'); if (btn) btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) {
        if (this._chatSetOpen) this._chatSetOpen(false);
        m.setAttribute('aria-hidden', 'false');
        m.classList.add('on'); void m.offsetWidth; m.classList.add('in');
      } else {
        m.classList.remove('in');
        this._mT = setTimeout(() => { const n = box(); if (n) { n.classList.remove('on'); n.setAttribute('aria-hidden', 'true'); } }, 140);
      }
      if (this._barUpd) this._barUpd();
    };
    this._menuClick = (e) => {
      if (!e.target.closest) return;
      if (e.target.closest('.rf-menu-btn')) { setOpen(true); return; }
      if (!this._mOpen) return;
      if (e.target.closest('.rf-menu-x')) { setOpen(false); return; }
      const a = e.target.closest('#rf-menu a'); if (!a) return;
      if (a.classList.contains('rf-menu-msg')) {
        e.preventDefault(); setOpen(false);
        setTimeout(() => { if (this._openMessage) this._openMessage(''); }, 420);
        return;
      }
      setOpen(false);
    };
    this._menuKey = (e) => { if (e.key === 'Escape' && this._mOpen) setOpen(false); };
    document.addEventListener('click', this._menuClick);
    window.addEventListener('keydown', this._menuKey);
  }
  // Phones: the call bar slides up once the hero's button has scrolled away and hides again at the closing section;
  // the growth system's wire fills in as you scroll past it.
  // A one-time "Got a question?" bubble beside the chat button: it appears shortly after the visitor scrolls past the hero,
  // goes away by itself after 9 seconds, and doesn't come back for the rest of the visit. Tapping it opens the chat.
  setupTip() {
    let done = false;
    try { done = sessionStorage.getItem('rf-tip') === '1'; } catch (e) {}
    const tip = () => document.querySelector('.rf-chat-tip');
    const hide = () => { const t = tip(); if (t) t.classList.remove('on'); };
    // on phones the bubble points at the call bar's chat button, so it only shows while that bar is up
    const barOk = () => { const b = document.getElementById('rf-bar'); return !b || getComputedStyle(b).display === 'none' || b.classList.contains('show'); };
    this._tipCheck = () => {
      if (done || this._tipWait || this.isStill()) return;
      const hero = document.querySelector('section .rf-roll.rf-lime');
      if (hero && hero.getBoundingClientRect().bottom > 0) return;
      if (!barOk()) return;
      this._tipWait = true;
      this._tipT1 = setTimeout(() => {
        this._tipWait = false;
        const c = document.getElementById('rf-chat');
        if (this._qOpen || this._mOpen || (c && c.classList.contains('open')) || !barOk()) return;
        done = true;
        try { sessionStorage.setItem('rf-tip', '1'); } catch (e) {}
        const t = tip(); if (t) t.classList.add('on');
        this._tipT2 = setTimeout(hide, 9000);
      }, 1400);
    };
    this._tipClick = (e) => {
      if (!e.target.closest) return;
      if (e.target.closest('a.rf-close-msg')) { e.preventDefault(); if (this._openMessage) this._openMessage(''); return; }
      if (!e.target.closest('.rf-chat-tip')) return;
      hide(); clearTimeout(this._tipT2);
      if (this._chatSetOpen) this._chatSetOpen(true);
    };
    window.addEventListener('scroll', this._tipCheck, { passive: true });
    document.addEventListener('click', this._tipClick);
  }
  setupPhone() {
    const upd = () => {
      this._barRaf = null;
      const vh = window.innerHeight || 800;
      const bar = document.getElementById('rf-bar');
      if (bar) {
        const hero = document.querySelector('section .rf-roll.rf-lime');
        const end = document.getElementById('review');
        const chat = document.getElementById('rf-chat');
        let show = !this.isStill() && !this._qOpen && !this._mOpen;
        if (show && hero) show = hero.getBoundingClientRect().bottom < 0;
        if (show && end) show = end.getBoundingClientRect().top > vh * 0.8;
        if (chat && chat.classList.contains('open') && !this._qOpen && !this._mOpen) show = true;
        if (bar.classList.contains('show') !== show) bar.classList.toggle('show', show);
        if (!show && getComputedStyle(bar).display !== 'none') { const t = document.querySelector('.rf-chat-tip'); if (t) t.classList.remove('on'); }
        if (show && this._tipCheck) this._tipCheck();
      }
      const hdr = document.querySelector('header.rf-drop');
      if (hdr) { const top = window.scrollY < 24; if (hdr.classList.contains('rf-ontop') !== top) hdr.classList.toggle('rf-ontop', top); }
      const steps = document.getElementById('rf-steps');
      const wire = steps && steps.querySelector('.rf-mwire');
      if (wire && wire.offsetParent !== null) {
        const r = steps.getBoundingClientRect();
        const p = this.isStill() ? 1 : Math.max(0, Math.min(1, (vh * 0.62 - r.top) / Math.max(1, r.height)));
        if (this._phoneProgress !== p) { wire.style.setProperty('--p', p.toFixed(4)); this._phoneProgress = p; }
      }
    };
    this._barUpd = () => { if (!this._barRaf) this._barRaf = requestAnimationFrame(upd); };
    window.addEventListener('scroll', this._barUpd, { passive: true });
    window.addEventListener('resize', this._barUpd);
    this._barUpd();
  }
  setupQualify() {
    const CAL = 'https://calendly.com/sameed-rankforest/discovery-call';
    const box = () => document.getElementById('rf-q');
    this._qTs = [];
    const later = (fn, ms) => { this._qTs.push(setTimeout(fn, ms)); };
    const clearLater = () => { this._qTs.forEach(clearTimeout); this._qTs = []; };
    const read = (m) => {
      const b = m.querySelector('[name="q-brand"]');
      const s = m.querySelector('[name="q-sales"]:checked');
      return {
        brand: b ? b.value.trim() : '',
        mk: Array.from(m.querySelectorAll('[name="q-mk"]:checked')).map((i) => i.value),
        sales: s ? s.value : '',
        fit: !!(s && s.getAttribute('data-fit') === '1')
      };
    };
    const sync = () => {
      const m = box(); if (!m) return null;
      m.querySelectorAll('.rf-q-c').forEach((o) => { const i = o.querySelector('input'); o.classList.toggle('sel', !!(i && i.checked)); });
      const a = read(m);
      const done = { brand: !!a.brand, mk: a.mk.length > 0, sales: !!a.sales };
      m.querySelectorAll('.rf-q-row[data-q]').forEach((r) => r.classList.toggle('done', !!done[r.getAttribute('data-q')]));
      const left = 3 - [done.brand, done.mk, done.sales].filter(Boolean).length;
      a.ok = left === 0;
      const go = m.querySelector('.rf-q-go');
      if (go) {
        go.classList.toggle('ready', a.ok);
        go.setAttribute('aria-disabled', a.ok ? 'false' : 'true');
        const booking = new URL(tracked(CAL));
        booking.searchParams.set('a1', a.brand);
        booking.searchParams.set('a2', a.mk.join(', '));
        booking.searchParams.set('a3', a.sales);
        // Keep inbound attribution intact. Only tag this particular booking.
        if (m.classList.contains('breakdown')) {
          const key = ['utm_content', 'utm_term'].find(k => !booking.searchParams.has(k));
          if (key) booking.searchParams.set(key, 'amazon-ads-breakdown');
        }
        go.href = booking.href;
        const gl = go.querySelector('.rf-q-gl');
        const txt = a.ok ? 'See available times' : left + (left === 1 ? ' question left' : ' questions left');
        if (gl && gl.textContent !== txt) { gl.textContent = txt; gl.classList.remove('swap'); void gl.offsetWidth; gl.classList.add('swap'); }
      }
      return a;
    };
    const close = (then) => {
      const m = box(); if (!m || !m.classList.contains('on')) return;
      clearLater();
      const ae = document.activeElement; if (ae && m.contains(ae) && ae.blur) ae.blur();
      this._qOpen = false;
      m.classList.remove('in', 'in1', 'in2');
      if (this._barUpd) this._barUpd();
      later(() => { const n = box(); if (n) { n.classList.remove('on'); n.setAttribute('aria-hidden', 'true'); } }, 160);
      later(() => {
        const n = box(); if (n && !n.classList.contains('on')) n.classList.remove('nofit', 'leave1', 'leave2', 'again');
        if (then) then();
      }, then ? 720 : 980);
    };
    // Do the layout work before the click when a visitor approaches a CTA.
    let prepared = null;
    const prepare = (t) => {
      const m = box();
      if (!m || this._qOpen || prepared === t) return;
      m.classList.remove('nofit', 'in2', 'leave1', 'leave2', 'again', 'on', 'in', 'in1');
      // "Claim a founder spot" buttons get a matching greeting; the questions and the call are the same
      const fs = !!(t && /founder/i.test(t.getAttribute('aria-label') || t.textContent || ''));
      const breakdown = !!t?.hasAttribute('data-breakdown');
      m.classList.toggle('breakdown', breakdown);
      m.classList.toggle('fs', fs);
      const sh = m.querySelector('.rf-q-sheet'); if (sh) sh.setAttribute('aria-labelledby', breakdown ? 'rf-q-t3' : fs ? 'rf-q-t2' : 'rf-q-t');
      // On a reduced-motion phone use the viewport-sized sheet with CSS transitions disabled.
      const still = this.isStill() && (!breakdown || window.innerHeight > 2400);
      m.classList.toggle('pin', still);
      if (still && t) {
        // the still page is one tall frame: show the page as a panel next to the button that was clicked
        const r = m.getBoundingClientRect(), b = t.getBoundingClientRect();
        const k = (m.offsetHeight ? r.height / m.offsetHeight : 1) || 1, ch = 900;
        const y = (b.top - r.top + b.height / 2) / k - ch / 2;
        m.style.setProperty('--qy', Math.round(Math.max(24, Math.min(m.offsetHeight - ch - 24, y))) + 'px');
      }
      const sc = m.querySelector('.rf-q-scroll'); if (sc) sc.scrollTop = 0;
      sync();
      prepared = t;
    };
    const cool = () => {
      prepared = null;
      const m = box();
      if (m) { m.classList.remove('preparing'); m.removeAttribute('inert'); }
    };
    this._qWarm = (event) => {
      const m = box(), link = event.currentTarget;
      if (!m || this._qOpen || m.classList.contains('on') || this.isStill()) return;
      prepare(link);
      m.setAttribute('inert', '');
      m.classList.add('preparing');
      clearTimeout(this._coolTimer);
      this._coolTimer = setTimeout(cool, 4000);
    };
    this._bookingLinks = document.querySelectorAll('a[data-breakdown], a[href^="https://calendly.com/"]:not(.rf-q-go)');
    for (const link of this._bookingLinks) {
      link.addEventListener('pointerenter', this._qWarm);
      link.addEventListener('focus', this._qWarm);
    }
    const open = (t) => {
      const m = box(); if (!m || this._qOpen) return;
      clearLater();
      clearTimeout(this._coolTimer);
      this._anchorStop();
      this._smooth?.cancel();
      const still = this.isStill();
      if (prepared !== t || still) {
        prepared = null;
        prepare(t);
        // Direct /call links also need a starting position for the transition.
        void m.offsetWidth;
      }
      cool();
      this._qOpen = true;
      m.setAttribute('aria-hidden', 'false');
      m.classList.add('on', 'in', 'in1');
      if (this._barUpd) this._barUpd();
      const touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
      if (!still && !touch) later(() => { const f = m.querySelector('[name="q-brand"]'); if (f && this._qOpen && !f.value) f.focus({ preventScroll: true }); }, 1150);
    };
    // fade one set of questions out, then bring the other in
    const swapTo = (nofit) => {
      const m = box(); if (!m) return;
      clearLater();
      m.classList.add(nofit ? 'leave1' : 'leave2');
      later(() => {
        const n = box(); if (!n) return;
        n.classList.remove('leave1', 'leave2', 'in1', 'in2');
        n.classList.toggle('nofit', nofit);
        n.classList.add('again');
        const sc = n.querySelector('.rf-q-scroll'); if (sc) sc.scrollTop = 0;
        void n.offsetWidth;
        n.classList.add(nofit ? 'in2' : 'in1');
      }, 380);
    };
    // pressing the button too early gives the first unanswered question a small shake
    const nudge = () => {
      const m = box(); if (!m) return;
      const r = m.querySelector('.rf-q-row[data-q]:not(.done)'); if (!r) return;
      r.classList.remove('need'); void r.offsetWidth; r.classList.add('need');
      if (r.getAttribute('data-q') === 'brand') { const f = r.querySelector('input'); if (f) f.focus({ preventScroll: true }); }
    };
    const openMessage = this._openMessage = (brand) => {
      const c = document.getElementById('rf-chat');
      if (!c || !this._chatSetOpen) return;
      this._chatSetOpen(true);
      c.classList.remove('done'); c.classList.add('form');
      const bi = c.querySelector('.rf-chat-form [name="brand"]');
      if (bi && brand && !bi.value) bi.value = brand;
      const f = c.querySelector('.rf-chat-form input');
      if (f && !this.isStill()) setTimeout(() => f.focus({ preventScroll: true }), 60);
    };
    this._qClick = (e) => {
      if (!e.target.closest) return;
      const m = box(); if (!m) return;
      const a = e.target.closest('a');
      if (a && !m.contains(a) && (a.hasAttribute('data-breakdown') || /calendly\.com/.test(a.getAttribute('href') || ''))) {
        e.preventDefault();
        if (a.closest('#rf-chat') && this._chatSetOpen) this._chatSetOpen(false);
        open(a);
        return;
      }
      if (!this._qOpen) return;
      if (e.target.closest('.rf-q-go')) {
        const r = sync();
        if (!r || !r.ok) { e.preventDefault(); nudge(); return; }
        if (!r.fit) { e.preventDefault(); swapTo(true); return; }
        later(() => close(), 400);
        return;
      }
      if (e.target.closest('.rf-q-back')) { e.preventDefault(); swapTo(false); return; }
      if (e.target.closest('.rf-q-msg')) { e.preventDefault(); const r = read(m); close(() => openMessage(r.brand)); return; }
      if (e.target.closest('.rf-q-x')) { close(); return; }
      if (m.classList.contains('pin') && !e.target.closest('.rf-q-sheet')) close();
    };
    this._qInput = (e) => { if (e.target.closest && e.target.closest('#rf-q')) sync(); };
    this._qSubmit = (e) => {
      const f = e.target.closest && e.target.closest('.rf-q-form'); if (!f) return;
      e.preventDefault();
      const r = sync();
      if (r && r.ok) { const go = f.querySelector('.rf-q-go'); if (go) go.click(); }
      else { const ae = document.activeElement; if (ae && ae.blur) ae.blur(); }
    };
    this._qKey = (e) => { if (e.key === 'Escape') close(); };
    // while the page is open the site behind it stays put; only the page itself scrolls
    this._qHold = (e) => {
      if (!(this._qOpen || this._mOpen) || e.ctrlKey || this.isStill()) return false;
      const sc = e.target.closest && e.target.closest('.rf-q-scroll, .rf-menu-sheet');
      if (!sc || sc.scrollHeight <= sc.clientHeight + 1) e.preventDefault();
      return true;
    };
    this._qTouch = (e) => { this._qHold(e); };
    // Only the two full-screen overlays need to intercept touch scrolling.
    this._touchPanels = document.querySelectorAll('#rf-menu, #rf-q');
    for (const panel of this._touchPanels) panel.addEventListener('touchmove', this._qTouch, { passive: false });
    document.addEventListener('click', this._qClick);
    document.addEventListener('input', this._qInput);
    document.addEventListener('change', this._qInput);
    document.addEventListener('submit', this._qSubmit);
    window.addEventListener('keydown', this._qKey);
  }
  isStill() {
    const vh = window.innerHeight || 800;
    const reduce = this._reducedMotion.matches;
    return reduce || vh > 2400;
  }
  // highest y reached so far along a path made of M/L/C commands, at n+1 even steps of its length.
  // Pure maths: much cheaper than asking the browser for hundreds of points on the path.
  sampleYs(d, n) {
    const tok = String(d).match(/[MLC]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
    const pts = [];
    let i = 0, cmd = 'M', cx = 0, cy = 0;
    const num = () => parseFloat(tok[i++]);
    while (i < tok.length) {
      if (/^[MLC]$/.test(tok[i])) cmd = tok[i++];
      if (cmd === 'M' || cmd === 'L') { cx = num(); cy = num(); pts.push([cx, cy]); if (cmd === 'M') cmd = 'L'; }
      else if (cmd === 'C') {
        const x1 = num(), y1 = num(), x2 = num(), y2 = num(), x = num(), y = num();
        for (let k = 1; k <= 32; k++) {
          const t = k / 32, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
          pts.push([a * cx + b * x1 + c * x2 + e * x, a * cy + b * y1 + c * y2 + e * y]);
        }
        cx = x; cy = y;
      } else i++;
    }
    if (pts.length < 2) return [0, 0];
    const L = [0];
    for (let k = 1; k < pts.length; k++) L.push(L[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const total = L[L.length - 1] || 1, ys = [];
    let j = 1, top = -1e9;
    for (let s = 0; s <= n; s++) {
      const want = total * s / n;
      while (j < L.length - 1 && L[j] < want) j++;
      const a = pts[j - 1], b = pts[j], seg = (L[j] - L[j - 1]) || 1;
      const f = Math.max(0, Math.min(1, (want - L[j - 1]) / seg));
      top = Math.max(top, a[1] + (b[1] - a[1]) * f);
      ys.push(top);
    }
    return ys;
  }
  lineProgress(vh) {
    const steps = document.getElementById('rf-steps');
    if (!steps || this._phoneLayout.matches) return 1;
    const box = steps.getBoundingClientRect();
    this._growthOutside = box.bottom < -48 || box.top > vh + 80;
    const remaining = document.getElementById('system').getBoundingClientRect().bottom - vh;
    if (remaining <= 0) return 1;
    const distance = vh * 0.75 + 44 - box.top;
    if (distance <= 0) return 0;
    // Advance by distance along the wire. A loop crosses the same height
    // several times, so looking up progress by its highest y creates a jump.
    return distance / (distance + remaining);
  }
  measure() {
    const vh = window.innerHeight || 800;
    const still = this.isStill();
    const root = document.querySelector('.rf-root');
    // read everything first
    const pin = still ? null : document.getElementById('rf-pin');
    const pinR = pin ? pin.getBoundingClientRect() : null;
    const lineT = still ? 1 : this.lineProgress(vh);
    if (!this._rs) this._rs = this.buildRes();
    const rs = this._rs;
    let resT = 1;
    if (rs && !still) {
      const bounds = rs.rows.getBoundingClientRect();
      rs.outside = bounds.bottom < -48 || bounds.top > vh + 100;
      const at = vh * 0.68 - bounds.top;
      const ys = rs.ys, n = ys.length - 1;
      if (rs.mobile && rs.parts.length === 3) {
        const [entry, stem, exit] = rs.parts;
        const { top, bottom, end } = rs.stem;
        if (at < top) resT = entry.size * Math.max(0, (at + 60) / (top + 60));
        else if (at <= bottom) resT = stem.start + stem.size * (at - top) / (bottom - top);
        else resT = exit.start + exit.size * Math.min(1, (at - bottom) / (end - bottom));
      } else if (at <= ys[0]) resT = 0;
      else if (at >= ys[n]) resT = 1;
      else { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] >= at) hi = m; else lo = m + 1; } resT = lo / n; }
    }
    const stepsEl = document.getElementById('rf-steps');
    const lw = stepsEl ? Math.round(stepsEl.clientWidth) : 1280;
    const show = [];
    // Only rescan pending reveals when the next one can enter the viewport.
    const edge = window.scrollY + vh * 0.9;
    if (root && !still && this._rvReady && (this._nextReveal == null || edge >= this._nextReveal)) {
      this._nextReveal = Infinity;
      for (const el of root.querySelectorAll('[data-rv]:not(.rf-in)')) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top < edge) show.push(el);
        else this._nextReveal = Math.min(this._nextReveal, top);
      }
    }
    let words = 1;
    if (pinR) {
      const extra = Math.max(1, pinR.height - vh);
      const start = vh * 0.3;
      words = Math.max(0, Math.min(1, (start - pinR.top) / (start + extra * 0.85)));
    }
    // then write
    if (root && root.classList.contains('rf-noanim') !== still) root.classList.toggle('rf-noanim', still);
    if (root && root.classList.contains('rf-js') === still) {
      root.classList.toggle('rf-js', !still);
      // row spacing differs between still and scroll mode: redraw the results line
      if (rs) { cancelAnimationFrame(rs.raf); rs.raf = null; }
      this._rs = null;
      requestAnimationFrame(this._resRebuild);
    }
    if (this.fitStill(still) && this._rs) {
      cancelAnimationFrame(this._rs.raf); this._rs.raf = null;
      this._rs = null;
      requestAnimationFrame(this._resRebuild);
    }
    for (const el of show) el.classList.add('rf-in');
    this._lineTarget = lineT;
    this.animateLine(still);
    if (rs && this._rs === rs) { rs.target = resT; if (rs.cur == null) rs.cur = resT; this.animateRes(rs, still); }
    this.paintWords(still ? 1 : words);
    const s = this.state || {};

    if (still !== s.still || vh !== s.vh || lw !== s.lw) {
      this.setState({ still, vh, lw });
      requestAnimationFrame(() => { this._painted = null; this.measure(); });
    }
  }
  buildRes() {
    const rows = document.getElementById('rs-rows');
    const svg = document.getElementById('rs-svg');
    if (!rows || !svg) return null;
    const W = rows.offsetWidth, H = rows.offsetHeight;
    if (!W || !H) return null;
    const key = W + 'x' + H + ':' + this._phoneLayout.matches + ':' + this.isStill();
    const prev = this._rsLast;
    if (prev && prev.key === key && prev.rows === rows) return prev;
    const off = (el) => {
      let l = 0, t = 0, e = el;
      while (e && e !== rows) { l += e.offsetLeft; t += e.offsetTop; e = e.offsetParent; }
      return { l, t, r: l + el.offsetWidth, b: t + el.offsetHeight };
    };
    const items = [...rows.querySelectorAll('.rv-row')].map((row) => {
      const R = off(row);
      const card = off(row.querySelector('[data-zoom]'));
      const text = off(row.querySelector('.rv-text'));
      const h3 = off(row.querySelector('.rv-text h3'));
      const gx = card.l < text.l ? (card.r + text.l) / 2 : (text.r + card.l) / 2;
      return { top: R.t, bottom: R.b, gx, ny: (h3.t + h3.b) / 2 };
    });
    if (!items.length) return null;
    const f = (n) => Math.round(n * 10) / 10;
    const a = items[0];
    let d = `M${f(W / 2)} -74 C${f(W / 2)} -30 ${f(a.gx)} ${f(a.top - 60)} ${f(a.gx)} ${f(a.top - 10)} L${f(a.gx)} ${f(a.bottom)}`;
    const stacked = this._phoneLayout.matches;
    if (stacked) {
      // phones: every result reads text first, so the wire runs straight down the left edge with a node beside each heading
      const x = 9, z0 = items[items.length - 1];
      items.forEach((it) => { it.gx = x; });
      d = `M${f(W / 2)} -60 C${f(W / 2)} -24 ${f(x)} ${f(a.top - 56)} ${f(x)} ${f(a.top - 8)} L${f(x)} ${f(z0.bottom)}`;
    } else for (let i = 1; i < items.length; i++) {
      const p = items[i - 1], q = items[i], gap = q.top - p.bottom;
      if (i === 1) {
        const x1 = p.gx, y1 = p.bottom, dx = q.gx - p.gx, dy = q.top - p.bottom;
        const P = (nx, ny) => `${f(x1 + nx * dx)} ${f(y1 + ny * dy)}`;
        d += ` C${P(0, 0.52)} ${P(0.3, 0.91)} ${P(0.55, 0.82)}`
           + ` C${P(0.85, 0.72)} ${P(0.85, 0.22)} ${P(0.6, 0.26)}`
           + ` C${P(0.35, 0.3)} ${P(0.42, 0.91)} ${P(1, 1)}`;
      } else {
        d += ` C${f(p.gx)} ${f(p.bottom + gap * 0.6)} ${f(q.gx)} ${f(q.top - gap * 0.6)} ${f(q.gx)} ${f(q.top)}`;
      }
      d += ` L${f(q.gx)} ${f(q.bottom)}`;
    }
    const z = items[items.length - 1];
    let endX = W / 2, endY = H + 58, endR = 8;
    const tail = rows.querySelector('.rv-tail');
    const th = tail ? off(tail.querySelector('.rv-tail-h')) : null;
    if (th) {
      // run down into the testimonials and stop just above their heading
      endY = th.t - 34;
      const gap = endY - z.bottom;
      d += ` C${f(z.gx)} ${f(z.bottom + gap * 0.55)} ${f(W / 2)} ${f(endY - gap * 0.55)} ${f(W / 2)} ${f(endY)}`;
    } else {
      d += ` C${f(z.gx)} ${f(z.bottom + 60)} ${f(W / 2)} ${f(endY - 50)} ${f(W / 2)} ${f(endY)}`;
    }
    svg.setAttribute('viewBox', `0 0 ${f(W)} ${f(H)}`);
    const track = document.getElementById('rs-track') || svg;
    track.setAttribute('viewBox', svg.getAttribute('viewBox'));
    track.querySelector('.rv-bg').setAttribute('d', d);
    const line = svg.querySelector('.rv-line');
    line.setAttribute('d', d);
    const nodes = items.map((it) => [it.gx, it.ny]);
    const g = svg.querySelector('.rv-nodes');
    g.innerHTML = nodes.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="#0C3A2B" stroke="#D4DF35" stroke-width="3"></circle>`).join('')
      + `<circle cx="${f(endX)}" cy="${f(endY)}" r="${endR}" fill="#2E5A48"></circle>`;
    const ys = this.sampleYs(d, 600);
    const parts = this.wireParts(line, d);
    const stem = { top: a.top - 8, bottom: z.bottom, end: endY };
    const v = { key, rows, line, parts, ys, nodes, mobile: stacked, stem, circles: [...g.querySelectorAll('circle')], cur: null, raf: null };
    this._rsLast = v;
    return v;
  }
  // Keep completed stretches of the glowing SVG static. Only the stretch
  // containing the moving tip needs a new dash offset on each frame.
  wireParts(line, d) {
    try { return this.splitWire(line, d); }
    catch {
      // Keep the original SVG on engines unable to measure detached paths.
      line.ownerSVGElement.parentNode.querySelector('.rv-stretches')?.remove();
      line.style.display = '';
      return [{ path: line, start: 0, size: 1 }];
    }
  }
  splitWire(line, d) {
    const svg = line.ownerSVGElement;
    const group = document.createElement('div');
    group.className = 'rv-stretches';
    group.setAttribute('aria-hidden', 'true');
    const parts = [];
    // Bisect the large S-curves exactly at t=0.5. Smaller independent
    // paint bounds keep the glow inexpensive at high device pixel ratios.
    if (line.id === 'rf-line-path') {
      let prev;
      const mid = (a, b) => [(a[0]+b[0])/2, (a[1]+b[1])/2];
      d = d.replace(/[MC][^MC]*/g, command => {
        const xy = command.slice(1).trim().split(/\s+/).map(Number);
        const start = prev;
        prev = xy.slice(-2);
        if (!start || Math.abs(prev[0]-start[0]) < 300) return command;
        const a = xy.slice(0, 2), b = xy.slice(2, 4);
        const p = mid(start,a), q = mid(a,b), r = mid(b,prev);
        const u = mid(p,q), v = mid(q,r);
        return 'C' + [...p,...u,...mid(u,v)].join(' ') + ' C' + [...v,...r,...prev].join(' ') + ' ';
      });
    }
    let point, length = 0;
    for (const command of d.match(/[MLC][^MLC]*/g)) {
      const xy = command.slice(1).trim().split(/\s+/).map(Number);
      if (command[0] !== 'M') {
        const [x, y] = point;
        const straight = command[0] === 'L' && xy[0] === x && xy[1] > y;
        let path, size;
        if (straight) {
          // A narrow composited strip keeps long vertical runs cheap on phones.
          path = document.createElement('div');
          size = xy[1] - y;
          path.className = 'rv-upright';
          Object.assign(path.style, { left: (x - 3.5) + 'px', top: y + 'px', height: size + 'px' });
          group.append(path);
        } else {
          const piece = document.createElementNS(svg.namespaceURI, 'svg');
          path = line.cloneNode(false);
          path.removeAttribute('class');
          path.removeAttribute('id');
          path.removeAttribute('data-wire');
          path.style.display = '';
          path.setAttribute('d', 'M' + x + ' ' + y + ' ' + command);
          size = path.getTotalLength();
          // Limit each curve's paint area to its own control points and glow.
          const xs = [x], ys = [y];
          for (let i = 0; i < xy.length; i += 2) { xs.push(xy[i]); ys.push(xy[i+1]); }
          const l = Math.floor(Math.min(...xs)) - 24, t = Math.floor(Math.min(...ys)) - 24;
          const w = Math.ceil(Math.max(...xs)) - l + 24, h = Math.ceil(Math.max(...ys)) - t + 24;
          piece.setAttribute('viewBox', [l, t, w, h].join(' '));
          Object.assign(piece.style, {position:'absolute', left:l+'px', top:t+'px', width:w+'px', height:h+'px'});
          piece.append(path);
          group.append(piece);
        }
        const native = straight && this._phoneLayout.matches && !this.isStill() &&
          CSS.supports('animation-timeline: view(block 68% 32%)');
        if (native) path.classList.add('rv-follow');
        parts.push({ path, start: length, size, straight, native });
        length += size;
      }
      point = xy.slice(-2);
    }
    const old = svg.parentNode.querySelector('.rv-stretches');
    if (old) old.remove();
    if (!length || parts.some(part => !part.size)) {
      line.style.display = '';
      return [{ path: line, start: 0, size: 1 }];
    }
    line.style.display = 'none';
    // Keep the original nodes on top, and the unfilled track behind the moving wire.
    if (line.id === 'rf-line-path') svg.after(group);
    else svg.before(group);
    for (const part of parts) { part.start /= length; part.size /= length; }
    return parts;
  }
  fillWire(parts, progress) {
    for (const part of parts) {
      if (part.native) continue;
      const filled = Math.min(1, Math.max(0, (progress - part.start) / part.size));
      if (part.filled === filled) continue;
      if (!filled || !part.filled) part.path.style.visibility = filled ? 'visible' : 'hidden';
      if (part.straight) part.path.style.transform = 'scaleY(' + filled + ')';
      else if (filled) part.path.style.strokeDashoffset = String(1 - filled);
      part.filled = filled;
    }
  }
  animateRes(v, still) {
    const direct = v.mobile || still || v.outside;
    if (direct) {
      if (v.raf) cancelAnimationFrame(v.raf);
      v.raf = null;
      v.cur = v.target;
    }
    if (v.raf || (v.drawn === v.cur && v.cur === v.target)) return;
    const paint = () => {
      this.fillWire(v.parts, v.cur);
      const y = v.ys[Math.round(v.cur * (v.ys.length - 1))];
      v.nodes.forEach(([, ny], i) => {
        const on = y >= ny - 2;
        const c = v.circles[i];
        if (c._lit === on) return;
        c._lit = on;
        c.setAttribute('fill', on ? '#D4DF35' : '#0C3A2B');
        c.style.filter = on ? 'drop-shadow(0 0 8px rgba(212,223,53,0.8))' : 'none';
      });
      const lit = v.cur >= 0.995;
      if (lit !== v.endLit) {
        v.circles[v.circles.length - 1].setAttribute('fill', lit ? '#D4DF35' : '#2E5A48');
        v.endLit = lit;
      }
      v.drawn = v.cur;
    };
    if (v.drawn !== v.cur) paint();
    if (v.cur === v.target) return;
    let last = performance.now();
    const tick = (now) => {
      // Same easing at 60 Hz, independent of dropped frames or refresh rate.
      const elapsed = Math.max(0, Math.min(now - last, 80));
      last = now;
      v.cur += (v.target - v.cur) * (1 - Math.pow(0.93, elapsed * 0.06));
      if (Math.abs(v.target - v.cur) < 0.0004) v.cur = v.target;
      paint();
      v.raf = v.cur !== v.target ? requestAnimationFrame(tick) : null;
    };
    v.raf = requestAnimationFrame(tick);
  }
  paintWords(p) {
    p = Math.round(p * 1000) / 1000;
    if (p === this._painted) return;
    const spans = document.querySelectorAll('#rf-statement span');
    if (!spans.length) return;
    this._painted = p;
    const head = p * (spans.length + 1.5);
    spans.forEach((el, i) => {
      const t = Math.max(0, Math.min(1, head - i - 0.5));
      const c = (a, b) => Math.round(a + (b - a) * t);
      const col = 'rgb(' + c(200, 12) + ', ' + c(210, 42) + ', ' + c(204, 31) + ')';
      if (el.style.color !== col) el.style.color = col;
    });
  }
  renderVals() {
    const s = this.state || {};
    const still = s.still !== false;
    const vh = s.vh || 800;
    const text = "We run Amazon ads so good that our very first brand hit record-high profit. Now we're taking on 4 more brands.";
    const lw = s.lw || 1280;
    const gap = still && vh > 2400 ? 140 : Math.round(Math.min(420, Math.max(300, vh * 0.45)));
    const tops = [0, 1, 2, 3, 4, 5, 6].map((i) => 100 + i * gap);
    const last = tops[6];
    const endTop = last + Math.max(90, Math.round(gap * 0.4));
    const X = [700, 300, 700, 300, 700, 300, 700];
    const sx = (x) => Math.round(x * lw / 10) / 100;
    const P = (x, y) => sx(x) + ' ' + Math.round(y);
    let d = 'M' + P(500, -44) + ' C' + P(500, 35) + ' ' + P(700, tops[0] - 65) + ' ' + P(700, tops[0]);
    for (let i = 0; i < 6; i++) {
      const x1 = X[i], y1 = tops[i], x2 = X[i + 1], y2 = tops[i + 1], dy = y2 - y1;
      if (i === 1) {
        d += ' C' + P(300, y1 + 0.52 * dy) + ' ' + P(400, y1 + 0.95 * dy) + ' ' + P(520, y1 + 0.85 * dy)
          + ' C' + P(680, y1 + 0.72 * dy) + ' ' + P(690, y1 + 0.18 * dy) + ' ' + P(560, y1 + 0.22 * dy)
          + ' C' + P(430, y1 + 0.26 * dy) + ' ' + P(460, y1 + 0.95 * dy) + ' ' + P(700, y2);
      } else if (i === 2) {
        d += ' C' + P(820, y1 + 0.08 * dy) + ' ' + P(820, y1 + 0.6 * dy) + ' ' + P(600, y1 + 0.68 * dy)
          + ' C' + P(420, y1 + 0.75 * dy) + ' ' + P(300, y1 + 0.52 * dy) + ' ' + P(300, y2);
      } else {
        d += ' C' + P(x1, y1 + 0.5 * dy) + ' ' + P(x2, y2 - 0.5 * dy) + ' ' + P(x2, y2);
      }
    }
    d += ' C' + P(700, last + (endTop - last) * 0.8) + ' ' + P(600, endTop) + ' ' + P(500, endTop);
    const lineD = d;
    const stepsH = endTop + 20;
    const list = text.split(' ');
    const p = still ? 1 : 0;
    const head = p * (list.length + 1.5);
    const mix = (t) => {
      const c = (a, b) => Math.round(a + (b - a) * t);
      return 'rgb(' + c(200, 12) + ', ' + c(210, 42) + ', ' + c(204, 31) + ')';
    };
    return {
      words: list.map((w, i) => ({ w, color: mix(Math.max(0, Math.min(1, head - i - 0.5))) })),
      lineD,
      lineBox: '0 0 ' + lw + ' ' + stepsH,
      stepsH, endTop,
      t0: tops[0], t1: tops[1], t2: tops[2], t3: tops[3], t4: tops[4], t5: tops[5], t6: tops[6],
      pinWrapH: still ? 'auto' : (lw < 700 ? Math.round(vh * 1.4) : vh + Math.round(vh * 0.9)) + 'px',
      pinPos: still ? 'relative' : 'sticky',
      pinTop: still || lw >= 700 ? '0px' : Math.round(vh * 0.12) + 'px',
      pinMinH: still ? '0px' : (lw < 700 ? Math.round(vh * 0.76) : vh) + 'px'
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="https://calendly.com/"]').forEach(a => a.href = tracked(a.href));
  const page = new Component();
  page.setState({});
  page.componentDidMount();
  if (document.body.hasAttribute('data-open-breakdown')) document.querySelector('a[data-breakdown]').click();
  else if (query.get('call') === '1') document.querySelector('header a[href^="https://calendly.com/"]').click();
});
