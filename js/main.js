/* HiighPhill photography: DesignUp-inspired pinned story. Plain JS, no libraries, no GSAP.
   Pinned story = globe opening + Highways hero with the particle slogan (pos -1..0 opening, 0..1 hero).
   The slogan assembles from particles, then cross-fades to crisp vector text that holds while you scroll,
   then dissolves back into particles and scatters. Selected Work has its own pinned 3D card stage. */
(function () {
  const root = document.documentElement;
  const motion = root.classList.contains('motion');
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const S = window.STORY = { pos: 0, motion, hooks: {}, t: 0 };
  S.geo = fetch('js/geo.json').then(r => r.json()).catch(() => null);
  if (!motion) return;

  const story = $('#story'), hero = $('.s-hero');
  hero.classList.add('on'); hero.style.opacity = 1;
  const counter = $('.counter'), cNum = $('.c-num'), cRail = $('.c-rail i'), cName = $('.c-name');
  const chapters = [story, ...$$('.more > section[data-name]')];
  story.dataset.name = 'Home';
  $('.c-tot').textContent = String(chapters.length).padStart(2, '0');
  const workRun = $('.work-run'), fx = $('.work-stage .edge-fx'), fxBars = $$('.work-stage .edge-fx b');
  const heroPhoto = $('.hero-photo'), cue = $('.cue');
  const cards = $$('.card'), ring = $('.ring');
  let W = innerWidth, H = innerHeight, phone = W < 769;

  /* ---------- loader: real asset progress ---------- */
  const loader = $('#loader'), bar = $('.ld-bar i'), pct = $('.ld-pct span');
  const jobs = [document.fonts.load('700 64px "Bricolage Grotesque"'), document.fonts.load('italic 500 20px "Cormorant Garamond"'), S.geo]
    .concat($$('img', story).map(im => im.complete ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })));
  let done = 0, shown = 0, finished = false; const t0 = performance.now();
  jobs.forEach(p => Promise.resolve(p).catch(() => {}).then(() => { done++; }));
  (function tick() {
    const target = done / jobs.length * Math.min(1, (performance.now() - t0) / 1100);
    shown += (target - shown) * 0.12; if (target >= 1 && shown > .995) shown = 1;
    bar.style.transform = `scaleX(${shown})`; pct.textContent = Math.round(shown * 100);
    if (shown >= 1 && !finished) { finished = true; setTimeout(lift, 220); return; }
    requestAnimationFrame(tick);
  })();
  setTimeout(() => { if (!finished) { finished = true; lift(); } }, 9000);
  function lift() {
    pct.textContent = 100; bar.style.transform = 'scaleX(1)';
    loader.classList.add('done');
    setTimeout(() => { root.classList.remove('loading'); }, 300);
    setTimeout(() => loader.classList.add('gone'), 1300);
  }

  /* ---------- particle slogan ---------- */
  const pc = $('.pt'), px = pc.getContext('2d');
  const SLOGAN = $('.slogan').textContent.trim();
  let P = null, dpr = 1, TXT = null;
  // slogan timing on the hero (lt = 0..1 of the hero hold): crisp from assembly until BREAK0, scattered by BREAK1
  const BREAK0 = 0.5, BREAK1 = 0.9;
  function buildParticles() {
    dpr = Math.min(2, devicePixelRatio || 1);
    pc.width = Math.round(W * dpr); pc.height = Math.round(H * dpr);
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const o = off.getContext('2d');
    const fs = phone ? Math.min(W * 0.118, 52) : Math.max(64, Math.min(104, W * 0.062));
    const maxW = phone ? W - 40 : Math.min(W * 0.62, 1000);
    o.font = `700 ${fs}px "Bricolage Grotesque"`; o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
    if ('letterSpacing' in o) o.letterSpacing = `${-0.04 * fs}px`;
    const words = SLOGAN.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (o.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    lines.push(cur);
    const lh = fs * 1.02, x0 = phone ? 20 : Math.max(48, W * 0.055);
    const yEnd = phone ? H * 0.80 : H * 0.84;
    lines.forEach((l, i) => o.fillText(l, x0, yEnd - (lines.length - 1 - i) * lh));
    TXT = { lines, x0, yEnd, lh, fs };
    const wMax = Math.max(...lines.map(l => o.measureText(l).width));
    S.sloganBox = [x0, yEnd - lines.length * lh, x0 + wMax, yEnd + fs * .2];
    const step = phone ? 2.4 : 2.8, d = o.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
      if (d[((y | 0) * W + (x | 0)) * 4 + 3] > 140) pts.push(x, y);
    }
    const n = pts.length / 2;
    P = { n, hx: new Float32Array(n), hy: new Float32Array(n), dx: new Float32Array(n), dy: new Float32Array(n), sx: new Float32Array(n), sy: new Float32Array(n), r: new Float32Array(n), c: new Uint8Array(n), size: phone ? 2.1 : 2.4 };
    for (let i = 0; i < n; i++) {
      const hx = pts[i * 2], hy = pts[i * 2 + 1], a = Math.random() * Math.PI * 2, rr = Math.random();
      P.hx[i] = hx; P.hy[i] = hy; P.r[i] = rr;
      // break-apart direction: mostly up and out from the text, with spread
      const ang = -Math.PI / 2 + (Math.random() - .5) * 2.4 + (hx / W - .5) * .8;
      const sp = (0.35 + rr * 0.9) * H;
      P.dx[i] = Math.cos(ang) * sp; P.dy[i] = Math.sin(ang) * sp;
      P.sx[i] = Math.cos(a) * (W * (.3 + Math.random() * .6)); P.sy[i] = Math.sin(a) * (H * (.3 + Math.random() * .6));
      P.c[i] = rr < .70 ? 0 : rr < .84 ? 1 : rr < .93 ? 2 : 3;
    }
  }
  const PCOL = ['255,255,255', '224,40,125', '255,106,43', '150,90,255'];
  function drawParticles(lt, op, now) {
    if (!P) return;
    px.setTransform(dpr, 0, 0, dpr, 0, 0); px.clearRect(0, 0, W, H);
    if (op <= 0) return;
    const it = S.introStart ? cl((now - S.introStart) / 1100) : 0;
    const ie = 1 - Math.pow(1 - it, 3);
    const b = ss(BREAK0, BREAK1, lt), be = b * b;
    // crisp text: fades in as the particles land (it .65..1), fades out as the break starts
    const sharp = ss(0.65, 1, it) * (1 - ss(BREAK0, BREAK0 + 0.08, lt));
    const s = P.size, tt = now / 1000;
    if (sharp > 0.002 && TXT) {
      px.save(); px.globalAlpha = op * sharp; px.fillStyle = '#fff';
      px.font = `700 ${TXT.fs}px "Bricolage Grotesque"`; px.textBaseline = 'alphabetic';
      if ('letterSpacing' in px) px.letterSpacing = `${-0.04 * TXT.fs}px`;
      px.shadowColor = 'rgba(0,0,0,0.45)'; px.shadowBlur = 18; px.shadowOffsetY = 2;
      TXT.lines.forEach((l, i) => px.fillText(l, TXT.x0, TXT.yEnd - (TXT.lines.length - 1 - i) * TXT.lh));
      px.restore();
    }
    const pa = op * cl(ie * 2.5) * (1 - sharp) * (1 - b * .85);
    if (pa <= 0.003) return;
    for (let g = 0; g < 4; g++) {
      px.fillStyle = `rgba(${PCOL[g]},${pa})`;
      for (let i = 0; i < P.n; i++) {
        if (P.c[i] !== g) continue;
        const r = P.r[i];
        const stagger = cl(ie * 1.35 - r * .35);
        const k = 1 - stagger;
        const wob = (b > 0 ? b : 0.04 * (1 - ie)) * 12;
        const x = P.hx[i] + P.sx[i] * k * k + P.dx[i] * be + Math.sin(tt * 1.3 + r * 40) * wob;
        const y = P.hy[i] + P.sy[i] * k * k + P.dy[i] * be + Math.cos(tt * 1.1 + r * 30) * wob;
        const z = s * (1 + b * r * 1.4);
        px.fillRect(x, y, z, z);
      }
    }
  }

  /* ---------- scroll + frame loop ---------- */
  let target = -1, pos = -1, last = -1, introPx = 1, heroPx = 1;
  function measure() {
    W = innerWidth; H = innerHeight; phone = W < 769;
    introPx = H * (phone ? 2.0 : 2.3);   // same run length as globe-atlanta-v2 (200svh phone / 230svh desktop)
    heroPx = H * 1.8;                    // hero hold: slogan stays crisp for ~0.9 screen of scrolling, then dissolves
    story.style.height = Math.round(introPx + heroPx + H) + 'px';
    buildParticles(); if (S.hooks.resize) S.hooks.resize();
  }
  function readScroll() {
    const y = -story.getBoundingClientRect().top;
    target = y < introPx ? Math.max(0, y) / introPx - 1 : cl((y - introPx) / heroPx);
  }
  addEventListener('scroll', readScroll, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); readScroll(); }, 120); });

  let lastT = 0;
  function frame(now) {
    const dt = Math.min(0.1, lastT ? (now - lastT) / 1000 : 0.016); lastT = now;
    pos += (target - pos) * (1 - Math.exp(-dt * 11)); if (Math.abs(target - pos) < 1e-4) pos = target;
    S.pos = pos; S.t = now;
    if (S.hooks.intro) S.hooks.intro(cl(pos + 1), now);
    const lt = Math.max(0, pos);
    drawParticles(lt, 1, now);
    // hero photo: gentle push only after the slogan starts to dissolve (no heavy darkening)
    const h = ss(BREAK0, 1, lt);
    heroPhoto.style.transform = `scale(${(1.04 + h * .08).toFixed(4)})`;
    heroPhoto.style.filter = `brightness(${(1 - h * .15).toFixed(3)})`;
    cue.style.opacity = pos < -0.02 ? 0 : (1 - ss(0.05, 0.2, lt)) * (S.introStart ? cl((now - S.introStart - 1200) / 600) : 0);
    // Selected Work: own pinned stage, local progress w = 0..1
    if (workRun) { const r = workRun.getBoundingClientRect(), w = cl(-r.top / Math.max(1, r.height - H)), vis = r.top < H && r.bottom > 0;
      if (vis) { const n = cards.length, R = phone ? 165 : 380, tt = now / 1000;
        const spin = (w - .5) * 220 + tt * 5, enter = 1 - ss(0, 0.7, (H - r.top) / H);
        ring.style.transform = `translate3d(0,${(enter * 120).toFixed(1)}px,${(-enter * 500).toFixed(1)}px) rotateX(-9deg) rotateY(${spin.toFixed(2)}deg)`;
        cards.forEach((c, i) => {
          const a = i / n * 360, bob = Math.sin(tt * 1.2 + i * 1.7) * 10, tilt = Math.sin(tt * .8 + i) * 4;
          c.style.transform = `rotateY(${a}deg) translateZ(${R}px) translateY(${bob.toFixed(1)}px) rotateZ(${tilt.toFixed(2)}deg)`;
          const face = Math.cos((a + spin) * Math.PI / 180);
          c.style.opacity = (0.25 + 0.75 * cl((face + 0.3) / 1.3)).toFixed(3);
        });
        // soft chromatic edge as the stage pins in and releases
        const g = Math.max(1 - ss(0, 0.1, w), ss(0.9, 1, w)) * (r.top <= 1 && r.bottom >= H - 1 ? 1 : 0.6);
        fx.style.opacity = (g * .7).toFixed(3);
        if (g > .02) fxBars.forEach((b, k) => { const y = (Math.sin(now * .013 * (k + 1) + k * 3) * .5 + .5); b.style.top = (k === 1 ? 4 + y * 14 : 80 + y * 16) + '%'; b.style.opacity = (Math.sin(now * .05 + k * 2) > .1 ? g : 0).toFixed(2); });
      } }
    // chapter counter: section in the middle of the screen
    let ch = 0; chapters.forEach((c, i) => { if (c.getBoundingClientRect().top <= H * .5) ch = i; });
    if (ch !== last) { last = ch; cNum.textContent = String(ch + 1).padStart(2, '0'); cName.textContent = chapters[ch].dataset.name; }
    const docY = scrollY, docMax = document.documentElement.scrollHeight - H;
    cRail.style.transform = `scaleY(${cl(docY / Math.max(1, docMax)).toFixed(4)})`;
    counter.classList.toggle('off', document.querySelector('.foot').getBoundingClientRect().top < H * .9 || (phone && story.getBoundingClientRect().bottom < H * .5));   // on phone it would sit over the form fields
    requestAnimationFrame(frame);
  }
  document.fonts.load('700 64px "Bricolage Grotesque"').catch(() => {}).then(() => { measure(); readScroll(); pos = target; requestAnimationFrame(frame); });
})();
