/* Globe-to-hero opening, PORTED from globe-atlanta-v2/site/globe/globe.js (v2 left untouched).
   Same camera, Georgia trace, pop-out and growth logic. Changes: driven by the pinned story's
   smoothed scroll (window.STORY.hooks.intro(s, now)) instead of its own scroll loop; restyled in the DesignUp-inspired look:
   dots only (dense dot field near Georgia), purple/magenta atmosphere, gradient Georgia outline with bloom,
   glowing Atlanta dot + pulse ring, soft glow edge and magenta/cyan fringe at the pop. No HUD, grid, scanlines
   or line maps. The release point starts the particle slogan forming.
   s (0..1): 0-.55 turn to Atlanta | .06-.80 descend | .61-.73 orange Georgia trace
   .73-.80 the Highways photo pops up out of the Georgia shape | .80-.95 the shape grows from the Atlanta marker
   past the screen | release -> particle slogan forms | s>=1 layer hidden. */
(function () {
  const S = window.STORY; if (!S || !S.motion) return;
  const intro = document.getElementById('gl-intro');
  const cv = intro.querySelector('canvas');
  const label = intro.querySelector('.gl-label');
  const cue = intro.querySelector('.gl-cue');
  const stage = document.querySelector('.s-hero');
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const DEG = Math.PI / 180;
  const ATL = { lat: 33.75, lon: -84.39 };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const outBack = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const xyz = (lat, lon) => { const a = lat * DEG, b = lon * DEG, c = Math.cos(a); return [c * Math.sin(b), Math.sin(a), c * Math.cos(b)]; };

  let W = 0, H = 0, dpr = 1, f = 1, runH = 1, phone = false, t0 = performance.now();
  let dots = null, lines = null, fine = null, fineGA = null, visible = true, sloganBox = null;

  S.geo.then(g => {
    if (!g) return;
    const mask = Uint8Array.from(atob(g.mask), c => c.charCodeAt(0));
    const N = g.N, ga = Math.PI * (3 - Math.sqrt(5)), out = [];
    for (let i = 0; i < N; i++) {
      if (!(mask[i >> 3] & (1 << (i & 7)))) continue;
      const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = i * ga;
      out.push(r * Math.sin(th), y, r * Math.cos(th));
    }
    dots = new Float32Array(out);
    const unpack = o => { const b = Uint8Array.from(atob(o.d), c => c.charCodeAt(0)); const a = new Int16Array(b.buffer); const res = []; let k = 0;
      for (const n of o.n) { const l = new Float32Array(n * 3); for (let j = 0; j < n; j++, k += 2) { const p = xyz(a[k + 1] / 100, a[k] / 100); l[j * 3] = p[0]; l[j * 3 + 1] = p[1]; l[j * 3 + 2] = p[2]; } res.push(l); } return res; };
    lines = { georgia: unpack(g.georgia) };
    buildFine(g);
  }).catch(() => {});

  /* dense dot field around the Southeast for the close-up (dots, not line maps). Land test: within ~0.6 deg
     of a land sample of the same geo.json mask; dots inside the real Georgia polygon are kept apart. */
  function buildFine(g) {
    const cell = new Map(), key = (a, b) => a * 1000 + b;
    for (let i = 0; i < dots.length; i += 3) {
      const la = Math.asin(dots[i + 1]) / DEG, lo = Math.atan2(dots[i], dots[i + 2]) / DEG;
      if (la < 18 || la > 46 || lo < -102 || lo > -66) continue;
      const k = key(Math.floor(la), Math.floor(lo) + 500); (cell.get(k) || cell.set(k, []).get(k)).push(la, lo);
    }
    const b = Uint8Array.from(atob(g.georgia.d), c => c.charCodeAt(0)), a = new Int16Array(b.buffer), ga = [];
    for (let k = 0; k < g.georgia.n[0] * 2; k += 2) ga.push(a[k] / 100, a[k + 1] / 100);   // lon, lat
    const inGA = (lo, la) => { let c = false; for (let i = 0, j = ga.length - 2; i < ga.length; j = i, i += 2) { const yi = ga[i + 1], yj = ga[j + 1]; if ((yi > la) !== (yj > la) && lo < (ga[j] - ga[i]) * (la - yi) / (yj - yi) + ga[i]) c = !c; } return c; };
    const st = 0.17, o = [], og = [];
    for (let la = 22; la <= 42; la += st) for (let lo = -98; lo <= -70; lo += st) {
      let land = false; const cl2 = Math.cos(la * DEG);
      for (let da = -1; da <= 1 && !land; da++) for (let dl = -1; dl <= 1 && !land; dl++) {
        const q = cell.get(key(Math.floor(la) + da, Math.floor(lo) + 500 + dl)); if (!q) continue;
        for (let m = 0; m < q.length; m += 2) { const dy = q[m] - la, dx = (q[m + 1] - lo) * cl2; if (dx * dx + dy * dy < 0.36) { land = true; break; } }
      }
      const isGA = inGA(lo, la);
      if (isGA) og.push(...xyz(la, lo)); else if (land) o.push(...xyz(la, lo));
    }
    fine = new Float32Array(o); fineGA = new Float32Array(og);
  }
  const A = xyz(ATL.lat, ATL.lon);

  function size() {
    W = innerWidth; H = innerHeight; phone = W <= 820;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const r0 = (W < H ? 0.44 * W : 0.38 * Math.min(W, H)) * dpr;
    f = r0 / Math.tan(Math.asin(1 / 3.6));
  }

  function cam(s, t) {
    const kr = ss(0, 0.55, s);
    const spin = -58 - t * 3.2 * (1 - kr);
    const dl = ((ATL.lon - spin) % 360 + 540) % 360 - 180;
    const lon = spin + dl * kr, lat = 18 + (ATL.lat - 18) * kr;
    const kz = ss(0.06, 0.80, s);
    const alt = 2.6 * Math.pow(0.11 / 2.6, kz);
    const tilt = 22 * ss(0.5, 0.8, s) * DEG;
    return { lat, lon, D: 1 + alt, alt, tilt };
  }

  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1], T = [0, 0, 0], D = 3.6, cx = 0, cy = 0, G = 1, gx = 0, gy = 0;
  function setup(c) {
    const a = -c.lon * DEG, g = -c.tilt, e = c.lat * DEG + g;
    const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
    M = [ca, 0, sa, sa * se, ce, -ca * se, -sa * ce, se, ca * ce];
    T = [0, Math.sin(g), 1 - Math.cos(g)];
    D = c.D; cx = W * dpr / 2; cy = H * dpr / 2; G = 1;
  }
  const P = new Float32Array(3);
  function proj(x, y, z) {
    const nx = M[0] * x + M[1] * y + M[2] * z, ny = M[3] * x + M[4] * y + M[5] * z, nz = M[6] * x + M[7] * y + M[8] * z;
    const px = nx + T[0], py = ny + T[1], pz = nz + T[2];
    const vz = D - pz, dot = -nx * px - ny * py + nz * vz;
    if (dot <= 0 || vz < 0.002) return false;
    let sx = cx + f * px / vz, sy = cy - f * py / vz;
    if (G !== 1) { sx = gx + (sx - gx) * G; sy = gy + (sy - gy) * G; }   // 2D growth anchored on Atlanta
    P[0] = sx; P[1] = sy; P[2] = dot / Math.hypot(px, py, vz);
    return true;
  }

  function path(ls, cull) {
    const w = cv.width + 60, h = cv.height + 60; let any = false;
    ctx.beginPath();
    for (const l of ls) { let pen = false;
      for (let j = 0; j < l.length; j += 3) {
        if (proj(l[j], l[j + 1], l[j + 2]) && (!cull || (P[0] > -60 && P[1] > -60 && P[0] < w && P[1] < h))) { if (pen) ctx.lineTo(P[0], P[1]); else ctx.moveTo(P[0], P[1]); pen = true; any = true; } else pen = false;
      } }
    return any;
  }

  // Georgia ring in screen px (current transform)
  let ring = new Float32Array(0);
  function georgiaRing() {
    const l = lines.georgia[0], n = l.length / 3; if (ring.length !== n * 2) ring = new Float32Array(n * 2);
    for (let j = 0; j < n; j++) { if (proj(l[j * 3], l[j * 3 + 1], l[j * 3 + 2])) { ring[j * 2] = P[0]; ring[j * 2 + 1] = P[1]; } }
    return ring;
  }
  function inside(r, x, y) { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const yi = r[i + 1], yj = r[j + 1]; if ((yi > y) !== (yj > y) && x < (r[j] - r[i]) * (y - yi) / (yj - yi) + r[i]) c = !c; } return c; }
  // smallest growth (about ax,ay) so that every test point is inside the ring
  function needGrow(r, ax, ay, pts) {
    let lo = 1, hi = 400;
    const ok = g => { for (let k = 0; k < pts.length; k += 2) if (!inside(r, ax + (pts[k] - ax) / g, ay + (pts[k + 1] - ay) / g)) return false; return true; };
    if (ok(1)) return 1;
    for (let i = 0; i < 24; i++) { const m = Math.sqrt(lo * hi); if (ok(m)) hi = m; else lo = m; }
    return hi;
  }
  function ringPath(r, sc, ax, ay, dy) {
    ctx.beginPath();
    for (let i = 0; i < r.length; i += 2) { const x = ax + (r[i] - ax) * sc, y = ay + (r[i + 1] - ay) * sc + dy; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath();
  }

  function gaGradient(r) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#e0287d'); g.addColorStop(0.5, '#8a3cff'); g.addColorStop(1, '#ff6a2b');
    return g;
  }
  function dotPass(arr, sz, alpha, minZ) {
    const w = cv.width, h = cv.height, buckets = [[], []];
    for (let i = 0; i < arr.length; i += 3) {
      if (!proj(arr[i], arr[i + 1], arr[i + 2]) || P[2] < minZ) continue;
      const x = P[0], y = P[1]; if (x < -6 || y < -6 || x > w + 6 || y > h + 6) continue;
      buckets[P[2] > 0.55 ? 1 : 0].push(x, y);
    }
    const al = [0.55, 1];
    for (let b = 0; b < 2; b++) { const a = buckets[b]; if (!a.length) continue;
      ctx.globalAlpha = al[b] * alpha; ctx.beginPath();
      for (let k = 0; k < a.length; k += 2) { ctx.moveTo(a[k] + sz / 2, a[k + 1]); ctx.arc(a[k], a[k + 1], sz / 2, 0, Math.PI * 2); }
      ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  function draw(s, t) {
    const c = cam(s, t); setup(c);
    const w = cv.width, h = cv.height;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0a0c'; ctx.fillRect(0, 0, w, h);

    // Atlanta on screen (before growth) = anchor for everything after
    proj(A[0], A[1], A[2]); const ax = P[0], ay = P[1];
    const kPop = ss(0.73, 0.8, s), kGrow = ss(0.8, 0.95, s);
    let ringBase = null;
    if (lines && kPop > 0) {
      ringBase = georgiaRing().slice();
      const sw = w * 0.04, sh = h * 0.04;
      const gNeed = needGrow(ringBase, ax, ay, [-sw, -sh, w + sw, -sh, -sw, h + sh, w + sw, h + sh, w / 2, -sh, w / 2, h + sh, -sw, h / 2, w + sw, h / 2]);
      G = Math.exp(Math.log(gNeed * 1.04) * kGrow); gx = ax; gy = ay;
    }

    // globe body + soft purple / magenta atmosphere
    const ox0 = T[0], oy0 = T[1], dz = D - T[2], dd = Math.hypot(ox0, oy0, dz);
    let R = f * Math.tan(Math.asin(Math.min(0.9999, 1 / dd))) * G, ox = cx + f * ox0 / dz, oy = cy - f * oy0 / dz;
    if (G !== 1) { ox = gx + (ox - gx) * G; oy = gy + (oy - gy) * G; }
    if (R < 2.5 * Math.max(w, h)) {
      const gr = R * 1.5;
      const glow = ctx.createRadialGradient(ox, oy, R * 0.92, ox, oy, gr);
      glow.addColorStop(0, 'rgba(150,90,255,0.42)'); glow.addColorStop(0.35, 'rgba(224,40,125,0.16)'); glow.addColorStop(1, 'rgba(224,40,125,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      const body = ctx.createRadialGradient(ox - R * 0.35, oy - R * 0.45, R * 0.1, ox, oy, R);
      body.addColorStop(0, '#22123d'); body.addColorStop(1, '#0b0814');
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(ox, oy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(200,150,255,0.35)'; ctx.lineWidth = 1.2 * dpr; ctx.stroke();
    } else {
      const bg = ctx.createRadialGradient(ax, ay, 0, ax, ay, Math.max(w, h));
      bg.addColorStop(0, '#1d1033'); bg.addColorStop(1, '#0b0814'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    }

    const near = ss(1.0, 0.28, c.alt);
    ctx.fillStyle = 'rgb(214,190,255)';
    // world dots (always), dense Southeast dots as we get close
    if (dots) { const sz = Math.max(2, 1.4 * dpr, Math.min(2.8 * dpr, f * 0.0140 / (D - 1) * 0.2)); dotPass(dots, sz, 1 - 0.75 * near, 0.02); }
    if (fine && near > 0.02) {
      const sp = f * 0.17 * DEG / (D - 1);
      const sz = Math.max(1.1 * dpr, Math.min(4.2 * dpr, sp * 0.42));
      dotPass(fine, sz, 0.85 * near, 0.02);
      if (georgiaRing && lines) { ctx.fillStyle = gaGradient(georgiaRing().slice()); dotPass(fineGA, sz * 1.05, near * (1 - kPop), 0.02); }
    }

    // Georgia: glowing gradient outline with a soft bloom, drawn on as a trace
    const kTrace = ss(0.61, 0.73, s);
    const gIn = ss(0.45, 0.6, s);
    if (lines && gIn > 0 && kPop < 1) {
      const r = ringBase || georgiaRing().slice(), n = r.length / 2, grad = gaGradient(r);
      const full = () => { ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(r[i * 2], r[i * 2 + 1]) : ctx.moveTo(r[0], r[1]); ctx.closePath(); };
      ctx.lineJoin = 'round';
      // faint full outline first
      full(); ctx.strokeStyle = grad; ctx.globalAlpha = 0.35 * gIn * (1 - kPop); ctx.lineWidth = 1.2 * dpr; ctx.stroke();
      // bright trace + bloom
      if (kTrace > 0) {
        let L = 0; const seg = new Float32Array(n); for (let i = 1; i < n; i++) { L += Math.hypot(r[i * 2] - r[i * 2 - 2], r[i * 2 + 1] - r[i * 2 - 1]); seg[i] = L; }
        const stop = L * kTrace; let hx = r[0], hy = r[1];
        ctx.beginPath(); ctx.moveTo(r[0], r[1]);
        for (let i = 1; i < n; i++) { if (seg[i] <= stop) { ctx.lineTo(r[i * 2], r[i * 2 + 1]); hx = r[i * 2]; hy = r[i * 2 + 1]; } else { const u = (stop - seg[i - 1]) / (seg[i] - seg[i - 1]); hx = r[i * 2 - 2] + (r[i * 2] - r[i * 2 - 2]) * u; hy = r[i * 2 - 1] + (r[i * 2 + 1] - r[i * 2 - 1]) * u; ctx.lineTo(hx, hy); break; } }
        const fa = 1 - kPop;
        ctx.strokeStyle = grad; ctx.globalAlpha = 0.55 * fa; ctx.lineWidth = 6 * dpr; ctx.shadowColor = 'rgba(224,40,125,0.9)'; ctx.shadowBlur = 22 * dpr; ctx.stroke();
        ctx.globalAlpha = fa; ctx.lineWidth = 2 * dpr; ctx.shadowColor = 'rgba(150,90,255,0.9)'; ctx.shadowBlur = 8 * dpr; ctx.stroke();
        ctx.shadowBlur = 0;
        if (kTrace < 1) { ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12 * dpr; ctx.beginPath(); ctx.arc(hx, hy, 2.6 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
      }
      ctx.globalAlpha = 1;
    }

    // Atlanta: glowing dot + pulse ring
    const ma = ss(0.18, 0.4, s) * (1 - ss(0.73, 0.77, s));
    if (ma > 0) {
      const ph = ((t * 1000) % 2000) / 2000;
      const halo = ctx.createRadialGradient(ax, ay, 0, ax, ay, 26 * dpr);
      halo.addColorStop(0, 'rgba(255,106,43,' + (0.55 * ma).toFixed(3) + ')'); halo.addColorStop(1, 'rgba(224,40,125,0)');
      ctx.fillStyle = halo; ctx.fillRect(ax - 26 * dpr, ay - 26 * dpr, 52 * dpr, 52 * dpr);
      ctx.strokeStyle = 'rgba(255,140,90,' + (ma * (1 - ph) * 0.8).toFixed(3) + ')'; ctx.lineWidth = 1.4 * dpr;
      ctx.beginPath(); ctx.arc(ax, ay, (5 + ph * 22) * dpr, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = ma; ctx.fillStyle = '#fff'; ctx.shadowColor = '#ff6a2b'; ctx.shadowBlur = 16 * dpr;
      ctx.beginPath(); ctx.arc(ax, ay, 3.6 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }

    // the photo rises out of Georgia: punch the state shape out of this layer, the hero photo shows through
    let open = false, hole = null;
    if (ringBase && kPop > 0) {
      hole = georgiaRing();
      const sc = 0.86 + 0.14 * outBack(kPop), lift = -10 * dpr * Math.sin(Math.PI * kPop);
      const fade = 1 - kGrow;
      // soft colored glow under / around the lifted shape
      ctx.save(); ctx.shadowColor = 'rgba(224,40,125,' + (0.75 * fade).toFixed(3) + ')'; ctx.shadowBlur = 40 * dpr; ctx.shadowOffsetY = 10 * dpr * fade;
      ctx.globalAlpha = Math.min(1, kPop * 5); ringPath(hole, sc, ax, ay, lift); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
      ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = Math.min(1, kPop * 5);
      ringPath(hole, sc, ax, ay, lift); ctx.fillStyle = '#000'; ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      // soft glow edge + slight magenta / cyan chromatic fringe
      const ea = (0.5 + 0.5 * (1 - ss(0, 0.7, kPop))) * fade;
      if (ea > 0.01) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
        ctx.lineWidth = 1.6 * dpr; const off = (1.5 + 2.5 * (1 - ss(0, 0.8, kPop))) * dpr;
        ctx.translate(off, 0); ringPath(hole, sc, ax, ay, lift); ctx.strokeStyle = 'rgba(255,0,110,' + (0.7 * ea).toFixed(3) + ')'; ctx.stroke();
        ctx.translate(-2 * off, 0); ringPath(hole, sc, ax, ay, lift); ctx.strokeStyle = 'rgba(0,220,255,' + (0.6 * ea).toFixed(3) + ')'; ctx.stroke();
        ctx.translate(off, 0); ringPath(hole, sc, ax, ay, lift); ctx.strokeStyle = 'rgba(255,220,240,' + (0.55 * ea).toFixed(3) + ')'; ctx.lineWidth = 1.2 * dpr;
        ctx.shadowColor = 'rgba(224,40,125,0.95)'; ctx.shadowBlur = 18 * dpr; ctx.stroke();
        ctx.restore();
      }
      open = true;
      for (let i = 0; i < hole.length; i += 2) { hole[i] = ax + (hole[i] - ax) * sc; hole[i + 1] = ay + (hole[i + 1] - ay) * sc + lift; }
    }
    set(intro, 'background', open ? 'transparent' : '');

    // DOM: Atlanta label, cue
    const la = ss(0.4, 0.5, s) * (1 - ss(0.71, 0.75, s));
    set(label, 'opacity', la.toFixed(2));
    if (la > 0) set(label, 'transform', 'translate3d(' + (ax / dpr + 18).toFixed(1) + 'px,' + (ay / dpr - 34).toFixed(1) + 'px,0)');
    set(cue, 'opacity', (1 - ss(0.0, 0.05, s)).toFixed(2));

    // hero photo: small lift + scale settle, lands at its normal framing (2D only)
    if (stage) {
      const st = 1 - ss(0.73, 0.95, s), lf = 1 - ss(0.73, 0.85, s);
      set(stage, 'scale', (1 + 0.08 * st).toFixed(4));
      set(stage, 'translate', '0 ' + (2.5 * lf).toFixed(3) + 'svh');
    }
    // start the particle slogan once the opening covers it (or at the very end)
    sloganBox = S.sloganBox || null;
    let release = s >= 0.95;
    if (!release && open && sloganBox && kPop >= 1) {
      const [l, tp, r, b] = sloganBox.map(v => v * dpr), mx = (l + r) / 2, my = (tp + b) / 2;
      release = [l, tp, r, tp, l, b, r, b, mx, tp, mx, b, l, my, r, my].every((v, i, a) => i % 2 ? true : inside(hole, v, a[i + 1]));
    }
    if (release && !S.introStart) S.introStart = performance.now();
    if (s < 0.6 && S.introStart) S.introStart = 0;
  }

  const memo = new Map();
  function set(el, prop, v) { if (!el) return; let m = memo.get(el); if (!m) memo.set(el, m = {}); if (m[prop] === v) return; m[prop] = v; if (prop === 'textContent') el.textContent = v; else el.style[prop] = v; }

  S.hooks.intro = (s, now) => {
    const on = s < 1;
    if (on !== visible) { visible = on; intro.style.visibility = on ? '' : 'hidden';
      if (!on) { set(stage, 'scale', ''); set(stage, 'translate', ''); } }
    if (on) draw(s, (now - t0) / 1000);
  };
  addEventListener('resize', size, { passive: true });
  size();
})();
