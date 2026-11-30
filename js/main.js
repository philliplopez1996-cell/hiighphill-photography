/* HiighPhill photography: DesignUp-inspired pinned story. Plain JS, no libraries, no GSAP.
   One pinned stage; pos = scroll progress * (N-1) picks the chapter. */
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

  const story = $('#story'), scenes = $$('.scene'), N = scenes.length;
  const counter = $('.counter'), cNum = $('.c-num'), cRail = $('.c-rail i'), cName = $('.c-name');
  $('.c-tot').textContent = String(N).padStart(2, '0');
  const fx = $('.edge-fx'), fxBars = $$('.edge-fx b');
  const heroPhoto = $('.hero-photo'), cue = $('.cue');
  const cards = $$('.card'), ring = $('.ring');
  const about = $('.about-card img');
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
  let P = null, dpr = 1;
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
    const it = S.introStart ? cl((now - S.introStart) / 1500) : 0;
    const ie = 1 - Math.pow(1 - it, 3);
    const b = ss(0.02, 0.6, lt), be = b * b;
    const s = P.size, tt = now / 1000;
    for (let g = 0; g < 4; g++) {
      px.fillStyle = `rgba(${PCOL[g]},${op * cl(ie * 2.5) * (1 - b * .85)})`;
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
  let target = -1, pos = -1, last = -1, introPx = 1;
  function measure() {
    W = innerWidth; H = innerHeight; phone = W < 769;
    buildParticles(); if (S.hooks.resize) S.hooks.resize();
  }
  function readScroll() {
    const r = story.getBoundingClientRect(), span = story.offsetHeight - H, y = -r.top;
    introPx = H * (phone ? 2.0 : 2.3);   // same run length as globe-atlanta-v2 (200svh phone / 230svh desktop)
    target = y < introPx ? Math.max(0, y) / introPx - 1 : cl((y - introPx) / (span - introPx)) * (N - 1);
  }
  addEventListener('scroll', readScroll, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); readScroll(); }, 120); });

  const glitchAt = p => { let g = 0; for (let i = 0; i < N - 1; i++) g = Math.max(g, 1 - Math.abs(p - (i + .5)) / .2); return cl(g); };
  let lastT = 0;
  function frame(now) {
    const dt = Math.min(0.1, lastT ? (now - lastT) / 1000 : 0.016); lastT = now;
    pos += (target - pos) * (1 - Math.exp(-dt * 11)); if (Math.abs(target - pos) < 1e-4) pos = target;
    S.pos = pos; S.t = now;
    const g = pos > 0 ? glitchAt(pos) : 0;   // no glitch fade on the globe-to-hero handoff
    if (S.hooks.intro) S.hooks.intro(cl(pos + 1), now);
    scenes.forEach((sc, i) => {
      const lt = pos - i, d = Math.abs(lt);
      const op = (i === 0 && lt < 0) ? 1 : 1 - ss(.32, .62, d);
      sc.classList.toggle('on', op > 0.001);
      sc.style.opacity = op.toFixed(3);
      if (op > 0.001 && lt < 0) sc.style.transform = '';
      else if (op > 0.001) {
        const sc2 = 1 + (lt > 0 ? lt * .06 : lt * .04);
        const jit = g > .05 ? (Math.sin(now * .09 + i * 7) * 6 * g).toFixed(1) : 0;
        sc.style.transform = `translate3d(${jit}px,0,0) scale(${sc2.toFixed(4)})`;
      }
      if (i === 0) drawParticles(Math.max(0, lt), op, now);
      if (S.hooks[i]) S.hooks[i](lt, op, now);
    });
    // hero photo slow push
    const h = cl(pos);   // 0 during the globe opening, so the photo lands at its normal framing
    heroPhoto.style.transform = `scale(${(1.04 + h * .1).toFixed(4)})`;
    heroPhoto.style.filter = `brightness(${(1 - h * .2).toFixed(3)})`;
    cue.style.opacity = pos < -0.02 ? 0 : (1 - ss(0, .12, pos)) * (S.introStart ? cl((now - S.introStart - 1200) / 600) : 0);
    // 3D cards
    { const lt = pos - 1, n = cards.length, R = phone ? 165 : 380, tt = now / 1000;
      const spin = lt * 150 + tt * 5; const enter = 1 - ss(-0.65, 0, lt), leave = ss(0, .6, lt);
      ring.style.transform = `translate3d(0,${(enter * 120 - leave * 80).toFixed(1)}px,${(-enter * 500 - leave * 300).toFixed(1)}px) rotateX(-9deg) rotateY(${spin.toFixed(2)}deg)`;
      cards.forEach((c, i) => {
        const a = i / n * 360, bob = Math.sin(tt * 1.2 + i * 1.7) * 10, tilt = Math.sin(tt * .8 + i) * 4;
        c.style.transform = `rotateY(${a}deg) translateZ(${R}px) translateY(${bob.toFixed(1)}px) rotateZ(${tilt.toFixed(2)}deg)`;
        const face = Math.cos((a + spin) * Math.PI / 180);
        c.style.opacity = (0.25 + 0.75 * cl((face + 0.3) / 1.3)).toFixed(3);
      }); }
    // about card: floating 3D tilt
    { const lt = pos - 2, tt = now / 1000;
      about.style.transform = `translate(-50%,-50%) rotateY(${(-14 + lt * 30 + Math.sin(tt * .7) * 4).toFixed(2)}deg) rotateX(${(6 + Math.cos(tt * .6) * 3).toFixed(2)}deg) translateY(${(lt * -60).toFixed(1)}px)`; }
    // chapter counter
    const ch = Math.min(N - 1, Math.max(0, Math.round(pos)));
    if (ch !== last) { last = ch; cNum.textContent = String(ch + 1).padStart(2, '0'); cName.textContent = scenes[ch].dataset.name; }
    cRail.style.transform = `scaleY(${cl(pos / (N - 1)).toFixed(4)})`;
    counter.classList.toggle('off', story.getBoundingClientRect().bottom < H * .5);
    // edge fx
    fx.style.opacity = (g * .9).toFixed(3);
    if (g > .02) fxBars.forEach((b, k) => { const y = (Math.sin(now * .013 * (k + 1) + k * 3) * .5 + .5); b.style.top = (k === 1 ? 4 + y * 14 : 80 + y * 16) + '%'; b.style.opacity = (Math.sin(now * .05 + k * 2) > .1 ? g : 0).toFixed(2); });
    requestAnimationFrame(frame);
  }
  document.fonts.load('700 64px "Bricolage Grotesque"').catch(() => {}).then(() => { measure(); readScroll(); pos = target; requestAnimationFrame(frame); });
})();
