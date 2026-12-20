/* malayakumarswain.com — page behaviour.
   Libraries (all self-hosted in /assets/vendor): GSAP 3.15 + ScrollTrigger + SplitText, Lenis 1.3,
   Mouse Follower 1.2 (MIT), OGL 1.0 (Unlicense, loaded only near the contact section). */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const EMAIL = 'Swain.malayaku@gmail.com';
  const INDIC = '"Tiro Devanagari Hindi","Noto Serif Oriya","Noto Serif Bengali","Noto Serif Tamil","Noto Serif Telugu","Noto Serif Kannada","Noto Serif Malayalam","Noto Serif Gujarati","Noto Serif Gurmukhi"';
  const live = $('#liveMsg');
  const say = (msg) => { if (live) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); } };

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- motion switch (WCAG 2.2.2: one visible control pauses everything that moves on its own) ---------- */
  const stored = localStorage.getItem('motion');
  let motionOn = stored ? stored === 'on' : !reduce;
  const motionBtn = $('#motionBtn');
  const motionHooks = [];
  const onMotion = (fn) => motionHooks.push(fn);
  const setMotion = (on, save) => {
    motionOn = on;
    root.classList.toggle('motion-off', !on);
    if (motionBtn) motionBtn.setAttribute('aria-pressed', String(!on));
    if (save) { localStorage.setItem('motion', on ? 'on' : 'off'); say(on ? 'Motion on' : 'Motion paused'); }
    motionHooks.forEach((fn) => fn(on));
  };
  if (motionBtn) motionBtn.addEventListener('click', () => setMotion(!motionOn, true));
  setMotion(motionOn, false);

  /* ---------- theme, with a circular reveal using the native View Transitions API ---------- */
  const themeBtn = $('#themeBtn');
  let glyphColors = null;
  const applyTheme = (t) => { root.setAttribute('data-theme', t); localStorage.setItem('theme', t); glyphColors = null; };
  themeBtn.addEventListener('click', () => {
    const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    if (!document.startViewTransition || !motionOn) { applyTheme(t); return; }
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('vt-theme');
    const vt = document.startViewTransition(() => applyTheme(t));
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    vt.finished.finally(() => root.classList.remove('vt-theme'));
  });

  /* ---------- nav state + scroll progress ---------- */
  const nav = $('#nav'), progress = $('#progress');
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
    const h = root.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
  };
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  const toggle = $('#navToggle'), links = $('#navLinks');
  toggle.addEventListener('click', () => { const open = links.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); });
  $$('a', links).forEach((a) => a.addEventListener('click', () => { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }));

  /* ---------- résumé dropdown ---------- */
  const rezDd = $('#rezDd'), rezToggle = $('#rezToggle');
  if (rezToggle) {
    const close = () => { rezDd.classList.remove('open'); rezToggle.setAttribute('aria-expanded', 'false'); };
    rezToggle.addEventListener('click', (e) => { e.stopPropagation(); const open = rezDd.classList.toggle('open'); rezToggle.setAttribute('aria-expanded', String(open)); });
    document.addEventListener('click', (e) => { if (!rezDd.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    $$('.rez-menu a', rezDd).forEach((a) => a.addEventListener('click', close));
  }

  /* ---------- copy email ---------- */
  const copyEmail = async (btn) => {
    let ok = true;
    try { await navigator.clipboard.writeText(EMAIL); } catch { ok = false; }
    say(ok ? 'Email address copied' : 'Email: ' + EMAIL);
    if (btn) {
      const lbl = $('.lbl', btn) || btn;
      const old = lbl.textContent;
      lbl.textContent = ok ? 'Copied' : EMAIL;
      btn.classList.add('ok');
      setTimeout(() => { lbl.textContent = old; btn.classList.remove('ok'); }, 1800);
    }
  };
  $$('[data-copy-email]').forEach((b) => b.addEventListener('click', () => copyEmail(b)));

  /* ---------- hero: pointer position (gradient + glyph parallax) ---------- */
  const hero = $('#top');
  let mx = 0.5, my = 0.5;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height;
    root.style.setProperty('--mx', (mx * 100) + '%');
    root.style.setProperty('--my', (my * 100) + '%');
  });
  let heroVisible = true;

  /* ---------- hero: my name in Indian languages ---------- */
  const NAMES = [
    ['English', 'Malaya Kumar Swain', 'en'],
    ['हिन्दी', 'मलय कुमार स्वाईं', 'hi'],
    ['ଓଡ଼ିଆ', 'ମଳୟ କୁମାର ସ୍ୱାଇଁ', 'or'],
    ['বাংলা', 'মলয় কুমার স্বাইন', 'bn'],
    ['অসমীয়া', 'মলয় কুমাৰ স্বাইন', 'as'],
    ['தமிழ்', 'மலய குமார் ஸ்வைன்', 'ta'],
    ['తెలుగు', 'మలయ కుమార్ స్వైన్', 'te'],
    ['ಕನ್ನಡ', 'ಮಲಯ ಕುಮಾರ್ ಸ್ವೈನ್', 'kn'],
    ['മലയാളം', 'മലയ കുമാർ സ്വൈൻ', 'ml'],
    ['ગુજરાતી', 'મલય કુમાર સ્વૈન', 'gu'],
    ['ਪੰਜਾਬੀ', 'ਮਲਯ ਕੁਮਾਰ ਸਵੈਨ', 'pa'],
  ];
  const nameText = $('#nameText');
  const stage = nameText.parentElement;
  const row = $('#langRow');
  let cur = 0, busy = false, timer = null;

  NAMES.forEach(([label, , lang], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.lang = lang;
    b.setAttribute('aria-pressed', String(i === 0));
    if (i === 0) b.classList.add('on');
    b.addEventListener('click', () => go(i, true));
    row.appendChild(b);
  });

  const fit = () => {
    nameText.style.fontSize = '';
    const avail = stage.clientWidth, w = nameText.scrollWidth;
    if (avail > 0 && w > avail) nameText.style.fontSize = (parseFloat(getComputedStyle(nameText).fontSize) * avail / w * 0.97) + 'px';
  };
  const setName = (i) => {
    const [, text, lang] = NAMES[i];
    nameText.textContent = text; nameText.lang = lang;
    nameText.classList.toggle('indic', i > 0);
    fit();
    [...row.children].forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); });
    if (row.scrollWidth > row.clientWidth) { const b = row.children[i]; row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: motionOn ? 'smooth' : 'auto' }); }
    cur = i;
  };
  const fontReady = (i) => {
    if (i === 0 || !document.fonts) return Promise.resolve();
    return Promise.race([
      document.fonts.load('600 48px ' + INDIC, NAMES[i][1]).catch(() => {}),
      new Promise((r) => setTimeout(r, 1200)),
    ]);
  };
  const schedule = (ms) => {
    clearTimeout(timer);
    if (!motionOn) return;
    timer = setTimeout(() => {
      if (!heroVisible || document.hidden) return schedule(1200);
      go((cur + 1) % NAMES.length, false);
    }, ms);
  };
  async function go(i, byUser) {
    if (busy) return;
    if (i === cur) { schedule(6000); return; }
    busy = true; clearTimeout(timer);
    await fontReady(i);
    if (window.gsap && motionOn) {
      await gsap.to(nameText, { opacity: 0, yPercent: -28, filter: 'blur(10px)', duration: 0.3, ease: 'power2.in' });
      setName(i);
      await gsap.fromTo(nameText, { opacity: 0, yPercent: 28, filter: 'blur(10px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out' });
    } else {
      setName(i);
    }
    busy = false;
    schedule(byUser ? 6000 : (i === 0 ? 3600 : 1800));
  }
  window.addEventListener('resize', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
  onMotion((on) => {
    if (on) schedule(2500);
    else { clearTimeout(timer); if (cur !== 0 && !busy) setName(0); }
  });

  /* ---------- hero: drifting letters from Indian scripts ---------- */
  const cv = $('#glyphs');
  const ctx = cv.getContext('2d');
  const CHARS = Array.from('अकमनशଅକମନଶঅকমনஅகமநఅకమనಅಕಮನഅകമനઅકમનਅਕਮਨ');
  let W = 0, H = 0, parts = [], raf = 0;
  const sizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(64, Math.max(22, W * H / 17000)));
    parts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, z: 0.25 + Math.random() * 0.75,
      c: CHARS[(Math.random() * CHARS.length) | 0], s: 14 + Math.random() * 26,
      v: 0.1 + Math.random() * 0.25, a: Math.random() * Math.PI * 2, gold: Math.random() < 0.55,
    }));
  };
  const drawGlyphs = (move) => {
    if (!glyphColors) {
      const cs = getComputedStyle(root);
      glyphColors = { g: cs.getPropertyValue('--gold-soft').trim(), b: cs.getPropertyValue('--azure').trim(), k: root.getAttribute('data-theme') === 'light' ? 0.55 : 1 };
    }
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      if (move) { p.y -= p.v * p.z; p.a += 0.005; if (p.y < -40) { p.y = H + 40; p.x = Math.random() * W; } }
      const px = p.x + (mx - 0.5) * 36 * p.z + Math.sin(p.a) * 8;
      const py = p.y + (my - 0.5) * 24 * p.z;
      ctx.globalAlpha = (0.025 + 0.09 * p.z) * glyphColors.k;
      ctx.fillStyle = p.gold ? glyphColors.g : glyphColors.b;
      ctx.font = '600 ' + Math.round(p.s * p.z + 10) + 'px ' + INDIC;
      ctx.fillText(p.c, px, py);
    }
  };
  const startGlyphs = () => {
    if (!motionOn) { drawGlyphs(false); return; }
    if (raf) return;
    const loop = () => {
      if (!heroVisible || document.hidden || !motionOn) { raf = 0; return; }
      drawGlyphs(true); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  sizeCanvas();
  if (document.fonts) document.fonts.load('600 32px ' + INDIC, CHARS.join('')).then(() => drawGlyphs(false)).catch(() => {});
  window.addEventListener('resize', () => { sizeCanvas(); drawGlyphs(false); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && heroVisible) startGlyphs(); });
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; if (heroVisible) startGlyphs(); }).observe(hero);
  onMotion(() => startGlyphs());
  startGlyphs();

  /* ---------- AI pulse news line (data/news.json is refreshed every 6 hours by a GitHub Action) ---------- */
  (async () => {
    const box = $('#pulse'), track = $('#pulseTrack');
    if (!box || !track) return;
    try {
      const r = await fetch('/data/news.json', { cache: 'no-cache' });
      if (!r.ok) return;
      const d = await r.json();
      const ageH = (Date.now() - new Date(d.updated).getTime()) / 36e5;
      if (!Array.isArray(d.items) || !d.items.length || !(ageH < 24 * 14)) return; // hide stale data
      const mk = (it, copy) => {
        const li = document.createElement('li');
        if (copy) li.setAttribute('aria-hidden', 'true');
        const s = document.createElement('span');
        s.className = 'src k-' + (it.kind || 'lab');
        s.textContent = it.source;
        li.append(s, document.createTextNode(' ' + it.title));
        return li;
      };
      d.items.forEach((it) => track.append(mk(it, false)));
      d.items.forEach((it) => track.append(mk(it, true)));
      $('#pulseAge').textContent = ageH < 1 ? 'updated within the hour' : ageH < 48 ? `updated ${Math.round(ageH)} h ago` : `updated ${Math.round(ageH / 24)} days ago`;
      box.hidden = false;
      track.style.setProperty('--dur', Math.max(40, Math.round(track.scrollWidth / 2 / 42)) + 's');
    } catch { /* leave the line hidden */ }
  })();

  /* ---------- count-up metrics ---------- */
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const runCount = (el) => {
    const to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || '0', 10), dur = 1600; let start;
    const step = (ts) => { if (!start) start = ts; const p = Math.min((ts - start) / dur, 1); const v = to * easeOut(p); el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString(); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (motionOn) {
    const cio = new IntersectionObserver((entries) => { entries.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } }); }, { threshold: 0.5 });
    $$('.count').forEach((el) => { el.textContent = '0'; cio.observe(el); });
  }

  /* ---------- cursor spotlight on cards ---------- */
  $$('.case, .cred-box, .skill-card, .testi, .principle, .os-card, .now-card').forEach((c) => {
    c.classList.add('spot');
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--x', (e.clientX - r.left) + 'px');
      c.style.setProperty('--y', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- open source: badges fall back quietly, GitHub heatmap loads when near ---------- */
  $$('img.badge').forEach((img) => {
    const drop = () => img.remove();
    if (img.complete && img.naturalWidth === 0) drop(); else img.addEventListener('error', drop);
  });
  const heat = $('#heatmap');
  if (heat) {
    new IntersectionObserver(async ([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const total = $('.hm-total', heat);
      try {
        const r = await fetch('https://github-contributions-api.jogruber.de/v4/Malaya-kumar-swain?y=last');
        if (!r.ok) throw new Error(String(r.status));
        const d = await r.json();
        const days = d.contributions || [];
        const grid = $('.hm-grid', heat);
        const frag = document.createDocumentFragment();
        const pad = days.length ? new Date(days[0].date + 'T00:00:00Z').getUTCDay() : 0;
        for (let i = 0; i < pad; i++) { const c = document.createElement('i'); c.className = 'pad'; frag.append(c); }
        days.forEach((x) => { const c = document.createElement('i'); c.dataset.l = x.level; c.title = `${x.count} contribution${x.count === 1 ? '' : 's'} on ${x.date}`; frag.append(c); });
        grid.append(frag);
        const n = d.total && (d.total.lastYear ?? Object.values(d.total)[0]);
        total.textContent = `${n} contributions in the last year`;
        heat.classList.add('ready');
        if (window.gsap && motionOn) gsap.from($$('i:not(.pad)', grid), { opacity: 0, scale: 0.4, duration: 0.5, stagger: { each: 0.0025, from: 'start' }, ease: 'power2.out' });
      } catch {
        total.textContent = 'Live activity is unavailable right now';
      }
    }, { rootMargin: '300px' }).observe(heat);
  }

  /* ---------- command menu (Ctrl+K / ⌘K) ---------- */
  const dlg = $('#cmdk'), input = $('#cmdkInput'), list = $('#cmdkList');
  let goTo = (id) => { const t = $(id); if (t) t.scrollIntoView(); };
  const openLink = (href, opts = {}) => {
    const a = document.createElement('a'); a.href = href;
    if (opts.dl) a.download = ''; if (opts.ext) { a.target = '_blank'; a.rel = 'noopener'; }
    document.body.append(a); a.click(); a.remove();
  };
  const EN_LANG = ['English', 'Hindi', 'Odia', 'Bengali', 'Assamese', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Gujarati', 'Punjabi'];
  const ACTIONS = [
    ...[['Approach', '#philosophy'], ['Now', '#now'], ['Selected work', '#work'], ['Career', '#career'], ['Expertise', '#expertise'], ['Credentials', '#credentials'], ['Open source', '#opensource'], ['Writing', '#writing'], ['Endorsements', '#endorsements'], ['Contact', '#contact']]
      .map(([t, id]) => ({ g: 'Go to', t, run: () => goTo(id) })),
    { g: 'Contact', t: 'Copy email address', run: () => copyEmail(null) },
    { g: 'Contact', t: 'Write an email', run: () => openLink('mailto:' + EMAIL) },
    { g: 'Contact', t: 'Open LinkedIn profile', run: () => openLink('https://www.linkedin.com/in/malayakumarswain', { ext: true }) },
    { g: 'Contact', t: 'Open GitHub profile', run: () => openLink('https://github.com/Malaya-kumar-swain', { ext: true }) },
    { g: 'Download', t: 'Résumé (PDF)', run: () => openLink('/assets/Malaya_Kumar_Swain_Resume.pdf', { dl: true }) },
    { g: 'Download', t: 'Résumé (Word)', run: () => openLink('/assets/Malaya_Kumar_Swain_Resume.docx', { dl: true }) },
    { g: 'Download', t: 'One-page profile (PDF)', run: () => openLink('/assets/Malaya_Kumar_Swain_Profile.pdf', { dl: true }) },
    { g: 'Settings', t: 'Switch light or dark theme', run: () => themeBtn.click() },
    { g: 'Settings', t: 'Pause or play motion', run: () => motionBtn && motionBtn.click() },
    ...NAMES.map(([label, text], i) => ({ g: 'My name in…', t: i === 0 ? `English · ${text}` : `${EN_LANG[i]} · ${label} · ${text}`, run: () => { goTo('#top'); go(i, true); } })),
  ];
  let shown = [], active = 0;
  const render = () => {
    const q = input.value.trim().toLowerCase();
    shown = ACTIONS.filter((a) => !q || (a.g + ' ' + a.t).toLowerCase().includes(q));
    active = Math.min(active, Math.max(shown.length - 1, 0));
    list.innerHTML = '';
    let lastG = '';
    shown.forEach((a, i) => {
      if (a.g !== lastG) { const h = document.createElement('li'); h.className = 'grp'; h.setAttribute('role', 'presentation'); h.textContent = a.g; list.append(h); lastG = a.g; }
      const li = document.createElement('li');
      li.id = 'cmdk-o' + i; li.setAttribute('role', 'option'); li.textContent = a.t;
      li.setAttribute('aria-selected', String(i === active));
      li.addEventListener('pointermove', () => { if (active !== i) { active = i; mark(); } });
      li.addEventListener('click', () => run(i));
      list.append(li);
    });
    if (!shown.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Nothing matches'; list.append(li); }
    mark();
  };
  const mark = () => {
    $$('[role="option"]', list).forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    const el = $('#cmdk-o' + active);
    input.setAttribute('aria-activedescendant', el ? el.id : '');
    if (el) el.scrollIntoView({ block: 'nearest' });
  };
  const run = (i) => { const a = shown[i]; if (!a) return; dlg.close(); setTimeout(a.run, 30); };
  const openCmdk = () => { if (dlg.open) return; input.value = ''; active = 0; render(); dlg.showModal(); input.focus(); };
  if (dlg) {
    $$('[data-cmdk]').forEach((b) => b.addEventListener('click', openCmdk));
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : openCmdk(); }
    });
    input.addEventListener('input', () => { active = 0; render(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % Math.max(shown.length, 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + shown.length) % Math.max(shown.length, 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(active); }
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- everything below uses the libraries (loaded with defer, so ready by DOMContentLoaded) ---------- */
  window.addEventListener('DOMContentLoaded', () => {
    const gsap = window.gsap;

    /* smooth scrolling (skipped for reduced-motion users); anchor jumps move keyboard focus to the target */
    let lenis = null;
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
      if (gsap && window.ScrollTrigger) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const r = (t) => { lenis.raf(t); requestAnimationFrame(r); }; requestAnimationFrame(r);
      }
    }
    goTo = (id) => {
      const t = $(id); if (!t) return;
      const done = () => {
        if (id !== '#top') { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
        history.replaceState(null, '', id === '#top' ? location.pathname + location.search : id);
      };
      if (lenis && motionOn) lenis.scrollTo(t, { offset: id === '#top' ? 0 : -84, duration: 1.2, onComplete: done });
      else { t.scrollIntoView({ behavior: 'auto' }); done(); }
    };
    if (location.hash.length > 1 && $(location.hash)) {
      const id = location.hash;
      const jump = () => { const y = $(id).getBoundingClientRect().top + window.scrollY - 84; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); };
      requestAnimationFrame(jump);
      if (document.fonts) document.fonts.ready.then(() => setTimeout(jump, 60));
    }
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2 || !$(id)) return;
      e.preventDefault(); goTo(id);
    }));

    /* custom cursor ring (mouse only) */
    if (gsap && window.MouseFollower && finePointer && !reduce) {
      try {
        MouseFollower.registerGSAP(gsap);
        new MouseFollower({ speed: 0.5, ease: 'expo.out', skewing: 0, stateDetection: { '-pointer': 'a, button, [role="option"], summary', '-hidden': 'input, textarea' } });
        root.classList.add('has-cursor');
      } catch { /* keep the normal cursor */ }
    }

    initAurora();

    const animate = gsap && motionOn && !reduce;
    if (!animate) { schedule(3600); return; }
    root.classList.add('anim');
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);

    /* hero entrance: the name, intro text and photo stay visible from the first paint (fast LCP) */
    const intro = gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 }, onComplete: () => schedule(3000) });
    intro.from('.hero .status', { y: 12, opacity: 0 })
      .from('#langRow button', { y: 8, opacity: 0, stagger: 0.03, duration: 0.5 }, 0.1)
      .from('.hero .role, .hero-cta > *, .proof li', { y: 14, opacity: 0, stagger: 0.05 }, 0.2)
      .from('.portrait img', { scale: 1.1, duration: 1.6 }, 0)
      .from('.float-badge', { scale: 0.7, opacity: 0, stagger: 0.12, ease: 'back.out(1.8)', duration: 0.7 }, 0.4);
    const floats = [
      gsap.to('.badge-tl', { y: -10, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
      gsap.to('.badge-br', { y: 10, duration: 3.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 0.5 }),
    ];
    onMotion((on) => floats.forEach((t) => (on ? t.resume() : t.pause())));

    if (!window.ScrollTrigger) return;

    /* section headings rise word by word */
    if (window.SplitText) {
      $$('.sec-head h2').forEach((h) => {
        SplitText.create(h, {
          type: 'words,lines', mask: 'lines', autoSplit: true, aria: 'auto',
          onSplit: (self) => gsap.from(self.words, { yPercent: 110, duration: 1, stagger: 0.035, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }),
        });
      });
    }

    /* blocks fade up as they enter */
    gsap.utils.toArray('.reveal').forEach((el) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* architecture diagrams draw themselves */
    $$('.case-visual svg').forEach((svg) => {
      const lines = $$('path.dg-line', svg);
      lines.forEach((p) => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
      gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 82%', once: true } })
        .from($$('rect', svg), { opacity: 0, scale: 0.9, transformOrigin: '50% 50%', stagger: 0.06, duration: 0.6, ease: 'back.out(1.6)' })
        .to(lines, { strokeDashoffset: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out' }, '-=0.45')
        .from($$('path.dg-flow', svg), { opacity: 0, duration: 0.4, stagger: 0.05 }, '<')
        .from($$('text', svg), { opacity: 0, duration: 0.4, stagger: 0.02 }, '-=0.6');
    });

    /* career line fills as you scroll */
    const tl = $('.timeline');
    if (tl) {
      gsap.to($('.tl-fill', tl), { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 65%', scrub: 0.6 } });
      $$('.job', tl).forEach((j) => ScrollTrigger.create({ trigger: j, start: 'top 68%', onEnter: () => j.classList.add('lit'), onLeaveBack: () => j.classList.remove('lit') }));
    }

    /* portrait parallax */
    gsap.to('.portrait img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* magnetic buttons (mouse only) */
    if (finePointer) {
      $$('.hero-cta .btn, .contact-cta .btn').forEach((b) => {
        const xTo = gsap.quickTo(b, 'x', { duration: 0.45, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: 0.45, ease: 'power3' });
        b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.22); yTo((e.clientY - r.top - r.height / 2) * 0.3); });
        b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
    }

    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  });

  /* ---------- a quiet WebGL aurora behind the contact section (OGL, loaded only when near) ---------- */
  function initAurora() {
    const host = $('#aurora');
    if (!host || reduce) return;
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
    new IntersectionObserver(async ([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      let OGL;
      try { OGL = await import('/assets/vendor/ogl.mjs'); } catch { return; }
      const { Renderer, Program, Mesh, Triangle } = OGL;
      const renderer = new Renderer({ alpha: true, premultipliedAlpha: false, dpr: Math.min(window.devicePixelRatio || 1, 1.5) });
      const gl = renderer.gl;
      gl.clearColor(0, 0, 0, 0);
      host.appendChild(gl.canvas);
      const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
      const program = new Program(gl, {
        vertex: `attribute vec2 uv; attribute vec2 position; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`,
        fragment: `precision highp float;
          uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform float uAlpha; varying vec2 vUv;
          void main(){
            vec2 uv = vUv; float t = uTime * 0.08;
            float w1 = sin(uv.x * 3.2 + t * 2.0 + sin(uv.y * 2.0 + t) * 1.5);
            float w2 = sin(uv.x * 5.0 - t * 1.4 + cos(uv.y * 3.0 - t * 1.2) * 1.2);
            float d1 = abs(uv.y - 0.58 - 0.12 * w1 - 0.05 * w2);
            float d2 = abs(uv.y - 0.40 + 0.10 * w2 - 0.04 * w1);
            float band = smoothstep(0.32, 0.0, d1) * 0.9 + smoothstep(0.26, 0.0, d2) * 0.6;
            vec3 col = mix(uC1, uC2, smoothstep(0.1, 0.9, uv.x + 0.18 * w2));
            float fade = smoothstep(0.0, 0.3, uv.x) * smoothstep(1.0, 0.7, uv.x);
            gl_FragColor = vec4(col, band * fade * uAlpha);
          }`,
        uniforms: { uTime: { value: 0 }, uC1: { value: hex('#c9a961') }, uC2: { value: hex('#6fa8dc') }, uAlpha: { value: 0.32 } },
        transparent: true,
      });
      const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
      const size = () => renderer.setSize(host.clientWidth, host.clientHeight);
      new ResizeObserver(size).observe(host); size();
      let visible = true, rafA = 0, t0 = performance.now();
      const frame = () => {
        program.uniforms.uAlpha.value = root.getAttribute('data-theme') === 'light' ? 0.22 : 0.32;
        program.uniforms.uTime.value = (performance.now() - t0) / 1000;
        renderer.render({ scene: mesh });
      };
      const loop = () => { if (!visible || !motionOn || document.hidden) { rafA = 0; return; } frame(); rafA = requestAnimationFrame(loop); };
      const kick = () => { frame(); if (!rafA && visible && motionOn) rafA = requestAnimationFrame(loop); };
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }).observe(host);
      document.addEventListener('visibilitychange', kick);
      onMotion(kick);
      host.classList.add('on');
      kick();
    }, { rootMargin: '400px' }).observe(host);
  }
})();
