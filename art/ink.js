// Ink art for PoraShona: crumpled paper, a wandering scholar and dry-brush marks.
// Everything is original and built from thousands of brush strands, no source images.
function ink(name, w, h, canvas) {
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a /= 2; } return s; };
  // smooth curve through points
  const curve = (pts) => (t) => {
    const n = pts.length - 1, k = clamp(t) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i;
    const p = (j) => pts[clamp(j, 0, n)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f);
    return [q(0), q(1)];
  };

  if (name === "paper") {
    // crumpled sheet: every fold is a straight crease that tips the paper one way on each side of it
    const folds = Array.from({ length: 150 }, (_, i) => { const a = rnd() * 6.28, big = i < 46; return { x: rnd() * w, y: rnd() * h, c: Math.cos(a), s: Math.sin(a), r: big ? 170 + rnd() * 330 : 50 + rnd() * 110, m: (rnd() < 0.5 ? -1 : 1) * (big ? 0.5 + rnd() * 0.6 : 0.3 + rnd() * 0.5) }; });
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x + 16 * (fbm(x / 60, y / 60, 3) - 0.47), Y = y + 16 * (fbm(x / 60 + 40, y / 60, 3) - 0.47);
      let l = 0;
      for (const k of folds) {
        const dx = X - k.x, dy = Y - k.y, d = dx * k.c + dy * k.s, e = Math.abs(dy * k.c - dx * k.s), f = (1 - Math.abs(d) / k.r) * (1 - e / (k.r * 1.5));
        if (Math.abs(d) >= k.r || e >= k.r * 1.5) continue;
        l += k.m * Math.sqrt(f) * (clamp(d / 2.5, -1, 1) * (k.c * 0.7 + k.s * 0.75)) + (Math.abs(d) < 1.6 ? 0.55 * f * k.m : 0);
      }
      const v = 224 + clamp(l * 15, -46, 28) + (hash(x, y) - 0.5) * 9, o = (y * w + x) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return;
  }

  /** Cloth, straw or hair: strands run from the top edge to the bottom edge and are lit by their folds. */
  function strands({ top, bottom, n = 700, folds = 6, tone = [14, 120], light = 0.7, rag = 0.12, ragSize = 22, bend = 14, lw = 2.2, sharp = 3, from = 0, seedy = 0 }) {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a = top(u), b = bottom(u);
      const len = 1 - rag * Math.pow(noise(u * ragSize + seedy, 3), 1.6) * 1.8 - (rnd() < 0.2 ? rnd() * rag * 0.5 : 0);
      const steps = 26;
      let px, py;
      for (let s = 0; s <= steps; s++) {
        const v = lerp(from, len, s / steps);
        const x = lerp(a[0], b[0], v) + (fbm(v * 3 + seedy, u * 4, 3) - 0.47) * bend * 4 * v, y = lerp(a[1], b[1], v) + (fbm(u * 5, v * 3 + seedy, 2) - 0.37) * bend * v;
        if (s) {
          const f = fbm(u * folds + (fbm(v * 2.2 + seedy, u * 2, 3) - 0.5) * 1.6 + seedy, v * 1.1, 4);
          const ridge = Math.pow(clamp(1 - Math.abs(f - 0.5) * 5), sharp);
          const side = 1 - Math.abs(u - light) * 1.25;
          const t = clamp(ridge * clamp(side, 0.12, 1) + (hash(i, s) - 0.5) * 0.09);
          const c = Math.round(lerp(tone[0], tone[1], t));
          g.strokeStyle = `rgb(${c},${c},${Math.round(c * 0.98)})`;
          g.lineWidth = lw * (v > 0.9 ? lerp(1, 0.4, (v - 0.9) * 10) : 1);
          g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        }
        px = x; py = y;
      }
    }
  }
  const fill = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
  /** A torn strip of cloth blowing along a curve. */
  function strip(pts, w0, w1, o = {}) {
    const c = curve(pts), e = 0.004, side = (sgn) => (t) => { const p = c(t), q = c(Math.min(1, t + e)), r = c(Math.max(0, t - e)), dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1, k = lerp(w0, w1, t) * (0.75 + 0.5 * noise(t * 9 + (o.seedy ?? 0), sgn + 4)); return [p[0] - (dy / d) * k * sgn, p[1] + (dx / d) * k * sgn]; };
    const L = side(-1), R = side(1), n = o.n ?? 46, steps = 90;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), end = 1 - 0.3 * Math.pow(noise(u * 7 + (o.seedy ?? 0), 8), 1.4);
      let p0;
      for (let s = 0; s <= steps; s++) {
        const t = (s / steps) * end, a = L(t), b = R(t), p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
        if (p0) {
          const f = Math.pow(clamp(1 - Math.abs(fbm(u * 2.4 + t * 1.5 + (o.seedy ?? 0), t * 6, 3) - 0.46) * 6), 2.4);
          const cc = Math.round(lerp(...(o.tone ?? [12, 105]), clamp(f + (hash(i, s) - 0.5) * 0.1)));
          g.strokeStyle = o.red ? `rgb(${152 + Math.round(cc * 0.62)},${26 + Math.round(cc * 0.34)},${34 + Math.round(cc * 0.34)})` : `rgb(${cc},${cc},${cc})`;
          g.lineWidth = Math.max(1.4, (lerp(w0, w1, t) * 2.6) / n + 0.9);
          g.beginPath(); g.moveTo(...p0); g.lineTo(...p); g.stroke();
        }
        p0 = p;
      }
    }
  }

  if (name === "ronin") {
    g.scale(w / 1000, w / 1000); g.lineCap = "round";
    // ink spatter in the wake
    for (let i = 0; i < 210; i++) { const t = Math.pow(rnd(), 1.7), x = Math.max(22, lerp(330, 40, t) + (rnd() - 0.5) * 160), y = 420 + rnd() * 860, r = 0.6 + Math.pow(rnd(), 5) * 9; g.fillStyle = rnd() < 0.1 ? "rgba(200,40,48,.95)" : "rgba(14,14,14,.86)"; g.beginPath(); g.ellipse(x, y, r * 1.6, r, rnd() * 3, 0, 7); g.fill(); }
    // giant calligraphy brush carried across the back: the scholar's blade
    const shaft = (x) => lerp(262, 905, (x - 790) / (175 - 790));
    for (let i = 0; i < 26; i++) { const o = i - 13, t = 1 - Math.abs(i - 8) / 18, c = Math.round(18 + 105 * t * t); g.strokeStyle = `rgb(${c},${c},${c})`; g.lineWidth = 1.8; g.beginPath(); g.moveTo(790 + o * 0.72, 262 + o * 0.7); g.lineTo(175 + o * 0.6, 905 + o * 0.58); g.stroke(); }
    strands({ top: curve([[770, 246], [790, 266], [812, 282]]), bottom: curve([[846, 120], [905, 92], [900, 168]]), n: 210, tone: [8, 88], folds: 9, rag: 0.3, bend: 9, lw: 2.4, light: 0.3, seedy: 3 });
    for (let i = 0; i < 9; i++) { g.strokeStyle = i % 3 ? "#8d8a86" : "#1a1a1a"; g.lineWidth = 3; g.beginPath(); g.moveTo(762 - i * 3.6, 244 + i * 4); g.lineTo(816 - i * 3.6, 292 + i * 4); g.stroke(); }

    // legs and wide trousers
    strands({ top: curve([[385, 700], [500, 720], [640, 700]]), bottom: curve([[196, 1300], [330, 1340], [452, 1290], [540, 1250], [640, 1350], [742, 1300]]), n: 1150, folds: 12, tone: [10, 118], rag: 0.13, ragSize: 30, bend: 22, light: 0.66, seedy: 11 });
    // torn cloth blowing in the wind, rooted inside the figure
    strip([[420, 660], [290, 650], [190, 700], [120, 684], [30, 744]], 40, 4, { seedy: 51, tone: [10, 70] });
    strip([[420, 560], [270, 560], [170, 598], [100, 570], [16, 612]], 30, 3, { seedy: 55, tone: [10, 70] });
    strip([[640, 640], [780, 690], [846, 760], [850, 830], [900, 900]], 30, 3, { seedy: 58, tone: [10, 70] });
    strip([[470, 960], [320, 1060], [210, 1080], [130, 1130], [20, 1140]], 60, 5, { seedy: 21, tone: [10, 74] });
    strip([[450, 820], [300, 900], [190, 890], [120, 930], [40, 922]], 46, 4, { seedy: 24, tone: [10, 74] });
    // coat, two layers
    strands({ top: curve([[330, 392], [500, 372], [688, 398]]), bottom: curve([[214, 930], [318, 990], [420, 900], [520, 960], [606, 905], [690, 980], [716, 872]]), n: 1100, folds: 9, tone: [9, 100], rag: 0.2, ragSize: 26, bend: 20, light: 0.7, seedy: 31 });
    // sleeves
    strands({ top: curve([[300, 430], [350, 380], [402, 392]]), bottom: curve([[166, 730], [250, 800], [350, 716]]), n: 520, folds: 6, tone: [10, 122], rag: 0.24, ragSize: 16, bend: 18, light: 0.55, seedy: 41 });
    strands({ top: curve([[622, 392], [690, 384], [735, 440]]), bottom: curve([[650, 716], [760, 806], [812, 726]]), n: 520, folds: 6, tone: [10, 134], rag: 0.24, ragSize: 16, bend: 18, light: 0.8, seedy: 47 });
    // sash and the bundle of books tied to it
    strip([[352, 690], [500, 722], [668, 690]], 24, 22, { seedy: 61, tone: [30, 92], n: 60 });
    g.save(); g.translate(630, 742); g.rotate(0.13);
    for (let b = 0; b < 4; b++) { const y = b * 25; g.fillStyle = "#101010"; g.fillRect(-14 + (b % 2) * 7, y, 146, 23); for (let i = 0; i < 7; i++) { const c = 110 + rnd() * 75; g.strokeStyle = `rgb(${c},${c},${c - 4})`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-8 + (b % 2) * 7, y + 4 + i * 2.5); g.lineTo(126 + (b % 2) * 7 - rnd() * 6, y + 4 + i * 2.5); g.stroke(); } }
    g.restore();
    strip([[652, 712], [690, 780], [700, 868]], 5, 4, { n: 10, red: true }); strip([[712, 722], [736, 790], [728, 880]], 5, 3, { n: 10, red: true });
    // chest straps
    strip([[352, 400], [500, 540], [676, 690]], 14, 13, { seedy: 71, tone: [40, 108], n: 30 });
    // scarf: the one red thing on the figure
    strip([[408, 372], [505, 418], [622, 366]], 44, 40, { seedy: 81, n: 100, red: true });
    strip([[420, 380], [320, 350], [230, 392], [130, 340], [24, 372]], 32, 9, { seedy: 85, n: 64, red: true });
    strip([[424, 402], [330, 420], [262, 466], [170, 446], [92, 492]], 24, 5, { seedy: 88, n: 52, red: true });
    // head in shadow
    fill([[424, 262], [596, 262], [588, 350], [548, 392], [470, 392], [432, 350]], "#0b0b0b");
    strip([[430, 326], [510, 350], [592, 322]], 26, 26, { seedy: 90, n: 60, tone: [8, 64] });
    // straw hat
    const brim = curve([[196, 292], [330, 326], [508, 338], [690, 322], [820, 284]]);
    fill([[196, 290], [820, 283], [690, 252], [330, 256]], "#0a0a0a");
    strands({ top: curve([[494, 112], [506, 104], [518, 112]]), bottom: brim, n: 1300, folds: 46, tone: [16, 176], rag: 0.1, ragSize: 130, bend: 6, lw: 1.7, light: 0.7, sharp: 1.6, seedy: 101 });
    for (let r = 1; r < 8; r++) { // woven rings
      const t = r / 8; g.lineWidth = 2; let p0;
      for (let i = 0; i <= 90; i++) { const u = i / 90, b = brim(u), p = [lerp(506, b[0], t), lerp(108, b[1], t) + 2]; if (p0 && rnd() > 0.12) { g.strokeStyle = `rgba(8,8,8,${0.35 + rnd() * 0.45})`; g.beginPath(); g.moveTo(...p0); g.lineTo(...p); g.stroke(); } p0 = p; }
    }
    strip([[506, 112], [500, 84], [512, 62]], 8, 4, { n: 14, tone: [14, 90] });
    // hat cords
    strip([[402, 306], [366, 380], [318, 420], [292, 500]], 3, 2, { n: 6 }); strip([[606, 306], [600, 352], [560, 396]], 3, 3, { n: 6 });
    // film grain, and cloth that dissolves into the paper at the feet
    g.setTransform(1, 0, 0, 1, 0, 0);
    const im = g.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (!im.data[o + 3]) continue; const n = (hash(x, y) - 0.5) * 26; for (let c = 0; c < 3; c++) im.data[o + c] = clamp(im.data[o + c] + n, 0, 255); const f = clamp((y / h - 0.86) / 0.14); if (f && fbm(x / 26, y / 9, 3) < f * 0.72) im.data[o + 3] = 0; }
    g.putImageData(im, 0, 0);
    return;
  }

  // dry-brush marks, drawn in one flat colour so CSS can use them as masks
  if (name === "enso" || name === "slash") {
    g.lineCap = "round";
    const n = 170;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), dry = 0.35 + 0.65 * Math.pow(noise(u * 26, 2), 0.8), stop = lerp(0.62, 1, dry);
      let p0;
      for (let s = 0; s <= 260; s++) {
        const t = s / 260;
        if (t > stop) break;
        let p;
        if (name === "enso") { const a = -2.1 + t * 6.05, R = w * (0.345 + 0.012 * Math.sin(t * 5)), k = (u - 0.5) * w * 0.17 * (0.55 + 0.6 * Math.sin(Math.PI * clamp(t * 0.9 + 0.1))); p = [w / 2 + Math.cos(a) * (R + k), h / 2 + Math.sin(a) * (R * 0.97 + k)]; }
        else p = [lerp(w * 0.02, w * 0.98, t), h * (0.5 + (u - 0.5) * (0.82 - 0.3 * t)) + Math.sin(t * 3) * h * 0.05];
        const wet = noise(u * 34, t * (name === "enso" ? 9 : 5)) - (t - 0.25) * 0.55;
        if (p0 && wet > 0.22) { g.strokeStyle = "#111"; g.lineWidth = Math.max(1, (name === "enso" ? w * 0.17 : h) / n + 0.8); g.beginPath(); g.moveTo(...p0); g.lineTo(...p); g.stroke(); }
        p0 = p;
      }
    }
    for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = 0.6 + Math.pow(rnd(), 6) * w * 0.012; g.fillStyle = "#111"; g.beginPath(); if (name === "enso") { const R = w * (0.36 + (rnd() - 0.5) * 0.22); g.arc(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R, r, 0, 7); } else g.arc(rnd() * w, h * (0.1 + 0.8 * rnd()), r, 0, 7); g.fill(); }
  }
}
