// Renders art/themes.js to src/assets/themes/<name>.webp (scene) and <name>-thumb.webp.
// Needs Playwright. Fonts come from the installed @fontsource packages.
const { chromium } = require("playwright");
const { writeFileSync, readFileSync, mkdirSync } = require("fs");
const { join } = require("path");
const fs = (pkg, file) => join(__dirname, "../node_modules/@fontsource", pkg, "files", file);
const FONTS = [
  ["Chakra Petch", fs("chakra-petch", "chakra-petch-latin-500-normal.woff2"), "500"],
  ["Bangers", fs("bangers", "bangers-latin-400-normal.woff2")],
  ["DM Serif Display", fs("dm-serif-display", "dm-serif-display-latin-400-normal.woff2")],
  ["Anton", fs("anton", "anton-latin-400-normal.woff2")],
  ["Caveat", fs("caveat", "caveat-latin-700-normal.woff2"), "700"],
  ["Dela Gothic One", fs("dela-gothic-one", "dela-gothic-one-japanese-400-normal.woff2")],
  ["Special Elite", fs("special-elite", "special-elite-latin-400-normal.woff2")],
  ["Reggae One", fs("reggae-one", "reggae-one-japanese-400-normal.woff2")],
];
const names = ["pitwall", "redsky", "powerup", "comic", "ember", "zine", "street", "scrapbook"];
(async () => {
  const only = process.argv.slice(2);
  mkdirSync(join(__dirname, "../src/assets/themes"), { recursive: true });
  const b = await chromium.launch();
  await Promise.all(names.filter((n) => !only.length || only.includes(n)).map(async (name) => {
    const p = await b.newPage();
    p.on("pageerror", (e) => { console.error(name, e.message); process.exitCode = 1; });
    await p.addScriptTag({ path: join(__dirname, "themes.js") });
    await p.evaluate(async (fonts) => { for (const [fam, data, weight] of fonts) { const f = new FontFace(fam, `url(data:font/woff2;base64,${data})`, { weight: weight ?? "400" }); await f.load(); document.fonts.add(f); } },
      FONTS.map(([f, path, wt]) => [f, readFileSync(path).toString("base64"), wt]));
    const [big, small] = await p.evaluate((n) => {
      const c = document.createElement("canvas"); themeArt(n, 1200, 760, c);
      const t = document.createElement("canvas"); t.width = 360; t.height = 228; t.getContext("2d").drawImage(c, 0, 0, 360, 228);
      return [c.toDataURL("image/webp", 0.74), t.toDataURL("image/webp", 0.72)];
    }, name);
    for (const [url, file] of [[big, `${name}.webp`], [small, `${name}-thumb.webp`]]) {
      const buf = Buffer.from(url.split(",")[1], "base64");
      writeFileSync(join(__dirname, "../src/assets/themes", file), buf);
      console.log(file, Math.round(buf.length / 1024) + " KB");
    }
  }));
  await b.close();
})();
