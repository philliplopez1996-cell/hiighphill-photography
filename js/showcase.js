/* HiighPhill photography: scroll-down photo showcase (preview).
   The section is a tall run with a pinned stage. The photos sit in a swirl around a light flare; as you scroll the next
   photo swings out of the swirl, flies up to the camera and holds, then sweeps past while the one after it takes over.
   Numbers only. Plain JS. No library. Without .motion (reduced motion / ?motion=off) the CSS shows a stacked grid. */
(function () {
  const root = document.documentElement;
  const sec = document.getElementById('showcase');
  if (!sec || !root.classList.contains('motion')) return;
  const $ = (s, el) => (el || document).querySelector(s);
  const cards = Array.from(sec.querySelectorAll('.sc-card')), N = cards.length;
  const nEl = $('.sc-n', sec), barEl = $('.sc-bar i', sec), flare = $('.sc-flare', sec), rings = $('.sc-rings', sec), cue = $('.sc-cue', sec);
  const record = /[?&]record=1/.test(location.search);
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  sec.style.setProperty('--n', N);
  let W = innerWidth, H = innerHeight, phone = W < 769, f = 0, tf = 0, shown = '', lastT = 0;
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; phone = W < 769; });
  window.__showcaseSet = u => { tf = f = cl(u) * (N - 1); };   // record mode: u = 0..1 over the pinned run

  function layout(d, t, i) {
    // d = signed distance from the active photo (0 = in front of the camera, >0 = still in the swirl, <0 = already passed)
    const s = d >= 0 ? ss(0, 1, d) : 0;                          // 0 focused .. 1 fully in the swirl
    const th = 0.55 + d * 0.95 + t * 0.05 + i * 0.0;             // angle around the flare
    const rx = (phone ? 0.42 : 0.31) * W * (1 + Math.min(d, 6) * 0.10), ry = (phone ? 0.27 : 0.27) * H * (1 + Math.min(d, 6) * 0.06);
    const ox = Math.cos(th) * rx * (phone ? 1.0 : 1.6), oy = Math.sin(th) * ry - H * 0.02;
    const oz = -260 - Math.max(0, d - 1) * 150;
    let x = ox * s, y = oy * s, z = oz * s, sc = mix(1, phone ? 0.44 : 0.36, s), ry3 = -Math.cos(th) * 38 * s, rz = Math.sin(th * 1.3) * 12 * s, op = 1;
    op = mix(1, 0.85 - Math.min(1, Math.max(0, d - 1) * 0.2) * 0.4, s);
    if (d > 4.2) op *= 1 - ss(4.2, 5.6, d);
    if (d < 0) {                                                  // passed: sweep up and past the camera, fade
      const p = -d, e = ss(0, 1, p);
      x = -e * W * 0.22; y = -e * H * 0.30; z = e * 520; sc = 1 + e * 0.35; rz = -e * 9; ry3 = e * 18;
      op = 1 - ss(0.15, 0.85, p);
    }
    return { x, y, z, sc, ry3, rz, op };
  }
  function frame(now) {
    const dt = Math.min(0.1, lastT ? (now - lastT) / 1000 : 0.016); lastT = now;
    const r = sec.getBoundingClientRect(), vis = r.bottom > 0 && r.top < H;
    if (vis) {
      const run = Math.max(1, r.height - H), u = cl(-r.top / run);
      // dwell: each photo holds for ~35% of its scroll step, then swings to the next
      const raw = u * (N - 1);
      if (!record) tf = raw;
      if (record) { /* __showcaseSet drives tf */ } else { f += (tf - f) * (1 - Math.exp(-dt * 9)); if (Math.abs(tf - f) < 1e-4) f = tf; }
      const fl = Math.floor(Math.min(f, N - 1 - 1e-6)), fr = f - fl;
      const fe = f >= N - 1 ? N - 1 : fl + ss(0.22, 1, fr);
      const t = now / 1000;
      cards.forEach((c, i) => {
        const d = i - fe;
        if (d < -1.02 || d > 6) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; return; }
        c.style.visibility = 'visible';
        const L = layout(d, t, i);
        c.style.transform = 'translate3d(' + L.x.toFixed(1) + 'px,' + L.y.toFixed(1) + 'px,' + L.z.toFixed(1) + 'px) rotateY(' + L.ry3.toFixed(2) + 'deg) rotateZ(' + L.rz.toFixed(2) + 'deg) scale(' + L.sc.toFixed(4) + ')';
        c.style.opacity = L.op.toFixed(3);
        c.style.zIndex = String(Math.round(1000 - d * 10));
      });
      const idx = Math.min(N - 1, Math.max(0, Math.round(fe)));
      const txt = String(idx + 1).padStart(2, '0');
      if (txt !== shown) { shown = txt; nEl.textContent = txt; }
      barEl.style.transform = 'scaleX(' + cl(fe / (N - 1)).toFixed(4) + ')';
      const pulse = record ? 1 : 1 + Math.sin(t * 1.4) * 0.04;
      flare.style.transform = 'scale(' + (pulse * (0.85 + 0.35 * Math.sin(Math.min(1, fe / (N - 1)) * Math.PI))).toFixed(3) + ')';
      flare.style.opacity = (0.55 + 0.45 * (1 - Math.min(1, Math.abs(fe - Math.round(fe)) * 2))).toFixed(3);
      rings.style.transform = 'rotate(' + (fe * 40).toFixed(2) + 'deg) scale(' + (1 + fe * 0.06).toFixed(3) + ')';
      cue.style.opacity = (1 - ss(0.0, 0.08, u)).toFixed(3);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
