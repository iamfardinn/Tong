// Paints PoraShona's background scenery on a canvas (original art, no photos or stock).
// Run `node art/render.cjs` after editing; it writes src/assets/*.webp.
/* exported paint */
function paint(name, W, H, canvas) {
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d");
  let seed = 7;
  const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = (a, b) => a + R() * (b - a);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const TAU = Math.PI * 2;
  const lg = (x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
  const poly = (pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };
  const blur = (px, fn) => { c.save(); c.filter = `blur(${px}px)`; fn(); c.restore(); };
  const noise = (n, rough) => { // midpoint displacement, 0..1-ish
    let a = [0, 0], amp = 1;
    while (a.length < n) { const b = []; for (let i = 0; i < a.length - 1; i++) b.push(a[i], (a[i] + a[i + 1]) / 2 + rr(-amp, amp)); b.push(a[a.length - 1]); a = b; amp *= rough; }
    return a;
  };
  const mist = (y, h, col, a) => { c.save(); c.globalAlpha = a; c.fillStyle = lg(0, y - h, 0, y + h, [[0, "transparent"], [0.55, col], [1, "transparent"]]); c.fillRect(0, y - h, W, h * 2); c.restore(); };

  function sky(stops) { c.fillStyle = lg(0, 0, 0, H * 0.75, stops); c.fillRect(0, 0, W, H); }

  // big flat disc with a dry-ink texture
  function sun(x, y, r, col, spark) {
    blur(r * 0.22, () => { c.globalAlpha = 0.4; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 1.08, 0, TAU); c.fill(); });
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = col; c.fillRect(x - r, y - r, r * 2, r * 2);
    for (let i = 0; i < 2600; i++) { c.globalAlpha = rr(0.03, 0.13); c.fillStyle = R() < 0.5 ? spark : "#3a0d08"; c.beginPath(); c.ellipse(x + rr(-r, r), y + rr(-r, r), rr(1, r * 0.05), rr(0.5, r * 0.012), rr(-0.5, 0.2), 0, TAU); c.fill(); }
    c.restore();
  }

  // anime cumulus: stacked puffs, lit from the sun side, flat base
  function cloud(x, y, s, lit, mid, dark) {
    const puffs = []; for (let i = 0; i < 26; i++) { const t = rr(-1, 1); puffs.push([x + t * s, y - (1 - t * t) * rr(0, s * 0.42), rr(0.1, 0.24) * s * (1.15 - Math.abs(t))]); }
    c.save(); c.beginPath(); c.rect(0, 0, W, y + s * 0.07); c.clip();
    [[dark, 0, 0.05], [mid, -0.02, -0.02], [lit, 0.035, -0.07]].forEach(([k, dx, dy], j) => { c.fillStyle = k; puffs.forEach(([px, py, r]) => { c.beginPath(); c.arc(px + dx * s, py + dy * s, r * (1 - j * 0.13), 0, TAU); c.fill(); }); });
    c.restore();
  }
  const streaks = (y0, y1, n, col, a) => blur(3, () => { c.fillStyle = col; for (let i = 0; i < n; i++) { c.globalAlpha = rr(0.2, 1) * a; c.beginPath(); c.ellipse(rr(0, W), rr(y0, y1), rr(W * 0.05, W * 0.2), rr(2, H * 0.008), -0.02, 0, TAU); c.fill(); } });

  // a tall volcano with a snow cap
  function mountain(cx, base, h, w, col, foot, snow, snowSh) {
    const N = 140, n1 = noise(N + 1, 0.55), top = h * 0.07 / 1;
    const prof = (t) => { const d = Math.abs(t); return d < 0.06 ? 1 - d * 0.35 : Math.max(0, 0.979 * Math.pow(1 - (d - 0.06) / 0.94, 1.75)); };
    const P = []; for (let i = 0; i <= N; i++) { const t = (i / N) * 2 - 1; P.push([cx + t * w, base - prof(t) * h - n1[i] * top * 0.18]); }
    c.save(); poly([[cx - w, base], ...P, [cx + w, base]]); c.fillStyle = lg(0, base - h, 0, base, [[0, col], [1, foot]]); c.fill(); c.clip();
    // shaded face
c.save(); c.filter = `blur(${w * 0.03}px)`; c.globalAlpha = 0.3; poly([[cx + w * 0.03, base - h * 1.1], [cx + w * 0.2, base], [cx + w, base], [cx + w, base - h * 1.1]], "#1c2c3c"); c.restore(); c.globalAlpha = 1;
    // snow runs down the gullies in long fingers
    const fingers = (k, off, len, a) => { c.globalAlpha = a; c.fillStyle = k; c.beginPath(); c.moveTo(cx - w * 0.6, base - h * 1.2); for (let i = 0; i <= 64; i++) { const t = (i / 64 - 0.5) * 0.92; const y = base - h + h * (0.27 + Math.abs(t) * 0.62) + (i % 2 ? rr(0.02, len) : -rr(0.0, 0.07)) * h; c.lineTo(cx + t * w + off, y); } c.lineTo(cx + w * 0.6, base - h * 1.2); c.closePath(); c.fill(); };
    fingers(snowSh, 5, 0.2, 0.75); seed = 99; fingers(snow, 0, 0.13, 1);
    c.save(); c.filter = "blur(6px)"; c.globalAlpha = 0.4; poly([[cx + w * 0.04, base - h * 1.1], [cx + w * 0.12, base - h * 0.3], [cx + w, base - h * 0.3], [cx + w, base - h * 1.1]], snowSh); c.restore();
    c.restore();
  }

  // ridge of conifers and round crowns
  function trees(y, amp, th, col, edge, dens = 1) {
    const n = noise(257, 0.52); const yy = (x) => y - n[Math.min(256, Math.max(0, Math.floor((x / W) * 256)))] * amp;
    const base = []; for (let x = 0; x <= W; x += 8) base.push([x, yy(x)]);
    poly([[0, H], ...base, [W, H]], lg(0, y - amp, 0, y + th * 4, [[0, col], [1, edge]]));
    c.fillStyle = col;
    for (let x = -10; x < W + 10; x += (th * 0.33) / dens) {
      const h = th * rr(0.5, 1.15), b = yy(x) + 5, w = h * rr(0.2, 0.3);
      if (R() < 0.72) { c.beginPath(); c.moveTo(x, b - h); for (let k = 1; k <= 5; k++) { c.lineTo(x + w * (k / 5), b - h + h * (k / 5)); c.lineTo(x + w * (k / 5) * 0.55, b - h + h * (k / 5) - h * 0.02); } c.lineTo(x, b); for (let k = 5; k >= 1; k--) { c.lineTo(x - w * (k / 5) * 0.55, b - h + h * (k / 5) - h * 0.02); c.lineTo(x - w * (k / 5), b - h + h * (k / 5)); } c.fill(); }
      else for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + rr(-w, w), b - h * rr(0.15, 0.55), h * rr(0.12, 0.22), 0, TAU); c.fill(); }
    }
  }

  // sweeping tiled roof with upturned eaves
  function roof(cx, ey, w, h, rw, pal, s) {
    const L = cx - w / 2, Q = cx + w / 2, l = cx - rw / 2, q = cx + rw / 2, up = h * 0.3;
    const shape = () => { c.beginPath(); c.moveTo(L, ey - up); c.quadraticCurveTo(L + (l - L) * 0.72, ey - h * 0.16, l, ey - h); c.lineTo(q, ey - h); c.quadraticCurveTo(Q - (Q - q) * 0.72, ey - h * 0.16, Q, ey - up); c.quadraticCurveTo(cx + w * 0.3, ey + h * 0.07, cx, ey + h * 0.07); c.quadraticCurveTo(cx - w * 0.3, ey + h * 0.07, L, ey - up); c.closePath(); };
    // underside
    c.save(); c.translate(0, h * 0.12); shape(); c.fillStyle = pal.under; c.fill(); c.restore();
    shape(); c.fillStyle = lg(L, 0, Q, 0, [[0, pal.tileLit], [0.5, pal.tile], [1, pal.tileDk]]); c.fill();
    c.save(); shape(); c.clip();
    const n = Math.round(w / (s * 7)); c.lineWidth = s * 1.7;
    for (let i = 0; i <= n; i++) { const t = i / n, xt = l + (q - l) * t, xb = L + (Q - L) * t, bend = (xb - xt) * 0.32; c.strokeStyle = i % 2 ? pal.tileDk : pal.tileLit; c.globalAlpha = i % 2 ? 0.75 : 0.4; c.beginPath(); c.moveTo(xt, ey - h); c.quadraticCurveTo(xt + bend, ey - h * 0.3, xb, ey + h * 0.1); c.stroke(); }
    c.globalAlpha = 0.25; c.strokeStyle = pal.tileDk; c.lineWidth = s; for (let k = 1; k < 7; k++) { c.beginPath(); c.moveTo(L, ey - up - h * 0.12 * k); c.quadraticCurveTo(cx, ey + h * 0.1 - h * 0.135 * k * 1.1, Q, ey - up - h * 0.12 * k); c.stroke(); }
    c.restore();
    // lit eave line, ridge and end ornaments
    c.strokeStyle = pal.rim; c.lineWidth = s * 2.4; c.beginPath(); c.moveTo(L, ey - up); c.quadraticCurveTo(cx - w * 0.3, ey + h * 0.07, cx, ey + h * 0.07); c.quadraticCurveTo(cx + w * 0.3, ey + h * 0.07, Q, ey - up); c.stroke();
    c.fillStyle = pal.tileDk; c.fillRect(l - s * 5, ey - h - s * 7, rw + s * 10, s * 9); c.fillStyle = pal.rim; c.fillRect(l - s * 5, ey - h - s * 8, rw + s * 10, s * 1.8);
    [[l, -1], [q, 1]].forEach(([x, d]) => { c.fillStyle = pal.tileDk; c.beginPath(); c.moveTo(x + d * s * 2, ey - h + s * 3); c.quadraticCurveTo(x + d * s * 14, ey - h - s * 4, x + d * s * 9, ey - h - s * 18); c.quadraticCurveTo(x + d * s * 2, ey - h - s * 10, x - d * s * 5, ey - h - s * 6); c.fill(); });
  }
  const shoji = (x, y, w, h, cols, rows, pal, s) => {
    c.fillStyle = lg(0, y, 0, y + h, [[0, pal.paperTop], [1, pal.paper]]); c.fillRect(x, y, w, h);
    c.strokeStyle = pal.wood; c.lineWidth = s * 1.5; for (let i = 0; i <= cols; i++) { c.beginPath(); c.moveTo(x + (w * i) / cols, y); c.lineTo(x + (w * i) / cols, y + h); c.stroke(); } for (let i = 0; i <= rows; i++) { c.beginPath(); c.moveTo(x, y + (h * i) / rows); c.lineTo(x + w, y + (h * i) / rows); c.stroke(); }
    c.lineWidth = s * 4; c.strokeRect(x, y, w, h);
  };
  function hall(cx, gy, s, pal, floors = 2) {
    const deck = (y, w) => { c.fillStyle = pal.wood; c.fillRect(cx - w / 2, y, w, s * 9); c.fillStyle = pal.rim; c.globalAlpha = 0.8; c.fillRect(cx - w / 2, y, w, s * 2); c.globalAlpha = 1; };
    const storey = (y, w, h, bays) => {
      c.fillStyle = pal.wall; c.fillRect(cx - w / 2, y - h, w, h);
      const b = w / bays; for (let i = 0; i < bays; i++) shoji(cx - w / 2 + b * i + s * 6, y - h + s * 12, b - s * 12, h - s * 20, 4, 5, pal, s);
      for (let i = 0; i <= bays; i++) { c.fillStyle = pal.post; c.fillRect(cx - w / 2 + b * i - s * 4, y - h, s * 8, h); c.fillStyle = pal.rim; c.globalAlpha = 0.5; c.fillRect(cx - w / 2 + b * i - s * 4, y - h, s * 1.6, h); c.globalAlpha = 1; }
    };
    const rail = (y, w) => { c.fillStyle = pal.post; for (let x = -w / 2; x <= w / 2; x += s * 17) c.fillRect(cx + x - s * 1.5, y - s * 24, s * 3, s * 24); c.fillRect(cx - w / 2 - s * 8, y - s * 27, w + s * 16, s * 4); c.fillRect(cx - w / 2 - s * 4, y - s * 13, w + s * 8, s * 2.5); };
    // stilts
    c.fillStyle = pal.post; for (let i = 0; i <= 8; i++) c.fillRect(cx - s * 230 + i * s * 57.5 - s * 5, gy, s * 10, s * 120);
    deck(gy, s * 520); storey(gy, s * 380, s * 104, 5); rail(gy, s * 505);
    roof(cx, gy - s * 96, s * 600, s * 92, s * 270, pal, s);
    if (floors > 1) { deck(gy - s * 186, s * 310); storey(gy - s * 186, s * 236, s * 74, 3); rail(gy - s * 186, s * 300); roof(cx, gy - s * 252, s * 420, s * 112, s * 170, pal, s); }
    // lanterns under the eaves
    for (const dx of [-222, -120, 120, 222]) lantern(cx + dx * s, gy - s * 74, s * 0.9, pal);
  }
  function lantern(x, y, s, pal) {
    blur(s * 14, () => { c.globalAlpha = 0.75; c.fillStyle = "#ff9a45"; c.beginPath(); c.arc(x, y, s * 26, 0, TAU); c.fill(); });
    c.fillStyle = lg(x - 10 * s, 0, x + 10 * s, 0, [[0, "#ffd58c"], [0.6, "#f0653a"], [1, "#a82c1c"]]); c.beginPath(); c.ellipse(x, y, s * 11, s * 15, 0, 0, TAU); c.fill();
    c.fillStyle = pal.tileDk; c.fillRect(x - s * 6, y - s * 17, s * 12, s * 4); c.fillRect(x - s * 6, y + s * 13, s * 12, s * 4); c.fillRect(x - s * 0.7, y - s * 28, s * 1.4, s * 12);
  }

  // branches, then foliage from dark (back) to light (front, sun side)
  function limb(x, y, a, len, w, depth, bend, tips, col) {
    let px = x, py = y; const seg = 9; c.strokeStyle = col; c.lineCap = "round";
    for (let i = 0; i < seg; i++) { a += rr(-bend, bend); const nx = px + Math.cos(a) * (len / seg), ny = py + Math.sin(a) * (len / seg); c.lineWidth = Math.max(1, w * (1 - (i / seg) * 0.55)); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny; if (depth > 0 && i > 1 && R() < 0.6) limb(px, py, a + pick([-1, 1]) * rr(0.45, 1.05), len * rr(0.35, 0.6), w * 0.5 * (1 - i / seg / 2), depth - 1, bend, tips, col); if (depth === 0 && i > 2) tips.push([px, py]); }
    tips.push([px, py]);
  }
  function blossoms(tips, r, pal, per = 10) {
    const pts = []; tips.forEach(([x, y]) => { for (let i = 0; i < per; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 2.6; pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75, d]); } });
    pal.forEach((k, j) => pts.forEach(([x, y]) => { if (R() < [1, 0.75, 0.5, 0.2][j]) { c.fillStyle = k; const s = r * rr(0.35, 0.8) * (1 - j * 0.14), ox = -j * r * 0.18, oy = -j * r * 0.28; if (s < 3.2) { c.beginPath(); c.arc(x + ox, y + oy, s, 0, TAU); c.fill(); } else { const t = R() * TAU; for (let p = 0; p < 5; p++) { c.beginPath(); c.ellipse(x + ox + Math.cos(t + (p * TAU) / 5) * s * 0.55, y + oy + Math.sin(t + (p * TAU) / 5) * s * 0.55, s * 0.52, s * 0.38, t + (p * TAU) / 5, 0, TAU); c.fill(); } } } }));
  }
  const SAKURA = ["#b7647a", "#e39aac", "#f8c9d2", "#fff0f0"];
  const sakura = (x, y, a, len, w, r, depth = 2, per = 9, pal = SAKURA) => { const t = []; limb(x, y, a, len, w, depth, 0.13, t, "#2b1d1c"); blossoms(t, r, pal, per); };
  function pine(x, y, a, len, w, r, cols) {
    const t = []; limb(x, y, a, len, w, 2, 0.16, t, "#17120f");
    const pads = t.filter(() => R() < 0.75);
    cols.forEach((k, j) => { c.strokeStyle = k; c.lineWidth = Math.max(1, r * 0.055); pads.forEach(([px, py]) => { for (let i = 0; i < 46; i++) { const ox = rr(-r, r), an = -Math.PI / 2 + ox / r + rr(-0.5, 0.5), l = r * rr(0.35, 0.6), yy = py + (ox * ox) / r * 0.22 - j * r * 0.14; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(px + ox, yy); c.lineTo(px + ox + Math.cos(an) * l, yy + Math.sin(an) * l); c.stroke(); } }); }); c.globalAlpha = 1;
  }
  const petals = (n, s) => { for (let i = 0; i < n; i++) { c.save(); c.translate(rr(0, W), rr(0, H)); c.rotate(R() * TAU); c.globalAlpha = rr(0.6, 1); c.fillStyle = pick(["#f8c9d2", "#e9a1b0", "#fff0f0"]); const k = s * rr(0.5, 1.3); c.beginPath(); c.moveTo(0, -k); c.quadraticCurveTo(k * 0.9, -k * 0.2, 0, k); c.quadraticCurveTo(-k * 0.9, -k * 0.2, 0, -k); c.fill(); c.restore(); } };
  const birds = (x, y, n, s, col) => { c.strokeStyle = col; c.lineWidth = s * 0.16; for (let i = 0; i < n; i++) { const bx = x + rr(-s * 9, s * 9), by = y + rr(-s * 4, s * 4), k = s * rr(0.6, 1.1); c.beginPath(); c.moveTo(bx - k, by - k * 0.35); c.quadraticCurveTo(bx - k * 0.4, by - k * 0.5, bx, by); c.quadraticCurveTo(bx + k * 0.4, by - k * 0.5, bx + k, by - k * 0.3); c.stroke(); } };
  function grain(a) { const d = c.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (R() - 0.5) * a; p[i] += n; p[i + 1] += n; p[i + 2] += n; } c.putImageData(d, 0, 0); }
  function reflect(y, tint, a) { // mirror what is above the waterline
    const t = document.createElement("canvas"); t.width = W; t.height = H - y; const k = t.getContext("2d"); k.translate(0, y); k.scale(1, -1); k.drawImage(canvas, 0, 0);
    c.save(); c.filter = "blur(2px)"; for (let r = 0; r < H - y; r += 3) { const o = Math.sin(r * 0.35) * (1 + r * 0.03) + rr(-1, 1); c.drawImage(t, 0, r, W, 3, o, y + r, W, 3.5); } c.restore();
    c.globalAlpha = a; c.fillStyle = tint; c.fillRect(0, y, W, H - y); c.globalAlpha = 1;
    c.fillStyle = "#fff4e0"; for (let i = 0; i < 170; i++) { const q = R(); c.globalAlpha = rr(0.05, 0.35); c.fillRect(rr(0, W), y + 3 + q * q * (H - y), rr(12, 90) * (0.4 + q), 1 + q * 2.4); } c.globalAlpha = 1;
  }
  function torii(cx, gy, s, a, b) {
    const post = (d) => { c.fillStyle = lg(cx + d * 88 * s - 12 * s, 0, cx + d * 88 * s + 12 * s, 0, [[0, a], [1, b]]); poly([[cx + d * 82 * s - 9 * s, gy - 210 * s], [cx + d * 82 * s + 9 * s, gy - 210 * s], [cx + d * 94 * s + 12 * s, gy], [cx + d * 94 * s - 12 * s, gy]]); c.fill(); c.fillStyle = "#1a1512"; c.fillRect(cx + d * 94 * s - 14 * s, gy - 26 * s, 28 * s, 26 * s); };
    post(-1); post(1);
    c.fillStyle = b; c.fillRect(cx - 116 * s, gy - 166 * s, 232 * s, 15 * s); c.fillStyle = a; c.fillRect(cx - 116 * s, gy - 166 * s, 232 * s, 5 * s);
    c.fillStyle = "#1a1512"; c.fillRect(cx - 13 * s, gy - 200 * s, 26 * s, 36 * s); c.fillStyle = "#d9a441"; c.fillRect(cx - 9 * s, gy - 196 * s, 18 * s, 28 * s);
    const beam = (y, h, w, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(cx - w, y - 15 * s); c.quadraticCurveTo(cx, y + 7 * s, cx + w, y - 15 * s); c.lineTo(cx + w - 5 * s, y + h - 13 * s); c.quadraticCurveTo(cx, y + h + 6 * s, cx - w + 5 * s, y + h - 13 * s); c.fill(); };
    beam(gy - 224 * s, 18 * s, 138 * s, a); beam(gy - 238 * s, 14 * s, 150 * s, "#241a17");
  }
  function stoneLantern(x, gy, s) {
    const g = lg(x - 40 * s, 0, x + 40 * s, 0, [[0, "#a9a794"], [0.5, "#77786d"], [1, "#43483f"]]);
    poly([[x - 34 * s, gy], [x + 34 * s, gy], [x + 24 * s, gy - 16 * s], [x - 24 * s, gy - 16 * s]], g); c.fillRect(x - 10 * s, gy - 84 * s, 20 * s, 70 * s);
    poly([[x - 26 * s, gy - 92 * s], [x + 26 * s, gy - 92 * s], [x + 14 * s, gy - 78 * s], [x - 14 * s, gy - 78 * s]], g); c.fillRect(x - 19 * s, gy - 126 * s, 38 * s, 35 * s);
    blur(12 * s, () => { c.fillStyle = "#ffb454"; c.globalAlpha = 0.9; c.beginPath(); c.arc(x, gy - 108 * s, 20 * s, 0, TAU); c.fill(); }); c.fillStyle = "#ffe2a0"; c.fillRect(x - 9 * s, gy - 119 * s, 18 * s, 21 * s);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 46 * s, gy - 122 * s); c.quadraticCurveTo(x - 18 * s, gy - 134 * s, x - 8 * s, gy - 154 * s); c.lineTo(x + 8 * s, gy - 154 * s); c.quadraticCurveTo(x + 18 * s, gy - 134 * s, x + 46 * s, gy - 122 * s); c.closePath(); c.fill(); c.beginPath(); c.arc(x, gy - 160 * s, 8 * s, 0, TAU); c.fill();
    c.fillStyle = "#6c8a45"; for (let i = 0; i < 26; i++) { c.globalAlpha = 0.6; c.beginPath(); c.arc(x + rr(-40, 40) * s, gy - rr(121, 128) * s, rr(1, 4) * s, 0, TAU); c.fill(); } c.globalAlpha = 1;
  }
  const shrub = (x, y, r, cols) => cols.forEach((k, j) => { c.fillStyle = k; for (let i = 0; i < 70; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * (1 - j * 0.17); c.beginPath(); c.arc(x - j * r * 0.1 + Math.cos(a) * d * 1.35, y - j * r * 0.14 + Math.sin(a) * d * 0.72, r * rr(0.07, 0.17), 0, TAU); c.fill(); } });

  const DUSK = { tile: "#3a4146", tileLit: "#6b6a66", tileDk: "#1c2226", rim: "#f2b277", under: "#1a1210", wall: "#2b1a14", post: "#4a261b", wood: "#2f1a13", paperTop: "#ffd88f", paper: "#f59e55" };

  if (name === "fuji") {
    sky([[0, "#c9c7b8"], [0.35, "#ecd9b9"], [0.7, "#f6c193"], [1, "#eb9b74"]]);
    streaks(H * 0.05, H * 0.4, 22, "#fff3dc", 0.55);
    sun(W * 0.655, H * 0.335, H * 0.27, "#bf3526", "#ef7a53");
    cloud(W * 0.16, H * 0.43, W * 0.13, "#fff2dc", "#f7d2ac", "#dba487"); cloud(W * 0.9, H * 0.33, W * 0.1, "#fff0da", "#f6cba6", "#d79a82");
    mountain(W * 0.38, H * 0.72, H * 0.52, W * 0.42, "#5f7484", "#b78f83", "#fffaf0", "#a9b4bf");
    mist(H * 0.62, H * 0.1, "#f8cfa6", 0.9);
    trees(H * 0.655, H * 0.06, H * 0.035, "#7d7a74", "#a88873"); mist(H * 0.68, H * 0.06, "#f3c29b", 0.75);
    trees(H * 0.715, H * 0.07, H * 0.06, "#4c5c57", "#6f6c5f"); mist(H * 0.76, H * 0.06, "#dba583", 0.5);
    trees(H * 0.79, H * 0.08, H * 0.1, "#2b3c37", "#1e2c29");
    hall(W * 0.785, H * 0.82, W / 1450, DUSK);
    mist(H * 0.88, H * 0.05, "#c98f6d", 0.25);
    trees(H * 0.93, H * 0.05, H * 0.12, "#16211f", "#0d1514", 1.3);
    birds(W * 0.52, H * 0.16, 7, W * 0.009, "#3c3431");
    seed = 21; pine(-W * 0.02, H * 0.07, 0.1, W * 0.2, W * 0.013, W * 0.026, ["#14211d", "#22372e", "#3d5a44"]);
    sakura(W * 1.02, H * 0.0, 2.85, W * 0.21, W * 0.01, W * 0.0075); sakura(W * 1.02, H * 0.98, 3.5, W * 0.2, W * 0.01, W * 0.0085);
    petals(60, W * 0.005);
  }
  if (name === "torii") {
    sky([[0, "#9fc0c4"], [0.4, "#dfe0c9"], [0.75, "#fbd3a8"], [1, "#f3a987"]]);
    sun(W * 0.63, H * 0.36, H * 0.2, "#c83c2a", "#f58a5f");
    cloud(W * 0.2, H * 0.36, W * 0.17, "#fffaf0", "#fbdcc0", "#e2ab98"); cloud(W * 0.93, H * 0.3, W * 0.14, "#fffaf0", "#fadabf", "#dfa595"); streaks(H * 0.08, H * 0.3, 14, "#fff", 0.5);
    mountain(W * 0.3, H * 0.66, H * 0.34, W * 0.36, "#6f8a9a", "#c3a095", "#fffaf0", "#b3c0ca");
    trees(H * 0.625, H * 0.05, H * 0.035, "#7f918c", "#b59a88"); mist(H * 0.64, H * 0.05, "#fbd8b4", 0.8); trees(H * 0.655, H * 0.03, H * 0.045, "#45605a", "#6c7a6c");
    torii(W * 0.66, H * 0.71, H / 560, "#d9472f", "#8d2318");
    reflect(Math.round(H * 0.67), "#5f8f98", 0.25);
    torii(W * 0.66, H * 0.71, H / 560, "#d9472f", "#8d2318");
    shrub(W * 0.05, H * 0.95, W * 0.09, ["#1d3329", "#345442", "#5f8050"]); shrub(W * 0.95, H * 0.98, W * 0.08, ["#1d3329", "#345442", "#5f8050"]);
    stoneLantern(W * 0.9, H * 0.93, H / 640);
    sakura(-W * 0.02, H * 0.02, 0.35, W * 0.34, W * 0.014, W * 0.009); sakura(W * 1.02, H * 0.05, 2.7, W * 0.22, W * 0.011, W * 0.0085);
    petals(70, W * 0.006);
  }
  if (name === "garden") {
    sky([[0, "#a9cdd0"], [0.6, "#e6ead2"], [1, "#f7e2bd"]]);
    cloud(W * 0.68, H * 0.25, W * 0.2, "#fff", "#eaf0ea", "#bfd3d3"); cloud(W * 0.2, H * 0.2, W * 0.15, "#fff", "#eaf0ea", "#bfd3d3");
    trees(H * 0.42, H * 0.08, H * 0.1, "#8fae9d", "#b9c9a4"); mist(H * 0.45, H * 0.07, "#eef0d8", 0.7);
    hall(W * 0.27, H * 0.55, W / 2100, { ...DUSK, tile: "#4d5a60", tileLit: "#8b979a", tileDk: "#2b363c", rim: "#e9d9b8", paperTop: "#fffaf0", paper: "#f2dfb8" }, 1);
    trees(H * 0.56, H * 0.05, H * 0.08, "#4d7a5a", "#5f8a58", 1.2);
    // pond
    reflect(Math.round(H * 0.6), "#6fa9a5", 0.35);
    // moss banks and stones
    [[0, 0.66, 0.16], [0.13, 0.63, 0.08], [1, 0.64, 0.2], [0.8, 0.61, 0.09]].forEach(([x, y, r]) => shrub(W * x, H * y, W * r, ["#2c4c36", "#4d7546", "#86a65a"]));
    // arched red bridge
    const bx = W * 0.56, by = H * 0.67, bw = W * 0.2, ar = (o) => { c.beginPath(); c.moveTo(bx - bw, by - o); c.quadraticCurveTo(bx, by - H * 0.24 - o, bx + bw, by - o); };
    c.lineCap = "butt"; c.strokeStyle = "#3a1712"; c.lineWidth = H * 0.036; ar(0); c.stroke(); c.strokeStyle = "#c7402c"; c.lineWidth = H * 0.02; ar(H * 0.012); c.stroke();
    for (let i = 0; i <= 10; i++) { const t = i / 10, x = (1 - t) ** 2 * (bx - bw) + 2 * t * (1 - t) * bx + t * t * (bx + bw), y = (1 - t) ** 2 * by + 2 * t * (1 - t) * (by - H * 0.24) + t * t * by; c.fillStyle = "#a83022"; c.fillRect(x - W * 0.004, y - H * 0.1, W * 0.008, H * 0.1); c.fillStyle = "#2a1512"; c.fillRect(x - W * 0.005, y - H * 0.108, W * 0.01, H * 0.012); }
    c.strokeStyle = "#e05a3e"; c.lineWidth = H * 0.013; ar(H * 0.088); c.stroke(); c.lineWidth = H * 0.007; ar(H * 0.05); c.stroke();
    shrub(W * 0.02, H * 0.93, W * 0.13, ["#1f3a2b", "#3f653d", "#7a9a50"]); shrub(W * 0.97, H * 0.95, W * 0.12, ["#1f3a2b", "#3f653d", "#7a9a50"]);
    c.fillStyle = lg(0, H * 0.8, 0, H, [[0, "#a3a493"], [1, "#54594f"]]); [[0.2, 0.95, 0.06], [0.33, 0.98, 0.05], [0.8, 0.96, 0.05]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(W * x, H * y, W * r, W * r * 0.55, 0, 0, TAU); c.fill(); });
    stoneLantern(W * 0.12, H * 0.92, H / 520);
    // koi and lily pads
    for (let i = 0; i < 12; i++) { c.fillStyle = pick(["#4f8457", "#6d9c5c"]); const x = W * rr(0.3, 0.75), y = H * rr(0.8, 0.96); c.beginPath(); c.ellipse(x, y, W * 0.016, H * 0.009, 0, 0.3, TAU); c.lineTo(x, y); c.fill(); }
    [[0.48, 0.85, 0.2], [0.58, 0.91, -0.3], [0.67, 0.84, 2.8]].forEach(([x, y, a]) => { c.save(); c.translate(W * x, H * y); c.rotate(a); c.fillStyle = "#f4efe4"; c.beginPath(); c.ellipse(0, 0, W * 0.02, H * 0.011, 0, 0, TAU); c.fill(); poly([[-W * 0.017, 0], [-W * 0.032, -H * 0.014], [-W * 0.028, H * 0.013]], "#f0b49c"); c.fillStyle = "#e2492d"; c.beginPath(); c.ellipse(W * 0.007, 0, W * 0.008, H * 0.01, 0, 0, TAU); c.ellipse(-W * 0.008, 0, W * 0.004, H * 0.008, 0, 0, TAU); c.fill(); c.restore(); });
    sakura(W * 1.03, H * 0.62, 4.15, W * 0.42, W * 0.024, W * 0.0095, 3, 5); sakura(-W * 0.02, H * 0.04, 0.3, W * 0.24, W * 0.01, W * 0.0085);
    petals(80, W * 0.006);
  }
  if (name === "night") {
    sky([[0, "#0d1a2c"], [0.5, "#1d3550"], [0.85, "#48617a"], [1, "#8b7f8c"]]);
    for (let i = 0; i < 260; i++) { c.globalAlpha = rr(0.2, 1); c.fillStyle = pick(["#fff", "#ffe9c4", "#cfe3ff"]); c.beginPath(); c.arc(rr(0, W), rr(0, H * 0.6), rr(0.4, 1.9), 0, TAU); c.fill(); } c.globalAlpha = 1;
    blur(H * 0.09, () => { c.globalAlpha = 0.6; c.fillStyle = "#ffe9bf"; c.beginPath(); c.arc(W * 0.6, H * 0.32, H * 0.27, 0, TAU); c.fill(); });
    c.fillStyle = "#fdf0cf"; c.beginPath(); c.arc(W * 0.6, H * 0.32, H * 0.21, 0, TAU); c.fill(); c.save(); c.clip(); c.fillStyle = "#ecd9ac"; for (let i = 0; i < 16; i++) { c.globalAlpha = 0.35; c.beginPath(); c.arc(W * 0.6 + rr(-1, 1) * H * 0.2, H * 0.32 + rr(-1, 1) * H * 0.2, rr(0.01, 0.06) * H, 0, TAU); c.fill(); } c.restore();
    cloud(W * 0.36, H * 0.45, W * 0.14, "#7c93a8", "#506a83", "#30475f"); cloud(W * 0.84, H * 0.47, W * 0.13, "#7c93a8", "#506a83", "#30475f");
    mountain(W * 0.2, H * 0.74, H * 0.4, W * 0.36, "#30475e", "#51647a", "#d7e4ee", "#7f97ae");
    trees(H * 0.68, H * 0.06, H * 0.05, "#2a4152", "#40566a"); mist(H * 0.72, H * 0.06, "#7f92a6", 0.5); trees(H * 0.77, H * 0.06, H * 0.09, "#15262f", "#0f1c24");
    hall(W * 0.62, H * 0.84, W / 1700, { ...DUSK, rim: "#8fb0cb", tileLit: "#52677a", tile: "#2a3947", tileDk: "#111b25" });
    trees(H * 0.95, H * 0.05, H * 0.1, "#0b151a", "#070d10", 1.3);
    // bamboo close to us
    [[0.03, 26], [0.085, 17], [0.93, 22], [0.98, 30]].forEach(([x, w]) => { const k = (w * W) / 1600; c.fillStyle = lg(W * x, 0, W * x + k, 0, [[0, "#4f7a5a"], [0.4, "#2c4d3c"], [1, "#12241d"]]); c.fillRect(W * x, 0, k, H); c.fillStyle = "#0d1a15"; for (let y = rr(0, 60); y < H; y += H * 0.15) { c.fillRect(W * x - 1, y, k + 2, 3); c.fillStyle = "#7fa583"; c.fillRect(W * x, y + 3, k, 1.6); c.fillStyle = "#0d1a15"; } });
    for (let i = 0; i < 170; i++) { const L = R() < 0.5, x = L ? rr(-0.02, 0.2) * W : rr(0.84, 1.02) * W, y = rr(0, 0.5) * H, a = rr(0.5, 2.4), l = W * rr(0.02, 0.05); c.fillStyle = pick(["#1b3529", "#2f5641", "#13261e", "#4a7758"]); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a - 0.2) * l * 0.5, y + Math.sin(a - 0.2) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.quadraticCurveTo(x + Math.cos(a + 0.2) * l * 0.5, y + Math.sin(a + 0.2) * l * 0.5, x, y); c.fill(); }
    for (let i = 0; i < 26; i++) { const x = rr(0.05, 0.95) * W, y = rr(0.6, 0.97) * H; blur(6, () => { c.fillStyle = "#e9f58c"; c.globalAlpha = 0.8; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); }); c.fillStyle = "#fbffd9"; c.beginPath(); c.arc(x, y, 1.9, 0, TAU); c.fill(); }
  }
  if (name === "room") {
    // the garden outside
    sky([[0, "#bcd6cf"], [0.7, "#f3ebc8"], [1, "#f6dfae"]]); cloud(W * 0.5, H * 0.22, W * 0.16, "#fff", "#f1efdf", "#cfdbd0");
    mountain(W * 0.42, H * 0.5, H * 0.24, W * 0.2, "#8aa3a8", "#cbbd9f", "#fff", "#c2ced0");
    trees(H * 0.47, H * 0.05, H * 0.06, "#8fb08c", "#b8c78f"); mist(H * 0.5, H * 0.05, "#f7efcf", 0.7); trees(H * 0.56, H * 0.04, H * 0.09, "#4f7f55", "#76994f", 1.3);
    c.fillStyle = lg(0, H * 0.55, 0, H * 0.7, [[0, "#9db865"], [1, "#5f8445"]]); c.fillRect(0, H * 0.57, W, H * 0.2);
    shrub(W * 0.34, H * 0.61, W * 0.05, ["#2f5538", "#55813f", "#97b657"]); shrub(W * 0.62, H * 0.63, W * 0.06, ["#2f5538", "#55813f", "#97b657"]); stoneLantern(W * 0.56, H * 0.66, H / 900);
    sakura(W * 0.78, H * 0.5, 3.9, W * 0.3, W * 0.014, W * 0.0075, 3, 5); petals(50, W * 0.0045);
    // walls, beams, ceiling
    const wood = "#4a2a1c", dk = "#28160f";
    poly([[0, 0], [W, 0], [W, H * 0.1], [0, H * 0.1]], lg(0, 0, 0, H * 0.1, [[0, "#1d110c"], [1, "#3c2216"]]));
    const P = { paperTop: "#fff3d6", paper: "#f6d7a0", wood: "#6b4129" };
    [[0, 0.13], [0.135, 0.13]].forEach(([x, w]) => shoji(W * x, H * 0.14, W * w, H * 0.58, 4, 8, P, W / 900)); [[0.735, 0.13], [0.87, 0.13]].forEach(([x, w]) => shoji(W * x, H * 0.14, W * w, H * 0.58, 4, 8, P, W / 900));
    // branch shadows on the paper doors
    c.save(); c.beginPath(); c.rect(0, H * 0.14, W * 0.265, H * 0.58); c.rect(W * 0.735, H * 0.14, W * 0.265, H * 0.58); c.clip(); c.globalAlpha = 0.17; c.filter = "blur(3px)"; const sh = []; limb(W * 0.27, H * 0.2, 2.7, W * 0.24, W * 0.008, 2, 0.15, sh, "#3a2016"); limb(W * 0.74, H * 0.24, 0.4, W * 0.24, W * 0.008, 2, 0.15, sh, "#3a2016"); c.fillStyle = "#3a2016"; sh.forEach(([x, y]) => { for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + rr(-14, 14), y + rr(-12, 12), rr(3, 8), 0, TAU); c.fill(); } }); c.restore();
    c.fillStyle = wood; c.fillRect(0, H * 0.095, W, H * 0.05); c.fillStyle = "#8a5736"; c.fillRect(0, H * 0.138, W, H * 0.006); [0.265, 0.725].forEach((x) => { c.fillStyle = lg(W * x, 0, W * (x + 0.012), 0, [[0, "#8a5736"], [1, dk]]); c.fillRect(W * x, H * 0.1, W * 0.012, H * 0.64); });
    // veranda edge, then tatami in perspective
    c.fillStyle = lg(0, H * 0.7, 0, H * 0.76, [[0, "#a86f43"], [1, "#5a3321"]]); c.fillRect(0, H * 0.7, W, H * 0.06);
    c.fillStyle = lg(0, H * 0.75, 0, H, [[0, "#d9c481"], [1, "#a08649"]]); c.fillRect(0, H * 0.75, W, H * 0.25);
    c.strokeStyle = "#394a35"; c.lineWidth = W * 0.005; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(W * (0.5 + i * 0.13), H * 0.75); c.lineTo(W * (0.5 + i * 0.24), H); c.stroke(); } c.beginPath(); c.moveTo(0, H * 0.85); c.lineTo(W, H * 0.85); c.stroke();
    // sun falling through the doors
    blur(5, () => { c.globalCompositeOperation = "soft-light"; c.fillStyle = "#fff6cf"; [[0.27, 0.36], [0.38, 0.48], [0.5, 0.6], [0.62, 0.72]].forEach(([a, b]) => poly([[W * a, H * 0.75], [W * b, H * 0.75], [W * (b * 1.25 - 0.22), H], [W * (a * 1.25 - 0.26), H]], "#fff6cf")); });
    blur(26, () => { c.globalCompositeOperation = "screen"; c.globalAlpha = 0.2; poly([[W * 0.62, 0], [W * 0.78, 0], [W * 0.45, H], [W * 0.1, H]], "#ffe2a4"); });
    lantern(W * 0.5, H * 0.23, W / 1100, DUSK);
  }
  if (name === "branch") { // transparent corner spray for light and dark pages
    seed = 40; sakura(W * 1.02, H * 0.9, 3.75, W * 0.95, W * 0.02, W * 0.016, 2, 3); return;
  }
  // soft light from the bright side, edge falloff, grain
  c.save(); c.globalCompositeOperation = "soft-light"; const g = c.createRadialGradient(W * 0.62, H * 0.35, H * 0.1, W * 0.55, H * 0.5, W * 0.7); g.addColorStop(0, "rgba(255,240,205,.45)"); g.addColorStop(1, "rgba(30,20,30,.4)"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  grain(9);
}
