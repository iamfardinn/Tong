// Is this a photo of the sky? Checked on the phone, from the picture's own colours: no AI, no internet, free.
// Sky is mostly blue, grey or white (clouds), orange/pink/purple (sunrise, sunset) or dark (night), and it is
// SMOOTH, above all at the top of the photo. Selfies, food, notes, screenshots and memes have skin colours,
// sharp edges or text. It can be fooled (a plain blue wall passes), so reports stay as the second guard.

export interface SkyVerdict { ok: boolean; reason?: "not-sky" | "face" | "blank"; score: number }

const hsv = (r: number, g: number, b: number) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx / 255 };
};

/** px: RGBA pixels of a small copy of the photo (about 64 px wide). */
export function judgeSky(px: Uint8ClampedArray, w: number, h: number): SkyVerdict {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  const edge = (x: number, y: number) => {
    const i = y * w + x;
    const a = x + 1 < w ? Math.abs(lum[i] - lum[i + 1]) : 0, b = y + 1 < h ? Math.abs(lum[i] - lum[i + w]) : 0;
    return a + b;
  };
  let mean = 0; for (const l of lum) mean += l; mean /= lum.length;
  let varc = 0; for (const l of lum) varc += (l - mean) ** 2; varc /= lum.length;
  if (Math.sqrt(varc) < 3) return { ok: false, reason: "blank", score: 0 }; // one flat colour: lens covered, blank screen

  let skyTop = 0, nTop = 0, skyHalf = 0, nHalf = 0, skin = 0, nMid = 0, dark = 0, edgeTop = 0, paper = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    const { h: hu, s, v } = hsv(r, g, b);
    const e = edge(x, y);
    const smooth = e < 14;
    const blue = hu >= 180 && hu <= 260 && s >= 0.1 && v >= 0.25;
    const cloud = s < 0.16 && v >= 0.45 && b >= r - 12;
    const glow = (hu <= 50 || hu >= 260) && s >= 0.2 && v >= 0.3;
    const night = v < 0.2;
    const looksSky = smooth && (blue || cloud || glow || night);
    if (v < 0.2) dark++;
    if (y < h / 3) { nTop++; if (looksSky) skyTop++; edgeTop += e; if (v > 0.93 && s < 0.06) paper++; }
    if (y < h / 2) { nHalf++; if (looksSky) skyHalf++; }
    if (y > h / 4 && y < (3 * h) / 4 && x > w / 4 && x < (3 * w) / 4) {
      nMid++;
      // the classic skin-colour rule, only where the photo has texture (a sunset glow is smooth)
      if (r > 95 && g > 40 && b > 20 && r > g && r > b && r - g > 15 && Math.max(r, g, b) - Math.min(r, g, b) > 15 && !smooth) skin++;
    }
  }
  const top = skyTop / nTop, half = skyHalf / nHalf, skinMid = skin / nMid, rough = edgeTop / nTop;
  // paper, screens and meme captions: pure white (a cloudy sky is grey-white, never paper-white)
  if (paper / nTop > 0.45) return { ok: false, reason: "not-sky", score: 0 };
  // lined pages and rows of text: the brightness goes up and down row after row; the sky fades gently
  const rows: number[] = [];
  for (let y = 0; y < h / 2; y++) { let t = 0; for (let x = 0; x < w; x++) t += lum[y * w + x]; rows.push(t / w); }
  let flips = 0;
  for (let y = 2; y < rows.length; y++) { const a = rows[y - 1] - rows[y - 2], b = rows[y] - rows[y - 1]; if (Math.abs(a) > 1.5 && Math.abs(b) > 1.5 && Math.sign(a) !== Math.sign(b)) flips++; }
  if (flips > rows.length / 3) return { ok: false, reason: "not-sky", score: 0 };
  const score = Math.round(100 * (0.6 * top + 0.4 * half) - Math.max(0, rough - 10) * 2);
  if (skinMid > 0.2 && top < 0.85) return { ok: false, reason: "face", score };
  // night: mostly dark is fine, as long as the top isn't busy (a dark room with a lamp is not the sky)
  if (dark / (w * h) > 0.75) return { ok: rough < 6, reason: rough < 6 ? undefined : "not-sky", score };
  const ok = top >= 0.6 && half >= 0.45 && rough < 16;
  return { ok, reason: ok ? undefined : "not-sky", score };
}

/** Reads a photo file and judges it (in the browser). */
export async function checkSky(file: Blob): Promise<SkyVerdict> {
  const bmp = await createImageBitmap(file);
  const w = 64, h = Math.max(16, Math.round((64 * bmp.height) / bmp.width));
  // shrink in halves, smoothly: one big jump makes the sky look grainy and it gets refused
  let src: CanvasImageSource = bmp, sw = bmp.width, sh = bmp.height;
  while (sw / 2 >= w) {
    const c = document.createElement("canvas"); c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
    const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height);
    src = c; sw = c.width; sh = c.height;
  }
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, w, h); bmp.close();
  return judgeSky(g.getImageData(0, 0, w, h).data, w, h);
}
