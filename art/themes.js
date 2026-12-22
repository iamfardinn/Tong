// Profile themes for PoraShona: one scene per theme, painted from scratch.
// Inspired by poster styles students love; no characters, logos or titles from them.
// Fonts used here are loaded by render-themes.cjs (all SIL OFL / Apache 2.0).
function themeArt(name, w, h, canvas) {
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext("2d");
  let seed = 11 + name.length * 97;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const R = (a, b) => a + rnd() * (b - a);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a /= 2; } return s; };
  const S = w / 1200; // everything is designed at 1200 wide

  // ---------- shared helpers ----------
  const grain = (amt, mono = true, alpha = 1) => {
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * amt;
      if (mono) { d[i] += n; d[i + 1] += n; d[i + 2] += n; } else { d[i] += n; d[i + 1] += (rnd() - 0.5) * amt; d[i + 2] += (rnd() - 0.5) * amt; }
      d[i + 3] = d[i + 3] * alpha + 255 * (1 - alpha);
    }
    g.putImageData(im, 0, 0);
  };
  const halftone = (x0, y0, x1, y1, step, color, size, angle = 0.4) => {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = color;
    const c = Math.cos(angle), s = Math.sin(angle), D = Math.hypot(w, h);
    for (let u = -D; u < D; u += step) for (let v = -D; v < D; v += step) {
      const x = u * c - v * s + w / 2, y = u * s + v * c + h / 2;
      if (x < x0 - step || x > x1 + step || y < y0 - step || y > y1 + step) continue;
      const r = size(x, y) * step * 0.62;
      if (r > 0.25) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }
    g.restore();
  };
  const tornRect = (x, y, rw, rh, fill, jag = 8) => {
    g.beginPath(); const pts = [];
    const edge = (ax, ay, bx, by) => { const n = Math.max(4, Math.round(Math.hypot(bx - ax, by - ay) / (10 * S))); for (let i = 0; i < n; i++) { const t = i / n; pts.push([lerp(ax, bx, t) + R(-jag, jag) * S * (ay === by ? 0 : 1), lerp(ay, by, t) + R(-jag, jag) * S * (ax === bx ? 0 : 1)]); } };
    edge(x, y, x + rw, y); edge(x + rw, y, x + rw, y + rh); edge(x + rw, y + rh, x, y + rh); edge(x, y + rh, x, y);
    pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = fill; g.fill();
  };
  const text = (t, x, y, font, fill, opt = {}) => {
    g.save(); g.translate(x, y); g.rotate(opt.rot ?? 0); g.font = font; g.textAlign = opt.align ?? "center"; g.textBaseline = opt.base ?? "middle";
    if (opt.stroke) { g.lineJoin = "round"; g.lineWidth = opt.lw ?? 10 * S; g.strokeStyle = opt.stroke; g.strokeText(t, 0, 0); }
    if (opt.shadow) { g.fillStyle = opt.shadow; g.fillText(t, opt.sx ?? 6 * S, opt.sy ?? 6 * S); }
    g.fillStyle = fill; g.fillText(t, 0, 0); g.restore();
  };
  const burst = (x, y, r, spikes, fill, stroke) => {
    g.beginPath(); for (let i = 0; i <= spikes * 2; i++) { const a = (i / (spikes * 2)) * Math.PI * 2, rr = i % 2 ? r * R(0.55, 0.7) : r * R(0.95, 1.1); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 5 * S; g.strokeStyle = stroke; g.lineJoin = "round"; g.stroke(); }
  };
  const star = (x, y, r, fill, stroke) => {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 3 * S; g.strokeStyle = stroke; g.stroke(); }
  };
  const scribble = (x, y, rw, rh, color, lw, n = 14) => {
    g.save(); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < n; i++) g.quadraticCurveTo(x + R(0, rw), y + R(0, rh), x + R(0, rw), y + R(0, rh));
    g.stroke(); g.restore();
  };
  const textLines = (x, y, cw, ch, color, lh = 9) => {
    g.fillStyle = color;
    for (let yy = y; yy < y + ch; yy += lh * S) { let xx = x; while (xx < x + cw) { const ww = R(8, 34) * S; if (xx + ww > x + cw) break; g.fillRect(xx, yy, ww, 3 * S); xx += ww + 5 * S; } }
  };

  // ======================================================================
  if (name === "pitwall") {
    // drafting paper, a technical drawing of a race car, dimension lines everywhere
    g.fillStyle = "#cdc8be"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(120,105,80,${R(0.03, 0.09)})`; g.beginPath(); g.ellipse(R(0, w), R(0, h), R(40, 260) * S, R(30, 180) * S, R(0, 3), 0, 7); g.fill(); }
    g.strokeStyle = "rgba(40,40,40,.13)"; g.lineWidth = 1;
    for (let x = 0; x < w; x += 30 * S) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 30 * S) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const ink = "rgba(28,28,30,.75)";
    g.strokeStyle = ink; g.lineWidth = 1.2 * S;
    const cx = w * 0.5, cy = h * 0.52;
    for (let r = 120; r < 560; r += R(26, 60)) { g.beginPath(); g.arc(cx, cy, r * S, R(0, 1), R(4, 6.3)); g.stroke(); }
    g.beginPath(); g.moveTo(cx - 600 * S, cy); g.lineTo(cx + 600 * S, cy); g.moveTo(cx, cy - 400 * S); g.lineTo(cx, cy + 400 * S); g.stroke();
    // small parts drawings in the corners
    const part = (x, y, r) => { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x, y, r * (1 - k * 0.22), 0, 7); g.stroke(); } for (let a = 0; a < 6.28; a += 0.52) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } };
    part(130 * S, 120 * S, 70 * S); part(1080 * S, 640 * S, 60 * S); part(1060 * S, 120 * S, 40 * S);
    g.font = `500 ${13 * S}px "Chakra Petch"`; g.fillStyle = ink;
    for (let i = 0; i < 40; i++) { const x = R(20, w - 120), y = R(20, h - 20); g.fillText(pick(["R 330", "Ø 18\"", "WB 3600", "A-A", "DRS", "1:10", "Δ 4.2°", "Cx 0.91", "REV 07"]), x, y); }
    for (let i = 0; i < 16; i++) { const y = R(30, h - 30), x0 = R(10, w * 0.4), x1 = x0 + R(120, 400) * S; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x0, y - 6 * S); g.lineTo(x0, y + 6 * S); g.moveTo(x1, y - 6 * S); g.lineTo(x1, y + 6 * S); g.stroke(); }
    // the car, side view, generic open-wheel racer
    g.save(); g.translate(cx - 555 * S, cy - 60 * S); g.scale(S * 1.17, S * 1.17);
    const body = new Path2D("M40 118 L120 112 L260 100 L330 70 L420 62 L470 40 L520 38 L560 60 L640 66 L760 80 L860 88 L900 98 L905 130 L860 140 L700 142 L330 146 L120 146 L40 140 Z");
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 24; g.shadowOffsetY = 18;
    g.fillStyle = "#1c2140"; g.fill(body); g.shadowColor = "transparent";
    g.fillStyle = "#d4252f"; g.fill(new Path2D("M330 70 L420 62 L400 100 L300 104 Z")); g.fill(new Path2D("M600 64 L760 80 L740 104 L620 98 Z"));
    g.fillStyle = "#f2c230"; g.fill(new Path2D("M430 108 L640 104 L650 118 L430 124 Z"));
    g.fillStyle = "#d4252f"; g.fillRect(-10, 120, 70, 24); g.fillRect(-14, 112, 16, 40); // front wing
    g.fillStyle = "#1c2140"; g.fillRect(880, 20, 30, 120); g.fillStyle = "#d4252f"; g.fillRect(860, 14, 92, 26); // rear wing
    g.fillStyle = "#0e0f14"; g.beginPath(); g.arc(495, 46, 22, Math.PI, 0); g.fill(); // helmet
    g.strokeStyle = "#0e0f14"; g.lineWidth = 6; g.beginPath(); g.moveTo(440, 60); g.quadraticCurveTo(500, 18, 560, 56); g.stroke(); // halo
    const wheel = (x) => { g.fillStyle = "#111"; g.beginPath(); g.arc(x, 132, 68, 0, 7); g.fill(); g.strokeStyle = "#e8e2d0"; g.lineWidth = 3; g.beginPath(); g.arc(x, 132, 56, 0.4, 2.2); g.stroke(); g.fillStyle = "#3a3d46"; g.beginPath(); g.arc(x, 132, 34, 0, 7); g.fill(); g.strokeStyle = "#8a8e99"; g.lineWidth = 3; for (let a = 0; a < 6.28; a += 0.63) { g.beginPath(); g.moveTo(x, 132); g.lineTo(x + Math.cos(a) * 32, 132 + Math.sin(a) * 32); g.stroke(); } };
    wheel(150); wheel(790);
    g.font = '700 46px "Chakra Petch"'; g.fillStyle = "#f4efe2"; g.fillText("07", 650, 128);
    g.restore();
    // motion smear behind the car
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,20,24,${R(0.03, 0.12)})`; g.fillRect(cx + R(380, 640) * S, cy + R(-60, 110) * S, R(40, 200) * S, R(1, 4) * S); }
    g.fillStyle = "rgba(255,160,40,.7)"; for (let i = 0; i < 40; i++) g.fillRect(cx + R(-560, -300) * S, cy + R(60, 110) * S, R(2, 6) * S, R(1, 2) * S);
    grain(26, true);
    return;
  }

  if (name === "redsky") {
    // burning red sky over a dark road, storm on the right, lightning, power lines
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#3b1a20"); sky.addColorStop(0.35, "#c62c25"); sky.addColorStop(0.7, "#ef5a2f"); sky.addColorStop(0.86, "#f6a14a"); sky.addColorStop(1, "#f8c46b");
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const cloud = (x, y, r, cols) => { for (let i = 0; i < 26; i++) { const a = R(0, 6.28), d = R(0, r * 0.8); g.fillStyle = pick(cols); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, R(r * 0.25, r * 0.55), 0, 7); g.fill(); } };
    for (let i = 0; i < 26; i++) cloud(R(0, w * 0.75), R(40, h * 0.62), R(80, 170) * S, ["#d8352a", "#b92520", "#e8492f", "#9f1d1c", "#f06a3a"]);
    for (let i = 0; i < 30; i++) cloud(R(w * 0.55, w * 1.05), R(-40, h * 0.7), R(90, 190) * S, ["#2d3b40", "#3d4c52", "#56666a", "#22302f", "#4a2e33"]);
    // cloud edge highlights
    g.strokeStyle = "rgba(255,190,140,.35)"; g.lineWidth = 2 * S; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(R(0, w * 0.8), R(40, h * 0.6), R(30, 80) * S, R(3.4, 4), R(4.4, 5.4)); g.stroke(); }
    // lightning
    const bolt = (x, y, len, ang, wd, depth) => { let px = x, py = y; g.strokeStyle = "rgba(255,246,210,.95)"; g.shadowColor = "#fff2b0"; g.shadowBlur = 14 * S; g.lineWidth = wd; g.beginPath(); g.moveTo(px, py); const n = 14; for (let i = 0; i < n; i++) { ang += R(-0.5, 0.5); px += Math.cos(ang) * len / n; py += Math.sin(ang) * len / n; g.lineTo(px, py); if (depth < 3 && rnd() < 0.22) { g.stroke(); bolt(px, py, len * 0.45, ang + R(-0.9, 0.9), wd * 0.6, depth + 1); g.strokeStyle = "rgba(255,246,210,.95)"; g.lineWidth = wd; g.beginPath(); g.moveTo(px, py); } } g.stroke(); g.shadowBlur = 0; };
    bolt(w * 0.62, h * 0.22, 520 * S, Math.PI * 0.85, 3 * S, 0); bolt(w * 0.7, h * 0.3, 380 * S, Math.PI * 0.6, 2.4 * S, 1);
    // ground and road
    g.fillStyle = "#12201f"; g.beginPath(); g.moveTo(0, h * 0.8); for (let x = 0; x <= w; x += 20 * S) g.lineTo(x, h * 0.8 + Math.sin(x / (90 * S)) * 6 * S + R(-3, 3)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = "#0b1414"; g.beginPath(); g.moveTo(w * 0.42, h * 0.8); g.lineTo(w * 0.5, h * 0.8); g.lineTo(w * 0.72, h); g.lineTo(w * 0.18, h); g.fill();
    g.strokeStyle = "#0f1b1b"; g.lineWidth = 2 * S; for (let i = 0; i < 500; i++) { const x = R(0, w), y = R(h * 0.78, h); if (x > w * 0.2 && x < w * 0.7 && y > h * 0.82) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-6, 6) * S, y - R(8, 26) * S); g.stroke(); }
    // power poles and sagging wires
    g.fillStyle = "#0c1312"; g.strokeStyle = "#0c1312";
    const poles = [[w * 0.12, h * 0.18], [w * 0.36, h * 0.52], [w * 0.48, h * 0.68]];
    poles.forEach(([x, top]) => { g.fillRect(x - 5 * S, top, 10 * S, h * 0.82 - top); g.fillRect(x - 40 * S, top + 18 * S, 80 * S, 6 * S); });
    g.lineWidth = 1.6 * S; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-10, h * 0.05 + k * 9 * S); poles.forEach(([x, top]) => { g.quadraticCurveTo(x - 90 * S, top + 70 * S + k * 6 * S, x + k * 18 * S, top + 20 * S); }); g.stroke(); }
    // bare tree, left
    const branch = (x, y, len, ang, wd) => { if (len < 6 * S) return; const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); branch(x2, y2, len * R(0.62, 0.78), ang - R(0.2, 0.6), wd * 0.68); branch(x2, y2, len * R(0.62, 0.78), ang + R(0.2, 0.6), wd * 0.68); };
    g.strokeStyle = "#0c1312"; g.lineCap = "round"; branch(w * 0.03, h * 0.82, 150 * S, -1.5, 22 * S);
    grain(14, true);
    return;
  }

  if (name === "powerup") {
    // blue sky, an orange aura with black ink spikes, sparks and speed lines
    g.fillStyle = "#3f6fd0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${R(0.15, 0.6)})`; g.beginPath(); const x = R(0, w), y = R(0, h); g.moveTo(x, y); g.lineTo(x + R(-30, 30) * S, y + R(200, 500) * S); g.lineTo(x + R(4, 10) * S, y + R(150, 400) * S); g.fill(); }
    const cx = w * 0.62, cy = h * 1.05;
    // orange aura flames
    for (let i = 0; i < 70; i++) { const a = R(-Math.PI, 0), len = R(420, 900) * S, wd = R(0.05, 0.12); g.fillStyle = pick(["#f39a1d", "#f7b733", "#e8831a", "#ffcf5a"]); g.beginPath(); g.moveTo(cx + Math.cos(a - wd) * 120 * S, cy + Math.sin(a - wd) * 120 * S); g.quadraticCurveTo(cx + Math.cos(a) * len * 0.6 + R(-60, 60) * S, cy + Math.sin(a) * len * 0.6, cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.lineTo(cx + Math.cos(a + wd) * 120 * S, cy + Math.sin(a + wd) * 120 * S); g.fill(); }
    // black spikes, like a wild crest of hair / ink flames
    for (let i = 0; i < 16; i++) { const a = R(-2.6, -0.5), len = R(380, 760) * S, wd = R(0.08, 0.16); g.fillStyle = "#121014"; g.beginPath(); g.moveTo(cx + Math.cos(a - wd) * 80 * S, cy + Math.sin(a - wd) * 80 * S); g.quadraticCurveTo(cx + Math.cos(a - wd * 0.3) * len * 0.5, cy + Math.sin(a - wd * 0.3) * len * 0.5, cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.quadraticCurveTo(cx + Math.cos(a + wd * 0.4) * len * 0.5, cy + Math.sin(a + wd * 0.4) * len * 0.5, cx + Math.cos(a + wd) * 80 * S, cy + Math.sin(a + wd) * 80 * S); g.fill(); g.strokeStyle = "rgba(90,80,120,.6)"; g.lineWidth = 2 * S; g.beginPath(); g.moveTo(cx + Math.cos(a) * len * 0.3, cy + Math.sin(a) * len * 0.3); g.lineTo(cx + Math.cos(a) * len * 0.85, cy + Math.sin(a) * len * 0.85); g.stroke(); }
    // rough ink hatching over the orange
    g.strokeStyle = "rgba(20,16,20,.55)"; g.lineCap = "round"; for (let i = 0; i < 900; i++) { const a = R(-Math.PI, 0), d = R(150, 700) * S, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; g.lineWidth = R(0.6, 2.2) * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + 0.3) * R(8, 30) * S, y + Math.sin(a + 0.3) * R(8, 30) * S); g.stroke(); }
    // red energy slashes
    g.strokeStyle = "#d92b2b"; g.lineCap = "round"; for (let i = 0; i < 7; i++) { g.lineWidth = R(4, 12) * S; const x = R(w * 0.2, w * 0.9), y = R(h * 0.2, h * 0.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(60, 160) * S, y - R(10, 50) * S); g.stroke(); }
    // white lightning crackle
    g.strokeStyle = "#ffffff"; g.lineWidth = 3 * S; for (let k = 0; k < 4; k++) { let x = R(w * 0.1, w * 0.9), y = R(0, h * 0.4); g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += R(-30, 30) * S; y += R(20, 45) * S; g.lineTo(x, y); } g.stroke(); }
    // sparks
    for (let i = 0; i < 46; i++) { const x = R(0, w), y = R(0, h); g.save(); g.translate(x, y); g.rotate(R(0, 3)); g.fillStyle = pick(["#ffd23f", "#ffb020", "#fff1a0"]); g.beginPath(); g.moveTo(0, -R(6, 14) * S); g.lineTo(3 * S, 0); g.lineTo(0, R(6, 14) * S); g.lineTo(-3 * S, 0); g.fill(); g.restore(); }
    grain(10, true);
    return;
  }

  if (name === "comic") {
    // graffiti collage: torn coloured paper, halftone, splatter, POW bursts
    g.fillStyle = "#151417"; g.fillRect(0, 0, w, h);
    const cols = ["#f2c14e", "#2bb3c0", "#e83f6f", "#f7f1e3", "#ff6b35", "#7d5ba6", "#3ec46d"];
    for (let i = 0; i < 46; i++) { g.save(); g.translate(R(0, w), R(0, h)); g.rotate(R(-0.4, 0.4)); tornRect(-R(60, 200) * S, -R(40, 140) * S, R(120, 380) * S, R(80, 260) * S, pick(cols), 6); g.restore(); }
    halftone(0, 0, w, h, 11 * S, "rgba(20,18,24,.35)", (x, y) => 0.25 + 0.6 * fbm(x / 240, y / 240));
    for (let i = 0; i < 24; i++) textLines(R(0, w), R(0, h), R(80, 200) * S, R(30, 90) * S, "rgba(20,20,20,.45)", 8);
    // spray splatter
    for (let i = 0; i < 1600; i++) { const cx = pick([w * 0.15, w * 0.85, w * 0.5]), cy = pick([h * 0.2, h * 0.85]); const a = R(0, 6.28), d = Math.pow(rnd(), 2) * 260 * S; g.fillStyle = pick(["rgba(15,15,18,.85)", "rgba(220,30,40,.8)"]); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R(0.6, 3.2) * S, 0, 7); g.fill(); }
    // big red graffiti brush slab
    g.save(); g.translate(w * 0.5, h * 0.5); g.rotate(-0.08);
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${200 + R(0, 40)},${R(10, 40)},${R(20, 50)},${R(0.4, 0.9)})`; g.fillRect(-520 * S + R(-10, 10) * S, -110 * S + i * 1.6 * S, 1040 * S + R(-60, 40) * S, 2.2 * S); }
    g.restore();
    text("KA-BLAM!", w * 0.5, h * 0.5, `${150 * S}px Bangers`, "#ffd23f", { stroke: "#121014", lw: 16 * S, rot: -0.08, shadow: "#121014", sx: 10 * S, sy: 10 * S });
    burst(w * 0.16, h * 0.2, 110 * S, 14, "#fff4d6", "#121014"); text("POW!", w * 0.16, h * 0.2, `${70 * S}px Bangers`, "#e83f6f", { stroke: "#121014", lw: 8 * S, rot: -0.2 });
    burst(w * 0.86, h * 0.8, 120 * S, 16, "#ffd23f", "#121014"); text("ZAP!", w * 0.86, h * 0.8, `${74 * S}px Bangers`, "#2b6cc0", { stroke: "#121014", lw: 8 * S, rot: 0.15 });
    burst(w * 0.84, h * 0.17, 70 * S, 12, "#2bb3c0", "#121014"); text("!!", w * 0.84, h * 0.17, `${60 * S}px Bangers`, "#fff", { stroke: "#121014", lw: 6 * S });
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, 28 * S, h); g.fillRect(w - 28 * S, 0, 28 * S, h);
    grain(18, false);
    return;
  }

  if (name === "ember") {
    // two-colour riso print: deep maroon paper, peach ink, sliced panel, big brush kanji
    g.fillStyle = "#2e0c16"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(120,20,40,${R(0.08, 0.2)})`; g.beginPath(); g.ellipse(R(0, w), R(0, h), R(100, 400) * S, R(80, 300) * S, 0, 0, 7); g.fill(); }
    const peach = "#f4b693";
    // inset panel with a halftone sun gradient
    const px = w * 0.1, py = h * 0.24, pw = w * 0.8, ph = h * 0.6;
    g.fillStyle = "#d98a78"; g.fillRect(px, py, pw, ph);
    halftone(px, py, px + pw, py + ph, 9 * S, peach, (x, y) => Math.min(1, 0.25 + 0.9 * (1 - Math.hypot(x - w * 0.55, y - h * 0.5) / (520 * S))));
    halftone(px, py, px + pw, py + ph, 7 * S, "rgba(60,10,25,.8)", (x, y) => Math.max(0, (Math.hypot(x - w * 0.55, y - h * 0.5) / (560 * S)) - 0.35));
    // blade cuts: the panel is sliced and shifted
    const cuts = [[0.38, -0.08], [0.52, -0.05], [0.7, -0.1]];
    cuts.forEach(([t, ang]) => { const y = py + ph * t; g.save(); g.translate(px, y); g.rotate(ang); g.fillStyle = "#2e0c16"; g.fillRect(-40 * S, -5 * S, pw + 80 * S, 10 * S); g.fillStyle = peach; g.fillRect(-40 * S, -1 * S, pw + 80 * S, 1.6 * S); g.restore(); });
    // a long blade crossing the panel, edge catching the light
    g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); g.translate(w * 0.5, h * 0.55); g.rotate(-0.18);
    g.fillStyle = "#3a0d1b"; g.beginPath(); g.moveTo(-520 * S, -14 * S); g.lineTo(330 * S, -16 * S); g.quadraticCurveTo(420 * S, -14 * S, 470 * S, 6 * S); g.lineTo(330 * S, 10 * S); g.lineTo(-520 * S, 12 * S); g.fill();
    g.fillStyle = peach; g.fillRect(-520 * S, -14 * S, 850 * S, 3 * S);
    g.fillStyle = "#3a0d1b"; g.beginPath(); g.ellipse(-540 * S, 0, 22 * S, 52 * S, 0, 0, 7); g.fill(); g.strokeStyle = peach; g.lineWidth = 3 * S; g.stroke(); // guard
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#3a0d1b" : "#7a2538"; g.fillRect(-760 * S + i * 30 * S, -16 * S, 30 * S, 32 * S); } // wrapped grip
    g.restore();
    g.strokeStyle = peach; g.lineWidth = 2 * S; g.strokeRect(px, py, pw, ph);
    // red ember arc
    g.strokeStyle = "rgba(230,70,80,.8)"; g.lineWidth = 6 * S; g.beginPath(); g.arc(w * 0.18, h * 0.3, 160 * S, -1.2, 0.6); g.stroke();
    // kanji title: blade, flame
    text("刃炎", w * 0.5, h * 0.15, `${150 * S}px "Reggae One"`, peach, {});
    text("ほのおのやいば", w * 0.6, h * 0.27, `${22 * S}px "Reggae One"`, "rgba(244,182,147,.8)", {});
    text("EMBER RISO", w * 0.1, h * 0.92, `${40 * S}px "DM Serif Display"`, peach, { align: "left" });
    g.fillStyle = peach; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w * 0.84 + i * 22 * S, h * 0.2, 6 * S, 0, 7); g.lineWidth = 2 * S; g.strokeStyle = peach; g.stroke(); }
    textLines(w * 0.1, h * 0.95, 360 * S, 20 * S, "rgba(244,182,147,.5)", 7);
    // riso grain and misregistration speckle
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(244,182,147,.18)" : "rgba(20,0,8,.35)"; g.fillRect(R(0, w), R(0, h), 1.4 * S, 1.4 * S); }
    grain(22, true);
    return;
  }

  if (name === "zine") {
    // photocopied zine: white grain, torn red blocks, black halftone, cyan scribbles, doodles
    g.fillStyle = "#f1eeea"; g.fillRect(0, 0, w, h);
    const red = "#e0233d";
    tornRect(w * 0.05, h * 0.2, w * 0.9, h * 0.38, red, 10);
    tornRect(w * 0.05, h * 0.63, w * 0.3, h * 0.3, red, 10); tornRect(w * 0.4, h * 0.63, w * 0.55, h * 0.3, "#151416", 10);
    halftone(w * 0.05, h * 0.2, w * 0.95, h * 0.58, 8 * S, "rgba(20,18,20,.75)", (x, y) => Math.max(0, fbm(x / 160, y / 160) * 1.6 - 0.55));
    halftone(w * 0.4, h * 0.63, w * 0.95, h * 0.93, 8 * S, red, (x, y) => Math.max(0, 0.9 - (x - w * 0.4) / (w * 0.55)));
    // cyan hair-like scribbles
    g.strokeStyle = "#1fa3d6"; g.lineCap = "round"; for (let i = 0; i < 90; i++) { g.lineWidth = R(1.5, 4) * S; const x = w * 0.22 + R(-40, 40) * S, y = h * 0.22; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + R(-60, 80) * S, y + R(60, 160) * S, x + R(-30, 90) * S, y + R(160, 260) * S, x + R(0, 70) * S, y + R(250, 330) * S); g.stroke(); }
    // title, stencil and distressed
    text("NO FILTER", w * 0.5, h * 0.11, `${118 * S}px Anton`, red, { stroke: "#151416", lw: 5 * S });
    text("ノーフィルター", w * 0.62, h * 0.4, `${46 * S}px "Dela Gothic One"`, "#f1eeea", { rot: -0.04 });
    // doodles
    const dood = "#151416"; g.lineWidth = 3 * S;
    star(w * 0.9, h * 0.12, 26 * S, "transparent", dood); star(w * 0.08, h * 0.08, 18 * S, "transparent", dood);
    g.strokeStyle = dood; [[w * 0.12, h * 0.73], [w * 0.88, h * 0.47]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 26 * S, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 12 * S, y - 10 * S); g.lineTo(x - 4 * S, y - 2 * S); g.moveTo(x - 4 * S, y - 10 * S); g.lineTo(x - 12 * S, y - 2 * S); g.moveTo(x + 4 * S, y - 10 * S); g.lineTo(x + 12 * S, y - 2 * S); g.moveTo(x + 12 * S, y - 10 * S); g.lineTo(x + 4 * S, y - 2 * S); g.moveTo(x - 10 * S, y + 10 * S); g.quadraticCurveTo(x, y + 18 * S, x + 10 * S, y + 10 * S); g.stroke(); });
    text("boom", w * 0.68, h * 0.9, `700 ${44 * S}px Caveat`, "#f1eeea", { rot: -0.1 });
    text("haha", w * 0.58, h * 0.7, `700 ${34 * S}px Caveat`, red, { rot: 0.08 });
    text("every legend has a beginning", w * 0.2, h * 0.97, `${18 * S}px Anton`, dood, { align: "center" });
    scribble(w * 0.75, h * 0.25, 120 * S, 60 * S, dood, 2 * S, 8);
    // photocopy grit
    for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(0,0,0,${R(0.05, 0.4)})`; g.fillRect(R(0, w), R(0, h), R(0.6, 2) * S, R(0.6, 2) * S); }
    grain(30, true);
    return;
  }

  if (name === "street") {
    // colour manga: a rooftop stairwell in perspective, metal rails, loud katakana sound effects
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#f4f1e6"); sky.addColorStop(1, "#d9d4c4"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const vx = w * 0.3, vy = h * 0.05; // vanishing point
    // stair treads
    for (let i = 0; i < 14; i++) { const t = i / 14, y = lerp(h * 0.35, h * 1.05, t * t); g.fillStyle = i % 2 ? "#8b8f86" : "#a6a99c"; g.beginPath(); g.moveTo(lerp(vx, w * 0.05, t), y); g.lineTo(lerp(vx + 80 * S, w * 0.75, t), y); g.lineTo(lerp(vx + 80 * S, w * 0.75, t + 0.07), y + 30 * S * (1 + t * 3)); g.lineTo(lerp(vx, w * 0.05, t + 0.07), y + 30 * S * (1 + t * 3)); g.fill(); }
    // walls
    g.fillStyle = "#6d7a72"; g.beginPath(); g.moveTo(0, 0); g.lineTo(vx - 10 * S, h * 0.3); g.lineTo(0, h); g.fill();
    g.fillStyle = "#b9bdb2"; g.beginPath(); g.moveTo(w, 0); g.lineTo(vx + 100 * S, h * 0.3); g.lineTo(w * 0.78, h); g.lineTo(w, h); g.fill();
    // railing bars, strong ink lines
    g.strokeStyle = "#1b1d1c"; g.lineWidth = 7 * S; g.beginPath(); g.moveTo(w * 0.6, 0); g.lineTo(w, h * 0.62); g.stroke(); g.lineWidth = 4 * S;
    for (let i = 0; i < 14; i++) { const x = w * 0.6 + i * 34 * S; g.beginPath(); g.moveTo(x, h * 0.0 + i * 20 * S); g.lineTo(x + 20 * S, h * 0.8 + i * 10 * S); g.stroke(); }
    g.strokeStyle = "rgba(40,40,40,.5)"; g.lineWidth = 1.2 * S; for (let i = 0; i < 200; i++) { const x = R(0, w), y = R(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(10, 40) * S, y + R(-4, 4) * S); g.stroke(); }
    // window light, top left
    g.fillStyle = "#f9e7a8"; g.fillRect(w * 0.02, h * 0.04, w * 0.22, h * 0.14); g.strokeStyle = "#1b1d1c"; g.lineWidth = 5 * S; g.strokeRect(w * 0.02, h * 0.04, w * 0.22, h * 0.14);
    // speed lines from the right
    g.strokeStyle = "rgba(20,20,20,.35)"; for (let i = 0; i < 70; i++) { g.lineWidth = R(0.8, 3) * S; const y = R(0, h); g.beginPath(); g.moveTo(w, y); g.lineTo(w - R(150, 420) * S, y + R(-20, 20) * S); g.stroke(); }
    // a green hoodie colour block and an orange one: two silhouettes on the stairs, no faces
    // city skyline through the window
    g.save(); g.beginPath(); g.rect(w * 0.02, h * 0.04, w * 0.22, h * 0.14); g.clip(); g.fillStyle = "#3c8f5a"; let bx = w * 0.02; while (bx < w * 0.24) { const bw = R(16, 34) * S, bh = R(30, 90) * S; g.fillRect(bx, h * 0.18 - bh, bw, bh); bx += bw + 3 * S; } g.restore();
    // a basketball bouncing down the stairs, with motion arcs
    const bx2 = w * 0.42, by2 = h * 0.66, br = 92 * S;
    g.strokeStyle = "rgba(27,29,28,.6)"; g.lineWidth = 4 * S; for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(bx2 - k * 60 * S, by2 - k * 70 * S, br * (1 - k * 0.12), 0.6, 2.4); g.stroke(); }
    g.fillStyle = "#f08a24"; g.beginPath(); g.arc(bx2, by2, br, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.arc(bx2 - br * 0.35, by2 - br * 0.35, br * 0.35, 0, 7); g.fill();
    g.strokeStyle = "#1b1d1c"; g.lineWidth = 6 * S; g.beginPath(); g.arc(bx2, by2, br, 0, 7); g.stroke();
    g.lineWidth = 4 * S; g.beginPath(); g.moveTo(bx2 - br, by2); g.lineTo(bx2 + br, by2); g.stroke(); g.beginPath(); g.moveTo(bx2, by2 - br); g.lineTo(bx2, by2 + br); g.stroke();
    g.beginPath(); g.arc(bx2 - br * 1.25, by2, br * 0.85, -0.75, 0.75); g.stroke(); g.beginPath(); g.arc(bx2 + br * 1.25, by2, br * 0.85, Math.PI - 0.75, Math.PI + 0.75); g.stroke();
    // sound effects
    text("ゴゴゴ", w * 0.83, h * 0.34, `${120 * S}px "Dela Gothic One"`, "#f08a24", { stroke: "#1b1d1c", lw: 12 * S, rot: 0.18 });
    text("ザッ", w * 0.2, h * 0.52, `${96 * S}px "Dela Gothic One"`, "#c8322a", { stroke: "#1b1d1c", lw: 11 * S, rot: -0.22 });
    text("ドン", w * 0.7, h * 0.8, `${70 * S}px "Dela Gothic One"`, "#f08a24", { stroke: "#1b1d1c", lw: 9 * S, rot: -0.1 });
    halftone(0, h * 0.6, w, h, 10 * S, "rgba(20,30,25,.18)", (x, y) => (y - h * 0.6) / (h * 0.4));
    grain(12, true);
    return;
  }

  if (name === "scrapbook") {
    // newspaper collage, comic halftone panels, tape, sticky note, star sticker, a city skyline
    g.fillStyle = "#e9e2d2"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = (i % 3) * w / 3 + R(-20, 20) * S, y = Math.floor(i / 3) * h / 3 + R(-20, 20) * S; g.save(); g.translate(x + w / 6, y + h / 6); g.rotate(R(-0.06, 0.06)); g.fillStyle = "#f3eee2"; g.fillRect(-w / 6, -h / 6, w / 3, h / 3); text(pick(["DAILY NEWS", "THE CITY BUGLE", "CAMPUS POST", "EXTRA!"]), -w / 6 + 14 * S, -h / 6 + 26 * S, `${30 * S}px "DM Serif Display"`, "#2a2a2a", { align: "left" }); for (let c = 0; c < 3; c++) textLines(-w / 6 + 14 * S + c * (w / 9 - 6 * S), -h / 6 + 50 * S, w / 9 - 16 * S, h / 3 - 70 * S, "rgba(50,50,50,.4)", 8); g.restore(); }
    // comic panels: red and blue with halftone
    const panel = (x, y, pw, ph, col, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#fff"; g.fillRect(-8 * S, -8 * S, pw + 16 * S, ph + 16 * S); g.fillStyle = col; g.fillRect(0, 0, pw, ph); g.restore(); };
    panel(w * 0.06, h * 0.08, 300 * S, 220 * S, "#d6252f", -0.06); halftone(w * 0.05, h * 0.06, w * 0.32, h * 0.38, 9 * S, "rgba(120,10,20,.6)", (x, y) => 0.6);
    panel(w * 0.66, h * 0.5, 340 * S, 240 * S, "#2457a8", 0.05); halftone(w * 0.66, h * 0.52, w * 0.95, h * 0.86, 9 * S, "rgba(10,30,80,.6)", () => 0.55);
    // a city skyline in the red panel
    g.save(); g.translate(w * 0.06, h * 0.08); g.rotate(-0.06); g.fillStyle = "#1a0b0e"; let x = 0; while (x < 300 * S) { const bw = R(20, 50) * S, bh = R(60, 180) * S; g.fillRect(x, 220 * S - bh, bw, bh); x += bw + 2 * S; } g.restore();
    // web-free: a camera viewfinder frame in the blue panel
    g.save(); g.translate(w * 0.7, h * 0.56); g.rotate(0.05); g.strokeStyle = "#fff"; g.lineWidth = 4 * S; const L = 34 * S, fw = 270 * S, fh = 170 * S; [[0, 0, 1, 1], [fw, 0, -1, 1], [0, fh, 1, -1], [fw, fh, -1, -1]].forEach(([a, b, sx, sy]) => { g.beginPath(); g.moveTo(a, b + L * sy); g.lineTo(a, b); g.lineTo(a + L * sx, b); g.stroke(); }); text("REC ●", 40 * S, 20 * S, `${18 * S}px "Special Elite"`, "#ff5a5a", {}); g.restore();
    // sticky note with handwriting
    g.save(); g.translate(w * 0.42, h * 0.16); g.rotate(0.04); g.fillStyle = "#fbf5d0"; g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 14 * S; g.shadowOffsetY = 6 * S; g.fillRect(0, 0, 330 * S, 200 * S); g.shadowColor = "transparent";
    ["Courtesy,", "your friendly", "neighbourhood", "study buddy"].forEach((t, i) => text(t, 30 * S, 40 * S + i * 42 * S, `700 ${36 * S}px Caveat`, "#222", { align: "left" })); g.restore();
    // masking tape
    const tape = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "rgba(236,224,180,.8)"; g.fillRect(-70 * S, -16 * S, 140 * S, 32 * S); g.restore(); };
    tape(w * 0.47, h * 0.15, -0.3); tape(w * 0.7, h * 0.5, 0.4); tape(w * 0.18, h * 0.07, 0.2);
    // star sticker and speech bubble
    star(w * 0.88, h * 0.18, 56 * S, "#2f6db5", "#fff");
    g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 4 * S; g.beginPath(); g.ellipse(w * 0.36, h * 0.7, 150 * S, 70 * S, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(w * 0.32, h * 0.78); g.lineTo(w * 0.27, h * 0.9); g.lineTo(w * 0.38, h * 0.78); g.fill(); g.stroke();
    text("WHAT WOULD", w * 0.36, h * 0.67, `${32 * S}px Bangers`, "#111", {}); text("YOU DO?", w * 0.36, h * 0.73, `${32 * S}px Bangers`, "#d6252f", {});
    // film strip
    g.save(); g.translate(w * 0.03, h * 0.86); g.rotate(-0.03); g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, 360 * S, 80 * S); g.fillStyle = "#e9e2d2"; for (let i = 0; i < 14; i++) { g.fillRect(8 * S + i * 25 * S, 6 * S, 12 * S, 8 * S); g.fillRect(8 * S + i * 25 * S, 66 * S, 12 * S, 8 * S); } g.fillStyle = "#c9493f"; for (let i = 0; i < 4; i++) g.fillRect(14 * S + i * 86 * S, 20 * S, 76 * S, 40 * S); g.restore();
    grain(14, true);
    return;
  }
}
